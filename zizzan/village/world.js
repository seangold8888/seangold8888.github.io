(() => {
"use strict";
const {PI,sin,cos,hypot,atan2}=Math,TAU=PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const sites=[[-2.4,-2.47],[2.42,-2.37],[-3.01,3.06]];
const seats=[[-.53,3.27],[-2.08,.49],[.68,.14],[2.63,2.62]];
function start(el,id,picks,tab,sound,fallback){
 let gl;
 try{gl=PupGL.create(el);}catch(e){console.warn("3D initialization",e.message);}
 if(!gl)return fallback();
 const {add,group:G}=gl,models=PupModels(gl);
 const ballShape=(...a)=>add("ball",...a),bud=(...a)=>add("bud",...a),box=(...a)=>add("box",...a);
 const block=(...a)=>add("tile",...a);
 let yaw=0,pitch=.66,zoom=1,t=0,frame,prev=0,drag,ball,done=false,dirty=true;
 const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
 const input=new AbortController(),listen=(o,n,f)=>o.addEventListener(n,f,{signal:input.signal});
 const camera=document.getElementById("vCamera");
 camera.hidden=false;el.dataset.renderer="webgl2";
 const dogs=seats.map(([x,z],i)=>({x,z,hx:x,hz:z,tx:x,tz:z,id:(i+id)%4,s:i?(.815+(i===2?-.036:.017)):1.035,
   yaw:-x*.131,wait:2+1.7*i,phase:0,jump:0,run:0}));
 const lead=dogs[0],effects=[];
 function landscape(){
   block(0x178de3,0,-1.41,0,48,.086,48,0,0,0,3);
   box(0xb67343,0,-.89,0,6.68,.753,6.56);
   box(0xffda77,0,-.71,0,6.66,.325,6.56);
   box(0x8acf3e,0,-.249,0,6.55,.249,6.43,0,0,0,2);
   for(let j=0;j<4;j++)G(0,0,0,0,j*PI/2,0,1,()=>{
     for(let i=-8;i<=8;i++){
       const x=.683*i;
       block(0xffebc0,x,.38,-5.55,.115,.427,.096);
       bud(0xffca60,x,.809,-5.55,.146,.108,.13);
       if((i+j)%3===0)models.bush(x,.24,-5.91,.55);
       for(let k=0;k<2;k++){
         const n=i*3+k+j*2;
         models.flower(x+.29*k,.169+.05*sin(n),-4.85+.24*sin(n*7),.69+.21*cos(n),[0xff6693,0xffb322,0xfff8e0][Math.abs(n)%3]);
       }
     }
     for(const y of [.284,.614])block(0xffefb7,0,y,-5.57,5.68,.071,.08);
     // Keep the foreground clear as the camera circles the island.
     const facing=yaw-j*PI/2;
     function edgeTree(x,z,scale,pink){
       const toward=(x*sin(facing)+z*cos(facing))/hypot(x,z);
       const amount=clamp((.15-toward)*2.35,0,1);
       models.tree(x,z,scale*(.214+.786*amount*amount*(3-2*amount)),pink);
     }
     edgeTree(-4.96,-4.66,1.44,j===1);
     edgeTree(4.79,-3.15,1.14,j===3);
     for(let i=0;i<4;i++){
       const x=-11+7.5*i+j*1.18;
       bud(0x3cb08f,x,-1.43,-22,6.53,3.1+1.72*cos(i*5+j),6.4);
       bud(0x66bf66,x+2,-1.77,-19,4.83,2.67,5.3);
     }
     for(let i=0;i<2;i++){
       const x=i===0?-7.92:7.18;
       bud(0xf4db91,x,-1.71,-12.86,3.67,1.139,2.23);
       for(let k=0;k<4;k++){
         const h=.699+.458*cos(k*6+j);
         block(k%2?0xffc075:0xffedbb,x+k-1.54,h-.78,-13,.556,h,.746);
         add("cone",k%2?0xeb5841:0x2a94be,x+k-1.54,2*h-.42,-13,.949,.43,.96);
         block(0x3c76b4,x+k-1.54,2*h-1.07,-12.244,.133,.171,.015);
       }
     }
     G(-1.65+1.07*j,-1.18+.089*sin(t*1.46),-11.14,0,.35,.086*sin(t*1.5),1,()=>{
       box(0xff7444,0,0,0,.846,.129,.37);
       block(0xffeea3,0,.86,0,.033,.921,.034);
       add("cone",0xfff6e0,-.429,.924,0,.457,.714,.079,0,0,-.24);
       add("cone",0xff9f12,.36,.792,0,.338,.557,.078,0,0,.169);
       block(0xff4845,.174,1.602,0,.17,.092,.039);
       for(let i=0;i<7;i++)bud(0xfff4e2,i*.397-.873,-.091,.21*cos(i),.256,.045,.181);
     });
   });
   for(let i=0;i<6;i++){
     const z=-4.23+i*.817;
     bud(0xeec776,.46*sin(i*1.11),-.022,z,.47,.058,.299);
   }
   for(let j=0;j<73;j++){
     const x=4.37*sin(72.7*j),z=4.42*sin(731.7*j);
     if(absNear(x,z))continue;
     for(let i=-1;i<=1;i++)bud(j%2?0x78c236:0xabe743,x+i*.052,.048,z,.034,.108,.027,0,0,-i*.45);
     if(j%5===0)models.flower(x,.186,z,.42,0xfff8c2);
   }
 }
 function absNear(x,z){return seats.some(([a,b])=>hypot(x-a,z-b)<.96);}
 function spark(x,y,z,heart){
   effects.push({x,y,z,heart,age:0});
   if(effects.length>5)effects.shift();
   dirty=true;
 }
 function pet(d){
   d.jump=.54;spark(d.x,2.16*d.s,d.z,true);if(!window.PupSounds?.bark(d.id,{gap:.25}))sound(624+62*d.id);
 }
 function launch(x,z,n,gold){
   const bx=clamp(x,-3.71,3.79),bz=clamp(z,-.22,4.17);
   ball={x:bx,z:bz,n,gold,age:0,phase:0};
   lead.tx=bx;lead.tz=bz-.72;lead.wait=1.5;
   if(lead.tz<.01){lead.tx+=bx>0?-.77:.77;lead.tz=bz+.16;}
   dirty=true;sound(453);
 }
 function toss(x,y,n,gold){
   // The quiz sends virtual coordinates. Mouse and touch use ground-plane intersections.
   if(n!=null)launch((x-500)*.007,2.59,n,gold);
   else {
     // Keep free throws outside the garden plot and other pups' resting places.
     if(x<-1.69&&y>1.6)x=-1.59;
     for(const d of dogs.slice(1))if(hypot(x-d.x,y-d.z)<1.14){
       if(d.z<1.55)y=d.z+1.6;
       else x=d.x-1.45;
     }
     launch(x,y,null,gold);
   }
 }
 function move(d,dt){
   d.jump=Math.max(0,d.jump-dt);
   const dx=d.tx-d.x,dz=d.tz-d.z,dist=hypot(dx,dz);
   let face=-d.x*.131;
   d.run=0;
   if(dist>.001){
     const speed=d===lead&&ball?6.8:1.71;
     const scale=reduced?1:Math.min(1,dt*speed/dist);
     d.x+=dx*scale;d.z+=dz*scale;
     d.run=reduced?0:Math.min(1,dist*5);face=atan2(dx,dz);d.phase+=dt*speed*3.05;
   }else if(d===lead&&ball){
     if(!ball.phase){
       face=atan2(ball.x-d.x,ball.z-d.z);
       if(ball.age>.56){ball.phase=1;ball.end=ball.age+.236;sound(842);}
     }else if(ball.phase===1&&ball.age>=ball.end){
       ball.phase=2;d.tx=d.hx;d.tz=d.hz;
     }else if(ball.phase===2){
       pet(d);ball=null;
     }
   }else if(!reduced&&(d.wait-=dt)<0){
     d.tx=d.hx+(Math.abs(d.x-d.hx)>.1?0:.338*cos(t*3+d.id));
     d.tz=d.hz+.233*sin(t+d.id);
     d.wait=3.6+d.id*.71;
   }
   d.yaw+=atan2(sin(face-d.yaw),cos(face-d.yaw))*(reduced?1:Math.min(1,dt*10.6));
 }
 function toy(){
   if(!ball)return;
   const u=reduced?1:Math.min(1,ball.age/.53),v=ball.phase===2;
   const x=v?lead.x+.961*sin(lead.yaw):4.2*sin(yaw)*(1-u)+u*ball.x;
   const z=v?lead.z+.961*cos(lead.yaw):4.2*cos(yaw)*(1-u)+u*ball.z;
   const h=v?1.021:.309+(1-u)*(.4+7.34*u);
   const radius=ball.n==null?.298:.363;
   G(x,h,z,0,yaw,0,radius,()=>{
     ballShape(ball.gold?0xffb916:0xff344f,0,0,0,1,1,1,0,0,0,1);
     G(0,0,0,-pitch,0,0,1,()=>{
       if(ball.n==null){add("ring",0xffefc0,0,0,0,.99,.55,.99,.4,.4,t*5);return;}
       const digits=String(ball.n),ink=ball.gold?0x572314:0xfff7de;
       const segments=[63,6,91,79,102,109,125,7,127,111];
       for(let i=0;i<digits.length;i++){
         const cx=(i-(digits.length-1)/2)*.484;
         const pos=[[0,.364],[.177,.182],[.177,-.182],[0,-.364],[-.177,-.182],[-.177,.182],[0,0]];
         pos.forEach(([dx,dy],k)=>{
           if(segments[Number(digits[i])]&(1<<k))block(ink,cx+dx,dy,1.008,dx?.041:.20,dx?.19:.042,.023,0,0,0,4);
         });
       }
     });
   });
 }
 function draw(){
   landscape();
   sites.forEach(([x,z],i)=>G(x,0,z,0,[.202,-.177,.257][i],0,1,()=>{
     [models.home,models.play,models.garden][i](picks[i],t);
   }));
   for(const d of dogs){
     const lift=reduced?0:.456*sin(d.jump*PI/.54)+.052*d.run*Math.abs(sin(d.phase));
     models.dog(d.id,d.x,lift,d.z,d.yaw,d.s,t,d.run,d.phase,d.run*.27-.265);
   }
   toy();
   for(const fx of effects){
     const u=fx.age/.875;
     G(fx.x,fx.y+(reduced?.33:u*.92),fx.z,-pitch,yaw,0,1,()=>{
       for(let k=-1;k<=1;k++){
         const r=(1-u*u)*(fx.heart?.141:.118);
         G(k*(.38+u*.37),.316-Math.abs(k)*.23,0,0,0,0,Math.max(.002,r),()=>{
           if(fx.heart){
             for(const s of [-1,1])ballShape(0xff3465,s*.376,0,0,.61,.945,.43,0,0,-s*.63,4);
           }else for(let j=0;j<5;j++)bud(0xffef65,.5*sin(j*TAU/5),.5*cos(j*TAU/5),0,.419,.751,.36,0,0,-j*TAU/5,4);
         });
       }
     });
   }
   gl.draw(yaw,pitch,zoom,t);
   el.dataset.frames=String((+el.dataset.frames||0)+1);
 }
 function tick(now){
   if(done)return;
   const moving=dirty||ball||effects.length||dogs.some(d=>d.jump>0||d.x!==d.tx||d.z!==d.tz);
   if((!reduced||moving)&&(dirty||now-prev>=(moving?28:55))){
     const dt=prev?Math.min(.105,(now-prev)/1000):0;
     prev=now;
     if(!reduced)t+=dt;
     if(ball)ball.age+=dt;
     dogs.forEach(d=>move(d,dt));
     for(let i=effects.length-1;i>=0;i--)if((effects[i].age+=dt)>.875)effects.splice(i,1);
     draw();dirty=false;
   }
   frame=requestAnimationFrame(tick);
 }
 function resize(){
   const width=clamp(Math.round(el.clientWidth*Math.min(2,devicePixelRatio||1)),450,990);
   if(width!==el.width){el.width=width;el.height=Math.round(width*1.25);}
   dirty=true;
 }
 function hit(x,y){
   const hits=[];
   function target(a,h,b,r,doIt){
     const [sx,sy,depth]=gl.screen(a,h,b);
     const dist=hypot(x-sx,(y-sy)*1.25);
     if(dist<r*zoom*1.78/depth)hits.push({depth,doIt});
   }
   for(const d of dogs)for(const h of [.51,1.4])target(d.x,d.s*h,d.z,.873*d.s,()=>pet(d));
   sites.forEach(([a,b],i)=>{
     for(const h of (i===2?[.51]:[.7,1.84]))target(a,h,b,i===2?1.106:1.638,()=>tab(i));
   });
   if(hits.length){hits.sort((a,b)=>a.depth-b.depth)[0].doIt();return;}
   const dx=(x-.5)*10.08/zoom,dy=(.5-y)*12.6/zoom;
   const f=(1.02+18*sin(pitch))/(18*sin(pitch)-dy*cos(pitch));
   const side=dx*f,forward=18*cos(pitch)*(1-f)-dy*sin(pitch)*f;
   tab(-1,side*cos(yaw)+forward*sin(yaw),forward*cos(yaw)-side*sin(yaw));
 }
 function control(action){
   if(action==="reset"){yaw=0;pitch=.66;zoom=1;}
   if(action==="zoom")zoom=zoom===1?1.29:1;
   if(action==="left")yaw-=PI/6;
   if(action==="right")yaw+=PI/6;
   document.getElementById("vZoom").setAttribute("aria-pressed",zoom!==1);
   dirty=true;
 }
 listen(camera,"click",e=>{const b=e.target.closest("button");if(b)control(b.dataset.view);});
 listen(el,"pointerdown",e=>{
   if(!e.isPrimary)return;
   el.setPointerCapture(e.pointerId);
   drag={x:e.clientX,y:e.clientY,yaw,pitch,active:false};
 });
 listen(el,"pointermove",e=>{
   if(!drag||!e.isPrimary)return;
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
   if(!drag.active&&hypot(dx,dy)<7)return;
   drag.active=true;
   yaw=drag.yaw-dx*4.34/el.clientWidth;
   pitch=clamp(drag.pitch+dy*1.41/el.clientHeight,.343,1.16);dirty=true;
 });
 listen(el,"pointerup",e=>{
   if(!drag||!e.isPrimary)return;
   const r=el.getBoundingClientRect();
   if(!drag.active)hit((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height);
   drag=null;
 });
 listen(el,"pointercancel",()=>{drag=null;});
 listen(el,"keydown",e=>{
   if(e.key==="Enter"||e.key===" "){e.preventDefault();tab(-1,1.36,1.39);}
   const action={ArrowLeft:"left",ArrowRight:"right",Home:"reset","+":"zoom"}[e.key];
   if(action){e.preventDefault();control(action);}
 });
 function stop(){
   if(done)return;
   done=true;cancelAnimationFrame(frame);observer.disconnect();input.abort();camera.hidden=true;gl.dispose();
 }
 let backup;
 listen(el,"webglcontextlost",e=>{e.preventDefault();stop();backup=fallback();});
 const observer=new ResizeObserver(resize);observer.observe(el);
 control("reset");resize();tick(performance.now());
 return {toss(...args){if(backup)backup.toss(...args);else toss(...args);},
   celebrate(i){if(backup)return backup.celebrate(i);const [x,z]=sites[i];spark(x,2,z,false);},
   stop(){stop();backup?.stop();}};
}
window.PupWorld={start};
})();
