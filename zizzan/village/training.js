// Pup Training Field: a small native dialog with five short training activities for a grown pup.
// Public API: ZTraining.open(id) = activity picker, ZTraining.open(id,"mentor"|"jump"|"find"|"team"|"trick") = straight in
// (falls back to the picker when that activity is still locked). Reads ZGrowth.view(id) (stage 2 and rank 1..5 unlock
// jump, find, team, trick, mentor) and calls ZGrowth.train(id,kind,otherId) once per finished activity. Stores nothing.
// No timer, no penalty: a wrong tap only asks again. Art = the painted pups in village/ and village/mypup/.
(() => {
"use strict";
const BASE=((document.currentScript&&document.currentScript.src)||"").replace(/[^/]*$/,"")||"village/";
const NAMES=["Olive","Dough","Roni","Cheddar"],FILE=["olive","dough","roni","cheddar"];
// grown pictures (all face right) and their height next to the standing picture (same numbers as lounge.js)
const POSE=[{idle:"olive_sit",run:"olive_sneak",joy:"olive_belly"},{idle:"dough_wag",run:"dough_wag",joy:"dough_play"},
  {idle:"roni_nip",run:"roni_run",joy:"roni_jump"},{idle:"cheddar_sit",run:"cheddar_ball",joy:"cheddar_ball"}];
const RATIO={olive_sneak:.82,olive_belly:.92,dough_play:.86,roni_run:.8,roni_jump:1.25,cheddar_ball:.8};
// 12-25 Team Fetch: running pictures with an open mouth, the way each faces, and the same height rule. The ball goes in under the upper lip.
const HOLD=[["mypup/olive_junior_run",1,.74],["mypup/dough_junior_run",-1,.716],["roni_run",1,.8],["mypup/cheddar_junior_run",1,.803]];
const GH=[34,46,25,29]; // grown height, % of the field: Dough biggest, Roni smallest
// Some emoji fonts draw a racket. Use the same outlined ball in the picker, boxes and field.
const BALL='<em class="zt-orb" aria-hidden="true"></em>';
const ACTS=[["jump","🏅","Jump Course","Give the right cue at hurdles and cones.","Scout"],
  ["find","🔎","Memory Find","Remember where the toy is hiding.","Ranger"],
  ["team",BALL,"Team Fetch","Play fetch with a pack friend.","Captain"],
  ["trick","🌟","Signature Trick","Learn the trick only this pup does.","Champion"],
  ["mentor","🎓","Mentor Mode","Teach a little pup the moves.","Legend"]];
const MOVES={jump:["⬆️","Jump","leap"],spin:["🔄","Spin","spin"],bow:["🙇","Bow","bow"],wag:["💛","Wag","wag"]};
const SIG=[["Clever Twirl",["bow","spin","jump"]],["Guardian Leap",["wag","jump","bow"]],["Shadow Zoom",["spin","spin","jump"]],["Sunny Wiggle",["wag","spin","wag"]]];
const still=matchMedia("(prefers-reduced-motion: reduce)");
const rnd=n=>Math.floor(Math.random()*n);
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;};
const view=i=>{try{return (window.ZGrowth&&window.ZGrowth.view(i))||null;}catch{return null;}};
const nameOf=i=>{const v=view(i);return (v&&v.name)||NAMES[i];};
const h=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};

