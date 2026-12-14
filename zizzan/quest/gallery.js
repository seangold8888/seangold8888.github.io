// The three previews share one renderer and only refresh while the launcher is visible.
(() => {
"use strict";
const D=window.ZDepth,tiles=[...document.querySelectorAll(".games .tile")];
if(!D||tiles.length!==3)return;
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
 }else if(i===1){
   const pilot=["olivehero","doughhero","ronihero","cheddarhero"][selected];
   const plane={x:w*(.5+.099*Math.sin(time*.6)),y:h*.63,tilt:.25*Math.cos(time*.6)};
   ok=D.fly(ctx,w,h,plane,time,pilot,0,[{kind:"zig",x:69,y:h*.31,t:time},{kind:"cloud",x:205,y:h*.227,t:time+.41}],false,false,1,true,time*15);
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
 if(who!==selected){selected=who;index=0;last=-1;}
 if(ms-last<50&&last>0)return;
 if(reduced.matches&&index>=3&&previews.every(c=>c.classList.contains("painted")))return;
 last=ms;draw(index++%3,reduced.matches?1:ms*.001);
}
const tick=()=>{update(performance.now());};
const timer=setInterval(tick,62);
addEventListener("resize",()=>{index=0;last=-1;});
addEventListener("pagehide",e=>{if(!e.persisted)clearInterval(timer);});
})();
