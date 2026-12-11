"use strict";
const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path");
const reading = require("../../assets/study/english-reading.js");
function target() {
  const listeners = {};
  return { listeners, addEventListener(n,f) { listeners[n]=f; }, removeEventListener(n,f) { if(listeners[n]===f) delete listeners[n]; },
    fire(n) { if (!this.disabled && listeners[n]) listeners[n](); } };
}
function node() {
  const classes = new Set();
  return Object.assign(target(), {children:[], textContent:"", disabled:false,
    appendChild(n) { this.children.push(n); }, setAttribute() {},
    classList:{ add:k=>classes.add(k), remove:k=>classes.delete(k), contains:k=>classes.has(k), toggle:(k,on)=>on?classes.add(k):classes.delete(k) } });
}
function setup(options={}) {
  let now=0, timerId=0, passes=0;
  const timers=new Map(), events=[], recognizers=[], audios=[], contexts=[], utterances=[], retries=[], gains=[], passInfo=[];
  let startFailures=options.startErrorOnce?1:0;
  const doc=Object.assign(target(),{hidden:false,createElement:node});
  class Recognition {
    constructor() { if(options.constructorError)throw Error('unavailable');recognizers.push(this); }
    start() { if(options.startError)throw Error('start');if(startFailures>0){startFailures--;const e=Error('busy');e.name='InvalidStateError';throw e;}events.push("start"); this.live=true; if(options.assertReleased)assert.ok(audios.every(a=>!a.src),'media src must be released before microphone start'); if(!options.neverStarts&&this.onstart)this.onstart(); }
    stop() { events.push("stop"); this.stopped=true; }
    end() { events.push("end");this.live=false; if(this.onend)this.onend(); }
    abort() {events.push("abort");this.live=false;}
  }
  // 소리는 Web Audio 로만 난다. 목은 동기 thenable 이라 기존 동기 검사를 그대로 쓴다.
  const settled=v=>({then(f){try{const r=f?f(v):v;return r&&r.then?r:settled(r);}catch(e){return failed(e);}},catch(){return this;}});
  const failed=e=>({then(f,r){return r?settled(r(e)):failed(e);},catch(r){return settled(r(e));}});
  let lastClip="";
  function fetchMock(url) {
    lastClip=url; events.push("load");
    if(options.rejectAudio) return settled({ok:false});
    return settled({ok:true,arrayBuffer:()=>settled({slice:()=>({}),byteLength:8})});
  }
  class Ctx {
    constructor(){this.state=options.suspended?"suspended":"running";this.destination={};this.currentTime=0;contexts.push(this);}
    resume(){this.state="running";return settled();}
    decodeAudioData(){return options.decodeFails?failed(Error("decode")):settled({duration:options.clipSeconds||1});}
    createBufferSource(){
      const src=lastClip;
      const nodeObj={src,buffer:null,playing:false,connect(){},onended:null,
        start(){assert.ok(recognizers.every(r=>!r.live),"praise cannot play while mic is live");this.playing=true;events.push("play:"+src);},
        stop(){this.playing=false;events.push("pause");}};
      audios.push(nodeObj);return nodeObj;
    }
    createGain(){const param={value:1,setValueAtTime(){},exponentialRampToValueAtTime(){}};const gain={gain:param,connect(){}};gains.push(gain);return gain;}
    createOscillator(){return {type:"",frequency:{value:0},connect(){},start(){events.push("chime")},stop(){}};}
    createDynamicsCompressor(){return {threshold:{value:0},knee:{value:0},ratio:{value:0},attack:{value:0},release:{value:0},connect(){}};}
    close(){this.closed=true;events.push("release");if(options.deferredClose)return {then:fn=>{this.finishClose=fn;}};return settled();}
  }
  const synth={ getVoices:()=>options.voices || [{lang:"ko-KR",localService:true},{lang:"en-US",localService:false},{name:"Samantha",lang:"en-US",localService:true}],
    speak(u) { assert.ok(recognizers.every(r=>!r.live)); events.push("speak:"+u.text);utterances.push(u); },
    cancel() {events.push("cancel");} };
  const env=Object.assign(target(),{document:doc,navigator:{onLine:true},isSecureContext:true,SpeechRecognition:Recognition,AudioContext:Ctx,fetch:fetchMock,
    SpeechSynthesisUtterance:class {constructor(text){this.text=text;}},speechSynthesis:synth,
    setTimeout(fn,delay) {timers.set(++timerId,{fn,at:now+delay});return timerId;},clearTimeout:id=>timers.delete(id)});
  if(options.noAudio){env.AudioContext=null;env.fetch=null;}
  function tick(ms) {
    const end=now+ms;
    while(true) {
      const entry=[...timers.entries()].filter(([,t])=>t.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];
      if(!entry)break; timers.delete(entry[0]);now=entry[1].at;entry[1].fn();
    }
    now=end;
  }
  function mount(sentence=reading.sentences[0], callbacks={}) {
    const container=node();
    const view=reading.mount(container,sentence,info=>{passes++;passInfo.push(info);},env,Object.assign({onRetry:w=>retries.push(w)},callbacks));
    return {container,view,mic:container.children[3].children[0],stop:container.children[3].children[1],status:container.children[4],words:container.children[1].children};
  }
  function result(text) {
    const result=Object.assign([{transcript:text}],{isFinal:true});
    recognizers.at(-1).onresult({results:[result]});
  }
  function interim(text) { recognizers.at(-1).onresult({results:[Object.assign([{transcript:text}],{isFinal:false})]}); }
  // The recognizer ends by itself (iOS at a pause): quiet restart, then SILENCE_MS with no new words.
  function pause() { recognizers.at(-1).end(); tick(150); tick(2500); }
  return {env,doc,events,recognizers,audios,contexts,utterances,retries,gains,timers,tick,mount,result,interim,pause,passInfo,passes:()=>passes};
}
test("first/retry praise pools, every third first-attempt pass and 100 nonrepeating draws",()=>{
  const session=reading.createFeedbackSession();
  const first=["excellent","perfect","awesome","wonderful"], retry=["great","verygood","youdidit","super"];
  for(let i=1;i<=100;i++) {
    const previous=session.lastClip, clip=reading.choosePraise(session,true,()=>0);
    assert.ok(i%3===0 ? clip==="threeinarow" : first.includes(clip));
    assert.notEqual(clip,previous);
  }
  for(let i=0;i<100;i++) {
    const previous=session.lastClip,clip=reading.choosePraise(session,false,()=>0);
    assert.ok(retry.includes(clip));assert.notEqual(clip,previous);assert.equal(session.streak,0);
  }
});
test("next question waits for asynchronous audio hardware release", () => {
 const s=setup({deferredClose:true}),v=s.mount();v.mic.fire('click');s.result('I like apples');s.recognizers[0].end();s.audios[0].onended();
 assert.equal(s.passes(),0);s.contexts[0].finishClose();assert.equal(s.passes(),1);
 v.view.destroy();const next=s.mount();next.mic.fire('click');assert.equal(s.recognizers.length,2);
});
test("Korean meaning stays hidden until the sentence is read correctly", () => {
 const s=setup({deferredClose:true}),v=s.mount(),meaning=v.container.children[2];
 assert.equal(meaning.className,"reading-meaning");
 assert.equal(meaning.hidden,true,"뜻은 읽기 전에 보이지 않아야 한다");
 v.mic.fire('click');s.result('I like apples');s.recognizers[0].end();
 assert.equal(meaning.hidden,false,"맞게 읽으면 칭찬과 함께 뜻이 보여야 한다");
 assert.equal(s.passes(),0,"뜻은 다음 문제로 넘어가기 전에 나타난다");
 v.view.destroy();
});
test("silent recovery closes the primed context and partial results remain watched", () => {
 const s=setup(),v=s.mount();v.mic.fire('click');
 s.recognizers[0].onresult({results:[Object.assign([{transcript:'I'}],{isFinal:false})]});
 s.tick(12000);assert.equal(s.contexts[0].closed,true);assert.equal(s.passes(),0);assert.equal(s.retries.length,0);
 s.tick(500);assert.equal(s.recognizers.length,2);
});

