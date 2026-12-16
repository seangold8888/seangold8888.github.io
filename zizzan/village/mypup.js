// 12-15 My Pup (review/village_tamagotchi_1215.md, owner decision): the kid raises ONE pup of its own from a baby, like a
// class hero. A pizza box arrives, the kid picks one of the four, names it, and it grows only through math:
//   stage 0 Baby -> 1 Junior at 30 sums -> 2 Grown at 300 sums AND 2 new math steps (closed-test numbers, to be re-set
//   from test data). Sums = problems finished with that pup out (ZPack games) + village sums, counted from its birth day.
// Other pups stay in the lounge as grown-up big siblings; once your pup is a Junior, another baby can be bought with bones.
// No hunger meter, no punishment: a pup never shrinks, gets sick or leaves.
(() => {
"use strict";
const KEY="zizzan:mypup:v1",BANK="tp_coin_app",PRICE=150,STEP1=30,STEP2=300,LEVELS2=2;
const NAMES=["Olive","Dough","Roni","Cheddar"],FILE=["olive","dough","roni","cheddar"];
const CLASS=[["Treat Hunter","Sniffs out every snack."],["Guardian","Calm, brave pack leader."],["Speedster","Never stops running!"],["Big Paw","Strong, clumsy, full of love."]];
const STAGE=["Baby","Junior","Grown"],MUL=[.55,.76,1];
// lounge height of a baby / junior (same scale as lounge.js size); babies are all about one size, Dough only a bit bigger
// 12-16 about 25% bigger (the pup looked lost in the room on a 390x844 phone). Dough the Jindo is always the biggest,
// black Roni the smallest, Cheddar a little above Roni. Every pup only grows: baby < junior < grown (lounge.js size:
// Olive .23, Dough .4, Roni .17, Cheddar .18).
const KIDH=[[.15,.18,.13,.145],[.21,.29,.15,.162]];
const $=id=>document.getElementById(id);
const today=()=>{const d=new Date();return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate();};
const num=k=>{try{return Math.max(0,parseInt(localStorage.getItem(k),10)||0);}catch{return 0;}};
function load(){try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.pups)return s;}catch{}return {cur:-1,pups:{}};}
function save(s){try{localStorage.setItem(KEY,JSON.stringify(s));return true;}catch{return false;}}
const packTotal=id=>window.ZPack?window.ZPack.read(id).total:0;
const levelBest=()=>Math.max(num("zizzan:levelBest"),num("zizzan:level"));
// pictures: village/mypup/<pup>_baby.webp, _junior.webp (AI art). Missing art = the grown picture drawn smaller.
// 12-15 pose art <pup>_<stage>_<happy|sleep|sick|run|play>.webp (Flow pose sheets); a missing pose = the single picture.
const art={};
function pic(id,stage,pose){
  if(stage>=2)return null;
  const k=FILE[id]+"_"+(stage?"junior":"baby")+(pose?"_"+pose:"");
  if(!(k in art)){art[k]=null;const im=new Image();im.onload=()=>{art[k]=im;};im.src="village/mypup/"+k+".webp";}
  return art[k];
}
function grown(s,id){const p=s.pups[id];return p?Math.max(0,packTotal(id)-p.base)+(p.extra|0):0;}
// 12-16: the top math step is 19, so a pup adopted at step 18 or 19 could never climb 2 more steps and stayed a Junior
// for ever. Steps needed = min(2, 19 - start). The bar and the stage both use stepsNeed().
const TOP=19;
const stepsNeed=p=>Math.max(0,Math.min(LEVELS2,TOP-(parseInt(p.start,10)||0)));
// 12-16 Parade practice badges: a kid who only plays Parade has no shared math step, so its pup stayed a Junior for ever.
// Other way to grow up: 300 sums AND 2 Parade badges (30 right gate picks each, counted per pup in p.pp by
// zizzan-bridge.js logAnswer; wrong picks take nothing away). The math-step way stays as it was.
const PB=30,PBN=2;
const badgesOf=p=>Math.min(PBN,Math.floor((p.pp|0)/PB));
const dayN=d=>{const a=String(d||"").split("-").map(Number);return a.length===3&&a.every(Number.isFinite)?a[0]*372+a[1]*31+a[2]:0;};
// Pups from before 12-16, once each: right Parade picks still in zizzan:log from days when this pup was the only one
// adopted (a day shared with another pup is nobody's), never more than the Parade problems ZPack counted for this pup
// or the problems it finished since its birth.
function retro(){
  if(!window.ZPack)return;
  const s=load(),ids=Object.keys(s.pups).filter(k=>s.pups[k]&&!s.pups[k].ppr);if(!ids.length)return;
  let L=[];try{L=JSON.parse(localStorage.getItem("zizzan:log")||"[]");}catch{}
  if(!Array.isArray(L))L=[];
  ids.forEach(k=>{
    const p=s.pups[k],b=dayN(p.born),others=Object.keys(s.pups).filter(o=>o!==k).map(o=>dayN(s.pups[o]&&s.pups[o].born));
    const n=b?L.filter(r=>{if(!r||r.g!=="parade"||!r.ok)return false;const d=dayN(r.d);return d>=b&&others.every(o=>o>d);}).length:0;
    const z=window.ZPack.read(+k);
    p.pp=Math.max(p.pp|0,Math.min(n,z.scores[0]|0,Math.max(0,z.total-(p.base|0))));p.ppr=1;
  });
  save(s);
}
try{retro();}catch{}
function stageOf(s,id){
  const p=s.pups[id];if(!p)return -1;
  const n=grown(s,id),up=levelBest()-p.start;
  const now=n>=STEP2&&(up>=stepsNeed(p)||badgesOf(p)>=PBN)?2:n>=STEP1?1:0;
  return Math.max(now,Math.min(2,Math.max(0,p.seen|0)));   // a stage already celebrated is never taken back
}
// 12-16 ranks: a Grown pup had nothing left to grow into (a full play-through grew it up in about 85 minutes). After
// Grown, every 100 more sums is a new rank with a title, a celebration and a few bones. Ranks never end.
const RANK_EVERY=100,RANK_BONES=20,RANKS=["Helper","Scout","Ranger","Captain","Champion","Hero","Legend"];
const rankOf=(s,id)=>stageOf(s,id)>=2?Math.max(0,Math.floor((grown(s,id)-STEP2)/RANK_EVERY)):0;
const rankName=r=>r<=0?"":r<=RANKS.length?RANKS[r-1]:"Legend ★"+(r-RANKS.length+1);
const api={
  names:NAMES,classes:CLASS,price:PRICE,
  state:load,
  has(){return load().cur>=0;},
  current(){const s=load();return s.cur;},
  stage(id){return stageOf(load(),id);},
  // lounge.js: how to draw pup id (null = its normal grown-up pictures)
  // 12-16 lounge.js keeps this object between storage checks, so img is read live (the picture may load later)
  look(id){const s=load(),st=Math.max(0,stageOf(s,id));if(st>=2)return null;return {stage:st,get img(){return pic(id,st);},h:KIDH[st][id],pose:p=>pic(id,st,p)};},   // not adopted yet = still a baby
  progress(id=load().cur){
    try{retro();}catch{}
    const s=load(),p=s.pups[id];if(!p)return null;
    const n=grown(s,id),st=stageOf(s,id),up=Math.max(0,levelBest()-p.start);
    const rank=rankOf(s,id);
    return {id,name:p.name,stage:st,label:STAGE[st],sums:n,goal:st===0?STEP1:st===1?STEP2:0,steps:up,stepsGoal:st===1?stepsNeed(p):0,
      badges:badgesOf(p),badgesGoal:st===1?PBN:0,badgeLeft:badgesOf(p)<PBN?PB-(p.pp|0)%PB:0,
      rank,rankName:rankName(rank),rankSums:st>=2?Math.max(0,n-STEP2)%RANK_EVERY:0,rankGoal:st>=2?RANK_EVERY:0};
  },
  solved(){const s=load(),p=s.pups[s.cur];if(!p)return;p.extra=(p.extra|0)+1;save(s);},
  // 12-16 tricks the kid taught this pup (village.js): up to 3 move lists, kept with the pup
  tricks(id=load().cur){const p=load().pups[id];return p&&Array.isArray(p.tricks)?p.tricks.filter(Array.isArray).slice(0,3):[];},
  learn(seq){const s=load(),p=s.pups[s.cur];if(!p)return false;const t=Array.isArray(p.tricks)?p.tricks.filter(Array.isArray):[];if(t.length>=3)return false;t.push(seq);p.tricks=t;return save(s);},
  // a stage reached but not celebrated yet
  pending(){const s=load(),p=s.pups[s.cur];if(!p)return null;const st=stageOf(s,s.cur);return st>(p.seen|0)?st:null;},
  seen(){const s=load(),p=s.pups[s.cur];if(!p)return;p.seen=stageOf(s,s.cur);save(s);},
  adopt(id,name){
    const s=load();if(s.pups[id])return false;
    s.pups[id]={name,base:packTotal(id),extra:0,start:levelBest(),born:today(),seen:0,pp:0,ppr:1};s.cur=id;
    window.ZPack?.choose(id);return save(s);
  },
  pick(id){const s=load();if(!s.pups[id])return false;s.cur=id;window.ZPack?.choose(id);return save(s);},
  canBuy(){const s=load();return s.cur>=0&&stageOf(s,s.cur)>=1;},
  buy(){const b=num(BANK);if(b<PRICE||!api.canBuy())return false;try{localStorage.setItem(BANK,String(b-PRICE));}catch{return false;}
    const el=$("bankN");if(el)el.textContent=b-PRICE;return true;},
  hungryToday(){const s=load();if(s.cur<0||s.hungry===today())return false;s.hungry=today();save(s);return true;},
  // 12-15: the age picked on day one used to stay forever (a 6-year-old stuck at step 4). One year after the age is first
  // seen, it goes up by one (max 12); a parent can still change it any time on the home screen.
  birthday(){
    const age=num("zizzan:age");if(!(age>=6&&age<=12))return false;
    let at=num("zizzan:ageAt");
    if(!at){try{localStorage.setItem("zizzan:ageAt",String(Date.now()));}catch{}return false;}
    if(age>=12||Date.now()-at<365*864e5)return false;
    try{localStorage.setItem("zizzan:age",String(age+1));localStorage.setItem("zizzan:ageAt",String(at+365*864e5));}catch{return false;}
    return age+1;
  }
};
// ---------- screens (inside the village dialog) ----------
function face(id,stage){
  const im=stage<2?pic(id,stage):null;
  return im?'<img alt="" src="'+im.src+'">':'<img alt="" class="small" style="--m:'+MUL[Math.max(0,stage)]+'" src="village/'+["olive_sit","dough_wag","roni_nip","cheddar_sit"][id]+'.webp">';
}
function panel(html){
  const el=$("myPup");el.innerHTML='<div class="mp-card">'+html+'</div>';el.hidden=false;return el;
}
function close(){const el=$("myPup");el.hidden=true;el.innerHTML="";}
function clean(t){return String(t||"").replace(/[^A-Za-z ]/g,"").replace(/\s+/g," ").trim().slice(0,12);}
// birth: shaking pizza box -> four babies -> pick -> name
api.birth=function(play,done,only,paid){   // paid: a bought baby, bones are taken only once it is named
  const list=only!=null?[only]:[0,1,2,3];
  const el=panel('<p class="mp-big">A pizza delivery… for you?</p><button class="mp-box" aria-label="Open the pizza box"><span>🍕</span><b>ZIZZAN PIZZA</b></button><p>Tap the box!</p>'+(paid?'<button class="mp-back">Not now</button>':''));
  if(paid)el.querySelector(".mp-back").onclick=()=>{close();done?.(false);};
  el.querySelector(".mp-box").onclick=()=>{
    play?.(880);
    if(list.length===1)return name(list[0]);
    const p=panel('<p class="mp-big">Puppies! Pick your very own pup.</p><div class="mp-pick">'+list.map(id=>
      '<button data-id="'+id+'">'+face(id,0)+'<b>'+NAMES[id]+'</b><small>'+CLASS[id][0]+'</small><i>'+CLASS[id][1]+'</i></button>').join("")+'</div>');
    p.querySelectorAll("[data-id]").forEach(b=>b.onclick=()=>{play?.(700);name(+b.dataset.id);});
  };
  function name(id){
    const p=panel(face(id,0)+'<p class="mp-big">Name your '+CLASS[id][0]+'!</p><input id="mpName" maxlength="12" autocomplete="off" spellcheck="false" value="'+NAMES[id]+'" aria-label="Pup name"><button class="mp-go">Done</button><button class="mp-back">Back</button>');
    const go=()=>{const n=clean($("mpName").value)||NAMES[id];if(paid&&!api.buy())return;if(!api.adopt(id,n))return;play?.(990);
      panel(face(id,0)+'<p class="mp-big">Welcome, '+n+'!</p><p>Solve sums with '+n+' and watch your pup grow.</p><button class="mp-go">Yay!</button>').querySelector(".mp-go").onclick=()=>{close();done?.(id);};};
    p.querySelector(".mp-go").onclick=go;
    p.querySelector(".mp-back").onclick=()=>api.birth(play,done,only,paid);
    $("mpName").addEventListener("keydown",e=>{if(e.key==="Enter")go();});
  }
};
// a new rank reached since the last celebration: title, bones for every rank gained, shown once
function rankUp(play,done){
  const s=load(),p=s.pups[s.cur],r=p?rankOf(s,s.cur):0,was=p?p.rank|0:0;
  if(!p||r<=was){done?.();return;}
  const bones=RANK_BONES*(r-was);p.rank=r;if(!save(s)){done?.();return;}
  try{const b=num(BANK)+bones;localStorage.setItem(BANK,String(b));const el=$("bankN");if(el)el.textContent=b;}catch{}
  play?.(990);
  panel('<div class="mp-glow">'+face(s.cur,2)+'</div><p class="mp-big">'+p.name+' is a '+rankName(r)+'!</p><p>Rank '+r+' '+CLASS[s.cur][0]+'. +'+bones+' <img class="zb" src="village/bone.webp" alt="bones"> Next rank: '+(RANK_EVERY-Math.max(0,grown(s,s.cur)-STEP2)%RANK_EVERY)+' more sums.</p><button class="mp-go">Wow!</button>')
    .querySelector(".mp-go").onclick=()=>{close();done?.();};
}
api.grow=function(play,done){
  const st=api.pending();if(st==null){rankUp(play,done);return;}
  const s=load(),p=s.pups[s.cur];play?.(990);
  panel('<div class="mp-glow">'+face(s.cur,st)+'</div><p class="mp-big">'+p.name+' grew up!</p><p>Now a <b>'+STAGE[st]+'</b> '+CLASS[s.cur][0]+'.'+(st===1?' You can adopt a new baby pup with bones.':'')+'</p><button class="mp-go">Wow!</button>')
    .querySelector(".mp-go").onclick=()=>{api.seen();close();rankUp(play,done);};
};
api.party=function(age,done){
  panel('<p class="mp-big">🎂 Happy birthday!</p><p>You are '+age+' now. New math steps are open!</p><button class="mp-go">Thanks!</button>').querySelector(".mp-go").onclick=()=>{close();done?.();};
};
// the pup list: switch between your pups, or buy a new baby with bones
api.shop=function(play,done){
  const s=load(),bank=num(BANK),can=api.canBuy();
  const p=panel('<p class="mp-big">My pups</p><div class="mp-pick">'+[0,1,2,3].map(id=>{
    const own=s.pups[id];
    return '<button data-id="'+id+'" class="'+(own?"own":"")+(id===s.cur?" cur":"")+'">'+face(id,own?stageOf(s,id):0)+'<b>'+(own?own.name:NAMES[id])+'</b><small>'+CLASS[id][0]+'</small><i>'+
      (own?(id===s.cur?"Out now":STAGE[stageOf(s,id)]+" · tap to play"):can?PRICE+' <img class="zb" src="village/bone.webp" alt="bones"> baby':"Grow "+s.pups[s.cur].name+" to Junior")+'</i></button>';}).join("")+
    '</div><p class="mp-note" role="status">You have '+bank+' <img class="zb" src="village/bone.webp" alt="bones"></p><button class="mp-back">Close</button>');
  p.querySelector(".mp-back").onclick=()=>{close();done?.(false);};
  p.querySelectorAll("[data-id]").forEach(b=>b.onclick=()=>{
    const id=+b.dataset.id,note=p.querySelector(".mp-note");
    if(s.pups[id]){if(id!==s.cur){api.pick(id);play?.(700);}close();done?.(true);return;}
    if(!can){note.textContent="Grow "+s.pups[s.cur].name+" to a Junior first!";play?.(335);return;}
    if(num(BANK)<PRICE){note.textContent="You need "+(PRICE-num(BANK))+" more bones. Play games to earn bones!";play?.(335);return;}
    api.birth(play,ok=>done?.(ok!==false),id,true);
  });
};
// the growth bar over the lounge
api.bar=function(el){
  if(!el)return;const g=api.progress();
  if(!g){el.hidden=true;return;}
  el.hidden=false;
  const pct=g.goal?Math.min(100,Math.round(100*g.sums/g.goal)):g.rankGoal?Math.round(100*g.rankSums/g.rankGoal):100;
  const need=g.stage===0?g.sums+" / "+g.goal+" sums":g.stage===1?Math.min(g.sums,g.goal)+" / "+g.goal+" sums"+(g.stepsGoal?" · steps "+Math.min(g.steps,g.stepsGoal)+" / "+g.stepsGoal+" or Parade badges "+g.badges+" / "+g.badgesGoal+(g.badgeLeft?" ("+g.badgeLeft+" more right)":""):""):"rank "+g.rank+(g.rankName?" "+g.rankName:"")+", next rank "+g.rankSums+" / "+g.rankGoal+" sums";
  el.innerHTML='<b>'+g.name+'</b><small>'+(g.rankName||g.label)+' '+CLASS[g.id][0]+'</small><span class="mp-meter"><i style="width:'+pct+'%"></i></span><em>'+(g.stage>1?'<b>Next rank: '+g.rankSums+' / '+g.rankGoal+' sums</b>':'<b>Next: '+Math.min(g.sums,g.goal)+' / '+g.goal+' sums</b>'+(g.stage===1&&g.stepsGoal?'<span class="mp-or"><u>Steps '+Math.min(g.steps,g.stepsGoal)+'/'+g.stepsGoal+'</u> or <u>Parade badges '+g.badges+'/'+g.badgesGoal+(g.badgeLeft?'<s> · '+g.badgeLeft+' more right</s>':'')+'</u></span>':''))+'</em>';
  el.setAttribute("aria-label",g.name+", "+g.label+", "+need);
};
window.ZMyPup=api;
})();
