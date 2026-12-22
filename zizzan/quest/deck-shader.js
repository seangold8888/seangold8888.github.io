// Parade-only fragment shader: one small program for every material, so a
// cold start compiles in a fraction of the time of materialShaders().
// Detail comes from the photographed atlases, not procedural noise.
// Usage: PupGL.create({...config, fragments:[window.ZDeckShader]}).
window.ZDeckShader=`#version 300 es
precision highp float;
precision highp sampler2DShadow;
uniform sampler2DShadow depths;
uniform sampler2D surfaces,pantry,mirrorMap;
uniform float night,time,region,travel;
uniform vec3 eye;
uniform vec2 viewport;
uniform bool depthOnly,reflected;
in vec3 normal,world,lightPos;
centroid in vec3 localPosition;
in vec4 pigment;
centroid in vec2 recipe;
flat in int foodId;
out vec4 color;
// Atlas cells: (0,0) wood, (1,0) stone, (0,1) hair, (1,1) metal.
vec3 textile(vec2 uv,vec2 cell){
 vec2 t=1.-abs(fract(uv*.5)*2.-1.);
 return texture(surfaces,.5*(cell+.026+.948*t)).rgb;
}
// Stone swatch as a value texture; a mip bias turns it into soft blobs.
float tn(vec2 p,float bias){
 vec2 t=1.-abs(fract(p*.5)*2.-1.);
 return clamp((texture(surfaces,.5*(vec2(1.026,.026)+.948*t),bias).g-.48)*1.6+.5,0.,1.);
}
vec3 valley(float m,vec3 N,vec3 V,vec3 base){
 vec3 P=world;
 float dusk=float(region==3.||region==6.),dark=float(night>.1);
 vec3 mist=mix(mix(vec3(.91,.89,.77),vec3(1.,.71,.45),dusk),vec3(.17,.29,.43),dark);
 vec3 zen=mix(mix(vec3(.13,.46,.8),vec3(.22,.29,.46),dusk),vec3(.012,.021,.079),dark);
 vec3 sun=normalize(vec3(-.19,dark>.5?.33:dusk>.5?.16:.32,-1.));
 vec3 gold=mix(vec3(1.,.81,.51),vec3(.58,.8,1.),dark);
 if(m==12.){
  float elev=max(0.,-V.y),d=length(-V-sun);
  vec2 uv=-V.xz/(.11+elev);
  float c=.62*tn(uv*vec2(.2,.4)+vec2(.002*time,0.),2.5)+.38*tn(uv*vec2(.53,1.3)+.37,1.);
  vec3 sky=mix(mist,zen,1.-exp(-elev*3.4));
  sky=mix(sky,mix(mist*.95,vec3(1.,.983,.91)-dark*vec3(.72,.62,.51),smoothstep(.36,.66,c)),.62*smoothstep(.5,.7,c));
  return sky+gold*(.12*exp(-d*3.)+.48*exp(-d*13.)+1.35*(1.-smoothstep(.032,.035,d)));
 }
 if(m==15.){
  // Depth-coloured body, ripples only tilt the mirror and catch the sun.
  vec2 p=P.xz-vec2(0.,travel);
  float edge=clamp(V.y,0.,1.),fade=1.-smoothstep(900.,5200.,length(eye-world));
  float med=tn(p*vec2(.003,.009)+time*vec2(.02,-.038),1.5);
  float fin=tn(p*vec2(.01,.036)+time*vec2(-.062,.088)+.3*med,0.);
  float rip=(fin-.5+.8*(med-.5))*fade;
  float shoal=smoothstep(170.,780.,abs(P.x)+90.*(med-.5));
  vec3 body=region==6.?mix(vec3(.06,.235,.345),vec3(.17,.43,.48),shoal):mix(vec3(.05,.295,.27),vec3(.23,.54,.42),shoal);
  body*=(1.+.3*rip)*(1.-dark*.72);
  vec3 refl=min(texture(mirrorMap,gl_FragCoord.xy/viewport+vec2(.006,.03)*rip*(.6+edge)).rgb,vec3(.74,.8,.84));
  vec3 s=mix(body,refl,.09+.45*pow(1.-edge,2.6));
  float crest=smoothstep(.66,.92,fin)*fade;
  s+=gold*(exp(-abs(V.x+sun.x+rip*.14)*10.)*(.034+.28*crest)+.018*crest)*(1.-.5*dark);
  return mix(s,mix(mist,zen,.45)*.7,.4*smoothstep(3600.,9200.,-P.z));
 }
 if(reflected&&P.y< -90.)discard;
 float light=max(0.,dot(N,normalize(vec3(-.83,.73,-.29)))),occ=1.;
 vec3 albedo=base;
 float along=m==14.?localPosition.z:P.z-travel;
 vec2 uv=vec2((m==14.?localPosition.x:P.x)*.61+along*.88,P.y+.085*along);
 if(m==13.||m==14.){
  vec3 cliff=textile(uv*vec2(.0029,.0048),vec2(1,0));
  float detail=tn(uv*.0017,1.5);
  float bed=tn(vec2(uv.x*.0004,P.y*(m==14.?.0026:.008)+detail*.4),0.);
  float face=clamp(N.y+.36*(detail-.5)+.22*(bed-.5),0.,1.);
  // Snow on ledges and gentle slopes; steep faces keep their rock.
  float snow=smoothstep(0.,.26,(P.y-1250.)*.0015+.8*(face-.6)+.5*(detail-.5)+.14*(bed-.5))*smoothstep(.16,.5,face+.25*(bed-.5));
  vec3 rock=mix(vec3(.29,.32,.35),vec3(.43,.415,.39),bed)*(.53+cliff*.82)*(.62+.59*detail)*(.72+.5*bed);
  rock*=mix(.68,1.09,smoothstep(.17,.48,dot(cliff,vec3(.25,.6,.15))));
  if(region==2.)rock*=vec3(1.59,1.52,1.36);
  vec3 forest=mix(albedo,vec3(.25,.285,.165),.29)*mix(vec3(.54,.67,.78),vec3(1.26,1.12,.86),detail)*(.6+.8*cliff.g);
  albedo=mix(rock,forest,smoothstep(.5,.78,face)*(1.-smoothstep(550.,1250.,P.y)));
  albedo=mix(albedo,vec3(.84,.89,.96)*(.88+.15*detail),snow);
  occ=.64+.5*detail;
  light=clamp(light*(.72+.56*detail)*(.8+.4*bed),0.,1.);
  albedo*=.56+.44*smoothstep(-90.,40.,P.y);
  if(m==14.)albedo=mix(albedo,albedo*vec3(.82,.92,1.08),.6)+vec3(.05,.07,.1);
 }else if(m==16.){
  albedo=mix(albedo,vec3(.175,.211,.12),.19)*mix(vec3(.36,.44,.51),vec3(1.22,1.1,.92),localPosition.y)*(.71+.58*tn(uv*.04,0.));
  light=.22+.7*light;
 }else if(m==17.){
  vec2 w=vec2(P.x+P.z,P.y)*vec2(.037,.042),pane=abs(fract(w)-.5);
  float r=tn(floor(w)*.173,0.);
  if(pane.x<.28&&pane.y<.32&&r>.55)return mix(vec3(.46,.87,1.),vec3(1.,.63,.29),fract(r*7.));
 }
 vec3 fill=mix(vec3(.35,.36,.36),vec3(.46,.56,.67),N.y*.5+.5)*occ;
 vec3 lit=albedo*(mix(fill,vec3(.21,.31,.52),dark)+gold*light*(1.5-dark*.75));
 float air=(1.-exp(-max(0.,-P.z-900.)*.00012))*(1.-.3*smoothstep(700.,3000.,P.y));
 lit=mix(lit,mix(mist,zen,.6),air*(.7+.14*exp(-abs(P.y-90.)*.004)));
 return lit+gold*.08*air*exp(-abs(V.x+sun.x)*5.);
}
void main(){
 if(depthOnly){color=vec4(1.);return;}
 vec3 N=normalize(normal),L=normalize(vec3(-.68,1.,-.46)),V=normalize(eye-world),P=localPosition,base=pigment.rgb,c;
 float m=floor(pigment.a+.5),a=1.,shade=1.,spec=.045,rough=14.;
 float light=dot(N,L),rim=pow(1.-clamp(dot(N,V),0.,1.),3.);
 bool raw=true;
 if(m==47.){a=base.r*(1.-smoothstep(.016,1.,dot(P.xz,P.xz)));c=vec3(.052,.036,.035);}
 else if(m>=12.&&m<=18.)c=valley(m,N,V,base);
 else{
  if(all(greaterThan(lightPos,vec3(.003)))&&all(lessThan(lightPos,vec3(.997)))){
   vec3 p=lightPos-vec3(0.,0.,.00045+.001*(1.-max(light,0.))),o=vec3(.001,.00047,0.);
   shade=.5*(texture(depths,p+o)+texture(depths,p-o));
  }
  vec2 uv=world.xz+vec2(.51,-.83)*world.y;
  if(m==11.){a=(1.-shade)*.48;c=vec3(.07,.07,.055);}
  else if(m==4.)c=base+rim*.12;
  else if(m==6.){
   float r=tn(world.xz*vec2(.009,.08)-vec2(time*.03,time*.44),0.);
   a=.23*(1.-smoothstep(.31,1.,abs(P.x)))*(1.-smoothstep(.44,1.,abs(P.z)));
   c=(mix(vec3(.04,.17,.19),vec3(.33,.58,.59),r)+vec3(1.,.75,.44)*exp(-abs(P.x+.56+r*.16)*5.)*(.35+1.6*smoothstep(.63,.97,r)))*mix(.42,1.,shade);
  }else{
   raw=false;
   if(m==30.){
    // Toppings: albedo and gloss straight from the pantry atlas.
    int i=foodId;
    float gloss=i==15||i==12?.72:.41;
    if(i<8){
     vec2 q=(vec2(float(i%4),float(i/4))+(16.+160.*fract(recipe))/192.)*.25,dx=dFdx(recipe)*.2083,dy=dFdy(recipe)*.2083;
     base=textureGrad(pantry,q,dx,dy).rgb;
     gloss=1.-textureGrad(pantry,q+vec2(0.,.5),dx,dy).b;
    }else base=i==8?vec3(1.,.89,.68):i==9?vec3(.26,.61,.055):i==10?vec3(.53,.12,.04):i==11?vec3(1.,.69,.36):i==12?vec3(.57,.66,.19):i==13?vec3(1.,.85,.32):i==14?vec3(.32,.075,.016):vec3(.96,.24,.034);
    base*=1.25;spec=.52*gloss*gloss;rough=mix(22.,95.,gloss);
   }else if(m==31.){
    base=textile(P.xz*vec2(5.8,10.7)+floor(P.z*13.)*.47,vec2(0))*vec3(.93,.77,.67)*(1.-.63*smoothstep(.486,.5,abs(fract(P.z*13.)-.5)));
   }else if(m==32.){
    vec2 q=P.xz*vec2(9.,21.),plaid=smoothstep(vec2(.46),vec2(.51),sin(3.14159*q));
    base=mix(vec3(.92,.78,.59),vec3(.58,.048,.028),.48*(plaid.x+plaid.y));
   }else if(m==33.){
    float r=length(P.xz);
    base=mix(vec3(.05,.22,.23),vec3(.99,.71,.32),1.-smoothstep(.004,.012,min(abs(r-.977),abs(r-.916))))*(.33+.67*smoothstep(.84,.923,r));
    spec=.32;rough=44.;
   }else if(m==1.||m==9.){
    float up=reflect(-V,N).y;
    base=base*(.24+1.1*textile((P.xz+P.y*vec2(.2,.6))*.45,vec2(1,1)))*mix(vec3(.51,.38,.27),vec3(1.21,1.31,1.43),smoothstep(-.45,.43,up))+vec3(.24,.21,.18)*exp(-abs(up+.08)*7.);
    spec=.48;rough=40.;
   }else if(m==2.){
    base*=.27+1.53*textile(abs(N.y)>.74?world.xz*.007:vec2(world.x+world.z*.74,-world.y)*.009,vec2(1,0));
    spec=.012;
   }else if((m>=36.&&m<=38.)||(m>=43.&&m<=46.)){
    // Dog skin, eyes, nose, trim: plain and glossy.
    spec=.3;rough=40.;
   }else if(m==3.||m>=34.){
    // Foe and dog coats: hair swatch laid along the body.
    vec3 hair=textile(vec2(P.x*.43+P.z*.11,(P.z-P.y)*.29+P.x*P.x*.09),vec2(0,1));
    base=base*(.22+1.67*mix(hair,vec3(hair.g),.68))+vec3(.17,.12,.065)*rim+vec3(.03,.034,.04)*max(0.,N.z);
   }else if(m==5.){
    // Bridge deck: warm weathered timber with a cool wet rim.
    base=(.23+1.08*textile(P.xz*vec2(.47,.065)+vec2(.5,.47)+fract(base.r*41.),vec2(0)))*base*(.9+.19*tn(uv*.003,1.))+vec3(.34,.47,.54)*rim*.53;
    // 12-22 each world has its own boards. Lighter wood keeps the dark pups readable.
    vec3 dye=region<.5?vec3(1.62,1.44,1.2):region<1.5?vec3(1.6,1.46,1.8):region<2.5?vec3(1.2,1.78,1.68):region<3.5?vec3(1.86,1.5,1.12):region<4.5?vec3(1.78,1.34,1.1):vec3(1.7,1.42,1.92);
    base=mix(base,vec3(dot(base,vec3(.35,.5,.15))),region<.5?.38:.8)*dye;
    spec=.1;rough=28.;
   }else if(m==10.)base*=.22+1.5*textile(P.xy*.39+P.z*.17,vec2(0));
   else base*=.8+.4*tn(uv*.11,0.);
   float d=smoothstep(-.19,.92,light);
   c=base*(mix(vec3(.32,.276,.224),vec3(.58,.68,.79),N.y*.5+.5)+vec3(.81,.667,.44)*d*mix(.06,1.,shade));
   c+=vec3(1.,.87,.67)*spec*pow(max(0.,dot(N,normalize(V+L))),rough)*shade+vec3(1.,.75,.49)*rim*(.05+.16*max(light,0.));
   if(night>.1)c*=mix(vec3(.39,.59,.94),vec3(.72,.43,.81),night-1.)+vec3(1.,.57,.215)*.59*exp(-abs(abs(world.x)-266.)/89.);
   c=mix(c,night>.1?vec3(.15,.23,.35):vec3(.5,.6,.64),.6*smoothstep(1550.,5900.,-world.z));
  }
 }
 // Sunny grade, on the unpremultiplied colour.
 c*=1.12;
 c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.3);
 c+=(1.-c)*.012;
 color=vec4(clamp(c*vec3(1.035,1.,.955),0.,1.)*a,a);
}
`;