test("a recovered correct answer offers audible praise without overlapping the microphone", () => {
 const s=setup(),v=s.mount();v.mic.fire('click');s.tick(12000);s.tick(500);
 s.result('I like apples');s.recognizers.at(-1).end();s.tick(3000);
 assert.equal(s.passes(),0);assert.equal(s.audios.length,0);
 const listen=v.container.children[3].children.find(n=>n.className==='reading-praise-listen');assert(listen);listen.fire('click');
 assert.equal(s.audios.length,1);s.audios[0].onended();assert.equal(s.passes(),1);
 v.view.destroy();const next=s.mount();next.mic.fire('click');s.result('I like apples');s.recognizers.at(-1).end();assert.equal(s.audios.length,2);
});

test("iPad completes ten quiet turns, plays one completion praise, then rearms", async () => {
 const s=setup();Object.assign(s.env.navigator,{platform:'MacIntel',maxTouchPoints:5});let released=0,requested=0;
 s.env.navigator.mediaDevices={getUserMedia:()=>{requested++;return Promise.resolve({getTracks:()=>[{stop(){released++;}}]});}};
 for(let i=0;i<10;i++){
  const v=s.mount();v.mic.fire('click');await Promise.resolve();s.tick(350);
  assert(s.contexts.every(c=>c.closed),'no live speaker context during recognition');
  s.result('I like apples');s.recognizers.at(-1).end();s.tick(2000);assert.equal(s.passes(),i+1);
  assert.equal(s.contexts.length,0);assert.equal(s.audios.length,0);v.view.destroy();
 }assert.equal(requested,0);
 const container=node(),view=reading.mountCelebration(container,s.env);assert.equal(container.children[0].listeners.click,undefined);
 for(let i=0;i<20;i++)await Promise.resolve();assert.equal(s.audios.length,1);s.audios[0].onended();container.children[0].fire('click');assert.equal(s.audios.length,1);view.destroy();
 const next=s.mount();next.mic.fire('click');await Promise.resolve();s.tick(350);assert.equal(requested,1);assert.equal(released,1);next.view.destroy();
});
test("iPad wrong words stay visual and completion audio is cancelled on departure",async()=>{
 const s=setup();s.env.navigator.userAgent='iPad';const v=s.mount();v.mic.fire('click');s.result('I like bananas');s.recognizers[0].end();s.tick(5000);assert.equal(s.audios.length,0);assert.equal(s.contexts.length,0);v.view.destroy();
 const container=node(),celebration=reading.mountCelebration(container,s.env);celebration.destroy();for(let i=0;i<20;i++)await Promise.resolve();assert.equal(s.audios.length,0);assert(s.contexts.every(c=>c.closed));
});
test("iPhone stalls offer a gesture recovery immediately without timed restart loops",()=>{
 const s=setup({neverStarts:true});s.env.navigator.userAgent='iPhone';const v=s.mount();v.mic.fire('click');s.tick(30000);
 assert.equal(s.recognizers.length,1);assert.equal(s.contexts.length,0);assert.equal(s.passes(),0);
 assert(v.container.children[3].children.some(n=>n.className==='reading-recovery'&&!n.hidden));
});

test("Perfect uses the energetic replacement recording", () => {
  assert.equal(reading.praiseFile("perfect"), "assets/study/praise/perfect-v2.wav");
  assert.equal(reading.praiseFile("awesome"), "assets/study/praise/awesome.mp3");
});
test("retry list follows sentence order, deduplicates, caps three, omits wholeLine",()=>{
  assert.deepEqual(reading.retryWords("I see a red flower.", "I"),["see","a","red"]);
  assert.deepEqual(reading.retryWords("Go go red red blue.", "green"),["go","red","blue"]);
  assert.deepEqual(reading.retryWords("I like apples.", "I like apples and milk"),[]);
});

/* 소리는 Web Audio 로만 낸다. iOS Safari 는 <audio> 재생 뒤 음성 인식을 조용히
   멈추는 일이 있어(WebKit 321436), 재생이 끝나면 AudioContext 를 곧바로 닫는다. */
test("the microphone tap primes one silent context without loading or playing a clip", () => {
  const s = setup(), v = s.mount();
  v.mic.fire("click");
  assert.equal(s.audios.length, 0);
  assert.equal(s.contexts.length, 1);
  assert.equal(s.contexts[0].closed, undefined);
  assert.equal(s.events.filter(e => e === "load").length, 0);
  assert.ok(s.events.includes("start"));
});

