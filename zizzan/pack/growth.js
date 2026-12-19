// Each adopted pup keeps its own small journal in the existing family backup.
// Only first attempts on distinct challenges count. Never touch coins or combat stats.
(() => {
"use strict";
const KEY="zizzan:mypup:v1", games=["parade","pups","time-defenders"];
const titles=["Grown","Scout","Ranger","Captain","Champion","Legend"];
const roles=["Strategist","Guardian","Trail Scout","Team Buddy"];
const talents=["Spots patterns","Stands watch","Finds the way","Rallies friends"];
const moves=["","Jump the logs","Find the treasure","Fetch together","Signature trick","Teach a puppy"];
const marks=[0,12,30,54,88,128], cache=new Map();
const day=()=>{const d=new Date();return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate()};
function read(){try{return JSON.parse(localStorage.getItem(KEY))||{};}catch{return {};}}
function num(k){try{return Number(localStorage.getItem("zizzan:"+k))||0;}catch{return 0;}}
function stage(p){
 if(!p)return -1;
 const n=(p.ok|0)+(p.kept|0), start=p.start|0;
 const top=window.ZPlacement?.band()?.top||19;
 const grown=n>=300&&((p.pp|0)>=60||Math.max(num("level"),num("levelBest"))>=Math.min(top,start+2));
 return Math.max(p.seen|0,grown?2:n>=30?1:0);
}
function init(p){
 if(p.journal&&typeof p.journal==="object"){   // 12-17 a damaged journal (missing lists) threw in view(), the bar, the album and every game answer
  const j=p.journal;
  for(const k of ["care","seen","miss","story"])if(!Array.isArray(j[k]))j[k]=[];
  for(const k of ["skills","proof"])if(!j[k]||typeof j[k]!=="object")j[k]={};
  for(const k of ["rank","legacy","points","learn","bond"])j[k]=Math.max(0,Number(j[k])||0);
  j.rank=Math.min(5,j.rank|0);
  return j;
 }
 p.journal=null;
 const adult=stage(p)===2;
 const old=adult?Math.max(p.rank|0,Math.floor(((p.ok|0)+(p.kept|0)-300)/100)):0;
 const rank=Math.max(0,Math.min(5,old));
 const j=p.journal={rank,legacy:old,points:marks[rank],learn:rank,bond:0,care:[],skills:{},proof:{},seen:[],miss:[],story:[]};
 remember(j,"hello",p.born||day());
 if(stage(p)>=1)remember(j,"junior",null);
 if(adult)remember(j,"adult",null);
 if(rank)remember(j,"r"+rank,null);
 return j;
}
function remember(j,event,date=day(),other){
 if(!j.story.some(x=>x.event===event))j.story.push({event,date,other});
}
function snapshot(p,id){
 const st=stage(p), j=p&&init(p),rank=j?.rank||0;
 const points=j?.points||0,learn=j?.learn||0,goal=marks[rank+1]||0;
 const skills={};
 for(const g of games){
  const score=j?.skills[g]||0;
  skills[g]=score>=36?3:score>=15?2:score>=5?1:0;
 }
 const next=titles[rank+1]||"Mentor";
 const hint=st<2?"Grow together":rank===5?"Teach a puppy":j?.rankDay===day()&&learn>rank&&points>=goal?next+" tomorrow!":learn<=rank&&points>=goal?
 "Try a new skill or review an old sum":(goal-points)+" new sums to "+next;
 return {id,name:p?.name||window.ZPack?.names?.[id]||["Olive","Dough","Roni","Cheddar"][id],stage:st,
  rank,title:st===2?titles[rank]:st===1?"Junior":"Baby",role:roles[id],talent:talents[id],bond:Math.min(5,Math.floor((j?.bond||0)/3)),
  skills,learn,mentored:j?.students?.length||0,best:j?.best||0,story:j?.story||[],points,goal,next,hint,move:moves[rank],legacy:j?.legacy||0};
}
function view(id){
 id=+id;
 if(!cache.has(id))cache.set(id,snapshot(read().pups?.[id],id));
 return cache.get(id);
}
function update(id,fn){
 const s=read(),p=s.pups?.[id];if(!p)return;
 const fresh=!p.journal,j=init(p),from=j.rank,st=stage(p);
 const n=j.story.length;
 if(st>=1)remember(j,"junior");
 if(st===2)remember(j,"adult");
 const changed=fn(j,st);
 if(!changed&&!fresh&&n===j.story.length)return;
 // 12-17: one new title a day at most. A single 85-minute play-through took a pup from Grown to Champion (4 of the 5
 // titles); the ladder now lasts at least five days. Points and skills keep adding up, nothing is lost.
 if(st===2&&j.rank<5&&j.points>=marks[j.rank+1]&&j.learn>j.rank&&j.rankDay!==day()){
  j.rank++;j.rankDay=day();remember(j,"r"+j.rank);
 }
 try{localStorage.setItem(KEY,JSON.stringify(s));}catch{return;}
 cache.set(+id,snapshot(p,+id));
 window.dispatchEvent(new CustomEvent("pupgrowth",{detail:{id:+id,rank:j.rank,up:j.rank>from}}));
}
// Small numeric fingerprints only. Don't keep answer text, images or a replay stream.
function keyOf(text){
 let h=2166136261;
 for(const c of String(text).toLowerCase().replace(/[\s=?]/g,""))h=Math.imul(h^c.charCodeAt(0),16777619);
 return h>>>0;
}
function answer(id,game,a){
 if(!a||!a.q||game==="parade"&&a.moved===false)return;
 update(id,(j,st)=>{
  const hash=keyOf(a.en||a.q),today=day();
  const mistake=j.miss.find(x=>x[0]===hash);
  if(!a.ok){
   j.streak=0;
   if(mistake)mistake[1]=today;
   if(!mistake){j.miss.push([hash,today]);if(j.miss.length>20)j.miss.shift();}
   return true;
  }
  if(mistake&&mistake[1]===today)return false;
  const lv=a.lv|0;
  if(lv>0&&lv+1<num("level")&&!mistake)return false;
  const last=j.seen.find(x=>x[0]===hash);
  const review=!!mistake&&mistake[1]!==today;
  const spaced=last&&last[1]!==today&&!last[2];
  if(last&&!spaced)return false;
  if(mistake)j.miss.splice(j.miss.indexOf(mistake),1);
  if(!last){j.seen.push([hash,today,0]);if(j.seen.length>160)j.seen.shift();}
  else {last[2]=1;last[1]=today;}
  if(review)remember(j,"retry");
  j.streak=Math.min(999,(j.streak||0)+1);j.best=Math.max(j.streak,j.best||0);
  if(games.includes(game)){
   const score=j.skills[game]=Math.min(36,(j.skills[game]||0)+1);
   if(score===1)remember(j,game);
   if(score===36)remember(j,game+"Pro");
  }
  if(st!==2)return true;
  if(j.lastDay!==today){
   if(j.lastDay&&j.dayCount>=6&&j.learn<5){j.learn++;remember(j,"learn"+j.learn);}
   j.lastDay=today;j.dayCount=0;
  }
  j.dayCount++;
  const proof=review?"review":spaced?"recall":(lv>0?"step"+Math.min(27,lv)+"-"+String(a.k||"other").slice(0,6):game+"-"+String(a.k||"other").slice(0,6));
  const before=j.proof[proof]||0;
  const cap=spaced?64:42;
  j.proof[proof]=Math.min(cap,before+1);
  if(before<cap)j.points=Math.min(128,j.points+(review?3:spaced?2:1));
  if(before===5||review&&before===0||spaced&&before===2){
   j.learn=Math.min(5,j.learn+1);remember(j,"learn"+j.learn);
  }
  return true;
 });
}

const tasks=["jump","find","team","trick","mentor"];
function care(id,kind){
 if(!["pet","fetch","trick","feed",...tasks].includes(kind))return;
 update(id,j=>{
  const event=day()+kind;if(j.care.includes(event))return false;
  j.care.push(event);j.care=j.care.slice(-16);j.bond=Math.min(15,j.bond+1);
  remember(j,kind);return true;
 });
}
function train(id,kind,otherId){
 const required=tasks.indexOf(kind)+1;
 if(!required||view(id).rank<required)return;
 update(id,j=>{
  if(kind==="mentor"&&otherId!==id){
   const who=Number.isInteger(otherId)?otherId:"Pip";
   j.students ||= [];if(!j.students.includes(who))j.students.push(who);
  }
  remember(j,kind,day(),otherId);
  return true;
 });
 care(id,kind);
 if(kind==="mentor"&&otherId!==id&&view(otherId).stage>=0&&view(otherId).stage<2){
  update(otherId,j=>{remember(j,"pupil",day(),id);return true;});
  care(otherId,"team");
 }
}
function win(id,game,boss){
 if(!games.includes(game))return;
 update(id,j=>{
   remember(j,game+"Win");
   if(boss)remember(j,"boss");
 });
 window.ZField?.celebrate(game,id);
}
// Math step went up: the kid's own pup cheers for about 2.6 s. Display only: reads the save, writes nothing.
// The picture is the pup's real stage (baby / junior / grown); the bounce ends at the size it started.
const SRC=globalThis.document?.currentScript?.src;
const GROWN=["olive_sit","dough_wag","roni_nip","cheddar_sit"], FILE=["olive","dough","roni","cheddar"];
let stepEnd=null;
function celebrateStep(from,to){
 try{
  from=+from;to=+to;
  if(!Number.isInteger(from)||!Number.isInteger(to)||to<=from||from<0||!document.body)return;
  if(stepEnd)stepEnd();
  const s=read(),ps=s.pups&&typeof s.pups==="object"?s.pups:{};
  let id=window.ZPack?.active()||0;
  if(!ps[id]&&ps[s.cur])id=+s.cur;   // same pup the answers grow (bridge growPup)
  const p=FILE[id]?ps[id]:null, st=p?stage(p):2;
  const ko=/^ko/i.test(document.documentElement.lang||""), calm=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const d=document.createElement("div"), b=document.createElement("b");
  d.id="zgStep";d.className="zg-step";d.setAttribute("role","status");
  d.style.cssText="position:fixed;left:50%;top:calc("+(innerHeight<=600?56:116)+"px + env(safe-area-inset-top));z-index:2147482999;transform:translateX(-50%);"+
   "display:flex;align-items:center;gap:8px;box-sizing:border-box;max-width:calc(100vw - 24px);padding:4px 14px 4px 8px;border-radius:999px;border:1px solid #ffd66b;"+
   "background:#1d4a3f;box-shadow:0 6px 18px rgba(0,0,0,.4);color:#fff;font:900 17px/1.15 Pretendard,system-ui,sans-serif;white-space:nowrap;"+
   "pointer-events:none;user-select:none;opacity:0";
  let im=null;
  if(FILE[id]&&SRC){
   im=new Image();im.alt="";im.decoding="async";
   im.style.cssText="flex:none;width:44px;height:44px;margin:-6px 0;object-fit:contain;transform-origin:50% 100%;filter:drop-shadow(0 2px 2px rgba(0,0,0,.4))";
   im.onerror=()=>im.remove();
   im.src=new URL("../village/"+(st===2?GROWN[id]:"mypup/"+FILE[id]+"_"+(st===1?"junior":"baby")+"_happy")+".webp",SRC).href;
   d.append(im);
  }
  const name=String(p?.name||window.ZPack?.names?.[id]||"").slice(0,10);
  b.textContent=(name?name+": ":"")+(ko?"수학 "+from+"단계 → "+to+"단계!":"Math step "+from+" → "+to+"!");
  b.style.cssText="overflow:hidden;text-overflow:ellipsis";
  d.append(b);
  let top=null;try{top=[...document.querySelectorAll("dialog:modal")].pop();}catch{}   // a modal dialog is in the top layer: show inside it
  (top||document.body).append(d);
  const ms=2600,timer=setTimeout(()=>end(),ms+300);
  let done=false;
  function end(){if(done)return;done=true;clearTimeout(timer);d.remove();if(stepEnd===end)stepEnd=null;}
  stepEnd=end;
  if(!d.animate){d.style.opacity="1";return;}
  const up="translate(-50%,0)";
  d.animate(calm?[{opacity:0},{opacity:1,offset:.12},{opacity:1,offset:.85},{opacity:0}]:
   [{opacity:0,transform:"translate(-50%,-14px)"},{opacity:1,transform:up,offset:.12},{opacity:1,transform:up,offset:.85},{opacity:0,transform:"translate(-50%,-8px)"}],
   {duration:ms,fill:"both",easing:"ease-out"}).onfinish=end;
  if(im&&!calm)im.animate([{transform:"none"},{transform:"translateY(-22%) scale(1.14)"},{transform:"none"},{transform:"translateY(-10%) scale(1.07)"},{transform:"none"}],
   {duration:900,delay:320,iterations:2,easing:"ease-in-out"});
 }catch{}
}
function refresh(){cache.clear();}
function migrate(){
 const s=read();let dirty=false;
 for(const p of Object.values(s.pups||{}))if(p&&typeof p==="object"&&!p.journal){init(p);dirty=true;}
 if(dirty)try{localStorage.setItem(KEY,JSON.stringify(s));}catch{}
 refresh();
}
addEventListener("pageshow",refresh);
addEventListener("storage",e=>{if(!e.key||e.key===KEY)refresh();});
window.ZGrowth={partner:window.ZPack?.active()||0,view,refresh,answer,care,train,win,titles,moves,init,stage,migrate,celebrateStep};
})();
