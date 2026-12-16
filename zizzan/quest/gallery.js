// The three previews share one renderer and only refresh while the launcher is visible.
(() => {
"use strict";
const D=window.ZDepth,tiles=[...document.querySelectorAll(".games .tile")];
// Keep the built-in cover art on touch and low-memory devices. Compiling
// three live preview scenes can block navigation even after tapping Play.
if(!D||D.lite||tiles.length!==3)return;
const previews=tiles.map(tile=>{
 const c=document.createElement("canvas");
 c.className="trail-view";c.setAttribute("aria-hidden","true");
 tile.querySelector(".cover").append(c);
 return c;
});
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
let last=-1,index=0,selected=-1;
const towers=[{kind:"wind",lv:3,x:121,y:120},{kind:"fire",lv:2,x:228,y:237}];
const board={
 map:{id:"stone",castle:{x:337,y:325},paths:[[[0,32],[204,32],[204,166],[105,166],[105,298],[350,298]]]},
 pads:towers.map(o=>({...o,tower:o})),towers,monsters:[{kind:"boss",x:154,y:166,t:1},{kind:"imp",x:105,y:243,t:1}]
};
// The 3D scenes no longer draw the pack or the plane (D.paintedPack / D.paintedPlane), so the
// previews composite the games' own painted sprites. Each sheet is cut once into small
// canvases for the selected pup and the full-size image is dropped.
const art={run:null,plane:null};
const cut=(w,h,paint)=>{
 const c=document.createElement("canvas");c.width=w;c.height=h;
 const g=c.getContext("2d");g.imageSmoothingQuality="high";paint(g);return c;
};
const load=(src,done)=>{const m=new Image();m.decoding="async";m.onload=()=>done(m);m.src=src;};
function stage(who){
 art.run=art.plane=null;
 if(D.paintedPack){
   if(!who)load("quest/runners.png",m=>{
     const s=m.width/2;
     if(who!==selected)return;
     art.run=[0,1,2,3].map(n=>cut(120,120,g=>g.drawImage(m,(n%2)*s,n<2?0:s-8,s,s-10,0,0,120,120)));
     index=0; // repaint all three once, also under reduced motion
   });
   else load("quest/race.png",m=>{
     const [left,width]=[[72,420],[540,402],[996,464]][who-1];
     if(who!==selected)return;
     art.run=[0,1].map(n=>cut(106,120,g=>g.drawImage(m,left,n?495:0,width,n?513:490,0,0,106,120)));
     index=0;
   });
 }
 if(D.paintedPlane)load("quest/studio.png",craft=>load("pups/skyline/pilot.png",m=>{
   if(who!==selected)return;
   // pilot.png is a 2x2 sheet: roni, olive / cheddar, dough.
   const n=[1,3,0,2][who],half=m.width/2,seam=Math.round(m.height*.481);
   const sh=n<2?seam:m.height-seam,ph=120*sh/half;
   art.plane=cut(200,170,g=>{
     g.drawImage(craft,720,270,720,270,24,61.3,152.4,57.2);
     g.drawImage(m,n%2*half,n<2?0:seam,half,sh,40,85-ph/2,120,ph);
   });
   index=0;
 }));
}
function runner(ctx,w,h,time){
 const f=art.run;if(!f)return;
 const step=time*9,size=138,y=Math.min(h-12,334)-Math.abs(Math.sin(step))*5;
 ctx.fillStyle="#14164844";ctx.beginPath();ctx.ellipse(w/2,Math.min(h-12,334)-3,46,10,0,0,7);ctx.fill();
 const frame=f.length===4?f[Math.floor(step*4/6.283)%4]:f[Math.sin(step)>0?1:0];
 ctx.drawImage(frame,w/2-size*frame.width/240,y-size,size*frame.width/120,size);
}
function flyer(ctx,plane,time){
 if(!art.plane)return;
 ctx.save();
 ctx.translate(plane.x,plane.y+Math.sin(time*2.3)*2);ctx.rotate(plane.tilt*.3);ctx.scale(.7,.7);
 const len=50+7*Math.sin(time*17);
 ctx.fillStyle="#ffc34fb0";
 for(const side of [-1,1]){
   ctx.beginPath();ctx.moveTo(side*8-5,5);ctx.lineTo(side*8+5,5);ctx.lineTo(side*14,5+len);ctx.fill();
 }
 ctx.drawImage(art.plane,-100,-85);
 ctx.restore();
}
function draw(i,time){
 const c=previews[i],ctx=c.getContext("2d"),rect=c.parentElement.getBoundingClientRect();
 if(!rect.width||!rect.height)return;
 const w=[548,286,360][i],h=Math.min(700,Math.max(w*.62,w*rect.height/rect.width));
 const scale=Math.min(1.7,Math.max(.75,rect.width*1.5/w));
 if(c.width!==Math.round(w*scale)||c.height!==Math.round(h*scale)){
   c.width=Math.round(w*scale);c.height=Math.round(h*scale);
 }
 ctx.setTransform(c.width/w,0,0,c.height/h,0,0);
 let ok=false;
 if(i===0){
   const pack={cx:0,d:time*38,t:time,demo:false,resultShown:true,captain:selected,showcase:true};
   ok=D.run(ctx,pack,w,h,100,320,320,240,"bath","");
   if(ok)runner(ctx,w,h,time);
 }else if(i===1){
   const pilot=["olivehero","doughhero","ronihero","cheddarhero"][selected];
   const plane={x:w*(.5+.099*Math.sin(time*.6)),y:h*.63,tilt:.25*Math.cos(time*.6)};
   ok=D.fly(ctx,w,h,plane,time,pilot,0,[{kind:"zig",x:69,y:h*.31,t:time},{kind:"cloud",x:205,y:h*.227,t:time+.41}],false,false,1,true,time*15);
   if(ok)flyer(ctx,plane,time);
 }else{
   board.monsters[0].x=146+23*Math.sin(time*.84);
   board.monsters.forEach(e=>e.t=time);
   ctx.save();ctx.translate(0,(h-360)*.5);
   ok=D.defend(ctx,360,360,board,x=>x,(x,y)=>y,{boss:{w:89,r:32},imp:{w:56,r:17}},1.28,time,()=>1,{wind:"#9fdab3",fire:"#fdac64"},{wind:"wind",fire:"fire"});
   ctx.restore();
 }
 c.classList.toggle("painted",ok);
}
function update(ms){
 if(document.hidden||document.querySelector("dialog[open],.modal:not([hidden])"))return;
 const who=window.ZPack?.active()||0;
 if(who!==selected){selected=who;index=0;last=-1;stage(who);}
 if(ms-last<50&&last>0)return;
 if(reduced.matches&&index>=3&&previews.every(c=>c.classList.contains("painted")))return;
 last=ms;draw(index++%3,reduced.matches?1:ms*.001);
}
const tick=()=>{update(performance.now());};
// No timer at all while the page is in the background; dialogs and modals return above.
let timer=0;
const power=()=>{
 clearInterval(timer);timer=0;
 if(!document.hidden)timer=setInterval(tick,62);
};
power();
document.addEventListener("visibilitychange",power);
addEventListener("resize",()=>{index=0;last=-1;});
addEventListener("pagehide",()=>{clearInterval(timer);timer=0;});
addEventListener("pageshow",e=>{if(e.persisted)power();});
})();
