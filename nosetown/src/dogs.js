import {scene,group,box,ball,tube,part,shadow,pi} from './shapes.js'
export const breeds=[
  ['Dough','도우','#fff7de','#ed4941',1.08],
  ['Roni','로니','#ac5127','#27b6ac',.61],
  ['Olive','올리브','#383141','#ef7189',.74],
  ['Cheddar','체다','#ffa239','#5198e4',.79]
]
export function portrait(i){
  const [,,fur,collar]=breeds[i],ear=i===3?'#b05a28':fur
  return `<svg viewBox="0 0 64 64"><rect x="15" y="42" width="34" height="14" rx="7" fill="${collar}"/>
  <g fill="${ear}">${i===3||i===1?'<ellipse cx="13" cy="30" rx="8" ry="15"/><ellipse cx="51" cy="30" rx="8" ry="15"/>':'<path d="M12 34L12 6L32 22L52 6L52 34Z"/>'}</g>
  <rect x="11" y="15" width="42" height="35" rx="16" fill="${fur}"/>
  <ellipse cx="32" cy="40" rx="12" ry="9" fill="#ffebcd"/>
  <g fill="#301d24"><circle cx="22" cy="31" r="4"/><circle cx="42" cy="31" r="4"/><ellipse cx="32" cy="38" rx="4" ry="3"/></g>
  <g fill="white"><circle cx="21" cy="30" r="1.5"/><circle cx="41" cy="30" r="1.5"/></g></svg>`
}
export function dog(i){
  const [,,fur,scarf,size]=breeds[i], milk='#fff2d8', ink='#291c26',tan='#ffb363'
  const root=group(scene),body=group(root),ron=i===1,olive=i===2,baby=i===3
  const length=ron?1.12:.77,hip=ron?.29:.38,neck=length*.32, faceY=hip+.31
  const head=group(body,0,faceY,neck),tail=group(body,0,hip,-length*.46)
  const shade=shadow(root,0,0,.95,1.28),legs=[],eyes=[]
  ball(body,fur,0,hip,0,baby?.58:.47,.47,length)
  ball(body,milk,0,hip-.04,neck,.39,.43,.32)
  for(const side of [-1,1]){
    for(const end of [-1,1]){
      const leg=group(body,side*(baby?.178:.143),hip,end*length*.29)
      legs.push(leg)
      tube(leg,fur,0,-hip*.42,0,.15,hip*.83,.16)
      ball(leg,i===0?fur:milk,0,-hip+.085,.03,baby?.27:.19,baby?.21:.17,baby?.32:.235)
    }
    const ear=group(head,side*.245,.19,-.01)
    ear.rotation.z=-side*(ron?.96:.33)
    if(baby){
      ball(head,'#bb5622',side*.34,.025,-.01,.24,.49,.35,side*.3)
    }else{
      part(ear,'cone',fur,0,.086,0,ron?.36:.29,ron?.58:.41,.259)
      part(ear,'cone',i===2?'#c57274':'#f29986',0,.096,.054,ron?.25:.185,ron?.43:.28,.168)
      if(ron)ball(ear,fur,0,.31,0,.135,.147,.11)
    }
  }
  ball(head,fur,0,.015,0,.734,.642,.62)
  ball(head,fur,0,-.065,.019,.769,.453,.573)
  if(baby||olive)ball(head,milk,0,.005,.243,baby?.174:.094,.41,.16)
  for(const s of [-1,1]){
    const eye=group(head,s*.158,.022,.273)
    eyes.push(eye)
    ball(eye,ink,0,0,0,.095,.12,.073)
    ball(eye,'!#fffdf2',-.013,.022,.033,.032,.032,.016)
    if(i===1||olive)ball(head,tan,s*.163,.12,.246,.089,.046,.044,-s*.18)
    ball(head,i===2?'#ed9182':'#ffac8c',s*.245,-.074,.235,.088,.041,.032,0,0,s*.51)
  }
  ball(head,ink,0,-.144,.294,.161,.14,.071)
  ball(head,'#ff6573',0,-.19,.339,.099,.127,.048)
  for(const s of [-1,1])ball(head,milk,s*.064,-.079,.288,.201,.157,.187)
  ball(head,ink,0,-.041,.376,.135,.088,.078)
  ball(head,'#876269',-.02,-.021,.408,.046,.018,.009)
  tube(body,scarf,0,hip+.09,neck-.015,.557,.123,.47)
  box(body,scarf,0,hip+.004,neck+.195,.229,.229,.059,pi/4)
  tube(body,'#ffca45',0,hip-.031,neck+.231,.102,.03,.102,0,pi/2)
  ball(tail,fur,0,.146,-.098,ron?.117:.189,.42,.18,0,-.57)
  ball(tail,milk,0,.328,-.162,ron?.12:.185,.216,.18,0,.23)
  if(!ron) ball(tail,fur,0,.383,-.092,.185,.15,.238)
  root.scale.setScalar(size)
  function animate(t,speed,lift,squash,happy,sniff){
    const wave=Math.sin(t*(ron?20:15))
    body.scale.set(1-squash*.47,1+squash,1-squash*.47)
    body.position.y=.008*Math.sin(t*3+i)+speed*Math.abs(wave)*.042
    body.rotation.z=baby?wave*speed*.09:0
    tail.rotation.z=Math.sin(t*(happy?25:6+speed*11)+i)*.83
    head.rotation.x=sniff?.51+Math.sin(t*19)*.059:-.055+Math.sin(t*3+i)*.035
    head.rotation.z=.085*Math.sin(t*1.7+i*2)+(happy?.17:0)
    head.rotation.y=.12*Math.sin(t*1.2+i)
    for(const eye of eyes)eye.scale.y=(t+.7+i*1.4)%4.3<.12?.08:1
    legs.forEach((l,j)=>l.rotation.x=lift?(j%2?-.7:.73):wave*speed*([1,2].includes(j)?-.91:.91))
    shade.material.opacity=.69/(1+lift)
    shade.position.y=(.012-lift)/root.scale.y
    root.updateMatrixWorld()
  }
  return {root,animate}
}
