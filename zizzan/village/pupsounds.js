// 12-14 Real dog sounds for the village (CC0 recordings from Freesound, see village/SOUNDS.md).
// PupSounds.play("olive_bark") plays village/olive_bark.mp3 if app sound is on. Returns false when the file is missing,
// so callers can fall back to the old synth blip.
(() => {
"use strict";
const FILES=["olive_bark","olive_whine","dough_bark","dough_yip","dough_pant","dough_chew","dough_yawn","dough_whine","dough_sneeze","roni_bark","roni_whine","roni_pant","cheddar_bark","cheddar_barkb","cheddar_pant"];
const BREED=["olive","dough","roni","cheddar"];
const cache={},last={};
function get(name){
  if(!FILES.includes(name))return null;
  if(!(name in cache)){const a=new Audio();a.preload="auto";a.src="village/"+name+".mp3";a.onerror=()=>{cache[name]=null;};cache[name]=a;}
  return cache[name];
}
function on(){try{return localStorage.getItem("zizzan:sound")!=="0";}catch{return true;}}
function play(name,{gap=0,volume=.8}={}){
  const a=get(name);if(!a)return false;
  if(!on())return true;
  const now=performance.now();if(now-(last[name]||0)<gap*1000)return true;
  last[name]=now;
  try{const c=a.cloneNode();c.volume=volume;c.play().catch(()=>{});}catch{}
  return true;
}
// One bark for pup id (pack order: 0 Olive, 1 Dough, 2 Roni, 3 Cheddar). Cheddar alternates two barks.
let flip=0;
function bark(id,opts){const b=BREED[id];if(!b)return false;return play(b==="cheddar"&&(flip++&1)?"cheddar_barkb":b+"_bark",opts);}
window.PupSounds={play,bark,warm:()=>FILES.forEach(get)};
})();
