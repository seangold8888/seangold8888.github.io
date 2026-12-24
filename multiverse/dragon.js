// 내 용(차원 알) 저장과 성장 규칙. 새 키 mv2_dragon_v1 하나만 쓴다(mv2_save 는 건드리지 않는다).
// { v:1, kids: { <영웅id>: { fed, day, today, medals:[1..5], stamps, stampDay, best:{단계:남은 힘%}, plays } } }
// 먹이는 문제를 맞힐 때만(부르는 쪽이 지킨다) 1개, 영웅마다 하루 3개까지(기기 날짜).
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.MVDragon = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  var KEY = "mv2_dragon_v1", DAILY = 3, STEPS = [1, 4, 7, 10, 13];

  function dayKey(d) {
    d = d || new Date();
    function z(n) { return (n < 10 ? "0" : "") + n; }
    return d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate());
  }
  function count(v) { return Number.isSafeInteger(v) && v >= 0 ? Math.min(v, 9999) : 0; }
  function text(v) { return typeof v === "string" && /^\d{4}-\d\d-\d\d$/.test(v) ? v : ""; }
  function best(raw) {
    var out = {};
    if (raw && typeof raw === "object") for (var i = 1; i <= 5; i++) if (Number.isSafeInteger(raw[i]) && raw[i] > 0) out[i] = Math.min(100, raw[i]);
    return out;
  }
  function clean(raw) {
    raw = raw && typeof raw === "object" ? raw : {};
    var medals = Array.isArray(raw.medals) ? raw.medals.filter(function (m, i, a) { return m >= 1 && m <= 5 && m % 1 === 0 && a.indexOf(m) === i; }) : [];
    return { fed: count(raw.fed), day: text(raw.day), today: Math.min(DAILY, count(raw.today)), medals: medals, stamps: count(raw.stamps), stampDay: text(raw.stampDay), best: best(raw.best), plays: count(raw.plays) };
  }
  function normalise(raw) {
    var out = { v: 1, kids: {} };
    if (raw && typeof raw === "object" && raw.v === 1 && raw.kids && typeof raw.kids === "object") {
      Object.keys(raw.kids).forEach(function (id) { if (/^[a-z]+$/.test(id)) out.kids[id] = clean(raw.kids[id]); });
    }
    return out;
  }
  function load(storage) {
    try { return normalise(JSON.parse((storage || localStorage).getItem(KEY))); } catch (e) { return normalise(null); }
  }
  function save(data, storage) {
    try { (storage || localStorage).setItem(KEY, JSON.stringify(data)); return true; } catch (e) { return false; }
  }
  function of(data, kid) { return data.kids[kid] || clean(null); }
  function stage(fed) { var s = 0; STEPS.forEach(function (n) { if (fed >= n) s++; }); return s; }   // 0 = 아직 알
  function leftToday(data, kid, day) { var k = of(data, kid); return k.day === day ? DAILY - k.today : DAILY; }
  // 먹이 1개. 오늘 다 먹었으면 fed 는 그대로이고 ok=false.
  function feed(data, kid, day) {
    var k = clean(data.kids[kid]), before = stage(k.fed);
    if (k.day !== day) { k.day = day; k.today = 0; }
    if (k.today >= DAILY) return { ok: false, stage: before, before: before };
    k.today++; k.fed = Math.min(9999, k.fed + 1); data.kids[kid] = k;
    return { ok: true, stage: stage(k.fed), before: before };
  }
  // 둥지 한 판이 끝났다(left = 남은 둥지 힘 %, 0 = 졌다). 훈장과 황금 도장은 그 판에서 문제를 맞혔을 때만.
  // 최고 기록은 이길 때마다. 돌려주는 best 는 이번 판 앞의 기록.
  function nestEnd(data, kid, level, left, solved, day) {
    var k = clean(data.kids[kid]), res = { medal: false, stamp: false, stars: nestStars(left), best: k.best[level] || 0, record: false };
    k.plays = Math.min(9999, k.plays + 1);
    if (left > 0 && level >= 1 && level <= 5) {
      if (left > res.best) { k.best[level] = Math.min(100, left); res.record = true; }
      if (solved && k.medals.indexOf(level) < 0) { k.medals.push(level); res.medal = true; }
      if (solved && stage(k.fed) === 5 && k.stampDay !== day) { k.stamps++; k.stampDay = day; res.stamp = true; }
    }
    data.kids[kid] = k;
    return res;
  }
  function nestStars(left) { return left >= 70 ? 3 : left >= 40 ? 2 : left > 0 ? 1 : 0; }
  return { KEY: KEY, DAILY: DAILY, STEPS: STEPS, dayKey: dayKey, normalise: normalise, load: load, save: save, of: of, stage: stage, leftToday: leftToday, feed: feed, nestEnd: nestEnd, nestStars: nestStars };
});
