import * as T from 'three'
import {basin,door,solid,street} from './street.js'
import {camera,render,step,fx,sources,enableSniff,canvas} from './effects.js'
import {dog,breeds,portrait} from './dogs.js'
import {bake,pi} from './shapes.js'
import {walker} from './walk.js'
import * as audio from './sound.js'

const $=id=>document.getElementById(id)
const bi=(en,ko)=>en+'<small lang="ko">'+ko+'</small>'
const demo=new URLSearchParams(location.search).get('demo')==='1'
const mobile=matchMedia('(pointer:coarse)').matches
const dogs=breeds.map((_,i)=>dog(i)),sync=bake(true),player=walker(solid)
enableSniff()
const memories=[
  ['Grandma’s fish-shaped buns, 2019','할머니의 붕어빵, 2019년'],
  ['Our first race in the rain, 2020','빗속에서 처음 달리던 날, 2020년'],
  ['Roast sweet potatoes on the wall, 2022','담장 위에서 먹던 군고구마, 2022년'],
  ['The day we all came home, 2024','넷이 함께 집에 온 날, 2024년']
]
const tasks=[
  ['Walk into the red basin to push it','빨간 대야를 향해 걸어서 밀기'],
  ['Slip under the green gate','초록 대문 아래로 들어가기'],
  ['Jump onto the scooter, then the wall','스쿠터에 올라 담장으로 점프하기'],
  ['Run across the trampoline to bounce up','트램펄린을 밟고 뛰어오르기'],
  ['Follow the gold scent home','금빛 냄새를 따라 집으로']
]
let mode='title',time=0,elapsed=0,dusk=0,yaw=0,pitch=0,muted=false
let count=0,found=[],lastMemory=-10,ending=0,fly=0,walkStart=0,foot=0,sniffed=false
let stickX=0,stickY=0,lookId=null,prevX,prevY
const keys=new Set()
const clamp=(x,l=0,h=1)=>Math.min(h,Math.max(l,x))
const smooth=x=>x*x*(3-2*x)
const team=breeds.map(([name,ko],i)=>{
  const btn=document.createElement('button')
  btn.innerHTML=portrait(i)+'<b>'+(i+1)+'</b>'+bi(name,ko)
  btn.onclick=()=>choose(i)
  $('team').append(btn)
  return btn
})
if(demo)document.body.classList.add('demo')
function choose(i){
  const previous=player.dog
  player.switchTo(i)
  if(player.dog!==previous)audio.bark(player.dog)
  team.forEach((b,j)=>b.classList.toggle('selected',player.dog===j))
}
choose(0)
function begin(){
  if(mode==='card'){location.reload();return}
  if(mode!=='title')return
  mode='play';walkStart=time
  $('start').hidden=true;$('game').hidden=false
  audio.startAudio(muted);audio.sniff()
}
$('sound').onclick=()=>{
  muted=!muted;audio.mute(muted);$('sound').classList.toggle('muted',muted)
  $('sound').setAttribute('aria-pressed',String(muted))
}
$('go').onclick=begin
function jump(){if(mode==='play')player.jump()}
function cinematic(){
  if(!demo||!['play','title'].includes(mode))return
  begin();fly=time;mode='fly';$('game').hidden=true;$('sound').hidden=true
}
addEventListener('keydown',e=>{
  if(e.metaKey||e.altKey||e.ctrlKey||e.repeat)return
  const k=e.code
  if(k==='KeyC'&&demo){cinematic();return}
  if(k==='KeyP'&&mode!=='card'){document.body.classList.toggle('photo');return}
  if(mode==='title'||mode==='card'){
    begin();e.preventDefault()
    if(mode!=='play'||k==='Space')return
  }
  if(mode!=='play')return
  if(k.startsWith('Arrow')||k==='Space')e.preventDefault()
  if(/^Digit[1-4]$/.test(k))choose(+k[5]-1)
  if(k==='Space')jump()
  keys.add(k)
})
addEventListener('keyup',e=>keys.delete(e.code))
addEventListener('blur',()=>{keys.clear();lookId=null;stickX=stickY=0})
canvas.onpointerdown=e=>{
  if(mode==='title'||mode==='card'){begin();return}
  if(mode!=='play')return
  if(e.pointerType==='mouse'&&canvas.requestPointerLock){
    canvas.requestPointerLock()?.catch(()=>{})
  }
  lookId=e.pointerId;prevX=e.clientX;prevY=e.clientY;canvas.setPointerCapture(e.pointerId)
}
canvas.onpointermove=e=>{
  if(mode!=='play')return
  const locked=document.pointerLockElement===canvas
  if(!locked&&e.pointerId!==lookId)return
  yaw+=(locked?e.movementX:e.clientX-prevX)*.004
  pitch=clamp(pitch+(locked?e.movementY:e.clientY-prevY)*.003,-.68,.78)
  prevX=e.clientX;prevY=e.clientY
}
canvas.onlostpointercapture=()=>lookId=null
for(const [id,key] of [['sniff','KeyE'],['run','ShiftLeft'],['jump','Space']]){
  const button=$(id)
  button.onpointerdown=e=>{button.setPointerCapture(e.pointerId);keys.add(key);if(id==='jump')jump()}
  button.onlostpointercapture=()=>keys.delete(key)
}
const stick=$('stick')
stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);stick.onpointermove(e)}
stick.onpointermove=e=>{
  if(!stick.hasPointerCapture(e.pointerId))return
  const rect=stick.getBoundingClientRect(),dx=e.clientX-rect.left-56,dy=e.clientY-rect.top-56
  const size=Math.max(37,Math.hypot(dx,dy))
  stickX=dx/size;stickY=dy/size
  stick.firstChild.style.transform='translate('+stickX*33+'px,'+stickY*33+'px)'
}
stick.onlostpointercapture=()=>{stickX=stickY=0;stick.firstChild.style.transform=''}
function collect(i){
  found[i]=lastMemory=time
  count++;audio.chime(count,player.dog);audio.warm(count)
  team[i].classList.add('found');team[i].querySelector('b').textContent='✓'
  $('count').textContent=count+' / 4'
  $('memory').innerHTML=bi(...memories[i])
  $('memory').animate([{opacity:0,scale:.7},{opacity:1,scale:1.09,offset:.14},{opacity:1,scale:1,offset:.27},{opacity:1,offset:.82},{opacity:0}],{duration:3200})
}
function finish(){
  mode='end';ending=time;audio.chime(5);document.exitPointerLock?.()
  $('game').hidden=true;$('sound').hidden=true
  document.body.classList.remove('photo')
}
function card(){
  mode='card';$('start').hidden=false;$('credit').hidden=false
  $('prompt').innerHTML=bi('Walk again','다시 산책하기')
  $('start').animate([{opacity:0},{opacity:1}],{duration:1100})
}
const held=(...ks)=>ks.some(k=>keys.has(k))?1:0
function walk(dt){
  const p=player
  elapsed+=dt
  if(elapsed>180){
    mode='card';$('game').hidden=true;$('start').hidden=false;$('credit').hidden=false
    $('credit').innerHTML=bi('The lights are on','가로등이 모두 켜졌어요')
    $('prompt').innerHTML=bi('Try again','다시 도전하기')
    document.exitPointerLock?.();document.body.classList.remove('photo')
    return
  }
  let x=held('KeyD','ArrowRight')-held('KeyA','ArrowLeft')+stickX
  let z=held('KeyS','ArrowDown')-held('KeyW','ArrowUp')+stickY
  const pause=time-lastMemory<2.28&&p.ground
  const scale=(pause?0:held('ShiftLeft','ShiftRight')?1.72:1)/Math.max(1,Math.hypot(x,z))
  const X=(x*Math.cos(yaw)-z*Math.sin(yaw))*scale,Z=(x*Math.sin(yaw)+z*Math.cos(yaw))*scale
  const n=Math.ceil(dt*100)
  for(let k=0;k<n;k++)p.advance(dt/n,X,Z)
  basin.position.z=-7.54-p.push
  if(p.ground&&p.speed>.3&&time>foot){
    foot=time+[.25,.158,.203,.264][p.dog]/Math.max(1,scale)
    step(time,p.x,p.y,p.z,p.angle);audio.tap(p.dog)
    if(!muted&&!pause)audio.walkBark(p.dog)
  }
  for(let i=0;i<4;i++)if(!found[i]&&p.canCollect(i,sources[i]))collect(i)
  if(count===4&&Math.hypot(p.x,p.z+57)<1.56)finish()
}
const target=new T.Vector3()
let lastHint=''
function hud(){
  const p=player
  let i=0
  while(found[i])i++
  if(!found[p.dog]&&Math.abs(p.z-sources[p.dog][2])<7)i=p.dog
  let [x,y,z]=sources[i],task=tasks[i]
  if(i<4&&!p.route[i]){
    if(i===0){z=basin.position.z;y=1.68}
    if(i===1){z=-19;y=.51}
    if(i===2){x=-2.38;z=-31;y=1.16}
    if(i===3){z=-43;y=.68}
  }
  if(i===2&&p.route[2]&&p.y>.8)task=['Jump forward to the wall','담장 위로 한 번 더 점프하기']
  if(i<4&&p.dog!==i)task=[(mobile?'Tap ':'Press '+(i+1)+' for ')+breeds[i][0]+' · '+tasks[i][0],breeds[i][1]+'로 바꿔서 '+tasks[i][1]]
  if(i===0&&p.route[0])task=['Keep pushing to the orange scent','주황빛 냄새까지 계속 밀기']
  if(p.under)task=['Keep going to slip through','계속 걸어서 빠져나가기']
  const hint=bi(...task)
  if(lastHint!==hint){$('hint').innerHTML=hint;lastHint=hint}
  const happy=time-lastMemory<3.17
  $('hint').hidden=$('marker').hidden=happy
  $('memory').hidden=!happy
  $('guide').hidden=elapsed>13||happy
  $('sun').style.left=dusk*100+'%'
  const dist=Math.hypot(p.x-x,p.z-z)
  const relative=Math.atan2(x-p.x,p.z-z)-yaw,behind=Math.cos(relative)<-.05
  target.set(x,y+.34,z).project(camera)
  const marker=$('marker')
  marker.style.left=(behind?(Math.sin(relative)>0?92:8):clamp(50+target.x*50,8,92))+'%'
  marker.style.top=clamp(50-target.y*50-8,27,65)+'%'
  marker.firstChild.textContent=behind?(Math.sin(relative)>0?'↷':'↶'):i===4?'⌂':i+1
  marker.lastChild.textContent=Math.ceil(dist)+' m'
}
$('guide').innerHTML=mobile?bi('Drag to look · Hold Sniff','드래그로 시점 이동 · 냄새 맡기 길게'):bi('WASD move · Space jump · Hold E to sniff','WASD 이동 · 스페이스 점프 · E 길게 냄새 맡기')
const positions=[[-.43,4.03],[-1.32,4.29],[.431,4.22],[1.246,4.05]]
function title(){
  camera.fov=49
  const widen=Math.max(1,1.29/camera.aspect)
  camera.position.set(Math.sin(time*.32)*.047,.61*widen,4+3.64*widen)
  camera.lookAt(0,.879*widen,4)
  dogs.forEach(({root,animate},i)=>{
    const [x,z]=positions[i]
    root.position.set(x,0,z);root.rotation.y=-x*.35
    animate(time,0,0,0,false,false)
  })
}
function follow(dt,sniff){
  const p=player,close=p.under,dist=close?1.42:2.46
  const moment=time-lastMemory<2.28&&p.ground
  const nose=sniff&&!moment
  const high=Math.max(0,pitch)*dist
  const bob=Math.sin(time*14)*.018*p.speed
  const y=p.y+(close?.311:.54)+high+bob
  // Lift past nearby cover so that gates and the pushed planter don't hide the player.
  let height=y
  for(const b of solid){
    if(b.kind==='under'&&p.dog===1)continue
    for(let a=.26;a<dist;a+=.24){
      if(Math.abs(p.x-Math.sin(yaw)*a-b.x)<b.w/2+.07&&Math.abs(p.z+Math.cos(yaw)*a-b.z)<b.d/2+.07&&b.h>y-.12){
        height=Math.max(height,b.h+.55);break
      }
    }
  }
  const ease=1-Math.exp(-dt*12)
  camera.position.y+=(height-camera.position.y)*ease
  const side=close||moment||camera.aspect<1?0:.59
  const s=Math.sin(yaw),c=Math.cos(yaw)
  camera.position.x=p.x-s*dist+c*side
  camera.position.z=p.z+c*dist+s*side
  camera.lookAt(p.x+s*1.9,p.y+(close?.35:.78)-Math.min(0,pitch)*4,p.z-c*1.9)
  camera.fov=moment?51:63
  if(nose){
    const eye=p.y+(close?.235:.4)+bob
    let top=eye
    for(const b of solid){
      if(b.h<=top||b.kind==='under'&&p.dog===1)continue
      for(let a=.1;a<=1.3;a+=.2){
        if(Math.abs(p.x+s*a-b.x)<b.w/2+.1&&Math.abs(p.z-c*a-b.z)<b.d/2+.1){
          top=b.h;break
        }
      }
    }
    // Clear the planter's foliage and keep the low scent trails in frame.
    const back=top>eye?dist:0
    camera.position.set(p.x-s*back,back?Math.max(height,top+1.5):eye,p.z+c*back)
    const tilt=back?Math.min(.85,pitch+.48):pitch
    camera.lookAt(camera.position.x+s,camera.position.y-Math.tan(tilt),camera.position.z-c)
    camera.fov=72
  }
  dogs.forEach(({root,animate},i)=>{
    if(i!==p.dog||nose){root.position.y=-50;root.updateMatrixWorld();return}
    root.position.set(p.x,p.y,p.z)
    const angle=moment?-yaw:p.angle
    root.rotation.y+=Math.atan2(Math.sin(angle-root.rotation.y),Math.cos(angle-root.rotation.y))*ease
    root.scale.setScalar(breeds[i][4]*.78)
    if(close)root.scale.y*=.73
    animate(time,p.speed,Math.max(0,p.y-p.floor),p.squash,time-lastMemory<3,sniff||close)
  })
}
function flythrough(){
  const u=smooth(clamp((time-fly)/10))
  dogs.forEach(({root})=>{root.position.y=-50;root.updateMatrixWorld()})
  camera.fov=56
  camera.position.set(Math.sin(u*pi*2)*1.48,5.7*(1-u)+.58,5.9-26*u)
  camera.lookAt(0,1.1,-4-u*25)
  if(u===1){mode='play';$('game').hidden=false;$('sound').hidden=false;walkStart=time}
}
function home(){
  const t=time-ending
  door.rotation.y=1.64*smooth(clamp(t/1.5))
  camera.position.set(.28,1.11,-50.6-Math.min(1,t/8)*2)
  camera.lookAt(0,1.35,-57);camera.fov=50
  dogs.forEach(({root,animate},i)=>{
    const u=clamp((t-.39*i-.54)/3.45),x=positions[i][0]
    root.scale.setScalar(breeds[i][4])
    root.position.set(x*(1-u*.79),Math.abs(Math.sin(u*17))*.11,-53.82-4.98*u)
    root.rotation.y=pi+x*.18
    animate(time,1,0,0,true,false)
  })
  if(mode==='end'&&t>5.69)card()
}
let last=performance.now()
function frame(now){
  const dt=clamp((now-last)/1000,0,.085)
  last=now;time+=dt
  const sniff=mode==='play'&&(keys.has('KeyE')||time-walkStart<1.38)
  if(sniff&& !sniffed&&time-walkStart>1.4)audio.sniff()
  sniffed=sniff
  if(mode==='play')walk(dt)
  if(mode==='title')title()
  else if(mode==='fly')flythrough()
  else if(ending)home()
  else follow(dt,sniff)
  camera.updateMatrixWorld();camera.updateProjectionMatrix()
  if(mode==='play')hud()
  dusk+=(Math.max(elapsed/180,count*.214,ending?1:0)-dusk)*(1-Math.exp(-dt*.75))
  street(time,dusk);fx(time,dt,sniff,found,count,mode==='title')
  basin.updateMatrixWorld();door.updateMatrixWorld();sync()
  render(dusk)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