test("praise waits for stop AND end, then releases the audio device before the next question", () => {
  const s = setup(), v = s.mount();
  v.mic.fire("click");
  s.result("I like apples");
  assert.equal(s.recognizers[0].stopped, true);
  assert.ok(!s.events.some(e => e.startsWith("play:")), "nothing plays while the recognizer is still ending");
  s.recognizers[0].end();
  const clip = s.audios[0];
  assert.match(clip.src, /assets\/study\/praise\/(?:[a-z]+\.mp3|perfect-v2\.wav)$/);
  assert.equal(clip.playing, true);
  assert.equal(s.contexts.length, 1, "praise reuses the context unlocked by the microphone tap");
  assert.ok(s.gains.some(g => g.gain.value === 1.28), "praise voice gets a clear volume lift");
  assert.equal(s.events.filter(e => e === "chime").length, 3, "a three-note victory chime starts with the voice");
  assert.ok(s.events.indexOf("stop") < s.events.indexOf("play:" + clip.src));
  assert.equal(s.passes(), 0);
  clip.onended(); s.tick(0);
  assert.equal(s.passes(), 1);
  assert.equal(s.contexts[0].closed, true, "the context is closed as soon as the clip ends");
  assert.ok(s.events.indexOf("release") > s.events.indexOf("play:" + clip.src));
});

test("a stale result from the previous recognizer cannot score, and the next question starts clean", () => {
  const s = setup(), v = s.mount();
  v.mic.fire("click");
  const late = s.recognizers[0].onresult;
  s.result("I like bananas");
  s.recognizers[0].end();
  const word = s.audios[0];
  assert.ok(word.src.endsWith("assets/study/words/apples.mp3"));
  assert.equal(v.status.textContent, "이렇게 읽어요 👂 apples");
  assert.ok(v.words[2].classList.contains("listening"));
  late({ results: [Object.assign([{ transcript: "I like apples" }], { isFinal: true })] });
  assert.equal(s.passes(), 0); assert.equal(s.retries.length, 1);
  word.onended(); s.tick(0);
  assert.equal(v.mic.disabled, false);
  assert.ok(!v.words[2].classList.contains("listening"));
  v.mic.fire("click");
  assert.equal(s.recognizers.length, 2);
  assert.equal(s.contexts.filter(c => !c.closed).length, 1, "only the new silent primed context remains open");
});

test("misread words play once each, in order, 400ms apart; interrupting stops the sound before the mic", () => {
  const s = setup(), v = s.mount({ text: "I see a red flower.", meaning: "꽃" });
  // 2 of 5 words heard: she may still be reading, so the take listens on quietly (restart + silence) before judging.
  v.mic.fire("click"); s.result("I hear"); s.recognizers[0].end(); s.tick(150); s.tick(2500);
  const plays = () => s.events.filter(e => e.startsWith("play:")).map(e => e.split("/").pop());
  assert.deepEqual(plays(), ["see.mp3"]);
  s.audios[0].onended(); s.tick(399); assert.deepEqual(plays(), ["see.mp3"]);
  s.tick(1); assert.deepEqual(plays(), ["see.mp3", "a.mp3"]);
  assert.equal(v.status.textContent, "이렇게 읽어요 👂 a");
  v.stop.fire("click");
  assert.equal(s.recognizers.length, 3);
  assert.ok(s.events.lastIndexOf("pause") < s.events.lastIndexOf("start"));
  assert.equal(s.contexts.filter(c => !c.closed).length, 1, "the interrupted sound closes before one fresh silent context is primed");
  s.tick(5000); assert.deepEqual(plays(), ["see.mp3", "a.mp3"]);
});

test("wholeLine mistakes stay silent and a blocked or broken clip never traps the question", () => {
  const x = setup(), y = x.mount();
  y.mic.fire("click"); x.result("I like apples and milk"); x.recognizers[0].end();
  assert.ok(!x.events.some(e => e.startsWith("play:")));
  assert.equal(y.status.textContent, "문장에 있는 말만 읽어 주세요");
  assert.equal(y.mic.disabled, false);
  for (const options of [{ noAudio: true }, { rejectAudio: true }, { decodeFails: true }]) {
    const s = setup(options), v = s.mount();
    v.mic.fire("click"); s.result("I like apples"); s.recognizers[0].end();
    assert.ok(v.status.children.some(n => n.className === "reading-praise"), JSON.stringify(options));
    assert.equal(s.passes(), 0);
    s.tick(1800);
    assert.equal(s.passes(), 1, "text-only praise still moves on: " + JSON.stringify(options));
    assert.ok(s.contexts.every(c => c.closed));
  }
});

test("a suspended context is resumed, and every praise clip plays to its ended event", () => {
  const s = setup({ suspended: true, clipSeconds: 3 }), v = s.mount();
  v.mic.fire("click"); s.result("I like apples"); s.tick(100); s.recognizers[0].end();
  const clip = s.audios[0];
  assert.equal(s.contexts[0].state, "running");
  s.tick(1800); assert.equal(s.passes(), 0, "no fixed cap cuts the clip short");
  s.tick(2500); assert.equal(s.passes(), 0);
  clip.onended(); assert.equal(s.passes(), 1);
  assert.equal(clip.onended, null, "the handler is dropped so a late end cannot fire twice");
  s.tick(9000); assert.equal(s.passes(), 1);
  assert.equal(s.recognizers.length, 1, "praise never opens a microphone by itself");
});

test("three first-try passes reach the dedicated clip; a stalled clip still frees the question", () => {
  const s = setup();
  for (let i = 1; i <= 3; i++) {
    const v = s.mount(); v.mic.fire("click"); s.result("I like apples"); s.recognizers.at(-1).end();
    const clip = s.audios.at(-1);
    assert.equal(clip.src.endsWith("threeinarow.mp3"), i === 3, "pass " + i);
    if (i === 3) { s.tick(20000); assert.equal(s.passes(), 3, "a clip that never ends still frees the question"); }
    else { clip.onended(); s.tick(0); }
    v.view.destroy();
  }
});

test("hiding the page cancels the sound and destroy invalidates delayed ends", () => {
  for (const success of [false, true]) {
    const s = setup(), v = s.mount();
    v.mic.fire("click"); s.result(success ? "I like apples" : "I like bananas"); s.recognizers[0].end();
    s.doc.hidden = true; s.doc.fire("visibilitychange"); s.tick(5000);
    assert.ok(s.contexts.every(c => c.closed));
    assert.equal(s.recognizers.length, 1);
    assert.equal(s.passes(), success ? 1 : 0);
    v.view.destroy(); assert.deepEqual(Object.keys(s.doc.listeners), []); assert.deepEqual(Object.keys(s.env.listeners), []);
  }
  const s = setup(), v = s.mount();
  v.mic.fire("click"); s.result("I like apples"); const late = s.recognizers[0].onend;
  v.view.destroy(); late(); s.tick(5000);
  assert.equal(s.passes(), 0); assert.ok(!s.events.some(e => e.startsWith("play:")));
});

