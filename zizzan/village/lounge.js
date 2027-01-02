// Pizza Lounge (12-14): the back room of the pizza shop where all four pups hang out. Same stage contract as OliveCove:
// load() then start(canvas,art,sound,hasGold,free). Design: review/lounge_1214/SPEC.md (Claude x Gemini Neon debate).
// - 12-15 care (care.js, 대표님 "다마고치에서 하는 거"): poop to scoop, a water bowl, dusty pups to wash, a sick pup to treat.
//   Water, soap and medicine can be earned with math or bought with bones. Nobody dies or leaves.
// - One pup is in front ("focus"); the other three play in the back on their own.
// - Tap a pup in the back and it trots to the front.  Rub the front pup, drag a treat to its mouth, tap the floor to throw
//   the ball, tap the delivery boxes. Every pup answers in its own way (real personalities: Olive cat-like and greedy,
//   Roni never still and nippy, Dough the calm Jindo leader, Cheddar the big clumsy baby).
// - Three small goals a day (say hi to all 4, give a treat, bake a pizza) pay bones; all three close the shop for the night:
//   the neon sign flips to CLOSED, a receipt shows today's math, and the pack sleeps on the big cushion. Nothing forces the player out.
// - 12-14 token loop (review/plan_1214/선순환_계획.md): games pay pizza slices (zizzan:slices). Two slices bake a pizza in the
//   oven; the pizza fed to the front pup puts that pup in the cheer slot (zizzan:buff) for its game's next run.
(() => {
"use strict";
const {sin,cos,min,max,abs,PI,hypot,random}=Math;
const clamp=(n,a,b)=>min(b,max(a,n)),mix=(a,b,t)=>a+(b-a)*t,ease=t=>t<.5?2*t*t:1-2*(1-t)*(1-t);
const STORE="zizzan:lounge:v1",BANK="tp_coin_app",ACTIVE="zizzan:pack:v1:active",SLICES="zizzan:slices",BUFF="zizzan:buff";
const CHEER_GAME=["Pizza Parade","Pizza Defenders","Top Pups","any game"];
const GOAL_BONES=2,BONUS_BONES=5,NAP_AFTER=3*3600e3;
// Pack order 0 Olive, 1 Dough, 2 Roni, 3 Cheddar. h = height of each picture relative to the pup's standing height.
// flip: the picture faces right (true) or left/front (false); used to turn pups toward where they run.
const PUPS=[
  {name:"Olive",size:.23,poses:{idle:["olive_sit",1],eat:["olive_eat",.74],pet:["olive_belly",.92],sleep:["olive_loaf",.62],sneak:["olive_sneak",.82,1]}},
  {name:"Dough",size:.4,poses:{idle:["dough_wag",1],eat:["dough_eat",.82],pet:["dough_pet",1],play:["dough_play",.86,1],sleep:["dough_sleep",.58]}},
  {name:"Roni",size:.17,poses:{idle:["roni_nip",1],eat:["roni_eat",.8],pet:["roni_jump",1.25],nip:["roni_nip",1],run:["roni_run",.8,1],sleep:["roni_sleep",.6]}},
  {name:"Cheddar",size:.18, /* 12-16: .155 made the grown pup smaller than its junior; .18 stays under the old .19 the owner found too zoomed in */poses:{idle:["cheddar_sit",1],eat:["cheddar_eat",.74],pet:["cheddar_flop",.6],flop:["cheddar_flop",.6],play:["cheddar_ball",.8,1],sleep:["cheddar_doze",1]}}
];
// 12-16 how each pup moves. br/ba breath rate and depth, sw/rock weight-shift rate and size, pace speed, acc how fast it
// gets going, step steps per distance, lift step height, look/gap length of a side look and seconds between them.
// Olive neat and cat-like; Dough big, slow and heavy; Roni tiny, quick short steps; Cheddar a wobbly baby.
const MOVE=[
  {br:1.9,ba:.011,sw:.83,rock:.010,pace:1,acc:4,step:1,lift:6,look:1.1,gap:6},
  {br:1.3,ba:.016,sw:.57,rock:.008,pace:.85,acc:2.6,step:.72,lift:8,look:1.5,gap:8},
  {br:2.9,ba:.009,sw:1.31,rock:.014,pace:1.2,acc:6,step:1.5,lift:5,look:.6,gap:3},
  {br:2.3,ba:.014,sw:1.07,rock:.02,pace:.93,acc:3.4,step:1.2,lift:7,look:.9,gap:4.5}
];
// 12-16 growth after Grown (pack/growth.js ZGrowth). Rank gear is drawn onto the grown pup's picture, small and cumulative:
// 1 Scout leather collar + brass tab, 2 Ranger harness, 3 Captain the pup's own scarf, 4 Champion stitched badge, 5 Legend breed emblem.
// ANCHOR per picture: [u,v] chest point just under the painted collar (fractions of the picture), the side the body runs to
// (-1 left, 1 right, 0 facing us), gear unit / picture height. Pictures not listed (eating, lying, sleeping) show no gear.
// world.js reads the same table through PupLounge.anchor.
const ANCHOR={olive_sit:[.64,.47,-1,.05],olive_sneak:[.73,.57,-1,.055],dough_wag:[.71,.47,-1,.062],dough_pet:[.3,.5,1,.066],dough_play:[.47,.62,-1,.05],
  olive_hm:[.62,.46,0,.046],dough_hm:[.66,.53,0,.052],roni_hm:[.66,.6,0,.05],cheddar_hm:[.52,.57,0,.052],
  olive_happy:[.55,.46,0,.046],dough_happy:[.62,.53,0,.052],roni_happy:[.5,.6,0,.05],cheddar_happy:[.5,.57,0,.052],
  roni_nip:[.46,.56,-1,.058],roni_run:[.52,.6,-1,.07],roni_jump:[.5,.47,0,.046],cheddar_sit:[.446,.63,0,.052],cheddar_ball:[.67,.66,-1,.07]};
// The open mouth on every running picture [baby, junior and grown, Roni's own grown one], in shares of the picture: the middle of
// the ball, then the upper lip from the corner of the mouth to the nose. The ball goes in under that lip, never over the face.
const MOUTH=[[[.16,.545,.29,.49,.25,.5,.2,.49,.15,.475,.09,.5,.04,.47],[.9,.43,.81,.355,.85,.375,.89,.385,.92,.375,.97,.375]],
  [[.155,.525,.3,.44,.25,.46,.2,.465,.15,.455,.12,.45],[.13,.435,.225,.355,.17,.375,.14,.38,.11,.37,.07,.365]],
  [[.87,.555,.735,.465,.78,.475,.82,.505,.86,.51,.885,.48,.94,.485],[.885,.485,.78,.415,.82,.425,.87,.44,.89,.43,.94,.42],[.865,.49,.73,.41,.78,.425,.83,.435,.86,.43,.88,.42,.9,.425]],
  [[.865,.535,.71,.435,.76,.465,.82,.475,.87,.47,.895,.45,.92,.46],[.87,.445,.745,.35,.79,.38,.83,.39,.87,.385,.89,.37,.915,.38]]];
const BITE=.1;   // radius of the ball in the mouth, in heights of the picture
const LAMP=["#ff6b6b","#ffd23f","#4cc9f0","#80ed99","#c77dff","#ff9f1c"];
// 12-25 the thing each of the fourteen walks brings to the room (the seventh and twelfth light the lamps, the dough and the pizza come
// on the tray), and the spots it may stand in. The first is where it has always stood; ROOMY are the ones a single thing fills.
const BROUGHT=["table","lamps","tray","tray","cushions","letters","lamps","balloon0","balloon1","tomatoes","balloon2","lamps","card","tray"];
const HOMES={table:["corner","left"],lamps:["corner","bed"],tray:["table","front","backA"],cushions:["backB","front","backA"],letters:["wall","front","nook","backB","backA"],
  balloon0:["corner","nook","front","backB","backA"],tomatoes:["backA","front","backB"],card:["wall","front","nook"]};
HOMES.balloon1=HOMES.balloon2=HOMES.balloon0;
const ROOMY=["left","bed","front","backA","backB","nook"],RATIO={table:.43,lamps:.2,tray:.646,cushions:1.178,letters:1.107,balloon:1.2,tomatoes:.851,card:.66};
const kindOf=name=>name.replace(/\d$/,"");
// The hour of the day outside and in the room goes on with every walk: morning, afternoon, sunset, evening. Every fourth walk the round
// starts one step later, so that a day never looks like the same day four walks before. The party itself is in the evening.
const hourOf=n=>n===14?3:(n+(n>>2))%4;
const WEB=["#2f5d46","#27406e","#7a4a2a","#8a5a2b"],SCARF=["#8f68c2","#e0a534","#2ba698","#4497d6"],VICTORY=["spin","jump","jump","spin"];
function gear(c,id,rk,name,w,h){
  const A=ANCHOR[name];if(!A||rk<1)return;
  const [u,v,b,m]=A,X=b*1.5,bb=b||1,web=WEB[id];
  const L=(x0,y0,x1,y1,col,lw)=>{c.strokeStyle=col;c.lineWidth=lw;c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke();};
  const disc=(x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,7);c.fill();};
  c.save();c.translate((u-.5)*w,(v-1)*h);c.scale(m*h,m*h);c.lineCap="round";c.lineJoin="round";
  if(rk>=2){   // harness: chest strap and girth (a Y on a pup that faces us), with a stitch line
    const S=b?[[0,-.1,X,1.1],[X,.05,X,1.75]]:[[-1.15,-.25,0,1],[1.15,-.25,0,1],[0,1,0,1.9]];
    for(const s of S)L(...s,web,.42);
    c.lineCap="butt";c.setLineDash([.16,.16]);for(const s of S)L(...s,"rgba(255,240,205,.7)",.06);c.setLineDash([]);c.lineCap="round";
  }
  L(-.5,-.32,.5,-.32,"#6b4226",.34);L(-.5,-.32,.5,-.32,"#8a5a34",.12);   // leather collar piece
  if(rk>=3){   // the pup's own scarf, tied at the side
    c.fillStyle=SCARF[id];c.beginPath();c.moveTo(bb*.3,-.42);c.lineTo(bb*1.3,-.38);c.lineTo(bb*.8,.72);c.closePath();c.fill();
    L(bb*.42,-.3,bb*.8,.5,"rgba(255,255,255,.35)",.07);disc(bb*.4,-.42,.2,SCARF[id]);
  }
  if(rk>=4){   // stitched badge on the harness; a Legend's carries the breed emblem in gold
    const x=b?X:0,y=b?.95:1.45,gold="#e2b23c";
    disc(x,y,.48,rk>4?gold:web);disc(x,y,.4,"#f2e6c8");
    c.setLineDash([.1,.1]);c.strokeStyle=rk>4?"#9a6f1f":web;c.lineWidth=.05;c.beginPath();c.arc(x,y,.32,0,7);c.stroke();c.setLineDash([]);
    c.fillStyle=rk>4?gold:SCARF[id];c.beginPath();
    if(rk<5)for(let i=0;i<10;i++){const r=i%2?.1:.24,a=i*PI/5;c.lineTo(x+r*sin(a),y-r*cos(a));}   // a star
    else if(id===0){c.moveTo(x,y-.27);c.lineTo(x+.2,y);c.lineTo(x,y+.27);c.lineTo(x-.2,y);}   // strategist: diamond
    else if(id===1){c.moveTo(x-.21,y-.22);c.lineTo(x+.21,y-.22);c.lineTo(x+.21,y+.03);c.lineTo(x,y+.27);c.lineTo(x-.21,y+.03);}   // guardian: shield
    else if(id===2){c.moveTo(x,y-.27);c.lineTo(x+.23,y+.22);c.lineTo(x,y+.08);c.lineTo(x-.23,y+.22);}   // scout: arrowhead
    else{c.moveTo(x,y+.25);c.bezierCurveTo(x-.38,y-.02,x-.19,y-.34,x,y-.11);c.bezierCurveTo(x+.19,y-.34,x+.38,y-.02,x,y+.25);}   // buddy: heart
    c.closePath();c.fill();
  }
  L(0,-.2,0,.05,"#9a6f1f",.08);disc(0,.3,.31,"#9a6f1f");disc(0,.3,.25,"#e0aa3e");disc(-.08,.22,.07,"#f6dc92");   // brass tab
  c.restore();
}
// Spots on the painted room, in background coordinates (0..1).
const FRONT=[.5,.8],BACK=[[.17,.63],[.5,.57],[.83,.62]],BACK_BIG=[[.21,.7],[.27,.56],[.86,.62]],CUSHION=[.2,.6],BOXES=[.67,.67,1,.93],NEON=[.13,.08,.44,.16],OVEN=[.55,.305],PIZZA_SPOT=[.845,.705];
function selectedPup(){
  const mine=window.ZMyPup?.current?.();
  if(mine>=0&&mine<4&&PUPS[mine])return +mine;
  let active=1;
  try{active=parseInt(localStorage.getItem(ACTIVE),10);}catch{}
  return active>=0&&active<4?active:1;
}
const assets=new Map();
async function decode(name){
  const image=new Image();
  image.src="village/"+name+(name==="toy"?".png":".webp");
  await image.decode();
  return [name,image];
}
function picture(name){
  if(!assets.has(name))assets.set(name,decode(name).catch(e=>{assets.delete(name);throw e;}));
  return assets.get(name);
}
// A failed room picture must not send a child away from today's lesson.
// Keep the 9:16 layout, oven and bed positions. Retry the real picture on the next visit.
function simpleRoom(){
  const room=document.createElement("canvas"),x=room.getContext("2d");
  room.width=576;room.height=1024;
  const wall=x.createLinearGradient(0,0,0,456);
  wall.addColorStop(0,"#3c7581");wall.addColorStop(1,"#9bc9be");
  x.fillStyle=wall;x.fillRect(0,0,576,456);
  x.fillStyle="#ffffff20";
  for(let i=0;i<576;i+=36)x.fillRect(i,0,2,456);
  x.fillStyle="#995d43";x.fillRect(0,430,576,594);
  x.fillStyle="#ffe7b0";x.fillRect(0,430,576,8);
  for(let y=456,h=44,row=0;y<1024;y+=h,h+=6,row++){
    for(let i=row%2?-110:0,board=row;i<576;i+=225,board++){
      x.fillStyle=board%2?"#f4c287":"#e9af72";x.fillRect(i,y,223,h-2);
    }
  }
  for(const [r,color] of [[86,"#9f4d36"],[75,"#df834b"],[57,"#6a382e"]]){
    x.fillStyle=color;x.beginPath();x.arc(317,312,r,Math.PI,2*Math.PI);
    x.lineTo(317+r,366);x.lineTo(317-r,366);x.fill();
  }
  x.fillStyle="#ffda91";x.fillRect(212,359,210,10);
  for(const [r,color] of [[92,"#bd5344"],[86,"#ff8d74"],[67,"#ffc8a3"]]){
    x.fillStyle=color;x.beginPath();x.ellipse(115,614,r,r*.46,0,0,2*Math.PI);x.fill();
  }
  return room;
}
// Only the lounge requests a single pup. The 3D village and its 2D fallback both need the full pack.
async function load({solo=false,newborn,poses}={}){
  // The garden reuses our cache, but needs neither meal and nap poses nor the room.
  if(poses)return {pics:Object.fromEntries(await Promise.all(poses.map(picture)))};
  const id=solo?selectedPup():-1,group=solo?[PUPS[id]]:PUPS;
  const names=new Set(group.flatMap(p=>Object.values(p.poses).map(v=>v[0])));
  // Only this delivery has a ready portrait. If it failed to load, keep the grown-up fallback.
  const baby=solo&&newborn===id&&window.ZMyPup?.look?.(id)?.img;
  let pics,error;
  function loadPose(name){
    if(solo&&name==="lounge_bg")return picture(name).catch(()=>[name,simpleRoom()]);
    if(baby&&names.has(name))return [name,baby];
    if(solo&&(name==="roni_run"||name==="toy"))return picture(name).catch(()=>[name,null]);
    return picture(name);
  }
  try{pics=Object.fromEntries(await Promise.all(["lounge_bg","toy",...names].map(loadPose)));}
  catch(e){error=e;}
  if(solo&&id!==selectedPup())return load({solo});
  if(!pics)throw error;
  return {bg:pics.lounge_bg,toy:pics.toy,pics,baby};
}
const today=()=>{const d=new Date();return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate();};
function stored(k){
  try{return localStorage.getItem(k);}catch{try{return localStorage.getItem(k);}catch{}}
}
function read(raw){
  let s;try{s=JSON.parse(raw===null?"{}":raw);}catch{return;}
  if(!s||typeof s!=="object"||Array.isArray(s))return;
  const day=today();
  if(Object.keys(s).length){
    if(typeof s.day!=="string"||!/^\d{4}-\d{1,2}-\d{1,2}$/.test(s.day))return;
    const [y,m,d]=s.day.split("-").map(Number),date=new Date(y,m-1,d);
    if(date.getFullYear()!==y||date.getMonth()!==m-1||date.getDate()!==d||date>Date.now())return;
    if("greet" in s&&(!Array.isArray(s.greet)||!s.greet.every(v=>Number.isInteger(v)&&v>=0&&v<4)))return;
    if(["fed","pizza","bonus","out"].some(k=>k in s&&typeof s[k]!=="boolean")||
       ("recipe" in s&&typeof s.recipe!=="string")||("at" in s&&(!Number.isSafeInteger(s.at)||s.at<0)))return;
    if([y,m,d].join("-")!==day)Object.assign(s,{greet:[],fed:false,pizza:false,bonus:false});
  }
  // A pizza in the oven and its recipe survive midnight.
  return {greet:[],fed:false,pizza:false,bonus:false,out:false,recipe:"",...s,day};
}
// Write the daily record before granting bones. Never erase a receipt if
// the later balance write cannot be checked or reversed.
function commit(changes){
  const touched=[];
  try{
    for(const item of changes){
      const [k,old,value]=item;
      if(stored(k)!==old)throw Error();
      if(old===value)continue;
      touched.push(item);localStorage.setItem(k,value);
      if(stored(k)!==value)throw Error();
    }
    return true;
  }catch{
    for(const [k,old,value] of touched.reverse()){
      let current=stored(k);
      for(let i=0;i<2&&current===value;i++){
        try{if(old===null)localStorage.removeItem(k);else localStorage.setItem(k,old);}catch{}
        current=stored(k);
      }
      if(current!==old)break;
    }
    return false;
  }
}
function visit(){
  const raw=stored(STORE),s=read(raw);
  if(s)commit([[STORE,raw,JSON.stringify({...s,at:Date.now()})]]);
  return s||{greet:[]};
}
const num=k=>{try{return max(0,parseInt(localStorage.getItem(k),10)||0);}catch{return 0;}};
function cheerPup(){try{const b=JSON.parse(localStorage.getItem(BUFF)||"null");return b&&b.pup>=0&&b.pup<4?b.pup:-1;}catch{return -1;}}
function mathToday(){
  try{
    const rows=JSON.parse(stored("zizzan:log")??"[]"),day=today();
    if(Array.isArray(rows))return rows.slice(-800).filter(r=>r&&r.moved!==false&&(r.ok===0||r.ok===1)&&
      typeof r.d==="string"&&r.d.replace(/-0(?=\d(?:-|$))/g,"-")===day).length;
  }catch{}
  return 0;
}
// An unreadable topping must not turn a two-slice purchase into plain cheese.
function selectedRecipe(){
  const choice=stored("zizzan:recipe");
  if(choice===null||choice==="")return "";
  if(!["pepperoni","mushroom","pineapple","golden"].includes(choice))return;
  try{
    const owned=JSON.parse(stored("zizzan:recipes")??"[]");
    if(Array.isArray(owned)&&owned.includes(choice))return choice;
  }catch{}
}
function voice(id,kind,opt){
  const S=window.PupSounds;if(!S)return false;
  const name={0:{bark:"olive_bark",soft:"olive_whine"},1:{bark:"dough_bark",soft:"dough_pant",yip:"dough_yip",chew:"dough_chew",yawn:"dough_yawn"},
    2:{bark:"roni_bark",soft:"roni_whine",pant:"roni_pant"},3:{bark:"cheddar_bark",soft:"cheddar_pant"}}[id]||{};
  if(kind==="bark")return S.bark(id,opt);
  return name[kind]?S.play(name[kind],opt):S.bark(id,opt);
}
function start(canvas,{bg,toy,pics,baby},sound,hasGold,free){
  const c=canvas.getContext("2d",{alpha:false});
  const motion=matchMedia("(prefers-reduced-motion: reduce)");
  const input=new AbortController(),on=(o,n,f,opt)=>o.addEventListener(n,f,{signal:input.signal,...opt});
  const st=visit();
  let H=1500,raf,stopped=false,last=0,time=0;
  const village=document.getElementById("village"),panel=document.getElementById("myPup");
  let covered=false,nextPaint=0,urgent=false;
  let ball=null,stroke=null,treat=null,toast=null,eventAt=8,closing=0,night=false,hint=null,lastToss=-1e9;
  let slices=num(SLICES),cheer=cheerPup(),baking=0,pizzaPop=st.out?1:0,pizza=null,receipt=0;
  const hearts=[];
  let care=null,wash=null,sums={};
  // bg placement, refreshed every frame
  let bx=0,by=0,bw=1000,bh=1500;
  const P=(u,v)=>[bx+u*bw,by+v*bh];
  // 12-15 대표님 "4마리 다 있으니 정신이 없네, 한 마리만": only my own pup (mypup.js) lives in the lounge; the others are not drawn
  const solo=selectedPup();let focus=solo;
  // 12-16: my pup's look (baby / junior art and size) and the oven's next recipe were read from localStorage on every
  // frame (1200+ reads per 100 frames). Now read once here, then on refresh(): every 2 s and right after a village sum.
  let kid=null,nextRecipe="",sickTold=false;
  let rk=0,bond=0,careAt=-9;   // 12-16 ZGrowth: my pup's rank after Grown (0-5) and bond (0-5), cached like kid
  let hideAt="",hideImg=null;   // 12-24 the place my pup hides in tomorrow, chosen today (hide.js): its prop stands on the floor
  function refresh(){
    kid=window.ZMyPup?.look?.(solo)||null;
    // A pup can grow up without leaving this room. Keep its portrait until each pose arrives.
    if(!kid&&baby){
      for(const [name,img] of Object.entries(pics))if(img===baby){
        picture(name).then(([,pose])=>{pics[name]=pose;urgent=true;}).catch(()=>{});
      }
      baby=null;
    }
    {const v=window.ZGrowth?.view?.(solo);rk=v&&v.stage>=2&&!kid?clamp(v.rank|0,0,5):0;bond=v?v.bond|0:0;}
    nextRecipe=selectedRecipe()||"";
    {const h=window.ZHide?.now?.(),place=h?.place&&!h.waiting?h.place:"";
      if(place!==hideAt){hideAt=place;hideImg=null;if(place){const im=new Image();im.onload=()=>{hideImg=im;urgent=true;};im.src="village/hide/"+place+".webp";}}}
    if(st.day!==today()){
      receipt=0;
      const current=read(stored(STORE));
      if(current)Object.assign(st,current);
    }
  }
  refresh();
  const pupName=id=>window.ZMyPup?.progress?.(id)?.name||PUPS[id].name;
  const dogs=PUPS.map((p,id)=>({id,p,pose:"idle",prev:null,fade:1,hold:0,x:.5,y:.6,tx:.5,ty:.6,walk:0,face:1,scale:1,
    tilt:0,poke:0,hop:0,rubs:0,blush:0,box:{x:0,top:0,w:0,feet:0},busy:0,quiet:0}));
  if(solo===2&&!pics.roni_run){   // This visit only. Retry the picture on the next visit.
    const p=dogs[solo].p;dogs[solo].p={...p,poses:{...p.poses,run:null}};
  }
  function layout(instant){
    let k=0;
    for(const d of dogs){
      const [u0,v]=d.id===focus?FRONT:(focus===1?BACK_BIG:BACK)[k++]; // big Dough in front would hide the middle spot
      // 12-15 대표님 "올리브가 잘 안보여, 오른쪽 화면이 잘려": the room is cover-cropped on tall phones; keep homes inside the visible width
      const edge=max(0,-bx/bw)+.09,u=min(1-edge,max(edge,u0));
      d.tx=u;d.ty=v;if(instant){d.x=u;d.y=v;}
      else d.walk=1;
    }
  }
  layout(true);
  let homeBx=0;
  const asleep=Number.isFinite(st.at)&&Date.now()-st.at>NAP_AFTER;
  if(asleep){for(const d of dogs){d.pose="sleep";}hint="Shh… they’re napping. Tap to wake them!";}
  function resize(){
    const w=max(1,canvas.clientWidth),h=max(1,canvas.clientHeight);
    if(stopped||w<2||h<2)return;
    const scale=min(2.4,devicePixelRatio||1.5,1440/h,1140/w);
    const width=Math.round(w*scale),height=Math.round(h*scale);
    if(nextPaint&&canvas.width===width&&canvas.height===height)return;
    canvas.width=width;canvas.height=height;
    c.setTransform(canvas.width/1000,0,0,canvas.width/1000,0,0);
    c.imageSmoothingQuality="high";
    H=1000*canvas.height/canvas.width;
    if(held&&nextPaint){const t=held.go?-1:max(0,held.t);held=null;if(t<0)letGo(true);else{measureBar();arrive(t);if(!held)letGo(true);}}   // turned, or a longer line under the room: the spots are laid out anew
    // Changing the backing size clears the canvas, even behind a translucent dialog.
    if(nextPaint){measureBar();if(react)again();paint(performance.now(),true);}
  }
  // 12-16 the #myBar name tag (DOM, drawn over the canvas) hid the oven labels on short / wide screens: keep its
  // right and bottom edge in canvas units, measured only when the bar or the canvas changes size (never per frame)
  let pane=null,lower=0;   // 12-24 the window onto the square, and how far the room is let down on a low screen so that its back wall shows
  let barR=0,barB=0,satC=0;   // 12-17 satC: the phone status bar (safe area) in canvas units; the HTML header already sits below it
  let cssUnit=1,floorEdge=0;
  function measureBar(){
    barR=barB=0;
    const el=document.getElementById("myBar"),r=canvas.getBoundingClientRect();
    if(r.width<2)return;
    cssUnit=1000/r.width;
    const ban=document.querySelector("#village .v-banner");
    satC=ban?max(0,ban.getBoundingClientRect().top-r.top-14)*1000/r.width:0;
    const note=document.getElementById("vHint")?.getBoundingClientRect();
    floorEdge=note?.width&&note.top>r.top&&note.top<r.bottom?(note.top-r.top)*cssUnit:H;
    const b=el?.getBoundingClientRect();
    if(b?.width>=2){barR=(b.right-r.left)*1000/r.width;barB=(b.bottom-r.top)*1000/r.width;}
    placePane(r);
  }
  // 12-24 the party outside the window: Pizza Street's square with what the walks have brought (street.js draws it), and one bulb
  // round the frame for each of the fourteen things. Tall room: over the painted window. Low room: on the wall beside the name card.
  function placePane(r){
    const edge=id=>{const b=document.getElementById(id)?.getBoundingClientRect();return b?.width&&b.bottom>r.top&&b.top<r.bottom&&b.left<r.right?(b.bottom-r.top)*cssUnit:0;};
    const img=pics.lounge_bg,h=img.height*max(1000/img.width,H/img.height),wall=.445*h+H-h,games=edge("vClose");
    lower=0;
    if(wall>games+390){const x=max(barR+16,546);pane={x,y:games+18,w:986-x,h:min(wall-games-66,(986-x)*1.26)};}   // as wide as the name card leaves room for
    else{
      const y=max(edge("vTitle"),games)+12,x=max(barR+16,440);
      lower=clamp(y+250-wall,0,h*.2-140);
      const high=max(200,wall+lower-y+16),w=min(986-x,high*2.2);
      pane={x:986-w,y,w,h:high,low:true};
    }
    paneArt=null;
  }
  const paneName=document.createElement("span");
  paneName.id="partyWindow";paneName.setAttribute("role","img");canvas.after(paneName);
  // The painted window above the new one is walled up: bricks and plaster from the same picture.
  let wallUp=null;
  function bricks(){
    wallUp=document.createElement("canvas");wallUp.width=335;wallUp.height=330;const x=wallUp.getContext("2d");
    x.drawImage(pics.lounge_bg,690,100,68,330,0,0,68,330);x.drawImage(pics.lounge_bg,905,835,120,60,68,0,267,330);
  }
  let paneArt=null,seen={have:0,wait:false},fall=null;
  function lookOut(){
    const s=window.ZStreet?.outside?.();if(!s||fall)return;
    // The new thing comes to the table while the child is looking, once for each walk.
    const news=s.have>s.seen,watching=news&&free()&&!night&&!canvas.inert&&!isCovered();
    const now={have:news?s.have-1:s.have,wait:s.wait,paws:!!window.ZStreet.ready?.(),party:s.party};
    if(watching){
      window.ZStreet.saw(s.have);
      partyDue=s.have===14||s.have===21;
      if(motion.matches){now.have=s.have;sound(990);}
      else{fall=-.5;alone(true);say(speaker()+(ko?"저기 봐! 뭐가 왔어!":"Look! Something is here!"),9,true);}   // a moment to look up first
    }
    picks=window.ZStreet.spots?.()||{};
    if(now.have!==seen.have||now.wait!==seen.wait||now.paws!==seen.paws||now.party!==seen.party){seen=now;paneArt=null;}
    const n=min(14,seen.have),there=document.documentElement.lang==="ko",given=min(7,seen.have-14);
    paneName.setAttribute("aria-label",there?"창밖 광장: 14가지 중 "+n+"가지가 준비됐어요."+(seen.wait&&n<14?" 새 꾸러미가 기다려요.":"")+(given>0?" 일곱 집 중 "+given+"집이 피자를 받았어요.":""):
      "The square outside: "+n+" of 14 things are ready."+(seen.wait&&n<14?" A new parcel is waiting.":"")+(given>0?" "+given+" of 7 houses have had their pizza.":""));
    urgent=true;
    if(watching&&motion.matches){arrive();if(!held)onward();}
  }
  function fallen(){
    fall=null;seen={...seen,have:seen.have+1};lookOut();paneArt=null;urgent=true;sound(990);
    if(pane)burst(pane.x+pane.w/2,pane.y+pane.h*.7,"s",3);
    arrive();if(!held){clearToast();onward();}
  }
  // 12-25 while today's new thing comes in and waits for its place, the room shows that and one big line: the buttons and the line under
  // them are away (cove.css .arriving). Afterwards everything is back, and only then the pup says whose party it was.
  let partyDue=false,keyed=false;
  const speaker=()=>{const who=pupName(solo);return (ko?(window.ZKo?.(who)??who):who)+": ";};
  function alone(on){
    if(!village?.classList||village.classList.contains("arriving")===on)return;
    const parts=["vBar","cTray"].map(id=>document.getElementById(id)).filter(Boolean);
    if(on)keyed=parts.some(el=>el.contains(document.activeElement));   // whoever was at a button goes on at the first spot
    village.classList.toggle("arriving",on);for(const el of parts)el.inert=on;
    if(on)canvas.dispatchEvent(new CustomEvent("zz-next"));   // village.js holds its own line back
  }
  function onward(){
    const party=partyDue;partyDue=false;alone(false);
    canvas.dispatchEvent(new CustomEvent(party?"zz-party":"zz-next"));   // village.js: the line and the button of the moment
    if(party)feast();
  }
  // 12-24 the fourteenth thing is there: hearts from the pup and confetti under the lamps, once (ZStreet.saw keeps it).
  function feast(){
    if(asleepNow())wakeAll();
    endTrick(front());set(front(),"idle");eventAt=max(eventAt,8);   // no romping off: it sits there and beams
    [80,650,1220].forEach((ms,i)=>setTimeout(()=>{
      if(stopped||night||canvas.inert||!pane)return;
      const d=front();d.hop=.001;urgent=true;if(!i)voice(d.id,"bark",{gap:.2});
      burst(d.box.x,d.box.top+40,"h",5);burst([500,280,720][i],pane.y+pane.h+120,"c",9);
    },ms));
  }
  // 12-24 the same fourteen bulbs hang across the room's back wall, under the name card and the window: the party comes indoors.
  let wallArt=null;
  const BULB=8,twinkling=()=>!!seen.party&&seen.have>=14&&!motion.matches;   // the day of the party
  function wallBulbs(){
    const x=pane.x-10,y=pane.y+pane.h,ends=[[0,max(barB,pane.y)+54],[x,y+38],[1000,y+48]];
    return Array.from({length:14},(_,i)=>{
      const u=(i+.5)*1000/14,[a,b]=u<x?ends:ends.slice(1),t=(u-a[0])/(b[0]-a[0]);
      return [u,mix(a[1],b[1],t)+4*t*(1-t)*(u<x?34:12)];
    });
  }
  // 12-25 after the party every second bulb is a little house: its windows light up when that house of the street has had its pizza.
  // The child may hang a new one on another free hook: picks.h3 = the hook of the fourth house. -1 = a hook that is still dark.
  function hooks(n){
    const at=Array(7).fill(-1),Z=window.ZStreet;
    for(let k=15;k<=min(n,21);k++){const old=Z.homes(k-1),i=Z.homes(k).findIndex((v,j)=>v&&!old[j]),want=parseInt(picks["h"+i],10);at[at[want]===-1?want:at[i]<0?i:at.indexOf(-1)]=i;}
    return at;
  }
  const houses=()=>seen.have>=14&&!seen.party?hooks(seen.have-(held?.house>=0?1:0)):null;
  function drawHome(x,cx,cy,i,on){
    const w=18,h=14,top=cy-6,col=["#f6cf5a","#e8735a","#f3e3c2","#e08a4c","#7fb8e0","#8fd6aa","#b9a3dc"][i];
    if(on){const g=x.createRadialGradient(cx,cy+2,2,cx,cy+2,26);g.addColorStop(0,"#ffe48ae0");g.addColorStop(1,"#ffe48a00");x.fillStyle=g;x.fillRect(cx-26,cy-24,52,52);}
    x.lineWidth=1.3;x.strokeStyle="#4a2c18";x.fillStyle=on?col:"#77716c";x.beginPath();x.rect(cx-w/2,top,w,h);x.fill();x.stroke();
    x.fillStyle=on?"#c8432b":"#57504b";x.beginPath();x.moveTo(cx-w/2-3,top+.5);x.lineTo(cx,top-9);x.lineTo(cx+w/2+3,top+.5);x.closePath();x.fill();x.stroke();
    x.fillStyle=on?"#fff6b8":"#38332f";for(const a of [-6.2,1.4]){x.fillRect(cx+a,top+3.4,4.8,6);}
  }
  function drawWall(){
    if(!wallArt){
      const k=canvas.width/1000,q=3.2,at=wallBulbs(),x=(wallArt=document.createElement("canvas")).getContext("2d");
      wallArt.width=canvas.width;wallArt.height=Math.round((max(...at.map(p=>p[1]))+100)*k);x.scale(k*q,k*q);
      x.strokeStyle="#3a2417";x.lineWidth=1.3;x.beginPath();x.moveTo(0,(at[0][1]-30)/q);
      for(const [u,v] of at)x.lineTo(u/q,(v-30)/q);
      x.lineTo(1000/q,(at[13][1]-30)/q);x.stroke();
      const homes=houses();
      at.forEach(([u,v],i)=>{x.fillStyle="#3a2417";x.fillRect(u/q-2.4,(v-32)/q,4.8,4.4);if(homes&&i%2===0)return drawHome(x,u/q,v/q,max(0,homes[i/2]),homes[i/2]>=0);window.ZStreet.bulb(x,u/q,v/q,BULB,i,i<seen.have);});
    }
    c.drawImage(wallArt,0,0,1000,wallArt.height*1000/wallArt.width);
  }
  // 12-25 the collected things stand in the room, too: the party table in the free corner between the bench and the pizza boxes,
  // right of the pup. As wide as the resting pup leaves room for, and too narrow a gap (the great Dough on some screens) gives a smaller one.
  // Scenery only, in the count of the window. The friends stay outside; each one's balloon hangs here.
  const partyImg={};
  let roomArt=null,roomKey="";
  function restSize(){   // of the pup's largest resting picture, in canvas units: half its width, and its height
    const d=dogs[solo],unit=homeUnit(d,(kid?kid.h:d.p.size)*bh),base=kid?.pose("happy"),wide=kid?kid.pose("play"):pics[d.p.poses[PLAYING[d.id]][0]];
    const tall=!wide?unit:kid?unit*wide.height/(base||wide).height:unit*d.p.poses[PLAYING[d.id]][1];
    return {half:(wide?tall*wide.width/wide.height:unit)/2,tall:max(unit,tall)};
  }
  let picks={};   // where the child put things (zizzan:street:v1 spots), read in lookOut()
  const HOMES_FRONT=["tray","cushions","letters","balloon0","balloon1","balloon2","tomatoes","card"];
  function cornerAt(){
    if(!pane||canvas.inert||!seen.have)return null;
    const rest=restSize(),right=988,foot=P(0,.652)[1],left=clamp(P(.5,0)[0]+rest.half+14,660,right-190),w=right-left,low=pane.y+pane.h+72;
    // Behind a small pup there is floor to the left of the table, too, and in a tall room the letters hang from the lamps above it.
    const back=min(P(...FRONT)[1]-rest.tall-6,P(0,.585)[1]),fx=max(P(.335,0)[0],16),size=min(165,(back-low)/1.178,(left-fx)*.47),at=fx+(left-fx)*.24,bulbs=wallBulbs();
    const under=(x,r)=>bulbs.reduce((y,p)=>abs(p[0]-x)<r?max(y,p[1]):y,0)+30,string=under(at,90)-4,room=back-size*.851-string-6;
    // 12-25 more places for the child to choose from: the floor beside the pup, the floor by the bowl, round the bed, the wall above the bed.
    const feet=P(...FRONT)[1],bowl=plate(),x0=max(16,bx+16),end=min(floorEdge,H),bed={x:P(.072,0)[0],y:P(0,.518)[1],w:.248*bw,h:.114*bh};
    const wide=min(300,min(bowl.x-bowl.r*1.45,P(.5,0)[0]-rest.half)-14-x0,(feet+10-P(0,.64)[1])/.66),wall={x:x0,y:max(under(x0+(P(.32,0)[0]-x0)/2,170),barB+20),r:min(P(.32,0)[0],P(.5,0)[0]-rest.half-8),b:bed.y-8};
    const near={x:x0,y:feet+30,r:bowl.x-bowl.r*1.45-14,b:end-clamp((end-max(0,barB))*.22,12,85)-54};   // above the strip for the messes
    return {x:left,w,foot,top:foot-w*.43,sky:max(P(0,.478)[1],low),floor:size>=75?{y:back,size,x:fx,h:back-low,gap:left-fx}:null,line:size>=75&&room>=90?{x:at,y:string,h:min(room,150)}:null,
      left:wide>=190?{x:x0+(min(bowl.x-bowl.r*1.45,P(.5,0)[0]-rest.half)-14-x0-wide)/2,w:wide,foot:feet+10}:null,bed:bed.x>-4&&bed.x+bed.w<P(.5,0)[0]-rest.half+25?bed:null,wall:wall.b-wall.y>=110&&wall.r-wall.x>=150?wall:null,near:near.b-near.y>=120&&near.r-near.x>=150?near:null};
  }
  // The box of one thing in one spot, or null: that spot is not there on this screen.
  function boxAt(q,name,id,table){
    const kind=kindOf(name),k=RATIO[kind],box=(cx,foot,w)=>({x:cx-w/2,y:foot-w*k,w,h:w*k}),fit=(r,most)=>{const w=min(r.r-r.x,(r.b-r.y)/k,most);return box((r.x+r.r)/2,r.b,w);};
    if(id==="corner"){
      if(kind==="table")return box(q.x+q.w/2,q.foot,q.w);
      if(kind==="lamps")return {x:q.x,y:q.sky,w:q.w,h:q.w*.2};
      if(kind==="balloon"){const i=+name[7],b=box(q.x+q.w*(q.floor?[.17,.83,.5]:[.13,.36,.245])[i],q.top-q.w*((q.floor?[.06,.04,.22]:[.1,.15,.3])[i]+(table.x===q.x?0:.12)),q.w*(q.floor?.3:.21));b.y=max(b.y,q.sky-60);return b;}   // never up over the window
      if(kind==="cushions"){const b=box(q.x+q.w*.81,q.top+q.w*(table.x===q.x?.05:-.13),q.w*.38);b.y=max(b.y,q.sky-60);return b;}
      return box(q.x+q.w*.14,q.top+q.w*.16,q.w*.3);   // the tomatoes, on the table's edge
    }
    const {x,w,on}=table;
    if(id==="table")return box(x+.47*w,on,.56*w);
    if(id==="left")return q.left&&{x:q.left.x,y:q.left.foot-q.left.w*k,w:q.left.w,h:q.left.w*k};
    if(id==="bed")return q.bed&&{...q.bed,ring:true};
    if(id==="wall"){
      if(q.line)return {x:q.line.x-q.line.h/k/2,y:q.line.y,w:q.line.h/k,h:q.line.h};
      return kind==="card"?box(x+.84*w,on+w*.02,.32*w):box(x+.85*w,on+w*.02,.23*w);   // no wall there: on the table
    }
    if(id==="shelf")return box(x+.14*w,on+w*.02,.3*w);
    if(id==="front")return q.near&&fit(q.near,kind==="balloon"?130:300);
    if(id==="nook")return q.wall&&fit(q.wall,kind==="balloon"?120:190);
    const f=q.floor;if(!f)return null;
    return box(f.x+f.gap*(id==="backA"?.24:.72),f.y,min(kind==="tray"||kind==="card"?f.gap*.47:f.size,f.h/k));
  }
  // Where everything stands after n walks: the child's own choice, or else where it has always stood, or else the next free spot.
  function placed(q,n){
    const at={},taken=new Set();
    let table={x:q.x,w:q.w,on:q.top+q.w*.14};
    for(const name of new Set(BROUGHT.slice(0,n))){
      if(name==="letters"&&n>=13)continue;   // the card takes their place
      const usual=HOMES[name],first=!q.floor&&(name==="cushions"||name==="tomatoes"&&table.x===q.x)?["corner"]:[],own=usual.includes(picks[name])?[picks[name]]:[];
      let id,b;
      for(id of [...own,...first,...usual,"shelf"]){b=!taken.has(id)&&boxAt(q,name,id,table);if(b)break;}
      if(ROOMY.includes(id)||id==="wall"&&q.line)taken.add(id);
      if(name==="table"&&id==="left")table={x:b.x,w:b.w,on:b.y+b.w*.14};
      at[name]={id,...b};
    }
    return {at,taken,table};
  }
  const standsAt=(name,id)=>{if(picks[name]!==id)return false;const q=cornerAt();return !!q&&placed(q,seen.have).at[name]?.id===id;};
  // Every thing with its box: name, centre, foot, width, height / width. n = how many walks have brought something.
  function cornerThings(q,n){
    const {at,table}=placed(q,n),list=[];
    for(const name of ["cushions","balloon0","balloon1","balloon2","table","lamps","tray","tomatoes","letters","card"]){
      const t=at[name];if(!t||held?.name===name)continue;
      list.push({...t,key:name,name:kindOf(name),i:+name[7]||0,on:table});
      if(name==="tray"&&n>=4)list.push(topping(t,n));
    }
    return list;
  }
  function topping(t,n){const pie=n>=14,w=t.w*(pie?.88:.68),h=w*(pie?.6:.74);return {key:"tray",name:pie?"pizza":"dough",x:t.x+(t.w-w)/2,y:t.y+t.h-t.w*(pie?.06:.1)-h,w,h};}
  const SCARVES=[1,3,0,2].filter(id=>id!==solo).map(id=>SCARF[id]);   // street.js lets the friends come in this order
  function paintThing(at,t,n){
    const Z=window.ZStreet,x=t.x+t.w/2,foot=t.y+t.h,glow=i=>n<7?"":n<12?"#ffd97a":LAMP[i%6];
    if(t.name==="house"){at.save();at.translate(x,t.y+t.h*.56);at.scale(t.w/24,t.w/24);drawHome(at,0,0,t.i,true);at.restore();return;}
    if(t.name==="lamps"&&t.ring){   // laid round the pup's bed
      const rx=t.w/2,ry=t.h/2,cy=t.y+ry;at.strokeStyle="#3a2417";at.lineWidth=4;at.beginPath();at.ellipse(x,cy,rx,ry,0,0,7);at.stroke();
      for(let i=0;i<12;i++){const a=(i+.5)*PI/6;Z.lamp(at,x+cos(a)*rx,cy+sin(a)*ry,t.w*.042,glow(i));}
      return;
    }
    if(t.name==="lamps"){
      const w=t.w,r=t.x+w*.97,l=t.x+w*.03;
      at.strokeStyle="#3a2417";at.lineWidth=4;at.beginPath();at.moveTo(l,t.y+4);at.quadraticCurveTo(x,t.y+w*.24,r,t.y+4);at.stroke();
      for(let i=0;i<6;i++){const u=(i+.5)/6,s=1-u,p=w*.052;Z.lamp(at,l*s*s+2*u*s*x+r*u*u,t.y+4+2*u*s*w*.235+p,p,glow(i));}
      return;
    }
    if(t.name==="balloon"){
      if(t.tie){at.strokeStyle="#5a3214";at.lineWidth=2.5;at.beginPath();at.moveTo(x,foot);at.quadraticCurveTo(x+t.w*.1,mix(foot,t.tie[1],.5),...t.tie);at.stroke();}
      const r=t.w/2,cy=t.y+r*1.12,g=at.createRadialGradient(x-r*.35,cy-r*.45,r*.05,x,cy,r*1.15);g.addColorStop(0,"#ffffff");g.addColorStop(.28,SCARVES[t.i]);g.addColorStop(1,SCARVES[t.i]);
      at.fillStyle=g;at.beginPath();at.ellipse(x,cy,r,r*1.12,0,0,7);at.fill();at.beginPath();at.moveTo(x,cy+r*1.08);at.lineTo(x-r*.18,foot);at.lineTo(x+r*.18,foot);at.fill();
      return;
    }
    if(t.name==="card")return Z.card(at,x,t.y+t.h/2,t.w);
    let im=t.name==="pizza"?pizzaImg.pepperoni:partyImg[t.name];
    if(!im){im=partyImg[t.name]=new Image();im.src="street/"+t.name+".webp";}
    if(!ready(im)){im.addEventListener("load",()=>{roomArt=null;urgent=true;},{once:true});return;}
    at.save();at.filter="sepia(.12) saturate(1.1) brightness(.98)";at.drawImage(im,t.x,t.y,t.w,t.h);at.restore();
  }
  function drawCorner(){
    const q=cornerAt();if(!q)return;
    const n=seen.have,things=cornerThings(q,n),y0=min(q.sky,...things.map(t=>t.y))-24,k=canvas.width/1000,key=[n,canvas.width,H,held?.name,...things.map(t=>[t.x,t.y,t.w])].flat().map(v=>typeof v==="number"?Math.round(v):v).join();
    if(!roomArt||roomKey!==key){
      const at=(roomArt??=document.createElement("canvas")).getContext("2d");roomKey=key;
      roomArt.width=canvas.width;roomArt.height=max(1,Math.round((H-y0)*k));at.scale(k,k);at.translate(0,-y0);
      const oval=(x,y,rx,ry,col)=>{const g=at.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+"00");at.save();at.translate(x,y);at.scale(rx,ry);at.fillStyle=g;at.fillRect(-1,-1,2,2);at.restore();};
      // from the seventh thing on the lamps burn: their light lies on the floor, in colours from the twelfth on
      if(n>=7)for(let i=0;i<6;i++)oval(90+i*165,P(0,.53+.05*(i%2))[1],170,85,(n>=12?LAMP[i]:"#ffdf80")+(n>=12?"b0":"a0"));
      if(n>=14)for(let i=0;i<54;i++){   // the party was here: confetti on the floor
        const u=(i*.6180339+.05)%1,v=.47+.47*((i*.4142135+.3)%1);at.save();at.translate(u*1000,P(0,v)[1]);at.scale(1,.7);at.rotate(i*2.4);at.fillStyle=LAMP[i%6];at.fillRect(-13,-7,26,14);at.restore();}
      const has=name=>things.find(t=>t.name===name),lamps=has("lamps"),table=has("table");
      for(const t of things)if(t.name==="table")oval(t.x+t.w/2,t.y+t.h-4,t.w*.62,t.w*.13,"#1e0c02aa");
        else if(/^(?:back|front)/.test(t.id)&&t.name!=="balloon")oval(t.x+t.w/2,t.y+t.h-3,t.w*.62,t.w*.16,"#1e0c02aa");
      if(lamps&&!lamps.ring){at.fillStyle="#6b4226";for(const u of [.03,.97])at.fillRect(q.x+q.w*(u-.014),q.sky,q.w*.028,q.foot-q.w*.1-q.sky);}
      for(const t of things){
        if(t.name==="balloon")t.tie=t.id==="corner"?[q.x+q.w*.03,table?.id==="corner"||lamps&&!lamps.ring?q.top+q.w*.1:q.foot-q.w*.1]:t.id==="nook"?[t.x+t.w/2,q.wall.b+22]:null;
        paintThing(at,t,n);
      }
    }
    c.drawImage(roomArt,0,y0,1000,roomArt.height/k);
  }
  // 12-25 the child puts today's thing in its place: it comes big into the middle of the room, two or three spots glow, and a tap (or a
  // drag) sends it there. Nobody has to: after six seconds, or when the child goes on, it goes to its usual spot. Only a choice is saved.
  let held=null;
  const WAIT=6,spotBox=document.createElement("div");
  spotBox.id="roomSpots";spotBox.setAttribute("role","group");
  const isKo=()=>document.documentElement.lang==="ko";
  const SPOT={corner:["In the window corner","창가 구석에 두기"],left:["Next to the pup","강아지 옆에 두기"],table:["On the table","식탁 위에 두기"],shelf:["On the table","식탁 위에 두기"],front:["Next to the bowl","밥그릇 옆에 두기"],backA:["At the back, left","안쪽 왼편에 두기"],
    backB:["At the back, right","안쪽 오른편에 두기"],wall:["On the wall","벽에 걸기"],nook:["Above the pup’s bed","강아지 침대 위에 걸기"],bed:["Around the pup’s bed","강아지 침대에 두르기"],hook:["On the string of lamps","전구 줄에 걸기"]};
  const WORDS=[["Our party table! Where does it go?","파티 식탁이 왔어! 어디에 둘까?"],["Little lamps! Where do they go?","꼬마전구야! 어디에 둘까?"],["What a big tray! Where does it go?","커다란 쟁반이야! 어디에 둘까?"],["Pizza dough! Where shall we put it?","말랑말랑 피자 반죽! 어디에 둘까?"],
    ["Four cushions! Where do they go?","방석이 네 개! 어디에 둘까?"],["Three letters! Where do they go?","편지가 세 통! 어디에 둘까?"],["The lamps are on! Where do they go?","전구에 불이 켜졌어! 어디에 둘까?"],["A balloon from our friend! Where does it go?","친구가 풍선을 줬어! 어디에 둘까?"],
    ["Another balloon! Where does it go?","풍선이 또 왔어! 어디에 둘까?"],["Fresh tomatoes! Where do they go?","싱싱한 토마토야! 어디에 둘까?"],["The third balloon! Where does it go?","세 번째 풍선이야! 어디에 둘까?"],["Lamps in every colour! Where do they go?","알록달록 전구야! 어디에 둘까?"],
    ["A card for you! Where does it go?","너한테 온 카드야! 어디에 둘까?"],["The big pizza is here! Where does it go?","커다란 피자가 왔어! 어디에 둘까?"],["A lamp for the house we fed! Where does it go?","배달한 집에 불이 켜졌어! 어디에 걸까?"]];
  // 12-25 at the next visit the pup says once what became of the thing (village.js shows it before the step of the day).
  const THANKS={table:["I saved my seat at the table you placed!","네가 놓은 식탁에 내 자리 맡아 놨어!"],lamps:["I can’t stop looking at the lamps you hung!","네가 달아 준 전구, 자꾸 쳐다보게 돼!"],tray:["I saw my face in the tray you put down!","네가 놓은 쟁반에 내 얼굴이 비쳤어!"],
    dough:["I only sniffed the dough you put down. Really!","네가 놓은 반죽, 냄새만 맡았어. 진짜야!"],pizza:["I saved you a slice of the pizza you put down!","네가 놓은 피자, 한 조각은 네 거야!"],cushions:["I slept on the cushions you put down. So soft!","네가 놓은 방석에서 잤어! 푹신푹신해!"],
    letters:["I looked at the letters you put up ten times!","네가 놓은 편지를 열 번이나 봤어!"],balloon:["I played with the balloon you put up!","네가 둔 풍선이랑 놀았어!"],tomatoes:["I guarded the tomatoes you put down!","네가 놓은 토마토, 내가 잘 지켰어!"],
    card:["I keep looking at the card you put up!","네가 둔 카드, 보고 또 봤어!"],house:["The little house lamp you hung is so pretty!","네가 단 집 전구가 반짝반짝 예뻐!"]};
  let memo=(p=>{
    const name=!p?"":/^h\d$/.test(p.k)?"house":p.k==="tray"&&p.n>3?p.n>=14?"pizza":"dough":kindOf(p.k),line=THANKS[name];
    return Array.isArray(line)?{text:isKo()?["아까 ","어제 ",""][p.ago]+line[1]:line[0],pose:"happy"}:null;
  })(window.ZStreet?.recall?.());
  const newest=n=>n>14?"house":BROUGHT[n-1];
  function todaysThing(){const q=cornerAt(),name=newest(seen.have);return q&&placed(q,seen.have).at[name]||null;}
  // The last of the seven house lamps has one hook left, so it just lights up, and the closing line is true at once.
  function arrive(again){   // again: seconds already waited, when the room has changed its size
    const n=seen.have,name=newest(n),d=front();
    if(held||!n||n>20||!pane||stopped||night||canvas.inert||isCovered())return;
    fitRoom(pics.lounge_bg);   // it may come before the first picture of this size is drawn
    let spots,usual,house=-1;
    if(n>14){
      const at=hooks(n),was=hooks(n-1),bulbs=wallBulbs();
      usual=at.findIndex((h,i)=>h>=0&&was[i]<0);house=at[usual];
      spots=[0,1,2,3,4,5,6].filter(i=>was[i]<0).sort((a,b)=>abs(a-usual)-abs(b-usual)).slice(0,3).map(i=>{const [x,y]=bulbs[i*2];return {id:String(i),x:x-34,y:y-38,w:68,h:68};});
      usual=String(usual);
    }else{
      const q=cornerAt(),{at,taken,table}=placed(q,n);usual=at[name].id;taken.delete(usual);
      spots=[usual,...HOMES[name].filter(id=>id!==usual&&!taken.has(id))].map(id=>({id,...boxAt(q,name,id,table)})).filter(s=>s.w).slice(0,3);
    }
    if(asleepNow())wakeAll();
    const ratio=n>14?1:name==="lamps"?.3:RATIO[kindOf(name)],foot=P(...FRONT)[1]+20,w=min(333,340/ratio,(foot-max(cornerAt()?.floor?.y??0,pane.y+pane.h+90)-14)/ratio);
    held={name,house,n,spots,usual,t:again||0,x:500-w/2,y:foot-w*ratio,w,h:w*ratio};
    // the pup makes room for it, on the side without a glowing spot
    if(d.pose!=="sick"){endTrick(d);set(d,"idle");d.tx=/^(?:table|lamps)$/.test(name)?.82:.18;d.ty=d.tx>.5?.885:FRONT[1];if(motion.matches){d.x=d.tx;d.y=d.ty;}else d.walk=1;d.face=d.tx<.5?1:-1;}
    alone(true);if(again===undefined)say(speaker()+WORDS[min(n,15)-1][+ko].replace("! ","!\n"),WAIT+1,true);
    const k=canvas.clientWidth/1000;
    Object.assign(spotBox.style,{left:canvas.offsetLeft+"px",top:canvas.offsetTop+"px"});
    spotBox.setAttribute("aria-label",isKo()?"새 물건을 둘 곳":"Places for the new thing");
    spotBox.replaceChildren(...spots.map(s=>{
      const b=document.createElement("button"),bw=max(48,s.w*k),bh=max(48,s.h*k),[en,kr]=SPOT[n>14?"hook":s.id];
      b.type="button";b.dataset.spot=s.id;b.setAttribute("aria-label",(isKo()?kr:en)+(n>14?" "+(+s.id+1):""));
      Object.assign(b.style,{left:(s.x+s.w/2)*k-bw/2+"px",top:(s.y+s.h/2)*k-bh/2+"px",width:bw+"px",height:bh+"px"});
      b.addEventListener("click",()=>{lastTouch=time;send(s.id,true);});return b;
    }));
    if(!spotBox.isConnected)canvas.after(spotBox);
    for(const does of ["happy","hm","play","sleep"])if(kid)kid.pose(does);else if(does!=="sleep")moodPic(d,does);   // ready when it is wanted
    if(keyed){keyed=false;spotBox.firstChild.focus({preventScroll:true});}
    roomArt=wallArt=paneArt=null;urgent=true;
  }
  function closeSpots(){if(spotBox.contains(document.activeElement))canvas.focus({preventScroll:true});spotBox.replaceChildren();}
  function send(id,chosen){
    if(!held||held.go)return;
    const s=held.spots.find(v=>v.id===id);if(!s)return letGo();
    if(chosen){
      const key=held.house>=0?"h"+held.house:held.name;
      if(window.ZStreet.put(key,id)===false){
        // Keep the targets active for another try. On timeout, leave the default spot quietly.
        held.t=0;held.drag=null;held.saveFailed=true;
        say(isKo()?"저장하지 못했어요. 자리를 다시 골라 주세요.":"Couldn’t save. Pick a spot again.",WAIT,true);
        return;
      }
      memo=null;picks=window.ZStreet.spots();sound(870);
    }else if(held.saveFailed)return letGo();
    closeSpots();held.drag=null;held.go={t:0,x:held.x,y:held.y,w:held.w,to:s};urgent=true;
    if(motion.matches)land();
  }
  function land(){
    const s=held.go.to,name=held.name,house=held.house,d=front();letGo();
    burst(s.x+s.w/2,s.y+s.h*.4,"s",3);sound(990);
    if(d.pose==="idle"){d.hop=.001;d.face=s.x+s.w/2<500?-1:1;}
    const q=cornerAt(),t=house>=0?{...s,key:"house",name:"house"}:q&&cornerThings(q,seen.have).filter(t=>t.key===name).pop();if(t)visitThing(t);
  }
  // the thing stands in its place, and the pup comes back to its own, next to it
  function letGo(any){
    if(!held&&!any)return;
    held=null;closeSpots();roomArt=wallArt=paneArt=null;urgent=true;
    const d=front();if(d.pose!=="sick"){d.tx=FRONT[0];d.ty=FRONT[1];if(motion.matches){d.x=d.tx;d.y=d.ty;d.walk=0;}else d.walk=1;}
    if(toast&&!buyAsk)clearToast();
    if(!stopped)onward();
  }
  // Everything on the floor and the walls that the pup must not stand in front of.
  function solids(){
    const q=cornerAt(),p=plate(),w=waterAt(),prop=propAt(),all=(q?cornerThings(q,seen.have):[]).map(t=>({l:t.x,r:t.x+t.w,t:t.y,b:t.y+t.h}));
    all.push({l:p.x-p.r*1.45,r:p.x+p.r*1.45,t:p.y-p.r*.9,b:p.y+p.r*.6},{l:w.x-65,r:w.x+65,t:w.y-50,b:w.y+30},{l:bx+.67*bw,r:1000,t:by+.665*bh,b:H},{l:bx+.07*bw,r:bx+.32*bw,t:by+.46*bh,b:by+.6*bh},{l:0,r:barR,t:0,b:barB});
    if(pane)all.push({l:pane.x,r:pane.x+pane.w,t:pane.y,b:pane.y+pane.h});if(prop)all.push({l:prop.x,r:prop.x+prop.w,t:prop.y,b:prop.y+prop.h});
    for(let i=0;i<(care?.poops?.length||0);i++){const [x,y]=messAt(i);all.push({l:x-28,r:x+28,t:y-40,b:y+6});}
    return all;
  }
  // Its picture in that pose at the front of the room.
  function sizeOf(d,does){
    const unit=homeUnit(d,(kid?kid.h:d.p.size)*bh),base=kid?.pose("happy"),own=d.p.poses[does==="sleep"?"sleep":does==="play"?PLAYING[d.id]:"idle"];
    const im=kid?kid.pose(does)||kid.img:own[0]&&(does==="hm"||does==="happy")&&moodPic(d,does)||pics[own[0]];
    const h=unit*(kid?does==="hm"||!base?1:im.height/base.height:does==="hm"||does==="happy"?1:own[1]);
    return {w:im.width*h/im.height,h};
  }
  // The free floor nearest to the thing. Nothing free: it stays at home, which is always clear.
  function besides(t,does,d,part=1){
    const size=sizeOf(d,does),all=solids(),foot=clamp(t.y+t.h,P(0,.64)[1],P(0,.84)[1]);let best=null;
    for(let v=.62;v<=.845;v+=.02)for(let x=20;x<=980;x+=15){
      const k=mix(.62,1,clamp((v-.55)/(FRONT[1]-.55),0,1)),w=size.w*k*part/2,y=P(0,v)[1],l=x-w,r=x+w,top=y-size.h*k*part;
      if(l<6||r>994||y>min(floorEdge,H)-8||all.some(b=>b.l<r&&b.r>l&&b.t<y&&b.b>top))continue;
      const far=max(0,t.x-r,l-t.x-t.w)+abs(y-foot)*.7;
      if(!best||far<best.far)best={far,x,v};
    }
    return best;
  }
  function visitThing(t){
    const d=front();let does=DOES[t.name];if(d.pose==="sick"||night||!does)return;
    let u=FRONT[0],v=FRONT[1],up=0,scale=1;
    const lie=does==="sleep"&&sizeOf(d,"sleep"),y=t.y+t.h,k=mix(.62,1,clamp(((y-by)/bh-.55)/(FRONT[1]-.55),0,1));
    const fits=lie?min(1,t.w*1.45/(lie.w*k),(y-t.h*.86-pane.y-pane.h-8)/(lie.h*k)):0;   // not over the window's frame
    if(fits>=.55){scale=fits;up=t.h*.86;u=(t.x+t.w/2-bx)/bw;v=(y-by)/bh;}   // up on the pile
    else{
      let b=besides(t,does,d);
      if(lie&&!b)for(scale of [.85,.78,.7])if(b=besides(t,does,d,scale))break;   // curled up small, as the great Dough does at night (closeShop)
      if(b){u=(b.x-bx)/bw;v=b.v;}else{does="happy";scale=1;}   // no floor for a long pose: it sits at home and beams
    }
    react={does,key:t.key,u,v,up,scale,mid:t.x+t.w/2,s:does==="sleep"?8:6};
    endTrick(d);set(d,"idle");d.napGo=0;d.tx=u;d.ty=v;eventAt=max(eventAt,3);
    if(motion.matches){d.x=u;d.y=v;d.walk=0;}else d.walk=1;
    reacting(0);
  }
  function again(){   // a longer line under the room, or a turned phone: its place by the thing is looked up anew
    if(react.over||react.key==="house"||night||canvas.inert)return;
    fitRoom(pics.lounge_bg);
    const d=front(),q=cornerAt(),t=q&&cornerThings(q,seen.have).filter(t=>t.key===react.key).pop(),at=react.t;if(!t)return;
    if(at>=0){d.up=0;d.scale=1;}
    visitThing(t);
    if(at>=0&&react){d.x=d.tx;d.y=d.ty;d.walk=0;reacting(0);react.t=at;}
  }
  function reacting(dt){
    const d=front(),q=react;
    if(night||canvas.inert)return calm(true);
    if(!(q.t>=0)){
      if(d.tx!==q.u||d.ty!==q.v||d.pose!=="idle")return calm();   // the child has called it away
      if(d.walk>0)return;
      q.t=0;d.face=q.mid<P(d.x,0)[0]?-1:1;d.up=q.up;d.scale=q.scale;d.hop=.001;urgent=true;
      if(q.does==="sleep")set(d,"sleep");else{d.poke=.001;burst(P(d.x,0)[0],P(0,d.y)[1]-sizeOf(d,q.does).h*depth(d)*.9,q.does==="hm"?"s":"h",q.does==="happy"?4:2);}
      return;
    }
    q.t+=dt;
    if(q.does==="play"&&(q.t%1.5)<dt)d.hop=.001;
    if(!q.over&&(q.t>=q.s||(q.does==="sleep"?d.pose!=="sleep":d.pose!=="idle"||d.walk>0)))q.over=true;
    if(q.over&&(q.up||d.pose==="idle"&&d.hold<=0&&d.walk<=0||d.pose==="sleep"))calm();
  }
  function calm(now){   // and home again
    const d=front();react=null;d.up=0;if(!night)d.scale=1;urgent=true;if(night)return;
    if(d.pose==="sleep")set(d,"idle");
    if(d.pose==="sick")return;
    eventAt=max(eventAt,4);
    d.tx=FRONT[0];d.ty=FRONT[1];if(now||motion.matches){d.x=d.tx;d.y=d.ty;d.walk=0;}else d.walk=1;
  }
  function dropped(up){   // let go over a spot, or next to one: it goes there. Anywhere else it floats back.
    const g=held.drag,x=held.x+held.w/2,y=held.y+held.h/2;held.drag=null;held.t=0;
    const near=held.spots.map(s=>[hypot(s.x+s.w/2-x,s.y+s.h/2-y),s]).sort((a,b)=>a[0]-b[0])[0];
    if(up&&hypot(held.x-g.x0,held.y-g.y0)>40&&near[0]<max(near[1].w,near[1].h)*.6+70)return send(near[1].id,true);
    held.x=g.x0;held.y=g.y0;urgent=true;
  }
  function holding(dt){
    if(night||canvas.inert||isCovered())return letGo();
    if(held.go){if((held.go.t+=dt/.6)>=1)land();}
    else if(!held.drag&&(held.t+=dt)>=WAIT)send(held.usual,false);
  }
  function paintHeld(at,b){
    const n=held.n,kind=held.house>=0?"house":kindOf(held.name),t={...b,name:kind,i:held.house>=0?held.house:+held.name[7]||0};
    paintThing(at,t,n);if(kind==="tray"&&n>=4)paintThing(at,topping(t,n),n);
  }
  function drawHeld(t){
    const still=motion.matches,g=held.go,pulse=still?1:.82+.18*sin(t*5);
    if(!g)for(const s of held.spots){   // a warm glow, and the thing as it would stand there
      const x=s.x+s.w/2,y=s.y+s.h/2,r=max(s.w,s.h)*.62+26;
      c.save();c.translate(x,y);c.scale(1,clamp(s.h/s.w,.62,1.2));const l=c.createRadialGradient(0,0,0,0,0,r);l.addColorStop(0,"rgba(255,244,170,"+.85*pulse+")");l.addColorStop(.6,"rgba(255,214,90,"+.5*pulse+")");l.addColorStop(1,"rgba(255,200,60,0)");
      c.fillStyle=l;c.fillRect(-r,-r,2*r,2*r);c.restore();
      c.save();c.globalAlpha=.5;paintHeld(c,s);c.restore();
      c.save();c.strokeStyle="#fffbe0";c.lineWidth=6;c.setLineDash([16,12]);c.globalAlpha=pulse;c.beginPath();c.roundRect(s.x-10,s.y-10,s.w+20,s.h+20,26);c.stroke();c.restore();
    }
    const u=g?ease(clamp(g.t,0,1)):0,b=g?{x:mix(g.x,g.to.x,u),y:mix(g.y,g.to.y,u)-sin(PI*u)*120,w:mix(g.w,g.to.w,u)}:{x:held.x,y:held.y+(still||held.drag?0:sin(t*3)*7),w:held.w};
    b.h=b.w*held.h/held.w;
    const pop=g||still?1:min(1,.5+held.t*2.2);
    if(!g){const x=b.x+b.w/2,y=b.y+b.h/2,r=b.w*.85,l=c.createRadialGradient(x,y,0,x,y,r);l.addColorStop(0,"rgba(255,250,215,.9)");l.addColorStop(.55,"rgba(255,236,160,.45)");l.addColorStop(1,"rgba(255,226,120,0)");c.fillStyle=l;c.fillRect(x-r,y-r,2*r,2*r);}
    c.save();c.translate(b.x+b.w/2,b.y+b.h);c.scale(pop,pop);c.translate(-b.x-b.w/2,-b.y-b.h);paintHeld(c,b);c.restore();
  }
  // The morning of a walk: paw prints cross the floor to the window.
  const PRINTS=[[.685,.625,70],[.745,.58,63],[.69,.535,56],[.74,.495,49]],ASIDE=[[.075,.815,72],[.16,.765,66],[.085,.715,60],[.165,.67,54]];   // aside: left of the pup, once the party table stands in the way
  function drawPrints(){
    if(!seen.paws||night||!pawImg.naturalWidth)return;
    (seen.have&&!standsAt("table","left")?ASIDE:PRINTS).forEach(([u,v,s],i)=>{const [px,y]=P(u,v),x=max(px,s/2+8);c.save();c.globalAlpha=.9;c.translate(x,y);c.scale(1,.8);c.rotate(i%2?.35:.1);c.drawImage(pawImg,-s/2,-s/2,s,s*pawImg.naturalHeight/pawImg.naturalWidth);c.restore();});
  }
  // 12-25 what today's walk brings waits in the room, wrapped, with a tag that says how to open it, until the walk is done. The free
  // floor beside the pup decides how large it is; no room at all beside the great Dough = only the one in the window.
  let parcelKey="",parcelBox=null;
  function parcelAt(){
    if(!seen.paws||seen.have>=14||night||canvas.inert||held||fall!==null||!window.ZStreet?.parcel)return null;
    const key=[seen.have,H,floorEdge,barB,barR,care?.poops?.length,kid?.stage,!!kid?.pose("happy"),!!kid?.pose("play"),pane?.x,pane?.h,JSON.stringify(picks)].join();
    if(key===parcelKey)return parcelBox;
    parcelKey=key;parcelBox=null;
    const rest=restSize(),[hx,hy]=P(...FRONT),all=[...solids(),{l:hx-rest.half-8,r:hx+rest.half+8,t:hy-rest.tall,b:hy}],px=Math.max(15*cssUnit,30),floor=min(floorEdge,H)-10;
    c.save();c.font="400 "+px+"px PlayNunito, PlayRound, 'Lilita One',Fredoka,sans-serif";
    for(const [size,rows] of [[200,1],[190,2],[165,2],[140,2],[120,2]]){
      const text=(rows>1?["Solve 3","to open"]:["Solve 3 to open"]),lines=ko?rows>1?["3문제면","열려!"]:["3문제면 열려!"]:text,wide=max(...lines.map(s=>c.measureText(s).width))+px,w=max(size*1.12,wide),tag=lines.length*px*1.15+px*.5,h=size*.96+tag+4;
      let best=null;
      for(let y=P(0,.655)[1];y<=floor;y+=12)for(let l=12;l+w<=988;l+=12){
        if(all.some(b=>b.l<l+w&&b.r>l&&b.t<y&&b.b>y-h))continue;
        const far=max(0,hx-rest.half-l-w,l-hx-rest.half)+abs(y-hy)*.6;if(!best||far<best.far)best={far,x:l,y:y-h,w,h,size,px,tag,lines};
      }
      if(best){parcelBox=best;break;}
    }
    c.restore();return parcelBox;
  }
  function drawParcel(t){
    const q=parcelAt();if(!q)return;
    const x=q.x+q.w/2,foot=q.y+q.h-q.tag-4,beat=motion.matches?0:max(0,sin(t*1.6)-.86)*.5;
    c.save();c.translate(x,foot);c.rotate(sin(t*26)*beat);window.ZStreet.parcel(c,0,0,q.size);c.restore();
    c.save();c.font="400 "+q.px+"px PlayNunito, PlayRound, 'Lilita One',Fredoka,sans-serif";c.textAlign="center";c.textBaseline="middle";
    const w=max(...q.lines.map(s=>c.measureText(s).width))+q.px*.9;
    c.fillStyle="#fff6dc";c.strokeStyle="#7d1f3a";c.lineWidth=4;c.beginPath();c.roundRect(x-w/2,foot+4,w,q.tag-4,q.px*.45);c.fill();c.stroke();
    c.fillStyle="#143c38";q.lines.forEach((s,i)=>c.fillText(s,x,foot+2+q.px*.25+q.px*1.15*(i+.5)));c.restore();
  }
  function drawPane(){
    if(!pane||!window.ZStreet?.view)return;
    if(!paneArt)wallArt=null;
    drawWall();
    if(twinkling())wallBulbs().forEach(([u,v],i)=>{c.save();c.scale(3.2,3.2);window.ZStreet.bulb(c,u/3.2,v/3.2,BULB*(1.14+.16*sin(time*3+i*1.7)),i,true);c.restore();});
    if(!paneArt||fall!==null){
      const k=canvas.width/1000,q=k*cssUnit*max(1,pane.w/cssUnit/190),W=pane.w*k/q,Q=pane.h*k/q,f=9,x=(paneArt??=document.createElement("canvas")).getContext("2d");
      paneArt.width=Math.round(pane.w*k);paneArt.height=Math.round(pane.h*k);x.scale(q,q);
      x.fillStyle="#6d3f1d";x.beginPath();x.roundRect(0,0,W,Q,7);x.fill();
      x.fillStyle="#9c6331";x.beginPath();x.roundRect(1.5,1.5,W-3,Q-4,6);x.fill();
      x.save();x.beginPath();x.roundRect(f+2,f+2,W-2*f-4,Q-2*f-4,3);x.clip();x.translate(f+2,f+2);
      window.ZStreet.view(x,W-2*f-4,Q-2*f-4,seen.have,{id:solo,hour:hourOf(seen.have),wait:seen.wait,fall:fall===null?undefined:clamp(fall,0,1)});x.restore();
      x.strokeStyle="#5a3214";x.lineWidth=2;x.beginPath();x.roundRect(f+1,f+1,W-2*f-2,Q-2*f-2,4);x.stroke();
      const a=W-f,b=Q-f,len=2*b+a-3*f/2;   // up the left side, across the top, down the right side
      for(let i=0;i<14;i++){
        const d=(i+.5)/14*len,up=b-f/2,over=a-f/2;
        const [bx,by]=d<up?[f/2+1,Q-f/2-d]:d<up+over?[f/2+d-up,f/2+1]:[W-f/2-1,f/2+d-up-over];
        window.ZStreet.bulb(x,bx,by,3.9,i,i<seen.have);
      }
    }
    c.save();c.shadowColor="rgba(30,12,2,.55)";c.shadowBlur=14;c.shadowOffsetY=6;c.drawImage(paneArt,pane.x,pane.y,pane.w,pane.h);c.restore();
  }
  // 12-15 대표님 "아파서 누워있고, 만져주면 웃고, 자고, 혼자 뛰어다니고 놀고": baby/junior pose art (mypup.js)
  const KIDPOSE={pet:"happy",flop:"happy",nip:"happy",sleep:"sleep",sick:"sick",run:"run",sneak:"run",play:"play"};
  const kidPose=(d,pose)=>{const p=KIDPOSE[pose];return kid&&p&&d.id===solo?kid.pose(p):null;};   // only my pup is drawn
  // 12-24 how my pup sits when nothing else is going on: "hm" (thinking), "play", "happy", or null = the plain picture. Only the
  // picture of the idle pose changes; walking, care, sickness, sleep, tricks and Number Fetch keep their own.
  let mood=null;
  // 12-25 what the pup does at the thing the child has just placed. On four cushions it sleeps, or beside them when it is too big.
  const DOES={table:"happy",lamps:"hm",tray:"play",dough:"hm",cushions:"sleep",letters:"hm",balloon:"play",tomatoes:"hm",card:"happy",pizza:"happy",house:"happy"};
  let react=null;
  const moodNow=()=>react?.t>=0&&!react.over&&react.does!=="sleep"?react.does:mood;
  const resting=d=>moodNow()&&d.id===solo&&!canvas.inert&&!night&&!training&&!d.trick&&d.walk<=0;
  const PLAYING=["sneak","play","pet","play"];   // the grown pups' own playing picture
  const GROWN=["olive","dough","roni","cheddar"],grownImg={};
  function moodPic(d,mood=moodNow()){
    if(kid)return kid.pose(mood);
    if(mood==="play")return null;   // a grown pup has playing pictures of its own
    const name=GROWN[d.id]+"_grown_"+mood;
    if(!grownImg[name]){const im=grownImg[name]=new Image();im.onload=()=>{urgent=true;};im.src="village/mypup/"+name+".webp";}
    return ready(grownImg[name])?grownImg[name]:null;
  }
  function set(d,pose,seconds){
    if(!d.p.poses[pose]&&!kidPose(d,pose)&&!(pose==="run"&&running(d)))pose=pose==="sick"?"sleep":"idle";
    if(pose!==d.pose){d.prev=d.pose;d.pose=pose;d.fade=0;}
    d.hold=seconds||0;d.quiet=0;
  }
  // Keep the pup and the oven clear. The live status keeps its own progress
  // text, and a new quiz message automatically replaces this temporary line.
  const status=document.getElementById("vNote");
  let buyAsk=null,careIntent=0;
  function clearToast(){
    toast?.line.remove();toast=null;
    if(buyAsk){buyAsk=null;syncShelf();}
  }
  function cancelOffer(){careIntent++;if(buyAsk)clearToast();}
  on(window,"blur",cancelOffer);
  on(document,"visibilitychange",cancelOffer);
  on(canvas,"blur",cancelOffer);
  // The balls on the sand answer too. The canvas is inert during a question, so its parent hears the tap.
  if(canvas.parentElement)on(canvas.parentElement,"click",e=>{
    if(!canvas.inert||!field||trip||e.target!==canvas.parentElement&&e.target!==canvas)return;
    const r=canvas.getBoundingClientRect(),u=1000/r.width,x=(e.clientX-r.left)*u,y=(e.clientY-r.top)*u;
    const i=field.findIndex((v,j)=>{const q=fieldAt(j);return Math.hypot(q.x-x,q.y-y)<max(q.r*1.25,26*u);});
    const b=i<0?null:document.querySelectorAll("#vBalls button")[i];
    if(b&&!b.disabled)b.click();
  });
  function say(text,seconds=2.2,mine){
    if(!status||!free()||!mine&&(held||fall!==null))return;
    clearToast();
    const line=document.createElement("span");
    line.className="lounge-speech";line.textContent=window.ZKo?.(text)??text;
    status.append(line);toast={t:0,line,life:seconds};
  }
  function burst(x,y,ch,n){
    if(hearts.length>40)hearts.splice(0,12);
    for(let i=0;i<(motion.matches?1:n);i++)hearts.push({x:x+(motion.matches?0:(i-(n-1)/2)*34),y,ch,t:0,v:(i-(n-1)/2)*40,vy:-170-60*sin(i*7.1)});
  }
  const front=()=>dogs[focus];
  const depth=d=>{const t=clamp((d.y-.55)/(FRONT[1]-.55),0,1);return mix(.62,1,t)*d.scale;};   // 12-15 back pups were toy-small
  // Standing height of my resting pup in canvas units. The whole pose is sized from the standing spot so the name card never
  // hides its eyes, and the size stays steady while it walks.
  function homeUnit(d,baseHeight){
    const sill=pane&&!canvas.inert?P(...FRONT)[1]-pane.y-pane.h-8:Infinity;   // stay under the window; in a tall room only the tail reaches it, a fifth down from the ears
    const room=min(P(...FRONT)[1]-max(0,barB)-8,pane?.low?sill:sill/.78);
    return min(baseHeight*(d.id===solo?1.35:1),max(220,room));
  }
  // The free floor for the hiding place: left of the pup under the cushion, or lower down, left of the bowl. Clear of the messes
  // and of the pup's widest resting picture. null = no room for it on this screen.
  function propAt(){
    if(!hideImg||night)return null;
    const half=restSize().half;
    const feet=P(...FRONT)[1],p=plate(),bowl=p.x-p.r*1.45,left=max(16,bx+16),ratio=hideImg.width/hideImg.height;
    const floor=min(floorEdge,H)-22,low=care?.poops?.length?messAt(0)[1]-52:floor;
    const fit=(top,foot,right)=>{const w=min(right-left,330,(foot-top)*ratio);return {x:left+(right-left-w)/2,y:foot-w/ratio,w,h:w/ratio};};
    if(standsAt("table","left")){const q=cornerAt(),up=placed(q,seen.have).at.cushions,w=min(q.w-8,300,min((q.foot-q.top-8)*1.25,up?.id==="corner"?q.foot-up.y-up.h-6:1e4)*ratio);return w<120?null:{x:q.x+(q.w-w)/2,y:q.foot-w/ratio,w,h:w/ratio};}   // the child has put the party table there: the corner is free
    const beside=fit(P(0,.668)[1],min(low,feet+20),min(bowl,500-half)-16),below=fit(feet+24,low,bowl-16);
    const q=beside.w>=min(190,below.w)||HOMES_FRONT.some(n=>standsAt(n,"front"))?beside:below;
    return q.w>=150?q:null;
  }
  function drawProp(q){
    const x=q.x+q.w/2,y=q.y+q.h;
    c.save();c.translate(x+6,y-6);c.scale(q.w*.56,q.h*.13+6);
    const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,"rgba(30,12,2,.7)");g.addColorStop(1,"rgba(30,12,2,0)");c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
    c.save();c.filter="sepia(.16) saturate(1.1) brightness(.97)";c.drawImage(hideImg,q.x,q.y,q.w,q.h);c.restore();
  }
  function drawDog(d,t){
    let k=depth(d),[fx,fy]=P(d.x,d.y);const reduced=motion.matches;
    fy-=d.up||0;
    if(trip&&canvas.inert&&d===front()){const q=tripAt();fx=q.x;fy=q.y;k*=q.s;}
    const kd=d.id===solo?kid:null,baseHeight=(kd?kd.h:d.p.size)*bh;
    const unit=(night?baseHeight:canvas.inert?baseHeight*1.4:homeUnit(d,baseHeight))*k;
    const one=(pose,alpha,cur)=>{
      if(canvas.inert&&pose==="sick")pose="idle";
      const mood=moodNow(),rest=pose==="idle"&&resting(d),grin=rest&&!kd?moodPic(d):null;
      let [name,hh,right]=d.p.poses[rest&&!kd&&mood==="play"?PLAYING[d.id]:pose]||d.p.poses.idle,img=pics[name];
      if(grin){img=grin;hh=1;right=false;name=GROWN[d.id]+"_"+mood;}
      const ki=kd?.img;
      if(ki){img=ki;hh=1;right=false;
        // 12-16 a walking baby / junior uses its run picture instead of sliding along in the sitting one
        const pi=rest?moodPic(d):kidPose(d,cur&&pose==="idle"&&d.walk>0?"run":pose),base=kd.pose("happy");   // pose sheets share one scale: size by the sitting "happy" pose
        if(pi&&base){img=pi;hh=rest&&mood==="hm"?1:pi.height/base.height;right=!(pi===kd.pose("run")&&(d.id===1||d.id===0&&!kd.stage));}}   // young Dough and baby Olive were painted running to the left
      const own=!ki&&pose==="run"&&running(d);if(own){img=own.img;hh=own.h;right=d.id!==1;}
      const h=unit*hh,w=img.width*h/img.height;
      let y=0,r=d.tilt,sx=1,sy=1;
      if(!reduced){
        const m=MOVE[d.id],mv=d.mv||0,g=d.gait||0;
        // idle: breathing from the feet up (taller = a little narrower), a slow weight shift on two unrelated periods so it
        // never loops in step, and now and then a look to one side. Rates differ per pup (MOVE).
        if(pose==="idle"){const b=sin(t*m.br+d.id*1.7);sy=1+b*m.ba;sx=1-b*m.ba*.45;
          r+=(sin(t*m.sw+d.id*2.3)*.6+sin(t*m.sw*.43+d.id)*.4)*m.rock*(1-mv);
          if(d.perk>0){const u=sin(min(1,d.perk/m.look)*PI);r+=d.perkS*(.034+.008*rk)*u*u;}}   // a ranked pup's look is a clearer, alert one
        else if(pose==="eat"){y=max(0,sin(t*6))*5*k;r+=sin(t*6)*.012;}
        else if(pose==="pet"){sy=1+sin(t*1.8)*.016;r+=sin(t*1.2)*.02;}
        else if(pose==="sleep"){sy=1+sin(t*.9+d.id)*.022;}
        else if(pose==="sick"){sy=1+sin(t*.6)*.012;}
        else if(pose==="run"){const s=sin(g);y=-(s*s*13*mv+(1-mv)*(.5+.5*sin(t*7))*3)*k;r+=(d.dir||0)*.05*mv;}   // strides follow the distance covered; standing = panting only
        else if(pose==="play"){y=-abs(sin(t*3.2))*18*k;}
        else if(pose==="sneak"){y=abs(sin(t*4))*3*k;}
        const q=d.poke>0?sin(min(1,d.poke/.32)*PI):0;sy*=1-.07*q;sx*=1+.045*q;
        y-=d.hop>0?sin(min(1,d.hop/.45)*PI)*42*k:0;
        if(mv>0&&pose!=="run"){const s=sin(g);y-=s*s*m.lift*mv*k;r+=((d.dir||0)*.028+sin(g)*.012)*mv;}   // step lift and lean fade in and out with the real speed (no bounce on the spot)
        if(cur&&d.fade<1){const u=1-ease(d.fade);sy*=1-.05*u;sx*=1+.03*u;}   // 12-16 a new pose settles in with a small squash
      }
      const flip=(right?1:-1)*d.face<0?-1:1;
      if(alpha>.5){d.box={x:fx,top:fy-h+y,w,feet:fy};}
      // contact shadow: wide soft pool + dark core under the feet, cast a bit away from the oven light (12-15)
      const lift=clamp(-y/(h*.5+1),0,1);   // 12-16 off the floor (hop, bounce) = a smaller, lighter shadow, so the pup reads as standing on it
      c.save();c.globalAlpha=alpha*(1-.4*lift);c.translate(fx+w*.06,fy-2);c.scale(w*.48*(1-.22*lift),(h*.1+8)*(1-.22*lift));
      const g=c.createRadialGradient(0,0,0,0,0,1);
      g.addColorStop(0,"rgba(30,12,2,.8)");g.addColorStop(.5,"rgba(30,12,2,.42)");g.addColorStop(1,"rgba(30,12,2,0)");
      c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
      // 12-15 warm grade so studio-lit pup art sits in the firelit room (filter where supported)
      c.save();c.globalAlpha=alpha;c.translate(fx,fy+y);c.rotate(r);c.scale(sx*flip,sy);
      const dusty=!canvas.inert&&!night&&!care?.unavailable&&care?.dirty.includes(d.id);
      c.filter=night?"brightness(.72) saturate(.85)":!canvas.inert&&hourOf(seen.have)===3?"sepia(.2) saturate(1.1) brightness(.9) contrast(1.03)":"sepia(.16) saturate(1.1) brightness(.97) contrast(1.03)";
      c.drawImage(dusty&&ready(careImg.mud)?muddy(img):img,-w/2,-h,w,h);
      // A young pup can still be sitting while its run or sizing picture is missing.
      const inMouth=cur&&pose==="run"&&trip&&canvas.inert&&d===front()&&trip.t>=OUT&&trip.t<HOME&&
        (kd?ki&&img!==ki:!!(own||d.p.poses.run));
      if(inMouth){const filter=c.filter;c.filter="none";bite(d,img,w,h,flip,filter);}
      c.filter="none";
      if(rk&&!ki&&!own&&d.id===solo)gear(c,d.id,rk,name,w,h);
      c.restore();
      if(!canvas.inert&&alpha>.5&&!night&&care?.sick===d.id&&ready(careImg.thermo)){const th=min(90,h*.45),bob=reduced?0:sin(t*3)*5;c.drawImage(careImg.thermo,fx+w*.22,fy-h-th*.6+bob,th*careImg.thermo.naturalWidth/careImg.thermo.naturalHeight,th);}
      if(alpha>.5&&wash&&wash.id===d.id&&ready(careImg.bubbles)){const u=wash.t/1.8,s=w*1.25*(1+.08*sin(t*6));c.save();c.globalAlpha=min(1,u*4,(1-u)*3);c.drawImage(careImg.bubbles,fx-s/2,fy-h*.95-(reduced?0:u*30),s,s*careImg.bubbles.naturalHeight/careImg.bubbles.naturalWidth);c.restore();}
      return inMouth;
    };
    if(d.prev&&d.fade<1)one(d.prev,1-d.fade,false);
    return one(d.pose,d.fade,true);
  }
  // 12-23 judges kept reading the grey dust as a picture fault: mud splats, painted only where there is fur.
  let mudFor=null,mudPic=null;
  function muddy(img){
    if(mudFor===img)return mudPic;
    const W=img.naturalWidth||img.width,H=img.naturalHeight||img.height,m=careImg.mud;
    mudFor=img;mudPic=document.createElement("canvas");mudPic.width=W;mudPic.height=H;
    const x=mudPic.getContext("2d");x.drawImage(img,0,0);x.globalCompositeOperation="source-atop";
    for(const [px,py,k,turn] of [[.31,.7,.34,.2],[.66,.8,.25,-.35],[.63,.2,.17,-.15],[.46,.95,.2,.1]]){
      const s=W*k;x.save();x.translate(W*px,H*py);x.rotate(turn);x.globalAlpha=.92;x.drawImage(m,-s/2,-s*.45,s,s*m.naturalHeight/m.naturalWidth);x.restore();}
    return mudPic;
  }
  function drawBall(x,y,rad,turn,value){
    const idx=(hasGold()?8:0)+(Math.floor(turn)%8+8)%8;
    if(toy)c.drawImage(toy,224*(idx%4),224*Math.floor(idx/4),224,224,x-rad,y-rad,rad*2,rad*2);
    else{
      c.save();c.fillStyle=hasGold()?"#eaa11c":"#cc4539";c.beginPath();c.arc(x,y,rad,0,2*PI);c.fill();
      c.fillStyle="#fff2d2";c.beginPath();c.arc(x-rad*.3,y-rad*.36,rad*.2,0,2*PI);c.fill();c.restore();
    }
    if(value!=null){
      c.save();c.fillStyle="#fff4e0";c.beginPath();c.arc(x,y,rad*.656,0,2*PI);c.fill();
      c.font="400 "+rad*.963+"px PlayNunito, PlayRound, 'Lilita One',sans-serif";c.fillStyle="#472149";c.textAlign="center";c.textBaseline="middle";
      c.fillText(value,x,y+rad*.053,rad*1.151);c.restore();
    }
  }
  // 12-23 Number Fetch really fetches: the three answers lie on the sand, and the pup runs out for the right one and brings it back.
  const FIELD=["#6d0a14","#08305f","#40105f"],OUT=.5,GRAB=.62,HOME=1.12;
  function bite(d,img,w,h,flip,filter){
    const [u,v,...lip]=MOUTH[d.id][kid&&d.id===solo?min(1,kid.stage):d.id===2?2:1],at=(a,b)=>[(a-.5)*w,(b-1)*h],front=lip[0]<.5?0:1;
    c.save();c.translate(...at(u,v));c.scale(flip,1);fieldBall(trip.i,0,0,h*BITE,1,true);c.restore();
    c.save();c.beginPath();c.moveTo(...at(lip[0],0));
    for(let i=0;i<lip.length;i+=2)c.lineTo(...at(lip[i],lip[i+1]));
    c.lineTo(...at(front,lip.at(-1)));c.lineTo(...at(front,0));c.clip();c.filter=filter;c.drawImage(img,-w/2,-h,w,h);c.restore();
  }
  const running=d=>kid&&d.id===solo||d.id===2?null:window.ZMyPup?.running?.(d.id);
  let field=null,trip=null,tallPup=0,beachReady=-1;
  // Optional art never blocks a question. A failed picture is retried on the next question, not every frame.
  function fieldArt(){
    const start=time;
    for(const name of ["fetch_bg","fetch_balls"])if(!pics[name]){
      picture(name).then(([,img])=>{
        if(stopped)return;
        if(name==="fetch_bg"&&time-start>.1)beachReady=time;
        pics[name]=img;urgent=true;
      },()=>{});
    }
  }
  const fieldAt=i=>{const [,feet]=P(...FRONT),d=front();if(!trip&&d.box)tallPup=d.box.feet-d.box.top;
    return i===1?{x:745,y:feet-bh*.215,r:50}:{x:i?838:162,y:feet-bh*.09,r:60};};
  function fieldBall(i,x,y,r,alpha=1,held=false){
    c.save();c.globalAlpha=alpha;
    if(!held){const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,"rgba(60,30,8,.62)");g.addColorStop(.55,"rgba(60,30,8,.3)");g.addColorStop(1,"rgba(60,30,8,0)");   // sunlit from the left: the shadow falls to the right
      c.save();c.translate(x+r*.22,y+r*.9);c.scale(r*1.22,r*.36);c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();}
    if(pics.fetch_balls)c.drawImage(pics.fetch_balls,240*(i%3),0,240,240,x-r,y-r,r*2,r*2);
    else{c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=FIELD[i%3];c.fill();}
    c.font="700 "+r*(String(field[i].n).length>2?.66:.84)+"px PlayNunito, PlayRound, Fredoka,sans-serif";c.textAlign="center";c.textBaseline="middle";c.lineJoin="round";
    c.lineWidth=r*.13;c.strokeStyle=FIELD[i%3];c.strokeText(field[i].n,x,y+r*.06,r*1.14);c.fillStyle="#fff";
    c.fillText(field[i].n,x,y+r*.06,r*1.14);c.restore();
  }
  const returnProgress=t=>ease(clamp((t-GRAB)/(HOME-GRAB),0,1));
  function tripAt(){
    const [hx,hy]=P(...FRONT),q=trip.spot,x=q.x-trip.dir*78,y=q.y+q.r*.9,t=trip.t;
    const u=t<OUT?ease(t/OUT):1-returnProgress(t);
    const s=mix(1,q.r<55?.7:.84,u);
    return{x:mix(hx,x,u),y:max(mix(hy,y,u),min(hy,satC+165+tallPup*s)),s};   // never behind the title
  }
  function drawField(){
    for(let i=0;i<field.length;i++){
      if(trip?.i===i&&trip.t>=OUT)continue;
      const q=trip?.i===i?trip.spot:fieldAt(i);fieldBall(i,q.x,q.y,q.r,field[i].out?.3:1);
    }
  }
  function drawCarried(){
    if(!trip||trip.t<OUT)return;
    const b=front().box;
    // Without a running picture, roll the answer home at the pup's feet.
    const q=trip.spot,u=returnProgress(trip.t);
    fieldBall(trip.i,mix(q.x,P(...FRONT)[0]+b.w*.5,u),b.feet-mix(q.r*.9,30,u),mix(q.r,58,u));
  }
  function fetched(){
    const d=front();d.mv=0;d.face=-1;
    if(d.id===0&&rk<2)say("Olive: hmph.",1.6);else window.ZGrowth?.care?.(d.id,"fetch");
    set(d,"pet",1.6);d.hop=.001;burst(d.box.x,d.box.top+30,"s",5);voice(d.id,"bark",{gap:.3});
  }
  function pill(x,y,text,size,fill,stroke="#fff8dd",right=false){
    c.save();c.font="400 "+size+"px PlayNunito, PlayRound, 'Lilita One',Fredoka,sans-serif";c.textBaseline="middle";
    const w=c.measureText(text).width+size*1.1,h=size*1.5;
    if(right)x-=w/2;
    c.fillStyle=fill;c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,h/2);c.fill();
    c.lineWidth=3;c.strokeStyle=stroke;c.stroke();
    c.fillStyle="#fff8dd";c.textAlign="center";c.fillText(text,x,y+size*.05);c.restore();
    return w;
  }
  // A dog biscuit drawn in code (no emoji fonts).
  const boneImg=new Image();boneImg.src="village/bone.webp";
  const pawImg=new Image();pawImg.src="village/paw.webp";   // 12-15 bone, paw and care art from Flow (Nano Banana 3)
  const careImg={};for(const n of ["poop","water_empty","water_full","soap","med","bubbles","mud","thermo"]){const im=new Image();im.src="village/care_"+n+".webp";careImg[n]=im;}
  const ready=im=>!!im&&im.naturalWidth>0;
  function biscuit(x,y,s,rot=0){
    c.save();c.translate(x,y);c.rotate(rot);
    if(boneImg.naturalWidth){const w=s*1.5,h=w*boneImg.naturalHeight/boneImg.naturalWidth;c.drawImage(boneImg,-w/2,-h/2,w,h);c.restore();return;}c.fillStyle="#d9954a";c.strokeStyle="#8a4f1c";c.lineWidth=s*.08;
    c.beginPath();c.roundRect(-s*.55,-s*.16,s*1.1,s*.32,s*.1);
    for(const [a,b] of [[-.55,-.16],[-.55,.16],[.55,-.16],[.55,.16]]){c.moveTo(a*s+s*.2,b*s);c.arc(a*s,b*s,s*.2,0,2*PI);}
    c.fill();c.stroke();
    c.fillStyle="#f6c27f";c.beginPath();c.roundRect(-s*.4,-s*.08,s*.8,s*.1,s*.05);c.fill();c.restore();
  }
  // A pizza drawn in code (a prop, not a character): crust, sauce, cheese, pepperoni.
  // 12-14 cycle 6 pizza recipes (bought with bones in the Closet, zizzan:recipe): toppings drawn in code.
  // 12-21 (looked like a PPT shape on the phone): AI pizza per recipe + slice (village/pizza_*.webp); code drawing stays until they load.
  const pizzaImg={};for(const n of ["plain","pepperoni","mushroom","pineapple","golden"]){const im=new Image();im.src="village/pizza_"+n+".webp";pizzaImg[n]=im;}
  const sliceImg=new Image();sliceImg.src="village/pizza_slice.webp";
  function drawPizza(x,y,r,rot=0,rc=st.recipe||""){
    c.save();c.translate(x,y);c.rotate(rot);
    const pz=pizzaImg[rc]||pizzaImg.plain;
    if(pz.naturalWidth){const d=r*2.1;c.drawImage(pz,-d/2,-d/2,d,d);c.restore();return;}
    if(rc==="golden"){c.save();c.strokeStyle="#ffd84a";c.lineWidth=r*.16;c.shadowColor="#ffe9a0";c.shadowBlur=r*.4;c.beginPath();c.arc(0,0,r*1.04,0,2*PI);c.stroke();c.restore();}
    c.fillStyle="#d98b3a";c.strokeStyle="#8a4f1c";c.lineWidth=r*.07;c.beginPath();c.arc(0,0,r,0,2*PI);c.fill();c.stroke();
    c.fillStyle="#c8432b";c.beginPath();c.arc(0,0,r*.84,0,2*PI);c.fill();
    c.fillStyle="#ffd36b";for(let i=0;i<9;i++){const a=i*2.4,d=r*(.18+.5*((i*37)%10)/10);c.beginPath();c.ellipse(cos(a)*d,sin(a)*d,r*.22,r*.15,a,0,2*PI);c.fill();}
    if(rc==="pepperoni"||rc==="golden"){c.fillStyle="#a8231c";for(let i=0;i<6;i++){const a=i*1.05+.4,d=r*(i%2?.55:.3);c.beginPath();c.arc(cos(a)*d,sin(a)*d,r*.12,0,2*PI);c.fill();}}
    if(rc==="mushroom"){c.fillStyle="#b99a7a";c.strokeStyle="#7a5a3c";c.lineWidth=r*.025;for(let i=0;i<6;i++){const a=i*1.05+.2,d=r*(i%2?.55:.3),mx=cos(a)*d,my=sin(a)*d;c.beginPath();c.arc(mx,my,r*.12,PI,2*PI);c.closePath();c.fill();c.stroke();c.fillRect(mx-r*.035,my,r*.07,r*.09);}}
    if(rc==="pineapple"){c.fillStyle="#ffe14d";c.strokeStyle="#c99a12";c.lineWidth=r*.025;for(let i=0;i<7;i++){const a=i*.9+.3,d=r*(i%2?.56:.3),px=cos(a)*d,py=sin(a)*d,s=r*.11;c.beginPath();c.moveTo(px,py-s);c.lineTo(px+s,py+s*.8);c.lineTo(px-s,py+s*.8);c.closePath();c.fill();c.stroke();}}
    if(rc==="golden"){c.fillStyle="#fff6c2";for(let i=0;i<5;i++){const a=i*1.26+.9,d=r*.66;c.beginPath();c.arc(cos(a)*d,sin(a)*d,r*.045,0,2*PI);c.fill();}}
    c.strokeStyle="rgba(120,60,20,.45)";c.lineWidth=r*.03;for(let i=0;i<4;i++){c.beginPath();c.moveTo(0,0);c.lineTo(cos(i*PI/4)*r*.84,sin(i*PI/4)*r*.84);c.moveTo(0,0);c.lineTo(-cos(i*PI/4)*r*.84,-sin(i*PI/4)*r*.84);c.stroke();}
    c.restore();
  }
  function sliceIcon(x,y,s,full){
    c.save();c.translate(x,y);c.globalAlpha=full?1:.35;
    if(sliceImg.naturalWidth){const h=s*1.25,w=h*sliceImg.naturalWidth/sliceImg.naturalHeight;c.drawImage(sliceImg,-w/2,-h/2,w,h);c.restore();return;}
    c.fillStyle="#ffd36b";c.strokeStyle="#d98b3a";c.lineWidth=s*.14;c.lineJoin="round";
    c.beginPath();c.moveTo(0,s*.62);c.lineTo(-s*.5,-s*.45);c.quadraticCurveTo(0,-s*.68,s*.5,-s*.45);c.closePath();c.fill();c.stroke();
    if(full){c.fillStyle="#a8231c";for(const [a,b] of [[-.15,-.25],[.18,-.2],[0,.15]]){c.beginPath();c.arc(a*s,b*s,s*.11,0,2*PI);c.fill();}}
    c.restore();
  }
  const oven=()=>{const [x,y]=P(OVEN[0],OVEN[1]);return {x,y,r:bw*.11};};
  const pizzaAt=()=>{const [x,y]=P(PIZZA_SPOT[0],PIZZA_SPOT[1]);return {x,y,r:84};};
  // where the oven's "Tap to bake!" pill (yTop) and slice counter (y) sit; shared by drawOven and the tap test
  function ovenTag(o){
    const under=barB>0&&barR>o.x-135;
    const yTop=max(o.y-o.r*.95,190+satC,under?barB+42:0),y=max(o.y+o.r*.95,yTop+78);
    // The room is cropped from the top. If there is no space above the
    // pup's head, put both controls on the boxes, below the waiting pizza.
    if(y>H-745||pane&&pane.x<o.x+60&&pane.y+pane.h>yTop-40)return {x:805,yTop:H-366,y:H-288};
    return {x:o.x,yTop,y};
  }
  // Keep the nap hint clear of the name tag.
  const toastLow=()=>barB>H*.3-44&&barR>300;
  function drawOven(t){
    const o=oven(),ready=slices>=2&&!pizzaPop&&!baking&&!night;
    if(baking||ready){ // warm glow in the oven mouth
      const k=baking?.7+.3*sin(t*14):.35+.25*sin(t*3);
      const g=c.createRadialGradient(o.x,o.y,0,o.x,o.y,o.r*1.4);g.addColorStop(0,"rgba(255,190,60,"+.55*k+")");g.addColorStop(1,"rgba(255,120,20,0)");
      c.fillStyle=g;c.fillRect(o.x-o.r*1.5,o.y-o.r*1.5,o.r*3,o.r*3);
    }
    if(night||!slices&&!baking&&!pizzaPop)return;   // 12-22 an empty 0/2 counter was one more thing to read
    // slice counter under the oven: two slice icons (one per slice needed for a pizza) + extra count
    const {x,yTop,y}=ovenTag(o);
    c.save();c.fillStyle="rgba(60,35,20,.72)";c.beginPath();c.roundRect(x-92,y-34,184,68,34);c.fill();c.lineWidth=3;c.strokeStyle=ready?"#ffd66b":"#fff8dd";c.stroke();c.restore();
    sliceIcon(x-52,y,44,slices>=1);sliceIcon(x-4,y,44,slices>=2);
    c.save();c.font="400 34px PlayNunito, PlayRound, 'Lilita One',Fredoka,sans-serif";c.fillStyle="#fff8dd";c.textBaseline="middle";c.fillText(slices+"/2",x+28,y+2);c.restore();
    { // Gemini review: show at the oven which recipe bakes next (chosen in the Closet), so kids link the two
      const ic={pepperoni:"🍕",mushroom:"🍄",pineapple:"🍍",golden:"👑"}[nextRecipe];   // 12-16 read in refresh(), not per frame
      const pz=pizzaImg[nextRecipe];   // 12-21 the next pizza itself instead of an emoji
      if(ic){c.save();c.fillStyle="rgba(60,35,20,.72)";c.beginPath();c.arc(x+122,y,32,0,2*PI);c.fill();c.lineWidth=3;c.strokeStyle="#ffd66b";c.stroke();if(pz&&pz.naturalWidth){c.drawImage(pz,x+122-27,y-27,54,54);c.restore();}else{c.font="36px PlayNunito, PlayRound, sans-serif";c.textAlign="center";c.textBaseline="middle";c.fillText(ic,x+122,y+2);c.restore();}}
    }
    if(ready){const s=motion.matches?1:1+.06*sin(t*5);c.save();c.translate(x,yTop);c.scale(s,s);pill(0,0,"Tap to bake!",34,"rgba(151,73,8,.96)");c.restore();}
    if(baking){c.save();c.globalAlpha=.9;pill(x,yTop,"Baking…",34,"rgba(60,35,20,.8)");c.restore();}
  }
  function drawWaitingPizza(t){
    if(!pizzaPop||pizza||night)return;
    const p=pizzaAt(),u=min(1,pizzaPop),bounce=motion.matches?0:abs(sin(t*3))*8;
    // a wooden board under the pizza on top of the boxes
    c.save();c.fillStyle="#9a6332";c.strokeStyle="#5e3a1a";c.lineWidth=5;c.beginPath();c.ellipse(p.x,p.y+14,p.r*1.25,p.r*.45,0,0,2*PI);c.fill();c.stroke();c.restore();
    drawPizza(p.x,p.y-bounce-(1-u)*120,p.r*mix(.4,1,u),t*.2);
  }
  const plate=()=>{const [x,y]=P(.41,.875);return {x,y:min(y,H-64),r:58};};
  const waterAt=()=>{const [x,y]=P(.6,.885);return {x,y:min(y,H-54),r:50};};
  const TOOLS=["water","soap","med"],ITEM={water:"water",soap:"soap",med:"medicine"};
  const ko=document.documentElement.lang==="ko";
  canvas.setAttribute("aria-label",ko?"강아지 놀이터. Enter 키로 공 던지기":"Pup play area. Press Enter to throw the ball.");
  const shelf=document.createElement("div"),itemProgress=document.createElement("span");
  shelf.id="careShelf";shelf.hidden=true;shelf.setAttribute("role","group");
  shelf.setAttribute("aria-label",ko?"강아지 돌보기":"Pup care");
  const storageHelp=ko?"돌봄 기록을 확인할 수 없어요. 어른과 함께 저장 공간을 확인해 주세요.":"Can't check your care items. Ask a grown-up to check storage.";
  const toolButtons=TOOLS.map((k,i)=>{
    const b=document.createElement("button"),name=document.createElement("span"),count=document.createElement("b");
    const img=k==="water"?careImg.water_full:careImg[k];img.alt="";
    name.textContent=(ko?["물","비누","약"]:["Water","Soap","Medicine"])[i];
    b.type="button";b.dataset.tool=k;b.append(img,name,count);shelf.append(b);
    on(b,"keydown",e=>{if(e.repeat&&(e.key==="Enter"||e.key===" "))e.preventDefault();});
    on(b,"click",()=>{
      if(!free()||stopped||!care||night||care.unavailable||!panel?.hidden)return;
      lastTouch=time;
      if(asleepNow()){wakeAll();return;}
      useTool(k,b);
    });
    on(b,"blur",cancelOffer);
    return {b,name,count};
  });
  itemProgress.setAttribute("role","status");shelf.append(itemProgress);document.getElementById("cTray").prepend(shelf);
  function syncShelf(){
    syncMenu();shelf.hidden=!care||night;
    if(shelf.hidden)return;
    if(care.unavailable){
      buyAsk=null;
      if(shelf.contains(document.activeElement))canvas.focus({preventScroll:true});
      for(const {b} of toolButtons)b.hidden=true;
      if(itemProgress.textContent!==storageHelp)itemProgress.textContent=storageHelp;
      itemProgress.removeAttribute("aria-label");return;
    }
    const want=[care.thirsty,care.dirty.includes(solo),care.sick===solo];
    toolButtons.forEach(({b,name,count},i)=>{
      const n=care.items[TOOLS[i]],qty=n>2?(ko?n+"개":String(n)):n+"/2";
      const offered=buyAsk?.kind===TOOLS[i]&&!n;
      b.classList.toggle("buying",offered);
      b.hidden=false;b.classList.toggle("needed",want[i]);b.classList.toggle("empty",!n);
      const value=offered?(ko?"뼈 "+buyAsk.price+"개":buyAsk.price+" bones"):qty;
      if(count.textContent!==value)count.textContent=value;
      const label=offered?(ko?name.textContent+" 한 개를 뼈다귀 "+buyAsk.price+"개로 사기":"Buy "+name.textContent+" for "+buyAsk.price+" bones"):
        name.textContent+" "+qty+(want[i]?(ko?", 지금 필요해요":", needed now"):"");
      if(b.getAttribute("aria-label")!==label)b.setAttribute("aria-label",label);
    });
    const full=TOOLS.every(k=>care.items[k]>=2),progress=care.credit+"/"+window.ZCare.PER_ITEM;
    const label=full?(ko?"선반 가득":"Shelf full"):(ko?"다음 물건":"Next item")+"\n"+progress;
    if(itemProgress.textContent!==label)itemProgress.textContent=label;
    const description=full?label:(ko?"다음 물건까지 첫 시도 정답 "+progress:"First tries correct toward the next item: "+progress);
    if(itemProgress.getAttribute("aria-label")!==description)itemProgress.setAttribute("aria-label",description);
  }
  // Old room coordinates can now land under the oven or the hint. Leave the save
  // alone and use the same clear strip to draw and tap up to five messes.
  function messAt(i){
    const bottom=min(floorEdge,H),space=bottom-max(0,barB);
    const y=bottom-clamp(space*.22,12,85);
    return [157+(i-(care.poops.length-1)/2)*57,y];
  }
  function drawCare(t){ // poop on the floor + the water bowl (under the pups)
    if(!care||care.unavailable)return;
    for(let i=0;i<care.poops.length;i++){if(!ready(careImg.poop))break;const [x,y]=messAt(i),h=46,w=h*careImg.poop.naturalWidth/careImg.poop.naturalHeight;
      c.save();c.globalAlpha=.35;c.fillStyle="#1e0c02";c.beginPath();c.ellipse(x,y,w*.5,10,0,0,2*PI);c.fill();c.restore();
      c.drawImage(careImg.poop,x-w/2,y-h+6,w,h);}
    if(night)return;
    const wa=waterAt(),im=care.thirsty?careImg.water_empty:careImg.water_full;
    if(ready(im)){const pulse=care.thirsty&&care.items.water>0&&!motion.matches?1+.05*sin(t*4):1,w=wa.r*2.6*pulse,h=w*im.naturalHeight/im.naturalWidth;
      const sh=c.createRadialGradient(0,0,0,0,0,1);sh.addColorStop(0,"rgba(30,12,2,.5)");sh.addColorStop(1,"rgba(30,12,2,0)");
      c.save();c.translate(wa.x+6,wa.y+wa.r*.45);c.scale(wa.r*1.4,wa.r*.45);c.fillStyle=sh;c.fillRect(-1,-1,2,2);c.restore();
      c.drawImage(im,wa.x-w/2,wa.y-h*.62,w,h);}
  }
  // Even a refresh can award items or add a new spot. Keep the whole read,
  // action and save together across tabs, without holding a lock between taps.
  function inRoom(run){
    if(stopped||!window.ZCare)return;
    // The shelf has a persistent status. Do not interrupt play with a new
    // toast on every automatic refresh while the browser denies storage.
    function failed(){
      if(stopped||care?.unavailable)return;
      if(buyAsk)say(storageHelp,5);
      cancelOffer();care=window.ZCare.unavailable();syncShelf();
    }
    try{
      const locks=globalThis.navigator?.locks;
      if(locks?.request){
        locks.request("zizzan:care:v1",{signal:input.signal},()=>{if(!stopped)run();}).catch(failed);
        return;
      }
    }catch{failed();return;}
    run(); // Older WebViews retain the snapshot and write checks in care.js.
  }
  function refreshRoom(){
    care=window.ZCare.state();
    // wait() may also save, so ask it here, under the room lock, never from next().
    sums={};if(care&&!care.unavailable)for(const k of TOOLS)if(!care.items[k])sums[k]=window.ZCare.wait?.(k)?.sums??window.ZCare.PER_ITEM-care.credit;
    syncShelf();
  }
  // Only the same control can confirm a visible offer. A paused animation clock
  // must not keep a purchase pending after the tab is hidden.
  function useTool(kind,source){
    // A pending first tap has no offer yet. Losing focus cancels that tap too.
    const offer=buyAsk,intent=careIntent;
    inRoom(()=>{
      if(intent!==careIntent||offer!==buyAsk||!free()||night||isCovered())return;
      refreshRoom();
      applyTool(kind,source);
    });
  }
  function applyTool(kind,source){
    const Z=window.ZCare;if(!Z||!care||care.unavailable)return;
    const buy=!!buyAsk&&buyAsk.kind===kind&&buyAsk.source===source&&buyAsk.price===Z.BUY&&
      buyAsk.until>performance.now()&&toast?.line.isConnected&&!document.hidden;
    cancelOffer();
    let id=-1;
    if(kind==="soap"){id=care.dirty.includes(solo)?solo:-1;if(id<0){say(PUPS[solo].name+" is clean!",1.8);return;}}
    if(kind==="med"){id=care.sick===solo?solo:-1;if(id<0){
      if(care.sick>=0)say(sickHelp(),4);   // 12-16 another of my pups is the sick one: say where the medicine goes
      else say(PUPS[solo].name+" is not sick. Yay!",1.8);return;}}
    const r=Z.use(kind,id,buy);
    if(r==="unavailable"){say(storageHelp,5);return;}
    if(r==="no-need"){say("The water bowl is full.",1.8);return;}
    if(r==="poor"){say("Not enough bones. Solve sums to earn more!",2.4);return;}
    if(r==="none"&&Z.BUY&&Z.bones()>=Z.BUY){
      say("No "+ITEM[kind]+" left. Tap again to buy one for "+Z.BUY+" bones!",5);
      if(toast){buyAsk={kind,source,price:Z.BUY,until:performance.now()+5000};syncShelf();}
      return;
    }
    if(r==="none"){
      // 12-16 the next math gift is the item the room needs most (medicine before water), so say what really comes and when
      const w=Z.wait?.(kind),left=w?w.sums:Z.PER_ITEM-care.credit,cap=s=>s[0].toUpperCase()+s.slice(1);
      // 12-19 대표님 "어떻게 구하는지 설명을 적어줘야지": say where items come from (any game) and the bone price
      const how=w&&w.first!==kind?cap(ITEM[w.first])+" comes first. "+cap(ITEM[kind])+" in "+left+" sums!":"Solve "+left+" more sum"+(left>1?"s":"")+" to get "+ITEM[kind]+"!";
      say("No "+ITEM[kind]+" yet. "+how+" Play any game below. Or save "+Z.BUY+" bones to buy one.",6);return;}
    refreshRoom();
    if(kind==="water"){const w=waterAt();burst(w.x,w.y-30,"s",4);say("Fresh water!",1.6);dogs.forEach(d=>{if(d.pose!=="sleep")d.hop=.001;});return;}
    const d=dogs[id];
    if(kind==="soap"){wash={id,t:0};say(d.p.name+" is squeaky clean!",2);}
    else{set(d,"idle");d.hop=.001;burst(d.box.x,d.box.top+30,"h",6);say(d.p.name+" feels better!",2.2);}
    voice(id,"bark",{gap:.3});
  }
  const sickHelp=()=>pupName(care.sick)+" is sick! Tap the name bar to switch pups.";
  // 12-16 math gifts: every item won is announced once (several at a time are summed up, none dropped). They stay queued in
  // care.js while another message or the night screen is up.
  function announce(){
    if(!care||care.unavailable||night||toast||held||fall!==null||!free()||isCovered())return;
    if(care.gifts?.length){
      const n={};for(const k of window.ZCare.takeGifts())n[k]=(n[k]|0)+1;
      const parts=TOOLS.filter(k=>n[k]).map(k=>"+"+n[k]+" "+ITEM[k]);
      if(parts.length)say("Math gift: "+parts.join(", ")+"!",3);
      return;
    }
    if(!sickTold&&care.sick>=0&&care.sick!==solo){sickTold=true;say(sickHelp(),4);}
  }
  function scoop(i){
    const spot=care?.poops[i];if(!spot)return;
    inRoom(()=>{
      if(!free()||night||isCovered())return;
      refreshRoom();
      if(!care||care.unavailable){say(storageHelp,5);return;}
      // A second tab might have cleaned this spot, shifting all later indices.
      const index=care.poops.findIndex(p=>p.u===spot.u&&p.v===spot.v);
      if(index<0)return;
      const [x,y]=messAt(index);
      if(!window.ZCare.scoop(index)){say(storageHelp,5);return;}
      refreshRoom();burst(x,y-30,"s",3);say("Clean!",1);
    });
  }
  function onPoop(x,y){
    let hit=-1,best=52;
    for(let i=0;i<care.poops.length;i++){
      const [px,py]=messAt(i),dist=hypot(x-px,y-(py-28));
      if(dist<best){hit=i;best=dist;}
    }
    return hit;
  }
  const onWater=(x,y)=>{const w=waterAt();return hypot((x-w.x)/1.3,y-w.y)<w.r+16;};
  const bowlImg=new Image();bowlImg.src="village/bowl.webp";   // 12-15 treat bowl from Flow (Nano Banana 3)
  function drawPlate(t){
    const p=plate(),pulse=!treat&&!st.fed&&!night&&!motion.matches?1+.05*sin(t*4):1;
    c.save();c.translate(p.x,p.y);c.scale(pulse,pulse);
    const sh=c.createRadialGradient(0,0,0,0,0,1);sh.addColorStop(0,"rgba(30,12,2,.5)");sh.addColorStop(1,"rgba(30,12,2,0)");
    c.save();c.translate(6,p.r*.42);c.scale(p.r*1.55,p.r*.5);c.fillStyle=sh;c.fillRect(-1,-1,2,2);c.restore();
    if(bowlImg.naturalWidth){const w=p.r*2.9,h=w*bowlImg.naturalHeight/bowlImg.naturalWidth;c.drawImage(bowlImg,-w/2,-h*.62,w,h);c.restore();return;}
    c.fillStyle="rgba(255,248,221,.92)";c.strokeStyle="#b5652b";c.lineWidth=6;
    c.beginPath();c.ellipse(0,0,p.r*1.25,p.r*.72,0,0,2*PI);c.fill();c.stroke();c.restore();
    biscuit(p.x-26,p.y-4,58,-.3);biscuit(p.x+24,p.y+6,58,.25);
  }
  function drawNeon(t){
    const [x0,y0]=P(NEON[0],NEON[1]),[x1,y1]=P(NEON[2],NEON[3]),cx=(x0+x1)/2,cy=(y0+y1)/2,size=(y1-y0)*.62;
    if(cy-size*.65<max(0,satC)+120)return;
    const text=night?"CLOSED":"OPEN",col=night?"#ff4a6b":"#ffd66b";
    const flick=night&&closing<1.2&&!motion.matches?(sin(t*40)>0?1:.3):1;
    c.save();c.font="400 "+size+"px PlayNunito, PlayRound, 'Lilita One',Fredoka,sans-serif";c.textAlign="center";c.textBaseline="middle";
    c.globalAlpha=flick;c.shadowColor=col;c.shadowBlur=size*.6;c.fillStyle=col;
    c.fillText(text,cx,cy,(x1-x0)*.86);c.shadowBlur=size*.25;c.fillStyle="#fff6e6";c.globalAlpha=flick*.55;c.fillText(text,cx,cy,(x1-x0)*.86);
    c.restore();
  }
  // 12-18 hearts and sparkles are drawn as shapes, so they look the same on every phone and need no symbol font
  function mark(heart,x,y,s){   // x,y = centre, s = size; uses the current fill, stroke and line width
   c.beginPath();
   if(heart){c.moveTo(x,y+s*.62);c.bezierCurveTo(x-s*.95,y-s*.02,x-s*.48,y-s*.8,x,y-s*.28);c.bezierCurveTo(x+s*.48,y-s*.8,x+s*.95,y-s*.02,x,y+s*.62);}
   else{const r=s*.46,q=s*.08;c.moveTo(x,y-r);c.quadraticCurveTo(x+q,y-q,x+r,y);c.quadraticCurveTo(x+q,y+q,x,y+r);c.quadraticCurveTo(x-q,y+q,x-r,y);c.quadraticCurveTo(x-q,y-q,x,y-r);}
   c.closePath();c.stroke();c.fill();
  }
  // Each task can be done with a tap or the keyboard, using the same game
  // actions, saved goals and rewards as dragging food through the room.
  const menu=document.createElement("button"),sheet=document.createElement("dialog");
  menu.id="snackMenu";menu.type="button";menu.setAttribute("aria-haspopup","dialog");
  sheet.id="snackSheet";sheet.setAttribute("aria-labelledby","snackTitle");
  const heading=document.createElement("h2"),detail=document.createElement("p"),tip=document.createElement("p");
  heading.id="snackTitle";heading.tabIndex=-1;heading.textContent=ko?"오늘의 돌봄":"Care for your pup";
  detail.setAttribute("role","status");tip.id="snackTip";sheet.append(heading,detail);
  const labels=ko?["인사","간식","피자"]:["Say hi","Treat","Pizza"];
  const rows=labels.map(()=>{const span=document.createElement("span");menu.append(span);return span;});
  const put=(el,value)=>{if(el.textContent!==value)el.textContent=value;};
  function action(key,name,run){
    const b=document.createElement("button");b.type="button";b.textContent=name;b.dataset.act=key;
    sheet.append(b);
    on(b,"click",()=>{
      if(!sheet.open||stopped)return;
      sheet.close();menu.focus({preventScroll:true});
      if(!run||night||!free()||!panel.hidden)return;
      lastTouch=time;urgent=true;
      if(asleepNow())wakeAll();
      run();syncMenu();
    });
    return b;
  }
  action("hi",ko?"쓰다듬어 인사하기":"Pet to say hi",()=>rub());
  action("treat",ko?"간식 주기":"Give a treat",eat);
  const bake=action("pizza","",()=>pizzaPop>=1?feedPizza():tapOven());
  bake.setAttribute("aria-describedby","snackTip");
  sheet.append(tip);
  const clean=action("scoop","",()=>{if(care?.poops.length)scoop(0);});
  action("back",ko?"돌아가기":"Back");
  shelf.after(menu);panel.before(sheet);
  for(const node of [menu,sheet])on(node,"keydown",e=>{
    if(e.repeat&&(e.key==="Enter"||e.key===" "))e.preventDefault();
  });
  on(menu,"click",()=>{
    if(!free()||stopped||!panel.hidden||night||sheet.open||treat||pizza)return;
    cancelOffer();lastTouch=time;refresh();
    syncMenu();sheet.showModal();heading.focus({preventScroll:true});sheet.scrollTop=0;
  });
  // 12-22 the one thing to do now, for the big button. run is missing when the pup needs an item the shelf does not have:
  // then the note says how many sums bring it and Number Fetch stays the big button.
  function next(){
    if(stopped||night||!care)return null;
    const name=pupName(solo),who=ko?(window.ZKo?.(name)??name):name,say=(k,e)=>who+": "+(ko?k:e);
    const step=(kind,img,label,note,run,urgent)=>({kind,img,label,note,run:()=>{lastTouch=time;if(asleepNow())wakeAll();run();},urgent});
    const button=k=>toolButtons[TOOLS.indexOf(k)].b,has=k=>care.items[k]>0,missing=[];
    if(!care.unavailable){
      if(care.sick===solo){if(has("med"))return step("med","care_med",ko?"약 주기":"Give medicine",say("몸이 아파요.","I feel sick."),()=>useTool("med",button("med")),true);missing.push("med");}
      if(care.poops.length)return step("scoop","care_poop",ko?"바닥 청소하기":"Clean the floor",say("바닥이 더러워요!","My floor is dirty!"),()=>scoop(0));
      if(care.thirsty){if(has("water"))return step("water","care_water_full",ko?"물 주기":"Give water",say("목말라요!","I'm thirsty!"),()=>useTool("water",button("water")));missing.push("water");}
      if(care.dirty.includes(solo)){if(has("soap"))return step("soap","care_soap",ko?"씻겨 주기":"Give a bath",say("씻고 싶어요!","I need a bath!"),()=>useTool("soap",button("soap")));missing.push("soap");}
    }
    if(pizzaPop>=1)return step("pizza","pizza_"+(st.recipe||"plain"),ko?"피자 주기":"Give pizza",say("맛있는 냄새!","That smells yummy!"),feedPizza);
    if(!st.fed)return step("treat","bone",ko?"간식 주기":"Give a treat",say("간식 주세요!","Treat, please!"),eat);
    if(slices>=2&&!pizzaPop&&!baking)return step("bake","pizza_slice",ko?"피자 굽기":"Bake a pizza",say("피자 조각이 모였어요!","We have enough slices!"),tapOven);
    if(!missing.length)return null;
    const k=missing[0],n=sums[k];
    return {kind:"earn",label:k+n,note:say({med:"약이 필요해요!",water:"목말라요!",soap:"씻고 싶어요!"}[k]+" "+n+"문제를 맞히면 "+{med:"약이",water:"물이",soap:"비누가"}[k]+" 와요.",
      {med:"I need medicine!",water:"I'm thirsty!",soap:"I need a bath!"}[k]+" Solve "+n+" to get "+ITEM[k]+".")};
  }
  function syncMenu(){
    canvas.dispatchEvent(new CustomEvent("zz-next"));
    if(night&&sheet.open)sheet.close();
    if(night&&document.activeElement===menu)canvas.focus({preventScroll:true});
    menu.hidden=night;
    if(night)return;
    const goals=[!!st.greet.length,!!st.fed,!!st.pizza];
    rows.forEach((el,i)=>{put(el,(goals[i]?"✓ ":"○ ")+labels[i]);el.classList.toggle("done",goals[i]);});
    const n=care?.poops.length||0,more=n?(ko?" · 바닥 청소":" · Clean up"):"";
    const label=labels.map((s,i)=>s+(goals[i]?(ko?" 완료":" done"):"")).join(", ")+more;
    if(menu.getAttribute("aria-label")!==label)menu.setAttribute("aria-label",label);
    const waiting=!!baking||pizzaPop>0&&pizzaPop<1;
    bake.disabled=waiting||!pizzaPop&&slices<2;
    put(bake,waiting?(ko?"굽는 중…":"Baking…"):pizzaPop?(ko?"피자 주기":"Give pizza"):
      (ko?"피자 굽기 · 2조각":"Bake pizza · 2 slices"));
    const tail=cheer>=0?"\n"+(window.ZKo?.(PUPS[cheer].name+" cheers: "+CHEER_GAME[cheer])??PUPS[cheer].name+" cheers: "+CHEER_GAME[cheer]):"";
    put(detail,(ko?"오늘 "+goals.filter(Boolean).length+" / 3 · 피자 조각 "+slices+"개":
      "Today "+goals.filter(Boolean).length+" / 3 · Slices "+slices)+tail);
    put(tip,pizzaPop&&!waiting?(ko?"피자를 주면 게임에서 응원해요.":"Give pizza to get a cheer in a game."):
      (ko?"숫자 공놀이나 게임으로 피자 조각을 모아요.":"Collect slices in Number Fetch or a game."));
    clean.hidden=!n;
    if(n)put(clean,(ko?"바닥 청소 · ":"Clean up · ")+n);
  }
  // 12-25 the room with the light of its hour, painted once: the walled-up window, then a tint, and in the evening the oven's glow.
  let lit=null,litKey="";
  function roomLight(bg){
    const hour=hourOf(seen.have),key=[hour,canvas.width,canvas.height,bx,by,pane?.low].join();
    if(lit&&key===litKey)return lit;
    const x=(lit??=document.createElement("canvas")).getContext("2d",{alpha:false}),k=canvas.width/1000,s=bw/bg.width;
    litKey=key;lit.id="roomLight";lit.width=canvas.width;lit.height=canvas.height;x.scale(k,k);x.imageSmoothingQuality="high";
    x.drawImage(bg,bx,by,bw,bh);
    if(bg.naturalWidth&&pane&&!pane.low){if(!wallUp)bricks();x.drawImage(wallUp,bx+817*s,by+100*s,335*s,330*s);}
    const tone=[["#dcecff","#ffffff","screen",.2],["#ffcf66","#ffb84d","multiply",.62],["#e59ad0","#ffb0b4","multiply",.6],["#4a4f9e","#6a62a6","multiply",.94]][hour],g=x.createLinearGradient(0,0,0,H);
    g.addColorStop(0,tone[0]);g.addColorStop(1,tone[1]);x.globalCompositeOperation=tone[2];x.globalAlpha=tone[3];x.fillStyle=g;x.fillRect(0,0,1000,H);
    if(hour===2){x.globalCompositeOperation="source-over";x.globalAlpha=.3;x.fillStyle="#ff86c0";x.fillRect(0,0,1000,H);}   // the brown room turns pink, not red
    if(hour===3){
      x.globalCompositeOperation="screen";x.globalAlpha=1;
      for(const [u,v,r,col] of [[OVEN[0],OVEN[1]+.02,420,"#ff9a3c"],[.5,.74,460,"#b06a2c"]]){const [gx,gy]=P(u,v),w=x.createRadialGradient(gx,gy,0,gx,gy,r);w.addColorStop(0,col+"b0");w.addColorStop(1,col+"00");x.fillStyle=w;x.fillRect(gx-r,gy-r,2*r,2*r);}
    }
    return lit;
  }
  function fitRoom(bg,beach){const s=max(1000/bg.width,H/bg.height);bw=bg.width*s;bh=bg.height*s;bx=(1000-bw)/2;by=H-bh+(beach?0:lower);}
  // Match the horizon and sand in fetch_bg until the picture decodes, even offline.
  function beachUnderlay(){
    const g=c.createLinearGradient(0,by,0,by+bh);
    g.addColorStop(0,"#238bea");g.addColorStop(.30,"#fff3df");
    g.addColorStop(.30,"#398ed3");g.addColorStop(.37,"#64d5df");
    g.addColorStop(.39,"#90b542");g.addColorStop(.43,"#829532");
    g.addColorStop(.49,"#ffe2a2");g.addColorStop(.89,"#f8c779");g.addColorStop(1,"#8da344");
    c.fillStyle=g;c.fillRect(0,0,1000,H);
  }
  function draw(t){
    const beach=canvas.inert&&!night,bg=beach?pics.fetch_bg:pics.lounge_bg;
    fitRoom(pics.lounge_bg,beach);   // Both backgrounds use the same dimensions.
    if(bx!==homeBx){homeBx=bx;if(dogs.every(d=>!d.busy&&!d.walk))layout(true);}
    if(beach){
      // Blend in late detail without delaying answers or replaying the transition for cached art.
      const alpha=bg?(motion.matches?1:min(1,(time-beachReady)/.2)):0;
      if(alpha<1)beachUnderlay();
      if(bg){c.globalAlpha=alpha;c.drawImage(bg,bx,by,bw,bh);c.globalAlpha=1;}
    }else if(!window.ZStreet?.view)c.drawImage(bg,bx,by,bw,bh);
    else c.drawImage(roomLight(bg),0,0,1000,H);
    if(paneName.hidden!==beach)paneName.hidden=beach;
    if(!beach){drawPane();drawCorner();}
    if(night){c.fillStyle="rgba(10,15,45,"+min(.42,closing*.3)+")";c.fillRect(0,0,1000,H);}
    if(!beach)drawNeon(t);
    // Care controls cannot be used while choosing an answer. Their state lives on.
    const play=!canvas.inert;
    if(play){drawPrints();drawParcel(t);drawOven(t);drawCare(t);}
    if(beach&&field)drawField();
    const prop=play?propAt():null,behind=prop&&P(0,dogs[solo].y)[1]<prop.y+prop.h-30;   // a pup further back in the room walks behind it
    if(prop&&!behind)drawProp(prop);
    const inMouth=drawDog(dogs[solo],t);
    if(behind)drawProp(prop);
    if(beach&&field&&!inMouth)drawCarried();
    if(play&&held)drawHeld(t);
    if(play)drawWaitingPizza(t);
    // The answer can stay on the sand even if the motion preference changes mid-catch.
    if(ball&&!(beach&&field?.some(v=>String(v.n)===String(ball.n)))){
      const f=front(),u=clamp(ball.age/.7,0,1),x=mix(ball.x0,f.box.x,u),y=mix(ball.y0,f.box.feet-20,u)-H*.22*4*u*(1-u);
      drawBall(x,y,mix(58,36,u),ball.age*14,ball.n);
    }
    if(play&&!night)drawPlate(t);
    if(treat)biscuit(treat.x,treat.y,70,sin(time*8)*.15);
    if(pizza)drawPizza(pizza.x,pizza.y,66,sin(time*6)*.1);
    c.save();c.textAlign="center";
    for(const p of hearts){
      const u=p.t/.9;c.globalAlpha=min(1,(1-u)*3);
      const px=p.x+(motion.matches?0:p.v*u),py=p.y+(motion.matches?0:p.vy*u);
      if(p.ch==="s"&&pawImg.naturalWidth){const s=54*(1-u*.3),hh=s*pawImg.naturalHeight/pawImg.naturalWidth;c.drawImage(pawImg,px-s/2,py-hh*.75,s,hh);continue;}   // 12-15 tap mark = Flow paw, not yellow ✦
      if(p.ch==="c"){const n=Math.round(abs(p.v)/40)+(p.v>0?3:0);c.save();c.translate(px*1.6-p.x*.6,py+u*u*150+(n%3-1)*46);c.rotate(p.v+u*5);c.fillStyle=["#ff6b6b","#ffd23f","#4cc9f0","#80ed99","#c77dff","#ff9f1c"][n%6];c.fillRect(-17,-10,34,20);c.restore();continue;}
      c.font="bold "+(p.ch==="z"?54:60)+"px PlayNunito, PlayRound, sans-serif";
      const ch=p.ch==="z"?"z":"Ang!";
      c.fillStyle=p.ch==="h"?"#fb4771":p.ch==="z"?"#7fb3ff":p.ch==="a"?"#ff7a2f":"#ffdb30";c.strokeStyle="#fffae5";c.lineWidth=7;
      if(p.ch!=="z"&&p.ch!=="a")mark(p.ch==="h",px,py-21,50);else{c.strokeText(ch,px,py);c.fillText(ch,px,py);}
    }
    c.restore();
    if(hint&&!toast)pill(500,toastLow()?barB+46:max(H*.3+satC,barB+44,pane?pane.y+pane.h+100:0),hint,34,"rgba(60,35,20,.7)");   // 12-19 was H*.16: hidden under the name card on tall phones
    if(night&&receipt>0&&closing>5.2){ // today's math receipt under the CLOSED sign
      c.save();c.globalAlpha=min(1,(closing-5.2)*2);pill(500,H*.3,"Today: "+receipt+" math problems!",40,"#106451");c.restore();
    }
  }
  // ---- goals ----
  function blocked(){
    say(ko?"저장을 확인할 수 없어요. 어른과 함께 피자와 뼈다귀를 확인해요.":"Could not verify the save. Check pizza and bones with a grown-up.",5);
    return false;
  }
  function greet(id){
    if(st.day===today()&&st.greet.includes(id))return true;
    return goal(id,"greet");
  }
  function goal(id,action,extra,recipe){
    const raw=stored(STORE),s=read(raw);
    if(!s)return blocked();
    const hi=id>=0&&!s.greet.length,food=action==="fed"&&!s.fed,pie=action==="pizza"&&!s.pizza;
    if(id>=0&&!s.greet.includes(id))s.greet.push(id);
    if(food)s.fed=true;
    if(action==="bake"){
      if(s.out)return blocked();
      s.out=true;s.recipe=recipe;
    }
    if(action==="pizza"){
      if(!s.out||s.recipe!==st.recipe)return blocked();
      s.out=false;s.pizza=true;
    }
    const bonus=!s.bonus&&s.greet.length>0&&s.fed&&s.pizza;
    if(bonus)s.bonus=true;
    const gain=(Number(hi)+Number(food)+Number(pie))*GOAL_BONES+(bonus?BONUS_BONES:0);
    const changes=[[STORE,raw,JSON.stringify({...s,at:Date.now()})]];
    if(extra)changes.push(extra);
    let balance;
    if(gain){
      const old=stored(BANK);
      if(old!==null&&!/^\d+$/.test(old))return blocked();
      balance=Number(old)+gain;
      if(!Number.isSafeInteger(balance))return blocked();
      changes.push([BANK,old,String(balance)]);
    }
    if(!commit(changes))return blocked();
    Object.assign(st,s);syncMenu();
    if(gain){const bank=document.getElementById("bankN");if(bank)bank.textContent=String(balance);}
    if(food)say("Yum! +"+(hi?2:1)*GOAL_BONES+" bones");
    else if(hi)say("Hi, "+PUPS[id].name+"! +"+GOAL_BONES+" bones");
    if(bonus){
      setTimeout(()=>{if(stopped)return;say("All done today! +"+BONUS_BONES+" bones",2.6);
        {const d=front();burst(d.box.x,d.box.top+30,"h",6);d.hop=.001;voice(d.id,"bark");}
        setTimeout(tryClose,3200);},900);
    }
    return true;
  }
  // Don't close mid-quiz: wait until no number ball was tossed for 12 s.
  function tryClose(){if(stopped||night)return;if(sheet.open||performance.now()-lastToss<12000){setTimeout(tryClose,3000);return;}closeShop();}
  function closeShop(){
    if(stopped||night)return;
    if(react)calm(true);
    night=true;closing=0;ball=null;treat=null;pizza=null;receipt=mathToday();syncShelf();
    // Three small pups curl up on the cushion; big Dough lies on the floor right beside it, keeping watch.
    const spots=[[-.11,-.02],[.38,-.04],[-.01,.045],[.1,-.035]];
    // 12-15 대표님 "방석은 저기 구석으로": the cushion sits in the back-left corner now, my one pup curls up in the middle of it
    dogs.forEach((d,i)=>{const o=solo>=0?[.01,-.012]:spots[i];d.tx=CUSHION[0]+o[0];d.ty=CUSHION[1]+o[1];d.walk=1;d.scale=d.id===1?.78:.85;set(d,"sleep");});
    voice(1,"yawn",{volume:.6});
    setTimeout(()=>{if(night&&!stopped)say("See you tomorrow!",3.5);},1400);
  }
  function wakeAll(){
    night=false;hint=null;closing=0;syncShelf();
    dogs.forEach(d=>{d.scale=1;set(d,"idle");d.hop=.001;});layout(false);
    burst(front().box.x,front().box.top+40,"s",6);voice(focus,"bark");
  }
  // ---- reactions ----
  function bringForward(id){
    if(id===focus)return;
    const old=front();focus=id;layout(false);set(old,"idle");
    const d=front();set(d,"idle");d.hop=.001;voice(id,"bark",{gap:.2});greet(id);
    if(id===2)set(d,"run",.9);
  }
  function tapFront(x,y){
    const d=front();greet(d.id);d.napGo=0;
    if(d.pose==="sleep"){set(d,"idle");d.hop=.001;voice(d.id,"bark");return;}
    d.poke=.001;d.tilt=(x<d.box.x?-1:1)*.05;burst(x,y-30,"s",3);voice(d.id,"bark",{gap:.35});
    if(d.id===2){set(d,"pet",1.1);d.hop=.001;}
    else if(kid&&d.pose==="idle"&&d.walk<=0)set(d,"pet",.9);   // 12-16 a baby / junior answers a tap with its happy picture
  }
  function rub(x,y){
    const d=front();greet(d.id);lastTouch=time;d.napGo=0;
    if(d.pose==="sleep"){set(d,"idle");d.hop=.001;return;}
    d.rubs++;d.blush=min(1,d.blush+.2);
    canvas.dispatchEvent(new CustomEvent("zz-pet",{detail:d.id}));   // village.js: 3 rubs -> the pup asks for sums
    if(time-careAt>1.2){careAt=time;window.ZGrowth?.care?.(d.id,"pet");}   // one care per stretch of petting, not per stroke
    const hx=x??d.box.x,hy=(y??d.box.top+50)-20;
    // bond grows the answer: a trusted hand gets an extra heart, a best friend also a happy hop
    if(bond>=3&&d.rubs%2===0)burst(hx,hy-26,"h",1);
    if(bond>=4&&d.rubs%4===0)d.hop=.001;
    if(d.id===1){ // Dough checks first, then wags (a bonded Dough trusts the hand at once)
      if(d.rubs<3&&bond<2){d.tilt=.05;return;}
      set(d,"pet",1.8);burst(hx,hy,"h",3);voice(1,"soft",{gap:1.6,volume:.6});
    }else if(d.id===0){ // Olive: instant belly-up, heart storm
      set(d,"pet",2.2);burst(hx,hy,"h",5);voice(0,"soft",{gap:1.2,volume:.6});
    }else if(d.id===2){ // Roni wiggles, every 5th stroke a playful "Ang!"
      if(d.rubs%5===0){set(d,"nip",1.2);d.poke=.001;burst(hx,hy-20,"a",1);setTimeout(()=>burst(hx,hy,"h",3),350);voice(2,"bark",{gap:.2});}
      else{set(d,"pet",1.3);burst(hx,hy,"h",1);voice(2,"pant",{gap:1.4,volume:.5});}
    }else{ // Cheddar flops over with joy
      set(d,"flop",2.2);burst(hx,hy,"h",3);voice(3,"soft",{gap:1.6,volume:.6});
    }
  }
  function eat(){
    const d=front();lastTouch=time;
    // Save before Dough pauses to sniff. Leaving during the pause must keep the reward.
    if(!goal(d.id,"fed"))return;
    const go=()=>{set(d,"eat",3.2);voice(d.id,d.id===1?"chew":"soft",{gap:1,volume:.8});burst(d.box.x,d.box.top+40,"s",4);
      if(d.id===2)d.hop=.001;};
    if(d.id===1){d.tilt=.06;setTimeout(()=>{if(!stopped&&free()&&!night&&!isCovered()&&front()===d)go();},500);}else go();
  }
  // Join the resident on a free throw. Keep the back lane clear of the food bowl.
  const guest=document.getElementById("dogGuest");
  let runner=null,dash=0;
  function finishDash(){
    if(!runner)return;
    guest.style.removeProperty("translate");
    ZBreeds.pose(runner,"sit",-1);
    runner=null;
  }
  function runAlong(dt){
    if(motion.matches||!free()||night||runner!==guest.firstElementChild)return finishDash();
    if(guest.dataset.care){ZBreeds.pose(runner,"sit",-1);return;}
    dash+=dt;
    if(dash>=1.72)return finishDash();
    const u=clamp((dash-.12)/1.6,0,1),arc=sin(Math.PI*u);
    const stride=(arc*2.7)%1,run=stride>.22&&stride<.8;
    const lift=run?sin(Math.PI*(stride-.22)/.58)*10:0;
    guest.style.translate=(-118*arc).toFixed(1)+"% "+(-16*arc-lift).toFixed(1)+"%";
    ZBreeds.pose(runner,run?"run":"step",u<.5?-1:1);
  }
  function throwToy(x){
    if(!free()||ball||night)return;
    const d=front();lastTouch=time;
    if(d.pose==="sleep"){set(d,"idle");d.hop=.001;}
    if(guest&&!guest.hidden&&!guest.dataset.care&&!motion.matches){
      ZBreeds.prepare(guest);runner=guest.querySelector(".db-pup");dash=0;
    }
    ball={age:0,x0:x??(d.box.x>500?180:820),y0:H*.7,n:null};alertTo(d,ball.x0);
  }
  // A ranked pup notices the throw first: scout Roni and buddy Cheddar spring up, guardian Dough squares up to it,
  // strategist Olive tilts her head and works it out.
  function alertTo(d,x){
    if(!rk||d.pose!=="idle"||d.walk>0)return;
    d.face=x>d.box.x?1:-1;d.perk=.001;d.perkS=d.face;
    if(d.id>1)d.hop=.001;else d.tilt=(d.id?.04:-.07)*d.face;
  }
  function caught(){
    const d=front(),got=()=>{window.ZGrowth?.care?.(d.id,"fetch");if(rk>=4)burst(d.box.x,d.box.top+10,"s",4);};
    if(d.id===0){ // Olive is not impressed; from Ranger on she stalks the bounce and takes it neatly
      if(rk<2){d.face=-d.face;d.tilt=-.08;set(d,"idle",1.4);say("Olive: hmph.",1.6);return;}
      set(d,"sneak",1.2);d.hop=.001;burst(d.box.x,d.box.top+30,"s",4);voice(0,"bark",{gap:.3});got();return;
    }
    if(d.id===2){ // Roni races the ball to the wall and back; a Scout ends with a victory jump
      set(d,"run",1.6);d.face=1;d.tx=.88;d.walk=1;setTimeout(()=>{if(!stopped&&focus===2){d.face=-1;d.tx=FRONT[0];d.walk=1;}},700);
      if(rk)setTimeout(()=>{if(!stopped&&focus===2&&d.pose==="run"){set(d,"pet",.9);d.hop=.001;}},1500);
      voice(2,"bark",{gap:.3});got();return;
    }
    if(d.id===3){ // Cheddar chases, trips, wags lying down; a Captain has learned to keep his feet and hops with the ball
      set(d,"play",rk>=3?1.8:1.2);
      setTimeout(()=>{if(stopped||focus!==3)return;if(rk>=3)d.hop=.001;else set(d,"flop",1.8);burst(d.box.x,d.box.top+20,"s",3);},1100);
      voice(3,"bark",{gap:.3});got();return;
    }
    set(d,"play",1.8);burst(d.box.x+d.box.w*.4,d.box.feet-60,"s",5);voice(1,"bark",{gap:.3});got();
    if(rk>=2)setTimeout(()=>{if(!stopped&&focus===1)d.hop=.001;},700);   // a Ranger Dough adds one proud, heavy hop
  }
  function boxes(){
    [front()].forEach(d=>{
      if(d.id===1){d.hop=.001;voice(1,"bark");if(d.id===focus)set(d,"idle",1.5);}
      else if(d.id===0){set(d,"sneak",2);}
      else if(d.id===2){setTimeout(()=>voice(2,"bark",{gap:.1}),250);d.poke=.001;}
      else{set(d,"idle",1);d.hop=.001;setTimeout(()=>voice(3,"bark",{gap:.1}),450);}
    });
    const [u0,v0]=P(BOXES[0],BOXES[1]),[u1,v1]=P(BOXES[2],BOXES[3]);burst((u0+u1)/2,v0,"s",4);
  }
  // ---- oven & pizza (token loop) ----
  function tapOven(){
    if(baking||night)return;
    if(pizzaPop){say("Give the pizza to a pup!",1.8);return;}
    const old=stored(SLICES);
    if(old!==null&&(!/^\d+$/.test(old)||Number(old)>6))return blocked();
    slices=Number(old);
    if(slices<2){say(slices?"One more slice! Play a game.":"Play a game to get pizza slices!",2.2);return;}
    const rc=selectedRecipe();
    if(rc===undefined)return blocked();
    if(!goal(-1,"bake",[SLICES,old,String(slices-2)],rc))return;
    slices-=2;
    baking=1.6;syncMenu();voice(1,"yip",{volume:.5});
    dogs.forEach(d=>{if(d.pose!=="sleep"&&d.id!==focus){d.face=d.x<OVEN[0]?1:-1;}});
  }
  function feedPizza(){
    const d=front(),previous=stored(BUFF);
    let old;
    if(previous!==null){
      try{old=JSON.parse(previous);}catch{return blocked();}
      if(!Number.isInteger(old?.pup)||old.pup<0||old.pup>=4)return blocked();
    }
    const rc=st.recipe||"",buff={pup:d.id,day:today(),r:rc,left:rc==="pineapple"?2:1};
    if(rc==="golden"){const o=[0,1,2,3].filter(i=>i!==d.id);buff.also=o[Math.floor(Math.random()*o.length)];}
    else{ // Gemini review: a cheer not used yet (say the second Pineapple game) is kept as the second cheer, not lost
      if(old&&old.pup!==d.id)buff.also=old.pup;
    }
    if(!goal(d.id,"pizza",[BUFF,previous,JSON.stringify(buff)]))return;
    pizzaPop=0;cheer=d.id;syncMenu();
    set(d,"eat",3.4);d.hop=.001;burst(d.box.x,d.box.top+40,"h",6);voice(d.id,d.id===1?"chew":"bark",{gap:.3,volume:.8});
    say(rc==="golden"?d.p.name+" and "+PUPS[buff.also].name+" will cheer!":rc==="pineapple"?d.p.name+" will cheer for 2 games!":rc==="mushroom"?d.p.name+" is super strong now!":d.p.name+" will cheer in "+CHEER_GAME[d.id]+"!",3);
  }
  // ---- 12-15 my pup lives on its own: wanders, zooms, plays, naps when left alone (tap wakes it) ----
  let lastTouch=0;
  function roam(){
    const d=dogs[solo];
    if(!d||held||react||d.pose!=="idle"||d.hold>0||d.walk>0||ball||treat||pizza||stroke||wash||baking||care?.sick===d.id)return;
    if(time-lastTouch>35&&random()<.5){d.tx=CUSHION[0]+.01;d.ty=CUSHION[1]-.012;d.walk=1;d.napGo=1;return;}   // nobody around: walk to the cushion and nap (tap to wake)
    const r=random(),edge=max(0,-bx/bw)+.2,q=cornerAt(),far=q?max(.5,(q.x-restSize().half-bx)/bw):.74,spot=()=>[mix(propAt()||parcelAt()||standsAt("table","left")||HOMES_FRONT.some(n=>standsAt(n,"front"))?.5:max(.26,edge),min(far,1-edge),random()),mix(.7,.84,random())];   // it stops short of the party table
    if(r<.4){const [u,v]=spot();d.tx=u;d.ty=v;d.walk=1;}
    else if(r<.65){const [u,v]=spot(),back=[d.x,d.y];d.face=u>d.x?1:-1;set(d,"run",2.2);d.tx=u;d.ty=v;d.walk=1;voice(d.id,"pant",{volume:.35,gap:3});
      setTimeout(()=>{if(stopped||d.pose!=="run")return;d.face=-d.face;d.tx=back[0];d.ty=back[1];d.walk=1;},1100);}
    else if(r<.9){set(d,"play",2.4);d.hop=.001;burst(d.box.x,d.box.top+30,"s",2);}
    else{d.tx=FRONT[0];d.ty=FRONT[1];d.walk=1;}
  }
  // ---- little things the back pups do on their own ----
  function incident(){
    if(solo>=0)return;   // 12-15 one pup only: no back-pup antics (kept for a later multi-pup room)
    const back=dogs.filter(d=>d.id!==focus&&d.pose!=="sleep"&&d.walk<=0);
    const has=id=>back.find(d=>d.id===id);
    const pick=[];
    if(has(2))pick.push(()=>{const r=has(2),o=r.x;r.face=o<.5?1:-1;set(r,"run",2.2);r.tx=o<.5?.86:.14;r.walk=1;voice(2,"pant",{volume:.35,gap:3});
      setTimeout(()=>{if(stopped||focus===2)return;r.face=-r.face;r.tx=o;r.walk=1;},1300);
      const ol=has(0);if(ol)setTimeout(()=>{if(!stopped&&focus!==0){ol.face=-ol.face;}},400);});
    if(has(0)&&dogs[1].id!==focus)pick.push(()=>{const o=has(0),dg=dogs[1],ox=o.tx;set(o,"sneak",1.8);o.tx=mix(o.x,dg.x,.45);o.walk=1;
      setTimeout(()=>{if(stopped)return;dg.tilt=.1;dg.poke=.001;voice(1,"bark",{volume:.4});o.tx=ox;o.walk=1;set(o,"idle");},1700);});
    if(has(3))pick.push(()=>{const ch=has(3);set(ch,"flop",3.5);voice(3,"soft",{volume:.35,gap:3});
      const r=has(2);if(r&&abs(r.x-ch.x)<.4)setTimeout(()=>{if(!stopped&&focus!==2)r.hop=.001;},300);});
    if(has(3)&&dogs[1].id!==focus)pick.push(()=>{const ch=has(3);set(ch,"sleep",5);});
    if(has(1))pick.push(()=>{const dg=has(1);set(dg,"sleep",4.5);});
    if(pick.length)pick[(random()*pick.length)|0]();
  }
  // Keep physics, catches, care and cooking on the normal clock. Quiz mode also uses
  // canvas.inert, so it must not be mistaken for a covering dialog.
  function isCovered(){
    return !!(document.hidden||sheet.open||(panel&&!panel.hidden)||document.getElementById("pupStory")?.open||
      document.getElementById("zTrain")?.open||document.getElementById("adventurePages")?.open||document.getElementById("hidePick")||
      ["bridge","yard","pizzeria","ovenclock","toppingmachine","orderbook","pizzastreet"].some(id=>document.getElementById(id)?.open));   // 12-23 today's study opens over the room: a gift won there waits to be shown
  }
  function paint(now,resized=false){
    const obscured=isCovered();
    if(!resized&&obscured===covered&&(obscured||(motion.matches&&!urgent&&now<nextPaint)))return;
    covered=obscured;urgent=false;nextPaint=now+1000/12;
    draw(motion.matches?0:time);
  }
  function tick(now){
    if(stopped)return;
    const dt=last?min(.085,(now-last)/1000):0;last=now;time+=dt;
    if(night)closing+=dt;
    if(baking>0&&(baking-=dt)<=0){baking=0;pizzaPop=.001;burst(pizzaAt().x,pizzaAt().y-40,"s",6);say("Pizza! Give it to a pup.",2.2);}
    if(pizzaPop>0&&pizzaPop<1){pizzaPop=min(1,pizzaPop+dt*2.5);if(pizzaPop===1)syncMenu();}
    if(((time*2)|0)!==(((time-dt)*2)|0)){const n=num(SLICES);if(n!==slices){slices=n;syncMenu();}}
    if(toast&&(held||fall!==null)){toast.t=0;if(!toast.line.isConnected)status.append(toast.line);}   // the one line stays as long as the thing is on its way
    if(toast&&((toast.t+=dt)>toast.life||buyAsk&&performance.now()>=buyAsk.until))clearToast();
    if(((time*.5)|0)!==(((time-dt)*.5)|0)){refresh();lookOut();inRoom(()=>{refreshRoom();announce();});}
    if(fall!==null&&!isCovered()&&(fall+=dt/1.1)>=1)fallen();
    if(held)holding(dt);
    if(react)reacting(dt);
    if(wash&&(wash.t+=dt)>1.8)wash=null;
    for(let i=hearts.length-1;i>=0;i--)if((hearts[i].t+=dt)>=.9)hearts.splice(i,1);
    for(const d of dogs){
      d.fade=min(1,d.fade+dt/.28);d.tilt*=max(0,1-dt*3);d.blush=max(0,d.blush-dt*.04);
      if(d.poke>0&&(d.poke+=dt)>.32)d.poke=0;
      if(d.hop>0&&(d.hop+=dt)>.45)d.hop=0;
      if(d.trick){const k=d.trick,b=(k.t/.3)|0;k.t+=dt;const n=(k.t/.3)|0;   // jump: a hop every .6 s, spin: a face flip every .3 s
        if(n!==b){if(k.m==="jump"&&n%2===0)d.hop=.001;if(k.m==="spin")d.face=-d.face;}
        if(k.t>=1.4){d.face=k.face;d.trick=null;}}
      if(d.walk>0){
        // 12-16 weight: speed eases in from a stand and eases out into the stop; the step phase advances with the distance
        // really covered, so feet never run ahead of (or behind) the body
        const m=MOVE[d.id],run=d.pose==="run",dx=d.tx-d.x,dy=d.ty-d.y,dist=hypot(dx,dy);
        d.ramp=min(1,(d.ramp||0)+dt*m.acc);
        d.mv=min(d.ramp,max(.2,dist/.06));
        const sp=(run?.9:.45)*m.pace*d.mv*dt;
        if(abs(dx)>.01){d.dir=dx>0?1:-1;if(!run)d.face=d.dir;}
        if(dist<=sp||dist<.002){d.x=d.tx;d.y=d.ty;d.walk=0;if(d.napGo){d.napGo=0;if(d.pose==="idle")set(d,"sleep");}}
        else{d.x+=dx/dist*sp;d.y+=dy/dist*sp;d.gait=(d.gait||0)+sp*(run?16:22)*m.step;}
      }else if(d.mv>0||d.ramp>0){d.ramp=0;d.mv=max(0,(d.mv||0)-dt*5);}
      // standing idle: a look to one side now and then, and eyes follow a treat, pizza or ball
      if(d.pose==="idle"&&d.walk<=0&&!d.trick){
        if(d.perk>0){if((d.perk+=dt)>MOVE[d.id].look)d.perk=0;}
        else if((d.perkAt=(d.perkAt??2+d.id)-dt)<=0){d.perkAt=MOVE[d.id].gap*(.6+random())*(rk?.7:1);d.perk=.001;d.perkS=random()<.5?-1:1;
          // lead gesture (Captain and up): the pup turns and nods toward the pizza that is waiting, or the oven that can bake
          const o=rk>=3&&d.id===focus&&!treat&&!pizza&&!ball&&d.hold<=0?(pizzaPop>=1?pizzaAt():slices>=2&&!baking?oven():null):null;
          if(o&&abs(o.x-d.box.x)>40){d.face=o.x>d.box.x?1:-1;d.perkS=d.face;d.poke=.001;}}
        const lure=treat||pizza,lx=lure?lure.x:ball?ball.x0:null;
        if(lx!=null&&d.id===focus&&d.hold<=0&&abs(lx-d.box.x)>70)d.face=lx>d.box.x?1:-1;
      }else d.perk=0;
      if(d.hold>0){d.hold-=dt;if(d.hold<=0&&!night)set(d,care?.sick===d.id?"sick":"idle");}
      else if(!night&&care?.sick===d.id&&(d.pose==="idle"||d.pose==="sleep")&&d.walk<=0)set(d,"sick");   // a sick pup lies down
      else if(d.pose==="sick"&&care?.sick!==d.id)set(d,"idle");
      else if(d.pose==="sleep"&&(d.quiet+=dt)>2.6){d.quiet=0;burst(d.box.x-d.box.w*.25,d.box.top+30,"z",1);}
    }
    if(runner)runAlong(dt);
    if(trip&&trip.t<HOME){
      const d=front();trip.t+=dt;d.mv=1;d.gait=(d.gait||0)+dt*13;d.face=trip.t<GRAB?trip.dir:-trip.dir;
      if(trip.t>=HOME)fetched();
    }
    if(ball){
      const b=ball.age;ball.age+=dt;
      if(!b)urgent=true;
      if(b<.7&&ball.age>=.7){caught();urgent=true;}
      if(ball.age>=.7)ball=null;
    }
    if(!night&&!training&&!asleepNow()&&(eventAt-=dt)<=0){eventAt=6+random()*5;incident();roam();}
    paint(now);
    raf=requestAnimationFrame(tick);
  }
  const asleepNow=()=>dogs.every(d=>d.pose==="sleep");
  // 12-16 pup tricks (village.js): four moves from what the pup already does. jump / spin = the idle picture with the
  // hop and a face flip, happy / nap = the pet and sleep pose art. training: the pup stays put (no roaming) while it learns.
  let training=false;
  function endTrick(d){if(d.trick){d.face=d.trick.face;d.trick=null;}}
  function trick(m){
    urgent=true;
    const d=dogs[solo];if(react)calm(true);if(night||asleepNow())wakeAll();
    endTrick(d);d.napGo=0;d.walk=0;d.tx=d.x;d.ty=d.y;
    if(m==="happy"){set(d,"pet",1.4);burst(d.box.x,d.box.top+30,"h",3);voice(d.id,"soft",{gap:.3,volume:.6});}
    else if(m==="nap"){set(d,"sleep",1.4);burst(d.box.x-d.box.w*.25,d.box.top+30,"z",2);}
    else{set(d,"idle",1.4);d.trick={m,t:0,face:d.face};if(m==="jump"){d.hop=.001;voice(d.id,"bark",{gap:.2});}}
  }
  function point(e){
    const r=canvas.getBoundingClientRect();
    return {x:(e.clientX-r.left)*1000/r.width,y:(e.clientY-r.top)*H/r.height};
  }
  const inBox=(d,x,y,pad=20)=>abs(x-d.box.x)<d.box.w*.48+pad&&y>d.box.top-pad&&y<d.box.feet+pad;
  const hit=(x,y)=>inBox(dogs[solo],x,y,24)?dogs[solo]:undefined;
  const onPlate=(x,y)=>{const p=plate();return hypot((x-p.x)/1.25,y-p.y)<p.r+20;};
  const onPane=(x,y)=>!!pane&&x>pane.x&&x<pane.x+pane.w&&y>pane.y&&y<pane.y+pane.h;
  const onOven=(x,y)=>{const o=oven();return !onPane(x,y)&&abs(x-o.x)<o.r*1.1&&y>o.y-o.r*1.2&&y<o.y+o.r*1.35;};
  // the oven labels as drawn (they slide down on short screens): the slice counter, and the "Tap to bake!" pill only while it shows
  const onOvenTag=(x,y)=>{
    if(night||!slices&&!baking&&!pizzaPop)return false;
    const g=ovenTag(oven());
    if(abs(x-g.x)<96&&abs(y-g.y)<38)return true;
    return slices>=2&&!pizzaPop&&!baking&&abs(x-g.x)<128&&abs(y-g.yTop)<32;
  };
  const onPizza=(x,y)=>{const p=pizzaAt();return hypot(x-p.x,y-p.y)<p.r+36;};
  const onBoxes=(x,y)=>{const [u0,v0]=P(BOXES[0],BOXES[1]),[u1,v1]=P(BOXES[2],BOXES[3]);return x>u0&&x<u1&&y>v0&&y<v1;};
  if(village)on(village,"click",e=>{
    urgent=true;
    if(buyAsk&&!buyAsk.source.contains(e.target))cancelOffer();
  },{capture:true});
  on(canvas,"pointerdown",e=>{
    urgent=true;
    lastTouch=time;
    if(!e.isPrimary||!free())return;
    const {x,y}=point(e);
    if(night||asleepNow())return;
    if(held&&!held.go&&x>held.x&&x<held.x+held.w&&y>held.y&&y<held.y+held.h){try{canvas.setPointerCapture(e.pointerId);}catch{}held.drag={id:e.pointerId,x:x-held.x,y:y-held.y,x0:held.x,y0:held.y};return;}
    if(pizzaPop>=1&&!pizza&&onPizza(x,y)){try{canvas.setPointerCapture(e.pointerId);}catch{}pizza={id:e.pointerId,x,y};return;}
    if(onPlate(x,y)){
      try{canvas.setPointerCapture(e.pointerId);}catch{}
      treat={id:e.pointerId,x,y};
      const d=front();
      if(d.id===0){d.scale=1.08;set(d,"sneak",30);voice(0,"soft",{gap:2,volume:.6});} // greedy Olive leans in right away
      else d.tilt=.05;
      return;
    }
    const d=hit(x,y);
    if(d&&d.id===focus&&!onOvenTag(x,y)&&!(care&&onPoop(x,y)>=0)){try{canvas.setPointerCapture(e.pointerId);}catch{}stroke={id:e.pointerId,x,y,sx:x,sy:y,t:performance.now(),far:0,lvl:0};}
  });
  on(canvas,"pointermove",e=>{
    if(treat||pizza||stroke)urgent=true;
    if(held?.drag?.id===e.pointerId){const {x,y}=point(e);held.x=x-held.drag.x;held.y=y-held.drag.y;urgent=true;return;}
    if(treat&&treat.id===e.pointerId){const {x,y}=point(e);treat.x=x;treat.y=y;return;}
    if(pizza&&pizza.id===e.pointerId){const {x,y}=point(e);pizza.x=x;pizza.y=y;return;}
    if(!stroke||stroke.id!==e.pointerId)return;
    const {x,y}=point(e),d=hypot(x-stroke.x,y-stroke.y);
    stroke.far=max(stroke.far,hypot(x-stroke.sx,y-stroke.sy));
    if(inBox(front(),x,y)&&d>1&&d<100){stroke.lvl+=d/85;if(stroke.lvl>=1){stroke.lvl=0;rub(x,y);}}
    stroke.x=x;stroke.y=y;
  });
  function end(e){
    if(!e.isPrimary)return;
    urgent=true;
    const {x,y}=point(e);
    if(held?.drag?.id===e.pointerId){dropped(e.type==="pointerup");return;}
    if(treat&&treat.id===e.pointerId){
      const d=front(),t=treat;treat=null;d.scale=1;
      if(d.id===0&&d.pose==="sneak")set(d,"idle");
      // The canvas owns pointer capture, so test the final drop against the guest once.
      if(e.type==="pointerup"&&guest&&!guest.hidden&&free()){
        const r=guest.getBoundingClientRect();
        if(r.width&&e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom){
          finishDash();guest.dispatchEvent(new Event("guest-treat"));return;
        }
      }
      // mouth zone: the upper part of the front pup's picture
      if(e.type==="pointerup"&&abs(t.x-d.box.x)<d.box.w*.55&&t.y>d.box.top-40&&t.y<d.box.top+(d.box.feet-d.box.top)*.75)eat();
      else if(e.type==="pointerup"&&!onPlate(x,y))say("Bring it to "+d.p.name+"’s mouth!",1.8);
      return;
    }
    if(pizza&&pizza.id===e.pointerId){
      const d=front(),p=pizza;pizza=null;
      if(e.type==="pointerup"&&abs(p.x-d.box.x)<d.box.w*.6&&p.y>d.box.top-60&&p.y<d.box.top+(d.box.feet-d.box.top)*.8)feedPizza();
      else if(e.type==="pointerup"&&!onPizza(x,y))say("Bring it to "+d.p.name+"’s mouth!",1.8);
      return;
    }
    const s=stroke;
    if(s&&s.id===e.pointerId){
      stroke=null;
      if(e.type==="pointerup"&&s.far<14&&performance.now()-s.t<450)tapFront(x,y);
      return;
    }
    if(e.type!=="pointerup"||!free())return;
    if(held)return;   // no ball flies while a new thing waits for its place
    if(night||asleepNow()){wakeAll();return;}
    if(care&&!care.unavailable){const pi=onPoop(x,y);if(pi>=0){scoop(pi);return;}if(onWater(x,y)){useTool("water",canvas);return;}}
    if(onOvenTag(x,y)){tapOven();return;}   // a visible oven label wins over the pup standing under it
    const d=hit(x,y);
    if(d&&d.id!==focus){bringForward(d.id);return;}
    if(onOven(x,y)){tapOven();return;}
    if(pizzaPop>=1&&onPizza(x,y))return;
    {const q=parcelAt(),big=document.getElementById("cToday");if(q&&x>q.x&&x<q.x+q.w&&y>q.y&&y<q.y+q.h&&big?.dataset.kind==="pizzastreet"&&!big.hidden){big.click();return;}}   // the same as the big button
    if(onBoxes(x,y)){boxes();return;}
    if(onPlate(x,y))return;
    if(!d)throwToy(x);
  }
  for(const n of ["pointerup","pointercancel"])on(canvas,n,end);
  on(canvas,"lostpointercapture",()=>{if(held?.drag)dropped(false);stroke=null;pizza=null;if(treat){treat=null;front().scale=1;}});
  on(canvas,"keydown",e=>{if(e.key===" "||e.key==="Enter"){e.preventDefault();throwToy();}});
  const observer=new ResizeObserver(resize);observer.observe(canvas);
  const barWatch=new ResizeObserver(measureBar);barWatch.observe(canvas);for(const id of ["myBar","vHint"]){const el=document.getElementById(id);if(el)barWatch.observe(el);}
  syncShelf();inRoom(refreshRoom);
  resize();measureBar();lookOut();on(document,"streetart",()=>{paneArt=null;urgent=true;});
  if(window.ZStreet?.outside?.().fresh&&seen.have){const t=todaysThing();if(t)front().face=t.x+t.w/2<500?-1:1;}   // it sits turned to what came today
  tick(performance.now());
  return {
    next,recall(told){if(told)memo=null;return memo;},pet(){if(!free())return;if(night||asleepNow()){wakeAll();return;}rub();},
    throwToy:()=>throwToy(),
    refresh:()=>{refresh();lookOut();},   // village.js: a sum was solved, my pup may have grown
    settle(){if(react)calm(true);clearToast();ball=null;stroke=null;treat=null;pizza=null;hearts.length=0;for(const d of dogs){endTrick(d);if(d.pose!=="sleep")set(d,"idle");}},
    trick,train(on){training=!!on;},say:(text,seconds)=>say(text,seconds),   // 12-16 pup tricks
    mood(m){if(m===mood)return;mood=m;urgent=true;if(m&&resting(front()))front().hop=.001;},
    think(){const d=front();set(d,"idle",1.4);d.tilt=.08;},
    // 12-14 Pup's Daily Wish (village.js): the wishing pup speaks up, and cheers big when the wish is done.
    ask(id,text){const d=dogs.find(x=>x.id===id);if(!d||night)return;if(d.pose==="sleep")set(d,"idle");d.hop=.001;voice(id,"bark",{gap:.3,volume:.7});if(text){say(text,4.2);toast?.line.classList.add("ask");}},
    cheer(id,text){const d=dogs.find(x=>x.id===id);if(!d)return;if(night||asleepNow())wakeAll();set(d,"pet",2.6);d.hop=.001;
      if(training)window.ZGrowth?.care?.(id,"trick");   // village.js cheers during training only when a whole trick was taught
      // victory trick (Champion and up): Olive and Cheddar turn on the spot, Dough and Roni jump
      if(rk>=4&&d.id===solo&&!motion.matches)setTimeout(()=>{if(stopped||night||d.trick)return;set(d,"idle",1.4);d.trick={m:VICTORY[d.id],t:0,face:d.face};d.hop=.001;},1500);
      burst(d.box.x,d.box.top+30,"h",12);setTimeout(()=>{if(!stopped){d.hop=.001;burst(d.box.x,d.box.top+30,"h",8);}},700);voice(id,"bark",{gap:.2});say(text,3.4);},
    field(values){
      if(values)fieldArt();
      field=values?values.map(n=>({n,out:false})):null;trip=null;urgent=true;
      const d=front();kidPose(d,"run");kidPose(d,"pet");running(d);
      if(values&&canvas.inert)paint(performance.now());   // Replace the room in the same turn as the answer buttons.
    },
    missed(n){const f=field?.find(v=>String(v.n)===String(n));if(f)f.out=true;urgent=true;},
    toss(x,y,n){lastToss=performance.now();if(ball||trip)return;if(night||asleepNow())wakeAll();
      const i=canvas.inert&&!motion.matches&&field?field.findIndex(v=>String(v.n)===String(n)):-1;
      if(i>=0){const d=front(),spot=fieldAt(i);trip={t:0,i,spot,dir:spot.x<500?-1:1};set(d,"run",HOME+.1);voice(d.id,"bark",{gap:.2});return;}
      ball={age:0,x0:x,y0:H*.9,n};alertTo(front(),x);},
    stop(){stopped=true;letGo();alone(false);if(partyDue)canvas.dispatchEvent(new CustomEvent("zz-party",{detail:"later"}));spotBox.remove();clearToast();finishDash();stopped=true;visit();input.abort();observer.disconnect();barWatch.disconnect();shelf.remove();paneName.remove();if(sheet.open)sheet.close();sheet.remove();menu.remove();cancelAnimationFrame(raf);},
    state:()=>({field:field?.map((v,i)=>({n:v.n,out:v.out,...fieldAt(i)})),trip:trip&&{i:trip.i,t:trip.t},focus,night,slices,cheer,pizzaOut:!!st.out,receipt,mood,goals:{greet:st.greet.slice(),fed:st.fed,pizza:st.pizza,bonus:st.bonus},
      window:pane&&{lit:min(14,seen.have),have:seen.have,wait:seen.wait,falling:fall!==null,...pane},
      wall:pane&&!canvas.inert?{lit:min(14,seen.have),bulbs:wallBulbs(),paws:seen.paws?PRINTS.length:0,twinkle:twinkling(),homes:houses()?.map(h=>h>=0)??null,hour:hourOf(seen.have)}:null,
      parcel:(q=>q&&{x:q.x,y:q.y,w:q.w,h:q.h,size:q.size,text:q.lines.join(" ")})(parcelAt()),
      react:react&&{key:react.key,does:react.does,there:react.t>=0,over:!!react.over,up:react.up},
      arriving:held&&{name:held.name,going:!!held.go,t:held.t,spots:held.spots.map(({id,x,y,w,h})=>({id,x,y,w,h})),x:held.x,y:held.y,w:held.w,h:held.h},
      corner:(q=>q?{line:!!q.line,x:q.x,y:q.sky,w:q.w,h:q.foot-q.sky,things:cornerThings(q,seen.have)}:null)(cornerAt()),
      prop:(q=>q&&{place:hideAt,...q})(canvas.inert?null:propAt()),
      things:(p=>({bowl:{l:p[0].x-p[0].r*1.45,r:p[0].x+p[0].r*1.45,t:p[0].y-p[0].r*.9,b:p[0].y+p[0].r*.6},water:{l:p[1].x-65,r:p[1].x+65,t:p[1].y-50,b:p[1].y+30},
        boxes:{l:bx+.67*bw,r:1000,t:by+.665*bh,b:H},cushion:{l:bx+.07*bw,r:bx+.32*bw,t:by+.46*bh,b:by+.6*bh},...Object.fromEntries((care?.poops||[]).map((_,i)=>{const [x,y]=messAt(i);return ["mess"+i,{l:x-28,r:x+28,t:y-40,b:y+6}];}))}))([plate(),waterAt()]),
      dogs:dogs.map(d=>({id:d.id,pose:d.pose,x:+d.x.toFixed(3),y:+d.y.toFixed(3),box:d.box}))}),
    _debug:{bringForward,rub,eat,boxes,closeShop,incident,roam,wakeAll,tapOven,feedPizza}
  };
}
window.PupLounge={load,start,anchor:ANCHOR,mouth:MOUTH,bite:BITE};
})();
