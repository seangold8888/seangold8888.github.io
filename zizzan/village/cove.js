// Olive's Cove: a layered seaside stage with a depth-scaled character and ballistic toy.
(() => {
"use strict";
const {sin,cos,min,max,abs,PI}=Math;
const clamp=(n,a,b)=>min(b,max(a,n)),mix=(a,b,t)=>a+(b-a)*t;
const smooth=u=>u*u*(3-2*u);
const frames=[
  [68,1,308,408],[470,1,308,408],[883,1,316,408],
  [66,418,308,409],[432,420,390,409],[878,412,305,414],
  [8,849,417,328],[436,862,382,349],[841,855,405,349]
];
let assets;
function load(){
 if(!assets){
   assets=Promise.all(["cove","olly","bloom","toy"].map(async name=>{
     const image=new Image();
     image.src="village/"+name+".png";
     await image.decode();
     return image;
   })).catch(e=>{assets=null;throw e;});
 }
 return assets;
}
function start(canvas,[bg,olive,flowers,balls],sound,hasGold,free){
 const c=canvas.getContext("2d",{alpha:false});
 const motion=matchMedia("(prefers-reduced-motion: reduce)");
 const input=new AbortController(),on=(obj,n,fn)=>obj.addEventListener(n,fn,{signal:input.signal});
 let H=1500,height,base,cam=0,aim=0,time=0,last=0,raf,dirty=true,stopped=false;
 let trip=null,gesture=null,emotion=0,moodTime=0,petCount=0,nextSide=1;
 const dust=[],dog={x:495,feet:0,head:0,w:0},toy={x:790,y:0};
 function resize(){
   const w=max(1,canvas.clientWidth),h=max(1,canvas.clientHeight);
   if(w<2||h<2)return;
   const scale=min(2.4,devicePixelRatio||1.5,1440/h,1140/w);
   canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
   c.setTransform(canvas.width/1000,0,0,canvas.width/1000,0,0);
   c.imageSmoothingQuality="high";
   H=1000*canvas.height/canvas.width;
   height=min(H*.468,748);base=H*.829;
   dirty=true;
 }
 function shade(x,y,w,h,alpha){
   c.save();c.translate(x,y);c.scale(w,h);
   const shade=c.createRadialGradient(0,0,0,0,0,1);
   shade.addColorStop(0,"rgba(37,22,7,"+alpha+")");
   shade.addColorStop(.5,"rgba(58,40,11,"+alpha*.61+")");
   shade.addColorStop(1,"rgba(49,31,9,0)");
   c.fillStyle=shade;c.fillRect(-1,-1,2,2);c.restore();
 }
 function particle(x,y,hearts){
   if(dust.length>30)dust.splice(0,9);
   for(let i=0;i<(motion.matches?1:7);i++)dust.push({x:x+(motion.matches?0:(i-3)*28),y,hearts,t:0,v:(i-3)*43,vy:-172-95*cos(i*7.1)});
   dirty=true;
 }
 function layer(img,box,x,y,width,r=0){
   const h=width*box[3]/box[2];
   c.save();c.translate(x,y);c.rotate(r);
   c.drawImage(img,...box,-width/2,-h/2,width,h);c.restore();
 }
 function backdrop(t){
   const w=max(1090,H*.8*1.05),h=w*1.25;
   c.drawImage(bg,500-w/2-cam*13,(H-h)*.54,w,h);
   // Flecks of light are fixed to the sea, behind Olive and the play area.
   const seaY=(H-h)*.54+h*.423;
   c.save();
   for(let i=1;i<42;i++){
     const x=492+w*.121*sin(i*29.63)-cam*13;
     const y=seaY+h*.029*cos(i*27.03);
     const size=max(0,sin(i*31+t*2.63))**8;
     c.globalAlpha=.92*size;c.fillStyle="#fffce1";
     c.fillRect(x-7*size,y,14*size,2.35);
     if(i%6===0)c.fillRect(x,y-6*size,1.95,12*size);
   }
   c.restore();
   const swing=.025*sin(t*1.45);
   layer(flowers,[0,0,614,568],35-cam*56,.121*H,min(385,H*.216),swing);
   // A butterfly passes behind the puppy. Wings hinge independently at the thorax.
   const bx=540+324*cos(t*.83+.48)-cam*28,by=H*(.303+.061*sin(t*1.65))+.013*H*cos(4.3*t);
   c.save();c.translate(bx,by);c.rotate(.55*sin(t*2)-.34);
   const wing=49*(.69+.31*sin(18*t));
   c.drawImage(flowers,628,71,316,445,-wing,-32,wing+1,64);
   c.drawImage(flowers,944,71,310,445,0,-32,wing,64);
   c.restore();
 }
 function foreground(t){
   const w=min(493,H*.311),wind=.027*sin(t*1.38);
   layer(flowers,[0,572,613,670],-47-cam*90,H-w*.26,w,wind);
   layer(flowers,[623,573,631,678],1054-cam*90,H-w*.236,w*1.09,-wind);
   c.save();
   for(let i=1;i<=19;i++){
     c.fillStyle="#fffacf";c.globalAlpha=.68*(.5+.5*sin(i*7+t*1.87));
     c.beginPath();c.arc(500+495*sin(i*13+t*.147)-cam*58,H*(.505+.344*cos(i*2.34+t*.21)),1.6+i%4,0,2*PI);c.fill();
   }
   c.restore();
 }
 function drawBall(x,y,r,turn,gold,value){
   const idx=(gold?8:0)+(Math.floor(turn)%8+8)%8;
   c.drawImage(balls,224*(idx%4),224*Math.floor(idx/4),224,224,x-r,y-r,r*2,r*2);
   if(value!=null){
     c.save();c.fillStyle=gold?"#fff4c4":"#ffefdc";c.beginPath();c.arc(x,y,r*.656,0,2*PI);c.fill();
     c.font="400 "+r*.963+"px PlayNunito, PlayRound, 'Lilita One',sans-serif";c.fillStyle="#472149";c.textAlign="center";c.textBaseline="middle";
     c.fillText(value,x,y+r*.053,r*1.151);c.restore();
   }
 }
 function draw(t){
   backdrop(t);
   const reduced=motion.matches;
   let x=481-cam*41,feet=base,s=height,lift=0,frame=0,flip=false;
   let r=min(79,H*.053),bx=786-cam*33,ground=H*.823,by=ground-.88*r,spin=0;
   let n=null,carry=false;
   if(trip){
     const a=trip.age,u=clamp(a/.48,0,1),b=clamp((a-.48)/.32,0,1);
     const dest=trip.side===1?807:193;
     const endY=trip.y*H;
     n=trip.n;
     const run=smooth(clamp((a-.164)/.526,0,1)),back=smooth(clamp((a-.838)/.566,0,1));
     const depth=run*(1-back);
     const k=1-(.829-trip.y)*2.2;
     s=height*mix(1,k,depth);
     x=mix(x,dest-trip.side*s*.387,depth);
     feet=mix(base,endY,depth);
     bx=mix(trip.origin,dest,u)+trip.side*44*(b-1)*b;
     ground=mix(.902*H,endY,u);
     r=mix(r*1.14,r*max(k,.75),u);
     by=ground-r*.85-4*u*(1-u)*H*.318-4*b*(1-b)*H*.077;
     spin=trip.side*a*15;
     if(a<.16)frame=4;
     else if(a<.84){
       frame=6+Math.floor(a*9)%2;flip=trip.side<0;
       lift=abs(sin(a*PI*9))*s*.062;
     }else if(a<1.42){
       const stride=(a-.84)*4.5;
       frame=stride%1<.54?8:7;flip=trip.side>0;carry=true;
       lift=(.5+.5*cos(stride*PI*2))*s*.064;
     }else{
       frame=1;
       const p=clamp((a-1.42)/.22,0,1);
       bx=mix(481-trip.side*height*.354,786,smooth(p));
       ground=H*.823;by=ground-r*.88-(1-p*p)*s*.284;
     }
     if(frame>=6)s*=frame===7?.762:.742;
     if(reduced){
       frame=a>.71?3:0;x=481;s=height;feet=base;lift=0;flip=false;
       bx=783;by=H*.823-r;ground=H*.823;carry=false;spin=0;
     }
   }else if(moodTime>0){
     frame=emotion;
     if(!reduced&&frame===5)lift=max(0,sin(moodTime/.74*PI))*height*.103;
   }else if(!reduced){
     if(t%4.95>4.815)frame=1;
     else if(t%10.3>8.6)frame=2;
   }
   if(frame===5)s*=.956;
   if(!trip&&frame===2)x-=s*.034;
   dog.x=x;dog.feet=feet;dog.head=feet-s-lift;dog.w=s*.394;
   toy.x=bx;toy.y=by;
   const src=frames[frame],w=src[2]*s/src[3];
   shade(x+s*.132,feet-s*.02,s*.581,s*.107,.42);
   shade(x,feet-s*.022,s*.343,s*.055,.71-lift/s);
   if(!carry)shade(bx,ground,r*1.21,r*.368,clamp(.52-(ground-by)/H,.13,.45));
   c.save();c.translate(x,feet-lift);if(flip)c.scale(-1,1);
   c.drawImage(olive,...src,-w*.5,-s,w,s);c.restore();
   if(carry){
     const nose=frame===8?.389:.401;
     bx=x+(flip?-1:1)*w*nose;by=feet-lift-s*(frame===8?.494:.50);
     r=s*.097;spin=0;
   }
   drawBall(bx,by,r,spin,hasGold(),carry?null:n);
   foreground(t);
   c.save();c.textAlign="center";
   for(const p of dust){
     const u=p.t/.866;
     c.globalAlpha=min(1,(1-u)*3);
     c.font="bold "+(p.hearts?60:67)+"px PlayNunito, PlayRound, sans-serif";
     c.fillStyle=p.hearts?"#fb4771":"#ffdb30";c.strokeStyle="#fffae5";c.lineWidth=7;
     const px=p.x+(reduced?0:p.v*u),py=p.y+(reduced?0:p.vy*u);
     mark(p.hearts,px,py-(p.hearts?21:23),p.hearts?50:56);
   }
   c.restore();
 }
 // 12-18 hearts and sparkles are drawn as shapes, so they look the same on every phone and need no symbol font
 function mark(heart,x,y,s){   // x,y = centre, s = size; uses the current fill, stroke and line width
  c.beginPath();
  if(heart){c.moveTo(x,y+s*.62);c.bezierCurveTo(x-s*.95,y-s*.02,x-s*.48,y-s*.8,x,y-s*.28);c.bezierCurveTo(x+s*.48,y-s*.8,x+s*.95,y-s*.02,x,y+s*.62);}
  else{const r=s*.46,q=s*.08;c.moveTo(x,y-r);c.quadraticCurveTo(x+q,y-q,x+r,y);c.quadraticCurveTo(x+q,y+q,x,y+r);c.quadraticCurveTo(x-q,y+q,x-r,y);c.quadraticCurveTo(x-q,y-q,x,y-r);}
  c.closePath();c.stroke();c.fill();
 }
 function pet(){
   if(trip||!free())return;
   emotion=[3,1,5,2][petCount++%4];moodTime=emotion===1?.48:.74;
   particle(dog.x,dog.head+44,true);if(!window.PupSounds?.play(petCount%2?"olive_whine":"olive_bark",{gap:.3}))sound(680+petCount%4*62);dirty=true;
 }
 function launch(side,y,number,origin=780){
   trip={age:0,side,y:clamp(y,.642,.779),n:number,origin};moodTime=0;dirty=true;
   gesture=null;if(!window.PupSounds)sound(444);
 }
 function throwToy(){
   if(!free()||trip)return;
   launch(nextSide,.662,null);
   nextSide*=-1;
 }
 function tick(now){
   if(stopped)return;
   const moving=trip||dust.length||moodTime;
   if((dirty||moving||!motion.matches)&&(dirty||now-last>=(moving?29:50))){
     const dt=last?min(.085,(now-last)/1000):0;
     last=now;time+=dt;
     for(let i=dust.length-1;i>=0;i--)if((dust[i].t+=dt)>=.866)dust.splice(i,1);
     moodTime=max(0,moodTime-dt);
     if(trip){
       const prev=trip.age;trip.age+=dt;
       if(prev<.48&&trip.age>=.48&&!window.PupSounds)sound(318);
       if(prev<.84&&trip.age>=.84){
         if(!window.PupSounds?.play("olive_bark"))sound(786);particle(trip.side>0?808:192,trip.y*H-98,false);
       }
       if(trip.age>=1.64){trip=null;emotion=3;moodTime=.48;}
     }
     cam=motion.matches?0:mix(cam,trip?trip.side*.57:aim+.1*sin(time*.52),min(1,dt*4.6));
     draw(motion.matches?0:time);dirty=false;
   }
   raf=requestAnimationFrame(tick);
 }
 function point(e){
   const rect=canvas.getBoundingClientRect();
   return {x:(e.clientX-rect.left)*1000/rect.width,y:(e.clientY-rect.top)*H/rect.height};
 }
 on(canvas,"pointerdown",e=>{
   if(!e.isPrimary||!free()||trip)return;
   canvas.setPointerCapture(e.pointerId);gesture=point(e);
 });
 on(canvas,"pointermove",e=>{if(e.isPrimary)aim=clamp((point(e).x-500)/500,-1,1);});
 on(canvas,"pointerleave",()=>aim=0);
 on(canvas,"pointercancel",()=>{gesture=null;aim=0;});
 on(canvas,"pointerup",e=>{
   if(!gesture||!e.isPrimary)return;
   const {x,y}=point(e),start=gesture;
   gesture=null;aim=0;
   if(!free()||trip)return;
   if(Math.hypot(x-start.x,y-start.y)>58)launch(x>500?1:-1,y/H,null,start.x);
   else if(Math.hypot(x-toy.x,y-toy.y)<109)throwToy();
   else if(abs(x-dog.x)<dog.w&&y>dog.head-24&&y<dog.feet+24)pet();
   else launch(x>500?1:-1,y/H,null);
 });
 on(canvas,"keydown",e=>{
   if(e.key===" "||e.key==="Enter"){e.preventDefault();throwToy();}
 });
 const observer=new ResizeObserver(resize);observer.observe(canvas);
 resize();tick(performance.now());
 return {pet,throwToy,
   settle(){trip=null;gesture=null;dust.length=0;emotion=0;moodTime=0;dirty=true;},
   think(){trip=null;emotion=2;moodTime=1.55;dirty=true;},
   toss(x,y,n){launch(x>=500?1:-1,.69,n,x);},
   stop(){stopped=true;input.abort();observer.disconnect();cancelAnimationFrame(raf);}
 };
}
window.OliveCove={load,start};
})();
