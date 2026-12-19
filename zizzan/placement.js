// Six first attempts shared by Fetch, the village tryout and the two curriculum games.
// A pending estimate is not a learned level and never earns level-up rewards.
(() => {
  const key = "zizzan:placement:v1", level = "zizzan:level";
  /* 12-19 대표님 "한국 교육과정에 맞춰서 넣어야지. 영어버젼은 미국 교육과정에 맞추자". Ages are 만 나이 (6-12).
     Steps 1-27 follow the Korean units (pups/vendor/curriculum.js: 1-10 1학년, 11-14 2학년, 15-19 3학년, 20-21 4학년,
     22-25 5학년, 26-27 6학년). [start, top]: start = where that grade's own work begins, top = about one grade on.
     ko: the school year starts in March with everyone born in one calendar year, so grade = age - 6 (7 = 1학년, 10 = 4학년).
     en: Common Core, school year from September with a 1 September cutoff, so most children of an age are grade = age - 5
         (6 = 1st, 10 = 5th). US order differs a little (times tables in 3rd, not 2nd; 3-digit sums in 2nd-3rd), so each
         grade starts at the first ladder step its standards reach: 1st 3 (within 20), 2nd 9 (regrouping within 100),
         3rd 13 (times tables), 4th 17 (multi-digit x 1-digit), 5th 20 (2-digit divisors), 6th 23 (GCF/LCM, fraction division). */
  const BANDS = {
    ko: {6:[1,4], 7:[3,12], 8:[11,16], 9:[15,20], 10:[20,23], 11:[22,26], 12:[26,27]},
    en: {6:[3,10], 7:[9,13], 8:[13,19], 9:[17,21], 10:[20,25], 11:[23,27], 12:[26,27]}
  };
  function lang() {
    let l = null;
    try { l = localStorage.getItem("zizzan:language"); } catch {}
    if (l !== "ko" && l !== "en") l = typeof document !== "undefined" && /^ko/i.test(document.documentElement.lang) ? "ko" : "en";
    return l;
  }
  // band(age) -> {age, grade, start, top} for the home age (or the given one), or null with no age.
  function band(a) {
    let age = a == null ? Number(localStorage.getItem("zizzan:age")) : Number(a);
    if (!Number.isFinite(age) || age < 5) return null;
    age = Math.max(6, Math.min(12, Math.round(age)));
    const l = lang(), b = BANDS[l][age];
    return {age, lang:l, grade:age - (l === "ko" ? 6 : 5), start:b[0], top:b[1]};
  }
  function next(cap = 27) {
    try {
      const age = Number(localStorage.getItem("zizzan:age"));
      const saved = Number(localStorage.getItem(level));
      if (!Number.isInteger(age) || age < 6 || age > 12 || (saved >= 1 && saved <= 27) || localStorage.getItem("zizzan:ops")) return null;
      let trail = [];
      try {
        const raw = JSON.parse(localStorage.getItem(key));
        if (raw?.age === age && Array.isArray(raw.trail) && raw.trail.length < 6 &&
            raw.trail.every(x => Number.isInteger(x) && x && Math.abs(x) <= band(age).top)) trail = raw.trail;
      } catch {}
      // The sign records first-try success. Narrow the search after a change in direction.
      const last = trail[trail.length-1], turn = trail.some(x => x * last < 0);
      const b = band(age), aim = last ? Math.abs(last) + Math.sign(last) * (turn ? 1 : 2) : b.start;
      return {age, trail, n:trail.length, lv:Math.max(1,Math.min(aim,b.top,cap))};
    } catch { return null; }
  }
  function answer(step, right) {
    if (!step) return;
    const current = next();
    if (!current || current.age !== step.age || current.n !== step.n) return;
    const trail = current.trail.concat(right ? step.lv : -step.lv);
    try {
      if (trail.length < 6) {
        localStorage.setItem(key,JSON.stringify({age:step.age,trail}));
        return;
      }
      // Two independent successes at this step or higher. A single lucky guess cannot set the level.
      const hits = trail.filter(x => x > 0).sort((a,b) => b-a);
      const last = trail[5];
      const lv = Math.max(1,Math.min(hits[1] || Math.min(...trail.map(Math.abs))-1, Math.abs(last) + (last < 0 ? -1 : 0)));
      localStorage.setItem(level,String(lv));
      localStorage.setItem(level+"Best",String(Math.max(lv,Number(localStorage.getItem(level+"Best"))||0)));
      localStorage.removeItem(key);
      const pack = JSON.parse(localStorage.getItem("zizzan:mypup:v1"));
      let dirty = false;
      for (const dog of Object.values(pack?.pups || {})) {
        if (dog?.start === 0) { dog.start = lv; dirty = true; }
      }
      if (dirty) localStorage.setItem("zizzan:mypup:v1",JSON.stringify(pack));
      window.ZGrowth?.refresh?.();
      return lv;
    } catch { return 0; }
  }
  window.ZPlacement = {next,answer,band};
})();
