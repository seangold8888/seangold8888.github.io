(() => {
 "use strict";
 const $=id=>document.getElementById(id),M=window.ZMail;
 if(!M)return;
 const mail=$("pupMail"),sheet=$("kidDialog"),body=$("kidContent");
 mail.setAttribute("aria-haspopup","dialog");mail.setAttribute("aria-controls",sheet.id);
 mail.setAttribute("aria-describedby","mailHint");
 mail.hidden=false;
 const title=$("kidTitle"),coach=$("weeklyCoach"),parent=$("parent");
 const ops={add:"Addition",sub:"Subtraction",mul:"Multiplication",div:"Division"};
 function age(){try{return Number(localStorage.getItem("zizzan:age"))||0}catch{return 0}}
 function home(){
   const s=M.view(),unread=s.opened<s.count,done=s.last===M.day();
   mail.classList.toggle("waiting",unread);
   $("mailText").textContent=unread?"Open!":done?"Letters":"Mail "+s.progress+"/5";
   mail.setAttribute("aria-labelledby",unread?"mailText mailSubject":"mailText");
   $("mailHint").textContent=unread?"Open your new puppy letter":done?
     "Your letter is here! Play again another day for more mail.":"Get 5 right on the first try";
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
   // Another tab can reset or advance the mailbox while an arrow is visible.
   n=Math.max(s.count-available,Math.min(n,s.count-1));
   const offset=(n*7)%30;
   const [dog,place,cm,kg,fact]=ZBreeds.dogs[offset];
   const card='<article class="letter" tabindex="-1" aria-labelledby="letterTitle" aria-describedby="letterText"><div><span>FROM '+place.toUpperCase()+'</span><b>No. '+(offset+1)+'</b></div>'+ZBreeds.art(offset)+'<h3 id="letterTitle">'+dog+'</h3><p id="letterText">'+notes[offset]+'</p><small>'+fact+' · '+cm+' cm · '+kg+' kg</small></article>';
   const stars='<div class="pawdots" role="progressbar" aria-labelledby="mailGoal" aria-valuemin="0" aria-valuemax="5" aria-valuenow="'+s.progress+'" aria-valuetext="'+s.progress+'/5">'+
     [1,2,3,4,5].map(x=>x<=s.progress?'<i class="lit" aria-hidden="true">★</i>':'<i aria-hidden="true">☆</i>').join("")+'<span aria-hidden="true">'+s.progress+'/5</span></div>';
   body.innerHTML=(!done?'<div class="mission"><b id="mailGoal">Get 5 right on the first try</b>'+stars+'<small>Earn a puppy letter in any game. Take a break and keep your stars.</small></div><button class="kidGo" data-play="1">'+(!age()?"Choose my age":window.ZMyPup?.has()?"Play Number Fetch":"Meet my pup")+'</button>':'')+
     (s.count?card+(available>1?'<div class="mailNav"><button data-letter="'+(n-1)+'" aria-label="Older letter" '+(n<=s.count-available?'disabled':'')+'>‹</button><b>'+s.count+' play days</b><button data-letter="'+(n+1)+'" aria-label="Newer letter" '+(n===s.count-1?'disabled':'')+'>›</button></div>':''):'<div class="mailSample"><img src="village/mypup/cheddar_baby_happy.webp" alt=""><p>A different friend writes each day you finish. Meet all 30!</p></div>')+
     (done?'<p>Your letter is here! Play again another day for more mail.</p>':'');
   if(!sheet.open){
     title.textContent="Pup Mail";sheet.showModal();sheet.scrollTop=0;
   }else if(available){
     const next=body.querySelector(".letter");
     next.focus({preventScroll:true});next.scrollIntoView({block:"start"});
   }else{sheet.scrollTop=0;$("kidClose").focus();}
   M.open();home();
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
   let raw=[],filter="",level=0;
   try{
     filter=localStorage.getItem("zizzan:ops")||"";
     const lv=Number(localStorage.getItem("zizzan:level"));
     if(Number.isInteger(lv)&&lv>=1&&lv<=27)level=lv;
     raw=JSON.parse(localStorage.getItem("zizzan:log"));
   }catch{}
   const report=ZAdventure.reportWeek(raw,[...prior,...days]);
   const {current,previous,retry,canCompare,partial,limited}=report;
   const right=a=>a.filter(x=>x.ok).length;
   const selected=filter.split(",").filter(k=>Object.hasOwn(ops,k));
   const {operation:weak,step}=ZAdventure.weeklyFocus(report,document.documentElement.lang==="ko",selected.join(","));
   const recent=!partial&&current.slice().reverse().find(x=>!x.ok&&Object.hasOwn(ops,x.k)&&
     (!selected.length||selected.includes(x.k)));
   const active=new Set(current.map(x=>x.d));
   const dots=[...days].reverse().map(day=>'<i class="'+(active.has(day)?'played':'')+'"></i>').join("");
   return {n:current.length,ok:right(current),days:active.size,dots,retry,recent:recent?.k,
     prior:previous.length,priorOk:right(previous),weak,step,canCompare,partial,limited,selected,level};
 }
 // When the report points to a step such as place value, model that skill with two
 // new questions. Keep the pair stable for today, without reading any saved question text.
 function stepActivity(step,ko,t,skill){
   const C=window.Curriculum,H=window.ZMathHint;
   if(!step||!C||!H||(!ko&&!window.QuizEN))return;
   const date=new Date(),day=Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/864e5;
   // Match the operation as well as the step. Steps 1–4 use the bounded
   // starter activities below. Legacy rows without an operation keep a step example.
   const op=skill?.key;
   const type=ZAdventure.practiceType(skill);
   if(op&&!type)return;
   const types=type?[type]:({18:["placeDigit"],24:["fracReduce"],25:["average"],26:["percentOf"]})[step]||
     C.levelById(step).types.filter(type=>type!=="hundred");
   if(!types.length)return;
   let state=(day*31+step)>>>0;
   const rng=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
   const text=s=>s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
   const pair=[];
   for(let i=0;i<48&&pair.length<2;i++){
     const p=C.makeProblem(step,rng,types[day%types.length]);
     if(op && !p.text.includes({add:"+",sub:"−",mul:"×",div:"÷"}[op]))continue;
     const q=H.display(ko?p.text:window.QuizEN.text(p)),hint=H(p);
     if(!q||!hint||!Number.isSafeInteger(p.answer)||q===pair[0]?.q||p.answer===pair[0]?.answer)continue;
     // Equal values can hide behind different numerators, such as 3/5 and 6/10.
     const denominator=Number(p.text.match(/=\s*[□?]\/(\d+)$/)?.[1]);
     if(denominator&&pair[0]?.denominator&&p.answer*pair[0].denominator===pair[0].answer*denominator)continue;
     pair.push({q,answer:p.answer,denominator,tip:hint.tip,line:hint.line});
   }
   if(pair.length!==2)return;
   const [first,next]=pair;
   const answer=n=>'<b>'+t("Answer ","정답 ")+n+'</b>';
   return '<div class="familyTask stepExample" data-noko><b>'+t("Step "+step+" example",step+"단계 예시")+'</b><p>'+text(first.q)+
      '</p><details><summary>'+t("Show answer and follow-up","풀이와 다음 질문 보기")+'</summary><p>'+answer(first.answer)+
      '<br>'+text(first.tip)+(first.line?'<br>'+text(first.line):'')+'</p><p class="another"><strong>'+t("Try another together","한 문제 더 물어보세요")+
      '</strong><span>'+text(next.q)+'</span>'+answer(next.answer)+'</p></details></div>';
 }
 // Illustrations never read or write the child's answers. The full guide uses the
 // same exercise format with an operation selected from this week's practice.
 function family(){
   if(parent.hidden)return;
   const ko=document.documentElement.lang==="ko", t=(en,kr)=>ko?kr:en;
   const years=age(), owned=window.ZFamily?.owned();
   const a=owned?week():null;
   const lv=a?.weak?.step||a?.level||0;
   const start=lv?(lv>=16?"div":lv>=13?"mul":lv<4?"add":"sub"):
     years>=10?"div":years>=8?"mul":"sub";
   const k=a?.weak?.key||a?.recent||(a?.selected.length&&!a.selected.includes(start)?a.selected[0]:start);
   const older=lv?lv>=11:years>=9;
   // Use one seven-day sequence for the question and the follow-up, including Sunday.
   function numbers(day){
     if(k==="mul")return (lv?lv>=14:older)?[[7,6,8,5,9,3,4][day],8]:[2+(day+2)%7,4];
     if(k==="div")return older?[[9,6,8,5,7,3,4][day]*8,8]:[(2+(day+2)%7)*3,3];
     if(owned&&(lv?lv<=4:years<=6)){
       const total=lv===4?10:lv===1||!lv?[3,4,5,5,4,3,5][day]:3+day;
       const y=lv===4?day+2:lv===1||!lv?[1,2,2,3,1,2,1][day]:2;
       return [k==="add"?total-y:total,y];
     }
     if(k==="add")return older?[38+day,27]:[6+day,5];
     return older?[62+day,37]:[8+day,3];
   }
   const symbol={add:"+",sub:"−",mul:"×",div:"÷"}[k];
   const offset=owned?(new Date().getDay()+6)%7:0;
   const [x,y]=numbers(offset),[next,other]=numbers((offset+1)%7);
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
   const answer={add:next+other,sub:next-other,mul:next*other,div:next/other}[k];
   const follow=next+" "+symbol+" "+other+" = "+answer;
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
   const example=stepActivity(a.step,ko,t,a.weak);
   const focus=example&&!a.weak?t("Ask how your child would start.","어떻게 풀기 시작할지 물어보세요."):
     a.weak?t(ops[k]+" · "+a.weak.right+" of "+a.weak.n+" right first try",
     ({add:"덧셈",sub:"뺄셈",mul:"곱셈",div:"나눗셈"})[k]+" · "+a.weak.n+"문제 중 "+a.weak.right+"문제 첫 시도 정답"):
     a.recent?t("Try the same operation as a recent miss","최근 틀린 문제와 같은 연산을 연습해요"):
     t("An activity to start with","함께 시작할 활동");
   const activeDays=(a.partial&&a.days<7?"≥":"")+a.days;
   const compare=a.canCompare?t(" · Previous 7 days "," · 그 전 7일 ")+a.priorOk+"/"+a.prior:"";
   const examples=a.retry.examples.slice(-3).map(q=>window.ZMathHint?.display?.(q)??q).join(" · ");
   coach.innerHTML=title+'<div class="kidWeek"><b>'+t("Last 7 days · "+activeDays+(a.days===1?" practice day":" practice days"),
      "최근 7일 · 연습한 날 "+activeDays+"일")+'</b><div class="dayDots" aria-hidden="true">'+a.dots+'</div><small>'+
      t("Gold marks practice. Today is on the right.","연습한 날은 금색이에요. 맨 오른쪽이 오늘이에요.")+'</small><p>'+
      (a.n?t(a.ok+' of '+a.n+' right first try',a.n+'문제 중 '+a.ok+'문제 첫 시도 정답'):t('No answers yet','아직 기록된 응답이 없어요'))+compare+'</p>'+
      (a.retry.tried?'<p><b>'+t("First try on a later day ","다른 날 다시 푼 오답의 첫 시도 정답 ")+a.retry.right+'/'+a.retry.tried+'</b>'+
        (examples?'<br>'+examples:'')+'</p>':'')+
      '<p>'+focus+'</p>'+(example||activity)+
      (a.limited?'<small>'+t("Only the latest 800 answers are saved. Earlier days may be missing.",
        "최근 800개 응답만 저장돼요. 빠진 날이 있을 수 있어요.")+'</small>':'')+'</div>';
 }
 new MutationObserver(family).observe(parent,{attributes:true,attributeFilter:["hidden"]});
 window.addEventListener("progressreset",()=>{home();family()});
 window.addEventListener("familychange",family);
 window.addEventListener("practicechange",()=>{if(window.ZFamily?.owned())family()});
 window.addEventListener("pageshow",home);
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)home()});
 $("village").addEventListener("close",home);home();
})();
