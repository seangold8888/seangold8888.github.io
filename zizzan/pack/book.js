// Dog Book: 30 breed cards (ids 0..29, six pages of five). State engine only: no UI, no network.
// Packs come from real play (answer / solve / finish, called by the game code) and are opened for a random unseen card;
// a card can also be bought with bones (tp_coin_app). Nothing is granted on page load.
// State lives in one versioned localStorage key. Every call reads it fresh, so a failed write changes nothing.
(() => {
"use strict";
const KEY="zizzan:book:v1",BANK="tp_coin_app",N=30,PAGE=5,MAXPACKS=999,MAXCLEARS=64,MAXBOSS=40;
// 12-17 대표님 "Fix both": free packs at most DAY a day (the first-game pack is extra), so cards bought with bones stay
// worth it and the book keeps using bones after the shop is done. Right answers past the limit wait for tomorrow.
// 12-18 대표님 "수정": items maxed on day one (one plane run = 15 right). Now at most GDAY right answers a day count
// toward the kit, and the steps are wider: full kit after about 5 busy days instead of one game.
const GDAY=20,GMAX=100;
// 12-18 대표님 "Fix": ages 6-7 compare has 2 choices, so guessing could farm star treats. At most CSTAR a day from compare.
const CSTAR=3;
// 12-19 대표님 "추천안대로": star treats piled up after every friend was gold (only 180 could be spent). A gold friend's
// card can now get a photo frame for stars: wood, gold, rainbow (frame = tier bought, 0 = none).
const FRAMES=[3,6,10];
const DAY=2,today=()=>{const d=new Date();return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate();};
const GAMES=["parade","pups","time-defenders"];
const isId=id=>Number.isInteger(id)&&id>=0&&id<N;
const cost=id=>isId(id)?(id%PAGE===PAGE-1?100:50):0;
// A failed or malformed balance is not a zero-bone payment.
function bank(attempts=1){
  // Only recovery may retry a thrown read. An invalid value never proves payment.
  for(let i=0;i<attempts;i++)try{
    const raw=localStorage.getItem(BANK);
    return /^\d+$/.test(raw)&&Number.isSafeInteger(+raw)?+raw:undefined;
  }catch{}
}
const idList=(a,ok)=>{const out=[];if(Array.isArray(a))a.forEach(x=>{if(isId(x)&&ok(x)&&!out.includes(x))out.push(x);});return out;};
// Keep the source string off the serialized book. A missing key is null, a failed read is unknown.
const snapshots=new WeakMap();
function readBook(attempts=2){
  for(let i=0;i<attempts;i++)try{return localStorage.getItem(KEY)??null;}catch{}
}
function save(s,exchange=false){
  const before=snapshots.get(s);
  if(before===undefined||readBook()!==before)return false;
  const value=JSON.stringify(s);
  try{localStorage.setItem(KEY,value);}catch{}
  // Shared slices were already debited. Only refund them if the old book is still intact.
  const after=readBook(exchange?3:2);
  if(after!==value)return exchange&&after!==before?null:false;
  snapshots.set(s,value);
  return true;
}
// Only a stable wallet and the same pending book can settle a purchase.
// An unknown result hides the card and blocks unrelated writes until the next load.
function settle(s,j,b,paid){
  const ready=b!==undefined&&bank(2)===b;
  if(!ready||!paid){
    s.ids=s.ids.filter(x=>x!==j.id);s.solved=s.solved.filter(x=>x!==j.id);
    if(s.vis===j.id)s.vis=null;
  }
  s.j=null;
  const pending=snapshots.get(s);
  // Retry only the cleanup, never the debit. A later reward could mask a paid balance.
  if(ready&&pending!==undefined)for(let attempt=0;attempt<2;attempt++){
    if(save(s))return paid;
    const stored=readBook();
    if(bank(2)!==b)break;
    // If only the readback failed, preserve the answer that triggered recovery.
    if(stored===JSON.stringify(s)){snapshots.set(s,stored);return paid}
    if(stored!==pending)break;
    // Do not accept unrelated writes over an intact, unretired journal.
    if(attempt===1){snapshots.delete(s);return paid}
  }
  snapshots.delete(s);
  return false;
}
// Reads and repairs the stored state, then settles an unfinished purchase (see buy).
function load(){
  const raw=readBook();
  let r;try{r=JSON.parse(raw);}catch{}
  // Older v1 saves omit optional fields. Only a missing key or an empty object starts a new book.
  const known=raw===null||r&&typeof r==="object"&&!Array.isArray(r)&&
    (!Object.keys(r).length||r.v===1&&(r.ids===undefined||Array.isArray(r.ids)));
  if(!known||!r)r={};
  const ids=idList(r.ids,()=>true);
  const tried=Math.max(0,r.study?.tried|0);
  const kg=Math.min(tried,Math.max(0,r.study?.kg|0)),cm=Math.min(tried-kg,Math.max(0,r.study?.cm|0));
  const s={v:1,ids,
    mail:{count:Math.max(0,r.mail?.count|0),progress:Math.min(4,Math.max(0,r.mail?.progress|0)),
      last:typeof r.mail?.last==="string"?r.mail.last:"",opened:Math.max(0,r.mail?.opened|0)},
    bond:Array.from({length:N},(_,i)=>ids.includes(i)?Math.max(0,Math.min(6,r.bond?.[i]|0)):0),
    stars:Math.max(0,r.stars|0),
    frame:Array.from({length:N},(_,i)=>ids.includes(i)?Math.max(0,Math.min(FRAMES.length,r.frame?.[i]|0)):0),
    practice:Math.max(0,Math.min(4,r.practice|0)),
    study:{tried,kg,cm,right:kg+cm},
    cday:typeof r.cday==="string"?r.cday:"",cn:Math.max(0,Math.min(CSTAR,r.cn|0)),
    packs:Math.min(MAXPACKS,Math.max(0,r.packs|0)),   // packs owed; view() shows only as many as there are unseen cards
    right:Math.max(0,Math.min(GMAX,r.right|0)),
    rday:typeof r.rday==="string"?r.rday:"",rn:Math.max(0,Math.min(GDAY,r.rn|0)),
    prog:Math.min(9,Math.max(0,r.prog|0)),
    vis:isId(r.vis)&&ids.includes(r.vis)?r.vis:null,
    solved:idList(r.solved,x=>ids.includes(x)),
    first:r.first===true,
    day:typeof r.day==="string"?r.day:"",got:Math.max(0,Math.min(DAY,r.got|0)),
    clears:Array.isArray(r.clears)?r.clears.filter(k=>typeof k==="string"&&k.length<=MAXBOSS+20).slice(0,MAXCLEARS):[],
    j:null};
  if(known)snapshots.set(s,raw);
  const j=r.j;
  if(j&&isId(j.id)&&Number.isFinite(j.from)){
    // Keep v1 recovery semantics: game rewards may already have changed a paid balance.
    const b=bank(2);
    settle(s,j,b,b<j.from);
  }
  return s;
}
const unseen=s=>{const out=[];for(let i=0;i<N;i++)if(!s.ids.includes(i))out.push(i);return out;};
function pages(s){const out=[];for(let p=0;p<N/PAGE;p++){let all=true;for(let i=0;i<PAGE;i++)if(!s.ids.includes(p*PAGE+i))all=false;if(all)out.push(p);}return out;}
const left=s=>s.day===today()?Math.max(0,DAY-s.got):DAY;
// Stage all packs from one event before its single save. The first game is outside the daily limit.
function grant(s,n,extra=0){
  if(n){
    if(s.day!==today()){s.day=today();s.got=0;}
    n=Math.min(n,DAY-s.got);s.got+=n;
  }
  const added=Math.min(MAXPACKS-s.packs,n+extra);
  s.packs+=added;
  return added;
}

// Correct, active practice carries across games. Gear is sampled on run start.
const thresholds=[0,10,30,60,100];
const tier=n=>thresholds.filter(x=>x<=n).length;
window.ZGear={
  level:()=>tier(load().right),
  view(){const right=load().right,level=tier(right);return {right,level,next:thresholds[level]||0};},
  start(id){
    const level=this.level(), shields=+(level>=2)+ +(level>=4);
    const el=document.getElementById(id);
    if(el) el.dataset.gear=String(level);
    return {level,shields,extra:+(level>=3)+ +(level>=5)};
  }
};
// One letter per practice day. Partial progress carries across rest days.
window.ZMail={
  day:today,view:()=>load().mail,
  open(){const s=load();if(s.mail.opened<s.mail.count){s.mail.opened=s.mail.count;save(s);}}
};
window.ZBook={
  view(){
    const s=load();
    return {ids:s.ids.slice(),packs:Math.min(s.packs,N-s.ids.length),progress:s.prog,tomorrow:!left(s),bones:bank()??0,visitor:s.vis,
      stars:s.stars,frame:s.frame.slice(),frames:FRAMES.slice(),cleft:s.cday===today()?CSTAR-s.cn:CSTAR,practice:s.practice,bond:s.bond,study:s.study,solved:s.solved.slice(),pages:pages(s),park:s.ids.length===N};
  },
  open(){
    const s=load(),left=unseen(s);
    if(s.packs<1||!left.length)return null;
    const id=left[Math.floor(Math.random()*left.length)];
    s.packs--;s.ids.push(id);if(s.vis==null)s.vis=id;
    return save(s)?id:null;
  },
  cost,
  // Journal the card and optional first visit together before spending bones.
  // Never restore the old wallet on failure: another tab may already own that balance.
  buy(id,inviteIfAlone=false){
    const s=load();
    if(!isId(id)||s.ids.includes(id)||s.packs>=N-s.ids.length)return false;
    const c=cost(id),b=bank();
    if(b===undefined||b<c)return false;
    s.ids.push(id);if(inviteIfAlone&&s.vis==null)s.vis=id;
    s.j={id,from:b};
    if(!save(s))return false;
    const before=bank();
    if(before===undefined||readBook()!==snapshots.get(s))return false;
    if(before!==b)return settle(s,s.j,before,false);
    try{localStorage.setItem(BANK,String(b-c));}catch{}
    const after=bank();
    // A game can add a reward before the readback. Leave that journal for load()
    // instead of deleting a card that may have been paid for.
    if(after!==b&&after!==b-c)return false;
    return settle(s,s.j,after,after===b-c);
  },
  // A visit is a choice. A new card never displaces an existing visitor.
  shareStar(id){
    const s=load();
    if(s.vis!==id||!s.ids.includes(id)||!s.stars||s.bond[id]>=6)return false;
    s.stars--;s.bond[id]++;
    return save(s);
  },
  // a gold friend's frame one step up, paid in star treats
  frameUp(id){
    const s=load();
    if(!s.ids.includes(id)||s.bond[id]<6||s.frame[id]>=FRAMES.length||s.stars<FRAMES[s.frame[id]])return false;
    s.stars-=FRAMES[s.frame[id]];s.frame[id]++;
    return save(s);
  },
  // star treats from pizza slices shared with the village pals (zizzan-bridge.js shareSlices)
  // null means the write may have landed, so the caller must not restore the same slices.
  treat(n){
    n=Math.max(0,Math.min(99,n|0));if(!n)return false;
    const s=load();s.stars+=n;return save(s,true);
  },
  compare(i,j,metric,right){
    const s=load();
    if(i===j||!s.ids.includes(i)||!s.ids.includes(j)||!["kg","cm"].includes(metric))return false;
    s.study.tried++;
    let star=false;
    if(right===true){s.study[metric]++;s.study.right++;
      if(s.cday!==today()){s.cday=today();s.cn=0;}
      if(s.cn<CSTAR){s.cn++;s.stars++;star=true;}}
    return save(s)?(star?2:1):0;   // 2 = saved and a star treat given
  },
  invite(id){
    const s=load();
    if(!s.ids.includes(id))return false;
    s.vis=id;
    return save(s);
  },
  solve(id){
    const s=load();
    if(!s.ids.includes(id)||s.solved.includes(id))return false;
    s.solved.push(id);s.stars++;
    if(s.solved.length%5===0)grant(s,1);
    return save(s);
  },
  // Returns the number of packs earned by this call (0 or 1).
  answer(correct){
    if(correct!==true)return 0;
    const s=load();
    if(s.mail.last!==today()&&++s.mail.progress===5){
      s.mail.progress=0;s.mail.last=today();s.mail.count++;
    }
    if(++s.practice===5){s.practice=0;s.stars++;}
    if(s.rday!==today()){s.rday=today();s.rn=0;}
    if(s.rn<GDAY&&s.right<GMAX){s.right++;s.rn++;}
    if(s.ids.length===N){save(s);return 0;}
    if(s.prog<9){s.prog++;save(s);return 0;}
    if(!left(s)){save(s);return 0;}   // stays at 9/10: the pack comes with the first right answer tomorrow
    s.prog=0;
    const added=grant(s,1);
    return save(s)?added:0;
  },
  // Returns the number of packs earned by this call (0, 1 or 2). bossKey: null for a normal game.
  finish(game,bossKey){
    if(!GAMES.includes(game))return 0;
    const s=load();if(s.ids.length===N)return 0;let n=0;
    let f=0;if(!s.first){s.first=true;f=1;}
    if(typeof bossKey==="string"&&bossKey&&bossKey.length<=MAXBOSS){
      const k=game+":"+bossKey;
      if(!s.clears.includes(k)&&s.clears.length<MAXCLEARS){s.clears.push(k);n++;}
    }
    if(!f&&!n)return 0;
    const added=grant(s,n,f);
    return save(s)?added:0;
  }
};
try{load();}catch{}   // settle a purchase cut off by a crash before anything else touches the bones; grants nothing
})();
