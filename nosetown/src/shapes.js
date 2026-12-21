import * as T from 'three'
export const scene=new T.Scene(), pi=Math.PI
export const group=(p,x=0,y=0,z=0,ry=0)=>{
  const o=new T.Group()
  p.add(o);o.position.set(x,y,z);o.rotation.y=ry
  return o
}
const geometries={
  box:new T.BoxGeometry(),ball:new T.SphereGeometry(.5,12,9),
  rock:new T.DodecahedronGeometry(.5,0), tube:new T.CylinderGeometry(.5,.5,1,12),
  cone:new T.CylinderGeometry(.05,.5,1,10), pot:new T.CylinderGeometry(.5,.36,1,12),
  ring:new T.TorusGeometry(.44,.06,6,20)
}
const batches=new Map(), unlit=new T.MeshBasicMaterial(), lit=new T.MeshLambertMaterial()
export function part(p,type,c,x,y,z,w,h,d,rz=0,rx=0,ry=0){
  const node=group(p,x,y,z)
  node.scale.set(w,h,d);node.rotation.set(rx,ry,rz)
  const flat=c[0]==='!', key=type+flat
  if(!batches.has(key)) batches.set(key,{geometry:geometries[type],nodes:[],flat})
  batches.get(key).nodes.push({node,color:new T.Color(flat?c.slice(1):c)})
  return node
}
export const box=(p,...a)=>part(p,'box',...a), ball=(p,...a)=>part(p,'ball',...a)
export const tube=(p,...a)=>part(p,'tube',...a)
export function line(p,c,a,b,r){
  const v=new T.Vector3(...a), u=new T.Vector3(...b), mid=v.clone().lerp(u,.5)
  const o=tube(p,c,...mid.toArray(),r,v.distanceTo(u),r)
  o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),u.sub(v).normalize())
}
export function bake(moving=false){
  scene.updateMatrixWorld()
  const active=[]
  for(const {geometry,nodes,flat} of batches.values()){
    const mesh=new T.InstancedMesh(geometry,flat?unlit:lit,nodes.length)
    nodes.forEach(({node,color},i)=>{mesh.setColorAt(i,color);mesh.setMatrixAt(i,node.matrixWorld)})
    mesh.receiveShadow=!flat
    mesh.castShadow=!moving&&!flat
    mesh.frustumCulled=!moving
    scene.add(mesh)
    if(moving)active.push({mesh,nodes})
    else for(const {node} of nodes)node.removeFromParent()
  }
  batches.clear()
  return ()=>{
    for(const {mesh,nodes} of active){
      nodes.forEach(({node},i)=>mesh.setMatrixAt(i,node.matrixWorld))
      mesh.instanceMatrix.needsUpdate=true
    }
  }
}
export function texture(w,h,draw){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  draw(canvas.getContext('2d'),w,h)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  return map
}
export function panel(p,map,x,y,z,w,h,angle=0,ground=false){
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
  p.add(m);m.position.set(x,y,z)
  if(ground)m.rotation.x=-pi/2
  else m.rotation.y=angle
  return m
}
export const soft=texture(128,128,ctx=>{
  const g=ctx.createRadialGradient(64,64,0,64,64,64)
  g.addColorStop(0,'#fff');g.addColorStop(.45,'#ffffff80');g.addColorStop(1,'#ffffff00')
  ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
})
export function shadow(p,x,z,w,d){
  const m=panel(p,soft,x,.012,z,w,d,0,true)
  m.material.color.set('#34192b');m.material.opacity=.7
  return m
}
let seed=1701
export function rand(){seed=seed*16807%2147483647;return seed/2147483647}
