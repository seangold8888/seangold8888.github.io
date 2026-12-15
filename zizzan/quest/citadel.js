(() => {
"use strict";
const D=window.ZDepth;
if(!D)return;
const {PI,cos,sin,hypot}=Math;
const stone=0x988675,iron=0x514e48,slate=0x485259,cedar=0x8c6a4b,ember=0xffc578;
const forms={
 fire:[0x813920,0xff9942],ice:[0x345471,0x96e6ff],bolt:[0x493858,0xd2afff],
 wind:[0x31554b,0xa1e7c1],light:[0x816239,0xffdd92]
};
function pad({add:A,group:G},occupied,color){
 A("barrel",0x6c6054,0,-3,0,36,4.5,36,0,0,0,2);
 A("barrel",0x443d31,0,2,0,33,1,33,0,0,0,2);
 for(let i=0;i<12;i++){
  const a=i*PI/6;
  A("box",i%2?0xbaa489:0x9f9686,31*sin(a),2+.77*cos(i*4),31*cos(a),8,4.5,5.7,0,a,.021*i,2);
 }
 if(occupied)A("trim",color,0,5,0,37,9,37,0,0,0,4);
 else{
  A("box",0xffe2a5,0,4,0,14,1.7,3.1,0,0,0,4);
  A("box",0xffe2a5,0,4,0,3.1,1.7,14,0,0,0,4);
 }
}
function roof(A,y,size,color){
 for(let j=0;j<6;j++){
  const r=size*(1-j*.147);
  A("cone",j%2?color:slate,0,y+size*(.66+j*.10),0,r,size*(.64-j*.09),r,0,0,0,2);
 }
 A("bell",iron,0,y+1.28*size,0,2.2,8,2.2,0,0,0,1);
}
function beacon(g,t,time){
 const {add:A,group:G}=g,[wall,fire]=forms[t.kind]||forms.light,lv=t.lv;
 const h=53+lv*4;
 A("keep",0xb7ab9b,0,h*.5,0,28,h*.5,28,0,0,0,20);
 for(let i=0;i<8;i++)G(0,0,0,0,i*PI*.25,0,1,()=>{
   A("tile",0x928676,8,h*.38,21,2.45,h*.4,4.3,-.13,0,0,20);
   A("tile",0x272021,0,h*.55,19.88,2.6,7,.6);
   A("tile",ember,0,h*.57,20.43,1.12,5,.51,0,0,0,4);
   A("tile",0x877664,0,h*.55-8,20.4,3.37,.85,1.65,0,0,0,20);
   A("tile",0x605342,7,h-7,22,1.9,5.5,2,-.52,0,0,10);
   if(i%2===0)A("tile",wall,4,h-17,21,2.49,8,1.6,0,0,.03,7);
 });
 A("cyl",0x7d7263,0,h,0,25,1.64,25,0,0,0,20);
 A("cyl",0x403327,0,h+2,0,24,1.2,24,0,0,0,10);
 const wind=t.kind==="wind",lantern=t.kind==="bolt"||t.kind==="light";
 if(wind||lantern){
   const reach=wind?19:15;
   A("cyl",wind?0x8f7961:fire,0,h+10,0,reach,9,reach,0,0,0,wind?20:4);
   for(let i=0;i<10;i++){
     const a=i*PI*.2;
     A("tile",0x452f22,reach*sin(a),h+11,reach*cos(a),1.44,9,1.66,0,a,0,10);
   }
   A("cone",wind?0x7c4935:wall,0,h+34,0,26,16,26,0,0,0,24);
   A("spire",iron,0,h+52,0,2,8,2,0,0,0,1);
   if(wind){
     G(0,h+21,26,0,0,time*.91,1,()=>{
       for(let i=0;i<4;i++)G(0,0,0,0,0,i*PI/2,1,()=>{
         A("tile",cedar,0,14,0,1.13,17,1.17,0,0,0,10);
         A("tile",0xd2c3a0,4,19,0,3.76,11,.43,0,.24,0,7);
         for(let j=0;j<5;j++)A("tile",cedar,4,9+j*5,1,4.16,.36,.5,0,.24,0,10);
       });
       A("barrel",iron,0,0,1,3,3,3,PI/2,0,0,1);
     });
   }else if(t.kind==="bolt")A("facet",fire,0,h+57,0,4,8,4,0,time,0,4);
 }else{
   for(let i=0;i<20;i++)G(0,h+5,0,0,i*PI/10,0,1,()=>{
     A("tile",0xb1a290,0,0,23,3.5,i%2?2:5.2,2.3,0,0,0,20);
   });
   A("bell",iron,0,h+8,0,13,6,13,PI,0,0,9);
   if(t.kind==="fire"){
     for(let i=0;i<16;i++){
       const a=i*2.4,r=11*Math.sqrt(i/16);
       A("plume",i%3?0xe8651e:0xffdc77,r*sin(a),h+19+3*sin(a+time*6),r*cos(a),3.2,13+4*cos(a+time*4),3.8,.27*sin(time*4+a),a,.19,4);
     }
   }else for(let i=0;i<12;i++){
     const a=i*2.4,r=12*Math.sqrt(i/12);
     A("facet",i%2?0x9fd5e6:0x43839f,r*sin(a),h+24,r*cos(a),4,27-i,4,r*.041,a,0,i%4===0?4:9);
   }
 }
 if(lv>=3){
   const s=t.branch==="a"?1:-1;
   A("cyl",cedar,s*22,h+14,1,.87,22,.87,0,0,0,10);
   A("cloth",wall,s*22,h+32,1,6.3,2,17,0,-s*1.45,1.5,7);
 }
}


function bakery({add:A,group:G},time){
 A("box",0x988670,0,21,0,47,28,32,0,0,0,20);
 A("box",0x372621,0,16,30,15,17,3);
 A("box",0x221816,0,36,30,8,8,3,0,0,.78);
 for(const side of [-1,1]){
   A("box",slate,side*26,68,0,37,4,37,0,0,-side*.64,24);
   A("box",cedar,side*26,67,37,36,2,3,0,0,-side*.64,10);
   A("box",cedar,side*43,25,33,3,26,2,0,0,0,10);
   A("box",ember,side*30,25,33,5,10,1,0,0,0,4);
   A("tile",cedar,side*30,25,34,6,1,1.3,0,0,0,10);
 }
 A("box",stone,23,79,-11,8,22,8,0,0,0,2);
 A("box",0x51332a,23,102,-11,10,2,10,0,0,0,2);
 G(-39,0,21,0,0,0,1,()=>{
  A("bell",0xb7a58d,0,31,0,27,32,27,0,0,0,2);
  roof(A,59,28,slate);
  A("box",ember,0,42,20,3,7,1,0,0,0,4);
 });
 A("plume",0xe77729,0,12,36,9,10+sin(time*6),4,0,0,0,4);
}
const skins={slime:0x4f623c,imp:0x984b2f,shell:0x635240,bat:0x49344a,ghost:0x698a98,troll:0x7c3e2e,boss:0x43343a};
// Long-legged woodland goblins, with separate hip, knee and shoulder joints.
function visitor(g,e,t,far){
 const {add:A,group:G}=g,k=e.kind,king=k==="boss",wing=k==="bat";
 const armor=king||k==="shell"||k==="troll",ghost=k==="ghost";
 const cloth=e.fl>0?0xffdea4:e.freezeT>0?0xa5dfed:skins[k],skin=ghost?0x8fa9ad:k==="imp"?0x987359:0x899061;
 const mantle=king?0x772e25:cloth,metal=king?0xa98241:0x697272;
 const stride=sin(t),r=armor?10:7.4;
 const leather=0x473127;
 G(0,1.2+1.4*cos(t*2),0,0,0,.05*stride,1,()=>{
  if(!ghost)for(const s of [-1,1]){
   const f=s*stride;
   G(4.2*s,21,0,-.66*f-.15,0,.14*s,1,()=>{
    A("spindle",0x3b312c,0,-4,0,3.45,7,3.8,0,0,0,7);
    G(0,-9,0,.32+.4*s*cos(t),0,0,1,()=>{
     A("neck",leather,0,-5,0,2.64,2.9,6,1.57,0,0,7);
     A("spindle",0x2a211d,0,-10.3,1.4,2.8,2.35,4.9,.11,0,0,7);
    });
   });
  }
  G(0,21,0,.16,.21*stride,0,1,()=>{
   A("neck",cloth,0,6,0,r,6.2,12,-1.57,0,0,7);
   A("bell",mantle,0,-2,0,r+1,6,7,0,0,0,7);
   A("cyl",leather,0,1,0,r*.88,1.8,6.5,0,0,0,7);
   A("tile",metal,0,1,6.65,1.7,1.6,.62,0,0,0,1);
   if(armor)A("neck",metal,0,9,.7,10,7,8,-1.57,0,0,9);
   if(!far)for(let j=-2;j<=2;j++){
    A("cloth",mantle,j*2.8,12,-5,3.55,3.8,(ghost?30:21)+2*cos(j*4+t),-1.19+.13*cos(t+j),.13*j,0,7);
   }
   for(const s of [-1,1]){
    G(s*r,12,0,.68*s*stride,0,s*.31,1,()=>{
     A("spindle",cloth,0,-4,0,3.14,6.2,3.73,0,0,0,7);
     A("spindle",leather,0,-11,2,2.36,5.61,2.64,-.51,0,0,7);
     A("bud",skin,0,-15,4.4,2.45,3,2.1);
     if(armor)for(let j=0;j<3;j++)
      A("crag",j===0?metal:0x545760,0,1-j*2.05,0,6.1-j*.48,3.1,5.4,0,.43,0,k==="shell"?23:9);
    });
    if(wing)G(s*7,11,-5,0,0,s*.81*sin(t),1,()=>{
     for(let j=0;j<6;j++)
      A("plume",j%2?0x513853:0x392b43,s*(5+3.4*j),1+j*1.6,-3,3.2,12-j,1.8,.32,0,-s*.55,7);
    });
   }
   G(0,18,1,-.39,.14*sin(.46*t),0,1,()=>{
    A("skull",skin,0,1,1,.66,.73,.66,0,PI,0,7);
    A("spindle",skin,0,-2,6,4.7,3.1,3.3,0,0,0,7);
    A("plume",skin,0,.08,8,1.55,3.17,1.7,-.19);
    for(const side of [-1,1]){
     A("plume",skin,side*8,3,0,2.46,7.4,2.16,0,0,-side*1.01,7);
     A("spindle",0x322b23,side*2.86,1.6,6.7,2.09,1.3,.83,0,0,.23*side);
     A("bud",0xf6ca72,side*2.8,1.68,7.34,.82,.86,.6,0,0,0,4);
     A("spindle",0x514430,side*3.23,3.6,6.2,3.08,.94,1.16,0,0,.24*side,7);
    }
    if(armor){
     A("spindle",metal,0,5,0,7.54,4.68,7.6,0,0,0,9);
     A("cyl",metal,0,4,0,7.87,1.26,7.85,0,0,0,1);
     if(king)for(let i=0;i<8;i++)
       A("spire",0xb88942,6.9*sin(i*.785),9,6.9*cos(i*.785),2.4,i%2?4:6,2.4,0,0,0,1);
    }else{
     A("spindle",cloth,0,4,-2,7.6,5.7,8.5,0,0,0,7);
     A("plume",cloth,0,8,-5,5.5,6,4.1,-.86,.32,.16,7);
    }
   });
  });
 });
}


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
  const color={stone:0xcab998,bronze:0xe3b280,ancient:0xbcb7a4}[state.map.id]||0xb5a17b;
  for(const path of state.map.paths){
   for(let j=1;j<path.length;j++){
    const [x,,z]=point(...path[j-1]),[a,,b]=point(...path[j]);
    const length=hypot(a-x,b-z),radius=22*(Math.abs(b-z)>Math.abs(a-x)?1:1/ratio);
    G(x,0,z,0,Math.atan2(a-x,b-z),0,1,()=>{
     A("paving",color,0,-.5,length*.5,radius,1,length*.5,0,0,0,21);
     // Curb stones: half as many, a little longer, on light devices.
     const gap=D.lite?12:7,long=D.lite?1.55:1;
     for(let i=0;i<length/gap;i++){
      for(const side of [-1,1]){
       const n=i*1.6*gap/7+side+j*14;
       A("crag",color,side*(radius+2+2*sin(n*6)),-4,gap*i,5+2*cos(n),4.2+sin(n),6*long,0,n,0,21);
      }
     }
    });
   }
   for(const p of path.slice(1,-1))G(...point(...p),0,0,0,1,()=>{
    A("cyl",color,0,-4,0,24,3.6,24/ratio,0,0,0,21);
   });
  }
  for(const p of state.pads)G(...point(p.x,p.y),0,0,0,1,()=>pad(g,!!p.tower,p.tower?parseInt(colors[elements[p.tower.kind]].slice(1),16):0));
  const entry=state.map.paths[0][0];
  G(...point(37,entry[1]),0,0,0,1,()=>{
   A("barrel",0x191422,0,2,0,35,3,38,0,0,0,7);
   for(let j=0;j<14;j++){
    const a=j*PI/7;
    A("box",j%2?0x897a63:0x746b57,37*sin(a),4+3*cos(3*a),39*cos(a),8.2,9,6.5,0,a,.08*sin(5*a),2);
    const p=a-time*1.4,r=12+j*1.19;
    A("bud",j%3?0xbc98dd:0x8866ac,r*sin(p),7+2*sin(p*4),r*cos(p),1.15,1.2,2.8,0,p+PI*.5,0,4);
   }
   for(const side of [-1,1]){
    A("bell",0x887966,34*side,16,-12,9,19,9,0,0,0,2);
    A("plume",0xffa64e,34*side,40,-12,4.1,9+sin(time*3+side),4,0,0,0,4);
   }
  });
  const c=state.map.castle;
  G(...point(c.x,c.y),0,-.27,0,1,()=>bakery(g,time));
  for(const t of state.towers){
   const grow=1+.14*sin(Math.PI*(t.grow||0));
   G(...point(t.x,t.y),0,0,0,grow*scale*.81,()=>beacon(g,t,time));
  }
  for(const e of state.monsters){
   if(e.hidden&&e.revealT<=0)continue;
   const [x,,z]=point(e.x,e.y),m=defs[e.kind],sgn=face(e,x+cx);
   const phase=e.freezeT>0?0:e.t*(m.fly?14:9);
   const r=m.w*scale/(e.kind==="bat"?58:47);
   const y=m.fly?28+5*sin(phase):Math.abs(sin(phase))*3;
   if(e.el)A("trim",parseInt(colors[e.el].slice(1),16),x,2.2,z+m.r*.7/ratio,m.r*scale*1.2,12,m.r*scale*.82,0,0,0,4);
   G(x,y+2,z+m.r*.7/ratio,-.18,.66*sgn,0,r*1.04,()=>visitor(g,e,phase,state.monsters.length>(D.lite?8:16)));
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
   const r=W/(b.kind==="bat"?58:47)*1.04*grow;
   const tumble=t>0?.35*sin(t*4.2):0;
   const sgn=(b.face||1)>0?1:-1;
   G(px-cx,0,(py+W*.28*grow-cz)/ratio,-.18+tumble*.4,.66*sgn+t*1.6,tumble,r,()=>visitor(g,{kind:b.kind,fl:0,freezeT:0},t>0?t*9:0,true));
  }
 });
};
})();
