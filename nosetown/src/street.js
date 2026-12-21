import * as T from 'three'
import {scene,group,box,ball,tube,part,line,texture,panel,rand,pi,soft,bake} from './shapes.js'
const cream='#ffdda4',wood='#633d3c',dark='#343045',steel='#758094',red='#d53731',blue='#177baf'
export const solid=[]
function wall(x,z,w,d,h,kind='wall'){solid.push({x,z,w,d,h,kind})}
function sign(p,str,x,y,z,w,h,bg,fg){
  const map=texture(768,204,(c,W,H)=>{
    c.fillStyle=bg;c.fillRect(0,0,W,H)
    c.strokeStyle=fg;c.lineWidth=6;c.strokeRect(11,11,W-22,H-22)
    c.fillStyle=fg;c.font='1000 146px "Malgun Gothic",sans-serif';c.textAlign='center'
    c.fillText(str,W/2,153,W-58)
  })
  panel(p,map,x,y,z,w,h)
}
function pot(p,x,y,z,s,flowers=false){
  const g=group(p,x,y,z)
  g.scale.setScalar(s)
  part(g,'pot','#b42622',0,.24,0,.91,.48,.91)
  tube(g,red,0,.46,0,.975,.092,.975)
  tube(g,wood,0,.51,0,.848,.025,.848)
  for(let j=0;j<10;j++){
    const a=j*2.4,b=.72+rand()*.36
    const sprig=group(g,0,0,0,a)
    part(sprig,'rock',['#537632','#91ad37','#367454','#a9ba3a'][j%4],.207,b,0,.21,rand()*.55+.45,.24,-rand()*1.14)
    if(flowers&&j%2)part(sprig,'rock',j%3?'#ff776c':'#ffcf40',.25,b+.27,0,.21,.2,.2)
  }
}
function tree(x,z,h){
  const g=group(scene,x,0,z)
  tube(g,wood,0,h*.39,0,.24,h*.78,.24)
  const colors=rand()<.46?['#af4223','#e75421','#ff9024','#ffbc29']:['#555b23','#798c25','#bcac25','#ffcf30']
  for(let j=0;j<7;j++){
    const a=j*2.4,b=j/7,dx=Math.sin(a)*1.53*b,dz=Math.cos(a)*1.55*b,y=h-b*1.15
    line(g,wood,[0,h*.51,0],[dx,y,dz],.13)
    for(let k=0;k<6;k++){
      const r=.62+rand()*1.16
      part(g,'rock',colors[k%4],dx+rand()-.5,y+.32*(k%4),dz+rand()-.5,r,r*.87,r,rand(),rand())
    }
  }
}
const brick=texture(512,512,(c,w,h)=>{
  c.fillStyle='#c28870';c.fillRect(0,0,w,h)
  for(let j=0;j<12;j++)for(let k=-1;k<6;k++){
    c.fillStyle=['#a55a48','#934a3b','#a65945','#9c5142','#b86755'][Math.floor(rand()*5)]
    c.fillRect((k+j%2*.5)*w/6,j*h/12,w/6-2,h/12-2)
  }
})
brick.wrapS=brick.wrapT=T.RepeatWrapping;brick.repeat.set(4,3)
const masonry=new T.MeshLambertMaterial({map:brick})
function villa(x,z,r,j){
  const g=group(scene,x,0,z,r),h=j%3?6.5:9.5
  box(g,['#e4a278','#aa5a45','#d3ad96','#d77d50'][j%4],0,h/2,-2.56,8,h,5)
  if(j%2){
    const m=new T.Mesh(new T.PlaneGeometry(8,h),masonry)
    m.receiveShadow=true;g.add(m);m.position.y=h/2
  }
  for(const y of [.21,h-.2,h+.19])box(g,cream,0,y,0,8.18,.19,.37)
  box(g,wood,0,h+.094,-2.5,8.16,.21,5.39)
  box(g,'#ce8664',1,h+.7,-2.5,3,1.35,2.7)
  tube(g,'#608692',1,h+1.77,-2.5,1.3,1,1.3)
  for(const dx of [-3.64,3.64])tube(g,steel,dx,h/2,.15,.115,h,.115)
  for(let y=1.65;y<h;y+=3){
    for(const dx of [-2.46,0,2.46]){
      if(dx===0&&y<2){
        box(g,dark,0,1.25,.04,1.94,2.5,.3)
        for(let k=-4;k<=4;k++)box(g,'#515867',k*.2,1.18,.22,.177,2.26,.06)
        ball(g,cream,.58,1.1,.3,.11,.11,.11)
        continue
      }
      box(g,cream,dx,y,.06,1.94,1.68,.21)
      box(g,rand()<.42?'!#ffbd70':'#4a5066',dx,y,.187,1.74,1.48,.067)
      box(g,wood,dx,y,.24,.072,1.52,.06)
      box(g,wood,dx,y+.38,.24,1.77,.07,.06)
      box(g,cream,dx,y-.79,.19,2.14,.1,.58)
      if(y>2){
        for(let i=-4;i<=4;i++)box(g,dark,dx+i*.22,y-.5,.45,.038,.66,.04)
        box(g,dark,dx,y-.18,.45,1.99,.059,.065)
      }
    }
  }
  if(j%2===0){
    line(g,dark,[-3,3.68,.69],[3,3.68,.69],.027)
    for(let i=0;i<7;i++){
      const b=group(g,i*.8-2.4,3.65,.69)
      b.rotation.z=.1*Math.sin(i)
      const c=[cream,'#f19382','#77b8b9','#fff3d8'][i%4]
      box(b,c,0,-.42,0,.57,.86,.07)
      if(i%3)box(b,c,0,-.17,0,.82,.3,.064)
      box(b,wood,-.2,0,0,.053,.15,.09)
    }
  }
}
for(let s of [-1,1]){
  for(let j=0;j<9;j++){
    const z=6-8.52*j
    if(!(s<0&&j===1))villa(s*(5.23+rand()),z,-s*pi/2,j+(s>0?1:0))
    if(j%2||s>0&&j===0)tree(s*4.88,z+2.66,4+rand()*2)
    for(let k=0;k<3;k++)pot(scene,s*(4+rand()*.42),0,z-2+k,.48+rand()*.54,true)
  }
}
tree(4.96,.12,4.62);tree(-3.98,-5.3,4.55)
for(let j=-5;j<=5;j++){
  const h=rand()*11+6
  box(scene,'#85667d',j*5,h/2,-77-rand()*6,4,h,6)
  part(scene,'rock','#836489',j*18,1,-101,47,28+rand()*19,39)
}
const roadMap=texture(1024,1024,(c,w,h)=>{
  c.fillStyle='#ac8781';c.fillRect(0,0,w,h)
  for(let i=0;i<61000;i++){
    c.fillStyle=i%2?'#ffe2bb27':'#55344d23'
    c.fillRect(rand()*w,rand()*h,1+rand()*4,1+rand()*3)
  }
})
roadMap.wrapS=roadMap.wrapT=T.RepeatWrapping;roadMap.repeat.set(3,12)
const road=new T.Mesh(new T.PlaneGeometry(24,96),new T.MeshLambertMaterial({map:roadMap}))
road.rotation.x=-pi/2;road.position.z=-28;road.receiveShadow=true;scene.add(road)
for(const s of [-1,1]){
  for(let j=0;j<67;j++){
    box(scene,j%3?'#c19d8b':'#d5b49c',s*4.75,.065,9-j*1.1,1.65,.13,1.09)
    if(j%5!==0)box(scene,'#ffbd55',s*3.66,.007,9-j*1.1,.104,.012,1.11)
  }
}
for(let j=0;j<680;j++){
  const x=(rand()<.5?1:-1)*(rand()**.53*3.92)
  part(scene,'rock',['#db6131','#ffae26','#ffcc55','#bc5134'][j%4],x,.018,7-rand()*64,.068+rand()*.085,.019,.046+rand()*.037,0,0,rand()*6)
}
for(let z=1;z>-57;z-=12){
  tube(scene,dark,1.35,.009,z,.77,.016,.77)
  for(let k=-3;k<=3;k++)box(scene,steel,1.35+k*.087,.02,z,.028,.011,.65-.032*k*k)
}
const shop=group(scene,-5.19,0,-1.5,.57)
box(shop,'#da9364',0,1.64,-2.18,5.23,3.28,4.36)
box(shop,'#154873',0,1.34,.01,5.27,2.68,.15)
for(let i=-2;i<=2;i++){
  box(shop,'!#ffbd65',i,1.35,.12,.91,2.21,.065)
  for(let j=0;j<3;j++){
    box(shop,wood,i,.54+j*.56,.194,.915,.055,.06)
    for(let k=0;k<5;k++)box(shop,[red,cream,blue,'#8fa455'][(j+k)%4],i-.36+k*.18,.68+j*.56,.172,.132,.22+rand()*.22,.07)
  }
}
box(shop,blue,0,2.92,.41,5.7,.51,1.34)
for(let i=-12;i<=12;i++){
  box(shop,i%2?'#286faf':'#439ace',i*.225,2.73,.86,.229,.17,1.2,0,.34)
  box(shop,i%2?'#2e76aa':'#ffedb9',i*.225,2.44,1.41,.227,.28,.1)
}
box(shop,'#14427c',0,3.48,.92,5.56,.94,.29)
sign(shop,'☾ 달빛마트',0,3.48,1.08,5.34,.83,'#156aa2','#fff6b1')
box(shop,'!#fff5a0',0,2.39,1.28,5.41,.065,.069)
wall(-4.78,-1.5,4.05,3.9,3.7)
for(let j=0;j<3;j++)pot(shop,.34+j*.8,0,1,.78,true)
const cart=group(scene,3.92,0,.82,-.64)
for(let s of [-1,1]){
  tube(cart,dark,s*.99,.28,0,.56,.17,.56,0,pi/2)
  tube(cart,steel,s*.99,.28,.11,.27,.13,.27,0,pi/2)
  for(let k of [-1,1])tube(cart,wood,s*1.24,1.34,k*.48,.079,2.05,.079)
  tube(cart,'!#ffb739',s*1.09,1.87,.63,.32,.5,.32)
  for(let y of [1.6,2.14])tube(cart,wood,s*1.09,y,.63,.23,.07,.23)
}
box(cart,'#8b3229',0,.69,0,2.62,.79,1.12)
box(cart,wood,0,1.084,0,2.78,.112,1.32)
sign(cart,'붕 어 빵',0,.708,.57,2.41,.59,'#ffcb64','#962f23')
for(let i=-5;i<=5;i++){
  const c=i%2?'#ffe19b':'#e74127'
  box(cart,c,i*.281,2.41,0,.284,.143,1.86,0,.19)
  box(cart,c,i*.281,2.135,.906,.284,.25,.085)
  ball(cart,c,i*.281,2.029,.906,.281,.193,.087)
}
for(let j=-3;j<=3;j++){
  ball(cart,'#f89e37',j*.28,1.22,.32,.234,.17,.395)
  part(cart,'cone','#e48026',j*.28,1.23,.542,.172,.162,.082,0,-pi/2)
}
wall(3.85,.81,2.96,2.46,2.52)
const steam=Array.from({length:9},()=>{const m=new T.Sprite(new T.SpriteMaterial({map:soft,transparent:true,depthWrite:false}));cart.add(m);return m})
// Corner mirror and a fallen strawberry cone
tube(scene,'#ec632a',2.95,1.5,-3,.088,3,.088)
const mirror=group(scene,2.95,2.54,-3,-.42)
ball(mirror,'#fa5d21',0,0,0,1.14,1.14,.233)
ball(mirror,'#7fb0c2',0,0,.051,1.014,1.014,.31)
ball(mirror,'#ae7460',0,-.141,.111,.891,.644,.177)
ball(mirror,'#e9a564',0,-.091,.153,.68,.308,.127)
ball(mirror,'#634953',0,-.084,.172,.49,.141,.112)
ball(mirror,'!#fff2cd',-.18,.284,.173,.31,.088,.042,.49)
part(scene,'cone','#e39740',-1.55,.128,2.99,.273,.47,.273,-1.83)
ball(scene,'#ff8a9d',-1.84,.15,2.99,.423,.36,.39)
ball(scene,'#fc8c97',-1.85,.015,3.03,.68,.04,.56)
const lamps=[]
for(let i=0;i<8;i++){
  const s=i%2?1:-1,z=3.1-i*8.7,x=s*3.82
  tube(scene,'#594656',x,4,z,.148,8,.148)
  for(let k=0;k<6;k++)tube(scene,k%2?dark:'#ffaf27',x,.33+k*.186,z,.17,.186,.17)
  box(scene,dark,x,7.24,z,2.12,.08,.09)
  line(scene,dark,[x,3.67,z],[x-s*1.12,4.43,z],.064)
  box(scene,dark,x-s*1.22,4.43,z,.79,.153,.36)
  const bulb=new T.Mesh(new T.SphereGeometry(.19,8,6),new T.MeshBasicMaterial({color:cream}))
  bulb.position.set(x-s*1.28,4.36,z);bulb.scale.set(1.6,.62,1);scene.add(bulb)
  const glow=new T.Sprite(new T.SpriteMaterial({map:soft,depthWrite:false,color:'#ffae42',blending:T.AdditiveBlending}))
  glow.position.copy(bulb.position);glow.scale.setScalar(3);scene.add(glow)
  const pool=panel(scene,soft,x-s*1.6,.034,z,5.5,6,0,true)
  pool.material.color.set('#ffab4d');pool.material.blending=T.AdditiveBlending
  lamps.push({bulb,glow,pool})
  for(let j=-1;j<=1;j++){
    const a=k=>[x+j*.76,7.4-Math.sin(pi*k/12)*(1.22+j*.31),z-k*17.4/12]
    for(let k=0;k<12;k++)line(scene,dark,a(k),a(k+1),.027)
    if(i<7)line(scene,dark,[x,6.89+j*.16,z],[-x,5.86+j*.22,z-8.7],.024)
  }
}
function scooter(x,z){
  const g=group(scene,x,0,z)
  for(const s of [-1,1]){
    tube(g,dark,s*.66,.26,0,.52,.18,.52,0,pi/2)
    tube(g,steel,s*.66,.26,.098,.29,.04,.29,0,pi/2)
  }
  ball(g,'#51bac1',-.29,.54,0,1.45,.62,.67)
  box(g,blue,.22,.364,0,1.12,.153,.51)
  box(g,'#66c7be',.62,.746,0,.18,.896,.52,.27)
  box(g,wood,-.36,.855,0,1.05,.168,.67)
  ball(g,cream,.82,1.19,0,.29,.273,.33)
  line(g,dark,[.67,1.16,-.4],[.67,1.16,.4],.08)
  line(g,dark,[.67,1.16,.3],[.58,1.56,.42],.028)
  ball(g,steel,.58,1.56,.42,.231,.18,.082)
  wall(x,z,1.98,z===-31?1.17:.72,.94,'seat')
}
scooter(3,-6.3);scooter(-2.17,-31)
const car=group(scene,-2.82,0,-19)
box(car,'#edaf52',0,.91,0,1.7,.69,3.58)
box(car,'#434454',0,1.47,-.18,1.56,.64,2.27)
box(car,'#efbd68',0,1.81,-.18,1.65,.137,2.39)
for(let s of [-1,1]){
  for(let k of [-1,1]){
    tube(car,dark,s*.738,.349,k*1.13,.698,.3,.698,0,0,pi/2)
    wall(-2.82+s*.738,-19+k*1.13,.3,.68,.698)
  }
  box(car,cream,s*.586,.95,1.796,.397,.21,.07)
}
wall(-2.82,-19,1.7,3.58,1.8,'under')
const cat=group(scene,-3.45,0,-25,.55)
ball(cat,dark,0,.31,0,.39,.63,.39)
ball(cat,dark,0,.649,.085,.48,.396,.414)
for(let s of [-1,1]){
  part(cat,'cone',dark,s*.16,.844,.073,.17,.253,.195,-s*.27)
  ball(cat,'!#e8da63',s*.109,.675,.264,.077,.057,.037)
  ball(cat,dark,s*.109,.675,.282,.023,.054,.016)
}
ball(cat,dark,.212,.106,-.19,.63,.095,.09,.12)
function fence(x,z,d){
  box(scene,'#cc916a',x,.408,z,.19,.816,d)
  box(scene,cream,x,.871,z,.24,.128,d)
  wall(x,z,.24,d,.935)
}
for(let s of [-1,1]){
  fence(-2.25+s*1.142,-7.38,2.78)
  fence(2.25+s*1.36,-19.36,2.66)
  box(scene,wood,2.25+s*1.27,1.26,-19, .19,2.52,.24)
}
box(scene,'#1c6264',2.25,1.45,-19,2.45,1.81,.19)
for(let j=-6;j<=6;j++)box(scene,'#51938b',2.25+j*.18,1.45,-18.88,.125,1.73,.082)
wall(2.25,-19,2.55,.26,2.36,'under')
box(scene,'#bb6651',-2.56,.89,-32.73,2.76,1.78,1.72)
box(scene,cream,-2.56,1.82,-32.73,2.8,.11,1.83)
wall(-2.56,-32.73,2.8,1.83,1.875,'ledge')
pot(scene,-3.59,1.875,-32.97,.57)
const park=group(scene,2,0,-43)
tube(park,blue,0,.14,0,2.52,.28,2.52)
tube(park,'#444079',0,.294,0,2.24,.03,2.24)
part(park,'ring','#ffe051',0,.32,0,1.65,1.65,.28,0,pi/2)
box(park,'#ed7a3e',0,1.28,-2.48,2.72,2.56,1.87)
box(park,'#ffcf43',0,2.56,-2.48,2.76,.16,1.9)
wall(2,-45.48,2.76,1.9,2.64,'tower')
for(let s of [-1,1]){
  for(let k of [-1,1])tube(park,blue,s*1.23,2.13,-2.48+k*.81,.137,4.26,.137)
  line(scene,blue,[-2.54,0,-44+s*1.3],[-2.54,3,-44],.11)
  line(scene,blue,[-.68,0,-44+s*1.3],[-.68,3,-44],.11)
  line(scene,wood,[-1.63+s*.39,3,-44],[-1.63+s*.39,.59,-44],.039)
}
part(park,'cone',red,0,4.52,-2.48,3.55,.99,3.55)
box(scene,red,-1.63,.57,-44,.97,.164,.52)
box(scene,'#fdbe33',-1.62,3,-44,2.5,.154,.153)
box(park,'#f0543e',0,1.32,-5.19,1.5,.16,4.44,0,-.63)
for(let s of [-1,1]){
  box(scene,'#a75143',s*3,1.71,-57.62,4.02,3.42,1)
  box(scene,wood,s*1.09,1.51,-57,.24,3.02,.44)
  pot(scene,s*1.87,0,-56.32,1.27,true)
  tree(s*3.7,-56.4,5)
}
box(scene,wood,0,3.23,-57.62,2.19,.59,1.02)
box(scene,'#404051',0,3.65,-57.56,10.47,.32,2.49)
box(scene,'!#ffedaa',0,1.51,-58,2.15,3.02,.087)
sign(scene,'우리 집',0,3.24,-57.082,1.34,.416,'#71372e','#ffe6a4')
bake()
export const basin=group(scene,-2.25,0,-7.54)
pot(basin,0,0,0,1.98,true)
wall(-2.25,-7.54,2,1.88,1.72,'push')
export const door=group(scene,-1,0,-57.2)
box(door,'#ffa920',1,1.47,0,2,2.94,.15)
for(let j=0;j<8;j++)box(door,'#dc7e13',.12+j*.25,1.47,.079,.021,2.9,.02)
ball(door,wood,1.73,1.25,.16,.154,.154,.161)
box(door,cream,1,1.94,.1,1.18,.75,.05)
box(door,'!#fff391',1,1.94,.14,1.02,.62,.05)
const welcome=panel(scene,soft,0,.04,-55.95,4.5,5,0,true)
welcome.material.color.set('#ffb844');welcome.material.blending=T.AdditiveBlending
const doorway=new T.Sprite(new T.SpriteMaterial({map:soft,depthWrite:false,color:'#ffbf50',blending:T.AdditiveBlending}))
doorway.position.set(0,1.34,-56.75);doorway.scale.setScalar(5);scene.add(doorway)
export function street(t,dusk){
  welcome.material.opacity=.1+.38*door.rotation.y
  doorway.material.opacity=.12+.36*door.rotation.y
  steam.forEach((m,i)=>{
    const u=(t*.68+i/9)%1
    m.position.set(Math.sin(i*4)*.57+u*.22,1.19+u*.95,.29)
    m.material.opacity=.58*(1-u);m.scale.setScalar(.18+u*.37)
  })
  lamps.forEach(({bulb,glow,pool},i)=>{
    const n=dusk-.49-i*.072
    const a=n>0?(n<.006&&Math.sin(t*33)>0?.21:1):0
    glow.material.opacity=a*.68;pool.material.opacity=a*.51
    bulb.material.color.set(a?'#ffffb2':'#bbb0a3')
  })
}
