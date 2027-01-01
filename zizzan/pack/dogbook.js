(function mountBook(){
"use strict";
const $=id=>document.getElementById(id),B=window.ZBook;
if(!window.ZBreeds){
 // A failed card file must not disable stories or mark any letters as read.
 const button=$("bookOpen"),ko=document.documentElement.lang==="ko";
 const source=document.querySelector('script[src^="pack/breeds.js"]')?.getAttribute("src")||"pack/breeds.js";
 let tries=0;
 button.textContent=ko?"도감 다시 열기":"Retry Dog Book";
 button.dataset.retry="1";
 button.onclick=()=>{
  if(button.getAttribute("aria-busy")==="true")return;
  if(window.ZBreeds){delete button.dataset.retry;mountBook();button.click();return;}
  button.setAttribute("aria-busy","true");
  const script=document.createElement("script"),focus=document.activeElement;
  let cancelled=false;
  const cancel=()=>{cancelled=true;};
  document.addEventListener("focusin",cancel,true);
  document.addEventListener("visibilitychange",cancel);
  window.addEventListener("blur",cancel);
  function finish(ready){
   clearTimeout(timeout);
   document.removeEventListener("focusin",cancel,true);
   document.removeEventListener("visibilitychange",cancel);
   window.removeEventListener("blur",cancel);
   script.onload=script.onerror=null;
   script.remove();
   button.removeAttribute("aria-busy");
   if(!ready||!window.ZBreeds)return;
   delete button.dataset.retry;
   mountBook();
   if(!cancelled&&!document.hidden&&document.activeElement===focus&&!button.closest("[inert]")&&
      !document.querySelector("dialog[open]")&&button.getClientRects().length)button.click();
  }
  // A stalled request must not block another attempt or open a book after the child left.
  const timeout=setTimeout(()=>finish(false),8000);
  script.src=source+(source.includes("?")?"&":"?")+"retry="+(++tries);
  script.onload=()=>finish(true);
  script.onerror=()=>finish(false);
  document.head.append(script);
 };
 return;
}
const {dogs,art}=window.ZBreeds;
const pages=["Little paws","Trail buddies","Big friends","Sheep herders","Working dogs","World tour"];
const decor=["Daisies","Butterflies","Pine trees","Birdhouse","Fountain","Bunting"];
const icon=["🌼","🦋","🌲","🏡","⛲","🚩"];
const guest=$("dogGuest"),home=$("bookOpen"),v=$("village");
const dlg=document.createElement("dialog");
dlg.id="dogBook";dlg.setAttribute("aria-label","Dog Book");document.body.append(dlg);
const btn=(a,t,cls="")=>'<button type="button" data-do="'+a+'" class="'+cls+'">'+t+'</button>';
const invite=label=>window.ZVillage?.canOpen?.()?btn("invite",label,"sun"):
 btn("reload",document.documentElement.lang==="ko"?"마을 다시 불러오기":"Reload village","sun");
const title=i=>dogs[i][0];
const num=i=>String(i+1).padStart(2,"0");
const progress=(n,total)=>'<progress max="'+total+'" value="'+n+'"></progress>';
const stage=n=>n>=6?"Best friend":n>=2?"Friend":"Just met";
const shortName=i=>({2:"Yorkie",6:"Cocker Spaniel",7:"Mini Schnauzer",11:"Labrador",12:"Golden Retriever",16:"Corgi",17:"Sheltie",18:"Aussie",20:"Bernese",25:"Jindo"})[i]||title(i);
let partner,firstTry,latest,warming=false;
let page=0,id=0,question,mode="list",anim,hit=0;
let cardSource,careSource;
// The button must still belong to the book, child and balance the player saw.
function bookSnapshot(){
 try{
  return JSON.stringify(["zizzan:book:v1","zizzan:age","zizzan:mypup:v1","tp_coin_app"].map(k=>localStorage.getItem(k)));
 }catch{return null}
}
let pack;   // {n,before,at,ac,timer} while a free pack is unwrapping. The breed is already saved by then.
const paw='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="6" cy="10" r="2.4"/><circle cx="10" cy="6" r="2.4"/><circle cx="14.5" cy="6" r="2.4"/><circle cx="18.5" cy="10" r="2.4"/><path d="M12.2 11c3 0 5.8 3.2 5.8 5.8 0 2-1.6 2.7-3 2.7-1.2 0-1.8-.6-2.8-.6s-1.6.6-2.8.6c-1.4 0-3-.7-3-2.7 0-2.6 2.8-5.8 5.8-5.8z"/></svg>';
const bits=[[-5.2,-2.2,-40],[-3.6,-5.4,25],[-1.6,-6.8,-15],[.6,-7.2,30],[2.6,-6,-25],[4.4,-4.2,40],[5.4,-1.6,-30],[-4.6,-.4,20]];   // confetti landing spots: x em, y em, turn deg
const ruler='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="2" fill="currentColor"/><path d="M6 7h7M6 12h4M6 17h7" stroke="white" stroke-width="2"/></svg>';
const weight='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="6" r="3.5" fill="none" stroke="currentColor" stroke-width="3"/><path fill="currentColor" d="M5 9h14l3 12H2z"/></svg>';
const sparkles='<span class="db-stars" aria-hidden="true">✦</span>';
function sfx(){   // same rule as home.js: sound is on unless "zizzan:sound" is "0"
 let on=true;try{on=localStorage.getItem("zizzan:sound")!=="0"}catch{}
 if(!on||document.hidden)return null;
 try{
  // 12-21 ElevenLabs files (village/ui_*.mp3, page-relative) instead of oscillator beeps: [file, at ms]: paper tear, seal pop, card spring, sparkle.
  // Returns the same close() shape the old AudioContext had, so quiet() stops anything still pending.
  const timers=[],sounds=[];
  [["pack",0],["seal",240],["flip",500],["spark",700]].forEach(([n,at])=>{
   const au=new Audio("village/ui_"+n+".mp3");au.volume=.8;sounds.push(au);
   timers.push(setTimeout(()=>au.play().catch(()=>{}),at));
  });
  return {close(){timers.forEach(clearTimeout);sounds.forEach(au=>au.pause());return Promise.resolve()}};
 }catch{return null}
}
function unpack(n,before){
 if(n===null||matchMedia("(prefers-reduced-motion: reduce)").matches)return reveal(n,before);
 pack={n,before,source:bookSnapshot(),at:performance.now(),ac:sfx(),timer:setTimeout(unwrap,1300)};
 const helper=["olive","dough","roni","cheddar"][window.ZMyPup?.current?.()]||"cheddar";
 dlg.innerHTML='<div class="db-head db-solo"><h2>A new friend is here!</h2></div><div class="db-pack" role="button" tabindex="0" aria-label="Skip to your new card"><div class="db-env"><img class="db-helper" alt="" src="village/mypup/'+helper+'_baby_happy.webp"><i class="db-back"></i><div class="db-card">'+art(n)+'<b>'+title(n)+'</b></div><i class="db-pocket"></i><i class="db-flap"></i><i class="db-seal">'+paw+'</i>'+
  bits.map(([x,y,r],k)=>'<i class="db-bit" style="--x:'+x+';--y:'+y+';--r:'+r+'deg">'+(k%2?paw:'★')+'</i>').join('')+'</div><span class="db-skip">Tap to reveal</span></div>';
 const stage=dlg.querySelector(".db-pack");
 window.ZKo?.scan?.(stage);
 stage.focus({preventScroll:true});
 stage.onkeydown=e=>{if(pack&&(e.key==="Enter"||e.key===" ")){e.preventDefault();unwrap()}};
}
function quiet(){clearTimeout(pack.timer);pack.ac?.close().catch(()=>{});pack.ac=null}
function unwrap(){
 const {n,before,source:opened}=pack;quiet();pack=null;
 if(!opened||opened!==bookSnapshot())return render("list");
 reveal(n,before);
}
function refresh(){
 const s=B.view(),g=ZGear.view(),i=s.visitor;
 home.classList.toggle("waiting",s.packs>0);
 home.innerHTML='<img class="db-stack" src="village/icon_book.webp" alt=""><b>Dog Book <small>'+s.ids.length+'/30</small></b><strong>'+(s.packs?'Open pack ×'+s.packs:s.park?'Dog Park':'Kit '+g.level+' ›')+'</strong>';
 $("bankN").textContent=s.bones;
 if(i==null||guest.dataset.dog!==String(i))closeCare(true);   // guest left or changed: drop strip and any reaction
 guest.hidden=i==null;
 if(i!=null)guest.dataset.bond=s.bond[i];
 if(i!=null&&guest.dataset.dog!==String(i)){
  guest.dataset.dog=i;
  guest.setAttribute("aria-label","Meet "+title(i)+" · visiting dog");
  guest.innerHTML=art(i,true)+'<span>'+shortName(i)+' · Guest</span>';
  const pup=guest.firstElementChild;
  // Sitting pose neck centre in the portrait square. The collar follows mirroring.
  const [x,y]=[
    [60,49],[56,48],[58,53],[55,47],[50,47],[55,42],
    [56,49],[56,46],[60,43],[56,49],[55,44],[57,45],
    [54,45],[52,41],[60,43],[61,44],[59,55],[58,46],
    [55,45],[59,47],[59,42],[60,48],[59,48],[54,46],
    [58,48],[60,36],[60,44],[56,43],[59,49],[69,45]
  ][i];
  pup.style.setProperty("--neck-x",x+"%");pup.style.setProperty("--neck-y",y+"%");
 }

}
function open(view="list"){
 if(!dlg.open)dlg.showModal();
 if(pack)return unwrap();   // closed mid-unwrap: show the card that was earned
 render(view);
}
function render(view,focus="close"){
 mode=view;
 const s=B.view(),g=ZGear.view(),full=s.park;
 if(!warming)cardSource=bookSnapshot();
 if(anim){anim.cancel();anim=null}
 let body="",head="Dog Book",back="list";
 if(mode==="list"){
  const start=5*page,done=s.pages.includes(page);
  body='<section class="db-reward"><span aria-hidden="true">'+paw+'</span><div><b>'+(full?'All 30 friends!':s.packs?'A surprise for you!':'Free card pack')+'</b><small>'+(full?'The dog park is open.':s.packs?'Always a new breed.':s.tomorrow?'2 free packs a day. More tomorrow, or choose a card with bones!':s.progress+' / 10 correct · Keep playing!')+'</small>'+(!full&&!s.packs&&!s.tomorrow?progress(s.progress,10):'')+'</div>'+
    (full?btn("park","Dog Park","sun"):s.packs?btn("open","Open ×"+s.packs,"sun"):btn("help","How?"))+'</section>'+
    '<nav>'+btn("prev","‹","arrow")+'<div><b>'+pages[page]+'</b><small>'+(page+1)+' / 6 · '+(done?'Got ':'Earn ')+decor[page]+' '+icon[page]+'</small></div>'+btn("next","›","arrow")+'</nav><div class="db-grid">';
  for(let i=start;i<start+5;i++){
   // 12-22 Only a card with news carries a line. Six counters on one page hid the dogs.
   const has=s.ids.includes(i),packed=s.packs>=30-s.ids.length,buy=!has&&!packed&&s.bones>=B.cost(i),state=has?(s.bond[i]>=6?"★ Best friend":s.solved.includes(i)?"✓ Solved":""):(packed?'In a pack':buy?'Adopt · '+B.cost(i):B.cost(i)+' bones');
   body+=btn("dog-"+i,'<small>'+num(i)+(i%5===4?' ★':'')+'</small><span class="db-portrait">'+art(i)+'</span><b>'+title(i)+'</b>'+(state?'<em>'+state+'</em>':''),(has?"found"+(s.bond[i]>=6?" best":"")+(i===latest?" latest":""):"missing"+(buy?" canbuy":""))+(i%5===4?' rare':''));
  }
  body+=btn('park','<strong>'+icon[page]+'</strong><b>'+(full?'Dog Park':'Garden')+'</b>','gift')+'</div>'+
    '<section class="db-kit">'+btn("gear","Kit "+g.level+" ›")+'<div><b>'+(g.next?g.next-g.right+' more right answers to level up':'All boosts ready')+'</b>'+progress(g.right,g.next||100)+'</div>'+(s.ids.filter(i=>i>=start&&i<start+5).length<5?'<b>'+s.bones+' bones</b>':'')+'</section>';
 }else if(mode==="gear"||mode==="help"){
  head=mode==="gear"?"My kit":"Free packs";
  body=mode==="gear"?'<h3>Auto kit · Level '+g.level+'</h3><p>Correct answers grow your kit, up to 20 a day. New boosts start next round.</p>'+
   ["🐾 More friends & Super Move","🛡 First shield","⚡ Power boost & 10 gems","🛡 Second shield","⚡ Extra power & 10 more gems"].map((t,i)=>'<div class="db-row '+(g.level>i?'got':'')+'"><b>'+["Start","10 right","30 right","60 right","100 right"][i]+'</b><span>'+t+'</span></div>').join("")+
   '<p>🐾 Parade grows your team and Super Move.</p><p>🧲 Flight pulls stars closer at each level.</p><p>🛡 Protect your plane and pizza with shields.</p>':
   '<h3>Make friends</h3><p>Earn a star treat for 5 right answers in games, solving a new dog card or getting a comparison right on your first try. Give 2 to become friends and 6 for a gold card. Your hearts never fade.</p><h3>One new dog in every pack</h3><p>Finish your first game. Beat a new boss. Get 10 answers right in games or Number Fetch.</p><p>Your first game earns a bonus pack. After that, earn up to 2 packs a day. Solving 5 different dog cards counts too.</p><p>Or choose a card for 50 bones. A star card costs 100. These dogs visit, so you can still adopt your own pup.</p><p>Find all 5 dogs on a page to decorate the village. Collect all 30 to open the park.</p>';
  body+=btn("list","Back to cards","go");
 }else if(mode==="compare"){
  head="Compare dogs";back="card";
  const unit=question.metric,attr=unit==="kg"?3:2;
  body='<div class="db-pair db-sky" id="dbPair">'+[id,partner].map(i=>'<div><b>'+title(i)+'</b>'+art(i)+'<strong>'+dogs[i][attr]+' '+unit+ZAdventure.ruler(dogs[i][attr],dogs[i===id?partner:id][attr])+'</strong></div>').join("")+'</div><div class="db-play">'+
   '<h4 id="dbQuestion" tabindex="-1" aria-describedby="dbPair">'+question.q+'</h4><section class="db-answers" role="group" aria-labelledby="dbQuestion" aria-describedby="dbPair">'+question.opts.map((a,k)=>btn("choice-"+k,a)).join("")+'</section>'+
   '<p id="dbTip" role="status">'+(s.cleft>0?'Get it right on your first try for a star treat! ('+s.cleft+' left today)':'Today\'s 3 compare treats are done. Keep practising, more treats tomorrow!')+'</p></div>';
 }else if(mode==="park"){
  head=full?"Dog Park":"Village garden";
  let active=s.visitor;
  body='<div class="db-park"><div class="db-flags">'+s.pages.map(p=>icon[p]).join(" ")+'</div>'+
    (active!=null?'<div id="dbRunner">'+art(active,true)+'</div>':'')+
    (full?'<div class="db-pal">'+art(s.ids.find(t=>t!==active),true)+'</div><div id="dbBall" aria-hidden="true"></div>':'')+'</div>'+
    '<h3>'+(full?'Play fetch together!':s.pages.length+' / 6 garden gifts')+'</h3>'+
    (full?btn("throw","Throw the ball","go"):'<p>Complete a page to add a gift. Meet all 30 dogs to open the park.</p>')+
    '<div class="db-gifts">'+decor.map((t,p)=>btn("page-"+p,(s.pages.includes(p)?icon[p]+' ':'')+t,s.pages.includes(p)?"got":"")).join("")+'</div>';
 }else{
  const [name,place,cm,kg,trait]=dogs[id],owned=s.ids.includes(id),solved=s.solved.includes(id),price=B.cost(id);
  const quiz=mode==="quiz",fresh=mode==="new";
  head=quiz?"Dog math":fresh?"New friend!":pages[page];
  if(quiz)back="card";
  body='<div class="db-detail '+(fresh?'reveal':'')+'"><div class="db-image db-sky '+(s.bond[id]>=6?'best':'')+(s.frame?.[id]?' db-frame'+s.frame[id]:'')+'">'+sparkles+art(id)+'<b>No. '+num(id)+'</b></div><h3>'+name+'</h3><small>'+place+' · '+trait+'</small>'+
    '<div class="db-measure" role="group" aria-label="This dog"><b>'+ruler+cm+' cm</b><b>'+weight+kg+' kg</b></div></div><div class="db-play">';
  if(quiz){
    body+='<h4 id="dbQuestion" tabindex="-1">'+question.q+'</h4><section class="db-answers" role="group" aria-labelledby="dbQuestion">'+question.opts.map((a,k)=>btn("pick-"+k,a)).join("")+'</section><p id="dbTip" role="status">Take your time.</p>';
  }else if(owned){
   const level=s.bond[id],keep=fresh&&s.visitor!=null&&s.visitor!==id;
   if(keep)body+='<div class="db-actions db-choice">'+btn("keep","Keep "+shortName(s.visitor))+invite("Invite "+shortName(id))+'</div>';
   body+='<div class="db-bond"><b>'+stage(level)+'</b><span>'+"♥".repeat(level)+"♡".repeat(6-level)+'</span><b>★ '+s.stars+'</b></div>'+
     // 12-19 a gold friend's card takes a star frame (book.js frameUp): wood 3, gold 6, rainbow 10
     (level>=6&&(s.frame[id]|0)<s.frames.length?btn("frame",["Wood","Gold","Rainbow"][s.frame[id]|0]+" frame \u00b7 \u2605"+s.frames[s.frame[id]|0],s.stars>=s.frames[s.frame[id]|0]?"sun":""):"")+
     '<div class="db-actions">'+btn("quiz",solved?"✓ Play again":"Play math","go")+(keep?"":invite(s.visitor===id?"Visit village":"Invite dog"))+'</div>'+
     (s.ids.length>1?btn("compare","Compare two dogs","db-compare"):'<small>Collect two dogs to compare them.</small>')+
     '<small>'+s.solved.length+' / 30 solved · '+(full?'All dogs found!':'Every 5 different cards earn a pack')+'</small>';
  }else{
   body+='<p>You have '+s.bones+' bones. A card brings a visitor to your village.</p>';
   if(s.packs>=30-s.ids.length)body+=btn("open","Open free pack","sun");
   else if(s.bones<price)body+='<b>Earn '+(price-s.bones)+' more bones in games.</b>';
   else if(mode==="confirm")body+='<div class="db-actions">'+btn("card","Cancel")+btn("buy","Spend "+price+" bones","sun")+'</div>';
   else body+=btn("confirm","Choose for "+price+" bones","go");
  }
  body+='</div>';
 }
 const html='<div class="db-head">'+(mode==="list"?btn("help","?","arrow"):btn(back,"‹","arrow"))+'<h2>'+head+'</h2>'+btn("close","×","arrow")+'</div><div class="db-scroll db-view-'+mode+'">'+body+'<div id="dbMessage" role="status"></div></div>';
 dlg.innerHTML=warming?html.replace(/<img[^>]*>/g,""):html;   // warm-up lays out text only, no picture requests
 dlg.querySelector('[data-do="close"]').setAttribute("aria-label","Close book");
 dlg.querySelector('.db-scroll').scrollTop=0;
 const ko=document.documentElement.lang==="ko";
 const reload=dlg.querySelector('[data-do="reload"]');
 if(reload){
  $("dbMessage").textContent=ko?"강아지 마을을 불러오지 못했어요.":"Pup Village didn’t load.";
  reload.setAttribute("aria-describedby","dbMessage");
 }
 dlg.querySelector(".db-head button").setAttribute("aria-label",mode==="list"?
   (ko?"도감 도움말":"Dog Book help"):(ko?"이전 화면":"Go back"));
 if(mode==="list"){
  dlg.querySelector('[data-do="prev"]').setAttribute("aria-label",ko?"이전 페이지":"Previous page");
  dlg.querySelector('[data-do="next"]').setAttribute("aria-label",ko?"다음 페이지":"Next page");
 }
 // Replacing the dialog contents discards the focused button. Never focus the hidden warm-up.
 if(dlg.open&&!warming){
  const playing=mode==="quiz"||mode==="compare";
  const target=playing?$("dbQuestion"):dlg.querySelector('[data-do="'+focus+'"]');
  // Translate the question, measurements and live hint before focus fires.
  if(ko&&target)window.ZKo?.scan?.(playing?dlg.querySelector(".db-scroll"):target);
  (target||dlg.querySelector('[data-do="close"]')).focus();
 }
}
function puzzle(i){
 let age=6;try{age=Number(localStorage.getItem("zizzan:age"))||6}catch{}
 const [,,cm,kg]=dogs[i],n=2+i%4;
 // Keep a story stable on retry without cycling answers by card number.
 const story=kg+Math.floor(i/2);
 let q,a,help,step=1;
 if(age<=6){
   const other=kg>12?5:15;
   q="Which weighs more? "+kg+" kg or "+other+" kg?";
   return {q,a:Math.max(kg,other),opts:[kg,other],help:"Look for the bigger number."};
 }else if(age===7){
   const toys=2+story%6;
   q="Your pup has "+toys+" toys. Add 3 more. How many now?";a=toys+3;help="Start at "+toys+" and count up 3.";
 }else if(age===8){
   const pups=2+story%5;
   q=pups+" dogs have 4 paws each. How many paws?";a=pups*4;step=pups===2?2:4;help=Array(pups).fill(4).join(" + ");
 }else if(age===9){
   a=3+(story+4)%6;q="Share "+(a*n)+" balls equally among "+n+" dogs. How many each?";help=n+" × ? = "+a*n;
 }else if(age===10){
   q="This dog is "+cm+" cm tall. How much taller than a 12 cm toy?";a=cm-12;help=cm+" − 12";step=2;
 }else if(age===11){
   const gap=1+Math.floor(i/4)%3,b=kg+gap,c=kg+3*n-gap;
   q="Three dogs weigh "+kg+", "+b+" and "+c+" kg. What is the mean in kg?";
   a=(kg+b+c)/3;help="Add the 3 weights, then divide by 3.";
 }else{
   // Rotate the daily amount on each pass through eight bag sizes (32 distinct pairs).
   const kilos=3+i%8,per=[125,200,250,500][(i+Math.floor(i/8))%4];
   q="Each day uses "+per+" g of treats at the park. How many days will "+kilos+" kg last?";
   step=1000/per; // Each option corresponds to a whole number of kilograms.
   a=kilos*step;help="Convert kg to g, then divide by "+per+".";
 }
 // Pick the answer's numerical rank independently of its position on screen.
 const low=a-step*Math.floor(Math.random()*3);
 const opts=[low,low+step,low+2*step];
 for(let k=2;k>0;k--){
   const j=Math.floor(Math.random()*(k+1));
   [opts[k],opts[j]]=[opts[j],opts[k]];
 }
 return {q,a,help,opts};
}
function showHint(button){
 const hint=$("dbTip");
 hint.textContent=question.help;
 window.ZKo?.scan?.(hint);
 button.disabled=true;
 const available=dlg.querySelectorAll(".db-answers button:enabled");
 let next=available[0];
 if(available.length===1){
  // Let the child reason from the hint instead of leaving the answer as the only button.
  dlg.querySelectorAll(".db-answers button").forEach(b=>b.disabled=false);
  next=$("dbQuestion");
 }
 if(!next)return;
 next.setAttribute("aria-describedby",mode==="compare"?"dbPair dbTip":"dbTip");
 next.focus();
 // Focus alone can leave the hint below the fold or a wrapped question partly above it.
 const pane=dlg.querySelector(".db-scroll"),box=pane.getBoundingClientRect();
 const top=$("dbQuestion").getBoundingClientRect().top,bottom=hint.getBoundingClientRect().bottom;
 const start=bottom-top<=box.height?top:next.getBoundingClientRect().top;
 if(start<box.top)pane.scrollTop+=start-box.top;
 else if(bottom>box.bottom)pane.scrollTop+=Math.min(bottom-box.bottom+6,start-box.top);
}
function error(){
 const message=$("dbMessage"),ko=document.documentElement.lang==="ko";
 // A write may have landed even if its readback failed. Do not replay that answer.
 const now=bookSnapshot();
 if(!cardSource||now!==null&&now!==cardSource){
  dlg.querySelectorAll('[data-do]:not([data-do="close"])').forEach(b=>b.disabled=true);
  message.innerHTML=(ko?"도감 기록을 다시 확인해 주세요. ":"Check your Dog Book again. ")+
   btn("reload",ko?"다시 불러오기":"Reload","go");
  message.querySelector("button").focus();
  return;
 }
 message.textContent=ko?"저장을 확인하지 못했어요. 다시 눌러 주세요.":"Could not confirm the save. Please try again.";
 message.scrollIntoView({block:"nearest"});
}
function reveal(n,before){
 if(n===null){error();return}
 latest=id=n;page=Math.floor(id/5);refresh();render("new");
 const now=B.view();
 if(now.pages.length>before.pages.length)$("dbMessage").textContent=now.park?"All 30! Dog Park is open.":icon[page]+" "+decor[page]+" added to your village!";
}
dlg.addEventListener("click",e=>{
 if(pack){if(performance.now()-pack.at>240)unwrap();return}   // any tap skips; a double tap on Open does not
 const button=e.target.closest("[data-do]");if(!button||button.disabled)return;
 const [a,k]=button.dataset.do.split("-"),n=Number(k);
 if(a==="close"||a==="keep")return dlg.close();
 if(a==="reload")return location.reload();
 if(["open","confirm","buy","choice","frame","invite","pick","quiz","compare"].includes(a)&&
    (!cardSource||cardSource!==bookSnapshot()))return error();
 const s=B.view();
 if(a==="dog"){id=n;return render("card")}
 if(a==="open")return unpack(B.open(),s);
 if(a==="buy"){
  if(!B.buy(id,true)){error();return}
  return reveal(id,s);
 }
 if(a==="compare"){
  const others=s.ids.filter(i=>i!==id);
  if(!others.length)return;
  partner=others[(others.indexOf(partner)+1)%others.length];
  let age=6;try{age=Number(localStorage.getItem("zizzan:age"))||6}catch{}
  question=ZCompare.make(id,partner,age);firstTry=true;
  return render("compare");
 }
 if(a==="choice"){
  const ok=question.opts[n]===question.a;
  const got=firstTry?B.compare(id,partner,question.metric,ok):1;
  if(!got){error();return}
  if(firstTry)cardSource=bookSnapshot();
  $("dbMessage").textContent="";
  const reward=firstTry&&ok&&got===2;firstTry=false;
  if(!ok){ZAdventure.markMean(question);showHint(button);return}
  dlg.querySelectorAll(".db-answers button").forEach(x=>x.disabled=true);
  button.classList.add("got");
  $("dbTip").innerHTML="<b>Right! "+question.a+(reward?" · +1 ★ treat":"")+"</b> "+btn("compare","Next","go");
  window.ZKo?.scan?.($("dbTip"));
  $("dbTip").querySelector("button").focus();
  return;
 }
 if(a==="frame"){
  if(!B.frameUp(id)){const f=B.view();$("dbMessage").textContent="Earn star treats in games, then frame this card. \u2605 "+f.stars+" / "+f.frames[f.frame[id]|0];return}
  refresh();open("card");return;
 }
 if(a==="invite"){
  // Recheck before replacing the current visitor. Another tab may have reset the profile.
  if(!window.ZVillage?.canOpen?.())return render(mode,"reload");
  if(!B.invite(id)){error();return}
  refresh();dlg.close();if(!v.open)$("villageOpen").click();
  if(v.classList.contains("cove")&&!$("cTown").hidden&&$("myPup").hidden)$("cTown").click();
  return;
 }
 if(a==="quiz")question=puzzle(id);
 if(a==="pick"){
  $("dbMessage").textContent="";
  if(question.opts[n]!==question.a){showHint(button);return}
  const repeat=s.solved.includes(id);
  if(!repeat&&!B.solve(id)){error();return}
  if(!repeat)cardSource=bookSnapshot();
  dlg.querySelectorAll(".db-answers button").forEach(x=>x.disabled=true);
  button.classList.add("got");
  const pack=B.view().packs>s.packs;
  $("dbTip").innerHTML="<b>Right! "+question.a+(!repeat?" · +1 ★ treat":"")+(pack?" · Free pack!":"")+"</b> "+btn("list","My cards","go");
  window.ZKo?.scan?.($("dbTip"));
  $("dbTip").querySelector("button").focus();
  refresh();return;
 }
 if(a==="throw"){
  if(hit)return;
  const runner=$("dbRunner"),ball=$("dbBall");
  if(!runner||!ball)return;
  const ms=matchMedia("(prefers-reduced-motion: reduce)").matches?0:1600;
  hit=1;button.textContent="Fetch!";
  const pup=runner.querySelector(".db-pup");
  if(ms)ZBreeds.prepare(runner);
  anim=runner.animate([{transform:"translateX(0)"},{transform:"translateX(140%)"},{transform:"translateX(0)"}],ms);
  ball.animate([{transform:"translate(0,0)"},{transform:"translate(160%,-210%)"},{transform:"translate(350%,0)"},{transform:"translate(0,0)"}],{duration:ms,easing:"ease-out"});
  const trip=anim;
  let raf;
  if(ms){
   const update=()=>{
    const t=trip.currentTime/ms,dir=t<.5?1:-1;
    ZBreeds.pose(pup,t<.96&&(t*6)%1>.36?"run":"step",dir);
    if(trip.playState==="running")raf=requestAnimationFrame(update);
   };
   update();
  }
  anim.onfinish=anim.oncancel=()=>{cancelAnimationFrame(raf);ZBreeds.pose(pup,"sit",1);hit=0;button.textContent="Throw again"};
  return;
 }
 if(a==="prev"||a==="next"||a==="page"){page=a==="page"?n:(page+(a==="next"?1:5))%6;return render("list",a==="page"?"close":a)}
 if(a==="list"&&(mode==="card"||mode==="quiz"))return render("list","dog-"+id);
 render(a);
});
// Guest care: tap the visitor for Pet / Treat / Card, or stroke it to pet. No bones, no saved state.
// guest.dataset.care is "menu" | "pet" | "treat" while active (world sim holds the dog still), removed when done.
// World owns guest.style.transform and .db-pup transforms; reactions only add <i class="dg-fx"> children and CSS on .db-breed.
const ico=s=>'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">'+s+'</svg>';
const heart=ico('<path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>');
const biscuit=ico('<circle cx="12" cy="12" r="9"/><g fill="#8a5a22"><circle cx="9" cy="9" r="1.3"/><circle cx="15" cy="10" r="1.3"/><circle cx="11" cy="15" r="1.3"/><circle cx="15.5" cy="15" r="1"/></g>');
const cardIco=ico('<rect x="5" y="3" width="14" height="18" rx="2.5"/><circle cx="12" cy="10" r="3" fill="#fff"/><rect x="8" y="15" width="8" height="2" rx="1" fill="#fff"/>');
const care=document.createElement("div");
// A held key must not spend another star or activate the control that just gained focus.
for(const el of [home,dlg,guest,care])el.addEventListener("keydown",e=>{
 if(e.repeat&&(e.key==="Enter"||e.key===" ")){e.preventDefault();e.stopPropagation()}
},true);
care.id="dogCare";care.hidden=true;care.setAttribute("role","group");
care.innerHTML=[["pet","Pet",heart],["treat","Treat",biscuit],["card","Card",cardIco]].map(([k,t,i])=>'<button type="button" data-guest="'+k+'">'+i+'<span>'+t+'</span></button>').join("")+
 '<button type="button" data-guest="close" aria-label="Close">×</button><b role="status"></b>';
const star=document.createElement("button");
star.type="button";star.dataset.guest="star";care.insertBefore(star,care.lastChild);
function stars(){
 const s=B.view(),n=s.bond[s.visitor];
 star.disabled=n>=6;
 star.innerHTML='<span>'+stage(n)+' · '+n+'/6 ♥</span><strong>'+(n>=6?'Gold card':s.stars?'Give ★ · '+s.stars+' left':'Earn ★ · '+s.practice+'/5')+'</strong>';
}
guest.after(care);
let busy=0,careTimer,stroke;
function openCare(){
 const i=B.view().visitor;if(i==null||guest.hidden)return;
 if(String(i)!==guest.dataset.dog)return refresh();
 careSource=bookSnapshot();
 care.setAttribute("aria-label","Care for "+title(i));
 stars();care.hidden=false;guest.setAttribute("aria-expanded","true");
 if(!busy)guest.dataset.care="menu";
 // one layout read per open: above the dog, kept inside the stage, below it when there is no room
 const p=(care.offsetParent||guest.parentElement).getBoundingClientRect(),g=guest.getBoundingClientRect(),w=care.offsetWidth,h=care.offsetHeight;
 let y=g.top-p.top-h-14;if(y<4)y=Math.max(4,Math.min(p.height-h-4,g.bottom-p.top+22));
 care.style.left=Math.round(Math.max(4,Math.min(p.width-w-4,g.left-p.left+(g.width-w)/2)))+"px";
 care.style.top=Math.round(y)+"px";
 care.firstChild.focus({preventScroll:true});
}
function closeCare(hard){
 if(hard)stroke=null;
 care.hidden=true;guest.removeAttribute("aria-expanded");
 if(hard){clearTimeout(careTimer);busy=0;guest.querySelectorAll(".dg-fx").forEach(x=>x.remove())}
 if(!busy)delete guest.dataset.care;
}
function react(kind){   // one reaction at a time, at most 4 fx nodes; repeatable once it ends
 if(busy||guest.hidden||!v.open)return;
 const pet=kind==="pet",name=title(guest.dataset.dog);
 busy=1;guest.dataset.care=kind;
 guest.insertAdjacentHTML("beforeend",(pet?"":'<i class="dg-fx dg-biscuit">'+(kind==="star"?"★":biscuit)+'</i>')+[6,68,37].map((x,k)=>'<i class="dg-fx dg-heart" style="--x:'+x+';--k:'+k+'">'+heart+'</i>').join(""));
 care.lastChild.textContent=pet?name+" loves that!":"Yum! "+name+" is happy!";
 careTimer=setTimeout(()=>{
  busy=0;guest.querySelectorAll(".dg-fx").forEach(x=>x.remove());
  if(care.hidden)delete guest.dataset.care;else guest.dataset.care="menu";
 },pet?1300:2500);
}
guest.addEventListener("guest-treat",()=>react("treat"));
const showCard=()=>{id=B.view().visitor;if(id!=null){page=Math.floor(id/5);open("card")}};
guest.onclick=e=>{
 const s=stroke;stroke=null;
 if(e.detail&&s&&s.done)return;   // that touch was a stroke, not a tap
 if(care.hidden)openCare();else closeCare();
};
guest.addEventListener("pointerdown",e=>{
 if(!e.isPrimary)return;
 stroke={x:e.clientX,y:e.clientY,d:0};
 if(guest.hasPointerCapture(e.pointerId)===false&&e.buttons)guest.setPointerCapture(e.pointerId);
});
guest.addEventListener("pointermove",e=>{
 const s=stroke;if(!e.isPrimary||!s||s.end||s.done)return;
 s.d+=Math.hypot(e.clientX-s.x,e.clientY-s.y);s.x=e.clientX;s.y=e.clientY;
 if(s.d>18){s.done=1;react("pet")}   // pets once per stroke
});
["pointerup","pointercancel","pointerleave"].forEach(t=>guest.addEventListener(t,()=>{if(stroke)stroke.end=1}));
care.addEventListener("click",e=>{
 e.stopPropagation();
 const b=e.target.closest("[data-guest]");
 if(!b)return;
 const a=b.dataset.guest;
 if(a==="star"){
  if(busy)return;
  if(!careSource||careSource!==bookSnapshot()){closeCare(true);refresh();return}
  const s=B.view(),i=s.visitor;
  if(!s.stars){closeCare();showCard();$("dbMessage").textContent="Earn a star treat by solving a new card, comparing correctly on your first try or getting 5 answers right in games.";return}
  if(!B.shareStar(i)){star.textContent=document.documentElement.lang==="ko"?"저장을 확인해 주세요.":"Check your save.";return}
  careSource=bookSnapshot();
  refresh();stars();react("star");guest.dispatchEvent(new Event("guest-bond"));return;
 }
 if(a==="pet"||a==="treat")return react(a);
 closeCare();
 if(a==="card")showCard();else guest.focus({preventScroll:true});
});
["pointerdown","pointerup"].forEach(t=>care.addEventListener(t,e=>e.stopPropagation()));   // nothing under the strip reacts
care.addEventListener("keydown",e=>{
 if(e.key!=="Escape")return;
 e.preventDefault();e.stopPropagation();closeCare();guest.focus({preventScroll:true});
});
document.addEventListener("pointerdown",e=>{if(!care.hidden&&!care.contains(e.target)&&!guest.contains(e.target))closeCare()},true);   // any other activity
home.onclick=()=>open();
dlg.addEventListener("close",()=>{anim?.cancel();if(pack)quiet();refresh()});
document.addEventListener("visibilitychange",()=>{if(document.hidden&&pack&&dlg.open)unwrap()});
document.addEventListener("visibilitychange",()=>{if(document.hidden)closeCare(true)});
for(const key of ["cReturn","cTown","vMode","vClose","myBar","storyOpen","vRevenge"])$(key)?.addEventListener("click",()=>closeCare(true));
window.addEventListener("resize",()=>{if(!care.hidden)closeCare()});
v.addEventListener("close",()=>closeCare(true));
v.addEventListener("close",refresh);
window.addEventListener("pageshow",refresh);
refresh();
// 12-18 the first open of the book stalled (~0.2 s on a phone, mostly first-time text shaping); later opens were fast.
// Lay the list out once, invisibly, while the home screen is idle, so the first tap feels like the later ones.
function queueWarmup(){
 (window.requestIdleCallback||(f=>setTimeout(f,1500)))(warmBook,{timeout:4000});
}
function warmBook(){
 if(dlg.open||pack||dlg.childElementCount)return;
 // A returning player cannot open the book until the village closes.
 if(v.open){v.addEventListener("close",queueWarmup,{once:true});return;}
 // show() clears keyboard focus in another sheet even when the dialog is invisible.
 const style=dlg.style.cssText;
 warming=true;
 try{
  dlg.style.cssText="visibility:hidden;display:flex;flex-direction:column";
  render("list");void dlg.offsetHeight;
 }catch{}finally{
  dlg.style.cssText=style;
  warming=false;
 }
}
queueWarmup();
})();
