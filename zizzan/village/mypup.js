// 12-15 My Pup (review/village_tamagotchi_1215.md, owner decision): the kid raises ONE pup of its own from a baby, like a
// class hero. A pizza box arrives, the kid picks one of the four, names it, and it grows only through math:
//   stage 0 Baby -> 1 Junior at 30 sums -> 2 Grown at 300 sums AND 2 new math steps (closed-test numbers, to be re-set
//   from test data). Sums = problems finished with that pup out (ZPack games) + village sums, counted from its birth day.
// Other pups stay in the village as friends and still visit and play.
// 12-17 adoption policy (api.adoption): the first pup is free (any breed), the second costs PRICE bones (no Junior step),
// the third and fourth need window.ZFamily.owned(). A pup once adopted stays adopted, with its name and growth.
// No hunger meter, no punishment: a pup never shrinks, gets sick or leaves.
(() => {
"use strict";
const KEY="zizzan:mypup:v1",BANK="tp_coin_app",PRICE=150,STEP1=30,STEP2=300,LEVELS2=2;
const NAMES=["Olive","Dough","Roni","Cheddar"],FILE=["olive","dough","roni","cheddar"];
// default pup names shown to the child: Korean on a Korean page, English otherwise (saved nicknames and ids untouched)
const NAMES_KO=["올리브","도우","로니","체다"],nameOf=id=>(document.documentElement.lang==="ko"?NAMES_KO:NAMES)[id];
// 12-19 names on screen: a nickname the kid typed is shown as typed. A pup that was never renamed (saved name = the
// English or the Korean default) shows the default of the screen language. NAMES stays the saved / technical name.
// shown() also cleans the saved text, so a name from an old save or a restored backup is safe inside innerHTML.
const shown=(id,name)=>{const t=clean(name);return !t||t===NAMES[id]||t===NAMES_KO[id]?nameOf(id):t;};
const CLASS=[["Strategist","Spots patterns."],["Guardian","Stands watch."],["Trail Scout","Finds the way."],["Team Buddy","Rallies friends."]];
const STAGE=["Baby","Junior","Grown"],MUL=[.55,.76,1];
// lounge height of a baby / junior (same scale as lounge.js size); babies are all about one size, Dough only a bit bigger
// 12-16 about 25% bigger (the pup looked lost in the room on a 390x844 phone). Dough the Jindo is always the biggest,
// black Roni the smallest, Cheddar a little above Roni. Every pup only grows: baby < junior < grown (lounge.js size:
// Olive .23, Dough .4, Roni .17, Cheddar .18).
// 12-17: Roni and Cheddar looked the same as a baby and as a junior (13% -> 15% and 14.5% -> 16.2% of the room).
// The grown sizes are fixed by earlier owner calls (Cheddar .18, Roni the smallest at .17), so the babies of these
// two are a little smaller and the juniors a little bigger: Roni .115 / .155 / .17, Cheddar .125 / .165 / .18.
const KIDH=[[.18,.22,.145,.155],[.23,.32,.165,.175]];   // 12-17 대표님 "강아지 조금 더 크게": babies +20-25%, juniors stay under grown (PUPS size in lounge.js)
const $=id=>document.getElementById(id);
const today=()=>{const d=new Date();return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate();};
const num=k=>{try{return Math.max(0,parseInt(localStorage.getItem(k),10)||0);}catch{return 0;}};
function load(){try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.pups)return s;}catch{}return {cur:-1,pups:{}};}
function save(s,expected){
  try{
    const value=JSON.stringify(s);
    // Only null guarantees this attempt has not written anything. A failed readback must never earn a second point.
    if(localStorage.getItem(KEY)!==expected)return null;
    localStorage.setItem(KEY,value);
    if(localStorage.getItem(KEY)!==value)return false;
  }catch{return false;}
  try{window.ZGrowth?.refresh();}catch{}
  return true;
}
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
// 12-16 a pup grows on sums the kid gets right on the FIRST try (p.ok: zizzan-bridge.js logAnswer in the games, solved()
// in the village). Before, every finished problem counted, so a pup grew just as fast on wrong answers. Growth made
// under the old rule is kept as it was (p.kept, fixed once per pup by keepOld); a pup never shrinks.
function grown(s,id){const p=s.pups[id];if(!p)return 0;return p.fx?(p.kept|0)+(p.ok|0):Math.max(0,packTotal(id)-p.base)+(p.extra|0);}
function keepOld(){
  if(!window.ZPack)return;
  const {raw,s}=readPups(),ids=Object.keys(s.pups).filter(k=>s.pups[k]&&!s.pups[k].fx);if(!ids.length)return;
  ids.forEach(k=>{const p=s.pups[k];p.kept=Math.max(0,packTotal(+k)-(p.base|0))+(p.extra|0);p.ok=0;p.fx=1;});
  return save(s,raw)===true;
}
// 12-16: the top math step is 19, so a pup adopted at step 18 or 19 could never climb 2 more steps and stayed a Junior
// for ever. Steps needed = min(2, 19 - start). The bar and the stage both use stepsNeed().
// 12-16c: ages 10-12 have more steps (22 / 25 / 27, grades 4-6), so the top is read from the home age.
const topStep=()=>window.ZPlacement?.band()?.top||19;
const stepsNeed=p=>Math.max(0,Math.min(LEVELS2,topStep()-(parseInt(p.start,10)||0)));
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
  const {raw,s}=readPups(),ids=Object.keys(s.pups).filter(k=>s.pups[k]&&!s.pups[k].ppr);if(!ids.length)return;
  let L=[];try{L=JSON.parse(localStorage.getItem("zizzan:log")||"[]");}catch{}
  if(!Array.isArray(L))L=[];
  ids.forEach(k=>{
    const p=s.pups[k],b=dayN(p.born),others=Object.keys(s.pups).filter(o=>o!==k).map(o=>dayN(s.pups[o]&&s.pups[o].born));
    const n=b?L.filter(r=>{if(!r||r.g!=="parade"||!r.ok)return false;const d=dayN(r.d);return d>=b&&others.every(o=>o>d);}).length:0;
    const z=window.ZPack.read(+k);
    p.pp=Math.max(p.pp|0,Math.min(n,z.scores[0]|0,Math.max(0,z.total-(p.base|0))));p.ppr=1;
  });
  save(s,raw);
}
// Do not rewrite an older save when this page cannot finish the growth migration.
const growth=window.ZGrowth;
if(!growth)return;
try{retro();}catch{}
try{keepOld();}catch{}
function stageOf(s,id){
  const p=s.pups[id];if(!p)return -1;
  const n=grown(s,id),up=levelBest()-p.start;
  const now=n>=STEP2&&(up>=stepsNeed(p)||badgesOf(p)>=PBN)?2:n>=STEP1?1:0;
  return Math.max(now,Math.min(2,Math.max(0,p.seen|0)));   // a stage already celebrated is never taken back
}
growth.migrate();
const rankName=r=>growth.titles[r]||"";
const family=()=>{try{return window.ZFamily?.owned()===true;}catch{return false;}};
const open=how=>how==="free"||how==="bones"||how==="family";   // adoption() answers that let the kid adopt now
const ACTIVE="zizzan:pack:v1:active";
// A failed read is not evidence that the first (free) slot is empty.
function readPups(){
  const raw=localStorage.getItem(KEY);
  const s=raw===null?{cur:-1,pups:{}}:JSON.parse(raw);
  const record=p=>p && typeof p==="object" && !Array.isArray(p);
  if(!record(s?.pups)||!Object.keys(s.pups).every(k=>/^[0-3]$/.test(k)&&record(s.pups[k])))throw Error("invalid pups");
  if(!Number.isInteger(s.cur) || (Object.keys(s.pups).length ? !s.pups[s.cur] : s.cur!==-1))throw Error("invalid selection");
  return {raw,s};
}
// An unavailable or invalid selection cannot be edited. Keep the original value for the final comparison.
function currentPup(){
  try{const {raw,s}=readPups();return {raw,s,p:s.pups[s.cur]};}
  catch{return {};}
}
function adoptionFor(s,id){
  if(!Number.isInteger(id)||id<0||id>3)return "invalid";
  if(s.pups[id])return "owned";
  const n=Object.keys(s.pups).length;
  // 12-21 대표님 "열어야지": test APKs (build-app --test) open all four pups without bones or a purchase.
  if(n>0&&window.ZZ_BUILD?.test)return "family";
  return n===0?"free":n===1?"bones":family()?"family":"friend";
}
// A naming screen can stay open while a second window adopts a pup or spends bones.
// A restored pup may share its name with the original. Growth alone can change while naming.
function readOffer(){
  try{
    const {s,raw}=readPups(), ids=[0,1,2,3];
    let bank;try{bank=localStorage.getItem(BANK);}catch{} // Only a paid adoption requires a readable balance.
    return {s,raw,how:ids.map(id=>adoptionFor(s,id)),bank,
      // The first offer can precede age selection. A missing age and a failed read differ.
      age:s.cur===-1?localStorage.getItem("zizzan:age"):undefined,
      active:window.ZPack?localStorage.getItem(ACTIVE):null,
      pups:JSON.stringify(ids.map(id=>{
        const p=s.pups[id];
        return p?[p.name||"",p.born||"",p.base,p.start]:null;
      }))};
  }catch{return null;}
}
function sameOffer(a,b,id){
  return a&&b&&Number.isInteger(id)&&id>=0&&id<4&&a.s.cur===b.s.cur&&a.pups===b.pups&&a.how[id]===b.how[id]&&
    a.age===b.age&&(a.how[id]==="owned"||a.active===b.active)&&(a.how[id]!=="bones"||a.bank===b.bank);
}
const changedOffer=()=>document.documentElement.lang==="ko"?
  "강아지나 뼈다귀가 달라졌어요. 다시 골라 주세요.":"Your pups or bones changed. Please choose again.";
