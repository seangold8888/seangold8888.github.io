import * as T from 'three'
import {scene,soft,texture,pi} from './shapes.js'
export const camera=new T.PerspectiveCamera(53,1,.035,155)
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
document.body.prepend(renderer.domElement)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
renderer.shadowMap.autoUpdate=false
function resize(){
  camera.aspect=innerWidth/innerHeight
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5,Math.sqrt(2073600/innerWidth/innerHeight)))
  renderer.setSize(innerWidth,innerHeight)
}
resize();addEventListener('resize',resize)
const sun=new T.DirectionalLight(0xffd198,2.25)
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
Object.assign(sun.shadow.camera,{left:-16,right:16,top:16,bottom:-16,near:1,far:77})
sun.shadow.normalBias=.018;sun.shadow.bias=-.00022
const skyLight=new T.HemisphereLight(0xffefeb,0xffc5ae,1.97)
const bounce=new T.DirectionalLight(0xffeacf,1.17);bounce.position.set(4,6,5)
scene.add(sun,sun.target,skyLight,bounce)
scene.fog=new T.FogExp2(0xffbc8e,.041)
const sky=new T.Mesh(new T.SphereGeometry(122,40,24),new T.ShaderMaterial({
  uniforms:{night:{value:0}},side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 v;
    void main(){ v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader:`varying vec3 v; uniform float night;
  void main(){
    vec3 d=normalize(v);
    float y=max(d.y,0.);
    vec3 c=mix(vec3(1.,.74,.37),vec3(1.,.37,.29),smoothstep(.03,.32,y));
    c=mix(c,vec3(.18,.25,.62),smoothstep(.26,.72,y));
    vec3 n=mix(vec3(.86,.31,.32),vec3(.068,.061,.26),smoothstep(.0,.43,y));
    float r=distance(d,normalize(vec3(.035,.145-night*.24,-1.)));
    c=mix(c,n,night)+vec3(1.,.74,.25)*(.65*exp(-r*6.)+1.7*(1.-smoothstep(.055,.058,r)));
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  }`
}))
scene.add(sky)
let lastZ=1e6
const day=new T.Color('#ffbd8c'),night=new T.Color('#9778ae'),light=new T.Color('#ffefeb'),blue=new T.Color('#aebcff')
export function render(dusk){
  camera.updateProjectionMatrix()
  sky.position.copy(camera.position);sky.material.uniforms.night.value=dusk
  scene.fog.color.lerpColors(day,night,dusk)
  sun.intensity=2.25-1.96*dusk
  skyLight.color.lerpColors(light,blue,dusk);skyLight.intensity=1.97-dusk*.51
  bounce.intensity=1.17-dusk*.6
  if(Math.abs(camera.position.z-lastZ)>5){
    lastZ=camera.position.z
    sun.position.set(-7,13,lastZ-33);sun.target.position.set(0,0,lastZ-6)
    renderer.shadowMap.needsUpdate=true
  }
  renderer.render(scene,camera)
}
export const canvas=renderer.domElement
// A single dynamic point cloud carries drifting pollen, dust and scent motes.
const coords=new Float32Array(640*3), colors=new Float32Array(coords.length)
const geometry=new T.BufferGeometry()
geometry.setAttribute('position',new T.BufferAttribute(coords,3))
geometry.setAttribute('color',new T.BufferAttribute(colors,3))
const points=new T.Points(geometry,new T.PointsMaterial({map:soft,size:.098,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
points.frustumCulled=false;scene.add(points)
let next=0
function dot(x,y,z,col,f){
  coords[next]=x;coords[next+1]=y;coords[next+2]=z
  colors[next++]=col.r*f;colors[next++]=col.g*f;colors[next++]=col.b*f
}
const pollen=new T.Color('#ffda69'),orange='#ff6811',aqua='#229bff',gold='#ffcb18'
export const sources=[[-2.25,.61,-10.22,orange],[2.25,.48,-21.67,aqua],[-2.51,2.29,-32.67,orange],[2,3.11,-45.38,aqua],[0,.82,-56.9,gold],[3.31,1.11,1,orange],[-3.45,.67,-25,'#b23dff'],[-1.88,.19,3,orange]]
const ribbons=sources.map(([x,y,z,c],id)=>{
  const color=new T.Color(c),strips=[]
  for(let j=0;j<2;j++){
    const g=new T.PlaneGeometry(1,1,1,84)
    const m=new T.Mesh(g,new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,depthWrite:false,blending:j?T.AdditiveBlending:T.NormalBlending}))
    m.frustumCulled=false;scene.add(m);strips.push(m)
  }
  const orb=new T.Mesh(new T.OctahedronGeometry(.146),new T.MeshBasicMaterial({color}))
  const halo=new T.Sprite(new T.SpriteMaterial({map:soft,color,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
  orb.add(halo);halo.scale.setScalar(1.22)
  scene.add(orb)
  return {x,y,z,id,color,orb,strips}
})
const paw=texture(64,64,c=>{
  c.fillStyle='#462337'
  for(const [x,y,r] of [[32,42,15],[11,29,7],[25,17,7],[41,17,7],[54,29,7]]){
    c.beginPath();c.arc(x,y,r,0,pi*2);c.fill()
  }
})
const marks=Array.from({length:18},()=>{
  const m=new T.Mesh(new T.PlaneGeometry(.133,.144),new T.MeshBasicMaterial({map:paw,transparent:true,depthWrite:false}))
  scene.add(m);m.visible=false;return m
})
let foot=0
export function step(t,x,y,z,angle){
  const m=marks[foot++%marks.length],s=foot%2?.112:-.112
  m.position.set(x+s*Math.cos(angle),y+.016,z-s*Math.sin(angle))
  m.rotation.set(-pi/2,angle+pi,0,'YXZ')
  m.visible=true;m.userData.t=t
}
let fade=0
export function fx(t,dt,sniff,found,count,title){
  next=0
  fade+=(Number(sniff)-fade)*(1-Math.exp(-dt*9))
  // Desaturate the environment materials, preserving emitted scent colors.
  desaturation.value=fade*.93
  for(let j=0;j<285;j++)dot(3.6*Math.sin(j*13.78+t*.16),.12+3*(.5+.5*Math.cos(j*9.89+t*.31)),6-j*.22,pollen,1+Math.sin(j+t*2))
  for(const m of marks)if(m.visible){
    const u=t-m.userData.t
    m.material.opacity=.51*(1-u/3)
    if(u>3)m.visible=false
    if(u<.49)for(let j=0;j<6;j++)dot(m.position.x+Math.cos(j)*u*.32,m.position.y+u*(.12+.1*j),m.position.z+Math.sin(j)*u*.42,pollen,.57-u)
  }
  for(const {x,y,z,id,color,orb,strips} of ribbons){
    const age=t-found[id],taken=Number.isFinite(age)
    orb.visible=id<4&&(!taken||age<.76)
    const u=taken?Math.min(1,age*2):0
    orb.position.set(x,y+.082*Math.sin(t*3+id)+(taken?u*.79:0),z)
    orb.rotation.y=t*2
    if(taken&&age<1.25)for(let j=0;j<30;j++){
      const r=(.35+.1*(j%5))*Math.sqrt(age)
      dot(x+r*Math.sin(j*2.4),y+age*(1.8-j%4*.23)-age*age*.67,z+r*Math.cos(j*2.4),color,3.5-2.8*age)
    }
    orb.scale.setScalar(taken?Math.max(.001,(1+2.7*(u-1)**3+1.7*(u-1)**2)*2.3*(1-age/.76)+1-u):1)
    const preview=title&&(id===5||id===7)
    const alpha=preview?.8:taken?0:id===4?(count===4?.57+.43*fade:fade*.105):fade
    strips.forEach((mesh,j)=>{
      mesh.visible=alpha>.012
      if(!mesh.visible)return
      mesh.material.opacity=(j?.54:.93)*alpha
      const pos=mesh.geometry.attributes.position
      for(let k=0;k<=84;k++){
        const v=k/84,phase=v*13-t*2+j*2.15
        const X=preview?x*(1-v)+Math.sign(x)*1.62*v+Math.sin(phase)*.19:x*(1-v*.86)+Math.sin(phase)*(.12+v*.51)
        const Y=y*(1-v)+v*(preview?.87:.31)+Math.sin(phase*1.62)*.138
        const Z=preview?z+(4.36-z)*v:z+v*(id===4?14:10)
        const w=(j?.123:.039)*(1-v**3)*(preview?.28:1)
        pos.setXYZ(k*2,X,Y+w,Z);pos.setXYZ(k*2+1,X,Y-w,Z)
        if(!j&&k%3===0)dot(X+Math.cos(k+t)*.126,Y+.22*Math.sin(t+k),Z,preview?pollen:color,alpha*2.6)
      }
      pos.needsUpdate=true
    })
  }
  geometry.setDrawRange(0,next/3)
  for(const a of Object.values(geometry.attributes))a.needsUpdate=true
}
const desaturation={value:0}
export function enableSniff(){
  const materials=new Set()
  scene.traverse(o=>{if(o.material)materials.add(o.material)})
  for(const {orb,strips} of ribbons){
    materials.delete(orb.material);materials.delete(orb.children[0].material)
    strips.forEach(m=>materials.delete(m.material))
  }
  materials.delete(points.material)
  for(const mat of materials)mat.onBeforeCompile=shader=>{
    shader.uniforms.scent=desaturation
    shader.fragmentShader='uniform float scent;\n'+shader.fragmentShader.replace(/}\s*$/, `
      vec3 gray=vec3(dot(gl_FragColor.rgb,vec3(.299,.587,.114)));
      gl_FragColor.rgb=mix(gl_FragColor.rgb,gray*vec3(.55,.61,.73),scent);
    }`)
  }
}
