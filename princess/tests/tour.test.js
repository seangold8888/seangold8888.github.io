"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const dir=path.resolve(__dirname,".."),ctx={};vm.createContext(ctx);for(const f of ["fashion.js","tour.js"])vm.runInContext(fs.readFileSync(path.join(dir,f),"utf8"),ctx);
const F=ctx.PrincessFashion,T=ctx.PrincessTour,plain=x=>JSON.parse(JSON.stringify(x)),ALL=[...T.CITIES,T.STUDIO];
const mem=v=>({v,getItem(){return this.v;},setItem(k,x){this.v=x;}});
const html=fs.readFileSync(path.join(dir,"index.html"),"utf8"),PEOPLE=vm.runInNewContext(html.match(/const PRINCESSES=(\[[\s\S]*?\r?\n\]);/)[1]);
const outfit=p=>{const s={bg:p.def.bg};for(const k in p.def)if(k!=="bg")s[k]={id:p.def[k][0],color:p.def[k][1]};return s;};
const scorer=st=>c=>F.judge(c.theme,st).total;
test("도시 7곳은 이름·주제·도장이 다 다르고, 모델 코디는 정한 점수(12~14)가 그대로 나온다",()=>{
 assert.equal(T.CITIES.length,T.TOTAL);assert.equal(new Set(ALL.map(c=>c.theme)).size,8);assert.equal(new Set(ALL.map(c=>c.id)).size,8);
 for(const c of ALL){assert.deepEqual([...c.order].sort(),[0,1,2]);assert.equal(c.ups.length,2);
  for(let s=c.score;s<=T.MOST;s++)assert.equal(F.judge(c.theme,T.foeState(c,s,F.judge)).total,s,c.id+" "+s);}
});
test("도도 모델은 기존 물건만 입고, 특정 회사 공주를 떠올리게 하는 인형은 쓰지 않는다",()=>{
 for(const c of ALL){for(const m of c.models){assert.ok(PEOPLE.some(p=>p.id===m),m);assert.ok(!["snow","cinder","rapunzel","mermaid"].includes(m));}
  assert.ok(c.models.length>=2);
  const worn=Object.assign({},plain(c.base),...plain(c.ups));for(const [k,v] of Object.entries(worn)){const id=k==="bg"?v:v&&v.id;if(id)assert.ok(F.suggestions&&html.includes("{id:'"+id+"',name:"),c.id+" "+k+" "+id);}}
});
test("봉투 속 취향 그림은 모두 그 주제에서 점수가 되는 물건이고, 장식 둘은 서로 다른 칸으로 맞출 수 있다",()=>{
 for(const c of ALL){for(const k of ["dress","acc1","acc2","bg","pet"])for(const [cat,id] of c.hints[k])assert.ok(F.suggestions(cat,c.theme).includes(id),c.id+" "+k+" "+cat+"/"+id);
  assert.ok(c.hints.acc1[0][0]!==c.hints.acc2[0][0],c.id);
  const [d,a,b,g,p]=["dress","acc1","acc2","bg","pet"].map(k=>c.hints[k][0]),st={dress:{id:d[1],color:F.theme(c.theme).colors[0]},[a[0]]:{id:a[1]},[b[0]]:{id:b[1]},bg:g[1],pet:{id:p[1]}};
  assert.equal(F.judge(c.theme,st).total,15,c.id);}
});
test("비밀을 다 따르면(15점) 늘 확실히 이기고, 입던 옷 그대로는 진다",()=>{
 for(const c of ALL)for(const lap of [0,1,2])for(let start=9;start<T.MOST;start++){const f=T.foeScore(c,start,lap);assert.ok(f>start&&f<15&&f>=12);}
 assert.ok(T.foeScore(T.CITIES[0],9,1)>T.foeScore(T.CITIES[0],9,0),"금 도장 바퀴는 더 세다");
});
test("첫날: 어떤 공주의 기본 옷으로 시작해도 그대로는 못 이기는 도시가 열린다",()=>{
 for(const p of PEOPLE){const st=outfit(p),s=T.empty(),t=T.challenge(s,"d1",scorer(st)),c=T.CITIES.find(x=>x.id===t.city),now=scorer(st)(c);
  assert.ok(now<T.MOST,p.id+" "+t.city+" "+now);assert.ok(T.foeScore(c,Math.max(now,t.peak),0)>now,p.id);}
 assert.equal(T.challenge(T.empty(),"d1",scorer(outfit(PEOPLE.find(p=>p.id==="thumb")))).city,"wave");
});
test("봉투를 열기 전에 옷을 벗어도 상대가 약해지지 않는다",()=>{
 const s=T.empty(),st=outfit(PEOPLE[0]),t=T.challenge(s,"d1",scorer(st)),full=t.peak;delete st.dress;T.challenge(s,"d1",scorer(st));assert.equal(s.today.peak,full);
});
test("봉투: 처음 맞히면 2개, 고쳐 맞히면 1개. 3개를 다 풀어야 준비가 되고, 연 뒤에는 도시가 안 바뀐다",()=>{
 const s=T.empty(),t=T.challenge(s,"2026-12-24");assert.equal(t.city,"breeze");assert.equal(T.ready(t),false);
 T.openEnvelope(t,0,true);T.openEnvelope(t,1,false);assert.equal(T.ready(t),false);T.openEnvelope(t,2,false);
 assert.deepEqual(plain(t.open),[true,true,true,false,true,false]);assert.equal(T.ready(t),true);
 assert.equal(T.challenge(s,"2026-12-24",()=>15).city,"breeze");
});
test("하루에 도장 하나, 다음 날은 예고한 도시, 하루 걸러도 그대로",()=>{
 const s=T.empty();T.win(s,T.challenge(s,"2026-12-24"),"2026-12-24",c=>c.id==="wave"?15:10);
 assert.equal(s.next,"snowy");assert.equal(T.challenge(s,"2026-12-24"),null);
 assert.equal(T.challenge(s,"2026-12-27",()=>10).city,"snowy");assert.equal(Object.keys(s.stamps).length,1);
});
test("7일이면 왕관, 다음 7일은 금 도장, 그다음은 새 도전 없음",()=>{
 const s=T.empty();let d=0;
 while(T.challenge(s,"d"+ ++d,()=>10)&&d<30){const was=s.lap;T.win(s,s.today,"d"+d,()=>10);if(d===6)assert.equal(s.crowned,false);if(d===7){assert.equal(s.crowned,true);assert.equal(s.lap,1);assert.ok(!Object.values(s.stamps).some(x=>x.gold));}assert.ok(s.lap-was<=1);
  assert.deepEqual(plain(T.clean(plain(s))),plain(s));}
 assert.equal(d,15);assert.equal(s.lap,2);assert.ok(Object.values(s.stamps).every(x=>x.gold));assert.equal(s.sketch.length,7);
});
test("깨진 저장값은 빈 상태로, 시험판 저장값은 그대로 이어진다",()=>{
 for(const v of [null,"{","[]","7",'{"v":2}','{"v":1,"stamps":[],"today":{"open":3},"sketch":"x"}'])assert.deepEqual(plain(T.read(mem(v))),plain(T.empty()));
 const m=mem(null),s=T.empty();T.challenge(s,"2026-1-2");T.write(m,s);assert.deepEqual(plain(T.read(m)),plain(s));
 const old=T.read(mem(JSON.stringify({v:1,kid:"k",stamps:{breeze:{day:"2026-12-24",gold:false}},lastStampDay:"2026-12-24",sketch:["breeze"],today:null,lap:0,crowned:false})));assert.equal(T.challenge(old,"2026-12-25").city,"wave");
});
test("형제가 같은 기기를 써도 도장판과 하루 도장은 아이마다 따로, 옛 저장값은 처음 한 아이 것 그대로",()=>{
 const old={v:1,kid:"a",stamps:{breeze:{day:"2026-12-24",gold:false}},lastStampDay:"2026-12-24",sketch:["breeze"],today:null,next:"wave",lap:0,crowned:false},m=mem(JSON.stringify(old));
 assert.equal(T.challenge(T.read(m,"a"),"2026-12-24"),null);
 const b=T.read(m,"b"),t=T.challenge(b,"2026-12-24");assert.equal(b.kid,"b");assert.equal(t.city,"breeze");T.win(b,t,"2026-12-24");T.write(m,b);
 assert.deepEqual(plain(T.read(m,"a")),old);assert.deepEqual(plain(T.read(m)),old);assert.equal(T.challenge(T.read(m,"b"),"2026-12-24"),null);
 const a=T.read(m,"a");T.win(a,T.challenge(a,"2026-12-25"),"2026-12-25");T.write(m,a);
 assert.equal(Object.keys(T.read(m,"a").stamps).length,2);assert.equal(Object.keys(T.read(m,"b").stamps).length,1);assert.equal(Object.keys(T.read(m,"c").stamps).length,0);
});
test("별 여는 차례: 세 방식이 모두 있고, 심사위원 여섯 몫을 빠짐없이 한 번씩 연다",()=>{
 assert.equal(new Set(T.CITIES.map(c=>c.style)).size,3);assert.ok(new Set(T.CITIES.map(c=>c.style+c.order)).size>=6);
 for(const c of ALL)assert.deepEqual(plain(T.steps(c)).flatMap(x=>x.sides.map(s=>s+x.j)).sort(),["foe0","foe1","foe2","me0","me1","me2"]);
});
test("마지막 칸 앞에서 승패가 안 정해진 판이 전체로 절반 이상, 도시마다 45% 이상(내가 3~6개 맞춘 판)",()=>{
 let A=0,O=0;for(const c of ALL){let all=0,open=0;for(let foe=c.score;foe<=T.MOST;foe++){const f=F.judge(c.theme,T.foeState(c,foe,F.judge)).judges.map(j=>j.stars);
  for(let m=0;m<64;m++){const b=[0,1,2,3,4,5].map(i=>m>>i&1);if(b.reduce((x,y)=>x+y)<3)continue;
   const mine=[3+b[0]+b[1],3+b[2]+b[3],3+b[4]+b[5]],pt={me:0,foe:0},S=T.steps(c),last=S.at(-1);for(const x of S.slice(0,-1))for(const k of x.sides)pt[k]+=(k==="me"?mine:f)[x.j];
   const d=pt.me-pt.foe,lo=d+(last.sides.includes("me")?3:0)-(last.sides.includes("foe")?5:0),hi=d+(last.sides.includes("me")?5:0)-(last.sides.includes("foe")?3:0);all++;if(lo<0&&hi>=0)open++;}}
  assert.ok(open/all>=.45,c.id+" "+open+"/"+all);A+=all;O+=open;}
 assert.ok(O/A>=.5);
});
test("새 파일은 기존 저장 키를 쓰지 않고, 코드로 만든 소리·말소리도 없다. 그림은 다 있고 합계 4MB 이내",()=>{
 const js=fs.readFileSync(path.join(dir,"tour.js"),"utf8");assert.doesNotMatch(js,/princess:(outfits|last|album|fashion|storybook|growth|defaults)|createOscillator|speechSynthesis|별빛/);
 const need=["dodo-dare","dodo-shock","dodo-proud","dodo-friend","crown","letter-open","letter-shut",...T.CITIES.map(c=>"stamp-"+c.id)].map(x=>x+".webp").concat("duel.mp3");let sum=0;
 for(const f of need){const n=fs.statSync(path.join(dir,"assets/tour-v1",f)).size;assert.ok(n>5000,f);sum+=n;}assert.ok(sum<4e6);
});
