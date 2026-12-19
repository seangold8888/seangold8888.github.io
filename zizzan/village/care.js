// 12-15 Tamagotchi-style care (one pup: the one the kid raises) for the Pizza Lounge (review/village_tamagotchi_1215.md §6, 대표님 "똥도 치워야 되고, 물도, 약도, 씻겨야").
// Needs pile up in real time: poop on the floor, an empty water bowl, dusty pups, and a pup that gets sick when the room is
// left messy or dry. Poop is scooped for free; water, soap and medicine come only from math: every 10 right answers
// (first try, any game or the village) give one item, the kind the room needs most. No death, no pup leaves: a sick pup lies down.
(() => {
"use strict";
const KEY="zizzan:care:v1",LOG="zizzan:log",HR=3600e3;
const POOP_EVERY=3*HR,MAX_POOP=5,WATER_LASTS=6*HR,DIRTY_AFTER=24*HR,SICK_POOPS=3,SICK_DRY=4*HR,SAFE_AFTER_CURE=6*HR;
// 12-16: 3 sums an item and 3 of each on the shelf meant the shelf was full after about 30 sums and math stopped mattering
// for care (a full play-through earned about 160 items for a need of 2 or 3 a day). Now 10 first-try right answers an item
// and 2 of each: one day of care (water + bath) is about 20 right answers.
const PER_ITEM=10,CAP=2,KINDS=["water","soap","med"];
// 12-19 대표님 "추천안대로" (review/econ_1219): kids who play less or miss more ran out of care items (14-20% of needs).
// With an empty shelf, a needed item can be bought for BUY bones (bones are math too). Only when it is needed right now.
const BUY=20,BANK="tp_coin_app";
const bones=()=>{try{return Math.max(0,parseInt(localStorage.getItem(BANK),10)||0);}catch{return 0;}};
// the pup being raised (mypup.js), else the pack's active pup
const me=()=>{const m=window.ZMyPup?.current?.();if(m>=0&&m<4)return m;let a=1;try{a=parseInt(localStorage.getItem("zizzan:pack:v1:active"),10);}catch{}return a>=0&&a<4?a:1;};
const day=t=>{const d=new Date(t);return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate();};
function rightByDay(){
  let L=[];try{L=JSON.parse(localStorage.getItem(LOG)||"[]");}catch{}
  const by={};for(const r of Array.isArray(L)?L:[])if(r&&r.ok===1&&r.d)by[r.d]=(by[r.d]|0)+1;
  return by;
}
// a free floor spot: not under the front pup, the bowls, the corner cushion (12-15) or the pizza boxes (lounge.js FRONT, plate, CUSHION, BOXES)
const spot=()=>{for(let i=0;;i++){const u=.16+Math.random()*.68,v=.62+Math.random()*.24;
  if(i>30||!((Math.abs(u-.5)<.16&&v>.7)||(u<.34&&v<.66)||(u>.64&&v>.66)))return {u:+u.toFixed(3),v:+v.toFixed(3)};}};
// 12-16: care starts only once the kid has picked a pup (mypup.js). Before that the lounge made the state for the
// default pup (Dough), so Dough got the first dusty coat and the pup the kid chose never got its first bath.
const started=()=>{const M=window.ZMyPup;return !M?.has||M.has();};
const owned=id=>{const M=window.ZMyPup;if(!M?.state)return true;try{return !!M.state().pups[id];}catch{return true;}};
let lastRaw=null;   // the text last read from / written to storage: an unchanged state is not written again
function load(){
  let s=null,raw=null;try{raw=localStorage.getItem(KEY);s=JSON.parse(raw);}catch{}
  lastRaw=raw;
  const now=Date.now();
  if(!s||typeof s!=="object"){ // first visit: a starter kit and one poop so the kid sees what to do
    const by=rightByDay(),got={};for(const d in by)got[d]=by[d];
    const bath={0:now,1:now,2:now,3:now},m=me();bath[m]=now-DIRTY_AFTER-1;
    return {poops:[spot()],water:now-WATER_LASTS-1,bath,sick:-1,safe:now,
      items:{water:1,soap:1,med:0},got,credit:0,next:now+POOP_EVERY,first:m,gifts:[]};
  }
  // gifts = items won by math that the lounge has not announced yet (old saves: lastGift, which load() used to drop)
  const gifts=(Array.isArray(s.gifts)?s.gifts:KINDS.includes(s.lastGift)?[s.lastGift]:[]).filter(k=>KINDS.includes(k)).slice(-CAP*KINDS.length);
  return {poops:Array.isArray(s.poops)?s.poops.filter(o=>o&&Number.isFinite(o.u)&&Number.isFinite(o.v)).slice(0,MAX_POOP):[],   // a damaged save must not freeze the lounge (tools/sim-care.mjs)
    water:+s.water||now,bath:{0:now,1:now,2:now,3:now,...(s.bath||{})},
    sick:Number.isInteger(s.sick)?s.sick:-1,safe:+s.safe||0,items:Object.fromEntries(KINDS.map(k=>[k,Math.min(CAP,Math.max(0,(s.items&&s.items[k])|0))])),
    got:s.got&&typeof s.got==="object"?s.got:{},credit:Math.max(0,s.credit|0),next:+s.next||now+POOP_EVERY,
    first:Number.isInteger(s.first)?s.first:-1,gifts};
}
function save(s){try{const j=JSON.stringify(s);if(j===lastRaw)return;localStorage.setItem(KEY,j);lastRaw=j;}catch{}}
// Old saves (no "first"): move the starter dusty coat from a pup the kid never picked to the kid's own pup (only if that
// pup was never washed: its bath time is still the save's first moment), and clear a sickness left on a pup nobody owns.
function fix(s,now){
  if(s.first>=0)return;
  const m=me();
  for(const id of [0,1,2,3]){
    if(id===m||owned(id)||!(now-s.bath[id]>DIRTY_AFTER))continue;
    if(s.bath[m]-s.bath[id]===DIRTY_AFTER+1)s.bath[m]=s.bath[id];
    s.bath[id]=now;
  }
  if(s.sick>=0&&!owned(s.sick))s.sick=-1;
  s.first=m;
}
const thirsty=(s,now)=>now-s.water>WATER_LASTS;
const dirty=(s,now)=>[0,1,2,3].filter(id=>now-s.bath[id]>DIRTY_AFTER);
function need(s,now){ // the item the room needs most right now
  if(s.sick>=0&&s.items.med<1)return "med";
  if(thirsty(s,now)&&s.items.water<1)return "water";
  if(dirty(s,now).includes(me())&&s.items.soap<1)return "soap";
  return KINDS.reduce((a,k)=>s.items[k]<s.items[a]?k:a,"water");
}
function update(s){
  const now=Date.now();
  fix(s,now);
  while(s.next<=now){if(s.poops.length<MAX_POOP)s.poops.push(spot());s.next+=POOP_EVERY;}
  if(s.sick<0&&now>s.safe&&(s.poops.length>=SICK_POOPS||now-s.water>WATER_LASTS+SICK_DRY))s.sick=me();
  // math -> items (only answers from the last 7 days; older days are forgotten)
  const by=rightByDay(),keep={};
  for(const d in by){const n=by[d]-(s.got[d]|0);if(n>0)s.credit+=n;keep[d]=by[d];}
  for(const d in s.got)if(!(d in keep)&&now-Date.parse(d.replace(/-(\d)(?!\d)/g,"-0$1"))<8*24*HR)keep[d]=s.got[d];
  s.got=keep;
  while(s.credit>=PER_ITEM){
    const k=need(s,now);if(s.items[k]>=CAP&&KINDS.every(x=>s.items[x]>=CAP)){s.credit=PER_ITEM-1;break;}
    const kk=s.items[k]<CAP?k:KINDS.find(x=>s.items[x]<CAP);s.items[kk]++;s.credit-=PER_ITEM;s.gifts.push(kk);
  }
  save(s);return s;
}
const cur=()=>started()?update(load()):null;   // null = no pup picked yet: nothing is made or saved
const api={
  PER_ITEM,BUY,bones,
  state(){const s=cur();if(!s)return null;const now=Date.now();return {poops:s.poops,thirsty:thirsty(s,now),dirty:dirty(s,now),sick:s.sick,items:{...s.items},credit:s.credit,gift:s.gifts[s.gifts.length-1]||null,gifts:s.gifts.slice()};},
  // every item won since the last call, oldest first ([] = nothing new); each one is handed out once
  takeGifts(){if(!started())return [];const s=load(),g=s.gifts;if(g.length){s.gifts=[];save(s);}return g;},
  takeGift(){return api.takeGifts().pop()||null;},
  // how many more right answers until the next item of this kind, and which kind arrives first (it may be another one:
  // medicine goes before water when the pup is sick). null = the shelf is full.
  wait(kind){
    const s=cur();if(!s)return null;
    const now=Date.now(),t={...s,items:{...s.items}};let sums=Math.max(1,PER_ITEM-s.credit),first=null;
    for(let i=0;i<CAP*KINDS.length;i++){
      let k=need(t,now);if(t.items[k]>=CAP)k=KINDS.find(x=>t.items[x]<CAP);
      if(!k)return null;
      first=first||k;if(k===kind)return {sums,first};
      t.items[k]++;sums+=PER_ITEM;
    }
    return null;
  },
  scoop(i){const s=cur();if(!s||!s.poops[i])return false;s.poops.splice(i,1);save(s);return true;},
  // kind: water | soap | med. Returns "ok", "none" (no item: solve sums) or "no-need".
  // buy=true: pay BUY bones instead of an item (only with none on the shelf). Returns "ok", "none", "no-need" or "poor".
  use(kind,id,buy){
    const s=cur(),now=Date.now();if(!s)return "none";
    if(kind==="water"&&!thirsty(s,now))return "no-need";
    if(kind==="soap"&&!(now-s.bath[id]>DIRTY_AFTER))return "no-need";
    if(kind==="med"&&s.sick!==id)return "no-need";
    if(buy&&s.items[kind]<1){const b=bones();if(b<BUY)return "poor";try{localStorage.setItem(BANK,String(b-BUY));}catch{return "poor";}}
    else if(s.items[kind]<1)return "none";
    else s.items[kind]--;
    if(kind==="water")s.water=now;else if(kind==="soap")s.bath[id]=now;else{s.sick=-1;s.safe=now+SAFE_AFTER_CURE;}
    save(s);return "ok";
  },
  _debug:{load,save,update}
};
window.ZCare=api;
})();
