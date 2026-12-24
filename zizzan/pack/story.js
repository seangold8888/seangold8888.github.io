// A memory stores a day, an event and sometimes a friend, never a photo or video.
(() => {
"use strict";
// The village actions stay hidden until the puppy profile module is available.
if(!window.ZMyPup)return;
const $=id=>document.getElementById(id), growth=ZGrowth;
const dialog=document.createElement("dialog");
dialog.id="pupStory";dialog.setAttribute("aria-labelledby","storyHeading");
document.body.append(dialog);
const names=["Olive","Dough","Roni","Cheddar"];
const art=["olive_sit","dough_wag","roni_nip","cheddar_sit"];
const portrait=(i,young="")=>"village/"+(young?"mypup/"+names[i].toLowerCase()+"_"+young:art[i])+".webp";
const events={hello:"The day we met",junior:"My first growth spurt",adult:"All grown up",pet:"A new friend",fetch:"My first catch",feed:"Dinner together",
 jump:"Over the logs",find:"Treasure found",team:"Teamwork!",trick:"My first trick",mentor:"I taught a puppy",pupil:"My first lesson",
 retry:"I tried again and got it!",boss:"My first boss victory",parade:"My first gate",pups:"My first flight","time-defenders":"My first tower sum",
 paradeWin:"Parade finish",pupsWin:"Sky victory","time-defendersWin":"Village saved",paradePro:"Parade pro",pupsPro:"Ace pilot","time-defendersPro":"Castle keeper"};
const tags=["Parade","Flight","Defense"],tints=["#237559","#9c5230","#115380","#976100"];
const games=["parade","pups","time-defenders"];
let id=0;
function label(k){
 if(/^r\d$/.test(k))return "Became a "+growth.titles[+k[1]];
 if(k.startsWith("learn"))return "Math star "+k.slice(5);
 return events[k]||"Our adventure";
}
function dots(n,total){return '<span class="story-dots" role="img" aria-label="'+n+' of '+total+'">'+Array.from({length:total},(_,i)=>i<n?"●":"○").join(" ")+"</span>";}
function memory(entry){
 const {event:k,date,other}=entry;
 const a=document.createElement("button");a.className="memory";a.type="button";
 a.dataset.memory=k;
 const friend=Number.isInteger(other)&&other!==id;
 const image=portrait(id,k==="hello"?"baby":k==="junior"?"junior":"");
 const game=games.findIndex(g=>k.startsWith(g));
 const back=game>=0?["parade","pups","td"][game]:"";
 const scene=document.createElement("span");scene.className="memory-scene";
 if(back)scene.style.backgroundImage="linear-gradient(#00445022,#17352033),url(cards/card_"+back+".webp)";
 const img=new Image();img.alt="";img.loading="lazy";img.onerror=()=>{img.onerror=null;img.src=portrait(id);};img.src=image;scene.append(img);
 if(friend){const pup=new Image();pup.alt="";pup.loading="lazy";pup.src=portrait(other,k==="pupil"?"":"baby");scene.append(pup);}
 const title=document.createElement("b");title.textContent=label(k);
 const text=document.createElement("small");text.textContent=(friend?"With "+names[other]+" · ":"")+(date||"Earlier");
 a.append(scene,title,text);
 a.onclick=()=>{
  if(!matchMedia("(prefers-reduced-motion: reduce)").matches)
   [...scene.children].forEach((im,n)=>im.animate([{transform:"none"},{transform:"translateY(-16%) rotate(-5deg)"},{transform:"none"},{transform:"translateY(-8%)"},{transform:"none"}],{duration:740,delay:n*260}));
  window.PupSounds?.bark(id,{gap:1,volume:.48});
 };
 return a;
}
function draw(fromTraining=false){
 const g=growth.view(id),adult=g.stage===2;
 const oldScroll=dialog.scrollTop;
 const expanded=dialog.open&&dialog.querySelector("details")?.open;
 const active=document.activeElement,inside=dialog.open&&dialog.contains(active);
 const remembered=inside&&active.dataset.memory;
 const lost=fromTraining&&(!active||active===document.body||active===dialog||!active.getClientRects().length);
 const selector=lost?"#doTraining":inside&&
   [".closeStory","#doTraining",".daily-start",".daily-read",".daily-pace","summary"].find(s=>active.matches(s));
 const milestones=growth.titles.slice(1).map((title,i)=>'<li class="'+(g.rank>i?"earned":"")+'"><b>'+title+'</b> '+growth.moves[i+1]+'</li>').join("");
 dialog.innerHTML='<header><h2 id="storyHeading"></h2><button class="closeStory" aria-label="Close album">×</button></header>'+
 '<div class="story-id"><img alt="" src="'+portrait(id,g.stage===0?"baby":g.stage===1?"junior":"")+'"><div><b>'+g.title+' · '+g.role+'</b><p>'+g.talent+'</p><strong></strong></div></div>'+
 '<section class="daily-trail" aria-labelledby="todayTitle" hidden></section>'+
 '<div class="story-stats"><span>Bond '+dots(g.bond,5)+'</span><span>Math '+dots(g.learn,5)+'</span>'+
 games.map((key,i)=>'<span>'+tags[i]+' '+dots(g.skills[key],3)+'</span>').join("")+'</div>'+
 (adult&&g.rank?'<button id="doTraining">Training field</button>':'')+
 '<details><summary>My next moves</summary><ol>'+milestones+'</ol><p>Try different sums. Solve old mistakes on another day. Solve six new sums in a new skill for a math star. Play and train together for a closer bond.</p></details>'+
 '<p>Best streak · '+g.best+' &nbsp; Pups taught · '+g.mentored+(g.legacy>5?" · Original rank "+g.legacy:"")+'</p><h3>Our memories</h3><div class="story-grid"></div>';
 dialog.style.setProperty("--breed",tints[id]);
 $("storyHeading").textContent=g.name+"’s story";
 const prog=ZMyPup.progress(id);
 dialog.querySelector("strong").textContent=adult?g.hint+(g.goal?" · "+g.points+"/"+g.goal+" · "+Math.min(g.rank+1,g.learn)+"/"+(g.rank+1)+" stars":""):prog.sums+" / "+prog.goal+" sums to grow"+(prog.stepsGoal?", and steps "+Math.min(prog.steps,prog.stepsGoal)+"/"+prog.stepsGoal+" or Parade badges "+prog.badges+"/"+prog.badgesGoal:"");
 dialog.querySelector(".closeStory").onclick=()=>dialog.close();
 if($("doTraining"))$("doTraining").onclick=()=>window.ZTraining.open(id);
 const grid=dialog.querySelector(".story-grid");
 for(const e of [...g.story].reverse())grid.append(memory(e));
 if(expanded)dialog.querySelector("details").open=true;
 document.dispatchEvent(new Event("storydraw"));
 if(dialog.open)window.ZKo?.scan?.(dialog); // Restore scroll after localized text has wrapped.
 dialog.scrollTop=oldScroll;
 if(remembered||selector){
   const target=remembered?[...grid.children].find(b=>b.dataset.memory===remembered):dialog.querySelector(selector);
   (target?.getClientRects().length?target:dialog.querySelector(".closeStory")).focus({preventScroll:true});
 }
}
function open(){
 id=ZMyPup.current();if(id<0)return;
 draw();dialog.showModal();dialog.scrollTop=0;
}
$("storyOpen").onclick=open;
$("clubStory").onclick=open;
function show(){
 const current=ZMyPup.current();
 $("clubStory").hidden=current<0;
 $("storyOpen").hidden=current<0;
}
show();
function refresh(event){
 if(!dialog.open)return;
 // Keep the native dialog's return target in place while training updates the journal.
 const training=$("zTrain");
 if(training?.open)training.addEventListener("close",refresh,{once:true});
 else draw(event?.type==="close");
}
window.addEventListener("pupgrowth",()=>{show();refresh();});
$("club").addEventListener("toggle",show);
$("village").addEventListener("close",show);
$("village").addEventListener("toggle",show);
})();
