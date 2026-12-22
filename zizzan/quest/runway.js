(() => {
"use strict";
const D=window.ZDepth;
if(!D)return;
const {sin,cos,PI}=Math;
// 12-14: on the bridge run the 3D layer draws the world only; the pups are the
// painted 2D art drawn by game.js on top (small code-built dogs seen from behind
// lost every face). ?pack3d brings the 3D crowd back. Result screen and the pizza
// supper follow the same switch.
// Without the mesh worker, keep the painted pilots over the 3D world.
D.paintedPack=!/[?&]pack3d\b/.test(location.search)||!window.Worker||!window.OffscreenCanvas;
if(typeof document!=="undefined")document.documentElement.classList.toggle("painted-pack",D.paintedPack);
// 12-16: sun-weathered larch instead of orange varnish. The shader's grain and
// the sunny grade both push warm, so the swatches stay on the silvered side.
const timber=[0x9a846e,0x8c7861,0xa38d74,0x94836f,0x86735f,0xab9779,0x9d8c78,0x8a7763];
const iron=0x2d2b2c,hemp=0xc8b48c,seam=0x2a1d14;
D.run=(ctx,S,w,h,hor,y0,F,px,id,accessory,bossZ=380)=>{
 const f=760,ratio=f/F,span=64;
 const extent=h+(S.demo?(w<h?h*.045:231):0);
 const podium=!!S.resultShown;
 if(podium&&!D.paintedPack){hor=h*(S.showcase?.29:.16);y0=h*(S.showcase?.77:w>=h?.348:.38);}
 const travel=S.d*ratio,cam=D.perspective(w,extent,f,hor,y0-hor);
 cam.night=id==="bed"?1:id==="neon"?2:0;
 // Lets the renderer and the valley pick result-screen detail on light devices.
 cam.podium=podium;
 const still=matchMedia("(prefers-reduced-motion: reduce)").matches;
 // Deck and scenery scroll: about a third of the gates' closing speed,
 // fast enough to read as a sprint without strobing the planks.
 const pace=.34;
 const d=still?0:travel*pace;
 return D.frame(ctx,"parade",0,0,w,extent,S.t,cam,g=>{
  const {add:A,group:G}=g;
  const region=["bath","bed","teeth","toys","table","neon"].indexOf(id);
  // 12-22: during the run each world keeps its own painted scenery behind the bridge (parade.js backdrop);
  // the valley used to cover all six with nearly the same hills and river.
  cam.region=Math.max(region,0);   // deck colour of this world
  if(!D.paintedPack)ZRelief.valley(g,cam,D.perspective,w,extent,Math.max(region,0),d,still?0:S.cx*86,hor,y0-hor);
  const count=Math.floor(d/span);
  // The decking wraps plank by plank. Each section retains its own weathering.
  // A plank keeps its identity (slot + steps travelled) as it scrolls, so tone,
  // joints and the section beams ride with the wood instead of sliding over it.
  A("tile",seam,0,-19,-2660,271,11,3320);
  // Far planks sit in haze; phones stop earlier and skip far rail bolts.
  // Result screen on phones: the four dogs stand over the near deck, so rail
  // bolts stop where they shrink below a pixel; the planks themselves stay.
  const planks=D.lite?70:93,bolts=D.lite?(podium?-760:-1500):-2100;
  for(let i=-10;i<planks;i++){
   const k=i+count,z=-i*span+d%span;
   // Every seventh plank is a dark sleeper under the posts, strapped in iron:
   // one beat per span that rushes past and marks the speed.
   const beam=k%7===0,skew=.004*sin(k*7.3);
   const tone=beam?0x5b4635:timber[Math.abs(k+3*(k%5))%8];
   // Wider gaps let the dark underside show, so the deck reads in depth.
   A(D.lite&&z< -1200?"tile":"box",tone,0,beam?-4.5:-5,z,269+sin(49*k)*2,5.1,beam?31.2:30.5,0,skew,0,5);
   if(z>bolts){
    // A staggered butt joint turns each slab into two dog-sized boards.
    if(!beam)A("tile",seam,150*sin(k*2.4),.22,z,.9,.25,30.5,0,skew,0,7);
    for(const side of [-1,1]){
     A("barrel",iron,side*244,beam?1.6:.47,z+(beam?0:8),2.6,.82,2.6,0,0,0,1);
     if(beam)A("box",iron,side*238,.95,z,24,.4,6.5,0,0,0,1);
    }
   }
  }
  for(const side of [-1,1]){
   A("box",0x6a5140,side*264,4,-2600,9,10,3200,0,0,0,10);
   // Taut lower safety line; the hand rope above swags from post to post.
   A("box",0x9c875f,side*274,30,-2600,1.8,1.8,3200,0,0,0,7);
   for(let j=-2;j<=13;j++){
    const length=span*7;
    const z=-j*length+d%length,idx=j+Math.floor(d/length),kind=((idx%3)+3)%3;
    G(side*274,0,z,0,0,0,1,()=>{
     // Hand-driven posts lean a touch; the ropes stay tied to the true line.
     G(0,0,0,0,0,.03*sin(idx*3+side),1,()=>{
      A("box",0x6e5540,0,11,0,10,71,10,0,0,0,10);
      A("tile",iron,0,22,0,11.1,3.2,11.2,0,0,0,1);
      if(!D.lite||z> -1800)A("barrel",hemp,0,66,0,12.4,4.6,12.4,0,0,0,7);
      if(kind===0&&(!D.lite||z> -2800)){
       A("barrel",iron,0,83,0,13,3,13,0,0,0,1);
       A("barrel",0xffd98a,0,98,0,8,13,8,0,0,0,4);
       for(const v of [-1,1])A("tile",iron,v*9,98,0,1.42,14,1.46,0,0,0,1);
       A("spire",iron,0,116,0,14,7,14,0,0,0,1);
      }else if(!D.lite||z> -2800)A("spire",iron,0,87,0,12.5,5,12.5,0,0,0,1);
     });
     for(let t=0;t<5;t++){
      const a=t/5,b=(t+1)/5;
      const y1=66-19*sin(a*PI),y2=66-19*sin(b*PI);
      A("tile",hemp,0,(y1+y2)*.5,-(a+b)*length*.5,3.1,3.1,length*.102,Math.atan2(y2-y1,length*.2),0,0,7);
     }
     // Joist end showing under both kerbs, once per span.
     if(side===1)A("tile",0x4a3626,-274,-11,0,300,5,7,0,0,0,10);
     // Alpine window box on the outside of every third post, near spans only on phones.
     if(kind===1&&(!D.lite||z>-1500)){
      A("box",0x5a4232,side*17,50,0,7,6,17,0,0,0,10);
      for(let q=-1;q<=1;q++)A("bud",[0xd8433a,0xf3ead6,0xe9a23b][(q+1+idx*idx)%3],side*17,60,q*10.5,6.5,6,6.5,0,0,0,7);
     }
    });
   }
  }

  // Each post carries on down into the lake as a wet pile.
  for(let j=1;j<=13;j++)for(const side of [-1,1]){
    A("tile",0x3f3229,side*274,-66,-448*j+d%448,12,60,12,0,0,0,10);
  }
  if(podium&&D.paintedPack)return; // painted pups are shown by the result card (quest.css)
  if(podium){
    const n=S.captain||0;
    const order=[(n+1)%4,n,(n+2)%4,(n+3)%4];
    for(let i=0;i<4;i++){
      // Stagger the four shoulder lines. Aim each dog slightly across
      // the bridge, compensating for the nearer head in perspective.
      // The root transform stays fixed throughout the performance.
      const breed=order[i],captain=i===1;
      const size=3.78*Math.min(1,S.showcase?h/575:h/1050);
      const mass=D.stature[breed];
      const outer=i===0||i===3;
      const angle=outer&&breed===1?(i===0?.191:-.202):
        [.338,-.143,.168,-.364][i]+[-.018,-.012,.089,-.009][breed];
      const z=[-34,44,-8,-42][i]+(breed===2?21:breed===1?-8:0);
      const neck=18.2*mass*size;
      // The Jindo's nose can hide behind Olive's nearer ear. Leave
      // room as they check on one another, on either side of the stage.
      const aim=[-171,-57,63,171][i]+(breed===0?(i===1?13:i===2?-12:0):0);
      const limit=[185,184,199,185][breed];
      const x=Math.max(-limit,Math.min(limit,aim*(1-(z+neck*cos(angle))/760)-neck*sin(angle)));
      const elapsed=Math.max(0,(S.resultT??(S.t+3.6))-3.6);
      const moment=still?[2.69,2.84,1.88,1.51][breed]:elapsed+[.18,.41,.76,.23][breed];
      const greeting=S.failed?null:{slot:i,t:still?1.42:elapsed};
      const phase=still?0:moment*1.7+i;
      G(x,.11,z,0,PI+angle,0,size,()=>{
        D.companion({...g,deck:true,greeting,podium:true},breed,.49*sin(phase),false,false,false,captain?accessory:null,moment,undefined,!S.failed);
      });
    }
    return;
  }
  D.encounters.parade(g,S,region,ratio,px,still,bossZ);
  D.scatter(g,S,ratio,still);
  if(S.pizzaMini&&S.pizzaT>0&&!podium){
    // Keep the reward beside the centered goal card on landscape screens.
    const zoom=w>760?Math.min(1.32,w/1050):1;
    const offset=w>760?w*.25+145:0;
    const lateral=-offset*(f+466)/(f*zoom);
    const fit=offset?Math.min(1,(w*.25-150)/(90*zoom)):1;
    D.feast(g,S.t,.9-S.pizzaT,true,still,y0-hor+48,lateral,fit);
  }
  if(!D.paintedPack)for(const d of S.dogs){
   const lead=d.i===0,z=d.oz+S.crowdZ;
   if(d.sc<.02||z<=-F+70)continue;
   const limit=(w*.5-55)*(1+z/F);
   const x=lead?Math.max(-limit,Math.min(limit,S.cx*px)):(S.cx+d.ox)*px;
   const nominal=lead?1.62:1.39;
   const sc=d.sc*nominal;
   const distance=travel*pace/(nominal*D.stature[d.b])+d.i*9.31;
   const stand=still?0:S.mode==="run"?undefined:S.t+d.i*.23;
   const converge=lead?0:.138*Math.tanh(d.ox*1.65);
   const heading=still?0:converge-.23*S.cx+(stand===undefined?.038*sin(distance*.043+d.i):0);
   G(x,.11+Math.max(0,d.y)*6*sc,-z*ratio,0,heading,0,sc,()=>{
    // Phones keep paw contact shadows on the leader only.
    D.companion({...g,deck:d.y<=.001&&(lead||!D.lite),gallop:stand===undefined},d.b,d.ph,lead&&!accessory,false,!lead||!!D.lite,lead?accessory:null,stand,distance);
   });
  }
 });
};
})();