let dlg,list,field,scene,dotsEl,sayEl,ctl,back,cur=null,gen=0;
// a wait that never comes back once the activity was left (close, back, replay)
const T=ms=>new Promise(r=>{const g=gen;setTimeout(()=>{if(g===gen)r();},still.matches?Math.min(ms,180):ms);});
const say=t=>{sayEl.textContent=t;};
function dots(n,on){
  if(dotsEl.children.length!==n)dotsEl.replaceChildren(...Array.from({length:n},()=>h("i")));
  [...dotsEl.children].forEach((d,i)=>d.classList.toggle("on",i<(on|0)));
  dotsEl.setAttribute("aria-label","Progress: "+(on|0)+" of "+n);
}
function build(){
  if(dlg)return;
  dlg=h("dialog");dlg.id="zTrain";dlg.setAttribute("aria-labelledby","ztTitle");
  dlg.innerHTML='<header><button type="button" id="ztBack" aria-label="Back to activities" hidden>‹</button><h2 id="ztTitle">Training Field</h2>'+
    '<button type="button" id="ztX" aria-label="Close training">×</button></header><div class="zt-body"><div id="ztList"></div>'+
    '<div id="ztField" hidden><div class="zt-scene" id="ztScene"></div><div id="ztDots" role="img"></div>'+
    '<p id="ztSay" role="status" aria-live="polite"></p><div id="ztCtl"></div></div></div>';
  document.body.append(dlg);
  const q=s=>dlg.querySelector(s);
  list=q("#ztList");field=q("#ztField");scene=q("#ztScene");dotsEl=q("#ztDots");sayEl=q("#ztSay");ctl=q("#ztCtl");back=q("#ztBack");
  q("#ztX").onclick=()=>dlg.close();
  back.onclick=picker;
  // A held key must not answer the next question as focus changes.
  dlg.addEventListener("keydown",e=>{if(e.repeat&&(e.key==="Enter"||e.key===" "))e.preventDefault();});
  dlg.addEventListener("close",()=>{if(dlg.open)return;gen++;scene.replaceChildren();ctl.replaceChildren();});
}
function btn(icon,label,cls){
  const b=h("button",cls);b.type="button";
  if(icon)b.innerHTML='<i aria-hidden="true">'+icon+"</i>"; // icon is always one of this file's own strings
  b.append(h("span","",label));return b;
}
// Translated prompts can wrap after the text changes. Follow the focused control only.
function reveal(b){
  queueMicrotask(()=>{
    if(document.activeElement===b&&dlg.scrollHeight>dlg.clientHeight)b.scrollIntoView({block:"nearest"});
  });
}
// Ask until the right one is tapped. o: {opts:[[icon,label]]} or {els:[buttons already on the field]}, ok = index
// (null = any), again:[label,async fn] = a "show me again" button, miss = the gentle words before the question.
function choose(text,o){
  say(text);
  const g=gen;
  return new Promise(res=>{
    const els=o.els||o.opts.map(a=>btn(a[0],a[1])),extra=o.again?btn("",o.again[0],"zt-soft"):null;
    const all=extra?els.concat(extra):els;
    const draw=()=>ctl.replaceChildren(...(o.els?[]:els),...(extra?[extra]:[]));
    const lock=v=>all.forEach(b=>{b.disabled=v;});
    const ready=()=>{
      draw();lock(false);
      if(o.clue)els.forEach(b=>b.setAttribute("aria-description",o.clue()));
      // Keep focus on Back or Close if the child moved there while watching.
      if(!dlg.contains(document.activeElement)||document.activeElement===dlg||list.contains(document.activeElement)||document.activeElement.disabled){
        els[0].focus({preventScroll:true});
        // Large text can push the first control below the field. Keep the cue in view when possible.
        dlg.scrollTop=0;
        reveal(els[0]);
      }
    };
    ready();
    els.forEach((b,i)=>{b.onclick=()=>{
      if(g!==gen)return;
      if(o.ok==null||i===o.ok){lock(true);b.classList.add("yes");res(i);}
      else{
        b.classList.remove("no");void b.offsetWidth;b.classList.add("no");
        say(typeof o.miss==="function"?o.miss():(o.miss||"Almost! Try again. ")+text);
        reveal(b);
      }
    };});
    if(extra)extra.onclick=async()=>{if(g!==gen)return;lock(true);await o.again[1]();say(text);ready();};
  });
}
// one pup on the field. o: {x,h,poses} for a grown pup, {x,h,src,back} for a little one with a single picture
function pup(o){
  const el=h("div","zt-p"+(o.flip?" flip":"")),im=new Image();im.alt="";im.draggable=false;el.append(im);
  const p={el,im,x:o.x,face:o.flip?1:0,held:null,pose(k){
    if(o.src)return;
    if(k==="run"&&p.held){im.src=p.held.src;el.style.height=o.h*p.held.tall+"%";return;}
    const n=o.poses[k]||o.poses.idle;im.src=BASE+n+".webp";el.style.height=o.h*(RATIO[n]||1)+"%";
  }};
  if(o.src){im.onerror=()=>{im.onerror=null;im.src=BASE+o.back+".webp";};im.src=BASE+o.src+".webp";el.style.height=o.h+"%";}
  else p.pose("idle");
  el.style.left=o.x+"%";scene.append(el);return p;
}
// One picture of pup o with the yellow ball between its jaws, facing right.
async function withBall(o){
  const table=window.PupLounge?.mouth?.[o]?.[o===2?2:1],[file,way,tall]=HOLD[o],im=new Image(),toy=new Image();
  if(!table)return null;
  im.src=BASE+file+".webp";toy.src=BASE+"fetch_balls.webp";await Promise.all([im.decode(),toy.decode()]);
  const cv=document.createElement("canvas"),x=cv.getContext("2d"),w=cv.width=im.naturalWidth,H=cv.height=im.naturalHeight,[u,v,...lip]=table,r=H*window.PupLounge.bite;
  if(way<0){x.translate(w,0);x.scale(-1,1);}
  x.drawImage(im,0,0);
  x.drawImage(toy,720,0,240,240,u*w-r,v*H-r,r*2,r*2);
  x.beginPath();x.moveTo(lip[0]*w,0);for(let i=0;i<lip.length;i+=2)x.lineTo(lip[i]*w,lip[i+1]*H);
  const front=lip[0]<.5?0:w;x.lineTo(front,lip.at(-1)*H);x.lineTo(front,0);x.clip();x.drawImage(im,0,0);
  return {src:cv.toDataURL(),tall};
}
function prop(cls,x){const e=h("div","zt-prop "+cls);e.style.left=x+"%";e.setAttribute("aria-hidden","true");scene.append(e);return e;}
async function act(p,a,ms){p.im.className="";void p.im.offsetWidth;p.im.className="zt-"+a;await T(ms||800);p.im.className="";}
async function go(p,x,ms,a){
  p.pose("run");p.el.classList.toggle("flip",x<p.x);p.el.style.transitionDuration=ms+"ms";p.el.style.left=x+"%";p.im.className="zt-"+(a||"trot");
  await T(ms);
  p.im.className="";p.pose("idle");p.el.classList.toggle("flip",!!p.face);p.x=x;
}
async function done(c,kind,pups,other){
  try{window.ZGrowth.train(c.id,kind,other);}catch{}
  ctl.replaceChildren();scene.classList.add("zt-win");
  say("Wonderful! "+c.name+" finished "+ACTS.find(a=>a[0]===kind)[2]+"!");
  pups.forEach(p=>p.pose("joy"));
  await Promise.all(pups.map(p=>act(p,"hop",900)));
  const again=btn("🔁","Play again"),more=btn("🐾","More training","zt-soft");
  again.onclick=()=>start(kind);more.onclick=picker;
  ctl.replaceChildren(again,more);
  if(!dlg.contains(document.activeElement)||document.activeElement===dlg){
    again.focus({preventScroll:true});reveal(again);
  }
}

