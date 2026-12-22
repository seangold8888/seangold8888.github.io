// Shared articulated creatures. Positions are in the game's projected play space.
(() => {
"use strict";
const D=window.ZDepth;
if(!D)return;
const {cos,sin,PI,min,max,abs}=Math;
const brass=0xb6864d,ink=0x211b1b,ivory=0xeee3c6;
const palettes=[
 [0x4a6462,0x2b3d42,0xb9bfa9,0x86f7ff],
 [0x54495a,0x2e2c3a,0xbfb5a4,0xffcd83],
 [0x47545c,0x232f37,0xa9b9bc,0x86e5ff],
 [0x86503a,0x4a3128,0xc4a070,0xffd484],
 [0x566544,0x2c3a2f,0xb9ae84,0xffba56],
 [0x4b3a58,0x2a283c,0x8582a2,0x65f4ec],
 [0x8a5635,0x513528,0xd9c3a0,0xf2bc73]
];
function crest(A,s,j,t,c){
 const a=.19+j*.22;
 A("plume",c,s*(10+3*j),12-j*2,-6-j,2.8,13-j*.9,3.2,-.39+.04*sin(t*2+j),0,-s*a,3);
}
function face(g,k,t,p,big,alert){
 const {group:G,add:A}=g,[fur,shadow,bib]=p;
 // A slower blink, a pupil that wanders, and ears and brows that keep moving.
 const beak=k===1||k===0,blink=abs(sin(t*.68))>.995?.12:1,gaze=.3*sin(t*.9)*sin(t*.37);
 A("skull",fur,0,0,0,1.61,1.46,1.39,0,PI,0,3);
 // The throat ruff is wide enough to bury the join between head and chest.
 A("neck",bib,0,-8,6,beak?14:12,8,11,0,PI,0,3);
 for(const s of [-1,1]){
   if(beak)A("plume",shadow,10.5*s,13,-1,3.3,8,2.6,-.2,0,-s*(.52+.06*sin(t*3.1+s)),3);
   else{
     A("plume",shadow,12*s,13,-1,5.6,k===6?8:13,4.1,-.23,0,-s*(.37+.07*sin(t*3.1+s)),3);
     A("plume",fur,12*s,14,1.4,3.9,k===6?6:10,2.74,-.18,0,-s*(.35+.07*sin(t*3.1+s)),3);
     A("bud",bib,s*8,-5,9,6,4.4,5,0,0,0,3);
   }
   // Small matte eyes set in a facial disc: a hazel iris and a dark pupil, nothing lit.
   A("spindle",beak?bib:shadow,s*8,1.4,9.6,6.4,6,4.4,-.12,s*.28,s*.23,3);
   A("spindle",beak?0xa5843f:0x5d4a2e,s*7.3,1.1,13.4,2.7,2.9*blink,2,0,0,0,3);
   A("bud",0x161319,s*7.1+gaze,1.2,14.9,1.5,1.9*blink,1.1,0,0,0,3);
   // The catch-light is under a pixel on the small ones: bosses only.
   if(big)A("bud",0xe9e2cc,s*6.7+gaze,2.1,15.8,.5,.5*blink,.3,0,0,0,3);
   A("plume",shadow,8*s,5.6+.3*sin(t*1.3),12.27,2,8.28,2.6,0,0,-s*(alert?.98+.08*sin(t*1.3):1.22),3);
   if(big&&k!==6)for(let j=0;j<(k===1?2:5);j++)crest(A,s,j,t,j===1?bib:j%2?shadow:fur);
 }
 if(beak){
   // A short horn-coloured bill that tips forward into a dark hook.
   A("neck",0x7a6a4c,0,-2.6,14.6,3.9,3.6,5.6,.34,PI,0,3);
   A("plume",0x3d3530,0,-5.2,18.4,2.2,3.6,2.2,.5,0,0,3);
 }else{
   A("neck",bib,0,-4,14,6.44,5.1,7.4,0,PI,0,3);
   A("spindle",ink,0,-2.7,20.24,3.2,2.35,2.24);
 }
 if(!big)return;
 if(k===4)for(let j=0;j<9;j++){
   const a=j*PI*2/9;
   A("plume",j%2?0x7c8450:0x55664a,9*sin(a),20,9*cos(a),5,15,3,.36,a,0,7);
 }
 // Bone antlers or tufted ears stand where the crown and its jewel sat.
 if(k===2||k===3||k===4)for(const s of [-1,1])G(10*s,13,-3,-.17,0,-s*.66,1,()=>{
   A("plume",0x8f7a5e,0,10,0,3.6,15,3);
   for(let j=0;j<3;j++)A("plume",0xb5a383,-s*3,11+j*6,j*1.6,1.87,8-j,1.87,-.2,0,s*.8);
 });
 else if(k===6)for(const s of [-1,1])A("plume",shadow,12*s,22,-1,2.2,6,2,-.2,0,-s*.37,3);
}
function wings(g,t,k,p,large,fold){
 const {add:A,group:G}=g,n=large?11:6,f=fold?.35:1;
 for(const s of [-1,1]){
   // The shoulder sits inside the chest. A folded wing hangs from it; an open one beats.
   G(17*s,50,-4,0,s*.1,s*(fold?.05+.04*sin(t*3):.2+.3*sin(t*2.6)),1,()=>{
    A("spindle",p[0],11*f*s,1,0,14*f+2,7,6,0,0,0,3);
    G(22*f*s,1,0,.1,0,fold?0:-s*(.3+.2*cos(t*2.6)),1,()=>{
     for(let i=0;i<n;i++){
       // Broad short secondaries by the body, primaries lengthening and sweeping out to the wrist.
       const q=i/(n-1),a=(.12+q*1.1)*f,len=12+10*sin(q*2.4),x=s*q*22*f,y=2-5*q*q;
       A("plume",i%4===1?p[2]:i%3?p[1]:p[0],x+s*sin(a)*len*.8,y-cos(a)*len*.8,-q*5,5.4,len,2,.2,0,s*a,3);
       if(large)A("plume",i%2?p[0]:p[2],x+s*sin(a)*5,y-cos(a)*5,2.4,4.6,9,2,.08,0,s*a,3);
     }
    });
   });
 }
}
function beast(g,k,t,big,flash=false,variant=0,grounded=false){
 const {add:A,group:G}=g,base=palettes[k],p=flash?[0xdab996,base[1],ivory,base[3]]:base;
 const fur=variant===2?p[1]:p[0],avian=k===0||k===1||k===5,hover=avian&&big;
 // Walkers sink onto planted feet and rise over the passing leg; hoverers
 // crest just after the downstroke instead of with the raised wing.
 const step=sin(t*3),pass=cos(t*3);
 const lift=hover?9+4*sin(t*2.6+2):1.3+1.3*cos(t*6);
 // One flat blob in the pack's own dark tone seats a walker on the road. It
 // replaces two catch-lights (small) or one mane plume (boss): no extra shapes.
 if(grounded)A("bud",base[1],2,.8,1,(big?21:16)-.5*lift,.45,big?13:10);
 if(k===6){
   G(8,18,-12,0,.3+.27*sin(t*2),-.29,1,()=>{
    A("spindle",fur,12,19,-11,15,26,13,-.35,0,-.47,3);
    A("spindle",fur,16,43,-16,17,23,12,.42,0,.24,3);
    A("plume",p[2],7,57,-13,12,17,10,.51,0,.57,3);
   });
 }
 G(hover?0:.9*pass,lift,0,hover?.05*sin(t*2.6+.6):.05+.03*cos(t*6-.6),hover?.06*sin(t*2):.08*step,hover?.04*sin(t*1.4):-.05*pass,1,()=>{
  if(avian){
    // A pear of belly and breast, broad enough for the head to sink into.
    A("bud",fur,0,31,-2,22,24,19,0,0,0,3);
    A("bud",p[2],0,37,7,17,19,13,0,0,0,3);
    wings(g,t,k,p,big,grounded&&!big);
  }else{
    // Haunches low behind, chest carried over the forelegs: a crouch, not a stand.
    A("bud",fur,0,21,-12,19,17,20,0,0,0,3);
    A("bud",fur,0,38,3,17,18,15,0,0,0,3);
  }
  for(const s of [-1,1]){
    // The passing leg tucks its shin and lifts its toes; the planted one stays long.
    // A hovering bird draws its legs up short so the talons ride against the belly.
    const tuck=hover?0:max(0,-s*pass),h=hover?.55:1;
    G((avian?9:12)*s,avian?20:19,avian?0:-13,hover?.6:s*.56*step-.06,0,s*.05,1,()=>{
      A("spindle",fur,0,-2,0,avian?7:8,11,avian?8:11,0,0,0,3);
      A("spindle",avian?0x6d6248:p[1],0,(-12+1.5*tuck)*h,1-2*tuck,avian?2.6:3.6,7*h,avian?2.8:4,.5*tuck,0,0,3);
      A("spindle",avian?0x3f3a36:p[1],0,(-17+3.4*tuck)*h,4-2.4*tuck,avian?4.6:5.6,avian?2.6:3.2,avian?7:8.4,-.4*tuck,0,0,3);
    });
    if(!avian){
      // Forelegs plant ahead of the chest and step with the opposite hind leg.
      G(10*s,37,9,-.1-s*.3*step,0,s*.06,1,()=>{
        A("spindle",fur,0,-15,0,5.4,16,6,0,0,0,3);
        A("spindle",p[1],0,-32,3,5,3,7,0,0,0,3);
      });
    }
  }
  if(big){
    const mane=grounded?13:14;
    for(let i=0;i<mane;i++){
      if(avian){
        // Two staggered rows of breast feathers wrap the chest from shoulder to shoulder.
        const a=(i%7-3)*.52+(i<7?0:.26);
        A("plume",i%3?i%2?p[2]:fur:p[1],21*sin(a),i<7?49:39,18*cos(a)-1,5.4,9,3,.16,a,0,3);
      }else{
        const a=2*PI*i/mane;
        A("plume",i%2?p[1]:fur,16*sin(a),47,4+13*cos(a),4.7,13,4,-.41,a,0,3);
      }
    }
    for(let j=0;j<6;j++){
      const a=t*1.2+j*PI/3;
      const r=31+4*sin(t+j),y=36+28*sin(t+j*5);
      // Shed feathers and spray drift where the trinkets used to orbit.
      if(k===0||k===5)A("plume",p[2],r*sin(a),y,r*cos(a),2,5,1,a,a,.6*sin(t+j),3);
      if(k===2)A("bud",p[2],r*sin(a),y,r*cos(a),2.2,2.2,2.2,0,0,0,3);
    }
  }
  // The head settles a beat after each step and counters the body's twist and roll.
  G(0,58,avian?5:9,-.18+(big?.08*sin(t*2):.06*cos(t*6-1)),.28*cos(t*1.4)-(hover?0:.08*step),.11*sin(t)+(hover?0:.04*pass),big?1.27:1.1,()=>face(g,k,t,p,big,true));
 });
}
function relic(g,x,y,z,r,a,k){
 const {add:A,group:G}=g;
 G(x,y,z,a,.5,a*.3,r,()=>{
   A("crag",0x504842,0,0,0,.88,.88,.88,.2,0,0,23);
   for(let j=0;j<3;j++)A("ring",j===1?palettes[k][3]:brass,0,0,0,.89,.45,.89,j*1.04,0,.2,j===1?4:1);
 });
}
function arch(g,x,z,w,h,finish){
 const {add:A}=g;
 for(const side of [-1,1]){
   const a=x+side*w;
   A("tile",0x704833,a,h/2,z,6,h/2,7,0,0,0,10);
   for(const y of [8,h-18,h])A("tile",brass,a,y,z,7.7,4,8.5,0,0,0,9);
   A("spire",brass,a,h+13,z,7,11,7,0,0,0,1);
 }
 A("tile",0x68482e,x,h,z,w+10,7.3,7,0,0,0,10);
 if(finish)for(let i=0;i<15;i++)A("cloth",i%2?0xd68b42:0x1a584e,x+w*(i-7)/7.5,h-4,z,16,2,36,-1.47,0,0,7);
}
const menu=["pepperoni","mushroom","olive","cheese","pineapple","tomato"];
// +Y is up. All the Blender meshes have their origin on the cutting board.
const motionPreference=matchMedia("(prefers-reduced-motion: reduce)");
const whole=["salami","chanterelle","olives","emmental","ananas","pomodoro"];
const cut=[whole[0],"porcini",whole[2],whole[3],"goldcut","roma"];
const scale=[10.7,10,10.5,10,9.2,9.6];
function garnish(g,id,t,squash=0,sliced=false){
 if(!Number.isInteger(id)||id<0||id>=6)return;
 const r=scale[id],w=r*(1+.47*squash);
 g.add((sliced?cut:whole)[id],0xffffff,0,0,0,w,r*(1-squash),w,0,0,0,30);
}
function feast(g,t,age,small,still,elevation=213,lateral=0,fit=1){
 const {group:G,add:A}=g;
 const u=age/(small?.9:1.5),size=fit*(small?1.05:1.93)*(still?1:min(1,.12+u*8,(1-u)*6));
 if(size<.01)return;
 G(lateral,small?elevation:328,-466,.66,still?0:.06*sin(age*4),0,size,()=>{
  G(0,0,0,0,still?0:t*.56,0,1,()=>pie(g,t,u,still));
 });
}
function pie(g,t,u,still,favorite=-1){
    const {group:G,add:A}=g;
    A("napoli",0xffffff,0,0,0,98,98,98,0,0,0,30);
    const cuts=[0,1,5,2,3,0,4,5,2,0];
    const slot=cuts.indexOf(favorite);
    if(slot>0){cuts[slot]=cuts[0];cuts[0]=favorite;}
    for(let j=0;j<10;j++){
      const id=cuts[j],outer=j>=3;
      const a=(outer?(j-3)*PI*2/7:.42+j*PI*2/3)+.06*sin(j*8);
      const r=(outer?56:23)+2.3*cos(j*3.7)+fallShift(j,u,still);
      const v=still?1:u-.024*j-.32;
      const fall=max(0,min(1,-v/.32)),land=max(v,0),hop=max(0,1-land/.16);
      const height=fall*(2-fall)*(86+12*(j%4))+hop*abs(sin(land*PI/.16))*[5,10,13,6,9,4][id];
      const wobble=still?0:Math.exp(-land*16)*cos(land*41);
      const flatten=v>=0?[.28,.32,.17,.22,.31,.23][id]*wobble:0;
      G(r*sin(a),9.5+height,r*cos(a),fall*(3.4+j%3)+.08*wobble,(id===1?-.51:a)+fall*2,.14*wobble,(j?1.78:1.91)+.07*cos(j*6.9),()=>{
       garnish(g,id,t,flatten,true);
      });
    }
}
function fallShift(j,u,still){
 return still?0:54*Math.pow(max(0,min(1,(.32+.024*j-u)/.32)),2);
}
D.hatIndex=name=>menu.indexOf(name);
D.hat=(g,name,phase)=>{
 const id=menu.indexOf(name);
 if(id<0)return;
 const calm=motionPreference.matches;
 const k=calm?0:sin(phase);
 g.group(0,8.2+abs(k)*1.46,1,0,.1*k,.19*k,.98,()=>garnish(g,id,phase,calm?0:.10*cos(phase*2)));
};
D.feast=feast;
D.garnish=garnish;
D.scatter=(g,S,ratio,still)=>{
 for(const piece of S.ingredients||[]){
   const age=S.t-piece.start;
   if(age<0||age>=.84)continue;
   const q=age/.84;
   const radius=1.96*min(1,5*(1-q));
   const x=piece.x*240+(still?0:piece.drift*q);
   const h=still?58:39+4*q*(1-q)*156;
   g.group(x,h,-ratio*(piece.z-(still?0:110*q)),still?0:4*q,still?0:q*piece.kind,still?0:7*q,radius,()=>garnish(g,piece.kind,S.t,still?0:-.13*cos(q*6),true));
 }
};

// Stage-clear insert. The camera moves on the result clock, never on wall time.
function setting(g,t,u,still,S){
 const {add:A,group:G}=g;
 A("tile",0xffffff,0,-26,0,900,8,900,0,.27,0,31);
 A("tile",0xffffff,134,-17.6,47,84,.39,196,0,.49,0,32);
 A("platter",0xffffff,0,-10,0,113,7,113,0,0,0,33);
 // Put the pup's chosen hat at the front. Rotate the arrangement for each course.
 const hat=menu.indexOf(S.topping),level=S.lvl||0;
 G(0,0,0,0,.28+.46*sin(level*4),0,1,()=>pie(g,t,u,still,hat<0?level%6:hat));
 function ingredient(i,x,z,r,spin,sliced=false,base=-18){
   G(x,base,z,0,spin,0,r,()=>garnish(g,i,t,0,sliced));
 }
 ingredient(5,-90,-107,2.46,-.1);
 ingredient(5,-58,-132,1.96,.81);
 ingredient(1,67,-123,2.05,1.42);
 ingredient(5,103,-91,1.98,.71,true,-17);
 ingredient(1,-118,70,1.87,2,true);
 ingredient(5,104,98,2.01,.8,false,-17);
 ingredient(2,65,115,1.39,2.9,false,-17);
 ingredient(0,-51,133,2.04,.18);
 ingredient(0,-28,148,1.91,.64,false,-13);
 for(let i=0;i<4;i++){
   const a=.31+i*1.67;
   for(let j=0;j<4;j++){
     const v=a+j*.72-1.13,sz=9+3*sin(j*4);
     A("foil",j%2?0x43851a:0x649c21,127*sin(a)+sz*sin(v),-13+j*.49,127*cos(a)+sz*cos(v),sz,1.3,sz*.55,0,v-PI/2,-.17,0);
   }
 }
 for(let i=0;i<56;i++){
   const a=i*2.4,r=117+61*(.5+.5*sin(i*281.42)),s=.61+.38*cos(i*8);
   A("bud",[0xffe9b1,0xc94218,0x739831][i%3],r*sin(a),-16.8,r*cos(a),1.62*s,s,s,0,a,0);
 }
}
const ease=k=>{k=max(0,min(1,k));return k*k*(3-2*k);};
D.supper=(ctx,w,h,S,level,inset=0,calm=motionPreference.matches)=>{
 if(D.paintedPack)return false; // 12-14: painted pups, no 3D supper close-up
 const wide=w/h>=1.32, duration=S.boss?3.6:2.2;
 const age=max(0,S.resultT-(S.boss?0:1.4)),time=calm?1.38:age;
 const pull=ease(time/1.08),arc=ease(time/duration);
 const radius=min(w*(wide?.238:.416),h*(wide?.442:.328))*(1.19-.21*pull+.035*arc);
 const x=w*(wide?.695:.5),y=h*(wide?.51:.526);
 const unit=radius/98,pitch=.72+.39*pull+.065*arc;
 const camera=D.ortho(w/unit,h/unit,pitch,186);
 camera.matrix[12]=2*x/w-1;
 camera.matrix[13]=1-2*y/h;
 const ok=D.frame(ctx,"supper",0,0,w,h,time,camera,g=>{
   g.group(0,0,0,0,-.36+.32*pull+.21*arc,0,1,()=>setting(g,time,time/1.55,calm,S));
 });
 if(!ok)return false;
 ctx.save();
 const shade=ctx.createRadialGradient(x,y,radius*.52,x,y,radius*1.92);
 shade.addColorStop(0,"#13090600");shade.addColorStop(.52,"#12090851");shade.addColorStop(1,"#120806d6");
 ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
 // Backlit steam. Soft, narrow wisps rise only once the toppings land.
 if(!calm){
   ctx.save();ctx.translate(x,y);ctx.scale(radius,radius);
   ctx.globalCompositeOperation="screen";
   for(let i=0;i<9;i++){
     const k=(time*.59+i*.371)%1;
     const a=.63*sin(i*13.8)+.053*sin(k*5+i),b=.32*cos(i*5.41)-k*.83;
     ctx.globalAlpha=.14*sin(k*PI)*ease((time-.55)*2);
     ctx.save();ctx.translate(a,b);ctx.rotate(.28*sin(i*7+time));ctx.scale(.09+.18*k,.25+.16*k);
     const mist=ctx.createRadialGradient(0,0,0,0,0,1);
     mist.addColorStop(0,"#fff9e6");mist.addColorStop(1,"#ffefd200");
     ctx.fillStyle=mist;ctx.fillRect(-1,-1,2,2);ctx.restore();
   }
   ctx.restore();
 }
 const size=min(w*(wide?.40:.88),h*.68),tx=wide?w*.224:w*.5;
 const ty=wide?h*.465:max(inset+size*.18,(y-radius)*.53);
 ctx.globalAlpha=calm?1:ease((age-.49)/.35);
 ctx.textAlign="center";ctx.textBaseline="middle";ctx.shadowColor="#260806";ctx.shadowOffsetY=2;
 function label(text,py,s,body,color){
   ctx.font=(body?'700 '+s+'px PlayNunito, PlayRound, Fredoka, "Trebuchet MS", sans-serif':'900 '+s+'px PlayNunito, PlayRound, "Lilita One", "Arial Black", sans-serif');
   const ratio=min(1,size*.92/max(1,ctx.measureText(text).width));
   ctx.save();ctx.translate(tx,py);ctx.scale(ratio,ratio);
   ctx.fillStyle=color;ctx.fillText(text,0,0);ctx.restore();
 }
 label("STAGE  "+level,ty-size*.118,size*.059,true,"#ffcb70");
 label("Pizza time!",ty+size*.026,size*.186,false,"#fff5d9");
 const fy=wide?ty+size*.207:y+radius+(h-y-radius)*.46;
 if(S.total>0&&S.age>6)label(S.correct+" / "+S.total+" correct",fy,size*.08,true,"#fff5d9");
 ctx.restore();
 return true;
};

function parade(g,S,k,ratio,px,still,focus){
 const {add:A,group:G}=g,t=still?0:S.t;
 const zOf=z=>-ratio*z;
 for(const e of S.ev){
   if(!e.spawned||e.done)continue;
   const z=e.p-S.d;
   if(z>2000&&e.type!=="roll")continue;
   const K=1+.9*min(1,max(0,(z-150)/1000));
   if(e.type==="swarm"&&D.paintedPack)continue;   // 12-22: each world's own painted troublemakers (game.js drawSwarm), not one grey owl everywhere
   if(e.type==="swarm"&&z>=-400){
     let ix=0;
     for(const v of e.veg){
       if(!v.alive)continue;
       const q=max(-100,z+v.z),a=t*2.13+v.ph;
       const size=min(1.32,.95*K*(1+q*.00029));
       G(v.x*px,1,zOf(q),-.06,.28*sin(a*.58),0,size,()=>{
         if(ix<10)beast(g,k,a,false,false,v.k,true);
         else{
           A("bud",palettes[k][0],0,27,0,18,25,19,0,0,0,3);
           A("bud",palettes[k][1],0,51,0,18,16,16,0,0,0,3);
           for(const s of [-1,1]){
             A("plume",palettes[k][2],s*12,63,0,5,11,4,0,0,-s*.46,3);
             A("bud",0x161319,s*7,53,14,2,2.2,1.6,0,0,0,3);
           }
         }
       });
       ix++;
     }
   }else if(e.type==="gate"||e.type==="target"){
     continue;   // 12-17: gates are bone signs on their own posts (quest/parade.js), the deck-wide arch showed as a bar behind them
   }else if(e.type==="finish"&&z>=-190)arch(g,0,zOf(z),266,300,true);
   else if(e.type==="lock"&&z>=-60)arch(g,0,zOf(z),235,150,false);
   else if(e.type==="roll"){
     const q=z-(e.adv||0);
     if(q< -80||q>2100)continue;
     relic(g,e.lane*px,69,zOf(q),70,-q*ratio/70,k);
   }else if(e.type==="slip"&&z+e.len> -160){
     A("tile",0x709fa9,0,1.63,zOf(z+e.len*.5),259,1.31,e.len*ratio*.5,0,0,0,1);
   }
 }
 const b=S.boss;
 if(b&&!b.dead){
   const grow=max(.015,min(1,(2.2-b.intro)*1.6));
   const flinch=(b.hitPop||0)*.19;
   G((b.x+.15*sin(S.t*1.3))*px,3,zOf(focus),-.15-flinch,.09*sin(t),0,grow*(S.super?4.57:4.04),()=>{if(!D.paintedPack)beast(g,k,t,true,b.hitT>.08,0,true);});
   for(const ball of S.balls){
     const q=min(1,ball.t/ball.T);
     relic(g,(ball.fx+(ball.tx-ball.fx)*q)*px,260*sin(q*PI)+150*(1-q),zOf(focus*(1-q)),ball.big?88:50,t*7,k);
   }
 }else if(!D.paintedPack&&!S.demo&&!b&&S.mode==="run"&&!S.tutOn&&S.d>S.end*.64&&!S.battle){
   const k0=min(1,(S.d/S.end-.64)*8);
   G(0,45+28*sin(t),-4620,0,0,0,5.1*max(k0,.001),()=>beast(g,k,t,true));
 }
}
function flight(g,e,t){
 const {add:A,group:G}=g,kind=e.kind,who=e.who||"boss";
 const big=kind==="boss",hit=e.flash>0;
 if(kind==="bolt"){
   for(let i=-1;i<=1;i++)A("facet",hit?ivory:0xf7b748,4*sin(i*4),i*3,i*8,4,11,5,1.19,.31*i,0,4);
   return;
 }
 if(kind==="dryer"||big&&who==="typhoon"){
   const r=big?1.6:.72;
   G(0,0,0,.87,0,.12*sin(t*2),r,()=>{
    A("barrel",hit?ivory:0x633b32,0,0,0,35,26,35,PI*.5,0,0,9);
    A("barrel",0x262b32,0,0,26,28,3,28,PI*.5,0,0,9);
    A("ring",brass,0,0,30,28,14,28,PI*.5,0,0,1);
    // Phones: five broader fan blades instead of nine.
    const blades=D.lite?5:9;
    for(let j=0;j<blades;j++){
     const a=j*PI*2/blades+t*7;
     A("plume",0x7c8c90,13*sin(a),13*cos(a),31,blades<9?5.2:3.46,12,3,.23,0,-a-.29,1);
    }
    A("barrel",0xecaf62,0,0,33,6,4,6,PI*.5,0,0,4);
    for(const side of [-1,1]){
     A("foil",brass,side*30,0,4,22,2,9,0,0,side*.2,9);
     A("spindle",0xfde6a5,side*14,23,29,5,2.04,3,0,0,side*.34,4);
    }
   });
 }else{
   const k=kind==="cat"?3:who==="squirrel"?6:who==="snowking"?0:1;
   const sc=big?(k===6?1.62:1.16):kind==="cat"?.69:.44;
   G(0,0,0,-.83,.15*sin(t*1.54),.12*cos(t*2),sc,()=>{
     G(0,-43,0,0,0,0,1,()=>beast(g,k,t,big,hit));
   });
 }
}
D.encounters={parade,flight};
})();