/* 소리를 낸 뒤 마이크가 먹통이 되는 기기(iOS WebKit 321436)에서, 아이가 아무것도
   누르지 않아도 스스로 소리를 끄고 마이크를 다시 켠다. 오답으로 세지 않는다. */
test("a microphone that never starts turns the sound off by itself and restarts", () => {
  const s = setup({ neverStarts: true }), v = s.mount();
  v.mic.fire("click");
  s.tick(12000);
  assert.match(v.status.textContent, /소리를 잠깐 끄고 마이크를 다시 켰어요/);
  assert.equal(s.retries.length, 0, "a dead microphone is never a reading mistake");
  assert.equal(s.passes(), 0);
  s.tick(500);
  assert.equal(s.recognizers.length, 2, "it restarts without asking the child");
  assert.ok(!v.container.children[3].children.some(n => n.className === "reading-recovery"), "no button yet");
});

test("automatic silent recovery is temporary and the next question celebrates again", () => {
  const s = setup({ neverStarts: true }), v = s.mount();
  v.mic.fire("click"); s.tick(12500);
  v.view.destroy();
  const w = s.mount();
  w.mic.fire("click");
  s.result("I like apples"); s.recognizers.at(-1).end();
  const clip = s.audios.at(-1);
  assert.ok(clip && clip.src.includes("/praise/"), "a fresh question retries recorded praise");
  assert.ok(w.status.children.some(n => n.className === "reading-praise"), "the praise is still shown");
  clip.onended();
  assert.equal(s.passes(), 1, "the question moves on after the full praise");
});

test("after two silent retries the child is offered the recovery button", () => {
  const s = setup({ neverStarts: true }), v = s.mount();
  v.mic.fire("click");
  s.tick(12500);             // 1) 자동으로 소리 끄고 다시 켜기
  s.tick(4500); s.tick(500); // 2) 조용히 재시도 1
  s.tick(4500); s.tick(500); // 3) 조용히 재시도 2
  s.tick(4500);              // 4) 그래도 안 되면 버튼
  const recover = v.container.children[3].children.find(n => n.className === "reading-recovery");
  assert.ok(recover, "the button appears only after the quiet retries");
  assert.match(v.status.textContent, /마이크 다시 켜기/);
  assert.equal(s.passes(), 0); assert.equal(s.retries.length, 0);
});

test("the recovery button asks for the microphone once, closes the track and starts a fresh recognizer", async () => {
  const s = setup({ neverStarts: true }), v = s.mount();
  let requests = 0, closed = 0;
  s.env.navigator.mediaDevices = { getUserMedia: () => { requests++; return Promise.resolve({ getTracks: () => [{ stop() { closed++; } }] }); } };
  v.mic.fire("click");
  s.tick(12500); s.tick(4500); s.tick(500); s.tick(4500); s.tick(500); s.tick(4500);
  const recover = v.container.children[3].children.find(n => n.className === "reading-recovery");
  recover.fire("click"); recover.fire("click");
  assert.equal(requests, 1, "a double tap still asks once");
  await Promise.resolve(); assert.equal(closed, 1, "the primed track is stopped immediately");
  s.tick(350);
  const started = s.recognizers.length;
  s.recognizers.at(-1).onstart && s.recognizers.at(-1).onstart();
  assert.ok(started >= 2);
});

test("a denied recovery leaves the controls usable and never scores a mistake", async () => {
  const s = setup({ neverStarts: true }), v = s.mount();
  s.env.navigator.mediaDevices = { getUserMedia: () => Promise.reject(Error("denied")) };
  v.mic.fire("click");
  s.tick(12500); s.tick(4500); s.tick(500); s.tick(4500); s.tick(500); s.tick(4500);
  v.container.children[3].children.find(n => n.className === "reading-recovery").fire("click");
  await Promise.resolve();
  assert.equal(v.mic.disabled, false, "the child can tap the microphone again");
  assert.equal(s.passes(), 0); assert.equal(s.retries.length, 0);
});

test("empty ends and every microphone error expose recovery and a non-scoring alternative",()=>{
 for(const error of [null,'no-speech','aborted','network','not-allowed','audio-capture','service-not-allowed','language-not-supported']){
  const s=setup(),v=s.mount(undefined,{onUnavailable(){}});v.mic.fire('click');
  const quiet=error===null||error==='no-speech'||error==='aborted';
  for(let round=0;round<10;round++){
   const r=s.recognizers.at(-1),before=s.recognizers.length;
   if(error)r.onerror({error});else r.end();
   s.tick(200);if(s.recognizers.length===before)break;
  }
  assert.equal(s.recognizers.length,quiet?1+reading.limits.maxRestarts:1,'quiet restarts: '+error);
  assert.equal(v.container.children[3].children[2].hidden,false,String(error));
  assert.match(v.status.textContent,/틀린 게 아니에요/);assert.doesNotMatch(v.status.textContent,/틀렸어요/);
  assert(v.container.children[3].children.some(n=>n.className==='reading-recovery'&&!n.hidden));
  assert.equal(v.mic.disabled,false);assert.equal(s.passes(),0);assert.equal(s.retries.length,0);
  assert(v.words.every(w=>!w.classList.contains('retry')));assert(s.contexts.every(c=>c.closed));
 }
});

test("confirmed prefixes survive a natural pause, but interim words cannot pass",()=>{
 const s=setup({noAudio:true}),v=s.mount();v.mic.fire('click');s.result('I like');s.pause();
 assert.equal(v.mic.textContent,'🎤 이어 읽기');assert.equal(s.retries.length,0);
 v.mic.fire('click');s.recognizers[2].onresult({results:[Object.assign([{transcript:'apples'}],{isFinal:false})]});
 assert.equal(s.passes(),0);s.result('apples');s.recognizers[2].end();s.tick(2000);assert.equal(s.passes(),1);
});

test("a full restart supersedes the prefix; missing and wrong remaining words never pass",()=>{
 for(const text of ['I like apples','bananas','']){
  const s=setup({noAudio:true}),v=s.mount();v.mic.fire('click');s.result('I like');s.pause();v.mic.fire('click');
  if(text)s.result(text);s.recognizers.at(-1).end();s.tick(5000);assert.equal(s.passes(),text==='I like apples'?1:0,text);
 }
});

