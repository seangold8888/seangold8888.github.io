// All pieces are solids. Local axes follow the torso, neck, hips and shoulders.
(() => {
"use strict";
const {PI,sin,cos,abs}=Math;
const TAU=2*PI,gold=0xffbd26,cream=0xffefc9,red=0xe84337,teal=0x15ada8,blue=0x297dcc,wood=0xa95833;
function models({group:G,add}){
 const B=(...v)=>add("ball",...v),S=(...v)=>add("bud",...v),R=(...v)=>add("ring",...v),C=(...v)=>add("cyl",...v);
 const Q=(...v)=>add("box",...v),T=(...v)=>add("tile",...v),K=(...v)=>add("cone",...v);
 const sides=[-1,1];
 function dog(id,x,y,z,yaw,size,time,run,phase,look){
   const coat=[0x463732,0xfff1d6,0x38303b,0xf8b458][id],dark=[0x251c26,0xeec591,0x251d2b,0xbf6229][id];
   const muzzle=[0x806054,0xfff7e5,0xb97548,0xffdd91][id],scarf=[0x71d537,0x30aaff,0xf84544,0xff9c14][id];
   const poodle=id===0,ears=id===1||id===2;
   const stride=sin(phase)*run;
   G(x,y,z,0,yaw,0,size,()=>{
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
     G(0,1.436+.016*sin(time*2.5+id),.295,look+.026*sin(time*2.1+id),.09*sin(time+id),.055*sin(1.65*time+id),1,()=>{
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
             B(id===1?0xf3b7a0:0xb16b64,0,.205,.078,.166,.336,.106);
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
         G(ex,.062,.485,0,side*.275,0,1,()=>{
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
 function bush(x,y,z,s,col=0x53b72d){
   B(col,x,y,z,s,s*.79,s);
   for(let i=0;i<6;i++)S(i%2?0x77c833:col,x+cos(i)*s*.66,y+s*.25,z+sin(i)*s*.66,s*.54,s*.51,s*.54);
 }
 function tree(x,z,s,pink=false){
   G(x,0,z,0,0,0,s,()=>{
     C(wood,0,.8,0,.18,.85,.18);
     for(const i of sides)C(wood,.24*i,1.12,0,.109,.55,.109,0,0,-.53*i);
     const colors=pink?[0xff809d,0xffa5bd,0xec608b]:[0x40a855,0x77bf36,0x2e984c];
     for(let i=0;i<8;i++){
       const a=TAU*i/8;
       B(colors[i%3],cos(a)*.63,1.67+.19*sin(i*5),sin(a)*.55,.62,.61,.58);
     }
     B(colors[1],0,2.18,0,.84,.69,.83);
   });
 }
 function home(i){
   if(i===2){
     Q(0xffdbba,0,1,0,1.22,1,.98);
     for(const s of [-1,0,1]){
       const h=s?2.25:2.94,rad=s?.56:.80;
       G(s*1.163,0,s?.47:0,0,0,0,1,()=>{
         C(0xffedcf,0,h/2,0,rad*.87,h/2,rad*.87);
         for(const y of [.16,h-.19,h])C(0xf5ac68,0,y,0,rad,.094,rad);
         K(0x9744d1,0,h+.54,0,rad*1.14,.585,rad*1.14);
         R(0xe881ef,0,h+.06,0,rad,.77,rad);
         B(gold,0,h+1.15,0,.116,.147,.116);
         for(let j=0;j<5;j++){
           const a=j*TAU/5;
           B(0x624090,sin(a)*rad*.84,h-.567,cos(a)*rad*.84,.137,.234,.137);
         }
       });
     }
     C(gold,0,4.22,0,.237,.112,.237);
     for(let j=0;j<6;j++)K(gold,cos(j)*.173,4.41,sin(j)*.173,.10,.172,.1);
   }else{
     Q(i?0xffbd50:0x32b7bb,0,1,0,1.4,1,1.04);
     Q(cream,0,.126,0,1.47,.125,1.11);
     Q(wood,-.87,2.35,-.49,.225,.76,.22);Q(0xe4744c,-.87,3.1,-.49,.266,.12,.26);
     for(let j=0;j<14;j++)T(i?0xffbd50:0x32b7bb,0,2+j*.065,0,1.39-j*.097,.04,1);
     for(const s of sides){
       G(s*.78,2.49,0,0,0,-s*.55,1,()=>{
         Q(cream,0,0,0,.996,.137,1.26);
         for(let j=0;j<9;j++)Q(j%2?0xd63b31:0xee5235,0,.124,j*.285-1.14,1.02,.109,.158);
       });
       Q(cream,s*1.245,1,1,.077,1,.111);
       Q(0x392860,s*1.398,1.24,0,.04,.392,.40);
       for(const j of [-1,0,1]){
         Q(cream,s*1.45,1.24,j*.40,.038,.451,.04);
         Q(cream,s*1.45,1.24+j*.40,0,.038,.04,.449);
       }
     }
     if(i)for(let j=-4;j<=4;j++){
       const hue=j%2?cream:red;
       Q(hue,j*.296,1.99,1.31,.151,.083,.427,.37);
       B(hue,j*.296,1.791,1.69,.155,.172,.087);
     }
   }
   for(const [col,w,z] of [[i===2?0xb970d8:cream,.752,1.05],[0x442136,.584,1.106]]){
     Q(col,0,.48,z,w,.48,.084);
     C(col,0,.94,z,w,.085,w,PI/2);
   }
   Q(0xffca81,0,.067,1.174,.845,.089,.274);
   const y=i===1?2.52:2.08;
   C(gold,0,y,1.165,.374,.078,.374,PI/2);
   C(i===1?0xffcd59:0x8a4431,0,y,1.245,.314,.024,.314,PI/2);
   if(i===1){for(let j=0;j<5;j++)B(red,.189*sin(j*1.26),y+.189*cos(j*1.26),1.278,.075,.075,.034);}
   else{
     Q(cream,0,y,1.29,.183,.051,.036);
     for(const a of sides)for(const b of sides)B(cream,.18*a,y+.056*b,1.284,.069,.069,.058);
   }
   for(const s of sides){
     bush(s*1.153,.247,1.211,.38);
     for(let j=0;j<3;j++)flower(s*(.91+j*.228),.52-j%2*.116,1.48,.81,j%2?0xff4895:cream);
   }
 }
 function play(i,t){
   if(i===2){
     for(const [y,r,col] of [[.13,1.61,red],[.242,1.63,gold],[.327,1.53,0xf88734],[2.465,1.62,gold]])
       C(col,0,y,0,r,.099,r);
     C(red,0,1.27,0,.286,1.26,.286);
     K(red,0,2.917,0,1.7,.492,1.7);
     for(let j=0;j<14;j++)G(0,0,0,0,j*TAU/14,0,1,()=>{
       B(j%2?cream:red,0,2.427,1.531,.388,.211,.19);
       B(gold,0,2.413,1.698,.089,.089,.079,0,0,0,1);
       if(j%2)Q(cream,0,2.94,.789,.155,.062,.9,.53);
     });
     B(gold,0,3.47,0,.21,.254,.21,0,0,0,1);
     G(0,0,0,0,t*.47,0,1,()=>{
       for(let j=0;j<5;j++)G(0,0,0,0,j*TAU/5,0,1,()=>{
         C(gold,0,1.47,1.035,.047,1.014,.047);
         const h=.75+.127*sin(t*2+j);
         B([teal,0xfc5884,blue,gold,0x8f49ef][j],0,h,1.035,.435,.304,.406);
         R(cream,0,h+.116,1.035,.405,.48,.367);
         S(gold,0,h,1.42,.086,.086,.086);
       });
     });
     return;
   }
   if(i){
     tree(0,-1.283,1.26);
     Q(0xbd6835,0,1.94,-.292,.992,.474,.714);
     Q(wood,0,1.456,-.35,1.243,.091,.924);
     Q(0x522843,0,1.94,.419,.351,.445,.048);
     for(const side of sides){
       Q(cream,side*.665,2.02,.456,.196,.222,.046);
       Q(gold,side*.665,2.02,.504,.15,.169,.028);
       Q(wood,side*.665,2.02,.541,.024,.169,.02);
     }
     for(let j=0;j<8;j++)T(0xbd6835,0,2.417+.055*j,-.294,1-j*.121,.041,.711);
     for(const s of sides)Q(0xe89446,s*.542,2.647,-.16,.738,.103,.985,0,0,-.494*s);
   }
   const col=i?gold:0xf34535;
   G(0,0,0,0,-.48,0,1,()=>{
     for(const s of sides){
       C(i?wood:blue,.557*s,.969,-.671,.081,.969,.081);
       R(i?wood:blue,.561*s,1.806,-.385,.36,.586,.361,0,0,PI/2);
       C(i?wood:blue,.554*s,1.473,-.074,.082,.371,.082);
     }
     for(let j=1;j<=5;j++)Q(i?wood:gold,0,.293*j,-.715,.558,.053,.123);
     Q(col,0,1.472,-.393,.568,.096,.398);
     for(let j=0;j<14;j++){
       const u=(j+.5)/14;
       const y=1.46-1.268*u*u*(3-2*u);
       const a=Math.atan(6*u*(1-u)*1.268/1.87);
       Q(col,0,y,u*1.87,.569,.086,.128,a);
       for(const s of sides)Q(i?0xf09016:0xd0272e,s*.55,y+.115,u*1.87,.078,.153,.14,a);
     }
   });
 }
 function garden(i,t){
   if(i===0){
     Q(wood,0,.31,0,.933,.31,.428);
     for(let j=-3;j<=3;j++){
       Q(0xcd743c,.25*j,.32,.411,.117,.303,.036);
       for(const s of sides){
         S(0x419324,.249*j,.622,.231*s,.229,.185,.201);
         flower(.25*j,.805+.079*sin(j*7),.21*s,1.05,[0xff518b,0xffb812,cream][(j+3+(s+1))%3]);
       }
     }
   }else if(i===1){
     C(0xebb896,0,.21,0,.975,.22,.975);
     C(0x38ddeb,0,.443,0,.895,.025,.895);
     R(cream,0,.417,0,.944,.834,.944);
     C(cream,0,.755,0,.154,.311,.154);
     B(cream,0,1.013,0,.526,.132,.526);
     B(gold,0,1.36,0,.134,.136,.134);
     for(let j=0;j<8;j++)for(let k=0;k<4;k++){
       const u=(t*1.25+k/4+j*.11)%1,r=.35+u*.445;
       S(0x6debff,r*cos(j*PI/4),1.143+.656*u-1.32*u*u,r*sin(j*PI/4),.047,.083,.047);
     }
   }else{
     tree(0,0,.844,true);
     for(let j=0;j<7;j++){
       const x=.85*sin(j*TAU/7),z=.85*cos(j*TAU/7);
       C(gold,x,1.115,z,.012,.314,.012);
       G(x,.824,z,0,t*.84+j,0,1,()=>{
         for(let k=0;k<5;k++)S(0xffc627,.064*sin(k*TAU/5),.064*cos(k*TAU/5),0,.056,.107,.046,0,0,-k*TAU/5,1);
       });
     }
   }
 }
 return {dog,flower,bush,tree,home,play,garden};
}
window.PupModels=models;
})();
