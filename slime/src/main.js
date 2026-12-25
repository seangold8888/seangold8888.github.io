import * as THREE from '../vendor/three.module.min.js';
import {createJelly,clamp} from './physics.js?v=workshop-18';
import {jellyTopology} from './geometry.js?v=6';
import {jellyMaterial,FLAVORS as flavors} from './material.js?v=workshop-18';
import {jellyStage} from './stage.js?v=workshop-18';
import {jellyInput} from './input.js?v=feel-1';
import {jellyAudio} from './audio.js?v=feel-1';
import {createFriend,FEELS,ORNAMENTS,ACCESSORY_COLORS} from './friend.js?v=playroom-9';
import {jellyToys} from './toys.js?v=vq-3';
import {jellyCaustics} from './caustics.js?v=visual-2';
import {visualQuality} from '../../assets/effects/quality.js?v=visual-1';
import {jellyMixins} from './mixins.js?v=workshop-18';
import {jellyBuddies,separate} from './buddies.js?v=feel-1';
import {jellyFood,FOODS} from './food.js?v=feel-1';
import {cook,createDex,createRoom,sizeFor,twinName,cleanName,FEED_FULL,BABY_FED,ROOM_MAX,ROOM_MAX_LOW,SECRETS} from './workshop.js?v=vq-3';
import {workshopUI,shut,art} from './workshop-ui.js?v=vq-3';
const $=id=>document.getElementById(id),canvas=$('jelly'),coarse=matchMedia('(pointer:coarse)').matches;
const reduced=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
let friendStorage;try{friendStorage=localStorage;}catch{}
const friend=createFriend(friendStorage);let petMode=false,rippleIndex=0;
// Workshop state: slot 0 of the room is the full-detail friend; the others are lighter room-mates.
const dex=createDex(friendStorage),room=createRoom(friendStorage,{flavor:friend.data.flavor,name:friend.data.name});
let shop=null,holdOn=false,paintNow=null,fed=room.active.fed,sizeNow=sizeFor(fed),splitAt=0,foodOpen=false;
const josa=(w,a,b)=>{const c=String(w).charCodeAt(String(w).length-1)-0xac00;return w+(c>=0&&c<11172&&c%28?a:b);};
const quality=visualQuality({forcedLow:new URLSearchParams(location.search).get('quality')==='low'});
let renderer;
try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});}catch(error){$('fallback').hidden=false;throw error;}
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.NeutralToneMapping;renderer.toneMappingExposure=1;renderer.transmissionResolutionScale=.75;
const scene=new THREE.Scene();scene.background=new THREE.Color('#eeefeb');
const camera=new THREE.PerspectiveCamera(30,1,.1,150),viewTarget=new THREE.Vector3(),baseCamera=new THREE.Vector3();
const solver=createJelly(jellyTopology(coarse)),audio=jellyAudio(),stage=jellyStage(renderer,scene,camera);
const group=new THREE.Group();scene.add(group);
const geometry=new THREE.BufferGeometry();geometry.setIndex(new THREE.BufferAttribute(solver.indices,1));
geometry.setAttribute('position',new THREE.BufferAttribute(solver.position,3).setUsage(THREE.DynamicDrawUsage));geometry.setAttribute('jellyRest',new THREE.BufferAttribute(solver.unit,3));
geometry.computeVertexNormals();geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,1,0),6);
const{material,expression}=jellyMaterial(),mesh=new THREE.Mesh(geometry,material);mesh.frustumCulled=false;group.add(mesh);
const caustics=jellyCaustics(renderer,mesh,coarse);
const mainMixins=jellyMixins(group,solver,7),mixCenter=new THREE.Vector3();
let topVertex=0;for(let i=1;i<solver.unit.length/3;i++)if(solver.unit[i*3+1]>solver.unit[topVertex*3+1])topVertex=i;
const ornament=new THREE.Group(),ornamentCenter=new THREE.Vector3();group.add(ornament);
const bowMaterial=new THREE.MeshStandardMaterial({color:'#f582b1',roughness:.3});
const bow=new THREE.Group();for(const side of [-1,1]){const wing=new THREE.Mesh(new THREE.SphereGeometry(.14,12,8),bowMaterial);wing.scale.set(1,.64,.38);wing.position.x=side*.12;wing.rotation.z=side*.22;bow.add(wing);}
bow.add(new THREE.Mesh(new THREE.SphereGeometry(.055,10,8),new THREE.MeshStandardMaterial({color:'#ffcfdf'})));ornament.add(bow);
const hat=new THREE.Group();const cone=new THREE.Mesh(new THREE.ConeGeometry(.24,.46,20),new THREE.MeshStandardMaterial({color:'#8278ed',roughness:.3}));cone.position.y=.23;hat.add(cone);
const hatStar=new THREE.Mesh(new THREE.OctahedronGeometry(.065),new THREE.MeshStandardMaterial({color:'#ffe493',metalness:.15,roughness:.3}));hatStar.position.y=.49;hat.add(hatStar);ornament.add(hat);
const flower=new THREE.Group(),petalMat=new THREE.MeshStandardMaterial({color:'#fff0ad',roughness:.32}),petalGeo=new THREE.SphereGeometry(.09,12,8);
for(let i=0;i<6;i++){const a=i*Math.PI/3,p=new THREE.Mesh(petalGeo,petalMat);p.position.set(Math.cos(a)*.13,Math.sin(a)*.13+.14,.025);p.scale.set(1,.8,.38);flower.add(p);}
const pollen=new THREE.Mesh(new THREE.SphereGeometry(.067,12,8),new THREE.MeshStandardMaterial({color:'#f6b364',roughness:.4}));pollen.position.set(0,.14,.065);flower.add(pollen);flower.rotation.z=-.2;ornament.add(flower);
const cat=new THREE.Group(),earMat=new THREE.MeshStandardMaterial({color:'#cbc4ed',roughness:.38}),innerMat=new THREE.MeshStandardMaterial({color:'#ffd4de',roughness:.45});
for(const side of [-1,1]){const ear=new THREE.Mesh(new THREE.ConeGeometry(.15,.30,3),earMat);ear.scale.z=.42;ear.position.set(side*.29,.12,0);ear.rotation.z=side*-.18;cat.add(ear);
 const inner=new THREE.Mesh(new THREE.ConeGeometry(.08,.19,3),innerMat);inner.scale.z=.24;inner.position.copy(ear.position);inner.position.z=.055;inner.rotation.copy(ear.rotation);cat.add(inner);}ornament.add(cat);