const RUN={
async jump(c){
  const me=c.me(8),cues=[["⬆️","Jump"],["〰️","Weave"],["🐾","Sit"]],kinds=shuffle([0,1,0]).concat(2),xs=[26,48,70,90];
  const ask=["A hurdle is ahead! Which cue helps "+c.name+"?","Cones! Which cue takes "+c.name+" zigzag through?","The finish mat! Which cue ends the course?"];
  kinds.forEach((k,i)=>prop(["zt-hurdle","zt-cones","zt-mat"][k],xs[i]));
  dots(4);await T(400);
  for(let i=0;i<4;i++){
    const k=kinds[i];
    await go(me,xs[i]-10,700);
    await choose(ask[k],{opts:cues,ok:k,miss:"Good try! Look at the field again. "});
    if(k===2){await go(me,xs[i],600);await act(me,"wag");}
    else await go(me,xs[i]+8,k?900:700,k?"weave":"leap");
    dots(4,i+1);
  }
  done(c,"jump",[me]);
},
async find(c){
  const me=c.me(9),TOY=[[BALL,"ball"],["🦴","bone"],["🧸","teddy"]];
  dots(3);
  for(let r=0;r<3;r++){
    const n=r<2?3:4,slots=shuffle([...Array(n).keys()]).slice(0,r+1),want=rnd(r+1),word=TOY[want][1];
    scene.querySelectorAll(".zt-box").forEach(b=>b.remove());
    const boxes=Array.from({length:n},(_,i)=>{
      const b=h("button","zt-box"),t=slots.indexOf(i);b.type="button";b.style.left=(n<4?36+i*22:22+i*22)+"%";
      const icon=h("i");icon.setAttribute("aria-hidden","true");b.append(icon);
      if(t>=0)icon.innerHTML=TOY[t][0];
      b.dataset.toy=t<0?"empty":TOY[t][1];
      if(t>=0)b.append(h("span","zt-toy-name",b.dataset.toy));
      scene.append(b);return b;
    });
    const label=open=>boxes.forEach((b,i)=>b.setAttribute("aria-label","Box "+(i+1)+(open?": "+b.dataset.toy:"")));
    const peek=async()=>{
      boxes.forEach(b=>{b.classList.add("open");b.disabled=true;});label(1);
      await choose("Look! Remember where the "+word+" is.",{opts:[["👀","I remember!"]],ok:0,clue:()=>boxes.map(b=>window.ZKo?.(b.getAttribute('aria-label'))||b.getAttribute('aria-label')).join(', ')});
      boxes.forEach(b=>b.classList.remove("open"));label(0);await T(350);
    };
    await peek();
    const at=await choose("Where is the "+word+"? Tap the box.",{els:boxes,ok:slots[want],again:["Peek again",peek],miss:"Not in that one. No rush! "});
    ctl.replaceChildren();say(c.name+" runs to get the "+word+"!");
    await go(me,parseFloat(boxes[at].style.left)-9,800);
    boxes[at].classList.add("open");await act(me,"hop",900);
    dots(3,r+1);
    if(r<2)await go(me,9,700);
  }
  done(c,"find",[me]);
},
async team(c){
  const others=[0,1,2,3].filter(i=>i!==c.id);
  dots(3);
  function player(id,x,flip){
    // Roni's run depends on the same image. Cheddar's usual run already includes a red ball.
    const poses={...POSE[id]},shared=poses.run===HOLD[id][0];
    if(shared||poses.run==="cheddar_ball")poses.run=poses.idle;
    const p=pup({x,h:GH[id],poses,flip});
    // Never wait for the other pup. Keep using the field ball if the picture fails.
    withBall(id).then(v=>{p.mouth=v;if(shared&&v)poses.run=POSE[id].run;},()=>{});
    return p;
  }
  const me=player(c.id,14);
  const o=others[await choose("Who will play fetch with "+c.name+"?",{opts:others.map(i=>['<img alt="" src="'+BASE+POSE[i].idle+'.webp">',nameOf(i)]),ok:null})];
  const mn=nameOf(o),mate=player(o,86,true),ball=prop("zt-ball",50);
  ball.hidden=true;
  for(let r=0;r<3;r++){
    await choose("Round "+(r+1)+" of 3. Throw the ball!",{opts:[[BALL,"Throw!"]],ok:0});
    const bx=[30,40,60,70][rnd(4)],mine=bx<50,a=mine?me:mate,b=mine?mate:me,home=a.x;
    ball.style.left=bx+"%";ball.hidden=false;ball.classList.remove("zt-drop");void ball.offsetWidth;ball.classList.add("zt-drop");
    await T(600);
    const ko=document.documentElement.lang==="ko";
    const names=[c.name,mn].map(name=>window.ZKo?.(name)||name);
    const where=names.map((name,i)=>names[0]===names[1]?(i?(ko?"오른쪽":"Right"):(ko?"왼쪽":"Left")):name);
    const distances=[bx-14,86-bx].map((d,i)=>where[i]+" "+d+(ko?"칸":" steps")).join(", ");
    await choose("Who is closer to the ball? Call that pup!",{opts:[["📣",where[0]],["📣",where[1]]],clue:()=>distances,ok:mine?0:1,miss:"Look where the ball landed. "});
    say((mine?where[0]:where[1])+" brings the ball to "+(mine?where[1]:where[0])+"!");
    await go(a,bx,700);
    a.held=a.mouth;
    if(a.held)ball.hidden=true;
    else{ball.classList.remove("zt-drop");ball.style.left="100%";a.el.append(ball);}
    await go(a,b.x+(mine?-16:16),900);
    if(!a.held){ball.hidden=true;scene.append(ball);}
    a.held=null;
    await Promise.all([act(a,"wag"),act(b,"hop")]);
    await go(a,home,800);
    dots(3,r+1);
  }
  await Promise.all([go(me,40,700),go(mate,62,700)]);
  done(c,"team",[me,mate],o);
},
async trick(c){
  const me=c.me(50),nm=SIG[c.id][0],seq=SIG[c.id][1],keys=Object.keys(MOVES),chips=prop("zt-chips",50);
  seq.forEach(m=>{
    const chip=h("b"),icon=h("i","",MOVES[m][0]);icon.setAttribute("aria-hidden","true");
    chip.append(icon,h("span","",MOVES[m][1]));chips.append(chip);
  });
  dots(3);
  const show=async()=>{for(let i=0;i<3;i++){chips.children[i].classList.add("lit");await act(me,MOVES[seq[i]][2]);chips.children[i].classList.remove("lit");await T(150);}};
  ctl.replaceChildren();say("Watch "+c.name+"’s signature trick: the "+nm+"!");
  await T(600);await show();
  for(let i=0;i<3;i++){
    chips.children[i].classList.add("lit");
    const move=()=>window.ZKo?.(MOVES[seq[i]][1])||MOVES[seq[i]][1];
    await choose("Your turn! Move "+(i+1)+" of 3: tap the cue.",{opts:keys.map(k=>MOVES[k]),ok:keys.indexOf(seq[i]),clue:move,
      again:["Watch again",async()=>{chips.children[i].classList.remove("lit");await show();chips.children[i].classList.add("lit");}],
      // On a narrow screen the moving cue can scroll out of sight above the last button.
      miss:()=>document.documentElement.lang==="ko"?"다시 해 봐요. ‘"+move()+"’ 버튼을 눌러요.":"Try again. Tap “"+move()+"”."});
    chips.children[i].className="ok";await act(me,MOVES[seq[i]][2]);dots(3,i+1);
  }
  ctl.replaceChildren();say("Now the whole "+nm+"!");
  [...chips.children].forEach(b=>{b.className="";});await show();
  done(c,"trick",[me]);
},
async mentor(c){
  const y=c.young(),me=c.me(30),kid=pup({x:70,h:y.h,src:y.src,back:POSE[y.id].idle,flip:1}),ks=["jump","spin","wag"];
  dots(4);ctl.replaceChildren();
  say(y.own?c.name+" will teach "+y.name+". Watch closely!":"A visiting puppy, Pip, came to learn from "+c.name+"!");
  await T(900);
  let last=-1;
  for(let r=0;r<3;r++){
    let m;do m=rnd(3);while(m===last);last=m;
    const show=async()=>{
      const move=MOVES[ks[m]],tile=prop("zt-demo",30);
      tile.append(h("i","",move[0]),h("b","",move[1]));
      ctl.replaceChildren();say(c.name+" shows a move. Watch!");
      await act(me,move[2],850);
      // Leave a static cue until the child is ready, including when motion is off.
      const label=window.ZKo?.(move[1])||move[1];
      await choose(document.documentElement.lang==="ko"?"이 동작을 기억해요. "+label:"Remember this move. "+label,
        {opts:[["👀","I remember!"]],ok:0,clue:()=>label});
      tile.remove();
    };
    await show();
    await choose("Help "+y.name+" copy "+c.name+". Which move was it?",{opts:ks.map(k=>MOVES[k]),ok:m,again:["Show again",show],miss:"Oops, "+y.name+" tilts its head. "});
    await act(kid,MOVES[ks[m]][2],850);await act(me,"wag",600);dots(4,r+1);
  }
  await choose(y.name+" learned every move! Time for a victory lap.",{opts:[["🐾","Run together!"]],ok:0});
  kid.face=0;await Promise.all([go(me,60,1100),go(kid,84,1100)]);dots(4,4);
  done(c,"mentor",[me,kid],y.own?y.id:undefined);
}};

