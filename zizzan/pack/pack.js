// Each game reports one completed problem through the shared bridge.
// Keep totals independent of the rolling parent report and of spendable bones.
(() => {
  "use strict";
  const names = ["Olive", "Dough", "Roni", "Cheddar"];
  const games = ["parade", "pups", "time-defenders"];
  const levels = [0, 5, 15, 30];
  const goal = 3;
  const key = "zizzan:pack:v1:";
  function get(k) {
    try { return localStorage.getItem(key+k); } catch { return null; }
  }
  function set(k,v) {
    try { localStorage.setItem(key+k,String(v)); return true; } catch { return false; }
  }
  function count(k) {
    const n = Number(get(k));
    return Number.isSafeInteger(n) && n>=0 && n<=999999 ? n : 0;
  }
  function active() {
    const id = count("active");
    return id<names.length ? id : 0;
  }
  function adopted() {
    try { return JSON.parse(localStorage.getItem("zizzan:mypup:v1"))?.pups || {}; }
    catch { return {}; }
  }
  function choose(id) {
    if (!Number.isInteger(id) || id<0 || id>=names.length) return false;
    const pups=adopted();
    return (!Object.keys(pups).length || !!pups[id]) && set("active",id);
  }
  // Repair pre-Family buddy selections on load, without parsing the journal in the draw loop.
  const pups=adopted(), first=names.findIndex((_,i)=>pups[i]);
  if (first>=0 && !pups[active()]) {
    const current=JSON.parse(localStorage.getItem("zizzan:mypup:v1")).cur;
    choose(pups[current]?current:first);
  }
  function read(id=active()) {
    const scores = games.map(g => count(id+":"+g));
    const total = scores.reduce((a,b)=>a+b,0);
    const level = levels.filter(n=>n<=total).length;
    const badges = scores.filter(n=>n>=goal).length;
    const royal = badges===games.length && level===levels.length;
    const next = levels[level] || 0;
    const code = level*10 + badges;
    return {id,name:names[id],scores,total,level,next,badges,royal,code,
      fresh:code>Math.max(10,count("seen:"+id))};
  }
  function record(game) {
    if (!games.includes(game)) return false;
    const k=active()+":"+game;
    return set(k,Math.min(999999,count(k)+1));
  }
  function seen(state) { return set("seen:"+state.id,state.code); }
  window.ZPack = {names,games,goal,levels,active,choose,read,record,seen};
})();