const crown=new THREE.Group(),goldMat=new THREE.MeshStandardMaterial({color:'#ebbf60',metalness:.55,roughness:.26}),gemMat=new THREE.MeshStandardMaterial({color:'#ed91ba',metalness:.15,roughness:.15});
const band=new THREE.Mesh(new THREE.TorusGeometry(.22,.035,8,28),goldMat);band.rotation.x=Math.PI/2;band.position.y=.035;crown.add(band);
for(let i=0;i<5;i++){const a=i*Math.PI*2/5,tooth=new THREE.Mesh(new THREE.ConeGeometry(.065,.18,4),goldMat);tooth.position.set(Math.sin(a)*.20,.12,Math.cos(a)*.20);crown.add(tooth);const gem=new THREE.Mesh(new THREE.SphereGeometry(.027,8,6),gemMat);gem.position.set(Math.sin(a)*.225,.08,Math.cos(a)*.225);crown.add(gem);}ornament.add(crown);
const decorations={ribbon:bow,hat,flower,cat,crown},tintable=[bowMaterial,cone.material,petalMat,earMat,gemMat],originalTints=tintable.map(m=>m.color.clone());
function paintFriend(){
 $('room-title').textContent=friend.data.name+'의 놀이방';$('friend-name').value=friend.data.name;document.querySelector('.eyebrow').textContent=(room.active.name||friend.data.name)+' · 나의 젤리 친구';
 const next=ORNAMENTS.find(x=>x.need>friend.data.affection);$('friend-progress').textContent='함께 논 마음 '+friend.data.affection+' · '+(next?'마음 '+next.need+'개면 '+next.name+' 선물!':'선물을 모두 받았어요!');
 for(const [id,obj] of Object.entries(decorations))obj.visible=friend.data.ornament===id;
 const color=ACCESSORY_COLORS[friend.data.accessoryColor].color;tintable.forEach((m,i)=>color?m.color.set(color):m.color.copy(originalTints[i]));
 for(const [i,b] of [...$('accessory-colors').children].entries())b.setAttribute('aria-pressed',String(friend.data.accessoryColor===i));
 for(const b of $('ornaments').children){const item=ORNAMENTS.find(x=>x.id===b.dataset.ornament);b.disabled=friend.data.affection<item.need;b.setAttribute('aria-pressed',String(friend.data.ornament===item.id));b.textContent=item.name+(b.disabled?' · 마음 '+item.need:'');}
}
ORNAMENTS.forEach(item=>{const b=document.createElement('button');b.type='button';b.dataset.ornament=item.id;b.addEventListener('click',()=>{if(friend.dress(item.id)){paintFriend();shut($('playroom'));touch();if(!reduced())solver.jump(4.2);happyUntil=moodClock()+1.4;audio.play('dress');
  mood(item.id==='none'?'장식을 벗었어요. 그대로도 귀여워요!':'잘 어울려! '+friend.data.name+'의 '+josa(item.name,'이에요.','예요.'));}});$('ornaments').append(b);art(b,'orn-'+item.id);});
ACCESSORY_COLORS.forEach((item,i)=>{const b=document.createElement('button');b.type='button';b.className='accessory-color';b.setAttribute('aria-label','장식 '+item.name);b.dataset.color=i;
 const swatch=document.createElement('span');swatch.style.background=item.color||'linear-gradient(135deg,#f8cb7e,#bba6ed)';swatch.setAttribute('aria-hidden','true');b.append(swatch,document.createTextNode(item.name));
 b.addEventListener('click',()=>{friend.tint(i);paintFriend();});$('accessory-colors').append(b);});
paintFriend();
function applyVisualQuality(){
 renderer.transmissionResolutionScale=quality.low?.5:.75;
 material.dispersion=quality.low?0:.35;
 caustics.setLowQuality(quality.low);
 const button=$('quality');button.textContent=quality.low?'가벼운 화면 ✓':'가볍게 보기';button.setAttribute('aria-pressed',String(quality.low));
}
applyVisualQuality();
let opticsEnabled=new URLSearchParams(location.search).get('optics')!=='basic';
function setOptics(value){opticsEnabled=!!value;expression.optics.value=Number(opticsEnabled);caustics.setEnabled(opticsEnabled);stage.setCaustics(caustics,opticsEnabled);}
setOptics(opticsEnabled);
const bubbles=[],bubbleGeometry=new THREE.SphereGeometry(1,10,6),bubbleMaterial=new THREE.MeshPhysicalMaterial({color:'#ffffff',roughness:.05,transparent:true,opacity:.22,depthWrite:false});
for(let i=0;i<12;i++){const b=new THREE.Mesh(bubbleGeometry,bubbleMaterial);b.scale.setScalar(.018+i%3*.007);b.userData={phase:i/12,angle:i*2.4};group.add(b);bubbles.push(b);}
let flavorIndex=0,count=0,time=0,qaMoodOffset=0,happyUntil=0,surpriseUntil=0,squeezeUntil=0,blinkUntil=0,sleeping=false,contextLost=false;
// Expressions use elapsed real seconds; a slow GPU must not prolong a wink.
const moodClock=()=>performance.now()/1000+qaMoodOffset;
let lastTouch=moodClock(),blinkAt=lastTouch+3,autoAt=lastTouch+6,zAt=lastTouch+20;
const targetColor=new THREE.Color(flavors[0].color),targetDeep=new THREE.Color(flavors[0].deep),targetGlow=new THREE.Color(flavors[0].glow);
const mood=text=>{const e=$('mood');if(e.textContent===text)return;e.textContent=text;if(!reduced())e.animate([{transform:'scale(.94)'},{transform:'scale(1)'}],{duration:180,easing:'cubic-bezier(.2,.9,.3,1.6)'});};
function paintSound(){$('sound').textContent=audio.enabled?'♫ 소리 켜짐':'♪ 소리 꺼짐';$('sound').setAttribute('aria-pressed',String(audio.enabled));$('sound').setAttribute('aria-label',audio.enabled?'소리 켜짐':'소리 꺼짐');}
// 소리 단추 그림은 켬·끔 두 장을 다 받은 뒤에만(못 받으면 글자 그대로).
{const urls=['snd-on','snd-off'].map(n=>new URL('../art/'+n+'.webp?v=1',import.meta.url).href);let left=2;
 urls.forEach((u,i)=>{const img=new Image();img.onload=()=>{$('sound').style.setProperty(i?'--off':'--on','url("'+u+'")');if(!--left)$('sound').classList.add('has-art');};img.src=u;});}
art($('count-chip'),'fx-heart');
paintSound();$('sound').addEventListener('click',()=>{audio.toggle();paintSound();touch();});
// 손을 떼는 순간·클릭은 브라우저가 소리를 허락하는 입력이라 여기서도 깨운다(터치 기기에서 첫 콕부터 소리가 나게).
// 소리 장치 준비(AudioContext 만들기, PC 에서 0.1초쯤)는 손이 닿는 순간에 해 둔다: 단추가 첫 터치일 때 창 여는 일과 한 프레임에 몰리지 않게.
addEventListener('pointerdown',()=>audio.unlock(),{capture:true,passive:true});
for(const name of ['pointerup','touchend','click','keydown'])addEventListener(name,()=>audio.unlock(true),{capture:true,passive:true});
// 큰 단추 5개와 장난감 HUD 단추: 누르는 순간 '톡'. 소리가 아직 안 깨어난 첫 입력이면 클릭 때 낸다.
let tapAt=0;const tapTarget=e=>e.target.closest?.('.friend-actions button,#toy-hud button');
addEventListener('pointerdown',e=>{if(tapTarget(e)&&audio.state().context==='running'){tapAt=performance.now();audio.play('tap');}},{capture:true,passive:true});
addEventListener('click',e=>{if(tapTarget(e)&&performance.now()-tapAt>600)audio.play('tap');},{capture:true});
function bump(){count++;$('count').textContent=count;$('count').classList.remove('bump');void $('count').offsetWidth;$('count').classList.add('bump');if(count>=3)$('hints').classList.add('dim');
 const unlocked=friend.reward(moodClock());if(unlocked.length)gift(unlocked[unlocked.length-1]);paintFriend();}