test("continuation belongs only to the same mounted question",()=>{
 const s=setup({noAudio:true}),v=s.mount();v.mic.fire('click');s.result('I like');s.recognizers[0].end();v.view.destroy();
 const next=s.mount();next.mic.fire('click');s.result('apples');s.recognizers[1].end();s.tick(2000);assert.equal(s.passes(),0);
});

test("manual completion flushes the pending final result instead of aborting it",()=>{
 const s=setup({noAudio:true}),v=s.mount();v.mic.fire('click');
 s.recognizers[0].onresult({results:[Object.assign([{transcript:'I like apples'}],{isFinal:false})]});
 v.stop.fire('click');assert(s.events.includes('stop'));assert(!s.events.includes('abort'));
 assert.equal(v.stop.disabled,true);s.result('I like apples');s.recognizers[0].end();s.tick(2000);assert.equal(s.passes(),1);
});

test("a manual completion with no end event is bounded and never awards a guessed pass",()=>{
 const s=setup(),v=s.mount(undefined,{onUnavailable(){}});v.mic.fire('click');v.stop.fire('click');s.tick(2500);
 assert.equal(v.mic.disabled,false);assert.equal(s.passes(),0);assert.equal(s.retries.length,0);
 assert.equal(v.container.children[3].children[2].hidden,false);
});

test("hidden, offline, stopped and disposed views cancel a queued automatic restart",()=>{
 for(const action of ['hidden','offline','stopped','disposed']){
  const s=setup({neverStarts:true}),v=s.mount();v.mic.fire('click');s.tick(12000);
  if(action==='hidden'){s.doc.hidden=true;s.doc.fire('visibilitychange');}
  else if(action==='offline'){s.env.navigator.onLine=false;s.env.fire('offline');}
  else if(action==='stopped')v.view.stop();else v.view.destroy();
  s.tick(60000);assert.equal(s.recognizers.length,1,action);assert.equal(s.passes(),0);
 }
});

test("old scheduled restarts cannot interrupt a new manual attempt",()=>{
 const s=setup({neverStarts:true}),v=s.mount();v.mic.fire('click');s.tick(12000);v.mic.fire('click');
 s.tick(500);assert.equal(s.recognizers.length,2);assert.equal(s.recognizers[1].live,true);
});

test("a slow reader is not cut off at the old 25-second limit",()=>{
 const s=setup({noAudio:true}),v=s.mount();v.mic.fire('click');
 for(let i=0;i<3;i++){s.tick(10000);s.recognizers[0].onresult({results:[Object.assign([{transcript:'I like'}],{isFinal:false})]});}
 assert.equal(s.recognizers[0].live,true);s.result('I like apples');s.recognizers[0].end();s.tick(2000);assert.equal(s.passes(),1);
});

test("an interim tail keeps a final mismatch from prematurely stopping recognition",()=>{
 const s=setup({noAudio:true}),v=s.mount();v.mic.fire('click');
 s.recognizers[0].onresult({results:[Object.assign([{transcript:'I hate'}],{isFinal:true}),Object.assign([{transcript:'apples'}],{isFinal:false})]});
 assert.equal(s.recognizers[0].live,true);assert.equal(s.retries.length,0);
 s.result('I like apples');s.recognizers[0].end();s.tick(2000);assert.equal(s.passes(),1);
});

test("constructor and startup exceptions release the speaker and expose a non-scoring alternative",()=>{
 for(const options of [{constructorError:true},{startError:true}]){
  const s=setup(options),v=s.mount(undefined,{onUnavailable(){}});v.mic.fire('click');
  assert.equal(v.container.children[3].children[2].hidden,false);assert.equal(v.mic.disabled,false);
  assert(s.contexts.every(c=>c.closed));assert.equal(s.passes(),0);assert.equal(s.retries.length,0);
 }
});

test("a late permission grant closes its track even after recovery timeout and disposal",async()=>{
 const s=setup(),v=s.mount(undefined,{onUnavailable(){}});let resolve,closed=0;
 s.env.navigator.mediaDevices={getUserMedia:()=>new Promise(r=>{resolve=r;})};
 v.mic.fire('click');s.recognizers[0].onerror({error:'audio-capture'});
 v.container.children[3].children.find(n=>n.className==='reading-recovery').fire('click');
 s.tick(8000);v.view.destroy();resolve({getTracks:()=>[{stop(){closed++;}}]});await Promise.resolve();s.tick(60000);
 assert.equal(closed,1);assert.equal(s.recognizers.length,1);assert.equal(s.passes(),0);
});

test("a transient service error preserves confirmed prefix for an explicit retry",()=>{
 const s=setup({noAudio:true}),v=s.mount();v.mic.fire('click');s.result('I like');
 s.recognizers[0].onerror({error:'network'});v.mic.fire('click');s.result('apples');s.recognizers[1].end();s.tick(2000);
 assert.equal(s.passes(),1);assert.equal(s.retries.length,0);
});

test("recognizer alternatives can pass; display uses the first guess; session shape is stable", () => {
  assert.deepEqual(reading.alternativeTexts([["the board", "the bird"], ["can fly", "can fry"]]), ["the board can fly", "the bird can fly", "the board can fry"]);
  assert.equal(reading.anyMatches("The bird can fly.", [["the boat", "the bird"], ["can fly"]]), true);
  assert.equal(reading.anyMatches("The bird can fly.", [["the boat", "the bike"], ["can fly"]]), false);
  const s = setup(), v = s.mount({ text: "The bird can fly.", meaning: "새" });
  v.mic.fire("click");
  assert.equal(s.recognizers[0].maxAlternatives, 5);
  s.recognizers[0].onresult({ results: [Object.assign([{ transcript: "the boat can fly" }, { transcript: "the bird can fly" }], { isFinal: true })] });
  assert.equal(s.recognizers[0].stopped, true);
  assert.ok(v.status.children.some(n => n.className === "reading-praise"));
  const session = reading.createFeedbackSession();
  assert.deepEqual(Object.keys(session).sort(), ["autoRetries", "lastClip", "log", "silent", "streak"]);
});

