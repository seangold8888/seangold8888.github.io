// 말랑말랑 소리: 전부 녹음 파일(assets/sfx, kit.js). 처음엔 꺼져 있고 스피커 단추로 켠다. 마이크는 쓰지 않는다.
const NAMES=['poke','jellyland','jump','bubble','pop','pop2','unlock','trampoline','star','sparkle','drip','magnet','golden','gulp','levelup','split','note_harp','note_bell'];
export function jellyAudio(){
 let ctx,master,kit,enabled=false,pitchScale=1;const voices=new Set();
 try{enabled=localStorage.getItem('slime:sound')==='on';}catch{}
 function unlock(){
  if(!enabled)return;
  if(!ctx){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;ctx=new AC();master=ctx.createGain();master.gain.value=.55;
   const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-14;limiter.knee.value=18;limiter.ratio.value=4;master.connect(limiter).connect(ctx.destination);
   kit=window.GameSfx?window.GameSfx.create({ctx:()=>ctx,out:()=>master,names:NAMES,max:24}):null;if(kit)kit.load();}
  if(ctx.state==='suspended')ctx.resume().catch(()=>{});
 }
 function voice(name,vol,rate=1,o={}){
  if(!enabled||!ctx||!kit||ctx.state!=='running'||voices.size>=24)return;
  const v=kit.play(name,{vol,rate:rate*pitchScale,...o});if(!v)return;
  voices.add(v.source);const end=v.source.onended;v.source.onended=()=>{voices.delete(v.source);end?.();};
 }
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
  else if(name==='star')voice('star',.45);
  else if(name==='drip')voice('drip',.55,[.8,.9,1,1.12,1.25][Math.max(0,Math.min(4,Math.round(force)))]);
  else if(name==='mixin')voice('pop',.4,pitch);
  else if(name==='make')voice('levelup',.5);
  else if(name==='secret')voice('golden',.55);
  else if(name==='gulp')voice('gulp',.6,pitch);
  else if(name==='grow')voice('magnet',.35);
  else if(name==='split'){voice('split',.55);voice('sparkle',.3,1,{at:.3});}
  else if(name==='note'){const f=[523.25,587.33,659.25,783.99,880][Math.max(0,Math.min(4,Math.round(force)))];voice('note_harp',.6,f/523.7);voice('note_bell',.18,f*2/2101.7);}
 }
 function quiet(){if(ctx&&master)master.gain.setValueAtTime(0,ctx.currentTime);}
 function wake(){if(enabled&&ctx&&master)master.gain.setTargetAtTime(.55,ctx.currentTime,.015);}
 function toggle(){enabled=!enabled;try{localStorage.setItem('slime:sound',enabled?'on':'off');}catch{}if(enabled){unlock();wake();play('poke');}else quiet();return enabled;}
 return{unlock,play,toggle,quiet,wake,feel:p=>{pitchScale=Math.max(.7,Math.min(1.4,p||1));},get enabled(){return enabled;},state:()=>({enabled,context:ctx?.state??'not-created',voices:voices.size,pitch: pitchScale})};
}