// 선물: 받는 순간 바로 씌워 주고(저장은 기존 dress 그대로), 큰 글·팡파르는 앞선 축하가 끝난 뒤 차례로.
function gift(item){friend.dress(item.id);
 party(2100,()=>{audio.play('gift');cheer(item.name+' 선물!',{ms:1650,wait:450});if(!reduced())solver.jump(4.2);happyUntil=moodClock()+1.8;const p=screen();
  sparkle(p.x,p.y-20,{glyphs:['✦','♥','★'],colors:['#ffd23f','#ea70a0','#f582b1'],n:16,spread:170,big:true});
  setTimeout(()=>mood(item.name+' 선물을 받았어요! 놀이 · 꾸미기에서 바꿀 수 있어요.'),0);});}
function touch(){shop?.finish();const now=moodClock();if(sleeping){solver.jump(3.6);surpriseUntil=now+.8;audio.play('wake');}lastTouch=now;autoAt=now+6+Math.random()*2;sleeping=false;audio.unlock();audio.wake();}
// 조각 그림: 다 받은 것만 쓰고, 못 받으면 글자 조각 그대로. ✦ 는 모양만 빌려(mask) 그때그때의 색으로 칠한다.
const fxArt={};for(const [glyph,name] of [['✦','fx-glint'],['♥','fx-heart'],['★','fx-star'],...FOODS.map(f=>[f.icon,'food-'+f.id])]){const img=new Image();img.onload=()=>{fxArt[glyph]=img.src;};img.src=new URL('../art/'+name+'.webp?v=1',import.meta.url).href;}
function piece(e,glyph){if(!fxArt[glyph]){e.textContent=glyph;return;}e.classList.add('fx');if(glyph==='✦')e.classList.add('glint');e.style.setProperty('--art','url("'+fxArt[glyph]+'")');}
// 절정(뿅·새 슬라임·별 5개)의 둘째 층: 그 자리에서 한 번 퍼지는 고리.
function ring(x,y,color){if(reduced())return;const e=document.createElement('span');e.className='ring';e.style.cssText='--x:'+x+'px;--y:'+y+'px;--color:'+color;$('particles').append(e);e.addEventListener('animationend',()=>e.remove(),{once:true});}
// 만들기: 그릇 자리에서 새 슬라임이 떨어지는 자리 위로 색 방울 하나가 포물선으로 0.3초. 창보다 위에 보이게 popover 로 띄운다(안 되는 기기는 창 뒤로).
function fly(from,to,look){const e=document.createElement('span');e.className='fly';e.style.cssText='--c:'+look.color+';--deep:'+look.deep;document.body.append(e);try{e.popover='manual';e.showPopover();}catch{}
 const x0=from.left+from.width/2,y0=from.top+from.height*.4,h=Math.min(150,y0*.6),steps=[0,1,2,3,4,5,6,7,8].map(i=>{const t=i/8;return{transform:'translate('+(x0+(to.x-x0)*t)+'px,'+(y0+(to.y-y0)*t-h*4*t*(1-t))+'px) scale('+(t<.2?.6+t*2.5:1.1)+')',opacity:t<1?1:0};});
 const a=e.animate(steps,{duration:300,easing:'linear'}),end=()=>e.remove();a.onfinish=end;a.oncancel=end;setTimeout(end,600);}
function flash(){if(reduced())return;const e=document.createElement('span');e.className='flash';$('particles').append(e);e.addEventListener('animationend',()=>e.remove(),{once:true});}
function particles(x,y,kind='heart'){
 if(reduced())return;
 for(let i=0;i<(kind==='sleep'?1:4);i++){const e=document.createElement('span');e.className=kind==='sleep'?'sleep-z':'heart';
 e.style.cssText='--x:'+x+'px;--y:'+y+'px;--s:'+(kind==='sleep'?24:16+Math.random()*9)+'px;--color:'+(kind==='sleep'?'#8796a1':i%2?flavors[flavorIndex].deep:'#ea70a0')+';--dx:'+((Math.random()-.5)*95)+'px;--r:'+((Math.random()-.5)*40)+'deg';if(kind==='sleep')e.textContent='z';else piece(e,i%2?'✦':'♥');
 $('particles').append(e);e.addEventListener('animationend',()=>e.remove(),{once:true});}
}
function sparkle(x,y,{glyphs=['✦','♥'],colors=['#ffd23f','#ea70a0'],n=10,spread=120,rise=40,big=false,layers=big}={}){
 if(reduced())return;n=Math.min(24,n);
 for(let i=0;i<n;i++){const e=document.createElement('span'),a=i/n*Math.PI*2+Math.random()*.4,r=spread*(.55+Math.random()*.45);e.className='spark';
  e.style.cssText='--x:'+x+'px;--y:'+y+'px;--s:'+(layers?(i%4?16+Math.random()*10:40+Math.random()*12):14+Math.random()*12)+'px;--color:'+colors[i%colors.length]+';--dx:'+(Math.cos(a)*r)+'px;--dy:'+(Math.sin(a)*r*.75-rise)+'px;--r:'+((Math.random()-.5)*90)+'deg'+(big?';animation-duration:1.4s':'');piece(e,glyphs[i%glyphs.length]);
  $('particles').append(e);e.addEventListener('animationend',()=>e.remove(),{once:true});}
}
// 완성 순간의 큰 글(별 5개·선물·새 슬라임). 누를 수 없고 단추를 가리지 않는 자리에 뜬다.
let cheerTimer=0,partyUntil=0,birth=null;const partyTimers=new Set(),copy=document.querySelector('.copy');
// wait: 뛰어오른 머리가 큰 글에 가리지 않게, 내려앉을 때까지 글만 늦춘다(움직임 줄이기는 안 뛰니 바로).
function cheer(title,{sub='',gold=false,ms=1800,wait=0}={}){const el=$('cheer');if(reduced())wait=0;clearTimeout(cheerTimer);el.children[0].textContent=title;el.children[1].textContent=sub;el.style.setProperty('--ms',ms+'ms');el.style.setProperty('--wait',wait+'ms');
 el.className=gold?'gold':'';void el.offsetWidth;el.classList.add('show');copy.classList.add('dim');cheerTimer=setTimeout(()=>{el.classList.remove('show');copy.classList.remove('dim');},ms+wait);}
