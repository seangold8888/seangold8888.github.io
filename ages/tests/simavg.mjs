// 12-12: one-line balance check = mean win rate / books left over all maps x kid policies (same set as sim.mjs main)
import * as L from "../src/logic.js";
import { summary } from "./sim.mjs";
const seeds = +(process.argv[2] || 12), S = [], C = [], per = {};
const sets = [["none1", { kid: 1, policy: "none" }], ["none2", { kid: 2, policy: "none" }], ["none0", { kid: 0, policy: "none" }], ["none3", { kid: 3, policy: "none" }], ["all1", { kid: 1, policy: "all" }], ["half1", { kid: 1, policy: "half" }], ["half2", { kid: 2, policy: "half" }], ["half0", { kid: 0, policy: "half" }], ["half3", { kid: 3, policy: "half" }], ["loose1", { kid: 1, policy: "loose" }], ["loose2", { kid: 2, policy: "loose" }]];
for (const map of L.MAP_IDS) for (const [k, o] of sets) { const r = summary(Object.assign({ map }, o), seeds); S.push(r.success); C.push(r.cakeAll); per[k] = (per[k] || 0) + r.success / L.MAP_IDS.length; }
const avg = a => +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(3);
console.log(JSON.stringify({ win: avg(S), books: avg(C), per: Object.fromEntries(Object.entries(per).map(([k, v]) => [k, +v.toFixed(2)])) }));
