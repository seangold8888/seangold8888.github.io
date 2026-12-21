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
#ifdef LITE
 // Phones: the fourth octave is smaller than a colour pixel once upscaled.
 return noise(p)*.55+noise(q)*.3+noise(2.17*q)*.15;
#else
 return noise(p)*.52+noise(q)*.28+noise(2.17*q)*.14+noise(q*4.33)*.06;
#endif
}
#ifndef DEFENSE_BOARD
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
   // Real water, not a painted sheet: the body colour comes from depth
   // (dark mid-channel, lighter shoals by the banks), and the ripples only
   // tilt the mirror and catch the sun. Two world-size ripple layers, each
   // faded out by its pixel footprint before it can shimmer, so ripples
   // shrink toward the horizon and the far water lies flat and reflective.
   vec2 p=P.xz-vec2(0.,travel);
   float edge=clamp(V.y,0.,1.);
   float foot=length(eye-world)/(max(edge,.04)*600.);
   float kf=1.-smoothstep(1.8,5.5,foot),km=1.-smoothstep(6.,22.,foot);
   float med=noise(p*vec2(.015,.044)+time*vec2(.1,-.19));
   float fin=noise(p*vec2(.05,.18)+vec2(-time*.31,time*.44)+1.2*med);
   float rip=(fin-.5)*kf+.8*(med-.5)*km;
   float shoal=smoothstep(170.,780.,abs(P.x)+90.*(med-.5));
   // Flight: cold slate-blue river. Parade: jade glacier lake.
   vec3 body=region==6.?mix(vec3(.06,.235,.345),vec3(.17,.43,.48),shoal)
                       :mix(vec3(.05,.295,.27),vec3(.23,.54,.42),shoal);
   body*=(1.+.3*rip)*(1.-dark*.72);
   vec2 uv=gl_FragCoord.xy/viewport;
   // Mirror capped below white so snow and cloud never blow the water out.
   vec3 reflectedLight=min(texture(mirrorMap,uv+vec2(.006,.03)*rip*(.6+edge)).rgb,vec3(.74,.8,.84));
   float fres=.09+.45*pow(1.-edge,2.6);
   vec3 surface=mix(body,reflectedLight,fres);
   // In flight the sun breaks through moving patches of high cloud.
   // Modulate the water itself, keeping the depth and reflection passes intact.
   if(region==6.){
     float cloud=noise(p*vec2(.0023,.00145)+vec2(time*.026,.0));
     surface*=.87+.2*smoothstep(.26,.78,cloud);
   }
   // Sun path: broken into small glints by the ripple crests (no foam lines).
   float crest=smoothstep(.66,.92,fin)*kf+.6*smoothstep(.68,.92,med)*km;
   float line=exp(-abs(V.x+sun.x+rip*.14)*10.);
   surface+=gold*(line*(.034+.28*crest)+.018*crest)*(1.-.5*dark);
   return mix(surface,mix(mist,zen,.45)*.7,.4*smoothstep(3600.,9200.,-P.z));
 }
 if(reflected&&P.y< -90.)discard;
 float light=max(.0,dot(N,normalize(vec3(-.83,.73,-.29))));
 vec3 albedo=base;
 // Anchor the stone and needle patterns to their moving banks, not the
 // camera. A different projection for side walls avoids long slope streaks.
 float along=m==14.?localPosition.z:P.z-travel;
 vec2 uv=vec2((m==14.?localPosition.x:P.x)*.61+along*.88,P.y+.085*along);
 // Fine grain fades out once it gets smaller than a pixel, so distant
 // slopes stay flat colour instead of crawling while the camera moves.
 // Distance based (no derivatives inside the material branch).
 float reach=length(eye-world);
 float fine=1.-smoothstep(1600.,4800.,reach);
 // Far slopes skip the grain tap altogether.
 float grain=.5;
 if(fine>0.)grain=mix(.5,noise(uv*.19),fine);
 float occ=1.;
 if(m==13.||m==14.){
   float detail=fb(uv*.009);
   vec3 cliff=textile(uv*vec2(.0029,.0048),vec2(1,0));
   float fracture=dot(cliff,vec3(.25,.6,.15));
   // Thin tilted bedding: ledges that break the smooth mesh into rock
   // layers. Coarser on the far range, faded on distant banks (no crawl).
   float bed=noise(vec2((P.y+.16*uv.x)*(m==14.?.013:.04)+detail*1.8,uv.x*.0009));
   if(m==13.)bed=mix(.5,bed,1.-smoothstep(2600.,6200.,reach));
   float face=clamp(N.y+.36*(detail-.5)+.13*(grain-.5)+.22*(bed-.5),0.,1.);
   // Snow lies on the gentle slopes and ledges and creeps lower there;
   // steep faces keep their rock, so peaks are streaked, not dipped in white.
   float snow=smoothstep(0.,.26,(P.y-1250.)*.0015+.8*(face-.6)+.5*(detail-.5)+.14*(bed-.5))
             *smoothstep(.16,.5,face+.25*(bed-.5));
   // Grey stone with broad warm and cool strata; no brown wall.
   float strata=noise(vec2(P.y*.011+detail*1.7,uv.x*.0012));
   vec3 rock=mix(vec3(.29,.32,.35),vec3(.43,.415,.39),strata)*(.53+cliff*.82)*(.62+.59*detail)*(.72+.5*bed);
   // Crevices catch less light, with a warm broken lip on exposed shelves.
   float split=smoothstep(.17,.48,fracture+.21*(bed-.5));
   rock*=mix(.68,1.09,split);
   rock+=vec3(.065,.053,.033)*smoothstep(.57,.8,bed)*split;
   occ=.64+.5*detail;
   if(region==2.)rock*=vec3(1.59,1.52,1.36);
   // Mixed woodland: cool dark stands against warmer sunlit growth.
   vec3 forest=mix(albedo,vec3(.25,.285,.165),.29)*mix(vec3(.54,.67,.78),vec3(1.26,1.12,.86),detail)*(.73+.54*grain);
   albedo=mix(rock,forest,smoothstep(.5,.78,face)*(1.-smoothstep(550.,1250.,P.y)));
   albedo=mix(albedo,vec3(.84,.89,.96)*(.88+.15*detail),snow);
   // The same noise roughens the sunlight, so rock and snow have relief.
   light=clamp(light*(.72+.56*detail)*(.8+.4*bed),0.,1.);
   // Wet, darker band at the waterline grounds the banks in the river.
   albedo*=.56+.44*smoothstep(-90.,40.,P.y);
   // Far range: a cooler, lighter layer so it separates from the near bank.
   if(m==14.)albedo=mix(albedo,albedo*vec3(.82,.92,1.08),.6)+vec3(.05,.07,.1);
 }else if(m==16.){
   // Trees: darker, steadier crowns that read against the bank behind.
   albedo=mix(albedo,vec3(.175,.211,.12),.19);
   albedo*=mix(vec3(.36,.44,.51),vec3(1.22,1.1,.92),localPosition.y)*(.71+.58*grain);
   light=.22+.7*light;
 }else if(m==17.){
   vec2 windows=vec2(P.x+P.z,P.y)*vec2(.037,.042);
   vec2 pane=abs(fract(windows)-.5);
   if(pane.x<.28&&pane.y<.32&&hash(floor(windows))>.63)return mix(vec3(.46,.87,1.),vec3(1.,.63,.29),hash(floor(windows)*4.));
 }
 // Hemisphere fill: sky blue from above, dimmer warm bounce on walls, so
 // cliff faces turn instead of sitting in one flat grey ambient.
 vec3 fill=mix(vec3(.35,.36,.36),vec3(.46,.56,.67),N.y*.5+.5)*occ;
 vec3 lit=albedo*(mix(fill,vec3(.21,.31,.52),dark)+gold*light*(1.5-dark*.75));
 // Aerial perspective: starts later and stays thinner, tinted toward the
 // sky blue rather than white, so mid and far layers separate without a milky wash.
 // Haze pools in the valley and thins up the peaks: ridges step back in layers.
 float air=(1.-exp(-max(0.,-P.z-900.)*.00012))*(1.-.3*smoothstep(700.,3000.,P.y));
 float veil=exp(-abs(P.y-90.)*.004)*.14;
 // Near ground keeps full colour; only distance cools and fades it.
 lit=mix(vec3(dot(lit,vec3(.3,.59,.11))),lit,.99-.1*air);
 lit=mix(lit,mix(mist,zen,.6),air*.7+veil*air);
 lit+=gold*.08*air*exp(-abs(V.x+sun.x)*5.);
 return lit;
}
#endif
vec3 highland(float m,vec3 N,vec3 V,vec3 base,float shade,float light){
 vec2 p=world.xz;
 // World-space grain (was per-screen-pixel hash): no static crawl or
 // smear when the colour buffer is scaled up on phones.
 float grain=.3+.4*noise(p*.21+world.y*.13);
 float variation=fb(p*.026);
 vec3 albedo=base;
 if(m==19.){
   // Meadow: one green drifting between cool shade and warm sunlit turf in
   // broad beds, sun-bleached patches instead of brown dirt, and a fine
   // blade-scale tuft tap in place of the woven cloth swatch.
   float beds=.62*noise(p*.0075)+.38*variation+.08*(grain-.5);
   float tuft=noise(p*vec2(.62,.3)+3.*variation);
   vec3 grass=mix(base*vec3(.69,.84,.89),base*vec3(1.08,1.06,.96),smoothstep(.25,.75,beds));
   grass=mix(grass,base*vec3(1.16,1.04,.74),.38*(1.-smoothstep(.2,.36,beds)));
   albedo=grass*(.86+.16*variation+.14*tuft+.05*grain);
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
   // Toned down about a tenth with softer joints: still the lightest band,
   // without blowing out in full sun.
   albedo=mix(base*.66,base*(.8+.1*tint+.05*grain),sand);
   albedo*=.93+.12*variation;
   albedo*=.7+.3*smoothstep(-4.,.5,world.y);
 }else if(m==22.){
   // Conifers: cool dark skirts, lighter sunlit tips.
   albedo*=mix(vec3(.46,.52,.58),vec3(1.08,1.1,.96),localPosition.y)*(.84+.32*grain);
 }else if(m==23.){
   albedo*=.72+.2*grain+.24*variation;
   albedo*=.76+.36*textile((p+world.y)*.012,vec2(1,0)).g;
 }else if(m==24.){
   float tile=fract(world.y*.24);
   albedo*=(.59+.34*grain+.21*variation)*(.64+.43*tile);
 }
 // Slightly less grey fill, a little more warm sun: clearer daylight forms.
 vec3 shadeColor=vec3(.41,.48,.55)*(.74+.26*N.y);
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
// Bank relief: the two broad octaves are rounded into blunt massifs and
// gullies (no creased tent ridges); the fine octaves stay creased for
// weathered rock. Same value range as ridges().
function massif(x,z,wrap){
 let amp=.56,sum=0;
 for(let k=0;k<6;k++){
   let r=1-abs(2*noise(x,z,wrap)-1);
   if(k<2)r*=r*(3-2*r);
   sum+=amp*r;
   x=x*2+7.41;z*=2;wrap*=2;amp*=.485;
 }
 return sum;
}
// Every term is periodic in v, so sections still tile along the river.
function shore(u,v){
 const w=noise(32,v*5,5);
 // Gullies wander instead of running straight back from the water.
 const f=massif(u*4+64,v*7+.4*noise(u*3+17,v*5,5),7);
 // Coves and blunt headlands break the waterline. The bank only ever
 // steps back from the lane, never toward it.
 const back=(1-u)*(1-u),bay=noise(12,v*11,11);
 const x=345+w*595+190*(noise(20,v*13,13)-.5)+u*3600+back*(170*bay*bay+55*noise(47,v*29,29));
 // A steep bluff off the water in places, a low beach elsewhere. It tops
 // out before the first tree site (u .082).
 const wall=.3*pow(noise(71,v*9,9),1.5);
 const rise=wall*min(1,u*16.5)+(1-wall)*pow(u,.79+.5*wall);
 let y=-190+rise*(790+1530*f)+540*(f-.5)*min(1,9*u);
 // Bedding shelves: flat benches and steep risers that tilt with a slow
 // drift and pinch out, so they read as outcrops, not contour lines.
 const bench=165,drift=260*noise(u*2.5+5,v*8,8);
 const t=(y+drift)/bench,s=t-floor(t),e=(s-.6)/.4;
 const step=s<.6?s*.3:.18+.82*e*e*(3-2*e);
 const outcrop=max(0,min(1,2.5*noise(u*4+90,v*14,14)-.75));
 y+=outcrop*(bench*(floor(t)+step)-drift-y);
 return [x,y,-section*v];
}
// A few uneven whorls on a leaning stem. Boughs differ in reach, hang low
// near the ground and lift toward the leader, with bare stem between tiers
// and one fuller side, so turned copies do not repeat one cone outline.
// Same triangle count and outer bounds as before.
function spruce(count){
 const data=[],indices=[];
 function tri(a,b,c,n){
   const j=data.length/6;
   for(const p of [a,b,c])data.push(...p,...n);
   indices.push(j,j+1,j+2);
 }
 for(let i=0;i<5;i++){
   const v=a=>[.03*sin(a),0,.03*cos(a)];
   tri(v(i*1.257),v((i+1)*1.257),[.04,1,.026],[sin(i),0,cos(i)]);
 }
 const per=count>30?5:4,tiers=Math.ceil(count/per);
 for(let i=0;i<count;i++){
   const tier=floor(i/per),t=tier/tiers;
   const y=.17+.79*pow(t,.85)+.025*(rnd(i*13+2)-.5);
   const a=tier*2.1+(i%per)*2*PI/per+.9*(rnd(i*3+1)-.5);
   // The lowest whorl is thinned and short, like shaded-out old boughs.
   const r=.165*pow(1-t,.8)*(tier?1:.78)*(.72+.5*rnd(i))*(1+.2*cos(a-1.3))+.013;
   const lift=-.34+.62*t+.2*(rnd(i*5)-.5);
   const q=(length,angle,height)=>[.04*y+length*r*sin(a+angle),max(.02,y+r*height),.026*y+length*r*cos(a+angle)];
   const root=q(0,0,.34),ridge=q(.56,0,.2+.4*lift),end=q(1,0,lift);
   for(const s of [-1,1]){
     // Each side of a bough fans to its own width.
     const fan=.36+.3*rnd(i*7+s+2);
     const p=q(.5+.22*rnd(i*7),s*fan*1.3,.4*lift-.3),l=q(.95,s*fan*.8,lift-.14-.3*rnd(i*5+s));
     const n=[sin(a+s*.6),.52+rnd(i*3),cos(a+s*.6)];
     tri(root,ridge,p,n);tri(ridge,p,end,n);tri(ridge,l,end,n);
     if(count>30)tri(ridge,q(.6,s*(fan*1.3+.1),.4*lift-.24),q(.96,s*fan*.95,lift-.3),n);
   }
 }
 return {data,indices};
}
// A small grouping of meadow flowers, shared by all patches.
function meadowSpray(){
 const data=[],indices=[];
 function face(a,b,c){
   const i=data.length/6;
   for(const p of [a,b,c])data.push(...p,0,1,0);
   indices.push(i,i+1,i+2);
 }
 for(let k=0;k<5;k++){
   const x=.92*cos(k*2.4),z=.76*sin(k*2.4),y=.58+.48*rnd(k+21);
   const radius=.15+.12*rnd(k+5);
   face([x-.05,0,z],[x+.05,0,z],[x,y,z]);
   const rim=a=>[x+radius*cos(a),y+.06,z+radius*sin(a)];
   for(let j=0;j<5;j++)face([x,y,z],rim(j*1.257),rim((j+1)*1.257));
 }
 return {data,indices};
}
function shapes(surface,lathe,loft,skipValleyTerrain=false){
 const far=o=>({...o,vista:true});
 // Light devices build coarser repeated shapes: ground, banks, trees, rocks.
 const lite=!!window.ZDepth?.lite,k=n=>lite?Math.max(4,Math.round(n*.6)):n;
 const plane=surface(1,1,(u,v)=>[2*u-1,0,1-2*v]);
 const cube=surface(4,1,(u,v)=>[Math.SQRT2*sin(2*PI*u+PI/4),v*2-1,Math.SQRT2*cos(2*PI*u+PI/4)]);
 return {
  heavens:far(surface(1,1,(u,v)=>[u*2-1,v*2-1,0])),
  lake:far(plane),
  // The tower board uses ground(), never the river banks or the distant range.
  ...(!skipValleyTerrain?{
  shore:far(surface(k(68),k(112),shore)),
  // Light devices, result screen: the same bank at half resolution for
  // sections far beyond the deck, where a phone cannot show the difference.
  ...(lite?{distantShore:far(surface(k(34),k(56),shore))}:{}),
  range:far(surface(k(156),k(48),(u,v)=>{
    const f=ridges(u*12+7.72,v*3+11.8);
    return [(u-.5)*31000,-470+pow(v,.78)*(1900+3800*f)+940*(f-.5),-v*4600];
  })),
  }:{}),
  fir:far(spruce(lite?14:21)),skyline:far(cube),
  heath:surface(lite?56:100,lite?66:120,(u,v)=>{
   const x=u*2-1,z=1-2*v,a=ridges(9*u,9*v);
   return [x,-7+5*a+max(0,max(abs(x),abs(z))-.52)*74*a,z];
  }),
  spray:meadowSpray(),pine:spruce(lite?26:47),
  crag:surface(lite?7:12,lite?4:8,(u,v)=>{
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
 // Tree sites depend only on the index: solved once, not per frame.
 if(!grove){
   grove=[];
   for(let i=0;i<290;i++){
     const v=rnd(29*i+7),u=.082+pow(rnd(7*i+5),1.6)*.51;
     grove.push([...shore(u,v),(118+371*rnd(i*17))*(1-.54*u),noise(u*9+3,v*13,13)]);
   }
 }
 A("range",forest,look*.5+sin(travel*.00008)*1340+region*1026-1450,-210,-7600,region%2?-1:1,[.89,1.06,.29,.68,.47,.4,.87][region],1,0,0,0,14);
 for(const side of [-1,1]){
   const dz=(shift+(side<0?0:2391))%section;
   const wide=flight?.84:region===2?1.38:1;
   const high=[.82,1.16,.51,.84,.61,.32,1.17][region];
   for(let j=-1;j<3;j++){
     const z=dz-j*section;
     if(z-section>f||z< -10900)continue;
     A(window.ZDepth?.lite&&z< -4200?"distantShore":"shore",forest,0,-90+90*high,z,wide*side,high,1,0,0,0,13);
     // Light devices keep every other tree; the shore mesh still fills the bank.
     const thin=window.ZDepth?.lite?2:1;
     for(let i=0;i<290;i+=thin){
       const [x,y,q,tall,stand]=grove[i],zz=z+q;
       if(y< -73||zz>f||zz< -9400||x*wide>(f-zz)*w/(2*f)+430)continue;
       // Far trees are a few pixels tall in the haze: half as many again.
       if(thin>1&&zz< -3600&&i%4)continue;
       // Woodland grows in stands with clearings: big trees in the stands.
       if(region!==5&&stand<.3)continue;
       const ht=region===5?tall:tall*(.7+.6*stand);
       if(region===5){
         if(i%4)continue;
         const hh=ht*(1.2+2.45*rnd(i));
         A("skyline",0x282b42,x*side*wide,hh-95,zz,69,hh,69,0,0,0,17);
         A("skyline",0x38394d,x*side*wide,hh*2-69,zz,43,56,43,0,0,0,17);
       }else if(region!==2||i%4===0){
         const girth=ht*(.98+.52*rnd(861+i));
         const shade=region===3?0xb3792f:region===1||region===6?0x273e36:0x35482a;
         A("fir",rnd(i+491)<.62?forest:shade,x*side*wide,(y+90)*high-118,zz,girth,ht,girth,0,i*1.28,0,16);
       }
     }
   }
 }
}
let cached,scatter,grove;
function ground(g,cam,w,h,ratio,state,point,ex,ez){
 const {add:A}=g;
 const id=state.map.id,region=["stone","bronze","ancient"].indexOf(id);
 const terrain=[0x63754c,0x926f49,0x567a50][region]||0x888451;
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
     if(dist>16&&dist<66&&edge<1.02&&region!==1&&i%4===0){
       const scale=9+7*rnd(23*i);
       scatter.push(["spray",i%3===0?0xeaa070:i%3===1?0xffefc5:0xcebadf,x,-2,z,scale,scale,scale,0,i,0,22]);
       continue;
     }
     const cluster=noise(1.5+x*.012,z*.014);
     const ht=min(dist*(z>0?.94:1.23),edge>.9?167:94)*(rnd(i*5+7)*.82+.54);
     if(ht>29&&cluster>.31&&region!==1&&i%3){
       // Uneven girth and height (never taller than before: roads stay clear).
       const girth=ht*(.86+.34*rnd(i*11+3));
       scatter.push(["pine",i%4?leaf:0x475d35,x,-10,z,girth,ht*(.78+.22*rnd(i*31+5)),girth,0,i*3.2,0,22]);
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