// 축하가 겹치면 앞의 것이 끝난 뒤로 미룬다. 타이머는 처음으로·장난감 바꾸기·화면 숨김 때 clearParty 로 정리한다.
function party(ms,run){const now=performance.now(),wait=Math.max(0,partyUntil-now);partyUntil=now+wait+ms;if(!wait){run();return;}const t=setTimeout(()=>{partyTimers.delete(t);run();},wait);partyTimers.add(t);}
function clearParty(){for(const t of partyTimers)clearTimeout(t);partyTimers.clear();partyUntil=0;birth=null;clearTimeout(cheerTimer);$('cheer').classList.remove('show');copy.classList.remove('dim');}
function screen(){scene.updateMatrixWorld(true);const p=new THREE.Vector3(0,.93*sizeNow,.65*sizeNow).applyMatrix4(group.matrixWorld).project(camera);return{x:(p.x*.5+.5)*innerWidth,y:(-.5*p.y+.5)*innerHeight};}
function ripple(vertex,power=1){if(reduced())return;const n=vertex*3,v=expression.ripples.value[rippleIndex];v.set(solver.unit[n],solver.unit[n+1],solver.unit[n+2],time);expression.ripplePower.value.setComponent(rippleIndex,power);rippleIndex=(rippleIndex+1)%4;}
function setFeel(i){const f=FEELS[i];solver.feel(f.spring,f.damping);audio.feel(f.pitch);}
function paintOf(entry){
 if(entry.kind==='classic'){const f=flavors[entry.flavor];return{key:'classic-'+f.id,color:f.color,deep:f.deep,glow:f.glow,rainbow:entry.flavor===5,mix:{},base:entry.flavor,feel:FEELS[entry.flavor],glitterColor:'#fff6d8'};}
 const look=cook(entry.drops,entry.mix);return{...look,feel:FEELS[look.base]};
}
// Show room slot 0 on the full-detail jelly: gel colors, feel, glitter, mix-ins and size.
function applyActive(instant=false){
 const entry=room.active,p=paintOf(entry);paintNow=p;flavorIndex=p.base;setFeel(flavorIndex);
 targetColor.set(p.color);targetDeep.set(p.deep);targetGlow.set(p.glow);
 expression.glitter.value=p.mix.glitter?1:0;expression.glitterColor.value.set(p.glitterColor||'#fff6d8');mainMixins.setLook(p);
 document.documentElement.style.setProperty('--accent',p.rainbow?'#8a6ce0':p.deep);document.documentElement.style.setProperty('--tint',p.color);
 [...$('palette').children].forEach((b,j)=>b.setAttribute('aria-pressed',String(entry.kind==='classic'&&entry.flavor===j)));
 fed=entry.fed;
 if(instant){material.color.copy(targetColor);material.attenuationColor.copy(targetDeep);expression.glow.value.copy(targetGlow);expression.rainbow.value=Number(flavorIndex===5);sizeNow=sizeFor(fed);solver.setSize(sizeNow);}
 paintFriend();paintFood();
}
function flavor(i){
 if(i<0||i>=flavors.length)return;touch();const entry=room.active;if(entry.kind==='classic'&&entry.flavor===i){solver.body.vx+=(Math.random()-.5)*2;return;}
 room.slimes[0]={kind:'classic',flavor:i,name:entry.name,fed:entry.fed};room.save();friend.flavor(i);applyActive();
 happyUntil=moodClock()+1.3;solver.jump(3.8);audio.play('flavor');const p=screen();particles(p.x,p.y);mood(FEELS[i].label+'! 색마다 촉감과 목소리가 달라요.');
}
flavors.forEach((f,i)=>{const b=document.createElement('button');b.type='button';b.className='flavor';b.setAttribute('aria-label',f.name+' 색 선택');b.setAttribute('aria-pressed',String(i===0));
 b.innerHTML='<span class="swatch '+(f.id==='aurora'?'aurora':'')+'" style="--c:'+f.color+';--deep:'+f.deep+'" aria-hidden="true"></span><span>'+f.name+'</span>';b.addEventListener('click',()=>flavor(i));$('palette').append(b);});
applyActive(true);
const toys=jellyToys(scene,camera,solver,(kind,hits,note)=>{
 if(kind==='round'){paintToys();audio.play('wake');if(performance.now()>partyUntil)mood(hits+'판! 별 다섯 개가 다시 나타났어요.');return;}   // 선물 알림 글은 덮지 않는다
 // 별 다섯 개째: 선물 알림보다 먼저 축하하도록 bump() 앞에서 줄을 선다.
 const done=kind==='star'&&hits===5;
 if(done)party(1950,()=>{audio.play('stars');cheer('별 5개 다 찾았다!',{ms:1400,wait:550});if(!reduced())solver.jump(6.5);const p=screen();ring(p.x,p.y,'#ffb42a');sparkle(p.x,p.y-30,{glyphs:['★','✦'],colors:['#ffd23f','#ffb42a','#ea70a0'],n:20,spread:210,rise:60,big:true});});
 bump();happyUntil=moodClock()+(done?2.2:1.3);audio.play(kind,kind==='star'?hits:note??1);const p=screen();particles(p.x,p.y);paintToys();
 mood(kind==='star'?(hits===5?'별 다섯 개를 모두 찾았어요! '+(reduced()?'다시 눌러 한 번 더 해 봐요.':'곧 새 별이 나타나요.'):'반짝! 별 '+hits+'개를 찾았어요.'):kind==='note'?'딩동! 색깔 벨로 나만의 노래를 만들어요.':kind==='bubble'?'퐁! 비눗방울이 터졌어요.':kind==='ball'?'데굴데굴! 말랑이랑 공을 주고받아요.':'통통! 트램펄린 위에서 높이 뛰어요.');});
function jump(){touch();if(solver.jump()){happyUntil=moodClock()+1;bump();mood('통통! 두 번 콕 누르면 높이 뛰어요.');}}
$('jump').addEventListener('click',jump);
const input=jellyInput({canvas,solver,mesh,group,scene,camera,touch,bump,particles,jump,mood,happy:s=>{happyUntil=moodClock()+s;},audio,time:moodClock,petMode:()=>petMode,toyTap:(x,y)=>toys.tap(x,y)||buddyTap(x,y),ripple});
function syncGeometry(){group.position.set(solver.body.x,solver.body.y,solver.body.z);geometry.attributes.position.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingBox();group.updateMatrixWorld(true);}
function reset(){clearParty();input.cancel();food.clear();splitAt=0;solver.reset();buddies.list.forEach((b,i)=>{b.solver.reset();b.solver.setSize(b.size);Object.assign(b.solver.body,spawnSpot(i));});petMode=false;paintPetMode();toys.choose('none');paintToys();sleeping=false;group.rotation.set(0,0,0);syncGeometry();caustics.invalidate();count=0;$('count').textContent='0';$('hints').classList.remove('dim');stage.reset();$('particles').textContent='';happyUntil=surpriseUntil=squeezeUntil=0;expression.eye.value.set(1,0,0,0);expression.squeeze.value=0;expression.ripples.value.forEach(v=>v.w=-10);touch();mood('오늘 놀이를 새로 시작해요! 이름과 선물은 그대로 기억해요.');}
$('reset').addEventListener('click',reset);
function paintPetMode(){$('pet-button').setAttribute('aria-pressed',String(petMode));$('pet-button').innerHTML=petMode?'쓰다듬기 ✓<span class="wide"> · 잡기로</span>':'<span class="wide">살살 </span>쓰다듬기';}
$('pet-button').addEventListener('click',()=>{input.cancel();petMode=!petMode;paintPetMode();touch();mood(petMode?'손가락으로 몸을 살살 문질러 주세요.':'이제 잡아 늘리고 던질 수 있어요.');});
// 넓은 화면에서 창이 오른쪽에 떠 있는 동안 3D 화면만 옆으로 민다(카메라·물리는 그대로). 뜰 때 0.25초, 닫힐 때는 창과 같이 0.15초. 누르기 좌표도 같은 투영을 쓰니 미는 도중에도 보이는 자리가 맞는다.
const dialogs=[$('playroom'),$('workshop')];let viewX=0,viewFrom=0,viewGoal=0,viewAt=0,viewUp=false;
function setView(x){viewX=x;if(x)camera.setViewOffset(innerWidth,innerHeight,x,0,innerWidth,innerHeight);else camera.clearViewOffset();}
// 슬라임들의 가운데가 창 왼쪽 빈 자리의 가운데(1180 에서 왼쪽 3분의 1쯤)로 오는 값. 지금 놀던 슬라임이 먼저 다 보이게 하고, 한계는 화면의 22%.
function viewShift(){const w=innerWidth,free=w-504,main=screen().x+viewX,xs=[main,...buddies.list.map((_,i)=>buddyScreen(i).x+viewX)];
 return Math.round(clamp(clamp((Math.min(...xs)+Math.max(...xs))/2-free/2,main-free+w*.12,main-w*.12),-w*.22,w*.22));}
