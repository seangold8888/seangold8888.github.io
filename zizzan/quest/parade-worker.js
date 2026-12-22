// One outstanding frame at most. No input, sound, DOM or game updates run here.
"use strict";
self.window=self;
let reduced=false;
self.matchMedia=query=>({matches:query.includes("reduced-motion")?reduced:true});
const version=new URL(location.href).searchParams.get("v")||"";
const asset=name=>name+"?v="+encodeURIComponent(version);
let renderer, view, stats, warming=true;
async function setup({still,lite,qa}){
 const canvas=new OffscreenCanvas(1,1);
 reduced=still;
 self.matchMedia=q=>({matches:q.includes("reduced-motion")?reduced:lite});
 const tex=Promise.all([fetch("materials.png"),fetch("oven.png")].map(async file=>{
   const res=await file;
   if(!res.ok)throw Error("Missing parade texture");
   return createImageBitmap(await res.blob(),{premultiplyAlpha:"none"});
 }));
 importScripts(...["../village/gl.js","relief.js","depth.js","deck-shader.js","encounters.js","runway.js"].map(asset));
 const [atlas,pantry]=await tex;
 const shapes=ZDepth.fieldShapes();
 const drawCounts={draws:0,tris:0};
 if(qa){
   const proto=WebGL2RenderingContext.prototype,raw=proto.drawElementsInstanced;
   proto.drawElementsInstanced=function(...args){
     drawCounts.draws++;drawCounts.tris+=args[1]*args[4]/3;
     return raw.apply(this,args);
   };
   stats=drawCounts;
 }
 renderer=PupGL.create(canvas,{atlas,pantry,shapes,transparent:true,sceneryOnly:true,asyncCompile:true,
   fragments:[self.ZDeckShader],aa:!lite,shadowSize:lite?512:768,
   reflectScale:lite?.34:.5,shadowEvery:lite?2:1});
 if(renderer?.pending){
   const pending=renderer;
   while(!(renderer=pending.poll())){
     if(pending.lost())throw Error("Context lost during setup");
     await new Promise(done=>setTimeout(done,32));
   }
 }
 atlas.close();pantry.close();
 if(!renderer)throw Error("WebGL unavailable in worker");
 ZDepth.frame=(_,name,x,y,w,h,t,camera,paint)=>{
   const scale=Math.min(view.ink,Math.sqrt(view.pixels/(w*h)));
   const width=Math.ceil(w*scale),height=Math.ceil(h*scale);
   if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
   drawCounts.draws=drawCounts.tris=0;
   paint(renderer);
   renderer.draw(0,0,0,t,camera);
   if(renderer.lost())throw Error("Parade context lost");
   const frame=canvas.transferToImageBitmap();
   const send=()=>self.postMessage({frame,key:view.key,extent:h,stats},[frame]);
   if(!warming){send();return true;}
   // Keep the first texture out of the UI compositor while the driver
   // finishes its initial batch. Never synchronously wait for the GPU.
   warming=false;
   const gl=canvas.getContext("webgl2"), fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
   if(!fence){send();return true;}
   gl.flush();
   let checks=0;
   function deliver(){
     if(++checks<24 && gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED){
       setTimeout(deliver,10);return;
     }
     gl.deleteSync(fence);
     send();
   }
   deliver();
   return true;
 };
 self.postMessage({ready:true});
 // The food meshes are not needed for the first frame or the menu.
 self.loadPantry=()=>{importScripts(asset("pantry.js"));Object.assign(shapes,ZKitchen());};
}
// Optional 3D pack. Build the same dog meshes while the driver links the
// coat shaders. Transfer GPU-format arrays, retaining all rig and pad data.
function packMeshes(){
 importScripts(asset("relief.js"),asset("depth.js"));
 const shapes=ZDepth.packShapes(),buffers=[];
 for(const part of new Set(Object.values(shapes))){
   part.data=new Float32Array(part.data);
   part.indices=new Uint16Array(part.indices);
   buffers.push(part.data.buffer,part.indices.buffer);
 }
 self.postMessage({shapes},buffers);
}
self.onmessage=async({data})=>{
 try{
   if(data.pack){packMeshes();return;}
   if(data.init){await setup(data);return;}
   view=data;
   reduced=data.still;
   const s=data.state;
   if(self.loadPantry && (s.pizzaMini||s.ingredients?.length)){
     self.loadPantry(); self.loadPantry=null;
   }
   ZDepth.run(null,s,...data.params);
 }catch(err){self.postMessage({error:String(err)});}
};
