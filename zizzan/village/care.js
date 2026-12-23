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
// Missing and temporarily unreadable keys must not both start a new room.
function read(key){
  for(let i=0;i<2;i++)try{return localStorage.getItem(key)??null;}catch{}
}
const balance=raw=>raw===null?0:/^\d+$/.test(raw)&&Number.isSafeInteger(+raw)?+raw:undefined;
const bones=()=>balance(read(BANK))??0;
// the pup being raised (mypup.js), else the pack's active pup
const me=()=>{const m=window.ZMyPup?.current?.();if(m>=0&&m<4)return m;let a=1;try{a=parseInt(localStorage.getItem("zizzan:pack:v1:active"),10);}catch{}return a>=0&&a<4?a:1;};
// Compare local calendar days, independent of DST and zero padding in older backups.
const today=t=>{const d=new Date(t);return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5;};
const dayKey=d=>d.replace(/-0(?=\d(?:-|$))/g,"-");
function calendar(d){
  if(typeof d!=="string"||!/^\d{4}-\d{1,2}-\d{1,2}$/.test(d))return;
  const [y,m,n]=d.split("-").map(Number),t=new Date(Date.UTC(y,m-1,n));
  if(t.getUTCFullYear()===y&&t.getUTCMonth()+1===m&&t.getUTCDate()===n)return +t/864e5;
}
function rightByDay(limit){
  const by=sumsByDay(limit);if(!by)return by;
  // 12-23 a yard, a pizza order or a pizza baked on time earns care like a sum: today's study may be any of them
  for(const k of ["ZYard","ZPizza","ZClock","ZMachine","ZOrders","ZStreet"])for(const [day,n] of Object.entries(window[k]?.right?.()??{})){
    const d=dayKey(day);if(calendar(d)<=limit)by[d]=(by[d]??0)+n;
  }
  return by;
}
function sumsByDay(limit){
  const raw=read(LOG);let L;
  if(raw===null)return {};
  try{L=JSON.parse(raw);}catch{return;}
  if(!Array.isArray(L))return object(L)&&!Object.keys(L).length?{}:undefined;
  const by={},dates=new Map();
  for(let i=Math.max(0,L.length-800);i<L.length;i++){
    const r=L[i];if(r?.ok!==1||r.moved===false)continue;
    if(!dates.has(r.d))dates.set(r.d,calendar(r.d)<=limit?dayKey(r.d):null);
    const d=dates.get(r.d);if(d)by[d]=(by[d]??0)+1;
  }
  return by;
}
// a free floor spot: not under the front pup, the bowls, the corner cushion (12-15) or the pizza boxes (lounge.js FRONT, plate, CUSHION, BOXES)
const spot=()=>{for(let i=0;;i++){const u=.16+Math.random()*.68,v=.62+Math.random()*.24;
  if(i>30||!((Math.abs(u-.5)<.16&&v>.7)||(u<.34&&v<.66)||(u>.64&&v>.66)))return {u:+u.toFixed(3),v:+v.toFixed(3)};}};
