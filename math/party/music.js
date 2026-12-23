(function(root){
'use strict';
// 재이의 생일 왈츠: 녹음 곡(assets/bgm/math-party.mp3)을 끊김 없이 반복한다. 켜기 단추를 눌러야만 나온다.
const URL='../../assets/bgm/math-party.mp3?v=1',LENGTH=28.3396;
function create(env,changed=()=>{}){
 let ctx=null,song=null,kit=null,generation=0;
 function stop(){generation++;const old=ctx;ctx=null;if(song)song.stop();song=null;if(old)try{const p=old.close();if(p&&p.catch)p.catch(()=>{});}catch(_){}changed(false);}
 async function start(){stop();const id=generation;const AC=env.AudioContext||env.webkitAudioContext,Sfx=env.GameSfx;if(!AC||!Sfx){changed(false,'이 브라우저에서는 음악을 켤 수 없어요.');return false;}
  try{ctx=new AC();await ctx.resume();if(id!==generation||!ctx)return false;
   kit=Sfx.create({ctx:()=>ctx,out:()=>ctx.destination,names:['note_marimba','note_harp','pop','unlock','fanfare','cheer']});kit.load();
   song=Sfx.loop(ctx,ctx.destination,URL,LENGTH,.5,.4);await song.ready;if(id!==generation||!ctx)return false;changed(true);return true;
  }catch(_){if(id===generation){stop();changed(false,'음악을 켜지 못했어요. 다시 눌러 주세요.');}return false;}
 }
 // opt: {gap 음 사이 초, at 시작 늦춤 초, kind 악기}. 안 주면 예전처럼 0.1초 간격.
 function effect(notes,opt){if(!ctx||!kit||ctx.state!=='running')return;opt=opt||{};notes.forEach((f,i)=>{const o={vol:.45,at:(opt.at||0)+i*(opt.gap||.1)};if(opt.kind)o.kind=opt.kind;kit.note(f,o);});}
 // 녹음 효과음 하나(assets/sfx). '음악 켜기'를 안 눌렀으면 effect 와 똑같이 무음이다.
 function sfx(name,o){if(!ctx||!kit||ctx.state!=='running')return;kit.play(name,o);}
 const hide=()=>{if(env.document.hidden)stop();};env.document.addEventListener('visibilitychange',hide);env.addEventListener('pagehide',stop);
 return {start,stop,effect,sfx,get playing(){return !!ctx;},destroy(){stop();env.document.removeEventListener('visibilitychange',hide);env.removeEventListener('pagehide',stop);}};
}
const api={create};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PartyMusic=api;
})(globalThis);