// mentor's pupil: the youngest adopted pup that is not grown yet, else a visiting puppy (so an all-grown save still plays)
function young(id){
  let b=null;
  for(let i=0;i<4;i++){const v=i===id?null:view(i);if(v&&(v.stage===0||v.stage===1)&&(!b||v.stage<b.stage))b={id:i,stage:v.stage,name:v.name||NAMES[i],own:1};}
  if(!b)b={id:(id+1)%4,stage:0,name:"little Pip",own:0};
  b.src="mypup/"+FILE[b.id]+(b.stage?"_junior":"_baby");b.h=Math.min(b.stage?22:17,GH[id]*.78);
  return b;
}
const unlocked=(v,i)=>!!v&&v.stage===2&&(v.rank|0)>i;
function picker(){
  gen++;
  const v=view(cur.id),grown=!!v&&v.stage===2;
  field.hidden=true;list.hidden=false;back.hidden=true;scene.replaceChildren();ctl.replaceChildren();
  const who=h("div","zt-who"),im=new Image(),txt=h("div");
  im.alt="";im.src=BASE+(grown||!v||v.stage<0?POSE[cur.id].idle:"mypup/"+FILE[cur.id]+(v.stage?"_junior":"_baby"))+".webp";
  im.onerror=()=>{im.onerror=null;im.src=BASE+POSE[cur.id].idle+".webp";};
  txt.append(h("b","",cur.name),h("span","",grown?(v.title||"Grown")+" · pick a training":!v||v.stage<0?"This pup is not in your pack yet.":"Training opens when "+cur.name+" is all grown up."));
  who.append(im,txt);
  list.replaceChildren(who,...ACTS.map((a,i)=>{
    const open=unlocked(v,i),b=h("button","zt-card");b.type="button";b.dataset.kind=a[0];b.disabled=!open;
    b.innerHTML='<i aria-hidden="true">'+(open?a[1]:"🔒")+"</i>";
    b.append(h("b","",a[2]),h("small","",open?a[3]:"Unlocks at "+a[4]+" rank"));
    b.onclick=()=>start(a[0]);return b;
  }));
  if(cur.kind)list.querySelector('[data-kind="'+cur.kind+'"]')?.focus();
}
function start(kind){
  gen++;
  list.hidden=true;field.hidden=false;back.hidden=false;
  cur.kind=kind;
  dlg.scrollTop=0;
  scene.className="zt-scene zt-"+kind;scene.replaceChildren();ctl.replaceChildren();dotsEl.replaceChildren();
  const id=cur.id;
  RUN[kind]({id,name:cur.name,me:x=>pup({x,h:GH[id],poses:POSE[id]}),young:()=>young(id)});
}
function open(id,mode){
  id=parseInt(id,10);if(!(id>=0&&id<4))return;
  build();cur={id,name:nameOf(id)};
  Object.values(POSE[id]).forEach(n=>{new Image().src=BASE+n+".webp";});
  if(!dlg.open)dlg.showModal();
  const i=ACTS.findIndex(a=>a[0]===mode);
  if(i>=0&&unlocked(view(id),i))start(mode);else picker();
}
window.ZTraining={open};
})();
