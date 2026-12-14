// 12-12 "goblins never seen on the middle of the road": where on the road do ground goblins pop in waves 1-3?
// node tests/reach.mjs [seeds]  -> median pop point (0=portal, 1=castle), share of wave time with a goblin past half way, avg alive
import * as L from "../src/logic.js";
import * as E from "../src/engine.js";
import { seeded, botAct } from "./sim.mjs";
const seeds = +(process.argv[2] || 8), out = {};
for (const map of L.MAP_IDS) {
  const pops = [], half = [], alive = [];
  for (let sd = 1; sd <= seeds; sd++) {
    const w = E.createWorld({ kid: 1, map, rng: seeded(sd) }), dt = 1 / 20; let act = 0;
    const qb = (pad, kind) => { E.recordQuiz(w, true); E.buildByQuiz(w, pad, kind, true); };
    while (!w.over && w.wave <= 3) {
      if (w.pending === "quiz") { E.recordQuiz(w, true); E.quizBlast(w, true); E.resumeAfter(w); continue; }
      if (w.pending === "rescue") { E.rescue(w); continue; }
      act -= dt; if (act <= 0) { botAct(w, qb); act = 0.5; }
      if (w.phase === "prep" && w.prepT < L.PREP_TIME - 4) E.startWaveNow(w);
      const before = new Map(w.monsters.map(m => [m, m.s / m.path.len]));
      E.stepWorld(w, dt);
      for (const [m, f] of before) if (m.gone && m.hp <= 0 && !L.MONSTERS[m.kind].fly) pops.push(f);
      if (w.phase === "wave") { const g = w.monsters.filter(m => !m.gone && !L.MONSTERS[m.kind].fly); alive.push(g.length); half.push(g.some(m => m.s / m.path.len > 0.5) ? 1 : 0); }
    }
  }
  pops.sort((a, b) => a - b);
  out[map] = { popMedian: +pops[pops.length >> 1].toFixed(2), popP75: +pops[Math.floor(pops.length * 0.75)].toFixed(2), pastHalf: +(half.reduce((a, b) => a + b, 0) / half.length).toFixed(2), alive: +(alive.reduce((a, b) => a + b, 0) / alive.length).toFixed(1) };
}
console.log(JSON.stringify(out, null, 1));
