const{test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../src/audio.js'),'utf8'),load=import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
test('color bells play five pentatonic notes, stay bounded and respect mute',async()=>{const{jellyAudio}=await load,played=[];
 const param=()=>({value:0,setValueAtTime(){},setTargetAtTime(){}}),node=()=>({connect(n){return n;},disconnect(){}});
 class Context{constructor(){this.state='running';this.currentTime=0;this.destination=node();}createGain(){return{...node(),gain:param()};}createDynamicsCompressor(){return{...node(),threshold:param(),knee:param(),ratio:param()};}resume(){return Promise.resolve();}}
 const GameSfx={create:()=>({load(){},play(name,o){const source={name,rate:o.rate,onended(){}};played.push(source);return{source};}})};
 const oldWindow=global.window,oldStorage=global.localStorage;global.window={AudioContext:Context,GameSfx};global.localStorage={getItem:()=>null,setItem(){}};
 try{const a=jellyAudio();assert.equal(a.enabled,true,'sound is on until the child turns it off');assert.equal(a.state().context,'not-created','no AudioContext before the first touch');
  a.play('note',0);assert.equal(played.length,0,'silent before the first touch');a.unlock();assert.equal(a.state().context,'running');
  for(let i=0;i<5;i++)a.play('note',i);assert.deepEqual(played.filter(p=>p.name==='note_harp').map(p=>+(p.rate*523.7).toFixed(2)),[523.25,587.33,659.25,783.99,880]);
  for(let i=0;i<50;i++)a.play('note',4);assert.equal(a.state().voices,24);a.toggle();const before=played.length;a.play('note',0);assert.equal(played.length,before);
  played.forEach(o=>o.onended());assert.equal(a.state().voices,0);
 }finally{global.window=oldWindow;global.localStorage=oldStorage;}});
test('sound starts on, a saved "off" stays off, and the switch keeps the same storage key and values',async()=>{const{jellyAudio}=await load,played=[],saved={};
 const param=()=>({value:0,setValueAtTime(){},setTargetAtTime(){}}),node=()=>({connect(n){return n;},disconnect(){}});
 class Context{constructor(){this.state='running';this.currentTime=0;this.destination=node();}createGain(){return{...node(),gain:param()};}createDynamicsCompressor(){return{...node(),threshold:param(),knee:param(),ratio:param()};}resume(){return Promise.resolve();}}
 const GameSfx={create:()=>({load(){},play(name,o){const source={name,rate:o.rate,vol:o.vol,onended(){}};played.push(source);return{source};}})};
 const oldWindow=global.window,oldStorage=global.localStorage,oldPerf=global.performance;let clock=1000;
 global.window={AudioContext:Context,GameSfx};global.localStorage={getItem:k=>k in saved?saved[k]:null,setItem(k,v){saved[k]=v;}};global.performance={now:()=>clock};
 try{saved['slime:sound']='off';const off=jellyAudio();assert.equal(off.enabled,false);off.unlock();off.play('poke');assert.equal(played.length,0);assert.equal(off.state().context,'not-created');
  assert.equal(off.toggle(),true);assert.equal(saved['slime:sound'],'on');assert.equal(off.toggle(),false);assert.equal(saved['slime:sound'],'off');
  delete saved['slime:sound'];played.length=0;const a=jellyAudio();a.unlock(true);
  // Stretch steps climb in pitch, never retrigger inside 90 ms and never stack more than three.
  for(let level=1;level<=6;level++){a.play('stretch',level);clock+=100;}
  const steps=played.filter(p=>p.name.endsWith('/stretch'));assert.equal(steps.length,3,'three at once');assert.ok(steps[0].rate<steps[1].rate&&steps[1].rate<steps[2].rate);assert.ok(Math.abs(steps[0].rate-.9)<1e-9);
  played.splice(0).forEach(o=>o.onended());a.play('stretch',6);a.play('stretch',6);assert.equal(played.length,1,'90 ms gap');assert.ok(Math.abs(played[0].rate-1.5)<1e-9);
  played.length=0;a.play('snap',.2);a.play('snap',1);assert.ok(played[1].vol>played[0].vol,'a bigger stretch snaps back louder');
  played.length=0;for(let i=1;i<=5;i++)a.play('star',i);assert.deepEqual(played.map(p=>p.rate),[1,1.12,1.26,1.41,1.59]);
 }finally{global.window=oldWindow;global.localStorage=oldStorage;global.performance=oldPerf;}});
test('every jelly sound is a recording that exists',()=>{assert.doesNotMatch(source,/createOscillator|createBuffer\(/);
 for(const [,name] of source.matchAll(/voice\(OWN\+'(\w+)'/g)){assert.ok(fs.existsSync(path.join(__dirname,'../sfx',name+'.mp3')),'slime/sfx/'+name);assert.ok(source.match(/NAMES=\[.*?\]/)[0].includes("OWN+'"+name+"'"),name+' preloaded');}
 for(const [,name] of source.matchAll(/voice\('(\w+)'/g)){assert.ok(fs.existsSync(path.join(__dirname,'../../assets/sfx',name+'.mp3')),name);assert.ok(source.match(/NAMES=\[.*?\]/)[0].includes("'"+name+"'"),name+' preloaded');}});
