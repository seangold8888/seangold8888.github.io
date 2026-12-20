// Pizza Lounge (12-14): the back room of the pizza shop where all four pups hang out. Same stage contract as OliveCove:
// load() then start(canvas,art,sound,hasGold,free). Design: review/lounge_1214/SPEC.md (Claude x Gemini Neon debate).
// - 12-15 care (care.js, 대표님 "다마고치에서 하는 거"): poop to scoop, a water bowl, dusty pups to wash, a sick pup to treat.
//   Water, soap and medicine come only from math (3 right answers = 1 item). Nobody dies or leaves.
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
  {name:"Olive",size:.23,poses:{idle:["olive_sit",1],eat:["olive_eat",.74],pet:["olive_belly",.92],sleep:["olive_loaf",.62],sneak:["olive_sneak",.82]}},
  {name:"Dough",size:.4,poses:{idle:["dough_wag",1],eat:["dough_eat",.82],pet:["dough_pet",1],play:["dough_play",.86],sleep:["dough_sleep",.58]}},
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
  roni_nip:[.46,.56,-1,.058],roni_run:[.52,.6,-1,.07],roni_jump:[.5,.47,0,.046],cheddar_sit:[.446,.63,0,.052],cheddar_ball:[.67,.66,-1,.07]};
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
// Only the lounge requests a single pup. The 3D village and its 2D fallback both need the full pack.
async function load({solo=false}={}){
  const id=solo?selectedPup():-1,group=solo?[PUPS[id]]:PUPS;
  const names=new Set(group.flatMap(p=>Object.values(p.poses).map(v=>v[0])));
  let pics,error;
  try{pics=Object.fromEntries(await Promise.all(["lounge_bg","toy",...names].map(picture)));}
  catch(e){error=e;}
  if(solo&&id!==selectedPup())return load({solo});
  if(!pics)throw error;
  return {bg:pics.lounge_bg,toy:pics.toy,pics};
}
const today=()=>{const d=new Date();return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate();};
function read(){
  let v={};try{v=JSON.parse(localStorage.getItem(STORE))||{};}catch{}
  const fresh=v.day!==today();
  return {day:today(),greet:fresh?[]:(Array.isArray(v.greet)?v.greet:[]),fed:!fresh&&!!v.fed,pizza:!fresh&&!!v.pizza,
    bonus:!fresh&&!!v.bonus,out:!!v.out,recipe:v.out&&typeof v.recipe==="string"?v.recipe:"",away:Number.isFinite(v.at)?Date.now()-v.at:0};   // out = a baked pizza waiting on the boxes (kept across days)
}
function save(s){try{localStorage.setItem(STORE,JSON.stringify({day:s.day,greet:s.greet,fed:s.fed,pizza:s.pizza,bonus:s.bonus,out:s.out,recipe:s.recipe||"",at:Date.now()}));}catch{}}
const num=k=>{try{return max(0,parseInt(localStorage.getItem(k),10)||0);}catch{return 0;}};
function cheerPup(){try{const b=JSON.parse(localStorage.getItem(BUFF)||"null");return b&&b.pup>=0&&b.pup<4?b.pup:-1;}catch{return -1;}}
function mathToday(){try{const L=JSON.parse(localStorage.getItem("zizzan:log")||"[]"),d=today();return L.filter(r=>r&&r.d===d).length;}catch{return 0;}}
function bones(n){
  try{localStorage.setItem(BANK,String((parseInt(localStorage.getItem(BANK),10)||0)+n));}catch{}
  const bank=document.getElementById("bankN");if(bank){const v=parseInt(bank.textContent,10);if(Number.isFinite(v))bank.textContent=v+n;}
}
function voice(id,kind,opt){
  const S=window.PupSounds;if(!S)return false;
  const name={0:{bark:"olive_bark",soft:"olive_whine"},1:{bark:"dough_bark",soft:"dough_pant",yip:"dough_yip",chew:"dough_chew",yawn:"dough_yawn"},
    2:{bark:"roni_bark",soft:"roni_whine",pant:"roni_pant"},3:{bark:"cheddar_bark",soft:"cheddar_pant"}}[id]||{};
  if(kind==="bark")return S.bark(id,opt);
  return name[kind]?S.play(name[kind],opt):S.bark(id,opt);
}
function start(canvas,{bg,toy,pics},sound,hasGold,free){
  const c=canvas.getContext("2d",{alpha:false});
  const motion=matchMedia("(prefers-reduced-motion: reduce)");
  const input=new AbortController(),on=(o,n,f,opt)=>o.addEventListener(n,f,{signal:input.signal,...opt});
  const st=read();
  let H=1500,raf,stopped=false,last=0,time=0;
  const village=document.getElementById("village"),panel=document.getElementById("myPup");
  let covered=false,nextPaint=0,urgent=false;
  let ball=null,stroke=null,treat=null,toast=null,eventAt=8,closing=0,night=false,hint=null,lastToss=-1e9;
  let slices=num(SLICES),cheer=cheerPup(),baking=0,pizzaPop=st.out?1:0,pizza=null,receipt=0;
  const hearts=[];
  let care=window.ZCare?.state()||null,wash=null;   // 12-15 care.js
  // bg placement, refreshed every frame
  let bx=0,by=0,bw=1000,bh=1500;
  const P=(u,v)=>[bx+u*bw,by+v*bh];
  // 12-15 대표님 "4마리 다 있으니 정신이 없네, 한 마리만": only my own pup (mypup.js) lives in the lounge; the others are not drawn
  const solo=selectedPup();let focus=solo;
  // 12-16: my pup's look (baby / junior art and size) and the oven's next recipe were read from localStorage on every
  // frame (1200+ reads per 100 frames). Now read once here, then on refresh(): every 2 s and right after a village sum.
  let kid=null,nextRecipe="",sickTold=false;
  let rk=0,bond=0,careAt=-9;   // 12-16 ZGrowth: my pup's rank after Grown (0-5) and bond (0-5), cached like kid
  function refresh(){
    kid=window.ZMyPup?.look?.(solo)||null;
    {const v=window.ZGrowth?.view?.(solo);rk=v&&v.stage>=2&&!kid?clamp(v.rank|0,0,5):0;bond=v?v.bond|0:0;}
    let rc="";try{rc=localStorage.getItem("zizzan:recipe")||"";const own=JSON.parse(localStorage.getItem("zizzan:recipes")||"[]");if(!Array.isArray(own)||!own.includes(rc))rc="";}catch{rc="";}
    nextRecipe=rc;
  }
  refresh();
  const pupName=id=>window.ZMyPup?.progress?.(id)?.name||PUPS[id].name;
  const dogs=PUPS.map((p,id)=>({id,p,pose:"idle",prev:null,fade:1,hold:0,x:.5,y:.6,tx:.5,ty:.6,walk:0,face:1,scale:1,
    tilt:0,poke:0,hop:0,rubs:0,blush:0,box:{x:0,top:0,w:0,feet:0},busy:0,quiet:0}));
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
  const asleep=st.away>NAP_AFTER;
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
    // Changing the backing size clears the canvas, even behind a translucent dialog.
    if(nextPaint){measureBar();paint(performance.now(),true);}
  }
  // 12-16 the #myBar name tag (DOM, drawn over the canvas) hid the oven labels on short / wide screens: keep its
  // right and bottom edge in canvas units, measured only when the bar or the canvas changes size (never per frame)
  let barR=0,barB=0,satC=0,storyB=0;   // 12-17 satC: the phone status bar (safe area) in canvas units; the HTML header already sits below it
  function measureBar(){
    barR=barB=0;
    const el=document.getElementById("myBar"),r=canvas.getBoundingClientRect();
    if(r.width<2)return;
    const ban=document.querySelector("#village .v-banner");
    satC=ban?max(0,ban.getBoundingClientRect().top-r.top-14)*1000/r.width:0;
    const so=document.getElementById("storyOpen"),sb=so&&so.offsetParent?so.getBoundingClientRect():null;   // 12-17 My story button: toasts go under it
    storyB=sb&&sb.height>2?(sb.bottom-r.top)*1000/r.width:0;
    if(!el)return;
    const b=el.getBoundingClientRect();
    if(b.width<2)return;
    barR=(b.right-r.left)*1000/r.width;barB=(b.bottom-r.top)*1000/r.width;
  }
  // 12-15 대표님 "아파서 누워있고, 만져주면 웃고, 자고, 혼자 뛰어다니고 놀고": baby/junior pose art (mypup.js)
  const KIDPOSE={pet:"happy",flop:"happy",nip:"happy",sleep:"sleep",sick:"sick",run:"run",sneak:"run",play:"play"};
  const kidPose=(d,pose)=>{const p=KIDPOSE[pose];return kid&&p&&d.id===solo?kid.pose(p):null;};   // only my pup is drawn
  function set(d,pose,seconds){
    if(!d.p.poses[pose]&&!kidPose(d,pose))pose=pose==="sick"?"sleep":"idle";
    if(pose!==d.pose){d.prev=d.pose;d.pose=pose;d.fade=0;}
    d.hold=seconds||0;d.quiet=0;
  }
  // Keep the pup and the oven clear. The live status keeps its own progress
  // text, and a new quiz message automatically replaces this temporary line.
  const status=document.getElementById("vNote");
  function clearToast(){toast?.line.remove();toast=null;}
  function say(text,seconds=2.2){
    if(!status||!free())return;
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
  function drawDog(d,t){
    const reduced=motion.matches,k=depth(d),[fx,fy]=P(d.x,d.y);
    const kd=d.id===solo?kid:null,unit=(kd?kd.h:d.p.size)*bh*k;   // 12-15 my pup as a baby / junior (mypup.js)
    const one=(pose,alpha,cur)=>{
      if(canvas.inert&&pose==="sick")pose="idle";
      let [name,hh,right]=d.p.poses[pose]||d.p.poses.idle,img=pics[name];
      const ki=kd?.img;
      if(ki){img=ki;hh=1;right=false;
        // 12-16 a walking baby / junior uses its run picture instead of sliding along in the sitting one
        const pi=kidPose(d,cur&&pose==="idle"&&d.walk>0?"run":pose),base=kd.pose("happy");   // pose sheets share one scale: size by the sitting "happy" pose
        if(pi&&base){img=pi;hh=pi.height/base.height;right=true;}}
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
      c.save();c.globalAlpha=alpha*(1-.4*lift);c.translate(fx+w*.06,fy-2);c.scale(w*.48*(1-.22*lift),(h*.07+6)*(1-.22*lift));
      const g=c.createRadialGradient(0,0,0,0,0,1);
      g.addColorStop(0,"rgba(30,12,2,.62)");g.addColorStop(.45,"rgba(30,12,2,.3)");g.addColorStop(1,"rgba(30,12,2,0)");
      c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
      // 12-15 warm grade so studio-lit pup art sits in the firelit room (filter where supported)
      c.save();c.globalAlpha=alpha;c.translate(fx,fy+y);c.rotate(r);c.scale(sx*flip,sy);
      const dusty=!canvas.inert&&!night&&care?.dirty.includes(d.id);
      c.filter=night?"brightness(.72) saturate(.85)":dusty?"sepia(.55) saturate(.8) brightness(.76) contrast(1.05)":"sepia(.3) saturate(1.1) brightness(.86) contrast(1.05)";
      c.drawImage(img,-w/2,-h,w,h);
      c.filter="none";
      if(rk&&!ki&&d.id===solo)gear(c,d.id,rk,name,w,h);
      if(dusty&&ready(careImg.dust)){const s=w*.5;c.globalAlpha=alpha*.7;c.drawImage(careImg.dust,w*.12,-s*.75,s,s*careImg.dust.naturalHeight/careImg.dust.naturalWidth);}
      c.restore();
      if(!canvas.inert&&alpha>.5&&!night&&care?.sick===d.id&&ready(careImg.thermo)){const th=min(90,h*.45),bob=reduced?0:sin(t*3)*5;c.drawImage(careImg.thermo,fx+w*.22,fy-h-th*.6+bob,th*careImg.thermo.naturalWidth/careImg.thermo.naturalHeight,th);}
      if(alpha>.5&&wash&&wash.id===d.id&&ready(careImg.bubbles)){const u=wash.t/1.8,s=w*1.25*(1+.08*sin(t*6));c.save();c.globalAlpha=min(1,u*4,(1-u)*3);c.drawImage(careImg.bubbles,fx-s/2,fy-h*.95-(reduced?0:u*30),s,s*careImg.bubbles.naturalHeight/careImg.bubbles.naturalWidth);c.restore();}
    };
    if(d.prev&&d.fade<1)one(d.prev,1-d.fade,false);
    one(d.pose,d.fade,true);
  }
  function drawBall(x,y,rad,turn,value){
    const idx=(hasGold()?8:0)+(Math.floor(turn)%8+8)%8;
    c.drawImage(toy,224*(idx%4),224*Math.floor(idx/4),224,224,x-rad,y-rad,rad*2,rad*2);
    if(value!=null){
      c.save();c.fillStyle="#fff4e0";c.beginPath();c.arc(x,y,rad*.656,0,2*PI);c.fill();
      c.font="400 "+rad*.963+"px PlayNunito, PlayRound, 'Lilita One',sans-serif";c.fillStyle="#472149";c.textAlign="center";c.textBaseline="middle";
      c.fillText(value,x,y+rad*.053,rad*1.151);c.restore();
    }
  }
  function pill(x,y,text,size,fill,stroke="#fff8dd"){
    c.save();c.font="400 "+size+"px PlayNunito, PlayRound, 'Lilita One',Fredoka,sans-serif";c.textBaseline="middle";
    const w=c.measureText(text).width+size*1.1,h=size*1.5;
    c.fillStyle=fill;c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,h/2);c.fill();
    c.lineWidth=3;c.strokeStyle=stroke;c.stroke();
    c.fillStyle="#fff8dd";c.textAlign="center";c.fillText(text,x,y+size*.05);c.restore();
    return w;
  }
  // A dog biscuit drawn in code (no emoji fonts).
  const boneImg=new Image();boneImg.src="village/bone.webp";
  const pawImg=new Image();pawImg.src="village/paw.webp";   // 12-15 bone, paw and care art from Flow (Nano Banana 3)
  const careImg={};for(const n of ["poop","water_empty","water_full","soap","med","bubbles","dust","thermo"]){const im=new Image();im.src="village/care_"+n+".webp";careImg[n]=im;}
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
  function drawPizza(x,y,r,rot=0,rc=st.recipe||""){
    c.save();c.translate(x,y);c.rotate(rot);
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
    if(y>H-745)return {x:805,yTop:H-390,y:H-312};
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
    if(night)return;
    // slice counter under the oven: two slice icons (one per slice needed for a pizza) + extra count
    const {x,yTop,y}=ovenTag(o);
    c.save();c.fillStyle="rgba(60,35,20,.72)";c.beginPath();c.roundRect(x-92,y-34,184,68,34);c.fill();c.lineWidth=3;c.strokeStyle=ready?"#ffd66b":"#fff8dd";c.stroke();c.restore();
    sliceIcon(x-52,y,44,slices>=1);sliceIcon(x-4,y,44,slices>=2);
    c.save();c.font="400 34px PlayNunito, PlayRound, 'Lilita One',Fredoka,sans-serif";c.fillStyle="#fff8dd";c.textBaseline="middle";c.fillText(slices+"/2",x+28,y+2);c.restore();
    { // Gemini review: show at the oven which recipe bakes next (chosen in the Closet), so kids link the two
      const ic={pepperoni:"🍕",mushroom:"🍄",pineapple:"🍍",golden:"👑"}[nextRecipe];   // 12-16 read in refresh(), not per frame
      if(ic){c.save();c.fillStyle="rgba(60,35,20,.72)";c.beginPath();c.arc(x+122,y,32,0,2*PI);c.fill();c.lineWidth=3;c.strokeStyle="#ffd66b";c.stroke();c.font="36px PlayNunito, PlayRound, sans-serif";c.textAlign="center";c.textBaseline="middle";c.fillText(ic,x+122,y+2);c.restore();}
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
  const plate=()=>({x:P(.41,.875)[0],y:P(.41,.875)[1],r:58});   // 12-15 moved left to make room for the water bowl
  const waterAt=()=>{const [x,y]=P(.6,.885);return {x,y,r:50};};
  const TOOLS=["water","soap","med"],ITEM={water:"water",soap:"soap",med:"medicine"},CAP_ITEM={water:"Water",soap:"Soap",med:"Medicine"};
  const toolAt=i=>({x:78,y:H*.64+i*118,r:50});   // 12-15 below the corner cushion, on the floor it left free
  function drawCare(t){ // poop on the floor + the water bowl (under the pups)
    if(!care)return;
    for(const p of care.poops){if(!ready(careImg.poop))break;const [x,y]=P(p.u,p.v),h=64,w=h*careImg.poop.naturalWidth/careImg.poop.naturalHeight;
      c.save();c.globalAlpha=.35;c.fillStyle="#1e0c02";c.beginPath();c.ellipse(x,y,w*.5,10,0,0,2*PI);c.fill();c.restore();
      c.drawImage(careImg.poop,x-w/2,y-h+6,w,h);}
    if(night)return;
    const wa=waterAt(),im=care.thirsty?careImg.water_empty:careImg.water_full;
    if(ready(im)){const pulse=care.thirsty&&care.items.water>0&&!motion.matches?1+.05*sin(t*4):1,w=wa.r*2.6*pulse,h=w*im.naturalHeight/im.naturalWidth;
      const sh=c.createRadialGradient(0,0,0,0,0,1);sh.addColorStop(0,"rgba(30,12,2,.5)");sh.addColorStop(1,"rgba(30,12,2,0)");
      c.save();c.translate(wa.x+6,wa.y+wa.r*.45);c.scale(wa.r*1.4,wa.r*.45);c.fillStyle=sh;c.fillRect(-1,-1,2,2);c.restore();
      c.drawImage(im,wa.x-w/2,wa.y-h*.62,w,h);}
  }
  function drawTools(t){ // left column: water / soap / medicine with counts, and how many sums to the next item
    if(!care||night)return;
    const want={water:care.thirsty,soap:care.dirty.includes(solo),med:care.sick===solo};
    TOOLS.forEach((k,i)=>{const b=toolAt(i),n=care.items[k]|0,im=k==="water"?careImg.water_full:careImg[k],glow=want[k]&&n>0&&!motion.matches?.5+.5*sin(t*5):0;
      c.save();c.fillStyle="rgba(60,35,20,.74)";c.beginPath();c.arc(b.x,b.y,b.r,0,2*PI);c.fill();
      c.lineWidth=4;c.strokeStyle=want[k]?(n>0?"rgba(255,214,107,"+(.55+.45*glow)+")":"#ff8a7a"):"#fff8dd";c.stroke();
      if(ready(im)){const s=b.r*1.45,h=s*im.naturalHeight/im.naturalWidth;c.globalAlpha=n>0?1:.45;c.drawImage(im,b.x-s/2,b.y-h/2,s,h);}
      c.restore();
      // 12-19 대표님 "아이템개수는 보여줘야지": item name and count beside the icon (was a small number badge)
      c.save();c.font="400 30px PlayNunito, PlayRound, 'Lilita One',Fredoka,sans-serif";const lab=window.ZKo?.(CAP_ITEM[k]+" "+n+"/2")??CAP_ITEM[k]+" "+n+"/2",lw=c.measureText(lab).width;c.restore();
      pill(b.x+b.r+12+(lw+28)/2,b.y,lab,30,n>0?"rgba(46,150,90,.92)":"rgba(138,106,85,.92)");});
    const b=toolAt(3);
    const nx=TOOLS.every(k=>(care.items[k]|0)>=2)?"Shelf full":"Next item: "+care.credit+"/"+(window.ZCare.PER_ITEM)+" sums";   // 12-17 with every shelf full the count sat at 9/10 for ever
    // 12-19 the longer "Next item" text ran off the left edge: keep the whole pill on screen
    c.save();c.font="400 24px PlayNunito, PlayRound, 'Lilita One',Fredoka,sans-serif";const nw=c.measureText(window.ZKo?.(nx)??nx).width+24*1.1;c.restore();
    pill(Math.max(b.x+30,12+nw/2),b.y-22,nx,24,"rgba(46,150,90,.9)");
  }
  let buyAsk=null;   // 12-19 an empty shelf offers the needed item for Z.BUY bones: tap the same tool again within 5 s
  function useTool(kind){
    const Z=window.ZCare;if(!Z||!care)return;
    const buy=buyAsk&&buyAsk.kind===kind&&time-buyAsk.t<5;buyAsk=null;
    let id=-1;
    if(kind==="soap"){id=care.dirty.includes(solo)?solo:-1;if(id<0){say(PUPS[solo].name+" is clean!",1.8);return;}}
    if(kind==="med"){id=care.sick===solo?solo:-1;if(id<0){
      if(care.sick>=0)say(sickHelp(),4);   // 12-16 another of my pups is the sick one: say where the medicine goes
      else say(PUPS[solo].name+" is not sick. Yay!",1.8);return;}}
    const r=Z.use(kind,id,buy);
    if(r==="no-need"){say("The water bowl is full.",1.8);return;}
    if(r==="poor"){say("Not enough bones. Solve sums to earn more!",2.4);return;}
    if(r==="none"&&Z.BUY&&Z.bones()>=Z.BUY){buyAsk={kind,t:time};say("No "+ITEM[kind]+" left. Tap again to buy one for "+Z.BUY+" bones!",4);return;}
    if(r==="none"){
      // 12-16 the next math gift is the item the room needs most (medicine before water), so say what really comes and when
      const w=Z.wait?.(kind),left=w?w.sums:Z.PER_ITEM-care.credit,cap=s=>s[0].toUpperCase()+s.slice(1);
      // 12-19 대표님 "어떻게 구하는지 설명을 적어줘야지": say where items come from (any game) and the bone price
      const how=w&&w.first!==kind?cap(ITEM[w.first])+" comes first. "+cap(ITEM[kind])+" in "+left+" sums!":"Solve "+left+" more sum"+(left>1?"s":"")+" to get "+ITEM[kind]+"!";
      say("No "+ITEM[kind]+" yet. "+how+" Play any game below. Or save "+Z.BUY+" bones to buy one.",6);return;}
    care=Z.state();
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
    if(!care||night||toast||!free())return;
    if(care.gifts?.length){
      const n={};for(const k of window.ZCare.takeGifts())n[k]=(n[k]|0)+1;
      const parts=TOOLS.filter(k=>n[k]).map(k=>"+"+n[k]+" "+ITEM[k]);
      if(parts.length)say("Math gift: "+parts.join(", ")+"!",3);
      return;
    }
    if(!sickTold&&care.sick>=0&&care.sick!==solo){sickTold=true;say(sickHelp(),4);}
  }
  function scoop(i){
    const p=care.poops[i];if(!window.ZCare.scoop(i))return;
    care=window.ZCare.state();const [x,y]=P(p.u,p.v);burst(x,y-30,"s",3);say("Clean!",1);
  }
  const onTool=(x,y)=>care&&!night?TOOLS.find((k,i)=>{const b=toolAt(i);return hypot(x-b.x,y-b.y)<b.r+10;}):null;
  const onPoop=(x,y)=>care?care.poops.findIndex(p=>{const [px,py]=P(p.u,p.v);return hypot(x-px,y-(py-28))<52;}):-1;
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
  // Today's goals: a small column at the top right, under the header buttons.
  function drawGoals(){
    const items=[["Say hi",st.greet.length>=1],["Treat",st.fed],["Pizza",st.pizza]];
    const y0=max(230,H*.11)+satC;
    items.forEach(([s,done],i)=>{
      c.save();c.font="400 30px PlayNunito, PlayRound, 'Lilita One',Fredoka,sans-serif";const w=c.measureText("✓ "+s).width+34;c.restore();
      pill(970-w/2,y0+i*58,(done?"✓ ":"○ ")+s,30,done?"rgba(46,150,90,.92)":"rgba(60,35,20,.66)");
    });
    if(cheer>=0){ // who cheers in the next game
      const s=PUPS[cheer].name+" cheers: "+CHEER_GAME[cheer];
      c.save();c.font="400 26px PlayNunito, PlayRound, 'Lilita One',Fredoka,sans-serif";const w=c.measureText(s).width+30;c.restore();
      pill(970-w/2,y0+3*58+4,s,26,"rgba(90,45,130,.9)","#ffd66b");
    }
  }
  function draw(t){
    const s=max(1000/bg.width,H/bg.height);bw=bg.width*s;bh=bg.height*s;bx=(1000-bw)/2;by=H-bh;
    if(bx!==homeBx){homeBx=bx;if(dogs.every(d=>!d.busy&&!d.walk))layout(true);}
    c.drawImage(bg,bx,by,bw,bh);
    if(night){c.fillStyle="rgba(10,15,45,"+min(.42,closing*.3)+")";c.fillRect(0,0,1000,H);}
    drawNeon(t);
    // Care controls cannot be used while choosing an answer. Their state lives on.
    const play=!canvas.inert;
    if(play){drawOven(t);drawCare(t);}
    drawDog(dogs[solo],t);
    if(play)drawWaitingPizza(t);
    if(ball){
      const f=front(),u=clamp(ball.age/.7,0,1),x=mix(ball.x0,f.box.x,u),y=mix(ball.y0,f.box.feet-20,u)-H*.22*4*u*(1-u);
      drawBall(x,y,mix(58,36,u),ball.age*14,ball.n);
    }
    if(play&&!night)drawPlate(t);
    if(play)drawTools(t);
    if(treat)biscuit(treat.x,treat.y,70,sin(time*8)*.15);
    if(pizza)drawPizza(pizza.x,pizza.y,66,sin(time*6)*.1);
    c.save();c.textAlign="center";
    for(const p of hearts){
      const u=p.t/.9;c.globalAlpha=min(1,(1-u)*3);
      const px=p.x+(motion.matches?0:p.v*u),py=p.y+(motion.matches?0:p.vy*u);
      if(p.ch==="s"&&pawImg.naturalWidth){const s=54*(1-u*.3),hh=s*pawImg.naturalHeight/pawImg.naturalWidth;c.drawImage(pawImg,px-s/2,py-hh*.75,s,hh);continue;}   // 12-15 tap mark = Flow paw, not yellow ✦
      c.font="bold "+(p.ch==="z"?54:60)+"px PlayNunito, PlayRound, sans-serif";
      const ch=p.ch==="z"?"z":"Ang!";
      c.fillStyle=p.ch==="h"?"#fb4771":p.ch==="z"?"#7fb3ff":p.ch==="a"?"#ff7a2f":"#ffdb30";c.strokeStyle="#fffae5";c.lineWidth=7;
      if(p.ch!=="z"&&p.ch!=="a")mark(p.ch==="h",px,py-21,50);else{c.strokeText(ch,px,py);c.fillText(ch,px,py);}
    }
    c.restore();
    if(play)drawGoals();
    if(hint&&!toast)pill(500,toastLow()?barB+46:max(H*.3+satC,storyB+44),hint,34,"rgba(60,35,20,.7)");   // 12-19 was H*.16: hidden under the name card on tall phones
    if(night&&receipt>0&&closing>5.2){ // today's math receipt under the CLOSED sign
      c.save();c.globalAlpha=min(1,(closing-5.2)*2);pill(500,H*.3,"Today: "+receipt+" math problems!",40,"rgba(46,150,90,.94)");c.restore();
    }
  }
  // ---- goals ----
  function greet(id){
    if(st.greet.includes(id))return;
    st.greet.push(id);
    if(st.greet.length===1){bones(GOAL_BONES);say("Hi, "+PUPS[id].name+"! +"+GOAL_BONES+" bones");}
    check();
  }
  function goal(k,text){if(st[k])return;st[k]=true;bones(GOAL_BONES);say(text+" +"+GOAL_BONES+" bones");check();}
  function check(){
    save(st);
    if(!st.bonus&&st.greet.length>=1&&st.fed&&st.pizza){
      st.bonus=true;save(st);bones(BONUS_BONES);
      setTimeout(()=>{if(stopped)return;say("All done today! +"+BONUS_BONES+" bones",2.6);
        {const d=front();burst(d.box.x,d.box.top+30,"h",6);d.hop=.001;voice(d.id,"bark");}
        setTimeout(tryClose,3200);},900);
    }
  }
  // Don't close mid-quiz: wait until no number ball was tossed for 12 s.
  function tryClose(){if(stopped||night)return;if(performance.now()-lastToss<12000){setTimeout(tryClose,3000);return;}closeShop();}
  function closeShop(){
    if(stopped||night)return;
    night=true;closing=0;ball=null;treat=null;pizza=null;receipt=mathToday();
    // Three small pups curl up on the cushion; big Dough lies on the floor right beside it, keeping watch.
    const spots=[[-.11,-.02],[.38,-.04],[-.01,.045],[.1,-.035]];
    // 12-15 대표님 "방석은 저기 구석으로": the cushion sits in the back-left corner now, my one pup curls up in the middle of it
    dogs.forEach((d,i)=>{const o=solo>=0?[.01,-.012]:spots[i];d.tx=CUSHION[0]+o[0];d.ty=CUSHION[1]+o[1];d.walk=1;d.scale=d.id===1?.78:.85;set(d,"sleep");});
    voice(1,"yawn",{volume:.6});
    setTimeout(()=>{if(night&&!stopped)say("See you tomorrow!",3.5);},1400);
  }
  function wakeAll(){
    night=false;hint=null;closing=0;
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
    const d=front();greet(d.id);lastTouch=time;
    const go=()=>{set(d,"eat",3.2);voice(d.id,d.id===1?"chew":"soft",{gap:1,volume:.8});burst(d.box.x,d.box.top+40,"s",4);
      if(d.id===2)d.hop=.001;goal("fed","Yum!");};
    if(d.id===1){d.tilt=.06;setTimeout(()=>{if(!stopped)go();},500);}else go();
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
    if(slices<2){say(slices?"One more slice! Play a game.":"Play a game to get pizza slices!",2.2);return;}
    slices-=2;try{localStorage.setItem(SLICES,String(slices));}catch{}
    {let rc="";try{rc=localStorage.getItem("zizzan:recipe")||"";const own=JSON.parse(localStorage.getItem("zizzan:recipes")||"[]");if(!Array.isArray(own)||!own.includes(rc))rc="";}catch{rc="";}st.recipe=rc;}
    st.out=true;save(st);   // 12-14 Gemini review: save the pizza with the slices, so leaving during the 1.6 s bake loses nothing
    baking=1.6;voice(1,"yip",{volume:.5});
    dogs.forEach(d=>{if(d.pose!=="sleep"&&d.id!==focus){d.face=d.x<OVEN[0]?1:-1;}});
  }
  function feedPizza(){
    const d=front();greet(d.id);
    st.out=false;pizzaPop=0;save(st);
    set(d,"eat",3.4);d.hop=.001;burst(d.box.x,d.box.top+40,"h",6);voice(d.id,d.id===1?"chew":"bark",{gap:.3,volume:.8});
    const rc=st.recipe||"",buff={pup:d.id,day:today(),r:rc,left:rc==="pineapple"?2:1};
    if(rc==="golden"){const o=[0,1,2,3].filter(i=>i!==d.id);buff.also=o[Math.floor(Math.random()*o.length)];}
    else{ // Gemini review: a cheer not used yet (say the second Pineapple game) is kept as the second cheer, not lost
      try{const old=JSON.parse(localStorage.getItem(BUFF)||"null");if(old&&old.pup>=0&&old.pup<4&&old.pup!==d.id)buff.also=old.pup;}catch{}
    }
    cheer=d.id;try{localStorage.setItem(BUFF,JSON.stringify(buff));}catch{}
    if(!st.pizza){st.pizza=true;bones(GOAL_BONES);}
    say(rc==="golden"?d.p.name+" and "+PUPS[buff.also].name+" will cheer!":rc==="pineapple"?d.p.name+" will cheer for 2 games!":rc==="mushroom"?d.p.name+" is super strong now!":d.p.name+" will cheer in "+CHEER_GAME[d.id]+"!",3);
    check();
  }
  // ---- 12-15 my pup lives on its own: wanders, zooms, plays, naps when left alone (tap wakes it) ----
  let lastTouch=0;
  function roam(){
    const d=dogs[solo];
    if(!d||d.pose!=="idle"||d.hold>0||d.walk>0||ball||treat||pizza||stroke||wash||baking||care?.sick===d.id)return;
    if(time-lastTouch>35&&random()<.5){d.tx=CUSHION[0]+.01;d.ty=CUSHION[1]-.012;d.walk=1;d.napGo=1;return;}   // nobody around: walk to the cushion and nap (tap to wake)
    const r=random(),edge=max(0,-bx/bw)+.2,spot=()=>[mix(max(.26,edge),min(.74,1-edge),random()),mix(.7,.84,random())];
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
  function paint(now,resized=false){
    // Keep physics, catches, care and cooking on the normal clock. Quiz mode also uses
    // canvas.inert, so it must not be mistaken for a covering dialog.
    const obscured=!!(document.hidden||(panel&&!panel.hidden)||document.getElementById("pupStory")?.open||
      document.getElementById("zTrain")?.open||document.getElementById("adventurePages")?.open);
    if(!resized&&obscured===covered&&(obscured||(motion.matches&&!urgent&&now<nextPaint)))return;
    covered=obscured;urgent=false;nextPaint=now+1000/12;
    draw(motion.matches?0:time);
  }
  function tick(now){
    if(stopped)return;
    const dt=last?min(.085,(now-last)/1000):0;last=now;time+=dt;
    if(night)closing+=dt;
    if(baking>0&&(baking-=dt)<=0){baking=0;pizzaPop=.001;burst(pizzaAt().x,pizzaAt().y-40,"s",6);say("Pizza! Give it to a pup.",2.2);}
    if(pizzaPop>0&&pizzaPop<1)pizzaPop=min(1,pizzaPop+dt*2.5);
    if(((time*2)|0)!==(((time-dt)*2)|0))slices=num(SLICES); // games and Number Fetch add slices
    if(toast&&(toast.t+=dt)>toast.life)clearToast();
    if(((time*.5)|0)!==(((time-dt)*.5)|0)){refresh();if(window.ZCare){care=window.ZCare.state();announce();}}   // 12-15 sums -> care items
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
    const d=dogs[solo];if(night||asleepNow())wakeAll();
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
  const onOven=(x,y)=>{const o=oven();return abs(x-o.x)<o.r*1.1&&y>o.y-o.r*1.2&&y<o.y+o.r*1.35;};
  // the oven labels as drawn (they slide down on short screens): the slice counter, and the "Tap to bake!" pill only while it shows
  const onOvenTag=(x,y)=>{
    if(night)return false;
    const g=ovenTag(oven());
    if(abs(x-g.x)<96&&abs(y-g.y)<38)return true;
    return slices>=2&&!pizzaPop&&!baking&&abs(x-g.x)<128&&abs(y-g.yTop)<32;
  };
  const onPizza=(x,y)=>{const p=pizzaAt();return hypot(x-p.x,y-p.y)<p.r+36;};
  const onBoxes=(x,y)=>{const [u0,v0]=P(BOXES[0],BOXES[1]),[u1,v1]=P(BOXES[2],BOXES[3]);return x>u0&&x<u1&&y>v0&&y<v1;};
  if(village)on(village,"click",()=>{urgent=true;},{capture:true});
  on(canvas,"pointerdown",e=>{
    urgent=true;
    lastTouch=time;
    if(!e.isPrimary||!free())return;
    const {x,y}=point(e);
    if(night||asleepNow())return;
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
    if(d&&d.id===focus&&!onOvenTag(x,y)){try{canvas.setPointerCapture(e.pointerId);}catch{}stroke={id:e.pointerId,x,y,sx:x,sy:y,t:performance.now(),far:0,lvl:0};}
  });
  on(canvas,"pointermove",e=>{
    if(treat||pizza||stroke)urgent=true;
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
    if(night||asleepNow()){wakeAll();return;}
    {const k=onTool(x,y);if(k){useTool(k);return;}const pi=onPoop(x,y);if(pi>=0){scoop(pi);return;}if(!night&&onWater(x,y)){useTool("water");return;}}
    if(onOvenTag(x,y)){tapOven();return;}   // a visible oven label wins over the pup standing under it
    const d=hit(x,y);
    if(d&&d.id!==focus){bringForward(d.id);return;}
    if(onOven(x,y)){tapOven();return;}
    if(pizzaPop>=1&&onPizza(x,y))return;
    if(onBoxes(x,y)){boxes();return;}
    if(onPlate(x,y))return;
    if(!d)throwToy(x);
  }
  for(const n of ["pointerup","pointercancel"])on(canvas,n,end);
  on(canvas,"lostpointercapture",()=>{stroke=null;pizza=null;if(treat){treat=null;front().scale=1;}});
  on(canvas,"keydown",e=>{if(e.key===" "||e.key==="Enter"){e.preventDefault();throwToy();}});
  const observer=new ResizeObserver(resize);observer.observe(canvas);
  const barWatch=new ResizeObserver(measureBar);barWatch.observe(canvas);for(const id of ["myBar","storyOpen"]){const el=document.getElementById(id);if(el)barWatch.observe(el);}
  resize();measureBar();tick(performance.now());
  save(st);
  return {
    pet(){if(!free())return;if(night||asleepNow()){wakeAll();return;}rub();},
    throwToy:()=>throwToy(),
    refresh:()=>refresh(),   // village.js: a sum was solved, my pup may have grown
    settle(){clearToast();ball=null;stroke=null;treat=null;pizza=null;hearts.length=0;for(const d of dogs){endTrick(d);if(d.pose!=="sleep")set(d,"idle");}},
    trick,train(on){training=!!on;},say:(text,seconds)=>say(text,seconds),   // 12-16 pup tricks
    think(){const d=front();set(d,"idle",1.4);d.tilt=.08;},
    // 12-14 Pup's Daily Wish (village.js): the wishing pup speaks up, and cheers big when the wish is done.
    ask(id,text){const d=dogs.find(x=>x.id===id);if(!d||night)return;if(d.pose==="sleep")set(d,"idle");d.hop=.001;voice(id,"bark",{gap:.3,volume:.7});say(text,4.2);},
    cheer(id,text){const d=dogs.find(x=>x.id===id);if(!d)return;if(night||asleepNow())wakeAll();set(d,"pet",2.6);d.hop=.001;
      if(training)window.ZGrowth?.care?.(id,"trick");   // village.js cheers during training only when a whole trick was taught
      // victory trick (Champion and up): Olive and Cheddar turn on the spot, Dough and Roni jump
      if(rk>=4&&d.id===solo&&!motion.matches)setTimeout(()=>{if(stopped||night||d.trick)return;set(d,"idle",1.4);d.trick={m:VICTORY[d.id],t:0,face:d.face};d.hop=.001;},1500);
      burst(d.box.x,d.box.top+30,"h",12);setTimeout(()=>{if(!stopped){d.hop=.001;burst(d.box.x,d.box.top+30,"h",8);}},700);voice(id,"bark",{gap:.2});say(text,3.4);},
    toss(x,y,n){lastToss=performance.now();if(ball)return;if(night||asleepNow())wakeAll();ball={age:0,x0:x,y0:H*.9,n};alertTo(front(),x);},
    stop(){clearToast();finishDash();stopped=true;save(st);input.abort();observer.disconnect();barWatch.disconnect();cancelAnimationFrame(raf);},
    state:()=>({focus,night,slices,cheer,pizzaOut:!!st.out,receipt,goals:{greet:st.greet.slice(),fed:st.fed,pizza:st.pizza,bonus:st.bonus},
      dogs:dogs.map(d=>({id:d.id,pose:d.pose,x:+d.x.toFixed(3),y:+d.y.toFixed(3),box:d.box}))}),
    _debug:{bringForward,rub,eat,boxes,closeShop,incident,roam,wakeAll,tapOven,feedPizza}
  };
}
window.PupLounge={load,start,anchor:ANCHOR};
})();
