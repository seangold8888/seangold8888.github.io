// The main canvas owns touch, prompts and characters. The worker only sees
// visible scene data. Never queue an old world behind a slow render.
(() => {
"use strict";
const here=new URL(document.currentScript.src);
const args=new URLSearchParams(location.search);
const qa=args.has("qa");
if(args.has("pack3d")){
 // Opt-in full skeletal inspector uses the original renderer.
 for(const file of ["../village/gl.js","relief.js","pantry.js","depth.js","encounters.js","runway.js"]){
   const s=document.createElement("script");s.async=false;
   s.src=new URL(file,here).href+here.search;document.head.append(s);
 }
 return;
}
const calm=matchMedia("(prefers-reduced-motion: reduce)");
const lite=!args.has("hq")&&(args.has("lite")||matchMedia("(pointer: coarse)").matches||
  navigator.hardwareConcurrency<=4||navigator.deviceMemory<=4);
const stats={mode:"canvas",drawn:0,frames:0,held:0,fallbacks:0,error:null,lite,quality:"balanced",coatPrograms:0};
const D=window.ZDepth={paintedPack:true,bridge:true,lite,hatIndex:()=>-1};
document.documentElement.classList.add("painted-pack");
let worker,ready=false,busy=false,current=null,last=-1e6,first=0;
function stop(error){
 if(error){stats.error=String(error);stats.fallbacks++;console.warn("Parade scenery",error);}
 worker?.terminate();worker=null;
 current?.frame.close();current=null;ready=busy=false;stats.mode="canvas";
}
function launch(){
 if(!window.Worker||!window.OffscreenCanvas||!window.createImageBitmap)return;
 try{
   const url=new URL("parade-worker.js",here);url.search=here.search;
   worker=new Worker(url);
   worker.onerror=e=>stop(e.message||"worker unavailable");
   worker.onmessage=({data})=>{
     if(data.error){stop(data.error);return;}
     if(data.ready){ready=true;return;}
     busy=false;
     current?.frame.close();
     current=data;
     if(!first&&stats.drawn>=1)first=performance.now();
     if(qa&&data.stats)Object.assign(stats,data.stats);
     stats.drawn++;stats.mode="parade";
   };
   worker.postMessage({init:true,lite,qa,still:calm.matches});
 }catch(e){stop(e);}
}
function scene(s){
 const {t,d,cx,mode,demo,showcase,captain,end,tutOn,resultShown,pizzaMini,pizzaT,super:superRun,ingredients}=s;
 const ev=[];
 for(const e of s.ev){
   if(!e.spawned||e.done||(e.p-d>2000&&e.type!=="roll"))continue;
   const {type,p,len,adv,lane}=e;
   const veg=e.veg?.filter(v=>v.alive).map(({x,z,ph,k})=>({alive:true,x,z,ph,k}));
   ev.push({type,p,len,adv,lane,veg,spawned:true});
 }
 const b=s.boss;
 const boss=b&&{dead:b.dead,intro:b.intro,hitPop:b.hitPop,x:b.x,hitT:b.hitT};
 const balls=b?s.balls.map(({fx,tx,t,T,big})=>({fx,tx,t,T,big})):[];
 return {t,d,cx,mode,demo,showcase,captain,end,tutOn,resultShown,pizzaMini:pizzaMini&&!(demo&&innerWidth<innerHeight),pizzaT,super:superRun,
   ingredients:demo&&innerWidth<innerHeight?[]:ingredients,ev,boss,balls,battle:!!s.battle};
}
const view=new Image(),portraits=new Image(),roni=new Image();
const olive=new Image();
view.src=new URL("springs.png",here);
// At this size each HUD portrait uses at most one 256px cell. Keep full art for high resolution.
const smallPortraits=document.documentElement.hasAttribute("data-hud-portraits")&&
 !args.has("hq")&&Math.max(innerWidth,innerHeight)*(window.devicePixelRatio||1)<=2560;
if(smallPortraits)portraits.addEventListener("error",()=>{portraits.src=new URL("wildlife.png",here);},{once:true});
portraits.src=new URL(smallPortraits?"wildlife-hud.webp":"wildlife.png",here);
roni.src=new URL("../parade/art/g/dog_roni_1.webp",here);
function portrait(c,id,x,y,r){
 if(id===1&&!olive.src)olive.src=new URL("../village/olive_sit.webp",here);
 // Keep a ready individual portrait even when neither shared sheet loads.
 const useRoni=id===0&&roni.naturalWidth>0;
 const useOlive=id===1&&olive.complete&&olive.naturalWidth>0;
 if(!useRoni&&!useOlive&&(!portraits.complete||!portraits.naturalWidth))return false;
 const w=portraits.naturalWidth/3,h=portraits.naturalHeight/2,pad=3*w/512;
 c.save();c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.clip();
 c.fillStyle="#eac795";c.fillRect(x-r,y-r,2*r,2*r);
 if(useRoni){
    // The Roni sprite is 199 px wide.
    c.drawImage(roni,39,0,160,160,x-r,y-r,2*r,2*r);
 }else if(useOlive){
    c.drawImage(olive,75,0,358,358,x-r,y-r,2*r,2*r);
 }else c.drawImage(portraits,w*(id%3)+pad,h*Math.floor(id/3)+pad,w-2*pad,h-2*pad,x-r,y-r,2*r,2*r);
 c.restore();return true;
}

D.portrait=portrait;
D.landscape=(ctx,w,h,index)=>{
 if(current&&first&&current.key.endsWith(":true")&&performance.now()-first>280&&current.key.startsWith(w+"x"+h+":"))return true;
 if(index||!view.naturalWidth||!view.complete)return false;
 const scale=Math.max(w/view.naturalWidth,h/view.naturalHeight);
 ctx.drawImage(view,(w-view.naturalWidth*scale)*.5,(h-view.naturalHeight*scale)*.5,
  view.naturalWidth*scale,view.naturalHeight*scale);
 return true;
};
D.run=(ctx,s,w,h,hor,y0,f,px,id,accessory,bossZ)=>{

 const now=performance.now(),key=w+"x"+h+":"+id+":"+!!s.resultShown;
 if(ready&&!busy&&(now-last>=(lite?27:12)||current?.key!==key)){
   busy=true;last=now;
   const ink=Math.abs(ctx.getTransform().a);
   const pixels=lite?(Math.min(innerWidth,innerHeight)>=600?670000:420000):650000;
   try{
     worker.postMessage({key,still:calm.matches,ink:Math.min(lite?1.5:2.3,Math.max(.81,ink)),pixels,
       params:[w,h,hor,y0,f,px,id,accessory,bossZ],state:scene(s)});
   }catch(err){stop(err);}
 }
 if(!current||!first)return false;
 if(current.key!==key){
   current.frame.close();current=null;
   D.landscape(ctx,w,h,0);
   return false;
 }
 // Ease the first valley into the existing bridge without fading the
 // dogs, gates, HUD or later boss/result transitions.
 const fade=Math.min(1,(now-first)/280);
 const opacity=calm.matches||s.boss||s.resultShown?1:fade*fade*(3-2*fade);
 const alpha=ctx.globalAlpha;
 if(opacity<1){
   const proj=(x,z)=>{const scale=f/(f+z);return {x:w/2+x*px*scale,y:hor+(y0-hor)*scale,s:scale};};
   window.ZParade.track(ctx,proj,w,h,id,s.d,s.stormT>0);
   ctx.globalAlpha=alpha*opacity;
 }
 ctx.drawImage(current.frame,0,0,w,current.extent);
 ctx.globalAlpha=alpha;
 stats.frames++;stats.held=Math.max(0,stats.frames-stats.drawn);
 return true;
};
// Start linking as soon as this script is parsed. The game and DOM
// initialize concurrently; never start compilation in a gesture callback.
launch();
if(qa)window.__depth={stats,canvas:()=>current?.frame,images:()=>[view,portraits,roni].map(a=>a.naturalWidth)};
addEventListener("pagehide",e=>{if(!e.persisted)stop();});
})();