test("the hub clears stale permanent silence and the worker precaches every clip", () => {
  const sw = require("../../sw.js"), html = fs.readFileSync(path.join(__dirname, "../../game/index.html"), "utf8");
  assert.equal(sw.CACHE_VERSION, "v360");
  assert.ok(sw.CORE_SHELL.includes("./assets/study/english-reading.js?v=26"));
  assert.ok(sw.CORE_SHELL.includes("./assets/study/praise/perfect-v2.wav"));
  assert.match(html, /english-reading\.js\?v=26/);
  assert.match(html, /removeItem\('hub2_reading_silent'\)/);
  assert.doesNotMatch(html, /setItem\('hub2_reading_silent'/);
  assert.match(html, /silent: readingSilent/);
  assert.doesNotMatch(html, /readingSilent\s*=\s*true/);
  const clips = sw.CORE_SHELL.filter(p => p.includes("/praise/"));
  assert.equal(clips.length, 9);
  for (const clip of clips) assert.ok(fs.statSync(path.join(__dirname, "../..", clip)).size > 0);
  const words = sw.CORE_SHELL.filter(p => p.includes("/words/"));
  // 영어 읽기 관문 단어 431개 + 말해 봐! 영단어 그림 카드에만 쓰는 단어(12-06)
  const sayit = require("../../sayit/words.js").cards.map(c => "./assets/study/words/" + (c.clip || c.word) + ".mp3");
  const want = new Set(Object.keys(reading.wordClips).map(w => "./assets/study/words/" + w + ".mp3").concat(sayit));
  assert.equal(Object.keys(reading.wordClips).length, 431);
  assert.equal(words.length, want.size);
  for (const w of want) assert.ok(words.includes(w), w);
  const source = fs.readFileSync(path.join(__dirname, "../../assets/study/english-reading.js"), "utf8");
  assert.doesNotMatch(source, /speechSynthesis|SpeechSynthesisUtterance|new Audio|MediaRecorder|localStorage|sessionStorage/);
  assert.match(source, /AudioContext/);
});

test("offline praise reads static precache for full and Safari byte-range requests", async () => {
  const sw = require("../../sw.js"), originalCaches = global.caches, originalFetch = global.fetch;
  const bytes = fs.readFileSync(path.join(__dirname, "../../assets/study/praise/threeinarow.mp3"));
  const url = "http://localhost/assets/study/praise/threeinarow.mp3";
  global.caches = { open: async name => ({ match: async request => name === sw.STATIC_CACHE && request.url === url ? new Response(bytes, { status: 200, headers: { "Content-Type": "audio/mpeg" } }) : undefined }) };
  global.fetch = async () => { throw Error("offline"); };
  try {
    const full = await sw.handleAudioRequest(new Request(url), { waitUntil() { throw Error("network warmup unexpected"); } });
    assert.equal(full.status, 200); assert.equal((await full.arrayBuffer()).byteLength, bytes.length);
    const partial = await sw.handleAudioRequest(new Request(url, { headers: { Range: "bytes=0-31" } }), { waitUntil() { throw Error("network warmup unexpected"); } });
    assert.equal(partial.status, 206); assert.equal(partial.headers.get("Content-Range"), "bytes 0-31/" + bytes.length);
    assert.deepEqual(Buffer.from(await partial.arrayBuffer()), bytes.subarray(0, 32));
  } finally { global.caches = originalCaches; global.fetch = originalFetch; }
});

/* ---- 2026-11 인식 오류 개선: 한 번 누름 안에서 조용히 다시 듣기 · 오류는 시도가 아님 · 세 번이면 통과 ---- */
test("a recognizer that ends at a pause restarts quietly and merges both segments in order",()=>{
 const s=setup(),v=s.mount();v.mic.fire('click');
 s.result('I like');s.recognizers[0].end();
 assert.equal(s.recognizers.length,1,'restart waits a moment for the old session to let go');
 assert.equal(v.mic.disabled,true,'the same press keeps going');assert.equal(v.stop.disabled,false);
 assert.match(v.status.textContent,/이어서 읽어/);assert.equal(s.retries.length,0);
 assert.ok(v.words.every(w=>!w.classList.contains('retry')));
 s.tick(150);assert.equal(s.recognizers.length,2);assert.equal(s.recognizers[1].live,true);
 s.result('apples');
 assert.ok(v.status.children.some(n=>n.className==='reading-praise'));
 s.recognizers[1].end();s.audios[0].onended();s.tick(0);assert.equal(s.passes(),1);assert.equal(s.retries.length,0);
});
test("iOS-style interim-only segments are sealed when the recognizer ends, then merged",()=>{
 const s=setup(),v=s.mount({text:"The bird can fly.",meaning:"새"});v.mic.fire('click');
 s.interim('the bird');s.recognizers[0].end();s.tick(150);
 s.interim('can fly');assert.equal(s.passes(),0,'interim words never pass while she is reading');
 s.recognizers[1].end();
 assert.ok(v.status.children.some(n=>n.className==='reading-praise'),'the ended segment counts');
});
test("no-speech or aborted before she starts reading is retried quietly, then a full reading passes",()=>{
 for(const error of ['no-speech','aborted']){
  const s=setup(),v=s.mount();v.mic.fire('click');
  s.recognizers[0].onerror({error});s.tick(150);
  assert.equal(s.recognizers.length,2,error);assert.equal(v.mic.disabled,true);
  s.result('I like apples');s.recognizers[1].end();s.audios[0].onended();s.tick(0);
  assert.equal(s.passes(),1,error);assert.equal(s.retries.length,0);
 }
});
test("silence after a quiet restart ends the take as 이어 읽기, never as a mistake",()=>{
 const s=setup({noAudio:true}),v=s.mount({text:"I see a red flower.",meaning:"꽃"});v.mic.fire('click');
 s.result('I see a');s.recognizers[0].end();s.tick(150);s.tick(2499);
 assert.equal(s.recognizers[1].live,true,'still listening just before 2.5s');
 s.tick(1);
 assert.equal(v.mic.textContent,'🎤 이어 읽기');assert.equal(s.retries.length,0);assert.equal(v.mic.disabled,false);
 assert.ok(v.words.every(w=>!w.classList.contains('retry')));
});
test("다 읽었어요 during the restart gap checks what was read right away",()=>{
 const s=setup({noAudio:true}),v=s.mount();v.mic.fire('click');s.result('I like');s.recognizers[0].end();
 v.stop.fire('click');assert.equal(v.mic.textContent,'🎤 이어 읽기');s.tick(5000);assert.equal(s.recognizers.length,1);
});
test("quiet restarts stop at the window limit for the sentence length",()=>{
 const s=setup({noAudio:true}),v=s.mount();v.mic.fire('click');s.result('I');
 s.tick(reading.limits.windowBaseMs+3*reading.limits.windowPerWordMs);
 s.recognizers.at(-1).end();s.tick(200);
 assert.equal(s.recognizers.length,1,'window closed: no restart');assert.equal(v.mic.textContent,'🎤 이어 읽기');
});
test("permission denied shows the parent guide once, never scores and never auto-passes",()=>{
 const s=setup();s.env.navigator.userAgent='Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X)';
 const texts=[];
 for(let i=0;i<4;i++){
  const v=s.mount(undefined,{onUnavailable(){}});v.mic.fire('click');s.recognizers.at(-1).onerror({error:'not-allowed'});
  texts.push(v.status.textContent);assert.equal(v.mic.disabled,false);
  assert.equal(v.container.children[3].children[2].hidden,false,'other questions stay available');
  v.view.destroy();
 }
 assert.match(texts[0],/설정 → Safari → 마이크/);assert.match(texts[0],/틀린 게 아니에요/);
 assert.doesNotMatch(texts[1],/설정/,'the long guide appears only once');
 assert.equal(s.passes(),0);assert.equal(s.retries.length,0);
 const one=setup(),w=one.mount(undefined,{onUnavailable(){}});
 for(let i=0;i<3;i++){w.mic.fire('click');one.recognizers.at(-1).onerror({error:'not-allowed'});}
 assert.equal(one.passes(),0,'a blocked microphone is not a free pass');one.tick(5000);assert.equal(one.passes(),0);
});
test("InvalidStateError on start gets one immediate fresh recognizer",()=>{
 const s=setup({startErrorOnce:true}),v=s.mount();v.mic.fire('click');
 assert.equal(s.recognizers.length,2);assert.equal(s.recognizers[1].live,true);
 s.result('I like apples');s.recognizers[1].end();s.audios[0].onended();s.tick(0);assert.equal(s.passes(),1);
});
test("stuck protection: third try at 2 of 3 words passes gently; below the bar it does not",()=>{
 const s=setup(),v=s.mount();
 for(let i=0;i<2;i++){v.mic.fire('click');s.result('I like bananas');s.recognizers.at(-1).end();s.audios.at(-1).onended();s.tick(1000);}
 assert.equal(s.passes(),0);assert.equal(s.retries.length,2);
 v.mic.fire('click');s.result('I like bananas');s.recognizers.at(-1).end();
 const praise=v.status.children.find(n=>n.className==='reading-praise');
 assert.ok(praise);assert.equal(praise.textContent,'⭐ 잘 읽었어요! 다음으로 가요');
 assert.equal(v.container.children[2].hidden,false,'the meaning appears with the praise');
 assert.ok(v.words.every(w=>!w.classList.contains('retry')));
 assert.equal(s.passes(),0,'praise plays to the end first');
 s.audios.at(-1).onended();s.tick(0);
 assert.equal(s.passes(),1);assert.deepEqual(s.passInfo,[{gentle:true}]);
 assert.ok(!s.events.some(e=>e.endsWith('words/apples.mp3')&&s.events.lastIndexOf(e)>s.events.lastIndexOf('start')),'no word clips on the gentle pass');
 const low=setup(),w=low.mount(undefined,{onUnavailable(){}});
 for(let i=0;i<4;i++){w.mic.fire('click');low.result('you like bananas');low.recognizers.at(-1).end();low.tick(12000);}
 assert.equal(low.passes(),0,'1 of 3 words is not enough');
 assert.equal(w.container.children[3].children[2].hidden,false,'after three tries the alternative is offered');
});
test("device-error presses never count as reading tries, but three of them with nothing heard pass gently",()=>{
 const mixed=setup(),m=mixed.mount();
 m.mic.fire('click');mixed.recognizers.at(-1).onerror({error:'network'});
 for(let i=0;i<2;i++){m.mic.fire('click');mixed.result('I like bananas');mixed.recognizers.at(-1).end();mixed.audios.at(-1).onended();mixed.tick(1000);}
 assert.equal(mixed.passes(),0);assert.ok(!m.status.children.some(n=>n.className==='reading-praise'),'two reading tries + one network error is not yet three tries');
 m.mic.fire('click');mixed.result('I like bananas');mixed.recognizers.at(-1).end();
 assert.ok(m.status.children.some(n=>n.className==='reading-praise'),'the third reading try passes');
});
test("stuck protection counts presses that ended in device errors, not silence",()=>{
 const s=setup(),v=s.mount();
 for(let i=0;i<3;i++){v.mic.fire('click');s.recognizers.at(-1).onerror({error:'network'});}
 assert.ok(v.status.children.some(n=>n.className==='reading-praise'),'three network failures never trap her');
 s.recognizers.at(-1).end();s.audios.at(-1).onended();s.tick(0);assert.equal(s.passes(),1);assert.deepEqual(s.passInfo,[{gentle:true}]);assert.equal(s.retries.length,0);
 const quiet=setup(),w=quiet.mount();
 for(let i=0;i<3;i++){
  w.mic.fire('click');
  for(let round=0;round<10;round++){const r=quiet.recognizers.at(-1),before=quiet.recognizers.length;r.onerror({error:'no-speech'});quiet.tick(200);if(quiet.recognizers.length===before)break;}
 }
 assert.equal(quiet.passes(),0,'tapping without reading never passes');
});
test("diagnostics keep codes and scores only, survive a reload and stay at 30 lines",()=>{
 const saved={};const store={getItem:k=>k in saved?saved[k]:null,setItem:(k,v)=>{saved[k]=String(v);}};
 const s=setup(),v=s.mount({text:"The bird can fly.",meaning:"새"},{diagnostics:store});
 for(let i=0;i<12;i++){v.mic.fire('click');s.result('the cat can swim');s.recognizers.at(-1).end();s.tick(12000);}
 const lines=JSON.parse(saved.hub2_reading_diag);
 assert.ok(lines.length<=30&&lines.length>=20);
 assert.ok(lines.some(l=>/ try wrong read \d+ device 0 best 2\/4/.test(l)));assert.ok(lines.some(l=>/ take segs 1 restarts 0 covered 2\/4/.test(l)));
 assert.doesNotMatch(saved.hub2_reading_diag,/cat|swim|bird|fly/i,'never the recognised or expected words');
 const again=setup();again.env.location={search:'?readinglog=1'};
 const view=again.mount(undefined,{diagnostics:store});const logNode=view.container.children.find(n=>n.className==='reading-log');
 assert.ok(logNode);assert.match(logNode.textContent,/try wrong read \d+/,'a reload still shows what failed before');
});
test("no speech synthesis anywhere in the reading module or its pages",()=>{
 for(const rel of ["../../assets/study/english-reading.js","../../game/index.html","../../wonder/app.js","../../wonder/index.html","../../sayit/game.js"]){
  const source=fs.readFileSync(path.join(__dirname,rel),"utf8");
  assert.doesNotMatch(source,/speechSynthesis\.speak|new SpeechSynthesisUtterance/,rel);
 }
});
// 2026-11-15 현장 보고: '먼저 듣기' 뒤 첫 읽기가 잘 안 된다. 듣기 소리가 장치를 놓은 뒤에만 마이크를 켠다.
test("iPad: mic tap after the listen clip rearms the microphone before recognition, once",async()=>{
 const saved={};const store={getItem:k=>k in saved?saved[k]:null,setItem:(k,v)=>{saved[k]=String(v);}};
 const s=setup();Object.assign(s.env.navigator,{platform:'MacIntel',maxTouchPoints:5});let requested=0,released=0;
 s.env.navigator.mediaDevices={getUserMedia:()=>{requested++;return Promise.resolve({getTracks:()=>[{stop(){released++;}}]});}};
 const v=s.mount(undefined,{diagnostics:store});
 const listenCtx={state:'running'};reading.noteListen(s.env,{phase:'start',ctx:listenCtx});listenCtx.state='closed';reading.noteListen(s.env,{phase:'end',ctx:listenCtx});
 v.mic.fire('click');assert.equal(requested,1,'getUserMedia is asked inside the tap');assert.equal(s.recognizers.length,0,'no recognition before the rearm');
 await Promise.resolve();await Promise.resolve();assert.equal(released,1,'rearm stream closed at once');s.tick(350);
 assert.equal(s.recognizers.length,1);s.result('I like bananas');s.recognizers[0].end();s.tick(5000);
 v.mic.fire('click');await Promise.resolve();s.tick(350);assert.equal(requested,1,'only the first tap after listening rearms');assert.equal(s.recognizers.length,2);
 s.result('I like apples');s.recognizers[1].end();s.tick(3000);assert.equal(s.passes(),1);
 const lines=JSON.parse(saved.hub2_reading_diag);assert.ok(lines.some(l=>/listen-mic ctx closed end \d+ms ios/.test(l)));assert.ok(lines.some(l=>/recovery-tap/.test(l)));
 v.view.destroy();
});
test("desktop: mic tap right after the listen clip waits for its context to close, then starts",async()=>{
 const s=setup(),v=s.mount();let finish;const ctx={state:'running'};
 reading.noteListen(s.env,{phase:'start',ctx});reading.noteListen(s.env,{phase:'end',ctx,closing:{then(fn){finish=()=>{ctx.state='closed';fn();};}}});
 v.mic.fire('click');assert.equal(s.recognizers.length,0,'not while the clip context is still open');assert.equal(v.mic.disabled,true,'double tap is ignored while settling');
 v.mic.fire('click');await Promise.resolve();finish();for(let i=0;i<6;i++)await Promise.resolve();s.tick(reading.listenSettle.ms+60);assert.equal(s.recognizers.length,1,'starts after close + settle');
 s.result('I like apples');s.recognizers[0].end();s.audios.at(-1).onended();assert.equal(s.passes(),1);v.view.destroy();
});
test("desktop: a close that never resolves still starts the mic within the settle cap; leaving cancels it",()=>{
 const s=setup(),v=s.mount();const ctx={state:'running'};
 reading.noteListen(s.env,{phase:'end',ctx,closing:{then(){}}});v.mic.fire('click');s.tick(reading.listenSettle.maxMs);assert.equal(s.recognizers.length,1);v.view.destroy();
 const t=setup(),w=t.mount();reading.noteListen(t.env,{phase:'end',ctx:{state:'running'},closing:{then(){}}});w.mic.fire('click');w.view.stop();t.tick(2000);
 assert.equal(t.recognizers.length,0,'listen tapped again (view.stop) cancels the pending start');assert.equal(w.mic.disabled,false);w.view.destroy();
});
test("desktop: a mic tap long after the clip closed starts at once (no extra wait)",()=>{
 const s=setup(),v=s.mount();const ctx={state:'closed'};reading.noteListen(s.env,{phase:'end',ctx});
 const realNow=Date.now;Date.now=()=>realNow()+5000;try{v.mic.fire('click');}finally{Date.now=realNow;}assert.equal(s.recognizers.length,1);v.view.destroy();
});
test("a whole-sentence interim result that stays unchanged is finished like 다 읽었어요; a partial one keeps listening",()=>{
 const s=setup(),v=s.mount();v.mic.fire('click');s.interim('I like apples');s.tick(1400);assert.equal(s.recognizers[0].stopped,undefined,'still listening before the settle time');
 s.tick(200);assert.equal(s.recognizers[0].stopped,true,'asks the recognizer for its final words');s.tick(2600);s.tick(3000);assert.equal(s.passes(),1,'judged as a pass');
 v.view.destroy();
 const t=setup(),w=t.mount();w.mic.fire('click');t.interim('I like');t.tick(5000);assert.equal(t.recognizers[0].stopped,undefined,'a partial interim never ends the take');w.view.destroy();
 const u=setup(),x=u.mount();x.mic.fire('click');u.interim('I like apples');u.tick(1000);u.interim('I like apples and');u.tick(1000);assert.equal(u.recognizers[0].stopped,undefined,'new words restart the wait');x.view.destroy();
});
test("a short non-prefix final (first word missed by the recognizer) keeps listening instead of judging mid-sentence",()=>{
 const s=setup(),v=s.mount({text:"Five, six, pick up sticks.",meaning:"막대"});v.mic.fire('click');
 s.result('six');assert.equal(s.retries.length,0,'not judged while fewer words than the sentence were heard');
 s.recognizers[0].end();s.tick(150);assert.equal(s.recognizers.length,2,'quiet restart');
 s.result('pick up sticks');s.recognizers[1].end();s.tick(150);s.tick(2500);s.tick(6000);assert.equal(s.retries.length,0,'never told wrong mid-sentence');assert.equal(s.passes(),1,'the dropped first word is forgiven once the rest arrives');
 v.view.destroy();
 const t=setup(),w=t.mount();w.mic.fire('click');t.result('I like bananas');assert.equal(t.retries.length,1,'a full-length wrong reading is still judged at once');w.view.destroy();
});
