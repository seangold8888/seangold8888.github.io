// Dough's Yard: a painted stage for Dough (pack id 1). Same contract as OliveCove: load() then start(canvas,art,sound,hasGold,free).
// 12-14 Tamagotchi-style care: three needs (Food, Fun, Sleep) that drop slowly in real time, even while the app is closed,
//   and three care buttons drawn on the canvas (bowl = feed, heart = pet, moon = nap). Kid-friendly: needs never go below 10,
//   nothing dies or runs away; a low need only makes Dough ask for it (thought bubble + whine).
// Touch ideas borrowed from our older jelly toy: tap vs. rub, blush that warms with strokes, bond counter with small gifts.
// Sounds: real dog recordings (CC0, Freesound) in village/dough_*.mp3, played only if the file exists and app sound is on.
(() => {
"use strict";
const {sin,min,max,abs,PI,hypot}=Math;
const clamp=(n,a,b)=>min(b,max(a,n)),mix=(a,b,t)=>a+(b-a)*t;
const POSES=["wag","eat","play","pet","sleep"];
const SHADE={wag:[.2,.2],eat:[.02,.06],play:[.02,.02],pet:[.18,.16],sleep:[.05,.03]};
const CHEEK={wag:[[.70,.255],[.885,.245],.045],eat:[[.11,.665],[.25,.665],.035],play:[[.615,.5],[.80,.49],.034],
  pet:[[.10,.27],[.33,.26],.06],sleep:[[.10,.62],[.27,.60],.032]};
const STORE="zizzan:yard:dough",BANK="tp_coin_app";
const GIFTS=[10,25,50,100],GIFT_BONES=5;
// Need loss per real minute (awake). Asleep, Sleep refills instead. Floor 10 so a long break never feels like a punishment.
const RATE={food:.11,fun:.14,rest:.09},REST_GAIN=.6,FLOOR=10;
const NEEDS=[["food","#f08a24"],["fun","#ef4f7f"],["rest","#5f86e8"]];
const SOUNDS=["bark","yip","yawn","whine","pant","chew","sneeze"];
let assets;
function load(){
  if(!assets){
    assets=Promise.all(["dough_yard",...POSES.map(p=>"dough_"+p),"toy"].map(async name=>{
      const image=new Image();
      image.src="village/"+name+(name==="toy"?".png":".webp");
      await image.decode();
      return image;
    })).then(([bg,...rest])=>{
      const toy=rest.pop(),pics={};
      POSES.forEach((p,i)=>pics[p]=rest[i]);
      return {bg,pics,toy};
    }).catch(e=>{assets=null;throw e;});
  }
  return assets;
}
function read(){
  let v={};try{v=JSON.parse(localStorage.getItem(STORE))||{};}catch{}
  const s={bond:max(0,v.bond|0),gifts:Array.isArray(v.gifts)?v.gifts:[],
    food:Number.isFinite(v.food)?v.food:80,fun:Number.isFinite(v.fun)?v.fun:80,rest:Number.isFinite(v.rest)?v.rest:80,
    asleep:!!v.asleep,at:Number.isFinite(v.at)?v.at:Date.now()};
  // Catch up on the time the app was closed (capped at two days).
  const minutes=clamp((Date.now()-s.at)/60000,0,2880);
  s.food=max(FLOOR,s.food-RATE.food*minutes);s.fun=max(FLOOR,s.fun-RATE.fun*minutes);
  s.rest=s.asleep?min(100,s.rest+REST_GAIN*minutes):max(FLOOR,s.rest-RATE.rest*minutes);
  if(s.asleep&&s.rest>=100)s.asleep=false;
  s.at=Date.now();return s;
}
function save(s){s.at=Date.now();try{localStorage.setItem(STORE,JSON.stringify(s));}catch{}}
function barks(){
  const on=()=>{try{return localStorage.getItem("zizzan:sound")!=="0";}catch{return true;}};
  const files={},last={};
  for(const n of SOUNDS){const a=new Audio();a.preload="auto";a.src="village/dough_"+n+".mp3";a.onerror=()=>{files[n]=null;};files[n]=a;}
  return function play(name,{gap=0,volume=.8}={}){
    const a=files[name],now=performance.now();
    if(!a||!on()||now-(last[name]||0)<gap*1000)return;
    last[name]=now;
    try{const c=a.cloneNode();c.volume=volume;c.play().catch(()=>{});}catch{}
  };
}
function start(canvas,{bg,pics,toy},sound,hasGold,free){
  const c=canvas.getContext("2d",{alpha:false});
  const motion=matchMedia("(prefers-reduced-motion: reduce)");
  const input=new AbortController(),on=(o,n,f,opt)=>o.addEventListener(n,f,{signal:input.signal,...opt});
  const sfx=barks(),st=read();
  let H=1500,raf,stopped=false,last=0,time=0,saveAt=0,askAt=6,ask=null;
  let pose=st.asleep?"sleep":"wag",prev=null,fade=1,hold=0,quiet=0,tilt=0,napping=st.asleep;
  let ball=null,stroke=null,strokeLevel=0,blush=0,poke=0,hop=0,toast=null;
  const hearts=[],dog={x:570,feet:0,top:0,w:0,h:0},buttons=[];
  function resize(){
    const w=max(1,canvas.clientWidth),h=max(1,canvas.clientHeight);
    if(w<2||h<2)return;
    const scale=min(2.4,devicePixelRatio||1.5,1440/h,1140/w);
    canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
    c.setTransform(canvas.width/1000,0,0,canvas.width/1000,0,0);
    c.imageSmoothingQuality="high";
    H=1000*canvas.height/canvas.width;
  }
  function set(p,seconds){
    if(p!==pose){prev=pose;pose=p;fade=0;}
    hold=seconds||0;quiet=0;
  }
  const add=(k,n)=>{st[k]=clamp(st[k]+n,FLOOR,100);};
  function say(text,seconds=2.2){toast={t:0,text,life:seconds};}
  function burst(x,y,ch,n){
    if(hearts.length>30)hearts.splice(0,10);
    for(let i=0;i<(motion.matches?1:n);i++)hearts.push({x:x+(motion.matches?0:(i-(n-1)/2)*34),y,ch,t:0,v:(i-(n-1)/2)*40,vy:-170-60*sin(i*7.1)});
  }
  function box(p){
    const img=pics[p],bw=820,bh=min(H*.56,720),s=min(bw/img.width,bh/img.height);
    return {w:img.width*s,h:img.height*s};
  }
  function drawPose(p,alpha,t){
    const img=pics[p],{w,h}=box(p),reduced=motion.matches;
    let y=0,r=tilt,sx=1,sy=1;
    if(!reduced){
      if(p==="wag"){r+=sin(t*7)*.02;sy=1+sin(t*2.4)*.012;y=-abs(sin(t*3.8))*6;}
      else if(p==="eat"){y=max(0,sin(t*5.5))*5;r+=sin(t*5.5)*.01;}
      else if(p==="play"){y=-abs(sin(t*3))*24;sy=1+sin(t*6)*.02;sx=2-sy;}
      else if(p==="pet"){sy=1+sin(t*1.7)*.015;r+=sin(t*1.1)*.018;}
      else if(p==="sleep"){sy=1+sin(t*.9)*.022;sx=1-sin(t*.9)*.008;}
      const k=poke>0?sin(min(1,poke/.32)*PI):0;sy*=1-.07*k;sx*=1+.045*k;
      y-=hop>0?sin(min(1,hop/.45)*PI)*40:0;
    }
    const [l,rr]=SHADE[p],x=dog.x,feet=dog.feet;
    if(alpha>.5){dog.top=feet-h+y;dog.w=w;dog.h=h;}
    c.save();c.globalAlpha=alpha;
    const sw=w*(1-l-rr),scx=x-w/2+w*l+sw/2;
    c.translate(scx,feet-H*.004);c.scale(sw/2,H*.022);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,"rgba(25,35,15,.5)");g.addColorStop(.6,"rgba(25,35,15,.22)");g.addColorStop(1,"rgba(25,35,15,0)");
    c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
    c.save();c.globalAlpha=alpha;c.translate(x,feet+y);c.rotate(r);c.scale(sx,sy);
    c.drawImage(img,-w/2,-h,w,h);
    if(blush>.02){
      const [a,b,rad]=CHEEK[p],R=rad*w*(1+.25*blush);
      for(const [cx,cy] of [a,b]){
        const px=-w/2+cx*w,py=-h+cy*h,gr=c.createRadialGradient(px,py,0,px,py,R);
        gr.addColorStop(0,"rgba(255,105,140,"+(.5*blush)+")");gr.addColorStop(1,"rgba(255,105,140,0)");
        c.fillStyle=gr;c.fillRect(px-R,py-R,R*2,R*2);
      }
    }
    c.restore();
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
  function pill(x,y,text,size,fill){
    c.save();c.font="400 "+size+"px PlayNunito, PlayRound, 'Lilita One',Fredoka,sans-serif";c.textBaseline="middle";
    const w=c.measureText(text).width+size*1.1,h=size*1.5;
    c.fillStyle=fill;c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,h/2);c.fill();
    c.lineWidth=3;c.strokeStyle="#fff8dd";c.stroke();
    c.fillStyle="#fff8dd";c.textAlign="center";c.fillText(text,x,y+size*.05);c.restore();
  }
  // 12-18 hearts and sparkles are drawn as shapes, so they look the same on every phone and need no symbol font
  function mark(heart,x,y,s){   // x,y = centre, s = size; uses the current fill, stroke and line width
   c.beginPath();
   if(heart){c.moveTo(x,y+s*.62);c.bezierCurveTo(x-s*.95,y-s*.02,x-s*.48,y-s*.8,x,y-s*.28);c.bezierCurveTo(x+s*.48,y-s*.8,x+s*.95,y-s*.02,x,y+s*.62);}
   else{const r=s*.46,q=s*.08;c.moveTo(x,y-r);c.quadraticCurveTo(x+q,y-q,x+r,y);c.quadraticCurveTo(x+q,y+q,x,y+r);c.quadraticCurveTo(x-q,y+q,x-r,y);c.quadraticCurveTo(x-q,y-q,x,y-r);}
   c.closePath();c.stroke();c.fill();
  }
  // Simple vector icons so nothing depends on emoji fonts.
  function icon(kind,x,y,s){
    c.save();c.translate(x,y);c.fillStyle="#fff8dd";c.strokeStyle="#fff8dd";c.lineWidth=s*.12;c.lineCap="round";
    if(kind==="food"){ // bowl with kibble
      c.beginPath();c.moveTo(-s*.62,-s*.05);c.lineTo(s*.62,-s*.05);c.lineTo(s*.42,s*.42);c.lineTo(-s*.42,s*.42);c.closePath();c.fill();
      for(const [a,b] of [[-.3,-.22],[0,-.3],[.3,-.22],[-.15,-.42],[.15,-.42]]){c.beginPath();c.arc(a*s,b*s,s*.13,0,2*PI);c.fill();}
    }else if(kind==="fun"){ // heart
      c.beginPath();c.moveTo(0,s*.5);c.bezierCurveTo(-s*.9,-s*.05,-s*.45,-s*.75,0,-s*.25);c.bezierCurveTo(s*.45,-s*.75,s*.9,-s*.05,0,s*.5);c.fill();
    }else{ // moon
      c.beginPath();c.arc(0,0,s*.5,0,2*PI);c.fill();c.globalCompositeOperation="destination-out";
      c.beginPath();c.arc(s*.24,-s*.16,s*.42,0,2*PI);c.fill();
    }
    c.restore();
  }
  // Left column: three care buttons with their meters. Tapping one cares for that need.
  function drawCare(t){
    buttons.length=0;
    const R=50,x0=78,ys=[H*.2,H*.2+132,H*.2+264];
    NEEDS.forEach(([k,col],i)=>{
      const y=ys[i],v=st[k],low=v<30,pulse=low&&!motion.matches?1+.06*sin(t*6):1;
      c.save();
      c.fillStyle="rgba(30,40,55,.42)";c.beginPath();c.roundRect(x0-R-8,y-R-8,R*2+16+150,R*2+16,R+8);c.fill();
      c.translate(x0,y);c.scale(pulse,pulse);
      c.fillStyle=col;c.beginPath();c.arc(0,0,R,0,2*PI);c.fill();c.lineWidth=5;c.strokeStyle="#fff8dd";c.stroke();
      c.restore();
      icon(k,x0,y,R*.95);
      // meter: rounded bar with 5 pips, like a little toy screen
      const bx=x0+R+14,bw=130,bh=26;
      c.save();c.fillStyle="rgba(255,248,221,.35)";c.beginPath();c.roundRect(bx,y-bh/2,bw,bh,bh/2);c.fill();
      c.fillStyle=low?"#ff5a5a":col;c.beginPath();c.roundRect(bx,y-bh/2,max(bh,bw*v/100),bh,bh/2);c.fill();
      c.restore();
      buttons.push({k,x:x0,y,r:R+14});
    });
  }
  function drawBubble(t){
    if(!ask)return;
    const x=dog.x+dog.w*.28,y=max(H*.12,dog.top-40)+(motion.matches?0:sin(t*3)*6);
    c.save();c.globalAlpha=min(1,ask.t*4);
    c.fillStyle="#fffdf2";c.strokeStyle="#4a3b2a";c.lineWidth=5;
    c.beginPath();c.arc(x,y,62,0,2*PI);c.fill();c.stroke();
    c.beginPath();c.arc(x-52,y+62,14,0,2*PI);c.fill();c.stroke();
    c.beginPath();c.arc(x-80,y+90,8,0,2*PI);c.fill();c.stroke();
    const col=NEEDS.find(n=>n[0]===ask.k)[1];
    c.fillStyle=col;c.beginPath();c.arc(x,y,44,0,2*PI);c.fill();
    c.restore();icon(ask.k,x,y,44*.95);
  }
  function draw(t){
    const s=max(1000/bg.width,H/bg.height),bw=bg.width*s,bh=bg.height*s;
    c.drawImage(bg,(1000-bw)/2,H-bh,bw,bh);
    dog.feet=H*.875;
    if(prev&&fade<1)drawPose(prev,1-fade,t);
    drawPose(pose,fade,t);
    if(ball){
      const u=clamp(ball.age/.7,0,1),x=mix(ball.x0,dog.x+dog.w*.5,u),y=mix(ball.y0,dog.feet-20,u)-H*.22*4*u*(1-u);
      drawBall(x,y,mix(58,36,u),ball.age*14,ball.n);
    }
    c.save();c.textAlign="center";
    for(const p of hearts){
      const u=p.t/.9;c.globalAlpha=min(1,(1-u)*3);
      c.font="bold "+(p.ch==="z"?54:60)+"px PlayNunito, PlayRound, sans-serif";
      const ch="z";
      c.fillStyle=p.ch==="h"?"#fb4771":p.ch==="z"?"#7fb3ff":"#ffdb30";c.strokeStyle="#fffae5";c.lineWidth=7;
      const px=p.x+(motion.matches?0:p.v*u),py=p.y+(motion.matches?0:p.vy*u);
      if(p.ch==="z"){c.strokeText(ch,px,py);c.fillText(ch,px,py);}else mark(p.ch==="h",px,py-21,50);
    }
    c.restore();
    drawBubble(t);
    drawCare(t);
    pill(115,H*.135,"    "+st.bond,38,"rgba(214,62,104,.88)");{c.save();c.font="400 38px PlayNunito, PlayRound, 'Lilita One',Fredoka,sans-serif";const w=c.measureText("    "+st.bond).width+38*1.1;c.fillStyle="#fff8dd";c.strokeStyle="#fff8dd";c.lineWidth=1;mark(true,115-w/2+38*.55+14,H*.135+2,30);c.restore();}
    if(toast){c.save();c.globalAlpha=min(1,toast.t*4,(toast.life-toast.t)*3);pill(560,H*.3,toast.text,44,"rgba(231,140,20,.94)");c.restore();}
  }
  function bond(){
    st.bond++;
    const next=GIFTS.find(n=>st.bond>=n&&!st.gifts.includes(n));
    if(next){
      st.gifts.push(next);
      try{localStorage.setItem(BANK,String((parseInt(localStorage.getItem(BANK),10)||0)+GIFT_BONES));}catch{}
      const bank=document.getElementById("bankN");if(bank)bank.textContent=parseInt(bank.textContent,10)+GIFT_BONES||bank.textContent;
      say("Best friends "+next+"! +"+GIFT_BONES+" bones",2.6);
      setTimeout(()=>sfx("yip"),180);burst(dog.x,dog.top+40,"s",7);
    }
    save(st);
  }
  function wake(){napping=false;set("wag",1.2);hop=.001;burst(dog.x,dog.top+60,"s",5);sfx("yip");}
  function rub(x,y){
    if(pose==="sleep"){wake();return;}
    set("pet",1.8);blush=min(1,blush+.2);add("fun",4);
    if(ask?.k==="fun")ask=null;
    burst(x??dog.x,(y??dog.top+50)-20,"h",3);sfx("pant",{gap:1.6,volume:.6});bond();
  }
  function tap(x,y){
    if(pose==="sleep"){wake();return;}
    poke=.001;tilt=(x<dog.x?-1:1)*.05;burst(x,y-30,"s",3);
    sfx(Math.random()<.2?"sneeze":"bark",{gap:.35});
    if(pose!=="pet"&&pose!=="play")set("wag",.9);
  }
  function feed(){
    if(!free())return;
    if(pose==="sleep")wake();
    if(st.food>=95){tilt=.08;set("wag",1);say("I'm full!");sfx("yip");return;}
    set("eat",3.4);add("food",40);add("fun",3);if(ask?.k==="food")ask=null;
    sfx("chew",{volume:.9});burst(dog.x-dog.w*.35,dog.feet-80,"s",4);bond();
  }
  function nap(){
    if(!free())return;
    if(pose==="sleep"){wake();return;}
    napping=true;set("sleep");if(ask?.k==="rest")ask=null;sfx("yawn");save(st);
  }
  function pet(){if(free())rub();}
  function throwToy(x){
    if(!free()||ball)return;
    if(pose==="sleep")wake();
    if(st.rest<18){tilt=.08;set("wag",1);say("Too sleepy…");sfx("yawn",{gap:2});ask={k:"rest",t:0};return;}
    ball={age:0,x0:x??(dog.x>500?180:820),y0:H*.62,n:null};
  }
  function caught(){
    set("play",1.8);burst(dog.x+dog.w*.5,dog.feet-60,"s",5);sfx("bark",{gap:.3});
    add("fun",12);add("rest",-4);add("food",-2);if(ask?.k==="fun")ask=null;save(st);
  }
  function tick(now){
    if(stopped)return;
    const dt=last?min(.085,(now-last)/1000):0;last=now;time+=dt;
    fade=min(1,fade+dt/.28);tilt*=max(0,1-dt*3);
    blush=max(0,blush-dt*.035);
    if(poke>0&&(poke+=dt)>.32)poke=0;
    if(hop>0&&(hop+=dt)>.45)hop=0;
    if(toast&&(toast.t+=dt)>toast.life)toast=null;
    if(ask)ask.t+=dt;
    for(let i=hearts.length-1;i>=0;i--)if((hearts[i].t+=dt)>=.9)hearts.splice(i,1);
    // needs tick while the yard is open
    const m=dt/60;
    if(pose==="sleep"){st.rest=min(100,st.rest+(napping?REST_GAIN*90:REST_GAIN*10)*m);}
    else{st.rest=max(FLOOR,st.rest-RATE.rest*m);}
    st.food=max(FLOOR,st.food-RATE.food*m);st.fun=max(FLOOR,st.fun-RATE.fun*m);
    if(napping&&st.rest>=100){wake();say("All rested!");}
    if((saveAt+=dt)>5){saveAt=0;st.asleep=pose==="sleep";save(st);}
    if(ball){
      const before=ball.age;ball.age+=dt;
      if(before<.7&&ball.age>=.7)caught();
      if(ball.age>=.7)ball=null;
    }
    // Ask for the lowest need now and then: thought bubble + whine.
    if((askAt-=dt)<=0){
      askAt=11;
      const low=NEEDS.map(n=>n[0]).filter(k=>st[k]<30).sort((a,b)=>st[a]-st[b])[0];
      if(low&&pose!=="sleep"){ask={k:low,t:0};sfx(low==="rest"?"yawn":"whine",{gap:8,volume:.7});}
      else if(!low)ask=null;
    }
    if(stroke)quiet=0;
    if(hold>0){hold-=dt;if(hold<=0&&pose!=="sleep")set("wag");}
    else if(pose==="wag"){
      quiet+=dt;
      if(quiet>9&&quiet-dt<=9&&st.food<70)set("eat",3.2);
      if(quiet>(st.rest<25?10:24)){set("sleep");sfx("yawn");quiet=0;}
    }else if(pose==="sleep"){
      quiet+=dt;if(quiet>2.4){quiet=0;burst(dog.x-dog.w*.3,dog.top+40,"z",1);}
    }
    draw(motion.matches?0:time);
    raf=requestAnimationFrame(tick);
  }
  function point(e){
    const r=canvas.getBoundingClientRect();
    return {x:(e.clientX-r.left)*1000/r.width,y:(e.clientY-r.top)*H/r.height};
  }
  const onDog=(x,y)=>abs(x-dog.x)<dog.w*.45&&y>dog.top-30&&y<dog.feet+30;
  const onButton=(x,y)=>buttons.find(b=>hypot(x-b.x,y-b.y)<b.r);
  on(canvas,"pointerdown",e=>{
    if(!e.isPrimary||!free())return;
    const {x,y}=point(e);
    if(onButton(x,y))return;
    if(onDog(x,y)){try{canvas.setPointerCapture(e.pointerId);}catch{}stroke={id:e.pointerId,x,y,sx:x,sy:y,t:performance.now(),far:0};}
  });
  on(canvas,"pointermove",e=>{
    if(!stroke||stroke.id!==e.pointerId)return;
    const {x,y}=point(e),d=hypot(x-stroke.x,y-stroke.y);
    stroke.far=max(stroke.far,hypot(x-stroke.sx,y-stroke.sy));
    if(onDog(x,y)&&d>1&&d<100){strokeLevel+=d/85;if(strokeLevel>=1){strokeLevel=0;rub(x,y);}}
    stroke.x=x;stroke.y=y;
  });
  function end(e){
    if(!e.isPrimary)return;
    const {x,y}=point(e),s=stroke;
    if(s&&s.id===e.pointerId){
      stroke=null;
      if(e.type==="pointerup"&&s.far<14&&performance.now()-s.t<450)tap(x,y);
      return;
    }
    if(e.type!=="pointerup"||!free())return;
    const b=onButton(x,y);
    if(b){b.k==="food"?feed():b.k==="fun"?pet():nap();return;}
    if(!onDog(x,y))throwToy(x);
  }
  for(const n of ["pointerup","pointercancel"])on(canvas,n,end);
  on(canvas,"lostpointercapture",()=>{stroke=null;});
  on(window,"touchend",e=>{if(!e.touches.length)stroke=null;},{passive:true});
  on(canvas,"keydown",e=>{if(e.key===" "||e.key==="Enter"){e.preventDefault();throwToy();}});
  const observer=new ResizeObserver(resize);observer.observe(canvas);
  resize();tick(performance.now());
  return {pet,throwToy:()=>throwToy(),feed,nap,
    settle(){ball=null;stroke=null;hearts.length=0;if(pose!=="sleep")set("wag");},
    think(){set("wag",1.4);tilt=.08;},
    toss(x,y,n){if(ball)return;if(pose==="sleep")wake();ball={age:0,x0:x,y0:H*.9,n};},
    stop(){stopped=true;st.asleep=pose==="sleep";save(st);input.abort();observer.disconnect();cancelAnimationFrame(raf);},
    state:()=>({pose,blush,bond:st.bond,food:st.food,fun:st.fun,rest:st.rest,ask:ask?.k||null})
  };
}
window.DoughYard={load,start};
})();
