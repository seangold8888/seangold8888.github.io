const{test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../src/audio.js'),'utf8'),load=import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
test('color bells play five pentatonic notes, stay bounded and respect mute',async()=>{const{jellyAudio}=await load,played=[];
 const param=()=>({value:0,setValueAtTime(){},setTargetAtTime(){}}),node=()=>({connect(n){return n;},disconnect(){}});
 class Context{constructor(){this.state='running';this.currentTime=0;this.destination=node();}createGain(){return{...node(),gain:param()};}createDynamicsCompressor(){return{...node(),threshold:param(),knee:param(),ratio:param()};}resume(){return Promise.resolve();}}
 const GameSfx={create:()=>({load(){},play(name,o){const source={name,rate:o.rate,onended(){}};played.push(source);return{source};}})};
 const oldWindow=global.window,oldStorage=global.localStorage;global.window={AudioContext:Context,GameSfx};global.localStorage={getItem:()=>null,setItem(){}};
 try{const a=jellyAudio();a.play('note',0);assert.equal(played.length,0);a.toggle();played.splice(0).forEach(o=>o.onended());
  for(let i=0;i<5;i++)a.play('note',i);assert.deepEqual(played.filter(p=>p.name==='note_harp').map(p=>+(p.rate*523.7).toFixed(2)),[523.25,587.33,659.25,783.99,880]);
  for(let i=0;i<50;i++)a.play('note',4);assert.equal(a.state().voices,24);a.toggle();const before=played.length;a.play('note',0);assert.equal(played.length,before);
  played.forEach(o=>o.onended());assert.equal(a.state().voices,0);
 }finally{global.window=oldWindow;global.localStorage=oldStorage;}});
test('every jelly sound is a recording that exists',()=>{assert.doesNotMatch(source,/createOscillator|createBuffer\(/);
 for(const [,name] of source.matchAll(/voice\('(\w+)'/g)){assert.ok(fs.existsSync(path.join(__dirname,'../../assets/sfx',name+'.mp3')),name);assert.ok(source.match(/const NAMES=\[.*?\]/)[0].includes("'"+name+"'"),name+' preloaded');}});
