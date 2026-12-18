(() => {
 "use strict";
 const $=id=>document.getElementById(id),M=window.ZMail;
 if(!M)return;
 const mail=$("pupMail"),sheet=$("kidDialog"),body=$("kidContent");
 mail.hidden=false;
 const title=$("kidTitle"),coach=$("weeklyCoach"),parent=$("parent");
 const ops={add:"Addition",sub:"Subtraction",mul:"Multiplication",div:"Division"};
 function age(){try{return Number(localStorage.getItem("zizzan:age"))||0}catch{return 0}}
 const show=h=>{title.textContent=h;if(!sheet.open)sheet.showModal();body.scrollTop=0};
 function home(){
   const s=M.view(),unread=s.opened<s.count;
   mail.classList.toggle("waiting",unread);
   $("mailText").textContent=unread?"Open!":s.last===M.day()?"Letters":"Mail "+s.progress+"/5";
   mail.setAttribute("aria-label",unread?"Open your new puppy letter":"Pup Mail. Five right answers earn a letter.");
 }
 $("kidClose").onclick=()=>sheet.close();
 // One postcard per play day, not a consecutive-day streak. Partial progress carries over.
 const notes=[
  "I heard a crumb fall in the kitchen. These big ears catch everything!",
  "A little cloud followed me home. It was my reflection in a puddle!",
  "I dug a tiny tunnel under the blanket. Meet me on the other side!",
  "My tail is a little cinnamon roll. What shape is yours?",
  "A leaf got stuck in my curls. I wore it like a crown.",
  "I followed a delicious smell all the way back to my own bowl.",
  "Both ears went swimming in my water bowl today. Splash!",
  "I saved a surprise in my beard. It was a noodle.",
  "I tried to sing your name. It came out as a yodel!",
  "My nose made a little heart on the window. I left it there for you.",
  "I tried to count my spots. Can you help me with the ones on my back?",
  "I shook after a swim. Now everyone else is wet too!",
  "I swept the porch with my tail. Then the wind brought all the leaves back!",
  "I challenged my shadow to a race. We tied!",
  "My ears saw the sunrise first. I was still asleep.",
  "I got all the sheep home. Even the one pretending to be a rock!",
  "The grass was taller than me. Did you see my ears go by?",
  "A tiny bird tried to borrow some of my fluff for a nest.",
  "I lined up my balls by color. The red one keeps rolling away!",
  "I checked every corner of the garden. Your favourite ball is safe!",
  "I carried our picnic up the hill. You bring the blanket!",
  "I pulled the sled up the hill. Ready to ride down together?",
  "I smiled at a snowman. He smiled right back!",
  "I took one giant step over the puddle. My back paws missed!",
  "I paddled out to fetch a stick. I came back with a whole branch!",
  "I heard a rustle by the gate. A sparrow was hopping in my paw prints!",
  "I chased my curly tail. It knew every turn I was going to make!",
  "I curled my tail over my nose for a cozy nap. Sweet dreams!",
  "I stuck out my dark tongue at the mirror. Another pup did it too!",
  "I crawled under the sofa. Good news! I found your missing sock."
];
 function letter(n){
   const s=M.view(),done=s.last===M.day(),available=Math.min(s.count,30);
   const offset=(n*7)%30;
   const [dog,place,cm,kg,fact]=ZBreeds.dogs[offset];
   const card='<article class="letter"><div><span>FROM '+place.toUpperCase()+'</span><b>No. '+(offset+1)+'</b></div>'+ZBreeds.art(offset)+'<h3>'+dog+'</h3><p>'+notes[offset]+'</p><small>'+fact+' · '+cm+' cm · '+kg+' kg</small></article>';
   body.innerHTML=(!done?'<div class="mission"><b>Get 5 right on the first try</b><div class="pawdots" aria-label="'+s.progress+' of 5">'+[1,2,3,4,5].map(x=>'<i class="'+(x<=s.progress?'lit':'')+'">★</i>').join("")+'</div><small>Earn a puppy letter in any game. Take a break and keep your stars.</small></div><button class="kidGo" data-play="1">'+(!age()?"Choose my age":window.ZMyPup?.has()?"Play Number Fetch":"Meet my pup")+'</button>':'')+
     (s.count?card+(available>1?'<div class="mailNav"><button data-letter="'+(n-1)+'" aria-label="Older letter" '+(n<=s.count-available?'disabled':'')+'>‹</button><b>'+s.count+' play days</b><button data-letter="'+(n+1)+'" aria-label="Newer letter" '+(n===s.count-1?'disabled':'')+'>›</button></div>':''):'<div class="mailSample"><img src="village/mypup/cheddar_baby_happy.webp" alt=""><p>A different friend writes each day you finish. Meet all 30!</p></div>')+
     (done?'<p>Your letter is here! Play again another day for more mail.</p>':'');
   show("Pup Mail");M.open();home();
 }
 mail.onclick=()=>letter(Math.max(0,M.view().count-1));
 body.onclick=e=>{
   const b=e.target.closest("button");if(!b)return;
   if(b.hasAttribute("data-letter"))letter(+b.dataset.letter);
   else if(b.hasAttribute("data-play")){
     sheet.close();
     if(!age()){$("ages").querySelector("button").focus();return}
     document.dispatchEvent(new Event("pupmailplay"));
   }
 };
 function week(){
   const days=new Set(),prior=new Set(),now=new Date();
   for(let j=0;j<14;j++){
     const d=new Date(now.getFullYear(),now.getMonth(),now.getDate()-j);
     (j<7?days:prior).add(d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate());
   }
   let raw=[];try{raw=JSON.parse(localStorage.getItem("zizzan:log"))}catch{}
   const rows=Array.isArray(raw)?raw.filter(x=>x&&(x.ok===0||x.ok===1)):[];
   const current=rows.filter(x=>days.has(x.d)),previous=rows.filter(x=>prior.has(x.d));
   const right=a=>a.filter(x=>x.ok).length;
   // Match the same numeric expression across different days, never an immediate retry.
   const missed=new Map(),later=new Set();
   for(const x of rows){
     if(!days.has(x.d)&&!prior.has(x.d))continue;
     if(typeof x.q!=="string"||!/^[0-9 +÷×*/−=?().%\-]{3,40}$/.test(x.q))continue;
     const q=x.q.trim().replace(/\s*=\s*\?$/,"");
     if(!x.ok){missed.set(q,x.d);later.delete(q)}
     else if(days.has(x.d)&&missed.has(q)&&missed.get(q)!==x.d)later.add(q);
   }
   const groups=Object.keys(ops).map(k=>{
     const g=current.filter(x=>x.k===k);return {k,n:g.length,ok:right(g)};
   }).filter(x=>x.n>=3&&x.ok<x.n).sort((a,b)=>a.ok/a.n-b.ok/b.n||b.n-a.n);
   const active=new Set(current.map(x=>x.d));
   const dots=[...days].reverse().map(day=>'<i class="'+(active.has(day)?'played':'')+'"></i>').join("");
   return {n:current.length,ok:right(current),days:active.size,dots,later:[...later],
     prior:previous.length,priorOk:right(previous),weak:groups[0],limited:rows.length>=800};
 }
 function family(){
   if(parent.hidden)return;
   const title="<h3>Weekly practice guide</h3>";
   if(!window.ZFamily?.owned()){
     coach.innerHTML=title+'<p>Family shows what clicked on a later day and suggests a short activity to try together.</p><details><summary>See a sample</summary><div class="kidWeek"><b>Example · Got it later!</b><p>8 − 3 was tricky on Monday. Right first try on Thursday.</p>Try subtraction with toys. Start with 8, hide 3, then ask how many are left.</div></details>';
     return;
   }
   const hints={add:"Put 6 toys with 5 more. How many now? (11)",sub:"Take 3 toys away from 8. How many are left? (5)",mul:"Count the paws on 4 dogs. (16)",div:"Share 12 treats equally among 3 pups. (4 each)"};
   const older={add:"Add 38 and 27 by making 40 first. (65)",sub:"Count up from 37 to 62. How far is it? (25)",mul:"Work out 7 × 8 as 5 × 8 plus 2 × 8. (56)",div:"Split 72 biscuits into 8 equal bags. (9 each)"};
   const a=week(),k=a.weak?.k;
   coach.innerHTML=title+'<div class="kidWeek"><b>Last 7 days · '+a.days+(a.days===1?' practice day':' practice days')+'</b><div class="dayDots" aria-hidden="true">'+a.dots+'</div><small>Gold marks practice. Today is on the right.</small><p>'+
      (a.n?a.ok+' of '+a.n+' right first try':'No answers yet')+(a.prior?' · Previous week '+a.priorOk+'/'+a.prior:'')+'</p>'+
      (a.later.length?'<p><b>Got it on a later day</b><br>'+a.later.slice(-3).join(' · ')+'</p>':'')+
      '<b>Try together</b><p>'+(k?ops[k]+' ('+a.weak.ok+'/'+a.weak.n+'). '+(age()>8?older:hints)[k]:a.n?'Ask your child to teach you one answer they got right.':'Play one short round together.')+'</p>'+
      (a.limited?'<small>Based on the latest 800 answers.</small>':'')+'</div>';
 }
 new MutationObserver(family).observe(parent,{attributes:true,attributeFilter:["hidden"]});
 window.addEventListener("progressreset",()=>{home();family()});
 window.addEventListener("familychange",family);
 window.addEventListener("pageshow",home);
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)home()});
 $("village").addEventListener("close",home);home();
})();
