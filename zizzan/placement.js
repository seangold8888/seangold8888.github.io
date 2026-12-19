// Six first attempts shared by Fetch, the village tryout and the two curriculum games.
// A pending estimate is not a learned level and never earns level-up rewards.
(() => {
  const key = "zizzan:placement:v1", level = "zizzan:level";
  const start = [1,3,6,9,11,12,13], top = [4,10,14,16,20,22,24];
  function next(cap = 27) {
    try {
      const age = Number(localStorage.getItem("zizzan:age"));
      const saved = Number(localStorage.getItem(level));
      if (!Number.isInteger(age) || age < 6 || age > 12 || (saved >= 1 && saved <= 27) || localStorage.getItem("zizzan:ops")) return null;
      let trail = [];
      try {
        const raw = JSON.parse(localStorage.getItem(key));
        if (raw?.age === age && Array.isArray(raw.trail) && raw.trail.length < 6 &&
            raw.trail.every(x => Number.isInteger(x) && x && Math.abs(x) <= top[age-6])) trail = raw.trail;
      } catch {}
      // The sign records first-try success. Narrow the search after a change in direction.
      const last = trail[trail.length-1], turn = trail.some(x => x * last < 0);
      const aim = last ? Math.abs(last) + Math.sign(last) * (turn ? 1 : 2) : start[age-6];
      return {age, trail, n:trail.length, lv:Math.max(1,Math.min(aim,top[age-6],cap))};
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
  window.ZPlacement = {next,answer};
})();
