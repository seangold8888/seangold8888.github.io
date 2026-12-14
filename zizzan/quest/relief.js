// Outdoor environments. Geometry lives in world units. The sea mirrors the
// same meshes from a camera reflected about its mean water level.
(() => {
"use strict";
const {sin,cos,PI,floor,hypot,abs,pow,max,min}=Math;
const fragment=`
uniform sampler2D mirrorMap;
uniform vec2 viewport;
uniform float region,travel;
uniform bool reflected;
float fb(vec2 p){
 vec2 q=mat2(1.68,-1.21,1.21,1.68)*p;
 return noise(p)*.52+noise(q)*.28+noise(2.17*q)*.14+noise(q*4.33)*.06;
}
vec3 valley(float m,vec3 N,vec3 V,vec3 base){
 vec3 P=world;
 float dusk=float(region==3.||region==6.);
 float dark=float(night>.1);
 vec3 mist=mix(mix(vec3(.91,.89,.77),vec3(1.,.71,.45),dusk),vec3(.17,.29,.43),dark);
 vec3 zen=mix(mix(vec3(.13,.46,.8),vec3(.22,.29,.46),dusk),vec3(.012,.021,.079),dark);
 vec3 sun=normalize(vec3(-.19,dark>.5?.33:dusk>.5?.16:.32,-1.));
 vec3 gold=mix(vec3(1.,.81,.51),vec3(.58,.8,1.),dark);
 if(m==12.){
   float elev=max(.0,-V.y);
   vec2 uv=-V.xz/(.11+elev);
   float d=length(-V-sun);
   // One octave stack plus a single detail tap: rounder, calmer clouds.
   float clouds=fb(uv*vec2(1.,2.)+vec2(.008*time,0.));
   clouds=.86*clouds+.14*noise(uv*vec2(2.7,6.8));
   vec3 sky=mix(mist,zen,1.-exp(-elev*3.4));
   vec3 vapor=mix(mist*.95,vec3(1.,.983,.91)-dark*vec3(.72,.62,.51),smoothstep(.36,.66,clouds));
   // Fair-weather sky: scattered bright clouds, mostly open blue.
   sky=mix(sky,vapor,.62*smoothstep(.5,.7,clouds));
   sky+=dark*.87*step(.996,hash(floor(P.xy*.038)))*smoothstep(.1,.5,elev);
   sky+=gold*(.12*exp(-d*3.)+.48*exp(-d*13.)+1.35*(1.-smoothstep(.032,.035,d)));
   return sky;
 }
 if(m==15.){
   vec2 q=(P.xz-vec2(0,travel))*vec2(.016,.084);
   float w1=noise(q*.48+time*vec2(.21,-.32));
   float wave=noise(q*1.25+vec2(-time*.37,time*.45)+2.*w1);
   // Calm, clear water: small mirror wobble, soft sun path, no per-pixel sparkle.
   vec2 uv=gl_FragCoord.xy/viewport;
   float edge=clamp(V.y,0.,1.);
   vec2 jitter=vec2((w1-.5)*.006,(wave-.5)*.018+(w1-.5)*.014)*(.6+edge);
   vec3 reflectedLight=texture(mirrorMap,uv+jitter).rgb;
   // Clear turquoise river with sun glints, so the
   // big water area reads bright and fast instead of one flat teal.
   vec3 water=mix(vec3(.05,.37,.47),vec3(.16,.7,.72),.62*w1+.38*wave);
   if(region==6.)water*=vec3(.96,.94,1.02);
   water*=1.-dark*.72;
   float fres=.14+.5*pow(1.-edge,2.8);
   vec3 surface=mix(water,reflectedLight,fres);
   // 12-14: thin foam lines read as white worms over the whole river on play; removed.
   float near=1.-smoothstep(900.,4200.,-P.z);
   float line=exp(-abs(V.x+sun.x+(wave-.5)*.16)*11.);
   float glitter=smoothstep(.62,.9,wave*.6+noise(q*5.1+time*vec2(.6,-.9))*.4);
   surface+=gold*line*(.1+glitter*.55)+gold*glitter*.05*near;
   return mix(surface,mix(mist,zen,.45)*.7,.4*smoothstep(3600.,9200.,-P.z));
 }
 if(reflected&&P.y< -90.)discard;
 float light=max(.0,dot(N,normalize(vec3(-.83,.73,-.29))));
 vec3 albedo=base;
 vec2 uv=vec2(P.x+.74*P.z,P.y+.29*P.z);
 // Fine grain fades out once it gets smaller than a pixel, so distant
 // slopes stay flat colour instead of crawling while the camera moves.
 // Distance based (no derivatives inside the material branch).
 float fine=1.-smoothstep(1600.,4800.,length(eye-world));
 float grain=mix(.5,noise(uv*.19),fine);
 if(m==13.||m==14.){
   float detail=fb(uv*.009);
   vec3 cliff=textile(uv*.00165,vec2(1,0));
   float face=clamp(N.y+.33*(detail-.5)+.18*(grain-.5),0.,1.);
   float snow=smoothstep(1170.,1890.,P.y+640.*(detail-.53)+140.*(grain-.5))*smoothstep(.12,.74,face);
   vec3 rock=vec3(.41,.4,.39)*(.42+cliff*.95)*(.66+.56*detail);
   if(region==2.)rock*=vec3(1.59,1.52,1.36);
   vec3 forest=albedo*(.62+.5*grain+.3*detail);
   albedo=mix(rock,forest,smoothstep(.48,.78,face)*(1.-smoothstep(550.,1250.,P.y)));
   albedo=mix(albedo,vec3(.93,.965,1.),snow);
   albedo*=.7+.3*smoothstep(-90.,15.,P.y);
   // Far range: a cooler, lighter layer so it separates from the near bank.
   if(m==14.)albedo=mix(albedo,albedo*vec3(.82,.92,1.08),.6)+vec3(.05,.07,.1);
 }else if(m==16.){
   // Trees: darker, steadier crowns that read against the bank behind.
   albedo*=.5+.46*localPosition.y+.3*grain;
   light=.22+.7*light;
 }else if(m==17.){
   vec2 windows=vec2(P.x+P.z,P.y)*vec2(.037,.042);
   vec2 pane=abs(fract(windows)-.5);
   if(pane.x<.28&&pane.y<.32&&hash(floor(windows))>.63)return mix(vec3(.46,.87,1.),vec3(1.,.63,.29),hash(floor(windows)*4.));
 }
 vec3 lit=albedo*(mix(vec3(.47,.56,.63),vec3(.21,.31,.52),dark)+gold*light*(1.39-dark*.64));
 // Aerial perspective: starts later and stays thinner, tinted toward the
 // sky blue rather than white, so mid and far layers separate without a milky wash.
 float air=1.-exp(-max(0.,-P.z-900.)*.0001);
 float veil=exp(-abs(P.y-90.)*.004)*.1;
 lit=mix(lit,mix(mist,zen,.5),air*.74+veil*air);
 lit+=gold*.08*air*exp(-abs(V.x+sun.x)*5.);
 return lit;
}
vec3 highland(float m,vec3 N,vec3 V,vec3 base,float shade,float light){
 vec2 p=world.xz;
 // World-space grain (was per-screen-pixel hash): no static crawl or
 // smear when the colour buffer is scaled up on phones.
 float grain=.3+.4*noise(p*.21+world.y*.13);
 float variation=fb(p*.026);
 vec3 albedo=base;
 if(m==19.){
   vec3 dirt=vec3(.37,.285,.17);
   float beds=fb(p*.008)+.29*(variation-.5)+.1*(grain-.5);
   vec3 grass=mix(base*.66,base*1.36,smoothstep(.18,.77,beds));
   albedo=mix(dirt,grass,smoothstep(.15,.34,beds));
   albedo*=.78+.3*variation+.12*grain;
   albedo*=.86+.22*textile(p*.007,vec2(1,0)).g;
 }else if(m==20.){
   vec2 uv=vec2(world.x+.62*world.z,-world.y)*vec2(.089,.165);
   uv.x+=floor(uv.y)*.5+.046*noise(uv*2.);
   vec2 edge=abs(fract(uv)-.5);
   float mortar=smoothstep(.38,.51,max(edge.x,edge.y));
   albedo*=.61+hash(floor(uv))*.46+grain*.23;
   albedo*=1.-mortar*.48;
   albedo*=.83+.32*noise(uv*.36);
   albedo*=.61+.39*smoothstep(0.,25.,world.y);
 }else if(m==21.){
   vec2 q=p*vec2(.072,.097)+.14*vec2(noise(p*.12),noise(p.yx*.112));
   vec2 f=fract(q);
   float best=9.,next=9.,tint=.0;
   for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
     vec2 a=vec2(i,j),b=floor(q)+a;
     vec2 d=a+.16+.68*vec2(hash(b),hash(b+34.))-f;
     float r=dot(d,d);
     if(r<best){next=best;best=r;tint=hash(b+8.);}
     else next=min(next,r);
   }
   // Road: brighter, even cobbles with soft joints so the path reads
   // as one light band against the grass.
   float sand=smoothstep(.012,.115,next-best+.05*(grain-.5));
   albedo=mix(base*.64,base*(.92+.2*tint+.1*grain),sand);
   albedo*=.88+.22*variation;
   albedo*=.7+.3*smoothstep(-4.,.5,world.y);
 }else if(m==22.){
   albedo*=.5+.47*localPosition.y+.58*grain;
 }else if(m==23.){
   albedo*=.54+.41*grain+.43*variation;
   albedo*=.57+.74*textile((p+world.y)*.012,vec2(1,0)).g;
 }else if(m==24.){
   float tile=fract(world.y*.24);
   albedo*=(.59+.34*grain+.21*variation)*(.64+.43*tile);
 }
 // Slightly less grey fill, a little more warm sun: clearer daylight forms.
 vec3 shadeColor=vec3(.41,.48,.55)*(.85+.15*N.y);
 vec3 diffuse=vec3(.92,.8,.62)*(.08+.92*shade)*max(0.,light);
 return albedo*(shadeColor+diffuse);
}
`;
function rnd(n){const v=sin(n*37.231+73.731)*42143.617;return v-floor(v);}
function noise(x,y,wrap=0){
 const i=floor(x),j=floor(y);
 let a=x-i,b=y-j;
 a*=a*(3-2*a);b*=b*(3-2*b);
 const row=k=>rnd(i+171*k)*(1-a)+rnd(i+1+171*k)*a;
 return row(wrap?(j%wrap+wrap)%wrap:j)*(1-b)+row(wrap?((j+1)%wrap+wrap)%wrap:j+1)*b;
}
function ridges(x,z,wrap=0){
 let amp=.56,sum=0;
 for(let k=0;k<6;k++){
   sum+=amp*(1-abs(2*noise(x,z,wrap)-1));
   x=x*2+7.41;z*=2;wrap*=2;amp*=.485;
 }
 return sum;
}
const section=5600;
function shore(u,v){
 const w=noise(32,v*5,5);
 const f=ridges(u*4+64,v*7,7);
 const x=345+w*595+190*(noise(20,v*13,13)-.5)+u*3600;
 const y=-190+pow(u,.79)*(790+1530*f)+540*(f-.5)*min(1,9*u);
 return [x,y,-section*v];
}
// Each branch is a bent fan of needle clusters. The leading tip is
// narrower than the drooping lowest whorl.
function spruce(count){
 const data=[],indices=[];
 function tri(a,b,c,n){
   const j=data.length/6;
   for(const p of [a,b,c])data.push(...p,...n);
   indices.push(j,j+1,j+2);
 }
 for(let i=0;i<5;i++){
   const v=a=>[.022*sin(a),0,.022*cos(a)];
   tri(v(i*1.257),v((i+1)*1.257),[0,1,0],[sin(i),0,cos(i)]);
 }
 for(let i=0;i<count;i++){
   const t=i/count,y=.09+t*.9,a=2.39996*i;
   const r=(1-t)*(.105+.14*rnd(i))+ .013;
   const q=(length,angle,height)=>[length*r*sin(a+angle),y+r*height,length*r*cos(a+angle)];
   const root=q(0,0,.45),end=q(1,0,-.16),ridge=q(.59,0,.15);
   for(const s of [-1,1]){
     const p=q(.66,s*.48,-.36),l=q(.9,s*.33,-.29);
     const n=[sin(a+s*.6),.52+rnd(i*3),cos(a+s*.6)];
     tri(root,ridge,p,n);tri(ridge,p,end,n);tri(ridge,l,end,n);
     if(count>30)tri(ridge,q(.57,s*.69,-.27),q(.95,s*.49,-.32),n);
   }
 }
 return {data,indices};
}
function shapes(surface,lathe,loft){
 const far=o=>({...o,vista:true});
 // Light devices build coarser repeated shapes: ground, banks, trees, rocks.
 const lite=!!window.ZDepth?.lite,k=n=>lite?Math.max(4,Math.round(n*.6)):n;
 const plane=surface(1,1,(u,v)=>[2*u-1,0,1-2*v]);
 const cube=surface(4,1,(u,v)=>[Math.SQRT2*sin(2*PI*u+PI/4),v*2-1,Math.SQRT2*cos(2*PI*u+PI/4)]);
 return {
  heavens:far(surface(1,1,(u,v)=>[u*2-1,v*2-1,0])),
  lake:far(plane),shore:far(surface(k(68),k(112),shore)),
  // Light devices, result screen: the same bank at half resolution for
  // sections far beyond the deck, where a phone cannot show the difference.
  ...(lite?{distantShore:far(surface(k(34),k(56),shore))}:{}),
  range:far(surface(k(156),k(48),(u,v)=>{
    const f=ridges(u*12+7.72,v*3+11.8);
    return [(u-.5)*31000,-470+pow(v,.78)*(1900+3800*f)+940*(f-.5),-v*4600];
  })),
  fir:far(spruce(lite?14:21)),skyline:far(cube),
  heath:surface(lite?56:100,lite?66:120,(u,v)=>{
   const x=u*2-1,z=1-2*v,a=ridges(9*u,9*v);
   return [x,-7+5*a+max(0,max(abs(x),abs(z))-.52)*74*a,z];
  }),
  pine:spruce(lite?26:47),
  crag:surface(lite?8:12,lite?5:8,(u,v)=>{
   const a=u*2*PI,b=PI*(v-.5),r=cos(b)*(.7+.43*noise(3*sin(a),3*cos(a)+v*6));
   return [sin(a)*r+.24*v,sin(b)*(.9+.24*noise(8+sin(a)*cos(b),4*v)),cos(a)*r];
  }),
  paving:plane,
  keep:lathe([[-1,.01],[-1,1],[-.88,.96],[-.87,.92],[-.67,.8],[-.61,.84],[-.59,.76],[.6,.7],[.68,.76],[.74,.75],[.84,.84],[1,.84],[1,.01]],32),
  trim:surface(32,5,(u,v)=>{
   const a=u*2*PI,b=v*2*PI,r=1+.043*cos(b);
   return [sin(a)*r,.105*sin(b),cos(a)*r];
  }),
  neck:loft([[-1,.02,.02,.19],[-.74,.57,.49,.13],[-.2,.84,.87,.04],[.3,1,.91,0],[.78,.76,.73,0],[1,.01,.01,.04]]),
 };
}
function valley(g,cam,perspective,w,h,region,travel,look,hor,altitude){
 const {add:A}=g,flight=region===6;
 const f=flight?max(400,h*.61,w*.62):760;
 const s=perspective(w,h,f,hor,altitude);
 s.level=-90;
 // Lateral eye movement leaves the playable lane fixed.
 s.eye[0]=look;s.matrix[12]=-2*f*look/w;
 cam.scene=s;cam.travel=travel;cam.region=region;
 A("heavens",0xffffff,0,0,-21200,48000,48000,1,0,0,0,12);
 A("lake",0x226268,0,-90,-9300,22300,1,10200,0,0,0,15);
 const forest=[0x335f3a,0x375c51,0x719376,0x926333,0x6c783e,0x24414d,0x2b5744][region];
 const shift=(travel+region*731)%section;
 A("range",forest,look*.5+sin(travel*.00008)*1340+region*1026-1450,-210,-7600,region%2?-1:1,[.89,1.06,.29,.68,.47,.4,.87][region],1,0,0,0,14);
 for(const side of [-1,1]){
   const dz=(shift+(side<0?0:2391))%section;
   const wide=flight?.84:region===2?1.38:1;
   const high=[.82,1.16,.51,.84,.61,.32,1.17][region];
   for(let j=-1;j<3;j++){
     const z=dz-j*section;
     if(z-section>f||z< -10900)continue;
     A(cam.podium&&window.ZDepth?.lite&&z< -4200?"distantShore":"shore",forest,0,-90+90*high,z,wide*side,high,1,0,0,0,13);
     // Light devices keep every other tree; the shore mesh still fills the bank.
     const thin=window.ZDepth?.lite?2:1;
     for(let i=0;i<290;i+=thin){
       const v=rnd(29*i+7),u=.082+pow(rnd(7*i+5),1.6)*.51;
       const [x,y,q]=shore(u,v),zz=z+q;
       if(y< -73||zz>f||zz< -9400||x*wide>(f-zz)*w/(2*f)+430)continue;
       // Far trees are a few pixels tall in the haze: half as many again.
       if(thin>1&&zz< -3600&&i%4)continue;
       const ht=(118+371*rnd(i*17))*(1-.54*u);
       if(region===5){
         if(i%4)continue;
         const hh=ht*(1.2+2.45*rnd(i));
         A("skyline",0x282b42,x*side*wide,hh-95,zz,69,hh,69,0,0,0,17);
         A("skyline",0x38394d,x*side*wide,hh*2-69,zz,43,56,43,0,0,0,17);
       }else if(region!==2||i%4===0){
         A("fir",i%4?forest:region===3?0xb3792f:0x233f32,x*side*wide,(y+90)*high-118,zz,ht,ht,ht,0,i*1.28,0,16);
       }
     }
   }
 }
}
let cached,scatter;
function ground(g,cam,w,h,ratio,state,point,ex,ez){
 const {add:A}=g;
 const id=state.map.id,region=["stone","bronze","ancient"].indexOf(id);
 const terrain=[0x657442,0x926f49,0x617958][region]||0x888451;
 const rock=[0x837d70,0x96654d,0x89908b][region]||0x827963;
 const leaf=[0x284930,0x68512d,0x284742][region]||0x384335;
 const R=w/2,H=h/2/ratio,sx=max(R*1.94,R+ex+50),sz=max(H*1.94,H+ez+50);
 A("heath",terrain,0,0,0,sx,1,sz,0,0,0,19);
 const key=[id,w,h,ratio,ex,ez].join(",");
 if(key!==cached){
   cached=key;scatter=[];
   const roads=[];
   for(const path of state.map.paths){
     let [x,,z]=point(...path[0]);
     for(const p of path.slice(1)){
       const [a,,b]=point(...p);
       roads.push([x,z,a-x,b-z]);x=a;z=b;
     }
   }
   const pads=state.pads.map(p=>point(p.x,p.y));
   pads.push(point(state.map.castle.x,state.map.castle.y));
   for(let i=0;i<760;i++){
     const x=(R+ex+75)*(2*rnd(i*13+9)-1),z=(H+ez+95)*(2*rnd(i*19+137)-1);
     let dist=999;
     for(const [a,b,dx,dz] of roads){
       const f=max(0,min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));
       dist=min(dist,hypot(x-a-f*dx,(z-b-f*dz)*ratio)-32);
     }
     for(const [a,,b] of pads)dist=min(dist,hypot(x-a,(z-b)*ratio)-46);
     if(dist<1||region===1&&i%3===0)continue;
     // Light devices keep half the scatter, and every rock near a road.
     const lite=window.ZDepth?.lite;
     if(lite&&i%2&&dist>40)continue;
     const edge=max(abs(x)/R,abs(z)/H);
     const cluster=noise(1.5+x*.012,z*.014);
     const ht=min(dist*(z>0?.94:1.23),edge>.9?167:94)*(rnd(i*5+7)*.82+.54);
     if(ht>29&&cluster>.31&&region!==1&&i%3){
       scatter.push(["pine",i%4?leaf:0x475d35,x,-10,z,ht*1.15,ht,ht*1.15,0,i*3.2,0,22]);
     }else{
       const size=min(dist*.61,4+40*rnd(i*27)*max(.18,cluster));
       scatter.push(["crag",i%4?rock:terrain,x,-5,z,size*1.15,size*(region===1?1.25:.68),size,.3,i,0,23]);
       if(i%3===1&&!lite)scatter.push(["crag",rock,x+size,-6,z-size*.37,size*.7,size*.61,size*.87,.72,i,0,23]);
     }
   }
 }
 for(const args of scatter)A(...args);
}
window.ZRelief={shapes,fragment,valley,ground};
})();

