(() => {
"use strict";
const {PI,sin,cos,hypot,atan2}=Math,TAU=PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const sites=[[-2.4,-2.47],[2.42,-2.37],[-3.01,3.06]];
const seats=[[-.53,3.27],[-2.08,.49],[.68,.14],[2.63,2.62]];
// 12-16 village pups are the Pizza Lounge paintings on depth-tested camera-facing quads (pack order Olive, Dough, Roni, Cheddar).
// h standing height in world units (Dough 100, Olive 70, Cheddar 57, Roni 48, as in scene.js), walk/chase top speeds, acc acceleration, gap seconds between strolls, bob step height, br breath rate.
const BREED=[
 {h:2.05,walk:1.25,chase:5.4,acc:9,gap:11,bob:.03,br:1.9},
 {h:2.9,walk:1.2,chase:4.5,acc:6,gap:15,bob:.04,br:1.3},
 {h:1.4,walk:2.5,chase:6.4,acc:14,gap:6,bob:.06,br:2.9},
 {h:1.65,walk:1.5,chase:4.1,acc:8,gap:0,bob:.05,br:2.3}
];
// [picture, height relative to standing, 1 if the picture faces right / -1 if left]
const PAINTINGS=[
 {idle:["olive_sit",1,1],move:["olive_sneak",.82,1],pet:["olive_loaf",.62,1]},
 {idle:["dough_wag",1,1],move:["dough_junior_run",.8,-1],pet:["dough_pet",1,-1],rest:["dough_pet",1,-1]},
 {idle:["roni_nip",1,1],move:["roni_run",.8,1],pet:["roni_jump",1.25,1]},
 {idle:["cheddar_sit",1,1],move:["cheddar_baby_run",.8,1],carry:["cheddar_ball",.8,1],pet:["cheddar_flop",.6,-1],rest:["cheddar_flop",.6,-1]}
];
// Two extra transparent run paintings, loaded here; a missing one falls back to the pup's idle picture.
const RUN=["dough_junior_run","cheddar_baby_run"];
const SPRITE_VS=`#version 300 es
layout(location=0) in vec2 corner;
uniform mat4 camera,sun;
out highp vec3 garden;
uniform vec3 base,axisX,axisY,bias;
uniform vec4 uv;
uniform float flatDepth;
out vec2 st,q;
void main(){
 gl_Position=camera*vec4(base+axisX*corner.x+axisY*corner.y,1.);
 // The whole picture sorts at its feet, so it hides behind furniture but never sinks into the lawn.
 vec4 f=camera*vec4(base+bias,1.);
 if(flatDepth>0.)gl_Position.z=f.z/f.w*gl_Position.w;
 // Test sunlight on an upright body, independent of the camera tilt.
 vec3 point=base+axisX*corner.x+vec3(0.,.04+length(axisY)*corner.y,0.);
 garden=(sun*vec4(point,1.)).xyz*.5+.5;
 st=uv.xy+uv.zw*vec2(corner.x+.5,1.-corner.y);
 q=vec2(corner.x*2.,corner.y*2.-1.);
}`;
const SPRITE_FS=`#version 300 es
precision mediump float;
uniform sampler2D art;
uniform highp sampler2DShadow depths;
uniform highp vec4 uv;
in highp vec3 garden;
uniform float shade;
in vec2 st,q;
out vec4 color;
void main(){
 if(shade<0.){
   float coverage=textureLod(art,st,2.5).a;
   color=vec4(vec3(.025,.036,.049),1.)*(coverage*(-shade)*(.245-.084*q.y));return;
 }
 if(shade>0.){
   // The bottom of the pose tells us where each paw meets the lawn.
   vec2 foot=vec2(.6*q.x,.36*(.22-.5*q.y));
   vec2 sampleUV=clamp(vec2(.5+foot.x,.965-foot.y),.01,.99);
   float paw=textureLod(art,uv.xy+uv.zw*sampleUV,2.6).a;
   float soft=1.-smoothstep(.05,1.,length((foot-vec2(0.,.045))/vec2(.6,.15)));
   float edges=(1.-smoothstep(.44,.54,abs(foot.x)))*smoothstep(-.06,-.005,foot.y)
     *(1.-smoothstep(.12,.22,foot.y));
   color=vec4(vec3(.025,.036,.049),1.)*shade*(.24*soft+.45*paw*edges);return;
 }
 vec4 c=texture(art,st);
 if(c.a<.02)discard;
 float light=texture(depths,garden-vec3(0.,0.,.001));
 float bounce=1.-smoothstep(-1.,.15,q.y);
 c.rgb*=mix(vec3(.8,.86,.94),vec3(1.),light)*mix(vec3(1.),vec3(.95,.99,.89),bounce);
 color=c;
}`;
function start(el,id,picks,tab,sound,fallback,pictures){
 let gl;
 // Both the painted pups and the rigid fallback skip the joint shader.
 try{gl=PupGL.create(el,{shadowEvery:2,sceneryOnly:true,seaLevel:-1.324,lens:true});}catch(e){console.warn("3D initialization",e.message);}
 if(!gl)return fallback();
 const {add,group:G}=gl,models=PupModels(gl);
 const ballShape=(...a)=>add("ball",...a),bud=(...a)=>add("bud",...a),box=(...a)=>add("box",...a);
 const block=(...a)=>add("tile",...a);
 let yaw=0,pitch=.66,zoom=1,t=0,frame,prev=0,drag,ball,done=false,dirty=true;
 const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
 const input=new AbortController(),listen=(o,n,f)=>o.addEventListener(n,f,{signal:input.signal});
 const camera=document.getElementById("vCamera");
 camera.hidden=false;el.dataset.renderer="webgl2";
 const dogs=seats.map(([x,z],i)=>({x,z,hx:x,hz:z,tx:x,tz:z,id:(i+id)%4,s:[.9,1.12,.66,.78][(i+id)%4],
   yaw:-x*.131,wait:4+3.1*i,phase:0,jump:0,run:0,v:0,hold:0,rest:0,dir:x<0?1:-1,flip:x<0?1:-1,
   hop:0,hops:0,cue:0,watch:0,spin:0,spinT:0}));
 const lead=dogs[0],effects=[];
 // One small visitor follows the ball in ground coordinates. Reuse the existing
 // camera and tick, with no additional WebGL context, texture or storage reads.
 const village=document.getElementById("village"),visitor=document.getElementById("dogGuest"),album=document.getElementById("dogBook");
 let pup,stature,gifts;
 let play=0,nextPlay=4.5,pace=0,pause=0,hello=0,friend=0;
 let gx=1.16,gz=3.68,gu=.64,stride=0,dir=-1,rest=0,lastGuest="",vw=0,vh=0;
 // Opening a pack or inviting another dog replaces the guest while this scene is paused.
 function syncVisitor(){
   gifts=window.ZBook?.view().pages||[];
   const old=pup;
   pup=visitor&&!visitor.hidden?visitor.querySelector(".db-pup"):null;
   friend=+(visitor?.dataset.bond||0);
   if(pup!==old){
     play=rest=pace=pause=0;
     gx=1.16;gz=3.68;
     if(pup&&!reduced&&friend<2){gx=.84;gz=2.32;hello=1.8;}
     else hello=0;
     nextPlay=friend>=2?2.7:5;
     if(friend===6&&!reduced)lead.hop=.4;
   }
   if(pup){
     stature=clamp(.68+ZBreeds.dogs[+pup.dataset.breed][2]*.0066,.79,1.15);
     ZBreeds.prepare(visitor);
   }
   dirty=true;
 }
 syncVisitor();
 if(album)listen(album,"close",syncVisitor);
 if(visitor)listen(visitor,"guest-bond",()=>{
   friend=+visitor.dataset.bond;
   if(friend===2)nextPlay=1;
   if(friend===6){spark(gx,1.72,gz,true);if(!reduced)lead.hop=.4;}
 });
 // A short invitation and a chase in two lanes. Only the resident owns the ball and earns fetch credit.
 function playmates(dt){
   if(!pup||reduced)return;
   if(ball||visitor.dataset.care||lead.hold||drag||village.classList.contains("solving")){
     hello=0;
     if(play&&!ball&&!lead.hold){lead.tx=lead.hx;lead.tz=lead.hz;}
     play=0;nextPlay=6;
     return;
   }
   hello=Math.max(0,hello-dt);
   if(!play){
     if((nextPlay-=dt)>0||lead.rest||lead.v||hypot(lead.x-lead.tx,lead.z-lead.tz)>.001)return;
     play=.001;
     lead.dir=1;lead.hop=.4;
   }
   const before=play;
   play+=dt;
   if(before<.12&&play>=.12){lead.tx=-1.08;lead.tz=1.55;}
   if(before<1.22&&play>=1.22){
     lead.tx=lead.hx;lead.tz=lead.hz;
     dogs[3].dir=-1;dogs[3].hop=.4;
   }
   if(play>2.42){play=0;nextPlay=13+Math.random()*6;lead.wait=4;}
 }
 function follow(dt){
   if(!pup)return;
   const care=visitor.dataset.care;
   if(care)pause=.45;
   else pause=Math.max(0,pause-dt);
   if(!ball&&!play&&!hello&&!pause&&rest>1.1&&!dirty&&hypot(gx-1.16,gz-3.68)<.001)return;
   const chase=ball&&ball.n==null&&ball.phase!==2&&!reduced;
   // Leave a clear lane for the returning ball carrier. The guest starts first on
   // the way out, waits for its friend to turn, then bounds back alongside.
   const out=play>0&&play<1.52;
   let tx=out?.52:1.16,tz=out?2.04:3.68;
   if(chase){
     // Stay inside the space between the garden and the dog at the right.
     // On a rightward throw, let the carrier cross first, then run on its left.
     const right=ball.x>.42;
     tx=clamp(ball.x+(right?-1.55:1.55),-.95,1.15);
     tz=clamp(ball.z+.52,1.68,4.05);
     if(right&&ball.age<.18){tx=gx;tz=gz;}
     else if(right&&ball.z>2.45)tz=1.67;
   }
   const dx=tx-gx,dz=tz-gz,dist=hypot(dx,dz);
   const speed=hello?(hello>1.52?0:1.04):(chase?5.9:play?4.5:3.9)/Math.sqrt(stature);
   pace=pause?0:Math.min(speed,pace+dt*15,Math.sqrt(24*dist));
   const advance=Math.min(dist,dt*pace);
   if(dist>0){gx+=dx*advance/dist;gz+=dz*advance/dist;}
   const [u,v,depth]=gl.screen(gx,0,gz);
   let pose="sit",lift=0;
   if(advance>.001){
     if(Math.abs(u-gu)>.0005)dir=u<gu?-1:1;
     stride=(stride+advance/(1.55*stature))%1;
     rest=0;
     if(pace>1.6&&stride>.24&&stride<.8){
       pose="run";
       const q=(stride-.24)/.56;
       lift=4*q*(1-q)*.13;
     }else pose="step";
   }else{
     rest+=dt;
     if(!reduced&&!pause&&(play||rest<.55))pose="step";
     else dir=u>.5?-1:1;
   }
   gu=u;
   const scale=stature*clamp(magnification()*15.8/depth,.65,1.18);
   const transform="translate3d("+((u-.5)*vw).toFixed(1)+"px,"+(v*vh).toFixed(1)+"px,0) translate(-50%,-100%) scale("+scale.toFixed(3)+")";
   if(lastGuest!==transform){visitor.style.transform=transform;lastGuest=transform;}
   ZBreeds.pose(pup,pose,dir);
   // A friend picks up the practice ball and drops it at the resident’s feet.
   const carrying=friend>=2&&play>1.35&&play<2.15;
   if(pup.hasAttribute("data-carry")!==carrying)pup.toggleAttribute("data-carry",carrying);
   if(lift||pup.style.translate)pup.style.translate=lift?"0 "+(-lift*100).toFixed(1)+"%":"";
 }

 // 12-16 growth after Grown (pack/growth.js ZGrowth): rank 0-5 and bond per pup id, re-read every 2 s, never per frame.
 // Rank shows as small gear on the painted pup (1 leather collar + brass tab, 2 harness, 3 own scarf, 4 stitched badge,
 // 5 breed emblem) and as behaviour: watching a throw, the pack's hop wave for a Captain, a victory trick for a Champion.
 const rank=[0,0,0,0],bond=[0,0,0,0],ANCHOR=window.PupLounge?.anchor||{};
 const WEB=[0x2f5d46,0x27406e,0x7a4a2a,0x8a5a2b],SCARF=[0x9a6fd0,0xf0b23a,0x2fb5a5,0x4aa6ea];
 let rankAt=-1e9;
 function ranks(now){
   if(now-rankAt<2000)return;rankAt=now;
   for(let i=0;i<4;i++){
     const v=window.ZGrowth?.view?.(i),r=v&&v.stage>=2?clamp(v.rank|0,0,5):0;
     if(r!==rank[i]){rank[i]=r;dirty=true;}
     bond[i]=v?v.bond|0:0;
   }
 }
 // Lounge paintings: 11 poses shrunk once into a 1024x768 premultiplied atlas on the shared WebGL2 context.
 const g=el.getContext("webgl2");
 let art=null;
 const POSE=PAINTINGS.map(p=>({...p}));
 function releaseArt({tex,buffer,vao,program}){
   g.deleteTexture(tex);g.deleteBuffer(buffer);g.deleteVertexArray(vao);g.deleteProgram(program);
 }
 function buildArt(pics){
   if(!pics[RUN[0]]?.naturalWidth)POSE[1].move=POSE[1].idle;
   if(!pics[RUN[1]]?.naturalWidth)POSE[3].move=POSE[3].idle;
   if(!pics.olive_loaf)POSE[0].pet=["olive_belly",.92,1];
   const names=[...new Set(POSE.flatMap(p=>Object.values(p).map(v=>v[0])))],C=256;
   // Never more than 12 cells: with both run pictures the two smallest runners share the last cell, one half each.
   const half=names.length>12?["roni_run",RUN[1]]:[],full=names.filter(n=>!half.includes(n)),slot={};
   full.forEach((n,i)=>{slot[n]=[(i%4)*C,(i>>2)*C,C,C];});
   half.forEach((n,i)=>{slot[n]=[3*C,2*C+i*C/2,C,C/2];});
   const cv=document.createElement("canvas");cv.width=4*C;cv.height=3*C;
   const cx=cv.getContext("2d",{willReadFrequently:true});
   names.forEach(n=>{
     const im=pics[n];if(!im)throw Error("missing "+n);
     const [X,Y,W,H]=slot[n],k=Math.min((W-20)/im.naturalWidth,(H-(H<C?16:20))/im.naturalHeight),w=im.naturalWidth*k,h=im.naturalHeight*k;
     cx.drawImage(im,X+(W-w)/2,Y+(H-h)/2,w,h);
   });
   // Trim each cell to its painted pixels so heights are exact and the feet sit on the anchor.
   const px=cx.getImageData(0,0,cv.width,cv.height).data,rect={};
   names.forEach(n=>{
     const [X,Y,W,H]=slot[n];let x0=W,x1=0,y0=H,y1=0;
     for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(px[((Y+y)*cv.width+X+x)*4+3]>24){
       if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
     }
     if(x1<x0)throw Error("empty "+n);
     const w=x1-x0+3,h=y1-y0+3;
     rect[n]={uv:[(X+x0-1)/cv.width,(Y+y0-1)/cv.height,w/cv.width,h/cv.height],ar:w/h};
   });
   const program=g.createProgram(),sh=[[g.VERTEX_SHADER,SPRITE_VS],[g.FRAGMENT_SHADER,SPRITE_FS]].map(([type,src])=>{
     const s=g.createShader(type);g.shaderSource(s,src);g.compileShader(s);g.attachShader(program,s);return s;
   });
   g.linkProgram(program);sh.forEach(s=>g.deleteShader(s));
   if(!g.getProgramParameter(program,g.LINK_STATUS)){
     const log=g.getProgramInfoLog(program);g.deleteProgram(program);throw Error(log);
   }
   const U={};
   for(const n of ["camera","sun","depths","base","axisX","axisY","bias","uv","flatDepth","shade","art"])U[n]=g.getUniformLocation(program,n);
   g.useProgram(program);g.uniform1i(U.art,7);
   g.uniform1i(U.depths,0);g.uniformMatrix4fv(U.sun,false,gl.sunMatrix);
   const vao=g.createVertexArray(),buffer=g.createBuffer(),tex=g.createTexture();
   const sheet={rect,program,U,vao,buffer,tex,cull:g.isEnabled(g.CULL_FACE)};
   let complete=false;
   try{
     if(g.getError()!==g.NO_ERROR||!vao||!buffer||!tex)return null;
     g.bindVertexArray(vao);g.bindBuffer(g.ARRAY_BUFFER,buffer);
     g.bufferData(g.ARRAY_BUFFER,new Float32Array([-.5,0,.5,0,-.5,1,.5,1]),g.STATIC_DRAW);
     g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);
     g.activeTexture(g.TEXTURE7);g.bindTexture(g.TEXTURE_2D,tex);
     g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
     g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,cv);
     if(g.getError()!==g.NO_ERROR)return null;
     g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
     g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);
     g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);
     g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
     g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAX_LEVEL,3);
     g.generateMipmap(g.TEXTURE_2D);
     // The driver reports texture exhaustion without throwing. A failed atlas
     // must not turn the pups into black rectangles or disable the water pass.
     complete=g.getError()===g.NO_ERROR;
     return complete?sheet:null;
   }finally{
     g.bindVertexArray(null);
     g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
     g.activeTexture(g.TEXTURE7);g.bindTexture(g.TEXTURE_2D,null);g.activeTexture(g.TEXTURE0);
     cv.width=cv.height=0;
     if(!complete)releaseArt(sheet);
   }
 }
 el.dataset.pupArt="fallback";
 // Both renderers share a decoded pack. Show the painted pups from frame one.
 if(g&&gl.camera&&pictures){
   try{
     art=buildArt(pictures);
     if(art)el.dataset.pupArt="ready";
   }catch(e){console.warn("village pup art",e.message);}
 }
 function poseOf(d){
   const P=POSE[d.id];
   if(d.v>.05)return P.carry&&d===lead&&ball&&ball.phase===2&&plainBall()?P.carry:P.move;
   if(d.hold>0)return P.pet;
   if(d.rest>0&&P.rest)return P.rest;
   return P.idle;
 }
 // Cheddar's running picture already holds a red ball, so the 3D ball is hidden while it carries a plain one home.
 function plainBall(){return ball&&!ball.gold&&ball.n==null;}
 // Picture, height, step lift and breath of a painted pup this frame; the rank gear rides the same numbers.
 function stance(d){
   const P=poseOf(d),B=BREED[d.id];
   let lift=0,sy=1;
   if(!reduced){
     if(d.id===2&&d.hold>0)lift=.5*sin(d.jump*PI/.54);
     else if(d.jump>0)sy+=.05*sin(d.jump*TAU/.54);
     if(d.v>.05)lift+=(P[0]==="cheddar_sit"?.2:B.bob)*Math.abs(sin(d.phase*.35));
     else sy+=.012*sin(t*B.br+d.id);
     if(d.hop>0)lift+=.16*B.h*sin(d.hop*PI/.4);
   }
   return {d,P,r:art.rect[P[0]],lift,sy,h:B.h*P[1]};
 }
 // Rank gear: flat unlit shapes on the picture's chest point (lounge.js ANCHOR), a little nearer the camera than the
 // picture's depth so the painting never hides them. At most 11 instances per pup; pictures without a chest point show none.
 function gear(d){
   const k=rank[d.id];if(!k)return;
   const {P,r,lift,sy,h}=stance(d),A=ANCHOR[P[0]];if(!A)return;
   const c=cos(yaw),s=sin(yaw),a=cos(pitch),b=sin(pitch),f=d.flip*P[2]<0?-1:1;
   const ox=(A[0]-.5)*h*r.ar*f,oy=(1-A[1])*h*sy,n=.45,id=d.id;
   G(d.x+c*ox-b*s*oy+a*s*n,lift+a*oy+b*n,d.z-s*ox-b*c*oy+a*c*n,-pitch,yaw,0,A[3]*h*1.3,()=>{
     // x to the picture's right, y up, z to the camera; unit = about half a neck width
     const side=A[2]*f,X=1.5*side,bb=(A[2]||1)*f,web=WEB[id];
     const bar=(col,x0,y0,x1,y1,wd,z)=>block(col,(x0+x1)/2,(y0+y1)/2,z,hypot(x1-x0,y1-y0)/2,wd,.03,0,0,atan2(y1-y0,x1-x0),4);
     if(k>=2){
       if(side){bar(web,0,.1,X,-1.1,.2,0);bar(web,X,-.05,X,-1.75,.2,0);}
       else{bar(web,-1.15,.25,0,-1,.19,0);bar(web,1.15,.25,0,-1,.19,0);bar(web,0,-1,0,-1.9,.19,0);}
     }
     bar(0x6b4226,-.55,.32,.55,.32,.16,.04);
     if(k>=3){add("cone",SCARF[id],bb*.8,-.15,.08,.5,.55,.04,0,0,PI,4);ballShape(SCARF[id],bb*.4,.42,.1,.2,.2,.08,0,0,0,4);}
     if(k>=4){
       const x=side?X:0,y=side?-.95:-1.45,gold=0xe2b23c;
       ballShape(0xf2e6c8,x,y,.1,.46,.46,.05,0,0,0,4);
       add("ring",k>4?gold:web,x,y,.14,.38,.3,.38,PI/2,0,0,4);
       if(k<5)ballShape(SCARF[id],x,y,.16,.14,.14,.03,0,0,0,4);
       else if(id===0)block(gold,x,y,.16,.17,.17,.02,0,0,PI/4,4);
       else if(id===1){block(gold,x,y+.08,.16,.2,.12,.02,0,0,0,4);add("cone",gold,x,y-.14,.16,.2,.11,.02,0,0,PI,4);}
       else if(id===2)add("cone",gold,x,y,.16,.22,.24,.02,0,0,0,4);
       else for(const q of [-1,1])ballShape(gold,x+q*.1,y,.16,.12,.2,.02,0,0,-q*.63,4);
     }
     ballShape(0xe0aa3e,0,-.28,.12,.3,.3,.05,0,0,0,4);
     add("ring",0x9a6f1f,0,-.28,.15,.27,.25,.27,PI/2,0,0,4);
   });
 }
 function sprites(){
   const {U}=art,c=cos(yaw),s=sin(yaw),a=cos(pitch),b=sin(pitch);
   g.useProgram(art.program);
   g.uniformMatrix4fv(U.camera,false,gl.camera().matrix);
   g.activeTexture(g.TEXTURE7);g.bindTexture(g.TEXTURE_2D,art.tex);
   g.bindVertexArray(art.vao);
   if(art.cull)g.disable(g.CULL_FACE);
   g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);
   const list=dogs.map(d=>{const o=stance(d);o.depth=gl.screen(d.x,0,d.z)[2];return o;}).sort((p,q)=>q.depth-p.depth);
   // Soft contact shadows first, without writing depth.
   g.depthMask(false);g.uniform1f(U.flatDepth,0);
   for(const {d,P,r,lift,h,sy} of list){
     const wide=h*r.ar*(d.flip*P[2]<0?-1:1);
     g.uniform1f(U.shade,-(1-Math.min(.72,lift)));
     g.uniform4fv(U.uv,r.uv);
     g.uniform3f(U.base,d.x+.56*lift,.018,d.z-.38*lift);
     g.uniform3f(U.axisX,wide*.56,0,wide*.83);
     g.uniform3f(U.axisY,.56*h*sy,0,-.38*h*sy);
     g.drawArrays(g.TRIANGLE_STRIP,0,4);
     // Orient the small contact patch with the painting, keeping it flat on the grass.
     const dp=h*sy*.36/b;
     g.uniform1f(U.shade,1-Math.min(.75,lift*2));
     g.uniform3f(U.base,d.x-s*dp*.72,.026,d.z-c*dp*.72);
     g.uniform3f(U.axisX,c*wide*1.2,0,-s*wide*1.2);
     g.uniform3f(U.axisY,s*dp,0,c*dp);
     g.drawArrays(g.TRIANGLE_STRIP,0,4);
   }
   g.depthMask(true);g.uniform1f(U.flatDepth,1);g.uniform1f(U.shade,0);
   g.uniform3f(U.bias,.35*a*s,.35*b,.35*a*c);
   for(const {d,P,r,lift,sy,h} of list){
     const w=h*r.ar*(d.flip*P[2]<0?-1:1),hh=h*sy; // turns snap, never a squeezed in-between frame
     g.uniform4fv(U.uv,r.uv);
     g.uniform3f(U.base,d.x,lift,d.z);
     g.uniform3f(U.axisX,c*w,0,-s*w);
     g.uniform3f(U.axisY,-b*s*hh,a*hh,-b*c*hh);
     g.drawArrays(g.TRIANGLE_STRIP,0,4);
   }
   g.disable(g.BLEND);if(art.cull)g.enable(g.CULL_FACE);
   g.bindVertexArray(null);g.bindTexture(g.TEXTURE_2D,null);g.activeTexture(g.TEXTURE0);
 }
 function landscape(){
   // Sunlit Portuguese cove garden. Materials: 2 grass, 3 sea, 5 wood, 8 stone, 9 leaf. Mostly 12-triangle tiles.
   const rnd=n=>{const v=sin(n*127.1+3.7)*43758.5453;return v-Math.floor(v);};
   const cone=(...a)=>add("cone",...a);
   // Leaf card: alpha-cutout quad centred at x,y,z with half extents w,h, facing +Z before ry/rx/rz.
   // Mats: 10 olive leaves, 11 cypress, 12 pine boughs, 13 almond blossom, 14 geranium, 15 lavender, 16 daisies, 17 grass.
   const sp=(m,x,y,z,w,h,ry=0,rx=0,rz=0,c=0xffffff)=>add("sprig",c,x,y,z,w,h,w,rx,ry,rz,m);
   block(0x5b9bbd,0,-1.41,0,48,.086,48,0,0,0,3);
   box(0x9c8b76,0,-.89,0,6.68,.753,6.56,0,0,0,8);
   box(0xd8c7a0,0,-.71,0,6.66,.325,6.56);
   box(0x8fae6b,0,-.249,0,6.55,.249,6.43,0,0,0,2);
   // Boulders where the plot meets the water.
   for(let k=0;k<14;k++){
     const a=k*TAU/14+.3*rnd(k),r=7.5+.5*rnd(k+40);
     bud(k%3?0xa39683:0x8f8474,clamp(r*cos(a),-6.95,6.95),-1.27,clamp(r*sin(a),-6.85,6.85),
       .45+.45*rnd(k+9),.22+.3*rnd(k+17),.4+.35*rnd(k+23),0,a*3,0,8);
   }
   // A closed ring above the far shore. Its colour varies continuously
   // with azimuth even where neighbouring panels touch.
   for(let i=0;i<12;i++){
     const a=TAU*i/12;
     block(0xffffff,36.5*sin(a),11,36.5*cos(a),9.86,13,.035,0,a,0,20);
   }
   // Layered headlands: warm and near, paler and bluer with distance. All stay below the horizon.
   const TONE=[[0xc4a882,0xb09674,0xd6bf9c,0x8a9a66],[0xb8a88e,0xa8997f,0xc9bca4,0x93a27a],[0xaab0b0,0x9fa6a8,0xb6bcbc,0x9dab9c]];
   // Each headland: overlapping flattened rock domes sunk into the water, a turf cap, cypress spires and pine groves.

   function headland(x,z,w,h,d,ry,tone,n){
     const [rock,step,band,turf]=TONE[tone],q=i=>rnd(n*13+i)-.5;
     G(x,-1.33,z,0,ry,0,1,()=>{
       bud(rock,0,h*.5,0,w,h,d,0,0,0,8);
       bud(step,w*(.55+.2*q(3)),h*.3,d*.3,w*.6,h*.62,d*.75,.1*q(4),.6,.16,8);
       if(tone<2)bud(band,-w*(.6+.2*q(5)),h*.22,d*.25,w*.55,h*.5,d*.7,0,-.5,-.14,8);
       if(!tone)bud(band,w*.3*q(6),h*.05,d*.8,w*.75,h*.2,d*.5,0,.6*q(7),0,8); // wave-washed shelf
       bud(turf,w*.2*q(8),h*1.15,-d*.08,w*.7,h*.45,d*.68,0,.5*q(9),0,2);
       for(let i=0,m=4-tone;i<m;i++){
         const u=.9*q(20+i),v=.7*q(30+i),y=h*(.45+1.05*Math.sqrt(1-u*u-v*v)),s=.75+.5*rnd(n+i);
         if(i||tone>1)sp(11,u*w,y+.42*s,v*d,.32*s,.62*s,ry*.18+.46*q(50+i),-.24,.1*q(40+i),0xd1e4dd);
         else sp(12,u*w,y+.24*s,v*d,.77*s,.53*s,0,-.5,0,0xdae5bf);
       }
     });
   }
   // Left and right arms frame the bay; the middle stays open sea.
   [[-19,-9,3.6,1.3,2.8,.5,0],[-15,-13.5,3.8,1.1,2.6,.3,0],[-10.5,-16.5,3.2,.8,2.3,.1,0],[15,-17,3.2,.8,2.2,-.4,0],
     [-11,-22.5,5,1.5,3,.1,1],[11.5,-22.5,4.5,1.1,2.8,-.2,1],[19,-20,3.2,.8,2.1,-.4,1],[-24,15,5,1.4,2.8,1.1,1],
     [-21,-28,8,1.7,3,.2,2],[-2,-31,9,1.1,3,0,2],[15,-29,8,1.2,3,-.2,2],[27,5,4,.8,2.4,1.4,2],[9,28,6,1,2.6,.1,2]
   ].forEach((c,n)=>headland(...c,n));
   // Lighthouse islet off the left point: ivory tower, terracotta cap.
   G(-6.6,-1.33,-14.6,0,.4,0,1,()=>{
     bud(0xb09674,0,.12,0,1.5,.5,1.1,0,0,.05,8);
     bud(0xc4a882,.9,.05,.4,.9,.32,.7,0,.7,-.1,8);
     bud(0xd6bf9c,-.8,.02,.5,.8,.22,.6,0,-.4,0,8);
     bud(0x8a9a66,-.1,.42,-.05,.95,.24,.7,0,.2,0,2);
     G(.1,.55,0,0,0,0,1.25,()=>{
       bud(0xf1e9d6,0,.35,0,.2,1,.2);
       block(0xe6dcc4,0,1.1,0,.18,.03,.18);
       block(0xf6e7a8,0,1.23,0,.1,.1,.1);
       cone(0xc8643c,0,1.47,0,.2,.14,.2);
     });
   });
   // Cove beach: low sand domes lapping out of the water instead of a flat sheet.
   bud(0xe6d8b6,-12.3,-1.36,-12,2.3,.1,1,0,.3,0);
   bud(0xeee2c4,-11.2,-1.37,-13.2,1.6,.1,.8,0,-.2,0);
   bud(0xd9c9a4,-13.6,-1.37,-11,1.4,.09,.7,0,.6,0);
   // Shore rocks and scrub round off the square plot: a boulder and mound on each corner, ledges along each side.
   for(let j=0;j<4;j++)G(0,0,0,0,j*PI/2,0,1,()=>{
     const n=j*17+200;
     bud(j&1?0xa39683:0x978a78,6.45,-.78,-6.35,.9+.15*rnd(n),.74,.85+.15*rnd(n+1),0,.8+.3*rnd(n+2),.1,8);
     for(const a of [.3,1.9])sp(10,6.24,.18,-6.16,.63,.35,a,-.5,0,0xb3cf99);
     sp(17,6.3,.34,-6.2,.42,.26,.8+j,-.15);
     sp(16,6.15,.3,-6.05,.3,.2,2.2+j,-.1);
     for(let i=0;i<3;i++){
       const k=n+i*5;
       bud(i&1?0x8f8474:0xa89b88,-4.4+3.3*i+1.2*(rnd(k+4)-.5),-1+.35*rnd(k+5),-6.6-.15*rnd(k+6),
         .9+.5*rnd(k+7),.5+.3*rnd(k+8),.5+.25*rnd(k+9),0,3*rnd(k+10),.3*(rnd(k+11)-.5),8);
     }
     // Staggered turf and weathered ledges interrupt the straight cut of the lawn.
     for(let i=0;i<10;i++){
       const k=n+340+i*9,x=(i-4.5)*1.28+.47*(rnd(k)-.5),z=-6.41-.35*rnd(k+1);
       const w=.7+.58*rnd(k+2);
       bud(i%3?0xb19779:0xd6bd99,x,-.56,z-.08,w,.28+.31*rnd(k+3),.33+.34*rnd(k+4),.1,.6*rnd(k+5),.35*(rnd(k+6)-.5),8);
       bud(i&1?0x7a9f60:0x92af6b,x+.19,-.193,z+.34,1.29*w,.21+.105*rnd(k+8),.43+.15*rnd(k+7),.14,.2,.108*(rnd(k+2)-.5),2);
       if(i%3===0)bud(0xa89479,x-.13,-.32,z-.2,.63,.31,.41,-.2,.45,-.22,8);
       if(i%3!==0)sp(i&1?17:16,x+.21,.18,z+.21,.31,.25,2.2*k,-.1,.15,0xeef8d1);
     }
     const edgeX=-2+4*rnd(n+30);
     for(const side of [-1,1]){
       sp(10,edgeX+side*.19,.28,-6.24,.43,.32,side*.75,-.082,.22*side,0xa8cea7);
       sp(side>0?16:15,edgeX+side*.36,.25,-6.16,.34,.28,j+.5*side,-.1);
     }
   });
   // Weathered timber fence: uneven grey posts, two sagging rails per side.
   for(let j=0;j<4;j++)G(0,0,0,0,j*PI/2,0,1,()=>{
     for(let i=-6;i<6;i++){
       const n=i+j*13,h=.36+.08*rnd(n);
       block(n%3?0x8c7c69:0x7d6f60,.925*i,h,-5.55,.06,h,.055,.06*(rnd(n+5)-.5),0,.1*(rnd(n+9)-.5),5);
     }
     for(const side of [-1,1])for(const y of [.26,.55])
       block(0x9a8a76,side*2.78,y+.02*rnd(j+y+side),-5.6,2.8,.035,.02,0,0,side*.012*(rnd(j*3+y)-.3),5);
   });
   // Trees: silhouettes of limbs and foliage masses, not balls. Scale down on the camera side so nothing is hidden.
   function cypress(){
     block(0x6b5a48,0,.2,0,.07,.22,.07,0,0,0,5);
     // Flame of crossed upright sprays: dark core, wide skirt, narrower offset tip.
     for(const a of [.3,1.9])sp(11,0,1.2,0,.46,1.08,a,0,0,0x8ea392);
     for(let i=0;i<3;i++){
       sp(11,.03*(i-1),.86,.02*i,.63,.76,i*1.05,0,.05*(i-1),i&1?0xdfe8dc:0xffffff);
       sp(11,.03,1.79,0,.43,.72,.5+i*1.05,0,.04*(1-i),i&1?0xffffff:0xe6eee2);
     }
   }
   function olive(){
     bud(0x75675a,0,.32,0,.13,.38,.11,0,0,.18,5); // rounded gnarled limbs
     bud(0x75675a,-.2,.8,0,.075,.34,.065,0,0,.6,5);
     bud(0x6c5f53,.24,.82,.05,.07,.36,.06,.2,0,-.6,5);
     [[-.55,1.15,.1,.58,.32,.5],[.05,1.42,-.1,.7,.36,.58],[.72,1.2,.15,.6,.3,.46],[.35,1.02,.42,.46,.24,.38],[-.2,1.02,-.36,.48,.26,.4]]
       .forEach(([x,y,z,w,h],i)=>{
         // Each bough: one spray facing out and leaning back over the crown, one darker spray crossing it.
         const ry=PI/2-atan2(z,x);
         sp(10,x,y,z,w,h*1.3,ry,-.4,.2*(i-2),i&1?0xffffff:0xe3ead6);
         sp(10,x*.8,y+.08,z*.8,w*.8,h*1.2,ry+1.4,-.25,0,0xc9d4bc);
       });
     for(const a of [.3,1.9])sp(10,.05,1.2,0,.58,.4,a,0,0,0x93a585); // shaded heart of the crown
   }
   function pine(){
     block(0x7a6250,.12,.85,0,.075,.88,.07,0,0,-.14,5);
     block(0x705a4a,-.2,1.75,0,.04,.35,.04,0,0,.9,5);
     block(0x705a4a,.5,1.8,0,.04,.35,.04,0,0,-.9,5);
     // Umbrella crown: two wide crossed boughs, four flat ones fanning outward, a small top tuft.
     sp(12,.15,2.12,0,1.16,.46,.15,0,.04,0xaebdaf);
     sp(12,.15,2.1,0,1.06,.44,1.7,0,-.05,0xaebdaf);
     for(let i=0;i<4;i++){
       const a=TAU*i/4+.6;
       sp(12,.15+.5*cos(a),2.04+.05*(i&1),.42*sin(a),.74,.51,PI/2-a,-.79,.15*(i-1.5),i&1?0xe2eadf:0xffffff);
     }
     sp(12,.2,2.32,.05,.73,.39,.9,-.2);
   }
   for(const [kind,x,z,s,turn] of [
     [cypress,-5.95,-5.3,1.5,0],[cypress,-5.3,-6.05,1.15,1],[cypress,-6.15,-4.3,.9,2],[olive,5.7,-5.7,1.3,.4],
     [pine,6.05,-1.2,1.4,.3],[olive,-6.05,2.2,1.05,2.6],[pine,-5.8,5.85,1.1,3.6],[cypress,5.9,5.4,1.2,0],[cypress,6.15,4.4,.8,1]
   ]){
     const toward=(x*sin(yaw)+z*cos(yaw))/hypot(x,z),amount=clamp((.15-toward)*2.35,0,1);
     G(x,0,z,0,turn,0,s*(.214+.786*amount*amount*(3-2*amount)),()=>{
       bud(0x78915a,.1,0,0,.75,.012,.6,0,0,0,2); // soft shade patch roots the tree
       kind();
     });
   }
   // Low rosemary and lavender mounds along the fence, a few garden boulders.
   for(let k=0;k<10;k++){
     const a=k*2.399+.7,r=5.05+.25*rnd(k+70),x=clamp(r*cos(a)*1.3,-5.2,5.2),z=clamp(r*sin(a)*1.3,-5.2,5.2);
     if(Math.abs(x)<1.15)continue; // Keep the ends of the stepping-stone path open.
     if(k%3===2)bud(0xb5ab9a,x,.05,z,.2+.12*rnd(k),.12+.06*rnd(k+1),.17+.1*rnd(k+2),0,k,0,8);
     else{
       // Crossed flowering clump with a taller grass tuft beside it.
       const m=[15,14,16][(k+(k>>2))%3],w=.3+.12*rnd(k),h=.24+.1*rnd(k+1);
       sp(m,x,h-.02,z,w,h,k,-.12);
       sp(10,x,.19,z,.46,.26,k+.8,-.48,0,0xa6be93);
       sp(m,x,h-.02,z,w*.9,h*.92,k+1.5,-.1,0,0xe9eadf);
       sp(17,x+.22*cos(k),.2,z+.22*sin(k),.24,.22,k*2+.7);
     }
   }
   // Low drifts around the fence corners, leaving the middle clear for fetch.
   for(const [x,z] of [[-4.7,-4.7],[4.8,-4.65],[4.8,4.73],[-4.8,4.72],[-2.65,5.04],[2.78,-5.02]]){
     for(let j=0;j<5;j++){
       const a=2.4*j+x,u=x+.54*cos(a),q=z+.31*sin(a);
       sp(10,u,.16,q,.38,.26,a,-.52,.12,0x99b88c);
       sp(j%2?16:14,u,.29+.06*sin(a),q,.36,.36,a+.74,-.27);
     }
   }
   // Winding cream stepping stones from the back fence to the front.
   for(let i=0;i<15;i++){
     const u=i/14,x=.75*sin(u*5.4+.5)+.16*(rnd(i+90)-.5),z=-4.5+9.4*u;
     bud([0xe9dfc8,0xdfd3b8,0xeee6d2][i%3],x,-.012,z,.26+.14*rnd(i+3),.036,.2+.1*rnd(i+6),0,4*rnd(i+12),0,8);
     if(i%3===1)bud(0xd9cdb4,x+.42,-.01,z+.2,.09,.025,.07,0,i,0,8);
   }
   // A completed Dog Book page adds permanent detail to the cached garden.
   for(const page of gifts){
     if(page===0)for(let i=0;i<8;i++)sp(16,-2.8+i*.25,.22,4.15+.1*sin(i*2),.27,.28,i);
     if(page===1)for(let i=0;i<3;i++)for(const sign of [-1,1])
       bud([0xf59438,0xff8394,0x65b9ed][i],-3.8+i*.44+sign*.08,.8+sin(i*3)*.51,2.85,.08,.17,.025,0,0,sign*.7);
     if(page===2)G(4.13,0,-.68,0,.2,0,.83,pine);
     if(page===3)G(-3.63,0,.34,0,.45,0,1,()=>{
       block(0x88562a,0,.65,0,.043,.68,.043,0,0,0,5);
       block(0xffcc69,0,1.56,0,.29,.31,.25);ballShape(0x52352a,0,1.6,.255,.105,.11,.03);
       for(const a of [-1,1])block(0xb94c36,a*.17,1.93,0,.24,.04,.36,0,0,-a*.52);
     });
     if(page===4)G(3.56,0,.52,0,0,0,1,()=>{
       bud(0xd3ba91,0,.16,0,.72,.24,.72);bud(0x58c1d7,0,.28,0,.64,.15,.64);
       bud(0xade6ee,0,.57,0,.075,.43,.075);ballShape(0xe0fafc,0,1,0,.11,.1,.11);
     });
     if(page===5)for(let i=0;i<7;i++)
       cone([0xffbb51,0x28b59e,0xf07e63][i%3],-1.8+i*.6,.74+.018*(i-3)**2,4.85,.2,.21,.042,PI,0,0);
   }
   // Wildflowers in loose drifts: tall mixed clumps by the fence, low ones on the lawn so pups stay in view.
   const clear=(x,z)=>Math.abs(x-.75*sin((z+4.5)*5.4/9.4+.5))>.64&&!absNear(x,z)&&!sites.some(([a,b])=>hypot(x-a,z-b)<1.9);
   const BLOOM=[16,15,14,16,15];
   for(let c=0;c<24;c++){
     const edge=c%3>0,a=c*2.399,r=edge?4.55+.55*rnd(c):1.4+2.8*rnd(c+31),cx=r*cos(a),cz=r*sin(a);
     if(!clear(cx,cz))continue;
     for(let k=0;k<(edge?3:2);k++){
       const n=c*7+k,b=TAU*rnd(n),q=.36*Math.sqrt(rnd(n+50)),h=edge?.31+.12*rnd(n+11):.16+.06*rnd(n+11);
       sp(k===2?17:BLOOM[c%5],cx+q*cos(b),h-.01,cz+.7*q*sin(b),h*(1.25+.3*rnd(n+3)),h,c+k*1.3,-.12,.2*(rnd(n+7)-.5),k?0xf1f0e4:0xffffff);
     }
   }
   // Grass tufts, with taller dry clumps near the fence.
   for(let j=0;j<60;j++){
     const x=4.9*sin(72.7*j),z=4.9*sin(731.7*j);
     if(!clear(x,z))continue;
     const dry=Math.max(Math.abs(x),Math.abs(z))>4.2,h=dry?.17+.1*rnd(j):.08+.05*rnd(j);
     sp(17,x,h-.01,z,h*1.3,h,j*2.4,-.1,0,dry?(j%2?0xe9e6b4:0xffffff):j%2?0xdcebc8:0xffffff);
     if(dry&&j%2)sp(j%4===1?16:17,x+.1,h*.8-.01,z+.06,h,h*.8,j*2.4+1.5,-.1);
   }
 }
 function absNear(x,z){return seats.some(([a,b])=>hypot(x-a,z-b)<.96);}
 function spark(x,y,z,heart){
   effects.push({x,y,z,heart,age:0});
   if(effects.length>5)effects.shift();
   dirty=true;
 }
 function pet(d){
   d.jump=.54;d.hold=1.3;
   if(!(d===lead&&ball)){d.tx=d.x;d.tz=d.z;d.v=0;d.wait=Math.max(d.wait,3);} // stop where it is; it strolls home later
   spark(d.x,art?BREED[d.id].h+.2:2.16*d.s,d.z,true);if(!window.PupSounds?.bark(d.id,{gap:.25}))sound(624+62*d.id);
   if(bond[d.id]>=3){spark(d.x,(art?BREED[d.id].h:2*d.s)+.75,d.z,false);if(!reduced)d.hop=.4;}   // a close friend answers with stars and a hop
 }
 // The player's own tap: counts as care once per petting (not while the pup is still being petted).
 function stroke(d){if(!(d.hold>0))window.ZGrowth?.care?.(d.id,"pet");pet(d);}
 // A fetch brought home. Scout+: a star. Captain+: the ranked pack answers with a hop wave toward the lead.
 // Champion+: a breed trick. Olive one neat turn, Dough one heavy hop, Roni three quick hops, Cheddar two turns and a hop.
 function victory(d){
   const k=rank[d.id];if(!k)return;
   spark(d.x,(art?BREED[d.id].h:2*d.s)+1.2,d.z,false);
   if(reduced)return;
   if(k>=3)dogs.forEach((o,i)=>{if(o!==d&&rank[o.id])o.cue=.2+.2*i;});
   if(k>=4){d.spin=[2,0,0,4][d.id];d.spinT=.16;d.hops=[0,1,3,1][d.id];}
 }
 function launch(x,z,n,gold){
   const bx=clamp(x,-3.71,3.79),bz=clamp(z,-.22,4.17);
   ball={x:bx,z:bz,n,gold,age:0,phase:0};
   lead.tx=bx;lead.tz=bz-.72;lead.wait=1.5;
   if(lead.tz<.01){lead.tx+=bx>0?-.77:.77;lead.tz=bz+.16;}
   // Ranked pups notice the throw and turn to watch: scout Roni first with a spring, guardian Dough squares up, Olive last.
   if(!reduced)for(const d of dogs)if(d!==lead&&rank[d.id])d.watch=[.6,.3,.05,.2][d.id];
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
   d.jump=Math.max(0,d.jump-dt);d.hold=Math.max(0,d.hold-dt);d.rest=Math.max(0,d.rest-dt);
   const dx=d.tx-d.x,dz=d.tz-d.z,dist=hypot(dx,dz),B=BREED[d.id];
   const side=(ax,az)=>{const sx=ax*cos(yaw)-az*sin(yaw);if(Math.abs(sx)>.25*hypot(ax,az))d.dir=sx>0?1:-1;}; // screen-side it looks toward
   let face=-d.x*.131;
   d.run=0;
   if(d.hop>0)d.hop=Math.max(0,d.hop-dt);else if(d.hops>0){d.hops--;d.hop=.4;}
   if(d.cue>0&&(d.cue-=dt)<=0){d.cue=0;d.hop=.4;side(lead.x-d.x,lead.z-d.z);}
   if(d.spin>0&&(d.spinT-=dt)<=0){d.dir=-d.dir;d.spin--;d.spinT=.16;}
   if(d.watch>0&&(d.watch-=dt)<=0){
     d.watch=0;
     if(ball&&d.v<.05){side(ball.x-d.x,ball.z-d.z);d.wait=Math.max(d.wait,3);if(d.id===2)d.hop=.4;else if(d.id===3)d.jump=.54;}
   }
   if(dist>.001){
     if(reduced){d.x=d.tx;d.z=d.tz;d.v=0;}
     else{
       // Ease up to breed speed and brake into the target, so heavy pups feel heavy.
       d.v=Math.min(d===lead&&(ball||play)?B.chase:B.walk,d.v+B.acc*dt,Math.sqrt(2*B.acc*dist)+.25);
       const step=Math.min(dist,d.v*dt);
       d.x+=dx/dist*step;d.z+=dz/dist*step;
       d.run=Math.min(1,d.v/B.walk);d.phase+=dt*Math.min(30,d.v*4.3/d.s); // stride length follows leg length, so feet do not slide
       side(dx,dz);
     }
     face=atan2(dx,dz);
   }else if(d===lead&&ball){
     d.v=0;
     if(!ball.phase){
       face=atan2(ball.x-d.x,ball.z-d.z);side(ball.x-d.x,ball.z-d.z);
       if(ball.age>.56){ball.phase=1;ball.end=ball.age+.236;sound(842);}
     }else if(ball.phase===1&&ball.age>=ball.end){
       ball.phase=2;d.tx=d.hx;d.tz=d.hz;
     }else if(ball.phase===2){
       pet(d);ball=null;d.rest=5;
       window.ZGrowth?.care?.(d.id,"fetch");victory(d);
     }
   }else{
     d.v=0;
     if(!reduced&&!d.hold&&!d.rest&&!(play&&d===lead)&&(d.wait-=dt)<0){
       // One unhurried stroll at a time: back home if away, otherwise a short walk nearby. Cheddar flops down instead.
       if(hypot(d.x-d.hx,d.z-d.hz)>.1){d.tx=d.hx;d.tz=d.hz;}
       else if(!B.gap)d.rest=3.5;
       else{
         const a=Math.random()*TAU,r=.45+.35*Math.random();
         d.tx=clamp(d.hx+r*cos(a),-3.9,3.9);d.tz=clamp(d.hz+.6*r*sin(a),-.2,4.2);
       }
       d.wait=(B.gap||10)*(.7+.6*Math.random());
     }
   }
   d.flip=d.dir;
   d.yaw+=atan2(sin(face-d.yaw),cos(face-d.yaw))*(reduced?1:Math.min(1,dt*10.6));
 }
 function toy(){
   if(!ball){
     // The invitation is cosmetic. It never calls the real fetch reward or quiz.
     if(friend>=2&&play>0&&(play<=1.35||play>=2.15)){
       const u=clamp((play-2.15)/.27,0,1),drop=play>=2.15;
       ballShape(0xff524a,drop?1.03-u*.94:.22,drop?.25+.26*(1-u):.25,drop?3.94:2.26,.25,.25,.25,0,0,0,1);
     }
     return;
   }
   const u=reduced?1:Math.min(1,ball.age/.53),v=ball.phase===2;
   if(v&&art&&lead.id===3&&plainBall())return;
   // With painted pups the ball rides at the mouth: to the side the pup faces, a little toward the camera.
   const m=art?.36*BREED[lead.id].h*lead.flip:0;
   const x=v?(art?lead.x+cos(yaw)*m+.5*sin(yaw):lead.x+.961*sin(lead.yaw)):4.2*sin(yaw)*(1-u)+u*ball.x;
   const z=v?(art?lead.z-sin(yaw)*m+.5*cos(yaw):lead.z+.961*cos(lead.yaw)):4.2*cos(yaw)*(1-u)+u*ball.z;
   const h=v?(art?.36*BREED[lead.id].h:1.021):.309+(1-u)*(.4+7.34*u);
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
 // Small white sailboats sway with the clock, so they stay outside the static scenery.
 function sailboat(x,z,s,ry,ph){
   G(x,-1.3+.03*sin(t*1.3+ph),z,0,ry,.04*sin(t*1.1+ph),s,()=>{
     bud(0xf3efe6,0,.03,0,.6,.11,.17);
     block(0xa98d6c,0,.12,0,.42,.012,.11,0,0,0,5);
     block(0xd9d2c4,.05,.75,0,.014,.65,.014);
     add("cone",0xfbf9f2,-.17,.78,0,.26,.56,.012,0,0,-.18);
     add("cone",0xf1ece0,.3,.62,0,.17,.42,.012,0,0,.22);
   });
 }
 const TURN=[.202,-.177,.257];
 let stillYaw,stillPick;
 function site(i){
   G(sites[i][0],0,sites[i][1],0,TURN[i],0,1,()=>{
     (i===0?models.home:i===1?models.play:models.garden)(picks[i],t);
   });
 }
 // Landscape and the home never move: tree size follows yaw, the home follows its pick.
 function scenery(){
   landscape();
   site(0);
   if(picks[1]!==2)site(1);
   if(picks[2]===0)site(2);
 }
 function draw(){
   // Must stay the first adds of the frame; without the group API it rebuilds as before.
   const style=picks[0]+3*picks[1]+9*picks[2];
   if(gl.still)gl.still(yaw!==stillYaw||style!==stillPick,scenery);else scenery();
   stillYaw=yaw;stillPick=style;
   sailboat(3.6,-11,1,.35,0);sailboat(12.5,-16.5,.7,-.5,2);sailboat(15,4,.85,1.3,4);
   if(picks[1]===2)site(1);
   if(picks[2]!==0)site(2);
   if(!art)for(const d of dogs){
     const lift=reduced?0:.456*sin(d.jump*PI/.54)+.052*d.run*Math.abs(sin(d.phase));
     models.dog(d.id,d.x,lift,d.z,d.yaw,d.s,t,d.run,d.phase,d.run*.27-.265);
   }
   if(art)for(const d of dogs)gear(d);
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
   gl.draw(yaw,pitch,magnification(),t,null,art&&lead);
   if(art)sprites();
   el.dataset.frames=String((+el.dataset.frames||0)+1);
 }
 function tick(now){
   if(done)return;
   if(album?.open){prev=now;frame=requestAnimationFrame(tick);return;}
   // A resting pup is a still picture: it stays at the idle rate. Reduced motion only ticks slowly until the rest ends, then draws the idle pose.
   ranks(now);
   const moving=dirty||ball||play||pace||hello||effects.length||dogs.some(d=>d.jump>0||d.hold>0||d.x!==d.tx||d.z!==d.tz||d.hop>0||d.hops>0||d.cue>0||d.spin>0);
   const slow=reduced&&!moving&&dogs.some(d=>d.rest>0);
   if((!reduced||moving||slow)&&(dirty||now-prev>=(moving?28:slow?250:55))){
     const dt=prev?clamp((now-prev)/1000,0,slow?.3:.105):0;
     prev=now;
     if(!reduced)t+=dt;
     if(ball)ball.age+=dt;
     playmates(dt);
     dogs.forEach(d=>move(d,dt));
     for(let i=effects.length-1;i>=0;i--)if((effects[i].age+=dt)>.875)effects.splice(i,1);
     draw();follow(dt);dirty=false;
   }
   frame=requestAnimationFrame(tick);
 }
 function resize(){
   vw=el.clientWidth;vh=el.clientHeight;
   if(!vw||!vh)return;
   // The portrait town fills spare height, while the quiz can be square.
   // Match the actual canvas shape and keep the existing 900 by 1125 cap.
   const ratio=vh/vw;
   const width=Math.min(clamp(Math.round(vw*Math.min(1.85,devicePixelRatio||1)),450,900),Math.max(1,Math.floor(1125/ratio)));
   const height=Math.max(1,Math.round(width*ratio));
   if(width!==el.width)el.width=width;
   if(height!==el.height)el.height=height;
   dirty=true;
 }
 function magnification(){
   return Math.min(1.29,zoom*clamp(Math.sqrt(.8*el.height/el.width),.9,1.1));
 }
 function hit(x,y){
   const scale=magnification();
   const hits=[];
   function target(a,h,b,r,doIt){
     const [sx,sy,depth]=gl.screen(a,h,b);
     const dist=hypot(x-sx,(y-sy)*el.height/el.width);
     if(dist<r*scale*1.78/depth)hits.push({depth,doIt});
   }
   const a=cos(pitch),b=sin(pitch);
   for(const d of dogs){
     const H=BREED[d.id].h;
     if(!art){for(const h of [.28,.7])target(d.x,H*h,d.z,Math.max(.6,.4*H),()=>stroke(d));continue;}
     // The painted picture's own screen box (80% of its width), never smaller than 44 CSS px.
     const P=poseOf(d),h=H*P[1],[fx,fy,depth]=gl.screen(d.x,0,d.z),ty=gl.screen(d.x-b*sin(yaw)*h,a*h,d.z-b*cos(yaw)*h)[1];
     const hw=Math.max(.4*h*art.rect[P[0]].ar*scale*1.78/depth,22/el.clientWidth),hh=Math.max(Math.abs(fy-ty)/2,22/el.clientHeight);
     if(Math.abs(x-fx)<=hw&&Math.abs(y-(fy+ty)/2)<=hh)hits.push({depth,doIt:()=>stroke(d)});
   }
   sites.forEach(([a,b],i)=>{
     for(const h of (i===2?[.51]:[.7,1.84]))target(a,h,b,i===2?1.106:1.638,()=>tab(i));
   });
   if(hits.length){hits.sort((a,b)=>a.depth-b.depth)[0].doIt();return;}
   const dx=(x-.5)*10.08/scale,dy=(.5-y)*10.08*el.height/(scale*el.width);
   // Above the horizon the ray meets the ground behind the camera.
   const down=18*b-dy*a;
   if(down<=.0001)return;
   const f=(1.02+18*b)/down;
   const side=dx*f,forward=18*a*(1-f)-dy*b*f;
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
   if(pup){pup.removeAttribute("data-carry");visitor.style.removeProperty("transform");pup.style.removeProperty("translate");ZBreeds.pose(pup,"sit",-1);}
   done=true;cancelAnimationFrame(frame);observer.disconnect();input.abort();camera.hidden=true;
   if(art){releaseArt(art);art=null;}
   gl.dispose();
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
