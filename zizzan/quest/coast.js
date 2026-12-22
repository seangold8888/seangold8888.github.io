(() => {
"use strict";
const D=window.ZDepth;
if(!D)return;
const {sin,cos,PI}=Math;
// Keep each pickup's visual stable throughout its flight, including pause.
const pickupTypes=new WeakMap();
let pair=0;
function serving(snack){
 if(!pickupTypes.has(snack)){
   const kind=Math.max(0,(parseInt(snack.art?.slice(-1),10)||1)-1);
   pickupTypes.set(snack,(kind+(kind<3?3*(pair++%2):0))%6);
 }
 return pickupTypes.get(snack);
}
const outfit=()=>{try{return localStorage.getItem("tp_acc_app")||"";}catch{return "";}};
const hero={olivehero:0,doughhero:1,ronihero:2,cheddarhero:3};
const colors=[0x95452d,0x365470,0x316053,0x98602b];
const bronze=0xbd8851,linen=0xe1d6bf;
function sailplane({group:G,add:A},name,t,bank,flash,level){
 D.pilotHat=D.hatIndex(outfit())>=0;
 const id=hero[name]??0,paint=flash?linen:colors[id];
 G(0,0,0,-.1,-bank*.35,-bank*.9,1,()=>{
  // Long tapered main spar and separate ailerons.
  A("foil",paint,0,1,-6,68,2.43,14,0,0,0,9);
  A("foil",0xc9c6b8,0,1.46,-16,66.5,1.34,3.4,0,0,0,1);
  for(const s of [-1,1]){
   A("spindle",0x483f39,s*43,2.43,6,20,.66,.45,0,-s*.048,0,1);
   for(let i=0;i<6;i++){
    const x=20+i*6.42;
    A("tile",0x753528,s*x,2.9,-5+i*.53,.18,.21,10-i*.58,0,0,0,9);
   }
   for(const [x,width] of [[49,2.35],[54,1.15]])A("tile",linen,s*x,3.66,-2,width,.23,8.95,0,0,0,9);
   A("bud",s<0?0xff663d:0x90ffe0,s*66,3,-3,1.43,.93,2,0,0,0,4);
   A("fuselage",0x695f53,s*24,1,-9,4.5,5.1,17,0,0,0,1);
   A("barrel",0x352e27,s*24,1,-23,4.68,3,4.68,PI/2,0,0,9);
   G(s*24,1,-27,0,0,s*t*PI*11,1,()=>{
    for(let j=0;j<3;j++)G(0,0,0,0,0,j*PI*2/3,1,()=>{
     A("spindle",0x302f2d,0,8,0,1.05,8.6,.53,0,.55,0,9);
     A("bud",linen,0,16,0,.79,1.16,.51);
    });
    A("spindle",bronze,0,0,0,2.74,2.7,5,0,0,0,1);
   });
  }
  A("fuselage",paint,0,2,0,9.6,9.65,47,0,0,0,9);
  A("fuselage",linen,0,4,0,9.16,8.56,46.7,0,0,0,9);
  A("fuselage",0x243947,0,11,-13,7.45,6.84,14,.02,0,0,1);
  for(const z of [-20,-12,-3])A("ring",0x716352,0,11,z,z===-3?4.5:7.52,4,z===-3?4.1:6.8,PI/2,0,0,1);
  G(0,-6,0,.08,.17+.09*sin(t),0,.89,()=>D.companion({add:A,group:G},id,t,false,true,!!D.lite,outfit()));
  A("ring",0x725136,0,12,0,11,10,13,0,0,0,10);
  A("foil",paint,0,5,36,23,1.38,7,.05,0,0,9);
  A("spindle",paint,0,12,40,1.51,13,6.4,.54,0,0,9);
  A("spindle",linen,0,17,42,1.56,3.1,6,.54,0,0,9);
  A("bud",0xffd093,0,21,46,1,1,1,0,0,0,4);
 });
}
// Storm birds flap at the shoulder and flex their outer primary feathers.
function squall({add:A,group:G},e){
 const t=e.t,ice=e.kind==="hail",swift=e.kind==="zig";
 const main=e.flash>0?0xffe8b0:ice?0x7b9098:swift?0x845a3c:0x3d424a;
 if(e.kind==="tornado"){
  // Phones draw every other band, each twice as tall.
  const step=D.lite?2:1;
  for(let i=0;i<26;i+=step){
   const angle=7*t+i*1.7,r=3+i*.65;
   A("spindle",i%3?0xa7bdc5:0x668693,r*sin(angle),i*1.64-17,r*cos(angle),r*1.14,(4+i*.155)*step,6,-.28,angle,.22,8);
  }
  return;
 }
 // One wingbeat clock: a quicker downstroke, the body heaving up just after
 // it, and wrists, primaries and tail following a beat behind.
 const w=t*(swift?9:5.7),beat=sin(w+.4*cos(w)),lag=sin(w-.9),h=1.5*sin(w+2);
 const blink=Math.abs(sin(t*.7))>.995?.15:1;
 A("fuselage",main,0,h,0,6.21,6.8,17,.12+.03*lag,PI,0,3);
 A("spindle",ice?0xaec7d3:0xb9a988,0,3.3+h,10,5.1,5.3,6.9,0,0,0,3);
 A("plume",0xb9803f,0,2.4+h,16,2.86,4.91,2.3,PI/2,0,0,1);
 for(const s of [-1,1]){
  // Amber eye ring and a dark iris on the sunlit brow.
  A("bud",0xe7ba79,s*3.2,5+h,12.5,1.95,1.9*blink,1.6,0,0,0,4);
  A("bud",0x191819,s*3.55,5.4+h,14,1.2,1.25*blink,1.15);
  A("plume",main,3*s,h-.6*lag,-15,3.4,10.5,1.4,1.53+.1*lag,s*(.3+.1*beat),0,3);
  const wing=beat;
  G(s*4,1+h,3,0,-s*.1*lag,s*(wing*.5+.12),1,()=>{
   A("spindle",main,s*9,0,0,12,3.4,6.4,0,-s*.19,0,3);
   A("spindle",main,s*19,-.8-1.6*lag,-1,11.5,1.6,5.5,0,s*.4,-s*.14*lag,3);
   // Phones draw every third primary, each broader.
   const quill=D.lite?3:1;
   for(let j=0;j<9;j+=quill){
    const outer=j>4;
    const plume=ice&&outer?0xc9e0df:j%3===0&&quill<2?0x7a6754:main;
    A("spindle",plume,s*(5+j*2.51),-j*j*.045*(lag+.2),-5+sin(j*.63)*2,2.3*(quill>1?2.3:1),1.42,7+j*.54,0,s*(.13+j*.083),.08,3);
   }
   if(ice)for(let j=0;j<3;j++)A("facet",0xb4edff,s*(9+j*4),0,6,2.33,5,2.72,1.09,-s*.18,0,9);
  });
 }
}
// Bonus star: five faceted spokes over a slightly larger dark rim, a glowing
// hub and one glint that runs around the outline. About 600 triangles.
// The star turns in its own plane and rocks about its vertical axis, so the
// light rolls across the facets without ever going edge-on. Reduced motion
// keeps a fixed three-quarter pose.
const starGold=[0xffc83d,0xffd75e],starRim=0x7a3e12;
function bonusStar({add:A,group:G},d,calm){
 const t=d.t||0,turn=calm?.38:.38*sin(t*2.3),tip=calm?0:t*1.1;
 G(0,0,0,-.42,turn,tip,1.28,()=>{
  for(let i=0;i<5;i++){
   const a=i*2*PI/5;
   G(0,0,0,0,0,a,1,()=>{
    A("facet",starRim,0,6.3,-.5,2.75,7.75,1.35,0,0,0,9);
    A("facet",starGold[i%2],0,6.1,0,2.15,7.1,2.05,0,PI/6,0,9);
   });
  }
  A("bud",0xfff1a8,0,0,.6,4.3,4.3,2.7,0,0,0,4);
  if(!calm){
   // The glint follows the outer contour: out along a spoke, back in along the notch.
   const run=t*1.6,k=run-Math.floor(run),spoke=Math.floor(run*5)%5,f=(k*5)%1;
   const r=f<.5?5.2+16*f:13.2-16*(f-.5),a=(spoke+f-.5)*2*PI/5;
   A("bud",0xffffff,-r*sin(a),r*cos(a),1.9,1.15,1.15,1.15,0,0,0,4);
  }
 });
}
D.starPickups=true;

// 12-14: the player plane is the painted 2D art (pilot face reads); 3D keeps the valley,
// pickups and storm foes. ?pack3d brings the 3D sailplane back.
D.paintedPlane=!/[?&]pack3d\b/.test(location.search);
const types=new Set(["cloud","zig","hail","tornado","baby","boss","mini","bolt","dryer","cat"]);
// 12-22: bosses are the painted art from the intro card too (the 3D models were an old owl, fan and squirrel).
D.storm=e=>types.has(e.kind)&&!(D.paintedPlane&&e.kind==="boss");
D.fly=(ctx,w,h,p,time,name,flash,enemies,focus,calm,level,drawPlayer,scroll,snacks=[],drops=[])=>{
 const pitch=.83,view=D.ortho(w,h+20,pitch,Math.max(h*.81,w*.88)),a=sin(pitch);
 const at=(x,y)=>[x-w*.5,0,(y-h*.5)/a];
 const t=calm?0:time;
 const tf=ctx.getTransform();
 const margin=Math.max(7,Math.ceil((ctx.canvas.width/tf.a-w)*.5)+16);
 const W=w+margin*2;
 view.matrix[0]=2/W;
 return D.airborne=D.frame(ctx,"flight",-margin,-10,W,h+20,t,view,g=>{
  const {group:G,add:A}=g;
  ZRelief.valley(g,view,D.perspective,W,h+20,6,calm?0:scroll*9,calm?0:(p.x/w-.5)*420,h*.155,905);
  if(!focus){
   // Soft drop shadow down-sun of everything in the lane: height above the river.
   const shade=(x,z,r)=>A("groundShade",0x360000,x+24,-56,z+15,r,1,r*.42,0,0,0,47);
   if(drawPlayer||D.paintedPlane){
    const bank=calm?0:Math.max(-1,Math.min(1,p.tilt||0)),px=p.x-w*.5,pz=(p.y-h*.5)/a;
    A("groundShade",0x310000,px+30,-64,pz+18,48*(1-.25*Math.abs(bank)),1,17,0,0,0,47);
   }
   for(const s of snacks){
     const [x,y,z]=at(s.x,s.y);
     const k=serving(s);
     shade(x,z,13);
     G(x,y,z,.22,calm?0:s.t*1.4,calm?0:.18*sin(s.t*4),.96,()=>{
       A("napoli",0xffffff,0,0,0,16,16,16,0,0,0,30);
       const bob=calm?0:sin(s.t*4);
       G(0,1.5+5*Math.abs(bob),0,.18,0,.15*bob,1.12,()=>D.garnish(g,k,t,calm?0:.14*cos(s.t*8),true));
     });
   }
   for(const d of drops){
     const [x,,z]=at(d.x,d.y);
     shade(x,z,11);
     G(x,0,z,0,0,0,1,()=>bonusStar(g,d,calm));
   }
   for(const e of enemies){
    if(e.kind==="boss"&&!D.storm(e))shade(e.x-w*.5,(e.y-h*.5)/a,40);
    if(!D.storm(e))continue;
    if(e.kind!=="bolt")shade(e.x-w*.5,(e.y-h*.5)/a,e.kind==="boss"?40:e.kind==="baby"?9:["mini","dryer","cat"].includes(e.kind)?24:17);
    G(...at(e.x,e.y),-.24,.18*sin(e.t*2),.07*sin(e.t*4),e.kind==="baby"?.52:1,()=>["boss","mini","bolt","dryer","cat"].includes(e.kind)?D.encounters.flight(g,e,t):squall(g,e));
   }
  }
  if(drawPlayer&&!D.paintedPlane){
   const bank=p.tilt*(calm?.18:1),sc=focus?.93:1.02;
   G(p.x-w*.5,a*86,(p.y+8-h*.5)/a+86*cos(pitch),.04*sin(t*2.6),0,0,sc,()=>sailplane(g,name,t,bank,flash>0,level));
  }
 });
};
})();
