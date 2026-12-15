// 12-15 Tamagotchi-style care (one pup: the one the kid raises) for the Pizza Lounge (review/village_tamagotchi_1215.md §6, 대표님 "똥도 치워야 되고, 물도, 약도, 씻겨야").
// Needs pile up in real time: poop on the floor, an empty water bowl, dusty pups, and a pup that gets sick when the room is
// left messy or dry. Poop is scooped for free; water, soap and medicine come only from math: every 3 right answers
// (first try, any game or the village) give one item, the kind the room needs most. No death, no pup leaves: a sick pup lies down.
(() => {
"use strict";
const KEY="zizzan:care:v1",LOG="zizzan:log",HR=3600e3;
const POOP_EVERY=3*HR,MAX_POOP=5,WATER_LASTS=6*HR,DIRTY_AFTER=24*HR,SICK_POOPS=3,SICK_DRY=4*HR,SAFE_AFTER_CURE=6*HR;
const PER_ITEM=3,CAP=3,KINDS=["water","soap","med"];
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
function load(){
  let s=null;try{s=JSON.parse(localStorage.getItem(KEY));}catch{}
  const now=Date.now();
  if(!s||typeof s!=="object"){ // first visit: a starter kit and one poop so the kid sees what to do
    const by=rightByDay(),got={};for(const d in by)got[d]=by[d];
    const bath={0:now,1:now,2:now,3:now};bath[me()]=now-DIRTY_AFTER-1;
    return {poops:[spot()],water:now-WATER_LASTS-1,bath,sick:-1,safe:now,
      items:{water:1,soap:1,med:0},got,credit:0,next:now+POOP_EVERY};
  }
  return {poops:Array.isArray(s.poops)?s.poops.slice(0,MAX_POOP):[],water:+s.water||now,bath:{0:now,1:now,2:now,3:now,...(s.bath||{})},
    sick:Number.isInteger(s.sick)?s.sick:-1,safe:+s.safe||0,items:{water:0,soap:0,med:0,...(s.items||{})},
    got:s.got&&typeof s.got==="object"?s.got:{},credit:s.credit|0,next:+s.next||now+POOP_EVERY};
}
function save(s){try{localStorage.setItem(KEY,JSON.stringify(s));}catch{}}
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
  while(s.next<=now){if(s.poops.length<MAX_POOP)s.poops.push(spot());s.next+=POOP_EVERY;}
  if(s.sick<0&&now>s.safe&&(s.poops.length>=SICK_POOPS||now-s.water>WATER_LASTS+SICK_DRY))s.sick=me();
  // math -> items (only answers from the last 7 days; older days are forgotten)
  const by=rightByDay(),keep={};
  for(const d in by){const n=by[d]-(s.got[d]|0);if(n>0)s.credit+=n;keep[d]=by[d];}
  for(const d in s.got)if(!(d in keep)&&now-Date.parse(d.replace(/-(\d)(?!\d)/g,"-0$1"))<8*24*HR)keep[d]=s.got[d];
  s.got=keep;
  while(s.credit>=PER_ITEM){
    const k=need(s,now);if(s.items[k]>=CAP&&KINDS.every(x=>s.items[x]>=CAP)){s.credit=PER_ITEM-1;break;}
    const kk=s.items[k]<CAP?k:KINDS.find(x=>s.items[x]<CAP);s.items[kk]++;s.credit-=PER_ITEM;s.lastGift=kk;
  }
  save(s);return s;
}
const api={
  PER_ITEM,
  state(){const s=update(load()),now=Date.now();return {poops:s.poops,thirsty:thirsty(s,now),dirty:dirty(s,now),sick:s.sick,items:{...s.items},credit:s.credit,gift:s.lastGift||null};},
  takeGift(){const s=load();const g=s.lastGift||null;if(g){delete s.lastGift;save(s);}return g;},
  scoop(i){const s=update(load());if(!s.poops[i])return false;s.poops.splice(i,1);save(s);return true;},
  // kind: water | soap | med. Returns "ok", "none" (no item: solve sums) or "no-need".
  use(kind,id){
    const s=update(load()),now=Date.now();
    if(kind==="water"&&!thirsty(s,now))return "no-need";
    if(kind==="soap"&&!(now-s.bath[id]>DIRTY_AFTER))return "no-need";
    if(kind==="med"&&s.sick!==id)return "no-need";
    if(s.items[kind]<1)return "none";
    s.items[kind]--;
    if(kind==="water")s.water=now;else if(kind==="soap")s.bath[id]=now;else{s.sick=-1;s.safe=now+SAFE_AFTER_CURE;}
    save(s);return "ok";
  },
  _debug:{load,save,update}
};
window.ZCare=api;
})();
