// 말랑말랑 소리: 전부 녹음 파일(assets/sfx 와 slime/sfx, kit.js). 처음부터 켜져 있고 스피커 단추로 끈다(꺼 둔 기기는 그대로). 마이크는 쓰지 않는다.
// OWN: 이 게임만 쓰는 소리(slime/sfx). 공용 재생기가 assets/sfx/ 뒤에 이름을 붙이므로 거기서부터의 길로 적는다.
// 순서 = 첫 터치 때 푸는 순서: 맨 처음 손이 닿을 때 날 수 있는 소리(콕·단추·점프·착지·늘리기)를 앞에 둔다.
const OWN='../../slime/sfx/',NAMES=['poke','tap','jump','jellyland',OWN+'stretch',OWN+'snap',OWN+'squish','bubble','pop','pop2','unlock','trampoline','star','sparkle','drip','magnet','golden','gulp','levelup','split','note_harp','note_bell','win','cheer','fanfare','firework'];
export function jellyAudio(){
 let ctx,master,kit,enabled=true,pitchScale=1,graceUntil=0,stretchAt=0,stretchLive=0;const voices=new Set();
 try{enabled=localStorage.getItem('slime:sound')!=='off';}catch{}
 // 재생기는 소리가 켜져 있으면 먼저 만들어 둔다(한가할 때 파일만 받음, 꺼 둔 기기는 켤 때). AudioContext 는 첫 손가락 입력 안에서만 만든다.
 const makeKit=()=>kit||(kit=window.GameSfx?window.GameSfx.create({ctx:()=>ctx,out:()=>master,names:NAMES,max:24}):null);
 if(enabled)makeKit();
 // gesture=true: 손을 뗀 순간·클릭처럼 브라우저가 소리를 허락하는 입력. 그 직후 0.25초는 컨텍스트가 막 깨어나는 중이어도 소리를 건다.
 function unlock(gesture=false){
  if(!enabled)return;
  if(!ctx){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;ctx=new AC();master=ctx.createGain();master.gain.value=.55;
   const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-14;limiter.knee.value=18;limiter.ratio.value=4;master.connect(limiter).connect(ctx.destination);
   if(makeKit())kit.load();}
  if(ctx.state==='suspended'){ctx.resume().catch(()=>{});if(gesture)graceUntil=performance.now()+250;}
 }
 function voice(name,vol,rate=1,o={}){
  if(!enabled||!ctx||!kit||voices.size>=24)return;
  if(ctx.state!=='running'&&!(ctx.state==='suspended'&&performance.now()<graceUntil))return;
  const v=kit.play(name,{vol,rate:rate*pitchScale,...o});if(!v)return;
  voices.add(v.source);const end=v.source.onended;v.source.onended=()=>{voices.delete(v.source);end?.();};return v.source;
 }
 // 단추 소리와 축하 소리는 색마다 다른 목소리 높이(pitchScale)를 타지 않는다.
 const plain=(name,vol,o)=>voice(name,vol,1/pitchScale,o);
 function play(name,force=1){
  const k=Math.min(1,Math.max(.1,force/8)),pitch=.93+Math.random()*.14;
  if(name==='poke')voice('poke',.55,pitch);
  else if(name==='pet')voice('poke',.28,1.35*pitch);
  else if(name==='release')voice('jump',.4+Math.min(1,force/2)*.3,1.05-Math.min(1,force/2)*.25);
  else if(name==='land'||name==='wall')voice('jellyland',.25+.5*k,1.15-.3*k);
  else if(name==='jump')voice('jump',.45,1.1*pitch);
  else if(name==='wake')voice('pop2',.4,1.1);
  else if(name==='flavor'||name==='unlock')voice('unlock',.45);
  else if(name==='bubble')voice('bubble',.5,pitch);
  else if(name==='ball')voice('jellyland',.4,1.4*pitch);
  else if(name==='trampoline')voice('trampoline',.55,pitch);
  else if(name==='star')voice('star',.45,[1,1.12,1.26,1.41,1.59][Math.max(0,Math.min(4,Math.round(force)-1))]);
  else if(name==='drip')voice('drip',.55,[.8,.9,1,1.12,1.25][Math.max(0,Math.min(4,Math.round(force)))]);
  else if(name==='mixin')voice('pop',.4,pitch);
  else if(name==='make')voice('levelup',.5);
  else if(name==='secret')voice('golden',.55);
  else if(name==='gulp')voice('gulp',.6,pitch);
  else if(name==='grow')voice('magnet',.35);
  else if(name==='split'){voice('split',.55);voice('sparkle',.3,1,{at:.3});}
  // 늘어난 칸(force 1~6)이 올라갈수록 높은 '쭉'. 90ms 안에 다시 나지 않고 한 번에 셋까지.
  else if(name==='stretch'){const t=performance.now();if(t-stretchAt<90||stretchLive>=3)return;const s=voice(OWN+'stretch',.5,Math.min(1.5,.78+.12*force));
   if(s){stretchAt=t;stretchLive++;const end=s.onended;s.onended=()=>{stretchLive--;end?.();};}}
  else if(name==='snap'){const a=Math.min(1,force);voice(OWN+'snap',.35+.4*a,1.15-.25*a);}
  else if(name==='squish')voice(OWN+'squish',.6,pitch);
  else if(name==='tap')plain('tap',.3);
  else if(name==='dress'||name==='born')voice('sparkle',.4);
  else if(name==='bowl')voice('sparkle',.45,1.25);
  else if(name==='stars'){plain('win',.5);plain('cheer',.4,{at:.3});}
  else if(name==='gift')plain('fanfare',.5);
  else if(name==='secretborn'){plain('cheer',.4);plain('firework',.5,{at:.4});}
  else if(name==='note'){const f=[523.25,587.33,659.25,783.99,880][Math.max(0,Math.min(4,Math.round(force)))];voice('note_harp',.6,f/523.7);voice('note_bell',.18,f*2/2101.7);}
 }
 function quiet(){if(ctx&&master)master.gain.setValueAtTime(0,ctx.currentTime);}
 function wake(){if(enabled&&ctx&&master)master.gain.setTargetAtTime(.55,ctx.currentTime,.015);}
 function toggle(){enabled=!enabled;try{localStorage.setItem('slime:sound',enabled?'on':'off');}catch{}if(enabled){unlock();wake();play('poke');}else quiet();return enabled;}
 return{unlock,play,toggle,quiet,wake,feel:p=>{pitchScale=Math.max(.7,Math.min(1.4,p||1));},get enabled(){return enabled;},state:()=>({enabled,context:ctx?.state??'not-created',voices:voices.size,pitch: pitchScale})};
}
