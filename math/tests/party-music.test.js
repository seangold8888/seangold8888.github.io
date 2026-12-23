const {test}=require('node:test');
const assert=require('node:assert/strict');
const music=require('../party/music.js');
function fixture(){
 const events={},docEvents={},contexts=[];let pending=null;
 class AC{
  constructor(){this.currentTime=0;this.state='running';this.destination={};contexts.push(this);}
  resume(){return pending||Promise.resolve();}
  close(){this.state='closed';return Promise.resolve();}
 }
 const songs=[],played=[],notes=[],GameSfx={create:()=>({load(){},note(f,o){notes.push([f,o]);},play(n){played.push(n);}}),loop(ctx,out,url){const song={url,stopped:false,ready:Promise.resolve(true),stop(){song.stopped=true;}};songs.push(song);return song;}};
 const env={AudioContext:AC,GameSfx,document:{hidden:false,addEventListener:(n,f)=>docEvents[n]=f,removeEventListener:n=>delete docEvents[n]},addEventListener:(n,f)=>events[n]=f,removeEventListener:n=>delete events[n]};
 return {env,contexts,songs,played,notes,events,docEvents,defer(){let resolve;pending=new Promise(r=>resolve=r);return resolve;}};
}
test('birthday music is opt-in, plays the recorded waltz and closes on hide without automatic restart',async()=>{
 const f=fixture(),p=music.create(f.env);assert.equal(f.contexts.length,0);
 assert.equal(await p.start(),true);assert.equal(f.songs.length,1);assert.match(f.songs[0].url,/math-party\.mp3/);assert.equal(p.playing,true);
 f.env.document.hidden=true;f.docEvents.visibilitychange();assert.equal(f.contexts[0].state,'closed');assert.equal(f.songs[0].stopped,true);assert.equal(p.playing,false);
 f.env.document.hidden=false;f.docEvents.visibilitychange();assert.equal(p.playing,false);
 await p.start();f.events.pagehide();assert.equal(f.contexts[1].state,'closed');p.destroy();assert.deepEqual(f.events,{});
});
test('leaving while audio resume is pending cannot restart music',async()=>{
 const f=fixture(),resolve=f.defer(),p=music.create(f.env),started=p.start();p.stop();resolve();assert.equal(await started,false);assert.equal(f.songs.length,0);assert.equal(p.playing,false);
});
test('unsupported audio fails gracefully',async()=>{
 const f=fixture();delete f.env.AudioContext;const p=music.create(f.env);assert.equal(await p.start(),false);assert.equal(p.playing,false);
});
test('party sound effects stay silent until music is turned on, and go silent again when it stops',async()=>{
 const f=fixture(),p=music.create(f.env);
 p.sfx('fanfare');p.effect([440]);assert.deepEqual(f.played,[]);assert.deepEqual(f.notes,[]);
 await p.start();p.sfx('fanfare',{vol:.5});p.effect([440,494],{gap:.08,at:.2,kind:'harp'});p.effect([523,659]);
 assert.deepEqual(f.played,['fanfare']);
 assert.deepEqual(f.notes.map(n=>[n[0],Math.round(n[1].at*100),n[1].kind]),[[440,20,'harp'],[494,28,'harp'],[523,0,undefined],[659,10,undefined]]);
 p.stop();p.sfx('pop');p.effect([440]);assert.equal(f.played.length,1);assert.equal(f.notes.length,4);
});
