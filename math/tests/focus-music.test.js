'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),Music=require('../focus-music.js');
function kit(){
  const songs=[],played=[];
  return{songs,played,create:()=>({play:name=>played.push(name)}),loop:(ctx,out,url,length,volume)=>{const song={url,length,level:volume,ready:Promise.resolve(true),volume(v){song.level=v;}};songs.push(song);return song;}};
}
class FakeAudio{constructor(){this.state='running';this.destination={};}resume(){return Promise.resolve();}}
const settle=()=>new Promise(done=>setImmediate(done));

test('focus music is a real recording, quieter while solving',()=>{
  const source=fs.readFileSync(path.join(__dirname,'../focus-music.js'),'utf8');
  assert.doesNotMatch(source,/createOscillator|createBuffer\(/);
  assert.ok(fs.existsSync(path.join(__dirname,'../../assets/bgm/math-focus.mp3')));
  assert.ok(Music.LEVEL.quiz<Music.LEVEL.home&&Music.LEVEL.rest===0);
});

test('music is opt-in, changes scene and stops cleanly',async()=>{
  const sfx=kit(),engine=Music.create({AudioContext:FakeAudio,GameSfx:sfx});
  assert.deepEqual(engine.status(),{supported:true,enabled:false,scene:'home',audioState:'none'});
  assert.equal(engine.enable('home'),true);await settle();
  assert.equal(sfx.songs.length,1);assert.equal(sfx.songs[0].level,Music.LEVEL.home);
  engine.setScene('quiz');await settle();assert.equal(sfx.songs[0].level,Music.LEVEL.quiz);
  engine.celebrate();assert.deepEqual(sfx.played,['sparkle']);
  engine.setScene('rest');await settle();assert.equal(sfx.songs[0].level,0);
  engine.setScene('home');engine.disable();await settle();assert.equal(engine.status().enabled,false);assert.equal(sfx.songs[0].level,0);
  engine.enable('home');await settle();assert.equal(sfx.songs.length,1,'the same song resumes instead of stacking');
});

test('unsupported browsers remain silent instead of failing',()=>{
  const engine=Music.create({AudioContext:null,GameSfx:kit()});
  assert.equal(engine.enable('home'),false);
  assert.equal(engine.status().enabled,false);
});
