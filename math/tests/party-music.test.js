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
 const songs=[],GameSfx={create:()=>({load(){},note(){}}),loop(ctx,out,url){const song={url,stopped:false,ready:Promise.resolve(true),stop(){song.stopped=true;}};songs.push(song);return song;}};
 const env={AudioContext:AC,GameSfx,document:{hidden:false,addEventListener:(n,f)=>docEvents[n]=f,removeEventListener:n=>delete docEvents[n]},addEventListener:(n,f)=>events[n]=f,removeEventListener:n=>delete events[n]};
 return {env,contexts,songs,events,docEvents,defer(){let resolve;pending=new Promise(r=>resolve=r);return resolve;}};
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
