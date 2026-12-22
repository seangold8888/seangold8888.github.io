(() => {
"use strict";
const D=window.ZDepth;
if(!D)return;
const {PI,cos,sin,hypot,abs}=Math;
const lite=!!D.lite,SIDES=[-1,1];
const iron=0x514e48,cedar=0x8c6a4b,ember=0xffc578;
const fieldstone=0x8d8272,plaster=0xd9c8a7,terracotta=0xc0694a,dirt=0x5a4e36;
const forms={
 fire:[0x813920,0xff9942],ice:[0x345471,0x96e6ff],bolt:[0x493858,0xd2afff],
 wind:[0x31554b,0xa1e7c1],light:[0x816239,0xffdd92]
};
const blend=(a,b,t)=>{
 const ch=s=>Math.round((a>>s&255)+((b>>s&255)-(a>>s&255))*t);
 return ch(16)<<16|ch(8)<<8|ch(0);
};
// "#rrggbb" element colours are parsed once, not per pad and goblin per frame.
const tints={};
const tint=s=>tints[s]??(tints[s]=parseInt(s.slice(1),16));

// Build site: a weathered dais set in trodden earth, ringed by uneven stones.
const ringN=lite?7:9,ring=[];
for(let i=0;i<ringN;i++){
 const a=i*2*PI/ringN+.2,k=(.84+.3*cos(i*4.1))*9/ringN;
 ring.push(31*sin(a),31*cos(a),a,6.6*k,3.2+1.1*sin(i*2.7),5.2*k,i%3===1?0x7c8162:i%2?0xa99d89:0x938b7d);
}
function pad(A,x,z,occupied,color){
 A("crag",dirt,x+2,-3.6,z+1,47,3.1,44,0,.9,0,23);
 A("barrel",0x7f776a,x,-2.5,z,35,4.2,35,0,0,0,2);
 A("barrel",0x33352a,x,1.4,z,28.5,1,28.5,0,0,0,7);
 for(let i=0;i<ring.length;i+=7)
  A("crag",ring[i+6],x+ring[i],1.2,z+ring[i+1],ring[i+3],ring[i+4],ring[i+5],0,ring[i+2],0,23);
 if(occupied)A("trim",color,x,1.6,z,36.5,7,36.5,0,0,0,4);
 else{
  // Touch target: a bright cream plus on the dark bed.
  A("box",0xfff0c2,x,3.6,z,15,1.5,3.6,0,0,0,4);
  A("box",0xfff0c2,x,3.6,z,3.6,1.5,15,0,0,0,4);
 }
}
// 12-22 the roof, banners and slits wear the same element colour as the ring round the tower, so each kind reads
// at a glance; the stone is pale so towers stand out from the grass.
function beacon(g,t,time,hue){
 const {add:A,group:G}=g,fire=(forms[t.kind]||forms.light)[1],wall=blend(hue,0x2a1c18,.18),lv=t.lv;
 const h=53+lv*4;
 A("keep",0xfff2dc,0,h*.5,0,28,h*.5,28,0,0,0,20);
 for(let i=0;i<8;i++)G(0,0,0,0,i*PI*.25,0,1,()=>{
   A("tile",0xe6d6bd,8,h*.38,21,2.45,h*.4,4.3,-.13,0,0,20);
   A("tile",0x272021,0,h*.55,19.88,2.6,7,.6);
   A("tile",ember,0,h*.57,20.43,1.12,5,.51,0,0,0,4);
   if(!lite){
    A("tile",0x877664,0,h*.55-8,20.4,3.37,.85,1.65,0,0,0,20);
    A("tile",0x605342,7,h-7,22,1.9,5.5,2,-.52,0,0,10);
   }
   if(i%2===0)A("tile",wall,4,h-17,21,2.49,8,1.6,0,0,.03,7);
 });
 A("cyl",0x7d7263,0,h,0,25,1.64,25,0,0,0,20);
 A("cyl",0x403327,0,h+2,0,24,1.2,24,0,0,0,10);
 const wind=t.kind==="wind",lantern=t.kind==="bolt"||t.kind==="light";
 if(wind||lantern){
   const reach=wind?19:15;
   A("cyl",wind?0x8f7961:fire,0,h+10,0,reach,9,reach,0,0,0,wind?20:4);
   for(let i=0;i<6;i++){
     const a=i*PI/3;
     A("tile",0x452f22,reach*sin(a),h+11,reach*cos(a),1.7,9,1.9,0,a,0,10);
   }
   A("cone",wall,0,h+34,0,26,16,26,0,0,0,24);
   A("spire",iron,0,h+52,0,2,8,2,0,0,0,1);
   if(wind){
     G(0,h+21,26,0,0,time*.91,1,()=>{
       for(let i=0;i<4;i++)G(0,0,0,0,0,i*PI/2,1,()=>{
         A("tile",cedar,0,14,0,1.13,17,1.17,0,0,0,10);
         A("tile",0xd2c3a0,4,19,0,3.76,11,.43,0,.24,0,7);
         for(let j=0;j<3;j++)A("tile",cedar,4,10+j*8,1,4.16,.45,.5,0,.24,0,10);
       });
       A("barrel",iron,0,0,1,3,3,3,PI/2,0,0,1);
     });
   }else if(t.kind==="bolt")A("facet",fire,0,h+57,0,4,8,4,0,time,0,4);
 }else{
   for(let i=0;i<10;i++){
     const a=i*PI/5;
     A("tile",i%2?wall:0xf2e2c8,23*sin(a),h+5,23*cos(a),5,i%2?2.2:5,2.3,0,a,0,20);
   }
   A("bell",iron,0,h+8,0,13,6,13,PI,0,0,9);
   if(t.kind==="fire"){
     const n=lite?6:9;
     for(let i=0;i<n;i++){
       const a=i*2.4,r=11*Math.sqrt(i/n);
       A("plume",i%3?0xe8651e:0xffdc77,r*sin(a),h+19+3*sin(a+time*6),r*cos(a),4,14+4*cos(a+time*4),4.6,.27*sin(time*4+a),a,.19,4);
     }
   }else for(let i=0;i<8;i++){
     const a=i*2.4,r=12*Math.sqrt(i/8);
     A("facet",i%2?0x9fd5e6:0x43839f,r*sin(a),h+24,r*cos(a),4.6,27-i*1.6,4.6,r*.041,a,0,i%4===0?4:9);
   }
 }
 if(lv>=3){
   const s=t.branch==="a"?1:-1;
   A("cyl",cedar,s*22,h+14,1,.87,22,.87,0,0,0,10);
   A("cloth",wall,s*22,h+32,1,6.3,2,17,0,-s*1.45,1.5,7);
 }
}

// Forest bakery: plaster on a fieldstone footing, clay-tile roof, lit panes,
// a smoking chimney and a round oven with the fire showing.
function bakery(A,G,time){
 A("crag",dirt,0,-3.5,6,84,3.2,62,0,.4,0,23);
 A("box",0x857b6d,0,3,0,49,9,34,0,0,0,20);
 A("box",plaster,0,31,0,46,19,31,0,0,0,7);
 A("box",plaster,0,53,29.5,26,26,1.6,0,0,.785,7);
 A("box",cedar,0,49,31.6,47,1.6,1.2,0,0,0,10);
 A("box",0x6b6257,0,23,31,12,15,1.6,0,0,0,20);
 A("box",0x6d4a30,0,21,32,8.5,12.5,1.5,0,0,0,10);
 A("box",ember,0,27,33.3,3,3,.6,0,0,0,4);
 A("box",0x8f8676,0,9.5,37,14,2,5,0,0,0,2);
 A("barrel",0x5a4030,0,68,30.6,6.4,1.2,6.4,PI/2,0,0,10);
 A("barrel",ember,0,68,31.4,4.6,1.2,4.6,PI/2,0,0,4);
 for(const s of SIDES){
   A("box",terracotta,s*26,68,0,37,3.6,39,0,0,-s*.64,24);
   A("box",cedar,s*26,66.4,39.5,37,1.6,1.6,0,0,-s*.64,10);
   A("box",cedar,s*44.5,31,31.5,2.4,19,1.6,0,0,0,10);
   A("box",ember,s*27,30,31.6,6.5,8,.8,0,0,0,4);
   A("box",cedar,s*27,30,32.6,7.4,.9,.9,0,0,0,10);
   A("box",cedar,s*27,30,32.6,.9,8.6,.9,0,0,0,10);
   if(!lite)A("box",0x8f8676,s*27,20.6,33,8.5,1.2,2,0,0,0,2);
 }
 A("box",0x7a3f2c,0,90.5,0,3,2.4,40,0,0,0,24);
 A("box",fieldstone,23,84,-11,7,24,7,0,0,0,20);
 A("box",0x5d5148,23,109,-11,9,1.8,9,0,0,0,20);
 A("box",ember,23,111,-11,4.6,.8,4.6,0,0,0,4);
 for(let i=0,n=lite?2:3;i<n;i++){
   const p=(time*.22+i/n)%1,k=sin(PI*p);
   A("crag",0xe2dccf,23+10*p*p+2*sin(time+i*2),116+p*44,-11-6*p,1+(4+7*p)*k,1+(3.4+5*p)*k,1+(4+6*p)*k,0,i+time*.3,0,7);
 }
 G(-41,0,20,0,0,0,1,()=>{
  A("bell",0x9a8d7b,0,22,0,24,25,24,0,0,0,20);
  A("cone",terracotta,0,59,0,28,13,28,0,0,0,24);
  A("bell",iron,0,73,0,2,5,2,0,0,0,1);
  A("box",0x1d1512,0,13,17.6,8,9,2,0,0,0,7);
  A("plume",0xff9a3c,0,11,19.4,5,7+sin(time*6),2,0,0,0,4);
  A("box",ember,0,36,17,2.4,5,1,0,0,0,4);
 });
 if(!lite){
  A("barrel",0x7b5a3c,33,5,41,6,8,6,0,0,0,10);
  A("barrel",0x6b4d33,45,3,38,5,6,5,0,0,0,10);
 }
}
// Dark cloaks and pale faces: readable against sunlit grass at phone size.
const skins={slime:0x46583e,imp:0x8a4d38,shell:0x5c5042,bat:0x4a3a4c,ghost:0x7f969d,troll:0x6e4335,boss:0x41343a};
// Weathered cloth: a sun-faded hood and a mud-dark hem per kind, mixed once.
const faded={},hems={};
for(const k in skins){faded[k]=blend(skins[k],0xb7a88c,.2);hems[k]=blend(skins[k],0x2a2521,.3);}
// Long-legged woodland goblins, with separate hip, knee and shoulder joints.
function visitor(g,e,t,far,hue){
 const {add:A,group:G}=g,k=e.kind,king=k==="boss",wing=k==="bat";
 const armor=king||k==="shell"||k==="troll",ghost=k==="ghost";
 const plain=e.fl>0||e.freezeT>0;
 // 12-22 cloak and hood in the goblin's own element colour (same as its ring), brighter skin: easy to see on the road.
 const own=hue!=null&&!king?blend(hue,0x3a2c28,.16):skins[k];
 const cloth=e.fl>0?0xffdea4:e.freezeT>0?0xa5dfed:own,skin=ghost?0xd3e6e4:k==="imp"?0xe0a878:0xc9d583;
 const mantle=king?0x9c3426:plain?cloth:hue!=null?blend(own,0x2a2521,.25):hems[k],worn=plain||king?cloth:hue!=null?blend(own,0xfff2d8,.14):faded[k],metal=king?0x97793f:0x626866;
 // Gait by build: heavy kinds roll and plant, the imp scurries bent forward,
 // the bat tucks its legs and the ghost drifts.
 const heavy=king||k==="troll",quick=k==="imp";
 const stride=sin(t),lift=cos(t),r=armor?10:7.4;
 const reach=wing?.14:heavy?.46:quick?.8:.64,sway=ghost?.12:heavy?.1:.055;
 const drift=ghost?sin(t*.5):lift,blink=abs(sin(t*.075+.4))>.995?.14:1,glance=.4*sin(t*.19);
 const leather=0x45342b;
 // Weight shifts over the planted foot; the body is lowest with both feet down.
 G((ghost?1.6:heavy?-1.5:-.8)*drift,1.2+(heavy?2:1.4)*cos(t*2),0,0,0,sway*drift,1,()=>{
  if(!ghost)for(const s of SIDES){
   // The planted leg stays long; the passing leg folds at the knee, toes up.
   const f=s*stride,swing=Math.max(0,s*lift);
   G((heavy?5.3:4.2)*s,21,0,-reach*f-.15-(wing?.5:0),0,.14*s,1,()=>{
    A("spindle",0x3d342f,0,-4,0,heavy?4.1:3.45,7,heavy?4.5:3.8,0,0,0,7);
    G(0,-9,0,(wing?.9:.16)+.62*reach*swing,0,0,1,()=>{
     A("neck",leather,0,-5,0,2.64,2.9,6,1.57,0,0,7);
     A("spindle",0x2b2420,0,-10.3,1.7,3.1,2.3,5.6,.11-.3*swing,0,0,7);
    });
   });
  }
  G(0,21,0,(quick?.3:heavy?.1:.18)+.035*cos(t*2-.5),(heavy?.13:.21)*stride,0,1,()=>{
   // A deeper trunk over a wider, lower hem gives the body weight. The belt
   // disc now lies on the road as the contact shadow (see defend); the clasp stays.
   A("neck",cloth,0,6,0,r,heavy?7.4:6.4,12,-1.57,0,0,7);
   A("bell",mantle,0,-2.6,0,r+2,6.6,heavy?8.6:7.6,0,0,0,7);
   A("tile",metal,0,1.6,heavy?7.5:6.75,1.7,1.6,.62,0,0,0,1);
   if(armor)A("neck",metal,0,9,.7,10,7,8,-1.57,0,0,9);
   // Three broad cape panels instead of five narrow ones.
   if(!far)for(let j=-1;j<=1;j++){
    A("cloth",mantle,j*4.4,12,-5,5.4,3.8,(ghost?30:21)+2*cos(j*4+t),-1.19+.15*cos(t*2-1.1+j*.8),.13*j,0,7);
   }
   for(const s of SIDES){
    // Long arms swing against the legs; the elbow follows a beat behind.
    const elbow=.5+.28*s*sin(t-.7)*reach;
    G(s*r,12.4,0,reach*s*stride+(quick?-.35:0),0,s*(heavy?.42:.31),1,()=>{
     A("spindle",worn,0,-4,0,heavy?3.7:3.14,6.2,heavy?4.2:3.73,0,0,0,7);
     A("spindle",leather,0,-11,2,2.36,5.61,2.64,-elbow,0,0,7);
     A("bud",skin,0,-15.4,4.4+2*(elbow-.5),2.9,3.2,2.5);
     if(armor)for(let j=0;j<(far?1:2);j++)
      A("crag",j===0?metal:0x545760,0,1-j*2.6,0,6.1-j*.6,3.4,5.4,0,.43,0,k==="shell"?23:9);
    });
    if(wing)G(s*7,11,-5,0,.22*s*lift,s*(.16+.74*stride),1,()=>{
     for(let j=0;j<4;j++)
      A("plume",j%2?0x513853:0x392b43,s*(5+5.2*j),1+j*2.4,-3,4.4,12-j*1.6,1.8,.32,0,-s*.55,7);
    });
   }
   // The head rides each step a beat late and levels itself against the body
   // roll. Lamp eyes with a wandering pupil and a slow blink; the ears flop.
   G(0,18,1.4,-.41+.05*cos(t*2-.9),.16*sin(.46*t)-.1*stride,-.8*sway*drift,armor?1.04:1.14,()=>{
    A("skull",skin,0,1,1,.66,.73,.66,0,PI,0,7);
    A("spindle",skin,0,-2.2,6,4.9,3.1,3.5,0,0,0,7);
    A("plume",skin,0,-.2,8.2,1.7,3.3,1.9,-.19);
    // Heavy kinds scowl; the imp's brows tip up, wide-eyed.
    const scowl=heavy?.46:quick?-.12:.2;
    for(const side of SIDES){
     A("plume",skin,side*8.6,3.2,-.4,2.9,9.6,2.2,.1*cos(t*2-1.6),0,-side*(1.08+.13*cos(t*2-1.2)),7);
     A("spindle",0x1d181a,side*3+glance,1.6,7.75,.56,.72*blink,.34);
     A("bud",0xf1d28c,side*3,1.7,6.9,1.3,1.42*blink,.9,0,0,0,4);
     if(!far)A("spindle",0x4a3f30,side*3.3,3.85-.3*scowl,6.5,3.1,.9,1.2,0,0,scowl*side,7);
    }
    if(armor){
     A("spindle",metal,0,5,0,7.54,4.68,7.6,0,0,0,9);
     A("cyl",metal,0,4,0,7.87,1.26,7.85,0,0,0,1);
     if(king)for(let i=0;i<8;i++)
       A("spire",0xb88942,6.9*sin(i*.785),9,6.9*cos(i*.785),2.4,i%2?4:6,2.4,0,0,0,1);
    }else{
     A("spindle",worn,0,4,-2,7.6,5.7,8.5,0,0,0,7);
     A("plume",worn,0,8,-5,5.5,6.6,4.1,-.86+.1*cos(t*2-1.4),.32,.16,7);
    }
   });
  });
 });
}

// The road, pads, gate and bakery never move during a battle: survey them
// once per map and view size. Per frame the field is plain loops over numbers.
let L=null;
function survey(state,sx,sy,w,h,ratio){
 const map=state.map,a=sx(0,0),b=sy(0,0),c=sx(100,100),d=sy(100,100);
 if(L&&L.map===map&&L.padsRef===state.pads&&L.padN===state.pads.length&&L.w===w&&L.h===h&&L.a===a&&L.b===b&&L.c===c&&L.d===d)return L;
 const cx=w/2,cz=h/2,X=(x,y)=>sx(x,y)-cx,Z=(x,y)=>(sy(x,y)-cz)/ratio;
 // Worn, sun-warmed paving: still the lightest band, a step less chalky.
 const road={stone:0xbfae8c,bronze:0xcf9f72,ancient:0xb0ac97}[map.id]||0xab9976;
 const tone=[road,blend(road,0x5a5445,.38),blend(road,0x6c7a48,.5),0x8f887a];
 const segs=[],stones=[],knots=[];
 const gap=lite?16:11,q=lite?1.3:1,pebble=lite?4:3;
 map.paths.forEach((path,pi)=>{
  for(let j=1;j<path.length;j++){
   const x=X(path[j-1][0],path[j-1][1]),z=Z(path[j-1][0],path[j-1][1]);
   const dx=X(path[j][0],path[j][1])-x,dz=Z(path[j][0],path[j][1])-z;
   const len=hypot(dx,dz)||1,rad=22*(abs(dz)>abs(dx)?1:1/ratio),ux=dx/len,uz=dz/len;
   segs.push(x+dx/2,z+dz/2,rad,len/2,Math.atan2(dx,dz));
   // Edge slabs straddle the verge, so the road outline wanders instead of
   // running ruler-straight; every few, a loose stone lies in the grass.
   for(let i=0;i*gap<len;i++)for(const side of SIDES){
    const n=i*1.7+side*1.3+j*14+pi*5,t=Math.min(len,i*gap+gap*.3*sin(n*2.1));
    const off=side*(rad+1+2.5*sin(n*6)),kind=[0,0,1,0,2][(i*7+j*3+(side>0))%5];
    stones.push(x+ux*t+uz*off,z+uz*t-ux*off,(6.5+2.5*cos(n))*q,3.1+.8*sin(n*1.3),(7+2*sin(n*2.3))*q,n,kind);
    if((i+(side>0))%pebble===0){
     const far=side*(rad+10+4*sin(n*3));
     stones.push(x+ux*(t+4)+uz*far,z+uz*(t+4)-ux*far,3+1.5*cos(n*5),2.2,2.8+sin(n*4),n*2,3);
    }
   }
  }
  for(let j=1;j<path.length-1;j++)knots.push(X(path[j][0],path[j][1]),Z(path[j][0],path[j][1]));
 });
 const pads=[];
 for(const p of state.pads)pads.push(X(p.x,p.y),Z(p.x,p.y));
 const entry=map.paths[0][0],k=map.castle;
 return L={map,padsRef:state.pads,padN:state.pads.length,w,h,a,b,c,d,
  tone,verge:blend(road,0x47432f,.6),segs,stones,knots,pads,
  gx:X(37,entry[1]),gz:Z(37,entry[1]),bx:X(k.x,k.y),bz:Z(k.x,k.y)};
}
// Ruined gate: mossy boulders round a dark well, two broken pillars with torches.
const gateN=lite?5:8;
function gate(A,time){
 A("crag",dirt,0,-3.4,0,52,3,48,0,.6,0,23);
 A("barrel",0x17131f,0,1.5,0,33,2.5,36,0,0,0,7);
 for(let j=0;j<10;j++){
  const a=j*PI/5;
  A("crag",j%3?0x8b8272:0x6f7458,37*sin(a),2,39*cos(a),9+2*cos(j*4),6+2.4*cos(3*a),7.5,0,a,0,23);
 }
 for(let j=0;j<gateN;j++){
  const p=j*2*PI/gateN-time*1.4,r=12+j*14/gateN;
  A("bud",j%3?0xb49ccf:0x7f689c,r*sin(p),7+2*sin(p*4),r*cos(p),1.3,1.3,3.2,0,p+PI*.5,0,4);
 }
 A("bell",fieldstone,-34,18,-12,8.5,21,8.5,0,0,0,20);
 A("plume",0xffa64e,-34,44,-12,4.1,9+sin(time*3-1),4,0,0,0,4);
 A("bell",fieldstone,34,11,-12,9,14,9,0,0,0,20);
 A("plume",0xffa64e,34,30,-12,4.1,9+sin(time*3+1),4,0,0,0,4);
 A("crag",0x857b6d,47,1,2,8,5,6,.3,1.1,0,23);
}
const bubble={kind:"",fl:0,freezeT:0};

D.defend=(ctx,w,h,state,sx,sy,defs,scale,time,face,colors,elements)=>{
 const pitch=.81,ratio=sin(pitch),cx=w/2,cz=h/2;
 const tr=ctx.getTransform();
 const ex=Math.max(72,Math.ceil(Math.max(tr.e,ctx.canvas.width-w*tr.a-tr.e)/tr.a)+3);
 const ey=Math.max(112,Math.ceil(Math.max(tr.f,ctx.canvas.height-h*tr.d-tr.f)/tr.d)+3);
 const cam=D.ortho(w+2*ex,h+2*ey,pitch,Math.max(w,h/ratio)*.71);
 const point=(x,y)=>[sx(x,y)-cx,0,(sy(x,y)-cz)/ratio];
 return D.frame(ctx,"defense",-ex,-ey,w+2*ex,h+2*ey,time,cam,g=>{
  const {add:A,group:G}=g;
  ZRelief.ground(g,cam,w,h,ratio,state,point,ex,ey/ratio);
  const F=survey(state,sx,sy,w,h,ratio),road=F.tone[0],S=F.segs,R=F.stones,K=F.knots,P=F.pads;
  for(let i=0;i<S.length;i+=5){
   // A darker verge under the paving seats the road in the grass.
   A("paving",F.verge,S[i],-1.3,S[i+1],S[i+2]+3.5,1,S[i+3]+2,0,S[i+4],0,21);
   A("paving",road,S[i],-.5,S[i+1],S[i+2],1,S[i+3],0,S[i+4],0,21);
  }
  for(let i=0;i<R.length;i+=7){
   const k=R[i+6];
   A("crag",F.tone[k],R[i],k===3?-2:-3.2,R[i+1],R[i+2],R[i+3],R[i+4],0,R[i+5],0,k===3?23:21);
  }
  for(let i=0;i<K.length;i+=2){
   A("cyl",F.verge,K[i],-4.7,K[i+1],27.5,3.6,27.5/ratio,0,0,0,21);
   A("cyl",road,K[i],-4,K[i+1],24,3.6,24/ratio,0,0,0,21);
  }
  for(let i=0;i<state.pads.length;i++){
   const tower=state.pads[i].tower;
   pad(A,P[2*i],P[2*i+1],!!tower,tower?tint(colors[elements[tower.kind]]):0);
  }
  G(F.gx,0,F.gz,0,0,0,1,()=>gate(A,time));
  G(F.bx,0,F.bz,0,-.27,0,1,()=>bakery(A,G,time));
  for(const t of state.towers){
   const grow=1+.14*sin(PI*(t.grow||0));
   G(sx(t.x,t.y)-cx,0,(sy(t.x,t.y)-cz)/ratio,0,0,0,grow*scale*.81,()=>beacon(g,t,time,tint(colors[elements[t.kind]])));
  }
  const many=state.monsters.length>(lite?8:16);
  // Contact shadows are flat discs in the road's own tone, darkened: the
  // same mesh and material as the belt each goblin gave up, so no new batch.
  const shade=blend(road,0x231f1b,.52);
  for(const e of state.monsters){
   if(e.hidden&&e.revealT<=0)continue;
   const x=sx(e.x,e.y)-cx,z=(sy(e.x,e.y)-cz)/ratio,m=defs[e.kind],sgn=face(e,x+cx);
   const phase=e.freezeT>0?0:e.t*(m.fly?14:9);
   const r=m.w*scale/(e.kind==="bat"?58:47);
   // Flyers crest just after the downstroke; walkers bob inside visitor().
   const y=m.fly?28+5*sin(phase+2):0;
   const sh=m.r*scale*(m.fly?.62-.05*sin(phase+2):.92);
   A("cyl",shade,x+(m.fly?5:2),1.1,z+m.r*.7/ratio+(m.fly?4:1),sh,.4,sh*.6,0,0,0,7);
   if(e.el)A("trim",tint(colors[e.el]),x,2.2,z+m.r*.7/ratio,m.r*scale*1.2,12,m.r*scale*.82,0,0,0,4);
   G(x,y+2,z+m.r*.7/ratio,-.18,.66*sgn,0,r*1.32,()=>visitor(g,e,phase,many,e.el?tint(colors[e.el]):null));
  }
  // Goblins sent home float up inside a bubble. Draw the same 3D goblin
  // the player was fighting, on the bubble's screen path (the game draws
  // the bubble film over it). Before the delay they stand where they were.
  for(const b of state.fx?.homes||[]){
   const m=defs[b.kind];if(!m)continue;
   const t=b.t-b.delay,hx=sx(b.x,b.y),hy=sy(b.x,b.y);
   if(t>1.75)continue;
   const W=m.w*scale,rise=t>0?t*t*60+t*50:0;
   const px=t>0?hx+sin(t*5)*8+b.vx*t:hx,py=hy-rise;
   if(py< -h)continue;
   const grow=t>0?.7:1;
   const r=W/(b.kind==="bat"?58:47)*1.32*grow;
   const tumble=t>0?.35*sin(t*4.2):0;
   const sgn=(b.face||1)>0?1:-1;
   G(px-cx,0,(py+W*.28*grow-cz)/ratio,-.18+tumble*.4,.66*sgn+t*1.6,tumble,r,()=>{
    bubble.kind=b.kind;visitor(g,bubble,t>0?t*9:0,true,b.el?tint(colors[b.el]):null);
   });
  }
 });
};
})();
