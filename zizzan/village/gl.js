// Small, self-contained mesh renderer. World units are metres, Y up, +Z faces the visitor.
(() => {
"use strict";
const {sin,cos,PI,hypot}=Math;
const vertex=`#version 300 es
layout(location=0) in vec3 pos;
layout(location=1) in vec3 nor;
layout(location=2) in mat4 model;
layout(location=6) in vec4 paint;
layout(location=7) in vec3 foodUV;
layout(location=8) in mat4 lowPose;
layout(location=12) in mat4 highPose;
centroid out vec2 recipe;
flat out int foodId;
flat out vec2 gaze;
flat out float pupilLight;
centroid out float lipDistance;
centroid out float incidentSky;
uniform mat4 camera;
uniform vec3 eye;
uniform float windClock;
#ifdef SCENERY_ONLY
uniform float sprigOn;
#endif
uniform mat4 sun;
uniform bool depthOnly;
out vec3 normal,world,lightPos;
centroid out vec3 localPosition,restAxis;
out vec4 pigment;
#ifndef SCENERY_ONLY
// Compact approximations of the light blocked by neighbouring surfaces.
// Measured in the moving rib cage frame, independent of the camera.
float coverBy(vec3 delta,vec3 radii){
 vec3 d=delta/radii;
 float away=max(0.,dot(d,d)-.63);
 return 1./(1.+1.53*away+.69*away*away);
}
float coatShelter(vec3 p,vec4 motion,float loin,bool wool,bool jindo,bool jet,bool pup){
 float s=jindo?.834:jet?.91:pup?.975:.93;
 float sky=1.;
 if(p.z< -4.&&p.y>12.){
   // Transform into the local head frame (inverse yaw, pitch, bank).
   vec3 q=(p-vec3(0.,pup?35.6:36.31,-18.2))/s;
   vec3 a=sin(motion.xyz),b=cos(motion.xyz);
   q.xz=mat2(b.x,a.x,-a.x,b.x)*q.xz;
   q.yz=mat2(b.y,-a.y,a.y,b.y)*q.yz;
   q.xy=mat2(b.z,-a.z,a.z,b.z)*q.xy;
   float reach=jindo?1.174:jet?.761:pup?.914:.975;
   float face=coverBy(q-vec3(0.,-1.,-1.4),vec3(9.6,9.72,9.6));
   float jaw=coverBy(q-vec3(0.,-5.4,-10.*reach),vec3(5.7,5.2,6.9*reach));
   float nearEar=0.;
   if(wool||pup){
      vec3 ear=vec3(abs(q.x),q.yz)-vec3(9.,wool?-4.6:-3.27,-.88);
      nearEar=coverBy(ear,wool?vec3(4.7,8.16,5.54):vec3(3.96,6.58,4.66));
   }
   float dapple=1.-(1.-.46*face)*(1.-.49*jaw)*(1.-.49*nearEar);
   sky-=.68*dapple*smoothstep(12.,19.,p.y)*smoothstep(4.,10.,-p.z);
 }
 if(p.z>0.&&p.y>17.){
   float span=jindo?6.52:pup?6.01:3.89;
   vec3 q=p-vec3(0.,24.4,15.+loin);
   float root=coverBy(q,jet?vec3(1.51,2.2,2.5):vec3(3.9,4.1,4.32));
   vec3 tip=vec3(span*motion.w,jindo?7.21:pup?1.61:4.29,jindo?-.8:span);
   float plume=coverBy(q-tip,jindo?vec3(5.4,5.79,9.68):vec3(3.42,4.87,6.32));
   sky*=(1.-.42*root)*(1.-(jet?.035:.35)*plume);
 }
 return sky;
}
// Gaussian attachment to the skull, with the derivative carried through to
// the normal. Surface strips and their follicles use the same coefficients.
void pullTissue(vec3 q,vec3 center,vec3 width,vec3 excursion,
                inout vec3 offset,inout mat3 J){
 vec3 d=(q-center)*width;
 vec3 move=excursion*exp(-dot(d,d));
 offset+=move;
 J+=outerProduct(move,-2.*d*width);
}
// Move the layer over the orbit with the lids. The cheek compresses
// under the lower lid while the medial brow pulls up during fixation.
vec3 orbitalSkin(vec3 position,float breed,inout vec3 n){
 vec2 eye0=breed==64.?vec2(3.87,1.61):breed==65.?vec2(4.79,1.18):
           breed==66.?vec2(4.267,1.46):vec2(4.07,1.54);
 float side=position.x<0.?-1.:1.;
 vec3 q=vec3(abs(position.x)-eye0.x,position.y-eye0.y,position.z+8.);
 float signal=fract(paint.a)*131072.;
 float shut=floor(signal/256.)/255.;
 float alert=mod(signal,256.)/255.*(1.-shut);
 // Breathing gently shifts the load between the two sides. The outer
 // cheek rises with the jaw while the inner brow follows attention.
 float lift=alert*(1.+.18*side*model[0].w);
 float smile=smoothstep(.16,.87,model[2].w)*(breed==66.?1.:breed==65.?.54:.79);
 vec3 v=vec3(0.);
 mat3 J=mat3(1.);
 float span=breed==65.?1.18:breed==64.?.88:1.;
 q.y/=span;
 // Upper and lower fibres of orbicularis converge on the lid seam.
 pullTissue(q,vec3(-.27,1.59,-.21),vec3(.506,.753,.406),
            vec3(-.092,-.333,-.118)*shut,v,J);
 pullTissue(q,vec3(.49,-1.42,-.26),vec3(.52,.903,.407),
            vec3(-.041,.218,-.138)*shut,v,J);
 pullTissue(q,vec3(1.94,.12,.91),vec3(.92,.78,.427),
            vec3(-.181,-.072,-.081)*shut,v,J);
 pullTissue(q,vec3(-1.08,2.09,-.67),vec3(.632,.72,.406),
            vec3(.031,.443,-.138)*lift,v,J);
 // Above the medial lid the brow pad fans into the frontal muscle.
 pullTissue(q,vec3(-.48,2.73,.23),vec3(.418,.594,.493),
            vec3(-.124,.139,-.098)*lift,v,J);
 // Take up slack below the outer corner, away from the lid seam.
 // Shorter excursions on the narrow muzzle prevent a folded lip.
 pullTissue(q,vec3(1.53,-1.81,.38),vec3(.543,.729,.562),
            vec3(.139,.312,-.152)*smile,v,J);
 pullTissue(q,vec3(1.85,-.87,.51),vec3(.745,.917,.55),
            vec3(.052,.123,-.048)*(smile+.47*shut),v,J);
 v.x*=side;v.y*=span;
 n.x*=side;n.y*=span;
 n=mat3(cross(J[1],J[2]),cross(J[2],J[0]),cross(J[0],J[1]))*n;
 n.x*=side;n.y/=span;
 return v;
}
vec3 muzzleSkin(vec3 position,float gape,float breed,inout vec3 n){
 vec3 p=vec3(abs(position.x),position.yz);
 float s=position.x<0.?-1.:1.;
 bool gold=breed==66.,jet=breed==65.,jindo=breed==64.;
 float rest=1.-smoothstep(.087,.702,gape);
 float open=smoothstep(.061,.835,gape);
 mat3 J=mat3(1.);
 vec3 v=vec3(0.);
 // At rest the two lip cushions settle over the incisors. There is much
 // less loose skin on the smallest dog's short muzzle.
 float fullness=gold?1.12:jet?.84:jindo?.95:1.;
 pullTissue(p,vec3(2.91,-6.14,-11.23),vec3(.181,.371,.302),vec3(.128,-.755,-.043)*rest,v,J);
 pullTissue(p,vec3(1.62,-5.96,-14.91),vec3(.219,.536,.486),vec3(.062,-.386,-.131)*rest,v,J);
 // Shorten the upper lip without moving the nasal bridge. The upper
 // incisors sit behind the rising central arch. Both flews turn under
 // at the sides and gather towards the cheek as the dog pants.
 float arch=gold?1.04:jindo?.91:jet?.736:.884;
 pullTissue(p,vec3(0.,-6.17,-15.32),vec3(.207,.32,.286),
            vec3(.066,.685,.081)*arch,v,J);
 pullTissue(p,vec3(0.,-5.83,-16.56),vec3(.707,.498,.624),
            vec3(0.,.193,.034)*arch*(1.-.192*open),v,J);
 pullTissue(p,vec3(1.96,-4.68,-16.94),vec3(.586,.557,.612),
            vec3(.126,-.129,-.209)*fullness*(1.-.17*open),v,J);
 pullTissue(p,vec3(2.39,-2.98,-16.71),vec3(.415,.591,.466),
            vec3(.153,.052,-.277)*arch*(.82+.18*open),v,J);
 // The corner travels back under the cheek, at a smaller angle than
 // the lower jaw. This shortens the cheek and piles up fur above it.
 pullTissue(p,vec3(4.31,-4.78,-9.84),vec3(.391,.427,.315),vec3(.111,.621,.663)*open*fullness,v,J);
 pullTissue(p,vec3(5.82,-2.18,-7.51),vec3(.421,.411,.281),vec3(.323,.218,.248)*open*fullness,v,J);
 pullTissue(p,vec3(7.08,-2.61,-2.92),vec3(.38,.293,.23),vec3(-.241,-.228,-.138)*open,v,J);
 // The upper lip rolls inwards under the whisker pad. Mirror the
 // differential as well as the position across the philtrum.
 pullTissue(p,vec3(3.24,-4.7,-13.73),vec3(.474,.562,.382),vec3(.084,-.252,.131)*open*fullness,v,J);
 // Blend the hanging corner into the masseter. Lift the outer edge
 // of the pad while its inner half rests over the lower incisors.
 float settle=gold?1.:jindo?.84:jet?.41:.61;
 pullTissue(p,vec3(3.65,-5.82,-13.44),vec3(.568,.767,.381),
            vec3(-.096,.207,.043)*settle*(.52+.48*rest),v,J);
 pullTissue(p,vec3(.25,-5.88,-15.52),vec3(.534,.81,.659),
            vec3(0.,-.023,-.051)*settle*rest,v,J);
 pullTissue(p,vec3(4.37,-5.37,-7.49),vec3(.492,.548,.376),
            vec3(.111,-.561,-.214)*settle*(.57+.43*rest),v,J);
 // buccalFold: keep the fleshy part of the upper lip under the
 // whisker cushion. The cheek narrows as it approaches the mouth.
 // The lower edge tucks in, while the masseter retains its width.
 if(p.z<0. && p.y<4.2){
   float lengthScale=gold?1.0:jindo?.88:jet?.77:.89;
   float width=gold?4.57:jindo?3.96:jet?3.21:3.93;
   float bias=gold?-.81:jindo?.67:jet?-.59:.94;
   // The two sides take up slack at different points in the jaw arc.
   float tension=s*bias*(1.+.82*open*(1.-open));
   float gather=(.27+.73*open)*lengthScale;
   pullTissue(p,vec3(width,-4.18,-14.39),vec3(.396,.388,.295),
              vec3(-.788-.102*tension,.243,.127)*lengthScale,v,J);
   pullTissue(p,vec3(width-.68,-2.14,-16.1),vec3(.586,.474,.437),
              vec3(-.195,.041,-.263)*lengthScale,v,J);
   // Shortening at the corner bulges upward into the lower cheek.
   // The cheek follows the jaw independently of the coat flutter.
   pullTissue(p,vec3(width+.72,-4.54,-10.12),vec3(.596,.489,.395),
              vec3(-.386,.219+.139*tension,.302+.143*tension)*gather,v,J);
   pullTissue(p,vec3(width+1.26,-2.84,-8.16),vec3(.569,.63,.382),
              vec3(.246,.162+.127*tension,-.125)*gather,v,J);
   // Roll the lip over the incisors. Do not spread the centre seam.
   pullTissue(p,vec3(2.41,-5.44,-15.98),vec3(.571,.497,.471),
              vec3(-.102,.181+.121*tension,.22)*lengthScale*(1.-.31*open),v,J);
 }
 float side=smoothstep(0.,1.77,p.x);
 J[0][0]=1.+side*(J[0][0]-1.)+v.x*6.*clamp(p.x/1.77,0.,1.)*max(0.,1.-p.x/1.77)/1.77;
 J[1][0]*=side;J[2][0]*=side;
 v.x*=side*s;
 n.x*=s;
 n=mat3(cross(J[1],J[2]),cross(J[2],J[0]),cross(J[0],J[1]))*n;
 n.x*=s;
 return v;
}

#endif
void main(){
 incidentSky=1.;
 pigment=paint;
 vec4 p=model*vec4(pos,1.);
 vec3 skinNormal=nor;
#ifndef SCENERY_ONLY
// One surface includes withers, neck, pelvis and all four legs. The two
// matrices hold four ordered pairs of joint targets, measured from the deck.
 if(foodUV.z==61.||foodUV.z==62.||foodUV.z==69.){
   float index=floor(model[2].w+.5);
   float turn=model[0].w,yaw=model[1].w,roll=model[2].w-index;
   bool wool=index<.5,jindo=index==1.,shortHair=index==2.,pup=index==3.;
   float lag=wool?.39:jindo?.285:shortHair?.441:.344;
   // Polarities cancel at the two hip roots. Their midpoint measures
   // the breed's actual pelvic offset, even in the middle of a stride.
   float loin=(highPose[0].y+highPose[2].y)*.5-20.*turn-12.;
   float angle=fract(paint.a)*15.7079632679;
   bool resting=mod(floor(paint.a),2.)>0.;
   float breath=resting?fract(paint.a)*5.-1.:0.;
   if(paint.r>1.){
     breath=(floor(paint.r/256.)-513.)/512.;
     pigment.r=mod(paint.r,256.)/255.;
   }
   float side=sign(pos.x);
   bool hind=pos.z>0.;
   int limb=(pos.x>0.?2:0)+(hind?0:1);
   vec4 ends=lowPose[limb],base=highPose[limb];
   vec3 spin=vec3(turn,yaw,roll);
   vec3 trunk=pos+cross(spin,pos);
   vec3 axis=nor+cross(spin,nor);
// The head angles were already packed for inter-part occlusion.
   // Use the same pose for neck skinning in both the shadow and colour pass.
   vec4 headAngles=vec4(0.);
   if(paint.g>1.){
     vec2 bytes=floor(paint.gb/256.);
     headAngles=(vec4(mod(bytes,256.),floor(bytes/256.)).xzyw-128.)/vec4(222.,287.,536.,222.);
     pigment.gb=mod(paint.gb,256.)/255.;
   }
   // The scarf lies on an oblique section. Keep that section in its
   // fitted pose, then wind the upper neck towards the skull base.
   float collarHeight=pos.y-28.71-.477*(pos.z+14.68);
   if(collarHeight>1.31&&pos.z< -6.){
     float t=clamp((collarHeight-1.31)/8.47,0.,1.);
     float backEdge=clamp((-pos.z-6.)/6.4,0.,1.);
     vec2 f=vec2(t,backEdge);
     vec2 ease=f*f*(3.-2.*f),rate=6.*f*(1.-f)/vec2(8.47,6.4);
     float weight=ease.x*ease.y;
     vec3 grad=vec3(0.,rate.x*ease.y,-.477*rate.x*ease.y-rate.y*ease.x);
     float width=wool?.924:jindo?1.014:shortHair?.846:1.064;
     // Use the same yaw, pitch, bank order as tr(). Downweight pitch
     // at the throat so a raised chin stretches the loose skin gradually.
     vec3 rot=headAngles.xyz*vec3(.776,.468,.731);
     vec3 a=sin(rot),b=cos(rot);
     mat3 R=mat3(
       b.x*b.z+a.x*a.y*a.z, b.y*a.z*width, (b.x*a.y*a.z-a.x*b.z)*width,
       (a.x*a.y*b.z-b.x*a.z)/width,b.y*b.z,a.x*a.z+b.x*a.y*b.z,
       a.x*b.y/width,-a.y,b.x*b.y);
     vec3 pivot=vec3(0.,pup?35.6:36.31,-18.2);
     mat3 bend=R-mat3(1.);
     vec3 wind=bend*(pos-pivot)+vec3(0.,.216*breath,0.);
     trunk+=weight*(wind+cross(spin,wind));
     // The changing weight contributes an extra derivative. Transport
     // the normal with the cofactor of the complete displacement.
     mat3 J=mat3(1.)+weight*bend+outerProduct(wind,grad);
     vec3 normalBent=cross(J[1],J[2])*nor.x+cross(J[2],J[0])*nor.y+cross(J[0],J[1])*nor.z;
     axis+=normalBent-nor;
   }

   float rib=exp(-.013*(pos.z+6.)*(pos.z+6.));
   float shoulder=exp(-.034*(pos.z+12.)*(pos.z+12.));
   float hip=exp(-.024*(pos.z-12.)*(pos.z-12.));
   // Adjust rib depth and abdominal tuck below the spine, leaving the
   // neck opening and the four planted contact surfaces unchanged.
   float belly=exp(-.021*(pos.z-3.4)*(pos.z-3.4));
   float ribs=exp(-.019*(pos.z+6.1)*(pos.z+6.1));
   float mid=smoothstep(9.6,15.7,pos.y)*(1.-smoothstep(22.,29.6,pos.y));
   float bottom=1.-smoothstep(15.9,23.1,pos.y);
   float lumbar=pup?-.138:wool?.146:shortHair?.159:.057;
   float bulk=mid*((pup?.175:wool?-.074:shortHair?.047:.073)*ribs-lumbar*belly);
   float tuck=pup?-1.74:wool?1.48:shortHair?1.14:.65;
   float keel=pup?-.84:wool?-.31:shortHair?-.29:-1.09;
   float profile=bottom*mid*(tuck*belly+keel*ribs);
   vec3 loc=clamp((pos.y-vec3(9.6,22.,15.9))/vec3(6.1,7.6,7.2),0.,1.);
   vec3 dm=6.*loc*(1.-loc)/vec3(6.1,7.6,7.2);
   float midSlope=dm.x-dm.y;
   trunk.x+=pos.x*bulk;
   trunk.y+=profile;
   float alongSpine=clamp((pos.z+8.)/18.,0.,1.);
   trunk.z+=loin*alongSpine*alongSpine*(3.-2.*alongSpine);
   float ds=loin*alongSpine*(1.-alongSpine)/3.;
   axis.x/=1.+bulk;
   float dyX=pos.x*midSlope*((pup?.175:wool?-.074:shortHair?.047:.073)*ribs-lumbar*belly);
   float dyY=(midSlope*bottom-dm.z*mid)*(tuck*belly+keel*ribs);
   axis.y=(axis.y-axis.x*dyX)/max(.45,1.+dyY);
   float dzX=-.038*(pos.z+6.1)*bulk+.042*(pos.z-3.4)*lumbar*mid*belly-.038*(pos.z+6.1)*lumbar*mid*belly;
   float dzY=bottom*mid*(-.042*(pos.z-3.4)*tuck*belly-.038*(pos.z+6.1)*keel*ribs);
   axis.z=(axis.z-axis.x*pos.x*dzX-axis.y*dzY)/(1.+ds);
   // The pectoral saddle slopes from the breastbone into the upper arm.
   // Keep a softer contour on a puppy and a defined keel on the Jindo.
   vec2 breast=(pos.yz-vec2(18.21,-14.6))*vec2(.205,.205);
   float bib=exp(-dot(breast,breast));
   float bell=smoothstep(1.27,5.67,abs(pos.x));
   float fill=bib*(jindo?.628:pup?.581:wool?.318:.239);
   trunk.x+=side*fill*bell;
   trunk.y-=fill*(1.-.6*bell);
   axis.yz+=2.*.205*breast*fill*(abs(axis.x)*bell-axis.y*(1.-.6*bell));
   float effort=resting?0.:side*sin(angle);
   float drive=resting?0.:side*sin(angle-lag);
   float flank=smoothstep(1.,6.,abs(pos.x));
   float load=(.55*effort*shoulder-.51*drive*hip)*flank;
   trunk.x+=side*load;
   trunk.y+=load*.65;
   // Rib expansion follows respiration. During a trot the breastbone
   // settles just after the forefeet load, then the abdominal wall
   // recovers over the next diagonal support. Fade below the collar.
   if(resting){
     trunk.x+=side*.31*breath*rib*flank;
     trunk.y+=.28*breath*rib;
   }else if(pos.y>11.&&pos.y<31.){
     float u=clamp((pos.y-11.)*.125,0.,1.);
     float v=clamp((31.-pos.y)*.125,0.,1.);
     float env=u*u*(3.-2.*u)*v*v*(3.-2.*v);
     float envSlope=.75*(u*(1.-u)-v*(1.-v));
     float bounce=cos(2.*(angle-1.53));
     float trail=cos(2.*(angle-lag-1.94));
     float softness=pup?1.13:shortHair?.82:wool?.91:1.;
     vec3 ribMotion=vec3(.038*breath+.024*bounce,-.194*breath-.44*bounce,.211*bounce);
     vec3 abdomen=vec3(-.016*breath-.014*trail,.121*breath+.385*trail,-.247*trail);
     vec3 warp=softness*(ribMotion*rib+abdomen*belly);
     vec3 dz=-softness*(.026*(pos.z+6.)*ribMotion*rib+.042*(pos.z-3.4)*abdomen*belly);
     // All fibers, skin and their normals travel in the same field.
     vec3 scaleField=vec3(pos.x,1.,1.);
     trunk+=scaleField*env*warp;
     vec3 colY=vec3(0.,1.,0.)+scaleField*envSlope*warp;
     vec3 colZ=vec3(0.,0.,1.)+scaleField*env*dz;
     float sx=1.+env*warp.x;
     axis=cross(colY,colZ)*axis.x+sx*vec3(0.,axis.y*colZ.z-axis.z*colY.z,axis.z*colY.y-axis.y*colZ.y);
   }
   trunk.z+=flank*(drive*hip-effort*shoulder)*1.41;
// Scapular glide and haunch contraction. The pulses track the
   // same stance interval as the four feet, including the hind delay.
   float phase=fract(angle*.1591549431+(side>0.?.5:0.)+(hind?.5-lag*.1591549431:0.));
   float plant=min(1.,phase/.44);
   float impulse=sin(3.14159265*plant);
   // Resting feet keep their planted targets. Weight on a shoulder
   // follows lateral lean and pitch, and drains as the wrist lifts.
   float pawUp=clamp((ends.x+model[3].w-2.42)/3.23,0.,1.);
   float bracing=-side*(8.7*roll+(hind?-3.264:4.384)*yaw)+(hind?3.9:-3.9)*turn;
   float stance=resting?clamp(.41+bracing-.77*pawUp,0.,.974):impulse*impulse*(1.+.182*sin(6.2831853*plant));
   float recovery=resting?0.:sin(3.14159265*max(0.,(phase-.44)/.56));
   float wall=smoothstep(3.4,6.7,abs(pos.x))*smoothstep(11.4,16.7,pos.y);
   float slip=resting?.43*bracing-.65*pawUp:hind?drive:effort;
   vec2 path=vec2(pos.y-(hind?19.61:22.44),pos.z-(hind?11.16:-12.87));
   float slopeBone=hind?.348:.49;
   path.y-=slopeBone*path.x;
   path.y+=slip*(hind?-.68:.89);
   vec2 falloff=hind?vec2(.026,.081):vec2(.035,.122);
   float tone=pup?.68:wool?.791:shortHair?.91:1.13;
   float bulge=exp(-dot(path*path,falloff))*(.14+.47*stance+.181*recovery)*tone;
   vec2 crease=path-vec2(-1.4,3.23);
   float valley=.219*exp(-dot(crease*crease,vec2(.041,.39)))*(.71+.29*stance)*tone;
   vec2 gradMuscle=2.*wall*(valley*crease*vec2(.041,.39)-bulge*path*falloff);
   gradMuscle.x-=slopeBone*gradMuscle.y;
   trunk.x+=side*wall*(bulge-valley);
   axis.yz-=abs(axis.x)*gradMuscle;
   // The long head of the triceps fills behind the shoulder blade
   // during support. On the hind limb the flexors bunch behind the
   // femur on recovery. Do not move the paws or the neck opening.
   if(pos.y>10.7&&pos.y<26.6&&abs(pos.z)>3.){
     float ridgeY=pos.y-(hind?17.91:17.37);
     float tilt=hind?.253:-.32;
     float ridgeZ=pos.z-(hind?13.94:-10.39)-tilt*ridgeY+slip*(hind?-.79:.77);
     vec2 yz=vec2(ridgeY,ridgeZ);
     vec2 inv=hind?vec2(.045,.103):vec2(.054,.159);
     float lateral=abs(pos.x);
     vec4 t=clamp(vec4((pos.y-10.7)/3.6,(26.6-pos.y)/5.,(abs(pos.z)-3.)/4.,(lateral-2.6)/3.4),0.,1.);
     vec4 a=t*t*(3.-2.*t);
     vec4 d=6.*t*(1.-t)/vec4(3.6,-5.,4.,3.4);
     float gate=a.x*a.y*a.z*a.w;
     vec3 deriv=vec3(side*d.w*a.x*a.y*a.z,(d.x*a.y+a.x*d.y)*a.z*a.w,sign(pos.z)*d.z*a.x*a.y*a.w);
     float contraction=hind?.29*stance+.53*recovery*recovery:.57*stance+.084*recovery;
     float crest=exp(-dot(yz*yz,inv))*(.201+contraction);
     vec2 notch=yz-vec2(-.614,hind?-3.11:2.78);
     float hollow=exp(-dot(notch*notch,vec2(.069,.237)))*(.116+.122*stance);
     vec2 grad=2.*(notch*vec2(.069,.237)*hollow-yz*inv*crest);
     grad.x-=tilt*grad.y;
     float amount=pup?.628:shortHair?.844:wool?.684:.968;
     vec3 field=amount*((crest-hollow)*deriv+gate*vec3(0.,grad));
     vec3 offset=vec3(side,-.148,hind?.26:-.081);
     trunk+=offset*(amount*gate*(crest-hollow));
     // Cofactor of a rank-one update transports the skin normal.
     axis=axis*(1.+dot(offset,field))-field*dot(offset,axis);
   }
   // The waist counter-rotates slightly between opposing shoulder and hip.
   float waist=exp(-.015*pos.z*pos.z)*smoothstep(12.,22.,pos.y);
   float lateral=resting?.08*breath+roll*7.81:-.317*sin(angle-.33);
   trunk.x+=lateral*waist;
   axis.z+=axis.x*lateral*waist*.03*pos.z;

   if(foodUV.z==61.&&foodUV.x>0.){
     // Transport guard hair by the acceleration of its own shoulder or hip.
     // Zero at the follicle, with progressively more lag at the tip.
     float f=foodUV.x,loose=f*f*(.72+.28*foodUV.y);
     float rate=shortHair?.317:wool?.629:pup?.921:.931;
     float drift=resting?.13*breath+.38*bracing:sin(2.*angle-.22*pos.z-.94*f);
     float follow=resting?0.:side*cos(angle-.18*pos.y-.76*f);
     float longCoat=smoothstep(6.,22.,pos.y);
     vec3 air=vec3(.088*side*drift,.171*drift,.21*follow+.1*(effort-drive));
     air.z+=resting?0.:.19*longCoat;
     // Compact curls stay close to Olive's undercoat. The Jindo's
     // coarse tips open out on the brisket and around the thigh.
     float bib=smoothstep(18.,27.,pos.y)*smoothstep(9.,18.,-pos.z);
     float swayFront=resting?.14*breath:sin(angle*2.-.815*f-.47);
     air+=bib*vec3(.061*side*follow,-.073*swayFront,.037*swayFront);
     float push=wool?-.181:pup?-.042:jindo?.054:0.;
     // Behind the thigh, offset later shafts by a fraction of a
     // stride. Roots and the skin mesh receive no secondary motion.
     float breech=smoothstep(6.,15.,pos.z)*smoothstep(8.,18.,pos.y);
     float bend=resting?.054*breath:sin(2.*angle-.34*pos.z-.79*f);
     air.y+=.117*breech*bend;
     air.z+=.092*breech*follow;
     float loft=(jindo?.147:pup?.051:shortHair?.037:.066)*(foodUV.y-.23);
     trunk+=loose*(air*rate+(push+loft)*nor);
     axis+=air*.14*f*rate;
   }
   axis.z+=load*.13*(pos.z<0.?1.:-1.);
   // A diagonal blend around the shoulder and flank keeps the armpit from
   // being carried across the belly by the swinging leg.
   float sideMask=smoothstep(0.,3.85,abs(pos.x));
   float along=smoothstep(.0,13.38,abs(pos.z));
   float root=sideMask*along;
   float weight=root*(1.-smoothstep(10.3,22.,pos.y));
   weight=mix(1.,weight,smoothstep(3.9,10.82,pos.y));
   if(weight>.00001){
     float baseZ=hind?12.:-12.3;
     float baseX=side*(hind?4.99:5.15);
     float radius=pos.z-baseZ;
     const float knee=11.5;
     bool lower=pos.y<knee;
     float span=lower?knee-2.42:20.-knee;
     float v=(pos.y-(lower?2.42:knee))/span;
     float t=clamp(v,0.,1.),h=t*t*(3.-2.*t);
     vec2 start=lower?ends.xy:ends.zw;
     vec2 stop=lower?ends.zw:base.xy;
     vec2 lengthYZ=stop-start;
     float flex=abs(ends.w-.5*(ends.y+base.y));
     float pop=smoothstep(.7,5.,flex);
     // Bring the hock back under the heel as the toes lift. The
     // carpal joint leads the elbow, and folds behind it on recovery.
     float jump=clamp((ends.x+model[3].w-2.42)/5.,0.,1.);
     // Project the heel between the paw and stifle. A stretched tibia
     // shallows the bend. In recovery the heel draws forward after the knee.
     float shinSpan=length(ends.zw-ends.xy);
     float target=(pup?9.28:shortHair?10.28:wool?11.22:11.75);
     float slack=1.-smoothstep(.64,1.068,shinSpan/target);
     float returnArc=clamp((phase-.44)/.56,0.,1.);
     float energy=resting?0.:jump*sin(6.2831853*returnArc-.57);
     float rearBend=(pup?1.05:1.37)+.249*pop+.53*slack+.175*stance+.357*energy;
     float carpal=-.172+.918*jump-.24*stance;
     float bend=lower?(hind?rearBend:carpal):0.;
     // Broadest just behind the heel, narrowing into the metatarsal.
     float tendon=hind?t*(1.-t)*(.63-.89*t):0.;
     float curve=lower?t*(1.-t)*(1.-t):t*t*(t-1.);
     float grad=lower?(1.-t)*(1.-3.*t):t*(3.*t-2.);
     float z=start.y+lengthYZ.y*(h+.89*curve)+bend*16.*t*t*(1.-t)*(1.-t);
     float slope=(lengthYZ.y*(6.*t*(1.-t)+.89*grad)+bend*32.*t*(1.-t)*(1.-2.*t))/max(lengthYZ.x,1.);
     float y=start.x+t*lengthYZ.x+(v-t)*span;
     if(lower&&hind){
       float drag=lengthYZ.y*.19-energy*.624;
       z+=drag*tendon;
       slope+=drag*((1.-2.*t)*(.63-.89*t)-.89*t*(1.-t))/max(1.,lengthYZ.x);
     }
     if(v>1.||v<0.)slope=0.;
     float tx=lower?mix(baseX,base.z,h):mix(base.z,base.w,h);
     float tighten=pop*exp(-.061*(pos.y-15.)*(pos.y-15.));
     float wrist=exp(-.24*(pos.y-5.82)*(pos.y-5.82));
     float foot=1.-smoothstep(2.9,5.86,pos.y);
     float ankle=1.-smoothstep(7.18,13.21,pos.y);
     float pad=pup?1.248:shortHair?.934:wool?1.113:1.095;
     float bone=pup?1.109:shortHair?.904:wool?1.057:1.006;
     float scale=mix(mix(1.,bone,ankle),pad,foot);
     scale+=wrist*(wool?.181:pup?.075:shortHair?.034:.07);
     float heel=exp(-.62*(pos.y-6.94)*(pos.y-6.94));
     float calf=exp(-.16*(pos.y-9.97)*(pos.y-9.97));
     if(hind){
       float release=smoothstep(3.11,5.81,pos.y)*(1.-smoothstep(9.12,12.44,pos.y));
       scale*=1.-release*(pup?.071:.096)+.068*heel+.055*calf*(stance+.41*jump);
     }
     // A broader weight-bearing carpus narrows behind the toes.
     // Loaded pads compress above the sole. Preserve every planted vertex
     // at and below the ground interface, including heel contact points.
     float cushion=foot*(1.-jump);
     float toeLoad=stance*foot*smoothstep(.29,1.59,pos.y);
     y-=.119*toeLoad;
     scale+=.046*toeLoad;
     float pump=scale*(1.+(.052+.051*stance)*tighten+.042*cushion);
     // Maintain the apparent diameter as the humerus sweeps back.
     // Blend out over both joints, with no stretch at the paw.
     float slant=sqrt(1.+slope*slope)-1.;
     float expand=scale*(1.+min(.39,.27*slant)*4.*t*(1.-t));
     if(!hind){
       float triceps=exp(-.131*(pos.y-13.68)*(pos.y-13.68));
       float fullness=pup?.192:wool?.115:shortHair?.078:.154;
       float depth=triceps*(fullness+.137*min(1.,slant))*(.922+.17*stance);
       expand+=depth;
       pump+=.53*depth;
     }
     vec3 leg=vec3(tx+(pos.x-baseX)*pump,y,z+radius*expand);
     vec3 norm=vec3(nor.x/pump,nor.y*span/max(1.,lengthYZ.x)-slope*nor.z/expand,nor.z/expand);
     // padRoll: resolve the vertical stretch of the swinging limb first.
     // The pad and nails then rotate together about the metacarpal base.
     // Applying this blend after the joint rotation used to flatten the
     // arc in mid-air, leaving the toe almost horizontal.
     float lifted=max(0.,ends.x+model[3].w-2.42);
     float lift=max(0.,ends.x-2.42);
     float offset=ends.x-2.42;
     float eased=1.-smoothstep(2.42,20.,pos.y);
     leg.y=mix(leg.y,pos.y+offset*eased,.91*smoothstep(.3,2.3,lift));
     float air=jump;
     float toe=1.-smoothstep(1.92,4.45,pos.y);
     float swing=clamp((phase-.44)/.56,0.,1.);
     // The rear paw releases later in its own cycle. A low step only
     // permits a shallow rotation. Fade the hinge into the pastern.
     float unfurl=smoothstep(hind?.437:.399,hind?.879:.812,swing);
     float rollToe=resting?-.40:mix(hind?-.637:-.805,hind?.167:.239,unfurl);
     float room=min(1.,lifted*(pup?.18:shortHair?.257:.216));
     float padBlend=1.-smoothstep(2.03,6.46,pos.y);
     float cuff=room*padBlend*rollToe;
     float sa=sin(cuff),ca=cos(cuff);
     float spread=toe*(1.-air);
     leg.x+=.101*spread*(pos.x-baseX);
     if(resting){
       // Splay the puppy's paws. Keep the poodle narrower through the
       // pasterns. The taper ends below the elbow, including the nails.
       float spreadX=pup?(hind?.49:.81):shortHair?(hind?.042:-.19):wool?(hind?-.27:-.36):(hind?.248:.36);
       float spreadW=1.-smoothstep(3.82,12.42,pos.y);
       leg.x+=side*spreadX*spreadW;
       float angle=side*toe*(pup?.151:shortHair?.073:wool?.036:.084);
       float c=cos(angle),s=sin(angle);
       mat2 twist=mat2(c,s,-s,c);
       vec2 heel=vec2(baseX+side*spreadX*spreadW,ends.y);
       leg.xz=heel+twist*(leg.xz-heel);
       norm.xz=twist*norm.xz;
     }
     leg.y+=((ca-1.)*(pos.y-2.42)-sa*radius*scale)-.083*spread*pos.y;
     leg.z+=sa*(pos.y-2.42)+(ca-1.)*radius*scale;
     norm.yz=mat2(ca,sa,-sa,ca)*norm.yz;
     norm=mix(norm,vec3(nor.x,ca*nor.y-sa*nor.z,sa*nor.y+ca*nor.z),toe);
     // Include the slope of the blend in the normal. The derivative of a
     // varying blend adds the outer product of displacement and gradient.
     vec4 r=clamp(vec4(abs(pos.x)/3.85,abs(pos.z)/13.38,(pos.y-10.3)/11.7,(pos.y-3.9)/6.92),0.,1.);
     vec4 gradW=6.*r*(1.-r)/vec4(3.85,13.38,11.7,6.92);
     float core=1.-smoothstep(10.3,22.,pos.y),shin=smoothstep(3.9,10.82,pos.y);
     vec3 dw=vec3(gradW.x*side*along*core*shin,
       -gradW.z*root*shin+gradW.w*(root*core-1.),gradW.y*sign(pos.z)*sideMask*core*shin);
     vec3 offsetLeg=leg-trunk;
     vec3 blend=mix(axis,norm,weight);
     axis=blend+.74*(blend*dot(dw,offsetLeg)-dw*dot(blend,offsetLeg));
     trunk=mix(trunk,leg,weight);
   }
   if(foodUV.z==62.&&(shortHair||jindo)){
     float edge=1.-smoothstep(.0,.68,foodUV.y);
     float apron=edge*smoothstep(17.,22.,-pos.z);
     float wave=resting?breath*.34:sin(2.*angle+.19*pos.x-1.71*edge);
     wave+=.212*sin(pos.x*1.263+.78*breath+edge*1.39);
     float tuck=sin(1.413*pos.x+(shortHair?-2.32:1.75)*edge+.46*wave);
     trunk.z-=apron*(.257+.25*wave+.143*tuck);
     trunk.y+=apron*edge*(shortHair?-.22:.128)*pos.x*.32;
     trunk.x+=apron*(resting?.13*breath:.237*sin(angle-1.21));
     trunk.y+=apron*.144*wave;
     axis.y+=apron*.21*wave;
   }
   p=vec4(mat3(model)*trunk+model[3].xyz,1.);
   skinNormal=axis;
   if(paint.g>1.&&!depthOnly){
       vec3 point=trunk-cross(spin,trunk);
       point.x*=wool?.924:jindo?1.014:shortHair?.846:1.064;
       incidentSky=coatShelter(point,headAngles,loin,wool,jindo,shortHair,pup);
   }
 }
// Hold both ends of the folded bow in the knot. Loose ends bend
 // farther than the loops and lag behind the collar.
 if(foodUV.z>=67.&&foodUV.z<67.5&&paint.a>=46.&&paint.a<46.5){
   bool looped=foodUV.z>67.2;
   float t=looped?sin(3.14159265*foodUV.y):foodUV.y;
   float sway=t*t*(5.*fract(paint.a)-1.);
   p.xyz+=mat3(model)*(sway*vec3(.08*foodUV.x,looped?.183:.128,(looped?.185:.486)+.119*foodUV.x));
 }
 // Both lid margins ride over the cornea. The outer rows stay in the socket.
 if(foodUV.z>=56.&&foodUV.z<56.5){
   float u=foodUV.x,v=foodUV.y;
   float lid=clamp(2.5*fract(paint.a),0.,1.);
   float hull=pow(max(.0001,1.-u*u),.67);
   // Preserve the outer orbital rows while the inner margins move.
   float close=lid*(1.-smoothstep(.939,1.438,abs(v)));
   // The upper lid sweeps into a shallow cup, meeting the lower
   // margin first at the corners. Keep the inner rows ordered.
   float seal=-.26+.263*u*u-.08*u-.033*sin(4.1*u);
   // Allow the skin to turn slightly over the closing margin.
   seal+=.027*smoothstep(.61,1.,lid)*(1.-u*u);
   float y=mix(v,seal+(.073-.019*u*u)*v,close);
   // Undo the asymmetric rest opening as both margins approach the crease.
   float rest=.071*max(v,0.)*(1.-.83*u)-.081*max(-v,0.)*u;
   float attend=clamp(model[1].w,-.16,.16);
   // The lid tracks a glance up. The outer corner stays attached.
   float track=smoothstep(.02,.93,v);
   float lift=(attend*(.74+.19*u)+.128*model[0].w*u)*track;
   float drop=(y-v-rest*close+lift*(1.-close))*hull*model[2].w;
   float domeDepth=paint.r<.11?.562:paint.b>.655?.376:.471;
   float cap=max(0.,1.-v*v)-max(0.,1.-y*y);
   // Round the exposed lid over the globe. Feather the fold into
   // the anchored corner rows and carry the attached lashes with it.
   float lipRoll=exp(-41.*(abs(v)-.984)*(abs(v)-.984))*hull;
   float curve=cap*hull*hull*domeDepth-.049*close*hull;
   curve-=lipRoll*(v>0.?.061:.039)*(1.-.71*lid);
   curve-=.079*lid*hull*smoothstep(.77,.95,abs(v))*(1.-smoothstep(1.07,1.4,abs(v)));
   bool jindo=paint.b>.655,jet=paint.r<.11,gold=paint.r>.4&&!jindo;
   float side=jindo?.291:jet?.085:gold?.123:.148;
   float slope=side*u-(jindo?.151:jet?.087:gold?.114:.097)*u*u;
   float factor=jindo?1.728:jet?1.359:gold?1.36:1.349;
   // A rounded apex follows the visual axis a little as the globe
   // turns within its socket. The two model bases have opposite handedness.
   // The cornea flattens near the limbus. Preserve a slight outward
   // cant on the optical axis, including on the mirrored side.
   vec2 radial=vec2(u*factor,y*hull+slope);
   float toric=1.-.082*smoothstep(.36,1.5,dot(radial,radial));
   vec2 arc=vec2(.131,-.021)+vec2(.512,.562)*radial*toric;
   // The apex rotates with the globe. The tear film curves back
   // towards the lower lid before the wet line ends at the canthus.
   arc-=vec2(model[0].w,model[1].w)*.189;
   arc.y+=.042*smoothstep(.52,.77,-v)*hull;
   arc.y+=.051*smoothstep(.37,.95,v)*v;
   vec3 dome=vec3(arc,-sqrt(max(.16,1.-dot(arc,arc))));
   skinNormal=dome*vec3(length(model[0].xyz),length(model[1].xyz),length(model[2].xyz));
   p.xyz+=model[1].xyz*drop+model[2].xyz*curve;
   p.w=1.;
 }
 // Round the underside of the jaw in its own rotating frame.
 // Leave the upper gum at the hinge and carry the chin coat with the skin.
 if(foodUV.z==60.){
   bool golden=paint.r>.45&&paint.b<.69;
   bool jindo=paint.b>.655;
   float gape=clamp(2.5*fract(paint.a),0.,1.);
   float weight=golden?1.:jindo?.722:paint.r<.134?.423:.542;
   float chinRoll=weight*(1.-.218*smoothstep(.16,.87,gape));
   mat3 J=mat3(1.);
   vec3 move=vec3(0.);
   for(int i=-1;i<=1;i+=2){
     float signX=float(i);
     pullTissue(pos,vec3(3.02*signX,-6.24,-11.677),vec3(.561,.737,.39),
                vec3(-.324*signX,.341,.118)*chinRoll,move,J);
     pullTissue(pos,vec3(3.89*signX,-5.94,-7.043),vec3(.522,.601,.337),
                vec3(-.328*signX,.233,.113)*weight,move,J);
   }
   pullTissue(pos,vec3(0.,-6.49,-14.83),vec3(.415,.844,.581),
              vec3(0.,.073,.131)*chinRoll,move,J);
   p.xyz+=mat3(model)*move;
   skinNormal=mat3(cross(J[1],J[2]),cross(J[2],J[0]),cross(J[0],J[1]))*nor;
   p.w=1.;
 }
 // Transfer the skinning weight from palate to mandible across the
 // inside of the cheek. The jaw rotates in physical head coordinates.
 if(foodUV.z>=70.&&foodUV.z<=73.&&paint.a>=38.&&paint.a<38.5){
   float reach=max(.001,model[0].w);
   float gape=fract(paint.a)*2.5;
   float phase=foodUV.x*6.28318531;
   float weight=foodUV.z==70.?smoothstep(-.76,.74,-cos(phase)):foodUV.z==71.?1.:0.;
   vec2 hingePoint=vec2(pos.y+4.,(pos.z+6.)*reach);
   float s=model[1].w,c=model[2].w;
   mat2 pivot=mat2(c,-s,s,c);
   vec2 travel=(pivot*hingePoint-hingePoint)*weight;
   if(foodUV.z==72.)travel.x+=.122*smoothstep(.19,.84,gape);
   if(foodUV.z==70.){
     // Recess the front wall into the dental arch. The last section of
     // the lower lip shields the inside of the jaw when the dog pants.
     float front=1.-smoothstep(.0,.299,foodUV.y);
     // Sink the middle of the lining behind the free tongue.
     float throat=1.-smoothstep(.04,2.96,abs(pos.x));
     // Bow the stretched cheek inward as the jaws separate.
     // Use the same angle at adjacent sections to preserve their order.
     float arch=sin(phase);
     float pocket=arch*arch*(1.-smoothstep(.085,.71,foodUV.y));
     travel.y+=front*(.487+(.63+.51*throat)*gape)+1.343*pocket*gape;
     travel.x+=.157*front*(1.-gape);
   }
   p.xyz+=model[1].xyz*travel.x+model[2].xyz*(travel.y/reach);
   vec2 n=vec2(nor.y,nor.z/reach);
   n=mix(n,pivot*n,weight);
   skinNormal.yz=vec2(n.x,n.y*reach);
   p.w=1.;
 }
 // The nasal wings open around a stable bridge and septum. A bounded
 // spatial falloff keeps the leather embedded in the muzzle.
 if(paint.a>=37.&&paint.a<37.4){
   // Aperture changes around the wing. No drag on the nasal bridge.
   float inhale=clamp(fract(paint.a*10.+.00012)/.44,0.,1.);
   float side=sign(pos.x);
   // The alar wing rises on inhalation. The lower cushion rotates
   // away from the opening by a smaller amount. Keep the septum still.
   float breed=floor(fract(paint.a)*10.+.002);
   float compliance=breed==3.?1.08:breed==2.?.88:breed==1.?.95:1.;
   vec3 axis=vec3(abs(pos.x),pos.yz);
   // The outer edge lifts before the lower cushion yields. Both
   // branches use the actual displacement when differentiating the bend.
   float wingTime=inhale*(1.+.18*(1.-inhale));
   float lipTime=inhale*(.74+.26*inhale);
   vec3 span=vec3(3.79,3.27,1.84);
   vec3 q=(axis-vec3(.692,.161,-.702))*span;
   float k=exp(-dot(q,q))*wingTime*compliance;
   vec3 move=vec3(.119*pos.x,.081+.045*pos.y,-.036);
   vec3 shift=k*move;
   vec3 baseSpan=vec3(4.18,4.29,1.66);
   vec3 lower=(axis-vec3(.518,-.268,-.831))*baseSpan;
   float yieldK=exp(-dot(lower,lower))*lipTime*compliance;
   vec3 roll=vec3(.033*pos.x,-.047,.029)*yieldK;
   p.xyz+=mat3(model)*(shift+roll);
   // Use the cofactor of the actual deformation gradient for the
   // wet surface so the reflected sky tracks the nostril during a sniff.
   mat3 J=mat3(1.+.119*k+.033*yieldK,0.,0.,0.,1.+.045*k,0.,0.,0.,1.);
   J+=outerProduct(shift,-2.*q*span*vec3(side,1.,1.));
   J+=outerProduct(roll,-2.*lower*baseSpan*vec3(side,1.,1.));
   skinNormal=mat3(cross(J[1],J[2]),cross(J[2],J[0]),cross(J[0],J[1]))*nor;
   p.w=1.;
 }
 // Each bristle follows its follicle even when the jaw drops. Use the
 // reference root on the face and a flexible free tip.
 if(foodUV.z>73.5&&foodUV.z<74.5&&paint.a>=38.&&paint.a<38.5){
   vec3 root=vec3(foodUV.xy,(foodUV.z-74.)*16.-14.);
   vec3 axis=nor;
   vec3 drift=muzzleSkin(root,model[2].w,63.+floor(fract(paint.a)*10.+.5),axis);
   float freeTip=smoothstep(.24,4.31,length(pos-root));
   // A soft cantilever follows each follicle. Lag, length and bending
   // vary by shaft while the buried portion remains in the whisker pad.
   float h=sin(dot(root,vec3(2.673,1.825,3.319)));
   float side=sign(root.x);
   float pitch=.174*model[1].w+.087*h*model[0].w;
   float sweep=.128*model[0].w-.058*h*model[1].w;
   drift+=freeTip*vec3(.037*side*pitch,pitch+.172*model[2].w,sweep+.037*h*model[2].w);
   p.xyz+=mat3(model)*drift;
   p.w=1.;
 }
 // The palate shields the root. Bend only the exposed portion
 // and rotate the normals with the differential of each displacement.
 if(paint.a>=44.&&paint.a<44.5){
   float reach=model[2].w;
   float a=clamp((-pos.y-.232)*.315,0.,1.);
   float f=a*a*(3.-2.*a),df=-1.89*a*(1.-a);
   float breath=fract(paint.a)*2.5-.5;
   float lag=model[1].w,side=model[0].w;
   vec3 lean=vec3(.331*side,.138*lag,.524*breath);
   vec3 delay=vec3(.215*lag,.168*breath,.248*lag-.117);
   vec3 motion=reach*f*(lean+f*delay);
   vec3 slope=reach*df*(lean+2.*f*delay);
   // On withdrawal the tongue flattens against the floor of the mouth.
   float amount=(1.-reach)*.81;
   motion.y-=amount*min(pos.y+.232,0.);
   if(pos.y<-.232)slope.y-=amount;
   p.xyz+=mat3(model)*motion;
   skinNormal.y=(nor.y-slope.x*nor.x-slope.z*nor.z)/max(.12,1.+slope.y);
   p.w=1.;
 }
 // Each ear follows its hinge. Strands farther from the skin trail that motion.
 if(foodUV.z==52.||foodUV.z==51.||foodUV.z==57.||(foodUV.z>=63.&&foodUV.z<66.5)){
   float sway=model[0].w,flutter=model[1].w;
   float f=foodUV.x;
   bool ear=foodUV.z==52.;
   
   float loose=f*f;
   vec3 drift=vec3(.36*sway,.16*flutter,.22*flutter+.11*sway);
   float gain=ear?(paint.r<.4?.048:.097):foodUV.z==57.?.042:foodUV.z==51.?.44:floor(foodUV.z+.5)==65.?.157:.64;
   vec3 wave=drift*gain*loose;
   if(foodUV.z>=63.&&foodUV.z<66.5){
     // The short hairs at the mouth are sheltered by the nose.
     // Close to the eye and nasal bones the short hair lies flat.
     // Its free end follows the skin more closely than the ear fringe.
     float orbit=smoothstep(4.3,8.26,-pos.z)*(1.-smoothstep(3.1,6.5,abs(pos.y-1.53)));
     wave*=mix(.061,1.,smoothstep(-15.24,-9.4,pos.z))*(1.-.83*orbit);
     wave+=muzzleSkin(pos,model[2].w,floor(foodUV.z),skinNormal);
     if(pos.z<-.5 && pos.y>-3.9 && (fract(paint.a)>0.||model[2].w>.16))
       wave+=orbitalSkin(pos,floor(foodUV.z),skinNormal);
   }
if(ear){
     // A shallow fold develops on the leading edge as the sheet swings.
     // Twist and follow-through vanish at the cartilage hinge.
     float y=clamp((.65-pos.y)/1.65,0.,1.);
     float h=y*y*(3.-2.*y);
     float fade=-6.*y*(1.-y)/1.65;
     // A thinner retriever flap starts bending closer to the root.
     // Differentiate the same weight for the moving surface normal.
     float flex=paint.r>.4?.36:0.;
     float progress=mix(h*h,h,flex);
     float swayLag=.143*sway-.112*flutter;
     float angle=swayLag*progress;
     float cs=cos(angle),sn=sin(angle);
     mat2 R=mat2(cs,sn,-sn,cs);
     vec2 origin=vec2(1.13,.084);
     vec2 v=R*(pos.xz-origin);
     vec3 pull=vec3(.094*flutter+.058*sway,.048*abs(sway),.158*sway-.074*flutter);
     vec3 twist=vec3(-v.y,0.,v.x)*swayLag;
     vec3 grad=mix(2.*h,1.,flex)*fade*(twist+pull);
     skinNormal.xz=R*skinNormal.xz;
     skinNormal.y=(skinNormal.y-dot(skinNormal.xz,grad.xz))/(1.+grad.y);
     wave.xz+=v+origin-pos.xz;
     wave+=pull*progress;
     // Straighter hair streams behind the ear, small curls move together.
     float soft=paint.r<.4?.44:.79;
     wave+=loose*soft*vec3(.017*flutter,-.031*abs(sway),.043*flutter)*h;
   }

   if(foodUV.z==57.){
     // Pitch and fold in physical units. Hold the broad root against
     // the temporal muscle even during a fast twitch. The tip lags.
     bool black=paint.r<.11;
     vec3 scale=black?vec3(5.16,11.68,5.56):vec3(4.35,10.79,6.13);
     vec3 joint=vec3(-.07,.13,0.),v=(pos-joint)*scale;
     vec3 axis=skinNormal/scale;
     float hinge=smoothstep(.121,.847,pos.y);
     float tilt=hinge*(sway+.032*model[2].w*pos.y);
     float fold=hinge*flutter;
     mat2 A=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt));
     mat2 B=mat2(cos(fold),-sin(fold),sin(fold),cos(fold));
     v.xy=B*v.xy;v.yz=A*v.yz;
     axis.xy=B*axis.xy;axis.yz=A*axis.yz;
     wave+=v/scale+joint-pos;
     skinNormal=axis*scale;
   }
   p.xyz+=mat3(model)*wave;
   if(!ear&&foodUV.z<63.)skinNormal+=.12*wave;
   p.w=1.;
 }
// The fractional part of tag 53 carries the distance along the tail.
 // A curled tip can hang below the root, so height is not a valid weight.
 if(foodUV.z>=53.&&foodUV.z<53.5){
   float u=clamp((foodUV.z-53.)*2.5,0.,1.);
   float phase=fract(paint.a)*15.7079632679;
   bool jindo=paint.b>.655,black=paint.r<.109;
   bool poodle=!black&&paint.r<.36;
   vec3 v=pos;
   // Apply rotations from distal to proximal around the local centreline.
   // The free ends of the guard hairs follow with a small phase delay.
   for(int i=2;i>=0;i--){
     float k=float(i);
     float at=.086+.279*k;
     float w=smoothstep(at-.085,at+.136,u);
     vec2 pivot,axis;
     if(jindo){
       float a=4.48*at;
       pivot=vec2(6.31*(1.-cos(a)),6.92*sin(a)+1.);
       axis=vec2(sin(a),cos(a));
     }else if(black){
       float a=2.06*at;
       pivot=vec2(8.7*(1.-cos(a)),10.9*sin(a));
       axis=normalize(vec2(8.7*sin(a),10.9*cos(a)));
     }else if(poodle){
       pivot=i==0?vec2(.26,1.62):i==1?vec2(7.11,5.93):vec2(13.05,7.13);
       axis=i==0?vec2(.68,.733):vec2(.981,.194);
     }else{
       pivot=i==0?vec2(.42,2.06):i==1?vec2(2.53,9.11):vec2(3.52,17.1);
       axis=i==0?vec2(.283,.959):i==1?vec2(.218,.976):vec2(-.119,.993);
     }
     float wave=sin(phase-.47-.56*k-foodUV.x*.205);
     float bend=w*wave*(jindo?.119:poodle?.128:black?.211:.189);
     float c=cos(bend),s=sin(bend);
     mat2 rot=mat2(c,-s,s,c);
     float y=dot(v.yz-pivot,axis);
     vec2 point=rot*vec2(v.x,y);
     v.x=point.x;
     v.yz+=axis*(point.y-y);
     float ny=dot(skinNormal.yz,axis);
     vec2 turned=rot*vec2(skinNormal.x,ny);
     skinNormal.x=turned.x;
     skinNormal.yz+=axis*(turned.y-ny);
   }
   // Let the root set and the distal vertebrae follow. Bend about the
   // actual exit through the coat, with a little vertical recoil.
   float open=smoothstep(.056,.462,u);
   float hum=open*model[1].w;
   float turn=open*model[0].w*(jindo?.39:.782);
   mat2 pitch=mat2(cos(hum),-sin(hum),sin(hum),cos(hum));
   mat2 yaw=mat2(cos(turn),-sin(turn),sin(turn),cos(turn));
   vec3 dock=vec3(0.,poodle?1.66:.35,jindo?3.:2.46);
   v-=dock;
   v.yz=pitch*v.yz;
   v.xz=yaw*v.xz;
   skinNormal.yz=pitch*skinNormal.yz;
   skinNormal.xz=yaw*skinNormal.xz;
   v+=dock;
   v.y-=u*u*(.12+.23*foodUV.x)*sin(phase-1.07);
   p.xyz=mat3(model)*v+model[3].xyz;
   p.w=1.;
 }
 if(foodUV.z==48.){
   float code=fract(paint.a);
   float phase=code*15.70796327;
   bool rest=mod(floor(paint.a),2.)>0.;
   float side=clamp(pos.x*.2,-1.,1.);
   float blade=exp(-pow(abs((pos.z+12.)*.165),2.));
   float hip=exp(-pow(abs((pos.z-12.)*.161),2.));
   float rib=max(0.,1.-abs(pos.z+4.)*.091);
   float reach=rest?0.:side*sin(phase);
   float push=rest?0.:side*sin(phase-.32);
   float breath=rest?code*5.-1.:.46*cos(phase*2.);
   float compression=(.62*reach*blade-.83*push*hip)*abs(side);
   vec3 delta=vec3(0.);
   delta.x=side*(compression+.43*rib*breath);
   delta.y=(.51*blade*reach-.52*hip*push)+.25*rib*breath;
   delta.z=(push*hip-reach*blade)*1.47;
   delta.z+=foodUV.x*.29*(reach-push*.41);
   p.xyz+=mat3(model)*delta;
   skinNormal.z+=.09*compression*(pos.z<0.?1.:-1.);
 }

#endif
#ifdef SCENERY_ONLY
 // Retain a little natural lean. The rigid shadow is always at the same root.
 if(sprigOn>.5&&!depthOnly&&((paint.a>=14.&&paint.a<=17.)||(paint.a==10.&&model[3].y<.6))){
   vec3 right=normalize(vec3(camera[0].x,0.,camera[2].x));
   vec3 front=vec3(-right.z,0.,right.x);
   float width=length(model[0].xyz);
   p.xyz+=.84*(pos.x*(right*width-model[0].xyz)+pos.z*(front*width-model[2].xyz));
   p.xyz-=front*pos.y*length(model[1].xyz)*.16;
 }
#endif
 if(paint.a==16.||paint.a==22.){
   float bend=pos.y*pos.y*length(model[1].xyz);
   p.x+=bend*.024*sin(windClock*1.4+model[3].x*.008+model[3].z*.006);
 }
 pupilLight=0.;gaze=vec2(model[0].w,model[1].w);world=p.xyz;localPosition=pos;restAxis=nor;recipe=foodUV.xy;lipDistance=(fract(foodUV.z)-.2)/.094;foodId=int(foodUV.z+.5);
#ifndef SCENERY_ONLY
 if(foodId==56){
   // Incident view in the mirrored local orbital frame, before projection.
   // Keep the two pupils coupled to the orientation of the skull
   // rather than to the view vector or the moving surface normals.
   vec3 facing=-normalize(model[2].xyz);
   vec3 east=normalize(model[0].xyz),up=normalize(model[1].xyz);
   vec3 daylight=normalize(vec3(-.68,1.,-.46));
   pupilLight=smoothstep(-.41,.73,dot(facing,daylight));
   // Eye batches don't sample the coat atlas. Reuse the local position
   // channel for incident light in the left or right orbital frame.
   localPosition=vec3(dot(east,daylight),dot(up,daylight),dot(facing,daylight));
   vec3 toEye=eye-p.xyz;
   restAxis=vec3(dot(toEye,normalize(model[0].xyz)),dot(toEye,normalize(model[1].xyz)),
     -dot(toEye,normalize(model[2].xyz)));
 }
#endif
 vec4 ls=sun*p;
 gl_Position=depthOnly?ls:camera*p;
 lightPos=ls.xyz*.5+.5;
 normal=mat3(model)*(skinNormal/vec3(dot(model[0].xyz,model[0].xyz),dot(model[1].xyz,model[1].xyz),dot(model[2].xyz,model[2].xyz)));
}`;
const fragment=`#version 300 es
precision highp float;
precision highp sampler2DShadow;
uniform sampler2DShadow depths;
uniform sampler2D mirrorMap;
uniform bool reflected;
uniform vec2 viewport;
uniform float seaLevel,focusDepth;
uniform sampler2D villaGrain;
uniform mat4 sun;
uniform vec3 eye;
uniform float time;
uniform bool depthOnly;
uniform sampler2D sprigs;
uniform float sprigOn;
in vec3 normal,world,lightPos;
in vec4 pigment;
centroid in vec3 localPosition;
out vec4 color;
// Integrate low morning haze along the last metres of the view ray. The
// shadow projection is orthographic, so its increment is constant per ray.
vec3 sunHaze(vec3 c,vec3 sight,float distanceToEye){
 float edge=max(abs(world.x),abs(world.z));
 if(world.y>4.8||edge>=8.5)return c;
 float span=min(distanceToEye,5.2);
 vec3 dv=mat3(sun)*sight*(.5*span);
 float haze=0.,shade=0.;
 float phase=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
 for(int i=0;i<5;i++){
   float t=(float(i)+.24+.52*phase)*.2;
   vec3 sampleAt=lightPos+t*dv;
   float cloud=1.-smoothstep(.35,4.8,world.y+sight.y*span*t);
   cloud*=1.-smoothstep(.45,.5,max(abs(sampleAt.x-.5),abs(sampleAt.y-.5)));
   haze+=cloud;
   shade+=cloud*(1.-texture(depths,sampleAt));
 }
 float through=(haze-shade)*.023;
 vec3 mist=c*(1.-haze*.014)+vec3(1.,.83,.55)*through+vec3(.3,.48,.67)*shade*.007;
 return mix(mist,c,smoothstep(7.,8.5,edge));
}
// Cook-Torrance in linear light. The grain tile doubles as a micro-normal
// map in the plane of the surface. Only buildings and rocks use these lobes.
vec3 villa(vec3 albedo,int m,vec3 n,vec3 v,vec3 l,float shadow){
 bool metal=m==18,glass=m==19;
 vec3 axis=abs(n.y)>.85?vec3(0,0,1):vec3(0,1,0);
 vec3 x=normalize(cross(axis,n)),y=cross(n,x);
 vec2 uv=vec2(dot(world,x),dot(world,y))*(m==5?vec2(.48,.075):vec2(.25));
 vec3 grain=texture(villaGrain,uv).rgb;
 float rough=metal?.29:glass?.19:m==21?.35:m==5?.54:m==7?.64:m==8?.78:.9;
 rough=clamp(rough+(grain.r-.5)*.21,.18,.96);
 n=normalize(n+(x*(grain.g-.5)+y*(grain.b-.5))*(glass?.024:m==21?.06:metal?.12:m==8?.56:.32));
 vec3 h=normalize(l+v);
 float nl=max(0.,dot(n,l)),nv=max(.001,dot(n,v)),nh=max(0.,dot(n,h));
 float a=rough*rough,aa=a*a,b=nh*nh*(aa-1.)+1.;
 float D=aa/(b*b);
 float V=.5/max(.001,nl*mix(nv,1.,a)+nv*mix(nl,1.,a));
 vec3 dye=albedo*albedo,f0=metal?dye:vec3(.04);
 vec3 F=mix(f0,vec3(1.),pow(1.-clamp(dot(v,h),0.,1.),5.));
 vec3 diffuse=metal?vec3(0.):dye*(1.-F);
 vec3 sunlit=(diffuse+F*D*V)*vec3(1.17,.96,.71)*(shadow*nl);
 vec3 sky=mix(vec3(.32,.22,.13),vec3(.65,.83,1.),smoothstep(-.24,.54,reflect(-v,n).y));
 vec3 room=diffuse*mix(vec3(.17,.13,.11),vec3(.39,.49,.63),n.y*.5+.5);
 room+=sky*mix(f0,vec3(1.-rough),pow(1.-min(1.,nv),5.))*(1.-rough*.77);
 if(m==21)room+=.13*sky*pow(1.-min(1.,nv),2.)+.04*dye;
 vec3 c=sqrt(max(vec3(0.),room+sunlit));
 return c/(1.+.7*max(vec3(0.),c-.9));
}
// Materials: 0 matte, 1 glossy, 2 lawn, 3 sea, 4 unlit, 5 wood, 6 lime plaster,
// 7 terracotta tiles, 8 natural stone, 9 foliage, 10..17 sprigs, 18 brass, 19 glass, 20 sky, 21 satin coating.
// With the plant atlas loaded, 10..17 are alpha cut-out cells 0..7 of a
// 4x2 premultiplied atlas, mapped over the local XY plane of the mesh.
// villaGrain is a 128px tiling noise: R broad, G medium, B fine.
void main(){
 int m=int(pigment.a+.5);
 if(reflected&&(m==3||world.y<seaLevel))discard;
 if(m==20){
   if(depthOnly)discard;
   float height=(world.y-seaLevel)*.09;
   float arc=atan(world.x,world.z)*.63662;
   float glow=pow(max(0.,dot(normalize(world.xz),vec2(-.828,.56))),3.);
   vec2 skyUV=vec2(arc*1.5+.06,height*.61+.04);
   vec2 wisps=textureLod(villaGrain,skyUV,0.).rg;
   float plume=textureLod(villaGrain,skyUV*vec2(2.,2.6)-.136,0.).r;
   float cloud=smoothstep(.465,.75,dot(wisps,vec2(.61,.21))+.18*plume)*smoothstep(.11,.43,height);
   vec3 sky=mix(vec3(1.,.907,.764),vec3(.31,.7,.94),smoothstep(.04,1.0,height));
   sky=mix(sky,vec3(1.,.98,.93),cloud*.72+.17*glow);
   color=vec4(sky,1.);return;
 }
 bool plant=sprigOn>.5&&m>9&&m<18;
 vec4 frond=vec4(1);
 if(plant){
   vec2 uv=clamp(localPosition.xy*vec2(.5,-.5)+.5,.03,.97);
   frond=texture(sprigs,(uv+vec2(float((m-10)&3),float((m-10)>>2)))*vec2(.25,.5));
   if(frond.a<.34)discard;
 }
 if(depthOnly){color=vec4(1);return;}
 vec3 n=normalize(normal),l=normalize(vec3(-.56,1.,.38)),v=normalize(eye-world);
 // Leaves are lit from both sides: lean the normal to the sky so a
 // turning card neither flips dark nor flashes.
 if(plant)n=normalize(n*.3+vec3(0.,1.,0.));
 float ndl=dot(n,l),far=length(eye-world);
 float direct=smoothstep(-.35,1.,ndl);
 vec3 base=pigment.rgb;
 if(plant)base*=min(vec3(1.),frond.rgb/frond.a)*(.8+.2*smoothstep(-1.,.4,localPosition.y));
 // The reflected pass needs silhouette and sun, without sampling itself.
 if(reflected){color=vec4(base*(vec3(.59,.64,.71)+vec3(.54,.47,.33)*direct),1.);return;}
 float gloss=m==1?.3:m==0?.03:0.,sheen=m<2?.04:0.,through=0.;
 if(m==2){
   vec2 p=world.xz;
   vec3 a=texture(villaGrain,p*.07).rgb,b=texture(villaGrain,p*vec2(.6,.43)+a.rg*.028).rgb;
   float meadow=a.r*.65+a.g*.35,tuft=b.g*.24+b.b*.76;
   base*=mix(vec3(.56,.72,.69),vec3(1.12,1.1,.96),meadow)*(.77+.43*tuft);
   base=mix(base,base*vec3(1.12,1.03,.74),smoothstep(.5,.93,b.r)*.38);
   base*=mix(vec3(.84,.92,1.06),vec3(1.03,.99,.91),smoothstep(.23,.82,meadow));
 }else if(m==3){
   vec2 p=world.xz*vec2(.045,.15);
   vec3 a=texture(villaGrain,p+time*vec2(.011,.019)).rgb,b=texture(villaGrain,p*2.3-time*vec2(.016,-.012)).rgb;
   float wave=a.r*.6+b.g*.4;
   base=mix(vec3(.22,.60,.59),vec3(.05,.28,.45),smoothstep(7.,26.,length(world.xz)))*(.84+.32*wave);
   if(seaLevel<0.){
     vec2 ripple=(vec2(a.g+b.r,b.g+a.r)-1.)*vec2(.011,.023);
     vec3 scene=texture(mirrorMap,gl_FragCoord.xy/viewport+ripple).rgb;
     float fresnel=pow(1.-clamp(v.y,0.,1.),4.);
     base=mix(base,scene*vec3(.86,.97,1.),.32+.43*fresnel);
     // Narrow glints on wave crests, strongest looking towards the sun.
     vec3 waveNormal=normalize(vec3((a.g+b.b-1.)*.42,1.,(a.b+b.r-1.)*.32));
     float glint=pow(max(0.,dot(waveNormal,normalize(v+l))),76.);
     base+=vec3(1.,.9,.72)*glint*.72;
   }else base=mix(base,vec3(.62,.8,.9),pow(1.-max(v.y,0.),4.)*.55);
   base+=vec3(1.,.95,.82)*smoothstep(.5,.72,a.g*b.r)*.35;
 }else if(m==7){
   float row=world.y/.15,fr=fract(row),id=floor(row);
   vec3 an=abs(n);
   float along=(an.z>an.x?world.x:world.z)/.17;
   float c=along+.5*mod(id,2.),fc=fract(c);
   float keep=1.-smoothstep(.3,.7,fwidth(row)+fwidth(along));
   float tile=(.8+.22*sin(fc*3.1416))*(1.-.42*smoothstep(.7,1.,fr))*(1.1-.1*smoothstep(0.,.22,fr))
     *mix(.62,1.,smoothstep(0.,.09,min(fc,1.-fc)));
   float tint=textureLod(villaGrain,(vec2(floor(c),id)+.5)/128.,0.).b;
   base*=mix(.9,tile*(.86+.28*tint),keep)*(.94+.12*texture(villaGrain,world.xz*.3+world.y*.2).r);
 }else if(m>4&&m<10){
   vec3 an=abs(n);
   vec2 uv=m==5?(an.y>.7?world.zx:(an.x>an.z?world.zy:world.xy))*vec2(.5,.06)
     :(world.xy+world.z*vec2(.6,.4))*(m==6?.3:m==8?.28:.6);
   vec3 a=texture(villaGrain,uv).rgb;
   float vein=1.-smoothstep(0.,.05,abs(a.g-.5));
   if(m==5)base*=(.8+.3*a.g)*(.93+.14*a.r)*(1.-.16*vein);
   else if(m==6)base*=(.9+.1*a.r+.07*a.g+.04*(a.b-.5))*(1.-(.05+.12*a.r)*(1.-smoothstep(0.,.55,world.y)));
   else if(m==8)base*=mix(vec3(1.05,1.,.93),vec3(.92,.96,1.02),a.r)*(.88+.21*a.g+.11*(a.b-.5))*(1.-.055*vein);
   else{base*=mix(vec3(.6,.72,.6),vec3(1.18,1.2,.84),a.g*.6+a.r*.4);through=.35;}
 }
 float shadow=1.;
 if(all(greaterThan(lightPos,vec3(.001)))&&all(lessThan(lightPos,vec3(.999)))&&ndl>0.){
   vec3 q=lightPos-vec3(0.,0.,.00042+.0012*(1.-ndl)+(plant?.0016:0.));
   vec2 d=vec2(.00062);
   shadow=(texture(depths,q+vec3(d,0.))+texture(depths,q-vec3(d,0.))+
           texture(depths,q+vec3(d.x,-d.y,0.))+texture(depths,q+vec3(-d.x,d.y,0.)))*.25;
 }
 // Warm sun over a cool sky fill; shadows stay blue rather than grey.
 vec3 ambient=mix(vec3(.4,.36,.33),vec3(.56,.64,.8),n.y*.5+.5);
 vec3 lit=base*(ambient+vec3(.66,.55,.37)*direct*mix(plant?.4:.1,1.,shadow));
 lit+=base*vec3(.3,.36,.1)*through*(1.-smoothstep(-.8,.2,ndl));
 if(sheen>0.)lit+=vec3(.86,.95,1.)*pow(1.-abs(dot(n,v)),3.)*sheen
   +vec3(1.,.94,.8)*pow(max(0.,dot(n,normalize(l+v))),24.)*gloss*shadow;
 if((m>=5&&m<=8)||m==18||m==19||m==21)lit=villa(base,m,n,v,l,shadow);
 else if(m==4||(m>9&&!plant))lit=base;
 if(m!=4)lit=sunHaze(lit,v,far);
 float horizon=1.-smoothstep(.12,.65,v.y);
 float air=smoothstep(23.,53.,far)*(1.-.22*smoothstep(.5,4.,world.y));
 float grey=dot(lit,vec3(.2126,.7152,.0722));
 vec3 mist=mix(vec3(.61,.78,.89),vec3(.93,.90,.81),horizon*.75);
 lit=mix(mix(lit,vec3(grey),air*.32),mist,air*(.5+.12*horizon));
 // Painted pups are composited last. Protect number strokes, toys, gear
 // and their silhouettes; only scenery goes through the lens.
 float coc=0.;
 if(focusDepth>0.&&m!=4&&m!=1&&(m!=0||length(world.xz)>6.))
   coc=smoothstep(.09,.53,abs(focusDepth*gl_FragCoord.w-1.));
 color=vec4(lit,1.-coc);
}`;
// Tiling value noise for the default shader, built once per context.
// Alpha stays opaque so unpack premultiplication cannot alter it.
function grainPixels(){
 const N=128,px=new Uint8Array(N*N*4).fill(255);let seed=20261216;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>8)/16777216;
 [8,32,128].forEach((cells,ch)=>{
   const lat=Float32Array.from({length:cells*cells},rnd),step=N/cells;
   for(let y=0;y<N;y++)for(let x=0;x<N;x++){
     const u=x/step,v=y/step,i=u|0,j=v|0,i1=(i+1)%cells,j1=(j+1)%cells;
     let fx=u-i,fy=v-j;fx*=fx*(3-2*fx);fy*=fy*(3-2*fy);
     const a=lat[j*cells+i],b=lat[j*cells+i1],c=lat[j1*cells+i],d=lat[j1*cells+i1];
     px[(y*N+x)*4+ch]=255*(a+(b-a)*fx+(c-a)*fy+(a-b-c+d)*fx*fy);
   }
 });
 return px;
}
// Column-major affine transforms. Parent groups hold rotation and uniform scale only.
// out, when given, is overwritten and returned instead of allocating. It must not alias a or b.
function mul(a,b,out){
 const m=out||new Float32Array(16);
 for(let j=0;j<16;j+=4)for(let i=0;i<4;i++)m[j+i]=a[i]*b[j]+a[4+i]*b[j+1]+a[8+i]*b[j+2]+a[12+i]*b[j+3];
 return m;
}
function tr(x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1,out){
 const a=cos(rx),b=sin(rx),c=cos(ry),d=sin(ry),e=cos(rz),f=sin(rz);
 if(!out)return [s*(c*e+d*b*f),s*a*f,s*(c*b*f-d*e),0,s*(d*b*e-c*f),s*a*e,s*(d*f+c*b*e),0,s*d*a,-s*b,s*c*a,0,x,y,z,1];
 out[0]=s*(c*e+d*b*f);out[1]=s*a*f;out[2]=s*(c*b*f-d*e);out[3]=0;
 out[4]=s*(d*b*e-c*f);out[5]=s*a*e;out[6]=s*(d*f+c*b*e);out[7]=0;
 out[8]=s*d*a;out[9]=-s*b;out[10]=s*c*a;out[11]=0;
 out[12]=x;out[13]=y;out[14]=z;out[15]=1;
 return out;
}
function view(yaw,pitch,dist,height,half,aspect,ortho=false){
 const c=cos(yaw),s=sin(yaw),a=cos(pitch),b=sin(pitch);
 const m=[c,-b*s,a*s,0,0,a,b,0,-s,-b*c,a*c,0,0,-height*a,-dist-height*b,1];
 const h=half/aspect;
 const p=ortho?[1/half,0,0,0,0,1/h,0,0,0,0,-2/42,0,0,0,-1,1]:
 [dist/half,0,0,0,0,dist/h,0,0,0,0,-61/59,-1,0,0,-120/59,0];
 return {matrix:mul(p,m),eye:[dist*a*s,height+dist*b,dist*a*c]};
}
function mesh(type){
 const data=[],indices=[];
 function grid(cols,rows,fn){
   const start=data.length/6;
   for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
     const k=start+j*(cols+1)+i;
     data.push(...fn(i/cols,j/rows));
     if(j*i)indices.push(k-cols-2,k-cols-1,k,k-cols-2,k,k-1);
   }
 }
 if(type==="ball"||type==="bud"){
   const k=type==="bud"?5:10;
   grid(k*2,k,(u,v)=>{
     const theta=u*2*PI,t=(v-.5)*PI;
     const p=[sin(theta)*cos(t),sin(t),cos(theta)*cos(t)];
     return p.concat(p);
   });
 }else if(type==="box"||type==="tile"){
   const b=type==="tile"?0:.16;
   for(let j=0;j<3;j++)for(const sign of [-1,1]){
     grid(b?3:1,b?3:1,(u,v)=>{
       const p=[0,0,0];p[j]=sign;
       p[(j+1)%3]=(2*u-1)*(u>0&&u<1?3*(1-b):1);
       p[(j+2)%3]=(2*v-1)*(v>0&&v<1?3*(1-b):1);
       if(!b){const n=[0,0,0];n[j]=sign;return p.concat(n);}
       const q=p.map(x=>Math.min(1-b,Math.max(b-1,x)));
       const n=p.map((x,i)=>x-q[i]),len=hypot(...n);
       return q.map((x,i)=>x+n[i]*b/len).concat(n.map(x=>x/len));
     });
   }
 }else if(type==="ring"){
   grid(24,7,(u,v)=>{
     const a=u*2*PI,b=v*2*PI,r=1+.125*cos(b);
     return [r*sin(a),.125*sin(b),r*cos(a),cos(b)*sin(a),sin(b),cos(b)*cos(a)];
   });
 }else if(type==="sprig"){
   // Card in the local XY plane, creased down the middle so both wings
   // lean towards +Z and it never turns fully edge-on.
   grid(2,1,(u,v)=>{
     const x=2*u-1,s=Math.sign(x),k=hypot(.22,1);
     return [x,2*v-1,.22*Math.abs(x),-.22*s/k,0,s?1/k:1];
   });
 }else{
   const taper=type==="cone"?1:0;
   grid(24,1,(u,v)=>{
     const a=u*2*PI,r=1-v*taper;
     return [r*sin(a),2*v-1,r*cos(a),sin(a),taper*.5,cos(a)];
   });
   for(const side of [-1,1])grid(24,1,(u,v)=>{
     const a=u*2*PI,r=v*(side===1?1-taper:1);
     return [r*sin(a),side,r*cos(a),0,side,0];
   });
 }
 return {data,indices};
}
function create(canvas,config={}){
 // Copying the mirrored colour buffer to RGBA needs an alpha channel.
 const coast=Number.isFinite(config.seaLevel);
 const gl=canvas.getContext("webgl2",{alpha:!!(config.transparent||coast||config.lens),antialias:config.aa!==false,powerPreference:"low-power"});
 if(!gl)return null;
const resources=[];
 function resource(kind){
   const x=gl["create"+kind]();resources.push(()=>gl["delete"+kind](x));return x;
 }
 // Submit all links first. Waiting for individual shaders here serializes
 // independent programs on browsers that support background compilation.
 function compile(type,src){
   const shader=gl.createShader(type);
   if(!shader)return null;
   gl.shaderSource(shader,src);
   gl.compileShader(shader);
   return shader;
 }
 // Sprite-based games still use the wind, food and lighting transforms,
 // but never submit skinned dogs. Leave the village program untouched.
 const vs=compile(gl.VERTEX_SHADER,config.sceneryOnly?
   vertex.replace("#version 300 es","#version 300 es\n#define SCENERY_ONLY"):vertex);
 const passes=(config.fragments||[config.fragment||fragment]).map(src=>{
   const program=resource("Program"),fs=compile(gl.FRAGMENT_SHADER,src);
   gl.attachShader(program,vs);gl.attachShader(program,fs);
   gl.linkProgram(program);
   const cache=new Map();
   const u=name=>{
     if(!cache.has(name))cache.set(name,gl.getUniformLocation(program,name));
     return cache.get(name);
   };
   return {program,fs,u,groups:Object.create(null)};
 });
 // Opt-in: let the caller keep its fallback on screen while drivers link.
 const parallel=config.asyncCompile?gl.getExtension("KHR_parallel_shader_compile"):null;
 // Prepare static game textures during shader linking. Never wait on a bitmap.
 let prepared;
 function releaseTextures(){
   if(!prepared)return;
   for(const bitmap of prepared.values())bitmap.close();
   prepared=null;
   canvas.removeEventListener("webglcontextlost",releaseTextures);
 }
 function upload(image){
   const bitmap=prepared?.get(image);
   if(bitmap){
     try{
       gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,bitmap);
       // WebGL can signal an invalid source without throwing. Only check at startup.
       if(gl.getError()===gl.NO_ERROR||gl.isContextLost())return;
     }catch{} // Use the existing image if this driver rejects the bitmap.
   }
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
 }
 function finish(){
 try{
   // Give background shader compilation a head start while the CPU
   // sculpts the coat. Plain village scenes supply their shapes directly.
   if(config.buildShapes&&!config.shapes){
     gl.flush();
     config={...config,shapes:config.buildShapes()};
   }
   for(const {program,fs} of passes){
     if(!gl.getProgramParameter(program,gl.LINK_STATUS))
       throw Error([gl.getProgramInfoLog(program),gl.getShaderInfoLog(vs),gl.getShaderInfoLog(fs)].filter(Boolean).join("\n"));
   }
 }catch(error){
   for(const free of resources)free();
   throw error;
 }finally{
   gl.deleteShader(vs);
   for(const {fs} of passes)gl.deleteShader(fs);
 }
 for(const {program,u} of passes){
   gl.useProgram(program);
   // Each mirrored face uses one set of reference roots. Upload once
   // after the meshes exist, shared by every close and distant instance.
   const pad=u("rootPads[0]");
   if(pad!==null)gl.uniform3fv(pad,config.shapes.whiskers0.rootPads);
   for(const [slot,name] of ["depths","surfaces","mirrorMap","pantry","follicles","underfur","villaGrain"].entries()){
     const loc=u(name);
     if(loc!==null)gl.uniform1i(loc,slot);
   }
 }
 // Only contexts running the default shader pay for the grain texture.
 if(passes.some(({u})=>u("villaGrain")!==null)){
   gl.activeTexture(gl.TEXTURE6);
   gl.bindTexture(gl.TEXTURE_2D,resource("Texture"));
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,128,128,0,gl.RGBA,gl.UNSIGNED_BYTE,grainPixels());
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
   gl.generateMipmap(gl.TEXTURE_2D);
   gl.activeTexture(gl.TEXTURE0);
 }
 // Plant cut-outs, default shader only. Until an atlas is uploaded the
 // sampler shares the grain unit and materials 10..17 stay unlit.
 const leafy=passes.filter(({u})=>u("sprigs")!==null);
 if(leafy.length){
   const art=window.PupModels?.foliageAtlas?.();
   if(art){
     gl.activeTexture(gl.TEXTURE8); // The dog sprites rebind unit 7 on every draw.
     gl.bindTexture(gl.TEXTURE_2D,resource("Texture"));
     // Premultiplied texels keep mip levels free of dark fringes.
     gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,art);
     gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAX_LEVEL,3);
     gl.generateMipmap(gl.TEXTURE_2D);
     gl.activeTexture(gl.TEXTURE0);
     art.width=art.height=0;
   }
   for(const {program,u} of leafy){
     gl.useProgram(program);
     gl.uniform1i(u("sprigs"),art?8:6);
     gl.uniform1f(u("sprigOn"),art?1:0);
   }
 }
 if(config.atlas){
   const surface=resource("Texture");
   gl.activeTexture(gl.TEXTURE1);
   gl.bindTexture(gl.TEXTURE_2D,surface);
   upload(config.atlas);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   gl.generateMipmap(gl.TEXTURE_2D);
   
   gl.activeTexture(gl.TEXTURE0);
 }
 if(config.fleece){
   gl.activeTexture(gl.TEXTURE5);
   gl.bindTexture(gl.TEXTURE_2D,resource("Texture"));
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,config.fleece);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAX_LEVEL,5);
   gl.generateMipmap(gl.TEXTURE_2D);
   gl.activeTexture(gl.TEXTURE0);
 }
 if(config.dogFur){
   gl.activeTexture(gl.TEXTURE4);
   gl.bindTexture(gl.TEXTURE_2D,resource("Texture"));
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,config.dogFur);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAX_LEVEL,5);
   gl.generateMipmap(gl.TEXTURE_2D);
   gl.activeTexture(gl.TEXTURE0);
 }
 if(config.pantry){
   gl.activeTexture(gl.TEXTURE3);
   gl.bindTexture(gl.TEXTURE_2D,resource("Texture"));
   upload(config.pantry);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAX_LEVEL,5);
   gl.generateMipmap(gl.TEXTURE_2D);
   gl.activeTexture(gl.TEXTURE0);
 }
 const sun=view(Math.atan2(-.56,.38),Math.atan2(1,hypot(.56,.38)),19,0,8.6,1,true);

 const depth=resource("Texture"),frame=resource("Framebuffer"),size=config.shadowSize||1024;
 gl.bindTexture(gl.TEXTURE_2D,depth);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,size,size,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
 for(const [key,v] of [["MIN_FILTER",gl.LINEAR],["MAG_FILTER",gl.LINEAR],["WRAP_S",gl.CLAMP_TO_EDGE],["WRAP_T",gl.CLAMP_TO_EDGE],["COMPARE_MODE",gl.COMPARE_REF_TO_TEXTURE]])
   gl.texParameteri(gl.TEXTURE_2D,gl["TEXTURE_"+key],v);
 gl.bindFramebuffer(gl.FRAMEBUFFER,frame);
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth,0);
 gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error("Shadow buffer unavailable");
 gl.enable(gl.DEPTH_TEST);if(config.transparent)gl.clearColor(0,0,0,0);else gl.clearColor(.43,.82,1,1);
 const order=new Map(["ball","bud","box","tile","cyl","cone","ring",...Object.keys(config.shapes||{}),"sprig"].map((type,i)=>[type,i]));
 // Material-specific instance streams share the same vertex layout.
 // Only allocate geometry when a scene actually uses it.
 function makeGroup(type){
   const vao=resource("VertexArray");gl.bindVertexArray(vao);
   const {data,indices,food}=config.shapes?.[type]||mesh(type);
   gl.bindBuffer(gl.ARRAY_BUFFER,resource("Buffer"));
   gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
   for(let i=0;i<2;i++){
     gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,food?36:24,i*12);
   }
   if(food){gl.enableVertexAttribArray(7);gl.vertexAttribPointer(7,3,gl.FLOAT,false,36,24);}
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,resource("Buffer"));
   gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
   const buffer=resource("Buffer");gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
   for(let i=2;i<7;i++){
     gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,80,(i-2)*16);gl.vertexAttribDivisor(i,1);
   }
   const rig=config.shapes?.[type]?.rig;
   let joints=null;
   if(rig){
     const handle=resource("Buffer");
     gl.bindBuffer(gl.ARRAY_BUFFER,handle);
     for(let i=0;i<8;i++){
       gl.enableVertexAttribArray(8+i);
       gl.vertexAttribPointer(8+i,4,gl.FLOAT,false,128,i*16);
       gl.vertexAttribDivisor(8+i,1);
     }
     joints={handle,data:new Float32Array(32*4)};
   }
   return {rank:order.get(type),eyelid:/^(canthus|smallEye)[0-3]$/.test(type),ground:type==="groundShade",joints,layer:config.shapes?.[type]?.vista?1:0,water:type==="lake",vao,buffer,n:indices.length,buf:new Float32Array(20*1024),count:0};
 }
 let root=tr(),cam,shadowTick=0,shadowKey="",shadowTime=NaN;
 // Optional village lens. Resolve colour only; preserve the real depth buffer
 // for the dogs. A failed lens link should leave the scene usable and opaque.
 function makeLens(){
   const program=resource("Program");
   if(!program)return null;
   const a=compile(gl.VERTEX_SHADER,`#version 300 es
void main(){
 vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
 gl_Position=vec4(p,0.,1.);
}`);
   const b=compile(gl.FRAGMENT_SHADER,`#version 300 es
precision highp float;
uniform sampler2D shot;
out vec4 pixel;
void main(){
 vec2 size=vec2(textureSize(shot,0)),uv=gl_FragCoord.xy/size;
 vec4 c=texture(shot,uv);
 if(c.a>.97){pixel=vec4(c.rgb,1.);return;}
 vec2 radius=(1.-c.a)*clamp(size.y*.0028,1.12,2.7)/size;
 vec3 sum=c.rgb;
 float total=1.;
 vec2 dir=vec2(1.,0.);
 for(int i=0;i<6;i++){
   vec4 s=texture(shot,uv+dir*radius);
   float w=1.-smoothstep(.08,.42,abs(c.a-s.a));
   sum+=w*s.rgb;total+=w;
   dir=mat2(.5,.866,-.866,.5)*dir;
 }
 pixel=vec4(sum/total,1.);
}`);
   if(a&&b){gl.attachShader(program,a);gl.attachShader(program,b);gl.linkProgram(program);}
   gl.deleteShader(a);gl.deleteShader(b);
   if(!a||!b||!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
   const shot=resource("Texture");
   if(!shot)return null;
   gl.useProgram(program);gl.uniform1i(gl.getUniformLocation(program,"shot"),9);
   gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D,shot);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
   for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
   gl.activeTexture(gl.TEXTURE0);
   let w=0,h=0;
   function ready(W,H){
     if(w===W&&h===H)return true;
     if(w<0)return false;
     gl.activeTexture(gl.TEXTURE9);
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
     gl.activeTexture(gl.TEXTURE0);
     if(gl.getError()!==gl.NO_ERROR){w=-1;return false;}
     w=W;h=H;return true;
   }
   function apply(){
     gl.activeTexture(gl.TEXTURE9);
     gl.copyTexSubImage2D(gl.TEXTURE_2D,0,0,0,0,0,w,h);
     gl.activeTexture(gl.TEXTURE0);
     gl.disable(gl.DEPTH_TEST);gl.depthMask(false);
     gl.useProgram(program);gl.drawArrays(gl.TRIANGLES,0,3);
     gl.depthMask(true);gl.enable(gl.DEPTH_TEST);
   }
   return {ready,apply};
 }
 const lens=config.lens&&makeLens();
 // An allocation failure here belongs to the optional lens, not the next pup upload.
 if(config.lens&&!lens)gl.getError();
 // Reuse a half resolution reflection target. All passes share the same VAOs.
 let lake=null,rw=0,rh=0,mirrorKey="",mirrorTime=NaN,sea=coast;
 function mirror(w,h){
   gl.activeTexture(gl.TEXTURE2);
   if(!lake){
     lake=resource("Texture");
     if(!lake&&coast){
       sea=false;gl.getError();gl.activeTexture(gl.TEXTURE0);return;
     }
     gl.bindTexture(gl.TEXTURE_2D,lake);
     for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
     
   }
   if(w!==rw||h!==rh){
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
     if(coast&&gl.getError()!==gl.NO_ERROR)sea=false;
     else {rw=w;rh=h;}
   }
   gl.activeTexture(gl.TEXTURE0);
 }
 function group(x,y,z,rx,ry,rz,s,fn){
   const prev=root;root=mul(prev,tr(x,y,z,rx,ry,rz,s));try{fn();}finally{root=prev;}
 }
 // Scratch matrices for add(): copied into the instance buffer before the next call.
 const addT=new Array(16).fill(0),addM=new Float32Array(16);
 function add(type,color,x,y,z,w,h,d,rx=0,ry=0,rz=0,mat=0,bones=null){
   const bank=passes[config.programFor?config.programFor(type,mat):0].groups;
   const g=bank[type]||(bank[type]=makeGroup(type)),idx=g.count++*20;
   if(idx===g.buf.length){const a=new Float32Array(idx*2);a.set(g.buf);g.buf=a;}
   const m=mul(root,tr(x,y,z,rx,ry,rz,1,addT),addM);
   for(let i=0;i<3;i++){m[i]*=w;m[i+4]*=h;m[i+8]*=d;}
   // The bottom row is free on affine instances. Used for gaze and torso angles.
   if(bones){m[3]=bones[0];m[7]=bones[1];m[11]=bones[2];}
   if(g.joints){
     if(!bones||bones.length!==36)throw Error("Missing leg targets");
     m[15]=bones[35];
     const rig=g.joints;
     if(rig.data.length<32*g.count){
       const more=new Float32Array(rig.data.length*2);more.set(rig.data);rig.data=more;
     }
     for(let j=0;j<32;j++)rig.data[32*(g.count-1)+j]=bones[3+j];
   }
   g.buf.set(m,idx);
   g.buf[idx+16]=(color>>16)/255;g.buf[idx+17]=((color>>8)&255)/255;g.buf[idx+18]=(color&255)/255;g.buf[idx+19]=mat;
   if(g.joints&&bones.occluders){
     // Four 8-bit angles share two exact 24-bit integers with green and
     // blue. The reserved zero code leaves unrigged colours untouched.
     const o=bones.occluders;
     // Keep the clock shared with the head even when track distance
     // controls the leg cycle. Low byte holds the original coat red.
     if(o.length>4)g.buf[idx+16]=(color>>16)+256*(513+Math.round(512*o[4]));
     const angle=(a,k)=>128+Math.round(Math.max(-127,Math.min(127,a*k)));
     g.buf[idx+17]=((color>>8)&255)+256*angle(o[0],222)+65536*angle(o[1],287);
     g.buf[idx+18]=(color&255)+256*angle(o[2],536)+65536*angle(o[3],222);
   }
 }
 // Static scenery: fn fills the instance buffers once; later frames only
 // restore the counts that draw() cleared. Must be the first adds of a
 // frame so the kept instances stay the prefix of every group.
 let kept=null;
 function still(rebuild,fn){
   if(kept&&!rebuild){for(const g of kept)g.count=g.keep;return;}
   shadowKey=mirrorKey="";fn();kept=[];
   for(const p of passes)for(const k in p.groups){const g=p.groups[k];if(g.count){g.keep=g.count;kept.push(g);}}
 }
 function draw(yaw,pitch,zoom,time,projection,focus){
   cam=projection||view(yaw,pitch,18,1.02,5.04/zoom,canvas.width/canvas.height);
   const W=canvas.width,H=canvas.height,scene=cam.scene;
   const rs=config.reflectScale||(coast?.36:.5);
   if(config.atlas||sea)mirror(scene||sea?Math.ceil(W*rs):1,scene||sea?Math.ceil(H*rs):1);
   // Face and feet share the same depth on this camera-facing painting.
   const plane=lens&&focus&&lens.ready(W,H)?screen(focus.x,0,focus.z)[2]-.35:0;
   const batches=[];
   for(const pass of passes){
     pass.visible=Object.values(pass.groups).filter(g=>g.count).sort((a,b)=>a.rank-b.rank);
     if(!pass.visible.length)continue;
     batches.push(...pass.visible);
     const {program,u}=pass;
     gl.useProgram(program);
     gl.uniform1f(u("time"),time);gl.uniform1f(u("windClock"),time);
     gl.uniform1f(u("night"),cam.night||0);
     gl.uniform2f(u("viewport"),W,H);
     if(coast)gl.uniform1f(u("seaLevel"),sea?config.seaLevel:0);
     if(lens)gl.uniform1f(u("focusDepth"),plane);
     gl.uniform1f(u("region"),cam.region||0);
     gl.uniform1f(u("travel"),cam.travel||0);
     gl.uniformMatrix4fv(u("sun"),false,projection?projection.sun:sun.matrix);
   }
   for(const g of batches){
     if(g.joints){
       gl.bindBuffer(gl.ARRAY_BUFFER,g.joints.handle);
       gl.bufferData(gl.ARRAY_BUFFER,g.joints.data.subarray(0,g.count*32),gl.DYNAMIC_DRAW);
     }
     gl.bindBuffer(gl.ARRAY_BUFFER,g.buffer);
     gl.bufferData(gl.ARRAY_BUFFER,g.buf.subarray(0,g.count*20),gl.DYNAMIC_DRAW);
   }
   function pass(depth,camera,layer,clear,reflect=false){
     gl.bindFramebuffer(gl.FRAMEBUFFER,depth?frame:null);
     gl.bindTexture(gl.TEXTURE_2D,depth?null:depthTexture);
     gl.viewport(0,0,depth?size:reflect?rw:W,depth?size:reflect?rh:H);
     gl.clear(gl.DEPTH_BUFFER_BIT|(clear?gl.COLOR_BUFFER_BIT:0));
     // Feather the narrow lid margin over already shaded skin. Collect
     // the eye batches here so every mesh is still submitted only once.
     let lids=null,lidShader=null;
     for(const {program,u,visible} of passes){
       if(!visible.length)continue;
       gl.useProgram(program);
       gl.uniform1i(u("depthOnly"),depth);
       gl.uniform1i(u("reflected"),reflect);
       gl.uniform3fv(u("eye"),camera.eye);
       gl.uniformMatrix4fv(u("camera"),false,camera.matrix);
       for(const g of visible){
         if(g.ground || g.layer!==layer || (reflect&&g.water))continue;
         if(!depth&&g.eyelid){lidShader=program;(lids??=[]).push(g);continue;}
         gl.bindVertexArray(g.vao);
         gl.drawElementsInstanced(gl.TRIANGLES,g.n,gl.UNSIGNED_SHORT,0,g.count);
       }
     }
     if(lids){
       gl.useProgram(lidShader);
       gl.enable(gl.BLEND);
       gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
       for(const g of lids){
         gl.bindVertexArray(g.vao);
         gl.drawElementsInstanced(gl.TRIANGLES,g.n,gl.UNSIGNED_SHORT,0,g.count);
       }
       gl.disable(gl.BLEND);
     }
   }
   const depthTexture=depth;
   // Light devices refresh the shadow map every other frame; the
   // previous map is still bound, so motion lags by one frame at most.
   // Any change of light, viewport, shape set or a clock jump (new
   // scene, restart, result screen) forces a fresh map, so a skipped
   // frame never shows shadows left over from a different scene.
   const sunKey=(projection?projection.sun:sun.matrix).join(",")+"|"+W+"x"+H+"|"+(scene?1:0)+"|"+batches.map(g=>g.rank).join(",");
   const jump=!(Math.abs(time-shadowTime)<.12);
   if(jump||sunKey!==shadowKey||!(shadowTick%(config.shadowEvery||1))){
     pass(true,cam,0,false);shadowTick=0;shadowKey=sunKey;
   }
   shadowTick++;shadowTime=time;
   // Update immediately on a turn or resize. Between turns, only little
   // boats bob in the reflected distance; the ripples still animate every frame.
   const key=sea?yaw+","+pitch+","+zoom+","+W+","+H:"";
   if(scene||(sea&&(key!==mirrorKey||!(Math.abs(time-mirrorTime)<.18)))){
     const ref=scene||cam,level=scene?scene.level:config.seaLevel;
     const m=ref.matrix.slice(),e=ref.eye.slice();
     for(let i=0;i<4;i++){m[12+i]+=2*level*m[4+i];m[4+i]*=-1;}
     e[1]=2*level-e[1];
     pass(false,{matrix:m,eye:e},scene?1:0,true,true);
     gl.activeTexture(gl.TEXTURE2);
     gl.copyTexSubImage2D(gl.TEXTURE_2D,0,0,0,0,0,rw,rh);
     gl.activeTexture(gl.TEXTURE0);
     if(scene)pass(false,scene,1,true);
     else {mirrorKey=key;mirrorTime=time;}
   }
   pass(false,cam,0,!scene);
   // Premultiplied contact patches only darken visible planks under paws.
   const shade=passes[0].groups.groundShade;
   if(shade?.count){
     gl.useProgram(passes[0].program);
     gl.enable(gl.BLEND);
     gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
     gl.depthMask(false);
     gl.bindVertexArray(shade.vao);
     gl.drawElementsInstanced(gl.TRIANGLES,shade.n,gl.UNSIGNED_SHORT,0,shade.count);
     gl.depthMask(true);
     gl.disable(gl.BLEND);
   }
   for(const g of batches)g.count=0;
   gl.bindVertexArray(null);
   if(plane>0)lens.apply();
 }
 function screen(x,y,z){
   const m=cam.matrix,w=m[3]*x+m[7]*y+m[11]*z+m[15];
   return [(1+(m[0]*x+m[4]*y+m[8]*z+m[12])/w)/2,(1-(m[1]*x+m[5]*y+m[9]*z+m[13])/w)/2,w];
 }
 return {group,add,still,draw,screen,camera:()=>cam,sunMatrix:sun.matrix,lost:()=>gl.isContextLost(),dispose(){for(const f of resources)f();}};
 }
 if(!parallel)return finish();
 if(config.sceneryOnly&&typeof HTMLImageElement!=="undefined"&&typeof createImageBitmap==="function"){
   prepared=new Map();
   canvas.addEventListener("webglcontextlost",releaseTextures);
   for(const img of [config.atlas,config.pantry])if(img instanceof HTMLImageElement){
     try{
       createImageBitmap(img,{premultiplyAlpha:"none"}).then(bitmap=>{
         if(prepared)prepared.set(img,bitmap);else bitmap.close();
       },()=>{});
     }catch{} // Older implementations can reject the options synchronously.
   }
 }
 gl.flush();
 let ready=null,failed=null,nextCheck=0;
 return {pending:true,lost:()=>gl.isContextLost(),
   // Call once per frame: null while linking, the renderer when ready.
   poll(){
     if(failed)throw failed;
     if(ready||gl.isContextLost())return ready;
     try{
       // Build meshes on a separate frame from texture uploads. Completion
       // queries still cross the GPU process boundary on some mobile browsers.
       if(config.buildShapes&&!config.shapes){
         config={...config,shapes:config.buildShapes()};
         return null;
       }
       const now=performance.now();
       if(now<nextCheck)return null;
       nextCheck=now+64;
       for(const {program} of passes)
         if(!gl.getProgramParameter(program,parallel.COMPLETION_STATUS_KHR))return null;
       return ready=finish();
     }catch(error){
       releaseTextures();
       throw failed=error;
     }finally{
       if(ready)releaseTextures();
     }
   },
   // Safe before or after poll() resolves; drops in-flight shaders too.
   dispose(){
     if(!ready&&!failed){
       releaseTextures();
       failed=Error("Renderer disposed");
       gl.deleteShader(vs);
       for(const {fs} of passes)gl.deleteShader(fs);
     }
     for(const f of resources)f();
   }};
}
window.PupGL={create};
})();