// 12-16: care starts only once the kid has picked a pup (mypup.js). Before that the lounge made the state for the
// default pup (Dough), so Dough got the first dusty coat and the pup the kid chose never got its first bath.
const started=()=>{const M=window.ZMyPup;return !M?.has||M.has();};
const owned=id=>{const M=window.ZMyPup;if(!M?.state)return true;try{return !!M.state().pups[id];}catch{return true;}};
const snapshots=new WeakMap(),pendingAnswers=new WeakSet(),object=v=>v&&typeof v==="object"&&!Array.isArray(v);
const time=v=>Number.isSafeInteger(v)&&Math.abs(v)<=8640000000000000;
function known(s){
  // Earlier kits held three of each item. Keep that balance, but hand out new ones only below CAP.
  return object(s)&&(s.v===undefined||s.v===1)&&
    ["poops","water","bath","items","got","credit","next","gifts","lastGift"].some(k=>k in s)&&
    (s.items===undefined||object(s.items)&&KINDS.every(k=>!(k in s.items)||Number.isInteger(s.items[k])&&s.items[k]>=0&&s.items[k]<=3))&&
    (s.poops===undefined||Array.isArray(s.poops)&&s.poops.length<=MAX_POOP&&s.poops.every(p=>p&&Number.isFinite(p.u)&&Number.isFinite(p.v)))&&
    (s.bath===undefined||object(s.bath)&&[0,1,2,3].every(i=>!(i in s.bath)||time(s.bath[i])))&&
    (s.got===undefined||object(s.got)&&Object.values(s.got).every(n=>Number.isSafeInteger(n)&&n>=0))&&
    (s.credit===undefined||Number.isInteger(s.credit)&&s.credit>=0&&s.credit<PER_ITEM)&&
    (s.gifts===undefined||Array.isArray(s.gifts)&&s.gifts.every(k=>KINDS.includes(k)))&&
    (s.lastGift==null||KINDS.includes(s.lastGift))&&
    ["sick","first"].every(k=>!(k in s)||Number.isInteger(s[k])&&s[k]>=-1&&s[k]<4)&&
    ["water","safe","next"].every(k=>!(k in s)||time(s[k]))&&!(s.next<0);
}
function load(){
  const raw=read(KEY),now=Date.now();let s;
  if(raw===null){ // first visit: a starter kit and one poop so the kid sees what to do
    const got=rightByDay(today(now));if(!got)return;
    const bath={0:now,1:now,2:now,3:now},m=me();bath[m]=now-DIRTY_AFTER-1;
    s={poops:[spot()],water:now-WATER_LASTS-1,bath,sick:-1,safe:now,
      items:{water:1,soap:1,med:0},got,credit:0,next:now+POOP_EVERY,first:m,gifts:[]};
  }else{
    try{s=JSON.parse(raw);}catch{return;}
    if(!known(s))return;
    // Fill optional v1 fields without dropping extra data that arrived in a backup.
    s.poops??=[];s.water||=now;s.bath={0:now,1:now,2:now,3:now,...s.bath};
    s.sick??=-1;s.safe??=0;s.items={water:0,soap:0,med:0,...s.items};
    s.got??={};s.credit??=0;s.next||=now+POOP_EVERY;s.first??=-1;
    s.gifts??=s.lastGift?[s.lastGift]:[];
  }
  snapshots.set(s,raw);
  return s;
}
function replaceRoom(before,value){
  if(before===undefined||read(KEY)!==before)return false;
  try{localStorage.setItem(KEY,value);}catch{}
  return read(KEY)===value;
}
function save(s){
  const raw=snapshots.get(s),value=JSON.stringify(s);
  if(value===raw)return true;
  if(!replaceRoom(raw,value))return false;
  snapshots.set(s,value);
  return true;
}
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
  if(!s)return;
  const now=Date.now();
  fix(s,now);
  if(s.next<=now){
    const elapsed=1+Math.floor((now-s.next)/POOP_EVERY);
    for(let i=0;i<elapsed&&s.poops.length<MAX_POOP;i++)s.poops.push(spot());
    s.next+=elapsed*POOP_EVERY;
  }
  if(s.sick<0&&now>s.safe&&(s.poops.length>=SICK_POOPS||now-s.water>WATER_LASTS+SICK_DRY))s.sick=me();
  // A shrinking window is not evidence that previously counted answers became new again.
  const limit=today(now),by=rightByDay(limit),keep={};
  if(!by){
    // This snapshot may be missing an earned item. Existing supplies and free care still work.
    pendingAnswers.add(s);
    return save(s)?s:undefined;
  }
  for(const [key,paid] of Object.entries(s.got)){
    const date=calendar(key);if(date===undefined)continue;
    const d=dayKey(key);
    // Keep absent days for the original eight-day window, including days ahead after a clock change.
    if(d in by||limit-date<8)keep[d]=Math.min(Number.MAX_SAFE_INTEGER,(keep[d]??0)+paid);
  }
  for(const [d,count] of Object.entries(by)){
    const paid=keep[d]??0;
    if(count>paid)s.credit+=count-paid;
    keep[d]=Math.max(count,paid);
  }
  s.got=keep;
  while(s.credit>=PER_ITEM){
    const k=need(s,now);if(s.items[k]>=CAP&&KINDS.every(x=>s.items[x]>=CAP)){s.credit=PER_ITEM-1;break;}
    const kk=s.items[k]<CAP?k:KINDS.find(x=>s.items[x]<CAP);s.items[kk]++;s.credit-=PER_ITEM;s.gifts.push(kk);
  }
  return save(s)?s:undefined;
}
const cur=()=>started()?update(load()):null;   // null = no pup picked yet: nothing is made or saved
const unavailable=()=>({unavailable:true,poops:[],thirsty:false,dirty:[],sick:-1,items:{water:0,soap:0,med:0},credit:0,gift:null,gifts:[]});
const api={
  PER_ITEM,BUY,bones,unavailable,
  state(){
    const s=cur();if(s===null)return null;
    if(!s)return unavailable();
    const now=Date.now();return {poops:s.poops,thirsty:thirsty(s,now),dirty:dirty(s,now),sick:s.sick,items:{...s.items},credit:s.credit,gift:s.gifts[s.gifts.length-1]||null,gifts:s.gifts.slice()};
  },
  // every item won since the last call, oldest first ([] = nothing new); each one is handed out once
  takeGifts(){if(!started())return [];const s=load(),g=s?.gifts;if(!g?.length)return [];s.gifts=[];return save(s)?g:[];},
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
  scoop(i){const s=cur();if(!s||!s.poops[i])return false;s.poops.splice(i,1);return save(s);},
  // kind: water | soap | med. Returns "ok", "none" (no item: solve sums) or "no-need".
  // buy=true: pay BUY bones only with none on the shelf. "unavailable" means no confirmed operation.
  use(kind,id,buy){
    const s=cur(),now=Date.now();if(s===null)return "none";if(!s)return "unavailable";
    if(!KINDS.includes(kind))return "none";
    if(kind==="water"&&!thirsty(s,now))return "no-need";
    if(kind==="soap"&&!(now-s.bath[id]>DIRTY_AFTER))return "no-need";
    if(kind==="med"&&(s.sick<0||s.sick!==id))return "no-need";
    const purchase=s.items[kind]<1,room=snapshots.get(s);
    let bank,price;
    if(purchase){
      if(!buy)return "none";
      if(pendingAnswers.has(s))return "unavailable";
      bank=read(BANK);const b=balance(bank);
      if(b===undefined)return "unavailable";
      if(b<BUY)return "poor";
      price=String(b-BUY);
    }else s.items[kind]--;
    if(kind==="water")s.water=now;else if(kind==="soap")s.bath[id]=now;else{s.sick=-1;s.safe=now+SAFE_AFTER_CURE;}
    if(!save(s))return "unavailable";
    if(!purchase)return "ok";
    // Confirm the room first. A failed purchase may undo our own change, never refund an unknown wallet.
    const applied=snapshots.get(s);
    if(read(KEY)!==applied)return "unavailable";
    if(read(BANK)!==bank){replaceRoom(applied,room);return "unavailable";}
    try{localStorage.setItem(BANK,price);}catch{}
    const after=read(BANK);
    if(after===price)return "ok";
    if(after===bank)replaceRoom(applied,room);
    return "unavailable";
  },
  _debug:{load,save,update}
};
window.ZCare=api;
})();
