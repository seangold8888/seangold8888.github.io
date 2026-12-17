(() => {
"use strict";
const $=id=>document.getElementById(id),B=window.ZBook,{dogs,art}=ZBreeds;
const pages=["Little paws","Trail buddies","Big friends","Sheep herders","Working dogs","World tour"];
const decor=["Daisies","Butterflies","Pine trees","Birdhouse","Fountain","Bunting"];
const icon=["🌼","🦋","🌲","🏡","⛲","🚩"];
const guest=$("dogGuest"),home=$("bookOpen"),v=$("village");
const dlg=document.createElement("dialog");
dlg.id="dogBook";dlg.setAttribute("aria-label","Dog Book");document.body.append(dlg);
const btn=(a,t,cls="")=>'<button type="button" data-do="'+a+'" class="'+cls+'">'+t+'</button>';
const title=i=>dogs[i][0];
const num=i=>String(i+1).padStart(2,"0");
const progress=(n,total)=>'<progress max="'+total+'" value="'+n+'"></progress>';
let page=0,id=0,question,mode="list",anim,hit=0;
function refresh(){
 const s=B.view(),g=ZGear.view(),i=s.visitor;
 home.innerHTML='<span class="db-stack" aria-hidden="true">★</span><b>Dog Book <small>'+s.ids.length+'/30</small></b><strong>'+(s.packs?'Open pack ×'+s.packs:s.park?'Dog Park':'Kit '+g.level+' ›')+'</strong>';
 $("bankN").textContent=s.bones;
 guest.hidden=i==null;
 if(i!=null&&guest.dataset.dog!==String(i)){
  guest.dataset.dog=i;
  guest.setAttribute("aria-label","Meet "+title(i)+" · visiting dog");
  guest.innerHTML=art(i,true)+'<span>Guest</span>';
 }

}
function open(view="list"){
 if(!dlg.open)dlg.showModal();
 render(view);
}
function render(view){
 mode=view;
 const s=B.view(),g=ZGear.view(),full=s.park;
 if(anim){anim.cancel();anim=null}
 let body="",head="Dog Book",back="list";
 if(mode==="list"){
  const start=5*page,done=s.pages.includes(page);
  body='<section class="db-reward"><div><b>'+(full?'All 30 friends!':s.packs?'A surprise for you!':'Free card pack')+'</b><small>'+(full?'The dog park is open.':s.packs?'Always a new breed.':s.tomorrow?'2 free packs a day. More tomorrow, or choose a card with bones!':s.progress+' / 10 correct · Keep playing!')+'</small>'+(!full&&!s.packs&&!s.tomorrow?progress(s.progress,10):'')+'</div>'+
    (full?btn("park","Dog Park","sun"):s.packs?btn("open","Open ×"+s.packs,"sun"):btn("help","How?"))+'</section>'+
    '<nav>'+btn("prev","‹","arrow")+'<div><b>'+pages[page]+'</b><small>'+(page+1)+' / 6 · '+(done?'Got ':'Earn ')+decor[page]+' '+icon[page]+'</small></div>'+btn("next","›","arrow")+'</nav><div class="db-grid">';
  for(let i=start;i<start+5;i++){
   const has=s.ids.includes(i);
   body+=btn("dog-"+i,'<small>'+num(i)+(i%5===4?' ★':'')+'</small>'+art(i)+'<b>'+title(i)+'</b><em>'+(has?(s.solved.includes(i)?'✓ Solved':'Play math'):(s.packs>=30-s.ids.length?'In a pack':B.cost(i)+' bones'))+'</em>',(has?'found':'missing')+(i%5===4?' rare':''));
  }
  body+=btn('park','<strong>'+icon[page]+'</strong><b>'+(full?'Dog Park':'Garden')+'</b><small>'+s.pages.length+' / 6 gifts</small>','gift')+'</div>'+
    '<section class="db-kit">'+btn("gear","Kit "+g.level+" ›")+'<div><b>'+(g.next?g.next-g.right+' right to level up':'All boosts ready')+'</b>'+progress(g.right,g.next||60)+'</div><b>'+s.bones+' bones</b></section>';
 }else if(mode==="gear"||mode==="help"){
  head=mode==="gear"?"My kit":"Free packs";
  body=mode==="gear"?'<h3>Auto kit · Level '+g.level+'</h3><p>Correct answers grow your kit. New boosts start next round.</p>'+
   ["🐾 More friends & Super Move","🛡 First shield","⚡ Power boost & 10 gems","🛡 Second shield","⚡ Extra power & 10 more gems"].map((t,i)=>'<div class="db-row '+(g.level>i?'got':'')+'"><b>'+["Start","5 right","15 right","30 right","60 right"][i]+'</b><span>'+t+'</span></div>').join("")+
   '<p>🐾 Parade grows your team and Super Move.</p><p>🧲 Flight pulls stars closer at each level.</p><p>🛡 Protect your plane and pizza with shields.</p>':
   '<h3>One new dog in every pack</h3><p>Finish your first game. Beat a new boss. Get 10 answers right in games or Number Fetch.</p><p>Each goal earns a free pack. Solve 5 different dog cards for another one.</p><p>Or choose a card for 50 bones. A star card costs 100. These dogs visit, so you can still adopt your own pup.</p><p>Find all 5 dogs on a page to decorate the village. Collect all 30 to open the park.</p>';
  body+=btn("list","Back to cards","go");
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
  body='<div class="db-detail '+(fresh?'reveal':'')+'"><div class="db-image">'+art(id)+'<b>№ '+num(id)+'</b></div><h3>'+name+'</h3><small>'+place+' · '+trait+'</small>'+
    '<div class="db-measure"><span>This dog</span><b>'+cm+' cm</b><b>'+kg+' kg</b></div></div>';
  if(quiz){
    body+='<h4>'+question.q+'</h4><section class="db-answers">'+question.opts.map((a,k)=>btn("pick-"+k,a)).join("")+'</section><p id="dbTip" role="status">Take your time.</p>';
  }else if(owned){
   body+='<div class="db-actions">'+btn("quiz",solved?"✓ Play again":"Play math","go")+btn("invite","Visit village","sun")+'</div><small>'+s.solved.length+' / 30 solved · '+(full?'All dogs found!':'Every 5 different cards earn a pack')+'</small>';
  }else{
   body+='<p>You have '+s.bones+' bones. A card brings a visitor to your village.</p>';
   if(s.packs>=30-s.ids.length)body+=btn("open","Open free pack","sun");
   else if(s.bones<price)body+='<b>Earn '+(price-s.bones)+' more bones in games.</b>';
   else if(mode==="confirm")body+='<div class="db-actions">'+btn("card","Cancel")+btn("buy","Spend "+price+" bones","sun")+'</div>';
   else body+=btn("confirm","Choose for "+price+" bones","go");
  }
 }
 dlg.innerHTML='<div class="db-head">'+(mode==="list"?btn("help","?","arrow"):btn(back,"‹","arrow"))+'<h2>'+head+'</h2>'+btn("close","×","arrow")+'</div><div class="db-scroll">'+body+'<div id="dbMessage" role="status"></div></div>';
 dlg.querySelector('[data-do="close"]').setAttribute("aria-label","Close book");
 dlg.querySelector('.db-scroll').scrollTop=0;
}
function puzzle(i){
 let age=6;try{age=Number(localStorage.getItem("zizzan:age"))||6}catch{}
 const [,,,kg]=dogs[i],cm=dogs[i][2],n=2+i%4;
 let q,a,help,step=1;
 if(age<=6){
   const other=kg>12?5:15;
   q="Which weighs more? "+kg+" kg or "+other+" kg?";
   return {q,a:Math.max(kg,other),opts:[kg,other],help:"Look for the bigger number."};
 }else if(age===7){
   q="Your pup has "+n+" toys. Add 3 more. How many now?";a=n+3;help="Start at "+n+" and count up 3.";
 }else if(age===8){
   q=n+" dogs have 4 paws each. How many paws?";a=n*4;help=Array(n).fill(4).join(" + ");
 }else if(age===9){
   a=3+i%6;q="Share "+(a*n)+" balls equally among "+n+" dogs. How many each?";help=n+" × ? = "+a*n;
 }else if(age===10){
   q="This dog is "+cm+" cm tall. How much taller than a 12 cm toy?";a=cm-12;help=cm+" − 12";step=2;
 }else if(age===11){
   q="Three dogs weigh "+kg+", "+(kg+1)+" and "+(kg+5)+" kg. What is the mean in kg?";a=kg+2;help="Add the 3 weights, then divide by 3.";
 }else{
   const per=[100,125,200,250][i%4];
   q="Each day uses "+per+" g of treats at the park. How many days will "+n+" kg last?";a=n*1000/per;help="Convert kg to g, then divide by "+per+".";step=2;
 }
 const opts=[a-step,a+step];opts.splice(Math.floor(Math.random()*3),0,a);
 return {q,a,help,opts};
}
function error(){ $("dbMessage").textContent="Could not save. Please check your storage and try again." }
function reveal(n,before){
 if(n===null){error();return}
 id=n;page=Math.floor(id/5);refresh();render("new");
 const now=B.view();
 if(now.pages.length>before.pages.length)$("dbMessage").textContent=now.park?"All 30! Dog Park is open.":icon[page]+" "+decor[page]+" added to your village!";
}
dlg.addEventListener("click",e=>{
 const button=e.target.closest("[data-do]");if(!button||button.disabled)return;
 const [a,k]=button.dataset.do.split("-"),n=Number(k),s=B.view();
 if(a==="close")return dlg.close();
 if(a==="dog"){id=n;return render("card")}
 if(a==="open")return reveal(B.open(),s);
 if(a==="buy"){
  if(!B.buy(id)){error();return}
  B.invite(id);return reveal(id,s);
 }
 if(a==="invite"){
  if(!B.invite(id)){error();return}
  refresh();dlg.close();if(!v.open)$("villageOpen").click();
  if(v.classList.contains("cove")&&!$("cTown").hidden&&$("myPup").hidden)$("cTown").click();
  return;
 }
 if(a==="quiz")question=puzzle(id);
 if(a==="pick"){
  if(question.opts[n]!==question.a){
   button.disabled=true;$("dbTip").textContent=question.help;return;
  }
  const repeat=s.solved.includes(id);
  if(!repeat&&!B.solve(id)){error();return}
  dlg.querySelectorAll(".db-answers button").forEach(x=>x.disabled=true);
  button.classList.add("got");
  const pack=B.view().packs>s.packs;
  $("dbTip").innerHTML="<b>Right! "+question.a+(pack?" · Free pack!":"")+"</b> "+btn("list","My cards","go");
  refresh();return;
 }
 if(a==="throw"){
  if(hit)return;
  const runner=$("dbRunner"),ball=$("dbBall");
  if(!runner||!ball)return;
  const ms=matchMedia("(prefers-reduced-motion: reduce)").matches?0:1600;
  hit=1;button.textContent="Fetch!";
  anim=runner.animate([{transform:"translateX(0)"},{transform:"translateX(140%)"},{transform:"translateX(0)"}],ms);
  ball.animate([{transform:"translate(0,0)"},{transform:"translate(160%,-210%)"},{transform:"translate(350%,0)"},{transform:"translate(0,0)"}],{duration:ms,easing:"ease-out"});
  anim.onfinish=anim.oncancel=()=>{hit=0;button.textContent="Throw again"};
  return;
 }
 if(a==="prev"||a==="next"||a==="page"){page=a==="page"?n:(page+(a==="next"?1:5))%6;return render("list")}
 render(a);
});
guest.onclick=()=>{id=B.view().visitor;if(id!=null){page=Math.floor(id/5);open("card")}};
home.onclick=()=>open();
dlg.addEventListener("close",()=>{anim?.cancel();refresh()});
v.addEventListener("close",refresh);
window.addEventListener("pageshow",refresh);
refresh();
})();