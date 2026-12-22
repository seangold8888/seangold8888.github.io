/* 재이의 수학놀이터 집중 음악: 느리고 가사 없는 녹음 곡(assets/bgm/math-focus.mp3)을 아주 작게 반복한다. */
(function (root) {
  "use strict";
  const URL="../assets/bgm/math-focus.mp3?v=1", LENGTH=25.4434, LEVEL={home:.3,quiz:.18,rest:0};
  function create(options){
    options=options||{};
    const Audio="AudioContext" in options?options.AudioContext:root.AudioContext||root.webkitAudioContext, Sfx=options.GameSfx||root.GameSfx;
    let ctx=null,kit=null,song=null,scene="home",on=false;
    function level(seconds){const want=song;if(want)want.ready.then(function(){if(song===want)want.volume(on?LEVEL[scene]||0:0,seconds);}).catch(function(){if(song===want)song=null;});}
    function ensure(){
      if(!Audio||!Sfx)return false;
      if(!ctx||ctx.state==="closed"){ctx=new Audio();song=null;kit=Sfx.create({ctx:function(){return ctx;},out:function(){return ctx.destination;},names:["sparkle"]});}
      if(!song)song=Sfx.loop(ctx,ctx.destination,URL,LENGTH,0,.1);
      return true;
    }
    function enable(nextScene){if(nextScene)scene=nextScene;if(!ensure())return false;on=true;if(ctx.state==="suspended")ctx.resume();level(1);return true;}
    function disable(){on=false;level(.3);}
    function setScene(nextScene){scene=nextScene||"rest";if(ctx&&on)level(.6);}
    function celebrate(){if(ctx&&on&&scene==="quiz")kit.play("sparkle",{vol:.3});}
    function status(){return{supported:!!(Audio&&Sfx),enabled:on,scene:scene,audioState:ctx?ctx.state:"none"};}
    return{enable:enable,disable:disable,setScene:setScene,celebrate:celebrate,status:status};
  }
  const api={LEVEL:LEVEL,create:create};
  if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.MathFocusMusic=api;
})(typeof window!=="undefined"?window:globalThis);
