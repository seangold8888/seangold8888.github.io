let context,out,music,volume=.32,nextStep=0
let pendingDog,lastBark,nextBark=0,nextWalkBark=14+Math.random()*8
const barks=['bark_dough','bark_roni','bark_olive','bark_cheddar']
const buffers={}
export function startAudio(mute){
  if(context)return context.resume()
  context=new AudioContext()
  out=context.createGain();out.connect(context.destination);out.gain.value=mute?0:.65
  for(const name of ['music','ambience','sniff','find','home','step_small','step_big',...barks])load(name)
}
async function load(name){
  try{
    const path=name==='music'?'assets/':'assets/sfx/'
    const response=await fetch(path+name+'.mp3')
    if(!response.ok)return
    buffers[name]=await context.decodeAudioData(await response.arrayBuffer())
    if(name===barks[pendingDog])bark(pendingDog)
    if(name==='ambience')play(name,.10,1,true)
    if(name==='music'){
      music=play(name,0,1,true)
      music.setValueAtTime(0,context.currentTime)
      music.linearRampToValueAtTime(volume,context.currentTime+1.5)
    }
  }catch{}
}
function play(name,level,rate=1,loop=false,when=0){
  if(!buffers[name])return
  const source=context.createBufferSource(),g=context.createGain()
  source.buffer=buffers[name];source.loop=loop;source.playbackRate.value=rate
  g.gain.value=level
  source.connect(g).connect(out);source.start(when)
  return g.gain
}
export function mute(on){if(out)out.gain.setTargetAtTime(on?0:.65,context.currentTime,.04)}
export function warm(n){
  volume=.32+.03*n
  if(music)music.setTargetAtTime(volume,context.currentTime,.3)
}
export function chime(n,i){
  if(!context)return
  if(n<=4){
    play('find',.55)
    playBark(i,.6,Math.max(context.currentTime+.45,nextBark))
    return
  }
  play('home',.7)
  const start=Math.max(context.currentTime+.6,nextBark)
  // Only the home chorus uses tighter spacing.
  for(const [k,dog] of [1,2,3,0].entries())playBark(dog,.6,start+k*.35)
}
export function sniff(){play('sniff',.6)}
function playBark(i,level,when){
  const gain=play(barks[i],level,.96+Math.random()*.08,false,when)
  if(!gain)return
  if(lastBark){
    lastBark.setValueAtTime(lastBark.value,when-.015)
    lastBark.linearRampToValueAtTime(0,when)
  }
  lastBark=gain;nextBark=when+.8
}
export function bark(i,level=.6){
  if(!context)return
  // A number key can start the game and switch dogs before decoding finishes.
  pendingDog=null
  if(!buffers[barks[i]]){pendingDog=i;return}
  const when=context.currentTime+.015
  if(when>=nextBark)playBark(i,level,when)
}
export function walkBark(i){
  if(!context||context.currentTime<nextWalkBark)return
  bark(i,.45)
  nextWalkBark=context.currentTime+14+Math.random()*8
}
export function tap(i){
  if(!context||context.currentTime<nextStep)return
  const name=i===0?'step_big':'step_small'
  if(play(name,i===0?.18:.13,.92+Math.random()*.16))nextStep=context.currentTime+.22
}
