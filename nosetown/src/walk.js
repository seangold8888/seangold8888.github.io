const clamp=(v,a,b)=>Math.max(a,Math.min(v,b))
export function walker(solids){
  const p={x:0,y:0,z:4,vy:0,angle:Math.PI,dog:0,ground:true,push:0,squash:0,
    speed:0,floor:0,under:false,route:[false,false,false,false]}
  const basin=solids.find(b=>b.kind==='push')
  function inside(b,x,z,r=.154){
    return Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r
  }
  p.switchTo=i=>{
    if(p.under||!p.ground)return
    p.dog=i
  }
  p.jump=()=>{
    if(!p.ground||p.under)return
    p.vy=[3.37,3,5.38,3.82][p.dog];p.ground=false;p.squash=-.19
  }
  function move(axis,v){
    if(!v)return
    const x=p.x+(axis==='x'?v:0),z=p.z+(axis==='z'?v:0)
    for(const b of solids){
      if(!inside(b,x,z)||p.y>=b.h-.012)continue
      if(b.kind==='under'&&p.dog===1&&p.y<.06)continue
      if(b.kind==='push'&&p.dog===0&&axis==='z'&&v<0&&p.z>b.z){
        p.push=Math.min(4.68,p.push-v)
        b.z=-7.54-p.push
        if(p.push>1.4)p.route[0]=true
        if(inside(b,x,z))return
      }else return
    }
    p.x=clamp(x,-3.81,3.81);p.z=clamp(z,-56.76,5.6)
  }
  p.advance=(dt,X,Z)=>{
    const speed=[1.04,1.63,1.12,1.01][p.dog]
    const d=Math.hypot(X,Z)
    if(d){
      const angle=Math.atan2(X,Z)
      p.angle+=Math.atan2(Math.sin(angle-p.angle),Math.cos(angle-p.angle))*Math.min(1,dt*16)
    }
    p.speed+=(Math.min(1,d)-p.speed)*dt*12
    const bounce=p.dog===3&&!p.ground&&p.route[3]&&p.z<-41&&p.z>-44.3&&p.vy>-6
    const stride=bounce?2.95/Math.max(1,d):p.dog===2&&!p.ground?2.05:speed
    move('x',X*stride*dt);move('z',Z*stride*dt)
    let floor=Math.abs(p.x)>3.67?.13:0,platform=''
    p.under=false
    for(const b of solids)if(inside(b,p.x,p.z)){
      if(b.kind==='under'&&p.y<.06){
        p.under=true
        if(b.z===-19&&p.x>0&&p.z<-19)p.route[1]=true
      }else if(b.h>floor){floor=b.h;platform=b.kind}
    }
    const soft=Math.hypot(p.x-2,p.z+43)<1.24
    if(soft)floor=.31
    p.floor=floor
    p.vy-=11.8*dt;p.y+=p.vy*dt
    p.squash+=(clamp(p.vy*.023,-.1,.16)-p.squash)*dt*12
    if(p.y<=floor){
      if(!p.ground)p.squash=-.21
      p.y=floor;p.vy=0;p.ground=true
      if(p.dog===2&&platform==='seat'&&p.z<-29)p.route[2]=true
      if(soft&&p.dog===3){
        p.squash=-.23;p.vy=8.72;p.ground=false;p.route[3]=true
      }
    }else p.ground=false
  }
  p.canCollect=(i,[x,y,z])=>p.route[i]&&p.dog===i&&Math.hypot(x-p.x,z-p.z)<.94&&Math.abs(p.y+.44-y)<.62
  return p
}
