// Mix of recorded and generated dog sounds. See village/SOUNDS.md and score/music.json.
// PupSounds.play("olive_bark") plays village/olive_bark.mp3 if app sound is on. Returns false when the file is missing,
// so callers can fall back to the old synth blip.
(() => {
"use strict";
const FILES=["olive_bark","olive_barkb","olive_whine","dough_bark","dough_yip","dough_pant","dough_chew","dough_yawn","dough_whine","dough_sneeze","roni_bark","roni_whine","roni_pant","cheddar_bark","cheddar_barkb","cheddar_pant"];
const BREED=["olive","dough","roni","cheddar"];
const cache={},last={};
function get(name){
  if(!FILES.includes(name))return null;
  if(!(name in cache)){const a=new Audio();a.preload="auto";a.src="village/"+name+".mp3";a.onerror=()=>{cache[name]=null;};cache[name]=a;}
  return cache[name];
}
function on(){
  // No saved preference means sound is on. If both reads fail, stay quiet.
  for(let i=0;i<2;i++)try{return localStorage.getItem("zizzan:sound")!=="0";}catch{}
  return false;
}
function play(name,{gap=0,volume=.8}={}){
  const a=get(name);if(!a)return false;
  if(!on())return true;
  const now=performance.now();if(now-(last[name]||0)<gap*1000)return true;
  last[name]=now;
  try{const c=a.cloneNode();c.volume=volume;c.play().catch(()=>{});}catch{}
  return true;
}
// One cooldown per pup, even when switching between two different recordings.
const turns=[0,0,0,0];
function bark(id,opts={}){
  const b=BREED[id];if(!b)return false;
  const now=performance.now();
  if(now-(last[b]??-Infinity)<1000*Math.max(.24,opts.gap||0))return true;
  last[b]=now;
  const alt=(id===0||id===3)&&(turns[id]++&1);
  return play(b+(alt?"_barkb":"_bark"),{...opts,gap:0});
}
window.PupSounds={play,bark,warm:()=>FILES.forEach(get)};
})();