let partialSave=false;
const checkPups=()=>document.documentElement.lang==="ko"?
  "저장을 마치지 못했어요. 어른과 함께 강아지와 뼈다귀를 확인해요.":
  "Saving stopped partway. Check your pups and bones with a grown-up.";
function restoreChoice(key,old,value,owner){
  for(let attempt=0;attempt<2;attempt++){
    try{
      const current=localStorage.getItem(key);
      if(current===old)return true;
      if(current!==value)return false;
      // Another tab can restore a different child with the same age or selected pup.
      if((key===ACTIVE||key==="zizzan:age")&&owner!==undefined&&localStorage.getItem(KEY)!==owner)return false;
      if(old===null)localStorage.removeItem(key);
      else localStorage.setItem(key,old);
      if(localStorage.getItem(key)===old)return true;
    }catch{}
  }
  return false;
}
// Village and game selection must agree before taking any bones. Restore only
// writes that still match this attempt, including writes that threw afterwards.
function selectPup({raw,s,active,age},id,bank,newAge){
  const done=[];
  let owner;
  s.cur=id;
  try{
    if(age!==undefined&&localStorage.getItem("zizzan:age")!==age)return false;
    const changes=[[KEY,raw,JSON.stringify(s)]];
    if(age!==undefined||newAge!==undefined)owner=changes[0][2];
    if(window.ZPack)changes.push([ACTIVE,active===undefined?localStorage.getItem(ACTIVE):active,String(id)]);
    if(bank!==undefined)changes.push([BANK,bank,String(Number(bank)-PRICE)]);
    if(newAge!==undefined)changes.push(["zizzan:age",null,newAge]);
    // A read-only comparison at the end uses the same guarded rollback as the writes.
    else if(age!==undefined)changes.push(["zizzan:age",age,age]);
    for(const change of changes){
      const [key,old,value]=change;
      if(localStorage.getItem(key)!==old)throw Error("changed");
      if(value===old)continue;
      done.push(change);
      if(key===ACTIVE){
        if(!window.ZPack.choose(id))throw Error("buddy");
      }else localStorage.setItem(key,value);
      if(localStorage.getItem(key)!==value)throw Error("not saved");
    }
    try{growth.refresh();}catch{}
    // Recheck the profile after refreshing, immediately before welcoming the child.
    if(owner!==undefined&&(localStorage.getItem("zizzan:age")!==(newAge??age)||
        (window.ZPack&&localStorage.getItem(ACTIVE)!==String(id))||localStorage.getItem(KEY)!==owner)){
      partialSave=true;
      return false;
    }
  }catch{
    for(const change of done.reverse()){
      if(restoreChoice(...change,owner))continue;
      partialSave=true;
      // Never undo the adoption while its payment may still be recorded.
      if(change[0]===BANK)break;
    }
    if(partialSave)try{growth.refresh();}catch{}
    return false;
  }
  if(bank!==undefined){const el=$("bankN");if(el)el.textContent=Number(bank)-PRICE;}
  return true;
}
let shopArgs=null;   // [play,done] while the pup list is on screen, so "familychange" can draw it again
const api={
  names:NAMES,defaultName:nameOf,classes:CLASS,price:PRICE,
  state:load,
  has(){return load().cur>=0;},
  current(){const s=load();return s.cur;},
  stage(id){return stageOf(load(),id);},
  // lounge.js: how to draw pup id (null = its normal grown-up pictures)
  // 12-16 lounge.js keeps this object between storage checks, so img is read live (the picture may load later)
  // Number Fetch: grown Olive, Dough and Cheddar have no plain running picture of their own (two of them already hold a ball).
  running(id){const img=pic(id,1,"run"),sit=pic(id,1,"happy");return img&&sit?{img,h:img.height/sit.height}:null;},
  look(id){const s=load(),st=Math.max(0,stageOf(s,id));if(st>=2)return null;return {stage:st,get img(){return pic(id,st);},h:KIDH[st][id],pose:p=>pic(id,st,p)};},   // not adopted yet = still a baby
  progress(id=load().cur){
    try{retro();}catch{}
    const s=load(),p=s.pups[id];if(!p)return null;
    const n=grown(s,id),st=stageOf(s,id),up=Math.max(0,levelBest()-p.start);
    const path=growth.view(id),rank=path.rank;
    return {id,name:shown(id,p.name),stage:st,label:STAGE[st],sums:n,goal:st===0?STEP1:st===1?STEP2:0,steps:up,stepsGoal:st===1?stepsNeed(p):0,
      badges:badgesOf(p),badgesGoal:st===1?PBN:0,badgeLeft:badgesOf(p)<PBN?PB-(p.pp|0)%PB:0,
      rank,rankName:rank?rankName(rank):"",rankSums:path.points,rankGoal:path.goal};
  },
  solved(first,owner){   // Only independent first attempts grow a pup.
    if(first===false)return true;
    try{
      if(keepOld()===false)return false;
      const {raw,s}=readPups(),id=s.cur;
      if(owner!==undefined&&id!==owner)return false;
      if(id<0)return true;
      const p=s.pups[id];
      if(window.ZPack&&!p.fx)return false; // a legacy save arrived after keepOld()
      p.ok=(p.ok|0)+1;
      const saved=save(s,raw);
      if(saved!==null)return saved;
      // Reapply once to the original pup, preserving the other tab's selection and any new adoption.
      // localStorage cannot make the final comparison and write atomic.
      const newer=readPups(),same=newer.s.pups[id];
      if(!same||["name","born","base","start","fx"].some(k=>same[k]!==p[k]))return false;
      same.ok=(same.ok|0)+1;
      return save(newer.s,newer.raw)===true;
    }catch{return false;}
  },
  // 12-16 tricks the kid taught this pup (village.js): up to 3 move lists, kept with the pup
  tricks(id=load().cur){const p=load().pups[id];return p&&Array.isArray(p.tricks)?p.tricks.filter(Array.isArray).slice(0,3):[];},
  learn(seq){
    const {raw,s,p}=currentPup();if(!p)return false;
    const t=Array.isArray(p.tricks)?p.tricks.filter(Array.isArray):[];if(t.length>=3)return false;
    t.push(seq);p.tricks=t;return save(s,raw)===true;
  },
  // a stage reached but not celebrated yet
  pending(){const s=load(),p=s.pups[s.cur];if(!p)return null;const st=stageOf(s,s.cur);return st>(p.seen|0)?st:null;},
  seen(owner){
    const {raw,s,p}=currentPup();if(!p||(owner!==undefined&&owner!==s.cur))return false;
    p.seen=stageOf(s,s.cur);return save(s,raw)===true;
  },
  // "owned" | "free" | "bones" | "family" | "friend" | "invalid"
  adoption(id){
    try{return adoptionFor(readPups().s,id);}catch{return "invalid";}
  },
  // Derive the price from exactly the record we are about to change.
  adopt(id,name,freeOnly=false,newAge,offer){
    partialSave=false;
    try{
      const data=offer?readOffer():readPups();
      if(offer&&!sameOffer(offer,data,id))return false;
      const s=data.s,how=offer?data.how[id]:adoptionFor(s,id);
      if(!open(how)||(freeOnly&&how!=="free"))return false;
      if(newAge!==undefined&&(how!=="free"||typeof newAge!=="string"||!/^(?:[6-9]|1[0-2])$/.test(newAge)))return false;
      let bank;
      if(how==="bones"){
        bank=offer?data.bank:localStorage.getItem(BANK);
        if(!/^\d+$/.test(bank)||!Number.isSafeInteger(Number(bank))||Number(bank)<PRICE)return false;
      }
      const nick=clean(name);
      s.pups[id]={name:!nick||nick===NAMES_KO[id]?NAMES[id]:nick,base:packTotal(id),extra:0,start:levelBest(),born:today(),seen:0,pp:0,ppr:1,kept:0,ok:0,fx:1};
      growth.init(s.pups[id]);
      let first=false;try{first=Object.keys(s.pups).length===1&&!localStorage.getItem("zizzan:log")&&!localStorage.getItem(BANK);}catch{}
      const ok=selectPup(data,id,bank,newAge);
      if(ok&&first)try{localStorage.setItem("zizzan:new",String(Date.now()));}catch{}   // nothing played or earned before: a new child, so the home screen opens up piece by piece (home.js newKid)
      return ok;
    }catch{return false;}
  },
  label(id){const p=load().pups[id];return p?shown(id,p.name):nameOf(id);},   // name to show for pup id (home closet)
  pick(id){
    partialSave=false;
    try{
      const data=readPups();
      return adoptionFor(data.s,id)==="owned"&&selectPup(data,id);
    }catch{return false;}
  },
  canBuy(){return api.has()&&[0,1,2,3].some(id=>open(api.adoption(id)));},   // another pup can be adopted now
  buy(){return false;},   // bones are only taken inside adopt(); kept so an old caller does not break
  hungryToday(){
    const {raw,s,p}=currentPup(),day=today();if(!p||s.hungry===day)return false;
    s.hungry=day;return save(s,raw)===true;
  },
  // 12-15: the age picked on day one used to stay forever (a 6-year-old stuck at step 4). One year after the age is first
  // seen, it goes up by one (max 12); a parent can still change it any time on the home screen.
  birthday(){
    const key="zizzan:age",stamp="zizzan:ageAt",year=365*864e5;
    let raw,at,nextAge,nextDate,touchedAge=false;
    try{
      raw=localStorage.getItem(key);at=localStorage.getItem(stamp);
      if(!/^(?:[6-9]|1[0-2])$/.test(raw))return false;
      if(at===null){localStorage.setItem(stamp,String(Date.now()));return false;}
      if(+raw===12||!Number.isSafeInteger(+at)||+at<=0||Date.now()-Number(at)<year)return false;
      nextAge=String(+raw+1);nextDate=String(+at+year);
      // Advance the anniversary first. A failed age update must not repeat at every visit.
      if(localStorage.getItem(stamp)!==at)return false;
      localStorage.setItem(stamp,nextDate);
      if(localStorage.getItem(stamp)!==nextDate||localStorage.getItem(key)!==raw)throw Error("changed");
      touchedAge=true;
      localStorage.setItem(key,nextAge);
      if(localStorage.getItem(key)!==nextAge||localStorage.getItem(stamp)!==nextDate)throw Error("changed");
      return +nextAge;
    }catch{
      if(nextDate){
        if(touchedAge)restoreChoice(key,raw,nextAge);
        // A second window or a failed rollback may have left the new age in place.
        try{if(localStorage.getItem(key)!==nextAge)restoreChoice(stamp,at,nextDate);}catch{}
      }
      return false;
    }
  }
};
// ---------- screens (inside the village dialog) ----------
function face(id,stage){
  // 12-17 use the baby / junior file itself: the picture loads lazily, so the first picker showed grown art shrunk (tiny)
  if(stage<2)return '<img alt="" src="village/mypup/'+FILE[id]+'_'+(stage?'junior':'baby')+'.webp">';
  return '<img alt="" class="small" style="--m:'+MUL[Math.max(0,stage)]+'" src="village/'+["olive_sit","dough_wag","roni_nip","cheddar_sit"][id]+'.webp">';
}
function cushion(id,stage){
  return '<span class="mp-cushion">'+face(id,stage)+'</span>';
}
let returnTo=null, covered=[];
function cancelPanel(e){
  const back=$("myPup").querySelector(".mp-back, .mp-later");
  if(back){e.preventDefault();back.click();}
}
function panel(html){
  shopArgs=null;
  const el=$("myPup"), village=$("village");
  if(el.hidden){
    returnTo=document.activeElement;
    covered=[...el.parentElement.children,village.querySelector(".v-menu")].filter(n=>n&&n!==el&&!n.inert);
    covered.forEach(n=>n.inert=true);
    village.addEventListener("cancel",cancelPanel);
    village.addEventListener("close",close);
  }
  el.innerHTML='<div class="mp-card">'+html+'</div>';el.hidden=false;el.scrollTop=0;
  const heading=el.querySelector(".mp-big"), first=el.querySelector("input, button");
  heading.id="mpHeading";
  el.setAttribute("aria-modal","true");el.setAttribute("aria-labelledby",heading.id);
  // Leave the touch keyboard closed until the child chooses to edit the suggested name.
  if(first.tagName==="INPUT"&&matchMedia("(pointer: coarse)").matches){
    heading.tabIndex=-1;heading.focus({preventScroll:true});
  }else{
    first.focus({preventScroll:true});
    if(first.tagName==="INPUT")first.select();
  }
  return el;
}
function close(event){
  const el=$("myPup"), village=$("village");
  // A native close event can arrive after a new delivery has already opened.
  if(event&&village.open)return;
  shopArgs=null;
  el.hidden=true;el.innerHTML="";
  covered.forEach(n=>n.inert=false);covered=[];
  village.removeEventListener("cancel",cancelPanel);
  village.removeEventListener("close",close);
  if(village.open)(returnTo?.isConnected&&village.contains(returnTo)?returnTo:$("vClose")).focus({preventScroll:true});
  returnTo=null;
}
api.dismiss=close;
/* 12-18 playtest: Korean names ("보리") were wiped to the default name, so Hangul syllables are kept too */
function clean(t){return String(t||"").replace(/[^A-Za-z\uAC00-\uD7A3 ]/g,"").replace(/\s+/g," ").trim().slice(0,12);}
// birth: shaking pizza box -> four babies -> pick -> name
api.birth=function(play,done,only,later,offer=readOffer()){   // later: opened from the pup list, so it can be put off. Bones are taken by adopt().
  // without `only` this is the first, free pup (any breed); with it, that pup must be open to adopt right now
  const list=(only!=null?[only]:[0,1,2,3]).filter(id=>only!=null?open(offer?.how[id]):offer?.how[id]==="free");
  if(!list.length){done?.(false);return;}
  const el=panel('<p class="mp-big">A pizza delivery… for you?</p><button class="mp-box" aria-label="Open the pizza box"><span>🍕</span><b>ZIZZAN PIZZA</b></button><p>Tap the box!</p>'+(later?'<button class="mp-back">Not now</button>':''));
  if(later)el.querySelector(".mp-back").onclick=()=>{close();done?.(false);};
  el.querySelector(".mp-box").onclick=()=>{
    play?.(880);
    if(list.length===1)return name(list[0]);
    const p=panel('<p class="mp-big">Puppies! Pick your very own pup.</p><div class="mp-pick mp-first">'+list.map(id=>
      '<button data-id="'+id+'">'+cushion(id,0)+'<b>'+nameOf(id)+'</b><small>'+CLASS[id][0]+'</small><i>'+CLASS[id][1]+'</i></button>').join("")+'</div>'+(later?'<button class="mp-back">Not now</button>':''));
    p.querySelectorAll("[data-id]").forEach(b=>b.onclick=()=>{play?.(700);name(+b.dataset.id);});
    if(later)p.querySelector(".mp-back").onclick=()=>{close();done?.(false);};   // 12-18 playtest: the pick screen had no way out
  };
  function name(id){
    const p=panel(cushion(id,0)+'<p class="mp-big">Name your '+CLASS[id][0]+'!</p><input id="mpName" maxlength="12" autocomplete="off" spellcheck="false" value="'+nameOf(id)+'" aria-label="Pup name" aria-describedby="mpNameNote"><p id="mpNameNote" role="status"></p><button class="mp-go">Done</button><button class="mp-back">Back</button>');
    const field=$("mpName");
    let dismiss;
    const go=()=>{
      if(!field||field!==$("mpName"))return;
      if(dismiss)return dismiss();
      const n=clean(field.value)||nameOf(id);
      if(!api.adopt(id,n,only==null,undefined,offer)){
        if(partialSave){
          $("mpNameNote").textContent=checkPups();
          // The charge and pup can both persist even when the last write throws.
          // Only acknowledge that exact purchase. Never run it a second time.
          const saved=readOffer();
          if(offer?.how[id]==="bones"&&saved?.s.cur===id&&saved.active===String(id)&&
             saved.s.pups[id].name===(n===NAMES_KO[id]?NAMES[id]:n)&&saved.bank===String(Number(offer.bank)-PRICE)){
            p.querySelector(".mp-big").textContent="My pups";
           field.readOnly=true;
            p.querySelector(".mp-go").hidden=true;
            const back=p.querySelector(".mp-back");
            back.textContent="Close";back.setAttribute("aria-describedby","mpNameNote");
            back.onclick=dismiss=()=>{
              if(field!==$("mpName"))return;
              const now=readOffer();
              close();done?.(now?.raw===saved.raw&&now.active===saved.active&&now.bank===saved.bank?id:false);
            };
            back.focus({preventScroll:true});
          }
          return;
        }
        const now=readOffer();
        if(!now){$("mpNameNote").textContent="Could not save. Please check your storage and try again.";return;}
        if(offer?.how[id]==="free"&&now.how[id]==="free"&&offer.age!==now.age){
          $("mpNameNote").textContent=document.documentElement.lang==="ko"?
            "나이가 달라졌어요. 다시 시작해 주세요.":"Your age changed. Please start again.";
          return;
        }
        if(!sameOffer(offer,now,id)){$("mpNameNote").textContent=changedOffer();return;}
        const how=api.adoption(id);
        if(!open(how)){close();done?.(false);return;}
        if(how==="bones"){
          const need=PRICE-num(BANK);
          $("mpNameNote").textContent=need>0?"You need "+need+" more bones. Play games to earn bones!":"Could not save. Your bones were not spent.";
        }else $("mpNameNote").textContent="Could not save. Please check your storage and try again.";
        return;
      }
      play?.(990);
      panel('<div class="mp-glow">'+cushion(id,0)+'</div><p class="mp-big">Welcome, '+n+'!</p><p>Solve sums with '+n+' and watch your pup grow.</p><button class="mp-go">Yay!</button>').querySelector(".mp-go").onclick=()=>{
        // Reuse the decoded portrait when moving from the welcome card into the room.
        const baby=el.querySelector(".mp-glow img");
        if(baby?.naturalWidth){baby.remove();art[FILE[id]+"_baby"]=baby;}
        close();done?.(id);
      };
    };
    p.querySelector(".mp-go").onclick=go;
    p.querySelector(".mp-back").onclick=()=>{
      if(sameOffer(offer,readOffer(),id))return api.birth(play,done,only,later,offer);
      close();done?.(false);
    };
    $("mpName").addEventListener("keydown",e=>{
      if(e.key!=="Enter"||e.isComposing||e.keyCode===229)return;
      e.preventDefault();go();
    });
  }
};
// Each earned role is celebrated once. No repeat currency.
function rankUp(play,done){
  const {raw,s,p}=currentPup(),g=p&&growth.view(s.cur);
  if(!p||!g.rank||g.rank<=Math.max(p.rank|0,p.journal?.legacy||0)){done?.();return;}
  p.rank=g.rank;if(!save(s,raw)){done?.();return;}
  play?.(990);
  panel('<div class="mp-glow">'+cushion(s.cur,2)+'</div><p class="mp-big">'+shown(s.cur,p.name)+' is a '+g.title+'!</p><p>'+g.role+' · '+g.talent+'</p><p>New activity · '+g.move+'</p><button class="mp-go">Try it</button><button class="mp-later">Later</button>')
    .querySelector(".mp-go").onclick=()=>{close();done?.();window.ZTraining?.open(s.cur);};
  $("myPup").querySelector(".mp-later").onclick=()=>{close();done?.();};
}
api.grow=function(play,done){
  const st=api.pending();if(st==null){rankUp(play,done);return;}
  const s=load(),p=s.pups[s.cur];if(!p||stageOf(s,s.cur)!==st){done?.();return;}play?.(990);
  panel('<div class="mp-glow">'+cushion(s.cur,st)+'</div><p class="mp-big">'+shown(s.cur,p.name)+' grew up!</p><p>Now a <b>'+STAGE[st]+'</b> '+CLASS[s.cur][0]+'.</p><button class="mp-go">Wow!</button>')
    .querySelector(".mp-go").onclick=()=>{const ok=api.seen(s.cur);close();if(ok)rankUp(play,done);else done?.();};
};
api.party=function(age,done){
  panel('<p class="mp-big">🎂 Happy birthday!</p><p>You are '+age+' now. New math steps are open!</p><button class="mp-go">Thanks!</button>').querySelector(".mp-go").onclick=()=>{close();done?.();};
};
// the pup list: switch between your pups, or adopt another one (see api.adoption). A pup that cannot be adopted
// is simply a friend: no price, no link.
api.shop=function(play,done){
  const offer=readOffer(),s=offer?.s||{cur:-1,pups:{}},bank=Math.max(0,parseInt(offer?.bank,10)||0);
  const p=panel('<p class="mp-big">My pups</p><div class="mp-pick">'+[0,1,2,3].map(id=>{
    const own=s.pups[id],how=offer?.how[id];
    return '<button data-id="'+id+'" class="'+(own?"own":"")+(id===s.cur?" cur":"")+'">'+cushion(id,own?stageOf(s,id):0)+'<b data-noko>'+(own?shown(id,own.name):nameOf(id))+'</b><small>'+CLASS[id][0]+'</small><i class="'+(how==="bones"?"mp-price":"")+'">'+
      (own?(id===s.cur?"Out now":STAGE[stageOf(s,id)]+" · tap to play"):how==="bones"?PRICE+' <img class="zb" width="24" height="18" src="village/bone.webp" alt="bones">':how==="friend"?"Friend":"New baby")+'</i></button>';}).join("")+
    '</div><p class="mp-note" role="status">You have '+bank+' <img class="zb" width="24" height="18" src="village/bone.webp" alt="bones"></p><button class="mp-back">Close</button>');
  shopArgs=[play,done];
  p.querySelector(".mp-back").onclick=()=>{close();done?.(false);};
  p.querySelectorAll("[data-id]").forEach(b=>b.onclick=()=>{
    const id=+b.dataset.id,now=readOffer(),note=p.querySelector(".mp-note");
    if(!now){note.textContent=checkPups();return;}
    const refresh=message=>{
      api.shop(play,done);
      p.querySelector(".mp-note").textContent=message;
      p.querySelector('[data-id="'+id+'"]').focus({preventScroll:true});
    };
    if(!sameOffer(offer,now,id))return refresh(changedOffer());
    const how=now.how[id];
    if(how==="owned"){
      const changed=id!==now.s.cur;
      partialSave=false;
      if(!selectPup(now,id)){
        // A failed rollback can change the selected pup. Show what is saved before the next tap.
        if(partialSave)return refresh(checkPups());
        note.textContent="Could not save. Please check your storage and try again.";return;
      }
      if(changed)play?.(700);
      close();done?.(true);return;
    }
    if(how==="friend"){note.textContent=nameOf(id)+" is your friend. Friends visit and play in the village!";play?.(700);return;}
    if(how==="bones"&&now.bank===undefined){note.textContent=checkPups();return;}
    if(how==="bones"&&bank<PRICE){note.textContent="You need "+(PRICE-bank)+" more bones. Play games to earn bones!";play?.(335);return;}
    if(!open(how))return;
    api.birth(play,ok=>done?.(ok!==false),id,true,offer);
  });
};
window.addEventListener("familychange",()=>{if(shopArgs&&!$("myPup").hidden)api.shop(...shopArgs);});
// the growth bar over the lounge
// 12-25 a bar with anything in it shows it (300 sums to Grown: one sum was a third of a percent), and only a pup that is ready to grow has
// a full one: with the sums done but the math steps still to climb it stops just short. The plus: sums since the bar was last shown.
const fill=(n,goal,ready=true)=>n<=0||!goal?0:Math.max(9,Math.min(ready?100:94,Math.floor(100*n/goal)));
let plusFor=-1,plusUntil=0;
function gained(g){
  const now=g.id+":"+(g.stage===2?g.rankSums:g.sums);let last="";
  try{last=sessionStorage.getItem("zizzan:bar")||"";sessionStorage.setItem("zizzan:bar",now);}catch{}
  const [id,n]=last.split(":").map(Number);
  if(last&&id===g.id&&(g.stage===2?g.rankSums:g.sums)>n){plusFor=g.id;plusUntil=Date.now()+3200;}
  return plusFor===g.id&&Date.now()<plusUntil;
}
api.bar=function(el){
  if(!el)return;const g=api.progress();
  if(!g){el.hidden=true;return;}
  el.hidden=false;
  const plus=pct=>grew?'<em class="mp-plus" aria-hidden="true" style="left:'+Math.max(6,pct)+'%">+</em>':"",grew=!!el.offsetWidth&&gained(g);
  if(grew)setTimeout(()=>{if(Date.now()>=plusUntil)el.querySelector(".mp-plus")?.remove();},3250);
  if(g.stage===2){
    const path=growth.view(g.id);
    const pct=path.goal?fill(path.points,path.goal):100;
    el.innerHTML='<b data-noko></b><small></small><span class="mp-goal"><span class="mp-meter"><i style="width:'+pct+'%"></i></span>'+plus(pct)+'</span>';
    el.firstChild.textContent=g.name;
    el.querySelector("small").textContent=path.title+" · "+path.role;
    el.setAttribute("aria-label",g.name+", "+path.title+", "+path.hint+". Choose pup");
    return;
  }
  const pct=fill(g.sums,g.goal,g.stage===0||g.steps>=g.stepsGoal||g.badges>=g.badgesGoal);
  const need=g.stage===0?g.sums+" / "+g.goal+" sums":g.stage===1?Math.min(g.sums,g.goal)+" / "+g.goal+" sums"+(g.stepsGoal?" · steps "+Math.min(g.steps,g.stepsGoal)+" / "+g.stepsGoal+" or Parade badges "+g.badges+" / "+g.badgesGoal+(g.badgeLeft?" ("+g.badgeLeft+" more right)":""):""):"rank "+g.rank+(g.rankName?" "+g.rankName:"")+", next rank "+g.rankSums+" / "+g.rankGoal+" sums";
  el.innerHTML='<b data-noko>'+g.name+'</b><small>'+(g.rankName||g.label)+' '+CLASS[g.id][0]+'</small><span class="mp-goal"><span class="mp-meter"><i style="width:'+pct+'%"></i>'+'</span>'+plus(pct*.7)+(g.stage<2?face(g.id,g.stage+1):'')+'</span>';   // 12-24 no number of sums still to do on the first screen: My story has it (pack/story.js)
  el.setAttribute("aria-label",g.name+", "+g.label+", "+need);
};
window.ZMyPup=api;
})();
