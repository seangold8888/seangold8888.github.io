// In-game units match each game's collision coordinates. +Y is up, +Z toward camera.
(() => {
"use strict";
const {sin,cos,PI,hypot}=Math;
// Phones and tablets get a lighter coat, shadow map and pixel budget.
// Add ?hq to force the full desktop path, ?lite to force the light one.
const lite=(()=>{
 try{
  const q=new URLSearchParams(location.search);
  if(q.has("hq"))return false;
  if(q.has("lite"))return true;
  const coarse=typeof matchMedia==="function"&&matchMedia("(pointer: coarse)").matches;
  const cores=navigator.hardwareConcurrency||8,memory=navigator.deviceMemory||8;
  return coarse||cores<=4||memory<=4;
 }catch(e){return false;}
})();
// Fewer, slightly broader strands keep the same silhouette and colour.
const furScale=lite?.52:1,furWidth=lite?1.3:1;
// Calculate fur contact and the nose from the same mount, even on a
// different breed or level of detail.
const noseOffset=noseMounts().rhinarium.map(([,y,z])=>'vec2('+y.toFixed(5)+','+z.toFixed(5)+')');
const shader=`#version 300 es
precision highp float;
precision highp sampler2DShadow;
uniform sampler2DShadow depths;
uniform sampler2D surfaces;
uniform float night;
uniform vec3 eye;
uniform float time;
uniform bool depthOnly;
in vec3 normal,world,lightPos;
centroid in vec3 localPosition;
in vec4 pigment;
out vec4 color;
float hash(vec2 q){
 vec3 a=fract(q.xyx*vec3(.107,.119,.137));a+=dot(a,a.zyx+31.4);
 return fract((a.x+a.y)*a.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
// Atlas reads stay inside each photographed swatch even under mip filtering.
vec3 textile(vec2 uv,vec2 cell){
 vec2 t=1.-abs(fract(uv*.5)*2.-1.);
 return texture(surfaces,.5*(cell+.026+.948*t)).rgb;
}
centroid in vec2 recipe;
flat in int foodId;
#if MATERIAL != 0
// Guard coats are sampled in the bind pose. The fringe has its own flow map.
// At grazing angles blend two projections so the hairs don't stretch into bars.
uniform sampler2D underfur;
vec3 tintNap(int breed,vec3 c){
 if(breed==1)return clamp(c*vec3(1.07,1.09,1.13),.36,1.);
 if(breed==2)return max(vec3(.022),c*vec3(.51,.52,.57));
 if(breed==0)return max(vec3(.046),c*vec3(1.27,1.23,1.29)+.018);
 return c*vec3(1.03,.974,.91);
}
vec3 fibrePatch(int breed,vec2 uv){
 vec2 tile=vec2(float(breed%2),float(breed/2))*.5;
#ifdef FIELD_COAT
 vec2 q=uv;
#else
 vec2 q=uv+.031*vec2(sin(uv.y*6.3+uv.x*4.),cos(uv.x*6.61-uv.y*4.8));
 q+=.008*vec2(sin(17.*uv.y+q.x*9.),sin(uv.x*17.-11.*uv.y));
#endif
 vec2 xy=1.-abs(fract(q*.5)*2.-1.);
 vec2 p=tile+.026+.448*xy;
 vec3 c=texture(underfur,p).rgb;
#ifndef FIELD_COAT
 // Add the fine bands back after downsampling without sharpening distant dogs.
 vec3 low=textureLod(underfur,p,2.68).rgb;
 float detail=1.-smoothstep(.003,.012,length(fwidth(p)));
 c+=detail*(c-low)*.47;
#endif
 return tintNap(breed,c);
}
// Use the surface in the resting pose so each tuft follows the dog, even
// on a swinging ear. Crossfade finished samples, never the coordinates.
centroid in vec3 restAxis;
vec3 napWeight(){
 vec3 w=restAxis*restAxis;
 w=w*w+.00001;
 return w/dot(w,vec3(1.));
}
#ifdef FIELD_COAT
// Gradients must be taken before skipping any texture reads. Remove only
// contributions under a soft threshold and conserve the original brightness.
vec3 weightedNap(int breed,vec2 uv,float weight){
 vec2 tile=vec2(float(breed%2),float(breed/2))*.5;
 vec2 p=tile+.026+.448*(1.-abs(fract(uv*.5)*2.-1.));
 vec2 dx=dFdx(p),dy=dFdy(p);
 if(weight<=0.)return vec3(0.);
 return weight*tintNap(breed,textureGrad(underfur,p,dx,dy).rgb);
}
vec4 keptNap(vec4 w){
 w*=smoothstep(vec4(.008),vec4(.024),w);
 return w/dot(w,vec4(1.));
}
#endif
vec3 wrapNap(int dog,vec2 side,vec2 crown,vec2 front){
 vec3 a=napWeight();
#ifdef FIELD_COAT
 vec3 w=keptNap(vec4(a,0.)).xyz;
 return weightedNap(dog,side,w.x)+weightedNap(dog,crown,w.y)+weightedNap(dog,front,w.z);
#else
 return a.x*fibrePatch(dog,side)+a.y*fibrePatch(dog,crown)+a.z*fibrePatch(dog,front);
#endif
}
// The cross-grain coordinate follows a streamline from the withers
// down across the rib cage. At the thigh it bends towards the hock.
// Share the field between the diffuse fibres and the specular lobe.
vec2 sideChannels(vec3 p){
 float x=p.z,y=p.y-20.;
 float turn=tanh(.137*(x+8.7));
 float fleck=noise(.419*p.zy+vec2(.37,.21)*p.x)-.5;
 float change=noise(.193*p.zy+1.74)-.5;
 float across=.907*y+.429*x-1.98*turn+.137*fleck+.391*change;
 float along=.756*x-.547*y+.211*change-.26*fleck;
 return vec2(across,along)+.108*p.x;
}
// Strand lighting follows a tangent on the deformed surface. Recover
// the tangent from its material-space direction, so bending a leg also
// rotates the highlight. The two continuous fields meet at the elbow.
vec3 guardFlow(vec3 p,vec3 axis,vec3 N,vec3 dx,vec3 dy){
 float fore=.5-.5*tanh(.163*(p.z+8.7));
 float shin=1.-smoothstep(10.,18.,p.y);
 vec2 h=(p.zy-vec2(11.8,19.8))*vec2(.145,.179);
 float hip=exp(-dot(h,h));
 float wave=sin(.372*p.x+.793*p.y+.418*p.z+.36*cos(.86*p.z-.49*p.x));
 vec3 flow=vec3(.135*wave+.17*axis.x,
    -.531-.402*fore-1.081*shin+.642*max(0.,axis.y)-.587*hip+.143*wave,
    1.14-.73*fore-.886*shin+.19*wave);
 float bib=smoothstep(12.,19.,-p.z)*smoothstep(14.,21.,p.y);
 flow=mix(flow,vec3(.52*tanh(.69*p.x)+.19*wave,-1.38,.42+.37*axis.z+.18*wave),bib);
 vec3 a=dFdx(p),b=dFdy(p),plane=cross(a,b);
 vec3 t=dx*dot(cross(flow,b),plane)+dy*dot(cross(a,flow),plane);
 t-=N*dot(t,N);
 return t*inversesqrt(max(1.e-24,dot(t,t)));
}
// Planar coordinates on the long bones, in rest space. The medial
// seam of each cylindrical projection faces inwards. Fade it out on
// the inner thigh, using a separate patch along the flattened tendon.
vec2 pasternArc(vec3 p){
 float back=step(0.,p.z);
 float u=abs(p.x)-mix(5.15,4.99,back);
 float w=p.z-mix(-12.3,12.,back);
 float radius=2.56+.27*back;
 float angle=atan(w,max(.009,u));
 // The two sides share a projection on the inner leg. Unwrap
 // around the outside, opening into the thigh at the top.
 float outer=smoothstep(.0,1.13,u);
 float travel=mix(.767*w+.31*p.x,angle*radius+.241*w,outer);
 travel+=.581*p.x+.16*p.y+.244*sin(.741*w+.372*p.y+.573*p.x);
 float warp=.103*sin(.68*p.y+.57*w+.51*p.x)+.041*sin(1.31*p.y-1.14*p.z);
 return vec2(travel+warp+.115*p.y,-p.y+.091*w+.161*sin(.72*travel));
}
float shinWeight(vec3 p){
 float y=p.y+.26*(abs(p.z)-11.);
 return (1.-smoothstep(13.91,20.71,y))*smoothstep(4.7,10.1,abs(p.z))*smoothstep(2.17,4.8,abs(p.x));
}
vec3 coatSample(vec3 P,vec3 base,float tip,int zone){
 int dog=base.b>.655?1:base.r<.109?2:base.r<.36?0:3;
 vec3 C;
 if(zone==61){
   float bib=1.-smoothstep(-20.,-10.,P.z);
   float scale=dog==0?.055:dog==2?.041:.044;
   float leg=shinWeight(P);
   vec2 front=vec2(P.x+.023*P.z,25.-P.y+.021*P.x*P.x);
   vec2 profile=sideChannels(P);
   float hip=exp(-.029*(P.z-11.2)*(P.z-11.2)-.02*(P.y-18.3)*(P.y-18.3));
   profile.x+=hip*(.54*(P.z-11.2)-.26*(P.y-18.3));
   profile.y-=hip*.243*(P.y-18.3);
   vec2 saddle=vec2(P.x+.077*P.y+.19*sin(.44*P.z),P.z+.125*P.y);
   vec2 shin=pasternArc(P);
   // Add shallow irregular waves to the undercoat without mirroring
   // the same lock across both sides of the spine.
   float shift=noise(.211*P.xz+P.y*.147)-.5;
   saddle.x+=.436*shift;
   shin.x+=.526*shift+.142*P.x;
   float hock=smoothstep(8.,16.,P.y);
   front.x+=.084*P.z*(1.-hock);
   profile.x+=.41*shift;
   // Keep the repeated tile boundaries away from the shoulder blades.
   profile+=vec2(.61,-1.4);
   front.x+=.317*shift;
   vec3 w=napWeight();
   float cuff=1.-smoothstep(4.1,14.6,P.y);
   vec3 paw=vec3(abs(P.x)-(P.z>0.?4.99:5.15),P.y,P.z-(P.z>0.?12.:-12.3));
   vec2 pawUV=vec2(.485+.126*paw.x+.036*paw.z,.407-.109*paw.y-.058*paw.z);
#ifdef FIELD_COAT
   vec4 keep=keptNap(vec4(w.x*(1.-leg),leg,w.yz*(1.-leg)))*(1.-cuff);
   C=weightedNap(dog,profile*scale+vec2(.399,.431),keep.x)
     +weightedNap(dog,shin*scale+vec2(.54,.64),keep.y)
     +weightedNap(dog,saddle*scale+vec2(.49,.33),keep.z)
     +weightedNap(dog,front*scale+vec2(.52,.54),keep.w)
     +base*(.29*cuff)+weightedNap(dog,pawUV,.71*cuff);
#else
   vec3 flank=fibrePatch(dog,profile*scale+vec2(.399,.431));
   vec3 lower=fibrePatch(dog,shin*scale+vec2(.54,.64));
   vec3 upper=fibrePatch(dog,saddle*scale+vec2(.49,.33));
   vec3 chest=fibrePatch(dog,front*scale+vec2(.52,.54));
   C=mix(w.x*flank+w.y*upper+w.z*chest,lower,leg);
   C=mix(C,mix(base,fibrePatch(dog,pawUV),.71),cuff);
#endif
   // Warm guard hair along the spine, pale down on the belly and bib.
   float counter=smoothstep(14.,23.,P.y+.113*P.z+.56*shift);
   float throat=bib*smoothstep(10.,23.,P.y);
   if(dog==1||dog==3){
      float pale=max(throat,.94*(1.-counter));
      vec3 ivory=dog==1?vec3(.989,.949,.903):vec3(.986,.83,.612);
      float strength=dog==1?.287:.403;
      vec3 down=ivory*(.84+.18*C.r);
      C=mix(C,down,pale*strength);
      C*=mix(vec3(1.),dog==1?vec3(1.031,1.009,.972):vec3(1.,.941,.872),
          counter*smoothstep(.66,.98,1.-abs(P.x)*.086)*(1.-throat));
      C+=vec3(.042,.05,.06)*throat;
   }
   // Lengthwise grain at the pastern. Break the wet, circular
   // highlight from the inner knee with warm diffuse underfur.
   float cuffDown=leg*smoothstep(2.,7.,P.y);
   float bibDown=throat*smoothstep(.2,.72,w.z);
   if(dog==1||dog==3){
     vec3 soft=dog==1?vec3(.919,.882,.837):vec3(.901,.684,.454);
     C=mix(C,soft,.32*cuffDown+.112*bibDown);
   }
   if(dog==2)C*=.93+.13*counter;
 }else{
   if(zone==52){
     // Comb from the fold down to the free tip. The narrow leading edge
     // needs its own x/y projection, as z barely changes there.
     vec2 side=vec2(.492+.397*P.z+.058*P.y+.028*sin(4.6*P.y+3.1*P.z),.501-.412*P.y+.043*P.z);
     vec2 crown=vec2(.48+.371*P.z,.76-.401*P.x+.055*P.z);
     vec2 front=vec2(.164+.406*P.x+.033*sin(3.9*P.y+.76),.47-.417*P.y+.03*P.x);
     C=wrapNap(dog,side,crown,front);
   }else if(zone==53){
     vec2 side=dog==3?vec2(.296+.096*P.y,.04+.043*P.z):vec2(.362+.081*P.z,.936-.068*P.y);
     C=wrapNap(dog,side,vec2(.461+.09*P.x,.23+.059*P.z),vec2(.532+.091*P.x,.905-.074*P.y));
   }else if(zone==60){
     // A separate frame on each cheek prevents the base of the jaw
     // from stretching a single front-facing texel around both sides.
     vec2 side=vec2(.731*P.z+.61*P.y,.65*P.z-.77*P.y);
     C=wrapNap(dog,.43+.082*side,.51+vec2(.11*P.x,.062*P.z),.64+vec2(.09*P.x,-.092*P.y));
   }else if(zone==51){
     C=wrapNap(dog,.53+P.zy*vec2(.149,-.159),.38+P.xz*.151,.54+P.xy*vec2(.147,-.163));
   }else{
     C=fibrePatch(dog,.5+vec2(.059*P.x+.019*P.z,-.09*P.y+.034*P.z));
   }
   if(zone==52&&dog==3){
     float trough=exp(-pow(abs((P.z+.437-.141*P.y)*5.12),2.));
     C*=vec3(.975,.911,.838)*(1.-.23*trough+.074*P.y);
   }
 }
 return mix(base,C,(dog==0?.781:dog==2?.63:.66)*(1.-.19*tip));
}
// Fur chroma and directional fibres in four neutral, unlit reference cells.
// Coordinates are evaluated on the rest surface, including the free tips.
uniform sampler2D follicles;
uniform vec3 rootPads[88];
vec3 strandMap(vec2 px){
 return texture(follicles,px/1254.).rgb;
}
// The muzzle is deep enough for a single frontal projection to collapse
// into lines. Unroll the dorsal and lateral surfaces around the nasal
// axis. The only cut is underneath the jaw, outside the feathered mask.
vec2 muzzleGrain(vec3 p,int dog){
 float z=(p.z+13.5)*(dog==1?1.174:dog==2?.761:dog==3?.914:.975);
 float spread=dog==2?3.56:dog==3?5.17:4.35;
 float angle=atan(abs(p.x)+.001,p.y+1.65-.119*z);
 float bank=angle*spread;
 float bend=smoothstep(0.,1.44,angle);
 float trace=bank-z*(.04+.39*bend);
 float along=z+.19*bank;
 float swirl=.083*sin(2.06*trace+1.24*along+.177*p.x);
 if(dog==0)swirl+=.184*sin(2.59*trace-1.88*along+1.41*sin(1.49*along+.51*trace));
 return vec2(trace+swirl+.039*sin(3.31*along+trace)+smoothstep(0.,4.6,p.x)*.63,along);
}
// groomArc. The channels are the transverse and longitudinal distances
// in a patch of skin. A strand is rooted at a random point in its cell.
// A fine taper and a narrow shaded side give it a cylindrical profile.
// Filter along both axes to remove the high band in the game camera.
float fibreLight(vec2 lane,float density,float reach){
 vec2 p=lane*vec2(density,reach);
 float resolvable=1.-smoothstep(.56,1.68,length(fwidth(p)));
 // Stagger the origins of adjacent strands without changing the
 // pixel footprint used above for the minification filter.
 p.y+=fract(52.982*fract(floor(p.x)*.06711056));
 vec2 tile=floor(p);
 float phase=fract(dot(tile,vec2(.67131,.45243)));
 float tint=fract(52.982*fract(dot(tile,vec2(.06711056,.00583715))));
 vec2 local=fract(p)-.5;
 float s=local.y+.5;
 float x=local.x+.217*(phase-.5)+(.37*tint-.21)*local.y+.038*sin(4.7*s+6.28*tint);
 float r=abs(x)/(.319-.179*s);
 float fall=4.*s*(1.-s);
 float gloss=1.-smoothstep(.0,1.04,r);
 float groove=1.-smoothstep(.28,1.52,r);
 return resolvable*fall*((1.47*gloss-.971*groove)*(tint+.49)+(.158-.349*tint)*groove);
}
// Signed clearance in physical head units. The cubic patches are fit
// to the two intersecting meshes within the width of the short coat.
// Even rows look up the muzzle from the nose, odd rows the reverse.
float contactGap(int k,vec3 p){
 const vec4 a[8]=vec4[8](
   vec4(0.90073,0.32513,0.49153,0.10791),
   vec4(1.05054,0.84262,0.81266,-0.51448),
   vec4(0.89128,0.22278,0.30816,0.19503),
   vec4(1.60903,1.17038,0.96458,-0.75363),
   vec4(0.74793,0.22663,0.49153,0.06807),
   vec4(0.51379,0.5571,0.4985,-0.40032),
   vec4(1.07715,0.447,0.35074,0.1104),
   vec4(1.5456,1.17129,1.23562,-0.85735));
 const vec4 b[8]=vec4[8](
   vec4(0.33969,-1.35708,-0.34528,-0.1588),
   vec4(0.00203,-0.44749,-0.80411,0.105),
   vec4(0.44263,-1.33614,-0.08572,-0.23505),
   vec4(0.00595,-0.91048,-0.98412,0.26341),
   vec4(0.16662,-1.22706,-0.24852,-0.03082),
   vec4(-0.01904,0.25005,-0.54011,0.03274),
   vec4(0.65046,-1.39873,-0.24513,-0.43912),
   vec4(0.07522,-1.11957,-0.92594,0.2369));
 const vec4 c[8]=vec4[8](
   vec4(0.09027,0.67625,0.0,0.0),
   vec4(-0.45619,0.2208,0.0,0.0),
   vec4(0.3308,0.55932,0.0,0.0),
   vec4(-0.10004,0.491,0.0,0.0),
   vec4(0.11391,0.61195,0.0,0.0),
   vec4(-0.64638,-0.20095,0.0,0.0),
   vec4(0.06997,0.64908,0.0,0.0),
   vec4(0.02026,0.32015,0.0,0.0));
 vec3 sq=p*p;
 return dot(a[k],vec4(sq,p.y*p.z))+dot(b[k],vec4(p.yz,1.,sq.y*p.y))+
        sq.x*dot(c[k].xy,p.yz);
}
vec3 faceFur(int dog,vec3 P,vec3 base,float tip){
 bool o=dog==0,j=dog==1,r=dog==2,g=dog==3;
 vec2 eyes=o?vec2(326.,269.):j?vec2(951.,274.):r?vec2(322.,948.):vec2(946.,859.);
 vec2 ex=o?vec2(4.07,1.54):j?vec2(3.87,1.61):r?vec2(4.79,1.18):vec2(4.267,1.46);
 float nx=o?94.:j?91.5:r?105.:93.;
 float sx=nx/ex.x;
 float sy=P.y>ex.y?(o?24.:j?24.6:r?20.5:22.):(o?23.:j?29.:r?21.9:25.4);
 vec2 xy=vec2(P.x*sx,(ex.y-P.y)*sy);
 
 float around=1.-smoothstep(-13.,-7.,P.z);
 vec2 nostril=o?vec2(329.,377.):j?vec2(956.,424.):r?vec2(325.,1036.):vec2(949.,1011.);
 vec2 xyNose=nostril-eyes;
 xy.x+=around*xyNose.x;
 vec2 rel=xy-xyNose;
 // Do not project a second nose, eyelash or mouth onto the fur.
 vec2 noseSize=o?vec2(45.,38.):j?vec2(53.,47.):r?vec2(38.,31.):vec2(53.,48.);
 float d=length(rel/noseSize);
 rel*=max(1.,1.016/max(.004,d));
 xy=mix(xy,rel+xyNose,around);
 xy.y=min(xy.y,xyNose.y+noseSize.y*1.11);
 vec2 eyeLocal=vec2(abs(xy.x)-nx,xy.y);
 vec2 orbitalHair=eyes+vec2(xy.x,xy.y-(r?39.:j?27.:33.));
 vec2 rim=o?vec2(27.,23.):j?vec2(27.,18.):r?vec2(33.,28.):vec2(26.,22.);
 vec2 socketUV=eyeLocal/rim;
 float socket=length(socketUV);
 eyeLocal*=max(1.,1.026/max(.021,socket));
 xy=vec2((eyeLocal.x+nx)*sign(xy.x),eyeLocal.y);
 float edgeX=o?186.:j?241.:r?162.:161.;
 float limit=min(1.,1.21-(j?.81:.51)*smoothstep(2.56,7.84,P.y));
 float region=(1.-smoothstep(edgeX*.83,edgeX,abs(xy.x)/limit))*(1.-smoothstep(-5.5,-.5,P.z));
 region*=smoothstep(-7.9,-5.84,P.y)*(1.-smoothstep(r?8.1:j?6.9:8.4,r?9.68:j?8.62:10.2,P.y));
 vec2 st=eyes+xy;
 st=clamp(st,eyes-vec2(edgeX,r?177.:200.),eyes+vec2(edgeX,215.));
 vec3 raw=strandMap(st);
 // Replace the hidden centre of the socket with brow fibres. Keeping the
 // sampled radial stretch under closed lids would create a pinwheel.
 vec3 lids=strandMap(orbitalHair);
 float closing=floor(fract(pigment.a)*512.)/255.;
 // Give the orbital fur its colour back as the socket is covered.
 float arcY=(P.y-ex.y)-.14*(abs(P.x)-ex.x);
 float shut=closing*smoothstep(4.7,7.4,-P.z);
 float upperFold=arcY+.12*(abs(P.x)-ex.x+.21)*(abs(P.x)-ex.x+.21);
 float tuck=exp(-pow(abs((upperFold-1.46+.37*shut)*5.1),2.));
 float pouch=exp(-pow(abs((upperFold+.91-.26*shut)*5.9),2.));
 float seamMask=exp(-pow(abs((abs(P.x)-ex.x)*.548),2.));
 float browTone=o?.54:.51;
 float socketWeight=(1.-smoothstep(.741,1.163,socket))*(1.-smoothstep(-6.,-2.,P.z));
 raw=mix(raw,lids*mix(j?.423:r?.59:browTone,j?.737:r?.79:.843,shut),socketWeight);
 raw*=1.-seamMask*shut*(.261*tuck+.209*pouch);
 // Short hairs follow the brow outwards and turn down over the cheek.
 // Fan the shafts into the coat before filtering them at distant scales.
 float sweep=socketUV.x+.174*socketUV.y;
 float turn=socketUV.y+.173*sweep-.194*sweep*sweep;
 vec2 nap=vec2(sweep*9.86,turn*38.12);
 nap.y+=.521*sin(.981*nap.x+turn)+.257*sin(.77*nap.y+.112*nap.x);
 float resolved=1.-smoothstep(.52,1.57,length(fwidth(nap)));
 float down=noise(nap)*.63+.37*noise(nap*vec2(.58,.54));
 float strands=(1.-smoothstep(.86,1.74,socket))*smoothstep(5.5,7.5,-P.z);
 raw*=1.+strands*(.541*resolved*(down-.5)-.113*(1.-smoothstep(.682,1.069,socket)));
#ifdef FIELD_COAT
 vec3 soft=raw;
#else
 vec3 soft=textureLod(follicles,st/1254.,3.08).rgb;
#endif
 vec3 detail=(raw-soft)*(1.-socketWeight);
 vec3 shade=o?raw*.914:j?raw*.977:r?raw*.683:raw*vec3(.987,.963,.915);
 // Let the brows give way to three independent comb directions at the
 // temples. The poodle curls change scale between crown and muzzle.
 float scale=o?.069:r?.049:.053;
 vec2 side=vec2(P.z*.633+P.y*.78,P.z*.786-P.y*.654);
 vec2 top=vec2(P.x+.061*P.y,P.z+.035*P.x*P.x);
 vec2 rear=vec2(P.x-.082*P.y,-P.y+.019*P.x*P.x);
 vec3 hair=wrapNap(dog,.471+side*scale,.56+top*scale,.447+rear*scale);
 base=mix(base,hair,o?.954:r?.702:.668);
 float incidence=smoothstep(.06,.486,abs(restAxis.z));
 float muzzleEdge=smoothstep(3.52,5.57,abs(P.x))*(1.-smoothstep(-11.,-6.,P.z));
 region*=mix(1.,incidence,max(muzzleEdge,smoothstep(5.75,8.89,P.y)));
 // Continue the hair past the lower lip without repeating the last texel.
 float muzzle=smoothstep(-5.1,-3.77,P.y);
 float shadow=exp(-abs(P.x)*.9)*smoothstep(4.,5.9,-P.y);
 float muzzleFront=1.-smoothstep(-15.1,-11.,P.z);
 float lip=exp(-pow(abs((P.y+5.71+float(g)*.62-.081*P.x*P.x)*2.4),2.));
 base*=1.-.35*lip*muzzleFront;
 region*=mix(muzzle,1.,smoothstep(-15.,-10.,P.z));
 float arch=exp(-pow(abs((P.y-ex.y-.82+.1*(abs(P.x)-ex.x))*1.09),2.)-pow(abs((abs(P.x)-ex.x)*.47),2.));
 float socketDepth=exp(-.52*socket*socket);
 shade*=1.-(.189-.076*shut)*arch-(.29-.146*shut)*socketDepth;
 float lid=exp(-pow(abs((eyeLocal.y+18.-.096*eyeLocal.x)*.098),2.)-.001*eyeLocal.x*eyeLocal.x)*(1.-.51*shut);
 shade*=1.-.117*lid;
 float tear=eyeLocal.y-.71*eyeLocal.x;
 float trough=exp(-.007*pow(abs(eyeLocal.x+rim.x*.796),2.)-.0023*pow(abs(tear-36.),2.));
 shade*=1.-.31*trough;
 base*=1.-shadow*.214;
 // Let the shorter fur on the round whisker pads take over gradually
 // from the painted cheeks. Avoid a dark band across the upper lip.
 float softPad=smoothstep(14.4,17.52,-P.z)*smoothstep(.59,2.67,-P.y);
 region*=1.-softPad*(g?.84:j?.66:.41);
 float blend=region*(1.-.14*tip);
 vec3 c=mix(base,shade+.41*detail,blend);
 // Transfer coat colour across the turn of the cheek without pulling
 // either eye corner or the nose onto the side of the face.
 vec2 arc=muzzleGrain(P,dog);
 vec2 local=arc*vec2(1.73,1.08);
 float clump=noise(local);
 vec2 fibres=arc*vec2(o?7.3:11.6,o?2.57:3.04)+vec2(2.17*clump,.74*clump);
 float readFine=1.-smoothstep(.52,1.72,length(fwidth(fibres)));
 float readLock=1.-smoothstep(.69,2.04,length(fwidth(local)));
 float fur=readFine*(noise(fibres)-.5)+.61*readLock*(clump-.5);
 float dorsal=smoothstep(7.87,11.27,-P.z);
 float upperLip=smoothstep(-4.64,-1.34,P.y);
 float flank=1.-smoothstep(.22,.83,abs(restAxis.z));
 float body=dorsal*upperLip*(1.-smoothstep(16.9,18.72,-P.z));
 float textureMix=body*(.69+.29*flank);
 vec3 tint=g?vec3(.876,.641,.436):j?vec3(.924,.887,.841):o?vec3(.207,.19,.187):vec3(.061,.058,.061);
 // Lay the lateral swatch from below the eye along the arc of the
 // cheek. Use an independent strip without copying any lid or nose.
 float station=(P.z+13.18);
 float run=clamp(arc.x*.121,0.,1.);
 vec2 brush=vec2((o?108.:r?87.:99.)+station*(r?4.61:6.68)+.93*clump,
                 (r?41.:56.)+run*(r?54.:71.)+station*2.33);
 vec3 coatLocks=strandMap(eyes+vec2((P.x<0.?-1.:1.)*brush.x,brush.y));
 vec3 localCoat=mix(tint,hair,o?.661:r?.52:.33);
 localCoat=mix(localCoat,coatLocks*(o?.901:r?.658:.973),smoothstep(.09,1.26,abs(P.x))*(o?.34:r?.19:.36));
 float lightening=smoothstep(1.39,4.5,abs(P.x))*(1.-smoothstep(-2.1,2.8,P.y));
 localCoat=mix(localCoat,g?vec3(.992,.829,.642):tint,lightening*(g?.54:.21));
 c=mix(c,localCoat,textureMix);
 c*=1.+body*((o?.574:r?.573:.249)*fur+.051*(clump-.5)*readLock);
 // An eyelid casts a very short soft shadow. Suppress the triangular
 // wedge formed by an oblique projection of the socket onto the brow.
 float notch=exp(-.574*pow(abs(abs(P.x)-ex.x+1.23),2.)-.496*pow(abs(P.y-ex.y-1.66),2.));
 float insetBrow=notch*(1.-smoothstep(-7.46,-5.64,P.z))*smoothstep(.85,1.57,socket);
 c=mix(c,mix(localCoat,tint,.65),insetBrow*(o?.21:.29));
 // Retain the skin fold beyond the lash line when cheek fur
 // wraps round the side of the skull. Shape in head space and
 // reduce the furrow under a closing lid.
 vec2 eyeHalf=o?vec2(1.348,.904):j?vec2(1.468,.746):r?vec2(1.498,1.011):vec2(1.448,.951);
 vec2 eyeQ=(vec2(abs(P.x),P.y)-ex)/eyeHalf;
 float tilt=eyeQ.x*(j?.291:r?.085:g?.123:.148);
 float capY=eyeQ.y-tilt+eyeQ.x*eyeQ.x*(j?.151:r?.087:g?.114:.097);
 float scaleY=capY>0.?.933+.096*eyeQ.x:1.123-.072*eyeQ.x;
 float bounds=length(vec2(eyeQ.x,capY*scaleY));
 float arcMask=smoothstep(5.81,7.84,-P.z)*(1.-smoothstep(10.24,12.217,-P.z));
 float foldBand=bounds+resolved*.159*(down-.5)+.067*(clump-.5);
 float orbit=(1.-smoothstep(.918,1.271,foldBand))*arcMask*(1.-.81*shut);
 float upper=smoothstep(.022,.969,capY)*(1.-.53*smoothstep(.476,.936,abs(eyeQ.x)));
 float eyelidFold=exp(-pow(abs((foldBand-1.294-.091*eyeQ.x)*6.3),2.))*arcMask;
 float socketFur=exp(-pow(abs((foldBand-1.653)*3.86),2.))*arcMask;
 float cheekBrow=exp(-pow(abs((eyeQ.x+.536)*1.21),2.)-pow(abs((capY-1.673)*1.78),2.));
 vec3 skinTone=j?vec3(.141,.102,.076):g?vec3(.162,.091,.054):r?vec3(.048,.036,.035):vec3(.076,.056,.049);
 c=mix(c,skinTone+.23*c,orbit*(.493+.233*upper)*(1.-.489*tip));
 c*=1.-eyelidFold*(.051+.155*upper)*(1.-.52*shut);
 c*=1.+socketFur*(.084+.181*resolved*(down-.5))+.128*arcMask*cheekBrow;
 // Distance to real whisker follicles in undistorted skin space.
 // Their shadows stay attached through head turns and jaw motion.
 float dots=0.;
 if(P.z< -9.&&P.y<.4&&P.y> -6.5){
   int sideBase=22*dog+(P.x<0.?11:0);
   float nearest=4.;
   for(int i=0;i<11;i++){
     vec3 delta=P-rootPads[sideBase+i];
     delta.y+=.14*delta.z;
     nearest=min(nearest,dot(delta,delta));
   }
   dots=.646*exp(-nearest*47.)+.354*exp(-nearest*12.7);
 }
 // Lay short hairs away from the nose and down over the jaw. Filter
 // both the fine strands and broader locks over the pixel footprint.
 vec2 muzzleLocal=vec2(abs(P.x)+.157*(P.z+15.),P.y+.052*(P.x*P.x));
 float course=muzzleLocal.y+.33*sqrt(.21+muzzleLocal.x*muzzleLocal.x)+.061*P.z;
 course+=.068*sin(2.43*P.y+.632*P.z+.35*P.x)+.057*sin(3.36*muzzleLocal.x-.614*P.y);
 float lock=noise(vec2(muzzleLocal.x*1.49,course*3.74));
 vec2 guard=vec2(muzzleLocal.x*3.11,course*24.18+1.43*lock);
 vec2 cheekUV=vec2((P.z-P.y)*2.62,(P.z+.971*P.y)*15.92+lock);
 float travel=smoothstep(.29,.846,abs(restAxis.x));
 vec2 w=mix(abs(fwidth(guard)),abs(fwidth(cheekUV)),travel);
 float groom=mix(noise(guard),noise(cheekUV),travel);
 float under=mix(noise(guard*.486),noise(cheekUV*.47),travel);
 float veil=(1.-smoothstep(-10.76,-5.8,P.z))*smoothstep(-.43,2.,-P.y);
 // Grow short hair from the nasal leather back over the bridge.
 float crest=smoothstep(-17.04,-15.8,P.z)*(1.-smoothstep(-11.2,-8.4,P.z));
 crest*=smoothstep(-3.24,-.82,P.y)*(1.-smoothstep(2.41,4.42,abs(P.x)));
 float split=abs(P.x)+.069*sin(P.z*2.+P.x);
 vec2 tuftUV=vec2(split*(10.6+.46*(P.z+15.)),P.z*1.9-P.y*2.2);
 float finest=1.-smoothstep(.43,1.76,length(fwidth(tuftUV)));
 float cowlick=noise(tuftUV+.76*lock)-.5;
 float bevel=split/(g?2.71:j?2.38:r?1.86:2.16);
  float ridgeTone=.076*exp(-2.23*bevel*bevel)-.119*smoothstep(.32,1.09,bevel);
  ridgeTone*=1.-.63*smoothstep(1.25,1.85,bevel);
 // Across the poodle muzzle, vary the length and angle of the curls
 // rather than stretching the side coat across the dorsal surface.
 if(o){
   vec2 bend=vec2(P.z*.84+P.y*.56,split+.41*P.y);
   vec2 loops=bend*4.73+vec2(.63*cowlick,1.12*lock);
   float visible=1.-smoothstep(.66,1.63,length(fwidth(loops)));
   ridgeTone+=.31*visible*(noise(loops)-.5);
 }
 c*=1.+crest*(ridgeTone+(g||j?.184:.33)*cowlick*finest+.091*(lock-.5));
 // Contact darkens the fur around the embedded rear of the nose.
 // Return to head units before measuring the distance to the leather.
 float scaleZ=j?1.174:r?.761:g?.914:.975;
 vec3 sizeN=j?vec3(2.321,1.662,1.718):r?vec3(1.636,1.246,1.372):g?vec3(2.529,1.846,1.622):vec3(1.984,1.502,1.622);
 vec2 mount=j?${noseOffset[1]}:r?${noseOffset[2]}:g?${noseOffset[3]}:${noseOffset[0]};
 vec3 rootN=vec3(P.x,P.yz-mount);
 rootN.z*=scaleZ;
 rootN.yz=mat2(.99417,-.10779,.10779,.99417)*rootN.yz;
 vec3 leatherN=rootN/sizeN;
 leatherN.x*=1.+.41*max(0.,-leatherN.y);
 leatherN.z-=.17*leatherN.y;
 float basin=length(leatherN*vec3(1.,.974,.851))+.049*cowlick*finest;
 // Short, pigmented hairs between the nose and the two whisker pads.
 // Fine, pigmented skin grades into stubble at the actual saddle.
 // Keep the old broad occlusion outside the narrow fitted interval.
 float coast=1.-smoothstep(1.25,1.58,basin);
 float gap=contactGap(2*dog+1,clamp(rootN/sizeN,-1.65,1.65));
 float shortNap=(.064*cowlick+.049*(lock-.5))*finest;
 float inset=coast*(1.-smoothstep(.028,.324,gap+shortNap));
 float flanks=smoothstep(.41,.78,abs(leatherN.x))*(1.-smoothstep(.48,.73,leatherN.y));
 float darkSkin=(.15+.24*flanks+.116*(1.-smoothstep(-.8,-.48,leatherN.y)))*inset;
 vec3 napSkin=r?vec3(.037,.033,.033):o?vec3(.073,.061,.057):j?vec3(.137,.109,.093):vec3(.166,.113,.081);
 float fringe=coast*(1.-smoothstep(.017,.144,gap+shortNap));
 c=mix(c,napSkin+.094*c,max(darkSkin,.653*fringe)*(1.-.67*tip));
 float contact=(1.-smoothstep(.904,1.407,basin))*(.37+.16*(1.-smoothstep(-.3,.74,leatherN.y)));
 c*=1.-contact*(1.-.398*tip);
 // labialPillows: light falls into the cleft at the base of the nose.
 // Short pale hairs break across it, leaving a narrow pigmented edge.
 float cleftDepth=-leatherN.y;
 float baseMask=smoothstep(.38,.86,cleftDepth)*(1.-smoothstep(-16.34,-15.59,P.z));
 float part=abs(P.x+.017*sin(P.y*3.71)+.027*(lock-.5));
 float webEdge=part+.103*cowlick*finest+.063*(lock-.5);
 float roots=1.-smoothstep(1.17,2.28,cleftDepth);
 float strip=(1.-smoothstep(.016,.129,webEdge))*baseMask;
 float bed=(1.-smoothstep(.095,.436,webEdge))*baseMask*roots;
 float furrow=exp(-pow(part*4.15,2.))*baseMask;
 c*=1.-(.105+.084*roots)*furrow-.141*bed;
 c=mix(c,vec3(.091,.075,.067)+.11*c,strip*(.171+.317*roots)*(1.-.81*tip));
 float rootZone=(1.-smoothstep(1.012,1.379,basin+.073*cowlick*finest))*smoothstep(-.68,.13,leatherN.z);
 c*=1.-.164*rootZone*(1.-.68*tip);
 float fine=1.-smoothstep(.49,1.79,w.y);
 float rough=1.-smoothstep(1.21,3.76,w.y);
 c*=1.+veil*((.298*fine*(groom-.5))+.178*rough*(under-.5)+.046*(lock-.5));
 float focus=1.-smoothstep(.07,.38,length(fwidth(P)));
 c*=1.-(o?.402:r?.37:.504)*dots*focus*(1.-.74*tip);
 if(r){
   float grey=dot(c,vec3(.28,.58,.14));
   c=mix(c,vec3(.904,.93,.989)*min(grey,.139),.95);
   c+=vec3(.014,.016,.021)*veil*clamp(.89+.64*(groom-.5),.55,1.);
 }
 return max(vec3(.014),c);
}
// Short guard hairs, wool, wet eyes, nose leather and woven collars.
flat in vec2 gaze;
flat in float pupilLight;
centroid in float lipDistance;
centroid in float incidentSky;
float lidCoverage=1.;
#if MATERIAL == 1
// Both moist surfaces see the same openings in the canopy. Blur the
// reflected radiance with roughness and with projected pixel size.
vec3 openSky(vec3 dir,float footprint,float rough){
 vec3 blue=vec3(.64,.807,1.);
 float w=rough+footprint*.38;
 float keep=1.-smoothstep(.023,.26,w);
 float branch=noise(dir.xz*7.3);
 float leaves=noise(dir.xy*20.2+dir.z*7.21);
 float ridge=.092+.232*branch+.115*keep*(leaves-.5)-.094*dir.x;
 float clear=smoothstep(ridge-.073-w,ridge+.084+w,dir.y);
 float cloud=noise(dir.xy*3.59-dir.z*1.92);
 vec3 result=mix(vec3(.013,.012,.015),blue*(.078+.123*cloud+.032*branch),clear);
 float glazing=smoothstep(-.13,.83,dir.z);
 result*=.61+.39*glazing;
 float window=1.-clamp(dot(dir,normalize(vec3(-.402,.562,.94))),-1.,1.);
 float variance=.00313+.093*footprint*footprint+rough*rough;
 float solar=exp(-window/variance)*sqrt(.00388/variance);
 float dappling=.967+.49*keep*(leaves-.5);
 result+=vec3(1.,.962,.89)*dappling*(.92*solar+.18*exp(-window/(.023+rough*rough)));
 float bounce=1.-min(1.,dot(dir,normalize(vec3(.535,.441,.879))));
 result+=blue*(.233*exp(-bounce/(.008+.084*w*w)))*glazing;
 return result;
}
#endif

vec3 coatLight(float m,vec3 albedo,vec3 N,vec3 V,vec3 P,float shade,float grain){
 // Subpixel strands may cover only a single off-centre MSAA sample.
 // Bound interpolation before applying the square root in the tip lighting.
 float growth=clamp(recipe.x,0.,1.);
 int zone=foodId>=63&&foodId<=66?49:foodId==68?61:foodId;
 vec3 L=normalize(vec3(-.68,1.,-.46)),H=normalize(L+V);
 float nl=dot(N,L),nv=clamp(dot(N,V),0.,1.),edge=1.-nv;
 float back=pow(max(0.,dot(N,normalize(vec3(.68,.41,-.54)))),3.);
 float top=clamp(.47+.53*N.y,0.,1.);
 float line=pow(edge,2.6);
 vec3 warm=vec3(1.,.78,.54),sky=vec3(.68,.84,1.);
 vec3 color;
#if MATERIAL == 1
 if(zone==69){
   bool dark=albedo.r<.38;
   float t=recipe.x;
   float grainTip=noise(vec2(recipe.y*21.,t*1.4));
   vec3 keratin=dark?vec3(.112,.092,.089):vec3(.495,.436,.381);
   float shine=pow(max(0.,dot(N,H)),18.);
   color=keratin*(.39+.53*top+.19*grainTip)*(.53+.47*t)*(.66+.34*shade)+.193*shine;
   color*=.82+.18*smoothstep(.05,.34,t);
 }else if(zone==62){
   float hem=min(recipe.y,1.-recipe.y);
   float threadAA=clamp(fwidth(hem)*.48,.006,.073);
   float stitches=1.-smoothstep(.011-threadAA,.016+threadAA,min(abs(hem-.076),abs(hem-.126)));
   stitches*=min(1.,.019/threadAA);
   float cotton=noise(recipe*vec2(560.,24.));
   float stitch=stitches*mix(.58,smoothstep(-.38,.08,sin(recipe.x*534.07)),1.-smoothstep(.001,.006,fwidth(recipe.x)));
   float twill=noise(vec2(416.*recipe.x,72.*recipe.y));
   float weave=.934+.122*cotton+.042*twill;
   float warp=sin(87.9646*recipe.x+recipe.y*3.)*.035+sin(43.9823*recipe.x-recipe.y*2.)*.046;
   weave*=1.+warp*(.4+.6*recipe.y);
   vec3 cloth=mix(albedo,albedo+.27,stitch*.62);
   color=cloth*(.56+.31*top+.31*max(0.,nl))*weave*(.73+.27*shade);
   // The weave bends with the bias. Suppress the diagonal ribs below pixel size.
   vec2 weft=recipe*vec2(253.,24.);
   float close=1.-smoothstep(.09,.46,length(fwidth(weft)));
   float rib=sin(6.283185*(weft.x+weft.y)+1.6*cotton);
   float tuck=sin(12.7*recipe.y+1.8*sin(27.*recipe.x)-.74);
   color*=1.+.076*close*rib+.078*tuck-.16*exp(-hem*19.);
   float fold=smoothstep(.51,1.,recipe.y);
   color+=sky*(.065*line+.021*top);
   // Indigo and madder kerchiefs have a two-thread checked weave.
   if(albedo.b>albedo.r||albedo.g<.23){
     float clothBias=albedo.b>albedo.r?.49:-.76;
     vec2 bias=vec2(26.*recipe.x+clothBias*recipe.y,recipe.y*2.89+.174*sin(18.85*recipe.x));
     vec2 line=abs(fract(bias)-.5);
     vec2 blur=clamp(fwidth(bias),vec2(.008),vec2(.22));
     vec2 yarn=1.-smoothstep(vec2(.049)-blur,vec2(.049)+blur,line);
     vec2 crossThread=1.-smoothstep(vec2(.02)-blur,vec2(.02)+blur,abs(line-.121));
     float fade=1.-smoothstep(.18,.61,length(fwidth(bias)));
     float check=(yarn.x+yarn.y)*.191+(crossThread.x+crossThread.y)*.079;
     color=mix(color,vec3(.871,.791,.633)*(.53+.45*top),check*fade*(.72+.43*cotton));
     float pucker=sin(recipe.y*14.+2.26*sin(18.85*recipe.x));
     color*=.846+.129*twill+.096*stitch+.067*pucker;
     color+=warm*.025*stitch;
   }
   color*=1.-.18*fold;
   color+=warm*.125*pow(max(0.,dot(N,normalize(V+vec3(.31,.63,.48)))),16.)*weave;
 }else if(m==43.){
// The iris sits behind the tear film. Offset the refracted ray in
   // the local frame, then shade the iris and the curved cornea separately.
   vec2 st=recipe;
   float blink=clamp(2.5*fract(pigment.a),0.,1.);
   int dog=albedo.b>.655?1:albedo.r<.11?2:albedo.r<.4?0:3;
   bool j=dog==1,r=dog==2,b=dog==3;
   float hull=pow(max(.0001,1.-st.x*st.x),.67);
   float creaseY=-.26+.263*st.x*st.x-.08*st.x-.033*sin(4.1*st.x);
   creaseY+=.027*smoothstep(.61,1.,blink)*(1.-st.x*st.x);
   float t=mix(st.y,creaseY+(.073-.019*st.x*st.x)*st.y,blink*(1.-smoothstep(.939,1.438,abs(st.y))));
   float slope=j?.291:r?.085:b?.123:.148;
   float arch=j?.151:r?.087:b?.114:.097;
   float ratio=j?1.728:r?1.359:b?1.36:1.349;
   vec2 uv=vec2(st.x*ratio,t*hull+slope*st.x-arch*st.x*st.x);
   vec3 sight=normalize(restAxis);
   // Bend the ray towards the iris through a spherical front surface.
   // Refraction at the edges compresses the visible side of the iris.
   vec2 offset=uv-gaze;
   vec2 axis=vec2(.131,-.021)+.304*gaze;
   vec2 circle=offset*vec2(.477,.523)+axis;
   vec3 apex=normalize(vec3(circle,sqrt(max(.121,1.-dot(circle,circle)))));
   vec3 cornealView=refract(-sight,apex,.746);
   float path=clamp(.306-.084*dot(offset,offset),.092,.306)/max(.54,-cornealView.z);
   vec2 q=(offset+vec2(.021,-.061)+path*cornealView.xy)*vec2(.989,.925);
   q+=gaze*dot(q,gaze)*.21;
   float d=length(q);
   vec2 polar=q/max(.0001,d);
   float aa=clamp(length(fwidth(q)),.001,.5);
   float clarity=1.-smoothstep(.021,.178,aa);
   float beam=mix(.5,noise(polar*13.5+vec2(3.7,-1.4)*d),clarity);
   float fleck=mix(.5,noise(polar*44.8+vec2(beam,1.7)*5.+d*9.1),clarity*clarity);
   // The iris is under the cornea. A dark pupillary ruff leads to a
   // raised collarette, then to finer and less regular radial fibres.
   float pupil=(j?.59:r?.64:b?.61:.606)+.172*(.52-pupilLight)-.018*(beam-.5);
   float ring=1.-smoothstep(.921,1.072,d);
   float band=clamp((d-pupil)/(1.046-pupil),0.,1.);
   vec3 brown=j?vec3(.272,.194,.126):r?vec3(.193,.138,.103):
              b?vec3(.248,.161,.104):vec3(.212,.144,.091);
   // Light focused through the cornea falls on the opposite
   // sector of the iris. In shade more of the light is overhead.
   vec2 focusDir=normalize(vec2(-.79*P.x,-.58-.59*P.y)+vec2(.0001));
   float sector=smoothstep(-.57,1.,dot(polar,focusDir));
   float pigmentPatch=noise(polar*3.43+vec2(3.5*float(dog),.34*band));
   float ribbon=noise(polar*23.32+.77*beam+vec2(-1.6,.4)*band);
   float lineR=band-(.284+.15*(ribbon-.5));
   float stroma=exp(-96.*lineR*lineR)*(.61+.39*fleck);
   // Shadow of the upper lid falls obliquely over the iris. The
   // underside receives light focused by the opposite side of the dome.
   float lowerLight=1.-smoothstep(-.51,.68,q.y+.319*q.x*P.x);
   float irisLight=(.384+.26*lowerLight+.724*sector)*(.84+.376*pupilLight);
   irisLight*=1.-.656*smoothstep(.77,1.056,d+.059*(beam-.5));
   float runnel=noise(vec2(polar*31.7)+vec2(4.23*band,3.12*beam));
   float crypt=smoothstep(.39,.83,runnel)*sin(3.14159*band)*clarity;
   float filaments=(.567+.491*beam+.456*fleck+.153*stroma)*(1.-.385*crypt);
   filaments*=.715+.484*pigmentPatch;
   // Soften the symmetric ring under the upper lid. The lighter
   // temporal sector is broken up by pigment at the limbal edge.
   float margin=smoothstep(.62,1.08,d+.042*(beam-.5));
   vec3 iris=brown*filaments*irisLight*(.96-.27*margin);
   iris+=vec3(.034,.014,.005)*sector*clarity*fleck*(1.-margin);
   iris+=vec3(.041,.024,.013)*sector*stroma*clarity;
   iris+=vec3(.014,.011,.01)*(1.-margin);
   vec3 dark=vec3(.029,.027,.031);
   color=mix(dark,iris,smoothstep(pupil-.012-aa*.219,pupil+.044+aa*.219,d));
   vec3 sclera=vec3(.291,.182,.149)*(.67+.37*max(0.,-q.y));
   color=mix(mix(vec3(.052,.034,.031),sclera,smoothstep(1.03,1.44,d)),color,ring);
   float hood=smoothstep(.086,.846,st.y+.183*st.x*st.x+.19*blink);
   color*=1.-.731*hood;
   vec3 R=reflect(-V,N);
   float spread=clamp(length(fwidth(R)),.001,.76);
   // Broad skylight, an offset reflected opening and the narrower
   // light along the lower wet edge all use the same curved surface.
   // Sky reflected through gaps in foliage. Filter the smaller
   // highlights by the footprint of the reflected ray at game scale.
   float canopy=noise(R.xz*6.6+R.y*.97);
   float detail=1.-smoothstep(.031,.234,spread);
   float twigs=mix(.5,noise(R.xy*24.5+R.z*11.7),detail);
   float verge=.369+.212*(canopy-.5)+.132*(twigs-.5)-.094*R.x;
   float penumbra=.104+.354*spread;
   float opening=smoothstep(verge-penumbra,verge+penumbra,R.y);
   float skyGrad=.87+.33*noise(R.xy*3.7+R.z*2.3);
   vec3 reflection=mix(vec3(.009,.008,.009),vec3(.139,.177,.21)*skyGrad*(.661+.549*twigs),opening);
   // Narrow, slightly warm opening through the crown; the cool
   // reflected sky is still visible around the edge of the aperture.
   vec3 lightAxis=normalize(vec3(-.392,.233,.94));
   vec2 window=vec2(dot(R,normalize(vec3(.94,0.,.392))),dot(R,normalize(cross(lightAxis,vec3(.94,0.,.392)))));
   window.x-=.33*window.y;
   float a=abs(window.x),bY=abs(window.y);
   // canopyGlint: integrate a bright aperture over the pixel cone.
   // At a few pixels across, a broadened lobe still carries its energy.
   float variance=.0041+.127*spread*spread;
   float sun=exp(-(.541*a*a+.658*bY*bY)/variance)*sqrt(.00261/variance);
   float facet=max(a*.707,bY*1.18)+.039*(twigs-.5);
   float broad=1.-smoothstep(.026-.392*penumbra,.129+.546*penumbra,facet);
   float transmission=smoothstep(.57,.92,dot(R,lightAxis))*(.53+.61*twigs);
   // Keep the catchlight under the arched lid. The red-brown iris
   // transmits more of the opposite sky in the lower sector.
   // Resolve the opening and its soft penumbra at close range.
   // Integrate a wider catchlight only at the smallest game sizes.
   float wide=exp(-(.263*a*a+.56*bY*bY)/(.023+.064*spread*spread));
   float canopyEdge=1.-.53*detail*smoothstep(.522,.867,twigs);
   reflection+=vec3(1.,.967,.908)*(sun*1.47+broad*.32+wide*.288)*transmission*canopyEdge;
   float horizon=exp(-pow(abs((R.y-.116+.052*R.x)/(.067+.12*spread)),2.));
   reflection+=vec3(.087,.103,.112)*horizon*(.33+.52*canopy)*smoothstep(-.24,.27,R.y);
   reflection+=vec3(.037,.043,.056)*smoothstep(-.17,.463,R.y)*(.33+.81*canopy);
   color+=iris*sector*(.19+.17*clarity)*(1.-hood)*smoothstep(pupil,pupil+.16,d)*ring;
   float sideSky=max(0.,1.-dot(R,normalize(vec3(.52,.236,.81))));
   reflection+=vec3(.259,.302,.363)*exp(-sideSky/(.026+.119*spread*spread))*(.38+.86*canopy);
   float field=exp(-19.*max(0.,1.-dot(R,normalize(vec3(.18,-.26,.974)))));
   reflection+=vec3(.043,.028,.018)*field*(.62+.54*twigs);
   float fresnel=.961+.926*pow(edge,3.);
   float sunLit=smoothstep(-.3,.84,R.y);
   float canopyGlint=1.-min(1.,dot(R,normalize(vec3(-.623,.682,.708))));
   float width=.014+.123*spread*spread;
   // The opposite bank of the clearing is wider and dimmer.
   float clearing=1.-clamp(dot(R,normalize(vec3(.38,.12,.917))),-1.,1.);
   float bank=.0038+.183*spread*spread;
   reflection+=vec3(.481,.532,.623)*exp(-clearing/bank)*sqrt(.0038/bank)*(.83+.35*canopy);
   reflection+=vec3(.531,.597,.63)*exp(-canopyGlint/width)*sqrt(.014/width)*sunLit*(.643+.611*twigs);
   // A grazing view sees a strip of sky to either side of the trees.
   // Keep this dimmer than the main opening and filter it on small eyes.
   vec3 bankRay=normalize(vec3(.947,.32,.061));
   float bankCone=max(0.,1.-dot(vec3(abs(R.x),R.yz),bankRay));
   float blurBank=.0098+.136*spread*spread;
   float sideGlint=exp(-bankCone/blurBank)*sqrt(.0098/blurBank);
   reflection+=vec3(.387,.461,.552)*sideGlint*(.59+.8*twigs);
   float occ=1.-smoothstep(.41,.934,st.y+.129*st.x+blink*.166);
   float catchScale=1.+.57*smoothstep(.16,.66,spread);
   color+=reflection*fresnel*(.29+.748*occ)*(1.-.81*blink)*catchScale;
   // A hooded upper margin, a small lacrimal lake at the inner corner
   // and broken specular light where the lower lid touches the cornea.
   float hem=.082*st.x-.008*st.x*st.x+.023*sin(st.x*5.6);
   hem+=.052*smoothstep(.26,.86,abs(st.x+.18));
   float upper=st.y+hem+(j?.092:b?.057:.064)+.036*smoothstep(.25,.85,st.x);
   float lower=-st.y-.026*st.x+.042*sin(4.2*st.x)+.042*st.x*st.x;
   float corner=smoothstep(.681,.987,abs(st.x));
   float rim=max(max(upper,lower),abs(st.x)*.834)+corner*.227+.034*(1.-hull);
   float duct=(1.-smoothstep(.03,.254,abs(st.x+.889)))*(1.-smoothstep(.04,.71,abs(st.y+.21)));
   float grainLid=noise(vec2(32.*st.x,11.*st.y))+noise(vec2(62.*st.x,20.*st.y))*.36;
   float innerPool=exp(-33.*(st.x+.863)*(st.x+.863)-5.*(st.y+.389)*(st.y+.389));
   vec3 rimSkin=mix(vec3(.094,.067,.059),vec3(.31,.139,.112),max(.47*innerPool,duct));
   rimSkin*=.641+.466*grainLid+.15*(1.-top);
   float edgeWet=smoothstep(.795,.933,rim+.019*(grainLid-.6));
   float wetFold=exp(-294.*(rim-.951)*(rim-.951));
   float crestLight=max(0.,.56-.31*st.x-.34*st.y);
   rimSkin+=vec3(.105,.111,.131)*wetFold*crestLight*(.311+.87*grainLid);
   float thin=exp(-139.*(lower-.886)*(lower-.886))*hull;
   rimSkin+=vec3(.064,.055,.057)*thin*(.46+.7*grainLid);
   color=mix(color,rimSkin,edgeWet);
   color+=innerPool*(.086+.014*grainLid)*vec3(.87,.464,.394)*(1.-blink);
   // Keep a liquid crescent along the lower margin. Let it pool at
   // the inner corner, and thin to a broken line at the outer corner.
   float lineWidth=max(.034,.593*fwidth(lower));
   float level=lower-.821+.021*(grainLid-.5)+.026*st.x;
   float meniscus=exp(-pow(abs(level/lineWidth),2.))*hull;
   float streak=exp(-pow(abs((st.x+.473)*6.7),2.))+.57*exp(-pow(abs((st.x-.319)*4.2),2.));
   float glisten=.25+.83*smoothstep(.18,.73,grainLid+.26*R.x);
   color+=vec3(.554,.636,.71)*meniscus*(.148+streak)*glisten*min(1.,.049/lineWidth);
   color+=vec3(.23,.162,.134)*duct*exp(-pow(abs((st.y+.31)*10.),2.));
   float fibre=noise(vec2(st.x*55.+st.y*5.,st.y*4.3));
   float transition=rim+.117*(fibre-.5)+.027*(grainLid-.692);
   float lift=exp(-64.*(rim-1.128)*(rim-1.128))*hull;
   float wrinkles=sin(st.y*56.+st.x*6.16+.81*grainLid)*smoothstep(.88,1.117,rim);
   vec3 fold=mix(rimSkin,albedo*(.285+.175*top),.34*lift);
   fold*=1.+.103*wrinkles*(1.-smoothstep(.016,.092,fwidth(st.y)));
   color=mix(color,fold,smoothstep(.926,1.184,transition));
   float seal=smoothstep(.755,.998,blink);
   vec3 crease=vec3(.056,.038,.031)*(.79+.41*grainLid);
   float curl=smoothstep(.041,.83,abs(st.y+.113*(grainLid-.5)));
   vec3 closedRim=mix(rimSkin*.681,albedo*(.335+.154*top),.295+.123*grainLid);
   crease=mix(crease*(.679+.41*grainLid),closedRim,curl);
   crease+=vec3(.039,.036,.032)*grainLid*curl;
   color=mix(color,crease,seal);
   float border=abs(st.y);
   float cover=smoothstep(.692,1.066,border);
   float pelt=noise(vec2(6.84*st.x+2.7*t,28.6*t+5.22*st.x*st.x+grainLid));
   float under=noise(vec2(11.*st.x-1.4*t,52.6*t+8.22*st.x*st.x+.757*pelt));
   vec3 skinLid=mix(rimSkin,albedo*(.311+.178*top),.42+.47*smoothstep(.976,1.44,border));
   skinLid*=.909+.436*pelt+.215*under;
   if(r||dog==0)skinLid+=vec3(.028,.027,.026)*(.724+pelt);
   skinLid=mix(skinLid,albedo*(.58+.177*top)*(.77+.364*pelt+.081*under),seal*smoothstep(.926,1.316,border));
   color=mix(color,skinLid,blink*cover);
   float restLid=1.-smoothstep(.911,1.263,transition+.096*st.x*st.x);
   float shutLid=(1.-smoothstep(.921,1.254,border+.116*(pelt-.5)))*(1.-smoothstep(.67,.953,abs(st.x)));
   lidCoverage=mix(restLid,shutLid*(1.-.42*cover),blink);
   if(lipDistance> -1.8){
     float hair=clamp((lipDistance+1.4)*.306,0.,1.);
     color=mix(vec3(.048,.033,.029),albedo*.242,.18+.34*hair);
     lidCoverage=.78;
   }

 }else if(m==45.){
   bool jet=albedo.r<.3;
   // Use the local surface and the depth of the folded wall to separate
   // the front from the furred back, also on the mirrored ear.
   float h=P.y;
   float w=max(.142,1.108-.43*h-.7*h*h);
   float across=(P.x-.16*h+.045)/w;
   float front=1.-smoothstep(.239,.392,P.z+.27*P.x-.219*h*h);
   float rim=1.-smoothstep(.489,.884,abs(across+.029));
   float throat=smoothstep(.062,.315,h)*(1.-smoothstep(.541,.89,h));
   vec2 uv=vec2(P.x+.28*P.z-.19*h-.15*across*h,h-.047*P.z);
   float locks=noise(uv*vec2(21.,4.5));
   vec3 weave=napWeight();
   float hairs=dot(weave,vec3(
     noise(vec2(P.z*71.+P.y*13.+locks*2.,h*12.)),
     noise(vec2(P.x*48.+P.z*11.+locks*2.,P.z*18.)),
     noise(vec2(P.x*64.+P.y*11.+locks*2.,h*12.))));
   float down=.67*locks+.33*hairs;
   float inner=front*rim*throat*(.68+.51*down)*(1.-.91*growth);
   vec2 earTex=jet?vec2(92.,758.)+vec2(-82.*P.x,-111.*(h-.46)):vec2(786.,113.)+vec2(-78.*P.x,-137.*(h-.46));
   vec3 pinna=strandMap(earTex);
   vec3 skin=jet?vec3(.193,.104,.116):vec3(.739,.437,.374);
   float trench=exp(-pow(abs((across-.114)*2.24),2.)-pow(abs((h-.348)*4.23),2.));
   float roll=exp(-pow(abs((across+.548-.12*h)*6.1),2.));
   vec3 blush=mix(skin,pinna,jet?.49:.512);
   blush*=1.-.49*trench+.16*roll;
   vec3 wool=wrapNap(jet?2:1,vec2(.46+.357*P.z+.161*h,.84-.49*h),
       vec2(.52+.27*P.x,.5+.307*P.z),vec2(.5+.277*P.x-.041*h,.829-.494*h));
   vec3 fur=mix(albedo,wool,.68);
   vec3 leather=mix(fur,blush,clamp(inner,0.,1.));
   float glow=smoothstep(-.51,.862,dot(N,normalize(vec3(-.87,.94,.69))));
   color=leather*(.41+.376*top+.129*max(0.,nl)+.248*glow+.068*grain);
   color*=.922+.098*down+.119*(hairs-.5);
   color+=sky*(.068*line+.022*top)*(.47+.68*hairs);
   color+=vec3(.173,.093,.045)*front*(1.-throat)*smoothstep(.52,.96,h)*(.18+.7*float(!jet));
   // Before the helix rises out of the skull, comb a fan of light tips
   // from the cheek up across the darker concha.
   float basal=1.-smoothstep(.072,.358,h-.072*(down-.5));
   float nearSide=jet?.012:.018;
   float tufts=noise(vec2(52.*P.z-14.*P.x+1.3*locks,9.*h));
   vec3 temple=fur*(.685+.21*glow+.132*top+.081*(tufts-.5))+sky*(nearSide+.017*down);
   float edgeShadow=front*throat*exp(-38.*pow(abs(abs(across+.037)-.56+.09*(locks-.5)),2.));
   color*=1.-edgeShadow*(.225-.161*growth);
   color+=vec3(.097,.046,.025)*glow*rim*front*throat*line*(jet?.13:.87);
   vec3 litBase=jet?vec3(.033,.036,.042):vec3(.043,.033,.021);
   temple+=litBase*(.39+.51*top+.26*tufts);
   color=mix(color,temple,.934*basal);
   color+=fur*(.111+.154*hairs)*growth;
   color*=.977+.047*tufts;
   color+=vec3(.047,.022,.015)*front*(1.-trench)*throat*rim;
 }else if(m==44.){
   float arc=recipe.y;
   float upper=cos(6.2831853*recipe.x);
   vec2 st=vec2(P.x,arc*8.9);
   float grain1=noise(st*vec2(6.51,5.34));
   float pore=noise(st*vec2(31.8,27.3)+grain1*1.37);
   float gland=noise(st*vec2(14.32,10.27)+grain1*.53);
   float detail=1.-smoothstep(.033,.163,length(fwidth(st)));
   float lip=smoothstep(.069,.871,abs(sin(recipe.x*6.2831853)));
   float exposed=smoothstep(.297,.718,arc+.019*grain1+.048*lip);
   float edgeCurl=exp(-pow(abs((abs(P.x)-1.48)*2.58),2.));
   float taper=smoothstep(.55,.95,arc);
   float foldLight=.68+.32*smoothstep(-.12,.94,N.y+.17*taper);
   float dorsal=smoothstep(-.52,.51,upper);
   float centre=abs(P.x-.081*sin(arc*7.3));
   float sulcus=exp(-51.*centre*centre)*dorsal*(1.-smoothstep(.537,.861,arc));
   vec3 rose=mix(albedo*vec3(.836,.737,.773),albedo*vec3(1.049,1.069,1.081),exposed);
   float capillary=noise(st*vec2(2.94,1.24)+.389*gland);
   rose*=vec3(1.01,.876,.889)+vec3(.024,.14,.159)*capillary;
   color=rose*(.61+.247*top+.143*max(nl,0.)+.079*gland+.104*dorsal);
   color*=.927+.112*lip-.227*sulcus+.061*grain1+.158*detail*(pore-.5);
   color*=(.288+.712*exposed)*foldLight;
   color*=1.-.161*edgeCurl*(1.-taper);
   color+=vec3(.031,.007,.013)*lip*taper;
   // Saliva breaks the sky reflection into transverse patches on the
   // rough upper surface. The rolled edge passes a little warm light.
   vec3 wet=normalize(N+vec3((gland-.5)*.14,(pore-.5)*.151*detail,(grain1-.5)*.16));
   vec3 R=reflect(-V,wet);
   float pool=noise(st*vec2(4.01,12.1)+gland*.77);
   float gloss=pow(max(0.,dot(wet,normalize(V+vec3(-.61,.93,.76)))),28.);
   float blade=exp(-pow(abs((R.y-.49)*5.14),2.));
   float damp=.154+.341*pool+.21*detail*pore;
   float saliva=exp(-pow(abs((R.x+.39+.12*sin(arc*11.))*4.83),2.))*smoothstep(.24,.73,R.z);
   float fresnel=pow(1.-max(0.,min(1.,dot(V,wet))),2.);
   float sugar=noise(st*vec2(18.71,10.23)+.667*grain1);
   float dew=smoothstep(.712,.927,sugar)*detail;
   color+=sky*damp*(.282*saliva+.118*blade+.124*fresnel+.227*dew)*exposed;
   color+=exposed*damp*(sky*(.221*blade+.092*line)+vec3(1.,.953,.911)*gloss);
   color+=vec3(.103,.048,.055)*exposed*lip*(.25+.75*line);
 }else if(zone==67){
   float thread=noise(recipe*vec2(264.,131.));
   float stitchWidth=clamp(.55*fwidth(recipe.x),.009,.19);
   float selvedge=(1.-smoothstep(.027-stitchWidth,.027+stitchWidth,abs(abs(recipe.x)-.87)))*min(1.,.043/stitchWidth);
   float folds=.84+.16*cos(recipe.x*7.3+recipe.y*2.12);
   bool looped=lipDistance>0.;
   float reach=looped?sin(3.14159265*recipe.y):recipe.y;
   float rise=smoothstep(.06,.41,reach);
   float shine=pow(max(0.,dot(N,normalize(vec3(.32,.79,.56)+V))),8.);
   vec3 silk=mix(albedo,vec3(1.,.83,.49),selvedge*.56);
   float pleat=sin(12.*recipe.x+2.4*recipe.y+.71*thread);
   float glint=pow(max(0.,dot(N,normalize(vec3(.67,.84,.27)+V))),29.);
   color=silk*(.79+.29*thread)*(.33+.24*top+.41*max(0.,nl)+.24*rise)*folds+warm*(shine*.118+glint*.186);
   vec2 silkUV=recipe*vec2(19.,41.);
   color*=1.+.083*sin(6.283185*(silkUV.x+.39*silkUV.y))*(1.-smoothstep(.12,.66,length(fwidth(silkUV))));
   color*=(.47+.53*smoothstep(.014,.37,reach))*(.98+.121*pleat*(1.-reach));
   if(looped){
     // Self-shadow on the facing surfaces of the fold. A thin,
     // more reflective woven edge wraps around the return.
     float turn=sin(6.2831853*recipe.y);
     float inner=1.-smoothstep(-.09,.29,-restAxis.z*turn+.66*restAxis.x*reach*reach);
     float shadow=smoothstep(.754,.986,abs(recipe.x));
     float returnFold=smoothstep(.39,.66,recipe.y);
     color*=1.-.524*inner*(1.-.6*shadow);
     color*=1.-.146*returnFold;
     color+=vec3(.158,.11,.066)*shadow*(.56+.44*top)*rise;
   }
 }else if(m==46.){
   float thread=noise(P.xy*vec2(160.,62.)+P.z*16.);
   color=albedo*(.61+.28*top+.27*max(0.,nl)+.17*thread)*(.69+.31*shade)+sky*line*.064;
 }else if(m==36.){
   vec3 refl=reflect(-V,N);
   float windowLight=smoothstep(.06,.7,refl.y);
   float sheen=pow(max(0.,dot(N,normalize(V+vec3(-.52,.76,.62)))),66.);
   float vein=noise(P.xy*4.24+P.z*3.24+fract(pigment.a)*60.);
   float stone=noise(P.yz*11.+3.78*vein);
   vec3 jade=mix(albedo*.46,vec3(.32,.52,.359),.13+vein*stone*.72);
   color=jade*(.79+.43*top)+sky*(.062*windowLight+.11*line)+.61*sheen;
   // The bead's neighbours mask the grazing reflection.
   float neighbours=1.-smoothstep(.042,.71,length(P.yz));
   float cloud=noise(refl.xy*3.14);
   float glint=pow(max(0.,dot(refl,normalize(vec3(-.34,.64,.95)))),104.);
   float rim=pow(max(0.,dot(refl,normalize(vec3(.61,.79,.43)))),22.);
   color=color*vec3(.84,.89,.96)+sky*(glint*.73+rim*.23+windowLight*cloud*.086);
   color*=(1.-.62*neighbours)*(.67+.32*top);
 }else if(m==37.){
   // alarFilm: bind the grain to the unflexed leather. The radius and
   // orientation vary with the individual, including across the midline.
   float id=floor(fract(pigment.a)*10.+.002);
   float b=abs(P.x), t=b-.479;
   float cant=id==1.?.044:id==3.?-.067:id==2.?.013:-.039;
   float arc=P.y-.089+(.463+cant)*t+.554*t*t-.021*P.x+.012*sin(4.67*P.x+.73*id);
   // Match the two sides of the cartilage in rest space. The wing
   // wraps over the upper margin and opens into a narrow lateral groove.
   float bias=sin(1.79*id+.4)*P.x;
   float distY=arc-.028+.146*t-.016*bias;
   float sideBias=(id==1.?.058:id==2.?.028:id==3.?-.041:.066)*P.x;
   float slot=length(vec2((t+.026+.084*distY+.007*bias)*
                     (id==2.?1.15:id==3.?.941:id==1.?1.114:1.174)/(1.+sideBias),
                     distY*(id==3.?.867:id==1.?.79:.818)));
   float slitY=arc+.049+.108*t+.012*bias;
   float slit=length(vec2((b-.712)*.663,slitY*1.96));
   // A soft union follows the turn from the opening into the side vent.
   float cavity=min(slot,slit+.127)-.026*pow(max(0.,1.-abs(slot-slit-.127)*9.615),2.);
   float front=1.-smoothstep(-.144,.082,P.z);
   float aa=clamp(.36*fwidth(cavity),.002,.061);
   // Occlusion depends on how far the rest surface actually recedes.
   // Keep the sunlit lower lip visible right up to the mouth of the duct.
   float inset=P.z+.93-.542*b*b-.311*P.y*P.y;
   float recess=smoothstep(.072-aa,.374+aa,inset);
   float duct=(1.-smoothstep(.142-aa,.253+aa,cavity))*front*(.249+.751*recess);
   float lining=(1.-smoothstep(.178-aa,.296+aa,cavity))*front;
   float vent=smoothstep(.49,.724,b)*(1.-smoothstep(.84,.972,b))*
              (1.-smoothstep(.006-aa,.079+aa,abs(slitY)))*front;
   float rim=exp(-pow(abs((cavity-.267)*14.2),2.))*front;
   float seam=(1.-smoothstep(.003,.079,b))*smoothstep(.084,.54,-P.y);
   float cushion=exp(-dot(vec2((b-.328)*3.6,(P.y+.55)*3.43),vec2((b-.328)*3.6,(P.y+.55)*3.43)))*front;
   vec3 n0=normalize(P-vec3(0.,-.01,.126));
   vec2 plane=n0.xy*vec2(37.8,29.7)/max(.56,1.03-n0.z);
   plane.y+=.63*sin(3.4*P.x+P.y)+.36*sin(P.z*5.7);
   plane.x+=.83*P.x*P.y-.58*P.z;
   // The shiny dorsal surface has smaller islands than the centre.
   plane*=id==1.?1.24:id==2.?1.08:id==3.?1.15:1.19;
   plane+=vec2(15.73,31.23)*id;
   float patchiness=noise(plane*.19);
   plane+=vec2(.88*noise(plane*.31),.86*noise(plane*.34+1.9))+.23*sin(plane.yx*.677);
   vec2 U=dFdx(plane),W=dFdy(plane);
   float footprint=max(length(U),length(W));
   float detail=1.-smoothstep(.213,.927,footprint);
   vec2 grid=floor(plane),local=fract(plane),one=vec2(0.),two=vec2(0.);
   float first=4.,second=4.,seed=.5;
   // Save the nearest pair to differentiate the cell boundary analytically.
   // Each pad has a domed top and a softer, deeper crease at its edge.
   for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
     vec2 k=vec2(float(i),float(j)),p=grid+k;
     vec2 spot=k+.076+.848*vec2(hash(p),hash(p+19.71))-local;
     float dist=dot(spot,spot);
     if(dist<first){second=first;two=one;first=dist;one=spot;seed=hash(p+31.23);}
     else if(dist<second){second=dist;two=spot;}
   }
   float inv=.5/max(.182,length(two-one));
   float border=(second-first)*inv;
   float cleft=1.-smoothstep(.005,.104+.22*footprint,border);
   float arch=exp(-4.4*first);
   float dry=1.-smoothstep(.107,.223,cavity);
   // The softer inner lining is smooth. The exterior is pebbled.
   float hide=smoothstep(-.71,-.16,P.y);
   float crisp=detail*(1.-.96*max(dry*front,lining))*(.51+.49*patchiness)*(.53+.47*hide);
   float r=clamp(border/.134,0.,1.);
   vec2 slope=arch*one*(.43+.39*seed)+(one-two)*inv*(r*(1.-r)*1.42);
   vec3 X=dFdx(world),Y=dFdy(world);
   vec3 A=cross(Y,N),B=cross(N,X);
   float det=dot(X,A);
   vec3 grad=(A*dot(U,slope)+B*dot(W,slope))/max(abs(det),1.e-8);
   vec3 wet=normalize(N-sign(det)*.057*crisp*grad*inversesqrt(1.+.035*dot(grad,grad)));
   vec3 R=reflect(-V,wet);
   float span=min(.72,length(fwidth(reflect(-V,N))));
   float facing=clamp(dot(wet,V),0.,1.);
   float glancing=pow(1.-facing,3.);
   float pore=noise(plane*1.36);
   float crown=smoothstep(.18,.74,P.y);
   float damp=clamp(.22+.44*rim+.41*patchiness+.17*crown+.13*cushion+.12*crisp*(seed-.5),0.,1.);
   // A thin film collects in valleys and along the alar border.
   // Blend out unresolved sparkle before the cells become subpixel.
   float film=crisp*smoothstep(.38,.83,.57*patchiness+.43*seed+.21*cleft);
   float rough=.203-.168*damp+.051*(1.-detail)+crisp*(.062*cleft-.049*arch)-.051*film;
   vec3 skyRay=openSky(R,span,max(.05,rough));
   float edgeWet=1.+.26*rim+.16*cushion+.119*glancing;
   float bead=1.+crisp*(.469*arch-.364*cleft+.64*(seed-.5)+.794*(pore-.5));
   float lateral=smoothstep(.35,.984,b);
   float vestibule=(1.-smoothstep(.17,.397,cavity))*front;
   float scatter=1.-.52*vestibule;
   vec3 reflected=skyRay*(.461+.571*damp+.39*line)*bead*edgeWet;
   // The broad opening above the snout is reflected in many small
   // patches. Its apparent width increases as the dog recedes.
   float pane=1.-clamp(dot(R,normalize(vec3(-.356,.918,-.321))),-1.,1.);
   float sigma=.047+.169*rough+.127*span;
   float lobe=exp(-pane/sigma)*sqrt(.061/sigma)*(.76+.85*patchiness);
   float flicker=crisp*pow(max(0.,dot(wet,normalize(V+vec3(-.47,.88,.13)))),82.);
   float clear=.33+.43*patchiness+crisp*(.19*arch-.23*cleft+.17*(seed-.5));
   reflected+=vec3(.873,.943,1.)*(.152*lobe+.087*flicker)*clear*bead;
   reflected+=vec3(.78,.801,.83)*(.045+.074*glancing)*film*smoothstep(-.34,.81,wet.y);
   // Wide overhead light and warm ground bounce follow the bent surface.
   float upper=smoothstep(-.38,.76,R.y);
   float skyBand=exp(-pow(abs((R.y-.443)*4.18),2.))*smoothstep(-.02,.84,R.z);
   reflected+=vec3(.737,.846,1.)*(.022*upper+.026*glancing+.046*skyBand)*bead*edgeWet;
   reflected+=vec3(.061,.045,.042)*smoothstep(.08,.91,-R.y)*(.21+.44*cushion)*bead;
   vec3 leather=albedo*vec3(1.093,.997,.953)*(.646+.662*top+.12*max(0.,nl));
   leather*=.958+.194*patchiness+crisp*(.228*(seed-.5)+.226*arch-.235*cleft+.423*(pore-.5));
   leather+=vec3(.065,.032,.023)*(.19+.33*cushion+.24*lateral)*(.69+.63*patchiness);
   // Pigment changes gradually across each alar cushion. Preserve
   // the black central ridge and small pink-brown marginal mottling.
   float freckles=smoothstep(.39,.84,patchiness+.144*crisp*(seed-.5));
   float blush=(.29+.61*cushion+.24*crown)*freckles;
   vec3 melanin=id==3.?vec3(.07,.037,.021):id==1.?vec3(.042,.031,.021):
                id==0.?vec3(.021,.014,.006):vec3(.008,.003,.001);
   leather=leather*(id==2.?.831:.922)+melanin*blush;
   leather*=1.-.18*vestibule;
   float edgeGap=contactGap(2*int(id),P);
 float join=1.-smoothstep(.031,.269,edgeGap+.087*detail*(patchiness-.5));
 float seat=join*(1.-.74*front);
   float underside=smoothstep(.559,1.014,-P.y);
   float blend=max(seat,.66*underside);
   color=leather+reflected*(1.-.73*blend)*scatter+vec3(.018,.014,.012)*cushion;
   color*=1.-.124*crisp*cleft*(1.-film);
   color+=vec3(.037,.032,.029)*rim*front*smoothstep(-.02,.214,distY)*bead;
   color*=1.-.59*seam-.23*blend;
   float channel=smoothstep(.58,.96,b)*(1.-smoothstep(-.585,-.034,P.z));
   color*=1.-.31*channel*exp(-pow(abs((arc+.056)*13.),2.));
   vec3 foldLight=vec3(.063,.036,.034)*smoothstep(.038,.22,cavity)*(.38+.62*top);
   // Meniscus along the lower rim. Keep the glint in reflected light
   // and break it into smaller beads as the film thins on the side.
   float meniscus=exp(-pow(abs((cavity-.252)*23.),2.))*front*
                  (1.-smoothstep(-.174,.002,distY))*(1.-smoothstep(.52,.82,b));
   float wetLine=meniscus*(.42+.58*patchiness);
   vec3 liquid=vec3(.812,.911,1.)*(.23*upper+.17*glancing+.37*lobe);
   // Keep broken highlights from the window on the individual wet
   // islands. A second, broader sheen survives at normal play scale.
   float lightPatch=smoothstep(.38,.92,patchiness+.216*arch*crisp);
   float varnish=(.27+.73*lightPatch)*(.38+.62*damp)*(.39+.61*hide);
   color+=vec3(.77,.876,.99)*varnish*(.115*lobe+.028*upper+.042*film)*bead*(1.-blend);
   color+=liquid*wetLine*(.64+.36*detail*pore);
   vec3 liningColor=vec3(.053,.026,.025)*(.54+.46*top)+.31*color+.13*liquid*glancing;
   color=mix(color,liningColor,.88*lining);
   vec3 depths=vec3(.021,.014,.017)+foldLight*(1.-.87*recess);
   color=mix(color,depths,clamp(max(duct,vent*(.39+.32*recess)),0.,1.));
   // The pebbled epidermis gives way to dry, pigmented skin and
   // scattered short hairs. Axes follow the cheek in local space.
   vec2 roots=vec2(94.*P.x-36.*P.y+44.*P.z,34.*P.y+19.*P.z);
   roots.x+=1.33*patchiness+.79*sin(roots.y*.66);
   float resolved=1.-smoothstep(.86,2.57,length(fwidth(roots)));
   float hairs=noise(roots)+.42*noise(roots*.49);
   float rootEnds=join*(1.-smoothstep(.04,.173,edgeGap+.164*(hairs-.72)*resolved));
   vec3 hairColor=id==1.?vec3(.688,.633,.547):id==3.?vec3(.616,.387,.216):
                  id==2.?vec3(.053,.057,.069):vec3(.169,.147,.135);
   float bristles=rootEnds*(.084+resolved*.74*smoothstep(.716,1.28,hairs));
   vec3 skin=hairColor*(.493+.42*top+.113*patchiness);
   color=mix(color,skin,bristles);
   color+=join*vec3(.022,.013,.008)*(.71+.67*patchiness);
   // Wet sheen along the curved lateral vent. The raised wing
   // occludes the upper bank while the lower fold catches the sky.
   float lipPos=slitY+.127+.051*(patchiness-.45);
   float alarMask=smoothstep(.512,.773,b)*(1.-smoothstep(.876,1.,b))*front;
   float gloss=exp(-pow(abs(lipPos)/(.03+aa),2.))*alarMask;
   color+=gloss*vec3(.147,.154,.162)*bead*(.19+.44*upper+.87*lobe);
   color*=1.-.34*alarMask*exp(-pow(abs(slitY+.013)/(.074+aa),2.));
 }else if(zone>=70&&zone<=73){
   float along=recipe.y;
   float fleck=noise(vec2(recipe.x*42.,along*66.));
   float wet=pow(max(0.,dot(N,normalize(V+vec3(-.41,.81,.54)))),43.);
   float open=smoothstep(.052,.926,gaze.y*3.24);
   float rear=smoothstep(-14.89,-8.,P.z);
   float skyLight=.163+.837*open;
   if(zone==73){
     float emerge=smoothstep(.116,.834,along)*skyLight*(1.-.49*rear);
     emerge*=.691+.266*top-.06*fleck;
     vec3 ivory=mix(vec3(.582,.411,.287),vec3(.939,.891,.803),smoothstep(.32,.946,along));
     color=mix(vec3(.102,.059,.061),ivory,emerge)*(.571+.219*top+.085*fleck);
     color+=vec3(.148,.146,.142)*wet*emerge;
   }else{
     float gum=zone==72?1.:0.;
     float cheek=zone==70?1.:0.;
     float lip=zone==71?1.:0.;
     float fold=noise(vec2(P.z*3.1+P.x,P.y*4.1+fleck*.173));
     float ridge=sin(P.z*5.74+1.2*fold);
     float pocket=exp(-pow(abs((P.y+5.17+.043*ridge)*2.18),2.));
     float falloff=skyLight*(1.-.733*rear);
     vec3 tissue=mix(vec3(.019,.009,.014),vec3(.077,.022,.037),falloff);
     tissue+=gum*falloff*vec3(.166,.057,.041)*(.64+.36*ridge);
     tissue+=cheek*pocket*vec3(.089,.025,.034)*falloff;
     float mucosa=smoothstep(1.41,3.11,abs(P.x));
     float lace=pow(abs(sin(6.2831853*recipe.x)),6.);
     float shadow=1.-.661*cheek*(1.-mucosa);
     // The cavity darkens below the gingival scallops. A muted bounce
     // near the jaw sits below the line of the teeth, deep under the lip.
     float wall=sin(6.2831853*recipe.x);
     float contour=exp(-27.*pow(abs(cos(6.2831853*recipe.x)+.36+.059*ridge),2.));
     float hollow=wall*wall*wall*wall;
     tissue*=shadow*(.718+.266*lace+.221*fold);
     tissue*=1.-cheek*(.24+.57*hollow);
     tissue+=cheek*falloff*(.35+.42*fold)*contour*vec3(.082,.013,.021);
     tissue+=cheek*falloff*vec3(.018,.006,.009)*mucosa*lace;
     color=mix(tissue,vec3(.108,.064,.064),lip*.884);
     color*=.599+.26*top+.161*fold+.125*fleck;
     color+=sky*(.237*wet+.061*line)*(.69+.47*fleck)*(.121+.83*falloff)*(1.-.73*cheek);
   }
 }else if(m==38.){
   color=albedo*(.68+.48*top+.26*max(0.,nl)*shade)*(.92+.12*grain)+.04*warm*line;
   if(zone==74){
     float lengthAt=length(P-vec3(recipe,(fract(lipDistance*.094+.7)-.5)*16.-14.));
     float reach=smoothstep(.025,1.184,lengthAt);
     float silver=.5+.5*sin(12.11*recipe.x+5.43*recipe.y);
     float glint=pow(max(0.,dot(N,H)),12.);
     color*=(.497+.503*reach)*(.768+.398*silver);
     color+=sky*reach*(.11*glint+.144*silver*line+.068*top);
   }
   if(zone!=74&&fract(pigment.a)>.29){
     float lower=smoothstep(4.74,6.24,-P.y);
     float lip=smoothstep(1.67,3.42,abs(P.x));
     float spec=pow(max(0.,dot(N,normalize(V+vec3(.47,.62,.79)))),29.);
     color=mix(vec3(.043,.019,.021),vec3(.138,.067,.075),.63*lower+.27*lip);
     color*=.71+.22*top+.13*grain;
     color+=sky*(.108*spec+.048*line)*lip;
   }
 }else{color=albedo;}
#else
 {
   if(zone==49)albedo=faceFur(foodId-63,P,albedo,growth);
   if(zone==61||zone==52||zone==53||zone==51||zone==60)
      albedo=coatSample(P,albedo,growth,zone);
   bool wool=m==35.||m==41.||m==42.||zone==51;
   bool skin=zone>=48;
   vec3 q=zone==61?vec3(P.x,P.y-20.,P.z)*.105:zone==48||zone==49||zone==53||zone==58||zone==60?P*.105:P;
   vec2 uv=vec2(q.x+.27*q.z,.52*q.z-q.y*.54+.18*q.x*q.x);
   if(zone==48){
     float side=smoothstep(.25,.76,abs(q.x))*.71;
     uv=mix(vec2(q.x*(.91+.19*q.y),q.y*.66+q.z*.34),
            vec2(q.y+.08*sin(q.z*3.),q.z*.72),side);
   }
   if(zone==53)uv=vec2(q.x+.38*q.y+.034*sin(q.z*4.),q.z);
   if(zone==61){
      // silkMantle. Never interpolate disjoint coordinates across a
      // rotating elbow. Keep the old shoulder frame continuous and
      // crossfade the filtered values from each local patch below.
      uv=sideChannels(P)*vec2(.129,.098);
      uv.x+=.058*P.x+.039*sin(.471*P.y+.78*P.x)+.051*sin(.87*P.z-.97*P.x);
   }
   if(zone==49)uv=vec2(q.x*(1.13-.45*q.y)+.28*q.z,q.z*.57-q.y*.64);
   if(zone==60)uv=vec2(.6*q.x-.68*q.z-.59*q.y,q.y-q.z*.52);
   if(zone==52){
     // Keep the clump grain vertical at both folded edges.
     uv=vec2(.615*P.x+.831*P.z+.077*sin(3.8*P.y+P.z*2.6),P.y*.946);
   }
   if(zone==50||zone==54||zone==55||!skin){
     float ang=atan(q.z,q.x+.00001);
     uv=vec2(ang*.72+.14*q.y,.77*q.y);
   }
   if(zone!=61)uv.x+=.09*sin(uv.y*5.+q.z)+.022*cos(q.x*7.+q.y*4.);
   float tuft=noise(uv*vec2(16.,8.));
   if(zone==49){
      // Grow the face hair outwards around the bridge, then back along the cheek.
      vec2 orbit=vec2(abs(q.x)-.455,q.y-.15);
      vec2 dir=normalize(vec2(abs(q.x)+.01,q.y+.16));
      vec2 whisk=vec2(atan(dir.y,dir.x)*.39+.12*q.z,length(vec2(q.x,q.y+.16))+.45*q.z);
      uv=mix(uv,whisk,1.-smoothstep(-.74,-.19,q.z));
      uv.x+=.057*exp(-dot(orbit,orbit)*12.);
   }
   if(wool)uv+=.038*vec2(sin(37.*uv.y+tuft*4.),cos(34.*uv.x+tuft*4.));
   vec2 combUV=vec2(uv.x+.052*tuft,uv.y);
   float fiber=noise(combUV*vec2(78.,9.)+vec2(.1,14.));
   float detail=1.-smoothstep(.015,.069,length(fwidth(combUV)));
   float strand=mix(.5,noise(combUV*vec2(118.,16.)),detail);
   float lock=noise(combUV*vec2(46.,11.));
   float flow=.94+.12*lock+.073*(tuft-.5);
   if(zone==60){
      float hinge=smoothstep(-8.,-4.,P.z);
      float breath=clamp(2.5*fract(pigment.a),0.,1.);
      float jawArc=exp(-.144*(P.z+13.72)*(P.z+13.72));
      float lipShadow=1.-smoothstep(4.64,6.43,-P.y+.22*hinge+.347*breath);
      float chinRoll=smoothstep(5.37,6.53,-P.y)*jawArc;
      albedo=mix(albedo,pigment.rgb*(.96+.188*strand),.24*chinRoll);
      albedo*=1.-.603*lipShadow;
      float hingeShadow=smoothstep(-13.,-7.21,P.z)*(1.-smoothstep(-7.,-3.,P.z));
      albedo*=1.-(.32-.12*breath)*hingeShadow;
      float border=5.083+.132*smoothstep(11.,14.,-P.z)-.205*smoothstep(-10.,-7.,P.z);
      border+=.056*sin(P.z*1.83+.144*P.x)-.076*breath;
      float lowerRim=(1.-smoothstep(border-.083,border+.433,-P.y+.114*(fiber-.5)))*smoothstep(6.3,9.4,-P.z);
      albedo=mix(albedo,vec3(.057,.038,.041),lowerRim*.91);
   }
   if(zone==49){
     float detailGrain=noise(vec2(P.x*13.41+P.z*6.73,P.y*9.4+P.z*4.53));
     flow*=.92+.16*detailGrain;
   }
   if(zone==49||zone==58||zone==48)
     albedo*=mix(1.,flow,.35+.65*detail);
   float curl=wool?noise(vec2(P.x*4.3+P.z*1.5,P.y*4.2+P.z*2.6)):0.;
   // Recover the fibre tangent from the root-to-tip gradient of each strip.
   vec3 X=dFdx(world),Y=dFdy(world);
   vec3 across=X*dFdy(recipe.x)-Y*dFdx(recipe.x);
   vec3 T=cross(cross(X,Y),across);
   T*=inversesqrt(max(dot(T,T),1.e-19));
   vec3 keyH=normalize(V+normalize(vec3(.64,.83,.76)));
   float first=dot(T,keyH)-.12;
   float second=dot(T,H)+.26;
   float lightHair=(.68*exp(-34.*first*first)+.32*exp(-18.*second*second));
#ifdef FIELD_COAT
   lightHair=mix(lightHair,.29,smoothstep(.33,.98,fwidth(recipe.x)));
#endif
   float sheen=pow(max(0.,dot(N,keyH)),21.);
   float sun=smoothstep(-.48,.96,nl);
   float shadow=.74+.26*shade;
   float tip=skin?growth:0.;
   float tint=skin?clamp(recipe.y,0.,1.)-.5:0.;
   float contrast=zone==49?.181:wool?.73:zone==48?.72:zone==61?.102:.647;
   float streak=.98+(zone==52?.37:1.)*contrast*(.16*(fiber-.5)+.31*(strand-.5)+.13*(tuft-.5));
   float blade=step(.00001,tip);
   float depthTint=mix(1.,mix(.73,zone==61?1.053:1.134,sqrt(tip)),blade);
   if(zone==61||zone==52||zone==53){
     float rootDark=(zone==61?.021:.129)+.108*float(wool);
     float wedge=smoothstep(.27,.743,lock+.19*(tuft-.5));
     depthTint*=1.+rootDark*(wedge-.5)+(zone==61?.058:.121)*(fiber-.5);
   }
   // Keep the variation of the undercoat visible in a close portrait.
   // The local frames of cheek and jaw point diagonally down and back.
   if(zone==49||zone==60){
     vec2 nap=vec2(P.z*.75+P.y*.69,P.z*.72-P.y*.74);
     vec2 mask=vec2(P.x-.11*P.z-.043*P.x*P.y,P.y+.38*P.z);
     float lateral=smoothstep(.27,.73,abs(restAxis.x));
     vec2 mat=vec2(9.7,1.86);
     float visible=1.-smoothstep(.63,1.36,length(fwidth(P))*.98);
     float a=noise(mask*mat+vec2(1.73*tuft,.46*lock));
     float b=noise(nap*mat+vec2(1.89*tuft,.42*lock));
     float glint=mix(a,b,lateral);
     float k=zone==60?.19:foodId==65?.093:foodId==63?.082:.042;
     streak*=1.+k*visible*(glint-.5);
   }
   vec3 colorway=albedo*(streak+.23*tint+.064*(grain-.5))*depthTint;
   // coatDaylight. A large patch of open sky is brightest opposite
   // the sun. Let the fill taper around the head instead of lighting
   // both cheeks from the camera. Keep the ground bounce muted.
   vec3 north=normalize(vec3(-.79,.71,.624));
   float key=smoothstep(-.41,.958,dot(N,north));
   float uplight=smoothstep(-.81,.93,N.y);
   float facing=smoothstep(-.66,.93,dot(N,normalize(vec3(.31,.46,.858))));
   vec3 vault=mix(vec3(.279,.242,.216),vec3(.469,.551,.678),uplight);
   vec3 softbox=vec3(.473,.467,.446)*key+vec3(.184,.151,.128)*facing;
   vec3 direct=vec3(.423,.344,.252)*sun*shade;
   color=colorway*(vault+softbox+direct)*(.87+.13*shadow);
   color+=sky*(.027*top+.039*sheen+.115*line)*(.54+.49*strand+.28*tip);
   color+=mix(sky,albedo,.42)*lightHair*blade*(.031+.061*tip)*(.34+.66*key);
   color+=warm*(.155*back+.13*sun*line)*(.7+.4*strand+.17*tip);
   if(zone==49){
     float lip=1.-smoothstep(-7.92,-4.77,P.y);
     color*=1.-.22*lip;
     // The medial furrow is already shaded in the coat. Keep the paired
     // pads warm in skylight instead of redrawing a vertical line.
     float frontPad=smoothstep(14.72,17.31,-P.z)*smoothstep(.68,2.38,-P.y);
     float pale=foodId==64?1.:foodId==66?.87:.12;
     float roundPad=exp(-.26*pow(abs(abs(P.x)-1.38),2.)-.345*pow(abs(P.y+3.68),2.));
     color+=frontPad*roundPad*pale*vec3(.128,.103,.078)*(.72+.47*strand);
     // Occlusion under the falling ear and beside the temple.
     float folded=foodId==63||foodId==66?1.:0.;
     float hollow=smoothstep(6.27,9.21,abs(P.x))*(1.-smoothstep(2.,6.08,abs(P.z+1.)));
     color*=1.-(foodId==66?.312:.48)*hollow*folded;
   }
   if(zone==61){
      float chest=smoothstep(1.,2.,-q.z);
      float underside=1.-smoothstep(10.,22.,P.y);
      float inside=1.-smoothstep(2.,6.,abs(P.x));
      float muscle=1.-.27*inside*underside;
      float throat=smoothstep(26.,32.,P.y)*chest;
      color*=muscle*(.78+.22*smoothstep(.8,7.,P.y))*(1.-.095*throat);
      float band=abs((P.y-28.71-.477*(P.z+14.68))*.833);
      float collar=(1.-smoothstep(1.1,3.1,band))*(1.-smoothstep(-9.,-5.,P.z));
      color*=1.-.28*collar*(1.-.71*tip);
      float bib=chest*smoothstep(14.,21.,P.y)*(1.-smoothstep(28.,34.,P.y));
      float plume=abs(P.x)+.34*(P.y-23.)+.16*P.z+.25*sin(.87*P.y+P.x);
      float pleats=noise(vec2(plume*1.28+.44*tuft,P.y*.29));
      float down=noise(vec2(plume*5.13+.57*pleats,P.y*.92))-.5;
      float shade=1.-smoothstep(.11,2.49,abs(P.x)+.72*pleats);
      color*=1.+bib*(.157*(pleats-.5)+.176*down*(1.-smoothstep(.19,.53,fwidth(plume)))-.138*shade*(1.-tip));
      color*=.89+.11*smoothstep(.0,.47,N.y+.28);
      color+=vec3(.017,.036,.042)*chest*smoothstep(.56,.88,albedo.r);
      if(foodId==68)color*=.45+.55*smoothstep(18.,24.,P.y);
      float toes=1.-smoothstep(1.45,2.8,P.y);
      float digits=abs(abs(P.x)-(P.z>0.?4.99:5.15));
      float groove=1.-smoothstep(.023,.176,min(abs(digits-1.116),digits));
      float toeFront=smoothstep(1.15,3.87,(P.z>0.?12.:-12.3)-P.z);
      color*=1.-toes*(.086+(.131+.327*toeFront)*groove);
#ifndef FIELD_COAT
      vec2 nap=vec2(P.x*14.+P.z*3.14+tuft,P.y*3.112+P.z*2.47);
      float nearFoot=(1.-smoothstep(4.,13.2,P.y))*(1.-smoothstep(.55,1.4,length(fwidth(nap))));
      color*=1.+nearFoot*.218*(noise(nap)-.5);
#endif
      color+=vec3(.021,.017,.01)*toes*toeFront*(1.-groove);
      color*=.75+.25*smoothstep(.05,.51,P.y);
      color+=sky*(.013+.044*(1.-smoothstep(.14,.42,albedo.r)))*sheen;
      // The sky silhouettes the short black coat around the far shoulder.
      float jet=1.-smoothstep(.12,.23,albedo.r);
      float edgeGlow=smoothstep(.08,.71,dot(N,normalize(vec3(.68,.41,-.54))));
      color+=sky*jet*(.074*line+.014*top)*edgeGlow*(.8+.42*fiber);
   }
   if(zone==52){
     float veil=smoothstep(-.43,.93,P.y)*(1.-smoothstep(.316,1.211,P.x));
     float downlight=.068*line+.049*max(0.,dot(N,normalize(vec3(-.84,.3,.67))));
     vec2 wisps=vec2(P.z-.151*P.y+.049*tuft+.13*P.x,P.y);
     vec2 traces=wisps*vec2(57.,wool?26.:9.);
     float breakup=(noise(traces)-.5)*(1.-smoothstep(.71,2.1,length(fwidth(traces))));
     float locks=noise(wisps*vec2(12.,wool?11.:3.4));
     float fold=smoothstep(.56,.85,P.y)*(1.-smoothstep(.86,1.03,P.y));
     color*=1.-.276*veil-(.109+.13*veil)*fold*(1.-tip)+.211*breakup+.149*(locks-.5);
     color+=albedo*downlight*(.71+.29*tip);
     if(!wool){
       float turn=P.z+.541-.131*P.y;
       float foldLine=exp(-18.*turn*turn-1.57*(P.y-.118)*(P.y-.118));
       color*=1.-.151*foldLine+.086*tip+.088*locks;
       color+=albedo*(.044+.077*tip)*(1.-smoothstep(-.82,.43,P.y));
     }
   }
   if(zone==48)color*=.75+.25*smoothstep(-7.,.1,P.y);
   if(zone==55||zone==54)color*=(.88+.12*smoothstep(.0,.32,P.y));
   if(zone==49||zone==48||zone==58){
     float silk=pow(max(0.,dot(N,normalize(V+vec3(.62,.87,.13)))),17.);
     color+=sky*silk*(.013+.071*(1.-smoothstep(.14,.42,albedo.r)))*(.51+.56*strand);
   }
   if(zone==49){
     float front=1.-smoothstep(-6.,-1.,P.z);
     float rimLight=max(0.,dot(N,normalize(vec3(-.56,.57,.56))));
     color=mix(color,albedo*(.83+.17*key+.098*top)*(.614+.416*streak)+sky*line*.079+warm*.033*rimLight,.67*front);
     color*=1.-.16*smoothstep(3.45,6.78,-P.y);
     float throat=smoothstep(-7.,-1.8,P.z)*smoothstep(1.86,6.97,-P.y)*(1.-smoothstep(3.,7.,P.z));
     color*=1.-throat*(.13+.15*(1.-tip));
     // Soft shadow where the upper flews turn in under the whisker pad.
     float jowl=P.y+5.87+(foodId==66?.62:foodId==65?-.46:.0)-.133*(P.z+11.);
     float fold=exp(-pow(abs(jowl*1.34),2.))*(1.-smoothstep(-9.,-6.,P.z));
     color*=1.-.347*fold*(.9+.2*strand);
     if(P.z< -13.2){
       float mask=exp(-pow(abs((P.y+5.76)*.91),2.));
       color*=1.-.16*mask*exp(-abs(P.x)*.51);
     }
     // buccalFold: interpolate the seam on the cheek and guard hairs.
     // Distance filtering makes it recede smoothly at crowd scale.
     float span=smoothstep(-17.49,-16.88,P.z)*(1.-smoothstep(-11.97,-9.52,P.z));
     float lipDist=lipDistance-.147*smoothstep(.21,2.18,abs(P.x))+.052*(fiber-.5);
     // Slightly uneven edge where short whisker-pad hairs overlap the lip.
     lipDist+=.047*sin(.97*P.z+.21*P.x)*smoothstep(1.77,3.7,abs(P.x));
     float blur=clamp(fwidth(lipDistance)*.6,.045,.37);
     float sidePad=smoothstep(1.18,3.44,abs(P.x));
     float radius=(foodId==66?.128:foodId==64?.123:.103)*(.85+.42*sidePad);
     radius*=.97+.13*lock-.23*smoothstep(-12.46,-9.21,P.z);
     float margin=(1.-smoothstep(radius-blur,radius+blur,abs(lipDist)))*span;
     float crease=exp(-lipDist*lipDist*6.7)*span;
     color*=1.-.387*crease;
     // A soft contact occlusion, widening toward the corner of the lip.
     float flews=smoothstep(-16.85,-14.61,P.z)*(1.-smoothstep(-10.1,-8.46,P.z));
     float corner=smoothstep(2.414,4.19,abs(P.x))*(1.-smoothstep(-9.,-6.8,P.z));
     float sulcus=exp(-pow(abs((P.y+4.83+.17*(P.z+10.14))*1.56),2.));
     color*=1.-.178*corner*sulcus*flews;
     float gumLine=exp(-pow(abs((lipDist-.031)*2.96),2.));
     float strandEdge=1.-smoothstep(.057,.19,length(fwidth(P)));
     color+=strandEdge*gumLine*(.044+.052*tip)*vec3(.73,.616,.532)*strand;
     vec3 lining=vec3(.072,.054,.058)*(.73+.41*grain+.19*top)+sky*.044*max(0.,-lipDist)*3.;
     float edgeTuft=smoothstep(.016,.47,tip);
     float wisp=(fiber-.5)*.51+(strand-.5)*.73+.31*tint;
     float lay=smoothstep(-17.,-15.9,P.z)*(1.-smoothstep(-9.,-6.4,P.z));
     float feather=.74+.26*smoothstep(.33,.81,strand);
     color=mix(color,lining,margin*feather*(1.-.91*edgeTuft));
     // Catch individual shafts over the dark lip and brow. Fine hairs
     // reflect the sky even on the shortest, nearly black coat.
     float fine=1.-smoothstep(.074,.28,length(fwidth(P)));
     float guard=lay*.71+.286;
     color*=1.+guard*(edgeTuft*(.128+.42*wisp)+.17*fine*wisp);
     float cool=foodId==65?.069:foodId==63?.076:.103;
     color+=edgeTuft*guard*(.29+.71*lightHair)*cool*sky*(.7+.55*strand);
     color*=1.-.16*lay*exp(-pow(abs((lipDist-.237)*3.7),2.))*(1.-edgeTuft);
     float groove=(1.-smoothstep(-16.63,-16.04,P.z))*smoothstep(3.46,4.05,-P.y);
     color*=1.-.088*groove*(1.-smoothstep(.014,.154,abs(P.x)));
   }
   if(zone==49||zone==61||zone==52||zone==53||zone==60){
     // A broad warm key above the left cheek, cool fill in the shade.
     // Recover shallow relief from the filtered coat. Reject isolated strips
     // at screen edges, where neighbouring fragments can be unrelated.
     float value=dot(albedo,vec3(.25,.61,.14));
     if(zone==61){
       // A second population of tapered guard hair, in the same frame
       // as the skin. Filter the two frequencies independently at distance.
       vec2 F=uv*vec2(75.,8.);
       float fine=noise(F+vec2(.77*lock,.39*tuft));
       float coarse=noise(F*vec2(.477,.723)+vec2(.21*tuft,.44*lock));
       float fade=1.-smoothstep(.42,1.47,length(fwidth(F)));
       float halfFade=1.-smoothstep(.57,2.72,length(fwidth(F)));
       float band=(fine-.5)*fade+.58*(coarse-.5)*halfFade;
       // Curl the short down around the stifle and flatten it at the
       // carpus. Longer locks separate along the posterior feathering.
       vec2 shank=pasternArc(P);
       float boot=shinWeight(P);
       vec2 shin=shank*vec2(6.42,1.24);
       float fibre=noise(shin+vec2(.77*noise(shank*vec2(1.3,.57)),.197*tuft))-.5;
       float clear=1.-smoothstep(.63,1.69,length(fwidth(shin)));
       float shinLock=noise(shank*vec2(1.86,.397)+vec2(.087*P.y,.73*tuft))-.5;
       float reveal=1.-smoothstep(.78,2.62,length(fwidth(shin)));
       band=mix(band,fibre*clear+.526*shinLock*reveal,boot);
       float taper=wool?.057:.163;
       float shinFibre=fibreLight(shank,6.19,.676);
       float strandFront=fibreLight(vec2(P.x+.123*P.y+.36*sin(P.x*.48+P.y*.77+.121*P.z),-P.y+.229*P.z),4.52,.572);
       float tuftLight=mix(strandFront*smoothstep(11.,18.,-P.z),shinFibre,boot);

       // Break broad fibres into down, directional locks and silky tips.
       // Use object coordinates for a stable pattern on moving legs.
       float jet=1.-smoothstep(.107,.199,pigment.r);
       float guardMask=smoothstep(3.28,10.6,P.y);
       vec3 shaft=guardFlow(P,restAxis,N,X,Y);
       float response=clamp(dot(shaft,shaft),0.,1.);
       float lobe=dot(shaft,keyH)-.115;
       float shine=exp(-32.*lobe*lobe)*response;
       float haze=dot(shaft,H)+.184;
       float bloom=exp(-12.*haze*haze)*response;
       vec2 layer=uv*vec2(12.37,3.54);
       float clump=noise(layer+vec2(.38*tuft+.36*coarse,.21*lock));
       float split=noise(layer*vec2(3.87,1.47)+vec2(1.1*clump+.317*fiber,.51*tuft));
       float comb=(clump-.5)+.49*(split-.5)*halfFade;
       color*=1.+(.35+.18*jet)*guardMask*tuftLight;
       float lapel=smoothstep(11.,19.,-P.z)*smoothstep(16.,21.,P.y);
       vec2 ruff=vec2(P.x+.102*P.z-.067*P.y+.397*sin(.46*P.y+.72*P.x),-P.y+.181*P.z);
       float fringe=noise(ruff*vec2(1.19,.316)+vec2(.331*tuft,.174*split))-.5;
       comb=mix(comb,fringe,lapel);
       comb=mix(comb,shinLock*.686*reveal+.319*fibre*clear,boot);
       float ruffle=guardMask*(wool?.35:1.);
       color*=1.+ruffle*((.118+.119*jet)*comb-.026*(1.-blade)+.023*blade);
       float keySide=smoothstep(-.47,.83,dot(N,normalize(vec3(.64,.83,.76))));
       float glint=shine*(.24+.76*keySide)+.446*bloom*(.4+.6*top);
       float soft=guardMask*(.042+.05*jet+.036*tip)*(wool?.49:1.);
       color+=mix(vec3(1.,.944,.851),sky,.54+.31*jet)*glint*soft*(.81+.54*comb+.34*band);
       value+=.066*ruffle*comb;
       float chest=smoothstep(10.,17.,-P.z)*smoothstep(.27,.84,abs(restAxis.z));
       float hip=smoothstep(.43,.79,abs(restAxis.z))*smoothstep(9.,14.,P.z);
       vec2 lap=vec2(P.x+.157*P.z+.062*P.y+.123*tuft,-P.y+.15*P.z+.177*lock);
       vec2 ply=lap*vec2(4.6,.49);
       float down=noise(ply);
       float clarity=1.-smoothstep(.29,1.438,length(fwidth(ply)));
       color*=1.+(chest+hip)*(1.-boot)*(.068+.093*jet)*clarity*(down-.5);
       if(wool)color+=sky*(.012+.028*bloom+.011*shine)*(.27+.67*tip+.43*split);
       value+=.042*band;
       color*=1.+taper*band;
       // On dark hair, reflect skylight along the shaft. Protect the
       // black pigment in the shade, including Roni's chest.
       float satin=1.-smoothstep(.092,.164,value);
       float sideLight=pow(max(0.,dot(N,normalize(vec3(-.89,.6,.61)))),5.);
       float flare=satin*(.012+.046*sideLight+.024*line);
       color+=vec3(.77,.852,.98)*flare*(.69+.65*coarse+.477*band);
       // Dense black fur absorbs most of the broad sky reflection.
       // Keep the rim, especially at the back edge of the upper leg.
       float coatGlow=dot(color,vec3(.258,.643,.099));
       color*=1.-jet*(.112+.193*smoothstep(.082,.263,coatGlow))*(1.-.68*line);
       // Short, glossy black hair catches the broad sky on its upper
       // surface. Keep the volume readable beneath the red neckerchief.
       float edgeLift=jet*lapel*(.004+.018*shine+.008*bloom)*(.72+.45*tip+.38*fringe);
       color+=sky*edgeLift;
       float nape=smoothstep(23.,33.,P.y)*smoothstep(6.,14.,-P.z);
       color*=1.-.106*(1.-tip)*nape;
       if(wool){
         float shade=.5+.5*sin(dot(P,vec3(.87,1.63,1.37))+3.52*tuft);
         color*=.93+.142*shade+.024*tip;
       }
     }
     vec2 slope=vec2(dFdx(value),dFdy(value));
     vec3 tx=X*inversesqrt(max(1.e-12,dot(X,X)));
     vec3 ty=Y*inversesqrt(max(1.e-12,dot(Y,Y)));
     float lift=1.-smoothstep(.033,.19,length(fwidth(q)));
     vec3 relief=clamp(slope.x*tx+slope.y*ty,vec3(-.092),vec3(.092));
     // The close-lying coat casts shallower relief across the muzzle
     // than over the shoulder. Avoid a dark, pebbled sheen on pale hair.
     float shortCoat=zone==49?smoothstep(7.9,11.38,-P.z)*smoothstep(-3.4,-.29,P.y):0.;
     vec3 pile=normalize(N-relief*(1.64-.94*tip)*lift*(1.-.62*shortCoat));
     vec3 window=normalize(vec3(-.87,.94,.69));
     float bounce=smoothstep(-.58,.84,dot(pile,window));
     float light=smoothstep(.27,1.,dot(pile,window));
     float dark=1.-smoothstep(.1,.33,value);
     float wrap=shortCoat*(foodId==64?.36:foodId==66?.246:.136);
     float diffuseWrap=mix(bounce,.59,wrap);
     color*=mix(vec3(.81,.863,.927),vec3(1.033,1.015,.988),diffuseWrap);
     // Local fibre direction breaks the broad highlight and separates
     // the lit edges from the bulk of the dark undercoat.
     float grazingKey=1.-clamp(dot(pile,V),0.,1.);
     float scatterSky=pow(grazingKey,2.1)*smoothstep(-.16,.81,dot(pile,north));
     color+=vec3(.677,.801,.944)*scatterSky*(.034+.089*dark+.071*tip);
     color+=sky*dark*.027*uplight*key*(.39+.61*strand);
     color+=vec3(.076,.079,.082)*light*(.374+.69*dark)*(.54+.56*strand+.14*tip);
     vec3 kicker=normalize(vec3(.88,.58,-.76));
     float fray=smoothstep(.12,.91,dot(pile,kicker));
     // Individual fibres transmit the warm backlight. The compact
     // undercoat has lower transmission than the airy tips.
     float angle=clamp(dot(pile,normalize(vec3(-.872,.557,-.417))),0.,1.);
     float grazing=pow(angle,3.6)*(.38+.86*line);
     float split=.68+.58*lock+.36*(strand-.5);
     float halo=fray*(.029+.067*line+.064*tip)+grazing*(.386+.294*tip);
     // Pigmented coats transmit less warm backlight than white guard hairs.
     if(zone==61){
       float jet=1.-smoothstep(.107,.199,pigment.r);
       float transmission=wool?.668:mix(1.,.174,jet);
       // A shaft lying on the coat receives less transmitted light than
       // one outlined against the sky. Blend toward the same underlying tint.
       float onCoat=smoothstep(.17,.71,nv);
       transmission*=1.-.434*onCoat*blade;
       color*=1.-.119*onCoat*blade*(1.-jet);
       color+=sky*jet*smoothstep(6.,17.,P.y)*(.013+.023*tip)*(.611+.69*strand);
       color+=vec3(1.,.79,.547)*halo*split*transmission;
       float brook=shinWeight(P)*(1.-smoothstep(16.,21.,P.y));
       float ventral=1.-smoothstep(-.662,.21,N.y);
       color+=albedo*vec3(.082,.064,.045)*ventral*(1.-.67*jet);
       color+=albedo*.038*brook;
       float luma=dot(color,vec3(.268,.604,.128));
       color=mix(color,vec3(.931,.96,1.047)*luma,.71*jet);
     }else color+=vec3(1.,.817,.598)*halo*split*(1.-.47*dark);
   }
   if(zone==49){
     // Directional nap on the forehead turns around each orbit and
     // flows out over the masseter. Keep the pattern in bind space.
     bool jindo=foodId==64,jet=foodId==65,pup=foodId==66,curly=foodId==63;
     vec2 centre=jindo?vec2(3.87,1.61):jet?vec2(4.79,1.18):pup?vec2(4.267,1.46):vec2(4.07,1.54);
     vec2 v=vec2(abs(P.x),P.y)-centre;
     float side=sign(P.x),front=smoothstep(3.9,8.4,-P.z);
     float upper=smoothstep(-.59,1.83,v.y);
     float temple=smoothstep(.18,2.86,v.x);
     float guard=smoothstep(-4.81,-1.54,P.y);
     float plane=front*guard;
     float crown=smoothstep(2.41,5.92,P.y)*(1.-smoothstep(7.48,10.6,P.y));
     float cheek=exp(-.155*pow(abs(v.y+2.13+.29*v.x),2.)-.103*pow(abs(v.x-.9),2.));
     float bridge=exp(-.36*P.x*P.x-.212*pow(abs(P.y-3.06),2.));
     float brow=exp(-.213*v.x*v.x-.68*pow(abs(v.y-1.496+.147*v.x+.19*v.x*v.x),2.));
     float medial=exp(-.49*pow(abs(v.x+1.19),2.)-.72*pow(abs(v.y+.56+.19*v.x),2.));
     // Use separate continuous charts for the arch and zygomatic fan.
     float course=v.y+.183*v.x+.147*v.x*v.x+.154*(P.z+8.);
     float fan=P.y+.169*abs(P.x)+.274*(P.z+10.)+.029*v.x*v.x+.11*sin(.928*P.z+v.y);
     vec2 above=vec2(P.x+.17*P.z,(course+.106*sin(3.28*v.x+side))*1.09);
     vec2 below=vec2(abs(P.x)+.328*P.z-.117*P.y,fan+.176*sin(.631*P.z+1.193*v.x)+.1*side);
     vec2 A=above*vec2(1.68,7.12),B=below*vec2(2.75,9.98);
     float breakA=noise(A*vec2(.74,.47)),breakB=noise(B*vec2(.79,.57));
     A.y+=1.52*breakA;B.y+=1.46*breakB;
     float crispA=1.-smoothstep(.42,1.57,length(fwidth(A)));
     float crispB=1.-smoothstep(.42,1.57,length(fwidth(B)));
     float wave=mix((noise(B)-.5)*crispB,(noise(A)-.5)*crispA,upper);
     float undertone=mix(breakB,breakA,upper)-.5;
     float comb=wave+.417*undertone;
     float apron=smoothstep(5.08,8.01,-P.z)*(1.-smoothstep(14.,17.7,-P.z));
     float nap=apron*(.641*guard+.359)*(1.-.71*bridge)*(1.-.68*crown);
     float luster=clamp(.84+.68*comb+.21*tip,0.,1.47);
     color*=1.+nap*comb*(curly?.176:jet?.387:.29);
     if(pup){
       // Shorter pale down emerges on the sides of the puppy's muzzle.
       float cream=clamp((.24*cheek+.351*brow+.15*bridge)*luster*plane,0.,.68);
       color+=cream*vec3(.303,.344,.331)*(.611+.421*key+.092*tip+.097*comb);
       color*=mix(vec3(1.),vec3(1.025,.921,.829),.73*crown+.117*temple);
     }else if(jindo){
       color*=mix(vec3(1.),vec3(1.027,.982,.924),.77*brow+.43*temple);
     }else if(curly){
       color+=vec3(.103,.087,.076)*(.461*brow+.723*cheek)*luster*plane;
     }
     color*=1.-plane*(.083*medial+.064*temple*(1.-upper));
     // Let layers of short pigmented hairs trace the outer brow and
     // tear duct. The spaces between tufts open toward the ear base.
     float ex=abs(P.x)-centre.x;
     float archway=v.y+.12*ex+.198*ex*ex;
     float valley=exp(-.512*(ex+1.07)*(ex+1.07)-.534*(v.y+.53)*(v.y+.53));
     float saddle=exp(-.177*ex*ex-.771*(archway-1.09)*(archway-1.09));
     float upperRim=exp(-.31*ex*ex-1.94*(archway-.64)*(archway-.64));
     float templeFan=smoothstep(1.5,3.12,abs(P.x))*(1.-smoothstep(7.1,9.37,abs(P.x)));
     float archBlend=smoothstep(-.54,.6,v.y);
     float fringe= exp(-.24*ex*ex-.34*(v.y-.12)*(v.y-.12));
     float ripple=.037*(breakA-.5)+.048*(breakB-.5);
     float part=abs(P.x)-.091*P.y+.13*sin(P.z+.71*P.y);
     float arc=mix(v.y-.19*ex-.034*ex*ex+.146*(P.z+8.),v.y+.12*ex+.085*ex*ex,archBlend);
     vec2 path=vec2(arc+ripple+.083*sin(ex*1.73+side),part+.33*P.z+.143*v.y);
     vec2 browLine=vec2(part/(1.+.036*(P.y+3.))+.63*ripple,P.y+.37*P.z);
     vec2 nasalLine=muzzleGrain(P,foodId-63);
     float orbitLash=fibreLight(path,8.22,1.19);
     float parted=fibreLight(browLine,8.97,1.08);
     float silkNose=fibreLight(nasalLine,11.26,1.91);
     float nasalMask=smoothstep(9.14,11.76,-P.z);
     float hairs=mix(mix(parted,orbitLash,templeFan),silkNose,nasalMask);
     float mantle=front*smoothstep(-4.92,-1.39,P.y)*(1.-smoothstep(6.39,9.91,P.y));
     // Dye and occlusion sit within the orbital cup. In profile the
     // far side of the muzzle shares X/Y but lies well outside that cup.
     float socketPlane=1.-smoothstep(9.31,12.12,-P.z);
     float fade=mantle*(1.-.89*tip)*socketPlane;
     float knit=clamp(.85+.517*comb+.627*hairs,.39,1.39);
     float recess=(.221*upperRim+.083*saddle+.086*valley)*knit;
     float crescent=exp(-.32*ex*ex-1.528*(v.y+1.19-.192*ex)*(v.y+1.19-.192*ex));
     // The cool lower lid turns into a warmer streak at the inner corner.
     vec3 tear=jindo?vec3(.087,.152,.202):pup?vec3(.117,.192,.217):vec3(.141,.169,.18);
     color*=1.-fade*(recess+tear*valley+.076*crescent);
     color*=1.+mantle*hairs*(curly?.389:jet?.534:.319);
     vec3 cheekFill=jindo?vec3(.934,.886,.849):pup?vec3(.962,.802,.594):vec3(.265,.233,.222);
     float downBand=cheek*(.717+.33*knit)*(1.-.72*fringe);
     if(!jet)color=mix(color,cheekFill*(.69+.336*key+.095*strand+.32*hairs),fade*downBand*(pup?.45:.21));
     if(pup){
       float warmth=clamp(.64*temple+.31*saddle+.322*crown+.233*fringe,0.,1.);
       color*=1.-fade*vec3(.053,.143,.207)*warmth*knit;
     }
     // A large, soft daylight source also reflects in the cornea. Separate
     // broad form from the highlights carried by individual hair tips.
     vec3 windowDir=normalize(vec3(-.628,.697,.722));
     float keySide=smoothstep(-.62,.813,dot(N,windowDir));
     float scatter=pow(max(0.,dot(N,normalize(windowDir+V))),10.);
     float falloff=smoothstep(-8.,-3.2,P.y)*(1.-smoothstep(-4.,1.5,P.z));
     vec3 fill=mix(vec3(.778,.816,.901),vec3(1.066,1.046,1.012),keySide);
     color*=mix(vec3(1.),fill,falloff);
     // Fur follows the bridge up to the stop. Diffuse skylight grazes
     // the crest and falls away across the lateral nasal walls.
     float saddleWidth=pup?2.84:jindo?2.57:jet?1.79:2.22;
     float sideDist=abs(P.x)/saddleWidth;
     float nasal=smoothstep(8.98,12.6,-P.z)*(1.-smoothstep(16.52,18.8,-P.z))*smoothstep(-.43,2.21,P.y);
     float crest=exp(-1.74*sideDist*sideDist);
     float lateral=exp(-6.8*(sideDist-.934)*(sideDist-.934));
     color*=1.+nasal*(.113*crest*keySide-.186*lateral)*luster;
     color+=sky*nasal*crest*(.018+.056*scatter)*(.6+.4*keySide)*luster;
     // The strand highlight follows the slope of the coat. Transform
     // the rest-space direction with the surface differential, keeping
     // the light attached during a blink or a change of head angle.
     vec3 dx=dFdx(P),dy=dFdy(P),planeN=cross(dx,dy);
     vec3 hairFlow=vec3(.121*P.x,.206-.203*abs(P.x),1.);
     vec3 along=X*dot(cross(hairFlow,dy),planeN)+Y*dot(cross(dx,hairFlow),planeN);
     along-=N*dot(along,N);
     along*=inversesqrt(max(1.e-22,dot(along,along)));
     float tilt=dot(along,normalize(windowDir+V))+.084;
     float shine=exp(-14.7*tilt*tilt)*(.43+.31*keySide+.26*tip);
     color+=sky*nasal*shine*(jet?.033:curly?.038:.022)*(.81+.38*comb);
     // The pale undercoat diffuses light across several neighbouring
     // shafts. Keep the fine guard hairs above the softer base.
     if(jindo||pup){
       float silk=nasal*(1.-smoothstep(1.51,2.49,sideDist))*(1.-.42*lateral);
       vec3 down=jindo?vec3(.957,.929,.903):vec3(.959,.739,.519);
       float diffuse=.784+.114*keySide+.071*upper+.041*tip;
       float tuftSoft=.98+.086*(strand-.5)+.138*comb;
       color=mix(color,down*diffuse*tuftSoft,silk*(jindo?.493:.37)*(1.-.69*tip));
     }
     // Dark short hairs at the muzzle give way to pale whisker pads.
     // Follow the fan of follicles as it turns back along the cheek.
     float breadth=pup?3.73:jindo?3.06:jet?2.31:2.88;
     float flank=abs(P.x)/breadth;
     float seamLine=P.y+.54+.25*flank+.17*(P.z+15.)+.253*comb;
     float rootWear=smoothstep(11.3,17.61,-P.z)*(1.-smoothstep(.24,2.63,P.y));
     float rise=exp(-.31*seamLine*seamLine-.917*flank*flank);
     float pale=exp(-.154*pow(abs(P.y+3.52),2.)-2.87*(flank-.978)*(flank-.978));
     float shading=clamp(.916+.391*comb+.276*(strand-.5),.34,1.22)*(1.-.67*tip);
     float skinTint=rise*rootWear*shading;
     color*=1.-(pup?vec3(.512,.583,.631):jindo?vec3(.331,.29,.261):vec3(.236))*skinTint;
     float folds=smoothstep(8.,12.73,-P.z)*(1.-smoothstep(16.6,18.09,-P.z));
     vec3 ivory=pup?vec3(.998,.893,.727):jindo?vec3(.968,.947,.928):vec3(.313,.289,.268);
     float milk=pale*folds*(.33+.67*shading);
     color=mix(color,ivory*(.646+.25*keySide+.248*comb+.088*tip),milk*(pup?.53:jindo?.25:curly?.15:.0));
     // A change in hair direction catches the backlight at the jaw.
     float jawTurn=smoothstep(1.,1.47,flank)*(1.-smoothstep(1.62,2.21,flank));
     float sweep=folds*jawTurn*exp(-.174*pow(abs(P.y+2.4+.185*(P.z+11.)),2.));
     color*=1.-sweep*(.11-.148*comb)*(.83+.17*tip);
     color+=sweep*sky*shine*(.082+.062*tip);
     // Directional shafts on the pad follow the lip back towards
     // the corner. Pigment shows between foreshortened clusters.
     float lipArc=abs(P.x)+.074*(P.z+14.);
     float lengthwise=P.z+.79*lipArc+.41*flank;
     float lower=P.y+.063*lipArc*lipArc-.247*lengthwise+.055*P.x;
     vec2 padHair=vec2(lengthwise+.56*P.y,lower+.174*comb+.079*strand);
     float shortHair=fibreLight(padHair.yx,12.44,1.73);
     float plush=smoothstep(8.9,13.14,-P.z)*smoothstep(.37,2.13,-P.y);
     float tuftVeil=plush*(1.-smoothstep(5.21,7.26,-P.y));
     color*=1.+tuftVeil*(.267*(shortHair-.5)+.093*comb);
     // Dark skin at the turn under the lip, with a broken edge where
     // individual strands catch the light. Leave the exposed hairs.
     float edge=lipDistance-.17*smoothstep(.22,2.68,abs(P.x))+.063*comb;
     float turn=smoothstep(-17.31,-16.76,P.z)*(1.-smoothstep(-12.69,-9.89,P.z));
     float radiusLip=clamp(fwidth(lipDistance)*.41,.033,.47);
     float pigmentEdge=1.-smoothstep(.168-radiusLip,.216+radiusLip,abs(edge-.086));
     float loss=turn*pigmentEdge*(1.-.72*tip);
     color=mix(color,vec3(.081,.056,.053)*(.67+.51*shortHair+.086*keySide),.488*loss);
     // Scatter light through the undercoat above the inner canthus.
     // The lid stays dark even in direct sunlight.
     float fleckMask=exp(-.45*(v.x+1.32)*(v.x+1.32)-.372*(v.y-1.62)*(v.y-1.62));
     float cushion=front*fleckMask*smoothstep(.65,1.37,v.y);
     vec3 diffuse=albedo*(.868+.103*upper+.067*tip)*(.96+.08*strand)+sky*.028;
     color=mix(color,diffuse,cushion*(jet?.24:curly?.38:.727));
     // Bounce from the muzzle softens the shadow of the medial brow.
     float eyeFold=exp(-.414*v.x*v.x-.673*(v.y-1.22)*(v.y-1.22));
     float bounce=eyeFold*front*(.83+.28*tip+.33*comb);
     color+=bounce*(jindo?vec3(.139,.113,.087):pup?vec3(.091,.057,.036):sky*.037);
     color+=sky*falloff*luster*(.18+.82*keySide)*(scatter*(jet?.091:curly?.057:.027)+(.022+.026*tip)*brow+.015*cheek);
   }
   if(zone==60){
     // Warm bounce under the muzzle, increasing where the cheek lifts.
     float gape=clamp(2.5*fract(pigment.a),0.,1.);
     float reflectance=smoothstep(.116,.751,pigment.r);
     float brush=smoothstep(5.38,6.68,-P.y)*smoothstep(6.3,11.72,-P.z);
     float tuftLight=brush*(.68+.43*strand+.47*tip);
     color+=tuftLight*(.08+.042*gape)*mix(vec3(.059,.064,.078),albedo,reflectance);
   }
   if(zone==49){
     if(foodId==65){
       float lum=dot(color,vec3(.282,.601,.117));
       color=mix(color,vec3(.931,.969,1.)*lum,.74);
     }
     // Hair lies in asymmetric patches. The hue shifts between short
     // sun-bleached tips and shaded roots, anchored to the moving cheek.
     vec2 lay=vec2(.317*P.x+.129*P.y,.271*P.z+.113*P.y);
     float layTone=noise(lay+vec2(.73*tuft,.21*lock))-.5;
     float fineTone=noise(lay*3.14+vec2(.76*layTone,.32*strand))-.5;
     float templeCoat=smoothstep(1.42,5.56,abs(P.x)+.3*abs(P.y));
     float cheeks=(.137*layTone+.087*fineTone)*templeCoat;
     color*=1.+vec3(.93,1.13,1.38)*cheeks;
     if(foodId==66){
       float jaw=smoothstep(.48,3.95,-P.y);
       float milk=smoothstep(10.13,16.76,-P.z)*(.177+.167*jaw);
       color+=vec3(.021,.073,.104)*milk*(1.+.38*layTone);
     }
     float temple=smoothstep(4.72,8.94,abs(P.x))*(1.-smoothstep(-6.7,-.8,-P.z));
     float socket=1.-smoothstep(.6,2.97,abs(P.y-4.8));
     if(foodId==64||foodId==65)color*=1.-.18*temple*socket;
     float intoNeck=smoothstep(2.24,7.74,-P.y)*smoothstep(-9.5,-3.,P.z);
     color*=1.-.17*intoNeck;
   }
   if(zone==61){
     // Four digital pads and the lobed palm follow the underside as
     // the paw turns. Rest coordinates keep the grain on the skin.
     if(P.y<.89){
       float across=abs(abs(P.x)-(P.z>0.?4.99:5.15));
       float forward=(P.z>0.?12.:-12.3)-P.z;
       float inner=length((vec2(across,forward)-vec2(.558,3.05))*vec2(2.06,1.31));
       float outer=length((vec2(across,forward)-vec2(1.612,2.28))*vec2(2.09,1.42));
       float palm=length(vec2(across*.764,(forward-.52+.26*across)*.875));
       float lobe=length(vec2((across-.83)*1.64,(forward-.09)*1.63));
       float edge=min(min(inner,outer),min(palm,lobe));
       float skin=(1.-smoothstep(.84,1.09,edge))*(1.-smoothstep(.29,.69,P.y));
       float cells=noise(P.xz*27.4+P.y*9.);
       vec3 padTone=albedo.r<.29?vec3(.076,.066,.064):vec3(.213,.158,.141);
       color=mix(color,padTone*(.68+.43*cells+.09*top)*(1.-.32*smoothstep(.45,1.,edge)),skin);
     }
     // Cast contact detail from the gold bow and individual jade beads.
     float band=P.y-28.71-.477*(P.z+14.68);
     if(m==41.||m==42.){
       float a=atan(P.x,P.z+14.68+.001);
       float h=band+1.2*(.31-.391*cos(a)-.058*sin(3.*a));
       float phase=(a-.032*sin(2.*a))*4.4563384;
       float bead=fract(.5+phase)-.5;
       color*=1.-.52*exp(-3.9*bead*bead-1.41*h*h);
     }else if(albedo.r>.39&&albedo.b<.69){
       float tie=exp(-pow(abs((band+1.76)*.57),2.))*(1.-smoothstep(2.8,6.13,abs(P.x)));
       color*=1.-.42*tie*smoothstep(17.,21.,-P.z);
     }
   }
   // A little reflected light from the ground at a downward-facing
   // edge. Preserve the texture even in white sunlit ruffs.
   float backFill=1.-smoothstep(-.94,-.18,N.y);
   color+=mix(albedo,vec3(.126,.119,.108),.43)*vec3(.114,.091,.067)*backFill;
   if(zone==53){
     float emergence=smoothstep(2.16,7.72,length(P));
     color*=mix(.893,1.,emergence);
   }
   if(zone==58)color*=.63+.37*smoothstep(-10.,-1.,P.z);
   if(wool&&zone!=49)color*=(.85+.31*curl)*(.919+.171*lock);
   if(zone==59)color*=(.65+.29*smoothstep(-.97,.44,P.y))*(.81+.19*smoothstep(.035,.15,min(abs(abs(P.x)-.52),abs(P.x)))+.06*P.z);
   if(zone==58)color*=1.-.27*smoothstep(-5.,-.5,P.y)*(1.-smoothstep(-7.,-3.,P.z));
 }
#endif
 // Forward scattering softens occlusion at the tips of the guard hairs.
 float exposure=mix(incidentSky,1.,zone==61?.18*growth:0.);
 color*=mix(vec3(.91,.957,1.06),vec3(1.),exposure)*exposure;
 // Roll off bright fur highlights without reducing dark-coat contrast.
 float peak=max(color.r,max(color.g,color.b));
 float hot=max(0.,peak-.796);
 color*=1.-(hot*hot)/((hot+.267)*max(peak,.15));
 if(night>.1)color*=mix(vec3(.72,.83,1.06),vec3(.88,.78,1.),night-1.);
 return mix(color,vec3(.56,.62,.56),smoothstep(1550.,5900.,-world.z)*.72);
}
#else
#ifndef DEFENSE_BOARD
uniform sampler2D pantry;
vec3 cook(vec3 N,vec3 V,vec3 P,float shadow){
 int i=foodId;
 float gloss=.51;
 vec3 c;
 vec3 dp=dFdx(world),dq=dFdy(world);
 vec2 da=dFdx(recipe),db=dFdy(recipe);
 if(i<8){
   vec2 uv=(vec2(float(i%4),float(i/4))+(16.+160.*fract(recipe))/192.)*.25;
   vec2 dx=da*(160./768.),dy=db*(160./768.);
   c=textureGrad(pantry,uv,dx,dy).rgb;
   vec3 mr=textureGrad(pantry,uv+vec2(0.,.5),dx,dy).rgb;
   gloss=1.-mr.b;
   vec3 a=cross(dq,N),b=cross(N,dp);
   vec3 T=a*da.x+b*db.x,B=a*da.y+b*db.y;
   float v=inversesqrt(max(1e-8,max(dot(T,T),dot(B,B))));
   N=normalize(N+((mr.x-.5)*T-(mr.y-.5)*B)*v*.36);
   if(i==0)c*=1.-.41*smoothstep(.79,1.,length(P.xz));
   if(i==6||i==7){
     float bubbles=noise(recipe*43.)*.7+noise(recipe*93.)*.3;
     if(i==7){
       c=mix(c,vec3(.76,.19,.018),smoothstep(.55,.83,bubbles)*.77);
       c*=.67+.33*(1.-smoothstep(.68,.795,length(P.xz)));
       gloss=.55+.24*bubbles;
     }else{
       c*=.81+.3*bubbles;
       c=mix(c,vec3(.19,.054,.016),smoothstep(.72,.9,bubbles)*.81);
     }
   }
   if(i==1)c=mix(vec3(1.,.832,.58),c,smoothstep(.54,.75,P.y));
   if(i==4&&P.y>.46){
      vec2 q=vec2(atan(P.z,P.x)*1.27,P.y*2.84);
      vec2 cells=abs(fract(vec2(q.x+q.y,q.x-q.y))-.5);
      c*=.68+.32*(1.-smoothstep(.33,.51,max(cells.x,cells.y)));
   }
 }else{
   c=i==8?vec3(1.,.89,.68):i==9?vec3(.26,.61,.055):i==10?vec3(.53,.12,.04):i==11?vec3(1.,.69,.36):i==12?vec3(.57,.66,.19):i==13?vec3(1.,.85,.32):i==14?vec3(.32,.075,.016):vec3(.96,.24,.034);
   gloss=i==15||i==12?.72:.41;
 }
 vec3 L=normalize(vec3(-.68,1.,-.46));
 float light=clamp((dot(N,L)+.35)/1.35,0.,1.);
 float rim=1.-clamp(dot(N,V),0.,1.);
 vec3 lit=c*(vec3(.512,.43,.397)+.087*N.y+vec3(.61,.58,.54)*light)*(.63+.37*shadow);
 float h=max(0.,dot(N,normalize(V+L)));
 lit+=vec3(1.,.98,.89)*gloss*gloss*(.52*pow(h,mix(22.,95.,gloss))+.055*pow(h,7.))*shadow;
 lit+=vec3(1.,.81,.51)*(.12+.32*gloss)*rim*rim*rim;
 lit+=vec3(1.,.74,.45)*.19*pow(max(0.,dot(N,normalize(vec3(.64,.62,-.46)))),5.);
 return lit;
}
vec3 tableware(float m,vec3 N,vec3 V,vec3 P,float shade,float grain){
 vec3 c;
 float d=length(world.xz-vec2(5.,4.));
 float spec=0.;
 if(m==31.){
   vec2 uv=P.xz*vec2(5.8,13.);
   float plank=floor(uv.y);
   float seam=abs(fract(uv.y)-.5);
   vec3 wood=textile(uv*vec2(1.,.82)+plank*.47,vec2(0));
   c=wood*vec3(.93,.77,.67)*(.87+.18*hash(vec2(plank,2.)));
   c*=1.-.63*smoothstep(.486,.5,seam);
   c+=.024*smoothstep(.47,.49,seam);
 }else if(m==32.){
   vec2 uv=P.xz*vec2(9.,21.);
   float fold=sin(uv.x*1.81+uv.y*.35);
   vec2 plaid=smoothstep(vec2(.46),vec2(.51),sin(3.14159*uv+fold*.27));
   c=mix(vec3(.92,.78,.59),vec3(.58,.048,.028),.48*(plaid.x+plaid.y));
   c*=.89+.09*fold+.11*(grain-.5);
 }else{
   float r=length(P.xz);
   c=mix(vec3(.027,.16,.17),vec3(.11,.37,.38),.24+.6*noise(P.xz*31.));
   c+=.027*grain;
   float aa=max(.0025,fwidth(r)*.65);
   float trim=1.-smoothstep(.006-aa,.006+aa,min(abs(r-.977),abs(r-.916)));
   c=mix(c,vec3(.99,.71,.32),trim);
   c*=.33+.67*smoothstep(.84,.923,r);
   spec=pow(max(0.,dot(N,normalize(V+vec3(-.28,.88,-.38)))),44.)*.32;
 }
 if(m!=33.)c*=.42+.58*smoothstep(102.,128.,d);
 float glow=1.-smoothstep(100.,264.,length(world.xz+vec2(37.,16.)));
 return (c*(.76+.22*N.y)+spec)*(.54+.46*shade)*(.53+.56*glow);
}

#endif
${ZRelief.fragment}
#endif
void main(){
 if(depthOnly){color=vec4(1.);return;}
 vec3 N=normalize(normal),L=normalize(vec3(-.68,1.,-.46)),V=normalize(eye-world);
 vec3 P=localPosition;
 vec3 base=pigment.rgb;
 float m=floor(pigment.a+.5);
#if MATERIAL == 0
 if(m==47.){
   float a=base.r*(1.-smoothstep(.016,1.,dot(P.xz,P.xz)));
   color=vec4(vec3(.052,.036,.035)*a,a);
   return;
 }
#ifndef DEFENSE_BOARD
 if(m>=12.&&m<=18.){color=vec4(valley(m,N,V,base),1.);return;}
#endif
#endif
 float light=dot(N,L),rim=pow(1.-clamp(dot(N,V),0.,1.),3.);
 float shade=1.;
 if(lightPos.x>.003 && lightPos.y>.003 && lightPos.z>.003 &&
    lightPos.x<.997 && lightPos.y<.997 && lightPos.z<.997){
  vec3 p=lightPos-vec3(0.,0.,.00045+.001*(1.-max(light,0.)));
  vec3 a=vec3(.001,.00047,0.);
#ifdef LITE
  shade=.5*(texture(depths,p+a)+texture(depths,p-a));
#else
  shade=.25*(texture(depths,p+a)+texture(depths,p-a)+texture(depths,p+vec3(a.y,-a.x,0.))+texture(depths,p+vec3(-a.y,a.x,0.)));
#endif
 }
 float grain=hash(gl_FragCoord.xy);
#if MATERIAL != 0
 vec3 litCoat=coatLight(m,base,N,V,P,shade,grain);
 color=vec4(litCoat*lidCoverage,lidCoverage);
#else
 vec2 uv=world.xz+vec2(.51,-.83)*world.y;
 float spec=.045,rough=14.,glow=0.;
#ifndef DEFENSE_BOARD
 if(m==30.){color=vec4(cook(N,V,P,shade),1.);return;}
 if(m>=31.&&m<=33.){color=vec4(tableware(m,N,V,P,shade,grain),1.);return;}
#endif

 if(m>=19.){color=vec4(highland(m,N,V,base,shade,light),1.);return;}
 if(m==11.){
  float a=(1.-shade)*.48;
  color=vec4(vec3(.07,.07,.055)*a,a);return;
 }
 if(m==6.){
  vec2 q=world.xz*vec2(.046,.39)-vec2(time*.15,time*2.2);
  float r=noise(q*.51);
  float a=.23*(1.-smoothstep(.31,1.,abs(P.x)))*(1.-smoothstep(.44,1.,abs(P.z)));
  vec3 water=mix(vec3(.04,.17,.19),vec3(.33,.58,.59),r);
  float path=exp(-abs(P.x+.56+r*.16)*5.);
  water+=vec3(1.,.75,.44)*path*(.35+1.6*smoothstep(.63,.97,noise(q*1.52+r)));
  color=vec4(water*a*mix(.42,1.,shade),a);
  return;
 }
 if(m==1.||m==9.){
  vec3 metal=textile((P.xz+P.y*vec2(.2,.6))*.45,vec2(1,1));
  vec3 refl=reflect(-V,N);
  base*=(.24+1.1*metal)*mix(vec3(.51,.38,.27),vec3(1.21,1.31,1.43),smoothstep(-.45,.43,refl.y));
  base+=vec3(.24,.21,.18)*exp(-abs(refl.y+.08)*7.);
  if(m==9.)base*=.86+.22*noise(P.xz*6.);
  spec=.48;rough=40.;
 }else if(m==2.){
  vec2 stoneUV=abs(N.y)>.74?world.xz*.007:vec2(world.x+world.z*.74,-world.y)*.009;
  vec3 stone=textile(stoneUV,vec2(1,0));
  base*=.27+1.53*stone;
  base*=.8+.24*noise(uv*.042)+.12*grain;
  spec=.012;
 }else if(m==3.){
  vec2 furUV=vec2(P.x*.43+P.z*.11,(P.z-P.y)*.29+P.x*P.x*.09);
  vec3 hair=textile(furUV,vec2(0,1));
  base*=.22+1.67*mix(hair,vec3(hair.g),.68);
  if(max(pigment.r,max(pigment.g,pigment.b))<.12){
    base=vec3(.92,.96,1.05)*dot(base,vec3(.25,.65,.1))+.067*rim;
  }else base+=vec3(.17,.12,.065)*rim;
  base+=vec3(.03,.034,.04)*max(0.,N.z);
  spec=.044;
 }else if(m==4.){
  color=vec4(base+rim*.12,1.);return;
 }else if(m==5.){
  vec3 timber=textile(P.xz*vec2(.47,.065)+vec2(.5,.47)+fract(base.r*41.),vec2(0,0));
  base=(.23+timber*1.08)*base;
  float wet=noise(uv*.015+time*.08);
  base*=.9+.19*wet;
  base+=vec3(.34,.47,.54)*rim*.53;
  spec=.1;rough=28.;
 }else if(m==7.){
  base*=.76+.16*grain+.16*noise(uv*1.2);
  spec=.025;
 }else if(m==8.){
  base*=.56+.4*noise(P.xz*2.+time*.24)+.24*noise(uv*.38);
  base+=vec3(.41,.39,.36)*rim;
 }else if(m==10.){
  base*=.22+1.5*textile(P.xy*.39+P.z*.17,vec2(0,0));
 }else{
  base*=.88+.2*noise(uv*.53);
 }
 float d=smoothstep(-.19,.92,light);
 vec3 sky=mix(vec3(.32,.276,.224),vec3(.58,.68,.79),N.y*.5+.5);
 vec3 lit=base*(sky+vec3(.81,.667,.44)*d*mix(.06,1.,shade));
 lit+=vec3(1.,.87,.67)*spec*pow(max(0.,dot(N,normalize(V+L))),rough)*shade;
 lit+=vec3(1.,.75,.49)*rim*(.05+.16*max(light,0.));
 float air=smoothstep(1550.,5900.,-world.z);
 if(night>.1){
  vec3 evening=mix(vec3(.39,.59,.94),vec3(.72,.43,.81),night-1.);
  vec3 lantern=vec3(1.,.57,.215)*.59*exp(-abs(abs(world.x)-266.)/89.);
  lit*=evening+lantern;
 }
 lit=mix(lit,night>.1?vec3(.15,.23,.35):vec3(.5,.6,.64),air*.6);
 float coverage=1.;
 color=vec4(lit*coverage,coverage);
#endif
}
`;
// The field and close-up viewers share the same material assignments.
// Keep the different shading paths small, including when the same mesh
// is instanced with different materials (e.g. beads and scenery).
function dogProgram(type,material){
 const m=Math.floor(Math.fround(material)+.5);
 if(m<34||m>49||m===47)return 0;
 if(type==="boundBand"||type==="lightBand"||type==="nails"||type==="fittedScarf"||type==="packScarf")return 1;
 return (m>=36&&m<=38)||(m>=43&&m<=46)?1:2;
}
// A children's game should read as a bright, sunny day. One shared grade
// after every material: a little more exposure, livelier colour, lifted
// shadows and a warm sun tint. Works on the unpremultiplied colour.
const sunnyGrade=`
void main(){
 shadeMain();
 if(depthOnly||color.a<=0.)return;
 vec3 c=color.rgb/color.a;
 c*=1.12;
 float l=dot(c,vec3(.2126,.7152,.0722));
 c=mix(vec3(l),c,1.3);
 // Small black lift only: .035 laid a grey veil over shadows and far rock.
 c+=(1.-c)*.012;
 c*=vec3(1.035,1.,.955);
 color.rgb=clamp(c,0.,1.)*color.a;
}
`;
function materialShaders(field,withDogs){
 return (withDogs?[0,1,2]:[0]).map(layer=>shader.replace("#version 300 es",
    "#version 300 es\n#define MATERIAL "+layer+(defenseOnly?"\n#define DEFENSE_BOARD":"")+(field?"\n#define FIELD_COAT":"")+(lite?"\n#define LITE":""))
    .replace("void main(){","void shadeMain(){")+sunnyGrade);
}
// Surfaces with smooth analytic profiles, including the airfoil and cloth.
function surface(n,k,fn){
 const data=[],indices=[];
 for(let j=0;j<=k;j++)for(let i=0;i<=n;i++){
  const u=i/n,v=j/k,idx=data.length/6;
  const a=fn(u,v),b=fn(u+.0002,v),c=fn(u,v+.0002);
  for(let h=0;h<3;h++){b[h]-=a[h];c[h]-=a[h];}
  const norm=[b[1]*c[2]-b[2]*c[1],b[2]*c[0]-b[0]*c[2],b[0]*c[1]-b[1]*c[0]],l=hypot(...norm)||1;
  data.push(...a,...norm.map(x=>x/l));
  if(i*j)indices.push(idx-n-2,idx-n-1,idx,idx-n-2,idx,idx-1);
 }
 return {data,indices};
}
function lathe(profile,n=20){
 return surface(n,profile.length-1,(u,v)=>{
  const f=v*(profile.length-1),i=Math.min(profile.length-2,Math.floor(f));
  const [y0,r0]=profile[i],[y1,r1]=profile[i+1],r=r0+(r1-r0)*(f-i);
  return [r*sin(u*2*PI),y0+(y1-y0)*(f-i),r*cos(u*2*PI)];
 });
}
// Orbital centres, palpebral half-width and lid travel, in skull space.
// limbalArc: half-spans are in skull space. Fit the aperture, hair
// clearance and lash roots with the same measurements in both meshes.
const canineLandmarks=[[4.07,1.54,1.348,.904],[3.87,1.61,1.468,.746],[4.79,1.18,1.498,1.011],[4.267,1.46,1.448,.951]];
// Cubic profiles keep the stop, brow and jaw continuous through a turn.
function catRow(rows,v){
 const f=v*(rows.length-1),i=Math.max(0,Math.min(rows.length-2,Math.floor(f))),t=f-i;
 const a=rows[Math.max(0,i-1)],c=rows[i+1],d=rows[Math.min(rows.length-1,i+2)];
 return rows[i].map((b,k)=>b+.5*t*(c[k]-a[k]+t*(2*a[k]-5*b+4*c[k]-d[k]+t*(3*(b-c[k])+d[k]-a[k]))));
}
function sweepDog(rows,n=28,rings=3){
 return surface(n,(rows.length-1)*rings,(u,v)=>{
   const [z,r,top,bottom]=catRow(rows,v);
   return [-sin(2*PI*u)*r,.5*(top+bottom+(top-bottom)*cos(2*PI*u)),z];
 });
}
// A reduced regular grid retains the seam, poles and shader channels.
function coarseDog(mesh,n,m,sx,sy){
 const stride=mesh.food?9:6,data=[],indices=[];
 for(let j=0;j<=sy;j++)for(let i=0;i<=sx;i++){
    const k=(Math.round(j*m/sy)*(n+1)+Math.round(i*n/sx))*stride;
    const b=data.length/stride;
    for(let a=0;a<stride;a++)data.push(mesh.data[k+a]);
    if(i*j)indices.push(b-sx-2,b-sx-1,b,b-sx-2,b,b-1);
 }
 return {data,indices,food:mesh.food};
}
// Sample the same neck cross sections as the folded scarves. The cord
// and its beads share one centreline, including the fall at the sternum.
function collarPoint(a,bias,lift,width){
 const c=cos(a),s=sin(a),u=Math.acos(Math.min(1,Math.max(-1,c)))*36/PI;
 const v=(bias+4.8)*22/6.8;
 const i=Math.min(35,Math.floor(u)),k=Math.max(0,Math.min(21,Math.floor(v)));
 const section=j=>neckRadius[j][i]+(u-i)*(neckRadius[j][i+1]-neckRadius[j][i]);
 const radius=section(k)+(section(k+1)-section(k))*(v-k)+lift;
 return [s*radius*width,28.71+bias+.477*c*radius,-14.68-.42*bias+c*radius];
}
function necklace(a,turn=0,thread=0){
 const bias=-.31+.391*cos(a)+.058*sin(3*a)+thread*sin(turn);
 return collarPoint(a,bias,.494+thread*cos(turn),.964);
}
function fittings(parts){
 parts.threadDog=surface(84,6,(u,v)=>necklace(2*PI*u,2*PI*v,.182));
 const band=surface(56,12,(u,v)=>{
   const a=2*PI*u,t=2*PI*v;
   const offset=-.517+.208*cos(a)+.824*sin(t)+.133*sin(3*a+.51);
   const hem=-.046+.323*cos(t)+.042*sin(3*t+4*a);
   return collarPoint(a,offset,hem+.178,1.016);
 });
 // The same rib cage controls move the tethered band and the skin.
 // The cockpit has its own chest, so its strap keeps the seat pose.
 const strap=[];
 for(let i=0;i<band.data.length/6;i++){
    strap.push(...band.data.slice(i*6,i*6+6),i%57/56,.5+.5*sin(PI*Math.floor(i/57)/6),62);
 }
 parts.boundBand={...band,data:strap,food:true,rig:true};
 parts.lightBand={...coarseDog(parts.boundBand,56,12,28,8),rig:true};
 parts.silkBand=band;
 parts.tinyBand=coarseDog(band,56,12,21,6);
 const knot=surface(28,12,(u,v)=>{
   const a=2*PI*u,h=v*2-1;
   const turn=a+.43*h;
   const w=(.987+.162*h*h+.093*sin(turn*5.+h)+.058*sin(turn*7.-.36))*
     Math.sqrt(Math.max(.0004,1-h**6));
   return [sin(a)*w+.148*h,h*1.29+.157*sin(a)*w,cos(a)*w+.11*sin(4*h+sin(a)*w)];
 });
 parts.knot=knot;
 parts.tinyKnot=coarseDog(knot,28,12,8,4);
}

// Snout depth, anchor in head coordinates, radii in the nose frame.
// The same frame drives the attachment and the short facial coat.
function noseMounts(){
  // Displace the nose, its fur bed and both detail levels in the same
  // unscaled head space. The long Jindo nose keeps the gentlest stop.
  const nasalArch=[
    [1.24,.88,.78,2.22], [1.19,.89,.66,2.57],
    [.95,.84,.61,1.79], [1.29,.92,.97,2.84]
  ];
  const noseBed=[
   [.975,.238,-17.984,1.984,1.502,1.622],
   [1.174,.248,-18.04,2.321,1.662,1.718],
   [.761,.051,-18.004,1.636,1.246,1.372],
   [.914,.027,-18.011,2.529,1.846,1.622]
  ];
  const rhinarium=noseBed.map(([depth,y,z,w,h,d],id)=>{
    const [rise,reach]=nasalArch[id];
    return [depth,y+rise,z-reach,w,h,d];
  });
  return {nasalArch,noseBed,rhinarium};
}
const {nasalArch,noseBed,rhinarium}=noseMounts();
// podium: phones and tablets also get result-screen parts. The same surface
// functions, region codes and grooming at the resolution a phone can show.
function sculpt(parts,comb,podium=false){
 parts.groundShade=surface(1,1,(u,v)=>[u*2-1,0,1-v*2]);
 const bell=(a,b)=>Math.exp(-a*a-b*b);
 // The skull, bridge, lips, cheeks and crown are one surface. The eyes follow
 // the intersecting contour rather than a sphere protruding from the face.
 for(let id=0;id<4;id++){
   const j=id===1,r=id===2,g=id===3;
   const m=j?.946:r?.739:g?1.121:.909,stop=j?-1.21:r?.63:g?.28:.09;
   const [ex,ey,ew,eh]=canineLandmarks[id];
   const lower=j?1.72:r?1.33:g?1.98:1.43;
   const rows=[
     [-17.28,.025,-2.36,-2.41],[-17.06,1.59,-1.04,-3.86],[-16.36,3.14,-.42,-4.54],[-15.1,4.02,-.06,-4.96],
     [-13.32,4.61,.19,-5.18],[-11.4,4.98,.62,-5.61],[-10.24,5.25,1.46+stop,-5.35],
     [-9.64,5.68,2.74+stop,-5.5],[-8.95,6.19,4.34+stop,-5.16],[-7.89,7.2,5.91+stop,-5.19],
     [-6.36,8.25,7.36+stop,-5.89],[-4.25,9.04,8.56+stop,-6.91],[-1.44,9.56,9.23+stop,-7.82],
     [1.37,9.48,9.15+stop,-8.29],[4.63,8.58,8.16,-8.17],[7.51,6.39,6.25,-7.04],[9.24,3.45,3.12,-4.65],[9.84,.05,-.55,-.65]
   ].map(([z,w,h,l])=>{
       const front=Math.max(0,Math.min(1,(-z-8.)*.122));
       const fall=lower*front;
       const jaw=(j?1.33:r?.85:g?1.7:1.13)*front;
       const muzzle=bell((z+14.83)/3.16,0);
       const width=m+(1-m)*Math.max(0,Math.min(1,(z+11)/4.));
       const upper=h-fall+.18*muzzle;
       const base=l-jaw-.26*muzzle-1.17*bell((z+8.83)/3.48,0);
       // The terminal cross-section is a vertical seam. The nose and
       // jaw offsets used to reverse its two endpoints on every breed.
       // Keep the fold ordered as it narrows, even on the crowd grid.
       if(z===-17.28){
         const mid=(upper+base)*.5;
         return [z,.0002,mid+.317,mid-.317];
       }
       return [z,w*width*(1+(j?.128:r?.077:g?.132:.196)*muzzle),upper,base];
   });
   // Use one continuous value across the two halves of the muzzle.
   // The distance field follows the actual meridians of each skull.
   const margin=[[0,-.138],[1.5,-.024],[1.79,0],[2.07,.029],[2.72,.069],
                 [3.41,.093],[4.32,.102],[5.35,.103],[6.29,.108],[7.26,.127],[8.48,.134],[17,.128]];
   function lipDist(u,v){
     const row=17*v;
     let i=1;
     while(i<margin.length-1&&row>margin[i][0])i++;
     const [a,x]=margin[i-1],[b,y]=margin[i];
     return (Math.abs(u-.5)-x-(y-x)*(row-a)/(b-a))*27;
   }
   function cheekSurface(n,k){
     const mesh=surface(n,k,face);
     // The first longitudinal ring reduces to a vertical fold, not a
     // point. Weld the two halves in position, retaining separate
     // normals and growth directions down either side of the philtrum.
     for(let i=0;i<=n/2;i++){
       const a=i*6,b=(n-i)*6;
       mesh.data[a]=mesh.data[b]=0;
       mesh.data[b+1]=mesh.data[a+1];
       mesh.data[b+2]=mesh.data[a+2];
     }
     // At the two poles three corners of a quad lie on the centre
     // line. Put the diagonal through the off-axis corner, not down
     // the seam, so both triangles span a real piece of the pad.
     for(const i of [n/2-1,n-1]){
       const a=i,b=i+1,c=i+n+2,d=i+n+1;
       mesh.indices.splice(i*6,6,a,b,d,b,c,d);
     }
     mesh.seam=Float32Array.from({length:(n+1)*(k+1)},(_,i)=>{
       const dist=lipDist((i%(n+1))/n,Math.floor(i/(n+1))/k);
       return .2+.094*Math.max(-2,Math.min(2,dist));
     });
     return mesh;
   }
   function face(u,v){
     const [z,w,h,l]=catRow(rows,v),a=u*PI*2;
     const k=cos(a),x=-sin(a)*w,b=Math.abs(x),y=(h+l+(h-l)*k)*.5;
     const orbit=bell((b-ex)/2.16,(y-ey)/1.92);
     const brow=bell((b-ex+.4)/2.24,(y-ey-1.74+.16*(b-ex))/1.21);
     const cheek=bell((b-6.09)/2.32,(y+1.08)/2.29);
     const nose=bell((b-2.42)/1.83,(y+4.71)/1.72);
     const groove=bell(x/.41,(y+4.71)/1.38);
     const front=Math.min(1,Math.max(0,(-z-2)*.31));
     // Soften the nasal side of the brow. An abrupt crest facing
     // downwards used to cast a pointed shadow across both tear ducts.
     const medial=bell((b-ex+1.32)/2.28,0);
     const dome=(j?.874:g?.767:r?.863:.741)*(1-.467*medial);
     const blend=Math.max(0,Math.min(1,(z+11.48)/1.81,b/1.87,(y+.94)/1.67));
     const amount=blend*blend*(3-2*blend);
     const height=j?1.18:g?1.023:.966;
     const lift=(height+(dome-height)*amount)*brow+(j?.5:.49)*cheek
       -(.863-(.172+.271*medial)*amount)*orbit;
     // Temporal hollow beneath the ear, infraorbital ridge and flews.
     const hollow=bell((y-2.94)/2.81,(z+2.1)/4.65);
     const arch=bell((y+.49)/1.71,(z+1.77)/3.87);
     const stopFold=bell(x/1.74,(z+9.31)/1.39)*bell((y-2.91)/2.22,0);
     const flews=bell((z+13.67)/2.69,(y+4.4)/1.46);
     const cheekFold=bell((z+9.24)/1.43,(y+3.24)/1.538);
     const temple=bell((y-6.1)/3.54,(z+1.9)/5.18);
     const zygoma=bell((b-6.42)/3.86,(y+.86)/3.63)*bell((z+3.)/5.08,0);
     const slant=bell((b-2.7)/3.26,(z+10.46)/2.85);
     const bridge=bell(x/1.21,(y-2.06)/3.67);
     const perm=id===0?(.18*sin(2.56*x+1.17*y)*sin(1.81*y+2.96*z)+.21*sin(1.72*y-.55*x)*sin(1.92*z+x))*(1-front):0;
     const beard=bell((b-6.46)/4.12,(y+2.15)/3.84)*bell((z+2.23)/5.44,0);
     const ruff=bell((y+4.27)/3.61,(z-.89)/4.39);
     const tuft=(j?.163:r?.027:g?.091:.169)*sin(x*2.12+z*.76-y*.87)*sin(y*2.09+.23*x);
     const skirt=ruff*((j?1.31:r?.36:g?.84:.69)+tuft);
     const nape=bell((z-7.76)/4.1,(y+2.56)/4.65);
     const rear=(g?1.33:j?.78:r?.38:.51)*nape;
     // Narrow the cheek below the arch, soften the arc of the temples,
     // and carry the jaw muscle toward the ear instead of a spherical cap.
     const taper=bell((y+4.19)/3.67,(z+1.9)/6.66);
     const jawHinge=bell((y+1.88)/2.54,(z-.21)/4.6);
     // Lift the centre of the palate into the skull. Let each flews
     // turn under the pad and slope upward toward the lip commissure.
     const rim=Math.max(0,-k);
     const oral=bell((z+10.49)/3.37,0);
     const roof=(.119*bell((z+14.79)/2.28,0)+1.149*oral)*rim**1.84;
     // The upper profile is continuous from nasal planum to brow.
     // Preserve the lip, palate and the lateral anchors of the whisker pads.
     const dorsalWidth=r?2.19:g?2.89:j?2.62:2.48;
     const cap=Math.max(0,k);
     const centerline=cap*cap*Math.exp(-((x/dorsalWidth)**2));
     const bridgeRoot=bell((z+10.45)/.792,0);
     const span=bell((z+14.13)/3.14,0);
     const apex=bell((z+16.62)/1.34,0);
     const sidewall=cap*bell((b-2.59)/1.93,(z+13.14)/3.17);
     const transition=j?.895*bridgeRoot-.332*bell((z+11.338)/.776,0)-.183*bell((z+12.42)/1.04,0):
       (r?.173:.134)*bell((z+11.32)/1.093,0);
     // The frontal bone blends into a convex nasal bridge. Widen the
     // bridge at its base, with a shallower stop on the Jindo.
     const slope=Math.min(1,Math.max(0,(-z-8.91)/3.24));
     const ridge=slope*slope*(3-2*slope)*(j?.694:r?.437:g?.669:.501);
     const vault=cap*bell(x/(dorsalWidth*1.32),0)*(ridge+
       (j?.164:g?.114:.085)*bell((z+12.08)/1.36,0));
     const dorsum=vault+centerline*((g?1.086:j?.821:r?.712:.822)*span+
       (g?.511:r?.462:.463)*apex+transition)+.094*sidewall;
     const d=lipDist(u,v);
     const cleft=bell(d/.26,0)*bell((z+13.23)/4.3,0);
     const cushion=bell((d-.53)/.68,0)*bell((z+13.6)/3.74,0);
     // The temporal muscle rises behind the base of the pinna. Carry
     // that landmark into the cranium on both levels of detail.
     const earFoot=bell((b-(r?6.48:6.76))/(g?2.8:2.48),(z-.71)/3.2)
       *bell((y-6.53)/3.17,0);
     const hill=earFoot*(j?.928:r?.77:g?.72:.51);
     const mantle=bell((b-7.19)/2.47,(y-3.6)/3.33)*bell((z-2.92)/3.49,0);
     // Rounded whisker pads, a narrower fold under the cheek and a
     // continuous plane between the masseter and the cheekbone.
     const pad=bell((b-(g?3.31:r?2.05:2.73))/1.74,(y+3.26)/1.67)*bell((z+14.19)/2.46,0);
     // The premaxillary pads meet the wings, leaving a central cleft.
     const cradle=bell((b-(r?1.31:g?2.04:j?1.87:1.71))/(r?.734:1.08),(y+(r?2.44:g?3.19:j?2.99:2.84))/(g?1.46:1.32))
       *bell((z+16.48)/1.27,0);
     const padMid=bell(b/1.013,(y+4.73)/1.46)*bell((z+15.56)/1.64,0);
     const foldEnd=bell((b-4.2)/1.98,(y+4.33)/1.31)*bell((z+9.68)/2.11,0);
     const masseter=bell((b-6.12)/2.61,(y+2.16)/2.72)*bell((z+5.96)/3.5,0);
     const crown=bell(x/7.31,(y-9.15)/3.42)*bell(z/6.83,0);
     const point=[x*(1-.054*sidewall-(j?.073:g?.103:.084)*hollow+.036*arch+(g?.041:.039)*flews-.039*cheekFold-.016*cleft+.017*cushion+.037*pad+.039*masseter-.029*foldEnd+.063*lift*front+(j?-.197:g?-.11:r?-.18:-.021)*beard+.083*perm+.063*skirt-(r?.166:g?.118:j?.106:.084)*taper+.055*hill+.067*mantle+.033*jawHinge+(r?-.087:j?.033:g?.016:.035)*zygoma+(j?-.151:g?-.079:r?-.103:-.096)*temple),
       y+roof-.16*pad-.127*padMid+.19*foldEnd+dorsum+hill+.092*cleft-.162*cushion-skirt-rear-(g?.36:j?.28:0)*slant+(j?-.91:g?-.37:r?.42:1.21)*crown+perm+front*(brow*.28-.32*nose+.11*groove+.31*bell(x/1.55,(y-.2)/1.15)),
       z-(g?.268:r?.186:j?.232:.249)*cradle-.133*pad+.119*padMid-.14*masseter+(j?.18:g?.516:.334)*stopFold+.22*hill+.46*rear-front*(lift+.44*nose-.167*groove+.19*cheek+.37*bridge)];
     if(g&&b>4.4&&z>-7.6){
       const volume=bell((b-7.13)/2.24,(y-4.12)/3.04)*bell((z+.96)/4.34,0);
       const edge=Math.min(1,(b-4.4)/2.38,(z+7.6)/3.12);
       const blend=edge*edge*(3-2*edge);
       point[0]+=x*.052*volume*blend;
       point[1]-=.63*bell((y-7.35)/2.41,(b-6.29)/2.61)*blend;
     }
     // Smooth the Jindo stop in the final skull coordinates. The cheek
     // and pads stay outside this compact patch around the midline.
     if(j&&point[2]>-13.7&&point[2]<-9.38&&cap>0){
       const q=point[2]+12.;
       const t=Math.max(0,Math.min(1,1.7+q,(2.62-q)/.87));
       const crest=1.043+.17*q+.038*q*q+.054*Math.max(q-1.17,0)**2;
       const w=t*t*(3-2*t)*centerline;
       point[1]+=w*(crest-.185*x*x-point[1]);
     }
     // Carry the nasal plane up from the leather. The transverse
     // section narrows toward the stop without lifting the eye sockets.
     if(cap>0 && point[2]<-7.96){
       const ramp=v=>v<=0?0:v>=1?1:v*v*(3-2*v);
       const u=point[2]+16.9;
       const seat=r?.45:j?.55:g?.54:.57;
       const lift=seat+(r?.24:j?.52:g?.62:.304)*ramp(u/4.54);
       const root=j?ramp((8.94-u)/1.98):g?ramp((8.86-u)/2.42):ramp((8.7-u)/2.57);
       const width=(j?2.54:g?2.84:r?1.9:2.24)*(1-.226*ramp((u-3.76)/3.8));
       const spine=bell(x/width,0)*cap*root*ramp((u+1.22)/1.36);
       point[1]+=lift*spine;
       point[0]*=1-.059*spine*ramp((u-.9)/2.38);
     }
     // Seat the planum and the upper muzzle together. Ramp the shift
     // away from the lip and keep it medial to the tear ducts.
     if(point[2]<-7.55){
       const smooth=t=>t<0?0:t>1?1:t*t*(3-2*t);
       const q=point[2]+16.9;
       const seat=j?.49:g?.44:r?.36:.41;
       const upper=smooth((point[1]+4.65)/2.18);
       const extent=1-smooth((q-2.97)/6.34);
       const saddle=1-smooth((b-(r?1.14:1.56))/(r?1.59:2.03));
       point[1]+=seat*extent*upper*saddle;
       if(cap>0){
         // Slightly flatter along the long Jindo muzzle, rounder at
         // the puppy's stop. Ease the crown into the frontal plane.
         const reach=smooth((q+.16)/3.76);
         const height=j?.207+.571*smooth((q-3.32)/3.06):g?.264:r?.299:.328;
         const fade=1-smooth((q-(j?6.58:5.74))/(j?2.75:3.59));
         const spread=(j?2.76:r?1.85:g?2.63:2.22)*(1-.22*smooth((q-5)/3));
         point[1]+=height*reach*fade*cap*bell(x/spread,0);
       }
     }
     // Extend the nasal bones out over the lip. Translate the bed as
     // a unit with the leather, then taper the sides into the cheek.
     // The lip seam and inner corners of the eyes stay fixed.
     // Let the crest finish its 2.31-unit falloff before leaving
     // this patch. A hard cutoff flips the finite-difference normals.
     if(point[2]<-8.01 && point[1]>-4.36){
       const ease=v=>v<=0?0:v>=1?1:v*v*(3-2*v);
       const q=point[2]+16.9, x=Math.abs(point[0]);
       const span=r?1.87:g?2.66:j?2.44:2.19;
       const edge=ease((point[1]+4.36)/2.38);
       const crown=ease((point[1]+2.39)/3.72);
       const seat=1-ease((q-.48)/5.89);
       const limit=1-ease((q-4.13)/4.17);
       const pad=1-ease((x/span-.49)/1.04);
       const arch=bell(x/(span*(1.04-.23*ease(q/6))),0);
       const rise=j?1.02:g?.97:r?.73:.94;
       const reach=j?1.08:g?1.03:r?1.12:1.10;
       const crest=(j?.623:g?.435:r?.486:.48)*crown*arch*(1-ease((q-6.58)/2.31));
       point[1]+=edge*(rise*pad*seat+crest*(1-seat)-.21*arch*crown*bell((q-3.79)/1.63,0)*(1-ease((q-7.96)/.93)));
       point[2]-=edge*reach*pad*seat;
       point[0]*=1-(r?.096:.118)*crown*ease((q-.42)/2.36)*limit*bell((x/span-.91)/.81,0);
     }
     // Round the dorsal cross-section over the maxilla. Carry the bed
     // forward at the nose and let the bridge fall away into the stop.
     if(point[2]<-6.01&&point[1]>-3.76){
       const [rise,reach,peak,width]=nasalArch[id];
       const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
       const u=point[2]+18, lateral=Math.abs(point[0])/width;
       const bed=(1-smooth((u-.76)/4.3))*(1-smooth((lateral-.63)/.84))*smooth((point[1]+3.76)/2.63)*(1-smooth((lateral-.51)/(.59+.45*smooth((point[1]+1.69)/2.2))));
       const crest=smooth((u-.76)/5.32)*(1-smooth((u-7.23)/2.65));
       const neck=1-.17*smooth((u-4.53)/4.71);
       const crown=bell(lateral/(neck*1.13),0)*smooth((point[1]+.43)/2.89);
       // Keep the original bed below the nostrils, including follicles.
       const dorsal=smooth((point[1]+1.06)/1.72);
       const lowRise=[.67,.54,.49,.73][id],lowReach=[.77,.72,.74,.81][id];
       point[1]+=(lowRise+dorsal*(rise-lowRise))*bed+peak*crown*crest;
       point[2]-=(lowReach+dorsal*(reach-lowReach))*bed;
       point[0]*=1+.068*crest*crown;
       // Blend the nasal bones into the frontal bone. Match the slope
       // on either side of the stop, preserving the orbit and brows.
       if((g||j)&&u>5.1&&cap>0){
         const t=u-5.8;
         const profile=j?4.174+.321*t-.093*t*t+.011*t*t*t+.35*Math.max(t-3.45,0)**2:
           4.291+.131*t+.339*Math.max(t-2.23,0)**2;
         const fall=1-smooth((u-(j?9.39:9.15))/(j?.49:.73));
         const blend=smooth((u-5.1)/1.04)*fall*bell(lateral/.68,0)*cap**3*smooth((point[1]-.43)/2.36);
         point[1]+=blend*(profile-point[1]);
       }
       // Carry the ridge into the stop. Use a broad dome over the
       // cartilage, narrowing between the eyes, with graded shoulders.
       if(cap>0&&u>-.22){
         const s=point[2]+18, ramp=smooth((s+.22)/3.84);
         const saddle=g?.457:j?.381:r?.352:.345;
         const root=g?.201:j?.048:r?.17:.166;
         const turn=smooth((s-(g?3.49:j?3.47:r?4.45:3.51))/(g?3.75:j?3.62:r?3.48:3.93));
         const fade=1-smooth((s-(j?7.88:r?7.65:7.69))/(j?2:2.19));
         const w=(g?.834:j?.758:r?.763:.816)*(1-.236*turn);
         const cross=bell(lateral/w,0)*cap*smooth((point[1]-.23)/2.18);
         point[1]+=ramp*fade*cross*(saddle+(root-saddle)*turn);
         // Let the cartilage carry the crest into the bony part of the
         // muzzle. Round its shoulders independently of the lip pads.
         const taper=smooth((s-.54)/4.64);
         const rootFade=1-smooth((s-(j?9.31:g?8.01:r?6.27:7.92))/(j?2.18:2.46));
         const height=j?.294:g?.326:r?.211:.243;
         const shoulder=bell(lateral/(j?.81:g?.94:.89),0)*cap*smooth((point[1]+.06)/2.43);
         // The nasal bones widen near the maxilla and narrow at the
         // stop. Add depth locally while leaving the nose seat, eye
         // sockets, lower muzzle and whisker roots in place.
         const back=smooth((s-1.26)/6.95);
         const bridgeEnd=1-smooth((point[1]-(j?4.92:g?5.24:4.77))/1.53);
         const half=(j?1.98:g?2.31:r?1.48:1.78)*(1-.24*back);
         const radial=Math.abs(point[0])/half;
         const round=bell(radial,0)*(1-smooth((radial-.94)/.81));
         const dorsalLift=back*bridgeEnd*round*smooth((point[1]-.87)/2.67)*cap;
         point[1]+=dorsalLift*(j?.47:g?.53:r?.295:.394);
         point[1]+=shoulder*rootFade*taper*(height+(g?.132:0)*smooth((s-5.18)/2.84)+(g?.085:j?.144:r?.13:.132)*(1-smooth((s-2.84)/3.11)));
       }
       if(j&&cap>0){
         // Carry the Jindo's shallow stop into the forehead.
         point[1]+=.328*smooth((u-8.46)/1.52)*(1-smooth((u-10.18)/1.8))*bell(lateral/.87,0)*cap;

       }
     }
     // The two medial lip columns cradle the base of the planum.
     if(point[2]<-16.2 && point[1]<0){
       const [depth,ny,nz,rx,ry]=noseBed[id];
       const fold=bell((b-.338)/.289,(point[1]-ny+ry*1.091)/1.047);
       const bed=bell(x/.99,(point[1]-ny+ry*.953)/1.04);
       point[2]-=(.224*bed+.148*fold)*bell((point[2]-nz)/.713,0)/depth;
     }
     return point;
   }
// Trace whiskers from the actual muzzle pad. The first millimetres lie
   // inside the cheek, with a separate launch angle and sag for each shaft.
   // Each cheek has its own array of follicles. Deterministic offsets
   // keep the fine roots in place across changes of pose and detail.
   const rootPads=id?parts.whiskers0.rootPads:new Float32Array(88*3);
   const whiskers={data:[],indices:[],food:true,rootPads};
   for(let n=0;n<22;n++){
     const i=n%11,sign=n<11?1:-1,row=i%3,column=Math.floor(i/3);
     const phase=2.399963*i+.676*id-.36*sign;
     const offset=1.98*i+id*1.287+sign*.927;
     const long=sin(phase*1.72+.4);
     const height=.846-.042*row+.008*sin(phase)+.005*cos(offset);
     const meridian=2.037+column*.81+row*.276+.138*cos(phase)+.079*sin(offset);
     const [x,y,z]=face(height,meridian/17);
     rootPads.set([x*sign,y,z],3*(id*22+n));
     // Vibrissae project forwards at the lip. The lower shafts fan
     // down and sweep back, with the thickest portion buried in fur.
     const length=(r?3.26:j?4.38:g?3.91:3.47)*(.929+.171*long+.161*cos(offset)+.027*row);
     const lift=.881-.617*row+.493*sin(phase)+.386*cos(offset);
     const sag=.913+.266*row+.316*cos(phase)+.257*sin(phase+offset);
     const sweep=.526*column+.446*sin(phase)+.217*long;
     const forward=1.594-.186*column+.376*cos(offset);
     const wire=surface(4,11,(u,t)=>{
       const a=2*PI*u*sign;
       const d=(r?.012:.015)*(.924+.179*long)*Math.max(0,1-t)**1.13+.0031+.008*Math.exp(-t*t*87);
       const seat=(1-t)**9;
       const roll=t*t*(1.-t);
       const reach=length*t*(1.31-.31*t)-.17*seat;
       const dy=lift*t-sag*t*t+.307*roll*sin(phase);
       const dz=-forward*t+sweep*t*t+.419*roll*cos(offset);
       return [sign*(x+reach),y-.083*seat+dy+d*cos(a),z+.117*seat+dz+d*sin(a)];
     });
     const base=whiskers.data.length/9;
     for(let k=0;k<wire.data.length;k+=6){
       whiskers.data.push(...wire.data.slice(k,k+6),x*sign,y,74+(z+14)/16);
     }
     for(const k of wire.indices)whiskers.indices.push(base+k);
   }
   parts["whiskers"+id]=whiskers;
   const mesh=cheekSurface(88,77);
   parts["head"+id]=comb(mesh,r?6980:id===0?8100:10740,63+id,r?1.079:g?2.05:j?2.28:2.39);
   // Same skull and groom length; a 54x47 skin and 62% of the crown strands.
   if(podium)parts["podiumHead"+id]=comb(cheekSurface(54,47),Math.round((r?6980:id===0?8100:10740)*.62),63+id,r?1.079:g?2.05:j?2.28:2.39);
   parts["crowd"+id]=comb(cheekSurface(24,23),0,63+id,0);
   // Project the eyelid and corneal rim onto the orbital depression by
   // inverting the cheek surface in screen-independent skull coordinates.

   const eye=surface(36,24,(u,v)=>{
     const s=1-u*2,k=v*2.8-1.4,a=Math.pow(Math.max(.0001,1-s*s),.67);
     const x=ex+s*ew;
     const tilt=(j?.291:r?.085:g?.123:.148)*s;
     const crown=(j?.151:r?.087:g?.114:.097)*s*s;
     const y=ey+(k*a+tilt-crown+.071*Math.max(0,k)*a*(1-.83*s)-.081*Math.max(0,-k)*a*s)*eh;
     let p=.787,q=.52;
     for(let iter=0;iter<9;iter++){
       const [X,Y]=face(p,q),[ax,ay]=face(p+.0001,q),[bx,by]=face(p,q+.0001);
       const D=(ax-X)*(by-Y)-(ay-Y)*(bx-X);
       if(Math.abs(D)<1e-10||Math.abs(X-x)+Math.abs(Y-y)<.0001)break;
       const bound=t=>Math.max(-.061,Math.min(.061,t*.0001/D));
       p+=bound((x-X)*(by-Y)-(y-Y)*(bx-X));
       q+=bound((y-Y)*(ax-X)-(x-X)*(ay-Y));
     }
     const z=face(p,q)[2],d=(1-s*s)*(1-k*k);
     // More convex than the underlying orbital hollow. Fade back
     // into the cheek at the canthi, where the wet surface ends.
     // Carry the corneal arc just past the outer third. The rear edge
     // rolls into the lid and meets the original corners at both ends.
     const cornea=Math.max(0,d);
     const bulge=(r?.593:j?.437:g?.527:.516)*cornea*(1.+.167*s-.129*k);
     const roll=a*(.038+.042*Math.max(0,s))*bell((k+.49)/.735,0);
     const lid=(k<0?.144:.232)*a*bell((Math.abs(k)-.922)/.332,0);
     return [x,y,z-.065-bulge-lid-roll];
   });
   const data=[];
   for(let i=0;i<eye.data.length/6;i++){
     const u=1-2*(i%37)/36,v=2.8*Math.floor(i/37)/24-1.4;
     data.push(...eye.data.slice(i*6,i*6+6),u,v,56);
   }
   parts["canthus"+id]={data,indices:eye.indices,food:true};
   const lidPatch=coarseDog(parts["canthus"+id],36,24,10,6);
   // Chord error on the small head would cover the eyelids.
   for(let k=2;k<lidPatch.data.length;k+=9)lidPatch.data[k]-=.186;
   parts["smallEye"+id]=lidPatch;
   // Sparse short lashes are part of the existing close eye mesh. Store
   // the lid coordinates at their roots so they blink with the margin.
   const lashes=parts["canthus"+id];
   let seed=311+id*199;
   const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
   for(let h=0;h<61;h++){
     const k=4+28*(h+rnd())/61,index=Math.floor(k),blend=k-index;
     const row=(k<10?18:19)+(rnd()<.22?1:0);
     const off=9*(37*row+index);
     const sample=q=>data[off+q]*(1-blend)+data[off+q+9]*blend;
     const u=sample(6),v=sample(7),a=1-u*u;
     const length=(g?.288:j?.239:r?.162:.253)*(.55+.93*rnd())*a;
     const width=.009+.011*rnd();
     const lean=.39+.45*u+.33*(rnd()-.5);
     const rise=.248+.29*rnd();
     const tint=.078+.301*rnd();
     const start=data.length/9;
     for(const [t,w] of [[0,-1],[0,1],[.48,-.52],[.48,.52],[1,0]]){
       data.push(sample(0)+w*width+length*lean*t,sample(1)+length*t*(rise*t-.12),
         sample(2)-.004-length*t*(1.18-.36*t),sample(3),sample(4),sample(5),u,v,56+tint);
     }
     for(const i of [0,2,1,1,2,3,2,4,3])lashes.indices.push(start+i);
   }
 }
 parts.palateDog=oralSurfaces();
 // Gums, tongue bed and every tooth stay; only the tessellation is coarser.
 if(podium)parts.podiumPalate=oralSurfaces(.55);
 parts.mouthLine=sweepDog([[-16.65,.04,-4.6,-4.62],[-15.82,1.91,-4.08,-5.64],[-14,3.12,-3.87,-6.16],[-11.7,3.49,-3.97,-6.23],[-9,3.45,-4.02,-5.83],[-7,3.34,-3.98,-5.25],[-5.8,4,-3.54,-4.6],[-3,.05,-4,-4.04]]);
 // The lower edge of the mouth and the bony shelf are swept together.
 parts.chinDog=surface(36,35,(u,v)=>mandible(u,v));
 // A fleshy root, shallow trough and rounded spoon. v follows tissue
 // along the arc, including beneath the fold that hangs over the jaw.
 const sections=[
   [.57,4.54,1.34,.421,.05],[.47,3.04,1.82,.534,.061],
   [.321,1.63,1.937,.563,.118],[.16,.527,2.018,.526,.331],
   [-.14,-.312,2.117,.498,.721],[-.817,-.903,2.143,.423,1.05],
   [-1.62,-1.269,2.096,.377,1.293],[-2.418,-1.51,1.894,.345,1.36],
   [-3.027,-1.684,1.496,.308,1.233],[-3.372,-1.832,.914,.239,1.14],
   [-3.487,-1.882,.48,.136,1.12],[-3.541,-1.907,.018,.011,1.11]];
 const soft=surface(40,32,(u,v)=>{
   const a=u*PI*2,[y,z,w,h,tilt]=catRow(sections,v);
   const s=sin(a),c=cos(a),x=s*w;
   const taper=Math.max(0,Math.min(1,(1-v)*6.6));
   const valley=bell((x-.041*sin(7.2*v))/.218,(v-.425)/.37);
   const pad=bell((Math.abs(x)-.609)/.564,(v-.45)/.312);
   const lingualFold=.294*s*s*bell((v-.572)/.292,0);
   const ridge=.028*sin(v*17.35+2.06*x)*v+.114*x*v;
   const f=h*c+taper*(lingualFold+(.079*pad-.101*valley)*Math.max(0,c))+ridge;
   return [x*(1.+.025*s*v)+.134*v*v,y+f*cos(tilt),z-f*sin(tilt)];
 });
 const mucosa=[];
 for(let i=0;i<soft.data.length/6;i++)
   mucosa.push(...soft.data.slice(i*6,i*6+6),i%41/40,Math.floor(i/41)/32,75);
 parts.tongueDog={data:mucosa,indices:soft.indices,food:true};
 for(let id=0;id<4;id++){
   const b=id===3,r=id===2,j=id===1;
   const shape=(u,v,small=false)=>{
     // Keep the same triangle count. Concentrate longitudinal rings
     // across the rim where the surface folds back into the airway.
     const theta=u*PI*2;
     const a=theta+(small?.134:.393)*sin(theta);
     const [y,w,d,z]=catRow([[-1,.023,.04,-.19],[-.91,.347,.48,-.24],[-.66,.642,.733,-.207],[-.32,.891,.924,-.135],[.147,1,1,0],[.534,.954,.926,.08],[.829,.688,.714,.21],[1,.037,.048,.31]],v);
     const x=w*sin(a),q=Math.abs(x),fore=Math.max(0,-cos(a));
     const h=y+.093*q+(b?-.062:j?.024:r?.051:0)*q*q+.018*x;
     // The alar rim folds back towards the muzzle. Set the two nostrils
     // slightly off axis, with the lateral slit continuing below the wing.
     const t=q-.479,depth=h-.089+.463*t+.554*t*t-.021*x;
     const cant=(j?.044:b?-.067:r?.013:-.039)*t;
     const channel=depth+cant+.012*sin(4.67*x+.73*id);
     // A rounded medial opening turns out into a narrower lateral slit.
     // Blend the soft cushion into the septum instead of a level shelf.
     const nostril=channel-.028+.072*t;
     const notch=small?1.12:1;
     // nasalFringe: in the pup the wing is still soft and rounded.
     // Narrower openings in profile on the poodle and the Jindo.
     const lateralBias=(j?.058:r?.028:b?-.041:.066)*sin(a);
     const flex=small?.42:1;
     // The medial wall is almost upright. The lateral corner tapers
     // into the vent below the alar cartilage, slanting towards the lip.
     const swing=sin(1.79*id+.4)*x;
     const inside=(t+.026+.084*nostril+.007*swing)/(notch*(b?.239:r?.197:j?.203:.191)*(1+lateralBias));
     const apron=(nostril+.074*t-.016*swing)/(notch*(j?.289:b?.259:r?.274:.281));
     const slot=1/(1+Math.pow(inside*inside+apron*apron,small?1.13:1.48));
     const wing=bell((q-.713)/.253,(channel+.049+.108*t+.012*swing)/(small?.158:b?.114:.119));
     const fold=bell((q-.615)/.286,(channel-.292)/.194);
     const alar=bell((q-.579)/.259,(channel+.254)/.197);
     const septum=bell(x/.224,(h-.045)/.591);
     const pad=bell((q-.373)/.268,(h+.357+.132*t)/.329);
     const vault=bell((q-.48)/.389,(h-.546)/.346);
     const skin=fore*Math.min(1,2.33*d);
     const split=bell(x/.076,(h+.593)/.49);
     // Paired cushions slope into the midline cleft. Leave the attachment
     // pole undisturbed, rounding only the exposed surface of the lip.
     const lobe=bell((q-.289)/.306,(h+.523+.079*q)/.356)*fore;
     const rolloff=bell((q-.414)/.423,(h+.373+.21*q*q)/.254)*fore;
     const ridge=bell((q-.449)/.272,(h-.685)/.264);
     const dome=bell(x/.739,(h-.856)/.216);
     const curve=bell(x/.67,(h-.756)/.44);
     const puff=(b?.066:j?.047:r?.027:.051)*curve;
     const dorsal=bell((q-.42)/.279,(h-.729)/.239);
     const root=Math.max(0,cos(a)+.33);
     const bevel=bell((h+.152)/.826,(q-.87)/.371);
     const corner=bell((h+.344)/.179,(q-.797)/.194);
     const support=Math.min(1,d*2.33);
     const web=bell(x/.241,(h+.724)/.357);
     // Fold the underside back into the philtrum, tapering the change
     // to zero at the openings. The base is embedded even at full flare.
     const tuck=Math.max(0,Math.min(1,(-h-.164)/.829));
     const roll=tuck*tuck*(b?.618:j?.489:r?.453:.451);
     const seat=bell(x/.33,(h+.89)/.274);
     const hood=bell((q-.68)/.194,(channel-.182-.017*swing)/.163)*skin;
     const shelf=bell((q-.58)/.257,(channel+.293)/.181)*skin;
     const cleft=bell((q-.832)/.147,(channel+.085)/.138)*skin;
     const narrow=bell(x/.196,(h+.664)/.327)*skin;
     const thickness=small?.45:b?1.03:r?.79:j?.92:.88;
     // The cartilage turns under at the outside end of the slit.
     // Keep the root and the contact line fixed through the inhale.
     const flare=bell((q-.756)/.223,(channel-.173)/.231)*skin;
     const crest=bell((q-.317)/.313,(h-.653)/.31)*skin;
     const cushionPad=bell((q-.382)/.28,(channel+.293)/.262)*skin;
     const rollX=(j?.058:b?.079:r?.048:.047)*flare+.017*crest;
     const lipY=(j?.053:b?.028:r?.04:.059)*flare-(b?.061:j?.037:.049)*cushionPad;
     const rise=(b?.079:j?-.032:r?.054:.061)*crest-.039*bell(x/.191,(h-.726)/.248)*skin;
     const arch=bell((q-.421)/.284,(h-.83)/.315)*skin;
     const bridge=bell(x/.29,(h-.958)/.291)*skin;
     return [x*(1+.051*alar*fore-.132*root*bevel-.037*corner+.074*lobe+.022*ridge+(b?.045:j?.017:r?-.016:.024)*skin*fold
         +thickness*(.022*hood-.047*cleft+.019*shelf)+flex*rollX),
       h-.038*curve+.017*split*support+.037*dorsal-.036*web+.047*fold*fore-.071*seat-.029*lobe+.039*dome
         +skin*(.021*vault-.019*pad+.015*septum)
         +thickness*(.033*arch-.037*bridge-.023*hood+.016*shelf+.036*narrow)+flex*(rise+lipY+.031*x*crest),
       z+cos(a)*d+.251*d*Math.max(0,cos(a))*(1+.388*y)
       +thickness*(-.077*hood-.035*shelf+.047*cleft-.036*arch)-flex*(.067*flare+.041*cushionPad+.018*crest)
       +skin*((small?.337:b?.765:r?.672:j?.659:.643)*slot+(small?.13:.214)*wing-(small?.039:.119)*fold
         +.062*split-(small?.036:.069)*alar-puff-.078*septum-.048*pad-.049*vault)
       +.031*corner+.169*bevel*root-.064*web+roll-.082*lobe+.023*rolloff-.031*fore*ridge];
   };
   parts["leather"+id]=surface(72,44,shape);
   parts["smallLeather"+id]=surface(16,10,(u,v)=>shape(u,v,true));
   // Full nostril and pad shape, at a resolution that still resolves on a phone.
   if(podium)parts["podiumLeather"+id]=surface(38,24,shape);
 }
 // Pinna: an asymmetric curved shell with a recessed concha and rolled helix.
 // Fold the front wall inward and leave the back of the pinna convex.
 // The open side of the ear faces -Z. Sweep a wide lobe at the root,
 // a scrolled inner rim and a shallower outer fold towards the apex.
 const shell=surface(48,33,(u,v)=>{
   const a=u*2*PI,[y,w,d,x]=catRow([
     [-.28,.066,.082,-.24],[-.129,.72,.57,-.19],[.047,.99,.653,-.068],
     [.23,.979,.594,-.006],[.422,.822,.474,.023],[.65,.552,.34,.07],
     [.852,.28,.181,.164],[.956,.127,.088,.226],[.99,.057,.041,.253],[1,.007,.009,.267]],v);
   const t=sin(a),f=cos(a),bowl=Math.max(0,-f);
   const bay=bell((t-.015)/.71,(y-.415)/.375);
   const fold=bell((t+.535-.15*y)/.187,(y-.16)/.273);
   const edge=bell((t-.745)/.16,(y-.475)/.433);
   const bar=bell((t+.32-.46*y)/.219,(y-.218)/.164);
   const lobe=bell((t-.48)/.23,(y-.159)/.082);
   const down=bell((y-.067)/.226,0);
   const arch=.113*bell((t+.73)/.206,(y-.542)/.37);
   const hollow=(1.236*bay-.452*fold-.461*edge-.29*bar-.283*lobe-arch);
   const inward=.181*down*(1.+.44*f);
   return [x+w*t*(1.-.154*down)-inward-.041*fold*bowl,
       y-.078*down-.021*edge*bowl,
       d*(f+bowl*bowl*hollow)+.219*y*y-.27*t*w+.057*down];
 });
 parts.shellDog=comb(shell,3556,57,.123);
 // Result-screen ears: coarser cartilage, about half the hairs, each a little broader.
 if(podium)parts.podiumShell=groomPinna(coarseDog(shell,48,33,28,20),"alert",true,.55);
 parts.smallEar=comb(coarseDog(shell,48,33,16,11),0,57,0);
 parts.wingDog=surface(32,27,(u,v)=>{
   const a=2*PI*u,[y,w,d,x]=catRow([[-1,.018,.024,1.12],[-.925,.32,.48,1.11],[-.73,.527,.776,1.22],[-.4,.692,.961,1.29],[-.028,.713,1,1.246],[.32,.693,.973,1.146],[.65,.818,.929,.901],[.864,.853,.706,.547],[.966,.627,.46,.177],[1,.07,.12,-.13]],v);
   const z=d*cos(a);
   const crease=.233*bell((z+.53+.16*y)/.226,(y-.21)/.79);
   const hem=.105*sin(z*6+y*1.9)+.044*sin(z*9.6-y*4.1);
   return [x+w*sin(a)*.869+(hem-crease)*d,y-.051*z*d,z+.207*y+.13*y*y];
 });
 parts.fringeDog=comb(parts.wingDog,2810,52,.268);
 if(podium)parts.podiumFringe=groomPinna(coarseDog(parts.wingDog,32,27,20,17),"wool",true,.55);
 parts.wingDog=comb(coarseDog(parts.wingDog,32,27,12,9),0,52,0);
// Retriever ears drape across the temple and narrow below the jaw hinge.
 // The leading edge doubles over. The trailing edge is softer and feathered.
 const feather=surface(40,32,(u,v)=>{
   const a=2*PI*u,[y,w,d,x,sweep]=catRow([
     [-1,.016,.025,.797,-.53],[-.942,.168,.303,.878,-.44],
     [-.803,.251,.501,.962,-.316],[-.618,.311,.723,1.02,-.203],
     [-.338,.358,.912,1.074,-.067],[-.036,.397,1.034,1.092,.019],
     [.27,.459,1.085,1.036,.108],[.537,.549,1.017,.913,.122],
     [.756,.615,.917,.669,.162],[.931,.517,.678,.32,.151],
     [1,.045,.137,-.106,.18]],v);
   const z=d*cos(a),lead=-.541+.131*y;
   const tuck=.202*bell((z-lead)/.214,(y-.118)/.851);
   const fold=.151*bell((z-lead+.23)/.233,(y-.36)/.556);
   const whorl=.51*sin(3.82*y+2.41*z)+.72*sin(4.51*z-.562*y);
   const lock=.065*sin(z*6.78+y*1.8+whorl)+.032*sin(z*16.47-3.8*y-.86*whorl);
   const roll=bell((y-.772)/.196,(z+.17)/.82);
   const forward=bell((y+.12)/.752,(z+.711)/.37);
   const hem=bell((y+.821)/.227,(z+.187)/.641);
   return [x+w*sin(a)*.858+(.53*lock+fold-tuck+.063*roll)*d-.087*hem,
     y-.132*z*d+.027*d*sin(7*z+1.42*y)-.039*hem+.034*roll,
     z+sweep-.078*sin(2.63*y)*d-.082*forward+.131*hem];
 });
 parts.retrieverEar=comb(feather,4730,52,.287);
 if(podium)parts.podiumRetriever=groomPinna(coarseDog(feather,40,32,24,20),"gold",true,.55);
 parts.foldEar=comb(coarseDog(feather,40,32,14,10),0,52,0);

 const seated=surface(32,28,(u,v)=>{
    const [y,z,w,d]=catRow([[10,-12,.1,.1],[14,-12,3.06,4.11],[18,-12.14,4.12,6.11],[22,-12.67,7.12,8.71],[25.16,-13.62,7.73,9.42],[28.34,-14.89,7.13,8.91],[31.55,-16.29,6.68,7.47],[35.86,-17.64,5.1,5.8],[39.1,-17.86,.05,.05]],v);
    const a=2*PI*u;
    return [w*sin(a),y,z+d*cos(a)];
 });
 parts.seatChest=comb(seated,2780,68,1.45);
 // Sweep a thin ribbon from under the knot, around a return fold,
 // and back under the knot. Its inner wall is part of the same surface.
 const bow=surface(26,28,(u,v)=>{
    const a=2*PI*u,t=PI*v,q=sin(a),turn=sin(t),c=cos(t);
    const length=4.76-.43*q*q+.231*q+.108*sin(q*5.2+.87*t);
    const size=.69+1.246*turn;
    const pinch=.334*sin(5.46*q+.46*t)+.106*sin(9.61*q-.723*t)+.127*q*turn;
    const fullness=.966+.173*q+.094*sin(q*4.28);
    const dx=length*c,dz=-2*fullness*cos(2*t)+.249*c;
    const off=.079*cos(a)/(hypot(dx,dz)||1);
    const x=.504+length*turn+dz*off;
    const y=q*size+.429*turn+.163*sin(2*t)+.136*q*turn;
    const z=-fullness*sin(2*t)+.249*turn+pinch*(1.-.57*turn)-dx*off-.187;
    return [x,y,z];
 });
 const fabric=[];
 for(let i=0;i<bow.data.length/6;i++)fabric.push(...bow.data.slice(6*i,6*i+6),sin(2*PI*(i%27)/26),Math.floor(i/27)/28,67.24);
 fittings(parts);
 parts.smallTongue=coarseDog(parts.tongueDog,40,32,10,8);
 parts.ribbonDog={...bow,data:fabric,food:true};
 // The two silk ends fold away from the knot. A shallow elliptical
 // section gives the selvage a front and a back even when seen edge-on.
 const tie=surface(18,16,(u,v)=>{
    const a=u*2*PI,c=sin(a),cut=v**5*(.71*Math.abs(c)-.49);
    const h=1.07*v+.53*sin(2.16*v);
    const wave=.36*sin(4.87*v+.72*c)-.4*v;
    return [c*(.67+.22*v)+h,-v*4.28-cut+.12*c,
      wave+.13*cos(a)+.21*c*c-.262*v*c-1.13*v*v+.169*sin(5*c+2.8*v)*v];
 });
 const cotton=[];
 for(let i=0;i<tie.data.length/6;i++)cotton.push(...tie.data.slice(6*i,6*i+6),sin(2*PI*(i%19)/18),Math.floor(i/19)/16,67);
 parts.bowEnd={...tie,data:cotton,food:true};
 parts.smallRibbon=coarseDog(parts.ribbonDog,26,28,10,10);
 parts.kerchief=surface(52,12,(u,v)=>{
   const a=2*PI*u,drape=Math.pow(Math.max(0,-cos(a)),10);
   const nape=Math.max(0,cos(a));
   const y=v*2-1-(1-v)*drape*1.76+.14*sin(a*3)+1.17*nape*nape;
   const w=1+.032*sin(v*11+sin(3*a))+.025*sin(5*a+v*3)-.032*y;
   return [w*sin(a),y,w*cos(a)+.055*nape-.07*drape];
 });
 parts.smallMouth=coarseDog(parts.mouthLine,28,21,10,6);
 parts.smallChin=comb(coarseDog(parts.chinDog,36,35,10,6),0,60,0);
 parts.chinDog=comb(parts.chinDog,1340,60,.92);


}
// Width and height describe the complete jaw cross section, from the
// symphysis to the hinge. The edge of the lip rolls over its top third.
const jawRows=[[-16.46,.05,-5.063,-5.14],[-15.67,2.309,-3.994,-6.262],
 [-14.1,3.212,-4.23,-6.834],[-10.93,3.87,-4.1,-7.04],[-8,4.12,-3.49,-7.04],
 [-4,4.62,-2.79,-6.972],[-.5,4.12,-3.2,-6.97],[2,.1,-5,-5.08]];
function mandible(u,v){
 const [z,w,top,base]=catRow(jawRows,v);
 const a=u*2*PI,c=cos(a),k=sin(a);
 // Soft fold under the junction between the lip and the fur.
 const roll=Math.exp(-(((c-.25)*5.4)**2+((z+12.2)*.253)**2));
 return [-k*w*(.961-.039*roll),.5*(top+base+(top-base)*c),z];
}
// The mouth is one indexed draw per close dog. The interior spans both
// jaws. The gum roll and the lower lip use the same pivot as the chin.
function oralSurfaces(q=1){
 const data=[],indices=[];
 const R=n=>Math.max(4,Math.round(n*q));
 const add=(mesh,n,k,zone)=>{
   const start=data.length/9;
   for(let i=0;i<mesh.data.length/6;i++)
     data.push(...mesh.data.slice(i*6,i*6+6),(i%(n+1))/n,Math.floor(i/(n+1))/k,zone);
   for(const i of mesh.indices)indices.push(i+start);
 };
 // z, width, upper roof and lower bed relative to the jaw pivot height.
 const rings=[
  [-16.416,.017,-4.58,-5.14],[-16.04,1.52,-4.21,-5.46],
  [-15.04,2.69,-4.14,-5.55],[-13.31,3.17,-4.16,-5.44],
  [-11.24,3.7,-3.89,-5.33],[-9.85,3.84,-3.53,-5.12],
  [-8.48,3.68,-3.32,-4.72],[-7.21,3.53,-3.15,-4.32],
  [-5.4,3.06,-2.99,-4.25],[-3.68,0,-3.7,-3.74]];
 add(surface(R(28),R(27),(u,v)=>{
   const a=2*PI*u,c=cos(a),[z,w,roof,bed]=catRow(rings,v);
   return [-w*(.912+.079*c*c)*sin(a),.5*(roof+bed+(roof-bed)*c),z];
 }),R(28),R(27),70);
 for(const side of [-1,1]){
   // Follow the actual jaw as it tapers towards the incisors, then
   // feather the outer edge into the hinge under the masseter.
   add(surface(R(12),R(32),(u,v)=>{
     const a=side*2*PI*u;
     const R=sin(v*PI),rise=.621-.242*v+.087*cos(v*PI*2);
     const [x,y,z]=mandible(-side*Math.acos(rise)/(2*PI),.037+.553*v);
     const h=.011+.177*Math.max(0,R)**.7;
     return [x+side*(h*cos(a)+.056*R-.082-.43*v**5),y+h*1.35*sin(a),z];
   }),R(12),R(32),71);
   // A thin upper rim tucks into the whisker pad and curls up at the back.
   add(surface(R(10),R(23),(u,v)=>{
     const a=side*2*PI*u,[z,w,roof,bed]=catRow(rings,.094+v*.711);
     const fold=.64+.36*cos(7.48*PI*v+.36*side);
      const r=.071+(.135+.061*fold)*Math.abs(sin(v*PI))**.68;
     return [side*(w-.24+r*cos(a)-.71*v**4),bed+.221+.36*v+.118*fold+1.31*r*sin(a),z];
   }),R(10),R(23),72);
   // The tips are rounded and individually swept. These teeth sit in
   // shadow behind the soft upper lip when the dog pants.
   for(const [x,y,z,rx,rz,len] of [
     [2.275,-4.785,-14.24,.29,.362,1.116],[2.673,-4.654,-13.37,.214,.295, .752],
     [2.893,-4.626,-12.52,.234,.379,.79],[3.058,-4.511,-11.53,.274,.393,.722],
     [3.271,-4.19,-10.56,.232,.401,.629]]){
      add(surface(R(10),R(8),(u,v)=>{
        const a=side*2*PI*u;
        const canine=len>1.;
        const taper=canine?1.-.246*v:.992-.117*v;
        const r=.036+taper*Math.sqrt(Math.max(.0001,1.-v*v*v*v))*(1.+.051*cos(3*a+.19*z));
        const cusp=canine?0.:.111*sin(a)*sin(a)*v;
        return [side*(x+rx*r*cos(a)-.167*v*v),y-v*len+cusp,z+rz*r*sin(a)+(canine?.232:.087)*v*v];
      }),R(10),R(8),73);
   }
 }
 return {data,indices,food:true};
}
// The baked half skin has a welded sagittal seam. Average face normals after mirroring.
function reflectSkin(points,faces){
 const data=[],indices=[],mirror=[],read=(s,i)=>parseInt(s.slice(i,i+4),16);
 const coord=i=>(read(points,i)<<16>>16)/512;
 for(let i=0;i<points.length;i+=12){
   const x=coord(i),y=coord(i+4),z=coord(i+8),id=data.length/6;
   data.push(x,y,z,0,0,0);
   mirror.push(x===0?id:id+1);
   if(x!==0)data.push(-x,y,z,0,0,0);
 }
 function triangle(a,b,c){
   indices.push(a,b,c);
   a*=6;b*=6;c*=6;
   const u=data[b]-data[a],v=data[b+1]-data[a+1],w=data[b+2]-data[a+2];
   const x=data[c]-data[a],y=data[c+1]-data[a+1],z=data[c+2]-data[a+2];
   for(const j of [a,b,c]){
     data[j+3]+=v*z-w*y;data[j+4]+=w*x-u*z;data[j+5]+=u*y-v*x;
   }
 }
 const right=i=>data[mirror[i]*6]===0?mirror[i]:mirror[i]-1;
 for(let j=0;j<faces.length;j+=12){
    const i=read(faces,j),k=read(faces,j+4),m=read(faces,j+8);
    triangle(right(i),right(k),right(m));triangle(mirror[i],mirror[m],mirror[k]);
 }
 for(let i=3;i<data.length;i+=6){
    const d=hypot(data[i],data[i+1],data[i+2])||1;
    data[i]/=d;data[i+1]/=d;data[i+2]/=d;
 }
 return {data,indices};
}

// Interpolate the sampled coat radius along the scarf's bias. Position and
// normal are evaluated on the same folds; selvage coordinates stay attached.
function fittedScarf(){
 const mesh=surface(80,19,(u,v)=>{
   const a=2*PI*u,h=cos(a),front=Math.max(0,-h),back=Math.max(0,h);
   const drop=Math.pow(Math.max(0,-cos(a-.061)),7.7);
   const bias=.18*sin(2*a+.72)+.172*sin(a)+.109*front*sin(6*a+1.72*v);
   const offset=(v-.5)*(2.84-.83*back)-2.96*(1-v)*drop+bias;
   const x=Math.acos(Math.min(1,Math.max(-1,h)))*36/PI;
   const y=(offset+4.8)*22/6.8;
   const i=Math.max(0,Math.min(35,Math.floor(x))),j=Math.max(0,Math.min(21,Math.floor(y)));
   const R=k=>neckRadius[k][i]+(x-i)*(neckRadius[k][i+1]-neckRadius[k][i]);
   const r=R(j)+(R(j+1)-R(j))*(y-j)+.519+.082*sin(a*4+v*11)+.118*sin(11*v+1.38*sin(a*3));
   // A broad rolled edge gives way to smaller folds on the bias.
   const roll=Math.exp(-(((v-.816+.043*sin(4*a))/.112)**2));
   const bunch=front*(.1+.074*cos(a*12+v*4)+.097*sin(17.*v+sin(a*8)));
   // Turn both hems back into the coat. A hollow sheet would show the sky
   // through the collar in profile, particularly on a short coat.
   const hem=Math.min(1,Math.max(0,Math.min(v,1-v)*9.5));
   const fold=.139*sin(6*a+.91*sin(13*v+2*a))+.089*sin(9*a-5*v);
   const tuck=.112*cos(3*a+9*v);
   const edge=r+(.247*roll+bunch+fold+tuck)*hem-.85*(1-hem)**2;
   return [sin(a)*edge,28.71+offset+.477*h*edge,-14.68-.42*offset+h*edge];
 });
 const data=[];
 for(let k=0;k<mesh.data.length/6;k++)data.push(...mesh.data.slice(6*k,6*k+6),k%81/80,Math.floor(k/81)/19,62);
 return {...mesh,data,food:true,rig:true};
}
// Rest coordinates and topology baked by body.py at 1/512 unit precision.
function canineSkin(){return reflectSkin([
 "00001A27E7C900B41A3EE72300001A3CE6ED01451A34E7E301441A21E8E300001A0AE938000019FCEAAA014A1A12EA46000019FAEC1C01491A0CEBB9000019FE",
 "ED8E01481A0DED2900001A07EF0C013E1A11EEA100001A12F02501011A1DF03700EF1A2EF15E01B11A38F0D500001A24F11B00001A35F1DC00001B4EE33501C9",
 "1B50E30100F31BA9E23000001BB0E24900001AC7E4E001701AF0E48800001A64E66801771A99E5FF01A41A5BE77201941A57F1D100001A67F30201B61A8FF324",
 "00001ABFF4C2017C1AC6F46300001B1FF63D013F1B0AF5AC00001B64F73D013A1B69F70600001BA9F80D01961BB0F7CE00001C97E06601A61C87DFEF00E81D19",
 "DF5B00001D2FDF8300001BF4E1AF017E1BFBE13101A01C06F8C000001C09F93600001C7BFA8E013C1C5DF9FD00001CCDFB91013A1CD1FB5900001D17FC650199",
 "1D20FC2700931EC9DD50018A1E10DD8601741ED7DCAF00001E84DDCF00001DCADE7501A41D65DE6101A21D74FD1200001D73FD8200001DDFFEE0013B1DC5FE4C",
 "00001E30FFFF012D1E3EFFEB00BC1E81012301A91E8400AD00001E6A00E400001E97019700001E66117F01D71E491162011A1EA4109900001EA510B200001DF9",
 "130201441E0B126C00001DA2146F01981D9C13BC00001D6815DC01571D67152D00001D44174801311D44169800001D3918B5011A1D34180700001D4C1A270156",
 "1D3B19A600001D861B9E01781D6C1B3E00001DE31D1201751DC71CB500001E2D1E0A01141E2E1DFB00001E8B1EEC01D31E931EE100C2200EDBED01E11F5FDBD8",
 "01852054DB3100001F9DDC9B00001EEFDD59017F1EC1019D00001EEB02D201AF1F1B02FE00001F4A048E01771F56043C00001F8F0605013C1F87057700001FC4",
 "078301621FC806F900001FDC089600F91FE508AC012E1FF709C301A32006095500001FEA09FF01461FF70A6A01791FE70B8C00001FC80BBF00001F870D360175",
 "1FAC0CDF00001F2F0EB101751F510E4900001ED80FF601731EEE0F9701731F051FCD00001F17201200001F8420E001171F8C20D10000201221B201D02026219E",
 "00E7213EDAD001F120ECDA7E013521EEDA2B00002123DB3200002071DBDB01E820170A26011820B72280000020A8228A0000215A235201CB2177233F000021F1",
 "DA7A000022BDD9F301542302D982011A2217240400002201240B000022D724BE01CB22F524A900E02430D91E01BB238ED90901642485D8C3000023F2D9630115",
 "23AD255B0000239D25650000244125D10170248E25E2000024C8D8FD0000258ED899017325CCD84600002570267F01D125962667000026E6D81F0150274CD7D1",
 "0115265A26E90000263C26F0000026FE273801752764274100C82867D79D01B127D0D797015E28C6D76300002835D7C00000284127A2017F28A727A0000028ED",
 "D781000029CED71E01782A17D6F3000029B927FC01782A1527EC00002B18D69D017A2B58D68300002B39282E01762B8C281200002C3CD62101C92C42D62C0113",
 "2D1FD5C000002D13D5BF00002CAE283601732D02281200002DF1D558019C2E66D53900002E20281601732E7627E800002F33D4C3019F2F68D4BF0140302BD45D",
 "00002FF8D46200002F9327CE01732FEB2796000030DFD3FA0171317FD3C8000030F8276201753139272A00003227D36401833261D35F012D3317D2FF000032E7",
 "D3040000323326E001143303267601CB321226C7000032FA268D00003418D277016F341DD288000033DE26250167345425DA00003550D1E0010335C4D1B80000",
 "3619D19201773515D21700EE357E25750135360B252B01F5352E256B0000352625A001FF3608D1C5012136E3D16500003702D149000035F12550000036C024E1",
 "016E36F8249D0000381AD10F01763877D11C000037EB240F01123895234D01CD37E023EC0000389C23600000399BD0DB018039F6D0F200BB39D5214401673A08",
 "20CE01C039AA21800000394E2233000039D0215301A63912227D00003B0FD0C4017C3B6AD0DD00003B401D0600F13B6B1C4501AC3B471D0D00003B681C430000",
 "3AD61E8001793AF51E2700003A7C1F98014C3A711FB400003A1B20A300003C83D0B5017C3CDCD0CE00003CBC018200EE3CD3007B01C43CA4014400003CD600A6",
 "00003C96031C01723C8602C900003C78048701733C67043800003C5F05F601783C4C05A500003C48076B017C3C34071800003C3208E3017A3C1F088C00003C1D",
 "0A5A017B3C0A09FA00003C0D0BCC017B3BF80B6700003C030D3C01783BED0CD800003BFF0EA901773BE80E4600003C00101301773BE80FB500003C02117E0177",
 "3BEB112800003C0412EC01733BF0129700003C04145B01713BF5140400003C0115CC01713BF8157300003BF6173C01703BF416E400003BE218AC01703BE81853",
 "00003BBB1A2C01723BCA19CB00003B891B89017D3B951B6300003DF7D0A401783E4FD0BA00003E14F63301123E5EF55001C63DFCF61400003E5EF57500003DBF",
 "F7A301773DB6F74A00003D8CF91201793D7CF8AF00003D6BFA87017B3D5BFA1F00003D4FFBFA01793D40FB9300003D2BFD6D01453D2CFCD300003D04FED70193",
 "3D01FE1F00003CE7FFFB01423CE8FF7600003F68D09101763FBFD0A600003EE4F46D00F93F84F36401CC3EE2F42600003F8BF36A000040D8D08201754130D099",
 "00004022F2A7010F40C1F1F8013A4002F2BD000040EAF1DA00004249D07D017442A1D0980000419AF13A01224245F0A201344174F14E00004279F08B000043BA",
 "D08801744411D0A700004336EFF8015043E9EF65019B4301F00000004412EF650000452AD0A601744582D0CD000044ECEEC2010745CFEE0601CB44D4EEA90000",
 "45B6EE2E0000469CD0DD017546F9D10C00C146B0ED5C0123473EECD101DC467AED5900004665EDA100004811D130017A485ED16400004717ED09000047D5EC56",
 "0146480BEC110000497FD19E01A6495ED1B3000048C7EB7000FE4967EAC9013448AAEB8300004994EAA900EB4A41D1EC00004A47D1E100004B00D23A01764B1B",
 "D26A00004AD1E93F011D4B6BE87001AE4ADDE8FE00004B6AE89000004A03EA2F01734A2BE9DB00004C58D2EE01A34C4AD30A00004C19E7A7011B4CB9E6C301D5",
 "4C06E78100004CBEE6DC01564D21D38C00004D21D36200004DF0D411019C4DFAD44000004D62E5EF00F94DF8E50C01D34D5DE5B300004DFFE51701704EAAD4E4",
 "00004EB4D4B700004F62D580018C4F67D5B400004F0DE354010F4F8BE26201CE4F20E2E700004F8CE28000004E5AE48601844E79E41C015D4FE0D65A00005023",
 "D6920000509BD760014C5085D78F000050F5D844018F50EDD89300C250F4DF170166510FDE6501D450C9DEFD00005093E01F000050F2DF3C0182506BE0460000",
 "4FE1E1CB01964FF4E153015D5121D93300005144D96E00005172DAD10176514BDA6A00005171DC4F01485164DBB100005154DD6A0173513CDD2C0000511EDE72",
 "01F31A41E8B1022F1A3EE9F202361A38EB6202341A36ECD2022E1A35EE43020A1A38EFB002011B9FE1D303161B6FE1EB02BE1BB4E11A03121B27E35402E11AF2",
 "E48E02DF1AB8E5FE02E61A8CE77002E41A6FE90B03171A72EAB4031A1A78EC2503161A7AED93030F1A7DEF0302D21A7FF088031C1AB4F1C402E91AD2F2F702B4",
 "1AFBF43102A81B5AF5CD02521B9DF71F03291BB0F68901E81CF4DEEF03101C87DEFE02AF1D18DE2402E31BFCE04C02FE1BFCF79502E31C50F8C502AA1CB4FA21",
 "02571D0AFB75032E1D1BFAE502751D2D1491031D1CCD144E02F41D0B13B002311D1915D603141CA4152C01F81D0E174A02F01C94169C01EE1D1418C003041C8D",
 "1849023D1D2419FB02F31CD119C903061D091AC403101DAADD26026F1E7DDC7002FF1D6AFBEB02E41DBFFD1502B11E21FE7802691E73FFDD033A1E87FF4302E9",
 "1E02115002B01E72107902B01DA0126F02AE1D481B3E02E31DA81CB6028F1E261DF503481E8F1EE702B61F00DBBC02A71FCBDB1303041EC9004B03101F25019A",
 "02AC1F42029802D71FA1041602631FC905B802541FF706FA03062016063D01ED2003082F01F220050B31028C20060C3002EC1FD70D1402B11F770E1903001EF6",
 "0F5102E81F161FC3028D1FA620BE0346204221800314206DDA6302BB2191D9C8031E204E075A02B520550904030A206F0A4102EF203A0B8F029120DB225F0337",
 "21A22313026322B5D92D0363225AD92102B02344D8D9028C224823E30334233F248402E42453D870026423DE253C02EC24D525B3030525FDD7EB0320260E2649",
 "0265270ED7A5032026EFD7A002BE27AED784026926A526CB02F027BE270D02AD28D9D74902B828DB276D02E22A0BD6FF02EF2A122797030B2B84D6A202F02B82",
 "27BD02F22C85D640029E2D4BD5DE02EB2CF027BE02E12E5BD57702EF2E6A279502652FFDD49A02E42F56D50C02DF2FE727480362305CD4B602A530F3D43D02BE",
 "311826F6023332F6D33602EC326FD3A902B632BF264A02F231AB26B403213374D33C02A5342DD2C402DE341425AE02EE35AAD23002BA35B72505031134C5255A",
 "02FE367BD1E002763723D18C02E436E2246302F1389ED1670284387A232B033E37B123C702B93A21D12E028D3A1320A9034139A9216402E33915224602EB3B59",
 "D12C01FB3B6A1C7E02BE3B551D1303113B0B1E1A02E23A851F8B02ED3CCCD11A02513CD2FEED02B03CDBFDE203573C9CFE7202E43C8B001601DE3CC9FFFC031D",
 "3C51019302E43C4102CC02E43C23043C02E93C0805AD02EC3BF1071E02EA3BDC089102B73BD809C603073BB40B0102D63BB30C8002CD3BAE0DEE02CC3BAD0F5F",
 "02F73BA8110602E23BBA129A02E53BCA140E02E33BDB157E02E13BE716EC02E03BE6185C02E13BD419D202E93BAA1B4802F33B791C7802EA3E3DD105026C3E42",
 "F509033C3DBCF5C602AE3D86F71102FD3D34F85902D23D20F9C902C33D0DFB38028F3CFAFCC902EA3FAED0F101E63FDBF2D002CB3FFDF24C02FB3F36F3250328",
 "3E8AF40B02EB411FD0E40209411AF17C02E4417CF0DD03424091F18202EB428FD0E302544246F06B02AF42FEEFC303604220F02C02EC4400D0F402D443DCEF1B",
 "02EB4575D11B02C24566EDF6030B4484EE9302E946E5D15B027A473CEC8603414634ED2802F2481AD1A501F74874EB8D02C148A5EB18034047C7EBC10298491E",
 "D1D201E849F0D1F102FB49B3D23302014967EA9602AE49E0E9D503344938EA5102FC4B25D2D702934B53E82703274A91E8CC02A34C22D33702074CA3D351031D",
 "4C8ED3B802AD4C75E6A602E84BD2E76702AB4DA7D45302524E30D49C03254E3BD519020C4DFBE4C102C54E30E41403014DB2E4B2032E4D04E59E02D64F1ED5FC",
 "024E4FA5D65403344F97D6DB023D4F87E20402DD4FADE14E034B4F3CE1D702E84EA0E33D02CE500AD77402D3509ED8EE024350FDD95E030950DCDA0A023E5108",
 "DDB502B2510DDCC7033250B9DD6D02F05086DED202E6501AE01E027A5114DA4702835125DBAD04AB1B55E1B503F51BA1E0BD04161B20E2E104681AC9E437042F",
 "1A9AE5AE04191A7FE718040F1A78E887044A1A88EA2D04581ABEEBC404561AE6ED3604201AE0EE7304681B11EFF304301B15F187041A1B3AF2F303D91B68F474",
 "03C21BA6F5A304811BCCF4F303C81C11144504591B4113FC04331BDD134103CC1BCC15E104501B04153403CD1BD5175A044D1B0416A904021BD8189404591B2D",
 "180704671B77191B04AE1C5BDEC903ED1CF4DDC904521BE4DFE304481C05F60504891C84F74D03E21CB1F8D203C71D09FA09048C1D2CF95E03C91D6D11630473",
 "1CB1116804761D4310AB03B41CB512DF04551C44123503F41C22199F03991D141BA603FC1C831AF3044A1CD81C1E03751EB3DBC504901E11DC48048B1EFEDB53",
 "04831D52DD21044C1D6EFA6504851DF2FBA203E21E22FD2303CB1E7AFE5F048B1E9FFDAF03D01E411021049D1DE20FD904701E8A0F4E03E11D571C9704551DD5",
 "1E1704781E811F2603D41FA2DACD04881FB7DAAA04282072DA33044C1EDCFEBB04881F57FFF504121F7A015A03CF1FB802D203C81FFD041004762029034E0366",
 "200D0533035E20180CBC042D1FF70D5804551F590E4A043D1F061FCA03F91FAE20B304B320452175045321A8D98C04722065044E044A209E05DE045920D80753",
 "041A20D90893045120EF0A24044520A60B76045720460CAA03FA20FC2240049F21D82301047C2277D919041C2333D8C403CA227923B8047D2349243104232477",
 "D854035C242E2528045A243924DD048E257FD824041C24E0255C044E25AD25BC039A2780D794046226F6D7E00363271626AD04872728264C0464280FD7AE03C4",
 "288FD771040327EE26C4040C28E72707040E2A0DD73B047A2A73272C047C2B7CD717042C2BB2276303982D3AD62604322CD1D692045D2CF1274F04782DD5D643",
 "03FE2E77D5CB04622E90272404522FF7D54803E5301426F9045E30DAD4E103D0316ED461039430FA26CD0432315F267B046F306126C1047932B1D41B044B32DE",
 "25DF03DD3440D31D045433E6D38203D9340F257A041E349C253404D833B2256D04B534D7D33904433573D2C8044735A124BC038C3779D1CB040D36C3D2370435",
 "36CA242F03FC3889D1BF04AF3831D22604213839231A0464376923C404933936D1E903E739C8D19403F73A1220A304B039992160045138FE223504143B4FD18B",
 "03E23B710BDC04183B6D0AB904C53B1A0B4D049A3B1F0CDF03CC3B6E0D4304963B1B0E5003C33B6C0EAF04963B210FC503C83B6D102004953B35112503F73B69",
 "1156047F3B4D121803F73B561D5E04B53B0E1E6004583A8D1F90041E3CC2D17B03DC3CDFF93904193CE1F82F04CB3C8BF8A804993C86FA2B03BD3CD4FA8B048A",
 "3C72FB9903953CC7FBF9044E3C64FD2F03493CC4FD2A048A3C27FEB0041E3C34FFB3046F3BEF010604423BDE027704343BC603E3042A3BB1055A041D3BA106CE",
 "04133B90084103EB3B8809C003F33B7B126804453B8C13EF04553BB3158704563BD316FB04543BE5186A04553BDE19E1045C3BBC1B5604573B8A1C9104293E35",
 "D16A03723E21F49E04263E49F3D104883DD6F456049A3D3EF59503F73D1AF71704353FA6D15A040F3F88F23604133EC2F32A04404117D150040B4106F0C5042F",
 "4038F16E04444288D152042F42BAEF60047641B4F002043D43FAD16103CF43D4EECA04174462EE3D04CF4365EE9C042C456CD1830431453BED8A041246B1D1B0",
 "03FD46B6EC68042845E7ED0A04024783D1D7036E4871D1E204664827D23E03FF4838EAF8042D476CEBAE046C49A5D2CA03F949A0E97D042448EDEA2E042E4ABB",
 "D31C03934B8DD34204864B2CD395039F4B84E76C046D4B92E6D604804AE8E79D04944A2FE871048E4C3AD44603C24C49E65204284CBCE56904D14C17E5CA043A",
 "4D37D4D9046B4DEBD5A303F94DEBE3B704054D47E4B104354E8DD63F044E4F33D75103E74FB1D7AF04A84F85D84C03B24F9FE0B004354FB4DFD504994F4CE041",
 "04A54EC2E17B04234E77E2A304105000D8B5041C5056DA27035350DADAFB04365065DBC1033B50E8DC0C04845025DD1E041A5010DEA3059A0065143306340000",
 "141A05DC0044136C0611000014BD059F00FDE38805CE00A0E33605D000F1E28905CF00B1E3D4058000CB13250635008012A605D900FA1242055E00F41444061B",
 "006B156A059400E4153B060800D31612058801A4E31405A7018CE1FD05B00110E459059C0193E45005D00173E4F0055A018912D005EF018C11EB0543018D1414",
 "0573018D154A05D10160162805940230E21905E701C4E17806080245E14D057C0248E31B05960258E42005D30212E5160553024212BE0607025111B405380248",
 "1412056F0245155005BD0214163605A802C4E1CD063602FDE145058D02D7E2F005A802F6E41805C702A8E4D6056702FB12B80619032111C9054002E313DD057E",
 "0303151605BB02BE161C05BD033FE22605AC0347E34705950388129C061D03B71232057F038A13DC05B1039514F405C0034115BF05DE03E912F505F903FA1400",
 "05A214E6174105D2143116EB05B814B3164605B114D9186905D1141817E405CE146C18D20591162D145005D4157713FE05C016261351057C15C515EC05C5150B",
 "151F05651613172E058B15E8188805BA155D19520586176912EC05D216C4127105C817A811D2054017871440052F174F157B0528174D16E805491755186005AA",
 "165219B30589175619B105C417261A62056D1949E7A205CE188EE73F05A7190FE6B305C718A2E800058B18C911B405EE185E110F05DD194E10BD052C18FF12D4",
 "050018C8141004E118C6158004E018CD16F0050618CE1862055F18DB19EF05BB18531ABF05411A37E51105DB19C9E4C105C51A36E424051419EEE67105C0196B",
 "E59D04C51A1FE7B10598193FE8C404FC1A07E90A053F1A52EA6F05E8198EEA3C05F61A2CEB25054C1A3D117605B71A991080050919FE126E04AF1A3F13E80499",
 "1A0E158604981A1F16FB04B01A5B188505021A4519E205A919681B1805731A7C1B5205D01A211BD305FE1B55E1AB05661B94E0C505B81AD7E2EC059B1AB1EBAC",
 "05891B19ECF905831B61EE8E057C1B97EFFB06021BCAEF4305391B8EF12C050D1BA1F29B04DD1BC2F3F104FA1BD3112B059D1BBF102B04A61B3212B104921B77",
 "19FF04D91BCD1B73060D1AFA1CC005751C001CC106111BC01D66061F1C7CDEFB05601CE8DDE005C61BE9DFFD06271C07F05405D41BFEF1C705F81C4DF3230584",
 "1C57F4C105761CACF62A056D1CF5F739060F1D2BF69305021D10F84705321CD4101405B91C5D0FB8059C1D6F0F3F04BA1CEC1CE706221C7D1E1A05521D0E1DCA",
 "05E61D5C1EB905F11E43DC6805921EDADBB005BE1D88DD2D06011D6DF77005B81DBEF8EF05741E14FA7C05661E65FB8A06091E9AFAE604FD1E83FC9805651E95",
 "0EB105321EBF1FC705851E1D1F45064A1E69201804FA2037DA6705981FDCDAF505FD1EE3FBC205B21F36FD4005721F87FECF056B1FD2FFE00607200DFF39050D",
 "1FEA00FC04C62019024D05D31F010E27059C1FC80D8005661F6D20A9061D2023219005EA20BCDA7A058C2150DA0705FF2050001705E420A5017B057020BE0321",
 "056E210B0493057B214305A3060B219004F9053A214706C30519215C08380521216909A205D321A40AD705BB211C0BAB05BC207B0CA5056820FE223905F42196",
 "22C5052C2316D8FB05B222AFD972061221C105D5061221F9074505E421F508F0060922010A0A04BC22B223B205EE2287237405F923A9D924054E2434D8AD0586",
 "234323FE05E1246824A0059225BED87605362548254305C42649259A05C626FBD86D05C7273425F304C52912D7AF05852848D83104C0288E26B105C428792655",
 "04FF2A6ED79405E829F6D83F053729A826CC06372A2B268E05542B99D77E05F12B67D7F905912AC226DB05652BC426FC05F62C52D7B205652CAED73205772D45",
 "26F405152EB0D63305C92E41D6DB056A2E5B26E105FF2E8A26AE06062DB126C405DC2F5CD65F054E2FA5D5E604F72F6226D805AB2FE2268604DB31C2D4B3059B",
 "311BD57005BF314E261A055832BFD48205F03288D4FF05BE329F25A606153366D4AF05AB3401D42905A0343F250D05EF3350255C054E35BCD32A05BF355AD3A1",
 "05AB35B4246F06053667D35B055936F1D2CD051836D6240105743766238D062E368823F305C23842D2B80598383622DA04D33A4DD1F005933981D27005663A11",
 "2092060239A2212A05D438F6220804EF3BB0D1E605F23B2DD282055C3B7901E005943B7A00DE063E3B09015106123AFE02CF053E3B69033206003AE9043D0520",
 "3B5B04A205C93AF1057A05053B4E061306053AB406C504F03B41078105D33AB9083B04CF3B3A08EC059A3ABF09D604983B430A0F05DB3A880B3805A43A980C83",
 "059E3A960DF405CF3A8E0F9705BC3AC2112C059F3B04129A04CC3B54131D05DF3B34140005373B64142F05FA3B5A14E305693B611D7E06253B121E6405C83A93",
 "1F8705033D21D1D805BA3C8AD247051C3CC5F64E058F3CE3F53706203C70F58E05DC3C2DF71804B63CB9F77305E33BFDF88205A93C07F9CD05A23BF6FB3E0598",
 "3BDEFCAE058E3BC1FE2605623BAEFFBD059C3B83156F05C63BB316F605D13BD5187105CD3BDF19EA05D33BC61B5705CD3B971C96051E3E94D1CD05F13DD9D250",
 "05013E87F2E805DF3E8DF24305E93DE1F31A05D83D38F43205334006D1C106023F4CD23E05193FB1F18205D63FF4F0C706363F13F16F05414177D1BC060B40BC",
 "D230053340CEF06005864180EF9706384083F000053D42E7D1C0060E422ED230059E4257EEE605274459D1D2060543A0D23F05594404EDD505934300EE7504FB",
 "45C2D1EE0612451BD27904EB4581ECF005B8456BEC7905A944A7ED2804A746DED1FB059E46B9D28504F846DDEBB505CA46ECEB1105C4462FEBCA05944837D2EA",
 "04F74856EA4305C14861E99905C947ACEA5605E9490CD37504FF4A0AD33F05D74A00D3DC05084965E90E05A149A5E83F05B74914E8DB059A4B16D44A056A4B17",
 "E6A105684A62E78C05D94BC7D4FB04F64C91D4CA05B84C8CD57F04E84CF2E47705CF4CB1E3E605AB4C27E4E305C94B90E59F05C04D3FD645051B4E0FD67205EA",
 "4DD3D71F05334E1BE22F059A4E49E13E062B4DBFE17605FF4D47E2A504F84DADE33B05574E78D759058E4EEED89F050F4F9CD96C06164EFDDA5905484FB7DAD7",
 "061E4F25DBE8055E4FB6DC4605FB4F35DD20054B4F9BDDB705F24EEEDE8D04F34F89DF0105A84EA1E0340664005BE34E07940000E2FB07020000E23506B90053",
 "E4CC075D0000E46D07690000E5540779000013F406A900001333068B0000155307200000154007310000161D068200AEE1EE073B007EE16A070B0107E1010617",
 "00D8E4B70725006DE5C006C200EAE610074600B9E69907080069125306C500F611C7068A010B172C06D1008116A3073000B117B206240149E18E06C301B8E0D5",
 "064B01A1E5F607230123E73406E60199E74B074E0181E7F106C901AB115F063201BC17230763010D189306CD0193184407750184192506DC0271E0A60629027B",
 "E5EF06B50243E75F073A0219E84B06DC022F1137075201F110ED0765027510C406110270172206950240185107390214193E070E0314E09A05E60326E4AC063E",
 "0314E63A069D02F5E76A071802CCE86E06C502B4113F075F02FB10E80600032516E4067B02F5185D071302C91962065703AEE1E006F803AAE117060503AEE33A",
 "062503C4E4BB064603A9E602069C03A6E76A0707037FE87606FB0330114D06E203B011CB05F503CB1599061B03C4172E067603A718610701037E197006FE0425",
 "E1D0072C0467E24806BE044EE2FD067C045BE48A067B045EE60206AE045CE76207090434E87206A8042312CC0684045B143D0713046D1338063D047315B50633",
 "045C16F90684045A185F06FE0433196E076204ADE2F8074E0500E3F406F304F4E48806BB0513E60906CC0514E75E071304E9E864074304BF13D1073B054614A5",
 "06A605061568066A051016F7069E0510185A070504E819670763055CE474074305F3E54106F605B9E5F806E705C8E758071D059DE85506E805B815B2074C05B3",
 "14FA06A105C416FA06B705C7185E070C059D1965070C066EE64707440681E5A506FA0676E7590723064EE854075B061C1559072206A8160306D1066E16E006C7",
 "06791862070D0652196B072006DEE63E07210762E67A0706071FE747072206FAE85E06D90723171A0733074B162F06D80731188D071006F71982070807F8E76D",
 "07270836E692072007B8E86306EC07ED1724074B0828164C06CE07CD182E0768076C1A07070808001966079007CB1A50070E08D9E75607260939E6E4072108B6",
 "E832070608F41735074B091B168F06ED08DF1873071C08DD1983076008441A100720098DE7AF072009D0172F07250AD7176C07020A621861072209EB1955071F",
 "0C1AE78907320B5FE74007380C3EE6FB07310BB2E7C106EA0BF91852071C0BE31749071D0B00199907020C0E19DD073F0BBF1A6507120D68E75F07290D6CE69C",
 "07360CE5E81706F00D231768072E0C7B16EE075C0D76168B06B60D71189806CA0D4C19D2077F0C8F1B55070C0D731B06077D0D5B1BD507090EB2E68707340E1D",
 "E619075E0EFDE59D06F90EECE78907270E62E84706E50EAF173407440F11165706A70EAD186406A90EBA19D506E90EB81B0F074F0E651BDF06F31028E6460741",
 "1085E56806EB103CE78E071B0FBEE87006CE104516F7072B104416080692101D18600698102E19D606DA102F1B1D073C0FD51BF906D51191E634072411F3E545",
 "06C61197E767076910C3E904070611B3E895079211B1E96806D511AA15CC073B10E4158A073B119C14DB067611CA172B0663118F1864067A119C19DC06CA11A2",
 "1B290733114B1C0D06BC1302E62007111365E51A06A81305E76E06E7130CE8A1076E12BAE96D06BA131814540739126B13D5070C132D131806731304158A062D",
 "132316CD0611132A18680647130E19DB06AF13101B32072A12BC1C2106AE149EE5E5071214A5E4D906871475E76C06C71480E8BE074D142CE99A06AE145512AA",
 "071B13B2123B070214881191062514A21416060E140B15A3060614A019E1068E147F1B39071F142B1C3306E415E2E4FE07661534E45E07801614E43406711621",
 "E62B065815EEE76E06A41602E90607261583E9D606B315CC113C0728152A10CE072016201041061715CA12B905E5161A1A47067A16141B6D070E15901C4806C6",
 "1758E4DD076F1769E40A066A1723E5CC06111799E75A06451768E8EA07661674EA7F06CB1776EA38077A175FEB1406DD1728101E077016A40F9F076D178A0F4E",
 "062F17461145062C178E1B58070E16AE1C7F06E0178B1C75078E172C1D15067618F9E48F075F18CBE3A206161861E61405ED18A0E8F806551889EA170704188B",
 "EB290683187D1014074E18F80EFF060219191BAA06A518DF1C96078C187F1D6F06A919F9E37E07811992E32C074F1A4AE2CE068D1A59EBF706C7199EEB8E0793",
 "19FBEC7A065F19E60FCA07001A9C0EDF06421A0A1C8A07081A031D8F07581B2FE1FD06D51BA9E10D06C11B11ED2E067B1BB2EE65078F1BB2EDF306361B9E0F77",
 "06FA1BD00E9D06871BCA1E0E072A1AFC1E2C07431BD51ED307611CDEDF4F070A1D56DE62072F1C39E02B06E51C1DEEF607451CACF00C06C41CA6F1AB06EA1CEF",
 "F2F0073B1D1AF25F06A71CF4F41106631D17F57506AB1CE20E9A07601C510E2F07621D3E0DFD068F1D871F7D06FE1CBF1F33077E1D1A1FE906611EE8DC0306DB",
 "1EA0DCA4070A1E16DD69078D1D86F313074A1DA3F4BB06F31DC7F64106DB1E1CF79206D01E69F89B07401E8FF7FB066C1E82F9C506571E1F0E62071A1EA30DB7",
 "07751E2C209907171F4BDC3D06AC1FC3DB9807741F0BF8C006F01F38FA8F06D41F95FBDE06C51FE1FCE307372007FC3D06631FF9FE14072E1FCB0D3006BF1F2F",
 "20FC07931FC121BF06A621A4DA67073E214BDB2B07692088FD0A06E820B3FEE706D52109003006CF214F0136075A21AB00AA067C215E026E0646218703D80646",
 "21920B8F073021920C02075420A80CAA06D620D6224F073121A122EF07682260DAB206D3229DDA21074B21F101BC071E2225032206DB223E04AD06DB227A05FC",
 "06EC22B0070807632317068806BE22A3083E06C422A40989074122C40A98072122280B66078E22A3238B065424BCD91806EB23ECD9C9076E23470795076C234F",
 "08E60791235509E406CD237824020765244A2466067F261FD902072D2565D9B8063125AB2535077525B024FB0690278DD8F2074226D5D9A706F32666255C072C",
 "276D25AB06A02902D8E7074F2848D99C070828D9261506D82A4AD8EF075D29B9D988077329DD262C07562ADFD94E06CE2B51D8B206192B7426BF07232B5D266D",
 "06582D68D79506DD2C9BD858063B2C9126BD071D2D0F267806B22E4AD780077C2E4ED83D07382E63265906453056D63706C62FBCD6E807342F1CD795073A2FD3",
 "261D06B43165D60D07773130D6D4072C316B25B907683223D64C06D63271D5AE06B63298257607003322253407B23231256206A6345BD4A807493401D55F072F",
 "343024C20763351CD4EC06D1355ED45A072735782440065F377AD34906F036A7D3F806FB373023500755362723E3069038D7D32807443824D3D506863846229F",
 "071438A52217079F37F5228C06B83A46D316078B39CBD3CB06D73A20079307023A140694076F39AD070F07803980083606C23A1608E60775396D09A406B23A0A",
 "0A5B076339620B1506A23A000BCC0758395B0C8A069539FE0D3E077939510E3506A13A030EB30776398F0FB006D73A050FE3076A39CA109F06D83A052065075C",
 "394D213406F33B76D32207883B41D39C06C43B85F7CA07043B7DF6C207AD3AEAF73C075C3B0CF88306B03B7BF91B07923ACDF9B706A43B6EFA88076D3AD1FB41",
 "06933B60FBFA075A3AC1FCB106803B4DFD6507423AAEFE22065D3B3DFED807043AAAFFC7061F3B42001A072C3A65012606F83A69027206EC3A5203E306CB3A4B",
 "057406D53A3510F407253A671280072D3ACC141007233B27156206913B6515BB07623B58166506C93B631D63079D3AFF1E1D07363A821F6307723C2CD37306C2",
 "3CB1D2EA065B3CB7F48B07213CA4F3C3070A3C35F4A707053BC7F5BD06D53B8516B707473BA51841073F3BBF19DE070E3BBD1B1F07513B911C4806E83E3ED2E4",
 "06DC3E13F21A06E03D53F30B06EF3FADD2CF06CF3F7AF09A06F63EB6F14E06F5411ED2C606BC4116EF2706F44020EFDB06F34294D2CD0648428EEE4F0709426B",
 "EDD406FD41A5EE7D06F243FAD2EA066343F0ED29072B43F6EC7B071C432FED2A076044E7D36506CE45F0D32207A3459BD3C006844575EBCC07414576EB1B0739",
 "44BBEBCC068F473AD34A07734690D3DA068F46EFEA5F074446E8E9AD07454635EA67064C4830D36207174807D40806824860E8E007334856E828073E47A1E8EF",
 "07424914D4AE06AE4A35D4B2078E49C0D559066349C2E75D071749B2E69F0724490FE76106544AFED4D607134ACFD587069C4B7CE4C307594B49E40307644ABE",
 "E4CD073C4A5AE58E06634AC6E60E06CB4BD5D60706784C83D64506FE4C68D6E006A14C56E36706E24CB4E25D07414C0CE2E906C04D33D788064D4E07D8190723",
 "4D6CD8B706994E47D967075E4DACDA0E06EB4E4BDA9807634DE5DB1C06B34E2CDF2B06FE4E36DE01075D4DB8DE9507264D72E01406544E10E06C06F74D08E183",
 "06E24E73DBA406CF4E7DDD0808540000E09A08FC0000E09308C10065E00007B90000E18108A40000E1C908CF0000E35508A00000E48E07D50047E67108890000",
 "E5E9084C005EE7B608AE0000E72009220000E81C082D0000118409070000117508C6006010C4078D000012790896000012C208D20000144F08A40000158807C7",
 "00461773088E000016E1083D004F187F08AD000018190907000018D707EB00A6E076089700F3DFB507A900E5E79908BF0089E899085400EEE8A1090200D9E918",
 "07C600B6112808D200F2102507B000A4186008A900A8194907C20163E01A08B8018FDF6D07E601A5E8C308E20161E95908360162100908EA01520FB308A601AB",
 "0F91077E017910E0080901C219D408470130199F090301681A2407A90217DFF508B30245DF4407BC0275E91408BE0215E99A0803020D101308CC023C0F8507CF",
 "027319FB08D202131A5A07AE02CBDFEF08BA02FBDF50079F0327E92708AE02CAE9C4081202E4101208D802F40F8807AA03291A1108BA02C91A8607C9039AE032",
 "08D503B0DF8C079703D8E92A08C10375E9E60853039B0FFD08CD037A0F9F079E039E1104079903DD1A1808AA037E1AA008400430E03509050434DFF607A60450",
 "E15A0798048BE9260888042BE9DC08DD03EE101C08F0045C10C30833043410DF0799045B1244079504901A1808A404311AAE08B1047DE0B3086504BAE1EA07EB",
 "0507E32F0918052AE271079C0540E921087C04E1E9E308C004981199085904CF12CF07D2051713C008CB052B132F079505431A1908A104E41ABB0854056FE368",
 "07CC05BCE44808D005F6E39A079D05F0E922086E0596E9EC07F2059E1437092905CB13A5079705F51A2208A505931ACC07D60660E4B608AE0690E40407A8069E",
 "E94908590638E9FC08610628146607B90676152A08CC06A61486078D06A71A2C08B7063E1AF108120721E4C708E50728E421076B0702E5A307830752E93A0862",
 "06AEEA270833072AEA0D08F706FCEA8A07BF06F5155E0893073B14D60772071C1A24084507021AD9083407D8E4D4091807FBE448078307B4E5B4077F0831E92C",
 "082807EEEA0C08ED07B4EA9307DA07B2157E08CF07EE14E90825082E1AE3084507891AFA090207C01B6E08700875E4BE08860967E4F107A508DAE5D10767095B",
 "E8AE08270910E9E7090C08BFEA8C07ED08E315BE08E5090B151B0798093B1A3E085309301B2408FA08B11B7907D40A26E5D608A50AC1E512074E0A6CE76607D5",
 "0A64E92F08860A34EA0D08E709A7EA6308300A4F15CB09170A77154C077A0A20169A076B0AB11A3308190A6A1B2308F50A021BB307A90B6DE638088A0C33E513",
 "07A60BF9E8C2088E0B74E9DB08660B4315B708610BFE15BA07A30BB6168207B70BA01B1C08AE0B861C2107A10D40E5D208770D64E4D607AC0DA7E90A08920CEB",
 "E9D908250CF215CE08D00C51156E08E40D4D154A08050DB11CA308410CA01C7708FC0CF21D2808280E76E4DC08DE0DE3E47708E40ED2E45107980F1CE9260881",
 "0E65E9EC07F70E5B15B308CC0EBB150B07DD0F191CBD08D20E531D6307F60FD2E4BD08D0102BE4200779100EE92308460FEEE9DD07B01017155908A210071484",
 "07CB10931CC808C50FCD1D7907CB1140E49A08B6119AE3EE08351222EA16084A111EEA0109081163EA7C083711C612C809131139126908A911E111EB07CA1168",
 "141108D810B6139A07C412041CD008BD11411D7907AA12AFE47808A7130DE3C208101373EA3808ED12B1EA9E082712F7116708BE125C114008D313171081077B",
 "12D212AA07C113741CD908BB12B01D7307941417E459088414B6E3A307DB14E3EA6D08D71421EAE3083A1442102708FE13C80FC808D014A40F6E07751434112C",
 "07B314E61CE308B514201D7208621644E383079D15CDEA8308A3159AEB3507B915760FF1088216230EF8077E16241CDD088615CC1D730843179BE35F080317CF",
 "EBCC084F16B4EB8309051712EC19083817960E9908BC17441DC8081A18AAE33208D517EAE30A089A1908E2DF079818EBEBF608A5189CEC76082118A30E5C08C9",
 "17CE0E2C08CF18D30DF7088A18431E08081419471E300915188F1E6B08C61A60E25608D919CDECFB07CF19E70E5208B51A3F0DC407B61A201E4F08C619F71EE1",
 "08B11B67E1D208871BF7E14308271AC8ED3E09091BA4EDE107A01B460E33087F1BCA0DAA07F21C031F8A086C1B221F4F08CB1BCF1FE707B71D4BDF0908A81D6D",
 "DFB408741CC6E048082E1C93EEC7080D1D21EFDB08A51D2EEF3907A21D44F15108A01D2D0D6E08D01CFE208707C21F0EDD2608661E98DE49087B1DF2DF0408C6",
 "1DBCF01B08581E13F1E008601E4FF2F808D21EC0F28A08251E4AF40E07EE1E70F57707AB1EAAF70A089E1E960D3708791DFA20FB07BF1EC1212708B61EA8217B",
 "0791201FDC1C084F2030DCE808D81FCADDB908D81EF0F37608B61F15F4BB08881F4BF62B08551F84F78608451FCEF89408C62035F81207EF1FE3F9C707A32023",
 "FB5408A11FC00CFF09061FA6221D081E212EDC1408F82183DCCD08FA209EDD5208B42085F923087D20C4FA7C084A2102FBC50835214EFCD708B321B0FC4607F1",
 "218CFE51079B21AAFFC608F820820CD4086721520C7B0842209B227A08A42180230C07B4235CDAAA082D22D1DB6308992252DC0608A0220AFD6C088E2264FEAC",
 "08542276FFB008D2230CFF780806228500EF07E722D3026C07D22325041107932327059107FA22D20B4408BB22940BEC090822A1239707DA24A8DA8B087B23FD",
 "DB6408C423520070089A238301BA087723BC032508772401044B084823F9055708BF248F04FD081323F206BD081C241B083E08352418098B08B624380A9F08B5",
 "238C0B400845238523FC08A3247A246507F22616DA73089C2563DB4208C224CC061B08B524E4078308C124EA08F108F224E40A0908DF258A24C408042788DA68",
 "08B626D9DB2C07EC26EC255A08FE270F2530080E28FEDA5808E7287FDB30089627AC257108A828D025AD080E2A87DA2208BB29DDDAE808792A4125F6078B2BB6",
 "D94E084C2BC6DA1C09042B37DAF408AA2B85260507E42D1DD92D08892CCDDA0B08E42C37DAA208B02CF2260A08222E50D8EF089E2DFFD9A508AD2E6325F107CD",
 "304CD794083C2FB1D85C088D2F01D91708A4300025B30826312DD78008A030E0D8330845314B258307C93335D628083B3293D6EA089131D6D7A8088532BF24F5",
 "08B031B52548081E341CD611089F33CAD6C10896344A245E07B9361DD4D008333581D589088E34C7D63B081B3571240A089935CB23A808FF34E923FF07F03767",
 "D49C088E36B7D571089236E822F6082438D5D47A08BC3823D53C084E38CD05CA087638B904D308BF3838058E08C4380306C1082438D9074608BA37E80838082B",
 "38AA08EE08AE37D009AD081C38980A6208A137C20B1F080E38910BD1089B37C80C90081138980D4708AB37EA0DFD084138980E8E08B138370F22085F386921C6",
 "088A37AA226F08613A01D48208DE397BD51908413A2CFA8208683A1BF95B08CC39A9F9F408DA3978FB3F08303A1DFBF008D13959FCB2081E3A09FD6008BE3942",
 "FE1E080539F2FED508A73929FF8C07EC39D8004D088F390E00FF07D339C201C3087638FD027207BC39B0032F086738E703CA07C3398504A2079939940602083F",
 "38DC0F9608773926110E07BF39DC11AD08C939831294082739FE12C208DD39D5137A085239BE2033088A391A20F208D83A7DD4EC084F3B0DD45407FA3B93F480",
 "08B83B59F3B208C23AC5F48A08803A8AF5B007AB3B35F5F808813A30F70908383A51F862084D3A4513D508AB3A91155F08933B0616E407E43B6A176E08EB3B31",
 "183D08553B77186F08F13B52190E07DD3B5C1CF408693B6A1C1908E43B031CCC08A43AB31E2608A73A4A1F0A079E3D3FD37F08433C65D42707DF3CC1F2DB088A",
 "3CC0F22A089E3C0AF2EE085D3B891985084A3B8A1B0F07B23E9AD372086F3DE1D42807B33E28F159086F3E25F0AE087C3D72F16D07C04007D36608803F4FD418",
 "07A33F8FEFE308473FBCEF14087D3EEBEFC107C84179D366088B40BCD41407AD40F8EE7B08564126EDA5087B404EEE4A07BD42F1D371088B4232D42007C94272",
 "ED1C086C42A1EC42088B41C2ECDE079B43FCD36E085B43CDD41F07E443F3EBBD087F4420EAE1089F4342EB7B08584508D450084845F2D47D08DF456AD4FF07F3",
 "456CEA5808834599E97608AA44C2EA1308164737D4B808D74687D55807EE46DDE8E308764709E7F608A54634E8A007CE483BD4D1087B4802D58707D84849E75D",
 "08614866E6730891479FE71D084C490ED5DC08174A28D66008AF497FD6BF080A4A0AE4C408964A04E3D208CC494AE480089848D6E58207D8494FE614078D4B62",
 "D6A508994A5BD75E082E4B55D7BA08B04AF4D83C08524B76E1D8089A4B86E10108DA4AE3E1A708BE4A76E2B707FF4B17E32E07814C67D7C508874BAED8F407F3",
 "4C96D93108A04C0EDA22080A4D0CDAE108C44C32DB8F083A4CFADC4A08D34C30DD0208544CCEDD8E08C74C14DE7208084CE2DEEA08AB4BDADFDC07F54C65E0AC",
 "07934C40E1EC07894DC9DC0607A14DA1DD6009620044E02609CE0000E0870A3F0000E1710A0B0000E3190A150000E4980A120000E60F09BF0000E7550A730000",
 "E8580998000010F809DC000011600A3A0000125C0A10000014100A1D000015910A1A0000170509C20000183D0A4B005619360A39004AE02009DC00BEDFA409BB",
 "0074E8DF0A0D00E9E9530A47000010F90A0C009E107309D900AC19CF093800EF19F00A3A01151A150A16018DDF2A0A14018DE9AE095A01C00FA209FC016D0FE0",
 "09E101A41A5F0A310256DEF70A100240E9F6098D02700FA00A0C02430FC40A1102401A930A340323DF120A410305EA2E097303230FB30A5D030D0FD60A1702F5",
 "1AC40A2003E1DF9A09E10371EA55099003DAEA4E0A4003CDEA6C092503910FC80A1203C110340A1503A91AE209D6043CE02409770468E0750A3C0470E08D0975",
 "0485EA550A480459EA7309BA043B10C9099F047D11480A4E047A11630A13045C1AF609E004B2E1460A580515E21409570539EA610A670510EA8009EF04BF122A",
 "0A1E052A12FC0A11050E1B09094805A4E2FC0A4C0591E2B5092C05EBEA6F0A0D05A8EA920A4D05A813730A4305D11B2509EA05F0E3200A0E065CE38508E80678",
 "EA7309FB0663EAA5095C065414060A39063213E109DB062A1B590965069F1B5C0A35068B1B710A150722E3E30A140727EAC209D70695141909F80706146D0903",
 "07311B6209FC07341B820A4607CCE4100A1607F2EACB0A1307EB14B40A0808221B90091308E7E4760A1708DFE4480A4908D3EABF0A16090014F40A37095D1BA7",
 "09790A08E4880A5B0A4CE46E09440AC9EA5809FC09FAEA8F0A650A2615300A2E0AC91C2E09810B79E4970A300BFBE46F09760C36EA520A470BB0EA7408DC0B96",
 "157009F00BDD154409DD0B731CB809310BFF1CE00A3E0C431D1A093B0CD7E48809C70D89E44C09710D9FEA5D0A640D5FEA7809DC0D83150709E50D721D820A11",
 "0EB5E412094D0F10EA670A1E0E82EA8509FE0ED614A60A130EB51DB00A181023E3D109071057EA670A0C1003EA9109720FF2141A0A820FAA141C09ED1038139D",
 "0A1610291DC20A12119AE3910A171196EAB0095C11EA11320A55113D11910A2F11EB10A40A0B10A412D70A1411991DBE0A2E133EE34F0A151307EAEA09A312C7",
 "10230A90128E0FF409DE137B0F860A1313051DB709A9145EE3200A5D1419E3140A3414E5E3020A3C1480EB560A0214980EE60A1214791DB909551586E3200A06",
 "1611E2F309F61579EBBD09441620EBD40A331620EC06099915CE0E6E0A96155A0E590A10163A0E240A45161D1DE5092816DBE31109F81760E2E00A1B174FEC6A",
 "092216D50E4909F4175C0DEA09E217071E1E095B17A21E280A3E17C61E590A1418CDE2AA0A3818C0ECE80A1918CB0D9309E718EF1EC60A4B1A04E26809E719B4",
 "ED3709241A61ED520A1B1A68ED780A151A3F0D580A7219EC1F4B094C1BB7E1AE09FA1B3EE1FE0A541B71EDCF0A131BAC0D3109BB1AC21FA70A191BB720310936",
 "1D34E05109BE1CD8E0D90A461C20E18F09401D04EEB80A711CF6EE4F0A161D200D150A771CC520C809531EDDDEE609ED1E8FDF820A3A1DBAE04F09EB1DCAEF0D",
 "099B1E9CF02A0A371E76EF5E09121ECAF1810A0E1E930CFD09AF1D9B21240A121E9121B60A301F81DEFB09D81FF0DE760A5A1F2EEFF409C51F94F14C0A2F1FE4",
 "F0E4097D1FA0F2A4096F1FD6F40E09572028F5A809072038F7240A351FE70CEE0A761F9E2244096D2158DD4D0A012132DDC60A562076F19F0A132096F35309F7",
 "20C3F4BE09F0210FF5E509B52116F6F30A2921A8F69D0975214EF8810933218FFA2308F221B2FB6C0A2720BC0CDB09A4217D0C9909B1206C229E0A1921732317",
 "09112366DC1C09DA22FADCDB0A172236DD570A1A21FBF7B90A0D2259F8ED09D9226FF9F50A402305F9BE099E2299FB39095822D0FCC40913230DFE6F0A5522E1",
 "0C760A7822B62392094324A9DBFB09F4241BDC990A2E234EFAB40A04238CFBF409F523E9FD1509BA23F9FE2A0A25248EFDCC09792433FFC509402468015E090C",
 "248502CA08E6249E041B096F245E0B560A0D242C0BF509B6239B23F70A0C248D244809662619DBD70A3F255FDC7B0A1324E8FEE70A062549000F09D8255D011A",
 "0A2F25F100CF09AC2583026C098225A003DA096325C30570094E25DD071F093725BB0864098325FB09A809B2258D0ABE0A0A25210B7B0A1925C324A409862792",
 "DBC40A5226DEDC490A23264001D40A072676032909F226A8049309F826EE05AC09DB26E206C20A262779065109CA26D5085609F92703097F0A08268A0A5A0A50",
 "26FC24EA09BA28E0DBCC0A7C2880DC390A2727AD077C0A20279108B9096F284D25680A672884252F0A4129AFDC0C09992A11DB9509F12924257009CE2A452599",
 "09E02B51DBA609F42BDD25AA092C2D58DA8F09BB2C87DB5809E62D5025AB095E2ECDDA3809FD2E0CDB3D09C52EBA259609102FFDD93A09BC301BDA200A272F60",
 "DB0709AA2FCD25760A4D2FF5252C0A582F1F2556096C317DD8F20A00311FDA060A383067DAB6093330C9256209F9315024EE091632DCD7C509C532F8D8A70A1B",
 "3236D99B0A0A32DC246609703466D77A0A0833FFD8820A37333BD93709EB349208C80A06346007B80A2533E208760A2A33B009A609E834700A560A2933B30AFC",
 "09EB348A0BB10A2733FC0C0409AF341924170A1A346B23B40A7A337D23F9090B35C1D65D09BC35DCD7340A20351DD81D09DA35F202FF0A0235CA01E30A1D352F",
 "02A90A1934E003E709CC35BB049B0A0D34B4055909B935AB06110A03349606AD09B535770781098835CC08C60989359609FF098935940B760A0734AB0CBD09B2",
 "35A60D0A0A2035180DCA09E136150E830A4435810EBD09F635AB231009623731D64609FC36E4D7260A363624D7C809CA3766FEC109FF3745FDB00A2636ACFE64",
 "0A1D3654FF9009B6372400470A08361300E109A036EC01B80962373D0303097536D60407093C3720058C093B36EC0723092A36E1088F091836D909FB090F36D1",
 "0B6D091B36DE0CE5093F37280E810A20364B0F6C09B4373B0FDC0A3136DA10520964372F22540A2B371321DE0A273651228B097C38D5D5F40A08381FD6D909BD",
 "38D7F6230A0F38BEF5240A3B3825F5CB0A2E37EBF6ED09A538B3F7A50A2237D6F85B09B03887F8F70A1637C7F9D0097538BBFA500A0837ADFB45097B3880FBF8",
 "09FD3785FCA2097B3843FD6F093A387BFEB009363842FFEB09183830015C08F7382E02C908EB380B044708F538380FFA0A0137A21117097D384E113D0A0D382C",
 "120B095F388421070A15388B205B0A2637D8212509893A4BD5C10A283991D6B0097339EFF49C09F13A0EF3850A1D3941F439091739C0F61009053992F7480901",
 "3977F8BE09A038D3127B09F6393713F0094E39F7148B0A513997156609C03A1815960A6439DF163D0958398A1FC209DD39B81EE509FF393C1F8809043B76D501",
 "09BC3BA3D5CC0A3F3AEAD69309563B4CF2EB09DF3B7BF2050A0D3AA6F2AC09CD3A6016A809EE3A9C180809EA3ACD196709263B461A3409F23AC31B2009003B4A",
 "1B660A223A701C8409B53A471DE309363CF2D50A09E83CABD5DD0A383BF6D65D093A3CBAF16C09CF3CE1F08B0A003C13F13509343E94D4DB09DD3DDED5AC09B9",
 "3E6BEECF0A3B3E56EE1B0A3B3DBFEEDF0A0F3D5AEF9C09353DFCF00009414006D4D309E83F50D59C09AC3FA3ED750A0C3FFAEC730A373F26ED1908F53F68EEAF",
 "09464173D4DB09EE40BED59D09AC410EEBF90A114167EAFC0A2D4094EB9908F340D1ED3C095042F8D50C09EA4221D5AF09B94281EA8A0A1942DEE9920A324209",
 "EA2909024248EBCE0918445ED50709F6433AD5E609CA4422D5E20A3B43E7D67509C043F6E91D0A184450E8250A354382E8BE091343C3EA640986458ED5F20A32",
 "450BD6C809B84567E7A80A0A45BEE6A70A2D44F0E74A0914453BE8F50967472ED6730A0A465FD713099F46D1E62D09F84714E51E0A1E4651E5C7090446A9E77F",
 "08FB488BD68F09F2475BD77909A0486CD7B60A134801D84509D1488EE3500A1648A0E2750A4147F5E3170A1F478AE41809684837E4C108EE47DCE631090B49D0",
 "D7C50A0048D2D8ED099949D5D9330A22494BD9FA09DA4A2FDAB70A36499DDAFB09CC4A07E06909FE4A0ADF800A344974E02A0A29490EE14C098349C3E1F5092C",
 "496FE37408F84B09D926093F4B26DA7F0A064A2EDBC8097A4B21DC1709FC4A5DDD05096C4B3EDDBE09F84A4DDE6A096A4AFCDF3D09254AECE09B0AA60000E06E",
 "0B660000E0B40B22004DDFF10BD20000E1F20B8C0000E31D0B530000E45E0B9A0000E5E70B1B0000E7670B6B0000E82D0A8A000011540B69000011A10B190048",
 "10D30BE3000012CA0B870000140A0B53000015520B88000016D80B16000018400B8F005418D30B5900D2DF8D0B5B007BE8AA0B60010FE9410B4F00DB10470AB3",
 "00C319C60B6500AF19560B6F0194DF330BA201C3E9810AF4017F0FBE0B9C013E0FEF0B4301B70F990B9B012319970B3301AC1A280B3C0231DEC90BB201F7DEF5",
 "0B800264DEB50B57025DE9E00A9B02180FA90B48024A0F8F0B66026B1A600B1802B5DEC30B8D02C2DEB70BC202DAE9DA0ABE02CE0FA60B7202E60F990B750321",
 "1A840B4E0312DED00B4E0386DF3F0A900397EA5E0B8D0395EA0F0B9703410FFC0B7A039F10450B7803D41A990A9E044CE01D0B670429DFDC0AEE0429EA5F0BD1",
 "045DEA120A8E044F10F10B69042C10BC0B7504871AA60B20048CE08F0BAD04B8E1AB0B7A0524E2750B1F04CBEA640BFF0515EA060B55048D11950B8404C612A9",
 "0B760527135A0B76053A1AB10B69058BE2E90ACC05E4E31A0BC505BDE3640B570547EA680B2205D5EA820B5405B413D20BAB05DC1AA60BA60663E3E40B4A069E",
 "EA970B970607145D0A92067E14250B87067914A50A9506571B540B8206831ADF0B630723E4170B500752EAAC0B6B071B14DA0AED06F21B550BC807501ADF0B51",
 "07EEE4410B4D082CEAAD0B5707EA15060B0807B51B610BCE08271AEB0B4108EDE4670B3A0951EA920B4908F015360B1708A31B680BB809161B0E0B3309C0E485",
 "0AD30AD9E4900BC70A15E4E60B130A95EA700B5509DA15610B150ADC156D0BBC0A5315C40B4E09901B620B490A871BA10AE90BF9E4880BC70B95E4FC0B0D0BA6",
 "EA5A0BBE0BE2EA000BA60ADEEA260B320BED15730BC70B6615E90ABE0B9D1CB10B6E0BBE1C410BA10CACE4B20AF90D35E45A0B050CD0EA5B0BF40D65E9F80BBC",
 "0C6E15BD0B0C0D3115380B510C6A1CD60B340D851D370B4F0EB1E4260B460DECEA610B1D0EF1EA760B4B0EA614E30B600F131D600B92104CE3F90B451082EA84",
 "0B730FA314580AFF103113880B6610821D6D0B5511CAE3A00B5A11F3EAA30BC21147118D0B7111E010AD0B8510BC12BC0B6C11F21D6D0BBE12CDE39A0BA21373",
 "EAD60BA012A10FE30B4513620F5B0B7513601D6E0AEA14ADE30F0B9C142EE3600BC614CBEB4B0B8914A30EB50BA414DF1D700BAB1543E32C0B0515D3E2F90B12",
 "1560EBBC0B8F1670EC070BB8156C0E510B5616370E0C0B8A15EF1DAC0B441753E2E10B541790EC7D0B5217820DB50AAD17161E270BD0173D1DE50B5918CBE2BD",
 "0BE718E4ECC60B9018BB0D7B0B5617D01E450B8119011EAD0B901A5EE2840B0919A1ED380B551AABED760B951A310D4B0BE51A6F1F560B861BC7E20E0BA11C04",
 "EDBA0B911BA70D2C0B261AE01FC50BB21C0420350BB01C8BE1AE0B791D46E11F0B871D19EE1A0B8C1D1F0D1C0BC51D1720CC0B891E35E0790B531ECCDFFB0ACE",
 "1E4FEEDE0BDA1E6AEE550B891E970D150B271DAD213A0B841EB721B10AD12049DECA0B651FE4DF4B0B551F2EEF0B0AC81FECF0190B85202BEF640BBC1FC80D1C",
 "0BFA1FFB222C0BBE20DEDED70B5B2161DE660B2F20E3F04F0B0C2198F1840B7221CFF0B40AB22188F2EE0A84219AF4660A5A21B2F5BA0AC421D50CCE0B7220FF",
 "0D0E0B20208822A30BAB21C122FE0ADD2334DD610B7322C8DDC80B6B226AF1970B432286F2A20B93231AF24A0B1D22A2F4060AFE22E7F5A70AA622C5F72C0A7A",
 "230BF8B90B2B23080CCC0BE222A50D210BC22331237A0BAE23DBDD7A0B032448DD1A0B8E2366F3620B79239BF4C10B7123EEF5EB0B4523F7F6FD0B95248AF69F",
 "0B1C2449F88F0ABB242DFA240A89246BFBA10A53248BFCEB0BBA23C30CFF0B2B24190CA60B0123D023E60B4C24CE241F0B8425E8DCED0B8924E6F7B70B7D2549",
 "F8D80B512562F9E90B9825F2F9950B2425BAFB710AD625BFFCFF0A8625ABFE620A5B25EFFFDD0A87264E0B580B2625700C580B98262924570B53276BDCA70B89",
 "2653FA9F0B7A26BCFBB10B5026DDFCC40B90276CFC660B222739FE500AD32730FFE50A8B2712014E0A6C274F02CB0A4F276B04380A3B2783057D0A6427840A22",
 "0AE9276E0B6E0B6526DD0C3C0B53276A24B50BBB286FDCC00B7F27D9FD750B70284BFE7D0B4A2897FFC30B8228FCFF190B0A28A201590AD9289E02C90AB5289E",
 "04370A97289F05A10A7A288706F60A7D289108B80ACA28E10A330B0E28A40B2E0B8728440C120BBE287124B80A742AA2DC170B8629C8DCA60B7C2991FFFE0B61",
 "29FD013F0B872A5C00AB0B352A1602CC0B142A1404400AF92A1005AF0AE52A12071B0AE22A12088C0AF429E309CB0B472A2A0AFA0BA129A50BE40A9229EA2559",
 "0B8A29EF24F60A8A2BE2DC110B7C2B34DCA70B812AFF018C0B6F2B6D02BA0B872BD002310B522B85043E0B3B2B8605B00B2A2B86071F0B262B8F08970B3F2B67",
 "0A150B762B6F0B1B0B9F2AB90BA40AD02B26255A0BBA2B8624F80AA22D4EDC030B792C9ADCAF0B822C7502FC0B722CE904230B842D6D034F0B5C2CF405AF0B4B",
 "2CF5071F0B432CFA08920B572D210A1B0B772C9C0AF40AD12C95255E0BAF2CF324F10AC02EBCDBEB0B792E0EDCB10B6E2E8404280B812E6E03220B5D2E5E05AB",
 "0B4D2E6507200B432E63088F0B4E2E700A020B7B2DC70B250B702E960B2B0B972E660BBA0AAB2DFB25570B712E8024E30AD23034DBA90B7C2F7EDCA30B622FD1",
 "02F70B7D2FDF01D80B852F0D027A0B463002046C0B3C2FD205AE0B2E2FD507220B222FD508910B292FD40A020B542FEE0B810B932F6B0C240B8B2FF3248B0A91",
 "317EDAC70B273177DBCF0B8D30EADC8F0B5C318E002C0B853182FF330B9230D1FFE00B86305B00E00B47311E01AB0B16317702FA0B0B314A04360AF9314B05AD",
 "0AEA314E07240ADD314F089A0ADE31490A080B03314A0B760B7F307A0C9F0B4F317B0CE90B9631220D630B343189244F0AA632F1DA2C0B3A32BCDB690BA1322C",
 "DC660B5D3313FD570B8432FFFC680B9A3266FD0B0B9031F8FE180B4332A4FEE20B0232F0001F0AEB32B901570AC832B902CC0AAD32BE043F0A9A32BB05B40A9B",
 "328C06F20A7632D808740A7C32AB0A040A8532D50B850ADC32BF0CE90B8931FD0E000B4A32FB0E560BA532A10ECD0B0B329724090B75330223860B90320223F4",
 "0A7E3435D9320B22344DDA5E0B7F33F0DB550BA53329DC0C0B473480FA510B713454F9280B8E33BEF9F80B8A3360FB3B0B3A3416FC050AFC3462FD400AE3342B",
 "FE7E0AB33423FFED0A9933F701210A63343002A60A5533F104420A4433E105B50A3F33BA07380A5934010CF10AAF34500E550B9033850F6B0B4934790FC40BB5",
 "3422103D0B2A346723040ACE35C9D8FB0B5C3593DA1F0B8434ECDACF0B2D35D4F60C0B6A35B2F4E20B8134FFF5B00B7834B2F6F00B1835A1F7A50B6F348EF836",
 "0B113576F90A0AD835D4FA5D0ACD3598FB990ABD3560FCD30A7B35A3FE520A5E355AFFE70A40352001680AA235BA0FD30BE234DC11380B4535E311310BD63594",
 "11D70ADD35B622640B8C358F21D30B8434CD227E0A8B3743D7E90B22373BD8F00B6F36AED9C00B2136E1F47B0B69371FF3790B78363EF4120AA53744F5D90AA2",
 "36E4F7490A9236D8F8BC0A8036D3FA290A6636C9FB980A523696FD1B0A8A3724116E0B983655123F0B26374412B00BAD36E513210AE0371521210B6B374B203C",
 "0B9E367320E60A9538B2D7880B2B388ED88F0B9337FFD9810B1A3858F3180B7738B0F2230B8637CBF2B70A843853F4860A68384312E00B7D37AD13E90AFD385C",
 "141D0B8A383214E30AC138841F890B4138A51E9E0B8137E11F560AE13A10D7B20B6C39C6D8AA0B9D3909D9390B2039DAF1B30B823A34F0BE0B99395CF1580A77",
 "39B2F3060B1A38DF15560B3A3938168F0AB839EF17600B8C395518110AEA3A0D18C40BAD396A19820AFC3A161A2F0BB139601AF00AF539FF1BA40B9539391C5D",
 "0AC739D01D0E0B6138FF1DA60AA039771E3B0AD73BBAD7530B6A3AFBD8660B1C3B4CF04A0B763BA4EF490B9D3AD7EFE90A723B1EF1920A743D0AD68E0B183D02",
 "D7860B7C3C6AD8440ADB3CDEEEDC0B5C3CF1EDBC0B883C33EE680A693C56F04C0A783E95D66A0B0F3E3BD75A0B8C3DD8D8350B3A3E67EBEC0B803E83EB0C0BA0",
 "3DCBEBB40B803D5BECBC0AD83E13ED3F0A814008D6680B173FADD75A0B923F4AD8300B2E3F9DEA8A0B753FE8E9800B8E3F17EA270A973F8EEBE50A794178D670",
 "0B14411ED76C0B8F40BCD8430B2B410AE90D0B754156E80C0B894083E8AA0A9040FEEA6E0A6342DAD67C0B0C42B5D7AB0B834228D86D0B2A427EE7990B7342C9",
 "E6950B8941F4E7390A914275E8FE0ABF442ED7860B814352D8C20B594425D8CC0BA343FBD96A0B2043F0E6200B6A442AE5130B824361E5BD0A8D43EAE78E0A90",
 "45C6D7CF0B28457CD91F0B9144F7D9E00B3745CAE36A0B8345BCE2730B9F4514E3170B8644A2E4160B114524E4CD0A7F4550E6180A4B4714D8070AB846EAD90F",
 "0B7945E8DA6B0B2C46ECDA9C0B8F465EDB7B0B584742DC2E0B9946AEDC890B394741E07D0B714721DF650B97468EE0230B924627E14E0B3246A4E2080AAD4714",
 "E3270A83466CE49E0A52482FD9210A934877DA7E0ADA485DDBF20B744738DD420B03483BDD870B6B4754DE580B0D480ADF100AA14892E0440A9C47EFE1D50A5A",
 "4988DBF50A6B4985DD5B0A6F4956DEEB0BE10051E0370C5D0046E13F0CEB0000E23F0CFF0000E3060CD40000E48B0CA80000E5F50D320000E55B0C220000E74B",
 "0BF2004F111D0C890000120F0D3F000013170CCD000014120C7D0000158C0C72000017060CFE004B163A0BEE000018110C5700E7E03D0D0D00C7E11F0D710072",
 "E1CE0D410050E61C0CA00090E7B20C3800DAE89E0CEE0113E80B0C6200EB10F70D4A00D511F30D6A006C127D0CE6009017210C5500B318610D0200F917CD0C6A",
 "01BBDFCF0D3D015DE0AA0C6E015EE8DE0D0E01A4E8700BE2019A0FFF0C9F01AC10D10D4A017B11780CA8014A18C00C290193198B0CD801CB18F50BF50261DF2B",
 "0CAA025EE0060D4E0213E0780CC001EAE8FA0C950265E9490C14025B10150CD5023610EB0D3C01F411490C40021419BF0CF9026E19230BD50310DF200C8702FA",
 "DFF70D4D02C8E0870CB60323E95E0BEB02FC0FEB0C9E02D810B00C6402C519E30D0C032319400C5503CAE03E0D620387E0EC0CB303DBE9730C98035B10DD0C76",
 "03E211200D5A038311B30C74037A19F70D0F03D7194C0BF40468E0920D420412E1AF0C7E0455E15E0D110466E26D0CB6048EE9760C430457117C0D3604171231",
 "0C77042D19FD0D08048B19480CAE04BDE2CE0C37052EE3040CF00511E3910CD60530E95A0C8E047F126F0CB804B313930C5C054214230D1004F9149E0C7304E1",
 "19FB0D00053F193A0CC305ADE4170BDC05ABEA360CA905D9E98E0C0C05A9144A0CBA058D14F80C76059519F60CFE05F3192C0CC2061EE46F0C7706A2E4800D0E",
 "065DE4F80C160649EA280CD706A4E9830C9A0609154C0C7A069915820D010658161C0C7C064919F90D0206A219280C4C074AE49F0CFE06EEE53D0C3106F7EA35",
 "0CE40754E9900C55074715A00CEF06F316660C8706F91A030D05074C192C0C270822E4B50CE807ABE5590C3207B3EA420CDF082CE9940C48082B15D60CDB07A7",
 "16810C8C07B71A0D0CFC0822192A0BDE090DE4B30CAF08DAE55F0C1F08B4EA3A0CC70953E9820C05094C15D70CE3085916C40CB7091F16D20D0908EC177A0C6F",
 "08E51A210CEF095719090CA90A57E5960BF409E4EA220C8E0AB9E9790C760A8A16C50CF90A0217D60C9C0A5E19E80CF90ABB18F50BF00A1E1AF10CC50B96E5AE",
 "0CAB0C3AE9550C750C3316A60CF10B7517C00CD40BA919FC0D0E0BD319580C320BAD1B3D0C050DB4E4A80C980CE0E5560CDC0D8AE9490BFB0D6615C50CB00D80",
 "16930D030CC417740D030C7D1A280CAF0D191B420D070D731AC70BFD0CFF1C640C470F0DE4860CDC0E54E53A0BD10EA2EA350CAE0EE7E9930C3D0EF615760CDC",
 "0E84167F0D100DBD17220CDE0E341B7F0C4A0E5E1C710CDA0F371BC50C96104DE4740D050FBBE50A0C0C0FD1EA2A0CE41089E9950BFA1021142D0CA0101B1524",
 "0CE70FA316170C4E0FCE1CA70CE9108A1BE00D1210DEE4C50C83118DE42B0C37113EEA390D0511FCE9B50C36119711340D1411CC11EC0CBE114512AB0CCF10DE",
 "142D0D17108A158C0C5C11381CB70CFF11FA1C000CB21306E40F0C68129DEA570D161331E9FA0C5F13330FA20D0212F3105F0CFD1232112E0C6D12AA1CCA0D18",
 "136C1C260CE31441E4020CBC13B1EA6B0CC1149EEAB30D4113BD0FC10CDA14580F380C86140D1CDE0D1E14A21C660C051653E32E0CB31585E3BA0C1215CEEBA8",
 "0CCF15E6EB3D0C7916080E390CF315AE0E9E0CBE15261CE00C9B16301D2A0C2B17AFE31C0CF11700E3B30CA516AFEBBE0C9F17A4EC130D44169A0E580C941731",
 "0DF20D0A17991D490C571922E3070D0D1873E3980D0C1904EC3E0CDD18C10DBF0C3C18761E350CE818701DC40CA51A43E2F70D661A06E3A00C071A22ED250CFB",
 "1A61ECAA0D191A5F0DAC0D2319451DF80CEB1A4A1EB20D3D1AECE3330CAA1B5EE2A50C751B38ED3A0D361B7BECD60CCC1BDD0D740C551B561FAC0CF91B3D1F3B",
 "0C581D0DE19E0D161CE5E23E0D231C1FECFF0CA01D4CEDA20CFA1D1C0D810D391C061F730CBC1CE620460C2E1EE4E0460CF11E9EE0F70D0C1DBFE19C0D031EBE",
 "EDBC0CFB1E8B0D830CC81DF520CB0CC41F0D21680D151F7BE0660CBA1FF9DFE00C1B1FFFEECA0CFC201FEE190D181FDC0D9A0D42204821A90C7321A4DEB10CEA",
 "2141DF310C9E2143EEE60D322173EE540BDA2161EFCC0CED21700D910C482104228F0D33217222350D4A2239DED20CDC22D1DE5D0CE8221CEEE70C6022BBEFF6",
 "0CF9233DEF3D0BC322DDF13E0D1522AE0DB10CD621DB22A10CDD22E622EA0C2324D5DD5C0CAF241EDDCC0CAB243AF0450D0A2468EF9F0C40244CF17C0BEE2438",
 "F2DD0BD72471F4660BB7248AF5B60BF324CC0D0B0CBB23F70D8F0BE7244223CB0D10248A23420C9325E4DD4B0D4E2586DDBC0CE42528F04E0CB025ACF1690CEF",
 "260DF0D10C6E25C7F2F20C4325C2F4670C1925BCF5D00BE025A3F72D0BBD25EAF8A40C0E261F0CFE0CDB256D0DA80C5C255523E20D4B261423860D352694DD7C",
 "0C802728DD220CE326C1F19C0CCB2724F2D40CF2278BF2380CA52736F4640C7F2736F5DC0C4F272EF74A0C19272BF8B30BD92714FA170BB2275CFB7F0C22278D",
 "0CE90CDE26D90DAB0CBA267023F70C92277524320CA9289BDD250CF2281CF3250CE32844F42D0CFF28CFF3E30CCE28A2F5B10CA128A7F7490C7028A5F8BE0C38",
 "28A0FA2A0BFE289CFB940BC0288AFCF20B9B28DCFE4C0C3228FE0CD20CE1284B0DAF0CBB28FA244E0CC22996DD390C8D2A94DD350D5A29D8DDA20CF82930F4E3",
 "0CF029A5F5EA0CD92A08F72A0CF52A6FF68F0CAB2A15F8B90C792A16FA2C0C432A15FB9C0C082A0FFD0C0BCE2A0EFE750B9E2A0AFFAB0C2A2A770CA60CE029B6",
 "0DB40CBB2A6F24650C6E2BDFDD460D622B33DDDD0CEE2B17F75E0CD02B80F8940CF12C05F7AF0C9E2B83FA2B0C6C2B85FB9B0C362B86FD0C0BFD2B87FE830BC5",
 "2B86FFF40B992B7C01340BC42BCA0BD60C572BB30CFD0CD92B1D0DC40CBA2BDF24640C4D2D4CDD590D262C9FDDF10CD62D15F89A0CF32D05F7940CAA2CEEFA25",
 "0C7A2CF6FB9D0C462CFAFD0D0C102CFFFE820BDA2D06FFFC0BAC2CFA01680B8F2CC102710BAF2D510BBC0C422CFE0CFE0CCE2C690DE10CAB2D4C24530C352EBE",
 "DD6A0CFF2E0ADE190CE02E66F77D0CF52E82F6770CFA2DADF7060CBC2E90F8E70C9C2E61FA280C6D2E6AFBA00C3C2E6FFD100C072E75FE830BD42E73FFFD0BB0",
 "2E36013C0B912E1F02750BF82E920CCD0CD02D6A0E1F0C9D2E670E180D082E340EC30C942E8D24380C2B3030DD760CDD2F78DE3C0CE03023F4A90CFA302FF3BB",
 "0D002F75F45C0CF92F00F56D0CD22FB5F6310CAE3005F7790C9A2FD5F8B40C732FD8FA280C462FE2FB9E0C162FE3FD180BF32FABFE530BBA2FD8FFD20B9A2F4B",
 "016A0BCC301E0D2F0C6C2FED0E670CFA2F5C0F230C892F9624050CFD302E23630D152F0523B30C3F31B2DD920CCA30E1DE5C0CD53140F3840CFE31C9F27B0D08",
 "30D0F2EE0C9F3176F4990C8C3146F5CF0C72314AF7400C533153F8B40C2F314EFA310C18311BFB700BD9315DFCF30BBA30E2FEA00BF0316C0E6B0CE330720F8C",
 "0CA131870FCD0D0C312710490C24312B23C90CE0316623040C1832F1DD0C0CD73203DE930CB832F2DE590D133295DF060CA332E0F3050CF232E9F2130C5C32AF",
 "F4640C2D32B9F5D50C1232BAF74A0C09328CF8860BD632C4FA0B0BC43259FBC80C0E32EC0FD70D05320F10E00CB932EE11090D2732B411A30C81327B22DA0CEB",
 "332D21EA0D1B323222530BE8346FDC070C823428DDA50CE03410DE8C0D103362DF020CB83429F20C0D0934AEF1180D1433AEF1630C42345DF32C0C1633EFF42D",
 "0BCB3417F5B30BB833DDF74D0BAD33B0F8C10C3733F811030CD133E212080C12341022570CB7342A21710BBF35E2DAD90C3535D6DC1D0C8A3595DD350CDD3536",
 "DE410C87359FF1CD0CE635F8F0DD0C2C355CF2C80BB93544F4480C8C34E012730C3835E512F40CFB351313890CBA3611143E0D29357D14790CAC35C71FCB0CF8",
 "35F01EEF0D1C352D1F970CEF34AC20900C39356021090BEE375FDA970C4236D7DBB40CB6371ADCE90CF13697DDF10C693704F1590CD13718F07E0BD236AFF2DB",
 "0C07372514490D00364A153D0C8E372F15A70D0336CC16330C8837011E620CCE37411D430D0036821DF70BFE36E31FB90C1238DBDA5B0C933855DBE90CED3862",
 "DCF30D0137AEDD950C88385CF0350CE238A9EF3C0CF237C0EFD00BE2384DF19B0BD2383D15B80CCE376D16EA0C30385017250CD837B518130C4B389518C70CEE",
 "37C9197F0C5B389A1A3A0CEF37BB1AEC0C50387F1BA50CDB37941C3D0C3438321D120BD238121E620BD53A1DD96B0C5A3A24DAAB0CAF39E9DBA70CF4398CDC9C",
 "0C8E39DDEEC90CDC3A1CEDC00CF7394FEE680BF539CEF0320BE63BABD93C0C603B5BDA780CC83B58DB940D023AFFDC680C983BB0EC050CE43B94EAFA0D063AF5",
 "EBAB0CF43A8EECBB0C7B3B12ED750BED3B38EEBB0BFA3D21D92F0C743CCEDA740CD63CCADB8D0D0C3C71DC500CA13D15E9120CE23CF3E7F10CFA3C4DE8B80CEF",
 "3BEEE9E30C8A3C83EA9D0C053CF3EBC90BE73C4EED400C023E95D9270C7D3E40DA760CDC3E3EDB9E0D0F3DE5DC570CC83E85E6450CFC3E88E5510D053DC3E5F6",
 "0CF23D4FE6F70C8E3E1CE7C40C3E3E3BE8E60BF53E01EA4C0BFD4007D9280C743FAEDA760CD33FABDBC20D083F59DC8A0CC93FCBE4E40CF93FF7E3CF0D053F2A",
 "E4760C703FE3E6370C4A3F72E73F0BDE3F67E8CE0BE94179D9350C594119DA710CBF4120DC090CF940A3DCDB0CBD413AE3600CED414AE2340CFD408DE2E80C6A",
 "4155E4C20C4540E9E5CD0BD940D9E75B0BC842E7D9540C2B428EDA6F0C844286DBE60CED417CDD550CBF4286DD840CF641C8DE720CC742C1DF2A0CFB41CBDFDE",
 "0CBD42B4E0960CF341A4E1340CA2427AE2050C5042C9E3560C38425CE4590BD44249E5E90BE1442DDA760C374406DBE40C684406DD5A0C73440CDED00C63440A",
 "E0460C5543CAE17C0BFF4407E2F90BCA4387E4950BB0457ADAD70BD64599DC010C034579DD650C1D4547DE9B0BF24583E01C0BE04510E1CE0BAC469ADD780BB8",
 "4675DEE30E160000E38E0DF30000E29B0DDC0000E4A90E800000E4070DB1000014470D5F004415590E4B0087E2020DF000EFE1580E3A0065E4F50DDD00D7E618",
 "0E760101E53D0D4700CEE7150E0600D512680E23009A12FC0E37008214100E0F00B9157F0E7E00E315090D6400CE16BE0E28018BE1090E25018CE63F0E8C01B9",
 "E5760D89017CE76F0E83010C12BD0E21015D121D0E5A013015CF0DDC017C16DC0E5501C116060D3D017118050E330241E0EC0E450243E6550E89026FE58E0DD2",
 "0241E7730D42022AE8810D6B0278115A0E15021111DC0DFF025416E90E5F025515E10D6D0215182F0E3602F8E10C0E4B02F8E6540E780321E5730DF002F4E778",
 "0D6002CDE8960D4902FF115B0E1B02E711FA0E3F02F315FE0E72032F14FA0E8002B115550DEE030F17330D8702CB18440E540386E15C0E3D03BCE6080E6103AB",
 "E5070DF303A8E7740D6D037FE8A10E24039612690E0F03BD15880E4203AD147E0DEC03A716F90D8C0380184D0E1003E4E1BD0E23040EE2C40DB30471E3900E61",
 "03E9E4140E1A0449E4E70E120477E6360DE1045EE7710D660431E8A80E0B03E712D20D6E044013210E2F03DE13990D9F0451146C0DB6047815BA0DC1045C16F2",
 "0D7D0432184D0D90051AE4950DE1050EE5FB0DC50513E7710D5B04E5E8A70D5C051F15970D88051116F40D6304E6184A0D4405DBE4E70DA205C4E5FD0DA905C5",
 "E7700D52059AE8A80D2305D815F70D5505C416FD0D49059918400D6C0683E5FA0D950676E7720D52064FE8AC0D31068517090D37064C183A0D63074BE6330D8E",
 "0726E7740D5C06FEE8AF0D22075017420D2F06FB183D0D550823E63D0D8907EDE7750D5E07B8E8B30D18081B175A0D2907B918430D3B0956E64B0D7308FFE772",
 "0D5108B6E8AD0D1908E418490D290AC2E6560D550A5CE7700D350A03E89E0D0C0A60186A0D2F0C33E6490D510BD3E7700D280B74E8930D1C0BF0187D0D4F0DA2",
 "E6330D710D4AE7720D3C0CE9E8940D410D9618460D300D2019BD0D770F12E61B0D9D0EBBE7720D560E5CE8A30D370EDE17420D6C0EEF189E0D5A0EB019D40D21",
 "0E7B1AEC0D931093E5E10DC41027E76D0D730FCFE8B00D6F107D16D60D8B102A186B0D7B102419DD0D370FD41B050D5711DAE4F10DE011C9E6320DEF1195E774",
 "0D951141E8BD0D7511C012B80D9B11BA13AE0DAB118015560DFA11E116EF0DDC119B18620DB2119819DD0D5711451B150D771364E4C60DE212C9E5C70E2E1338",
 "E7440DB312E9E8F50DCB12E5112C0E0C12BD11E50E1E127612F40E43127C14690E47128815DC0E5512B8170B0E3D12AF18240E7A133D17C90E0E130419B70D89",
 "12BA1B250D7F14B8E48E0E1D1467E5C90E67144DE6E60E62142DE7A40E161464E8C70E6814C3E8200D64143EE9FA0DE214A60FA70E181426104C0E4813811140",
 "0E70139118D60E4E140B19E20DC5145C1B3F0E5F14FE1A5E0DC71613E4B50E5515CCE5A30E6F1518E6500E4F1563E8F50DB915C7EA320E651666E9720E7C1523",
 "0FFC0E0D15A30F4D0E0815DB1B6E0E77160F1AC90D5815AE1C5D0DCE17B8E46C0E561701E5500E131742EA860E831771E9E80D581724EB5C0DA517B90E460E2C",
 "16EC0EEB0E4B16CB1B780DB317061C650E6317D71BDC0DEA1927E44B0E6B1872E51E0E56181EEA980DB91866EB750E67193BEAEE0DE419230E2D0E83186F0ECF",
 "0DD3187D1CED0E8318E91C490E151A0DE44D0E7F19C0E4F30DE019E9EBCB0E8B1AA1EB2E0E271A5B0E300EA719D50EB00E30198E1D1A0DCD1A331DED0E791AAB",
 "1D620D991C10E3130DFD1B65E3D00E541AA7E4820DF01B55EC1F0E921BBFEB7C0EA11AEA0E870DFD1B9A0E060DE81B411E6B0E9D1BB51DD20DF21CF8E2F70E5B",
 "1CA6E3AB0E241C58EC290D951D03ECE00E441D84EC450E191D150E110E471C461E9D0DC11D151FA10E751D4B1F050DC61E85E1A20E161E3CE23A0E561D98E312",
 "0DA71E31ED120E5F1EEEEC690E171E600E140E0F1E141FE60D8E1EAE20B20E521F1020280DBB2057E0470DFE1FD9E0E80E431F21E1BF0DD01FA8ED380E772064",
 "EC8A0E351F360E2E0E0420600E1F0E9F1FC70E910DC51F9920FB0E78202720940E5E20D0E0900DF72140DFE80DE42148ED7C0E8921D4ECAF0DF321CD0E2D0EB0",
 "210F0EBE0E2620AA212A0E2D2197217C0DDD2326DEC20E262278DF610E2522B9ED800E8922F3ECEB0D782282EE530DD8233D0E3B0EA122870ED50D8C22AD2276",
 "0E56230F21DD0E7123AADF090DED244FDE680E4E239CED730DAB240EEE860E4A24B8EDAD0DBC24AB0E490E8823F90EEC0DE823EB228E0E902480221E0E482589",
 "DE600DDB25BBEEB80E60261DEDCE0D3A25A9EFE80DA926190E590E7025680F070E32250B229E0E2025F022D60D6227A6DD8A0E1726CBDE1A0E082730EECB0E73",
 "2791EDF70D7D272AF00D0D122730F1470D99278A0E6B0E5626D50F210D4B272223BF0E1B276423140D4728CEDD7C0E182878DE1D0E2D289AEEDC0E7528D4EE40",
 "0DB6289DF0110D4A28A2F1810D0F2899F2CB0DA229140E9E0E4128430F400D80284923BA0E46290323140E292A01DE510E4D299DEECF0DEE2A0BEFEB0E4C2A96",
 "EF090D792A14F1830D382A14F2FA0D1529F9F4640D032A43F5BD0D782A720E910E48296C0F790E1F2A400F6D0E922A1010040D9029B723C90E442A72231D0E3A",
 "2B08DE8A0E002C00DE910E972B7ADF130DF92B84F01C0E552BDFEF240D942B82F1810D502B8FF2FF0D2D2B90F4750D122B86F5DA0CFE2B59F6D40D572BDB0E9F",
 "0DFE2B850F870E8E2B2610490D8A2B2623CD0E372BE323110DD32D4BDEC10E8B2C98DF620E002CF3F02B0E5A2D4FEF360D9C2CF3F1840D532D02F2FE0D2D2D03",
 "F47B0D192CC5F5B70D022CB4F6E70D332D2C0EB70DE12D1E0FD20E6F2C9110850D8E2CC723A40E3E2D1C22DE0DB12EC9DF110E5F2DF6DFA30DFE2E68F02F0E56",
 "2EC4EF3D0D962E68F1850D502E3DF2C90D1C2E73F44E0D092DE8F5F40D852E910FC20E612DC210DF0E302E9110EA0E8E2E6511810E052E2222E10E702EE12205",
 "0E822DD922500D522E2D23A40D673033DF1A0E4D2F0FDFF70E122FF5E0020E842FBEE0970DEF2FDAF0310E4F3036EF2D0D932F9FF1540D2F2FAFF2F70D4C301C",
 "101C0DF62FF211430E7A2F6911EC0DC52F9522A70E5B300121A00D3B3195DF270DE93169E04F0E7130DFE0FE0DE53170F0000E52315FEEF60D5D30F5F1AA0D76",
 "316E11480E60307912640E20317C12AA0E7C312413290E18313D21430E68319E20510E7C30C120E00D713135225A0D8932F2DFFE0E613205E1670E3232DBE16C",
 "0E8532B1E20B0E2332A2EF1A0E72332AEE280E76320EEE710DBA32B5F0160D4D328EF13F0D9232E512AD0E6E31FA13C50E2C32EE141E0E803295149B0E0B32D4",
 "1FF10E5F32FB1ED20E77323B1F7A0D8B327C215E0D293462DF330D993456E06D0E14343CE1BD0E7433BCE2730E11344EEEBB0E6B345EEDCC0D8833CFF0390D30",
 "342913030D92344C141A0E69336115500E16344E15A10E7133EA163A0E2934911D080E6334811C1B0E8433E01CB90E7533711DBF0E0F33ED1E790D81344D1FA0",
 "0D4A33A920DB0D2635EDDEF70D79358EE0380DE43590E1AA0E6134D2E2E40E4135CFE3260E74357FE3A40E3B35C2ED8E0E773607EC980E80352EED1D0DC435C9",
 "EEDF0D69353FF0000D6C35B415A40E50348F16E70DD9359617250E5934DE180E0DF735D418C60E6934F2197C0DFF35D11A3B0E6734D31AED0DF735901BBE0DC0",
 "359E1CC00D7935671E270D373768DEAE0D7B3701E0300DC736FAE1A50E10370AE31D0E6B3655E4440E49373AE49E0E7336E1E51F0E3E3739EC270E6A375EEB23",
 "0E7F36A9EBC50DE93742ED6D0DB136D3EE730D3736C0EFC20D3736CF17180D6336DE18690D7636E219D90D6C36CF1B470D4B36921CBF0D2238B6DDAC0D5E38A7",
 "DEF70D88386FE0330DB83871E1AB0DE33877E31D0E09387CE4910E63378FE5E00E2B3883E62A0E6A37D9E7170E2D38C1E7D00E7237E4E8890E2938B8E93F0E6E",
 "37BDE9F80E1A3875EAC50DD038B5EC000DB93846ED000D48382AEE8D0D323A42DD6F0D6739E0DEC20D9339DEE0360DAE39E7E1AD0DBD39EFE3230DC539F2E493",
 "0DCC39F2E6030DCB39F7E7760DBE39F4E8E80DBC39B6EA200D6F39EFEB9C0D423974ED3B0D3E3BB5DD5D0D723B54DEBF0D963B52E0380DA33B61E1B20D9D3B64",
 "E3260D8B3B68E4990D773B64E60C0D753B2BE7420D493B58E8BE0D3F3AECEA650D403D27DD570D713CC7DEC20D8D3CCBE0400D8F3CD8E1B50D7B3CD8E32A0D66",
 "3CA2E4680D353CCAE5E50D213C50E77D0D353EA0DD660D603E41DEC30D743E44E0410D6D3E4DE1B70D5E3E17E2F90D2E3E0DE4950D1E4011DD930D3E3FB8DECD",
 "0D4B3FB2E0450D493F86E1860D263F7CE31E0D074111DDC20D1840F4DECF0D1F40E4E03E0D1740A9E1BF0EA00064E3060EAD00FBE2020EE400EDE34E0EB600A7",
 "E4380E9F010313E80ED401BAE1C80F040189E31D0EDA0159E46B0EAF01A412F10EBF01A5144A0E95016515340EDB0273E1C60F0F0240E31B0EE20212E4810EB1",
 "027112CF0ECC022813E20E9C022415230EC90329E1E00EF302F5E3200ECB02C7E4880EA1032512EC0EB102CB14310E9B03B3E20C0EBB0394E31A0EA30368E469",
 "0E80039B13080E90036B13E50EBE1385129A0EBC135014170EA8134B15840E91135116DA0E8014F4E7440EEB14BD113F0F35147712A20F5E14AD13DB0F271473",
 "157E0EFA147716F50EBB145418540E8F147519720E921624E65A0EAC1614E79A0E8B15ABE8630ECD160E0FF30F6D163F10F70F99158B12620FCA15A913620FC5",
 "15A114300FA2159115350FE1162314C70F7F15E916CD0F2C15E9186C0EC415C219CD0EBC17AEE6200EE11756E7710EC0172BE8DB0F2C17820FDC0FB9174E10CC",
 "0FDE16BD11AB0FEC164212B00FD5168015E50FC716F616FE0F96175018460FD617AF17A20F27175D19DA0EAF17211AEE0EE4191FE60C0F1E18CDE76B0F0C18C2",
 "E8DF0EB71880EA030F4C19220F890FC8186E10710FC9184F18800F8A18C619BC0FD31926191A0EF318AD1B430EFB1A91E5D70F4D1A3AE7680F451A3AE8E80EE9",
 "19ECEA2A0F531AA60F550FE219DA10400FC019D719E80F691A3B1B220FD11AC41A510ECF19FA1C630EC61BD7E4D50F421BDAE6310F721BA5E76A0F6C1BAFE8E9",
 "0F071B8EEA6C0EDD1BF20EBC0F941BE20F890FF71B4A102A0FA71B991B690FE51BC71AC00F191B851CBC0EF31D74E46F0F4F1D13E5FA0F8B1D13E76C0F861D24",
 "E8E50F341D23EA590EB81CD2EB750ECC1D720EA70F7C1D180F6910001CB810240FD31C7B1B7F0F8D1CFE1CA20FD91D611C0D0EEB1CFA1E0D0EE21ED2E32D0F4B",
 "1EBEE4C30F741E84E5FA0F9B1E86E76C0F931E97E8E50F4A1E98EA5A0ED21E3CEB880EC31EBC0EA80F741E8A0F6B0FFF1E2A10280FC31E161CD50F661E841E06",
 "0FD81F0D1D460EBE1E581F330ED62055E1C70F542030E3500F7A1FF1E48F0F9A1FF4E6010FA71FFCE7710F992007E8E40F582006EA590EE71FADEB980F54201D",
 "0F610FFB1F9E10380FA81FE01E5B0FF0200A1DB90F071FE01F950EC121BDE0920F2F2175E1AA0F8A2179E2BB0FB72126E4350FC02158E5D60FB2216CE76F0F9A",
 "2177E8E40F5F2176EA5A0EF6211EEBA70F5D21C80F930FF22113104E0FD920B91E750F7D21511F8A0FDB21B51F010EC8213920AD0EE5233CDFF10F7C22D2E16C",
 "0FD322AAE2830FE1222BE3910FE121FAE4EA0FD6224CE6120FBF22CBE7590FDB234CE6A10F9C22E3E8E10F6422ECEA5B0EF522BEEBE00F49233B0FAC0FE52283",
 "106A0FB5227A1FBB0F20229A20BA0FBC236E200D0EC924A4DF2D0F692456E0640FC62435E13D0FDE2388E1ED0FC52436E7A60FDF2465E7080FA1244CE8DE0F6C",
 "245FEA590F112455EBC90EA42404ECE00F3124A80FCA0FD123F1108A0F30243B212C0FD424B6203B0EE52621DF010F7025C1DFF70FD12562E0E00FD12520E7A6",
 "0FB125ACE8C20FD62634E7FD0F7625CAEA520F2125C9EBC90EB62568ECF00F27262610080FBC255310B10F6825C621360FE6262520620EC3258C221D0EF3278C",
 "DEFF0F892731DFEC0FE426D1E0BA0FBD271EE9040FDC2751E8600F882732EA4B0F332739EBCB0EC826D9ED040EEC279110010FBE266810F30F93275010EF0FF3",
 "271A11870F80273621490FEC2795207C0EDC26D922320EEB2901DF090F8D289FDFFA0FEE2842E0C20FD0280BE90D0FA62893EA330FD8291CE9730F4A28ABEBC8",
 "0ED02883ED440EC328FD10130F6928A3110C0FEA283F11DA0F8628A421540FE7290320850EED284B223F0ECE2A69DF1C0F752A10E0100FE829B0E0E20FB62A10",
 "EA7B0FDE2A47E9DA0F632A1AEBC40EF02A19ED3B0E8B29E4EE440F362A4911330FCE299A12190F7C2A1221530FDA2A7520710EEE29BB22470F432BB7E03D0FD3",
 "2B12E1170FCA2B0FEA7A0F802B84EBA30FC72C07EAB90F032B8AED390E992B2FEE580F022BE5115A0FC52AAB126F0F962B9612760FE82B6313200F712BAC2113",
 "0FD52BB520240EDC2B2B22450F062D4DE06C0FCC2C2AE1710F9D2D0DE17C0FEC2CDBE2210F7F2CFCEBCF0FCA2D50EAC50F0E2CF5ED380EA42C9AEE650EC82D52",
 "11780F682D0012BF0FD62C7113880FA92D171FF30FE62D5B1EFA0FEC2C811F7B0F452CF021120EC72CC0221D0EC32EAEE08D0F682E71E1CA0FD82DE5E28B0F87",
 "2E8CEBAD0FD12E84EAA00F0F2E63ED380EA72E0BEE6C0EF92E8E12930FC52D6E13F70F912E7714290FD92E1D14C70FB92E8F1E8C0FDE2EC11D870FEC2E021E2A",
 "0F612E981FDA0F022E0D212F0EF82FFDE1A40FC62EE3E2FD0F932FECE3330FDA2F93E3CE0FB82FCAEAC50FDF3051E9D20FE42F4BEA230F633010EBFC0F062FDA",
 "ED340EA12F7DEE6B0EB6301D12F10F2D2FD9140F0FCE2EF0156C0F9A2FE515A80FD72F8516530FA52FF41D000FCC30001BC80FDE2F4D1C8D0F60300E1E5F0F40",
 "2FA41F650ECD2FA820C80EBB319AE1F50F373148E3190FD03067E4710FA3315AE4B10FD930FDE5550FA63172EA580FD33156E95B0F593146EBC80F043113ED02",
 "0E9B3107EE430EBF316714290F29314A15810FC6302916F30F7E3138171D0FCF307118110F93317218C20FD63078197B0F9331661A2D0FD030521AC90F80312F",
 "1B9A0F3931831CEF0F2A31161DF40ECC31101F8D0ED732E0E3100F4932AFE4870FCB31A3E5FB0F9532A7E62A0FD231E2E71A0FA632D7E7C80FD631C9E8670FA2",
 "329DE93B0F6C32F3EA870F3132BBEBC50ECD3255ED560EB332D515AC0EFE32BF16F80F2832C318690F2F32C119DE0F2D32861B130EE332CC1C940EBA32521E3C",
 "0E9D3475E3700EF0342FE4880F373426E5F80F5A3430E76F0F5C3431E8DF0F3B3433EA530F0F3400EB910EB33402ECFD0E9733F517190EB8340618650EC33404",
 "19D90EBA33CC1B6C0E9D35BDE4AA0EDC35A2E6010F0035A7E7740F0635A8E8E50EFE3574EA220EBA357CEBCB0E9036E8E6140EAB36F5E7740EB236F0E8EB0EA7",
 "36B4EA810FFC165713D5100D17CF1166102B174F12C010401784143B1013173A15610FF2178A16CC1039191C1148107018C31295108118BE140D106218C11583",
 "102B18C416F10FF418C41826105C1A8C113B10A51A33129810BC1A32140D10A01A3B158310681A3E16FD10271A3718650FEF1A0F195C106F1C01113310C71BA6",
 "129A10E41BA5141210CB1BAE158510971BB016F710591BB0186E10111B8719CC10781D76113310D91D17129A10FE1D15141310E91D1E158610B81D1F16F61081",
 "1D22186910451D1F19DC10031D071B2110781EE7113A10E01E88129A110B1E86141310FC1E8F158510D01E9016F6109F1E901866106E1E9419DC10351E8D1B48",
 "0FF91E5B1C4A10712055114310DD1FF8129B11101FF7141311082000158510E0200016F610B6200018661091200119D7106620031B4E10221FD81CB8106321C2",
 "114E10D12168129B110D21671412110E2170158510ED217116F610C82171186610AC217019D7109121741B49106021721CC1101421531E1010022355E3091000",
 "22F3E48C0FEC22C6E5A7104E2332115D10BF22D9129B110422D81410111022E1158510F622E216F610D822E1186610C322E119D710B222E21B48108F22EB1CC2",
 "104A22E31E2D0FFC22B71F301005248EE1F61031247FE34610292448E4881001241DE600103324A3116E10A5244A129B10F42449140F110C2451158510FC2452",
 "16F610E42452186610D3245119D710C824521B4810AE245C1CBE107224581E33101D23FF1F5610222617E1BD104D25B7E312105325B8E48A102825B8E6010FF1",
 "257AE719101526061185108225BF129D10DC25B8140E110125C2158510FC25C316F610E925C3186610DC25C219D710D325C31B4710BE25CC1CBC108925CA1E33",
 "103625681F6D1033278CE1B91068272BE31010742729E489104C2737E6061005270EE76B104F2758129010BB272B140C10ED2731158510F3273416F610E62733",
 "186610DA273319D710D327341B4810C0273D1CBC108F273B1E33104026DA1F7F103528FEE1C41072289CE3131088289AE48C106D28A9E603102D28A3E7740FF1",
 "2862E883103328FA12D9109228A0140D10D0289F158410E128A416F610D928A4186610CE28A419D710C628A61B4910B328AF1CBF108528AB1E36103D284A1F89",
 "10262A6DE1DC106B2A0DE314108E2A0AE48B10822A16E602104E2A1CE77B100629F4E8E3100C2A57130210612A15141110A72A0C158010C42A1316F610C32A14",
 "186710B92A1619D810AD2A1B1B4D10992A201CC2106D2A1D1E36102E29BD1F8A100C2BCEE20410512B83E31810832B7AE48910872B87E60210612B91E77D1021",
 "2B88E8EB0FEB2B52E9EF10232BA9141710732B7F157A109C2B8316F410A32B88186810982B8C19DC10892B901B4E10712B921CC510552B5E1E0410142B5B1F5C",
 "10212D1AE31D10622CF0E48410772CFAE60110612D03E77A102B2CFFE8EC0FF32CA2EA070FFA2D2D148410352CFE158410662CF916EF10752D011869106C2D06",
 "19DC105A2D061B51104B2CD11C9510192CD61E350FFB2E9FE38B10302E6FE48E10522E71E5FC104B2E76E77C102D2E3DE8BA0FF62E33E9F00FF92E7615C61024",
 "2E6F16FC103A2E74186E10352E7319E1102D2E401B1F100A2E401CC30FF92FEAE4CC101C2FE4E60710232FE3E77F100A2F86E90D0FEE2F97172510002FA6186C",
 "10012F9D19DB0FF62F611B570FED310DE62D0FF83113E7740FF230D3E8C3"
].join(""),[
 "0002000100000000000100030004000000030005000000040005000700060004000700050006000900080007000900060008000B000A0009000B0008000A000D",
 "000C000B000D000A000C000F000E000D000F000C000F001100100012000F0010000E000F00120010001300120016001500140016001400170014001900180015",
 "001900140018001B001A0019001B00180002001A0001001A001C0001001A001B001C0001001C00030011001D00100010001D0013001D001E0013001D001F001E",
 "001E00210020001F0021001E002000230022002100230020002200250024002300250022002600240025002600250027002A00290028002A0028002B0028002D",
 "002C0029002D00280017002C00160016002C002D0027002E00260026002E002F002F00310030002E0031002F0030003300320031003300300034003200330034",
 "00330035003800370036003A003900360037003A0036003B003A0037002B003A002A002A003A003B0035003C00340034003C003D003D003F003E003C003F003D",
 "003E00410040003F0041003E0041004300420044004100420040004100440042004500440048004700460048004600490046004B004A0047004B0046004A004D",
 "004C004B004D004A004C004F004E004D004F004C004E00510050004F0051004E0050005300520051005300500052005500540053005500520054005700560055",
 "005700540056005900580057005900560058005B005A0059005B0058005C005A005B005C005B005D0060005F005E005E005F0038005E003800360061005E0036",
 "0062006100360062003600390043006300420042006300450063006400450063006500640064006700660065006700640066006900680067006900660068006B",
 "006A0069006B0068006A006D006C006B006D006A006D006F006E0070006D006E006C006D00700070006E00710072007000710073007000720073007500740072",
 "00750073007400770076007500770074007600790078007700790076004900780048004800780079005D007A005C005C007A007B007B007D007C007A007D007B",
 "007E007C007D007E007D007F00820081008000800081006000800060005E00830080005E00840083005E0084005E0061006F0085006E006E00850071007F0086",
 "007E007E0086008700880087008600880086008900820080008A008B0082008A008C0082008B008A008000830089008D00880088008D008E008F008E008D008F",
 "008D00900093009200910092008C0091008C00940091008C008B009400900095008F008F00950096009700960095009700950098009300910099009A00930099",
 "009B0093009A0099009100940098009C0097009D009C0098009E009B009A009E009F009B009D00A0009C009C00A000A100A200A100A000A200A000A300A600A5",
 "00A400A5009F00A4009F00A700A4009F009E00A700A300A800A200A900A800A300A600A400AA00AB00A600AA00AC00A600AB00AA00A400A700A900AD00A800AE",
 "00AD00A900AF00AC00AB00AF00B000AC00AE00B100AD00B200B100AE00B500B400B300B500B300B600AF00B300B000B000B300B400B200B700B100B800B700B2",
 "00B900B500B600B900BA00B500B800BB00B700BC00BB00B800BF00BE00BD00BF00BD00C000B900BD00BA00BA00BD00BE00BC00C100BB00C200C100BC00C300BF",
 "00C000C300C400BF00C200C500C100C600C500C200C900C800C700C900C700CA00C300C700C400C400C700C800CD00CC00CB00CB00CC00CE00CB00C500C600CB",
 "00C600CD00CF00C900CA00CF00D000C900CC00D100CE00D200D100CC00D500D400D300D400D600D300D600CF00D300D600D000CF00D900D800D700D200D900D7",
 "00DA00D200D700D100D200DA00DC00DB00D400D500DC00D400DD00DC00D500D400DB00D600D700D800DE00D800DF00DE00D800E000DF00D700DE00DA00E100DC",
 "00DD00E100E200DC00E500E400E300E300E400E600E300DF00E000E300E000E500E700E200E100E700E800E200EB00EA00E900ED00EC00E900EC00EB00E900EC",
 "00EE00EB00EC00E600E400EC00E400EE00EF00E800E700EF00F000E800F300F200F100F100F200F400F600F100F500F600F300F100F800F500F700F800F600F5",
 "00F900E900EA00F800F900EA00F700F900F800E900F900ED00FA00F000EF00FA00FB00F000FE00FD00FC00FC00FD00FF010100FC0100010100FE00FC01030100",
 "0102010301010100010501020104010501030102010701040106010701050104010901060108010901070106010B0108010A010B01090108010D010A010C010D",
 "010B010A010F010C010E010F010D010C0111010E01100111010F010E011301100112011301110110011501120114011501130112011701140116011701150114",
 "011901160118011901170116011B0118011A011B01190118011D011A011C011D011B011A011F011C011E011F011D011C0121011E01200121011F011E01230120",
 "0122012301210120012200F400F2012200F20123012400FB00FA0124012500FB012801270126012601270129012B0126012A012B01280126012D012A012C012D",
 "012B012A012F012C012E012F012D012C0131012E01300131012F012E013301300132013301310130013501320134013501330132013701340136013701350134",
 "013600FF00FD013600FD0137013801250124013801390125013C013B013A013A013B013D013A01290127013A0127013C013E01390138013E013F013901420141",
 "01400140014101430140013D013B0140013B01420144013F013E01440145013F014801470146014601470149014601430141014601410148014A01450144014A",
 "014B0145014E014D014C014C014D014F014C01490147014C0147014E0150014B014A01500151014B0154015301520152015301550152014F014D0152014D0154",
 "015601510150015601570151015A015901580153015A0158015B0153015801550153015B015C01570156015C015D015701580159015E0159015F015E01590160",
 "015F0158015E015B0161015D015C01610162015D0165016401630163016401660163015F01600163016001650167016201610167016101680168016901670167",
 "0169016A016D016C016B016B016C016E0170016B016F0170016D016B016F01660164016F016401700171016A016901710172016A017501740173017301740176",
 "0173016E016C0173016C017501770172017101770171017801780179017701770179017A017D017C017B017B017C017E017B01760174017B0174017D017F017A",
 "0179017F0179018001800181017F017F018101820185018401830183018401860188018301870188018501830187017E017C0187017C01880189018201810189",
 "0181018A018C018A018B018C0189018A018B018D018C018C018D018E01910190018F01930192018F01920191018F019201940191019601920195019601940192",
 "0195018601840195018401960197018E018D0197018D0198019A01980199019A01970198019C0199019B019C019A0199019E019B019D019E019C019B019F018F",
 "0190019E019F0190019D019F019E018F019F0193000301A0000401A10007000401A1000401A001A20009000701A2000701A101A3000B000901A3000901A201A4",
 "000D000B01A4000B01A301A5000F000D01A5000D01A401A50011000F01A801A701A60015001601A601A7001501A601A9001501A7001501AA001901A901AA0015",
 "001901AB001B01AA01AB0019001B01AC001C01AB01AC001B0003001C01A0001C01AD01A0001C01AC01AD01A001AD01A101A101AD01AE01A101AE01A201A201AE",
 "01AF01A201AF01A301A301AF01B001A301B001A401A401B001B101A401B101A501A501B101B201A501B2001101B2001D001101B201B3001D001D01B4001F01B3",
 "01B4001D001F01B5002101B401B5001F002101B6002301B501B6002101B601B801B7002501B601B7002301B6002501B70027002501BB01BA01B90029002A01B9",
 "01BA002901B901BC002901BA01A6002D01A8002D01BC01A8002D002901BC002D01A6001601B801BD01B701B701BD002701BD002E002701BD01BE002E002E01BF",
 "003101BE01BF002E01BF01C101C0003301BF01C0003101BF003301C00035003301C401C301C201C601C501C201C601C201C301C801C701C501C801C501C601CA",
 "01C901C701CA01C701C801CC01CB01C901CC01C901CA01CD01CB01CC01CF01CE003701CF0037003801B9003B01BB003B01CE01BB003B003701CE003B01B9002A",
 "01C101D001C001C001D0003501D0003C003501D001D1003C003C01D2003F01D101D2003C01D201D401D3004101D201D3003F01D2004101D30043004101D601D5",
 "004701D600470048004701D7004B01D501D7004701C2004D01C4004D01D701C4004D004B01D7004D01C2004F004F01C201C5004F01C50051005101C501C70051",
 "01C70053005301C701C9005301C90055005501C901CB01CD01D801CB01D8005501CB01D800570055005701D9005901D801D90057005901DA005B01D901DA0059",
 "005D005B01DA005D01DA01DB01DD01DC005F01DD005F00600038005F01CF01CF005F01DC01D401DE01D301D301DE004301DE0063004301DE01DF0063006301E0",
 "006501DF01E00063006501E1006701E001E10065006701E2006901E101E2006701E201E401E3006B01E201E3006901E2006B01E5006D006B01E5006B01E301E5",
 "006F006D007101E60072007201E601E701E8007201E70075007201E8007501E9007701E801E90075007701EA007901E901EA00770048007901D601D6007901EA",
 "01DB01EB005D005D01EB007A007A01EC007D01EB01EC007A007F007D01EC007F01EC01ED01EF01EE008101EF008100820060008101DD01DD008101EE01E401F0",
 "01E301E301F001E501E501F001F101E501F1006F01F10085006F01F101F200850071008501E6008501F301E6008501F201F301E601F301E701ED01F4007F007F",
 "01F400860089008601F4008901F401F501F801F701F601F701EF01F601EF008C01F601EF0082008C01F501F90089008901F9008D0090008D01F9009001F901FA",
 "01F801F60092009301F8009201FB01F80093009201F6008C01FA01FC0090009001FC00950098009501FC009801FC01FD009B01FB0093009B01FE01FB01FD009D",
 "009801FF009D01FD020202010200020101FE020001FE009F020001FE009B009F01FF0203009D009D020300A000A300A0020300A3020302040202020000A500A6",
 "020200A50205020200A600A50200009F020400A900A3020600A9020400AC020500A600AC02070205020600AE00A9020800AE020600B0020700AC00B002090207",
 "020800B200AE020A00B20208020C020B00B4020C00B400B500B000B40209020900B4020B020A00B800B2020D00B8020A00BA020C00B500BA020E020C020D00BC",
 "00B8020F00BC020D00BF021000BE0210021100BE021100BA00BE0211020E00BA020F00C200BC021200C2020F02140213021000BF0214021000C4021400BF0210",
 "02130211021200C600C2021500C6021200C9021600C80216021700C8021700C400C80217021400C40219021800CD00CD021800CC00CD00C6021500CD02150219",
 "021B021A021600C9021B021600D0021B00C90216021A0217021800D200CC021C00D2021800D6021B00D000D6021D021B021F021E00D900D9021E00D800D900D2",
 "021C00D9021C021F0221022000DB022100DB00DC00D600DB021D021D00DB0220021E00E000D8022200E0021E00E2022100DC00E2022302210225022400E500E5",
 "022400E400E500E0022200E50222022500E8022300E200E8022602230228022700EB00EB022700EA022900EB00EE0229022800EB00EE00E4022400EE02240229",
 "00F0022600E800F0022A0226022B00F200F3022B00F3022C00F3022D022C00F300F6022D022E00F600F8022E022D00F600F800EA022700F80227022E00FB022A",
 "00F000FB022F022A02320231023002340233023002300233023200FD00FE023400FE0233023400FE02350233023600FE01010236023500FE0237010101030237",
 "02360101023801030105023802370103023901050107023902380105023A01070109023A02390107023B0109010B023B023A0109023C010B010D023C023B010B",
 "023D010D010F023D023C010D023E010F0111023E023D010F023F01110113023F023E01110240011301150240023F011302410115011702410240011502420117",
 "011902420241011702430119011B0243024201190244011B011D02440243011B0245011D011F02450244011D0246011F012102460245011F0247012101230247",
 "02460121012300F2022B02480123022B0247012302480248022B022C0125022F00FB01250249022F024B024A01280128024A0127024C0128012B024C024B0128",
 "024D012B012D024D024C012B024E012D012F024E024D012D024F012F0131024F024E012F0250013101330250024F013101350230023102500135023101330135",
 "02500230013501370230013702340234013700FD013902490125013902510249025402530252013B013C0252013C02540252013C02550254013C0127024A013C",
 "024A0255013F02510139013F0256025102590258025702590257025302530257025202570141025201410142025202520142013B01450256013F0145025A0256",
 "025D025C025B025D025B02580258025B0257025B01470257014701480257025701480141014B025A0145014B025E025A025B025C014E025C014D014E025C025F",
 "014D025B014E01470151025E014B01510260025E0262026101540154026101530154014D025F0154025F026201570260015101570263026002650264015A015A",
 "02640159015A01530261015A02610265015D02630157015D026602630269026802670264026902670160026402670159026401600162026B026A02660162026A",
 "015D01620266026B026C026A026F026E026D026F026D02680268026D0267026D016402670164016502670267016501600167026B01620167016A026B016A026C",
 "026B016A0270026C02720271016D016D0271016C0170026D026E02720170026E016D01700272026D01700164017202740273027001720273016A017202700274",
 "027502730277027601750175027601740175016C027101750271027701770274017202790278017A017A027801770278027501770275027401770279027A0278",
 "027D027C027B017C017D027B017D027D027B017D027E027D017D01740276017D0276027E017F0279017A0280027F01820182027F017F027F027A017F027A0279",
 "017F02800281027F0284028302820184018502820185028402820185028502840188027B027C02850188027C018501880285027B0188017C0189028001820286",
 "02810280018902860280018C0286018902880287018E0287018C018E02870286018C028802890287028C028B028A01900191028A0191028C028A0191028D028C",
 "028E01910194028E028D0191019602820283028E0196028301940196028E02820196018401970288018E028F028902880197028F0288019A028F01970290019A",
 "019C0290028F019A019E028A028B0290019E028B019C019E0290028A019E01900292029101A7029201A701A801A7029301A90291029301A701A9029401AA0293",
 "029401A901AA029501AB0294029501AA01AB029601AC0295029601AB01AC029701AD0296029701AC01AD029801AE0297029801AD01AE029901AF0298029901AE",
 "01AF029A01B00299029A01AF01B0029B01B1029A029B01B001B1029C01B2029B029C01B101B2029D01B3029C029D01B201B3029E01B4029D029E01B301B4029F",
 "01B5029E029F01B4029F02A102A001B6029F02A001B5029F01B602A001B801B602A402A302A202A602A502A202A602A202A302A802A702A502A802A502A602AA",
 "02A902A702AA02A702A802AB02A902AA02AD02AC01BA02AD01BA01BB01BA02AE01BC02AC02AE01BA01A801BC0292029201BC02AE02A102AF02A002A002AF01B8",
 "02AF01BD01B802AF02B001BD01BD02B101BE02B002B101BD02B102B302B201BF02B102B201BE02B101BF02B201C101BF02B602B502B402B802B702B402B802B4",
 "02B502B702B802A402B702A402A201C402B702A201C301C402A201C302A201C601C602A202A501C602A501C801C802A502A701C802A701CA01CA02A702A902AB",
 "02B902A902B901CA02A902B901CC01CA02BB02BA01CD01CC02BB01CD02B902BB01CC02BC02BA02BB02BF02BE02BD01CE01CF02BD02BE01CE02BD02C001CE02BE",
 "01BB01CE02AD02AD01CE02C002B302C102B202B202C101C102C101D001C102C102C201D001D002C301D102C202C301D002C302C502C401D202C302C401D102C3",
 "01D202C401D401D202C802C702C602C602C702B602C602B602B401D602C602B401D501D602B401D502B401D701D702B402B701D702B701C402BA01D801CD02BC",
 "02C902BA02C901D802BA02C901D901D801D902CA01DA02C902CA01D901DB01DA02CA01DB02CA02CB02CE02CD02CC02CC02CD02BF02CC02BF02BD01DD02CC02BD",
 "01DC01DD02BD01DC02BD01CF02C502CF02C402C402CF01D402CF01DE01D402CF02D001DE01DE02D101DF02D002D101DE01DF02D201E002D102D201DF02D202D4",
 "02D301E102D202D301E002D201E102D501E201E102D501E102D302D501E401E201E702D601E801E802D602D702D801E802D701E901E802D802C601EA02C801EA",
 "02D802C801EA01E902D801EA02C601D602CB02D901DB01DB02D901EB01EB02DA01EC02D902DA01EB01ED01EC02DA01ED02DA02DB02CE02CC01EE01EF02CE01EE",
 "02DC02CE01EF01EE02CC01DD02D402DD02D302D302DD02D502D502DD02DE02D502DE01E402DE01F001E402DE02DF01F001F002E001F102DF02E001F001F102E1",
 "01F202E002E101F101F202E201F302E102E201F201E701F302D601F302E302D601F302E202E302D602E302D702DB02E401ED01ED02E401F401F501F402E401F5",
 "02E402E502E702E601F702E701F701F801EF01F702DC02DC01F702E602E502E801F501F502E801F901FA01F902E801FA02E802E901FB02E701F801FB02EA02E7",
 "01FC01FA02EB01FA02EC02EB01FA02E902EC02EB01FD01FC01FE02EA01FB01FE02ED02EA02EC02EE02EB01FD02EB02EE02EF01FD02EE01FF01FD02EF020202F0",
 "020102F002F1020102F101FE020102F102ED01FE020301FF02F201FF02F302F201FF02EF02F302F20204020302F502F402F0020202F502F0020502F5020202F0",
 "02F402F102F302F602F2020402F202F602F7020402F60206020402F7020702F50205020702F802F502F70208020602F9020802F7020902F80207020902FA02F8",
 "02F9020A020802FB020A02F9020C02FC020B02FC02FD020B02FD0209020B02FD02FA020902FB020D020A02FE020D02FB030002FF02FC020C030002FC020E0300",
 "020C02FC02FF02FD02FE020F020D0301020F02FE02110300020E02110302030003010212020F0303021203010305030402130305021302140211021303020302",
 "021303040308030703060303030803060215030303060212030302150217030502140217030903050306030702190307021802190307030A0218030602190215",
 "021B030B021A030B030C021A030C0217021A030C03090217030F030E030D030A030F030D021C030A030D0218030A021C03110310030B021B0311030B021D0311",
 "021B030B0310030C030D030E021F030E021E021F030E0312021E030D021F021C0221031302200313031402200314021D022003140311021D03120222021E0315",
 "02220312022303160313022303130221031403130317031703130316031903180225022503180224022502220315022503150319031B031A03160223031B0316",
 "0226031B02230316031A0317031D031C02280228031C0227031E02280229031E031D022802290224031802290318031E022A031B0226022A031F031B03220321",
 "0320032403230320032003230322032603250324032403250323032803270326032603270325032A03290328032803290327032A032B0329032D032C022D022D",
 "032C022C032E022D022E032E032D022D022E0227031C022E031C032E022F031F022A022F032F031F033203310330033403330330033003330332033603350334",
 "033403350333033803370336033603370335023102320338023203370338023203390337033A02320233033A03390232033B02330235033B033A0233033C0235",
 "0236033C033B0235033D02360237033D033C0236033E02370238033E033D0237033F02380239033F033E023803400239023A0340033F02390341023A023B0341",
 "0340023A023C032003210341023C0321023B023C03410320023C023D0320023D03240324023D023E0324023E03260326023E023F0326023F03280328023F0240",
 "03280240032A0342032B032A02400342032A02410342024003430241024203430342024103440242024303440343024203450243024403450344024303460244",
 "02450346034502440347024502460347034602450348024602470348034702460349024702480349034802470248022C032C0248032C03490249032F022F0249",
 "034A032F034D034C034B024A024B034B024B034D034B024B034E034D034F024B024C034F034E024B024D03300331034F024D0331024C024D034F0330024D024E",
 "0330024E03340334024E024F0334024F03360336024F02500336025003380338025002310251034A024902510350034A0352035102540254035102530255034B",
 "034C03520255034C025402550352034B0255024A025603500251025603530350035503540259025903540258025902530351025903510355025A03530256025A",
 "0356035303580357025D025D0357025C025D02580354025D03540358025E0356025A025E03590356035C035B035A0357035C035A025F0357035A025C0357025F",
 "02600359025E0260035D0359035A035B0262035B02610262035B035E0261035A0262025F0263035D02600263035F035D03610360026502650360026402650261",
 "035E0265035E0361026603630362035F0266036202630266035F036303640362036603650269026903650268026902640360026903600366026A03630266026A",
 "026C0363026C03640363026C0367036403690368026F026F0368026E026F02680365026F036503690270036B036A03670270036A026C02700367036B036C036A",
 "036F036E036D02710272036D0272036F036D02720370036F0272026E03680272036803700273036B027002730275036B0275036C036B02750371036C03740373",
 "037203740372036E036E0372036D03720276036D02760277036D036D027702710375037102750375027502780278027A03750375027A037603780377027D027D",
 "0377027C027E037203730378027E0373027D027E03780372027E027603790376027A0379027A027F037B037A0281037A027F0281037A0379027F037B037C037A",
 "037F037E037D02830284037D0284037F037D02840380037F0381028402850381038002840285027C03770285037703810286037B02810382037C037B02860382",
 "037B028703820286038403830289038302870289038303820287038603850384038403850383028B028C0386028C03850386028C038703850388028C028D0388",
 "0387028C028E037D037E0388028E037E028D028E0388037D028E0283028F038402890384028F029003840290038603860290028B038B038A0389038C0389038A",
 "038F038E038D0390038D038E03930392039103910392038B03890391038B0394039103890389038C0395039603890395039403890396039703960395038F038D",
 "0398038F03980399038D0390039A039B038D039A0398038D039B039C039B039A03930391039D0393039D039E039F03910394039D0391039F03A003940396039F",
 "039403A00396039703A1039603A103A003A403A303A203A203A30399039803A2039903A503A2039803A60398039B03A5039803A6039B039C03A7039B03A703A6",
 "039E039D03A8039E03A803A903AA039D039F03A8039D03AA03AB039F03A003AA039F03AB03A003A103AC03A003AC03AB03A403A203AD03A403AD03AE03AF03A2",
 "03A503AD03A203AF03A603B103B003AF03A603B003A503A603AF03B103A603A703A903A803B203A903B203B303B403A803AA03B203A803B403B503AA03AB03B4",
 "03AA03B503AB03AC03B603AB03B603B503B703AE03AD03B703AD03AF03B703AF03B803B803AF03B003B303B203B903B303B903BA03BB03B203B403B903B203BB",
 "03B503BD03BC03BB03B503BC03B403B503BB03BD03B503B603BE03BA03B903BE03B903BB03BE03BB03BF03BF03BB03BC03C203C103C003C403C303C003C403C0",
 "03C103C503C303C403C803C703C603CA03C903C603CA03C603C703C903CA03C203C003C903C203CB03C903C003CC03C003C303CB03C003CC03C303C503CD03C3",
 "03CD03CC03D003CF03CE03CE03CF03C803C603CE03C803D103CE03C603D203C603C903D103C603D203D303C903CB03D203C903D303D403CB03CC03D303CB03D4",
 "03CC03CD03D503D603CC03D503D403CC03D603D703D603D503DA03D903D803DB03D803D903DE03DD03DC03DC03DD03D003CE03DC03D003DF03DC03CE03E003CE",
 "03D103DF03CE03E003E103D103D203E003D103E103E203D203D303E103D203E203E303D303D403E203D303E303E403D403D603E303D403E403D603D703E503D6",
 "03E503E403E803E703E603EA03E903E603EA03E603E703E903EA03DA03D803E903DA03EB03E903D803D803DB03EC03ED03D803EC03EB03D803ED03EF03EE03ED",
 "03EF03ED03EC03F003EE03EF03DE03DC03F103DE03F103F203F303DC03DF03F103DC03F303F403DF03E003F303DF03F403F503E003E103F403E003F503F603E1",
 "03E203F503E103F603F703E203E303F603E203F703F803E303E403F703E303F803E403E503F903FA03E403F903F803E403FA03FB03FA03F903FD03FC029103FD",
 "02910292029103FE029303FC03FE029103E6029403E8029403FE03E80294029303FE029403E60295029503E603E9029503E90296029603E903EB029603EB0297",
 "029703EB03ED029703ED0298029803ED03EE03F003FF03EE03FF029803EE03FF0299029802990400029A03FF04000299029A0401029B04000401029A04010403",
 "0402029C04010402029B0401029C0404029D029C0404029C04020405029E029D0405029D04040406029F029E0406029E0405040602A1029F03F203F1040703F2",
 "04070408040903F103F3040703F1040902A4040902A3040903F402A3040903F303F402A303F402A602A603F403F502A603F502A802A803F503F602A803F602AA",
 "02AA03F603F702AA03F702AB03F7040A02AB03F703F8040A040B03F803FA040A03F8040B03FA03FB040C040D03FA040C040B03FA040D040E040D040C0410040F",
 "02AC041002AC02AD02AC041102AE040F041102AC029202AE03FD03FD02AE04110403041204020402041204040404041204130404041304050405041304140405",
 "041404060406041404150406041502A1041502AF02A10415041602AF04160418041702B00416041702AF041602B0041902B102B0041902B00417041902B302B1",
 "041C041B041A041A041B0408041A0408040702B6041A040702B502B6040702B5040702B802B80407040902B8040902A4040A02B902AB02B9040A02BB02BB040A",
 "040B02BB040B02BC040B041D02BC040B040D041D040D040E041E041F040D041E041D040D041F0420041F041E0422042102BE042202BE02BF02BE042302C00421",
 "042302BE02AD02C00410041002C004230418042404170417042404190419042404250419042502B3042502C102B30425042602C104260428042702C204260427",
 "02C1042602C2042902C302C2042902C20427042902C502C3041C041A02C702C8041C02C7042A041C02C802C7041A02B6041D02C902BC02C9041D02CA02CA041D",
 "041F042C042B02CB042C02CB02CA0420042C02CA041F042002CA042D042B042C02CE042E02CD042E042F02CD042F02BF02CD042F042202BF0428043004270427",
 "043004290429043004310429043102C5043102CF02C50431043202CF04320434043302D00432043302CF043202D0043502D102D0043502D00433043602D202D1",
 "043602D10435043602D402D20438043702D8043802D802D702C802D8042A042A02D80437042B02D902CB042D0439042B043902D9042B043902DA02D902DB02DA",
 "043902DB0439043A043C043B042E02CE043C042E02DC043C02CE042E043B042F0434043D04330433043D04350435043D043E0435043E04360436043E043F0436",
 "043F02D4043F02DD02D4043F044002DD04400442044102DE0440044102DD044002DE044302DF02DE044302DE0441044402E002DF044402DF0443044502E102E0",
 "044502E0044402E104450446044702E1044602E202E1044702E2044802E30447044802E202D702E30438043802E30448043A044902DB02DB044902E402E502E4",
 "044902E50449044A02E7044B02E6044B044C02E6044C02DC02E6044C043C02DC0442044D04410441044D04430443044D044E0443044E04440444044E044F0444",
 "044F04450445044F045004450450044602E802E5045102E50452045102E5044A0452045102E902E804540453044B02E70454044B02EA045402E7044B0453044C",
 "04520455045102E904510455045602E9045502EC02E9045602ED045402EA02ED045704540456045802EC02EC045802EE02EF02EE045802EF0458045902F10457",
 "02ED02F1045A0457045902F302EF045B02F3045902F5045C02F4045C045D02F4045D02F102F4045D045A02F102F602F3045E02F3045F045E02F3045B045F045E",
 "02F702F602F80460045C02F8045C02F5045D045C04610461045C0460045E045F04620462045F0463046202F902F7046202F7045E02FA0464046002FA046002F8",
 "04610460046504650460046404630466046202F904620466046702F9046602FB02F9046704690468046402FA0469046402FD046902FA046404680465046702FE",
 "02FB046A02FE04670300046B02FF046B046C02FF046C02FD02FF046C046902FD046F046E046D046A046F046D0301046A046D02FE046A030104710470046B0300",
 "0471046B030204710300046B0470046C046D046E04720472046E047304720303030104720301046D030504740304047404750304047503020304047504710302",
 "0472047303080473030703080473047603070472030803030309047704740309047403050475047404780478047404770476030A03070479030A0476047B047A",
 "04770309047B0477030C047B03090477047A0478047D047C030F030F047C030E030F030A0479030F0479047D0311047E0310047E047F0310047F030C0310047F",
 "047B030C047C0312030E04800312047C04820481047E03110482047E031404820311047E0481047F048504840483048004850483031504800483031204800315",
 "031704820314031704860482048304840319048403180319048404870318048303190315031B0488031A04880489031A04890317031A048904860317048B048A",
 "031D031D048A031C048C031D031E048C048B031D031E03180487031E0487048C031F048D0488031F0488031B04890488048E048E0488048D04910490048F0493",
 "0492048F048F04920491049504940493049304940492049704960495049504960494049904980497049704980496049B049A04990499049A0498049D049C049B",
 "049B049C049A03210322049D0322049C049D0322049E049C049F03220323049F049E032204A00323032504A0049F032304A10325032704A104A0032504A20327",
 "032904A204A1032704A404A3032B04A30329032B04A304A2032904A604A504A404A404A504A304A604A704A504A904A8032D032D04A8032C04AA032D032E04AA",
 "04A9032D032E031C048A032E048A04AA032F04AB048D032F048D031F048E048D04AC04AC048D04AB04AF04AE04AD04B104B004AD04AD04B004AF0331033204B1",
 "033204B004B1033204B204B004B30332033304B304B2033204B40333033504B404B3033304B50335033704B504B4033504B60337033904B604B5033704B70339",
 "033A04B704B60339033B048F049004B7033B0490033A033B04B7048F033B033C048F033C04930493033C033D0493033D04950495033D033E0495033E04970497",
 "033E033F0497033F04990499033F034004990340049B049B03400341049B0341049D049D03410321034204A4032B04A40342034304A4034304A604B804A704A6",
 "034304B804A6034404B8034304B90344034504B904B8034404BA0345034604BA04B9034504BB0346034704BB04BA034604BC0347034804BC04BB034704BD0348",
 "034904BD04BC03480349032C04A8034904A804BD034A04BE04AB034A04AB032F04AC04AB04BF04BF04AB04BE04C204C104C0034C034D04C0034D04C204C0034D",
 "04C304C2034E04AD04AE04C3034E04AE034D034E04C304AD034E034F04AD034F04B104B1034F0331035004C404BE035004BE034A04BF04BE04C504C504BE04C4",
 "04C804C704C604C804C604C104C104C604C004C6035104C00351035204C004C00352034C035304C904C4035304C4035004C504C404CA04CA04C404C904CD04CC",
 "04CB04CD04CB04C704C704CB04C604CB035404C60354035504C604C603550351035604CE04C9035604C9035304CA04C904CF04CF04C904CE04CB04CC035804CC",
 "0357035804CC04D0035704CB03580354035904D104CE035904CE035604CF04CE04D204D204CE04D104D404D3035C035C04D3035B035C035704D0035C04D004D4",
 "035D04D504D1035D04D1035904D204D104D604D604D104D504D904D804D704D304D904D7035E04D304D7035B04D3035E035F04DA04D5035F04D5035D04D604D5",
 "04DB04DB04D504DA04DE04DD04DC04DE04DC04D804D804DC04D704DC036004D70360036104D704D70361035E036204DA035F0362036404DA036404DB04DA0364",
 "04DF04DB04E204E104E004E204E004DD04DD04E004DC04E0036504DC0365036604DC04DC03660360036704E404E304DF036704E30364036704DF04E404E504E3",
 "04E804E704E604E804E604E104E104E604E004E6036804E00368036904E004E003690365036A04E40367036A036C04E4036C04E504E4036C04E904E504EB04EA",
 "036F036F04EA036E037004E604E704EB037004E7036F037004EB04E603700368037104ED04EC04E9037104EC036C037104E904ED04EE04EC04F104F004EF0373",
 "037404EF037404F104EF037404F204F10374036E04EA037404EA04F2037504ED037104F404F30376037604F3037504F304EE037504EE04ED037504F404F504F3",
 "04F804F704F604FA04F904F604F604F904F804F904FA04F004F004FA04EF04FA037704EF0377037804EF04EF03780373037904F4037604FB04F504F4037904FB",
 "04F4037A04FB037904FD04FC037C04FC037A037C04FC04FB037A04FF04FE04FD04FD04FE04FC0501050004FF04FF050004FE0503050205010501050205000505",
 "05040503050305040502037E037F0505037F05040505037F05060504038004F604F70506038004F7037F0380050604F60380038104F6038104FA04FA03810377",
 "038204FD037C04FD0382038304FD038304FF04FF0383038504FF0385050105010385038705010387050305030387038805030388050505050388037E05090508",
 "0507050B050A0507050B05070508050C050A050B050E050D038A050E038A038B0510050F038C038A0510038C050D0510038A0511050F05100514051305120512",
 "05130509051205090507038F05120507038E038F0507038E050703900507051503900507050A0515050A050C05160517050A05160515050A0517051805170516",
 "051A05190392051A03920393038B0392050E050E03920519050F0395038C051C051B0397051C039703950511051C0395050F05110395051D051B051C05140512",
 "051E0514051E051F0399051E038F038F051E05120515039A0390039A0515039C05150520039C0515051705200517051805210522051705210520051705220523",
 "05220521039E051A0393039E0524051A052503A1051B051B03A10397051B051D05260527051B05260525051B0527052805270526051F051E03A303A4051F03A3",
 "0529051F03A403A3051E0399052A03A70520052003A7039C052B05200522052A0520052B05220523052C0522052C052B052F052E052D052E0524052D052403A9",
 "052D0524039E03A9053003AC0525052503AC03A105310525052705300525053105270528053205270532053103AE052903A403AE05330529053403B003B103A7",
 "052A03B1052A053403B1052A053505340536052A052B0535052A0536052B052C0537052B05370536052F052D0538052F0538053903B3053803A903A90538052D",
 "053A03B60530053003B603AC053B05300531053A0530053B05310532053C0531053C053B03AE03B7053D053E03AE053D053303AE053E03B8053F03B703B7053F",
 "053D03B0053403B80534053F03B805340540053F0541053405350540053405410542053505360541053505420536053705430536054305420544053905380538",
 "03B3054403B30545054403B303BA0545054603BC03BD03B6053A03BD053A054603BD053A054705460548053A053B0547053A0548053B053C0549053B05490548",
 "054A053E053D054C054B054A053D054C054A053F054C053D054D053F0540054C053F054D054E05400541054D0540054E054F05410542054E0541054F05420543",
 "055005420550054F0551054503BA055103BA03BE055305510552055103BF0552055103BE03BF03BC054603BF0546055203BF0546055405520555054605470554",
 "054605550556054705480555054705560548054905570548055705560558054B054C055A05590558054C055A0558054D055A054C055B054D054E055A054D055B",
 "055C054E054F055B054E055C054F0550055D054F055D055C055E055305520560055F055E05520560055E05540560055205610554055505600554056105620555",
 "055605610555056205560557056305560563056205640559055A056605650564055A05660564055B0566055A0567055B055C0566055B0567055C055D0568055C",
 "05680567055F05600569055F0569056A056B0560056105690560056B056C05610562056B0561056C05620563056D0562056D056C05650566056E0565056E056F",
 "057005660567056E056605700567056805710567057105700572056A0569057405730572056905740572056B057405690575056B056C0574056B0575056C056D",
 "0576056C057605750577056F056E057905780577056E0579057705700579056E05700571057A0570057A057905730574057B0573057B057C057D05740575057B",
 "0574057D05750576057E0575057E057D05780579057F0578057F05800579057A058105790581057F057C057B0582057C058205830584057B057D0582057B0584",
 "057D057E05850586057D05850584057D05860587058605850580057F0588058005880589057F0581058A057F058A058805830582058B0583058B058C058D0582",
 "0584058B0582058D0586058F058E058D0586058E05840586058D058F0586058705900589058805900588058A0591058C058B059305920591058B05930591058D",
 "0593058B058D058E0594058D0594059305970596059505980595059605920593059905920599059A05930594059B059C0593059B05990593059C059D059C059B",
 "05970595059E0597059E059F0595059805A0059505A0059E05A305A205A105A105A2059A059905A1059A05A405A1059905A50599059C05A4059905A5059C059D",
 "05A605A7059C05A605A5059C05A705A805A705A605AB05AA05A905A905AA059F059E05A9059F05AC05A9059E059E05A005AD059E05AD05AC05A305A105AE05A3",
 "05AE05AF05B005A105A405AE05A105B005B105A405A505B005A405B105B205A505A705B105A505B205A705A805B305A705B305B205AB05A905B405AB05B405B5",
 "05B605A905AC05B405A905B605AC05AD05B705AC05B705B605AF05AE05B805AF05B805B905BA05AE05B005B805AE05BA05BB05B005B105BA05B005BB05BC05B1",
 "05B205BB05B105BC05B205B305BD05B205BD05BC05B505B405BE05B505BE05BF05C005B405B605BE05B405C005B605B705C105C205B605C105C005B605C205C3",
 "05C205C105C605C505C405C405C505B905B805C405B905C705C405B805C805B805BA05C705B805C805C905BA05BB05C805BA05C905CA05BB05BC05C905BB05CA",
 "05BC05BD05CB05BC05CB05CA05BF05BE05CC05BF05CC05CD05CE05BE05C005CC05BE05CE05CF05C005C205CE05C005CF05C205C305D005C205D005CF05D305D2",
 "05D105D105D205C605C405D105C605D405D105C405D505C405C705D405C405D505D605C705C805D505C705D605D705C805C905D605C805D705D805C905CA05D7",
 "05C905D805CA05CB05D905CA05D905D805CD05CC05DA05CD05DA05DB05DC05CC05CE05DA05CC05DC05DD05CE05CF05DC05CE05DD05CF05D005DE05CF05DE05DD",
 "05E105E005DF05DF05E005D305D105DF05D305E205DF05D105E305D105D405E205D105E303C205E303C105E305D503C105E305D405D503C105D503C403C405D5",
 "05D603C405D603C505D605E403C505D605D705E405E505D705D805E405D705E505D805D905E605D805E605E505E905E805E705E705E805DB05DA05E705DB05EA",
 "05E705DA05EB05DA05DC05EA05DA05EB05EC05DC05DD05EB05DC05EC05DD05DE05ED05DD05ED05EC05F005EF05EE05EE05EF05E105DF05EE05E105F105EE05DF",
 "03C805F103C705F105E203C705F105DF05E203C705E203CA03CA05E205E303CA05E303C205F203CD05E405E403CD03C505F305E405E505F205E405F305E505E6",
 "05F405E505F405F305E905E705F505E905F505F605F705E705EA05F505E705F705F805EA05EB05F705EA05F805F905EB05EC05F805EB05F905EC05ED05FA05FB",
 "05EC05FA05F905EC05FB05FC05FB05FA05FF05FE05FD05FD05FE05F005EE05FD05F0060005FD05EE03D0060003CF060005F103CF060005EE05F103CF05F103C8",
 "05F203D503CD03D505F203D705F2060103D705F205F3060105F305F40602060305F30602060105F3060306040603060205F605F5060505F606050606060705F5",
 "05F7060505F5060703DA060703D9060705F803D9060705F705F803D905F803DB05F8060803DB05F805F90608060905F905FB060805F9060905FB05FC060A05FB",
 "060A060905FF05FD060B05FF060B060C03DE060B03DD060B060003DD060B05FD060003DD060003D0060D03E50601060103E503D7060E06010603060D0601060E",
 "06030604060F0603060F060E06120611061006100611060606100606060503E80610060503E703E8060503E7060503EA03EA0605060703EA060703DA060803EC",
 "03DB03EC060803EF03EF060806090614061303F0061403F003EF060A061403EF0609060A03EF061506130614060C060B0616060C0616061703F2061603DE03DE",
 "0616060B060D03F903E503F9060D03FB060D061803FB060D060E0618060E060F0619060E06190618061B061A03FC061B03FC03FD061003FE061203FE061A0612",
 "03FE03FC061A03FE061003E8061303FF03F00615061C0613061C03FF0613061C040003FF061C061E061D0401061C061D0400061C0401061D0403040106170616",
 "061F0617061F06200408061F03F203F2061F06160618040C03FB06220621040E0622040E040C06190622040C06180619040C06230621062206250624040F0625",
 "040F0410040F0626041106240626040F03FD0411061B061B04110626061E0627061D061D06270403062704120403062706280412041206290413062806290412",
 "0629062B062A04140629062A041306290414062C04150414062C0414062A062D04160415062D0415062C062D041804160630062F062E062E062F0620062E0620",
 "061F041C062E061F041B041C061F041B061F04080621041E040E06320631042006320420041E06230632041E06210623041E0633063106320422063404210421",
 "06340635063604210635042304210636041004230625062504230636062B0637062A062A0637062C062C06370638062C0638062D062D06380639062D06390418",
 "0639042404180639063A0424063A063C063B0425063A063B0424063A0425063D04260425063D0425063B063D042804260630062E063E0630063E063F042A063E",
 "041C041C063E062E0631042C0420042D042C06310633042D06310640042D0633064206410634042206420634042F06420422063406410635063C0643063B063B",
 "0643063D063D06430644063D06440428064404300428064406450430064506470646043106450646043006450431064804320431064804310646064804340432",
 "063F063E04370438063F04370649063F04380437063E042A0640064A042D042D064A0439043A0439064A043A064A064B043C064C043B064C064D043B064D042F",
 "043B064D0642042F0647064E06460646064E06480648064E064F0648064F0434064F043D0434064F0650043D065006520651043E06500651043D0650043E0653",
 "043F043E0653043E065106540440043F0654043F0653065404420440044606550447044706550656065704470656044804470657043804480649064904480657",
 "064B0658043A043A06580449044A04490658044A06580659065B065A064C043C065B064C044C065B043C064C065A064D0652065C06510651065C06530653065C",
 "065D0653065D06540654065D065E0654065E0442065E044D0442065E065F044D065F06610660044E065F0660044D065F044E0662044F044E0662044E06600663",
 "0450044F0663044F066206630664045004500664044606640665044606650655044606550665065606590452044A066604520659045406670453066706680453",
 "0668044C04530668065B044C06610669066006600669066206620669066A0662066A06630663066A066B0663066B06640666066C04520452066C045504560455",
 "066C0456066C066D0457066E066704570667045406680667066F066F0667066E0458045606700456067106700456066D0671067004590458045A0672066E045A",
 "066E0457066F066E06730673066E0672067106740670045906700674067504590674045B04590675045D06760672045D0672045A067306720677067706720676",
 "0675045F045B0678045F067504610679067604610676045D06770676067A067A0676067906780463045F067B04630678067D067C06790461067D06790465067D",
 "04610679067C067A04660463067E0463067F067E0463067B067F067E046704660469068004680680068104680681046504680681067D0465067E067F06820682",
 "067F06830682046A046706820467067E046C06840680046C0680046906810680068506850680068406820683046F0683046E046F06830686046E0682046F046A",
 "04710687047006870688047004700688046C06880689046C06890684046C06840689068506860473046E068A047306860475068B068704750687047106880687",
 "068C068C0687068B068A04760473068D0476068A068F068E068B0475068F068B0478068F0475068B068E068C069206910690068D069206900479068D06900476",
 "068D0479047B0693047A06930694047A06940478047A0694068F047806900691047D0691047C047D06910695047C0690047D0479069706960693047B06970693",
 "047F0697047B06930696069406950480047C0698048006950482069904810699069A0481069A047F0481069A0697047F069C069B04850485069B048404850480",
 "069804850698069C0486069D0699048606990482069A0699069E069E0699069D06A106A0069F069B06A1069F0487069B069F0484069B0487048906A2069D0489",
 "069D0486069E069D06A306A3069D06A206A606A506A406A806A706A406A406A706A606AA06A906A806A806A906A706AC06AB06AA06AA06AB06A906AE06AD06AC",
 "06AC06AD06AB06B006AF06AE06AE06AF06AD06B206B106B006B006B106AF06B206B306B106B506B4048B048B06B4048A048C069F06A006B5048C06A0048B048C",
 "06B5069F048C0487048E06B606A2048E06A2048906A306A206B706B706A206B606BA06B906B806BC06BB06B806B806BB06BA06BE06BD06BC06BC06BD06BB06C0",
 "06BF06BE06BE06BF06BD06C206C106C006C006C106BF06C406C306C206C206C306C106C606C506C406C406C506C30490049106C6049106C506C6049106C706C5",
 "06C80491049206C806C7049106C90492049406C906C8049206CA0494049606CA06C90494049806A406A506CA049806A50496049806CA06A40498049A06A4049A",
 "06A806A8049A049C06A8049C06AA06AA049C049E06AA049E06AC06AC049E049F06AC049F06AE06AE049F04A006AE04A006B006B004A004A106B004A106B206CB",
 "06B306B204A106CB06B204A206CB04A106CC04A204A306CC06CB04A206CD04A304A506CD06CC04A306CF06CE04A706CE04A504A706CE06CD04A506CF06D006CE",
 "06D206D104A904A906D104A806D304A904AA06D306D204A904AA048A06B404AA06B406D306D506D406B6048E06D506B604AC06D5048E06B606D406B706D806D7",
 "06D604AE04AF06D604AF06D806D604AF06D906D804B006B806B906D904B006B904AF04B006D906B804B004B206B804B206BC06BC04B204B306BC04B306BE06BE",
 "04B304B406BE04B406C006C004B404B506C004B506C206C204B504B606C204B606C406C404B604B706C404B706C606C604B7049004B806CF04A706DA06D006CF",
 "04B806DA06CF04B906DA04B806DB04B904BA06DB06DA04B906DC04BA04BB06DC06DB04BA06DD04BB04BC06DD06DC04BB06DE04BC04BD06DE06DD04BC04BD04A8",
 "06D104BD06D106DE04BF06D504AC04BF06DF06D506E106E004C204C206E004C104C306D606D706E104C306D704C204C306E106D604C304AE04C506DF04BF04C5",
 "06E206DF06E406E304C804C806E304C704C804C106E004C806E006E404CA06E204C504CA06E506E206E706E604CD04CD06E604CC04CD04C706E304CD06E306E7",
 "04CF06E504CA04CF06E806E506EB06EA06E906E606EB06E904D006E606E904CC06E604D004D206E804CF04D206EC06E806EF06EE06ED06EF06ED06EA06EA06ED",
 "06E906ED04D306E904D304D406E906E904D404D004D606F106F006EC04D606F004D204D606EC06F106F206F006F506F406F306F506F306EE06EE06F306ED06F3",
 "04D806ED04D804D906ED06ED04D904D304DB06F606F104DB06F104D606F206F106F706F706F106F606FA06F906F806FA06F806F406F406F806F306F804DD06F3",
 "04DD04DE06F306F304DE04D804DF06FB06F604DF06F604DB06F706F606FC06FC06F606FB06FF06FE06FD06FF06FD06F906F906FD06F806FD04E106F804E104E2",
 "06F806F804E204DD04E306FB04DF0701070004E504E5070004E3070006FC04E306FC06FB04E30701070207000705070407030705070306FE06FE070306FD0703",
 "04E706FD04E704E806FD06FD04E804E104E90706070104E9070104E5070207010707070707010706070A07090708070C070B07080708070B070A070B070C0704",
 "0704070C0703070C04EA070304EA04EB0703070304EB04E704EC070604E9070E070D04EE04EE070D04EC070D070704EC0707070604EC070E070F070D07120711",
 "0710071207100709070907100708071004F0070804F004F10708070804F104F2070804F2070C070C04F204EA04F3070E04EE0714071304F504F5071304F30713",
 "070F04F3070F070E04F3071607150714071407150713071807170716071607170715071807190717071C071B071A071E071D071A071A071D071C04F704F8071E",
 "04F8071D071E04F8071F071D04F907100711071F04F9071104F804F9071F071004F904F004FB071404F5071404FB04FC071404FC0716071604FC04FE071604FE",
 "071807200719071804FE072007180500072004FE0721050005020721072005000504071A071B07210504071B050205040721071A05040506071A0506071E071E",
 "050604F707240723072207260725072207260722072305080509072507260508072507270508072605080728050B072707280508072A0729050C050B072A050C",
 "0728072A050B072C072B0729072C0729072A072D072B072C0730072F072E07320731072E0732072E072F050D050E07310732050D07310733050D0732050D0734",
 "051007330734050D07360735051105100736051107340736051007380737073507380735073607390737073807240722073A0724073A073B0514073A0513073A",
 "07250513073A0722072505130725050907290516050C0516072905180729073C05180729072B073C072B072D073D073E072B073D073C072B073E073F073E073D",
 "0730072E0740073007400741051A074005190740073105190740072E073105190731050E0735051C0511051C0735051D07350742051D07350737074207370739",
 "0743073707430742073B073A0744073B07440745051F0744051405140744073A073C052105180521073C0523073C07460523073C073E0746073E073F0747073E",
 "07470746074A07490748074807490741074007480741074B074807400524074B051A051A074B074007420526051D074D074C0528074D052805260743074D0526",
 "074207430526074E074C074D07450744074F0745074F07500529074F051F051F074F07440751052C07460746052C0523074607470752074607520751074A0748",
 "0753074A07530754052F0753052E0753074B052E07530748074B052E074B052407550532074C074C05320528074C074E0756074C075607550750074F07570750",
 "0757075805330757052905290757074F07590537075107510537052C07510752075A0751075A075907540753075B0754075B075C0539075B052F052F075B0753",
 "075D053C07550755053C053207550756075E0755075E075D07580757075F0758075F0760053E075F05330533075F07570761054307590759054305370759075A",
 "0762075907620761075C075B0763075C076307640544076505390765075B053907650763075B05450765054407660549075D075D0549053C075D075E0767075D",
 "076707660760075F0768076007680769054A076A053E076A075F053E076A0768075F054B076A054A076B0550076107610550054307610762076C0761076C076B",
 "076D07640763076F076E076D0763076F076D0765076F07630551077005450770076505450770076F076505530770055107710557076607660557054907660767",
 "077207660772077107730769076807730768076A0773076A07740776077407750775077405580774076A0558076A054B05580559077505580777055D076B076B",
 "055D0550076B076C0778076B077807770779076E076F0779076F077007790770077A077C077A077B077B077A055E077A0770055E07700553055E055F077B055E",
 "077D0563077107710563055707710772077E0771077E077D077F077607750781077F07800780077F0564077F0775056407750559056405650780056407820568",
 "077707770568055D077707780783077707830782077C077B0784077C07840785056A0784055F055F0784077B0786056D077D077D056D0563077D077E0787077D",
 "07870786078107800788078107880789056F07880565056507880780078A0571078207820571056807820783078B0782078B078A078C07850784078E078C078D",
 "078D078C0572078C078405720784056A05720573078D0572078F0576078607860576056D07860787079007860790078F07890788079107890791079205770793",
 "056F07930788056F0793079107880578079305770794057A078A078A057A0571078A078B07950796078A07950794078A0796079707960795078E078D0798078E",
 "07980799057C0798057305730798078D079A057E078F078F057E0576078F0790079B078F079B079A07920791079C0792079C079D079E07910793079C0791079E",
 "0580079E05780578079E0793079F0581079407940581057A07A007940796079F079407A00796079707A1079607A107A00799079807A2079907A207A3058307A2",
 "057C057C07A20798079A0585057E07A507A4058707A505870585079B07A50585079A079B058507A607A407A507A7079D079C07A907A807A7079C07A907A7079E",
 "07A9079C058907A90580058007A9079E07AA058A079F079F058A058107AB079F07A007AA079F07AB07A007A107AC07A007AC07AB07A307A207AD07A307AD07AE",
 "058C07AD0583058307AD07A207AF058E058F058707A4058F07A407AF058F07A407B007AF07A407A607B107A407B107B007A807A907B207A807B207B3059007B4",
 "058907B407A9058907B407B207A9058A07AA059007AA07B4059007AA07B507B407AB07B707B607B507AB07B607AA07AB07B507B707AB07AC07AE07AD07B807AE",
 "07B807B9059107BA058C07BA07AD058C07BA07B807AD059207BA059107BB059407AF07AF0594058E07BC07AF07B007BB07AF07BC07B007B107BD07B007BD07BC",
 "07B307B207BE07B307BE07BF059707BE059607BE07B4059607BE07B207B4059607B4059807B407C0059807B407B507C007B507B607C107B507C107C007C207B9",
 "07B807C407C307C207B807C407C207BA07C407B8059A07C40592059207C407BA07BB059B0594059B07BB059D07BB07C5059D07BB07BC07C507BC07BD07C607BC",
 "07C607C507BF07BE07C707BF07C707C8059F07C70597059707C707BE07C905A007C007C005A0059807C007C107CA07C007CA07C907CD07CC07CB07CB07CC07C3",
 "07CB07C307C405A307CB07C405A205A307C405A207C4059A07C505A6059D07CF07CE05A807CF05A805A607C607CF05A607C507C605A607D007CE07CF07D307D2",
 "07D107D107D207C807D107C807C705AB07D107C705AA05AB07C705AA07C7059F07D405AD07C907C905AD05A007C907CA07D507C907D507D407CD07CB07D607CD",
 "07D607D705AF07D605A305A307D607CB07D805B307CE07CE05B305A807CE07D007D907CE07D907D807D307D107DA07D307DA07DB05B507DA05AB05AB07DA07D1",
 "07DC05B707D407D405B705AD07D407D507DD07D407DD07DC07D707D607DE07D707DE07DF05B907DE05AF05AF07DE07D607E005BD07D807D805BD05B307D807D9",
 "07E107D807E107E007DB07DA07E207DB07E207E305BF07E205B505B507E207DA07DC05C105B707E507E405C307E505C305C107DD07E505C107DC07DD05C107E6",
 "07E407E507E907E807E707EB07EA07E707EB07E707E807EA07EB07DF07EA07DF07DE05C607EA07DE05C505C607DE05C507DE05B907EC05CB07E007E005CB05BD",
 "07E007E107ED07E007ED07EC07E307E207EE07E307EE07EF05CD07EE05BF05BF07EE07E207F005D007E407E405D005C307E407E607F107E407F107F007F407F3",
 "07F207F207F307E907E707F207E907F507F207E705D307F505D207F507EA05D207F507E707EA05D207EA05C607F605D907EC07EC05D905CB07EC07ED07F707EC",
 "07F707F607EF07EE07F807EF07F807F905DB07F805CD05CD07F807EE07FA05DE07F007F005DE05D007F007F107FB07F007FB07FA07FE07FD07FC07FC07FD07F4",
 "07F207FC07F407FF07FC07F205E107FF05E007FF07F505E007FF07F207F505E007F505D3080005E607F607F605E605D907F607F7080107F60801080007F907F8",
 "05E805E907F905E8080207F905E905E807F805DB080305ED07FA07FA05ED05DE07FA07FB080407FA0804080307FE07FC080507FE0805080605F0080505EF0805",
 "07FF05EF080507FC07FF05EF07FF05E1080705F40800080005F405E608000801080808000808080705F6080205E905F608090802080305FA05ED080B080A05FC",
 "080B05FC05FA0804080B05FA0803080405FA080C080A080B0806080505FE05FF080605FE080D080605FF05FE080505F00807060205F406040602080708080604",
 "0807080E0604080808110810080F08100809080F08090606080F080905F606060812060A080A080A060A05FC080A080C0813080A081308120816081508140815",
 "080D0814080D060C0814080D05FF060C0818060F0817060F080E0817060F0604080E0819081808170811080F0611061208110611081A081106120611080F0606",
 "08120614060A061506140812081306150812081B0615081308160814081C0816081C081D0617081C060C060C081C0814081E0619081808180619060F08180819",
 "081F0818081F081E08210820061A0821061A061B0612061A081A081A061A0820081B0822061506150822061C061E061C0822061E08220823081D081C0824081D",
 "0824082506200824061706170824081C081E06220619082708260623082706230622081F08270622081E081F062208280826082706250829062406240829082A",
 "082B0624082A06260624082B061B0626082108210626082B0823082C061E061E082C0627082C082E082D0628082C082D0627082C0628082F06290628082F0628",
 "082D082F062B062908250824062F06300825062F083008250630062F082406200826063206230633063208260828063308260831063308280635083206360832",
 "0833063606360833062508330834062508340829062508290834082A082E0835082D082D0835082F082F08350836083608380837083608370637082F08360637",
 "062B082F0637083906380637083906370837083A06390638083A06380839083B063A0639083B0639083A083B063C063A063F08300630063F083C0830083E0640",
 "083D06400831083D064006330831083F083E083D0642084006410832063506410840083206410841083208400833083208420842083208410838084308370837",
 "0843083908390843084408390844083A083A08440845083A0845083B083B08450846084608480847084608470643083B08460643063C083B0643084906440643",
 "084906430847084A06450644084A06440849084A064706450649083C063F0649084B083C083E064A0640064B064A083E083F064B083E084C064B083F064D084D",
 "0840064D08400642084F0841084E0841084D084E08410840084D0841084F084208480850084708470850084908490850085108490851084A084A085108520852",
 "0854085308520853064E084A0852064E0647084A064E0855064F064E0855064E085308560650064F0856064F0855085606520650085808570657085806570656",
 "06490657084B084B06570857084C0859064B064B0859065806590658085906590859085A065B085B065A085B085C065A065A085C064D085C085D064D085D084D",
 "064D084D085D084E0854085E08530853085E08550855085E085F08610860085F08600855085F0860085608550862065C06520856086206520860086208560863",
 "065D065C0863065C08620864065E065D0864065D08630865065F065E0865065E086408650661065F066408660665086608670665086706560665086708580656",
 "085A0666065908680666085A06680869085B0668085B065B085C085B086A086A085B08690861086B08600860086B08620862086B086C0862086C08630863086C",
 "086D0863086D08640864086D086E0870086F086E086F0864086E086F08650864087106690661086508710661086F087108650872066A06690872066908710873",
 "066B066A0873066A087208730874066B066B0874066408740875066408750866066408660875086708680876066606660876066C066D066C0876066D08760877",
 "066F08780869066F08690668086A086908790879086908780870087A086F086F087A08710871087A087B0871087B08720872087B087C0872087C08730873087C",
 "087D0873087D087408770671066D087E067108770673087F087806730878066F08790878088008800878087F0674067108810671088208810671087E08820881",
 "0675067406770883087F0677087F06730880087F08840884087F0883088208850881067508810885088606750885067806750886067A08870883067A08830677",
 "0884088308880888088308870886067B06780889067B0886067D088A067C0887067A067C088A0887067C088B0887088A08880887088C088C0887088B0889067F",
 "067B088D067F08890681088E088A0681088A067D0890088B088F088B088E088F088B088A088E088B0890088C088D0683067F08910683088D06850892088E0685",
 "088E0681088F088E08930893088E0892089106860683089406860891068808950689089508960689068908960685089608970685089708920685089208970893",
 "0894068A06860898068A0894068C08990895068C0895068808960895089A089A089508990898068D068A089B068D0898068F089C068E089C089D068E068E089D",
 "068C089D089E068C089E0899068C0899089E089A08A0089F06920692089F06910692068D089B0692089B08A0069408A1089C0694089C068F089D089C08A208A2",
 "089C08A1089F0695069108A30695089F069708A4069608A408A50696069608A5069408A508A6069408A608A1069408A108A608A208A908A808A708A308A908A7",
 "069808A308A7069508A30698069A08AA08A4069A08A4069708A508A408AB08AB08A408AA08A708A8069C08A8069B069C08A808AC069B08A7069C0698069E08AD",
 "08AA069E08AA069A08AB08AA08AE08AE08AA08AD08B108B008AF08B308B208AF08AF08B208B108B508B408B308B308B408B208B708B608B508B508B608B408B9",
 "08B808B708B708B808B608BB08BA08B908B908BA08B808BD08BC08BB08BB08BC08BA08BD08BE08BC08C008BF06A106A108BF06A006A1069B08AC06A108AC08C0",
 "06A308C108AD06A308AD069E08AE08AD08C208C208AD08C108C508C408C308C708C608C308C308C608C508C908C808C708C708C808C608CB08CA08C908C908CA",
 "08C808CD08CC08CB08CB08CC08CA08CF08CE08CD08CD08CE08CC08D108D008CF08CF08D008CE08D308D208D108D108D208D008D208D308B008D308AF08B008D3",
 "08D408AF08D406A506A608B308D406A608AF08D408B308B306A606A708B306A708B508B506A706A908B506A908B708B706A906AB08B706AB08B908B906AB06AD",
 "08B906AD08BB08BB06AD06AF08BB06AF08BD08D508BE08BD06AF08D508BD06B108D506AF08D708D606B308D606B106B308D608D506B108D908D808D708D708D8",
 "08D608D908DA08D808DC08DB06B506B508DB06B406B506A008BF06B508BF08DC08DE08DD08C106A308DE08C106B708DE06A308C108DD08C208E108E008DF08E3",
 "08E208DF08DF08E208E106B906BA08E306BA08E208E306BA08E408E208E506BA06BB08E508E406BA06BD08C308C408E506BD08C406BB06BD08E508C306BD06BF",
 "08C306BF08C708C706BF06C108C706C108C908C906C106C308C906C308CB08CB06C306C508CB06C508CD08CD06C506C708CD06C708CF08CF06C706C808CF06C8",
 "08D108D106C806C908D106C908D308D306C906CA08D306CA08D408D406CA06A506CB08D706B308D706CB06CC08D706CC08D908E608DA08D906CC08E608D906CD",
 "08E606CC08E706CD06CE08E708E606CD08E908E806D008E806CE06D008E808E706CE08EB08EA08E908E908EA08E808EB08EC08EA08EF08EE08ED06D106D208ED",
 "06D208EF08ED06D208F008EF08F106D206D308F108F006D206D306B408DB06D308DB08F106D508F206D408F208F306D408F306B706D408F308DE06B708F608F5",
 "08F408F608F408E008E008F408DF08F406D708DF06D706D808DF08DF06D806D908DF06D908E308E306D906B906DA08E906D008E906DA06DB08E906DB08EB08F7",
 "08EC08EB06DB08F708EB06DC08F706DB08F806DC06DD08F808F706DC06DE08ED08EE08F806DE08EE06DD06DE08F808ED06DE06D106DF08F908F206DF08F206D5",
 "08F308F208FA08FA08F208F908FD08FC08FB08FD08FB08F508F508FB08F408FB06E008F406E006E108F408F406E106D706E208FE08F906E208F906DF08FA08F9",
 "08FF08FF08F908FE0902090109000902090008FC08FC090008FB090006E308FB06E306E408FB08FB06E406E006E5090308FE06E508FE06E208FF08FE09040904",
 "08FE0903090709060905090709050901090109050900090506E6090006E606E70900090006E706E306E80908090306E8090306E5090409030909090909030908",
 "090C090B090A090C090A09060906090A0905090A06EA090506EA06EB0905090506EB06E606EC090D090806EC090806E809090908090E090E0908090D09110910",
 "090F0911090F090B090B090F090A090F06EE090A06EE06EF090A090A06EF06EA06F0090D06EC0913091206F206F2091206F00912090E06F0090E090D06F00913",
 "0914091209170916091509170915091009100915090F091506F4090F06F406F5090F090F06F506EE06F70918091306F7091306F2091409130919091909130918",
 "091C091B091A091C091A09160916091A0915091A06F9091506F906FA0915091506FA06F406FC091D091806FC091806F709190918091E091E0918091D09210920",
 "091F0921091F091B091B091F091A091F06FE091A06FE06FF091A091A06FF06F90700091D06FC0923092207020702092207000922091E0700091E091D07000923",
 "0924092209270926092509290928092509250928092709280929092009200929091F09290704091F07040705091F091F070506FE0707092A0923070709230702",
 "09240923092B0923092C092B0923092A092C092C092D092B0930092F092E09320931092E092E093109300931093209260926093209250932070909250709070A",
 "09250925070A070B0925070B09290929070B0704070D092A0707092A070D070F0933092A070F092C092A0933092D092C0934092C09350934092C093309350937",
 "09360935093509360934093909380937093709380936093B093A09390939093A0938093D093C093B093B093C093A093F093E093D093D093E093C093E093F092F",
 "093F092E092F093F0940092E094007110712093209400712092E0940093209320712070907130933070F09330713071509330715093509350715071709350717",
 "093709370717071909410937071909390937094109390942093B0939094109420942071B071C093D0942071C093B0942093D093D071C071D093D071D093F093F",
 "071D071F093F071F09400940071F071107200941071909410720072109410721094209420721071B072409430723072309430944094507230944072607230945",
 "07260946072709450946072607270947072809460947072707280948072A094709480728072A0949072C09480949072A072D072C0949072D0949094A0730094B",
 "072F072F094B094C094D072F094C0732072F094D0732094E0733094D094E07320733094F0734094E094F0733073409500736094F095007340736095107380950",
 "09510736073907380951073909510952095409530943072409540943073B09540724094309530944094A0955072D072D0955073D073F073D0955073F09550956",
 "09580957094B07300958094B074109580730094B0957094C095A07430959074309520959074307390952095B095A095907450954073B0745095C095409560747",
 "073F095D07470956074A095E0749095E095F0749095F07410749095F09580741095A074D0743074E074D095A095B074E095A0960074E095B0750095C07450750",
 "0961095C095D0752074709620752095D07540963095E0754095E074A095F095E09640964095E096309600756074E096507560960075809610750075809660961",
 "0962075A07520967075A0962075C09680963075C096307540964096309690969096309680965075E0756096A075E09650760096607580760096B0966096D0762",
 "096C07620967096C0762075A0967096E096D096C0764096F096807640968075C09690968097009700968096F096A0767075E09710767096A076909730972096B",
 "0769097207600769096B0973097409720975076C096D096D076C0762096D096E0976096D09760975076D096F076409780977076E076E0977076D09770970076D",
 "0970096F076D097809790977097107720767097A07720971077309730769097B097409730773097B09730774097B077307740776097B097B0776097C097D0778",
 "097509750778076C09750976097E0975097E097D07790978076E097F097909780779097F0978077A097F0779077A077C097F097F077C0980097A077E07720981",
 "077E097A0776077F0982098307760982097C0776098307810982077F09840783097D097D07830778097D097E0985097D0985098407850980077C078509860980",
 "09810787077E098707870981098809830982098207810988078109890988078107890989098A078B09840984078B078309840985098B0984098B098A0785078C",
 "098C098D0785098C09860785098D078E098C078C098F0790098E07900987098E0790078709870990098F098E079209890789079209910989098A0795078B0797",
 "0795098A098B0797098A09920797098B0993098D098C098C078E0993078E09940993078E079909940995079B098F098F079B0790098F09900996098F09960995",
 "079D09910792079D09970991099207A10797099807A1099207A30994079907A309990994099507A5079B07A607A50995099607A60995099A07A60996079D07A7",
 "099B099C079D099B0997079D099C07A8099B07A7099807AC07A1099D07AC099807AE099907A307AE099E0999099A07B107A6099F07B1099A099C099B09A0099C",
 "09A009A107B309A007A807A809A0099B09A207B607B709A309A207B707AC09A307B7099D09A307AC07B9099E07AE07B909A4099E099F07BD07B109A507BD099F",
 "09A109A009A609A109A609A707BF09A607B307B309A609A009A807C109A209A207C107B609A209A309A909A209A909A807B907C209AA09AB07B909AA09A407B9",
 "09AB07C309AA07C209AD07C609AC07C609A509AC07C607BD09A509AE09AD09AC09A709A609AF09A709AF09B007C809AF07BF07BF09AF09A609B107CA09A809A8",
 "07CA07C109A809A909B209A809B209B109AB09AA07CC07CD09AB07CC09B309AB07CD07CC09AA07C309AD07CF07C607D007CF09AD09AE07D009AD09B407D009AE",
 "09B009AF07D207D309B007D209B509B007D307D209AF07C809B607D509B109B107D507CA09B109B209B709B109B709B607D709B307CD07D709B809B309B407D9",
 "07D009B907D909B407DB09B507D307DB09BA09B509BB07DD09B609B607DD07D509B609B709BC09B609BC09BB09BF09BE09BD09BE09B809BD09B807DF09BD09B8",
 "07D707DF09B907E107D909C007E109B907E309BA07DB07E309C109BA09BB07E507DD07E607E509BB09BC07E609BB09C207E609BC09C509C409C307E807E909C3",
 "09C407E809C309C607E809C409BD07EB09BF07EB09C609BF07EB07E809C607EB09BD07DF09C007ED07E109C707ED09C007EF09C107E307EF09C809C109C207F1",
 "07E609C907F109C209CC09CB09CA09CA09CB09C509CA09C509C307F409CA09C307F307F409C307F309C307E909C707F707ED09CD07F709C709D009CF09CE09CF",
 "09C809CE09C807F909CE09C807EF07F909C907FB07F109D107FB09C909CC09CA07FD07FE09CC07FD09D209CC07FE07FD09CA07F409CD080107F709D3080109CD",
 "09D009CE09D409D009D409D5080209D407F907F909D409CE09D7080409D6080409D109D6080407FB09D109D809D709D609DB09DA09D909DA09D209D909D20806",
 "09D909D207FE080609D30808080109DC080809D309D509D409DD09D509DD09DE080909DD0802080209DD09D409D7080B0804080C080B09D709D8080C09D709DF",
 "080C09D809DB09D909E009DB09E009E1080D09E00806080609E009D909E3080E09E2080E09DC09E2080E080809DC09E409E309E209DE09DD0810081109DE0810",
 "09E509DE0811081009DD080909DF0813080C09E6081309DF09E109E00815081609E1081509E709E10816081509E0080D09E30817080E0819081709E309E40819",
 "09E309E8081909E4081A09E50811081A09E909E509EB081B09EA081B09E609EA081B081309E609EC09EB09EA081D09E70816081D09ED09E709E8081F081909EE",
 "081F09E8082109EF082009EF09F0082009F0081A082009F009E9081A09EB0822081B0823082209EB09EC082309EB09F1082309EC082509ED081D082509F209ED",
 "09EE09F3081F081F09F308270828082709F3082809F309F4082A09F5082B09F509F6082B082B09F6082109F609F7082109F709EF082109EF09F709F0082C0823",
 "09F8082309F909F8082309F109F909F8082E082C083009F20825083009FA09F209F40831082809FB083109F4083309FC083409FC09FD0834083409FD082A09FD",
 "09FE082A09FE09F5082A09F509FE09F609F909FF09F809FF0A010A0009FF0A00083509F809FF0835082E09F808350A02083608350A0208350A000A0208380836",
 "083C09FA0830083C0A0309FA09FB0A04083108310A04083D083F083D0A04083F0A040A050A070A0609FC08330A0709FC08420A07083309FC0A0609FD0A010A08",
 "0A000A0A0A090A080A090A000A080A090A020A000A0B084308380A020A0B08380A090A0B0A020A0C084408430A0C08430A0B0A0D084508440A0D08440A0C0A0E",
 "084608450A0E08450A0D0A0E08480846084B0A03083C084B0A0F0A030A05084C083F0A10084C0A05084E0A11084F0A110A12084F0A120842084F0A120A070842",
 "0A0A0A130A090A090A130A0B0A0B0A130A140A0B0A140A0C0A0C0A140A150A0C0A150A0D0A0D0A150A160A180A170A160A170A0D0A160A170A0E0A0D0A190850",
 "08480A0E0A1908480A170A190A0E0A1A085108500A1A08500A190A1B085208510A1B08510A1A0A1B085408520A1D0A1C08570A1D08570858084B08570A0F0A0F",
 "08570A1C0A100A1E084C084C0A1E0859085A08590A1E085A0A1E0A1F085C0A20085D0A200A21085D085D0A21084E0A210A22084E0A220A11084E0A110A220A12",
 "0A180A230A170A170A230A190A190A230A240A260A250A240A250A190A240A250A1A0A190A1A0A270A1B0A1A0A250A270A28085E08540A1B0A2808540A270A28",
 "0A1B0A29085F085E0A29085E0A280A290861085F08670A1D085808670A2A0A1D0A1F0868085A0A2B08680A1F086A0A2C0A20086A0A20085C0A210A200A2D0A2D",
 "0A200A2C0A260A2E0A250A250A2E0A270A270A2E0A2F0A270A2F0A280A280A2F0A300A320A310A300A310A280A300A310A290A280A33086B08610A290A330861",
 "0A310A330A290A34086C086B0A34086B0A330A35086D086C0A35086C0A340A36086E086D0A36086D0A350A360870086E08740A3708750A370A3808750A380867",
 "08750A380A2A08670A2B0A39086808680A390876087708760A3908770A390A3A08790A3B0A2C08790A2C086A0A2D0A2C0A3C0A3C0A2C0A3B0A320A3D0A310A31",
 "0A3D0A330A330A3D0A3E0A400A3F0A3E0A3F0A330A3E0A3F0A340A330A340A410A350A340A3F0A410A350A420A360A350A410A420A43087A08700A360A430870",
 "0A420A430A360A44087B087A0A44087A0A430A45087C087B0A45087B0A440A46087D087C0A46087C0A450A460A47087D087D0A4708740A470A4808740A480A37",
 "08740A370A480A380A3A087E08770A49087E0A3A08800A4A0A3B08800A3B08790A3C0A3B0A4B0A4B0A3B0A4A0A400A4C0A3F0A3F0A4C0A410A410A4C0A4D0A41",
 "0A4D0A420A420A4D0A4E0A420A4E0A430A430A4E0A4F0A510A500A4F0A500A430A4F0A500A440A430A440A520A450A440A500A520A540A460A530A460A520A53",
 "0A460A450A520A460A540A470A490882087E0A5508820A4908840A560A4A08840A4A08800A4B0A4A0A570A570A4A0A560A510A580A500A500A580A520A520A58",
 "0A590A520A590A53088508820A5A08820A5B0A5A08820A550A5B0A5A088608850A5D0A5C0A5608840A5D0A5608880A5D08840A560A5C0A570A5B0A5E0A5A0886",
 "0A5A0A5E0A5F08860A5E088908860A5F088C0A5D0888088C0A600A5D0A5F088D08890A61088D0A5F088F0A6208900A620A6308900A63088C08900A630A60088C",
 "0A610891088D0A6408910A6108930A650A6208930A62088F0A630A620A660A660A620A650A64089408910A6708940A6408960A6808970A65089308970A680A65",
 "08970A690A650A680A660A650A6A0A6A0A650A690A6D0A6C0A6B0A670A6D0A6B08980A670A6B08940A670898089A0A6E0A68089A0A6808960A700A690A6F0A69",
 "0A6E0A6F0A690A680A6E0A690A700A6A0A6B0A6C0A710A710A6C0A720A71089B08980A7108980A6B089D0A73089E0A6E089A089E0A730A6E089E0A740A6E0A73",
 "0A6F0A6E0A750A750A6E0A740A710A7208A00A72089F08A00A720A76089F0A7108A0089B08A20A770A7308A20A73089D0A790A740A780A740A770A780A740A73",
 "0A770A740A790A750A7C0A7B0A7A0A7E0A7D0A7A0A7A0A7D0A7C0A800A7F0A7E0A7E0A7F0A7D0A800A810A7F0A840A830A820A760A840A8208A30A760A82089F",
 "0A7608A308A50A8508A60A7708A208A60A850A7708A60A860A770A850A780A770A870A870A770A860A8A0A890A880A8C0A8B0A880A880A8B0A8A0A8E0A8D0A8C",
 "0A8C0A8D0A8B0A900A8F0A8E0A8E0A8F0A8D0A8F0A900A7B0A900A7A0A7B0A900A910A7A0A7A0A920A7E0A7A0A910A920A7E0A930A800A7E0A920A930A810A80",
 "0A940A800A950A940A800A930A950A970A960A950A950A960A940A970A980A960A820A8308A90A8308A808A90A830A9908A80A8208A908A308AB0A9A0A8508AB",
 "0A8508A50A9C0A860A9B0A860A9A0A9B0A860A850A9A0A860A9C0A870A9F0A9E0A9D0AA10AA00A9D0A9D0AA00A9F0AA30AA20AA10AA10AA20AA00AA20AA30A89",
 "0AA30A880A890AA30AA40A880A880AA50A8C0A880AA40AA50A8C0AA60A8E0A8C0AA50AA60A8E0AA70A900A8E0AA60AA70A900AA80A910A900AA70AA80A910AA9",
 "0A920A910AA80AA90A920AAA0A930A920AA90AAA0A930AAB0A950A930AAA0AAB0A950AAC0A970A950AAB0AAC0A980A970AAD0A970AAE0AAD0A970AAC0AAE0AAE",
 "0AAF0AAD0AB20AB10AB00A990AB20AB008AC0A990AB008A80A9908AC08AE0AB30A9A08AE0A9A08AB0A9B0A9A0AB40AB40A9A0AB30AB70AB60AB50AB90AB80AB5",
 "0AB50AB80AB70ABB0ABA0AB90AB90ABA0AB80ABD0ABC0ABB0ABB0ABC0ABA0ABF0ABE0ABD0ABD0ABE0ABC0AC10AC00ABF0ABF0AC00ABE0AC00AC10A9E0AC10A9D",
 "0A9E0AC10AC20A9D0A9D0AC30AA10A9D0AC20AC30AA10AC40AA30AA10AC30AC40AA30AC50AA40AA30AC40AC50AA40AC60AA50AA40AC50AC60AC608B008B10AA6",
 "0AC608B10AA50AC60AA60AA608B108B20AA608B20AA70AA708B208B40AA708B40AA80AA808B408B60AA808B60AA90AA908B608B80AA908B80AAA0AAA08B808BA",
 "0AAA08BA0AAB0AAB08BA08BC0AAB08BC0AAC0AAC08BC08BE0AC70AAC08BE0AAE0AAC0AC70AAF0AAE0AC80AAE0AC90AC80AAE0AC70AC90AC90ACA0AC80ACD0ACC",
 "0ACB0ACD0ACB0AB10AB10ACB0AB00ACB08BF0AB008BF08C00AB00AB008C008AC08C20ACE0AB308C20AB308AE0AB40AB30ACF0ACF0AB30ACE0AD20AD10AD00AD2",
 "0AD00AB60AD00AB50AB60AD00AD30AB50AB50AD40AB90AB50AD30AD40AB90AD50ABB0AB90AD40AD50AD508C408C50ABD0AD508C50ABB0AD50ABD0ABD08C508C6",
 "0ABD08C60ABF0ABF08C608C80ABF08C80AC10AC108C808CA0AC108CA0AC20AC208CA08CC0AC208CC0AC30AC308CC08CE0AC308CE0AC40AC408CE08D00AC408D0",
 "0AC50AC508D008D20AC508D20AC60AC608D208B008D50AC708BE0AC708D508D60AC708D60AC90AD60ACA0AC908D60AD60AC908D80AD608D60AD80AD708DA0AD7",
 "08D808DA0AD70AD608D80ADA0AD90AD80AD80AD90AD70ADA0ADB0AD90ADE0ADD0ADC0ADE0ADC0ACC0ACC0ADC0ACB0ADC08DB0ACB08DB08DC0ACB0ACB08DC08BF",
 "08DE0ADF08DD0ACE08C208DD0ADF0ACE08DD0AE00ACE0ADF0ACF0ACE0AE10AE10ACE0AE00AE40AE30AE20AE40AE20AD10AD10AE20AD00AE208E00AD008E008E1",
 "0AD00AD008E108E20AD008E20AD30AD308E208E40AD308E40AD40AD408E408E50AD408E50AD50AD508E508C408E60AD808DA0AD808E608E70AD808E70ADA0AE5",
 "0ADB0ADA08E70AE50ADA08E80AE508E70AE608E808EA0AE60AE508E80AE80AE708EC0AE708EA08EC0AE70AE608EA0AEA0AE90AE80AE80AE90AE708EE08EF0AEA",
 "08EF0AE90AEA08EF0AEB0AE90AEC08EF08F00AEC0AEB08EF08F10ADC0ADD0AEC08F10ADD08F008F10AEC0ADC08F108DB08F30AED0ADF08F30ADF08DE0AEF0AE0",
 "0AEE0AE00AED0AEE0AE00ADF0AED0AE00AEF0AE10AF20AF10AF00AF20AF00AE30AE30AF00AE20AF008F50AE208F508F60AE20AE208F608E008F70AE808EC0AE8",
 "08F708F80AE808F80AEA0AEA08F808EE08FA0AF30AED08FA0AED08F30AEE0AED0AF40AF40AED0AF30AF70AF60AF50AF90AF80AF50AF50AF80AF70AF80AF90AF1",
 "0AF10AF90AF00AF908FC0AF008FC08FD0AF00AF008FD08F508FF0AFA0AF308FF0AF308FA0AF40AF30AFB0AFB0AF30AFA0AFE0AFD0AFC0AFE0AFC0AF60AFC0AF5",
 "0AF60AFC0AFF0AF50AFF090109020AF90AFF09020AF50AFF0AF90AF9090208FC09040B000AFA09040AFA08FF0AFB0AFA0B010B010AFA0B000B040B030B020B04",
 "0B020AFD0B020AFC0AFD0B020B050AFC0B05090609070AFF0B0509070AFC0B050AFF0AFF0907090109090B060B0009090B0009040B010B000B070B070B000B06",
 "0B0A0B090B080B0A0B080B030B080B020B030B080B0B0B020B0B090B090C0B050B0B090C0B020B0B0B050B05090C0906090E0B0C0B06090E0B0609090B070B06",
 "0B0D0B060B0E0B0D0B060B0C0B0E0B0E0B0F0B0D0B120B110B100B120B100B090B100B080B090B100B130B080B13091009110B0B0B1309110B080B130B0B0B0B",
 "0911090B09120B0C090E0B0C091209140B140B0C09140B0E0B0C0B140B0F0B0E0B150B150B0E0B140B180B170B160B180B160B110B160B100B110B160B190B10",
 "0B19091609170B130B1909170B100B190B130B130917091009190B1A0B1409190B1409140B150B140B1B0B1B0B140B1A0B1E0B1D0B1C0B1E0B1C0B170B1C0B16",
 "0B170B1C0B1F0B160B1F091B091C0B190B1F091C0B160B1F0B190B19091C0916091E0B200B1A091E0B1A09190B1B0B1A0B210B1A0B220B210B1A0B200B220B22",
 "0B230B210B260B250B240B280B270B240B240B270B260B270B280B1D0B280B1C0B1D0B280B290B1C0B29092009210B1F0B2909210B1C0B290B1F0B1F0921091B",
 "09220B20091E0B20092209240B2A0B2009240B220B200B2A0B230B220B2B0B220B2C0B2B0B220B2A0B2C0B2E0B2D0B2C0B2C0B2D0B2B0B2E0B2F0B2D0B320B31",
 "0B300B340B330B300B300B330B320B330B340B250B340B240B250B340B350B240B35092609270B280B3509270B240B350B280B28092709280B2809280B290B29",
 "09280920092B0B2A09240B2A092B092D0B360B2A092D0B2C0B2A0B360B2C0B370B2E0B2C0B360B370B2F0B2E0B380B2E0B390B380B2E0B370B390B3B0B3A0B39",
 "0B390B3A0B380B3D0B3C0B3B0B3B0B3C0B3A0B3C0B3D0B310B3D0B300B310B3D0B3E0B300B3E092F09300B340B3E09300B300B3E0B340B34093009310B340931",
 "0B350B350931092609340B36092D0B36093409360B3609360B370B37093609380B3709380B390B390938093A0B39093A0B3B0B3B093A093C0B3B093C0B3D0B3D",
 "093C093E0B3D093E0B3E0B3E093E092F0B410B400B3F094509440B3F0B4009450B3F0B4209450B4009450B4309460B420B43094509460B4409470B430B440946",
 "09470B4509480B440B45094709480B4609490B450B460948094A09490B46094A0B460B470B4A0B490B48094D094C0B480B49094D0B480B4B094D0B49094D0B4C",
 "094E0B4B0B4C094D094E0B4D094F0B4C0B4D094E094F0B4E09500B4D0B4E094F09500B4F09510B4E0B4F0950095209510B4F09520B4F0B500B410B3F09530954",
 "0B4109530B510B41095409530B3F09440B470B52094A094A0B520955095609550B5209560B520B530B4A0B48095709580B4A09570B540B4A095809570B48094C",
 "095909520B5509520B560B5509520B500B560B55095B0959095C0B510954095C0B570B510B53095D09560B58095D0B530B5B0B5A0B590B5A0B540B590B54095F",
 "0B590B540958095F0B560B5C0B55095B0B550B5C0B5D095B0B5C0960095B0B5D0B600B5F0B5E0B5F0B570B5E0B5709610B5E0B57095C09610B580962095D0B61",
 "09620B580B5B0B590B620B5B0B620B6309640B62095F095F0B620B590B5D096509600B6409650B5D0B600B5E0B650B600B650B6609660B65096109610B650B5E",
 "0B61096709620B6709670B610B630B620B680B630B680B6909690B68096409640B680B620B64096A09650B6A096A0B640B6B0B660B650B6509660B6B09660B6C",
 "0B6B0966096B0B6C096C09670B6D09670B6E0B6D09670B670B6E0B6D096E096C0B6F0B690B680B6809690B6F09690B700B6F096909700B700B6A0971096A0B71",
 "09710B6A096B09720B720B73096B0B720B6C096B0B7309740B7209720B6D0B6E0B740B740B6E0B750B740976096E0B74096E0B6D097009770B760B7709700B76",
 "0B7009700B7709790B7609770B71097A09710B78097A0B710B790B730B720B790B720974097B0B7909740B7A0B79097B097B097C0B7A0B7A097C0B7B0B740B75",
 "0B7C0B7C0B750B7D0B7C097E09760B7C09760B740B7E0B770B760B7E0B760979097F0B7E09790B7F0B7E097F097F09800B7F0B7F09800B800B780981097A0B81",
 "09810B7809830B830B820B7B09830B82097C09830B7B0B830B840B820B7D0B850B7C097E0B7C0B850B86097E0B850985097E0B8609860B80098009860B870B80",
 "0B81098709810B8809870B8109880B830983098809890B8309890B840B8309890B890B840B86098B09850B8A098B0B86098D0B8C0B8B0B87098D0B8B0986098D",
 "0B870B8C0B8D0B8B098E09870B8E09870B8F0B8E09870B880B8F0B8E0990098E09910B89098909910B900B890B8A0992098B0B9109920B8A09930B8C098D0993",
 "09940B8C09940B8D0B8C09940B920B8D0B8E0B8F0B930B930B8F0B940B93099609900B9309900B8E09970B90099109970B950B900B91099809920B9609980B91",
 "09990B92099409990B970B920B930B940B980B980B940B990B98099A09960B9809960B93099C0B950997099C0B9A0B950B96099D09980B9B099D0B96099E0B97",
 "0999099E0B9C0B970B980B990B9D0B9D0B990B9E0B9D099F099A0B9D099A0B9809A10BA00B9F0B9A09A10B9F099C09A10B9A0BA00BA10B9F0B9B09A3099D0BA2",
 "09A30B9B09A40BA40BA30B9C09A40BA3099E09A40B9C0BA40BA50BA30B9E0BA60B9D099F0B9D0BA60BA7099F0BA609A5099F0BA709A70BA80BA009A70BA009A1",
 "0BA10BA00BA90BA90BA00BA80BAC0BAB0BAA0BA20BAC0BAA09A90BA20BAA09A30BA209A909AB0BAD0BA409AB0BA409A40BA50BA40BAE0BAE0BA40BAD09AC09A5",
 "0BAF09A50BB00BAF09A50BA70BB00BAF09AE09AC0BB20BB10BA809A70BB20BA809B00BB209A70BA80BB10BA90BAA0BAB0BB30BB30BAB0BB40BB309B209A90BB3",
 "09A90BAA0BB60BB50BAD09AB0BB60BAD09B30BB609AB0BAD0BB50BAE0BB00BB70BAF09AE0BAF0BB70BB809AE0BB709B409AE0BB809B50BB209B009B50BB90BB2",
 "0BB40BBA0BB309B20BB30BBA0BBB09B20BBA09B709B20BBB09B80BB609B309B80BBC0BB60BB809B909B40BBD09B90BB809BA0BB909B509BA0BBE0BB90BBB09BC",
 "09B70BBF09BC0BBB0BC10BC009BE0BC109BE09BF09B809BE0BBC0BBC09BE0BC00BBD09C009B90BC209C00BBD09C10BBE09BA09C10BC30BBE0BBF09C209BC0BC4",
 "09C20BBF0BC60BC509C40BC609C409C509C40BC709C60BC50BC709C409BF09C60BC10BC109C60BC70BC209C709C00BC809C70BC209C80BC309C109C80BC90BC3",
 "0BC409C909C20BCA09C90BC40BCC0BCB09CB0BCC09CB09CC09C509CB0BC60BC609CB0BCB0BC809CD09C70BCD09CD0BC809D00BCE09CF0BCE0BCF09CF0BCF09C8",
 "09CF0BCF0BC909C80BCA09D109C90BD009D10BCA09D20BCC09CC09D20BD10BCC0BCD09D309CD0BD209D30BCD0BD40BD30BCE09D00BD40BCE09D50BD409D00BCE",
 "0BD30BCF0BD00BD509D109D10BD509D609D809D60BD509D80BD50BD60BD80BD709DA0BD809DA09DB09D209DA0BD10BD109DA0BD70BD209DC09D30BD909DC0BD2",
 "09DE0BD409D509DE0BDA0BD40BD609DF09D80BDB09DF0BD609E10BD809DB09E10BDC0BD809E209DC0BDD09DC0BDE0BDD09DC0BD90BDE0BDD09E409E209E50BDA",
 "09DE09E50BDF0BDA0BDB09E609DF0BE009E60BDB09E70BDC09E109E70BE10BDC0BDE0BE20BDD09E40BDD0BE20BE309E40BE209E809E40BE309E90BDF09E509E9",
 "0BE40BDF0BE00BE509E609E60BE509EA09EC09EA0BE509EC0BE50BE609ED0BE109E709ED0BE70BE10BE309EE09E80BE809EE0BE309F00BE409E909F00BE90BE4",
 "0BE609F109EC0BEA09F10BE609F20BE709ED09F20BEB0BE70BE80BEC09EE09EE0BEC09F309F409F30BEC09F40BEC0BED0BEF0BEE09F70BEF09F709F609F009F7",
 "0BE90BE909F70BEE0BEA09F909F10BF009F90BEA09FA0BEB09F209FA0BF10BEB0BED09FB09F40BF209FB0BED0BF40BF309FE0BF409FE09FD09F609FE0BEF0BEF",
 "09FE0BF309FF09F90BF509F90BF60BF509F90BF00BF60BF50A0109FF0A030BF109FA0A030BF70BF10BF20BF809FB09FB0BF80A040A050A040BF80A050BF80BF9",
 "0A070BFA0A060BFA0BFB0A060BFB09FD0A060BFB0BF409FD0BF60BFC0BF50BFC0BFE0BFD0BFC0BFD0A080BF50BFC0A080A010BF50A080BFD0A0A0A080A0F0BF7",
 "0A030A0F0BFF0BF70BF90A100A050C000A100BF90C020C010BFA0A070C020BFA0A120C020A070BFA0C010BFB0BFE0C030BFD0C030C050C040C030C040A130BFD",
 "0C030A130A0A0BFD0A130C060A140A130C060A130C040C070A150A140C070A140C060C080A160A150C080A150C070C080A180A160A1D0C090A1C0C090C0A0A1C",
 "0C0A0A0F0A1C0C0A0BFF0A0F0C000C0B0A100A100C0B0A1E0A1F0A1E0C0B0A1F0C0B0C0C0A210C0D0A220C0D0C0E0A220C0E0A120A220C0E0C020A120C050C0F",
 "0C040C110C100C0F0C100C040C0F0C100C060C040C060C120C070C060C100C120C070C130C080C070C120C130C140A230A180C080C140A180C130C140C080C15",
 "0A240A230C150A230C140C150A260A240A2A0C160C090A2A0C090A1D0C0A0C090C170C170C090C160C0C0A2B0A1F0C180A2B0C0C0C1A0C190C0D0A210C1A0C0D",
 "0A2D0C1A0A210C0D0C190C0E0C110C1B0C100C100C1B0C120C120C1B0C1C0C120C1C0C130C130C1C0C1D0C1F0C1E0C1D0C1E0C130C1D0C1E0C140C130C140C20",
 "0C150C140C1E0C200C210A2E0A260C150C210A260C200C210C150C220A2F0A2E0C220A2E0C210C230A300A2F0C230A2F0C220C230A320A300C250C240C160A2A",
 "0C250C160A380C250A2A0C160C240C170C180C260A2B0A2B0C260A390A3A0A390C260A3A0C260C270A3C0C1A0A2D0A3C0C280C1A0C1F0C290C1E0C1E0C290C20",
 "0C200C290C2A0C2C0C2B0C2A0C2B0C200C2A0C2B0C210C200C210C2D0C220C210C2B0C2D0C220C2E0C230C220C2D0C2E0C2F0A3D0A320C230C2F0A320C2E0C2F",
 "0C230C300A3E0A3D0C300A3D0C2F0C300A400A3E0A470C310A480C310C320A480C320A380A480C320C250A380C270A490A3A0C330A490C270A4B0C280A3C0A4B",
 "0C340C280C2C0C350C2B0C2B0C350C2D0C2D0C350C360C380C370C360C370C2D0C360C370C2E0C2D0C2E0C390C2F0C2E0C370C390C2F0C3A0C300C2F0C390C3A",
 "0C3B0A4C0A400C300C3B0A400C3A0C3B0C300C3C0A4D0A4C0C3C0A4C0C3B0C3D0A4E0A4D0C3D0A4D0C3C0C3E0A4F0A4E0C3E0A4E0C3D0C3E0A510A4F0A530C3F",
 "0A540C310A470A540C3F0C310A540C400C310C3F0C320C310C410C410C310C400C330A550A490C420A550C330A570C340A4B0A570C430C340C380C440C370C37",
 "0C440C390C390C440C450C470C460C450C460C390C450C460C3A0C390C3A0C480C3B0C3A0C460C480C3B0C490C3C0C3B0C480C490C3C0C4A0C3D0C3C0C490C4A",
 "0C3D0C4B0C3E0C3D0C4A0C4B0C4C0A580A510C3E0C4C0A510C4B0C4C0C3E0C4D0A590A580C4D0A580C4C0C3F0A530A590C4D0C3F0A590C4E0C3F0C4D0C3F0C4F",
 "0C400C3F0C4E0C4F0C410C400C500C500C400C4F0C420A5B0A550C510A5B0C420A5D0C520A5C0C520C530A5C0C530A570A5C0C530C430A570C470C540C460C56",
 "0C550C540C550C460C540C550C480C460C480C570C490C480C550C570C490C580C4A0C490C570C580C4A0C590C4B0C4A0C580C590C4B0C5A0C4C0C4B0C590C5A",
 "0C4C0C5B0C4D0C4C0C5A0C5B0C4D0C5C0C4E0C4D0C5B0C5C0C4E0C5D0C4F0C4E0C5C0C5D0C500C4F0C5E0C5E0C4F0C5D0A5E0A5B0C5F0A5B0C600C5F0A5B0C51",
 "0C600C5F0A5F0A5E0A600C610C520A600C520A5D0C530C520C620C620C520C610C560C630C550C650C640C630C640C550C630C640C570C550C570C660C580C57",
 "0C640C660C580C670C590C580C660C670C590C680C5A0C590C670C680C5A0C690C5B0C5A0C680C690C5B0C6A0C5C0C5B0C690C6A0C6C0C5D0C6B0C5D0C6A0C6B",
 "0C5D0C5C0C6A0C5D0C6C0C5E0C5F0C600C6D0C6D0C600C6E0C6D0A610A5F0C6D0A5F0C5F0A630C6F0C610A630C610A600C620C610C700C700C610C6F0C650C71",
 "0C640C730C720C710C720C640C710C720C660C640C660C740C670C660C720C740C670C750C680C670C740C750C680C760C690C680C750C760C690C770C6A0C69",
 "0C760C770C6B0C6A0C780C780C6A0C770C6D0C6E0C790C790C6E0C7A0C790A640A610C790A610C6D0A660C7B0C6F0A660C6F0A630C700C6F0C7C0C7C0C6F0C7B",
 "0C720C730C7D0C7D0C730C7E0C720C7F0C740C720C7D0C7F0C740C800C750C740C7F0C800C750C810C760C750C800C810C760C820C770C760C810C820C780C77",
 "0C830C770C840C830C770C820C840C840C850C830C790C7A0C860C860C7A0C870C860A670A640C860A640C790A6A0C880C7B0A6A0C7B0A660C7C0C7B0C890C89",
 "0C7B0C880C8C0C8B0C8A0C8C0C8A0C7E0C8A0C7D0C7E0C8A0C8D0C7D0C7D0C8E0C7F0C7D0C8D0C8E0C7F0C8F0C800C7F0C8E0C8F0C800C900C810C800C8F0C90",
 "0C810C910C820C810C900C910C820C920C840C820C910C920C850C840C930C930C840C920C860C870A6D0C870A6C0A6D0C870C940A6C0C860A6D0A670A6F0C95",
 "0A700C880A6A0A700C950C880A700C960C880C950C890C880C970C970C880C960C9A0C990C980C9C0C9B0C980C980C9B0C9A0C9B0C9C0C8B0C9C0C8A0C8B0C9C",
 "0C9D0C8A0C8A0C9E0C8D0C8A0C9D0C9E0C8D0C9F0C8E0C8D0C9E0C9F0C8E0CA00C8F0C8E0C9F0CA00C8F0CA10C900C8F0CA00CA10C900CA20C910C900CA10CA2",
 "0C910CA30C920C910CA20CA30C930C920CA40C920CA50CA40C920CA30CA50CA50CA60CA40C940A720A6C0CA70A720C940A750CA80C950A750C950A6F0C950CA9",
 "0C960C950CA80CA90C970C960CAA0CAA0C960CA90CAD0CAC0CAB0CAF0CAE0CAB0CAB0CAE0CAD0CAE0CAF0C990CAF0C980C990CAF0CB00C980C980CB10C9C0C98",
 "0CB00CB10C9C0CB20C9D0C9C0CB10CB20C9D0CB30C9E0C9D0CB20CB30C9E0CB40C9F0C9E0CB30CB40C9F0CB50CA00C9F0CB40CB50CA00CB60CA10CA00CB50CB6",
 "0CA10CB70CA20CA10CB60CB70CA20CB80CA30CA20CB70CB80CA30CB90CA50CA30CB80CB90CA60CA50CBA0CA50CBB0CBA0CA50CB90CBB0CBB0CBC0CBA0CBF0CBE",
 "0CBD0CA70CBF0CBD0A760CA70CBD0A720CA70A760A780CC00A790CA80A750A790CC00CA80A790CC10CA80CC00CC30CA90CC20CA90CC10CC20CA90CA80CC10CA9",
 "0CC30CAA0CC60CC50CC40CC80CC70CC40CC40CC70CC60CC70CC80CAC0CC80CAB0CAC0CC80CC90CAB0CAB0CCA0CAF0CAB0CC90CCA0CAF0CCB0CB00CAF0CCA0CCB",
 "0CB00CCC0CB10CB00CCB0CCC0CB10CCD0CB20CB10CCC0CCD0CB20CCE0CB30CB20CCD0CCE0CB30CCF0CB40CB30CCE0CCF0CB40CD00CB50CB40CCF0CD00CD00A7B",
 "0A7C0CB60CD00A7C0CB50CD00CB60CB60A7C0A7D0CB60A7D0CB70CB70A7D0A7F0CB70A7F0CB80CB80A7F0A810CD10CB80A810CB90CB80CD10CB90CD20CBB0CB9",
 "0CD10CD20CBC0CBB0CD30CBB0CD40CD30CBB0CD20CD40CD40CD50CD30CBD0CBE0A840CBE0A830A840CBE0CD60A830CBD0A840A760A870CD70CC00A870CC00A78",
 "0CD90CC10CD80CC10CD70CD80CC10CC00CD70CC10CD90CC20CDC0CDB0CDA0CDE0CDD0CDA0CDA0CDD0CDC0CE00CDF0CDE0CDE0CDF0CDD0CDF0CE00CC50CE00CC4",
 "0CC50CE00CE10CC40CC40CE20CC80CC40CE10CE20CC80CE30CC90CC80CE20CE30CC90CE40CCA0CC90CE30CE40CCA0CE50CCB0CCA0CE40CE50CCB0CE60CCC0CCB",
 "0CE50CE60CE60A890A8A0CCD0CE60A8A0CCC0CE60CCD0CCD0A8A0A8B0CCD0A8B0CCE0CCE0A8B0A8D0CCE0A8D0CCF0CCF0A8D0A8F0CCF0A8F0CD00CD00A8F0A7B",
 "0A940CD10A810CD10A940A960CD10A960CD20CD20A960A980CE70CD20A980CD40CD20CE70CD50CD40CE80CD40CE90CE80CD40CE70CE90CE90CEA0CE80CED0CEC",
 "0CEB0CD60CED0CEB0A990CD60CEB0A830CD60A990A9B0CEE0A9C0CD70A870A9C0CEE0CD70A9C0CEF0CD70CEE0CD80CD70CF00CF00CD70CEF0CF30CF20CF10CF3",
 "0CF10CDB0CF10CDA0CDB0CF10CF40CDA0CDA0CF50CDE0CDA0CF40CF50CDE0CF60CE00CDE0CF50CF60CE00CF70CE10CE00CF60CF70CE10CF80CE20CE10CF70CF8",
 "0CE20CF90CE30CE20CF80CF90CF90A9E0A9F0CE40CF90A9F0CE30CF90CE40CE40A9F0AA00CE40AA00CE50CE50AA00AA20CE50AA20CE60CE60AA20A890AAD0CE7",
 "0A980CE70AAD0AAF0CFA0CE70AAF0CE90CE70CFA0CEA0CE90CFB0CE90CFC0CFB0CE90CFA0CFC0CFC0CFD0CFB0D000CFF0CFE0D000CFE0CEC0CEC0CFE0CEB0CFE",
 "0AB10CEB0AB10AB20CEB0CEB0AB20A990AB40D010CEE0AB40CEE0A9B0CEE0D020CEF0CEE0D010D020CF00CEF0D030D030CEF0D020D060D050D040D060D040CF2",
 "0D040CF10CF20D040D070CF10D070AB60AB70CF40D070AB70CF10D070CF40CF40AB70AB80CF40AB80CF50CF50AB80ABA0CF50ABA0CF60CF60ABA0ABC0CF60ABC",
 "0CF70CF70ABC0ABE0CF70ABE0CF80CF80ABE0AC00CF80AC00CF90CF90AC00A9E0AC80CFA0AAF0CFA0AC80ACA0D080CFA0ACA0CFC0CFA0D080CFD0CFC0D090CFC",
 "0D0A0D090CFC0D080D0A0D0A0D0B0D090D0E0D0D0D0C0D0E0D0C0CFF0CFF0D0C0CFE0D0C0ACC0CFE0ACC0ACD0CFE0CFE0ACD0AB10ACF0D0F0D010ACF0D010AB4",
 "0D110D020D100D020D0F0D100D020D010D0F0D020D110D030D140D130D120D140D120D050D120D040D050D120D150D040D150AD10AD20D070D150AD20D040D15",
 "0D070D070AD20AB60AD60D080ACA0D080AD60AD70D080AD70D0A0D160D0B0D0A0AD70D160D0A0AD90D160AD70D180D170ADB0D170AD90ADB0D170D160AD90D1A",
 "0D190D180D180D190D170D1C0D1B0D1A0D1A0D1B0D190D1E0D1D0D1C0D1C0D1D0D1B0D200D1F0D1E0D1E0D1F0D1D0D220D210D200D200D210D1F0D210D220D0D",
 "0D0D0D220D0C0D220ADD0D0C0ADD0ADE0D0C0D0C0ADE0ACC0AE10D230D0F0AE10D0F0ACF0D100D0F0D240D240D0F0D230D270D260D250D270D250D130D250D12",
 "0D130D250D280D120D280AE30AE40D150D280AE40D120D280D150D150AE40AD10AE50D180ADB0D180AE50AE60D180AE60D1A0D1A0AE60AE70D1A0AE70D1C0D1C",
 "0AE70AE90D1C0AE90D1E0D1E0AE90AEB0D1E0AEB0D200D200AEB0AEC0D200AEC0D220D220AEC0ADD0AEE0D290AEF0D230AE10AEF0D290D230AEF0D2A0D230D29",
 "0D240D230D2B0D2B0D230D2A0D2E0D2D0D2C0D2E0D2C0D260D2C0D250D260D2C0D2F0D250D2F0AF10AF20D280D2F0AF20D250D2F0D280D280AF20AE30AF40D30",
 "0D290AF40D290AEE0D290D310D2A0D290D300D310D2B0D2A0D320D320D2A0D310D350D340D330D370D360D330D330D360D350D360D370D2D0D2D0D370D2C0D37",
 "0AF60D2C0AF60AF70D2C0D2C0AF70AF80D2C0AF80D2F0D2F0AF80AF10AFB0D380D300AFB0D300AF40D300D390D310D300D380D390D320D310D3A0D3A0D310D39",
 "0D3D0D3C0D3B0D3D0D3B0D340D3B0D330D340D3B0D3E0D330D3E0AFD0AFE0D370D3E0AFE0D330D3E0D370D370AFE0AF60B010D3F0D380B010D380AFB0D380D40",
 "0D390D380D3F0D400D3A0D390D410D410D390D400D440D430D420D440D420D3C0D420D3B0D3C0D420D450D3B0D450B030B040D3E0D450B040D3B0D450D3E0D3E",
 "0B040AFD0B070D460D3F0B070D3F0B010D3F0D470D400D3F0D460D470D410D400D480D480D400D470D4B0D4A0D490D4B0D490D430D490D420D430D490D4C0D42",
 "0D4C0B090B0A0D450D4C0B0A0D420D4C0D450D450B0A0B030B0D0D460B070D460B0D0B0F0D4D0D460B0F0D470D460D4D0D480D470D4E0D470D4F0D4E0D470D4D",
 "0D4F0D4F0D500D4E0D530D520D510D530D510D4A0D510D490D4A0D510D540D490D540B110B120D4C0D540B120D490D540D4C0D4C0B120B090B150D550D4D0B15",
 "0D4D0B0F0D4D0D560D4F0D4D0D550D560D500D4F0D570D570D4F0D560D5A0D590D580D5C0D5B0D580D580D5B0D5A0D5B0D5C0D520D5C0D510D520D5C0D5D0D51",
 "0D5D0B170B180D540D5D0B180D510D5D0D540D540B180B110B1B0D5E0D550B1B0D550B150D550D5F0D560D550D5E0D5F0D570D560D600D560D610D600D560D5F",
 "0D610D630D620D610D610D620D600D630D640D620D670D660D650D690D680D650D650D680D670D680D690D590D690D580D590D690D6A0D580D580D6B0D5C0D58",
 "0D6A0D6B0D6B0B1D0B1E0D5D0D6B0B1E0D5C0D6B0D5D0D5D0B1E0B170B210D5E0B1B0D5E0B210B230D6C0D5E0B230D5F0D5E0D6C0D5F0D6D0D610D5F0D6C0D6D",
 "0D610D6E0D630D610D6D0D6E0D640D630D6F0D630D700D6F0D630D6E0D700D720D710D700D700D710D6F0D710D720D660D720D650D660D720D730D650D650D74",
 "0D690D650D730D740D740B250B260D6A0D740B260D690D740D6A0D6A0B260B270D6A0B270D6B0D6B0B270B1D0B2B0D6C0B230D6C0B2B0B2D0D6C0B2D0D6D0D6D",
 "0B2D0B2F0D750D6D0B2F0D6E0D6D0D750D6E0D760D700D6E0D750D760D700D770D720D700D760D770D770B310B320D730D770B320D720D770D730D730B320B33",
 "0D730B330D740D740B330B250B380D750B2F0D750B380B3A0D750B3A0D760D760B3A0B3C0D760B3C0D770D770B3C0B310B410D780B400D790B420B400D790B40",
 "0D780B420D790D7A0D7B0B420D7A0B430B420D7B0B430D7C0B440D7B0D7C0B430D7C0D7E0D7D0B450D7C0D7D0B440D7C0B450D7F0B460B450D7F0B450D7D0D7F",
 "0B470B460B4A0D800B490D810B4B0B490D810B490D800B4B0D810D820D830B4B0D820B4C0B4B0D830B4C0D840B4D0D830D840B4C0D840D860D850B4E0D840D85",
 "0B4D0D840B4E0D870B4F0B4E0D870B4E0D850D870B500B4F0B510D880D780B510D780B410D8A0D790D890D790D880D890D790D780D880D790D8A0D7A0D7E0D8B",
 "0D7D0D7D0D8B0D7F0D7F0D8B0D8C0D8C0D8E0D8D0D8C0D8D0B520D7F0D8C0B520B470D7F0B520D8D0B530B520B540D8F0D800B540D800B4A0D910D810D900D81",
 "0D8F0D900D810D800D8F0D810D910D820D860D920D850D940D930D920D930D850D920D930D870D850D930B560B500D930B500D870B570D950D880B570D880B51",
 "0D890D880D960D960D880D950D8D0D8E0D970D970D8E0D980D970B580B530D970B530D8D0B5B0D990B5A0D8F0B540B5A0D990D8F0B5A0D9A0D8F0D990D900D8F",
 "0D9B0D9B0D8F0D9A0D940D9C0D930D9C0D9E0D9D0D9C0D9D0B5C0D930D9C0B5C0B560D930B5C0D9D0B5D0B5C0B600D9F0B5F0D950B570B5F0D9F0D950B5F0DA0",
 "0D950D9F0D960D950DA10DA10D950DA00D980DA20D970B580D970DA20DA30B580DA20B610B580DA30B630DA40D990B630D990B5B0DA60D9A0DA50D9A0DA40DA5",
 "0D9A0D990DA40D9A0DA60D9B0D9D0D9E0DA70DA70D9E0DA80DA70B640B5D0DA70B5D0D9D0B660DA90D9F0B660D9F0B600D9F0DAA0DA00D9F0DA90DAA0DA10DA0",
 "0DAB0DAB0DA00DAA0DA30B670B610DAC0B670DA30B690DAD0DA40B690DA40B630DA50DA40DAE0DAE0DA40DAD0DA70DA80DAF0DAF0DA80DB00DAF0B6A0B640DAF",
 "0B640DA70B6B0DA90B660DA90B6B0B6C0DB10DA90B6C0DAA0DA90DB10DAB0DAA0DB20DB20DAA0DB10DAC0B6E0B670DB30B6E0DAC0B6F0DAD0B690DB50DB40B70",
 "0B700DB40B6F0DB40DAE0B6F0DAE0DAD0B6F0DB50DB60DB40DAF0DB00DB70DB70DB00DB80DB70B710B6A0DB70B6A0DAF0B730DB90DB10B730DB10B6C0DB20DB1",
 "0DBA0DB10DBB0DBA0DB10DB90DBB0DBB0DBC0DBA0DB30B750B6E0DBD0B750DB30B770DBE0DB50B770DB50B700DB60DB50DBF0DBF0DB50DBE0DB70DB80DC00DC0",
 "0DB80DC10DC00B780B710DC00B710DB70B790DB90B730DB90B790B7A0DB90B7A0DBB0DC30DC20B7B0B7B0DC20B7A0DC20DBC0B7A0DBC0DBB0B7A0DC30DC40DC2",
 "0DBD0B7D0B750DC50B7D0DBD0B7E0DBE0B770DC60DBF0DBE0B7E0DC60DBE0B7F0DC60B7E0DC80DC70B800DC70B7F0B800DC70DC60B7F0DC80DC90DC70DC00DC1",
 "0DCA0DCA0DC10DCB0DCA0B810B780DCA0B780DC00B820DC30B7B0B820B840DC30B840DC40DC30B840DCC0DC40B850B7D0DCD0B7D0DCE0DCD0B7D0DC50DCE0DCD",
 "0B860B850B870DCF0DC80B870DC80B800DC90DC80DD00DD00DC80DCF0DCA0DCB0DD10DD10DCB0DD20DD10B880B810DD10B810DCA0B890DD40DD30DCC0B890DD3",
 "0B840B890DCC0DD40DD50DD30DCD0DCE0DD60DD60DCE0DD70DD60B8A0B860DD60B860DCD0B8B0DCF0B870DD90DD80B8D0B8D0DD80B8B0DD80DD00B8B0DD00DCF",
 "0B8B0DD90DDA0DD80DD10DD20DDB0DDB0DD20DDC0DDB0B8F0B880DDB0B880DD10B900DDD0DD40B900DD40B890DD50DD40DDE0DDE0DD40DDD0DD60DD70DDF0DDF",
 "0DD70DE00DDF0B910B8A0DDF0B8A0DD60B920DE10DD90B920DD90B8D0DDA0DD90DE20DE20DD90DE10DDB0DDC0DE30DE30DDC0DE40DE30B940B8F0DE30B8F0DDB",
 "0B950DE50DDD0B950DDD0B900DDE0DDD0DE60DE60DDD0DE50DDF0DE00DE70DE70DE00DE80DE70B960B910DE70B910DDF0B970DE90DE10B970DE10B920DE20DE1",
 "0DEA0DEA0DE10DE90DE30DE40DEB0DEB0DE40DEC0DEB0B990B940DEB0B940DE30B9A0DED0DE50B9A0DE50B950DE60DE50DEE0DEE0DE50DED0DE70DE80DEF0DEF",
 "0DE80DF00DEF0B9B0B960DEF0B960DE70B9C0DF10DE90B9C0DE90B970DEA0DE90DF20DE90DF30DF20DE90DF10DF30DF30DF40DF20DEB0DEC0DF50DF50DEC0DF6",
 "0DF50B9E0B990DF50B990DEB0B9F0DED0B9A0B9F0BA10DED0BA10DEE0DED0BA10DF70DEE0DEF0DF00DF80DF80DF00DF90DF80BA20B9B0DF80B9B0DEF0BA30DF1",
 "0B9C0DF10BA30BA50DFA0DF10BA50DF30DF10DFA0DF40DF30DFB0DFB0DF30DFA0DF50DF60DFC0DFC0DF60DFD0DFE0BA60B9E0DF50DFE0B9E0DFC0DFE0DF50DFE",
 "0BA70BA60BA90DF70BA10BA90DFF0DF70DF80DF90BAC0DF90BAB0BAC0DF90E000BAB0DF80BAC0BA20BAE0E010DFA0BAE0DFA0BA50DFB0DFA0E020E020DFA0E01",
 "0DFC0DFD0E030E030DFD0E040DFC0E050DFE0DFC0E030E050E050BB00BA70E050BA70DFE0BB20E060BB10E060E070BB10E070BA90BB10E070DFF0BA90E000BB4",
 "0BAB0E080BB40E000BB60E090BB50E010BAE0BB50E090E010BB50E0A0E010E090E020E010E0B0E0B0E010E0A0E040E0C0E030E0E0E0D0E0C0E0D0E030E0C0E0D",
 "0E050E030E0F0BB70BB00E050E0F0BB00E0D0E0F0E050E0F0BB80BB70BB90E100E060BB90E060BB20E070E060E110E110E060E100BBA0BB40E120BB40E130E12",
 "0BB40E080E130E120BBB0BBA0BBC0E140E090BBC0E090BB60E160E0A0E150E0A0E140E150E0A0E090E140E0A0E160E0B0E0E0E170E0D0E190E180E170E180E0D",
 "0E170E180E0F0E0D0E180BBD0BB80E180BB80E0F0BBE0E1A0E100BBE0E100BB90E110E100E1B0E1B0E100E1A0E120E130E1C0E1C0E130E1D0E1C0BBF0BBB0E1C",
 "0BBB0E120BC10E1E0BC00E140BBC0BC00E1E0E140BC00E1F0E140E1E0E150E140E200E200E140E1F0E180E190E210E210E190E220E210BC20BBD0E210BBD0E18",
 "0E240E230E1A0BBE0E240E1A0BC30E240BBE0E1A0E230E1B0E1C0E1D0E250E250E1D0E260E250BC40BBF0E250BBF0E1C0BC60E270BC50BC50E270E280E290BC5",
 "0E280BC70BC50E290BC10BC70E1E0BC70E2A0E1E0BC70E290E2A0E1E0E2A0E1F0E1F0E2A0E2B0E1F0E2B0E200E210E220E2C0E2C0E220E2D0E2C0BC80BC20E2C",
 "0BC20E210BC90E240BC30BC90E2E0E240E250E260E2F0E2F0E260E300E2F0BCA0BC40E2F0BC40E250BCC0E310BCB0E310E320BCB0BCB0E320BC60E320E330BC6",
 "0E330E270BC60E270E330E280E2C0E2D0E340E340E2D0E350E340BCD0BC80E340BC80E2C0BCF0E2E0BC90BCF0E360E2E0E300E370E2F0BCA0E2F0E370E380BCA",
 "0E370BD00BCA0E380E3A0E390E310BCC0E3A0E310BD10E3A0BCC0E310E390E320E340E350E3B0E3B0E350E3C0E3B0BD20BCD0E3B0BCD0E340BD40E3D0BD30E3D",
 "0E3E0BD30E3E0BCF0BD30E3E0E360BCF0BD50BD00E3F0BD00E400E3F0BD00E380E400E3F0BD60BD50BD80E410BD70E410E420BD70E420BD10BD70E420E3A0BD1",
 "0E3C0E430E3B0BD20E3B0E430E440BD20E430BD90BD20E440BDA0E450E3D0BDA0E3D0BD40E3E0E3D0E460E460E3D0E450E400E470E3F0BD60E3F0E470E480BD6",
 "0E470BDB0BD60E480E4A0E490E410BD80E4A0E410BDC0E4A0BD80E410E490E420E440BDE0BD90E4B0BDE0E440BDF0E4C0E450BDF0E450BDA0E460E450E4D0E4D",
 "0E450E4C0E480BE00BDB0E4E0BE00E480BE10E4A0BDC0BE10E4F0E4A0BE20BDE0E500BDE0E510E500BDE0E4B0E510E500BE30BE20BE40E520E4C0BE40E4C0BDF",
 "0E4D0E4C0E530E530E4C0E520BE50BE00E540BE00E550E540BE00E4E0E550E540BE60BE50BE70E4F0BE10BE70E560E4F0E510E570E500BE30E500E570E580BE3",
 "0E570BE80BE30E580E5A0E590E520BE40E5A0E520BE90E5A0BE40E520E590E530E540E550E5B0E5B0E550E5C0E5B0BEA0BE60E5B0BE60E540BEB0E560BE70BEB",
 "0E5D0E560BEC0BE80E5E0BE80E5F0E5E0BE80E580E5F0E5E0BED0BEC0BEF0E600BEE0E600E610BEE0E610BE90BEE0E610E5A0BE90E5C0E620E5B0BEA0E5B0E62",
 "0E630BEA0E620BF00BEA0E630BF10E5D0BEB0BF10E640E5D0E5F0E650E5E0BED0E5E0E650E660BED0E650BF20BED0E660BF40E670BF30E670E680BF30BF30E68",
 "0BEF0E680E690BEF0E690E600BEF0E600E690E610E630BF60BF00E6A0BF60E630BF70E640BF10BF70E6B0E640E660E6C0BF20BF20E6C0BF80BF90BF80E6C0BF9",
 "0E6C0E6D0E6F0E6E0E670BF40E6F0E670BFB0E6F0BF40E670E6E0E680BFC0BF60E700BF60E710E700BF60E6A0E710E700BFE0BFC0BFF0E6B0BF70BFF0E720E6B",
 "0E6D0C000BF90E730C000E6D0C020E740C010E740E750C010E750BFB0C010E750E6F0BFB0E700E710E760E760E710E770E780C030BFE0E700E780BFE0E760E78",
 "0E700E780C050C030C0A0E720BFF0C0A0E790E720C0B0C000E7A0C000E7B0E7A0C000E730E7B0E7A0C0C0C0B0E7D0E7C0E740C020E7D0E740C0E0E7D0C020E74",
 "0E7C0E750E770E7E0E760E800E7F0E7E0E7F0E760E7E0E7F0E780E760E810C0F0C050E780E810C050E7F0E810E780E810C110C0F0C170E790C0A0C170E820E79",
 "0E7B0E830E7A0C0C0E7A0E830E840C0C0E830C180C0C0E840C1A0E850C190E850E860C190E860C0E0C190E860E7D0C0E0E7F0E800E870E870E800E880E7F0E89",
 "0E810E7F0E870E890E8A0C1B0C110E810E8A0C110E890E8A0E810E8B0C1C0C1B0E8B0C1B0E8A0E8C0C1D0C1C0E8C0C1C0E8B0E8C0C1F0C1D0C250E8D0C240E8D",
 "0E8E0C240E8E0C170C240E8E0E820C170C260C180E8F0C180E900E8F0C180E840E900E8F0C270C260C280E910E850C280E850C1A0E860E850E920E920E850E91",
 "0E880E930E870E950E940E930E940E870E930E940E890E870E890E960E8A0E890E940E960E8A0E970E8B0E8A0E960E970E8B0E980E8C0E8B0E970E980E990C29",
 "0C1F0E8C0E990C1F0E980E990E8C0E9A0C2A0C290E9A0C290E990E9A0C2C0C2A0C320E9B0E8D0C320E8D0C250E8E0E8D0E9C0E9C0E8D0E9B0E8F0E900E9D0E9D",
 "0E900E9E0E9D0C330C270E9D0C270E8F0EA00E9F0E910C280EA00E910C340EA00C280E910E9F0E920E950EA10E940EA30EA20EA10EA20E940EA10EA20E960E94",
 "0E960EA40E970E960EA20EA40E970EA50E980E970EA40EA50E980EA60E990E980EA50EA60E990EA70E9A0E990EA60EA70EA80C350C2C0E9A0EA80C2C0EA70EA8",
 "0E9A0EA90C360C350EA90C350EA80EA90C380C360C410EAA0E9B0C410E9B0C320E9C0E9B0EAB0EAB0E9B0EAA0E9E0EAC0E9D0C330E9D0EAC0EAD0C330EAC0C42",
 "0C330EAD0C430EA00C340C430EAE0EA00EA30EAF0EA20EB10EB00EAF0EB00EA20EAF0EB00EA40EA20EA40EB20EA50EA40EB00EB20EA50EB30EA60EA50EB20EB3",
 "0EA60EB40EA70EA60EB30EB40EA70EB50EA80EA70EB40EB50EA80EB60EA90EA80EB50EB60EB70C440C380EA90EB70C380EB60EB70EA90EB80C450C440EB80C44",
 "0EB70EB80C470C450C500EB90EAA0C500EAA0C410EAB0EAA0EBA0EBA0EAA0EB90EAD0C510C420EBB0C510EAD0C530EBD0EBC0EAE0C530EBC0C430C530EAE0EBD",
 "0EBE0EBC0EB10EBF0EB00EB00EBF0EB20EB20EBF0EC00EC20EC10EC00EC10EB20EC00EC10EB30EB20EB30EC30EB40EB30EC10EC30EB40EC40EB50EB40EC30EC4",
 "0EB50EC50EB60EB50EC40EC50EB60EC60EB70EB60EC50EC60EB70EC70EB80EB70EC60EC70EC80C540C470EB80EC80C470EC70EC80EB80EC80C560C540C5E0EC9",
 "0EB90C5E0EB90C500EBA0EB90ECA0ECA0EB90EC90EBB0C600C510ECB0C600EBB0C620ECC0EBD0C620EBD0C530EBE0EBD0ECD0ECD0EBD0ECC0EC20ECE0EC10ED0",
 "0ECF0ECE0ECF0EC10ECE0ECF0EC30EC10EC30ED10EC40EC30ECF0ED10EC40ED20EC50EC40ED10ED20EC50ED30EC60EC50ED20ED30EC60ED40EC70EC60ED30ED4",
 "0EC70ED50EC80EC70ED40ED50ED60C630C560EC80ED60C560ED50ED60EC80ED60C650C630C6B0ED70C6C0EC90C5E0C6C0ED70EC90C6C0ED80EC90ED70ECA0EC9",
 "0ED90ED90EC90ED80ECB0C6E0C600EDA0C6E0ECB0C700EDB0ECC0C700ECC0C620ECD0ECC0EDC0EDC0ECC0EDB0ECF0ED00EDD0EDD0ED00EDE0ECF0EDF0ED10ECF",
 "0EDD0EDF0ED10EE00ED20ED10EDF0EE00ED20EE10ED30ED20EE00EE10ED30EE20ED40ED30EE10EE20ED40EE30ED50ED40EE20EE30ED50EE40ED60ED50EE30EE4",
 "0EE50C710C650ED60EE50C650EE40EE50ED60EE50C730C710C780EE60ED70C780ED70C6B0ED70EE70ED80ED70EE60EE70ED90ED80EE80EE80ED80EE70EDA0C7A",
 "0C6E0EE90C7A0EDA0C7C0EEA0EDB0C7C0EDB0C700EDC0EDB0EEB0EEB0EDB0EEA0EEE0EED0EEC0EEE0EEC0EDE0EEC0EDD0EDE0EEC0EEF0EDD0EDD0EF00EDF0EDD",
 "0EEF0EF00EDF0EF10EE00EDF0EF00EF10EE00EF20EE10EE00EF10EF20EE10EF30EE20EE10EF20EF30EE20EF40EE30EE20EF30EF40EE30EF50EE40EE30EF40EF5",
 "0EE40EF60EE50EE40EF50EF60EF60C7E0C730EF60C730EE50C830EE60C780EE60C830C850EF70EE60C850EE70EE60EF70EE80EE70EF80EE70EF90EF80EE70EF7",
 "0EF90EF90EFA0EF80EE90C870C7A0EFB0C870EE90C890EFC0EEA0C890EEA0C7C0EEB0EEA0EFD0EFD0EEA0EFC0F000EFF0EFE0F020F010EFE0EFE0F010F000F01",
 "0F020EED0F020EEC0EED0F020F030EEC0EEC0F040EEF0EEC0F030F040EEF0F050EF00EEF0F040F050EF00F060EF10EF00F050F060EF10F070EF20EF10F060F07",
 "0EF20F080EF30EF20F070F080EF30F090EF40EF30F080F090EF40F0A0EF50EF40F090F0A0F0A0C8B0C8C0EF60F0A0C8C0EF50F0A0EF60EF60C8C0C7E0C930F0B",
 "0EF70C930EF70C850EF70F0C0EF90EF70F0B0F0C0EFA0EF90F0D0F0D0EF90F0C0F100F0F0F0E0EFB0F100F0E0C940EFB0F0E0C870EFB0C940C970F110EFC0C97",
 "0EFC0C890EFD0EFC0F120F120EFC0F110F150F140F130F150F130EFF0F130EFE0EFF0F130F160EFE0EFE0F170F020EFE0F160F170F020F180F030F020F170F18",
 "0F030F190F040F030F180F190F040F1A0F050F040F190F1A0F050F1B0F060F050F1A0F1B0F060F1C0F070F060F1B0F1C0F070F1D0F080F070F1C0F1D0F1D0C99",
 "0C9A0F090F1D0C9A0F080F1D0F090F090C9A0C9B0F090C9B0F0A0F0A0C9B0C8B0CA40F0B0C930F0B0CA40CA60F1E0F0B0CA60F0C0F0B0F1E0F0D0F0C0F1F0F0C",
 "0F200F1F0F0C0F1E0F200F200F210F1F0F0E0F0F0F220F220F0F0F230F220CA70C940F220C940F0E0CAA0F240F110CAA0F110C970F120F110F250F110F260F25",
 "0F110F240F260F260F270F250F130F140F280F280F140F290F130F2A0F160F130F280F2A0F160F2B0F170F160F2A0F2B0F170F2C0F180F170F2B0F2C0F180F2D",
 "0F190F180F2C0F2D0F190F2E0F1A0F190F2D0F2E0F1A0F2F0F1B0F1A0F2E0F2F0F2F0CAC0CAD0F1C0F2F0CAD0F1B0F2F0F1C0F1C0CAD0CAE0F1C0CAE0F1D0F1D",
 "0CAE0C990CBA0F1E0CA60F1E0CBA0CBC0F300F1E0CBC0F200F1E0F300F210F200F310F200F320F310F200F300F320F320F330F310F360F350F340F360F340F23",
 "0F230F340F220F340CBE0F220CBE0CBF0F220F220CBF0CA70CC20F370CC30F240CAA0CC30F370F240CC30F380F240F370F3A0F260F390F260F380F390F260F24",
 "0F380F260F3A0F270F3D0F3C0F3B0F3D0F3B0F290F3B0F280F290F3B0F3E0F280F280F3F0F2A0F280F3E0F3F0F2A0F400F2B0F2A0F3F0F400F2B0F410F2C0F2B",
 "0F400F410F2C0F420F2D0F2C0F410F420F420CC50CC60F2E0F420CC60F2D0F420F2E0F2E0CC60CC70F2E0CC70F2F0F2F0CC70CAC0CD30F300CBC0F300CD30CD5",
 "0F430F300CD50F320F300F430F330F320F440F440F320F430F340F350F450F450F350F460F450CD60CBE0F450CBE0F340CD80F470CD90F370CC20CD90F470F37",
 "0CD90F480F370F470F370F490F380F370F480F490F390F380F4A0F4A0F380F490F3B0F3C0F4B0F4B0F3C0F4C0F3B0F4D0F3E0F3B0F4B0F4D0F3E0F4E0F3F0F3E",
 "0F4D0F4E0F4E0CDB0CDC0F400F4E0CDC0F3F0F4E0F400F400CDC0CDD0F400CDD0F410F410CDD0CDF0F410CDF0F420F420CDF0CC50CE80F430CD50F500F4F0CEA",
 "0CEA0F4F0CE80F4F0F440CE80F440F430CE80F520F510F500F500F510F4F0F520F530F510F560F550F540F580F570F540F540F570F560F570F580F460F460F58",
 "0F450F580CEC0F450CEC0CED0F450F450CED0CD60CF00F590F470CF00F470CD80F470F5A0F480F470F590F5A0F480F5B0F490F480F5A0F5B0F4A0F490F5C0F5C",
 "0F490F5B0F4B0F4C0F5D0F5D0F4C0F5E0F4B0F5F0F4D0F4B0F5D0F5F0F5F0CF20CF30F4E0F5F0CF30F4D0F5F0F4E0F4E0CF30CDB0CFB0F500CEA0F500CFB0CFD",
 "0F600F500CFD0F520F500F600F530F520F610F520F620F610F520F600F620F620F630F610F660F650F640F660F640F550F640F540F550F640F670F540F670CFF",
 "0D000F580F670D000F540F670F580F580D000CEC0D030F680F590D030F590CF00F590F690F5A0F590F680F690F6B0F5B0F6A0F5B0F690F6A0F5B0F5A0F690F5B",
 "0F6B0F5C0F6E0F6D0F6C0F6E0F6C0F5E0F6C0F5D0F5E0F6C0F6F0F5D0F6F0D050D060F5F0F6F0D060F5D0F6F0F5F0F5F0D060CF20D090F600CFD0F600D090D0B",
 "0F700F600D0B0F620F600F700F630F620F710F620F720F710F620F700F720F740F730F720F720F730F710F760F750F740F740F750F730F780F770F760F760F77",
 "0F750F7A0F790F780F780F790F770F790F7A0F650F7A0F640F650F7A0F7B0F640F7B0D0D0D0E0F670F7B0D0E0F640F7B0F670F670D0E0CFF0D100F7C0D110F68",
 "0D030D110F7C0F680D110F7D0F680F7C0F680F7E0F690F680F7D0F7E0F6A0F690F7F0F7F0F690F7E0F820F810F800F820F800F6D0F800F6C0F6D0F800F830F6C",
 "0F830D130D140F6F0F830D140F6C0F830F6F0F6F0D140D050D160F700D0B0F700D160D170F700D170F720F720D170D190F720D190F740F740D190D1B0F740D1B",
 "0F760F760D1B0D1D0F760D1D0F780F780D1D0D1F0F780D1F0F7A0F7A0D1F0D210F7A0D210F7B0F7B0D210D0D0D240F840F7C0D240F7C0D100F7C0F850F7D0F7C",
 "0F840F850F7D0F860F7E0F7D0F850F860F7F0F7E0F870F870F7E0F860F8A0F890F880F8C0F8B0F880F880F8B0F8A0F8B0F8C0F810F8C0F800F810F8C0F8D0F80",
 "0F8D0D260D270F830F8D0D270F800F8D0F830F830D270D130D2B0F8E0F840D2B0F840D240F840F8F0F850F840F8E0F8F0F850F900F860F850F8F0F900F870F86",
 "0F910F910F860F900F940F930F920F960F950F920F920F950F940F950F960F890F960F880F890F960F970F880F880F980F8C0F880F970F980F980D2D0D2E0F8D",
 "0F980D2E0F8C0F980F8D0F8D0D2E0D260D320F990F8E0D320F8E0D2B0F8E0F9A0F8F0F8E0F990F9A0F8F0F9B0F900F8F0F9A0F9B0F910F900F9C0F9C0F900F9B",
 "0F9F0F9E0F9D0FA10FA00F9D0F9D0FA00F9F0FA00FA10F930FA10F920F930FA10FA20F920F920FA30F960F920FA20FA30FA30D340D350F970FA30D350F960FA3",
 "0F970F970D350D360F970D360F980F980D360D2D0D3A0FA40F990D3A0F990D320F990FA50F9A0F990FA40FA50F9A0FA60F9B0F9A0FA50FA60F9C0F9B0FA70FA7",
 "0F9B0FA60FAA0FA90FA80FAA0FA80F9E0FA80F9D0F9E0FA80FAB0F9D0F9D0FAC0FA10F9D0FAB0FAC0FA10FAD0FA20FA10FAC0FAD0FAD0D3C0D3D0FA30FAD0D3D",
 "0FA20FAD0FA30FA30D3D0D340D410FAE0FA40D410FA40D3A0FA40FAF0FA50FA40FAE0FAF0FA50FB00FA60FA50FAF0FB00FA70FA60FB10FB10FA60FB00FB40FB3",
 "0FB20FB40FB20FA90FB20FA80FA90FB20FB50FA80FA80FB60FAB0FA80FB50FB60FAB0FB70FAC0FAB0FB60FB70FB70D430D440FAD0FB70D440FAC0FB70FAD0FAD",
 "0D440D3C0D480FB80FAE0D480FAE0D410FAE0FB90FAF0FAE0FB80FB90FAF0FBA0FB00FAF0FB90FBA0FB10FB00FBB0FB00FBC0FBB0FB00FBA0FBC0FBE0FBD0FBC",
 "0FBC0FBD0FBB0FC00FBF0FBE0FBE0FBF0FBD0FC20FC10FC00FC00FC10FBF0FC10FC20FB30FC20FB20FB30FC20FC30FB20FB20FC40FB50FB20FC30FC40FB50FC5",
 "0FB60FB50FC40FC50FC50D4A0D4B0FB70FC50D4B0FB60FC50FB70FB70D4B0D430D4E0FB80D480FB80D4E0D500FC60FB80D500FB90FB80FC60FB90FC70FBA0FB9",
 "0FC60FC70FBA0FC80FBC0FBA0FC70FC80FBC0FC90FBE0FBC0FC80FC90FBE0FCA0FC00FBE0FC90FCA0FC00FCB0FC20FC00FCA0FCB0FC20FCC0FC30FC20FCB0FCC",
 "0FC30FCD0FC40FC30FCC0FCD0FCD0D520D530FC50FCD0D530FC40FCD0FC50FC50D530D4A0D570FCE0FC60D570FC60D500FC60FCF0FC70FC60FCE0FCF0FC70FD0",
 "0FC80FC70FCF0FD00FC80FD10FC90FC80FD00FD10FC90FD20FCA0FC90FD10FD20FCA0FD30FCB0FCA0FD20FD30FD30D590D5A0FCC0FD30D5A0FCB0FD30FCC0FCC",
 "0D5A0D5B0FCC0D5B0FCD0FCD0D5B0D520D600FCE0D570FCE0D600D620FCE0D620FCF0FCF0D620D640FD40FCF0D640FD00FCF0FD40FD00FD50FD10FD00FD40FD5",
 "0FD50D660D670FD20FD50D670FD10FD50FD20FD20D670D680FD20D680FD30FD30D680D590D6F0FD40D640FD40D6F0D710FD40D710FD50FD50D710D660FD70FD6",
 "0D7B0FD70D7B0D7A0FD60FD90FD80D7C0FD60FD80D7B0FD60D7C0FD80D7E0D7C0D820FDA0D830FDB0D840D830FDB0D830FDA0FDB0D860D840FDD0FDC0D8A0FDD",
 "0D8A0D890D7A0D8A0FD70FD70D8A0FDC0FD90FDE0FD80FDE0FE00FDF0FDE0FDF0D8B0FD80FDE0D8B0D7E0FD80D8B0FE10D8C0D8B0FE10D8B0FDF0FE10D8E0D8C",
 "0D900FE20D910FE20FE30D910D910FE30D820FE30FE40D820FE40FDA0D820FE60FE50FE40FE50FDA0FE40FE50FDB0FDA0FE70D920D860FDB0FE70D860FE50FE7",
 "0FDB0FE70D940D920D960FDD0D890D960FE80FDD0FDF0FE00FE90FE90FE00FEA0FDF0FEB0FE10FDF0FE90FEB0FEB0D980D8E0FEB0D8E0FE10FED0FEC0FE20D90",
 "0FED0FE20D9B0FED0D900FE20FEC0FE30FE60FEE0FE50FF00FEF0FEE0FEF0FE50FEE0FEF0FE70FE50FF10D9C0D940FE70FF10D940FEF0FF10FE70FF10D9E0D9C",
 "0DA10FE80D960DA10FF20FE80FE90FEA0FF30FF30FEA0FF40FE90FF50FEB0FE90FF30FF50FF60DA20D980FEB0FF60D980FF50FF60FEB0FF60DA30DA20DA50FF7",
 "0DA60FF70FF80DA60FF80D9B0DA60FF80FED0D9B0FEF0FF00FF90FF90FF00FFA0FEF0FFB0FF10FEF0FF90FFB0FFB0DA80D9E0FFB0D9E0FF10DAB0FF20DA10DAB",
 "0FFC0FF20FF30FF40FFD0FFD0FF40FFE0FF30FFF0FF50FF30FFD0FFF0FF510000FF60FF50FFF100010000DAC0DA310000DA30FF60DAE10010FF70DAE0FF70DA5",
 "0FF80FF7100210020FF71001100510041003100510030FFA10030FF90FFA100310060FF90FF910070FFB0FF91006100710070DB00DA810070DA80FFB0DB20FFC",
 "0DAB0DB210080FFC0FFD0FFE100910090FFE100A0FFD100B0FFF0FFD1009100B0FFF100C10000FFF100B100C100C0DB30DAC100C0DAC10000DB410010DAE0DB4",
 "0DB610010DB6100210010DB6100D100210031004100E100E1004100F1003101010061003100E101010061011100710061010101110110DB80DB010110DB01007",
 "101210080DB210120DB20DBA101410130DBC10130DBA0DBC101310120DBA10161015101410141015101310151016100A10161009100A10161017100910091018",
 "100B100910171018100B1019100C100B1018101910190DBD0DB310190DB3100C0DBF101B101A100D0DBF101A0DB60DBF100D101D101C101B101B101C101A101C",
 "101D100F101D100E100F101D101E100E100E101F1010100E101E101F1010102010111010101F102010200DC10DB810200DB810110DC210140DBC10140DC20DC4",
 "102110140DC410161014102110161022101710161021102210171023101810171022102310181024101910181023102410240DC50DBD10240DBD10190DC6101B",
 "0DBF101B0DC60DC7101B0DC7101D101D0DC70DC91025101D0DC9101E101D1025101E1026101F101E10251026101F10271020101F1026102710270DCB0DC11027",
 "0DC110200DCC102810210DCC10210DC41021102910221021102810291022102A102310221029102A1023102B10241023102A102B102B0DCE0DC5102B0DC51024",
 "0DD0102C10250DD010250DC91025102D10261025102C102D1026102E10271026102D102E102E0DD20DCB102E0DCB10270DD310280DCC10280DD30DD5102F1028",
 "0DD510291028102F10291030102A1029102F1030102A1031102B102A1030103110310DD70DCE10310DCE102B0DD8102C0DD0102C0DD80DDA1032102C0DDA102D",
 "102C1032102D1033102E102D1032103310330DDC0DD210330DD2102E0DDE1034102F0DDE102F0DD5102F10351030102F10341035103010361031103010351036",
 "10360DE00DD710360DD710310DE2103710320DE210320DDA10321038103310321037103810380DE40DDC10380DDC10330DE6103910340DE610340DDE1034103A",
 "103510341039103A1035103B10361035103A103B103B0DE80DE0103B0DE010360DEA103C10370DEA10370DE21037103D10381037103C103D103D0DEC0DE4103D",
 "0DE410380DEE103E10390DEE10390DE61039103F103A1039103E103F103A1040103B103A103F104010400DF00DE810400DE8103B0DF2103C0DEA103C0DF20DF4",
 "1041103C0DF4103D103C104110410DF60DEC10410DEC103D0DF71042103E0DF7103E0DEE103E1043103F103E10421043103F10441040103F1043104410440DF9",
 "0DF010440DF010400DFB104510410DFB10410DF410450DFD0DF610450DF610410DFF104610420DFF10420DF71042104710431042104610471043104810441043",
 "1047104810480E000DF910480DF910440E02104910450E0210450DFB10490E040DFD10490DFD10450E07104A10460E0710460DFF1046104B10471046104A104B",
 "1047104C10481047104B104C104C0E080E00104C0E0010480E0B104D10490E0B10490E02104E0E0C0E041049104E0E04104D104E1049104E0E0E0E0C0E11104F",
 "104A0E11104A0E07104A1050104B104A104F1050104B1051104C104B1050105110510E130E0810510E08104C0E1510520E16104D0E0B0E161052104D0E161053",
 "104D1052104D1054104E104D1053105410550E170E0E104E10550E0E10541055104E10550E190E170E1B1056104F0E1B104F0E11104F10571050104F10561057",
 "10501058105110501057105810580E1D0E1310580E1310510E20105910520E2010520E151052105A105310521059105A1053105B10541053105A105B1054105C",
 "10551054105B105C105C0E220E19105C0E1910550E24105D0E2310560E1B0E23105D10560E23105E1056105D1056105F10571056105E105F1057106010581057",
 "105F106010600E260E1D10600E1D10580E2810610E2910620E2A0E2910620E29106110630E2B0E2A10630E2A106210590E200E2B106310590E2B106410591063",
 "10591065105A105910641065105A1066105B105A10651066105B1067105C105B1066106710670E2D0E2210670E22105C0E2E1068105D0E2E105D0E24105D1069",
 "105E105D10681069105E106A105F105E1069106A105F106B1060105F106A106B106B0E300E26106B0E2610600E32106C0E33106C106D0E330E33106D0E28106D",
 "106E0E28106E10610E281061106E10621062106E106F1062106F10631063106F1070106310701064106410701071107310721071107210641071107210651064",
 "10651074106610651072107410661075106710661074107510750E350E2D10750E2D10670E36107610680E3610680E2E1068107710691068107610771079106A",
 "1078106A10771078106A10691077107B107A1079107A106A1079107A106B106A107C0E370E30106B107C0E30107A107C106B107C0E380E370E3A107D0E39107D",
 "107E0E390E39107E0E32107E107F0E32107F106C0E32106C107F106D107310801072107210801074107410801081108310821081108210741081108210751074",
 "10820E3C0E3510820E3510750E3E108410760E3E10760E36108610771085107710841085107710761084107710861078107B1087107A1089108810871088107A",
 "10871088107C107A10880E400E3810880E38107C108B108A107D0E3A108B107D0E42108B0E3A107D108A107E10821083108C108C1083108D108E0E430E3C1082",
 "108E0E3C108C108E1082108E0E440E430E46108F10840E4610840E3E10851084109010901084108F10881089109110911089109210930E470E40108810930E40",
 "10911093108810930E480E470E4A10940E49109410950E4910950E420E491095108B0E42108D1096108C1098109710961097108C10961097108E108C10970E4B",
 "0E4410970E44108E0E4D1099108F0E4D108F0E461090108F109A109A108F10991092109B1091109D109C109B109C1091109B109C10931091109C0E4E0E48109C",
 "0E4810930E4F109E10940E4F10940E4A10951094109F109F1094109E1097109810A010A0109810A110A00E510E4B10A00E4B10970E5310A210990E5310990E4D",
 "109A109910A310A3109910A2109C109D10A410A4109D10A510A40E550E4E10A40E4E109C0E5610A6109E0E56109E0E4F109F109E10A710A7109E10A610A110A8",
 "10A010A810AA10A910A810A90E5710A010A80E570E5110A00E5710A90E580E570E5A10AB0E5910AB10AC0E590E5910AC0E5310AC10AD0E5310AD10A20E5310A2",
 "10AD10A310A410A510AE10AE10A510AF10AE0E5C0E5510AE0E5510A410B110B010A60E5610B110A60E5D10B10E5610A610B010A710A910AA10B210B210AA10B3",
 "10B20E5F0E5810B20E5810A90E6110B410AB0E6110AB0E5A10AC10AB10B510B510AB10B410AF10B610AE10B610B810B710B610B70E6210AE10B60E620E5C10AE",
 "0E6210B70E630E620E6410B10E5D0E6410B910B110B310BA10B210BA10BC10BB10BA10BB0E6510B210BA0E650E5F10B20E6510BB0E660E650E6810BD0E6910BD",
 "10BE0E690E6910BE0E6110BE10BF0E6110BF10B40E6110B410BF10B510B710B810C010C010B810C110C00E6A0E6310C00E6310B70E6B10B90E640E6B10C210B9",
 "10BC10C310BB10C310C510C410C310C40E6C10BB10C30E6C0E6610BB0E6C10C40E6D0E6C0E6F10C60E6E10C610C70E6E0E6E10C70E6810C710C80E6810C810BD",
 "0E6810BD10C810BE10C010C110C910C910C110CA10C90E710E6A10C90E6A10C00E7210CC10CB10C20E7210CB0E6B0E7210C210CC10CD10CB10C410C510CE10CE",
 "10C510CF10CE0E730E6D10CE0E6D10C410D110D010C60E6F10D110C60E7510D10E6F10C610D010C710C910CA10D210D210CA10D310D20E770E7110D20E7110C9",
 "0E7910D410CC0E7910CC0E7210CD10CC10D510D510CC10D410CF10D610CE0E7310CE10D610D70E7310D60E7B0E7310D70E7D10D80E7C10D810D90E7C10D90E75",
 "0E7C10D910D10E7510D210D310DA10DA10D310DB10DC0E7E0E7710D210DC0E7710DA10DC10D210DC0E800E7E0E8210DD10D40E8210D40E7910D510D410DE10DE",
 "10D410DD0E830E7B10DF0E7B10E010DF0E7B10D710E010DF0E840E8310E210E110D80E7D10E210D80E8610E20E7D10D810E110D910DB10E310DA10E510E410E3",
 "10E410DA10E310E410DC10DA10E40E880E8010E40E8010DC0E8E10E610DD0E8E10DD0E8210DE10DD10E710E710DD10E610DF10E010E810E810E010E910E80E90",
 "0E8410E80E8410DF0E9210E20E860E9210EA10E210E410E510EB10EB10E510EC10ED0E930E8810E410ED0E8810EB10ED10E410ED0E950E930E9C10EE10E60E9C",
 "10E60E8E10E710E610EF10EF10E610EE10E910F010E80E9010E810F010F10E9010F00E9E0E9010F10EA010F20E9F10F210F30E9F10F30E920E9F10F310EA0E92",
 "10EB10EC10F410F410EC10F510EB10F610ED10EB10F410F610F70EA10E9510ED10F70E9510F610F710ED10F70EA30EA10EAB10F810EE0EAB10EE0E9C10EF10EE",
 "10F910F910EE10F80EAC0E9E10FA0E9E10FB10FA0E9E10F110FB10FA0EAD0EAC0EAE10FC10F20EAE10F20EA010F310F210FD10FD10F210FC10F410F510FE10FE",
 "10F510FF10F4110010F610F410FE110010F6110110F710F61100110111020EAF0EA310F711020EA31101110210F711020EB10EAF0EBA110310F80EBA10F80EAB",
 "10F910F81104110410F8110310FA10FB1105110510FB110611050EBB0EAD11050EAD10FA0EBC10FC0EAE0EBC0EBE10FC0EBE10FD10FC0EBE110710FD10FF1108",
 "10FE110A11091108110910FE11081109110010FE1100110B110111001109110B1101110C11021101110B110C110D0EBF0EB11102110D0EB1110C110D1102110E",
 "0EC00EBF110E0EBF110D110E0EC20EC00ECA110F11030ECA11030EBA1104110311101103111111101103110F1111111111121110110511061113111311061114",
 "11130ECB0EBB11130EBB11050ECD1116111511070ECD11150EBE0ECD11071116111711151109110A11181118110A11191109111A110B11091118111A110B111B",
 "110C110B111A111B110C111C110D110C111B111C110D111D110E110D111C111D111E0ECE0EC2110E111E0EC2111D111E110E111E0ED00ECE0ED9111F110F0ED9",
 "110F0ECA110F11201111110F111F112011121111112111211111112011131114112211221114112311220EDA0ECB11220ECB11130EDC112411160EDC11160ECD",
 "11171116112511251116112411181119112611261119112711181128111A111811261128111A1129111B111A11281129111B112A111C111B1129112A111C112B",
 "111D111C112A112B111D112C111E111D112B112C112C0EDE0ED0112C0ED0111E0EE8112D111F0EE8111F0ED9111F112E1120111F112D112E11211120112F112F",
 "1120112E11221123113011301123113111300EE90EDA11300EDA11220EEB113211240EEB11240EDC112511241133113311241132112611271134113411271135",
 "11261136112811261134113611281137112911281136113711291138112A112911371138112A1139112B112A1138113911390EED0EEE112C11390EEE112B1139",
 "112C112C0EEE0EDE0EF8112D0EE8112D0EF80EFA113A112D0EFA112E112D113A112F112E113B112E113C113B112E113A113C113C113D113B1140113F113E1140",
 "113E1131113E11301131113E1141113011410EFB0EE911410EE911300EFD114211320EFD11320EEB113311321143113211441143113211421144114411451143",
 "11341135114611461135114711341148113611341146114811361149113711361148114911490EFF0F00113811490F0011371149113811380F000F0111380F01",
 "113911390F010EED0F0D114A113A0F0D113A0EFA113A114B113C113A114A114B113D113C114C114C113C114B113E113F114D114D113F114E114D0F0F0F101141",
 "114D0F10113E114D114111410F100EFB0F12114F11420F1211420EFD1142115011441142114F1150114511441151115111441150114611471152115211471153",
 "11461154114811461152115411540F140F15114911540F1511481154114911490F150EFF0F1F114A0F0D114A0F1F0F211155114A0F21114B114A1155114C114B",
 "1156114B11571156114B11551157115711581156115B115A1159115B1159114E1159114D114E1159115C114D115C0F230F0F115C0F0F114D0F25114F0F12114F",
 "0F250F27115D114F0F271150114F115D11511150115E1150115F115E1150115D115F115F1160115E116311621161116311611153116111521153116111641152",
 "11521165115411521164116511650F290F1411650F1411540F3111550F2111550F310F33116611550F3311571155116611581157116711571168116711571166",
 "1168116811691167116C116B116A116C116A115A116A1159115A116A116D1159116D0F350F36115C116D0F361159116D115C115C0F360F230F39116E0F3A115D",
 "0F270F3A116E115D0F3A116F115D116E115D1170115F115D116F11701160115F11711171115F1170116111621172117211621173116111741164116111721174",
 "11740F3C0F3D116511740F3D11641174116511650F3D0F290F44117511660F4411660F3311661176116811661175117611691168117711681178117711681176",
 "1178117811791177117C117B117A117E117D117A117A117D117C117D117E116B117E116A116B117E117F116A116A1180116D116A117F118011800F460F351180",
 "0F35116D0F4A1181116E0F4A116E0F39116E1182116F116E11811182116F11831170116F11821183117111701184117011851184117011831185118511861184",
 "1189118811871189118711731187117211731187118A11721172118B11741172118A118B118B0F4C0F3C118B0F3C11740F4F11750F4411750F4F0F5111750F51",
 "117611760F510F53118C11760F5311781176118C11791178118D1178118E118D1178118C118E1190118F118E118E118F118D11921191119011901191118F1194",
 "1193119211921193119111931194117B1194117A117B11941195117A117A1196117E117A1195119611960F550F56117F11960F56117E1196117F117F0F560F57",
 "117F0F57118011800F570F460F5C119711810F5C11810F4A1181119811821181119711981182119911831182119811991183119A118511831199119A11861185",
 "119B1185119C119B1185119A119C119C119D119B11A0119F119E11A0119E1188119E11871188119E11A11187118711A2118A118711A111A2118A11A3118B118A",
 "11A211A311A30F5E0F4C11A30F4C118B0F61118C0F53118C0F610F6311A4118C0F63118E118C11A4118E11A51190118E11A411A5119011A61192119011A511A6",
 "119211A71194119211A611A7119411A81195119411A711A811A80F650F66119611A80F66119511A8119611960F660F550F6A11A90F6B11970F5C0F6B11A91197",
 "0F6B11AA119711A9119711AB1198119711AA11AB119811AC1199119811AB11AC119911AD119A119911AC11AD119A11AE119C119A11AD11AE119D119C11AF119C",
 "11B011AF119C11AE11B011B211B111B011B011B111AF11B411B311B211B211B311B111B611B511B411B411B511B311B511B6119F11B6119E119F11B611B7119E",
 "119E11B811A1119E11B711B811A111B911A211A111B811B911B90F6D0F6E11A311B90F6E11A211B911A311A30F6E0F5E0F7111A40F6311A40F710F7311A40F73",
 "11A511A50F730F7511A50F7511A611A60F750F7711A60F7711A711A70F770F7911A70F7911A811A80F790F650F7F11BA11A90F7F11A90F6A11A911BB11AA11A9",
 "11BA11BB11AA11BC11AB11AA11BB11BC11AB11BD11AC11AB11BC11BD11AC11BE11AD11AC11BD11BE11AD11BF11AE11AD11BE11BF11AE11C011B011AE11BF11C0",
 "11B011C111B211B011C011C111B211C211B411B211C111C211B411C311B611B411C211C311B611C411B711B611C311C411B711C511B811B711C411C511C50F81",
 "0F8211B911C50F8211B811C511B911B90F820F6D0F8711C611BA0F8711BA0F7F11BA11C711BB11BA11C611C711BB11C811BC11BB11C711C811BC11C911BD11BC",
 "11C811C911BD11CA11BE11BD11C911CA11BE11CB11BF11BE11CA11CB11BF11CC11C011BF11CB11CC11C011CD11C111C011CC11CD11C111CE11C211C111CD11CE",
 "11C211CF11C311C211CE11CF11CF0F890F8A11C411CF0F8A11C311CF11C411C40F8A0F8B11C40F8B11C511C50F8B0F810F9111D011C60F9111C60F8711C611D1",
 "11C711C611D011D111C711D211C811C711D111D211C811D311C911C811D211D311C911D411CA11C911D311D411CA11D511CB11CA11D411D511CB11D611CC11CB",
 "11D511D611CC11D711CD11CC11D611D711D70F930F9411CE11D70F9411CD11D711CE11CE0F940F9511CE0F9511CF11CF0F950F890F9C11D811D00F9C11D00F91",
 "11D011D911D111D011D811D911D111DA11D211D111D911DA11D211DB11D311D211DA11DB11D311DC11D411D311DB11DC11D411DD11D511D411DC11DD11DD0F9E",
 "0F9F11D611DD0F9F11D511DD11D611D60F9F0FA011D60FA011D711D70FA00F930FA711DE11D80FA711D80F9C11D811DF11D911D811DE11DF11D911E011DA11D9",
 "11DF11E011DA11E111DB11DA11E011E111DB11E211DC11DB11E111E211E20FA90FAA11DD11E20FAA11DC11E211DD11DD0FAA0F9E0FB111E311DE0FB111DE0FA7",
 "11DE11E411DF11DE11E311E411DF11E511E011DF11E411E511E011E611E111E011E511E611E60FB30FB411E211E60FB411E111E611E211E20FB40FA90FBB11E3",
 "0FB111E30FBB0FBD11E30FBD11E411E40FBD0FBF11E40FBF11E511E50FBF0FC111E50FC111E611E60FC10FB30FD711E70FD611E70FD90FD60FDD11E80FDC11E7",
 "0FD70FDC11E811E70FDC11E911E711E811EA0FDE0FD911E711EA0FD911E911EA11E711EA0FE00FDE0FE311EB0FE411EB0FE60FE40FE811EC11E80FE811E80FDD",
 "11E811ED11E911E811EC11ED11E911EE11EA11E911ED11EE11EE0FEA0FE011EE0FE011EA0FED11EF0FEC11EB0FE30FEC11EF11EB0FEC11F011EB11EF11F10FEE",
 "0FE611EB11F10FE611F011F111EB11F10FF00FEE0FF211F211EC0FF211EC0FE811EC11F311ED11EC11F211F311ED11F411EE11ED11F311F411F40FF40FEA11F4",
 "0FEA11EE0FF811F511EF0FF811EF0FED11EF11F611F011EF11F511F611F011F711F111F011F611F711F70FFA0FF011F70FF011F10FFC11F811F20FFC11F20FF2",
 "11F211F911F311F211F811F911F311FA11F411F311F911FA11FA0FFE0FF411FA0FF411F4100211FB11F5100211F50FF811F511FC11F611F511FB11FC11FC1004",
 "100511F711FC100511F611FC11F711F710050FFA100811FD11F8100811F80FFC11F811FE11F911F811FD11FE11F911FF11FA11F911FE11FF11FF100A0FFE11FF",
 "0FFE11FA100D120011FB100D11FB100211FB120111FC11FB120012011201100F10041201100411FC101211FD100811FD1012101311FD101311FE11FE10131015",
 "11FE101511FF11FF1015100A101A1200100D1200101A101C1200101C12011201101C100F106D1202106E1203106F106E1203106E120212041070106F1204106F",
 "12031205107110701205107012041205107310711078120610791206107B1079107E1207107F1202106D107F12071202107F1208120212071202120912031202",
 "120812091203120A120412031209120A1204120B12051204120A120B120C108010731205120C1073120B120C1205120D10811080120D1080120C120D10831081",
 "1085120E1086120610781086120E12061086120F1206120E12101087107B12061210107B120F12101206121010891087108B1211108A1207107E108A12111207",
 "108A1212120712111207121312081207121212131215120912141209121312141209120812131217121612151216120912151216120A1209120A1218120B120A",
 "12161218120B1219120C120B12181219120C121A120D120C1219121A121A108D1083121A1083120D1090121B120E1090120E1085120E121C120F120E121B121C",
 "120F121D1210120F121C121D121D10921089121D108912101095121E121110951211108B12201212121F1212121E121F12121211121E12121220121312131220",
 "122112131221121412171222121612161222121812181222122312251224122312241218122312241219121812191226121A12191224122612271096108D121A",
 "1227108D12261227121A122710981096109A1228121B109A121B1090121B1229121C121B12281229121C122A121D121C1229122A122B109B1092121D122B1092",
 "122A122B121D122B109D109B109F122C121E109F121E1095121F121E122D122D121E122C1225122E12241230122F122E122F1224122E122F1226122412261231",
 "12271226122F1231123110A1109812311098122710A31232122810A31228109A12281233122912281232123312291234122A122912331234122A1235122B122A",
 "12341235123510A5109D1235109D122B10A71236122C10A7122C109F122D122C12371237122C123612301238122F123A123912381239122F123812391231122F",
 "123B10A810A11231123B10A11239123B1231123B10AA10A810AC123C10AD123210A310AD123C123210AD123D1232123C1232123E12331232123D123E1233123F",
 "12341233123E123F1234124012351234123F1240124010AF10A5124010A5123510B1124110B0123610A710B01241123610B01242123612411237123612431243",
 "123612421239123A12441244123A124512391246123B123912441246124610B310AA124610AA123B10B51247123C10B5123C10AC123C1248123D123C12471248",
 "123D1249123E123D12481249123E124A123F123E1249124A123F124B1240123F124A124B124C10B610AF1240124C10AF124B124C1240124C10B810B610B9124D",
 "124110B9124110B11241124E12421241124D124E12431242124F124F1242124E124512501244125212511250125112441250125112461244125310BA10B31246",
 "125310B3125112531246125310BC10BA10BE125410BF124710B510BF1254124710BF125512471254124712561248124712551256124812571249124812561257",
 "12491258124A124912571258124A1259124B124A12581259124B125A124C124B1259125A125A10C110B8125A10B8124C10C2125B124D10C2124D10B9124D125C",
 "124E124D125B125C124F124E125D125D124E125C1252125E12511260125F125E125F1251125E125F12531251126110C310BC1253126110BC125F126112531261",
 "10C510C310C7126210C8125410BE10C81262125410C8126312541262125412641255125412631264125512651256125512641265125612661257125612651266",
 "12571267125812571266126712581268125912581267126812591269125A125912681269126910CA10C1126910C1125A10CB125B10C2125B10CB10CD126A125B",
 "10CD125C125B126A125D125C126B126B125C126A125F1260126C126C1260126D125F126E1261125F126C126E126E10CF10C5126E10C5126110D1126F10D01262",
 "10C710D0126F126210D012701262126F126212711263126212701271126312721264126312711272126412731265126412721273126512741266126512731274",
 "126612751267126612741275126712761268126712751276126812771269126812761277127710D310CA127710CA126910D51278126A10D5126A10CD126B126A",
 "12791279126A1278126D127A126C127C127B127A127B126C127A127B126E126C127D10D610CF126E127D10CF127B127D126E127D10D710D610D9127E126F10D9",
 "126F10D1126F127F1270126F127E127F1281127112801271127F128012711270127F127112811272127212811282127212821273127312821283128512841283",
 "128412731283128412741273127412861275127412841286127512871276127512861287127612881277127612871288128810DB10D3128810D3127710DE1289",
 "127810DE127810D512791278128A128A12781289127C128B127B128D128C128B128C127B128B128C127D127B128C10E010D7128C10D7127D10E2128E10E1127E",
 "10D910E1128E127E10E1128F127E128E1291127F1290127F128F1290127F127E128F127F12911280128412851292129212851293128412941286128412921294",
 "128612951287128612941295128712961288128712951296129710E310DB1288129710DB129612971288129710E510E310E71298128910E7128910DE128A1289",
 "1299129912891298128C128D129A129A128D129B129A10E910E0129A10E0128C10EA129C128E10EA128E10E2128E129D128F128E129C129D1290128F129E129E",
 "128F129D1293129F129212A112A0129F12A01292129F12A012941292129412A21295129412A012A2129512A31296129512A212A3129612A41297129612A312A4",
 "12A410EC10E512A410E5129710EF12A5129810EF129810E71299129812A612A6129812A5129A129B12A712A7129B12A812A910F010E9129A12A910E912A712A9",
 "129A12A910F110F010F312AA129C10F3129C10EA129C12AB129D129C12AA12AB129E129D12AC12AC129D12AB12A012A112AD12AD12A112AE12A012AF12A212A0",
 "12AD12AF12A212B012A312A212AF12B012A312B112A412A312B012B112B110F510EC12B110EC12A410F912B212A510F912A510EF12A612A512B312A512B412B3",
 "12A512B212B412B412B512B312A712A812B612B612A812B712A712B812A912A712B612B812B810FB10F112B810F112A910FD12B912AA10FD12AA10F312AA12BA",
 "12AB12AA12B912BA12AC12AB12BB12BB12AB12BA12AE12BC12AD12BE12BD12BC12BD12AD12BC12BD12AF12AD12AF12BF12B012AF12BD12BF12B012C012B112B0",
 "12BF12C012C010FF10F512C010F512B1110412C112B2110412B210F912B212C212B412B212C112C212B512B412C312C312B412C212B612B712C412C412B712C5",
 "12B612C612B812B612C412C612C6110610FB12C610FB12B8110712C712B9110712B910FD12B912C812BA12B912C712C812BB12BA12C912C912BA12C812BD12BE",
 "12CA12CA12BE12CB12BD12CC12BF12BD12CA12CC12BF12CD12C012BF12CC12CD12CE110810FF12C012CE10FF12CD12CE12C012CE110A1108111012C1110412C1",
 "1110111212CF12C1111212C212C112CF12C312C212D012D012C212CF12C412C512D112D112C512D212C412D312C612C412D112D312D31114110612D3110612C6",
 "111512C7110712C71115111712D412C7111712C812C712D412C912C812D512D512C812D412CB12D612CA12D812D712D612D712CA12D612D712CC12CA12CC12D9",
 "12CD12CC12D712D912CD12DA12CE12CD12D912DA12DA1119110A12DA110A12CE112112DB12CF112112CF111212D012CF12DC12CF12DD12DC12CF12DB12DD12DD",
 "12DE12DC12D112D212DF12DF12D212E012D112E112D312D112DF12E112E11123111412E1111412D3112512E212D4112512D4111712D512D412E312D412E412E3",
 "12D412E212E412E412E512E312D712D812E612E612D812E712D712E812D912D712E612E812D912E912DA12D912E812E912E91127111912E9111912DA112F12EA",
 "12DB112F12DB112112DB12EB12DD12DB12EA12EB12DE12DD12EC12EC12DD12EB12EF12EE12ED12EF12ED12E012ED12DF12E012ED12F012DF12DF12F112E112DF",
 "12F012F112F11131112312F1112312E1113312F212E2113312E2112512E212F312E412E212F212F312E512E412F412F412E412F312E612E712F512F512E712F6",
 "12E612F712E812E612F512F712E812F812E912E812F712F812F81135112712F8112712E9113B12EA112F12EA113B113D12F912EA113D12EB12EA12F912EC12EB",
 "12FA12EB12FB12FA12EB12F912FB12FB12FC12FA12FF12FE12FD12FF12FD12EE12FD12ED12EE12FD130012ED12ED130112F012ED130013011301113F114012F1",
 "1301114012F0130112F112F111401131114312F2113312F211431145130212F2114512F312F2130212F412F3130312F31304130312F313021304130413051303",
 "1308130713061308130612F6130612F512F61306130912F512F5130A12F712F51309130A12F7130B12F812F7130A130B130B11471135130B113512F8114C130C",
 "12F9114C12F9113D12F9130D12FB12F9130C130D12FC12FB130E12FB130F130E12FB130D130F130F1310130E1313131213111313131112FE131112FD12FE1311",
 "131412FD12FD1315130012FD131413151300131613011300131513161316114E113F1316113F1301115113171302115113021145130213181304130213171318",
 "1305130413191304131A131913041318131A131A131B131913061307131C131C1307131D1306131E13091306131C131E1309131F130A1309131E131F130A1320",
 "130B130A131F132013201153114713201147130B1156130C114C130C115611581321130C1158130D130C1321130D1322130F130D132113221310130F1323130F",
 "13241323130F13221324132613251324132413251323132813271326132613271325132A132913281328132913271329132A1312132A13111312132A132B1311",
 "1311132C13141311132B132C1314132D13151314132C132D132D115A115B1316132D115B1315132D13161316115B114E115E131711511317115E1160132E1317",
 "116013181317132E1318132F131A1318132E132F131B131A1330131A13311330131A132F13311333133213311331133213301335133413331333133413321334",
 "1335131D1335131C131D13351336131C131C1337131E131C13361337131E1338131F131E13371338133811621163132013381163131F13381320132011631153",
 "1167132111581321116711691339132111691322132113391322133A132413221339133A1324133B13261324133A133B1326133C13281326133B133C1328133D",
 "132A1328133C133D132A133E132B132A133D133E132B133F132C132B133E133F133F116B116C132D133F116C132C133F132D132D116C115A11711340132E1171",
 "132E1160132E1341132F132E13401341132F13421331132F13411342133113431333133113421343133313441335133313431344133513451336133513441345",
 "133613461337133613451346133713471338133713461347134711731162134711621338117713391169133911771179134813391179133A13391348133A1349",
 "133B133A13481349133B134A133C133B1349134A133C134B133D133C134A134B134B117B117C133E134B117C133D134B133E133E117C117D133E117D133F133F",
 "117D116B118413401171134011841186134C1340118613411340134C1341134D13421341134C134D1342134E13431342134D134E1343134F13441343134E134F",
 "1344135013451344134F1350134513511346134513501351135111881189134713511189134613511347134711891173118D134811791348118D118F1348118F",
 "13491349118F119113491191134A134A11911193134A1193134B134B1193117B119B134C1186134C119B119D1352134C119D134D134C1352134D1353134E134D",
 "13521353134E1354134F134E13531354134F13551350134F135413551355119F11A01351135511A0135013551351135111A0118811AF1352119D135211AF11B1",
 "135211B11353135311B111B3135311B31354135411B311B5135411B51355135511B5119F121413561215135612171215121F1357122013581221122013581220",
 "1357135612141221135813561221135913561358135A122212171356135A12171359135A1356135B12231222135B1222135A135B12251223122D135C1357122D",
 "1357121F1357135D13581357135C135D1358135E13591358135D135E1359135F135A1359135E135F135A1360135B135A135F13601361122E1225135B13611225",
 "13601361135B13611230122E12371362135C1237135C122D135C1363135D135C13621363135D1364135E135D13631364135E1365135F135E13641365135F1366",
 "1360135F136513661360136713611360136613671368123812301361136812301367136813611368123A12381243136913621243136212371362136A13631362",
 "1369136A1363136B13641363136A136B1364136C13651364136B136C1365136D13661365136C136D1366136E13671366136D136E1367136F13681367136E136F",
 "136F1245123A136F123A1368124F13701369124F1369124313691371136A136913701371136A1372136B136A13711372136B1373136C136B13721373136C1374",
 "136D136C13731374136D1375136E136D13741375136E1376136F136E13751376137712501245136F1377124513761377136F137712521250125D13781370125D",
 "1370124F1370137913711370137813791371137A137213711379137A1372137B13731372137A137B1373137C13741373137B137C1374137D13751374137C137D",
 "1375137E13761375137D137E1376137F13771376137E137F1380125E1252137713801252137F1380137713801260125E126B13811378126B1378125D13781382",
 "137913781381138213791383137A137913821383137A1384137B137A13831384137B1385137C137B13841385137C1386137D137C13851386137D1387137E137D",
 "13861387137E1388137F137E13871388137F13891380137F138813891389126D12601389126013801279138A138112791381126B1381138B13821381138A138B",
 "1382138C13831382138B138C1383138D13841383138C138D1384138E13851384138D138E1385138F13861385138E138F1386139013871386138F139013871391",
 "13881387139013911388139213891388139113921393127A126D13891393126D1392139313891393127C127A1280139412811395128212811395128113941396",
 "12831282139612821395139612851283128A1397138A128A138A1279138A1398138B138A13971398138B1399138C138B13981399138C139A138D138C1399139A",
 "138D139B138E138D139A139B138E139C138F138E139B139C138F139D1390138F139C139D1390139E13911390139D139E1391139F13921391139E139F139213A0",
 "13931392139F13A013A1128B127C139313A1127C13A013A1139313A1128D128B129013A2129113941280129113A21394129113A3139413A2139413A413951394",
 "13A313A4139513A51396139513A413A513A51293128513A512851396129913A6139712991397128A139713A71398139713A613A7139813A81399139813A713A8",
 "139913A9139A139913A813A9139A13AA139B139A13A913AA139B13AB139C139B13AA13AB139C13AC139D139C13AB13AC139D13AD139E139D13AC13AD139E13AE",
 "139F139E13AD13AE139F13AF13A0139F13AE13AF13A013B013A113A013AF13B013B0129B128D13B0128D13A1129E13B113A2129E13A2129013A213B213A313A2",
 "13B113B213A313B313A413A313B213B313A413B413A513A413B313B413B5129F129313A513B5129313B413B513A513B512A1129F12A613B613A612A613A61299",
 "13A613B713A713A613B613B713A713B813A813A713B713B813A813B913A913A813B813B913A913BA13AA13A913B913BA13AA13BB13AB13AA13BA13BB13AB13BC",
 "13AC13AB13BB13BC13AC13BD13AD13AC13BC13BD13AD13BE13AE13AD13BD13BE13AE13BF13AF13AE13BE13BF13AF13C013B013AF13BF13C013C012A8129B13C0",
 "129B13B012AC13C113B112AC13B1129E13B113C213B213B113C113C213B213C313B313B213C213C313B313C413B413B313C313C413B413C513B513B413C413C5",
 "13C512AE12A113C512A113B512B313B612A613B612B312B513C613B612B513B713B613C613B713C713B813B713C613C713B813C813B913B813C713C813B913C9",
 "13BA13B913C813C913BA13CA13BB13BA13C913CA13BB13CB13BC13BB13CA13CB13BC13CC13BD13BC13CB13CC13BD13CD13BE13BD13CC13CD13BE13CE13BF13BE",
 "13CD13CE13BF13CF13C013BF13CE13CF13CF12B712A813CF12A813C012BB13D013C112BB13C112AC13C113D113C213C113D013D113C213D213C313C213D113D2",
 "13C313D313C413C313D213D313C413D413C513C413D313D413D512BC12AE13C513D512AE13D413D513C513D512BE12BC12C313D613C612C313C612B513C613D7",
 "13C713C613D613D713C713D813C813C713D713D813C813D913C913C813D813D913C913DA13CA13C913D913DA13CA13DB13CB13CA13DA13DB13CB13DC13CC13CB",
 "13DB13DC13CC13DD13CD13CC13DC13DD13CD13DE13CE13CD13DD13DE13CE13DF13CF13CE13DE13DF13DF12C512B713DF12B713CF12C913E013D012C913D012BB",
 "13D013E113D113D013E013E113D113E213D213D113E113E213D213E313D313D213E213E313D313E413D413D313E313E413D413E513D513D413E413E513E512CB",
 "12BE13E512BE13D512D013E613D612D013D612C313D613E713D713D613E613E713D713E813D813D713E713E813D813E913D913D813E813E913D913EA13DA13D9",
 "13E913EA13DA13EB13DB13DA13EA13EB13DB13EC13DC13DB13EB13EC13DC13ED13DD13DC13EC13ED13DD13EE13DE13DD13ED13EE13DE13EF13DF13DE13EE13EF",
 "13EF12D212C513EF12C513DF12D513F013E012D513E012C913E013F113E113E013F013F113E113F213E213E113F113F213E213F313E313E213F213F313E313F4",
 "13E413E313F313F413E413F513E513E413F413F513F612D612CB13E513F612CB13F513F613E513F612D812D612DC13E612D013E612DC12DE13F713E612DE13E7",
 "13E613F713E713F813E813E713F713F813E813F913E913E813F813F913E913FA13EA13E913F913FA13EA13FB13EB13EA13FA13FB13EB13FC13EC13EB13FB13FC",
 "13EC13FD13ED13EC13FC13FD13ED13FE13EE13ED13FD13FE13EE13FF13EF13EE13FE13FF13FF12E012D213FF12D213EF12E313F012D513F012E312E5140013F0",
 "12E513F113F0140013F1140113F213F11400140113F2140213F313F21401140213F3140313F413F31402140313F4140413F513F41403140413F5140513F613F5",
 "14041405140512E712D8140512D813F612EC140613F712EC13F712DE13F7140713F813F71406140713F8140813F913F81407140813F9140913FA13F914081409",
 "13FA140A13FB13FA1409140A13FB140B13FC13FB140A140B13FC140C13FD13FC140B140C13FD140D13FE13FD140C140D140D12EE12EF13FF140D12EF13FE140D",
 "13FF13FF12EF12E012F4140E140012F4140012E51400140F14011400140E140F1401141014021401140F14101402141114031402141014111403141214041403",
 "14111412140414131405140414121413141312F612E7141312E7140512FA140612EC140612FA12FC1414140612FC140714061414140714151408140714141415",
 "14081416140914081415141614091417140A140914161417140A1418140B140A14171418140B1419140C140B14181419141912FE12FF140D141912FF140C1419",
 "140D140D12FF12EE1303140E12F4140E13031305141A140E1305140F140E141A140F141B1410140F141A141B1410141C14111410141B141C1411141D14121411",
 "141C141D141D130713081413141D13081412141D14131413130812F6130E141412FC1414130E1310141E1414131014151414141E1415141F14161415141E141F",
 "1416142014171416141F14201417142114181417142014211421131213131419142113131418142114191419131312FE1319141A1305141A1319131B1422141A",
 "131B141B141A1422141B1423141C141B14221423141C1424141D141C142314241424131D130714241307141D1323141E1310141E13231325141E1325141F141F",
 "13251327141F1327142014201327132914201329142114211329131213301422131B14221330133214221332142314231332133414231334142414241334131D"
].join(""));}
const neckRadius=[
 [13.2,13.2,12.979,12.379,11.638,10.823,10.012,9.318,8.862,8.568,8.375,8.24,8.151,8.091,8.051,8.031,8.032,8.044,8.074,8.108,8.151,8.184,8.195,8.174,8.085,7.921,7.672,7.457,7.347,7.352,7.495,7.669,7.804,7.847,7.782,7.645,7.494],
 [13.028,12.882,12.527,11.967,11.28,10.534,9.789,9.195,8.813,8.549,8.379,8.246,8.16,8.095,8.048,8.019,8.006,8.008,8.019,8.042,8.063,8.075,8.064,8.033,7.921,7.756,7.544,7.36,7.28,7.307,7.435,7.592,7.723,7.772,7.726,7.616,7.491],
 [12.53,12.391,12.058,11.542,10.907,10.237,9.565,9.082,8.756,8.531,8.372,8.251,8.157,8.09,8.033,7.998,7.974,7.961,7.959,7.964,7.967,7.955,7.93,7.88,7.763,7.602,7.424,7.279,7.226,7.261,7.394,7.536,7.649,7.7,7.673,7.588,7.483],
 [12.025,11.893,11.578,11.107,10.524,9.896,9.348,8.965,8.696,8.503,8.364,8.241,8.151,8.071,8.008,7.958,7.924,7.9,7.886,7.875,7.86,7.831,7.793,7.718,7.612,7.464,7.318,7.207,7.187,7.236,7.357,7.487,7.598,7.648,7.634,7.569,7.485],
 [11.509,11.384,11.088,10.646,10.115,9.579,9.159,8.854,8.637,8.47,8.342,8.227,8.128,8.048,7.971,7.913,7.864,7.827,7.797,7.771,7.742,7.704,7.654,7.566,7.472,7.339,7.23,7.154,7.156,7.217,7.343,7.454,7.546,7.601,7.601,7.555,7.488],
 [10.979,10.862,10.583,10.172,9.718,9.301,8.982,8.755,8.57,8.434,8.312,8.201,8.101,8.012,7.93,7.858,7.799,7.748,7.704,7.664,7.621,7.573,7.508,7.424,7.336,7.236,7.157,7.112,7.145,7.211,7.327,7.436,7.523,7.573,7.578,7.546,7.495],
 [10.434,10.328,10.069,9.733,9.373,9.051,8.812,8.646,8.504,8.381,8.272,8.162,8.062,7.971,7.878,7.799,7.727,7.664,7.608,7.554,7.503,7.449,7.37,7.302,7.221,7.148,7.105,7.087,7.134,7.218,7.327,7.423,7.5,7.554,7.569,7.548,7.508],
 [9.896,9.817,9.617,9.344,9.061,8.837,8.671,8.537,8.426,8.327,8.214,8.113,8.004,7.911,7.817,7.731,7.652,7.578,7.509,7.449,7.388,7.323,7.253,7.19,7.131,7.082,7.062,7.075,7.14,7.228,7.331,7.422,7.494,7.542,7.558,7.546,7.517],
 [9.443,9.374,9.229,9.013,8.803,8.638,8.528,8.435,8.343,8.259,8.154,8.049,7.941,7.838,7.742,7.649,7.564,7.486,7.414,7.344,7.282,7.211,7.15,7.103,7.057,7.032,7.042,7.072,7.15,7.242,7.34,7.42,7.491,7.541,7.561,7.556,7.533],
 [9.069,9.02,8.889,8.737,8.567,8.465,8.389,8.325,8.257,8.182,8.079,7.981,7.864,7.762,7.661,7.563,7.473,7.39,7.315,7.25,7.178,7.12,7.069,7.029,7.01,7.001,7.029,7.082,7.165,7.256,7.354,7.428,7.494,7.538,7.562,7.563,7.547],
 [8.748,8.713,8.621,8.482,8.375,8.302,8.259,8.214,8.16,8.094,7.991,7.9,7.785,7.675,7.574,7.475,7.381,7.297,7.222,7.154,7.096,7.041,7.006,6.981,6.97,6.988,7.031,7.093,7.186,7.273,7.363,7.436,7.5,7.545,7.57,7.574,7.562],
 [8.486,8.455,8.376,8.274,8.193,8.154,8.13,8.103,8.062,7.99,7.898,7.798,7.691,7.584,7.482,7.384,7.291,7.207,7.135,7.074,7.023,6.987,6.958,6.947,6.956,6.981,7.042,7.113,7.202,7.292,7.375,7.447,7.505,7.55,7.578,7.585,7.577],
 [8.261,8.24,8.18,8.089,8.035,8.014,8.003,7.987,7.955,7.886,7.795,7.696,7.591,7.484,7.384,7.29,7.202,7.123,7.058,7.007,6.969,6.941,6.931,6.93,6.949,6.99,7.059,7.136,7.219,7.31,7.388,7.457,7.514,7.558,7.585,7.595,7.591],
 [8.071,8.051,7.994,7.933,7.896,7.879,7.882,7.871,7.843,7.771,7.692,7.589,7.492,7.384,7.287,7.197,7.116,7.048,6.994,6.954,6.928,6.915,6.91,6.928,6.955,7.003,7.075,7.157,7.236,7.321,7.399,7.465,7.521,7.565,7.594,7.606,7.604],
 [7.902,7.888,7.849,7.794,7.76,7.76,7.761,7.755,7.725,7.656,7.581,7.483,7.388,7.29,7.195,7.111,7.039,6.982,6.94,6.914,6.9,6.899,6.908,6.93,6.969,7.021,7.092,7.174,7.251,7.334,7.411,7.473,7.528,7.572,7.601,7.615,7.615],
 [7.77,7.756,7.718,7.666,7.649,7.646,7.644,7.641,7.606,7.544,7.471,7.378,7.287,7.198,7.111,7.035,6.974,6.928,6.899,6.884,6.885,6.893,6.911,6.941,6.983,7.04,7.107,7.188,7.267,7.343,7.419,7.481,7.535,7.578,7.608,7.623,7.625],
 [7.646,7.631,7.597,7.566,7.547,7.534,7.54,7.531,7.494,7.435,7.365,7.28,7.195,7.112,7.035,6.969,6.919,6.885,6.867,6.864,6.875,6.896,6.919,6.953,6.994,7.056,7.122,7.197,7.277,7.355,7.427,7.488,7.542,7.586,7.615,7.63,7.634],
 [7.539,7.528,7.505,7.474,7.449,7.443,7.439,7.425,7.39,7.337,7.267,7.191,7.113,7.037,6.969,6.914,6.876,6.854,6.845,6.851,6.868,6.898,6.928,6.961,7.006,7.062,7.132,7.208,7.283,7.363,7.435,7.496,7.55,7.593,7.622,7.644,7.65],
 [7.451,7.441,7.417,7.385,7.367,7.361,7.344,7.333,7.291,7.246,7.181,7.11,7.041,6.973,6.912,6.87,6.842,6.831,6.831,6.841,6.865,6.894,6.933,6.969,7.009,7.067,7.133,7.21,7.29,7.368,7.439,7.503,7.561,7.602,7.639,7.661,7.669],
 [7.368,7.358,7.335,7.311,7.298,7.28,7.266,7.248,7.209,7.16,7.102,7.038,6.974,6.916,6.866,6.832,6.816,6.811,6.82,6.835,6.857,6.891,6.926,6.97,7.011,7.063,7.131,7.21,7.284,7.369,7.444,7.508,7.564,7.614,7.655,7.68,7.69],
 [7.289,7.281,7.267,7.248,7.231,7.207,7.194,7.163,7.13,7.084,7.026,6.97,6.914,6.863,6.825,6.801,6.789,6.793,6.804,6.827,6.851,6.881,6.921,6.96,7.007,7.058,7.119,7.199,7.278,7.358,7.438,7.512,7.57,7.624,7.663,7.687,7.697],
 [7.224,7.216,7.202,7.184,7.162,7.143,7.122,7.092,7.052,7.009,6.958,6.905,6.857,6.816,6.785,6.772,6.766,6.77,6.789,6.811,6.842,6.872,6.907,6.95,6.993,7.045,7.106,7.179,7.259,7.347,7.425,7.495,7.564,7.626,7.672,7.695,7.706],
 [7.158,7.15,7.137,7.119,7.097,7.077,7.045,7.018,6.979,6.936,6.889,6.845,6.802,6.767,6.747,6.738,6.74,6.748,6.765,6.794,6.823,6.86,6.894,6.932,6.976,7.025,7.081,7.156,7.231,7.315,7.402,7.478,7.547,7.605,7.649,7.684,7.699]
];
// Symmetric pack surface, baked from the captain with Blender.
function packSkin(){return reflectSkin([
 "00001A1FE831015E1A43E7AE00001A4AE6C0013D1A1FE91000001A07E994000019FCEB0301211A0FEA66000019FBEC8C011F1A0AEBD800001A03EE7301271A0C",
 "ED8200001A2BF16801571A24EFE600001AFAF5AC024C1B0BF4CF00001B62E30502251B51E2DA016A1C17E0FC00001C4DE0FC00001AB2E535018A1AEDE49F0168",
 "1A8EE63500001E5ADDF404091C62DEF400001CE6FBD902DC1E47FECE00001D671618039A1C5B142E03B21C1E18AF00002155234B05801CCE1DB8027C2072DAA2",
 "00001FBB076C03B0205B060F04711F4F0DB9060A209D21FB00002691D83D0591245324A503B324F6D833036F28B0272903AF2DE7D5EC0000282B279A00002FCB",
 "27BC050D2EF426E3000032EDD30203003802D189042235C424B20000366C250D00003AAD1EFE061F3A41201400003DE9D0A500003C9A02ED04823B5E08930000",
 "3C031227060E3ADC12A605E03BDB199F04294048D15000003D7BF9CE02603D39F9DE00003F9BF35602F54113F12F000047E0EC4B04AB4636EC75000048FCD178",
 "06A14785D37404444BC7E6A905064E40D6A90000510AD89803BF5097DC3A04A74F0EE0C200004FE8E1B8021B1A3AEA0F022C1A36EB4F02301A35ECCF02391A3B",
 "EE9D02451A5CF0A302C61BB0E12303781B67E1E5037C1BBFE0A6036B1B20E342030B1AF3E46902C91ABDE5DB02B41A89E75702B51A65E90703241A75EABE0334",
 "1A81EC44032F1A84EDE103201A97F02E093D3704228706493B46FEF104C03CEEF65E04C01B55E1B404221BADE09204571B1AE2CD04811ACBE41A04121AA4E588",
 "03E81A88E6E903F11A7AE85F04561A81EA2004471ABBEBCF043F1ADFED54041C1AE5EEF0048E1B47F1A505C01D41F76F04511B781395045B1BFF12AE03F21B97",
 "15A5043F1B2D14D803EE1BA016E504501AF3163904431B61184804611AEB176504611BDFDFF1051A1CA4109C06A120F4DAEC07851D5D0E0506BD227B06DA08CD",
 "294F25B709633175251A067C36F6D38808BA4A8BD7DD073D4BEAE32707EF4D49DD1807DA0000141B0651023DE64706D104B3E43306A904C014D1073103EF11ED",
 "059A1519175005E41421169405B314DC162105C41485187405EE13CF17660573169E149205C915B513EC05AC1684135F056A161B163405BB1541150905611662",
 "1790058D161018B305B91560194C056417CD134A05C816F3128B05B817C61216052617E414AA0523178F15D505291778173B054F1772189105CD16651A220585",
 "1750199505561966E7A305C91899E73F059C1927E69D057518F0121005EC1844114F05E3196710DB05191929132604F518F6144304E018D5159B04E318CC1703",
 "050B18D4187D056A18C61A0505BA17D81A8805121A44E53A05D31A08E45704FB19FEE67A05BE1975E59004B91A25E7B505DC18A5E898052019DEE906056E1A24",
 "EA6D060B194CEA3E06141A0BEB23055A1A52117605D31AC21065050E19FB128404B71A4A13B6049F1A091543049F19FB16AF04AF1A41183D04FF1A4319D405EF",
 "18F11B70059B1A8E1BA805EE1B65E17804F51BAFE07B05E41ACCE2E405861AB0EB9E05401B08ECDF05931B73EEBF062C1C3AF1AE071F1C7DEFC005561B8A10CF",
 "05BF1BAF101604D51B39123604861B3D195404C91B821ACE06551B0F1D2C06551BC71DC808091E02F32005911C30101905E61C100FB9062A1C7C0F5805EA2048",
 "002E0654274FD8CC076D2E50D82E06F63FD9F01F099F0000E6F206EA02ADE7FD066E035F1841070406A9E78B082A07A3E4D008BF0534134106D606E817AF07B9",
 "078E159C071A0DE2E6B206D10CDA185707B30EA61C6F07F910A61495078010E7E92506C2122AE6B60706124AE58206DB11F8E7F3072212BBE8F3076E12A4E969",
 "06C6131C1428074A126813B40702133F132606AC12A2152E065A12E816450650123017E1066D11E719B606C911561B13074C11B01C3506A71480E6350706144E",
 "E50906991427E7A506DF1401E8CB075713C0E98E06A3146312C6071113C1125006F6149111B7062914AA1403062613EF1568060B146B19C5069213ED1B180720",
 "136E1C1F06D115CFE538077114E6E45F07871612E42F0669162FE65F065C15F0E78606B215BEE908072F14F1E9AE06B115A21177072B150510F5072715C41081",
 "061815CF12C1067915F91B63070915261C3006C11740E4F007821775E3F806671705E5ED061C1773E73406461743E8BD07831609EA7A06CF1733EA120775173F",
 "EAFD06E116B81075078216320FDB077417450F810634170D1181063617961B6A0715164E1C7406E517531C6D07BF16CA1D22069118B7E48A078718AAE3910622",
 "1842E60406541836E9C906F21856EAF1068F1836104F076A18C90F16069E18AB1C7807B018361D7006CC19AEE393078E1965E33907841A1EE2CE06931A47EBED",
 "06C8197BEB7707A319DDEC75068019DF0FCC07301A610EE3064319DB1C74070D19C01D75078F1B72E1AC06731BE5E06406C21AFFED1607541BDBEE5208221B8D",
 "EDD406641B780F6807301B750E9F066C1BEE1E07071C1AFE1E1C06B41BD81E4409521DF3DFA809791D03EEA607111C550E8907B01BCF0E2B07E01C700DF208BC",
 "2120FA9B095D1D7B20F907D62262012D092A201E0CBC098E226A237D09B23691D6E5084338AE073708D937EB0EF6075D3B14F811087A3F26D41607FF46DFE8C9",
 "098F0000E31E09C80000132C09FD00001662091804F1E208076B021F10C8085103C0E9A508680460113E09F4070AE3DE09BF0804EAB90931071614A1081307E7",
 "1ACE090D0BF0E4CC08760D54E9C708EF0A4715590800120012DB085B11DF126F07BB10C4E4CA08E61115E3F707EB12E8E9F5088E1156EA31082112C711AF0895",
 "1248119508C312C610DF078812AC12C907E112671CE50906118B1D8707B01346E46108971465E3A507E2148CEA5A08E7137BEAC5085013C61082090C1373100B",
 "08E214750F87078513F6115F07CC147F1CED08E1139E1D7B0866164AE38008D11564EB3307CF150E102B088916050F11079C15C81CE708BB15921D7C08731792",
 "E34907F017C6EBB5083F16A4EB6B08F3170FEC0D083B178B0EB308DF171B1DC8088118EBE2F2079118CFEBE008C31885EC760843187E0E6908E117D30E3308F8",
 "18B10E00090318601E4E07FB19401E1708F91A56E25808FD19F1ED15080F198D0E5B08E819EA0DD607AB19FA1E2E089F19F41EC908F31BC5E18C081C1AC4ED39",
 "09221B31EDB007E61AD20E3908AC1B5B0DBB079F1B6C1ED808471C081FBD08AC1C5C0D98098D2634DBEB091E257509030A992F65DB930A8C4485D7430A954756",
 "E3040C330000E1620C410000E4840C64008CE7E00AAF03751ABA0B610379EA110AF601DEDF1C0B0704E5E1DE0A65096AE45C0AC40D90E4490BB50AC41B5A0B1B",
 "10481D7F092111A211D20AF8108013120A6F11A811020A43128CE36D09F41167EAA6099B129410600AD612B30FDD09F013A80F700A0812911DB70996144EE331",
 "0A7A14CCE3070A531443EB410A1015010EB70A2C145C1DB30950156CE32609E8160FE2F909EF1605EBEE08F91642EBB609AF15F40E650ABD15EB0E320A1F1684",
 "0E190A6F16391DE50926168FE31A09B51762E2EC0A17176FEC73093016DC0E5009E1178F0DEE09DC175F1E300A6A181F1E7409FA18D4E2AC0A4F18F2ECF909FF",
 "18C60DA90A0419051ED00A5F19F8E26D0A0F1A61ED7409FF1A0B0D790A5D1A121F5C0A151B71E1E809F01B6BEDCD09DB1B4F0D5C09401B081F9D09871BF02029",
 "097B1C560D5C0A662141F3D109A52556020A0B8F36A7DA0F0A6732FD091209FA3710FE6D0B10394916590C0B000014710D41015517D40A9004AC11F70BD407A4",
 "E4740B2E067B14770B2906521AF20B230BFF156E0BB90E6AEA390D7611FF12610BE511FB10D20BD31125E3F10B9C128EEAA80C0613250FA10B8B147C0ED40B58",
 "12F71D730BD013B2E3890BC314BAEB450B9115DD0E350BA514F21D730B93154DE3260ACD163AE2F30B181578EBC30B5916A1EC1C0BE3169D0E070B2116DA0DEB",
 "0BA7161C1DA90B021795E2D70B4317E3EC940AE617D30DB60AC417501E330BDB172C1DDA0B4618F7E2B40BE71919ECD70B5118CA0D880B5817F41E510B8D191B",
 "1EB60B961A80E27C0B0719E6ED490ACC1B1CEDA70B351A050D620BCA1AA91F7B0B881C39E1D10AF41B1B0D4B0A861B6F200C0A351C8B0D3D0AF624BEFA3C0BFB",
 "24430D180D4128E9DD7B0B9128D0FE780B0E2AFA07B80C022F490D3B0DC62EA8DF210C54342BDD310BC033F3F6AD0DAB325112690B35392C1D9C0B703CF0D81F",
 "0A0A39C2F3B90CEF3F83DC2E0B784707DC940CFA043AE1C10DD603D4E7AE0D11060518E20D0F0482138D0CE80800E9850CBE079E16550D310EBCE5B60D3B0C35",
 "E8510CF60B4917DE0D08104015BB0CBE1216E44B0C02114BEA4F0C8D121CEA1F0CA914A60F0A0D7A13A810240C98120D1C830D4D12F91BA70CE313BAE41D0CAB",
 "1432EA9B0C8413BD1CD60D30145B1C370BEC1682E3230CAA1546E3BF0BEA15CAEBB00CAE15A3EB310C3717340DEA0CB314FD1CE10C92162A1D2E0C2D17ECE317",
 "0CF816F4E3BD0C691681EBC40C7D17B1EC230BEA17B90DC30CED17591D490C6C1958E3090D27187DE3AF0D05190AEC430D8018FB0E1B0C2418451E2B0CC21810",
 "1DAF0CB51A86E2EE0D6B1A1EE39E0BCE1A6AED440CD51A8BECCD0D04191B1DFA0CD91A531EC10D521B8AE30E0CA31BACE2860BE21C00ED990CDE1C4EED310BDA",
 "1C2720380CE11BBB1F860DF01E42E20C0C621F41EE3D0D841E4B20760C6A26ACF5450D5924E223240C1F2EE7FD970DC12ADA0F0D0CB93985DBEB0E9D34491A9B",
 "0B773F25EA550D233FFFE2580DCF044315C50D6A0807E6BB0D9010AC19C00D711293E4F40DC6121EE5D20E251322E7180D7B10FFE8D60E0E1316116A0DEC11BE",
 "171F0E5312D617C90E2812E418F50E00131119E80DAF12B91AAE0D6B146BE4880DF91429E5920DF41405E8E30E6014BAE8310D581399E9C50E5115170FDC0E56",
 "13EF10F20E59139D193E0E65144D19CF0DD814501B0E0E5F151F1A700DB815EAE4AA0E5415ACE5B30E6D14EAE6750E3D1556E90C0DAA157AEA250E5D1668E981",
 "0E5716571B260D6A158B1C360DD417A4E4780E6116F7E5740E08171AEA800E851771E9E10D4216CCEB420D9016EF1C7F0E3817C81C0E0DFF1920E4690E7C1869",
 "E5490E5A1816EA8D0DB51840EB680E6C1937EAE20D9F18421D050E6118D01C670E5B1AA9E4900E9A19ABE5380DC519E7EBE10E811AF8EB540E09198B1D3F0DAB",
 "1A3F1E100E5C1AF61DB20DFC1BBDE3A80DA11BE6EC840E6A1D82EC0B0DB31B961EC80E541C491E8B0D1D22F2DE720FBF22CF10420D822D8AF1F10E5E2BAC22E2",
 "0D7E336220A90E2638BCE72B0DA83661E1110DDA04A6E4B90EAD13A2123C0E7C12E214330E6412D016180E891534E7680EF1154410DD0F3314B212460F5614A6",
 "138E0F26146D15660EEC145F17150EA51434189E0EA11655E6A30EB51661E7C10E9115DAE8730F5716AA109B0F9715A7123A0FD415CC13830FC615E314F30F86",
 "15F416BA0F2215BD18590EBB157A19AC0ECF17E1E6660EE71786E7A00EC21735E8D50F8A17A510630FEB16E311C90FF9167312E40FD716A1160A0FE1176E1707",
 "0F8D1743185A0F17170319C10EF61964E6410F251907E78E0F0A18B3E8CE0EBC1869E9DC0FB218A410450FE018C618840F8718B419B70FC31920194A0EE31871",
 "1B410F181B3FE5F00F5D1AE0E78F0F491A83E8F50EF019F5EA110FF61A1510660FD61A1419C00F6E1A7E1B420FCD1B571AC20EC71A121C800EED1CE7E4B40F5D",
 "1D83E6130F911DBFE7B90F6E1CFEE9480F111C8BEA8C10511CF010E50FD41CED1BCB0F221CA51D5B0EF22293EBE20FC621C2E60D1029278AE19610192D6A1D6D",
 "102A2ECA18980DD635E8EE99101216BF140410221816119A103D179D130E104B17D5146F10161766158D105519841194107F191512D1108618F51434106518EC",
 "159F102918D6170C10AB1BB8122D10B61AB312DD10C31A77140810A81A941597106A1AA4173B10231A7618A7110B202A151610E51C78136010ED1C37140110DE",
 "1C55153310A51D49178E10531CDB195710101C811A81107422071CB710D328731970107729D514590F8A2EA9E24310482DD4E7F3"
].join(""),[
 "0002000100000003000000010004000000030004000600050003000600040005000800070006000800050007000A00090008000A00070009000C000B000A000C",
 "0009000B000E000D000C000E000B00110010000F0011000F0012000F0014001300100014000F0013001500020014001500130002001500010012001600110011",
 "00160017000D000E0018000E001900180022001B001A001B001C001A001A001E001D001C001E001A0016001F0017001800190020001900210020002200200021",
 "00200022001A001E0023001D0024001F0016001D00230025001F00240026001D0025002700280026002400270029001D0027002A0029002B002A0027002C0028",
 "0024002C002D0028002B002E002A002A002E002F0030002E00310030002F002E0032002D002C0034003A00330034003300350036003400350037003600350037",
 "0035003000310037003000320038002D003A00390033003A003C003B003B0039003A003C003E003D003D003B003C003F00380032003F00400038003D003E0041",
 "0040003F00420046003D00410041004500460042003F00430044004200430044004300460045004400460047000600030048000800060048000600470049000A",
 "0008004900080048004A000C000A004A000A0049004B000E000C004B000C004A004E004D004C00100011004C004D0010004C004F0010004D001000500014004F",
 "00500010001400510015005000510014001500520001005100520015000100530003000100520053000300530047004700530054004700540048004800540055",
 "00480055004900490055005600490056004A004A00560057004A0057004B004B0057000E004C0017004E0017004C00110059003A0034003A005A003C005C005B",
 "004D005C004D004E004D005D004F005B005D004D004F005E0050005D005E004F0050005F0051005E005F0050005100600052005F006000510052006100530060",
 "0061005200530062005400610062005300540063005500620063005400550064005600630064005500560065005700640065005600570066000E006500660057",
 "00690068001B006B006A001B006B001B0068006D006C006A006D006A006B006F006E006C006F006C006D004E0017005C005C00170070001B00710069001B006A",
 "006C001B006C001C001C006C006E00720017001F00220071001B00220073007100260072001F001900CA002100CA00740021007400220021002700250075002D",
 "00770028002B0076002E0059005A003A00380077002D007800400042007900450041007A004200440045007A00440079007A0045007B007E007F008200810080",
 "008400830080008400800081008700860085008900880085008900850086008800890082008000880082008A00880080008B00800083008A0080008B0083008C",
 "008B008F008E008D008D008E00870085008D00870090008D008500910085008800900085009100920088008A0091008800920093008A008B0092008A0093008B",
 "008C00940095008B00940093008B0095009800970096009B009A00990099009A008F008D0099008F009C0099008D009D008D0090009C008D009D009E00900091",
 "009D0090009E009F00910092009E0091009F00A000920093009F009200A000A10093009500A0009300A10095009400A2009500A200A100A600A500A300A600A3",
 "00A400A500A60098009600A5009800A700A500960096009700A800A9009600A800A7009600A900AB00AA00A900AB00A900A800AC00AA00AB009B009900AD009B",
 "00AD00AE00AF0099009C00AD009900AF00B0009C009D00AF009C00B000B1009D009E00B0009D00B100B2009E009F00B1009E00B200B3009F00A000B2009F00B3",
 "00B400A000A100B300A000B400A100A200B500B600A100B500B400A100B600B800B7005B00B8005B005C005B00B9005D00B700B9005B00A3005E00A4005E00B9",
 "00A4005E005D00B9005E00A3005F005F00A300A5005F00A50060006000A500A7006000A70061006100A700A9006100A90062006200A900AA00AC00BA00AA00BA",
 "006200AA00BA00630062006300BB006400BA00BB0063006400BC006500BB00BC006400BC00BE00BD006600BC00BD006500BC00660067000E00660067006600BD",
 "00AE00AD00BF00AE00BF00C000C100AD00AF00BF00AD00C1006900C1006800C100B0006800C100AF00B0006800B0006B006B00B000B1006B00B1006D006D00B1",
 "00B2006D00B2006F006F00B200B3006F00B3006E00B300C2006E00B300B400C200C300B400B600C200B400C3001E00B600C400C300B6001E00C5001E00C4005C",
 "007000B800B80070001700BE00C600BD00BD00C6006700C900C800C700C700C800C000C700C000BF007100C700BF007100BF00C1007100C1006900C2001C006E",
 "001C00C200C3001C00C3001E00670019000E00C900C70071007300C9007100CA00190067002800CB002600CC00CB00280075002B0027007700CC0028002E0058",
 "00310034013B0059013C013B00340036013C003400CD003C005A013E00380040003C00CD003E007A0078004200CE007C0140007D0140007C007C00CE00CF007E",
 "007B00D000D1007D007C007D00D2014300D2007D00D1007C00CF00D100D3007F007E00D3007E00D500D400D5007E00D4007E00D000D200D100D600D500D400D7",
 "00D600DB00DC00DD00D600DA00DB00D600DD00DD00DA00DE00DA00DF00DE00E200E100E000E000E100D900E300E000D900E300D900E400E500D900D700E400D9",
 "00E500E500D700E600E700D700D800E600D700E700D800E800E700DC00DB00E900DC00E900EA00EB00DB00DD00E900DB00EB00EC00DD00DE00EB00DD00EC00DE",
 "00DF00ED00DE00ED00EC00F000EF00EE00EE00EF00E200E000EE00E200F100EE00E000F200E000E300F100E000F2008200F2008100F200E4008100F200E300E4",
 "008100E40084008400E400E5008400E5008300E500F3008300E500E600F300F400E600E700F300E600F400E700E800F500E700F500F400F800F700F600F600F7",
 "00EA00E900F600EA00F900F600E900FA00E900EB00F900E900FA00FB00EB00EC00FA00EB00FB00EC00ED00FC00EC00FC00FB00FF00FE00FD00FD00FE00F000EE",
 "00FD00F0010000FD00EE008701000086010000F10086010000EE00F1008600F10089008900F100F2008900F200820094008C00F300F3008C0083010100F300F4",
 "009400F3010100F400F5010200F40102010100F800F6010300F801030104010500F600F9010300F60105010600F900FA010500F90106010700FA00FB010600FA",
 "010700FB00FC0108010900FB0108010700FB0109010A01090108010D010C010B010B010C00FF00FD010B00FF010E010B00FD008F010E008E010E0100008E010E",
 "00FD0100008E0100008700940101010F010101020110011101010110010F01010111011201110110010401030113010401130114011501030105011301030115",
 "009801150097011501060097011501050106010600A800970106010700A801160107010900A8010701160109010A0117010901170116010D010B0118010D0118",
 "0119009B0118009A0118010E009A0118010B010E009A010E008F00B500A2010F010F00A20094011A010F011100B5010F011A01110112011B0111011B011A011E",
 "011D011C011C011D0114011C0114011300A4011C011300A4011300A600A60113011500A60115009800AB00A801160120011F00AC012000AC00AB0117012000AB",
 "0116011700AB0121011F012001190118012201190122012300AE0122009B009B0122011800B5012400B600B5011A0124011A011B0125011A0125012401270126",
 "00B7012700B700B8011C00B9011E00B90126011E00B900B7012600B9011C00A4011F00BA00AC01210128011F012800BA011F012800BB00BA0128012A012900BC",
 "0128012900BB012800BC012900BE00BC01230122012B0123012B012C00C0012B00AE00AE012B0122012400C400B6012E012D00C5012E00C500C40125012E00C4",
 "0124012500C4012F012D012E00B800170127012700170130012A013101290129013100BE013100C600BE01340133013201320133012C0132012C012B00C90132",
 "012B00C800C9012B00C8012B00C0012D001E00C5012D012F001E00170072013001340132007300C900730132001E01360023002600CB00720138002200740137",
 "007400CA0025002301390077013A00CC00760058002E005901C5013D01C50059013B013D005A00590038013E007700CD013F003E013F0041003E00790041013F",
 "0141007B0144007B014200D0007D01430140007F0144007B00CF00CE0145007F0146014400CF014500D100D30146007F0147014300D200D101450148014900D3",
 "00D500D0014A00D400D2014B014700D6014B00D2014C00D600D1014C00D10148014900D5014D00D7014D00D500D700D4014A00D7014A00D8014C00DA00D600D9",
 "014D00D7014F00D9014E014B0150015100DC015000D600D60150014B015200DF00DA00DA014C015300DA0153015201560155015401540155014F014E0154014F",
 "01570154014E00E2015700E1015700D900E10157014E00D9015800E800D800D80159015801510150015A0151015A015B00EA015A00DC00DC015A0150015C00ED",
 "0152015200ED00DF01520153015D0152015D015C0160015F015E015E015F01560154015E01560161015E015400F0016100EF0161015700EF01610154015700EF",
 "015700E2016200F50158015800F500E8015801590163015801630162015B015A00F700F8015B00F70164015B00F800F7015A00EA010800FC015C015C00FC00ED",
 "015C015D0165015C016501080160015E016601600166016700FF016600FE0166016100FE0166015E016100FE016100F00168010201620162010200F501620163",
 "01690162016901680104016400F80104016A0164016C016B010A016C010A01080165016C0108016D016B016C01670166010C010D0167010C016E0167010D010C",
 "016600FF016801100102011201100168016901120168016F01120169016A01140170016A0104011401710117016B016B0117010A016B016D0172016B01720171",
 "0175017401730174016E0173016E01190173016E010D01190177011B0176011B016F0176011B0112016F011E0170011D01780170011E011D0170011401710120",
 "011701210120017101720121017101790121017201750173017A0175017A017B0123017A01190119017A0173017C0125017701770125011B01770176017D0177",
 "017D017C0130017E0126013001260127011E0126017801780126017E0179017F01210121017F0128012A0128017F012A017F0180017B017A0181017B01810182",
 "012C0181012301230181017A017C012E01250183001E012F0183012F012E017D0183012E017C017D012E0184001E018301800131012A01820181013301340182",
 "013301850182013401330181012C0136001E0184006700C60135013500CA006700730185013401300072018600CB0186007200CA013501370138007300220187",
 "0138007400CB00CC0186002501390075018600CC0188013A018800CC003601C6013C003701C60036013E013A007700CD005A013D00400189013E007801890040",
 "007A020200780079018A007A018A0079013F018B018C0140018C00CE014001410142007B018D018F00CE00D00142018E014301900140018F014500CE01C90144",
 "0146014A00D0018E014301470191014B019201470192014B019300D8014A0194019500D8019401CD014D00D901CD00D9019701980197019600D9014F01960197",
 "00D9019601510193014B015101990193019A0153014C019D019C019B019B019C0198019B019801960156019B019601550156019601550196014F0195015900D8",
 "019E0159019501A00199019F0199015B019F01990151015B019A015D015301A1015D019A019D019B015F0160019D015F01A2019D0160015F019B0156019E0163",
 "015901A30163019E01A0019F01A401A001A401A5016401A4015B015B01A4019F01A7016501A6016501A101A60165015D01A101AA01A901A801A901A201A801A2",
 "016701A801A20160016701A30169016301AB016901A301A501A401AC01A501AC01AD016A01AC0164016401AC01A401A7016C0165016D016C01A701A6016D01A7",
 "01AE016D01A601AA01A801AF01AA01AF01B0016E01AF0167016701AF01A80176016F01B1016F01AB01B1016F016901AB01B2017601B101AD01AC016A017001AD",
 "016A01B301AD017001AE0172016D01B4017201AE01B001AF0174017501B0017401B501B00175017401AF016E01B6017601B2017801B30170017801B701B30179",
 "01B401B80179017201B4017B01B50175017B01B901B501B6017D017601BA017D01B601BB0178017E01BB01B701780180017F017901B80180017901BC018001B8",
 "018201B9017B018201BD01B901BA01BE017D017D01BE01830184018301BE018401BE01BF017E013001BB018001BC0131018501BD0182018501C001BD01BF0136",
 "0184013101C100C6007301C0018500C601C10135013601390023013501C20137013701C200740187007401C20076002B0075013A01C3018801C5013B01C401C4",
 "013B013C0200013D01C501FE00370031020000CD013D01FF013A013E0240013F00CD01FF013E0189018A013F0240018900780202007A018A0202018C018D00CE",
 "014101C7014201C701C80142018E014201C80190018B01400141014401C901CC014A018E01900143019101CA01910147018F0148014500D301C9014601CB01C9",
 "00D30147019201CA014901CB00D3014D01CB0149014D01CD01CB0194014A01CC014801CE014C01D001CF019701D001970198019901D1019301CE019A014C01D2",
 "019A01CE01D401D3019C01D4019C019D0198019C01D001D0019C01D301D5019E019501D6019901A001D601D1019901D201A1019A01D701A101D201A201D4019D",
 "01A201D801D401D501A3019E01D901A301D501DB01DA01A001A501DB01A001A001DA01D601D701DC01A101A101DC01A601A601DC01DD01DF01DE01A901DF01A9",
 "01AA01A201A901D801D801A901DE01D901AB01A301E001AB01D901AD01DB01A501AD01E101DB01DD01AE01A601E201AE01DD01B001DF01AA01B001E301DF01B1",
 "01AB01E401AB01E501E401AB01E001E501E401B201B101B301E101AD01B301E601E101E201B401AE01E701B401E201B501E301B001B501E801E301E501E901E4",
 "01B201E401E901EA01B201E901B601B201EA01B701E601B301B701EB01E601E701EC01B401B401EC01B801B801EC01ED01B901E801B501B901EE01E801EA01BA",
 "01B601EF01BA01EA01BB01EB01B701BB01F001EB01ED01BC01B8013101BC01ED01BD01EE01B901BD01F101EE01EF01F201BA01BA01F201BE01BF01BE01F201BF",
 "01F2013601BB013001F001C001F101BD01C001F301F1007301F301C00073013801F301C101F4013501F401C201350138018701F501C201F401F701F8018701C2",
 "018801F6018601C201F701F801F5018701F801F7023C01F801FA018801FB023C01C401F801F801C401F90075027F007601FC01C5023C023C01C501C4018801C3",
 "01FB01FC020001C501C401FD01F9028001FE005802800058007601FD01C4013C01FD013C01C601FE00310058013A01FF01C301C6003701FE024000CD02000189",
 "020101FF020101890202018C018B020301900203018B0204018F018D01C7014101C901C701C902060205018E01C80203019001910207018F0204020501CC018E",
 "02070148018F01CB01CD02080192019301CA01CC0205019401940205020B0193020901CA020701CE0148020801CD020B0207020A01CE0194020B0244020C020B",
 "01CD024401950194020C01CD0197019701CF020C01D10209019301D1020D0209020E01CE020F020E01D201CE01D4021001D30210021101D301D3021101D00211",
 "01CF01D0019502440212021202440213021201D5019501D6020D01D101D60214020D01D2020E020F021501D2020F01D701D2021501D40228021001D8022801D4",
 "021002280211021202130216021602130217021601D901D5021601D5021201DB021801DA0218021901DA021901D601DA0219021401D601DC01D7021A01D7021B",
 "021A01D70215021B021A01DD01DC01DF021C01DE021C022801DE022801D801DE0217021D021601D90216021D021E01D9021D01E001D9021E01E1021F021801E1",
 "021801DB02190218022002200218021F021B0221021A01DD021A0221022201DD022101E201DD022202230228021C01DF0223021C01E3022301DF021E01E501E0",
 "022401E5021E01E60225021F01E6021F01E10220021F02260226021F0225022201E701E2022701E7022201E8022301E301E80228022301E901E5022901E5022A",
 "022901E50224022A022901EA01E901EB022B022501EB022501E602260225022C022C0225022B01EC01E7022D01E7022E022D01E70227022E022D01ED01EC01EE",
 "022801E8022A022F022901EA0229022F023001EA022F01EF01EA023002320231022B01EB0232022B01F0023201EB022B0231022C022D022E02330233022E0234",
 "0233013101ED023301ED022D01F1022801EE01F201EF023501EF0236023501EF023002360235013601F2023701F001300237023201F002340238023301310233",
 "023801F3022801F10236023902350136023502390138022801F3023801C10131013801F5022802390139013601C1023A01F401F701F4023A023B007501390188",
 "01FA01F6023A023C01F701F501F8023D027F0075023B01F801F9023D027E01FC023C01C3023E01FB027E02C101FC02C1020001FC023F01FE028001FD01C6023F",
 "023F01C601FE01C301FF023E0281024002C102C10240020001FF0201023E0241024002810202024102010241018A024002410202018A024201C801C7018D018C",
 "02040242020501C8018C0283020402830243020401CA0203019101CB02420206028301CA0243024302070204020601C901CB024201CB02080242020802050243",
 "020A020702050208020B0209024301CA02430209020A0244020B020C020D0245020902090245024602090246024702090248020A0209024702480248020F01CE",
 "024801CE020A0211024901CF020C024A02440244024A024B024C0244024B0244024C024D0244024D024E024E021302440214024F024502140245020D02450250",
 "02460245024F025002470246025002520251024702510248024702480253020F02510253024802530215020F022802540211025402550211025502490211024C",
 "0256024D024D025602570259025802570258024D02570258024E024D02580217021302580213024E0219025A024F0219024F0214025C0250025B0250025A025B",
 "0250024F025A0250025C02470252025D0251025F025E025D025E0251025D025E02530251025E021B0215025E021502530258025902600261021D021702580261",
 "02170260026102580261021E021D02200262025A0220025A0219025B025A02630263025A0262025E025F02640264025F026502660221021B025E0266021B0264",
 "0266025E02660222022102680267026002670261026002670224021E0267021E026102260269026202260262022002630262026A026A026202690265026B0264",
 "026D026C026B026C0264026B026C02660264026C02270222026C0222026602670268026E026E0268026F026E022A0224026E02240267022C02700269022C0269",
 "0226026A02690271027102690270026C026D02720272026D02730272022E022702720227026C026F0274026E02740276027502740275022F026E0274022F022A",
 "026E022F02750230022F02320237023102370277023102310277022C02770270022C02720273027802780273027902780234022E0278022E027202750276027A",
 "027A0276027B027A02360230027A02300275027902380278023402780238027B0239027A0236027A02390130027C0237022801F5027D0186027C013001390239",
 "023B027D01F5023D01F6027C01860238023A01C102BC023A023802BC027E023A023B02D9027F023A027E023C023D01F901FD02800076027F01FA01FB028202C0",
 "01FD023F028201FB023E023E02010282028202410281028202010241018C020302830206024201C7020301CA02830249028401CF0285020C01CF028501CF0284",
 "0286024A020C0286020C0285024B024A02860287025202470254028802550284024902550288028402550289028402880284028A028502840289028A0285028B",
 "02860285028A028B0286028C024B0286028B028C028D0256024C024B028D024C028C028D024B02570256028D025B028E025C02870247025C028E0287025C028F",
 "0287028E0290025D0252028702900252028F029002870290025F025D0288025402280291028802280288029202890288029102920294028A0293028A02920293",
 "028A028902920294028B028A028B0295028C028B02940295028C0296028D028C02950296028D02970257028D0296029702970260025902970259025702630298",
 "028E0263028E025B028E0299028F028E02980299028F029A0290028F0299029A029A0265025F029A025F0290029C0291029B02910228029B0291029C02920292",
 "029C029D0292029D02930294029E02950295029E029F02A00295029F02A002960295029602A10297029602A002A102A102600297026A02A20298026A02980263",
 "029802A30299029802A202A3029902A4029A029902A302A402A5026B0265029A02A5026502A402A5029A02A5026D026B029B022802A6029F02A702A002A902A8",
 "02A702A802A002A702A802A102A002A102AA026002A102A802AA02AA026F026802AA02680260027102AB02A2027102A2026A02A202AC02A302A202AB02AC02A3",
 "02AD02A402A302AC02AD02A402AE02A502A402AD02AE02AE0273026D02AE026D02A502A6022802AF02A902B002A802B202B102B002B102A802B002B102AA02A8",
 "02B30274026F02AA02B3026F02B102B302AA02B302760274027702B4027002AB0271027002B402AB027002B502AB02B402AB02B602AC02AB02B502B602AC02B7",
 "02AD02AC02B602B702AD02B802AE02AD02B702B802B80279027302B8027302AE02AF022802B902B90228027D02B102B202BA02B102BB02B302B102BA02BB02BB",
 "027B027602BB027602B3023702B4027702B402BD02B502B4023702BD02B502BD02B602B602BC02B702B602BD02BC02B702BC02B802BC0238027902B802BC0279",
 "02D902BB02BA02BB0239027B02D9023902BB02BD023702BE0237027C02BE023902D9023B027C01F602BE01F601FA02BE02BE01FA02DC02BC02DD027E02DB027D",
 "023D02BF027F02D902DD02C1027E0280027F02BF01FA028202DC02DC028202DD02DB023D01FD0282028102DD01FD02C002DB02BF023F028002C0023F02BF02DD",
 "028102C1029302C20294029B02C3029C02C4029D029C02C4029C02C302C20293029D02C402C2029D02C502C202C402C6029E029402C202C6029402C502C602C2",
 "029F029E02C602A602C702C302A602C3029B02C302C802C402C302C702C802C402C902C502C402C802C902C502CA02C602C502C902CA02C602CB029F02C602CA",
 "02CB02CB02A7029F02AF02CC02C702AF02C702A602C702CD02C802C702CC02CD02C802CE02C902C802CD02CE02C902CF02CA02C902CE02CF02CA02D002CB02CA",
 "02CF02D002CB02D102A702CB02D002D102A702B002A902D102B002A702B902D202CC02B902CC02AF02CC02D302CD02CC02D202D302CD02D402CE02CD02D302D4",
 "02CE02D502CF02CE02D402D502CF02D602D002CF02D502D602D002D702D102D002D602D702D102D802B002D102D702D802D802BA02B202D802B202B0027D02D2",
 "02B902D302D202D402D402D202D502D502D202D602D602D902D702D602D202D902D702D902D802D802D902BA02D902D202DA027D02DB02D202BE02DD02BD02BD",
 "02DD02BC02DB02DA02D202DC02DD02BE02DA02BF02D902DB02C002DA02DA02C002BF"
].join(""));}
// Extra follicles on the raised neck and sternum. Sample triangles of
// the same moving skin, retaining only the new strands in the second batch.
function ruffPatch(mesh,field,thin=1){
 const tri=mesh.indices,v=mesh.data,sel=[];
 for(let i=0;i<tri.length;i+=3){
   const a=tri[i]*6,b=tri[i+1]*6,c=tri[i+2]*6;
   const y=(v[a+1]+v[b+1]+v[c+1])/3,z=(v[a+2]+v[b+2]+v[c+2])/3;
   if(y<14.5||y>35.9||z> -7.4||y<24.7&&z> -14.3)continue;
   sel.push(tri[i],tri[i+1],tri[i+2]);
 }
 const layer=buildFur({data:v,indices:sel},Math.ceil(7360*thin),61,2.69,field,true);
 const offset=v.length/6;
 const indices=layer.indices.slice(sel.length);
 for(let i=0;i<indices.length;i++)indices[i]-=offset;
 return {data:layer.data.slice(offset*9),indices,food:true,rig:true};
}
// A poodle needs a different outer coat from the straight chest fringe.
// Place short corkscrews on the moving body triangles. Tangents start
// outwards and the tip rolls back into the wool at a shallower angle.
// thin < 1 (result screen): fewer, slightly broader curls, and the haunch,
// which faces away from the player there, gets a lower share.
function woolSpirals(mesh,field,thin=1){
 const {data:v,indices:faces}=mesh;
 const data=[],indices=[],targets=[],area=[];
 let seed=4709,total=0;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const unit=v=>{const l=hypot(...v)||1;return v.map(x=>x/l);};
 const sub=(a,b)=>[v[a]-v[b],v[a+1]-v[b+1],v[a+2]-v[b+2]];
 for(let i=0;i<faces.length;i+=3){
   const a=faces[i]*6,b=faces[i+1]*6,c=faces[i+2]*6;
   const y=(v[a+1]+v[b+1]+v[c+1])/3;
   const z=(v[a+2]+v[b+2]+v[c+2])/3;
   if(y<4.12||z< -7&&Math.abs(y-28.71-.477*(z+14.68))<1.38)continue;
   total+=hypot(...cross(sub(b,a),sub(c,a)))*(y>22||z< -12?1.27:.98)*(thin<1&&z>8?.45:1);
   area.push(total);targets.push([a,b,c]);
 }
 const count=Math.ceil((field?2790:4860)*thin),steps=field?5:6,grow=1/Math.sqrt(thin);
 let tick=0;
 for(let j=0;j<count;j++){
   const p=(j+random())*total/count;
   while(area[tick]<p&&tick+1<area.length)tick++;
   const [a,b,c]=targets[tick],u=Math.sqrt(random()),w=random()*u;
   const at=k=>v[a+k]*(1-u)+v[b+k]*w+v[c+k]*(u-w);
   const pos=[at(0),at(1),at(2)],n=unit([at(3),at(4),at(5)]);
   const [x,y,z]=pos;
   const q=sin(1.63*x+.947*y-.53*z)+.74*sin(.64*x-1.85*z+.54*y);
   const r=unit(cross(n,[.282*q,-1,.63+.15*cos(x)])),s=cross(r,n);
   const roll=(random()>.5?1:-1)*(3.34+1.95*random());
   const rad=(.213+.268*random())*(.88+.14*q)*(y<10?.656:1);
   const height=rad*(2.087+.723*random())*(.97+.147*q);
   const width=grow*(field?.055:.034)*(.65+.77*random());
   const tint=.058+.896*random(),phase=q+random()*2.1;
   let prev;
   for(let i=0;i<=steps;i++){
     const f=i/steps,t=phase+f*roll;
     const off=rad*(cos(t)-cos(phase)+.62*f);
     const drift=rad*(sin(t)-sin(phase)+1.19*f);
     const h=height*(sin(2.682*f)-.019);
     const index=data.length/9;
     for(const b of i===steps?[0]:[-1,1]){
       for(let k=0;k<3;k++){
         const across=r[k]*cos(t)+s[k]*sin(t);
         data.push(pos[k]+n[k]*h+off*r[k]+drift*s[k]+b*width*(1.-.68*f)*across);
       }
       for(let k=0;k<3;k++)data.push(n[k]+.249*(r[k]*cos(t)+s[k]*sin(t)));
       data.push(f,tint,61);
     }
     if(i){
       indices.push(prev,index,prev+1);
       if(i<steps)indices.push(index,index+1,prev+1);
     }
     prev=index;
   }
 }
 if(data.length>=9*65536)throw Error("Wool index capacity");
 return {data:new Float32Array(data),indices:new Uint16Array(indices),food:true,rig:true};
}
// Seed once per mesh. Tapered guard hairs share their root's normals and skin weights.
// The three spare vertex channels carry root-to-tip distance, tint, and body region.
// A fibre is attached to an actual triangle of the ear. Construct the
// tangent frame in skull units, then map it back into the scaled pinna.
// Large loops and individual tips share the same bend as the underlying
// cartilage, including the return edge on the back of a folded ear.
// thin < 1: fewer hairs, each broader by 1/sqrt(thin), so cover and colour hold.
function groomPinna(mesh,kind,field,thin=1){
 const upright=kind==="alert",curl=kind==="wool";
 const size=upright?[4.35,10.79,6.13]:curl?[4.14,9.17,5.47]:[3.67,6.48,4.99];
 const code=upright?57:52;
 const count=Math.ceil((field?(upright?1760:curl?2090:2810):(upright?4120:curl?4210:6180))*thin),broad=1/Math.sqrt(thin);
 const steps=field?(upright?2:curl?4:3):(upright?3:curl?6:4);
 const {data:v,indices:tri}=mesh;
 const base=v.length/6,verts=2*steps+1;
 if(base+count*verts>65535)throw Error("Ear vertex limit");
 const data=new Float32Array(9*(base+verts*count)),indices=new Uint16Array(tri.length+(verts-2)*count*3);
 for(let i=0;i<base;i++){
   for(let a=0;a<6;a++)data[i*9+a]=v[i*6+a];
   data[i*9+7]=.5;data[i*9+8]=code;
 }
 indices.set(tri);
 let p=base*9,q=tri.length,seed=upright?293:curl?721:246;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const unit=a=>{const d=hypot(...a)||1;return a.map(x=>x/d)};
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const sub=(a,b)=>size.map((s,i)=>(v[a+i]-v[b+i])*s);
 const area=[];
 let total=0;
 for(let i=0;i<tri.length;i+=3){
   const a=tri[i]*6,b=tri[i+1]*6,c=tri[i+2]*6;
   const h=v[a+1],z=v[a+2];
   const inner=upright&&h>.2&&z<-.09&&Math.abs(v[a])<.56;
   const density=upright?(inner?.42:h<.52?1.64:.97):(1+.48*Math.max(0,-h))*(v[a+3]<-.47?.22:1.13);
   total+=hypot(...cross(sub(b,a),sub(c,a)))*density;
   area.push(total);
 }
 let face=0;
 for(let j=0;j<count;j++){
   const sample=(j+rnd())*total/count;
   while(face+1<area.length&&area[face]<sample)face++;
   const a=tri[3*face]*6,b=tri[3*face+1]*6,c=tri[3*face+2]*6;
   const u=Math.sqrt(rnd()),w=u*rnd(),mix=i=>(1-u)*v[a+i]+w*v[b+i]+(u-w)*v[c+i];
   const root=[mix(0),mix(1),mix(2)],n=unit(size.map((s,i)=>mix(i+3)/s));
   const [x,y,z]=root;
   const peak=.5+.5*sin(12*z+1.47*sin(y*4.83+5*x)+3*x);
   const wave=sin(4*y+6*z+1.6*x)+.45*cos(13.1*z-2.21*y);
   const inner=upright&&n[2]<-.32,short=upright&&y>.74;
   const half=1-Math.min(1,Math.max(0,(y+.04)*1.41));
   const cuff=upright&&y<.283+.044*wave&&y>-.212&&n[2]>-.67;
   const flow=cuff?[.42*x+.27*wave,-1.17,.92+.28*wave]:upright?[inner?-.83*x:.11*x+.23*wave,1.35,.174+.18*wave]:
     [.147*wave+.23*(x-1),-1.57,.51*z+.21*wave+.28];
   const B=unit(cross(flow,n)),T=cross(n,B);
   const ledge=Math.max(0,-n[1]);
   const long=rnd()**3;
   // Exposed lateral edges have short guard hairs. The longer hairs
   // follow the inside crease where the pinna meets the temple.
   const edgeShort=cuff?Math.max(0,Math.min(1,(x+.03)*1.52+ledge*.54)):0;
   const length=(cuff?1.928-1.284*edgeShort:upright?(short?.408:inner?.84+1.46*half:.568+.72*half):curl?1.58:1.13+.585*peak+.368*z)*
     (.56+.49*rnd()+.43*long)*(.86+.24*peak);
   const width=broad*(field?.046:.031)*(cuff?1.046-.413*edgeShort:upright?.68:curl?1.37:1)*(.56+.72*rnd());
   const set=rnd()-.5,tint=.08+.834*rnd();
   const phase=1.95*wave+set,spin=(4.1+2.2*rnd())*(peak<.46?-1:1);
   const rad=(.236+.252*peak)*(.63+.71*rnd());
   const start=p/9;
   for(let h=0;h<=steps;h++){
     const f=h/steps,t=f*spin+phase;
     const fall=f*f*(upright?.05:curl?.43:.36);
     const forward=length*f*(curl?.671:.935-.129*f)+(curl?rad*(sin(t)-sin(phase))*.65:0);
     const loft=curl?rad*(1.38*sin(1.94*f)+.72*f+.51*f*cos(t)):
       length*((cuff?.28+.106*long:upright?.19+.146*long:.153+.182*long)*sin(2.54*f)+.42*ledge*f);
     const delta=length*(set*.462*f+.182*wave*f*f)+(curl?rad*(cos(t)-cos(phase)):.107*f*sin(6.23*f+phase));
     const twist=phase*.41+(curl?spin*f*.61:.422*f);
     const dx=cos(twist),dy=sin(twist);
     for(let e=-1;e<=1;e+=2){
       const taper=h===steps?0:e*width*(1-.895*f*f);
       for(let k=0;k<3;k++){
         const bend=(k===1?-fall:0)+taper*(dx*B[k]+dy*n[k]);
         data[p++]=root[k]+(T[k]*forward+n[k]*(loft-.008)+B[k]*delta+bend)/size[k];
       }
       for(let k=0;k<3;k++)data[p++]=size[k]*(n[k]+B[k]*(.155*e+.241*sin(t)*f)-T[k]*(.134+.18*f));
       data[p++]=f;data[p++]=tint;data[p++]=code;
       if(h===steps)break;
     }
     if(h>0){
       const l=start+2*h;
       indices[q++]=l-2;indices[q++]=l-1;indices[q++]=l;
       if(h<steps){indices[q++]=l;indices[q++]=l-1;indices[q++]=l+1;}
     }
   }
 }
 return {data,indices,food:true};
}

function buildFur(mesh,count,region,scale,field,mantle=false){
 if(count&&(region===52||region===57))return groomPinna(mesh,region===57?"alert":scale>.27?"gold":"wool",field);
 // Use coherent locks at game resolution and finer strands for the close viewer.
 if(field&&count)count=Math.ceil(count*(region===61?(mantle?.49:scale===1.069?.409:scale<1?.783:.564):region===57?.38:region===63?.399:.476));
 // Reserve space for the orbital and lip fans before filling the
 // 16-bit close-up buffer. The game mesh already budgets for them.
 if(!field&&region>=63&&region<=66&&count){
   count=Math.min(count,[5680,7960,6980,7960][region-63]);
 }
 if(count)count=Math.max(1,Math.ceil(count*furScale));
 const v=mesh.data,tri=mesh.indices,area=[];
 const data=[],indices=Array.from(tri);
 let seed=(mantle?772337:83201)+region*19;
 function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
 const diff=(a,b)=>[v[a]-v[b],v[a+1]-v[b+1],v[a+2]-v[b+2]];
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const normalized=a=>{const l=hypot(...a)||1;return a.map(x=>x/l);};
 const tag=i=>region===53?53+.4*mesh.arc[i]:mesh.seam?region+mesh.seam[i]:region;
 for(let i=0;i<v.length;i+=6)data.push(v[i],v[i+1],v[i+2],v[i+3],v[i+4],v[i+5],0,.5,tag(i/6));
 let total=0;
 for(let j=0;j<tri.length;j+=3){
   const a=tri[j]*6,b=tri[j+1]*6,c=tri[j+2]*6;
   let density=1;
   if(region===61&&!mantle){
     const y=(v[a+1]+v[b+1]+v[c+1])/3,z=(v[a+2]+v[b+2]+v[c+2])/3;
     const caudal=.5+.5*Math.tanh(.72*(z-12.7));
     const brisket=.5-.5*Math.tanh(.36*(z+12.3));
     // Spend the existing strand budget on the belly, haunch and bib.
     const belly=Math.exp(-.078*(y-14.2)**2-.008*z*z);
     density=y<4.38?.2:.78+.76*belly+.586*caudal+.236*brisket;
   }
   total+=density*hypot(...cross(diff(b,a),diff(c,a)));area.push(total);
 }
 let face=0;
 for(let j=0;j<count;j++){
   const target=total*(j+rnd())/count;
   while(face<area.length-1&&area[face]<target)face++;
   const ia=tri[3*face]*6,ib=tri[3*face+1]*6,ic=tri[3*face+2]*6;
   const u=Math.sqrt(rnd()),b=u*rnd(),c=u-b;
   const mount=region===53||mesh.seam?(1-u)*tag(ia/6)+b*tag(ib/6)+c*tag(ic/6):region;
   const mix=k=>(1-u)*v[ia+k]+b*v[ib+k]+c*v[ic+k];
   const p=[mix(0),mix(1),mix(2)],n=normalized([mix(3),mix(4),mix(5)]);
   const [x,y,z]=p;
   const head=region>=63&&region<=66,body=region===48,curl=region===51;
   if(region===59&&y<-.35)continue;
   if(region===58&&Math.abs(z)<2.63)continue;
   if(head&&z< -5.72){
     const [ex,ey,w,h]=canineLandmarks[region-63];
     if(((Math.abs(x)-ex)/(w+.25))**2+((y-ey)/(h+.48))**2<1.21)continue;
   }
   if(region===60&&(y>-5.02||z>-4))continue;
   const uniform=region===61||region===68;
   const collar=(y-28.71-.477*(z+14.68))/1.20034;
   const foot=region===61&&y<3.7;
   if(uniform&&(y<.74||Math.abs(collar)<1.36&&z< -6.8))continue;
   const cheek=head?Math.exp(-(((y+3.63)/3.68)**2+((z+.036)/5.88)**2)):0;
   const nape=head?Math.exp(-(((z-7.52)/3.57)**2+((y+1.43)/4.7)**2)):0;
   const offset=head?Math.min(1,Math.max(0,(-z-5.7)/5.21)):0;
   const tuft=sin(x*2.21+z*.81+y*.57)+.48*cos(z*2.11+y*.88);
   const fall=Math.min(1,Math.max(0,(20-y)/9)),chest=Math.min(1,Math.max(0,(-z-8)/11));
   const plume=region===53&&scale>1.42;
   const arc=region===53?(mount-53)*2.5:0;
   const collarFan=head&&(region===64||region===65)?Math.exp(-(((Math.abs(x)-6.71)/2.87)**2+((y-5.64)/3.32)**2+((z-.031)/3.86)**2)):0;
   const flow=region===53&&scale===2.73?[.11*n[0],sin(4.48*arc)-.27,cos(4.48*arc)]:region===53&&scale===1.83?[.19*tuft,.79,.32]:region===53&&scale<1?[.03,sin(2.06*arc),cos(2.06*arc)]:foot?[.24*n[0],-.89,-.84]:region===52&&scale>.27?[.288*sin(7*z+y*3.9),-1,.274+.301*sin(6*z+y*3.38)+.16*sin(17*z-5*y)]:mantle?[.13*x+.171*tuft,-1.56,.65*n[2]+.61]:plume?[n[0]*.2,-.72+.61*n[1],1.04]:uniform?[.11*n[0],-.19-.73*chest-1.12*fall+.2*n[1],1-fall*.86-.49*chest]:region===60?[x*.18,-.38,1]:region===57?[-x*.89+.091*tuft,.66+.35*y,-.51+.75*z]:body?[.18*n[0],-.48+.48*n[1],1]:
     head?[.164*x+.21*cheek*tuft-.82*Math.sign(x)*collarFan,y*.14-.24-.855*cheek-1.81*nape+2.39*collarFan,1.14-.6*cheek-.77*collarFan]:region===58?[.12*x,.23,1]:
     curl?[n[2],-n[0],n[1]]:[.19*sin(x*5+z),-1,.27];
   // groomArc: the bridge parts down the middle, short facial hairs
   // sweep round the orbit, locks at the cheek hang in front of the ear.
   // Use the same follicles in both poses and extend the shaft tangent
   // on the surface. Do not perturb the root sequence or the mouth seam.
   let faceDown=0,fringe=0;
   if(head&&z<-1.1){
     const [ex,ey,ew,eh]=canineLandmarks[region-63];
     const dx=(Math.abs(x)-ex)/ew,dy=(y-ey)/eh;
     const orbit=Math.exp(-.36*dx*dx-.211*dy*dy);
     const plane=Math.min(1,(-z-1.1)*.215);
     const under=.5-.5*Math.tanh(1.27*(dy+.29));
     const stop=Math.exp(-.19*x*x-.096*(z+11)**2);
     const above=Math.exp(-.384*dx*dx-.488*(dy-1.39)**2);
     const angle=.43*sin(2.6*x+1.24*y+.5*z)+.215*sin(4.78*y+2.18*z);
     const part=Math.tanh(.81*x);
     const medial=.5-.5*Math.tanh(dx*2.4);
     const out=1.06*orbit*(1.-.91*medial)+.527*above;
     flow[0]+=plane*(part*(out-.379*under*orbit*medial+.14*stop)+.161*angle);
     flow[1]+=plane*(orbit*(.82*medial*(1.-under)-.63*under-.55*dx*(1.-2.*under))+.89*stop-.386*above+.193*angle);
     flow[2]+=plane*(.67*under+.21*above+.19*angle);
     faceDown=plane*Math.min(1,orbit*1.74+.82*stop);
     fringe=above*plane;
   }
   if(mantle&&y<14.68)continue;
   if(uniform&&y>5.&&!mantle){
     const front=.5-.5*Math.tanh(.163*(z+8.7));
     const leg=Math.min(1,Math.max(0,(18.-y)/8.));
     const crown=Math.max(0,n[1]);
     const winds=.13*sin(1.27*y+.731*z)+.092*cos(.824*x-1.52*z+y*.208);
     const hip=Math.exp(-.021*(z-11.8)**2-.032*(y-19.8)**2);
     const stream=sin(.372*x+.793*y+.418*z+.36*cos(.86*z-.49*x));
     flow[0]=.139*n[0]+winds*(.54+crown)+.123*stream;
     flow[1]=-.531-.402*front-1.081*leg+.642*crown+.117*tuft-.587*hip+.143*stream;
     flow[2]=1.14-.73*front-.886*leg+winds+.19*stream;
   }
   if(mantle){
     const part=Math.tanh(x*.69);
     const clump=.51*sin(1.17*x+1.37*y+.26*z)+.74*cos(1.34*z-.287*y+.78*x);
     flow[0]=.54*part+.179*clump+.187*tuft;
     flow[1]=-1.41-.159*clump+.091*tuft;
     flow[2]=.44+.46*n[2]+.24*clump;
   }
   const side=normalized(cross(n,flow)),along=normalized(cross(side,n));
   const feather=region===52?(scale>.27?1.14-.52*y+.291*z+.17*sin(9*z+2*y):1.12-.71*y+.11*sin(8*z+2*y)):1;
   const taper=mantle?Math.min(1,Math.max(0,(y-14.42)*.151)):1;
   const groom=region===57?scale*(.61+1.54*Math.max(0,.69-y))*(1.11+.21*tuft):foot?scale*(.266+.036*tuft):mantle?scale*taper*(.911+.163*tuft)*(collar>0?.504+.49*Math.min(1,(collar-1.3)/3.6):.762):head?scale*(.89+(region===65?1.83:1.33)*collarFan+nape*(region===65?.25:.851)+cheek*(region===64?.941:.63)-offset*.189):plume?scale*(1.06-.43*n[1])*(1-.37*Math.max(0,z/22)):uniform?scale*(1-.61*fall+.16*chest):scale*feather;
   // Long guard hairs lie close to the undercoat. Let their elevation,
   // width and bend vary independently to break up the clipped outline.
   const puppyEar=region===52&&scale>.27;
   const sweep=head&&region!==63||uniform||plume||puppyEar||region===57;
   const narrow=(field?(sweep?1.34:1.73):(sweep?.83:1))*furWidth;
   // Locks change length together. Isolated longer tips interrupt
   // the clipped outline at the breast, hocks, ear fringes and tail.
   const crests=.5+.5*sin(x*1.6+y*.53+z*.37+1.31*sin(1.27*y-2.47*z));
   const tow=uniform&&scale>1&&y>4?(.84+.625*crests+.24*chest):puppyEar?(.579+.413*crests)*(.86+.19*sin(z*12.1+y*3.6)):plume?.97+.54*crests:1;
   const guardZone=region===63&&y>3?Math.min(1,(y-3)*.42):0;
   const downLength=1+fringe*.48+faceDown*(.64*crests-.51);
   const len=(head&&z<-8?.39:1)*downLength*groom*(.49+.68*rnd())*tow*(1-.27*guardZone);
   const w=groom*narrow*(1.-.296*faceDown)*(mantle||cheek>.3?.008+.014*rnd():.007+.017*rnd()),tint=rnd();
   if(uniform&&!foot&&y>4.4){
     // Split a short down hair from a long guard at the narrow end of
     // the shaft. Both tips share one cross-section, never a diagonal.
     const wind=sin(y*1.23+z*.83)+.49*sin(.84*x+2.21*y-z*.42);
     const dense=scale<1;
     const back=Math.exp(-.019*(z-13.4)**2-.034*(y-18.1)**2);
     const mane=.5+.5*sin(1.913*y+.763*z+.43*x+.673*wind);
     const fore=mantle?.244:dense?.276:.229+.07*back;
     const lift=(fore+.179*rnd()+.056*wind+.074*mane)*(dense?.82:1);
     const hook=(mantle?.129:.064)*tuft+.106*wind+.19*(rnd()-.5);
     const spread=.08+.168*rnd();
     const mid=field?.47:.56;
     const start=data.length/9;
     const pair=field?rnd()<.69:rnd()<.57;
     const fringe=mantle?(collar>0?.812:.969):dense?1.318:1.029+.246*back;
     const cuff=collar>0&&z< -8.?Math.min(1,.36+.173*(collar-1.36)):1;
     const clump=fringe*len*(.795+.331*mane)*cuff;
     const bottom=(y<16.62&&y>11&&Math.abs(z)<8.);
     const L=clump*(bottom?1.39:1);
     // Broader roots hide gaps in the down. Preserve a fine highlight
     // along the outside of each point while the two shafts diverge.
     const blade=w*(field?1.29:1.14)*(mantle?.887:dense?1.48:1.068);
     const twist=(rnd()-.5)*1.79+.25*wind;
     // Reserve a second bend for the longer locks. Keep one shared
     // pair at the root and leave enough indices for the rest of the coat.
     const round=L>1.42&&(field||mantle||dense||L>2.94);
     const section=round?[[0,-1],[0,1],[.347,-.69],[.347,.69],[.717,-.328],[.717,.328],[1,0]]:
                         [[0,-1],[0,1],[mid,-.479],[mid,.479],[1,0]];
     for(const [f,s] of section){
       const h=lift*(sin(f*(mantle?2.24:2.07))-.091);
       const lateral=(hook+spread*.56*f)*f+(mantle?.159:.118)*wind*f*(1.-f);
       for(let k=0;k<3;k++)data.push(p[k]+L*(n[k]*h+along[k]*f*(.992-.132*f)+side[k]*lateral)+(side[k]*cos(twist)+n[k]*sin(twist))*blade*s);
       for(let k=0;k<3;k++)data.push(n[k]+(.113*s+.094*wind)*side[k]-(.134+.128*f)*along[k]);
       data.push(f,tint,mount);
     }
     for(const k of round?[0,2,1,1,2,3,2,4,3,3,4,5,4,6,5]:[0,2,1,1,2,3,2,4,3])indices.push(start+k);
     // The split tips use the same follicle tint, including in motion.
     if(pair){
       for(let k=0;k<3;k++)data.push(p[k]+L*(n[k]*lift*.725+along[k]*.781+side[k]*(.84*hook-.25*spread)));
       for(let k=0;k<3;k++)data.push(n[k]-.168*side[k]-.12*along[k]);
       data.push(1,tint,mount);
       indices.push(start+2,start+(round?7:5),start+3);
     }
     continue;
   }
   // Nearby roots lean in a common direction, then spread into soft points.
   const wave=sin(x*1.41+y*.72+z*1.12)+.64*cos(y*2.86-z*.69);
   const curlNoise=sin(1.32*x-1.01*y+2.23*z)+.42*cos(4.02*x-2.32*z+.62*y);
   const flick=(sweep?.254:.16)*(rnd()-.5)+(region===63?.24:sweep?.188:.114)*wave;
   const guard=sweep?Math.pow(rnd(),3):0;
   const crown=head&&region!==63?Math.min(1,Math.max(0,(y-4.12)*.246)):0;
   const tilt=sweep?.46+.46*guard+.085*curlNoise:1;
   const parting=crown*(.3*sin(x*.69+y*.54)+.19*cos(z*1.32-x*.53));
   // The crown is clipped in small curls. Bend real strips towards one
   // another in loose loops. Keep both vertices at each root on the skin.
   const curlZone=region===63&&y>5.1&&z> -6.8;
   if(curlZone){
     const direction=sin(x*1.87+z*.74)>.11?1:-1;
     const angle=direction*(3.62+.82*wave+.86*rnd());
     const radius=(.48+.19*rnd())*(.47+.53*Math.min(1,(y-4.86)*.37));
     const height=radius*(1.39+.44*rnd()+.23*tuft);
     const end=field?4:6;
     let prev;
     for(let seg=0;seg<=end;seg++){
       const f=seg/end,turn=angle*f;
       const a=radius*(sin(turn)*direction+.76*f);
       const b=direction*radius*(1-cos(turn))*.83;
       const h=height*sin(2.51*f)-.037;
       const width=w*(1.08-f*.74);
       const index=data.length/9;
       for(const offset of seg===end?[0]:[-1,1]){
         for(let k=0;k<3;k++){
           const spread=side[k]*cos(turn)-along[k]*sin(turn);
           data.push(p[k]+a*along[k]+b*side[k]+h*n[k]+offset*spread*width);
         }
         for(let k=0;k<3;k++)data.push(n[k]+.27*(side[k]*cos(turn)-along[k]*sin(turn))+.13*f*along[k]);
         data.push(f,tint,mount);
       }
       if(seg){
         indices.push(prev,index,prev+1);
         if(seg<end)indices.push(prev+1,index,index+1);
       }
       prev=index;
     }
     continue;
   }
   const root=data.length/9;
   for(const [f,offset] of [[0,-1],[0,1],[.55,-.39],[.55,.39],[1,0]]){
     const arch=mantle?.529:curl?.74:region===63?.52:head?.28+.162*cheek:plume?.56:uniform&&y>5?.44:.34;
     const rise=tilt*arch*sin(f*(sweep?2.61-.94*guard+.19*wave:2.32))-.018;
     const splay=sweep?f*(parting+.094*curlNoise*f+.149*wave*(1-f)+(puppyEar?.276*sin(y*11.62+6.42*z+f*1.87):0)):0;
     const bend=f*f*f*(curl?.65:mantle?.036:.18);
     for(let k=0;k<3;k++)data.push(p[k]+len*(n[k]*rise+along[k]*(f-bend+.055*wave*f+.07*guard*f)+side[k]*(flick*f+splay+(region===63?.22*f*sin(5*f+x*2.17+z*1.51):0)))+side[k]*w*offset);
     for(let k=0;k<3;k++)data.push(n[k]+.157*side[k]*offset-(.082+.16*guard)*f*along[k]);
     data.push(f,tint,mount);
   }
   for(const k of [0,2,1,1,2,3,2,4,3])indices.push(root+k);
 }
 // The lip pad has two shorter coats. Distribute their roots by surface
 // area, with extra density on the convex edge. Keep the short strips in
 // the existing head buffer so they follow the same facial skin weights.
 if(region>=63&&region<=66&&count){
   const bins=[];
   let measure=0;
   const gold=region===66,dark=region===65,wool=region===63;
   for(let i=0;i<tri.length;i+=3){
     const a=tri[i]*6,b=tri[i+1]*6,c=tri[i+2]*6;
     const z=v[a+2],y=v[a+1],x=Math.abs(v[a]);
     if(z> -6.52||z< -16.94||y>-.21||y< -6.309||x<.49||v[a+4]<-.82)continue;
     const seam=mesh.seam[tri[i]];
     if(seam<.208)continue;
     const bias=.51+.86*Math.exp(-(((z+13.5)*.28)**2+((y+3.23)*.479)**2));
     const area=hypot(...cross(diff(b,a),diff(c,a)))*bias;
     if(area>.0001)bins.push([measure+=area,a,b,c]);
   }
   const shafts=Math.min(Math.ceil((field?684:1390)*furScale),Math.floor((65532-data.length/9)/3));
   let k=0;
   for(let h=0;h<shafts&&bins.length;h++){
     const target=measure*(h+rnd())/shafts;
     while(k<bins.length-1&&target>bins[k][0])k++;
     const [,a,b,c]=bins[k],u=Math.sqrt(rnd()),v1=u*rnd(),v2=u-v1;
     const blend=i=>(1-u)*v[a+i]+v1*v[b+i]+v2*v[c+i];
     const p=[blend(0),blend(1),blend(2)],n=normalized([blend(3),blend(4),blend(5)]);
     const line=(1-u)*tag(a/6)+v1*tag(b/6)+v2*tag(c/6);
     if(line<region+.207)continue;
     const [x,y,z]=p,side=Math.sign(x);
     const ripple=.37*sin(4.21*y+z*1.3)+.19*cos(3.4*x-3.77*z);
     const rear=Math.min(1,Math.max(0,(z+15)/7)),point=rnd()**3;
     const flow=[side*(1.04-rear*.69+.21*ripple),-.36-.69*rear+.07*y+.186*ripple,.39+.71*rear];
     const widthAxis=normalized(cross(n,flow)),axis=normalized(cross(widthAxis,n));
     const len=(dark?.434:gold?.68:wool?.81:.614)*(.38+.741*rnd())*(.84+.42*point+.34*rear);
     const spread=(rnd()-.5)*.68+.233*ripple;
     const width=(field?.028:.018)*(.426+.924*rnd());
     const angle=.19+.19*point+.09*rnd();
     const index=data.length/9,tint=.09+.89*rnd();
     for(const edge of [-1,1,0]){
       const f=edge?0:1;
       for(let j=0;j<3;j++)data.push(p[j]+n[j]*(f*len*angle-.007)+axis[j]*f*len+widthAxis[j]*(width*edge+spread*len*f));
       for(let j=0;j<3;j++)data.push(n[j]+.175*edge*widthAxis[j]-.23*f*axis[j]);
       data.push(f,tint,line);
     }
     indices.push(index,index+1,index+2);
   }
 }

 if(region>=63&&region<=66&&count){
   // Root short hairs on the actual triangles intersecting the nose saddle.
   // Work in physical head space for the growth direction, then reverse
   // the breed's longitudinal scale before using the existing head batch.
   const [depth,ny,nz,rx,ry,rz]=rhinarium[region-63];
   const ca=cos(.108),sa=sin(.108);
   // Same cubic as contactGap in the fragment shader. Turn the
   // innermost hairs towards the skin, then comb the coat back.
   const coeff=[
     [1.05054,0.84262,0.81266,-0.51448,0.00203,-0.44749,-0.80411,0.105,-0.45619,0.2208],
     [1.60903,1.17038,0.96458,-0.75363,0.00595,-0.91048,-0.98412,0.26341,-0.10004,0.491],
     [0.51379,0.5571,0.4985,-0.40032,-0.01904,0.25005,-0.54011,0.03274,-0.64638,-0.20095],
     [1.5456,1.17129,1.23562,-0.85735,0.07522,-1.11957,-0.92594,0.2369,0.02026,0.32015]
   ][region-63];
   const border=(x,y,z)=>{
     const h=y-ny,f=depth*(z-nz);
     const Y=(ca*h+sa*f)/ry,Z=(ca*f-sa*h)/rz;
     return hypot(x/rx*(1+.427*Math.max(0,-Y)),Y*.982,(Z-.164*Y)*.867);
   };
   const bins=[];
   let A=0;
   for(let i=0;i<tri.length;i+=3){
     const a=tri[i]*6,b=tri[i+1]*6,c=tri[i+2]*6;
     if(v[a+2]>-14.26||Math.abs(v[a])>4.12||v[a+1]<-5.19||mesh.seam[a/6]<.216)continue;
     const x=(v[a]+v[b]+v[c])/3,y=(v[a+1]+v[b+1]+v[c+1])/3,z=(v[a+2]+v[b+2]+v[c+2])/3;
     const delta=border(x,y,z);
     if(delta<.68||delta>1.69||y<ny-ry*1.144)continue;
     const weight=Math.exp(-(((delta-1.118)/.207)**2));
     const area=hypot(...cross(diff(b,a),diff(c,a)))*weight;
     if(area>.0001)bins.push([A+=area,a,b,c]);
   }
   const qty=Math.min(Math.ceil((field?548:region===63?1166:1134)*furScale),Math.floor((65530-data.length/9)/5));
   let k=0;
   for(let i=0;i<qty&&bins.length;i++){
     const s=(i+rnd())*A/qty;
     while(k<bins.length-1&&bins[k][0]<s)k++;
     const [,a,b,c]=bins[k],f=Math.sqrt(rnd()),g=f*rnd();
     const get=d=>(1-f)*v[a+d]+g*v[b+d]+(f-g)*v[c+d];
     const x=get(0),y=get(1),z=get(2);
     const delta=border(x,y,z);
     if(delta<.799||delta>1.54)continue;
     const line=(1-f)*tag(a/6)+g*tag(b/6)+(f-g)*tag(c/6);
     if(line<=region+.21)continue;
     const n=normalized([get(3),get(4),get(5)/depth]);
     const ring=(y-ny)/ry;
     const curl=sin(x*7.1+z*5.34+.37*sin(y*8.8));
     const inward=Math.max(0,1-Math.abs(delta-1.15)*4.16)*Math.max(0,1.12+ring*.29);
     const px=x/rx,py=(ca*(y-ny)+sa*depth*(z-nz))/ry,pz=(ca*depth*(z-nz)-sa*(y-ny))/rz;
     const gap=px*px*(coeff[0]+coeff[8]*py+coeff[9]*pz)+py*py*(coeff[1]+coeff[7]*py)+
       pz*pz*coeff[2]+py*pz*coeff[3]+py*coeff[4]+pz*coeff[5]+coeff[6];
     const nap=Math.exp(-(((gap-.131)/.182)**2));
     // Outward derivative of the fitted skin in physical head space.
     // Use it to comb guard hairs along the surface at the junction.
     const gy=(2*coeff[1]*py+coeff[3]*pz+coeff[4]+3*coeff[7]*py*py+coeff[8]*px*px)/ry;
     const gz=(2*coeff[2]*pz+coeff[3]*py+coeff[5]+coeff[9]*px*px)/rz;
     const normal=normalized([2*px*(coeff[0]+coeff[8]*py+coeff[9]*pz)/rx,ca*gy-sa*gz,sa*gy+ca*gz]);
     const graze=gap>-.083&&gap<.82;
     const spread=1.-(1.813+.45*curl)*nap-.306*inward;
     const flow=[spread*x/rx+.344*curl,spread*ring-.146+.202*curl,(.417+.679*Math.max(0,ring))*spread];
     const side=normalized(cross(n,flow)),tangent=normalized(cross(side,n));
     const len=(region===65?.253:region===63?.46:.384)*(.441+.792*rnd()+.141*curl);
     const lift=(.26+.217*rnd()+.237*nap)*len;
     const width=(field?.022:.013)*(.66+.54*rnd());
     const hook=(rnd()-.5)*.42+.092*curl;
     // Keep the root in place. Ease the free tip out of the leather
     // and allow a small margin for inhalation and the coarse mesh.
     const dot=a=>a[0]*normal[0]+a[1]*normal[1]+a[2]*normal[2];
     const T=dot(tangent)*len,U=dot(n),V=dot(side)*hook*len;
     const base=data.length/9,tint=.046+rnd()*.907;
     for(const [h,s] of [[0,-1],[0,1],[.49,-.55],[.49,.55],[1,0]]){
       const bend=lift*sin(h*2.56)-.009;
       const clearance=gap+T*h+U*bend+V*h*h;
       const offset=graze&&h>0?Math.max(0,.144*h-clearance):0;
       for(let q=0;q<3;q++){
         const dir=tangent[q]*len*h+n[q]*bend+side[q]*(s*width+hook*h*h*len)+normal[q]*offset;
         data.push(q===0?x+dir:q===1?y+dir:z+dir/depth);
       }
       for(let q=0;q<3;q++)data.push((n[q]+s*side[q]*.174-h*.171*tangent[q])*(q===2?depth:1));
       data.push(h,tint,line);
     }
     for(const j of [0,1,2,2,1,3,2,3,4])indices.push(base+j);
   }
 }

 // Comb the short fringe from actual triangles around the orbital rim,
 // whisker cushion and chin. Each little fan diverges from a shared
 // growth direction. No extra material or draw call is needed.
 if(count&&(region===60||region>=63&&region<=66)){
   const chin=region===60,dark=region===65,wool=region===63;
   const [ex,ey,ew,eh]=canineLandmarks[chin?0:region-63];
   const bins=[];
   let areaSum=0;
   for(let i=0;i<tri.length;i+=3){
     const a=tri[i]*6,b=tri[i+1]*6,c=tri[i+2]*6;
     const x=Math.abs(v[a]),y=v[a+1],z=v[a+2];
     if(z> -5.8)continue;
     const orbit=hypot((x-ex)/ew,(y-ey)/eh);
     const brow=!chin&&orbit>1.18&&orbit<2.38&&y>ey-1.91&&z> -11.3;
     // Lay paired tips on the curved bridge as well as the whisker
     // cushion. Roots use barycentric coordinates on the skinned face.
     const ridge=!chin&&y> -1.36&&z< -10.31&&z> -17.43&&v[a+4]>-.18;
     if(!brow&&!ridge&&(chin?y> -5.51||v[a+4]>.178:
         z< -17.05||y> -1.45||y< -6.8||mesh.seam[a/6]<.213||v[a+4]<-.71))continue;
     const weight=ridge?(wool?1.05:.765):brow?1.24:chin?1:.36+1.12*Math.exp(-.37*(y+4.4)**2-.021*(z+13.27)**2);
     const area=hypot(...cross(diff(b,a),diff(c,a)))*weight;
     if(area>.00015)bins.push([areaSum+=area,a,b,c,brow,ridge]);
   }
   const pairs=Math.max(0,Math.min(Math.ceil((chin?field?286:579:field?909:1625)*furScale),Math.floor((65472-data.length/9)/10)));
   let k=0;
   for(let i=0;i<pairs&&bins.length;i++){
     const q=(i+rnd())*areaSum/pairs;
     while(k+1<bins.length&&bins[k][0]<q)k++;
     const [,a,b,c,brow,ridge]=bins[k];
     const f=Math.sqrt(rnd()),g=rnd()*f;
     const mix=m=>(1-f)*v[a+m]+g*v[b+m]+(f-g)*v[c+m];
     const x=mix(0),y=mix(1),z=mix(2),p=[x,y,z],s=x<0?-1:1;
     const line=(1-f)*tag(a/6)+g*tag(b/6)+(f-g)*tag(c/6);
     if(!chin&&(line<region+.215||hypot((Math.abs(x)-ex)/ew,(y-ey)/eh)<1.19))continue;
     const n=normalized([mix(3),mix(4),mix(5)]);
     const curl=.194*sin(x*3.14+z*1.9)+.113*sin(4.2*y-1.481*z);
     const tuft=.131*sin(z*1.11+x*1.57)+.094*cos(y*2.11+.62*z);
     const F=ridge?[.121*x+tuft,.206-.203*Math.abs(x)+curl,1.]:
       brow?[s*(.71+.27*(Math.abs(x)-ex)+curl),.34*(y-ey)-.214*(Math.abs(x)-ex)+tuft,.93+curl]:
       chin?[.184*x+curl,-1.24,.97+.39*curl]:
       [s*(.76+.18*curl),-.87+curl,1.23+.4*curl];
     const B=normalized(cross(n,F)),T=normalized(cross(B,n));
     const scale=(ridge?(dark?.32:wool?.857:.466):dark?.34:wool?.708:chin?.822:.548)*(brow?.78:1)*(.68+.65*rnd());
     const width=(field?.026:.017)*(.74+.44*rnd());
     const baseTint=.08+.73*rnd();
     const lean=.18+.23*rnd(),part=.47*(rnd()-.5)+curl;
     for(const layer of [-1,1]){
       const start=data.length/9,L=scale*(layer===1?1:.49+.28*rnd());
       const slant=part+layer*(.111+.109*rnd());
       for(const [t,w] of [[0,-1],[0,1],[.46,-.54],[.46,.54],[1,0]]){
         const h=L*lean*sin(t*(wool?2.52:2.01))*(ridge&&!wool?.58:1)-.008;
         const spiral=ridge&&wool?.274*sin(t*4.47+tuft*6.2)*t:0;
         const spread=width*(w+.57*layer)+L*(slant*t+.18*layer*t*t+spiral);
         for(let j=0;j<3;j++)data.push(p[j]+n[j]*h+T[j]*t*L+B[j]*spread);
         for(let j=0;j<3;j++)data.push(n[j]+B[j]*(.14*w+slant*.2)-T[j]*.193*t);
         data.push(t,baseTint+.083*layer,line);
       }
       for(const j of [0,2,1,1,2,3,2,4,3])indices.push(start+j);
     }
   }
 }
 if(data.length/9>=65536)throw Error("Coat index capacity");

 // Lay a second, shorter coat over the turning surfaces at the elbow,
 // knee and brisket. Draw the roots from area on the actual base mesh.
 // The new strips share the torso draw and the leg's skinning weights.
 if(region===61&&count&&!mantle&&scale!==1.069){
   const bins=[];
   let areaSum=0;
   for(let i=0;i<tri.length;i+=3){
     const a=tri[i]*6,b=tri[i+1]*6,c=tri[i+2]*6;
     const z=(v[a+2]+v[b+2]+v[c+2])/3,y=(v[a+1]+v[b+1]+v[c+1])/3;
     if(y<5.07||y>24.9||Math.abs(z)<7.23)continue;
     const bib=z< -15.8&&y>16.2;
     const fold=1.37*Math.exp(-((y-13.87)**2)*.064);
     const weight=.41+fold+(bib?.67:0);
     const patch=weight*hypot(...cross(diff(b,a),diff(c,a)));
     if(patch>1.e-6)bins.push([areaSum+=patch,a,b,c]);
   }
   const quantity=Math.min(Math.ceil((field?1120:1930)*furScale),Math.floor((65520-data.length/9)/3));
   let at=0;
   for(let j=0;j<quantity&&bins.length;j++){
     const target=(j+rnd())*areaSum/quantity;
     while(at<bins.length-1&&bins[at][0]<target)at++;
     const [,a,b,c]=bins[at],u=Math.sqrt(rnd()),v1=u*rnd();
     const sample=k=>(1-u)*v[a+k]+v1*v[b+k]+(u-v1)*v[c+k];
     const p=[sample(0),sample(1),sample(2)],n=normalized([sample(3),sample(4),sample(5)]);
     const [x,y,z]=p;
     if(y<4.86||Math.abs(y-28.71-.477*(z+14.68))<2.1&&z< -7.)continue;
     const fall=Math.min(1,Math.max(0,(20.-y)*.15));
     const chest=z< -15&&y>14;
     const roll=.42*sin(.7*y-.83*z+.497*x)+.27*cos(1.47*z-.922*x+.621*y);
     const wind=[.31*n[0]+.243*roll+.077*sin(2.35*y+x),-.83-.57*fall+.18*roll,(chest?.317:1.17)-.94*fall+.25*roll];
     const side=normalized(cross(n,wind)),along=normalized(cross(side,n));
     const splay=.261*(rnd()-.5)+.13*roll;
     const L=(scale<1?.49:chest?1.12:.942)*(.492+.752*rnd())*(1.-.248*fall);
     const lift=.175+.241*rnd(),width=(field?.029:.017)*(.43+.913*rnd());
     const tint=rnd(),base=data.length/9;
     for(const k of [-1,1,0]){
       const t=k?0:1;
       for(let d=0;d<3;d++)data.push(p[d]+side[d]*(width*k+splay*t*L)+along[d]*L*t+n[d]*(lift*L*t-.009));
       for(let d=0;d<3;d++)data.push(n[d]-.197*t*along[d]+.119*k*side[d]);
       data.push(t,tint,61);
     }
     indices.push(base,base+2,base+1);
   }
 }
 return {data:new Float32Array(data),indices:new Uint16Array(indices),food:true};
}
// Short nails grow from the end of each digit. They use the skin pose
// directly so their roots do not drift when the toes curl or spread.
function nailBeds(){
 const data=[],indices=[];
 for(const side of [-1,1])for(const rear of [true,false])for(const finger of [-1.5,-.5,.5,1.5]){
   const outer=Math.abs(finger)>1;
   const x=side*(rear?4.99:5.15)+1.116*finger;
   const z=(rear?12:-12.3)-(outer?3.29:4.11);
   const base=data.length/9;
   const tip=surface(9,6,(u,t)=>{
     const angle=2*PI*u,scale=(outer?.151:.166)*(1.04-.83*t*t);
     const length=(outer?.322:.368)+.031*sin(2.7*finger*side+(rear?.8:0));
     return [x+.09*t*finger+scale*sin(angle),.921-.268*t-.137*t*t+.872*scale*cos(angle),z-t*length+.041*cos(angle)];
   });
   for(let k=0;k<tip.data.length/6;k++){
     data.push(...tip.data.slice(6*k,6*k+6),Math.floor(k/10)/6,(k%10)/9,69);
   }
   for(const i of tip.indices)indices.push(base+i);
 }
 return {data,indices,food:true,rig:true};
}

function coatsFor(field,parts){
 parts.nails=nailBeds();
 const comb=(mesh,count,region,scale)=>buildFur(mesh,count,region,scale,field);
 // The crowd uses the base shapes. A close-up uses the same mesh with a groom.
 sculpt(parts,comb,lite&&field);
 



 // Both coat lengths use the identical welded rest surface.
 parts.fittedScarf=fittedScarf();
 parts.packScarf={...coarseDog(parts.fittedScarf,80,19,24,6),rig:true};
 // The low and high surfaces are welded and use the same joint targets.
 // Keep a sparse silhouette on distant players, using the same rig
 // and deterministic surface sampling as the close coat.
 // Phones: the crowd body is the largest single GPU cost in Parade, so
 // distant players carry about two thirds of the strands.
 parts.packBody={...buildFur(packSkin(),lite?830:1270,61,1.069,true),rig:true};
 const canine=canineSkin();
 parts.ruff=ruffPatch(canine,field);
 parts.spirals=woolSpirals(canine,field);
 parts.wholeBody={...comb(canine,9610,61,1.79),rig:true};
 parts.satinBody={...comb(canine,6830,61,.738),rig:true};
 // Phone and tablet result screen: the dogs face the player, so the trunk
 // sits behind the chest and head. Grow the same coat length on the welded
 // crowd skin (about a seventh of the triangles) with three quarters of the
 // strands. Same rig, colour and groom, so the silhouette is unchanged.
 if(lite&&field){
   const low=packSkin();
   parts.podiumBody={...comb(low,7200,61,1.79),rig:true};
   parts.podiumSatin={...comb(low,5120,61,.738),rig:true};
   parts.podiumRuff=ruffPatch(canine,field,.55);
   parts.podiumSpirals=woolSpirals(canine,field,.5);
 }
 // Each surface carries its centreline parameter. Hair roots interpolate
 // it barycentrically, including on the inside of the Jindo's curl.
 function tail(mesh,n,rows,count,scale){
   mesh.arc=Float32Array.from({length:mesh.data.length/6},(_,i)=>Math.floor(i/(n+1))/rows);
   return comb(mesh,count,53,scale);
 }
 function sweep(curl){
   return surface(20,32,(u,v)=>{
     const a=u*2*PI,b=4.48*v;
     if(!curl){
       const [z,dy,width,top,skirt]=catRow([[0,-.19,3.27,2.92,2.7],[3,.72,2.45,2.26,2.28],[6.1,1.74,2.28,2.15,3.32],[9.3,2.59,2.07,1.87,3.97],[12.8,3.32,1.82,1.56,3.48],[16.18,3.62,1.49,1.23,2.65],[19.46,3.25,1.02,.79,1.58],[21.55,2.4,.43,.4,.81],[22.38,1.79,.06,.05,.05]],v);
       const ca=cos(a),hair=Math.max(0,-ca)*Math.min(1,width*.69);
       return [-sin(a)*width,dy+ca*(ca<0?skirt:top)+.143*hair*sin(5*a+z),z+hair*.63];
     }
     const radius=6.31;
     const taper=Math.pow(Math.max(0,1-v**2.18),.71);
     const r=.119+(2.963+1.08*sin(v*3.87)+.201*sin(5*a+v*8)+.135*cos(7*a-v*6.1))*taper;
     const lift=(1.09-.12*cos(a))*r*cos(a);
     const sweep=1.63*v*v-.91*sin(v*4.6)+.17*sin(7*v);
     return [-r*sin(a)+sweep,radius*(1-cos(b))+lift*cos(b)+.56*v,6.92*sin(b)+1-lift*sin(b)];
   });
 }
 parts.curlTail=tail(sweep(true),20,32,3110,2.73);
 // Clipped poodle tail, tapering into the topknot without a separate ball.
 const plume=surface(32,36,(u,v)=>{
   const a=2*PI*u,[y,z,w,d]=catRow([[-1.5,.03,2.32,2.31],[1.1,2.66,2.07,2.54],[4.2,4.78,1.39,1.78],[7.34,6.01,1.33,1.54],[9.74,6.73,1.91,2.07],[12.28,7.01,3.13,3.14],[14.41,7.16,3.62,3.72],[16.37,7.43,2.98,3.03],[17.79,7.62,1.88,1.94],[18.35,7.62,.01,.01]],v);
   const lock=1+(.066*sin(8*a+y*1.9)+.055*sin(5*a-y*3.))*v;
   return [w*sin(a)*lock+.36*sin(v*6),y,z+cos(a)*d*lock];
 });
 parts.poodleTail=tail(plume,32,36,2124,1.83);
 parts.smallPlume=tail(coarseDog(plume,32,36,12,15),12,15,0,0);
 parts.goldTail=tail(sweep(false),20,32,3072,2.69);
 const whip=surface(14,28,(u,v)=>{
   const a=u*2*PI,t=2.06*v;
   const r=.077+1.499*(1-v**1.16)+.12*sin(PI*v)+1.019*Math.exp(-46*v*v);
   return [-r*sin(a),8.7*(1-cos(t))+r*cos(a)*cos(t),10.9*sin(t)-r*cos(a)*sin(t)];
 });
 parts.roniTail=tail(whip,14,28,712,.68);
 parts.smallWhip=tail(coarseDog(whip,14,28,8,14),8,14,0,0);
 parts.shortCurl=tail(coarseDog(sweep(true),20,32,10,16),10,16,0,0);
 parts.shortGold=tail(coarseDog(sweep(false),20,32,10,16),10,16,0,0);
 
 return parts;
}
function geometry(field,withDogs,boardOnly=false){
 const spindle=lathe([[-1,.012],[-.92,.44],[-.76,.69],[-.38,.94],[0,1],[.36,.9],[.72,.62],[.95,.27],[1,.01]],14);
 const parts={spindle,
  // The standalone tower map never draws pilots, plates or aircraft.
  ...(boardOnly?null:{
   brow:loft([[-10.6,.08,.08,.62],[-9.8,4.48,5.2,.9],[-8,7.85,8,.83],[-5,10.17,10.15,.65],[-1,11.05,10.83,.42],[3,10.7,10,.4],[6.5,9,8.6,.2],[9,6,5.6,-.2],[10.5,.08,.08,-.14]],28),
   snout:loft([[-16.9,.12,.1,-2.65],[-16,3.3,1.81,-2.5],[-14.5,5.1,3.01,-2.36],[-11.9,6,3.61,-2.19],[-9,6.4,4.8,-1.7],[-5.5,6.2,5.6,-1],[-3,.1,.1,0]],22),
   whip:surface(12,22,(u,v)=>{
     const a=u*PI*2,b=2.23*v,r=.052+1.68*(1-v*v);
     return [-r*sin(a),10.3*(1-cos(b))+r*cos(a)*cos(b),10.3*sin(b)-r*cos(a)*sin(b)];
   }),
   pointEar:surface(22,15,(u,v)=>{
     const a=2*PI*u,f=.006+.92*Math.pow(Math.max(.001,1-v),.66)*(.71+.49*sin(PI*v));
     const k=cos(a);
     return [f*sin(a),v*2-1,k*f+.78*f*Math.pow(Math.max(0,-k),4)-.43*v*v];
   }),
   floppy:lathe([[-1,.01],[-.95,.4],[-.83,.7],[-.59,.9],[-.2,1],[.25,.974],[.62,.86],[.85,.66],[.96,.37],[1,.01]],16),
   lock:surface(10,8,(u,v)=>{
     const a=u*PI*2,b=PI*(v-.5),k=(1+.14*sin(3*a+6*b)+.1*cos(5*a-4*b))*cos(b);
     return [k*sin(a),sin(b)+.09*k*cos(a+b*3),k*cos(a)];
   }),
   bib:surface(40,9,(u,v)=>{
     const a=u*PI*2,k=cos(a),point=Math.pow(Math.max(0,-k),6);
     const r=1.+.12*sin(PI*v)+.04*cos(5*PI*v+.48*sin(a*3));
     return [r*sin(a),v-(1-v)*point*1.67,r*k-.37*point*(1-v)];
   }),

  platter:lathe([[-1,.001],[-1,.7],[-.98,.78],[-.67,.88],[-.28,.96],[.38,.995],[.66,1],[.89,.995],[1,.98],[.96,.95],[.83,.92],[.36,.86],[.26,.83],[.26,.001]],96),
  hound:loft([[-21,.1,.1,2],[-19,5,6.1,2],[-15,8,10.3,1.9],[-10,9.5,11.2,1],[-5,9.1,9.8,.5],[0,8.3,8,.9],[6,7.7,7.7,1.4],[11,8.9,9,.9],[15,8.1,7.9,.4],[19,5.6,5.9,.2],[21,.1,.1,.1]]),
  }),
 skull:loft([[-12,.1,.2,-1],[-9,5.7,5.9,-.4],[-6,8,8.3,.4],[-2,9.9,9.7,.5],[3,9.7,10,.3],[7,8,8.6,0],[10,4.6,5,-1],[11,.1,.2,-1]]),
  ...(boardOnly?null:{
  fuselage:loft([[-1,.02,.02,0],[-.98,.7,.68,0],[-.88,.87,.9,0],[-.69,.96,1,0],[-.45,1,1,0],[-.16,.98,.98,0],[.05,.85,.81,0],[.57,.42,.46,.08],[.92,.13,.27,.18],[1,.04,.07,.18]],24),
  }),
 barrel:lathe([[-1,.001],[-1,.87],[-.91,.96],[-.8,1],[.8,1],[.96,.94],[1,.86],[1,.001]]),
 spire:lathe([[-1,.01],[-1,1],[-.91,1],[-.7,.74],[-.25,.5],[.4,.22],[1,.012]],16),
 bell:lathe([[-1,.001],[-1,1],[-.93,.94],[-.55,.79],[.06,.73],[.69,.7],[.92,.77],[1,.76],[1,.001]]),
 facet:lathe([[-1,.01],[-.44,.86],[.2,1],[.48,.82],[1,.01]],6),
 plume:lathe([[-1,.01],[-.7,.73],[-.3,1],[.2,.87],[.64,.5],[1,.012]],8),
  ...(boardOnly?null:{
 foil:surface(24,16,(u,v)=>{
    const a=u*2*PI,x=v*2-1,r=Math.sqrt(Math.max(.0001,1-x*x*.999)),h=.12+.88*r;
    return [x,r*(-sin(a)+.17*cos(a*2))+.78*x*x,cos(a)*h+Math.pow(x,2)*.43];
  }),
  }),
 cloth:surface(16,8,(u,v)=>[(u-.5)*(1.05+.95*v),.2*sin(u*PI*5+v*3)-v*v+.27*sin(v*5),-v-.08*cos(7*u)*v]),
 };
 return withDogs?coatsFor(field,parts):parts;
}
function sunlight(r){
 const dx=-.68,dz=-.46,d=hypot(dx,dz),l=hypot(1,d);
 const a=dx/d,b=dz/d;
 return [b/r,-a/l/r,-dx/l/r*.46,0,0,d/l/r,-1/l/r*.46,0,-a/r,-b/l/r,-dz/l/r*.46,0,0,0,0,1];
}
function ortho(w,h,pitch,span){
 const a=sin(pitch),b=cos(pitch),q=1/(span*3);
 return {matrix:[2/w,0,0,0,0,2*b/h,-a*q,0,0,-2*a/h,-b*q,0,0,0,0,1],
 eye:[0,a*span*10,b*span*10],sun:sunlight(span)};
}
function perspective(w,h,f,hor,height){
 const lift=1-2*hor/h;
 return {matrix:[2*f/w,0,0,0,0,2*f/h,0,0,0,-lift,-1.005,-1,0,lift*f-2*height*f/h,1.005*f-160,f],
 eye:[0,height,f],sun:sunlight(1050)};
}
// Spine runs along Z. Each closed section gives lateral and vertical radii
// plus a vertical offset from the shoulder line.
function loft(sections,segments=18){
 return surface(segments,sections.length-1,(u,v)=>{
  const s=v*(sections.length-1),j=Math.min(sections.length-2,Math.floor(s));
  const [z,w,h,l]=sections[j].map((x,i)=>x+(sections[j+1][i]-x)*(s-j));
  return [-sin(2*PI*u)*w,cos(2*PI*u)*h+l,z];
 });
}
// Coat, ear, muzzle, collar. Roni uses neutral black hair across every patch.
const coats=[
 [0x373333,0x2a2729,0x393637,0x208743],
 [0xefe9d8,0xe5dbc9,0xf6efdf,0x245287],
 [0x121318,0x111216,0x141519,0xc32221],
 [0xe2b178,0xe6ad70,0xeabf89,0xe69b22]
];
// Scale from the ground plane. Seated pilots share the cockpit seat pivot.
const stature=[1,1.17,.665,.935];
// At the same scale a puppy has a shorter loin, a broad forequarter
// and a shorter stride. Length is relative to the shared rib cage.
// Order matches coats: Olive, Dough, Roni, Cheddar.
const framesByBreed=[
 {lift:3.47,width:.924,loin:-.89,reach:9.32,spring:1.07,lag:.39},
 {lift:4.8,width:1.014,loin:2.31,reach:10.62,spring:.948,lag:.285},
 {lift:1.72,width:.846,loin:.27,reach:8.27,spring:.78,lag:.441},
 {lift:.39,width:1.064,loin:-1.84,reach:7.83,spring:.866,lag:.344}
];
// Height of each articulated topping over the scalp, sampled from its
// underside at five roll angles. The olive cluster bears off-centre.
// Columns follow the shared menu. Rows follow the companion IDs.
const crownFit=[
 [[10.06,10.06,10.06,10.06,10.07],[10.08,10.09,10.09,10.09,10.09],[8.21,8.21,8.24,8.22,8.14],[10.1,10.1,10.09,10.11,10.16],[10.13,10.13,10.13,10.13,10.13],[8.83,8.85,8.86,8.85,8.86]],
 [[7.13,7.06,7.04,7.06,7.13],[7.09,7.09,7.08,7.09,7.1],[6.48,6.17,5.94,6.08,6.29],[7.32,7.28,7.26,7.28,7.32],[6.98,6.97,6.96,6.97,6.98],[6.45,6.46,6.44,6.38,6.34]],
 [[10.07,10.05,10.04,10.05,10.07],[10.07,10.06,10.06,10.06,10.07],[8.63,8.27,8.28,8.24,8.14],[10.11,10.09,10.08,10.09,10.11],[10.12,10.1,10.1,10.1,10.12],[8.86,8.83,8.85,8.85,8.84]],
 [[8.77,8.75,8.74,8.75,8.77],[8.78,8.76,8.76,8.76,8.78],[7.37,7.13,7.06,7.01,6.93],[8.82,8.79,8.78,8.79,8.82],[8.82,8.8,8.79,8.8,8.82],[7.71,7.65,7.68,7.69,7.71]]
];
const settleHat=typeof matchMedia==="function"?matchMedia("(prefers-reduced-motion: reduce)"):null;
function dressCrown(g,breed,hat,phase){
 const D=window.ZDepth,food=D.hatIndex(hat);
 if(food<0)return;
 const still=settleHat?.matches;
 const k=still?0:sin(phase),u=2+2*k;
 const i=Math.min(3,Math.floor(u)),keys=crownFit[breed][food];
 const seat=keys[i]+(keys[i+1]-keys[i])*(u-i);
 // Roll around the point of contact. Preserve a little give in the
 // underside, with the same pivot during reduced motion.
 g.group(0,seat,1,0,.062*k,.085*k,.98,()=>D.garnish(g,food,phase,still?0:.038*cos(phase*2)));
}
function companion(g,id,phase,lead,seated,far,hat,pose,track,won=false){
 const size=stature[id]||1;
 g.group(0,seated?23*(1-size):0,seated?12.31-16*(1-size):0,0,0,0,size,
   ()=>pup(g,id,phase,lead,seated,far,hat,pose,track,won));
}
// In a standing pose the eyes lead a glance, the skull follows, and
// the shoulder loads before a paw can lift. Time is in seconds; each
// dog settles independently. No per-frame random state or integration.
// packGreeting: anticipation travels from the eyes to the ears, the
// neck and the shoulder. Neighbours answer on different beats. The
// response is driven only by elapsed time since the result appeared.
function packGreeting(rest,id,group){
 const {slot,t}=group;
 const lead=slot===1;
 const side=slot===0?1:slot===1?-.32:-1;
 const dt=t%8.7-[.43,0,.71,1.02][slot];
 const ease=x=>x<=0?0:x>=1?1:x*x*x*(10+x*(6*x-15));
 const pulse=(a,b,c,d)=>ease((dt-a)/(b-a))*ease((d-dt)/(d-c));
 const see=pulse(.08,.32,1.57,2.04);
 const listen=pulse(.16,.42,1.51,2.11);
 const turn=pulse(.24,.76,1.78,2.49);
 const weight=pulse(.36,.94,1.99,2.62);
 const answer=pulse(2.82,3.56,4.11,4.91);
 const base=[-.085,.129,-.101,.108][slot];
 rest.eyes+=side*(.137*see-.116*turn-.06*answer);
 rest.ear+=side*(.674*listen-.41*turn);
 const clearance=id===1&&(slot===0||slot===3)?.63:1;
 rest.head=clearance*(rest.head*(.73-.38*turn)+base+side*(.248*turn-.145*answer));
 rest.tilt=rest.tilt*.84+side*(id===1?.076:.162)*(listen-.72*answer);
 rest.nod+=(lead?.079:id===2?.137:-.063)*turn+.052*answer;
 rest.yaw=rest.yaw*.71+.031*side*(weight-.67*answer);
 rest.roll=rest.roll*.76+.012*side*weight;
 rest.follow+=side*.66*(listen-weight);
 rest.wag+=.31*weight+.117*answer;
}
function restGesture(id,clock,won){
 const period=[8.71,10.29,7.37,8.13][id];
 const t=clock-period*Math.floor(clock/period);
 const ramp=x=>x<=0?0:x>=1?1:x*x*x*(10+x*(6*x-15));
 const beat=(a,b,c,d,lead=0)=>ramp((t+lead-a)/(b-a))*ramp((d-t-lead)/(d-c));
 const j=id===1,r=id===2,g=id===3;
 const side=j||g?-1:1;
 const first=j?.87:g?.53:r?.79:.31;
 const span=j?.76:g?.61:r?.34:.59;
 const hold=j?2.26:g?1.94:r?2.22:1.78;
 const turn=lag=>beat(first,first+span,hold,hold+span+.21,lag);
 const second=r?3.18:j?3.76:g?3.27:2.94;
 const settle=lag=>beat(second,second+(r?.34:.63),second+(j?1.48:1.04),second+(j?2.31:1.63),lag);
 const gaze=turn(.18)-.87*settle(.146);
 const focus=turn(0)-.84*settle(0);
 const shoulder=turn(-.19)-.779*settle(-.143);
 const rebound=turn(-.16)-turn(.061)-.74*(settle(-.172)-settle(.05));
 const nose=beat(j?6.21:5.57,j?6.81:5.94,j?7.71:6.22,j?8.32:6.67);
 const ear=beat(first-.189,first-.046,first+.074,first+.393)-.83*beat(second-.15,second,second+.08,second+.32);
 // The terrier-sized pup checks a sound. The retriever lowers his
 // forequarters and later offers the opposite paw.
 const bow=g?beat(.81,1.58,2.08,2.73)*(won?1:.84):0;
 const shift=r?beat(.96,1.49,2.32,2.86):g?beat(4.04,4.56,5.36,5.98):0;
 const lift=r?beat(1.38,1.79,2.06,2.48):g?beat(4.49,4.87,5.14,5.57):0;
 const pawSide=r?1:-1;
 const lean=side*shoulder;
 const load=r?.64:g?.65:.91;
 const roll=.0189*load*lean+.021*shift*pawSide;
 const yaw=.022*lean+.032*shift*pawSide;
 const pitch=-(.012*turn(-.18)+.026*nose+.103*bow)+.024*shift;
 const energy=(won?1.09:1.);
 const spring=beat(.46,.81,2.18,2.89)+.82*beat(second,second+.43,second+.92,second+1.68);
 return {roll,yaw,pitch,bow,shift,lift,pawSide,nose,
   head:side*focus*(r?.335:g?.248:j?.309:.277)*energy,
   tilt:side*(g?.148:r?.168:j?.066:.154)*(focus+.33*rebound),
   nod:.063*turn(0)-.057*settle(0)-.269*nose-.207*bow+.119*shift,
   eyes:side*(.178*gaze-.153*focus),ear:side*ear,follow:side*rebound,
   wag:(won?.69:.31)+spring*(won?.477:.58)-.144*nose};
}
function pup(g,id,phase,lead,seated,far,hat,pose,track,won){
 const {add:A,group:G}=g;
 const [coat,ear,trim,silk]=coats[id]||coats[0];
 const olive=id===0,dough=id===1,roni=id===2,gold=id===3;
 // Run phase is supplied in radians at 16/s. Podium and cockpit use seconds.
 const idle=pose!==undefined,clock=idle?pose:seated?phase:phase/16;
 const form=framesByBreed[id],rise=form.lift,step=form.reach;
 // Parade sprint: a bounding gallop. Both hind paws push off close
 // together, then both fore paws land, with a flight phase between.
 // Stance is a shorter share of the cycle and each stride is longer,
 // so the paws stay locked to the deck at the higher ground speed.
 const gallop=!!g.gallop&&!idle&&!seated;
 const duty=gallop?.34:.44,reachK=gallop?1.55:1;
 const t=seated||idle?0:track!==undefined?track*PI*duty/(step*reachK):phase*[.86,.73,1.06,.93][id];
 const rest=idle&&!seated?restGesture(id,clock,won):null;
 if(rest&&g.greeting)packGreeting(rest,id,g.greeting);
 const inhale=clock*(rest?[3.04,2.67,3.87,3.43][id]:3.2)+id;
 const breath=sin(inhale+(rest?.143*sin(.7*clock+id):0)),sway=sin(clock*2.7+id);
 const fur=olive&&!far?35:34;

 
 // Opposite paws overlap during a trot. Compute compression from the
 // planted interval instead of bobbing every dog by the same sine wave.
 const moving=!idle&&!seated;
 const support=a=>{
   const cycle=a/(2*PI),u=cycle-Math.floor(cycle);
   if(u>=duty)return 0;
   const q=u/duty;
   return sin(PI*q)**2*(1+.182*sin(2*PI*q));
 };
 const left=moving?support(gallop?t+PI:t):0,right=moving?support(gallop?t+PI+.55:t+PI):0;
 const rearLeft=moving?support(gallop?t:t+PI-form.lag):0,rearRight=moving?support(gallop?t+.55:t-form.lag):0;
 const fore=left+right,rear=rearLeft+rearRight;
 const compression=.596*fore+.404*rear;
 const transfer=moving?(.58*(left-right)+.42*sin(t-.175)):0;
 // In the gallop the body rises once per stride (the flight) and rocks
 // nose-down onto the fore paws, nose-up as the hind legs drive.
 const bodyY=seated?0:rise+(idle?.18*breath-(rest?1.51*rest.bow+.146*rest.shift+.218*rest.nose:0):
   gallop?form.spring*(2.1-1.35*compression+.9*sin(t-.9)):form.spring*(1.353-1.561*compression-.243*cos(2*t-2.64)));
 const roll=rest?rest.roll+.0048*sway:idle?.013*sway:.033*transfer;
 const pitch=rest?rest.pitch+.005*breath:idle?.009*breath:gallop?.075*sin(t+.35)+.03*(rear-fore):.021*sin(2*t-.18)+.022*(rear-fore),yaw=rest?rest.yaw:.023*sin(t);
 const skin=(olive?2:0)+(idle||seated?39+.2*(1+breath):40+(t/(2*PI)%1)*.4);
 const width=form.width;
 let bank,heading,nod,tailSwing;
 // The body rides on the gait. Paw contacts remain in ground space.
 G(0,bodyY,0,pitch,yaw,roll,1,()=>{
  if(seated){
    // Fold the chest behind the coaming. The hindquarters are below the seat.
    A("seatChest",coat,0,0,0,width,1,1,0,0,0,fur);

  }
  if(!seated){
   const wave=idle?clock*(dough?4.69:gold?7.14:roni?8.51:5.94)+id+.369*sin(clock*2.6+id):t*.86+id;
   const wag=(dough?.212:olive?.259:roni?.38:.418)*sin(wave)*(rest?rest.wag+.092*sway:idle?.841+.37*sway:1);
   tailSwing=wag;
   const tailCode=34+.4*((wave/(PI*2))%1);
   // The dock continues the line of the sacrum. Most of the arc starts
   // beyond it. Leave the root inside the haunch even on a tight turn.
   const tailPose=[wag,idle?.067*sin(wave-.61):.113*cos(t*2-.4),0];
   G(0,dough?25.19:olive?25.77:roni?26.14:25.84,(dough?14.94:15.53)+form.loin,
       (roni?.09:gold?-.253:-.35)-.025*cos(t*2),.29*wag,.081*wag,1,()=>{
    if(dough){
     A(far?"shortCurl":"curlTail",coat,0,0,0,1,1,1,.03,0,0,tailCode,tailPose);
    }else if(olive){
     A(far?"smallPlume":"poodleTail",coat,0,0,0,1,1,1,.08,0,0,tailCode,tailPose);
    }else if(roni){
     A(far?"smallWhip":"roniTail",coat,0,0,0,1,1,1,-.13,0,0,tailCode,tailPose);
    }else{
     A(far?"shortGold":"goldTail",coat,0,0,0,1,1,1,.31,0,0,tailCode,tailPose);
    }
   });
  }
  const headTilt=rest?rest.tilt+.016*sway-.64*roll:idle?.093*sin(clock*1.7+id*1.6)+(won?.114:.07)*sway:-.059*sin(t);
  const look=idle?.136*sin(clock*1.75+id)+(won?.096*Math.tanh(2.4*sin(clock*1.27+id)):0):seated?1.48+.49*sin(phase*.83):.12*sin(t*.5)+(lead?.12:0);
  // Attentive pauses alternate with small independent reactions. The
  // pilot follows the cockpit heading and the runners look along the road.
  const listen=idle?.5+.5*Math.tanh(2.86*sin(.98*clock+id*1.27+.83)):0;
  const interest=idle?[.11,-.206,.276,-.265][id]*(.25+.75*listen):0;
  bank=headTilt;
  heading=rest?rest.head+.22*look+.126*interest:look+interest;
  nod=(won?.14+.043*sway:idle?.067:-.031)-.043*cos(2*t)+.032*breath;
  if(moving)nod+=.063*(compression-.51)-.63*pitch;
  if(rest){
    // Bring the muzzle below the eye line when addressing the player.
    // Ease towards the original tuck while the nose follows the ground.
    const level=dough?.214:roni?.225:gold?.261:.211;
    nod=(won?.134:.086)-level*(1.-.61*rest.nose)+rest.nod+.023*breath-.32*pitch;
  }
   else if(idle)nod+=[.163,.155,.214,.19][id]*(.329+.671*listen);
  G(0,(gold?35.6:36.31)+.31*breath,-18.2,nod,heading,headTilt,roni?.91:gold?.975:dough?.834:.93,()=>{
    portraitHead(g,id,clock,t,idle,far,breath,sway,fur,won,rest);
    if(hat)dressCrown(g,id,hat,phase);
    if(seated){
     A("ring",0x392516,0,4,0,10.6,6,10.5);
     for(const s of [-1,1]){
       A("barrel",0x996335,s*4.7,8.65,-5,4.95,1.04,4.2,-.62,0,-s*.21,1);
       A("ball",0x314656,s*4.7,9.45,-5.8,4.1,1.18,3.5,-.62,0,-s*.21,1);
     }
    }
  });
  neckwear(g,id,silk,t,far,lead,seated,idle?clock*2.7+id:2*t);
 });
 if(!seated)stride(g,coat,trim,fur,t,bodyY,width,idle,far,rise,pitch,yaw,roll,skin,silk,dough||roni,id,[heading,nod,bank,tailSwing,breath],rest);
}
function portraitHead(g,id,clock,t,idle,far,breath,sway,fur,won,rest){
 const {add:A,group:G}=g,[coat,ear,trim]=coats[id];
 const o=id===0,j=id===1,r=id===2,b=id===3;
 // Result screen on phones and tablets: same parts at phone resolution.
 const lean=lite&&g.podium&&!far;
 const snout=j?1.174:r?.761:b?.914:.975;
 const oscillation=idle?clock*(won?4.9:2.9)+id:t*2-.58;

 const eh=canineLandmarks[id][3];
 // Seat the jaw, gums, teeth and tongue together under the lifted lip.
 const drop=j?.306:r?-.068:b?.492:.204;
 const jawScale=j?.94:r?.767:b?1.074:.937;
 const puff=.5+.5*sin(clock*(r?8.8:b?7.6:6.6)+id);
 // A pause in panting lets the tongue withdraw before the jaw closes.
 const pause=.5+.5*Math.tanh(3.14*(sin(clock*(1.16+.093*id)+id*1.86)-.44));
 const pant=(won?[.783,.659,.616,.882][id]*(1-.876*pause):idle?[.106,.701,.091,.236][id]*(1-.912*pause):[.748,.846,.676,.816][id]);
 const gape=pant*(.887+.197*puff);
 const flow=[(idle?.31:1)*sin(oscillation+.81),(idle?.23:.94)*cos(oscillation),gape];
 const show=Math.min(1,Math.max(0,(gape-.297)/.471));
 const tongue=show*show*(3-2*show);
 const cycle=(clock+id*.83+1.23)%3.81;
 const lid=Math.max(0,Math.min(1,cycle<.09?cycle/.09:1-(cycle-.109)/.147));
 const blink=lid*lid*(3-2*lid);
 G(0,0,0,0,0,0,1,()=>{
   // One byte for the blink and one for a slower brow response. Reuse
   // the fractional material field without changing the batch layout.
   const f=(clock+.73*id)*[.91,.79,1.08,.856][id];
   const focus=f-6.14*Math.floor(f/6.14);
   const lift=(when,span)=>Math.exp(-(((focus-when)/span)**2));
   const alert=(idle?1:.53)*(.71*lift(.93,.32)+.89*lift(2.74,.55)+.49*lift(4.65,.36));
   const expression=(256*Math.round(blink*255)+Math.round(255*alert))/131072;
   A((far?"crowd":lean?"podiumHead":"head")+id,coat,0,0,0,1,1,snout,0,0,0,fur+expression,flow);
   const hinge=gape*(j?.277:r?.316:b?.294:.288);
   G(0,-4-drop,-6*snout,-hinge,0,0,1,()=>{
     A(far?"smallChin":"chinDog",j?coat:trim,0,4,6*snout,jawScale,1,snout,0,0,0,fur+.4*gape);
   });
   if(!far)A(lean?"podiumPalate":"palateDog",0x251619,0,-drop,0,jawScale,1,snout,0,0,0,38+.4*gape,[snout,sin(hinge),cos(hinge)]);
   else A("smallMouth",0x1c1315,0,1.44*gape+.299-drop,.234,(j?.923:r?.826:b?.996:.952)*(.87+.137*gape),1+.507*gape,snout,0,0,0,38.32);
   // The mouth rolls open over the mandibular hinge. Seat the root
   // against the lower incisors and slide the blade as the animal pants.
   if(tongue>.001){
     const bounce=idle?sin(clock*6.6+id):cos(2*t-.35);
     const exhale=idle?cos(clock*6.6+id):sin(2*t-.35);
     const reach=(r?.827:j?1.03:b?1.003:.92);
     const extension=.186+.814*tongue;
     const lipY=-4.02-drop-9.54*snout*sin(hinge);
     const lipZ=-6.-9.79*cos(hinge);
     const bow=lipY-.161+.087*bounce*tongue;
     A(far?"smallTongue":"tongueDog",r?0xa35761:b?0xb9656d:0xb15e68,
       .079*sway*tongue,bow,(lipZ+2.043-2.857*tongue)*snout,
       (r?.741:j?1.012:b?1.074:.917)*(.777+.223*tongue),
       (.389+.613*gape)*reach,.938*snout,
       .077+.043*puff,-.016*sway,.031*sway,
       44+.4*(.5+.24*bounce+.18*sway),[sway,exhale,extension]);
   }
   // Two short inhalations at rest, a shallower flare while panting.
   // Pack the nose id and respiratory excursion in the existing material.
   const sniffClock=clock*2.07+id*2.11;
   const sniff=Math.pow(Math.max(0,sin(sniffClock)),5)*(.58+.42*cos(clock*15.3+id));
   const flare=(.153+.647*sniff+.172*(.5+.5*breath))*(1-pant)+pant*(.22+.627*(1-puff));
   const saddle=rhinarium[id];
   A((far?"smallLeather":lean?"podiumLeather":"leather")+id,0x151315,0,saddle[1],saddle[2]*snout,saddle[3],saddle[4],saddle[5],.108,0,0,37+id*.1+.044*flare);
// Fast shifts between fixations, followed by a smaller settling motion.
   // Compute the point of interest once for both eyes in head coordinates.
   const cycleLook=focus;
   const land=(at,span)=>{
     const v=Math.min(1,Math.max(0,(cycleLook-at)/span));
     return v*v*(3.-2.*v);
   };
   const left=land(.57,.103)-land(1.33,.147);
   const right=land(2.06,.122)-land(3.65,.123);
   const near=land(4.32,.104)-land(5.352,.175);
   const tilt=idle?1:.49;
   const attention=tilt*(.199*left-.181*right+.079*near);
   // A brief overshoot on acquisition decays during fixation. Apply
   // it before mirroring the gaze so both eyes track a single point.
   const catchUp=(at,span)=>{
     const elapsed=(cycleLook-at)/span;
     return elapsed<=0||elapsed>=2?0:sin(PI*.5*elapsed)**2;
   };
   const saccade=catchUp(.607,.076)-catchUp(1.373,.097)-catchUp(2.105,.088)+catchUp(3.686,.082);
   const settle=.021*saccade+.005*sin(7.48*clock+.71*id)+.004*sin(4.92*clock);
   const glance=(rest?.271*attention-rest.eyes:attention)+settle-.025*sway;
   const lookUp=tilt*(.071*left+.047*right-.095*near)+.021*breath+(rest?.087+.039*rest.nose:won?.074:.014);
   // Project the two eye centres on the same near or far target.
   const [eyeX,,eyeW]=canineLandmarks[id];
   const distance=idle?135-tilt*near*77:224;
   const vergence=Math.atan2(eyeX,distance)*(b?1.21:j?1.36:1.12)/eyeW;
   for(const s of [-1,1]){
     A((far?"smallEye":"canthus")+id,coat,0,0,0,s,1,snout,0,0,0,43+blink*.4,[s*glance-vergence,lookUp,eh]);
     if(!far&&s>0){
       A("whiskers"+id,r?0x524e54:j?0xbcb4aa:b?0xae9676:0x746861,0,0,0,1,1,snout,0,0,0,38+id*.1,flow);
     }
     const twitch=.204*Math.pow(Math.max(0,cos(clock*2.4+s+id*2.3)),18);
     if(r||j){
       const listen=.061*sin(clock*3.14+.61*s+id)+.029*sway;
       const turn=.086*sin(t-.44)+twitch+listen+(rest?.149*Math.max(0,-s*rest.ear):0);
       const bank=.072*sin(t-.82)+.51*twitch-.53*listen;
       G(s*(j?5.61:5.47),j?4.13:4.44,.71,-.066,-s*(j?.37:.431),-s*(r?.448:.107),1,()=>{
         A(far?"smallEar":lean?"podiumShell":"shellDog",ear,0,0,0,s*(r?5.16:4.35),r?11.68:10.79,j?6.13:5.56,0,0,0,45,[turn,bank,flow[1]]);
       });
     }else{
       // Keep the base embedded in the temple. Flex increases down the pinna.
       const impulse=idle?(won?.049:.031)*sway+.048*twitch+(rest?.097*s*rest.follow:0):.142*cos(t*2-.85+s*.33);
       const height=b?6.48:9.17;
       const spread=.037+(idle?.019:.082)*sin(oscillation-.77+s*.41)+(rest?.051*Math.max(0,-s*rest.ear):0);
       const drop=b?.041*s+.72*impulse:impulse;
       G(s*(b?6.08:5.79),b?5.81:8.46,b?-1.06:-1.07,.06+drop,-s*(b?.092:.14),s*(b?.69*spread:spread),1,()=>{
         A(b?(far?"foldEar":lean?"podiumRetriever":"retrieverEar"):(far?"wingDog":lean?"podiumFringe":"fringeDog"),ear,0,-height,0,s*(b?3.67:4.14),height,b?4.99:5.47,0,0,0,fur,flow);
       });
     }
   }
 });
}
function neckwear(g,id,silk,t,far,lead,seated,flutter){
 const {add:A,group:G}=g;
 if(id===0&&!far){
    A("threadDog",0x315541,0,0,0,1,1,1,0,0,0,46);
    // Lite result screen: every other bead, slightly larger, keeps the strand reading as beaded.
    const step=lite&&g.podium?2:1,grow=step>1?1.18:1;
    for(let j=0;j<28;j+=step){
      const turn=j*2*PI/28,a=turn+.032*sin(2*turn);
      const [x,y,z]=necklace(a);
      A("ball",j%3?0x17643c:0x2a6749,x,y,z,(.839+.024*cos(j*5.3))*grow,(.812+.068*sin(j*3.4))*grow,(.805+.052*cos(j*2.6))*grow,0,a,.023*sin(j),36+.197*(1+sin(j*7.26)));
    }
 }
 if(id===3){
    if(seated)A(far?"tinyBand":"silkBand",silk,0,0,0,1,1,1,0,0,0,46);
    const [x,y,z]=collarPoint(PI,-.741,.47,1.064);
    G(x,y-.158+.071*sin(2*t-.31),z-.118,-.197+.086*sin(t-.48),.021,.056*sin(t-.31),1,()=>{
      for(const s of [-1,1])A(far?"smallRibbon":"ribbonDog",silk,0,0,0,s,s>0?.971:.913,1,.099+.064*sin(flutter+.334*s),s*.142,s*(.121+.051*sin(flutter+s)),46+.2*(1+sin(flutter+.89*s)));
      if(!far&&!seated)for(const s of [-1,1]){
        const swing=.114*sin(flutter-.41+s*.47);
        A("bowEnd",silk,.14*s,-.41,.071,s,s<0?.964:.87,1,.164+swing,-s*.18,s*(.26+swing),46+.2*(1+sin(flutter-1.45+.68*s)));
      }
      A(far?"tinyKnot":"knot",0xe1952a,0,.014,-.39,1,1,1,.054,.19,-.118,46);
    });
 }
 const size=id===2?.937:id===3?1.035:1;
 G(0,28.32,-14.96,-.24,0,.026*sin(t),size,()=>{
  if(id===2||id===1){
    if(seated)A("kerchief",silk,0,0,0,7.69,1.59,9.27,0,0,.026,46);
  }else if(id===0&&far)A("ring",silk,0,0,0,7.52,4,8.72,0,0,0,46);
  if(lead&&id!==0)for(const s of [-1,1])A("cloth",silk,s*1.58,1.64,7,s<0?3.47:2.83,2.52,s<0?16:12,.23+.14*cos(t+s),PI+s*.25,s*.19,38);
 });
}
// Front elbows trail the shoulder, rear knees lead the hip. All feet are in deck space.
function stride(g,coat,trim,fur,t,lift,width,idle,far,rise,pitch,yaw,roll,skin,silk,bib,id,occluders,rest){
 const {add:A}=g,lower=[],upper=[],form=framesByBreed[id];
 const gallop=!!g.gallop&&!idle,duty=gallop?.34:.44,reachK=gallop?1.55:1,archK=gallop?1.35:1;
 for(const s of [-1,1])for(const rear of [true,false]){
   const theta=gallop?t+(s>0?.55:0)+(rear?0:PI):t+(s>0?PI:0)+(rear?PI-form.lag:0);
   const u=((theta/(2*PI))%1+1)%1,swing=u>=duty,k=swing?(u-duty)/(1-duty):0;
   // Flex the wrist during recovery, then stretch for landing.
   // The contact interval is linear in distance for every dog.
   const offer=rest&&!rear&&s===rest.pawSide?rest.lift:0;
   const arch=idle?offer*(id===2?.92:1.02):archK*sin(PI*k)**2*(1.+(rear?.142:.213)*sin(2*PI*k));
   const travel=idle?0:swing?cos(PI*k)+.405*sin(PI*2*k):2*u/duty-1;
   const q=u/duty;
   const balance=rest?-s*(roll*8.7+(rear?-.102:.137)*yaw*32.)+(rear?1:-1)*pitch*3.9:0;
   const load=idle?Math.max(.035,Math.min(.946,.5+balance-.54*offer)):swing?0:sin(PI*q)**2*(1.+.182*sin(2.*PI*q));
   const back=rear?1:-1,baseZ=rear?12+form.loin:-12.3;
   const x=s*width*(rear?4.99:5.15);
   const reach=idle?0:gallop?.8*sin(theta-.5*PI):rear?s*sin(t-form.lag):s*sin(t);
   const rootX=x+baseZ*yaw-20*roll;
   const rootZ=baseZ+back*reach*1.39+20*pitch-x*yaw;
   const rootY=20+lift+x*roll-baseZ*pitch-.761*load-.52*back*reach;
   // Four stable paw prints, not the same diagonal for every breed.
   // Only a released paw is allowed to move forward in ground space.
   const plant=rear?[1.63,3.06,-1.87,-1.18][id]:[-2.96,1.94,-1.79,1.32][id];
   const stance=rear?[.32,1.11,-.15,.57][id]:[-.79,-.48,.08,-1.87][id];
   const footZ=baseZ+(idle?plant*s+stance:form.reach*reachK*travel)+back*.72-(id===2?2.51:3.19)*offer;
   const footY=2.42+(rear?5.09:5.89)*(id===3?.785:id===2?.914:id===0?1.037:1)*arch;
   const dy=footY-rootY,dz=footZ-rootZ,len=hypot(dy,dz);
   const segment=10.21+.46*rise;
   // A soft bend avoids snapping at full extension. Upper limb volume follows the load.
   const gap=segment*segment-len*len*.25;
   const bend=back*Math.sqrt(1.12+.5*(gap+hypot(gap,7)))*(idle?(rear?.503:.249):rear?.615:.432)
     *(1.+(rear?.154:.19)*arch);
   const half=(rootY+footY)*.5;
   const kneeY=half+.14*dy*Math.tanh(-bend*dz/(.14*dy*len));
   const kneeZ=(rootZ+footZ)/2+bend*dy/len-.749*offer;
   const kneeX=(x+rootX)*.5+s*((id===3?.293:.194)+arch*(id===3?.783:.46)+.146*load);
   if(g.deck&&arch<.91){
     const contact=Math.round((118+51*load)*(1-arch)**2);
     A("groundShade",contact<<16,x,.16,footZ-1.47,4.1+arch,1,5.21+arch,0,0,0,47);
   }
   lower.push(footY-lift,footZ,kneeY-lift,kneeZ);
   upper.push(rootY-lift,rootZ,kneeX/width,rootX/width);
 }
 if(g.deck)A("groundShade",0x390000,0,.144,-1,13*width,1,27,0,0,0,47);
 // The roll magnitude is always below 0.04 radians. Pack the breed
 // index in its integral part for the skin, nails, ruff and neckcloth.
 const controls=[pitch,yaw,roll+id,...lower,...upper,lift];
 controls.occluders=occluders;
 // Result screen on lite devices: lighter trunk, and no nails (a few pixels at phone size).
 const lean=lite&&g.podium&&!far;
 A(far?"packBody":lean?(width<.9?"podiumSatin":"podiumBody"):width<.9?"satinBody":"wholeBody",coat,0,lift,0,width,1,1,0,0,0,skin,controls);
 if(!far&&!lean)A("nails",coat,0,lift,0,width,1,1,0,0,0,skin,controls);
 if(!far&&width>.9)A(id===0?(lean?"podiumSpirals":"spirals"):lean?"podiumRuff":"ruff",coat,0,lift,0,width,1,1,0,0,0,skin,controls);
 if(id===3)A(far?"lightBand":"boundBand",silk,0,lift,0,width,1,1,0,0,0,skin,controls);
 if(bib)A(far?"packScarf":"fittedScarf",silk,0,lift,0,width,1,1,0,0,0,skin,controls);
}
// Each game gets one shared offscreen WebGL2 context. The existing 2D canvas
// composites the live colour buffer immediately, retaining native HUD and input.
if(typeof document==="undefined"){
 // The parade worker needs the same mesh profiles and camera, not DOM assets.
 window.ZDepth={lite,perspective,packShapes:()=>geometry(true,true),fieldShapes:()=>({...geometry(true,false),...ZRelief.shapes(surface,lathe,loft)})};
 return;
}
const depthURL=new URL(document.currentScript.src);
const artPath=new URL(".",depthURL);
// The home gallery shares one renderer across games, including food and the valley.
// Only the standalone board can safely omit those materials for its entire lifetime.
const defenseOnly=document.documentElement?.dataset?.play==="zizzan-time-defenders";
let meshJob,pack;
function stopMeshes(){
 if(!meshJob)return;
 clearTimeout(meshJob.timer);
 meshJob.worker.terminate();
 meshJob=null;
}
function preparePack(){
 if(!window.Worker||!window.OffscreenCanvas)return;
 try{
   const url=new URL("parade-worker.js",depthURL);
   url.search=depthURL.search;
   url.searchParams.set(lite?"lite":"hq","1");
   const worker=new Worker(url);
   const job=meshJob={worker,timer:setTimeout(stopMeshes,45000)};
   const finish=e=>{
     if(job!==meshJob)return;
     if(e.data?.shapes?.whiskers0)pack=e.data.shapes;
     else e.preventDefault?.();
     if(qa)stats.packWorker=!!pack;
     stopMeshes();
   };
   worker.onmessage=worker.onmessageerror=worker.onerror=finish;
   worker.postMessage({pack:true});
 }catch{stopMeshes();}
}
const fleece=new Image();
const dogFur=new Image();
function loadCoats(){
 if(fleece.src)return;
 fleece.src=new URL("fleece.png",artPath);
 dogFur.src=new URL("coats.png",artPath);
}
const pantry=defenseOnly?null:new Image();
if(pantry)pantry.src=new URL("oven.png",artPath);
const atlas=new Image();
atlas.src=new URL("materials.png",artPath);
let canvas,gl,broken=false,lost=false;
let held=null,heldCtx=null,heldKey="",heldAt=-1e9,heldTime=NaN;
// The renderer reads shadowEvery on every frame (numeric coercion), but keeps
// its own copy of the options. A small object lets each scene set the
// cadence: lite result screen every third frame (slow idle poses, fixed
// camera), other lite scenes every other frame, desktop every frame. Any
// light, viewport or clock jump still forces a fresh map in the renderer.
let shadowStride=lite?2:1;
const shadowEvery={valueOf:()=>shadowStride};
// frames counts every picture handed to the 2D canvas (as before); drawn is
// the real 3D renders and held the reused copies, so frames=drawn+held.
const stats={frames:0,drawn:0,held:0,steps:0,fallbacks:0,mode:"idle",error:null,lite};
const qa=new URLSearchParams(location.search).has("qa");
// Light-device pixel budget for the scenery passes. ?quality=eco|balanced|sharp
// pins a tier for QA; default is balanced, which aims for at least one
// colour pixel per CSS pixel (phone 0.48-0.55 MP, tablet 0.78-0.90 MP).
// Without a pinned tier the pace is judged in 45/90-frame windows: two slow
// windows in a row step down to eco, several fast ones in a row step back
// up. A drop soon after a rise doubles the wait before the next rise, so
// the buffer is resized rarely and never per frame.
const pinned=(()=>{try{const v=new URLSearchParams(location.search).get("quality");return ["eco","balanced","sharp"].includes(v)?v:null;}catch(e){return null;}})();
const tablet=(()=>{try{return Math.min(screen.width,screen.height)>=600;}catch(e){return false;}})();
let tier=pinned||"balanced";
const pace={n:0,sum:0,last:0,name:"",slow:0,fast:0,need:4,rose:-1e9};
stats.quality=tier;
function liteBudget(css){
 // The head and eye materials are fill bound, so colour pixels are the
 // main GPU cost on phones. Balanced stays close to the budget that ran
 // smoothly before; sharp keeps the higher figures for QA.
 if(tier==="eco")return tablet?480000:320000;
 if(tier==="sharp")return tablet?1150000:720000;
 return tablet?Math.min(700000,Math.max(600000,css)):Math.min(460000,Math.max(400000,css));
}
function watchPace(name){
 if(pinned||!lite||name==="pups")return;
 const now=performance.now(),dt=now-pace.last;pace.last=now;
 // New scene or a stall (tab switch, loading): restart with a warm-up.
 if(name!==pace.name||dt>250){pace.name=name;pace.n=-40;pace.sum=0;pace.slow=pace.fast=0;return;}
 if(++pace.n<=0)return;
 pace.sum+=dt;
 // React to a slow mobile action scene early, but use full windows to recover.
 if(pace.n<(tier==="balanced"?45:90))return;
 // dt is the display cadence (real and reused frames alike), so 34 ms
 // means the whole game fell under 30 and 24 ms means it has headroom.
 const avg=pace.sum/pace.n;
 pace.n=0;pace.sum=0;
 if(qa)stats.pace=Math.round(avg*10)/10;
 if(tier==="balanced"){
  pace.slow=avg>27?pace.slow+1:0;
  if(pace.slow<2)return;
  tier="eco";stats.quality="eco-auto";
  pace.need=now-pace.rose<60000?Math.min(32,pace.need*2):4;
 }else{
  pace.fast=avg<20?pace.fast+1:0;
  if(pace.fast<pace.need)return;
  tier="balanced";stats.quality="balanced";pace.rose=now;
 }
 // One resize: skip the hitch it causes before judging again.
 stats.steps++;pace.slow=pace.fast=0;pace.n=-40;
}
function frame(ctx,name,x,y,w,h,time,camera,paint){
 if((pantry&&(!pantry.complete||!pantry.naturalWidth))||broken||lost||!window.PupGL||!atlas.complete||!atlas.naturalWidth)return false;
 try{
  if(!canvas){
   canvas=document.createElement("canvas");
   canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();stopMeshes();pack=null;gl=null;lost=true;stats.mode="lost";});
   canvas.addEventListener("webglcontextrestored",()=>{gl=null;lost=false;});
  }
  if(!gl){
   // Normal mini-games paint their dogs as sprites. Keep both coat programs
   // for the optional 3D pack and for viewers sharing this renderer.
   const withDogs=!(name==="parade"&&window.ZDepth.paintedPack ||
                    name==="flight"&&window.ZDepth.paintedPlane ||
                    name==="defense"&&!/[?&]pack3d\b/.test(location.search));
   if(qa)stats.coatPrograms=withDogs?2:0;
   if(withDogs){
     loadCoats();
     if(!fleece.complete||!fleece.naturalWidth||!dogFur.complete||!dogFur.naturalWidth)return false;
   }
   gl=PupGL.create(canvas,{asyncCompile:!withDogs||name==="parade",sceneryOnly:!withDogs,atlas,pantry,dogFur:withDogs?dogFur:null,fleece:withDogs?fleece:null,transparent:true,aa:!lite,shadowSize:lite?512:768,reflectScale:lite?.34:.5,shadowEvery,fragments:materialShaders(name!=="pups",withDogs),programFor:dogProgram,
     buildShapes:()=>({...(pack||geometry(name!=="pups",withDogs,defenseOnly&&name==="defense"&&!withDogs)),...(defenseOnly?null:ZKitchen()),...ZRelief.shapes(surface,lathe,loft,name==="defense"&&!withDogs)})});
   if(!gl){broken=true;stats.mode="canvas";return false;}
   if(gl.pending){if(withDogs&&name==="parade")preparePack();return false;}
  }
  if(gl.lost())return false;
  if(gl.pending){
    if(meshJob)return false;
    const ready=gl.poll();
    pack=null;
    if(!ready)return false;
    gl=ready;
  }
  // Phones render fewer pixels. The 2D canvas scales the colour buffer up.
  // Light devices: budget from the displayed CSS area, so a tablet at
  // 1024x768 renders about one colour pixel per CSS pixel.
  watchPace(name);
  const ink=Math.abs(ctx.getTransform().a);
  const budget=lite?liteBudget(w*h*(ink/(window.devicePixelRatio||1))**2):615000;
  if(qa)stats.budget=budget;
  const scale=name==="pups"?Math.min(lite?1.15:1.58,Math.sqrt((lite?760000:1860000)/(w*h))):Math.min(lite?1.5:2.5,Math.max(lite?.75:.87,ink*(lite?1:1.37)),Math.sqrt(budget/(w*h)));
  const cw=Math.ceil(w*scale),ch=Math.ceil(h*scale);
  // Light devices: the 3D layer runs at up to 30 frames a second while the
  // game, buttons and effects keep the display rate. In between, the last
  // finished picture is drawn again from a small 2D copy.
  const hold=lite&&name!=="pups";
  const key=name+"|"+cw+"x"+ch;
  const now=performance.now();
  if(hold&&held&&heldKey===key&&now-heldAt<28&&!(Math.abs(time-heldTime)>.25)){
    ctx.drawImage(held,x,y,w,h);
    stats.frames++;stats.held++;stats.mode=name;
    return true;
  }
  if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;}
  shadowStride=lite?(camera.podium?3:2):1;
  paint(gl);
  if(qa){
    stats.scenery=camera.scene?"valley":"highland";
    stats.travel=camera.travel||0;
    stats.region=camera.region||0;
  }
  gl.draw(0,0,0,time,camera);
  if(gl.lost())return false;
  if(hold){
    if(!held){held=document.createElement("canvas");heldCtx=held.getContext("2d");}
    if(held.width!==cw||held.height!==ch){held.width=cw;held.height=ch;}
    else heldCtx.clearRect(0,0,cw,ch);
    heldCtx.drawImage(canvas,0,0);
    heldKey=key;heldAt=now;heldTime=time;
    ctx.drawImage(held,x,y,w,h);
  }else ctx.drawImage(canvas,x,y,w,h);
  stats.frames++;stats.drawn++;stats.mode=name;
  return true;
 }catch(err){
  stopMeshes();pack=null;
  if(gl&&gl.pending)gl.dispose();
  gl=null;
  stats.error=String(err);stats.fallbacks++;broken=true;stats.mode="canvas";
  console.warn("3D layer unavailable",err);
  return false;
 }
}
const img=new Image(),variant=new Image(),portraits=new Image();
const roni=new Image();
roni.src=new URL("../parade/art/g/dog_roni_1.webp",artPath);
// Keep Olive's atlas portrait if the village art is offline or still loading.
if(/\/(?:pups|time-defenders)\//.test(location.pathname)){
 const olive=new Image();
 olive.onload=()=>document.documentElement.classList.add("olive-ready");
 olive.src=new URL("../village/olive_sit.webp",artPath);
}
// At this size each HUD portrait uses at most one 256px cell. Keep full art for high resolution.
const smallPortraits=document.documentElement.hasAttribute("data-hud-portraits")&&
 !new URLSearchParams(location.search).has("hq")&&Math.max(innerWidth,innerHeight)*(window.devicePixelRatio||1)<=2560;
function loadPortraits(small){
 portraits.src=new URL(small?"wildlife-hud.webp":"wildlife.png",artPath);
 portraits.decode().then(()=>{
  const root=document.documentElement;
  if(small)root.style.setProperty("--hud-portraits",'url("'+portraits.src+'")');
  root.classList.add("field-ready");
 }).catch(()=>{if(small)loadPortraits(false);});
}
loadPortraits(smallPortraits);
const route=location.pathname.includes("parade")?"springs":location.pathname.includes("pups")?"gorge":"meadow";
function loadFallback(){
img.src="../quest/"+route+".png";

}
let cache=null,cacheKey="";
function landscape(ctx,w,h,index=0,tilt=0){
 // The existing playable canvas scene stays visible while WebGL links.
 if(gl&&!gl.pending&&!lost&&!broken)return true;
 if(!img.src)loadFallback();
 if(index>0&&route!=="gorge"&&!variant.src)variant.src="../quest/"+(route==="meadow"?"highlands":"journey")+".png";
 if(!img.complete||!img.naturalWidth)return false;
 const alt=index>0&&variant.complete&&variant.naturalWidth>0;
 const key=[w,h,index,alt].join("-");
 if(cacheKey!==key){
  cache=document.createElement("canvas");
  cache.width=w;cache.height=h;
  const c=cache.getContext("2d"),field=route==="meadow";
  let sx=0,sy=0,sw=img.naturalWidth,sh=img.naturalHeight,plate=img;
  if(alt&&field){
   plate=variant;sw=plate.naturalWidth/2;sh=plate.naturalHeight;
   sx=(index-1)*sw+4;sw-=8;
  }else if(alt&&index!==3){
   const n=[0,0,1,0,2,3][index];
   plate=variant;sw=plate.naturalWidth/2;sh=plate.naturalHeight/2;
   sx=(n%2)*sw+4;sy=Math.floor(n/2)*sh+4;sw-=8;sh-=8;
  }
  const wide=w/h>1.06;
  const cutW=Math.min(sw,sh*w/h*1.13);
  const cutH=Math.min(sh,sw*h/w*(field?1.12:1.38));
  const y=sy+(sh-cutH)*(field?.53:.29);
  c.drawImage(plate,sx+(sw-cutW)*.5,y,cutW,cutH,0,0,w,h);
  if(index===3){
   c.globalCompositeOperation="color";c.fillStyle="#ae663888";
   c.fillRect(0,0,w,h);c.globalCompositeOperation="source-over";
  }
  const vignette=c.createRadialGradient(w*.5,h*.46,Math.min(w,h)*.27,w*.5,h*.5,Math.hypot(w,h)*.57);
  vignette.addColorStop(0,"#00141900");vignette.addColorStop(1,"#07191472");
  c.fillStyle=vignette;c.fillRect(0,0,w,h);cacheKey=key;
 }
 const dx=route==="gorge"?w*.028:0;
 ctx.drawImage(cache,-dx*(1+tilt),0,w+dx*2,h);
 return true;
}
let olivePortrait;
function portrait(c,id,x,y,r){
 if(id===1&&!olivePortrait){
   olivePortrait=new Image();
   olivePortrait.src=new URL("../village/olive_sit.webp",artPath);
 }
 // Olive and Roni can still lead the parade if both shared portrait sheets fail.
 const useRoni=id===0&&roni.naturalWidth>0;
 const useOlive=id===1&&olivePortrait.complete&&olivePortrait.naturalWidth>0;
 if(!useRoni&&!useOlive&&(!portraits.complete||!portraits.naturalWidth))return false;
 const w=portraits.naturalWidth/3,h=portraits.naturalHeight/2,pad=3*w/512;
 c.save();c.beginPath();c.arc(x,y,r,0,2*PI);c.clip();
 c.fillStyle="#493729";c.fillRect(x-r,y-r,2*r,2*r);
 if(useRoni){
    // The Roni sprite is 199 px wide.
    c.drawImage(roni,39,0,160,160,x-r,y-r,2*r,2*r);
 }else if(useOlive){
    c.fillStyle="#eac795";c.fillRect(x-r,y-r,2*r,2*r);
    c.drawImage(olivePortrait,75,0,358,358,x-r,y-r,2*r,2*r);
 }else c.drawImage(portraits,w*(id%3)+pad,h*Math.floor(id/3)+pad,w-2*pad,h-2*pad,x-r,y-r,2*r,2*r);
 c.restore();return true;
}
window.ZDepth={stature,frame,ortho,perspective,companion,landscape,portrait,lite};
if(qa)window.__depth={stats,canvas:()=>canvas,images:()=>[atlas,portraits,roni,...(fleece.src?[dogFur,fleece]:[]),...(broken&&img.src?[img,...(variant.src?[variant]:[])]:[])].map(i=>i.naturalWidth)};
})();