function slideView(now){const up=innerWidth>=900&&dialogs.some(d=>d.open&&!d.classList.contains('closing'));
 if(up!==viewUp||(up&&viewX===viewGoal&&screen().x>innerWidth-504)){viewUp=up;viewFrom=viewX;viewGoal=up?viewShift():0;viewAt=now;}
 if(viewX===viewGoal)return;const k=reduced()?1:clamp((now-viewAt)/(viewUp?250:150),0,1);setView(k<1?viewFrom+(viewGoal-viewFrom)*(1-(1-k)**3):viewGoal);}
$('play-menu').addEventListener('click',()=>{input.cancel();paintFriend();$('playroom').showModal();});$('room-close').addEventListener('click',()=>shut($('playroom')));
for(const b of document.querySelectorAll('[data-toy]'))art(b,'toy-'+b.dataset.toy);
$('name-form').addEventListener('submit',e=>{e.preventDefault();friend.rename($('friend-name').value);room.active.name=cleanName(friend.data.name,room.active.name);room.save();paintFriend();mood('안녕, '+friend.data.name+'! 내 이름을 기억할게요.');});
function paintToys(){const s=toys.state();for(const b of document.querySelectorAll('[data-toy]'))b.setAttribute('aria-pressed',String(b.dataset.toy===s.mode));$('trampoline-button').setAttribute('aria-pressed',String(s.mode==='trampoline'));
 $('toy-hud').hidden=s.mode==='none';$('toy-title').textContent=({bubbles:'비눗방울',ball:'공 굴리기',trampoline:'트램펄린',stars:'별 찾기',music:'색깔 벨'})[s.mode]||'';
 $('toy-score').textContent=s.mode==='stars'?s.hits+' / 5'+(s.round>1?' · '+s.round+'판':''):s.mode==='music'?'자유 연주':s.hits+'번';}
function selectToy(id){clearParty();input.cancel();if(id!=='none'&&foodOpen){foodOpen=false;paintFood();}toys.choose(id);paintToys();touch();shut($('playroom'));if(id==='music'&&!audio.enabled){audio.toggle();paintSound();}
 mood(id==='none'?'자유롭게 만지고 놀아요.':id==='stars'?'몸 주변에 있는 반짝이는 별 다섯 개를 찾아요.':id==='music'?'색깔 벨을 콕! 다른 높이의 소리가 나요.':id==='trampoline'?'분홍 테두리 트램펄린을 콕! 높은 점프를 해 봐요.':'장난감을 콕 눌러서 함께 놀아요!');}
$('playroom').addEventListener('click',e=>{const b=e.target.closest('[data-toy]');if(b)selectToy(b.dataset.toy);});
$('trampoline-button').addEventListener('click',()=>selectToy(toys.state().mode==='trampoline'?'none':'trampoline'));
$('toy-again').addEventListener('click',()=>selectToy(toys.state().mode));$('toy-stop').addEventListener('click',()=>selectToy('none'));
$('quality').addEventListener('click',()=>{quality.setLow(!quality.low);applyVisualQuality();layout();});
addEventListener('blur',()=>{input.cancel();audio.quiet();});addEventListener('focus',()=>audio.wake());
document.addEventListener('visibilitychange',()=>{input.cancel();if(document.hidden){audio.quiet();clearParty();}else{audio.wake();last=performance.now();}});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();contextLost=true;input.cancel();holding(false);audio.quiet();});
canvas.addEventListener('webglcontextrestored',()=>{stage.bake();caustics.invalidate();contextLost=false;last=performance.now();audio.wake();warm='wait';warmAt=time+1.2;});
addEventListener('keydown',e=>{
 if(e.isComposing||e.target.closest('button,a,input,dialog'))return;
 if(e.code==='Space'){e.preventDefault();if(!e.repeat)jump();}if(e.code==='KeyR')reset();
 if(e.code==='Enter'){touch();solver.poke(0);ripple(0);bump();}if(/^Digit[1-6]$/.test(e.code))flavor(Number(e.code.slice(-1))-1);
 const axes={ArrowLeft:['vx',-3],ArrowRight:['vx',3],ArrowUp:['vz',-2.5],ArrowDown:['vz',2.5]};if(axes[e.code]){e.preventDefault();touch();const[a,v]=axes[e.code];solver.body[a]=v;happyUntil=moodClock()+.5;}
});
function layout(){
 camera.clearViewOffset();const w=innerWidth,h=innerHeight,portrait=w/h<.9,dpr=Math.min(devicePixelRatio||1,2,Math.sqrt((coarse?1.4e6:3e6)/(w*h)))*quality.pixelScale;renderer.setPixelRatio(dpr);renderer.setSize(w,h,false);
 camera.aspect=w/h;camera.fov=portrait?40:30;const tangent=Math.tan(camera.fov*Math.PI/360),tilt=(portrait?15:12)*Math.PI/180;
 const d=Math.max(2.73/((portrait?.5:.24)*2*tangent*camera.aspect),2.065/(.3*2*tangent));
 viewTarget.set(0,1.033+((portrait?.54:.60)-.5)*2*d*tangent,0);baseCamera.set(0,viewTarget.y+Math.sin(tilt)*d,Math.cos(tilt)*d);
 camera.position.copy(baseCamera);camera.lookAt(viewTarget);camera.updateProjectionMatrix();
 solver.bounds.x=Math.max(.35,tangent*d*camera.aspect*.97-1.4);
 const topRay=new THREE.Raycaster(),top=new THREE.Vector3();camera.updateMatrixWorld(true);topRay.setFromCamera(new THREE.Vector2(0,.72),camera);topRay.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,0,1),0),top);
 solver.bounds.yMax=Math.max(.8,top.y-2.065);
 const ray=new THREE.Raycaster(),probe=new THREE.Vector3();ray.setFromCamera(new THREE.Vector2(0,portrait?-.62:-.8),camera);ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),0),probe);
 solver.bounds.zMax=clamp(probe.z-1.25,.35,4);solver.body.x=clamp(solver.body.x,-solver.bounds.x,solver.bounds.x);stage.resize(w,h,dpr,quality.low||coarse);
 if(viewX){setView(viewX);viewUp=null;}   // 창이 뜬 채 화면 크기가 바뀌면 밀 만큼을 다시 잰다
}
addEventListener('resize',layout,{passive:true});layout();
// ---- Room-mates, snacks and the workshop -------------------------------------------
const buddies=jellyBuddies(scene,camera,{onLand:(b,force)=>{if(force>1.6&&!reduced())stage.splash(b.solver.body,force*.35);if(force>2.2)audio.play('land',force*.45);}});
const food=jellyFood(scene);
function roomCap(){return quality.low?ROOM_MAX_LOW:ROOM_MAX;}
function spawnSpot(i){const bx=solver.bounds.x,spots=[[-2.2,-1.1],[2.2,-1.1],[0,-1.7]],[x,z]=spots[i%3];return{x:clamp(x,-bx,bx),y:0,z:clamp(z,solver.bounds.zMin,solver.bounds.zMax)};}
room.slimes.slice(1).forEach((entry,i)=>buddies.add(entry,paintOf(entry),{...spawnSpot(i),size:sizeFor(entry.fed)}));
// 미리 준비: 친구 슬라임·섞을 것·간식의 셰이더를 한가할 때 병렬로 만들어 둔다. 첫 '뿅'·첫 간식·첫 새 슬라임 순간에 화면이 멈추지 않게.
// 예비 친구는 buddies.list·room.slimes·저장값에 들어가지 않고 장면에도 남지 않는다. 끝나기 전에 뿅이 오면 예전처럼 그 자리에서 만든다.
// 시작은 첫 화면이 다 그려지고 슬라임이 내려앉은 뒤(놀이 시간 1.2초)에 frame() 이 한다: 그 전에 걸면 첫 화면 준비와 겹쳐 오히려 끊긴다.
let warm='wait',warmAt=1.2;
function warmUp(){
 if(warm!=='wait'||contextLost)return;warm='busy';
 const hold=new THREE.Scene(),spare=buddies.spare(quality.low),snacks=food.spare(),target=new THREE.WebGLRenderTarget(4,4),bits=[spare.mixins.round,spare.mixins.stars];
 // 화면에 바로 그릴 때 쓰는 것과, 다른 그림판(바닥에 비친 모습·젤리 너머로 비쳐 보이는 투과 패스)에 그릴 때 쓰는 것을 둘 다 만든다.
 const both=()=>{renderer.compile(hold,camera,scene);renderer.setRenderTarget(target);renderer.compile(hold,camera,scene);renderer.setRenderTarget(null);};
 const ready=then=>{const check=()=>{if(contextLost)return;if(renderer.info.programs.every(p=>p.isReady()))then();else setTimeout(check,60);};check();};
 // 1) 가벼운 것 먼저: 간식, 그림자, 섞을 것(구슬·거품·별조각). 금방 끝나서 이 사이에 간식을 줘도 거의 안 끊긴다.
 hold.add(...snacks,spare.shadow,...bits);both();scene.add(...snacks);spare.group.add(...bits);hold.remove(spare.shadow);
 // 2) 무거운 젤리: 양면(화면·바닥 반사)과 투과 패스에 그리는 뒷면. 그 사이 예비 친구가 벌써 놀이방에 나갔으면 건드리지 않는다.
 ready(()=>{
  if(!buddies.list.includes(spare)){const m=spare.material,side=m.side;hold.add(spare.group);both();
   if(side===THREE.DoubleSide){m.side=THREE.BackSide;m.needsUpdate=true;renderer.setRenderTarget(target);renderer.compile(hold,camera,scene);renderer.setRenderTarget(null);m.side=side;m.needsUpdate=true;}
   hold.remove(spare.group);}
  target.dispose();ready(()=>{warm='ready';});});
}
const foodTarget=()=>({x:solver.body.x,y:solver.body.y,z:solver.body.z,top:solver.body.y+geometry.boundingBox.max.y,size:sizeNow});
function buddyScreen(i){const b=buddies.list[i];if(!b)return null;b.group.updateMatrixWorld(true);const p=new THREE.Vector3(0,.93*b.size,.65*b.size).applyMatrix4(b.group.matrixWorld).project(camera);return{x:(p.x*.5+.5)*innerWidth,y:(-.5*p.y+.5)*innerHeight};}
function paintFood(){
 const full=fed>=FEED_FULL,canSplit=room.slimes.length<roomCap();$('grow-fill').style.width=(fed/FEED_FULL*100)+'%';
 $('grow-label').textContent=full?(canSplit?'곧 뿅!':'다 컸어요!'):'쑥쑥 '+fed+' / '+FEED_FULL;$('grow-label').parentElement.classList.toggle('full',full);
 $('food-button').setAttribute('aria-pressed',String(foodOpen));$('food-hud').hidden=!foodOpen;
}
// 큰 단추 5개의 그림: 글자가 바뀌어도(쓰다듬기 ✓) 남게 ::before 로 건다.
for(const [id,name] of [['pet-button','btn-pet-v2'],['play-menu','toy-none'],['trampoline-button','toy-trampoline'],['shop-button','btn-bowl-v2'],['food-button','food-berry']])art($(id),name);
function setFood(open){input.cancel();touch();foodOpen=open;if(open&&toys.state().mode!=='none'){toys.choose('none');paintToys();}paintFood();
 if(open)mood(josa(room.active.name,'이','가')+' 배고파요! 간식을 콕 눌러 주세요. 많이 먹으면 둘로 뿅!');}
