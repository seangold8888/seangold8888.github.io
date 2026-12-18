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
 // Illustrations never read or write the child's answers. The full guide uses the
 // same exercise format with an operation selected from this week's practice.
 function family(){
   if(parent.hidden)return;
   const ko=document.documentElement.lang==="ko", t=(en,kr)=>ko?kr:en;
   const years=age(), owned=window.ZFamily?.owned();
   const a=owned?week():null;
   const k=a?.weak?.k || (years>=10?"div":years>=8?"mul":"sub");
   const older=years>=9;
   const [base,y]=({
     add:older?[38,27]:[6,5],sub:older?[62,37]:[8,3],
     mul:older?[7,8]:[4,4],div:older?[72,8]:[12,3]
   })[k];
   const symbol={add:"+",sub:"−",mul:"×",div:"÷"}[k];
   const offset=owned?(new Date().getDay()+6)%7:0;
   const step=k==="div"?y:1;
   const x=base+step*offset, next=base+step*((offset+1)%7);
   const equation=x+" "+symbol+" "+y;
   const result={add:x+y,sub:x-y,mul:x*y,div:x/y}[k];
   const question={
     add:t(`Start with ${x} treats. Add ${y} more. How many now?`,`간식 ${x}개에 ${y}개를 더하면 모두 몇 개일까요?`),
     sub:t(`Hide ${y} of the ${x} treats. How many can you see?`,`간식 ${x}개 중 ${y}개를 숨기면 몇 개가 보일까요?`),
     mul:t(`Each of ${x} pups has ${y} treats. How many in all?`,`강아지 ${x}마리가 간식을 ${y}개씩 받으면 모두 몇 개일까요?`),
     div:t(`Share ${x} treats equally among ${y} pups. How many each?`,`간식 ${x}개를 강아지 ${y}마리에게 똑같이 나누면 몇 개씩 줄까요?`)
   }[k];
   const tens=Math.ceil(x/10)*10-x;
   const reason={
     add:tens&&tens<y?x+" + "+tens+" + "+(y-tens):result+" − "+x+" = "+y,
     sub:result+" + "+y+" = "+x,
     mul:x<=5?Array(x).fill(y).join(" + "):"5 × "+y+" + "+(x-5)+" × "+y,
     div:result+" × "+y+" = "+x
   }[k];
   const answer={add:next+y,sub:next-y,mul:next*y,div:next/y}[k];
   const follow=next+" "+symbol+" "+y+" = "+answer;
   const activity='<div class="familyTask"><b>'+t("Ask together","아이에게 물어보세요")+'</b><p>'+question+
      '</p><details><summary>'+t("Show answer and follow-up","풀이와 다음 질문 보기")+'</summary><p>'+equation+' = <b>'+result+'</b> · '+reason+
      '</p><p>'+t("Tomorrow, try a new number","내일은 숫자를 바꿔 보세요")+'<br>'+follow+'</p></details></div>';
   if(!owned){
     const label=t("Preview the weekly guide","주간 가이드 미리보기");
     coach.innerHTML='<details class="guideExample"><summary>'+label+'</summary><div class="kidWeek"><b>'+
        t("Example only · Fictional answers","예시 · 실제 아이 기록이 아니에요")+'</b><p class="familyExampleSum">'+equation+
        '</p><p>'+t("Missed it on Monday. Got it first try on Thursday.","월요일에는 틀렸어요. 목요일에는 첫 시도에 맞혔어요.")+
        '</p>'+activity+'</div></details>';
     return;
   }
   const title='<h3>Weekly practice guide</h3>';
   const focus=a.weak?t(ops[k]+" · "+a.weak.ok+" of "+a.weak.n+" right first try",
     ({add:"덧셈",sub:"뺄셈",mul:"곱셈",div:"나눗셈"})[k]+" · "+a.weak.n+"문제 중 "+a.weak.ok+"문제 첫 시도 정답"):
     t("An activity to start with","함께 시작할 활동");
   coach.innerHTML=title+'<div class="kidWeek"><b>Last 7 days · '+a.days+(a.days===1?' practice day':' practice days')+'</b><div class="dayDots" aria-hidden="true">'+a.dots+'</div><small>Gold marks practice. Today is on the right.</small><p>'+
      (a.n?a.ok+' of '+a.n+' right first try':'No answers yet')+(a.prior&&!a.limited?' · Previous week '+a.priorOk+'/'+a.prior:'')+'</p>'+
      (a.later.length?'<p><b>Got it on a later day</b><br>'+a.later.slice(-3).join(' · ')+'</p>':'')+
      '<p>'+focus+'</p>'+activity+
      (a.limited?'<small>Based on the latest 800 answers.</small>':'')+'</div>';
 }
 new MutationObserver(family).observe(parent,{attributes:true,attributeFilter:["hidden"]});
 window.addEventListener("progressreset",()=>{home();family()});
 window.addEventListener("familychange",family);
 window.addEventListener("pageshow",home);
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)home()});
 $("village").addEventListener("close",home);home();
})();
