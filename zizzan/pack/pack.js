// Each game reports one completed problem through the shared bridge.
// Keep totals independent of the rolling parent report and of spendable bones.
(() => {
  "use strict";
  const names = ["Olive", "Dough", "Roni", "Cheddar"];
  const games = ["parade", "pups", "time-defenders"];
  const levels = [0, 5, 15, 30];
  const goal = 3;
  const key = "zizzan:pack:v1:";
  function set(k,v) {
    try { localStorage.setItem(key+k,String(v)); return true; } catch { return false; }
  }
  function count(k,unreadable=0) {
    let raw;
    try { raw=localStorage.getItem(key+k); }
    catch { try { raw=localStorage.getItem(key+k); } catch { return unreadable; } }
    const n = Number(raw);
    return Number.isSafeInteger(n) && n>=0 && n<=999999 ? n : 0;
  }
  // Drawing can use the default buddy. Repairs and score changes require a readable selection.
  function active(unreadable=0) {
    const id = count("active",null);
    if (id===null) return unreadable;
    return id<names.length ? id : 0;
  }
  function adoption() {
    try { return JSON.parse(localStorage.getItem("zizzan:mypup:v1")) || {}; }
    catch { return {}; }
  }
  function choose(id) {
    if (!Number.isInteger(id) || id<0 || id>=names.length) return false;
    const pups=adoption().pups||{};
    return (!Object.keys(pups).length || !!pups[id]) && set("active",id);
  }
  // Repair pre-Family buddy selections on load, without parsing the journal in the draw loop.
  const saved=adoption(), pups=saved.pups||{}, first=names.findIndex((_,i)=>pups[i]);
  const selected=first>=0 ? active(null) : null;
  if (selected!==null && !pups[selected]) {
    const current=saved.cur;
    choose(pups[current]?current:first);
  }
  function read(id=active(),requireAll=false) {
    const scores = games.map(g => count(id+":"+g,requireAll ? null : 0));
    if (requireAll && scores.includes(null)) return null;
    const total = scores.reduce((a,b)=>a+b,0);
    const level = levels.filter(n=>n<=total).length;
    const badges = scores.filter(n=>n>=goal).length;
    const royal = badges===games.length && level===levels.length;
    const next = levels[level] || 0;
    const code = level*10 + badges;
    return {id,name:names[id],scores,total,level,next,badges,royal,code,
      fresh:code>Math.max(10,count("seen:"+id))};
  }
  function record(game,id=active(null)) {
    if (!games.includes(game) || !Number.isInteger(id) || id<0 || id>=names.length) return false;
    const k=id+":"+game, old=count(k,null);
    return old!==null && set(k,Math.min(999999,old+1));
  }
  function seen(state) { return set("seen:"+state.id,state.code); }
  window.ZPack = {names,games,goal,levels,active,choose,read,record,seen};
})();