FOODS.forEach(f=>{const b=document.createElement('button');b.type='button';b.className='food';b.dataset.food=f.id;b.setAttribute('aria-label',f.name+' 주기');
 b.innerHTML='<b aria-hidden="true">'+f.icon+'</b>'+f.name;b.addEventListener('click',()=>feed(f.id));$('foods').append(b);art(b.firstChild,'food-'+f.id);});
$('food-button').addEventListener('click',()=>setFood(!foodOpen));$('food-close').addEventListener('click',()=>setFood(false));
function feed(id){
 touch();if(splitAt)return false;
 if(!food.drop(id,solver.body,solver.body.y+geometry.boundingBox.max.y)){mood('냠냠 먹는 중이에요. 조금만 기다려요!');return false;}
 audio.play('pet');return true;
}
function eat(id){
 const f=FOODS.find(x=>x.id===id),now=moodClock();fed=Math.min(FEED_FULL,fed+1);room.active.fed=fed;room.save();
 solver.poke(topVertex,.7);ripple(topVertex,1);squeezeUntil=now+.3;happyUntil=now+1.4;audio.play('gulp');setTimeout(()=>audio.play('grow'),160);bump();
 const p=screen();sparkle(p.x,p.y-60,{glyphs:[f.icon,'✦','♥'],colors:[f.spark,'#ffd23f','#ea70a0'],n:8,spread:90});paintFood();
 if(fed>=FEED_FULL){if(room.slimes.length<roomCap()){splitAt=now+.75;mood('배불러! 몸이 근질근질… 곧 뿅!');}
  else mood('다 컸어요! 놀이방이 꽉 찼어요. 공방 도감에서 친구들을 쉬게 해 줘요.');}
 else mood(['냠냠! ','맛있다! ','쑥쑥! '][fed%3]+josa(f.name,'을','를')+' 먹고 조금 커졌어요.');
}
function doSplit(){
 splitAt=0;solver.stretch(0);if(room.slimes.length>=roomCap())return false;input.cancel();
 const entry=room.active,twin={...entry,name:twinName(entry.name,room.slimes.map(x=>x.name)),fed:0};
 if(entry.kind==='recipe'){twin.drops={...entry.drops};twin.mix={...entry.mix};}
 entry.fed=0;fed=0;room.slimes.push(twin);room.save();
 const b=solver.body,dir=b.x>0?-1:1,size=sizeFor(0);sizeNow=size;solver.setSize(size);
 const buddy=buddies.add(twin,paintOf(twin),{x:b.x+dir*.25,z:b.z+.1,y:b.y,size});b.x-=dir*.25;
 solver.body.vx=-dir*2.4;buddy.solver.body.vx=dir*2.4;solver.jump(5.2);buddy.solver.jump(5.2);buddy.happyUntil=moodClock()+1.5;
 happyUntil=moodClock()+1.5;audio.play('split');bump();if(!reduced())stage.splash(b,5);
 const p=screen();ring(p.x,p.y,paintNow.deep);sparkle(p.x,p.y,{glyphs:['✦','♥','★'],colors:[paintNow.deep,'#ffd23f','#ea70a0'],n:14,spread:170,rise:20,layers:true});
 mood('뿅! 둘로 나뉘었어요! '+josa(twin.name,'이','가')+' 태어났어요.');paintFood();return true;
}
function swapWith(b){
 if(!b)return false;const k=room.slimes.indexOf(b.entry);if(k<1)return false;input.cancel();food.clear();splitAt=0;
 const old=room.slimes[0],mb={...solver.body},bb={...b.solver.body};room.slimes[0]=b.entry;room.slimes[k]=old;room.save();
 Object.assign(solver.body,{x:bb.x,y:bb.y,z:bb.z,vx:0,vy:0,vz:0});
 b.entry=old;b.target=sizeFor(old.fed);b.solver.reset();buddies.paint(b,paintOf(old));Object.assign(b.solver.body,{x:mb.x,y:mb.y,z:mb.z});
 applyActive(true);syncGeometry();caustics.invalidate();solver.poke(topVertex,.5);solver.jump(4);happyUntil=moodClock()+1.2;audio.play('wake');bump();
 const p=screen();sparkle(p.x,p.y,{n:8,spread:90});mood('이번엔 '+josa(room.active.name,'이랑','랑')+' 놀아요! 잡고, 던지고, 간식도 줘요.');return true;
}
const tapRay=new THREE.Raycaster(),tapNdc=new THREE.Vector2();
function buddyTap(x,y){
 const h=buddies.hit(x,y);if(!h)return false;tapNdc.set(x/innerWidth*2-1,1-y/innerHeight*2);tapRay.setFromCamera(tapNdc,camera);
 const front=tapRay.intersectObject(mesh,false)[0];if(front&&front.distance<h.distance)return false;return swapWith(h.buddy);
}
// A made or summoned slime takes slot 0; the previous friend moves aside, or rests in the 도감 if the room is full.
// 두 단계: 명단 저장은 부르는 즉시, 돌려준 함수를 부르면 몸을 무대에 놓는다(만들기는 그릇이 반응한 뒤에).
function bringIn(entry){
 input.cancel();food.clear();splitAt=0;const old=room.slimes[0],stay=room.slimes.length<roomCap();if(stay)room.slimes.splice(1,0,old);room.slimes[0]=entry;room.save();
 return()=>{const b=solver.body,side=b.x>0?-1:1;if(stay)buddies.add(old,paintOf(old),{x:b.x,z:b.z,size:sizeFor(old.fed)});
 Object.assign(solver.body,{x:clamp(b.x+side*1.9,-solver.bounds.x,solver.bounds.x),y:reduced()?0:3.4,z:clamp(b.z+.3,solver.bounds.zMin,solver.bounds.zMax),vx:0,vy:0,vz:0});
 applyActive(true);syncGeometry();caustics.invalidate();happyUntil=moodClock()+2;surpriseUntil=moodClock()+.5;return stay?'':' '+josa(old.name,'은','는')+' 도감에서 쉬어요.';};
}
function makeSlime(look,name,later=false){
 touch();const{isNew,secretNew}=dex.add(look,name),entry={kind:'recipe',drops:{...look.drops},mix:{...look.mix},name:cleanName(name,look.suggest),fed:BABY_FED};
 const place=bringIn(entry),land=from=>{const note=place();audio.play(secretNew?'secret':'make');bump();
 // 반짝이와 이름표는 새 슬라임이 바닥에 닿는 순간 그 자리에서(simulate 의 land). 움직임 줄이기면 바로.
 birth={look,isNew,secretNew,name:entry.name,by:moodClock()+2.5};if(reduced())born();
 mood((secretNew?'비밀 레시피 발견! ':isNew?'새 슬라임 탄생! ':'또 만났어요! ')+josa(entry.name,'이','가')+' 놀이방에 왔어요.'+(isNew?' 도감에 넣었어요.':'')+note);
 if(from){const v=new THREE.Vector3(solver.body.x,2.6,solver.body.z).project(camera);fly(from,{x:(v.x*.5+.5)*innerWidth+viewX,y:(-.5*v.y+.5)*innerHeight},look);}};
 if(later&&!reduced())return land;land();return{isNew,secretNew};
}
function born(){
 const b=birth;if(!b)return;birth=null;
 party(b.secretNew?2200:b.isNew?1700:500,()=>{const p=screen();if(b.isNew)ring(p.x,p.y,b.look.deep);if(b.secretNew){flash();const t=setTimeout(()=>{partyTimers.delete(t);ring(p.x,p.y,'#ffc21f');},120);partyTimers.add(t);}
  sparkle(p.x,p.y,{glyphs:b.secretNew?['★','✦','♥','✦']:['✦','♥'],colors:[b.look.deep,b.look.color,'#ffd23f'],n:b.secretNew?24:14,spread:b.secretNew?230:160,big:b.isNew});
  if(b.secretNew){audio.play('secretborn');cheer('비밀 레시피 발견!',{sub:b.name+' · 도감 '+dex.secrets.size+' / '+SECRETS.length,gold:true,ms:2200});}
  else if(b.isNew){audio.play('born');cheer('새 슬라임!',{sub:b.name,ms:1700});}});
}
function summon(e){touch();const entry={kind:'recipe',drops:{...e.drops},mix:{...e.mix},name:e.name,fed:BABY_FED},note=bringIn(entry)();audio.play('make');
 mood(josa(entry.name,'이','가')+' 놀러 왔어요!'+note);}
