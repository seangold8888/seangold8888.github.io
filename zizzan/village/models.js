// All pieces are solids. Local axes follow the torso, neck, hips and shoulders.
(() => {
"use strict";
const {PI,sin,cos,abs}=Math;
const TAU=2*PI,gold=0xffbd26,cream=0xffefc9,red=0xe84337,teal=0x15ada8,blue=0x297dcc,wood=0xa95833;
function models({group:G,add}){
 const B=(...v)=>add("ball",...v),S=(...v)=>add("bud",...v),R=(...v)=>add("ring",...v),C=(...v)=>add("cyl",...v);
 const Q=(...v)=>add("box",...v),T=(...v)=>add("tile",...v),K=(...v)=>add("cone",...v);
 const sides=[-1,1];
 // Leaf card: alpha-cutout quad centred at x,y,z with half extents w,h, facing +Z before ry/rx/rz.
 // Mats: 10 leafy bough, 13 almond blossom, 14 geranium, 15 lavender, 16 daisies, 17 grass.
 const L=(m,x,y,z,w,h,ry=0,rx=0,rz=0,c=0xffffff)=>add("sprig",c,x,y,z,w,h,w,rx,ry,rz,m);
 function dog(id,x,y,z,yaw,size,time,run,phase,look){
   const coat=[0x4a3a33,0xfbf7ee,0x1c1a1f,0xeeb061][id],dark=[0x2a2026,0xe4d9c6,0x121114,0xb9692f][id];
   const muzzle=[0x806054,0xfffaf0,0x2b282e,0xf6d59a][id],scarf=[0x7fb85a,0x4f9fd6,0xd9544c,0xe89a3a][id];
   const poodle=id===0,ears=id===1||id===2;
   const stride=sin(phase)*run;
   // Head and eye proportions per pup: Cheddar stays babyish, Dow reads long and lean.
   const headS=[.8,.74,.8,.88][id],eyeS=[.7,.64,.72,.78][id];
   // Weight shifts over the feet: slow idle sway, roll and forward lean in step with the stride.
   const still=1-run,roll=.035*sin(time*.9+id*1.7)*still+.06*stride,lean=.07*run+.02*sin(time*.7+id)*still;
   G(x,y,z,lean,yaw,roll,size,()=>{
     const hip=.49+.18*run,neck=.84+.04*sin(phase*2)*run;
     B(coat,0,hip+.06,-.21,.45,.46,.54);
     B(coat,0,.71,.14,.427,.51,.43,.26);
     B(id===2?muzzle:coat,0,.67,.40,.31,.36,.22);
     G(0,hip+.01,-.54,-.55+.15*sin(time*6),0,.72*sin(time*6+id),1,()=>{
       B(dark,0,.26,-.05,.106,.36,.12,-.28);
       B(coat,0,.55,-.12,poodle?.205:.146,.24,.18,.09);
       if(id===1)B(cream,0,.67,-.05,.155,.18,.19);
     });
     for(const side of sides){
       for(const rear of [true,false]){
         const swing=side*stride*(rear?-.83:.78);
         G(side*(rear?.323:.225),rear?hip:.64,rear?-.32:.31,swing,0,0,1,()=>{
           B(coat,0,-.19,0,rear?.185:.137,.30,rear?.238:.148);
           const drop=rear?hip-.14:.51;
           B(coat,0,-drop*.71,.047,.13,.23,.138,-.27);
           B(id===2?muzzle:coat,0,-drop,.107,.163,.134,.215);
           for(const toe of sides)S(muzzle,toe*.069,-drop-.02,.253,.072,.084,.075);
         });
       }
     }
     R(scarf,0,.965,.182,.431,.93,.42,.11);
     C(gold,0,.876,.656,.104,.036,.104,PI/2,0,0,1);
     B(cream,-.025,.91,.69,.026,.026,.019);
     const blink=(time+id*1.39)%4.85>4.68?.13:1;
     G(0,1.33+.016*sin(time*2.5+id)-.03*run,.34+.05*run,look+.026*sin(time*2.1+id),.16*sin(time*.6+id*2)*still-roll,.055*sin(1.65*time+id),headS,()=>{
       B(coat,0,.02,0,.621,.564,.556);
       if(poodle){
         for(let r=0;r<2;r++)for(let i=0;i<13;i++){
           const a=TAU*(i+.5*r)/13;
           B(i%3?coat:0x513c35,(.51-.18*r)*sin(a),.29+.175*r,(.49-.2*r)*cos(a),.151,.154,.152);
         }
         B(coat,0,.508,0,.31,.15,.31);
       }
       for(const side of sides){
         if(ears){
           G(.432*side,.323,-.03,.01,0,-side*(.535+.08*sin(time*4+id)),id===1?.87:1,()=>{
             B(coat,0,.18,0,.244,.455,.157);
             B(id===1?0xf0c3b2:0x3a3238,0,.205,.078,.166,.336,.106);
           });
         }else{
           G(side*.526,.23,0,.14,0,side*(.24+.09*sin(time*4+id)+run*.25),1,()=>{
             B(dark,0,-.239,0,.211,.435,.28);
             B(poodle?coat:0xd47b2e,side*.022,-.321,.093,.202,.30,.232);
             if(poodle)for(let j=0;j<6;j++)S(coat,.134*cos(j*TAU/6),-.32+.22*sin(j*TAU/6),.184,.103,.13,.123);
           });
         }
         const ex=.249*side;
         B(id===2?muzzle:dark,ex,.23,.474,.102,.041,.036,0,0,side*-.19);
         G(ex,.062,.485,0,side*.275,0,eyeS,()=>{
           B(0xfff7eb,0,0,0,.141,.158*blink,.08);
           B(0x381f20,-side*.01,0,.032,.129,.153*blink,.091);
           B(0x100f1b,-side*.012,.01,.061,.101,.123*blink,.083,0,0,0,1);
           if(blink===1){
             B(0xffffff,-.043,.068,.137,.039,.041,.018,0,0,0,4);
             S(0xfff4e6,.027,-.039,.139,.017,.017,.01,0,0,0,4);
           }
         });
         B(muzzle,side*.135,-.158,.493,.197,.146,.163);
       }
       B(0x431e2a,0,-.282,.526,.174,.13,.090);
       B(0xff6880,0,-.354,.606,.109,.103,.066,-.19);
       B(0x201525,0,-.088,.661,.148,.098,.083,0,0,0,1);
       B(0x867681,-.036,-.043,.727,.049,.015,.014);
     });
   });
 }
 function flower(x,y,z,s,hue){
   G(x,y,z,-.6,0,0,s,()=>{
     for(let i=0;i<5;i++){const a=i*TAU/5;S(hue,.105*sin(a),.105*cos(a),0,.073,.102,.056,0,0,-a);}
     S(gold,0,0,.043,.086,.086,.066);
   });
 }
 function bush(x,y,z,s,col=0x6c9c56){
   B(col,x,y,z,s,s*.79,s);
   for(let i=0;i<6;i++)S(i%2?0x8cb56a:col,x+cos(i)*s*.66,y+s*.25,z+sin(i)*s*.66,s*.54,s*.51,s*.54);
 }
 function tree(x,z,s,pink=false){
   G(x,0,z,0,0,0,s,()=>{
     C(wood,0,.8,0,.18,.85,.18);
     for(const i of sides)C(wood,.24*i,1.12,0,.109,.55,.109,0,0,-.53*i);
     const colors=pink?[0xf09bae,0xf6bac7,0xde859d]:[0x5b985f,0x86ae64,0x4a8659];
     for(let i=0;i<8;i++){
       const a=TAU*i/8;
       B(colors[i%3],cos(a)*.63,1.67+.19*sin(i*5),sin(a)*.55,.62,.61,.58);
     }
     B(colors[1],0,2.18,0,.84,.69,.83);
   });
 }
 // Sunlit Portuguese beach villa palette. Materials: 5 wood, 6 stucco, 7 roof tile, 8 stone, 9 leaves, 18 brass, 19 glass, 21 satin coating.
 const P={stucco:0xf3e2c8,ochre:0xe7bf88,lime:0xeadcc3,shade:0xdcc4a2,stone:0xcbbda6,pale:0xe6dccb,
   tile:0xc8663f,ridge:0xb25632,slate:0x6b6e8c,oak:0x9b6b43,plank:0xb98558,walnut:0x5e3d28,sage:0x8fa58a,
   bottle:0x55705f,night:0x33242a,glass:0x3d4d58,pot:0xc2714b,leaf:0x5f8a4e,leaf2:0x7fa562,soil:0x5b4334,
   brass:0xc9a255,sea:0x4f9d97,foam:0x7cc0b5,linen:0xf1e4cc,milk:0xf6efe0,rose:0xe9a0a8,straw:0xe8c56a};
 // Two smooth pitched slabs over a filled gable; the ridge runs front to back.
 function gableRoof(halfW,eaveY,pitch,z,halfD,over,wall,mat){
   const c=cos(pitch),s=sin(pitch),rise=halfW*s/c,fill=rise*c/2,span=halfW+over;
   for(const k of sides){
     G(k*(halfW/2-s*fill),eaveY+rise/2-c*fill,z,0,0,-k*pitch,1,()=>Q(wall,0,0,0,halfW/c/2,fill,halfD-.005,0,0,0,mat));
     G(k*(span/2+s*.09),eaveY+(halfW-span/2)*s/c+c*.09,z,0,0,-k*pitch,1,()=>{
       Q(P.tile,0,0,0,span/c/2,.09,halfD+over,0,0,0,7);
       Q(P.walnut,0,-.13,0,span/c/2-.04,.045,halfD+over-.07,0,0,0,5);
     });
   }
   Q(P.ridge,0,eaveY+rise+.14,z,.13,.07,halfD+over+.02,0,0,0,7);
 }
 // Crown of leaf cards (m: 10 green, 13 blossom): shaded crossed heart, a ring of boughs leaning back, a flatter upper ring, a top tuft.
 function grove(x,z,s,m){
   const dark=m===13?0xe9bfcd:0x93a888,mid=m===13?0xfff0f4:0xdfe9d2;
   G(x,0,z,0,0,0,s,()=>{
     C(P.walnut,0,.8,0,.17,.85,.15,0,0,0,5);
     for(const k of sides)C(P.walnut,.24*k,1.12,0,.1,.55,.1,0,0,-.53*k,5);
     for(const a of [.4,1.97])L(m,0,1.85,0,.98,.82,a,-.41,0,dark);
     for(let j=0;j<6;j++){
       const a=TAU*j/6+.4,u=.5+.5*sin(j*5);
       L(m,cos(a)*.58,1.62+.2*u,sin(a)*.52,.84,.65+.1*u,PI/2-a,-.3-.25*u,.25*sin(j*3),j%2?0xffffff:mid);
     }
     for(let j=0;j<4;j++){
       const a=TAU*j/4+1.1;
       L(m,cos(a)*.3,2.2+.08*sin(j*4),sin(a)*.28,.77,.58,PI/2-a,-.85,.2*cos(j*2),j%2?mid:0xffffff);
     }
     L(m,0,2.5,0,.63,.43,.9,-.52);
     if(m===13)for(let j=0;j<5;j++){
       const a=j*TAU/5;
       L(13,.43*sin(a),1.98+.17*sin(j*7),.43*cos(a),.76,.72,a,-1.08,.24*j);
     }
   });
 }
 function home(i){
   const wall=[P.stucco,P.ochre,P.lime][i],trim=i===1?P.bottle:P.sage;
   if(i===2){
     Q(wall,0,1,0,1.22,1,.98,0,0,0,6);
     Q(P.stone,0,2.03,0,1.25,.06,1.01,0,0,0,8);
     // Gatehouse carries the arch and the sign.
     Q(wall,0,1.28,.86,.74,1.28,.2,0,0,0,6);
     Q(P.stone,0,2.52,.86,.78,.05,.24,0,0,0,8);
     for(const j of [-1,0,1])Q(P.stone,j*.52,2.66,.86,.15,.1,.22,0,0,0,8);
     for(const s of [-1,0,1]){
       const h=s?2.25:2.94,rad=s?.56:.8;
       G(s*1.163,0,s?.47:0,0,0,0,1,()=>{
         C(wall,0,h/2,0,rad*.87,h/2,rad*.87,0,0,0,6);
         C(P.stone,0,.16,0,rad*.93,.16,rad*.93,0,0,0,8);
         C(P.stone,0,h-.1,0,rad,.1,rad,0,0,0,8);
         K(P.slate,0,h+.54,0,rad*1.14,.585,rad*1.14,0,0,0,7);
         B(P.brass,0,h+1.14,0,.07,.09,.07,0,0,0,18);
         for(let j=0;j<4;j++)G(0,0,0,0,j*PI/2+.4,0,1,()=>Q(P.night,0,h-.62,rad*.86,.06,.17,.03));
       });
     }
     C(P.brass,0,4.3,0,.018,.28,.018,0,0,0,18);
     Q(P.tile,.15,4.46,0,.14,.08,.012);
   }else{
     Q(wall,0,1,0,1.4,1,1.04,0,0,0,6);
     Q(P.stone,0,.16,0,1.44,.16,1.07,0,0,0,8);
     Q(P.shade,0,1.91,0,1.42,.09,1.06,0,0,0,6); // eave shadow band
     gableRoof(1.4,2,.55,0,1.04,.28,P.shade,6);
     Q(wall,-.8,2.8,-.45,.2,.6,.2,0,0,0,6);
     Q(P.stone,-.8,3.42,-.45,.26,.045,.26,0,0,0,8);
     Q(P.ridge,-.8,3.52,-.45,.15,.07,.15,0,0,0,7);
     for(const s of sides){
       const x=s*1.03;
       Q(P.pale,x,1.25,1.045,.19,.34,.02);
       Q(P.glass,x,1.25,1.055,.14,.29,.02,0,0,0,19);
       Q(P.pale,x,1.25,1.07,.015,.29,.012);
       for(const k of sides)Q(trim,x+k*.25,1.25,1.06,.085,.33,.025,0,0,0,5);
       Q(P.oak,x,.84,1.12,.22,.07,.08,0,0,0,5);
       L(14,x,1.05,1.13,.25,.17,0,-.2);
       L(14,x+.02,.98,1.2,.24,.15,.15*s,.55,0,0xffeef0); // spills over the box
       Q(P.pale,s*1.405,1.25,0,.02,.36,.3);
       Q(P.glass,s*1.415,1.25,0,.02,.31,.25,0,0,0,19);
       Q(P.pale,s*1.43,1.25,0,.012,.31,.015);
       for(const k of sides)Q(trim,s*1.42,1.25,k*.42,.025,.35,.13,0,0,0,5);
       Q(P.stone,s*1.45,.86,0,.06,.035,.36,0,0,0,8);
     }
     // Bougainvillea on the yard-side corner.
     // Vine up the side wall, around the corner and along both eaves; blossom cards tinted magenta.
     Q(P.walnut,1.43,.7,.93,.02,.7,.025,0,0,.05,5);
     L(10,1.46,.85,.82,.3,.6,PI/2,0,.1,0xcfdcc4);
     L(13,1.47,1.45,.78,.34,.45,PI/2,0,-.1,0xf05fa6);
     L(13,1.48,.95,.95,.2,.4,PI/2+.3,0,.15,0xf05fa6);
     L(10,1.44,1.3,1.08,.25,.7,PI/4,0,.1);
     L(13,1.46,1.55,1.1,.3,.4,PI/4,-.15,-.1,0xff7ab8);
     L(13,1.05,1.74,1.1,.42,.2,0,.3,.08,0xf05fa6);
     L(10,1.2,1.7,1.09,.3,.2,.1,0,-.05,0xcfdcc4);
     L(13,1.44,1.78,.45,.5,.18,PI/2,.2,0,0xff7ab8);
     // Lavender and daisies along the foot of the far wall.
     for(let j=0;j<3;j++){
       const z=-.55+.6*j;
       L(j===1?16:15,-1.62,.2,z,.24,.22,PI/2+.4*(j-1),-.15);
       L(17,-1.58,.17,z+.2,.2,.18,.6+j);
     }
     if(i){
       Q(P.linen,0,1.99,1.32,1.34,.05,.3,.37);
       for(let j=-2;j<=2;j++)Q(0xb5553d,j*.536,1.995,1.32,.134,.052,.302,.37);
       Q(P.linen,0,1.83,1.6,1.34,.07,.015);
     }
   }
   // Stone arch stands proud of the wall so the dark doorway sits in real depth.
   for(const s of sides)Q(P.stone,s*.59,.55,1.13,.1,.55,.12,0,0,0,8);
   for(let j=-2;j<=2;j++){
     const a=j*.52;
     Q(j?P.stone:P.pale,.59*sin(a),1.02+.59*cos(a),1.13,.17,.1,j?.12:.135,0,0,-a,8);
   }
   Q(0xc48552,0,.55,1.06,.5,.55,.025,0,0,0,5);
   C(0xc48552,0,1.02,1.06,.5,.025,.5,PI/2,0,0,5);
   Q(P.stone,0,.05,1.4,.86,.05,.34,0,0,0,8);
   Q(P.pale,0,.14,1.3,.7,.05,.2,0,0,0,8);
   const y=i===1?2.46:2.12,r=i===1?.3:.36;
   C(i===1?0xcf9550:P.brass,0,y,1.09,r+.04,.04,r+.04,PI/2,0,0,18);
   C(i===1?0xf0cd7c:P.walnut,0,y,1.12,r,.04,r,PI/2,0,0,i===1?0:5);
   if(i===1){for(let j=0;j<5;j++)B(0xb5432f,.16*sin(j*1.26),y+.16*cos(j*1.26),1.165,.06,.06,.02);}
   else{
     Q(P.milk,0,y,1.17,.17,.05,.03);
     for(const a of sides)for(const b of sides)B(P.milk,.17*a,y+.055*b,1.17,.07,.07,.045);
   }
   for(const s of sides){
     C(P.pot,s*1.32,.18,1.42,.2,.18,.2);
     C(P.pot,s*1.32,.36,1.42,.23,.035,.23);
     // Leafy crossed bush with geraniums through it.
     L(10,s*1.32,.64,1.42,.27,.27,.5*s,0,0,0xb9cbb0);
     L(10,s*1.32,.64,1.42,.25,.27,.5*s+1.57,0,0,0xd5e0cc);
     L(14,s*1.32,.68,1.46,.37,.37,-.3*s,-.25);
     L(14,s*1.32+.03,.66,1.4,.32,.31,1.2*s,-.2,0,0xffe9ea);
   }
 }
 function play(i,t){
   if(i===2){
     // Vintage carousel: stone plinth, oak deck, linen canopy with sage ribs.
     C(P.stone,0,.1,0,1.63,.1,1.63,0,0,0,8);
     C(P.oak,0,.24,0,1.55,.05,1.55,0,0,0,5);
     C(P.stucco,0,1.3,0,.26,1.2,.26,0,0,0,6);
     C(0xc98a68,0,2.45,0,1.62,.08,1.62);
     K(P.linen,0,2.917,0,1.7,.492,1.7);
     for(let j=0;j<7;j++)G(0,0,0,0,j*TAU/7,0,1,()=>Q(P.sage,0,2.94,.789,.155,.062,.9,.53));
     B(P.brass,0,3.47,0,.14,.18,.14,0,0,0,18);
     G(0,0,0,0,t*.47,0,1,()=>{
       for(let j=0;j<5;j++)G(0,0,0,0,j*TAU/5,0,1,()=>{
         C(P.brass,0,1.47,1.035,.035,1,.035,0,0,0,18);
         const h=.72+.127*sin(t*2+j);
         C([P.sea,0xd98c8c,0x6d94b8,0xd9a84e,0x9a8bb8][j],0,h,1.035,.4,.15,.4);
         C(P.pale,0,h+.16,1.035,.43,.03,.43);
       });
     });
     return;
   }
   if(i){
     // Tree house: plank cabin on an oak deck under a tiled gable.
     grove(-.23,-1.7,1.48,10);
     Q(P.oak,0,1.456,-.35,1.243,.07,.924,0,0,0,5);
     Q(P.plank,0,1.94,-.292,.992,.474,.714,0,0,0,5);
     gableRoof(.992,2.414,.494,-.292,.714,.22,P.plank,5);
     Q(P.pale,0,1.92,.425,.36,.44,.015);
     Q(P.night,0,1.9,.435,.3,.4,.015);
     for(const s of sides){
       Q(P.pale,s*.665,2.02,.425,.19,.21,.015);
       Q(P.glass,s*.665,2.02,.435,.14,.16,.015,0,0,0,19);
       Q(P.sage,s*.665,1.76,.47,.2,.05,.05,0,0,0,5);
       Q(P.walnut,s*1.2,1.86,-.35,.03,.03,.9,0,0,0,5);
       for(const k of sides)Q(P.walnut,s*1.2,1.7,-.35+k*.87,.04,.19,.04,0,0,0,5);
     }
   }
   G(0,0,0,0,-.48,0,1,()=>{
     const high=i?1.45:2.02;
     for(const s of sides)for(const z of [-.74,-.04]){
       Q(P.oak,.56*s,high/2,z,.06,high/2,.06,0,0,0,5);
       if(!i)Q(P.walnut,.56*s,high+.03,z,.08,.03,.08,0,0,0,5);
     }
     for(let j=1;j<=4;j++)Q(P.walnut,0,.29*j,-.78,.52,.035,.05,0,0,0,5);
     if(!i){
       // Lookout deck with railings and cross braces.
       Q(P.oak,0,1.44,-.39,.62,.06,.43,0,0,0,5);
       Q(P.walnut,0,1.94,-.74,.56,.035,.035,0,0,0,5);
       for(const s of sides){
         for(const y of [1.72,1.94])Q(P.walnut,.56*s,y,-.39,.035,.035,.38,0,0,0,5);
         Q(P.walnut,.56*s,.74,-.39,.03,.03,.76,-1.07,0,0,5);
       }
     }
     // Curved chute: chords of a smooth S profile with raised lips.
     const pt=u=>[1.87*u,1.44-1.25*u*u*(3-2*u)];
     const steps=14;
     for(let j=0;j<steps;j++){
       const [z0,y0]=pt(j/steps),[z1,y1]=pt((j+1)/steps);
       const a=Math.atan2(y0-y1,z1-z0),half=Math.hypot(z1-z0,y1-y0)/2+.01,y=(y0+y1)/2,z=(z0+z1)/2;
       Q(i?0xd8a659:P.sea,0,y+.03,z,.5,.04,half,a,0,0,21);
       for(const s of sides)Q(i?0xe6bd7a:P.foam,.5*s,y+.12,z,.05,.11,half,a,0,0,21);
     }
     for(const s of sides)Q(P.oak,.42*s,.38,.94,.04,.38,.04,0,0,0,5);
   });
 }
 function garden(i,t){
   if(i===0){
     // Weathered planter with herbs, lavender and a few small blooms.
     Q(P.oak,0,.3,0,.933,.3,.428,0,0,0,5);
     for(const a of sides)for(const b of sides)Q(P.walnut,.9*a,.33,.4*b,.06,.33,.06,0,0,0,5);
     Q(P.walnut,0,.6,0,.96,.025,.455,0,0,0,5);
     Q(P.soil,0,.62,0,.86,.025,.36);
     // Lavender at the back, geraniums and daisies in front, herbs across, sprays spilling over the rim.
     for(let j=0;j<4;j++)L(15,-.66+.44*j,1.04,-.14+.04*sin(j*4),.34,.47,.5*sin(j*3),-.1,.08*sin(j*7),j%2?0xffffff:0xe6e0f5);
     for(let j=0;j<5;j++)L(j%2?16:14,-.72+.36*j,.93,.17+.05*sin(j*5),.37,.34,.6*sin(j*2+1),-.3);
     for(let j=0;j<3;j++)L(10,-.55+.55*j,.87,0,.47,.27,.57+.3*j,-.25,0,0xbbcb96);
     for(const a of sides){
       L(17,.84*a,.74,.05,.16,.16,1.2*a,0,.25*a);
       L(14,.5*a,.8,.38,.31,.25,.5*a,-.17);
       L(10,.38*a,.82,.19,.48,.32,.35*a,-.5,0,0xb2c393);
     }
   }else if(i===1){
     // Stone fountain with a blue tile band.
     C(P.stone,0,.21,0,.975,.22,.975,0,0,0,8);
     C(0x4f7fa8,0,.25,0,.985,.07,.985);
     C(P.pale,0,.42,0,.99,.04,.99,0,0,0,8);
     C(0x6fb7c2,0,.45,0,.86,.02,.86);
     C(P.stone,0,.755,0,.13,.31,.13,0,0,0,8);
     C(P.pale,0,1.02,0,.48,.05,.48,0,0,0,8);
     C(0x6fb7c2,0,1.075,0,.42,.012,.42);
     B(P.brass,0,1.2,0,.09,.12,.09,0,0,0,18);
     for(let j=0;j<6;j++)for(let k=0;k<3;k++){
       const u=(t*1.25+k/3+j*.11)%1,r=.35+u*.445;
       S(0xcfeef2,r*cos(j*PI/3),1.143+.656*u-1.32*u*u,r*sin(j*PI/3),.047,.083,.047);
     }
   }else{
     // Almond blossom tree in a stone ring with swaying wildflowers.
     C(P.stone,0,.09,0,1.02,.09,1.02,0,0,0,8);
     C(P.soil,0,.17,0,.92,.02,.92);
     grove(0,0,.844,13);
     for(let j=0;j<7;j++){
       const x=.74*sin(j*TAU/7),z=.74*cos(j*TAU/7),m=[16,14,15][j%3];
       L(17,x,.36,z,.28,.23,j);
       L(10,x*.8,.4,z*.8,.28,.29,j,-.23,0,0xbbc999);
       G(x,.2,z,.08*sin(t*.84+j),0,.08*cos(t*.7+j),1,()=>{
         L(m,0,.31,0,.31,.32,j,-.4);
         L(m,0,.27,0,.28,.3,j+1.57,0,0,0xf3ece6);
       });
     }
   }
 }
 return {dog,flower,bush,tree,home,play,garden};
}
// Foliage atlas: 4x2 cells of 160px (640x320), transparent, fixed seed. Call once.
// 0 olive/broadleaf bough, 1 cypress spray, 2 umbrella-pine bough, 3 almond blossom,
// 4 geranium/daisy clump, 5 lavender, 6 oxeye/coreopsis wildflowers, 7 wild grass.
models.foliageAtlas=function(){
 const S=160,cv=document.createElement('canvas');cv.width=S*4;cv.height=S*2;
 const g=cv.getContext('2d'),TAU=Math.PI*2,UP=-Math.PI/2,cos=Math.cos,sin=Math.sin;
 let sd=1,ox=0,oy=0;
 const R=()=>{sd=sd+0x6D2B79F5|0;let t=Math.imul(sd^sd>>>15,1|sd);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
 const rr=(a,b)=>a+R()*(b-a);
 const hsl=(h,s,l)=>'hsl('+(h|0)+','+(s|0)+'%,'+(l|0)+'%)';
 const cell=i=>{sd=0x51f15e+i*7919;ox=(i%4)*S;oy=(i>>2)*S;};
 const T=()=>g.setTransform(1,0,0,1,ox,oy);
 const sun=(x,y)=>(1-y/S)*9+(80-x)*.05; // daylight from upper left
 // pointed leaf from its stalk; hi = sunlit half
 const leaf=(x,y,a,l,w,c,hi)=>{const co=cos(a),si=sin(a);g.setTransform(co,si,-si,co,ox+x,oy+y);
  g.fillStyle=c;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(l*.4,-w,l,0);g.quadraticCurveTo(l*.5,w,0,0);g.fill();
  if(hi){g.fillStyle=hi;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(l*.4,-w,l,0);g.closePath();g.fill();}};
 const bloom=(x,y,r,n,pw,pc,cc)=>{T();const r0=R()*TAU;g.fillStyle=pc;
  for(let k=0;k<n;k++){const a=r0+k/n*TAU+rr(-.12,.12),d=r*.56;g.beginPath();g.ellipse(x+cos(a)*d,y+sin(a)*d,r*.5,r*pw,a,0,TAU);g.fill();}
  if(cc){g.fillStyle=cc;g.beginPath();g.arc(x,y,r*.27,0,TAU);g.fill();}};
 // flower with a darker offset under-layer for depth
 const fl=(x,y,r,n,pw,h,s,l,cc)=>{bloom(x+.7,y+1.3,r,n,pw,hsl(h,s*.7,l-24));bloom(x,y,r,n,pw,hsl(h,s,l),cc);};
 // branches fanning from the bottom-centre base; 3 passes dark -> light
 const bough=o=>{const m=10+o.ll;for(let L=0;L<3;L++)for(let b=0;b<o.n;b++){
  let a=UP+rr(-.5,.5)*o.spread,x=80+rr(-3,3),y=150;const d0=Math.sign(a-UP),N=o.len*rr(.5,1)/o.step|0;
  for(let s=1;s<=N;s++){const px=x,py=y;a+=o.curl*d0/N+rr(-.12,.12);x+=cos(a)*o.step;y+=sin(a)*o.step;
   if(x<m||x>S-m||y<m||y>150)break;
   if(L<o.twL){T();g.strokeStyle=o.bark;g.lineWidth=Math.max(.7,o.tw*(1-s/N));g.lineCap='round';g.beginPath();g.moveTo(px,py);g.lineTo(x,y);g.stroke();}
   if(s/N>o.bare&&y<150-o.ll&&R()<o.dens*(1-L*.22))o.leaf(x,y,a,L);}}};
 // curved stem from the base; returns point-at-t
 const stem=(da,h,bend,c,w)=>{h=Math.min(h,56/Math.max(.05,Math.abs(sin(da))));
  const bx=80+rr(-7,7),a=UP+da,tx=80+cos(a)*h,ty=150+sin(a)*h,cx=bx+cos(a-bend)*h*.55,cy=150+sin(a-bend)*h*.55;
  T();g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.beginPath();g.moveTo(bx,150);g.quadraticCurveTo(cx,cy,tx,ty);g.stroke();
  return t=>{const u=1-t;return[u*u*bx+2*u*t*cx+t*t*tx,u*u*150+2*u*t*cy+t*t*ty];};};

 cell(0); // olive / broadleaf bough: wide, dense, some silvery undersides
 bough({n:12,spread:2.5,len:140,step:6,curl:.25,ll:18,dens:.95,bare:.12,twL:1,tw:2.6,bark:'#4a3d28',leaf:(x,y,a,L)=>{
  for(let k=0;k<2;k++){const l=rr(11,17),h=rr(68,98),li=20+L*11+sun(x,y)+rr(-4,4);
   if(L&&R()<.1)leaf(x,y,a+rr(-1.3,1.3),l,l*.2,hsl(85,14,60+L*4));
   else leaf(x,y,a+rr(-1.2,1.2),l,l*rr(.22,.34),hsl(h,rr(34,50),li),L?hsl(h-6,rr(40,55),li+9):0);}}});

 cell(1); // cypress: tight upward sprays of small scale-leaves
 bough({n:12,spread:.9,len:138,step:4,curl:-.4,ll:9,dens:.95,bare:.06,twL:1,tw:1.6,bark:'#3a3324',leaf:(x,y,a,L)=>{
  for(let k=0;k<2;k++){const l=rr(5.5,9),li=14+L*9+sun(x,y)+rr(-3,3);
   leaf(x+rr(-2,2),y,a+rr(-.75,.75),l,l*.28,hsl(rr(126,150),rr(28,42),li),L>1?hsl(120,38,li+8):0);}}});

 cell(2); // umbrella pine: spreading boughs with needle tufts
 bough({n:14,spread:2.3,len:125,step:7,curl:.5,ll:13,dens:.9,bare:.28,twL:2,tw:2.4,bark:'#3b2c1e',leaf:(x,y,a,L)=>{
  T();g.strokeStyle=hsl(rr(100,128),rr(32,48),15+L*10+sun(x,y)+rr(-3,3));g.lineWidth=rr(1.2,1.9);g.lineCap='round';g.beginPath();
  for(let k=0;k<7;k++){const an=UP+rr(-1.25,1.25)+(a-UP)*.4,l=rr(7,12);g.moveTo(x,y);g.lineTo(x+cos(an)*l,y+sin(an)*l);}
  g.stroke();}});

 cell(3); // almond blossom: open dark twigs, separate 5-petal flowers, buds, few new leaves
 bough({n:7,spread:2.2,len:135,step:8,curl:.15,ll:8,dens:.8,bare:.15,twL:3,tw:2.2,bark:'#5a4034',leaf:(x,y,a,L)=>{
  const k=R();x+=rr(-5,5);y+=rr(-5,5);
  if(k<.16){T();g.fillStyle=hsl(338,70,rr(56,66));g.beginPath();g.arc(x,y,rr(1.5,2.2),0,TAU);g.fill();}
  else if(k<.27)leaf(x,y,a+rr(-1,1),rr(6,9),2.2,hsl(95,45,rr(40,52)));
  else if(!L)bloom(x,y,rr(4,6),5,.36,hsl(338,45,rr(70,78)),hsl(345,55,50));
  else bloom(x,y,rr(4,6.5),5,.36,R()<.45?hsl(345,70,rr(94,98)):hsl(rr(335,348),rr(70,85),rr(82,90)),hsl(rr(340,355),65,58));}});

 cell(4); // geranium + daisy clump over a leafy mound
 bough({n:11,spread:2.6,len:62,step:6,curl:.5,ll:14,dens:.9,bare:.15,twL:1,tw:1.5,bark:'#5d6b34',leaf:(x,y,a,L)=>{
  const l=rr(9,14),h=rr(95,130),li=22+L*10+sun(x,y);leaf(x,y,a+rr(-1.4,1.4),l,l*rr(.38,.5),hsl(h,rr(38,55),li),L?hsl(h-8,50,li+9):0);}});
 for(let i=0;i<13;i++){const p=stem(rr(-1.15,1.15),rr(48,100),rr(-.3,.3),hsl(100,35,38),1.2)(1),k=R();
  if(k<.38)fl(p[0],p[1],rr(6,8.5),rr(10,13)|0,.17,48,45,96,hsl(45,95,55));
  else{const h=k<.75?rr(328,342):rr(4,14);for(let j=0;j<6;j++)fl(p[0]+rr(-6,6),p[1]+rr(-5,5),rr(3.2,4.6),5,.4,h+rr(-4,4),82,rr(64,76));}}

 cell(5); // lavender: grey-green basal leaves, stems of mixed height, floret spikes
 for(let i=0;i<26;i++)leaf(80+rr(-8,8),150,UP+rr(-.9,.9),rr(22,48),rr(1.6,2.6),hsl(rr(85,120),rr(16,30),rr(32,52)));
 for(let i=0;i<13;i++){const q=stem(rr(-.5,.5),rr(70,128),rr(-.25,.25),hsl(100,22,rr(38,48)),1.1),hu=rr(250,275);T();
  for(let t=rr(.58,.7);t<1;t+=.014){const p=q(t);g.fillStyle=hsl(hu+rr(-8,8),rr(42,62),rr(50,74));
   g.beginPath();g.ellipse(p[0]+rr(-2.6,2.6),p[1]+rr(-1,1),rr(1.6,2.6),rr(1.1,1.8),R()*3,0,TAU);g.fill();}}

 cell(6); // oxeye daisy + coreopsis: thin leaves, blooms at mixed heights
 for(let i=0;i<22;i++)leaf(80+rr(-9,9),150,UP+rr(-1,1),rr(20,50),rr(2,3.6),hsl(rr(88,125),rr(35,50),rr(26,46)));
 for(let i=0;i<15;i++){const q=stem(rr(-.8,.8),rr(50,125),rr(-.3,.3),hsl(105,38,rr(32,42)),1.1),p=q(1),m=q(rr(.3,.6));
  leaf(m[0],m[1],UP+rr(-1.2,1.2),rr(9,15),rr(1.6,2.6),hsl(110,40,rr(34,46)));
  if(R()<.55)fl(p[0],p[1],rr(6,9),rr(11,15)|0,.15,48,40,97,hsl(46,95,52));
  else fl(p[0],p[1],rr(5,7.5),8,.3,rr(42,50),96,58,hsl(22,75,36));}

 cell(7); // wild grass: tapered blades, varied bend, a few straw blades and seed tips
 for(let i=0;i<46;i++){const da=rr(-1.05,1.05)*rr(.3,1),h=Math.min(rr(45,128),56/Math.max(.05,Math.abs(sin(da)))),bx=80+rr(-9,9),w=rr(1.4,3),
   a=UP+da,bd=rr(-.7,.7),tx=80+cos(a)*h,ty=150+sin(a)*h,cx=bx+cos(a-bd)*h*.6,cy=150+sin(a-bd)*h*.6,straw=i%7==3;
  T();g.fillStyle=straw?hsl(rr(45,60),rr(40,55),rr(55,68)):hsl(rr(68,115),rr(40,60),15+i*.8+rr(-5,5));
  g.beginPath();g.moveTo(bx-w,150);g.quadraticCurveTo(cx-w*.5,cy,tx,ty);g.quadraticCurveTo(cx+w*.5,cy,bx+w,150);g.fill();
  if(R()<.16){g.fillStyle=hsl(40,45,rr(58,70));g.beginPath();g.ellipse(tx,ty,4.2,1.5,a,0,TAU);g.fill();}}

 g.setTransform(1,0,0,1,0,0);return cv;
};
window.PupModels=models;
})();