function restBuddies(){for(const b of [...buddies.list])buddies.remove(b);room.slimes.length=1;room.save();paintFood();mood('작은 친구들은 도감에서 쉬어요. 또 만들어도 돼요!');}
shop=workshopUI({dex,audio,room,onMake:makeSlime,onSummon:summon,onRest:restBuddies,onHint:hint=>mood('힌트! '+hint)});
$('shop-button').addEventListener('click',()=>{input.cancel();touch();shop.open('make');});
paintFood();
let last=performance.now();const eyeTarget=new THREE.Vector4(),lookTarget=new THREE.Vector2();
// 잡거나 두 손가락으로 늘리는 동안 위쪽 단추를 옅게(머리가 단추에 잘려 보이지 않게). 값이 바뀔 때만 클래스를 건드린다.
function holding(on){if(on!==holdOn){holdOn=on;document.body.classList.toggle('holding',on);}}
function simulate(dt){
 time+=dt;input.update();const now=moodClock(),held=input.state();holding(held.grab||held.pinch);sleeping=now-lastTouch>20&&!held.grab&&!held.pinch&&solver.body.y<solver.groundHeight+.03;
 if(!held.grab&&!held.pinch)solver.stretch(reduced()?0:sleeping?-.035+.035*Math.sin(time*1.3):.012*Math.sin(time*2.4));
 // Full: squash wide and tremble, then pop into two (never while a finger holds it).
 if(splitAt){if(held.grab||held.pinch)splitAt=Math.max(splitAt,now+.3);else{solver.stretch(reduced()?-.2:-.3+.05*Math.sin(time*42));if(now>=splitAt&&(warm!=='busy'||now>=splitAt+5))doSplit();}}   // 미리 준비가 아직이면 부르르 떨며 조금 더 기다린다(길어도 5초)
 const goal=sizeFor(fed);if(Math.abs(goal-sizeNow)>1e-4){sizeNow+=(goal-sizeNow)*Math.min(1,dt*5);if(Math.abs(goal-sizeNow)<1e-3)sizeNow=goal;solver.setSize(sizeNow);}
 toys.update(dt,time,held.grab||held.pinch||held.petting,sleeping,reduced());
 if(!reduced()&&!held.grab&&!held.pinch&&!sleeping&&now-lastTouch>6&&now>autoAt&&solver.body.y<solver.groundHeight+.03){
  autoAt=now+3+Math.random()*3;const dist=Math.hypot(solver.body.x,solver.body.z);
  if(dist>1.2){if(solver.jump(3.6)){const reach=Math.min(dist,1.6),flight=7.2/26;solver.body.vx=-solver.body.x/dist*reach/flight*.75;solver.body.vz=-solver.body.z/dist*reach/flight*.75;happyUntil=now+.7;}}
  else if(Math.random()<.35){solver.jump(2.8);happyUntil=now+.6;}else solver.body.vx+=(Math.random()-.5)*2.4;
 }
 solver.advance(dt);
 if(buddies.list.length){
  buddies.update(dt,{time,now,reduced:reduced(),low:quality.low,sleeping,bounds:solver.bounds,main:{body:solver.body,size:sizeNow},avoid:toys.state().mode==='trampoline'?2.1:0});
  const items=[{body:solver.body,r:1.3*sizeNow,fixed:held.grab||held.pinch},...buddies.list.map(b=>({body:b.solver.body,r:1.3*b.size,fixed:false,buddy:b}))];
  for(const hit of separate(items)){const f=Math.min(1,hit.force/6);for(const it of [hit.a,hit.b]){if(it.buddy){it.buddy.solver.poke(0,.25*f);it.buddy.happyUntil=now+.5;}else solver.poke(topVertex,.2*f);}}
 }
 syncGeometry();
 mainMixins.update(geometry.boundingBox.getCenter(mixCenter),sizeNow,time,reduced());
 for(const id of food.update(dt,foodTarget,reduced()))eat(id);
 const mix=1-Math.exp(-dt*5);material.color.lerp(targetColor,mix);material.attenuationColor.lerp(targetDeep,mix);expression.glow.value.lerp(targetGlow,mix);
 const deformation=clamp(Math.abs(solver.squash)+(held.grab?solver.state().maxDeformation*.3:0),0,1);expression.deform.value=deformation;
 expression.rippleStrength.value=reduced()?0:quality.low?.45:1;material.dispersion=quality.low?0:.35+deformation*.45;
 const film=flavorIndex===5?.35+deformation*.10:.2+deformation*.25;material.iridescence=flavorIndex===5?material.iridescence+(film-material.iridescence)*mix:film;
 expression.auroraSamples.value=quality.low?4:8;
 if(flavorIndex===5&&!reduced())expression.filmPhase.value+=dt*(Math.PI*2/5);
 expression.time.value=time;expression.rainbow.value+=(Number(flavorIndex===5)-expression.rainbow.value)*mix;material.transmission+=(1-material.transmission)*mix;material.roughness+=(.14-deformation*.035-material.roughness)*mix;
 if(now>blinkAt&&!sleeping&&!held.grab){blinkUntil=now+.16;blinkAt=now+2.5+Math.random()*3;}
 const open=now<blinkUntil?Math.abs((blinkUntil-now)/.08-1):1,happy=now<happyUntil?1:0,surprise=solver.body.vy<-3||now<surpriseUntil?1:0;
 expression.eye.value.lerp(eyeTarget.set(open,happy,Number(sleeping),surprise),Math.min(1,dt*20));
 const squeezing=now<squeezeUntil||solver.squash<-.1||(held.grab&&solver.state().maxDeformation>.5)||(held.pinch&&Math.abs(solver.squash)>.18);
 expression.squeeze.value+=(Number(squeezing&&!sleeping)-expression.squeeze.value)*Math.min(1,dt*18);
 const p=screen(),pointer=input.pointer,lx=pointer.has?clamp((pointer.x-p.x)/260,-1,1):Math.sin(time*.37)*.35,ly=pointer.has?clamp((p.y-pointer.y)/220,-1,1):Math.sin(time*.23)*.2;
 expression.look.value.lerp(lookTarget.set(lx*.036,ly*.028),mix);if(!held.grab)group.rotation.y+=(lx*.18-group.rotation.y)*mix;
 if(!coarse&&!reduced()&&!held.grab){camera.position.x=baseCamera.x+lx*.12;camera.position.y=baseCamera.y+ly*.07;camera.lookAt(viewTarget);}
 for(const ev of solver.events.splice(0)){audio.play(ev.type,ev.force);if(ev.type==='land'){if(birth)born();ripple(0,Math.min(1,ev.force/6));surpriseUntil=now+.16;happyUntil=now+.65;if(ev.force>2)squeezeUntil=now+.35;if(!reduced())stage.splash(solver.body,ev.force*.65);}}
 if(birth&&now>birth.by)born();
 ornament.position.set(geometry.boundingBox.getCenter(ornamentCenter).x,geometry.boundingBox.max.y+.025,.3*sizeNow);ornament.scale.setScalar(sizeNow);ornament.rotation.z=clamp(-solver.body.vx*.025,-.2,.2);
 stage.update(solver.body,solver.squash,dt,material.color,0,sizeNow);
 bubbles.forEach(b=>{const phase=(time*.075+b.userData.phase)%1,a=b.userData.angle;b.position.set(Math.sin(a)*.5,(.28+phase*1.35)*(1+solver.squash),Math.cos(a)*.4);});
 if(sleeping&&!reduced()&&now>zAt){zAt=now+1.5;particles(p.x+35,p.y-45,'sleep');}
}
const minimumRadii=new THREE.Vector3(.04,.04,.04);
function render(dt){
 mesh.updateWorldMatrix(true,false);geometry.boundingBox.getCenter(expression.center.value);geometry.boundingBox.getSize(expression.radii.value).multiplyScalar(.5).max(minimumRadii);
 expression.localCamera.value.copy(camera.position);mesh.worldToLocal(expression.localCamera.value);
 caustics.update(dt,material);buddies.prepare();renderer.render(scene,camera);
}
function frame(now){requestAnimationFrame(frame);const elapsed=now-last,dt=Math.min(.045,Math.max(0,elapsed/1000));last=now;if(document.hidden||contextLost)return;if(quality.observe(elapsed)){applyVisualQuality();layout();}simulate(dt);slideView(now);render(dt);if(warm==='wait'&&time>warmAt)warmUp();}
window.__slime={solver,renderer,scene,camera,reset,jump,flavor,mesh,audio,stage,screen,input,caustics,quality,friend,toys,expression,ripple,setOptics,renderOnce:()=>{caustics.invalidate();render(0);},
 room,dex,buddies,food,shop,mainMixins,feed,eat,split:doSplit,swap:i=>swapWith(buddies.list[i]),make:(drops,mix,name)=>makeSlime(cook(drops,mix),name),summon,buddyScreen,warmUp,
 state:()=>({...solver.state(),...input.state(),count,flavor:flavors[flavorIndex].id,sleeping,time,contextLost,size:sizeNow,fed,slimes:room.slimes.length,buddies:buddies.list.length,look:paintNow.key,splitting:!!splitAt,warm}),
 advance:seconds=>{for(let t=0;t<seconds;t+=1/60){qaMoodOffset+=1/60;simulate(1/60);}}};
if(!reduced())solver.body.y=6;
syncGeometry();
canvas.classList.add('ready');requestAnimationFrame(frame);
