(() => {
  "use strict";
  const $=id=>document.getElementById(id);
  const ui=$("village"), scene=window.VillageScene, pack=window.ZPack;
  const titles=["Beach hut","Pizza shop","Castle","Slide","Tree house","Carousel","Daisies","Fountain","Star tree"];
  const needs=[0,3,15,0,6,20,0,10,30];
  const key="zizzan:village:1";
  // Painted stages, one per pup that has one (12-14: Dough's Yard joins Olive's Cove).
  const STAGES={0:{name:"Olive",title:"Pizza Lounge",hint:"Drag a treat!",mod:()=>window.PupLounge},1:{name:"Dough",title:"Pizza Lounge",hint:"Drag a treat!",mod:()=>window.PupLounge},
    2:{name:"Roni",title:"Pizza Lounge",hint:"Drag a treat!",mod:()=>window.PupLounge},3:{name:"Cheddar",title:"Pizza Lounge",hint:"Drag a treat!",mod:()=>window.PupLounge}};
  const stage=()=>{const st=STAGES[pack.active()];return st&&st.mod()?st:null;};
  const ops=["add","sub","mul","div"];
  const rand=n=>Math.floor(Math.random()*n);
  const pick=a=>a[rand(a.length)];
  const read=k=>{for(let i=0;i<2;i++)try{return localStorage.getItem(k);}catch{}};
  function parse(k){try{return JSON.parse(read(k));}catch{return null;}}
  function write(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true;}catch{return false;}}
  let lastOps="";
  function selectedOps(raw=read("zizzan:ops")){
    if(raw!==undefined)lastOps=raw||"";
    return lastOps.split(",").filter(k=>ops.includes(k));
  }
  function sum(target,starter,allowed=selectedOps(),level=read("zizzan:level")){
    // 12-14: the shared math level (zizzan:level, set by Top Pups / Pizza Defenders or the parent) wins over the home age.
    const lv=starter||parseInt(level,10);
    const age=lv>=1&&lv<=27?(lv<=4?6:lv<=10?7:lv<=14?8:lv<=19?9:lv<=22?10:lv<=25?11:12):Math.min(12,Math.max(6,parseInt(read("zizzan:age"),10)||6));
    const op=target&&(!allowed.length||allowed.includes(target))?target:pick(allowed.length?allowed:ops.slice(0,age<7?1:age<8?2:age<9?3:4));
    const early=(starter||allowed.length)&&(op==="add"||op==="sub")&&[0,5,9,9,10][lv];
    const limit=early||(age<6?5:age<7?10:age<8?20:age<10?50:age<12?100:250);
    const factor=age<8?3:age<10?6:age<12?10:12;
    let n=2+rand(limit-1),a=1+rand(n-1),b=n-a;
    if(op==="mul"||op==="div"){
      a=2+rand(factor-1);b=1+rand(factor);n=a*b;
    }
    const reverse=op==="sub"||op==="div";
    const answer=reverse?a:n;
    const q=(reverse?n:a)+" "+["+","−","×","÷"][ops.indexOf(op)]+" "+b;
    const step=age>8&&op==="mul"?b:1;
    let values=[answer,Math.max(0,answer-step),answer+step];
    if(early){
      const first=pick([answer-2,answer-1,answer].filter(n=>n>=0&&n+2<=limit));
      values=[first,first+1,first+2];
    }else if(rand(2)){
      if(answer>step&&rand(2))values[2]=answer-step-1;
      else values[1]=answer+step+1;
    }
    for(let i=2;i>0;i--){const j=rand(i+1);[values[i],values[j]]=[values[j],values[i]];}
    return {q,op,answer,values,age,a,b,first:true,done:false};
  }
  function init(refresh,play,dayKey){
    let total,chosen,gold,stars,tab,world,quiz,problem,generation=0,timer,rev=null;const fetchSeen=[];
    // language.js switches QuizEN.text to the Korean original after DOMContentLoaded.
    const englishText=window.QuizEN?.text;
    function operation(q,p,allowed){
      if(p?.type==="join")return "add";
      if(/^split/.test(p?.type))return "sub";
      if(/^mul/.test(p?.type))return "mul";
      if(/^div/.test(p?.type))return "div";
      const text=p?.type==="story3"?p.visual?.op:q;
      if(/[×÷]/.test(text)&&/[+−]/.test(text)&&!allowed?.includes(text.includes("+")?"add":"sub"))return "other";
      return /×/.test(text)?"mul":/÷/.test(text)?"div":/−|\d\s*-\s*\d/.test(text)?"sub":/\+/.test(text)?"add":"other";
    }
    /* 12-14 Revenge Pizza (cycle 1 with Gemini): sums missed on an earlier day (zizzan:misses, written by zizzan-bridge.js
       and by Number Fetch) come back here, up to 3, once a day. Beat each one on the first try = it leaves the list and
       pays 5 bones; finishing the round = +1 pizza slice. A sum missed again stays for another day. */
    const MISSES="zizzan:misses",REV_DAY="zizzan:revenge";
    function utcDay(d){
      if(typeof d!=="string"||!/^\d{4}-\d{1,2}-\d{1,2}$/.test(d))return NaN;
      const [y,m,n]=d.split("-").map(Number),then=new Date(Date.UTC(y,m-1,n));
      if(then.getUTCFullYear()!==y||then.getUTCMonth()+1!==m||then.getUTCDate()!==n)return NaN;
      return then.getTime()/864e5;
    }
    function daysAgo(d){
      const then=utcDay(d);
      return Number.isFinite(then)?utcDay(dayKey(new Date()))-then:99;
    }
    const sameDay=(v,day)=>utcDay(v)===utcDay(day);
    // Treat matching numeric prompts as copies only after checking the actual
    // formula. Never remove text from the queue based on its hash alone.
    function reviewText(q){
      const formula=window.ZAdventure?.sumKey?.(q);
      return formula?formula.replace(/ *([/=]) */g,"$1"):q;
    }
    const reviewId=(q,h)=>window.ZGrowth?.reviewKey?.(q,h)??h;
    const queuedId=m=>reviewId(m.q,window.ZGrowth?.keyOf?.(m.q));
    function revQueue(M,log){
      const day=dayKey(new Date());
      if(M===undefined){
        if(sameDay(read(REV_DAY),day))return [];
        M=parse(MISSES);log=parse("zizzan:log");
      }
      if(!Array.isArray(M)||!M.length)return [];
      const history=Array.isArray(log)?log.filter(r=>r?.g==="revenge").map(r=>({r,age:daysAgo(r.d)})):[];
      const reviews=history.filter(({r,age})=>age===0||r.ok===1&&age>-7&&age<7);
      const played=reviews.filter(x=>x.age===0).length;
      if(played>=3)return [];
      const allowed=selectedOps();
      // Older quiz rows marked every fraction as division and mixed sums by just one sign.
      const op=(m,filter)=>/[×÷/]/.test(m.q)?operation(m.q,null,filter):m.k||operation(m.q);
      // Backups can contain duplicate prompts out of order. Today's miss supersedes earlier ones too.
      const latest=new Map();
      for(const m of M){
        if(!m||typeof m.q!=="string"||!m.q.trim()||m.q.length>110||!Number.isSafeInteger(m.a)||m.a<0)continue;
        const ago=daysAgo(m.d),key=queuedId(m)??reviewText(m.q);
        const prior=latest.get(key);
        if(ago<0||ago>7||prior?.ago<ago)continue;
        // Two answers on the same date have no trustworthy order in a backup.
        // Skip only that group until there is a newer, unambiguous answer.
        if(prior?.ago===ago&&(prior.conflict||prior.m.a!==m.a)){prior.conflict=true;continue;}
        // The payment receipt also uses this key. Don't offer an unpayable second slot.
        latest.delete(key);
        latest.set(key,{m,ago});
      }
      let due=[...latest.values()].filter(({m,ago,conflict})=>!conflict&&ago>0&&(!allowed.length||allowed.includes(op(m,allowed)))&&
        !reviews.some(({r,age})=>{
          // Keep conflicting old answers intact. A receipt must follow the miss within
          // its seven-day window, even if the device clock has since moved backwards.
          if(age>=ago||ago-age>7)return false;
          const h=queuedId(m);
          const match=h!==undefined&&r.h!==undefined?h===reviewId(r.q,r.h):
            [m.q,m.ko].some(q=>typeof q==="string"&&(age===0||q.length<=40)&&
              (reviewText(r.q)===reviewText(q)||r.q===q.slice(0,40)));
          if(!match||age===0||h===undefined)return match;
          // After a clock reset the log's append order can prove a newer first miss.
          const receipt=log.indexOf(r);
          return !log.some((x,i)=>i>receipt&&x?.ok===0&&x.moved!==false&&reviewId(x.q,x.h)===h&&sameDay(x.d,m.d));
        }));
      const slots=3-played;
      if(due.length>slots){
        // Revisit missed reviews first, but keep one place for an unseen review.
        // Oldest first in each group, including when resuming a partial round.
        const failed=new Set(history.filter(({r,age})=>age>0&&age<=7&&r.ok===0&&Number.isInteger(r.h))
          .map(({r,age})=>age+":"+reviewId(r.q,r.h)));
        const again=[],fresh=[];
        for(const x of due.sort((a,b)=>a.ago-b.ago)){
          const id=x.ago+":"+queuedId(x.m);
          (failed.has(id)?again:fresh).push(x);
        }
        // Stable sorts keep the last N entries of a tied date in their original order.
        const take=(list,n)=>list.slice(Math.max(0,list.length-n)).sort((a,b)=>b.ago-a.ago);
        const first=take(again,slots-(fresh.length?1:0));
        due=first.concat(take(fresh,slots-first.length));
      }
      return due.map(({m})=>({...m,k:op(m),source:m}));
    }
    function keepMiss(p){
      const q=p.en||p.show||p.q+" = ?";
      // Retry only this append. A missing queue is new, an unreadable one might hold 40 reviews.
      for(let i=0;i<2;i++)try{
        const raw=localStorage.getItem(MISSES),M=JSON.parse(raw??"[]");
        if(!Array.isArray(M)||M.some(m=>!m||typeof m.d!=="string"||typeof m.q!=="string"||
          !m.q.trim()||!Number.isSafeInteger(m.a)||m.a<0))break;
        const L=M.filter(m=>m.a!==p.answer||m.q!==q&&m.q!==p.ko);
        L.push({d:dayKey(new Date()),q,ko:p.ko!==q?p.ko:undefined,a:p.answer,c:p.values,g:"village",k:p.op,l:p.lv,
          model:window.ZMathHint?.model?.(p)});
        const value=JSON.stringify(L.slice(-40));
        if(raw===value)return true;
        if(localStorage.getItem(MISSES)!==raw)continue;
        localStorage.setItem(MISSES,value);
        if(localStorage.getItem(MISSES)===value)return true;
      }catch{}
      return false;
    }
    window.ZVillage.reviewCount=()=>tryReady()?0:revQueue().length;
    // The home card names the sum itself. Word problems stay a plain count.
    window.ZVillage.reviewNext=()=>{
      const q=tryReady()?"":String(revQueue()[0]?.q||"").replace(/\s*=?\s*[?□]\s*$/,"").trim();
      return /^\d{1,3} [+−×÷] \d{1,3}$/.test(q)?q:"";
    };
    function revBalls(m){
      // Saved retries can predate type metadata, so recognize both displayed languages.
      const digit=["decAddSub","placeDigit","bigDigit"].includes(m.type)||/0\.[?□]|자리 숫자|which digit is|10000?이 [□?]개|how many 10000?s/i.test(m.q);
      const minimum=/\d\/[?□]/.test(m.q)?1:0;
      const limit=[0,5,9,9,10][m.freshLevel];
      const maximum=digit?9:m.a<=limit?limit:Infinity;
      const valid=x=>Number.isInteger(x)&&x>=minimum&&x<=maximum;
      let pool=Array.isArray(m.c)?m.c:[];
      const nums=(m.q.match(/\d+/g)||[]).map(Number);
      const cards=/^(숫자 카드|Number cards:)/.test(m.q);
      const compare=/중 (더|가장) (큰|작은) 수는|Which is (bigger|smaller|largest|smallest):/.test(m.q);
      if(/짝수는|홀수는|Which number is (even|odd)/.test(m.q))pool=nums;
      else if(cards){
        // Both directions offer the smallest, largest and one other buildable number.
        const [lo,mid,hi]=nums.slice(0,3).sort((a,b)=>a-b);
        const all=[10*lo+mid,10*hi+mid,10*lo+hi,10*hi+lo,10*mid+lo,10*mid+hi];
        const saved=!m.freshLevel&&pool.length===3&&new Set(pool).size===3&&
          pool.includes(m.a)&&pool.every(x=>all.includes(x));
        if(!saved)pool=[all[0],all[1],all[2+rand(4)]];
      }else if(compare&&nums.length===3)pool=nums;
      else if(compare&&nums.length===2){
        // Only older reviews have a pair. Keep both numbers and choose the third independently.
        const lo=Math.min(...nums),hi=Math.max(...nums);
        const sides=[lo-1,hi+1].filter(x=>x>=51&&x<=99);
        pool=[lo,hi,hi-lo>1?lo+1+rand(hi-lo-1):sides[rand(sides.length)]];
      }else if(m.freshLevel){
        // Draw a feasible numeric rank before shuffling buttons. Keep the curriculum's
        // wrong answers first on each side. Saved reviews retain their original choices.
        const wrong=[...new Set(pool.filter(x=>valid(x)&&x!==m.a))];
        if(wrong.length<2||!/자리 숫자|which digit is/i.test(m.q))
          for(const d of [1,-1,2,-2])if(valid(m.a+d)&&!wrong.includes(m.a+d))wrong.push(m.a+d);
        const lower=wrong.filter(x=>x<m.a),higher=wrong.filter(x=>x>m.a);
        const ranks=[0,1,2].filter(n=>n<=lower.length&&2-n<=higher.length);
        const n=ranks[rand(ranks.length)];
        pool=lower.slice(0,n).concat(higher.slice(0,2-n));
      }
      let v=[...new Set(pool.filter(valid))];
      if(!v.includes(m.a))v.unshift(m.a);
      for(const d of [1,-1,2,-2,10])if(v.length<3&&valid(m.a+d)&&!v.includes(m.a+d))v.push(m.a+d);
      v=[m.a,...v.filter(x=>x!==m.a).slice(0,2)];
      if(cards||compare)v.sort((a,b)=>a-b); // Start the shuffle in the same order for either question.
      for(let i=v.length-1;i>0;i--){const j=rand(i+1);[v[i],v[j]]=[v[j],v[i]];}
      return v;
    }
    // The six first attempts also count when a child starts in Fetch or a game.
    let tryo=null;
    const TRY_N=6;
    const checkStep=()=>window.Curriculum&&window.QuizEN&&window.ZPlacement?.next();
    function tryReady(){return !!checkStep();}
    const newCheck=step=>step?.n===0&&!step.retest;
    // Narrow pilot for a return after a break. These nine types and the 8–30 day
    // window are product limits, not a general rule for how children learn.
    // Verify both the saved prompt and its replacement. Never display text from this lookup.
    function verifiedTask(lv,model,ko,en,answer){
      const type=model?.type;
      if(!type||!window.Curriculum.levelById?.(lv)?.types?.includes(type)||
        typeof ko!=="string"||!ko||ko.length>110||typeof en!=="string"||!en||en.length>110||
        !Number.isSafeInteger(answer)||answer<0)return false;
      const [a,b,c,d]=(ko.match(/\d+/g)||[]).map(Number);
      let expected,visual,at;
      switch(type){
        case "biggest2":case "smallest2":{
          const big=type==="biggest2",cards=[a,b,c].sort((x,y)=>big?y-x:x-y);
          if(!/^숫자 카드 [1-9], [1-9], [1-9] 중 2장으로 만든 가장 (큰|작은) 두 자리 수는 \?$/.test(ko)||
            big!==ko.includes("큰")||new Set(cards).size!==3)return false;
          expected=10*cards[0]+cards[1];visual={a:expected,b:0,op:"+"};break;
        }
        case "bigger":case "smaller":{
          const big=type==="bigger";
          const pair=/^\d\d[과와] \d\d 중 더 (큰|작은) 수는 \?$/.test(ko);
          if(!pair&&!/^\d\d, \d\d, \d\d 중 가장 (큰|작은) 수는 \?$/.test(ko))return false;
          const nums=pair?[a,b]:[a,b,c];
          if(big!==ko.includes("큰")||nums.some(x=>x<51)||new Set(nums).size!==nums.length)return false;
          expected=big?Math.max(...nums):Math.min(...nums);visual={a:expected,b:0,op:"+"};break;
        }
        case "placeDigit":{
          const r=/^([1-9]\d{3})에서 ([천백십일])의 자리 숫자는 \?$/.exec(ko);
          if(!r||new Set(r[1]).size!==4)return false;
          at="천백십일".indexOf(r[2]);expected=+r[1][at];visual={count:4};break;
        }
        case "mixMul":
          if(!/^\d{1,3} [+−] [2-9] × [2-9] = \?$/.test(ko))return false;
          expected=a+(ko.includes("+")?b:-b)*c;break;
        case "fracAddDiff":case "fracSubDiff":
          if(!/^\d\d?\/\d\d? [+−] \d\d?\/\d\d? = \?\/\d\d?$/.test(ko)||b===d||
            ko.includes("+")!==(type==="fracAddDiff")||!window.ZMathHint({type,q:ko,answer})?.parts)return false;
          expected=answer;break; // The fraction hint already checks both denominators and the numerator.
        case "decMul":
          if(!/^\d\.[1-9] × \d\d? = \?$/.test(ko)||!c)return false;
          expected=(10*a+b)*c/10;break;
        default:return false;
      }
      return expected===answer&&JSON.stringify(visual)===JSON.stringify(model.visual)&&
        englishText?.({type,level:lv,text:ko.replace(/\?/g,"□"),answer,visual:{at}})===en;
    }
    // Both paths need the actual wrong first answer, not just a saved snippet or option.
    function originalTask(m,log,returning){
      if(!window.ZGrowth?.keyOf||!window.ZMathHint?.model||
        !["pups","time-defenders","village"].includes(m.g)||!Array.isArray(m.c)||m.c.length!==3||
        new Set(m.c).size!==3||!m.c.includes(m.a)||!m.c.every(n=>Number.isSafeInteger(n)&&n>=0))return;
      const model=window.ZMathHint.model(m.model),ko=m.ko??m.q;
      if(!verifiedTask(m.l,model,ko,m.q,m.a)||operation(ko,model)!==m.k||
        model.type==="placeDigit"&&m.c.some(n=>n>9))return;
      const h=window.ZGrowth.keyOf(m.q),forms=[ko,m.q,m.q.replace(/ = \?$/,"")].map(q=>q.slice(0,40));
      const row=log.slice().reverse().find(r=>r&&(returning&&!sameDay(r.d,m.d)||r.h===h||forms.includes(r.q)));
      if(!row||!sameDay(row.d,m.d)||row.h!==h||!forms.includes(row.q)||row.ok!==0||row.moved===false||
        row.g!==m.g||row.l!==m.l||row.k!==m.k)return;
      return {m,type:model.type,h};
    }
    let lastOffer;
    function returnPractice(track){
      if(!track||track.slot!=="at"||track.base!==track.lv||track.state.support||track.state.recent||
        !track.stamp||!window.ZGrowth?.keyOf||!window.ZMathHint?.model)return;
      const prior=parse("zizzan:practice:v1");
      if(prior?.base!==track.lv||!Number.isInteger(prior.day)||prior.day===lastOffer||typeof prior.recent!=="string"||
        !/^[01]{1,10}$/.test(prior.recent)||!prior.recent.includes("0"))return;
      const ago=track.state.day-prior.day;
      if(ago<8||ago>30)return;
      const misses=parse(MISSES),m=Array.isArray(misses)&&misses.length<=40&&misses[misses.length-1];
      const date=new Date(prior.day*864e5);
      if(!m||m.l!==track.lv||!sameDay(m.d,[date.getUTCFullYear(),date.getUTCMonth()+1,date.getUTCDate()].join("-")))return;
      const log=parse("zizzan:log");
      if(!Array.isArray(log)||log.length>800||log.some(r=>typeof r?.d!=="string"||daysAgo(r.d)<ago))return;
      if(misses.some(x=>typeof x?.d!=="string")||revQueue().length)return;
      const task=originalTask(m,log,true);if(!task)return;
      // No new saved flag. A first answer already advances the practice date.
      lastOffer=prior.day;
      return tryProblem(track.lv,fetchSeen,null,{...task,avoid:new Set([task.h,...log.slice(-20).map(r=>r.h)])});
    }
    function tryProblem(lv,seen,target,similar,kind,accept){
      for(let k=0;k<(kind?24:8);k++){
        let p=null;try{p=window.Curriculum.makeProblem(lv,Math.random,kind||similar?.type);}catch{}
        if(!p||kind&&(p.level!==lv||p.type!==kind)||similar&&(p.type!==similar.type||p.level!==lv||typeof p.text!=="string"))continue;
        if(accept&&!accept(p))continue;
        const ko=String(p.text||"").replace(/□/g,"?"),en=englishText?.(p);
        const ans=p.answer,q=document.documentElement.lang==="ko"?ko:en,op=operation(ko,p);
        if(target&&op!==target)continue;
        if(!Number.isInteger(ans)||ans<0||!q||q.length>110||(seen&&seen.includes(q)&&(similar||k<7)))continue;
        if(similar&&(ans===similar.m.a||similar.avoid.has(window.ZGrowth.keyOf(en))||
          !verifiedTask(lv,window.ZMathHint.model(p),ko,en,ans)||en.includes("−")!==similar.m.q.includes("−")))continue;
        if(seen)seen.push(q);
        return {q,en:en||ko,ko,a:ans,c:p.distractors,lv,op,type:p.type,visual:p.visual,freshLevel:p.level||lv};
      }
      if(target||similar)return null;
      const q=(lv+2)+" + "+lv+" = ?";
      return {q,en:q,a:lv+lv+2,c:[],op:"add"};
    }
    function question(m){
      return {q:m.q,en:m.en,ko:m.ko,answer:m.a,values:revBalls(m),op:m.op,lv:m.lv,
        type:m.type,visual:m.visual,age:99,first:true,done:false};
    }
    function startTryout(){
      const step=window.ZPlacement.next();if(!step)return;
      tryo={...step,seen:[]};rev=null;mode(true);
    }
    function tryAnswer(b,n){
      const first=problem.first,level=problem.placed;
      const prize=tryo.prize;
      b.classList.add("correct");$("vSum").classList.remove("long");$("vSum").textContent=problem.answer+"!";
      note(level ? (document.documentElement.lang==="ko"?"잘했어요!":"Well done!") :
        window.ZPlacement?.next?.()?.lv===tryo.lv?"Got it! Keep practicing.":
        first?pupName()+" wags! Next one is a bit harder.":"Got it! Next one is a bit easier.");
      tossAnswer(n);
      timer=setTimeout(()=>{
        if(!ui.open||!quiz||!tryo)return;
        if(!level){
          const step=window.ZPlacement.next();
          if(!step||step.n<=tryo.n){
            mode(false);
            note(document.documentElement.lang==="ko"?"단계 기록을 확인해 주세요.":"Please check your saved step.");
            return;
          }
          Object.assign(tryo,step);next();return;
        }
        if(tryo.retest){
          mode(false);play(990);refresh();
          rewardNote(document.documentElement.lang==="ko"?"다시 확인했어요! 수학 "+level+"단계":"Check complete! Math step "+level);
          return;
        }
        tryo=null;mode(false);play(990);refresh();
        const ko=document.documentElement.lang==="ko";
        if(prize?.slice)rewardNote("You made the pack! Math step "+level+". +10 bones, +1 pizza slice");
        else if(prize)rewardNote(ko?"수학 "+level+"단계! 뼈다귀 +10. 오븐은 가득 찼어요.":"Math step "+level+"! +10 bones. The oven is full.");
        else note(ko?"수학 "+level+"단계! 보상 기록을 확인해 주세요.":"Math step "+level+"! Check your rewards with a grown-up.");
      },1600);
    }
    /* 12-14 Pup's Daily Wish (cycle 3 with Gemini): once a day one pup (turns by day) asks for 5 sums of the kid's weakest
       kind this week (or the current level if there is not enough data). Done = +15 bones and that pup's big cheer. */
    let wish=null;
    const PUPW=["Olive","Dough","Roni","Cheddar"],WISH_N=5,
      WISH_TEXT=["Olive wants 5 yummy answers for a treat!","Dough needs 5 strong answers to guard the shop!","Roni is too fast! Catch 5 answers with me!","Cheddar lost 5 balls! Solve 5 sums to find them!"],
      OP_LV={add:[3,6,7,9,11,15],sub:[3,10,12,15],mul:[13,14,17],div:[16,18]},OP_NAME={add:"adding",sub:"taking away",mul:"times",div:"sharing"};
    // 12-21 대표님: the wish belongs to the child's own pup. Rotate daily only when none is adopted.
    // 12-21 대표님 "휴대폰에서 강아지 바꿔가며": test APKs (build-app --test) keep one wish per pup per day,
    // starting with the child's own pup, so a tester can try each of the four. Released builds keep one wish a day.
    const TEST_WISH=!!window.ZZ_BUILD?.test;
    function wishKey(pup){return TEST_WISH?"zizzan:wishDay:"+pup:"zizzan:wishDay";}
    function wishPup(){
      let own;try{own=window.ZMyPup?.current?.();}catch{}
      const first=Number.isInteger(own)&&own>=0&&own<4?own:Math.floor(new Date().setHours(12,0,0,0)/864e5)%4;
      if(!TEST_WISH)return first;
      const day=dayKey(new Date());
      for(let i=0;i<4;i++){const p=(first+i)%4;if(!sameDay(read(wishKey(p)),day))return p;}
      return first;
    }
    // 12-15 closed-test trim: no wish on the tryout day, so day one is just tryout + games + lounge (wishes start tomorrow)
    function wishReady(){
      if(!window.Curriculum||!window.QuizEN)return false;
      const day=dayKey(new Date());
      // Only offer a payable wish. Keep invalid and future receipts untouched.
      try{
        const prev=readRound(wishKey(wishPup()));
        if(prev!==null&&!(utcDay(prev)<utcDay(day)))return false;
        if(sameDay(readRound("zizzan:tryDay"),day))return false;
        const raw=readRound("tp_coin_app");
        return /^\d+$/.test(raw??"0")&&Number.isSafeInteger(Number(raw)+15)&&!tryReady();
      }catch{return false;}
    }
    function wishSkill(selected=selectedOps()){
      const prev=parse("zizzan:wishOp"),skip=prev&&daysAgo(prev.d)===1?prev.op:null;
      const allowed=selected.length?selected:ops;
      const now=new Date(),keys=Array.from({length:7},(_,i)=>dayKey(new Date(now.getFullYear(),now.getMonth(),now.getDate()-6+i)));
      const week=ZAdventure.reportWeek(parse("zizzan:log"),keys);
      if(week.partial)return null;
      // Rotate only when another skill has enough evidence. A single selected
      // operation must not lose its fraction or decimal exercises overnight.
      const alternatives=allowed.filter(k=>k!==skip);
      const focus=keys=>ZAdventure.weeklyFocus(week,false,keys.join(",")).operation;
      const skill=(skip&&alternatives.length&&focus(alternatives))||focus(allowed);
      // Don't raise a weak fact score with short warm-ups. Only the target
      // story may have misses at this step and operation this week.
      if(!selected.length&&(skill?.step===13&&skill.format==="mulGroups"||
          skill?.step===16&&skill.format==="divShare")){
        const otherMisses=week.current.filter(r=>r.l===skill.step&&r.k===skill.key&&!r.ok).length-(skill.n-skill.right);
        return {...skill,link:otherMisses===0};
      }
      if(skill)return {...skill,fresh:ZAdventure.freshStory(skill,week.current)};
      // Wishes can also revisit an operation just below the existing 90% goal.
      let best=null,score=.9;
      for(const key of allowed){
        const rows=week.current.filter(r=>r.k===key);
        if(rows.length<5)continue;
        const ratio=rows.reduce((n,r)=>n+r.ok,0)/rows.length;
        if(ratio<score){score=ratio;best={key};}
      }
      return best;
    }
    function wishLevel(op,lv){
      if(!op)return lv;
      const L=OP_LV[op],under=L.filter(x=>x<=lv);return under.length?under[under.length-1]:0;   // 0 = that kind is above this child's level
    }
    function starterType(lv,op){
      if(op!=="add"&&op!=="sub")return;
      if(lv===1||lv===2)return op==="add"?"join":"split";
      if(lv===3)return op;
      if(lv===4)return op==="add"?"make10":"from10";
    }
    function chooseWishSkill(base,allowed){
      let skill=wishSkill(allowed);
      if(skill?.step===24&&base<24&&base>=21)
        skill={...skill,step:21,format:"fraction"};
      if(skill?.key==="div"&&!skill.step&&base>=16)
        skill={key:"div",step:16};
      const kind=skill?.step<=base?starterType(skill.step,skill.key)||ZAdventure.practiceType(skill):null;
      let op=skill?.key||null,lv=kind?skill.step:wishLevel(op,base);
      if(!lv){op=null;lv=base;}
      Object.assign(wish,{op,lv,kind,base,link:skill?.link,fresh:skill?.fresh,filter:allowed.join(",")});
      if(op)write("zizzan:wishOp",{d:dayKey(new Date()),op});
    }
    function startWish(){
      wish={pup:wishPup(),i:0,seen:[]};
      rev=null;tryo=null;mode(true);
    }
    function saveWish(day,round,key){
      // Only retry the payout. The five answers are already recorded.
      for(let attempt=0;attempt<2&&!round.partial;attempt++)try{
        const prev=readRound(key),raw=readRound("tp_coin_app"),bones=Number(raw);
        if(!/^\d+$/.test(raw??"0")||!Number.isSafeInteger(bones+15))break;
        // A lock can be granted after midnight. Never replace a later or unreadable receipt.
        if(prev!==null&&!(utcDay(prev)<=utcDay(day)))break;
        const claimed=sameDay(prev,day);
        if(!claimed&&!commitRound([[key,prev,day],["tp_coin_app",raw,String(bones+15)]],round))continue;
        if($("bankN"))$("bankN").textContent=claimed?bones:bones+15;
        return claimed?"claimed":"paid";
      }catch{}
      return "unknown";
    }
    function wishAnswer(b,n){
      const first=problem.first;
      b.classList.add("correct");$("vSum").classList.remove("long");$("vSum").textContent=problem.answer+"!";
      note(first?"Yes! "+(WISH_N-wish.i-1)+" more for "+PUPW[wish.pup]+".":"Got it! "+(WISH_N-wish.i-1)+" more.");
      tossAnswer(n);
      if(wish.i+1<WISH_N){
        timer=setTimeout(()=>{if(ui.open&&quiz&&wish){wish.i++;next();}},1600);
        return;
      }
      // Save at the last answer, even if the child leaves during the celebration.
      const current=wish,round=problem,id=wish.pup,day=dayKey(new Date());
      const pay=()=>saveWish(day,round,wishKey(id));
      function finish(result){
        if(!ui.open||!quiz||wish!==current)return;
        mode(false);play(990);refresh();
        const ko=document.documentElement.lang==="ko";
        if(result==="paid")rewardNote("Wish granted! "+PUPW[id]+" loves you! +15 bones");
        else if(result==="claimed")note(ko?"오늘 소원 기록이 있어 보상을 다시 지급하지 않았어요.":"Today's wish is already recorded. No extra bones were added.");
        else note(ko?"다섯 문제를 풀었어요! 보상 저장을 확인할 수 없어요.":"All five done! We couldn't check if the reward was saved.");
        world?.cheer?.(id,PUPW[id]+": You're the best!");
      }
      // A second renderer can still see yesterday's receipt after a lock handoff.
      // Elect one writer for the toss. A busy tab only checks the receipt at the end.
      // This timer must release the lock even when mode(false) cancels the quiz timer.
      let active=true,result="unknown";
      const tossed=new Promise(done=>setTimeout(()=>{
        active=false;done();
        if(result==="busy"&&sameDay(read(wishKey(id)),day))result="claimed";
        finish(result);
      },1600));
      try{
        const locks=window.navigator?.locks;
        if(!locks?.request){result=pay();return;}
        locks.request("zizzan:wishDay",{ifAvailable:true},lock=>{
          if(!active)return;
          if(!lock){result="busy";return;}
          result=pay();
          if(result==="paid")return tossed;
        }).catch(()=>{}); // A failed request must not trigger a second, unlocked payment.
      }catch{}
    }
    /* 12-14 cycle 5: the home Village tile shows today's special (tryout / burnt pizzas / a pup's wish), so a kid finds it
       without opening the village first. Same order as the village bar button. */
    // A new child can adopt through the picture before choosing an age.
    function ageChoice(){
      return document.body?.classList?.contains("noage") && M?.has() && read("zizzan:age")===null &&
        read("zizzan:log")===null && read("tp_coin_app")===null &&
        document.querySelector('#ages [role="radio"][tabindex="0"]');
    }
    function tileBadge(){
      const t=$("villageOpen");if(!t)return;
      let tag=t.querySelector(".vtag");
      if(ageChoice()){
        tag?.remove();t.removeAttribute("aria-haspopup");t.setAttribute("aria-controls","ages");
        t.setAttribute("aria-label",document.documentElement.lang==="ko"?"나이 고르기":"Choose your age");
        return;
      }
      if(t.getAttribute?.("aria-controls")==="ages"){t.setAttribute("aria-haspopup","dialog");t.setAttribute("aria-controls","village");}
      const n=revQueue().length,check=checkStep();
      const starting=newCheck(check)&&M?.has()&&(window.ZToday?.get()?.first||read("zizzan:new")&&!read("zizzan:log"));
      const txt=!read("zizzan:age")||starting?"":check?"⭐ Level check":n?"🔥🍕×"+n:wishReady()?"💬 "+PUPW[wishPup()]:"";
      if(!txt){tag?.remove();t.setAttribute("aria-label","Pup Village");return;}
      if(!tag){tag=document.createElement("i");tag.className="vtag";tag.setAttribute("aria-hidden","true");t.append(tag);}
      tag.textContent=txt;t.setAttribute("aria-label","Pup Village: "+(check?"Level check":n?n+" burnt pizzas":PUPW[wishPup()]+" has a wish"));
    }
    function revButton(){tileBadge();const b=$("vRevenge");if(!b)return;
      const ko=document.documentElement.lang==="ko";
      if(tryReady()){
        b.hidden=!!quiz;b.dataset.kind="try";
        b.textContent=ko?"단계 찾기":"Level check";
        b.setAttribute("aria-label",ko?"단계 찾기. 짧은 문제 6개로 내 수학 단계를 찾아요.":"Level check. Try 6 short questions to find your math level.");
        return;
      }
      const n=revQueue().length;
      // 12-23 once a day the pup asks the child to check its work (teach.js), before the wish
      if(!n&&window.ZTeach?.due()){
        b.hidden=!!quiz;b.dataset.kind="teach";
        b.textContent=ko?"선생님 되기":"Be the teacher";
        b.setAttribute("aria-label",ko?"선생님 되기. 강아지가 푼 문제가 맞는지 봐 줘요.":"Be the teacher. Check the sum your pup worked out.");
        return;
      }
      // Burnt pizzas (3 quick sums) come before the wish (5 sums), so a short revenge is never stuck behind the wish
      if(!n&&wishReady()){
        const name=PUPW[wishPup()];
        b.hidden=!!quiz;b.dataset.kind="wish";
        b.textContent=ko?"도와주기":"Help a pup";
        b.setAttribute("aria-label",ko?"도와주기. 문제 "+WISH_N+"개를 풀어 "+(window.ZKo?.(name)||name)+"의 소원을 들어줘요.":
          "Help a pup. Solve "+WISH_N+" questions to grant "+name+"'s wish.");
        return;
      }
      b.hidden=!!quiz||!n;b.dataset.kind="rev";
      b.textContent=ko?n+"문제 복습":"Review "+n;
      b.setAttribute("aria-label",ko?n+"문제 복습. 전에 틀린 문제를 다시 풀어요.":
        "Review "+n+(n===1?" question":" questions")+" you missed before.");
    }
    // 12-22 one big button in the lounge. Learning comes first: the level check or a review, then today's study (12-23: the
    // app opens here, and the yard, the pizza shop and the oven clock were only on the home card) and the rest of today's
    // adventure (12-24: the game, the story, the hiding place), then the other asks (be the
    // teacher, a wish). Then the care the pup needs right now (lounge.js next()), then Number Fetch, which earns the next care.
    // Everything else waits behind More.
    let more=false,stepKey="",stepAt=-1e3,barDay="",helloTimer;
    let owed=false;   // 12-25 the child left before that thing had its place: the line comes at the next visit
    let partying=false;   // 12-24 the last thing has just come to the party (lounge.js zz-party): its line stands first, and the big button says so. 2 = the line after it: from tomorrow on the two deliver pizza
    const partyOver=()=>{partying=partying===true&&!!window.ZStreet?.outside?.().party&&2;stepKey="";nextStep();};
    function todayButton(today){
      const b=$("cToday"),pic=b.querySelector("img"),src=today.pic||"village/"+today.art+".webp";
      if(pic.getAttribute("src")!==src)pic.src=src;
      b.querySelector("span").textContent=today.label;b.dataset.kind=today.mode;
    }
    // Skipping a delivery frees today's button for study. Keep the way back visible without
    // replaying the invitation or generating a new order on every room update.
    let delivery=false;
    function deliveryLabels(ko,onToday){
      const cue=delivery?(ko?"배달":"Delivery"):"";
      function label(b,title,tag){
        if(b.textContent===title+tag)return;
        b.textContent=title;
        if(tag){const flag=document.createElement("span");flag.className="c-delivery";flag.textContent=tag;b.append(flag);}
      }
      label($("cMore"),more?(ko?"‹ 돌아가기":"‹ Back"):(ko?"더 보기":"More"),more||onToday?"":cue);
      label($("cStreet"),ko?"피자 골목":"Pizza Street",cue);
    }
    function nextStep(){
      const waits=!!ui.classList.contains?.("arriving");   // 12-25 a new thing waits for its place: its line stands alone, and what the pup would say comes after it
      const bar=$("vBar"),free=cove&&!quiz,ko=document.documentElement.lang==="ko";
      const now=dayKey(new Date());if(free&&barDay&&barDay!==now){stepKey="";revButton();   // midnight with the room open: a review or a wish may be due now
        if(window.ZToday?.hiding()&&!document.querySelector("dialog[open]:not(#village)"))setTimeout(()=>{if(ui.open&&!quiz)ui.close();},0);}   // 12-24 left open overnight: the pup hides on the home screen
      barDay=now;
      const care=free?world?.next?.():null,ask=!$("vRevenge").hidden,first=ask&&/^(?:try|rev)$/.test($("vRevenge").dataset.kind);
      const party=free&&partying;let today=party?{mode:"party",say:"",art:"pizza_pepperoni",label:ZStreet.outside().have>14?ko?"배달 끝! 야호!":"All delivered!":ko?"야호, 파티다!":"Hooray, a party!"}:free&&!first?window.ZToday?.get(!stepKey):null;
      // Keep the first goal and its finish in sync with home. Never displace an active check or reassessment.
      if(free&&!party&&ask&&$("vRevenge").dataset.kind==="try"&&newCheck(checkStep())){
        const start=window.ZToday?.get(!stepKey);
        if(start?.first)today=start;
      }
      const step=!party&&care?.run&&(care.urgent||!ask&&!today)?care:null;
      // 12-24 the last word of the day instead of Number Fetch or a wish. Care that can be given now still comes first, and a sick pup's medicine is still worth some sums.
      const bye=free&&!today&&!first&&!step&&!/^med/.test(care?.label)&&window.ZToday?.bye?.()||null;today??=bye;
      const big=!free?"":step?"care":today?"today":ask?"ask":"fetch";
      bar.dataset.big=big;
      $("cToday").hidden=big!=="today";
      const line=big==="today"?today.say??today.mode:big==="ask"?{rev:"review"}[$("vRevenge").dataset.kind]||$("vRevenge").dataset.kind:big==="fetch"?"fetch":"";
      if($("cSay").dataset.say!==line)window.ZToday?.hush();
      $("cSay").dataset.say=line;$("cSay").hidden=!line||!window.ZToday;
      $("cNext").hidden=big!=="care";$("cMore").hidden=!free;
      $("cPet").hidden=!cove||quiz||big!=="fetch";
      $("cTray").hidden=!free||!more;ui.classList.toggle("more",free&&more);
      if(free&&!stepKey)delivery=!!window.ZStreet?.order?.();
      if(free)deliveryLabels(ko,big==="today"&&today.mode==="pizzastreet");
      $("cMore").setAttribute("aria-expanded",more);
      const key=big+(care?care.kind+care.label+care.note:"")+(big==="today"?today.mode+today.left+today.label+today.name+(today.mode==="trail"?today.note:""):"")+!!world+waits;
      if(!free){
        // Keep the promised first lesson reachable when a missing pose sends us to town.
        if(!quiz&&roomUnavailable){
          const lesson=window.ZToday?.get(true);
          if(lesson?.first&&lesson.mode==="bridge"){
            bar.dataset.big="today";
            todayButton(lesson);
            $("cToday").hidden=false;
          }
        }
        return;
      }
      if(key===stepKey)return;
      stepKey=key;
      if(step){
        const b=$("cNext"),pic=b.querySelector("img"),src="village/"+step.img+".webp";
        if(pic.getAttribute("src")!==src)pic.src=src;
        b.querySelector("span").textContent=step.label;b.dataset.kind=step.kind;
      }
      if(big==="today")todayButton(today);
      // The pup may be mid-sentence, or offering an item for bones: keep that line under the new one.
      const kind=$("vRevenge").dataset.kind;
      // MyPup already localizes default names. Custom names can also be dictionary words.
      const who=()=>(M.progress()?.name||"")+": ";
      const feast=!!window.ZStreet?.outside?.().party;   // the rest of that day the pup is happy, and the study belongs to it
      const action=party?who()+ZStreet.thanks(partying===2):bye?gold?goldNote():who()+bye.note:big==="today"&&today.note?today.name+": "+today.note:big==="today"&&today.walk?today.name+": "+ZStreet.hint():big==="today"?(ko?today.name+(feast?": 신나는 파티 날! 공부도 같이 하자! ":": 오늘의 공부 하자! ")+(today.left===1?"마지막 한 문제!":today.left+"문제면 돼."):
        today.name+(feast?": It’s party day! Let’s study together, too! ":": Let’s do today’s study! ")+(today.left===1?"Last one!":today.left+" to solve.")):big!=="ask"?care?.note||goldNote():kind==="wish"?WISH_TEXT[wishPup()]:kind==="teach"?(ko?"선생님, 제가 푼 문제 좀 봐 주세요!":"Teacher, can you check my work?"):
        kind==="try"?"Join the pack! 6 quick sums so the games fit you.":ko?"틀렸던 문제를 다시 풀어 봐요!":"Let's fix the ones you missed!";
      const tell=s=>{const speech=$("vNote").querySelector(".lounge-speech:not(.ask)");note(s);if(speech)$("vNote").append(speech);};   // a purchase, a gift or a save problem stays; an older ask does not
      // 12-24 one line at a time: first what the pup says about yesterday, then the step on the big button.
      // 12-25 where the child put yesterday's thing: once, at the next visit, in place of what the two did yesterday.
      const past=party?null:window.ZToday?.hello?.(),memo=party||past?.pose||past?.stay?null:world?.recall?.(),hello=memo||past;
      if(memo&&!waits)window.ZStreet.recall(true);
      tell(hello?who()+hello.text:action);
      $("vNote").classList.toggle("promise",party||!!(hello?hello.stay:bye&&!gold));
      clearTimeout(helloTimer);
      // From the eighth walk on friends wait on the street, so the pup is eager to go.
      const mood=today?{trail:"play",pages:"happy",hide:"play",party:"happy",bye:"happy",pizzastreet:window.ZStreet?.outside?.().have>7?"play":""}[today.mode]||(window.ZStreet?.outside?.().fresh?"happy":"hm"):first?"hm":window.ZToday?.done?.()?"happy":null;
      world?.mood?.(hello?.pose||mood);
      if(hello&&!hello.stay&&world&&!waits)helloTimer=setTimeout(()=>{if(past)window.ZToday.said();world?.recall?.(!!memo);if(quiz||stepKey!==key)return;if(world?.recall?.()){stepKey="";return nextStep();}tell(action);world?.mood?.(mood);},4200);
      if(party&&world)helloTimer=setTimeout(()=>{stepAt=performance.now();partyOver();},8000);
    }
    const promised=()=>{if(window.ZToday?.hello?.()?.stay)window.ZToday.said();};   // the promise for tomorrow stays up until the child plays on or leaves
    const goldNote=()=>gold?"Your golden ball is ready!":stars?(3-stars)+" more "+(stars===2?"star":"stars")+" for a golden ball!":"Earn a golden ball with 3 stars!";
    function setMore(on){
      window.ZToday?.hush();
      more=on;nextStep();
      if(usingKeys)(on?[...$("cTray").querySelectorAll("button")].find(b=>b.offsetWidth&&!b.disabled):$("cMore"))?.focus({preventScroll:true});
    }
    // Record the day before adding rewards. If storage fails, keep the old amounts.
    function fetchPrize(assessment){
      const receipt=assessment?"zizzan:tryDay":"zizzan:fetchSlice",day=dayKey(new Date());
      try{
        const prev=readRound(receipt);
        if(prev!==null&&!(utcDay(prev)<utcDay(day)))return;
        const raw=readRound("zizzan:slices"),n=Number(raw);
        if(!/^\d+$/.test(raw??"0")||n>6||(!assessment&&n===6))return;
        const changes=[[receipt,prev,day]];
        if(n<6)changes.push(["zizzan:slices",raw,String(n+1)]);
        let total;
        if(assessment){
          const bank=readRound("tp_coin_app");
          total=Number(bank)+10;
          if(!/^\d+$/.test(bank??"0")||!Number.isSafeInteger(total))return;
          changes.push(["tp_coin_app",bank,String(total)]);
        }
        if(!commitRound(changes,{}))return;
        if(assessment&&$("bankN"))$("bankN").textContent=total;
        return {slice:n<6};
      }catch{}
    }
    let cove=false,roomUnavailable=false,villageRaw,villageState;
    function restore(){
      const pups=pack.names.map((_,i)=>pack.read(i,true));
      total=pups.reduce((n,p)=>n+(p?.total||0),0);
      // A missing score may hide an earned decoration. Never persist the fallback.
      villageRaw=pups.includes(null)?undefined:read(key);
      let state;
      try{state=JSON.parse(villageRaw??"{}");}catch{}
      // Older visits can omit fields. Keep unreadable, malformed and newer visits intact.
      if(!state||typeof state!=="object"||Array.isArray(state)||
         (state.gold!==undefined&&typeof state.gold!=="boolean")||
         (state.stars!==undefined&&![0,1,2].includes(state.stars))||
         (state.chosen!==undefined&&(!Array.isArray(state.chosen)||state.chosen.length>3||
           state.chosen.some(n=>![0,1,2].includes(n)))))villageRaw=undefined;
      villageState=state;
      gold=state?.gold===true;
      stars=[1,2].includes(state?.stars)?state.stars:0;
      chosen=[0,1,2].map(i=>{
        const n=state?.chosen?.[i];
        return [1,2].includes(n)&&total>=needs[i*3+n]?n:0;
      });
      scene.thumbnail($("villageOpen").querySelector("canvas"),chosen[0]);
    }
    function save(){
      if(villageRaw===undefined)return false;
      const value=JSON.stringify({...villageState,chosen,gold,stars});
      if(!commitRound([[key,villageRaw,value]],{}))return false;
      villageRaw=value;
      return true;
    }
    /* 12-18 playtest: say the name the child gave the adopted pup (pack names are the default English names) */
    function pupName(){try{const p=window.ZMyPup?.progress?.();if(p&&p.name)return p.name;}catch{}return pack.read().name;}
    function note(s){$("vNote").textContent=s;}
    // Let the reward finish, then restore the message for the new button.
    // Warnings and any later message must stay put.
    function rewardNote(s){
      note(s);
      const step=!quiz&&!$("cToday").hidden&&window.ZToday?.get?.();
      if(!step?.note||step.say!==""||(step.mode!=="pizzastreet"&&step.mode!=="trail"))return;
      const reward=$("vNote").firstChild;
      timer=setTimeout(()=>{
        if(ui.open&&!quiz&&$("vNote").firstChild===reward){stepKey="";nextStep();}
      },2600);
    }
    function showTab(i){
      tab=i;
      [...$("vTabs").children].forEach((b,j)=>b.setAttribute("aria-pressed",j===i));
      const choices=$("vChoices");
      choices.replaceChildren();
      for(let j=0;j<3;j++){
        const id=tab*3+j,locked=needs[id]>total;
        const b=document.createElement("button");
        b.dataset.item=j;
        b.setAttribute("aria-pressed",j===chosen[tab]);
        b.setAttribute("aria-label",titles[id]+(locked?", locked until "+needs[id]+" sums":""));
        b.className=locked?"locked":"";
        const pic=document.createElement("canvas");
        pic.width=166;pic.height=142;pic.setAttribute("aria-hidden","true");scene.thumbnail(pic,id);
        const label=document.createElement("span");
        label.textContent=locked?needs[id]+" sums":titles[id];
        b.append(pic,label);choices.append(b);
      }
      const next=needs.find((n,j)=>Math.floor(j/3)===tab&&n>total);
      note(next?total+" / "+next+" sums · Play any game to unlock more.":"All three unlocked! Pick your favorite.");
    }
    function choose(e){
      const b=e.target.closest("button");
      if(!b)return;
      const j=Number(b.dataset.item),id=tab*3+j,left=needs[id]-total;
      if(left>0){
        note(titles[id]+" · Try "+left+" more "+(left===1?"sum":"sums")+" in the three games.");
        play(375);return;
      }
      chosen[tab]=j;
      const saved=save();
      scene.thumbnail($("villageOpen").querySelector("canvas"),chosen[0]);
      [...$("vChoices").children].forEach((el,n)=>el.setAttribute("aria-pressed",n===j));
      world?.celebrate(tab);play(870);
      note(saved?titles[id]+" ready! Tap the floor to play.":"Ready for this visit. Saving is off.");
    }
    function mark(){
      $("vLabel").textContent=quiz||cove?"★".repeat(stars)+"☆".repeat(3-stars):"My village";
      // Special rounds replace the stars with their own progress or reward.
      if(quiz&&(tryo||wish||rev))$("vLabel").removeAttribute("aria-label");
      else $("vLabel").setAttribute("aria-label",quiz||cove?stars+" of 3 stars":"My village");
      ui.classList.toggle("has-gold",gold);
    }
    const balls=$("vBalls");
    let correction; // One live Number Fetch question, never inferred from a repeated sum.
    let usingKeys=false;
    ui.addEventListener("pointerdown",()=>{usingKeys=false;},{passive:true});
    ui.addEventListener("keydown",e=>{
      if(e.isComposing||e.ctrlKey||e.metaKey||e.altKey)return;
      usingKeys=true;
      if(e.repeat&&(e.key==="Enter"||e.key===" ")&&
        (balls.contains(e.target)||$("vSimilar")?.contains(e.target)||e.target.closest("#vTrick,#cTrick,#vRevenge,#vMode,#cNext,#cToday,#cMore")))e.preventDefault();
      if(!balls.contains(e.target))return;
      if(e.key!=="ArrowLeft"&&e.key!=="ArrowRight")return;
      e.preventDefault();
      const choices=[...balls.querySelectorAll("button:enabled")];
      const i=choices.indexOf(e.target);
      choices[(i+choices.length+(e.key==="ArrowRight"?1:-1))%choices.length]?.focus();
    });
    const promptFor=q=>/\?|[.!]$/.test(q)?q:q+" = ?";
    function revealChoices(feedback=false){
      if(!ui.open||!window.requestAnimationFrame)return;
      requestAnimationFrame(()=>{
        const card=$("vQuiz");
        if(!ui.open||!quiz||!getComputedStyle(card).getPropertyValue("--expanded"))return;
        const q=card.getBoundingClientRect(), cue=$("fetchHelp")?.getBoundingClientRect();
        const top=cue&&cue.bottom<=q.top?cue.top:q.top;
        const bottom=$("vNote").getBoundingClientRect().bottom,h=ui.clientHeight;
        // A long story starts at the beginning with its answers pinned. After a pick,
        // show the result (especially a failed save) together with the answer buttons.
        if(feedback&&bottom-q.top+16>h){
          ui.scrollTop+=Math.min(bottom-h+8,q.bottom-balls.offsetHeight-8);
        }else if(q.height+16>h){
          ui.scrollTop+=q.top-8;
        }else{
          const start=q.bottom-top+16<=h?top:q.top;
          const end=bottom-start+16<=h?bottom:q.bottom;
          const menu=card.parentElement.getBoundingClientRect();
          // When the menu bar cannot fit above the question, start on the question.
          if(q.bottom-menu.top>h-8&&q.height+16<=h&&start===q.top)ui.scrollTop+=q.top-8;
          else if(end>h-8||start<8)ui.scrollTop+=Math.min(start-8,end-h+8);
        }
      });
    }
    function followBalls(){
      const active=document.activeElement;
      return usingKeys&&(active===$("vMode")||active===$("vRevenge")||active===document.body||balls.contains(active));
    }
    function showBalls(){
      // Keep the original curriculum key for review. Only the wording shown changes.
      const prompt=window.ZMathHint.display(problem.show||promptFor(problem.q));
      const text=prompt.replace(/^(\d+)[은는] (\d+[과와]) \?$/,"$2 얼마를 모으면 $1일까요?");
      $("vSum").textContent=text;
      $("vSum").toggleAttribute("data-parts",text!==prompt);
      $("vSum").toggleAttribute("data-compare",problem.type==="bigger"||problem.type==="smaller");
      $("vSum").classList.toggle("long",text!==prompt||text.length>18);
      // The first number steps use a picture as part of the question.
      if(problem.cur && problem.lv<=10)ZAdventure.coach(problem,M?.current?.(),true);
      const move=followBalls();
      balls.replaceChildren();
      balls.dataset.digits=String(Math.max(...problem.values.map(value=>String(value).length)));
      for(const value of problem.values){
        const button=document.createElement("button");
        button.type="button";
        button.textContent=value;
        balls.append(button);
      }
      world?.field?.(problem.values);
      if(move)balls.firstElementChild.focus({preventScroll:true});
      revealChoices();
    }
    function next(){
      ZAdventure.clear();
      if(wish){
        // Honour a parent change on the next question, without replacing an open card or restarting the reward.
        // One settings snapshot per new card. A failed read must never lift a parent restriction.
        const level=read("zizzan:level"),rawOps=read("zizzan:ops");
        $("vHint").classList.remove("counting");$("vHint").textContent=PUPW[wish.pup]+"'s wish "+(wish.i+1)+" / "+WISH_N;
        $("vLabel").textContent="💬 "+PUPW[wish.pup]+"'s wish";
        if(level===undefined||rawOps===undefined){
          const ko=document.documentElement.lang==="ko",move=followBalls();
          const retry=wish.retry=document.createElement("button");
          retry.type="button";retry.textContent="↻";
          retry.setAttribute("aria-label",ko?"다시 시도":"Retry");
          retry.setAttribute("aria-describedby","vNote");
          $("vSum").textContent=ko?"다시 시도":"Try again";
          $("vSum").toggleAttribute("data-parts",false);
          $("vSum").toggleAttribute("data-compare",false);
          balls.dataset.digits="1";balls.replaceChildren();balls.append(retry);world?.field?.(null);
          note(ko?"설정을 읽지 못했어요. ↻를 눌러 주세요.":"Can’t read your settings. Tap ↻ to retry.");
          if(move)retry.focus({preventScroll:true});
          revealChoices(true);return;
        }
        if(wish.retry){
          if(!wish.i&&(!wishReady()||revQueue().length)){mode(false);return;}
          wish.retry=null;note("");
        }
        const base=parseInt(level,10)||5,allowed=selectedOps(rawOps);
        if(wish.base!==base||wish.filter!==allowed.join(","))chooseWishSkill(base,allowed);
        // sums 2 and 4 are easier ones from the child's own level, so a wish is never 5 hard sums in a row
        const easier=wish.op&&(wish.i===1||wish.i===3);
        const targeted=wish.kind&&(!allowed.length||allowed.includes(wish.op));
        // Practise equal pieces between two unlike-denominator questions.
        const same=easier&&targeted&&wish.lv===24;
        const lv=same?21:easier?Math.max(1,Math.min(wish.lv,wish.base)-1):wish.lv;
        const starter=targeted&&starterType(lv,wish.op);
        const kind=same?(wish.op==="add"?"fracAddSame":"fracSubSame"):starter||(!easier&&targeted?wish.kind:null);
        const target=(kind||!easier)?wish.op:null;
        // Only these stories have a small fact with the same picture on a miss.
        // A division fact shows sharing, so never use it to model making packs.
        const link=targeted&&wish.link&&!allowed.length&&wish.lv===wish.base;
        const total=p=>p?.visual?.size*p?.visual?.count;
        const fresh=p=>!wish.totals?.includes(total(p));
        let m;
        if(link&&easier&&problem?.type===wish.kind&&problem.lv===wish.lv&&total(problem)>6){
          const raw=read("zizzan:practice:v1");
          let free=raw===null;
          if(!free)try{const s=JSON.parse(raw);free=s.base===wish.base&&typeof s.recent==="string"&&!s.support;}catch{}
          if(free)m=tryProblem(wish.lv,wish.seen,wish.op,null,wish.op+"Fact",
            p=>[6,8,10].includes(total(p))&&total(p)<total(problem)&&fresh(p));
          if(m)wish.linked=true;
        }
        if(link&&!easier&&wish.linked)m=tryProblem(lv,wish.seen,target,null,kind,fresh);
        m??=allowed.length&&!kind?null:tryProblem(lv,wish.seen,target,null,kind,kind&&wish.fresh);
        if(link&&[6,8,10].includes(total(m)))(wish.totals??=[]).push(total(m));
        problem=m?question(m):sum(wish.op,starter?lv:null,allowed,level);
        showBalls();
        if(!wish.i)note(wish.op?"Some "+OP_NAME[wish.op]+" practice, just for "+PUPW[wish.pup]+"!":WISH_TEXT[wish.pup]);
        return;
      }
      if(tryo){
        const m=tryProblem(tryo.lv,tryo.seen);
        problem=question(m);
        $("vHint").classList.remove("counting");$("vHint").textContent="Find the right ball!";
        // The picture hint can cover vHint, so keep the question number beside the controls.
        $("vLabel").textContent="Question "+(tryo.n+1)+" / "+TRY_N;
        showBalls();
        note(tryo.n?"Keep going! Pick the right ball.":"Join the pack! 6 quick sums so the games fit you.");
        return;
      }
      if(rev){
        const m=rev.list[rev.i],q=document.documentElement.lang==="ko"&&typeof m.ko==="string"&&m.ko?m.ko:m.q;
        problem=question({q,a:m.a,c:m.c,en:m.q,ko:typeof m.ko==="string"?m.ko:undefined,
          op:m.k||operation(m.q),...window.ZMathHint?.model?.(m.model)});
        $("vHint").classList.remove("counting");$("vHint").textContent="Burnt pizza "+(rev.i+1)+" / "+rev.list.length;
        showBalls();
        $("vLabel").textContent="🔥 Burnt pizza!";
        note(rev.i?"Take your time.":"Try this one again.");
        return;
      }
      // 12-17 Number Fetch asked sums by a coarse age band: a 12-year-old on step 12 got "3 − 2" and "4 + 4", and the pup
      // grows on these, so the easiest way to grow it taught the least. With a math step set, the sums come from that
      // step of the real curriculum (3 in 10 from the step below), as the tryout and the wish already do. A parent's
      // "only these operations" choice keeps the old sums, which follow it exactly.
      const step=window.ZPlacement?.next(),track=step?null:window.ZPlacement?.plan();
      const lvq=step?.lv||track?.lv||parseInt(read("zizzan:level"),10);
      if(lvq>=1&&lvq<=27&&window.Curriculum&&window.QuizEN&&!selectedOps().length){
        const lv=lvq;
        const m=returnPractice(track)||tryProblem(lv,fetchSeen);if(fetchSeen.length>12)fetchSeen.splice(0,fetchSeen.length-12);
        // Only fresh practice can add a teachable slip. Keep level checks and saved review choices intact.
        if(!step&&!m.c?.length)m.c=window.ZTeach?.choices?.(m);
        const show=promptFor(m.q);
        problem={...question(m),q:/ = \?$/.test(show)&&!/[A-Za-z]/.test(show)?show.slice(0,-4):m.q,show,cur:1,step,track};
      }else{
        const old=problem?.q;
        for(let i=0;i<10;i++){problem=sum();if(old!==problem.q)break;}
      }
      const hint=$("vHint");
      const {a,b,op,age}=problem;
      const countable=age<=7 && a+b<=10 && (op==="add"||op==="sub");
      hint.classList.toggle("counting",countable);
      hint.textContent=countable?"":window.ZPlacement?.cue(problem.track,problem.show||problem.q)||"Find the right ball!";
      if(countable){
        for(let i=0;i<a+b;i++){
          const dot=document.createElement("i");
          if(i>=a)dot.className=op==="add"?"plus":"minus";
          hint.append(dot);
        }
      }
      showBalls();
      if(!step&&!countable)offerHow(hint);
      mark();
      note(gold?"Pick a ball for "+pupName()+"!":"Get 3 stars to win a golden ball!");
    }
    // 12-23 the first step is there before a guess, not only after a miss. The level check stays unaided.
    function offerHow(hint){
      if(document.getElementById("fetchHelp")||!window.ZMathHint(problem))return;
      const how=document.createElement("button"),ko=document.documentElement.lang==="ko";
      how.type="button";how.className="v-how";how.setAttribute("data-noko","");
      how.textContent=ko?"💡 어떻게 풀까?":"💡 Show me how";
      how.onclick=()=>{
        if(!quiz||problem.done||!ZAdventure.coach(problem,M?.current?.()))return;
        problem.helped=true;
        for(const b of balls.querySelectorAll("button:enabled"))b.setAttribute("aria-describedby","fetchHelp");
        if(document.activeElement===how||document.activeElement===document.body)balls.querySelector("button:enabled")?.focus({preventScroll:true});
      };
      hint.replaceChildren(how);
    }
    function validHistory(rows){
      // A cached placement script may lack the shared check. Keep dated legacy rows.
      return Array.isArray(rows)&&rows.every(window.ZPlacement?.validLogRow ||
        (r=>r&&(r.ok===0||r.ok===1)&&Number.isFinite(utcDay(r.d))));
    }
    function saveAnswer(row){
      // An unavailable history must not be replaced by a one-answer log.
      const key="zizzan:log";
      try{
        const raw=readRound(key);
        let rows=JSON.parse(raw??"[]");
        if(!Array.isArray(rows)){
          // Only the legacy empty object can safely start an empty history.
          if(!rows||typeof rows!=="object"||Object.keys(rows).length)return false;
          rows=[];
        }
        if(!validHistory(rows))return false;
        rows.push(row);
        const value=JSON.stringify(rows.slice(-800));
        // Retry only this write, and only if no change was observed.
        for(let i=0;i<2;i++){
          if(readRound(key)!==raw)return false;
          try{localStorage.setItem(key,value);}catch{}
          const stored=readRound(key);
          if(stored===value){
            if(row.g==="village"&&!row.ok&&!row.helped&&!problem.step)correction={problem,day:row.d,log:value};
            return true;
          }
          if(stored!==raw)return false;
        }
      }catch{}
      return false;
    }
    function saveStep(base,up){
      try{
        const level=readRound("zizzan:level"),best=readRound("zizzan:levelBest");
        if(Number(level)!==base||!/^\d+$/.test(best??"0")||Number(best)>27)return false;
        const changes=[["zizzan:level",level,String(up)]];
        if(Number(best)<up)changes.push(["zizzan:levelBest",best,String(up)]);
        return commitRound(changes,{});
      }catch{return false;}
    }
    // Save the first attempt even if the child leaves before solving. Retries still finish the round.
    function recordFirst(ok,pick){
      if(rev)return recordReview(ok);
      if(problem.similar)return recordExtra(ok);
      const step=tryo||problem.step;
      if(step)problem.placed=window.ZPlacement.answer(step,ok);
      // The check is complete once all six first attempts determine a saved level.
      // A retry is practice and does not change that level or grant a second reward.
      if(tryo&&problem.placed){
        if(!tryo.retest)tryo.prize=fetchPrize(true);
        if(!ok)$("vLabel").textContent=document.documentElement.lang==="ko"?"단계 찾기 완료":"Check complete";
      }
      // An answer found with the first step shown is good practice, but it does not raise the level by itself.
      if(problem.track&&!(ok&&problem.helped)){
        const up=window.ZPlacement.record(problem.track,ok);
        if(up&&!saveStep(problem.track.base,up))problem.stepUnconfirmed=true;
        else if(up){
          window.ZGrowth?.refresh?.();
          try{window.ZGrowth?.celebrateStep?.(problem.track.base,up);}catch(e){}
        }
      }
      if(!ok&&!tryo)problem.missUnconfirmed=!keepMiss(problem);
      // The English version can lose the second quantity at the 40-character
      // limit. Keep the complete source prompt in the same slot and the same
      // English identity for reviews. Older rows and the live question stay as-is.
      let q=problem.q.slice(0,40);
      if(problem.lv===15&&problem.type==="story3"&&problem.q===problem.en&&problem.q.length>40&&
        q.match(/\d+/g)?.length===1&&problem.ko?.length<=40&&problem.ko.match(/\d+/g)?.length===2)q=problem.ko;
      // Weekly first-try accuracy excludes both outcomes after a hint. A miss still enters the review queue above.
      problem.logged=saveAnswer({d:dayKey(new Date()),g:tryo?"tryout":wish?"wish":"village",q,
        h:window.ZGrowth?.keyOf?.(problem.en||problem.q),k:problem.op,ok:ok?1:0,l:problem.lv,...(problem.helped?{helped:1}:{}),...(!ok&&Number.isSafeInteger(pick)?{w:pick}:{})});
      if(problem.logged)refresh();
    }
    function answer(e){
      const b=e.target.closest("button");
      if(wish?.retry){if(quiz&&b===wish.retry)next();return;}
      if(!b||!quiz||problem.done||b.disabled)return;
      if(reviewChangedDay(true))return;
      const n=Number(b.textContent),ok=n===problem.answer;
      if(problem.similar&&problem.first&&!sameVisit(problem.similar)){mode(false);return;}
      revealChoices(true);
      const retry=correction;
      correction=null; // A second miss leaves only one choice and cannot count as a correction.
      const recorded=problem.first?recordFirst(ok,n):rev&&ok&&rev.i+1===rev.list.length?recordReview(true):true;
      if(recorded===false){
        // Retrying a failed write must not turn the first miss into a correct answer.
        problem.retryButtons??=[...balls.children].filter(x=>!x.disabled);
        for(const x of problem.retryButtons)x.disabled=problem.partial||x!==b;
        const ko=document.documentElement.lang==="ko";
        note(problem.partial?(ko?"저장이 멈췄어요. 어른과 함께 기록을 확인해요.":"Saving stopped. Check your progress with a grown-up."):
          (ko?"저장하지 못했어요. 같은 공을 다시 눌러요.":"Could not save. Tap the same ball to retry."));
        return;
      }
      if(problem.retryButtons){for(const x of problem.retryButtons)x.disabled=false;delete problem.retryButtons;}
      const warning=problem.stepUnconfirmed?
        (document.documentElement.lang==="ko"?"단계 저장을 확인하지 못했어요.":"Could not confirm your new step."):
        problem.first&&problem.logged===false&&(document.documentElement.lang==="ko"?"답이 저장되지 않았을 수 있어요.":"Answer may not be saved.");
      if(ok){
        problem.done=true;
        if(!problem.similar){
          window.ZBook?.answer(problem.first);
          window.ZMyPup?.solved(problem.first);
        }
      }
      if(problem.first&&!problem.similar)window.ZGrowth?.answer(M?.current(),"village",{q:problem.q,en:problem.en,k:problem.op,ok,lv:problem.lv});
      if(!ok){
        const move=usingKeys||document.activeElement===b||e.detail===0;
        b.disabled=true;problem.first=false;
        const coached=ZAdventure.coach(problem,M?.current?.(),false,n);
        const remaining=coached?[...balls.querySelectorAll("button:enabled")]:[];
        for(const option of remaining)option.setAttribute("aria-describedby","fetchHelp");
        if(correction){
          const choices=[n,...remaining.map(x=>Number(x.textContent))];
          if(problem.missUnconfirmed||problem.stepUnconfirmed||choices.length!==3||new Set(choices).size!==3||
              !choices.every(x=>Number.isSafeInteger(x)&&x>=0&&problem.values.includes(x)))correction=null;
          else correction.target=remaining.find(x=>Number(x.textContent)===problem.answer);
        }
        if(move)balls.querySelector("button:enabled")?.focus({preventScroll:true});
        if(problem.missUnconfirmed){
          const ko=document.documentElement.lang==="ko";
          if(problem.logged===false)note(ko?"답과 복습 기록을 저장했는지 확인할 수 없어요.":"Could not verify the saved answer or review.");
          else note(ko?"복습 목록에 안 보일 수 있어요.":"This may not appear in Review.");
          problem.missUnconfirmed=false;
        }else if(warning)note(warning);
        else {
          // A size comparison can give away the only remaining answer. Let
          // the concept hint guide the retry, even for a middle distractor.
          const ko=document.documentElement.lang==="ko";
          if(coached&&(problem.type==="evenPick"||problem.type==="oddPick")){
            const last=n%10;
            note(ko?n+"의 끝자리 "+last+" · 힌트에서 찾을 수 있나요?":n+" ends in "+last+". Is "+last+" in the hint?");
          }
          else if(coached)note(ko?"힌트를 보고 다시 풀어 봐요.":"Use the hint and try again.");
          else note(ko?"고른 수 "+n+" · 문제를 다시 살펴봐요.":"Check "+n+" against the question.");
        }
        world?.missed?.(n);world?.think?.();
        play(335);return;
      }
      ZAdventure.clear();
      myBar();world?.refresh?.();
      if(wish||tryo){
        const result=wish?wishAnswer(b,n):tryAnswer(b,n);
        if(warning)note(warning);
        return result;
      }
      if(rev)return revAnswer(b,n);
      if(problem.similar)return extraAnswer(b,n);
      const logged=problem.logged;
      b.classList.add("correct");
      if(/^split/.test(problem.type)&&problem.visual){
        $("vSum").classList.remove("long");
        $("vSum").textContent=problem.visual.a+" + "+n+" = "+problem.visual.total;
      }else $("vSum").textContent=window.ZMathHint.display(!problem.cur?problem.q+" = "+n:/[A-Za-z]/.test(problem.show)?n+"!":problem.show.replace("?",n));
      const won=++stars===3;
      mark();
      const reward=won&&!gold;
      if(won){stars=0;gold=true;}
      // 12-14 token loop: three stars in Number Fetch = one pizza slice for the Lounge oven, once a day.
      const slice=won&&fetchPrize(false)?.slice;
      const saved=save();
      // Only annotate the exact first miss we saved. An interrupted or stale note
      // must never change the round, the review queue or first-try credit.
      if(retry?.problem===problem&&retry.target===b&&ui.open&&!problem.first&&!problem.helped&&retry.day===dayKey(new Date()))try{
        const key="zizzan:log";
        if(localStorage.getItem(key)===retry.log){
          const rows=JSON.parse(retry.log);
          rows[rows.length-1].corrected=1;
          commitRound([[key,retry.log,JSON.stringify(rows)]],{});
        }
      }catch{}
      note(warning||(!saved||!logged?"Great fetch! Saving is off.":reward?"You won the golden ball!":won?"Three stars! Great fetch!":"Yes! "+pupName()+" got it!"));
      tossAnswer(n);
      timer=setTimeout(()=>{
        if(!ui.open||!quiz)return;
        if(won){
          mode(false);
          if(!saved||!logged)note("Great fetch! Saving is off.");
          else rewardNote(reward?(slice?"Golden ball + 1 pizza slice! Tap the floor.":"Golden ball unlocked! Tap the floor."):slice?"Three stars! +1 pizza slice for the oven.":"Three stars! Tap the floor to play.");
        }else next();
      },won?2400:1700);
    }
    // Keep the answer, open misses and payout together. The receipt precedes the reward:
    // if restoration itself fails, never erase that receipt and offer a second payout.
    function commitRound(changes,round=problem){
      let done=0;
      try{
        for(const [k,old,value] of changes){
          if(readRound(k)!==old)throw Error("changed");
          done++;localStorage.setItem(k,value);
          if(readRound(k)!==value)throw Error("not saved");
        }
        return true;
      }catch{
        while(done){
          const [k,old,value]=changes[--done];
          let restored=false;
          for(let i=0;i<2&&!restored;i++)try{
            const now=localStorage.getItem(k);
            if(now===old){restored=true;break;}
            if(now!==value)break;
            if(old===null)localStorage.removeItem(k);else localStorage.setItem(k,old);
            restored=localStorage.getItem(k)===old;
          }catch{}
          if(!restored){round.partial=true;break;}
        }
        return false;
      }
    }
    function readRound(k){
      try{return localStorage.getItem(k);}catch{return localStorage.getItem(k);}
    }
    function recordReview(ok){
      const d=dayKey(new Date()),first=problem.first,last=ok&&rev.i+1===rev.list.length;
      const q=ZAdventure.sumKey(problem.q)||String(problem.q).slice(0,40),h=window.ZGrowth?.keyOf?.(problem.en||problem.q);
      const changes=[];
      let bones,slice=false;
      try{
        const log=readRound("zizzan:log"),rows=JSON.parse(log??"[]"),raw=readRound(MISSES),queue=JSON.parse(raw);
        const day=readRound(REV_DAY);
        if(!Array.isArray(rows)||!Array.isArray(queue)||sameDay(day,d))return false;
        // A retry cannot fix a damaged history. Keep the review and payment untouched.
        if(!validHistory(rows)){problem.partial=true;return false;}
        const m=rev.list[rev.i].source;
        const current=first?revQueue(queue,rows).find(x=>x.q===m.q)?.source:
          queue.slice().reverse().find(x=>x?.q===m.q&&sameDay(x.d,d));
        if(!current||JSON.stringify(current)!==JSON.stringify(first?m:{...m,d}))return false;
        const played=rows.filter(r=>r?.g==="revenge"&&sameDay(r.d,d));
        const previous=played.find(r=>h!==undefined&&r.h!==undefined?reviewId(r.q,r.h)===reviewId(q,h):reviewText(r.q)===reviewText(q));
        if(first){
          if(previous||played.length>=3)return false;
          rows.push({d,g:"revenge",q,h,k:problem.op,ok:ok?1:0});
          if(ok){
            // Only clear due copies of the same expression and answer.
            const text=reviewText(m.q);
            for(let i=queue.length-1;i>=0;i--){
              const x=queue[i];if(x?.a!==m.a||reviewText(x.q)!==text)continue;
              const ago=daysAgo(x.d);if(ago>=1&&ago<=7)queue.splice(i,1);
            }
          }else queue[queue.indexOf(current)]={...m,d};
          changes.push(["zizzan:log",log,JSON.stringify(rows.slice(-800))],[MISSES,raw,JSON.stringify(queue)]);
        }else if(previous?.ok!==0)return false;
        let pay=first&&ok?5:0;
        if(last){
          changes.push([REV_DAY,day,d]);
          const raw=readRound("zizzan:slices"),s=Number(raw);
          if(!/^\d+$/.test(raw??"0")||s>6)return false;
          slice=s<6;
          if(slice)changes.push(["zizzan:slices",raw,String(s+1)]);else pay+=5;
        }
        if(pay){
          const raw=readRound("tp_coin_app"),n=Number(raw);
          if(!/^\d+$/.test(raw??"0")||!Number.isSafeInteger(n+pay))return false;
          bones=n+pay;changes.push(["tp_coin_app",raw,String(bones)]);
        }
      }catch{return false;}
      if(!commitRound(changes))return false;
      if(bones!==undefined&&$("bankN"))$("bankN").textContent=bones;
      if(last&&first)problem.receipt=changes.map(([k,,value])=>[k,value]);
      problem.slice=slice;refresh();return true;
    }
    // An optional question belongs to this visit only. Keep the review receipt and watch
    // the parent's settings until the first answer, without creating another saved key.
    function sameVisit(s){
      try{return s.day===dayKey(new Date())&&s.lang===document.documentElement.lang&&
        s.watch.every(([k,value])=>readRound(k)===value);}catch{return false;}
    }
    // A missed review advances the queue date, not the date of the original lesson.
    // Only reconnect three consecutive first answers with full, unambiguous evidence.
    function repeatedTask(m,log,misses){
      if(misses.length||log.length<3||log.length>=800)return;
      const [source,retry,win]=log.slice(-3),texts=[m.q,m.ko??m.q];
      if(source.similar||retry.similar||retry.moved===false||retry.g!=="revenge"||retry.ok!==0||
        !sameDay(retry.d,m.d)||daysAgo(source.d)>7||utcDay(source.d)>=utcDay(retry.d)||
        retry.h!==source.h||retry.h!==win.h||retry.k!==m.k||
        !texts.some(q=>q.length<=40&&(ZAdventure.sumKey(q)||q)===retry.q))return;
      if(log.slice(0,-3).some(r=>(r.h===source.h||texts.includes(r.q)||r.q===retry.q)&&daysAgo(r.d)<=7))return;
      return originalTask({...m,d:source.d},[source]);
    }
    function extraQuestion(m,receipt){
      if(!receipt||!window.Curriculum||!read("zizzan:curriculum"))return;
      const track=window.ZPlacement?.plan(),prior=parse("zizzan:practice:v1"),ago=daysAgo(m.d);
      if(!track||track.slot!=="at"||track.base!==m.l||track.lv!==m.l||prior?.base!==m.l||
        !Number.isInteger(prior.day)||prior.day>track.state.day||
        typeof prior.recent!=="string"||!/^[01]{1,10}$/.test(prior.recent)||!prior.recent.includes("0"))return;
      const day=new Date();day.setDate(day.getDate()-ago);
      if(ago<1||ago>7||!sameDay(m.d,dayKey(day)))return;
      const s={day:receipt.find(([k])=>k===REV_DAY)?.[1],lang:document.documentElement.lang,watch:[...receipt,
        ["zizzan:practice:v1",track.stamp],["zizzan:curriculum",track.c],["zizzan:age",String(track.age)],
        ["zizzan:level",String(track.lv)],["zizzan:ops",null],["zizzan:placement:v1",null]]};
      if(!sameVisit(s))return;
      const log=JSON.parse(receipt[0][1]),misses=JSON.parse(receipt[1][1]);
      if(misses.length>=40||misses.some(x=>!x||typeof x.q!=="string"||x.q===m.q))return;
      const task=originalTask(m,log.slice(0,-1))||repeatedTask(m,log,misses);
      if(!task||prior.day<track.state.day-daysAgo(task.m.d))return;
      const avoid=new Set([...log.map(r=>r?.h??window.ZGrowth.keyOf(r?.q)),...misses.map(x=>window.ZGrowth.keyOf(x.q))]);
      const fresh=tryProblem(m.l,null,null,{...task,avoid});
      if(fresh)return {...question(fresh),cur:1,show:fresh.q,similar:s};
    }
    function recordExtra(ok){
      const p=problem,s=p.similar,[[key,log],[queue,raw]]=s.watch;
      const rows=JSON.parse(log),d=s.day,h=window.ZGrowth.keyOf(p.en);
      if(!validHistory(rows)){problem.partial=true;return false;}
      rows.push({d,g:"village",q:p.q.slice(0,40),h,k:p.op,ok:ok?1:0,l:p.lv,similar:1});
      const changes=[[key,log,JSON.stringify(rows.slice(-800))]];
      if(!ok){
        const misses=JSON.parse(raw);
        misses.push({d,q:p.en,ko:p.ko,a:p.answer,c:p.values,g:"village",k:p.op,l:p.lv,model:window.ZMathHint.model(p)});
        changes.push([queue,raw,JSON.stringify(misses)]);
      }
      if(!commitRound(changes))return false;
      refresh();return true;
    }
    function clearExtra(){
      if(!$("vQuiz").dataset.similar)return;
      if(usingKeys&&$("vSimilar")?.contains(document.activeElement))$("vMode").focus({preventScroll:true});
      $("vSimilar")?.remove();delete $("vQuiz").dataset.similar;balls.hidden=false;
      problem.done=true;delete problem.similar;
    }
    function offerExtra(fresh){
      const ko=fresh.similar.lang==="ko",box=document.createElement("div"),start=document.createElement("button"),done=document.createElement("button");
      box.id="vSimilar";box.setAttribute("role","group");box.setAttribute("aria-labelledby","vSum");
      start.id="vSimilarPlay";done.id="vSimilarDone";start.type=done.type="button";
      start.textContent=ko?"한 문제 더":"Try one";done.textContent=ko?"마치기":"Done";
      $("vQuiz").dataset.similar="offer";
      $("vLabel").textContent=ko?"복습 완료!":"Review done!";
      $("vSum").toggleAttribute("data-compare",false);
      $("vSum").textContent=ko?"비슷한 문제, 하나 더 풀까요?":"Try one similar question?";
      $("vSum").classList.add("long");$("vHint").textContent=ko?"숫자를 바꿔 봐요!":"New numbers!";
      const move=usingKeys&&balls.contains(document.activeElement);
      balls.hidden=true;box.append(start,done);$("vQuiz").append(box);
      if(move)start.focus({preventScroll:true});
      revealChoices();
      done.addEventListener("click",()=>{if($("vSimilar")===box)mode(false);});
      start.addEventListener("click",()=>{
        if(!ui.open||!quiz||$("vSimilar")!==box)return;
        if(!sameVisit(fresh.similar)){mode(false);return;}
        box.remove();balls.hidden=false;problem=fresh;$("vQuiz").dataset.similar="question";
        $("vLabel").textContent=ko?"한 문제 더":"One more";
        note(ko?"숫자가 달라도 같은 방법으로 풀어 봐요.":"Try the same idea with new numbers.");
        showBalls();
      });
    }
    function extraAnswer(b,n){
      b.classList.add("correct");$("vSum").textContent=n+"!";
      note(document.documentElement.lang==="ko"?"새 문제도 풀었어요!":"You solved the new question!");
      tossAnswer(n);
      timer=setTimeout(()=>{if(ui.open&&quiz&&problem.similar)mode(false);},1700);
    }
    function reviewChangedDay(tapped){
      const extra=tapped&&problem?.first&&problem.similar;
      const opened=extra?extra.day:rev?.day;
      if(!opened||sameDay(opened,dayKey(new Date())))return false;
      // Never turn yesterday's retry into today's first attempt or pay for a stale round.
      mode(false);
      const ko=document.documentElement.lang==="ko",button=$("vRevenge");
      if(!tapped)note(ko?"날짜가 바뀌었어요. 오늘 할 일을 확인해요.":"New day! Check today's activities.");
      else if(!extra&&button?.dataset.kind==="rev"&&!button.hidden){
        note(ko?"날짜가 바뀌었어요. 복습을 다시 열고 풀어 주세요.":"New day. Reopen Review to save your answer.");
        if(usingKeys)button.focus();
      }
      else note(ko?"날짜가 바뀌어 이번 답은 저장되지 않았어요.":"New day. This answer wasn’t saved.");
      return true;
    }
    function revAnswer(b,n){
      if(problem.first)rev.won++;
      b.classList.add("correct");
      $("vSum").classList.remove("long");
      $("vSum").textContent=problem.first?"✨🍕 "+problem.answer+"!":String(problem.answer)+"!";
      $("vLabel").textContent=problem.first?"✨ Golden pizza!":"🔥 Burnt pizza!";
      note(problem.first?"Fixed! A golden pizza! +5 bones":"Got it! Keep practicing.");
      play(problem.first?990:520);
      tossAnswer(n);
      const won=rev.won,all=rev.list.length,slice=problem.slice;
      // A parent can change settings while the success animation is still on screen.
      let fresh;
      if(problem.receipt)try{fresh=extraQuestion(rev.list[all-1].source,problem.receipt);}catch{}
      timer=setTimeout(()=>{
        if(!ui.open||!quiz||!rev)return;
        if(++rev.i<rev.list.length){if(!reviewChangedDay(false))next();return;}
        delete problem.receipt;rev=null;
        if(fresh&&sameVisit(fresh.similar))offerExtra(fresh);else mode(false);
        play(870);refresh();
        rewardNote((won===all?"All fixed! ":"Nice try! ")+(slice?"+1 pizza slice":"Oven full: +5 bones")+(won<all?" · Up to 3 reviews a day.":""));
      },1700);
    }
    function startRevenge(){const list=revQueue();if(!list.length)return;rev={list,i:0,won:0,day:dayKey(new Date())};mode(true);}
    // Keep the latest throw while the garden is loading. Scoring never waits for artwork.
    let pendingThrow;
    function tossAnswer(n){
      const x=[334,560,719][problem.values.indexOf(n)];
      if(world)world.toss(x,1000,n,gold);
      else if(!cove&&!$("vLoading").hidden)pendingThrow={problem,x,n,gold};
    }
    function mode(on){
      pendingThrow=null;
      if(!on&&cove&&roomUnavailable){
        if(usingKeys&&balls.contains(document.activeElement))$("vMode").focus({preventScroll:true});
        return open(false,undefined,true);
      }
      correction=null;
      if(!on)clearExtra();
      ZAdventure.clear();
      tkEnd();const was=quiz;clearTimeout(timer);quiz=on;if(on)$("vMode").classList.remove("nudge");if(!on){rev=null;tryo=null;wish=null;}
      world?.settle?.();
      ui.classList.toggle("solving",on);
      // The canvas cannot respond to Enter until its room has started.
      $("cScene").inert=on||(cove&&!world);
      $("myBar").inert=on;
      $("vTitle").textContent=tryo?(document.documentElement.lang==="ko"?"단계 찾기":"Level check"):
        on?"Number Fetch":cove?stage().title:"Pup Village";
      $("vMode").textContent=on?(cove?"Free play":"Decorate"):"Number Fetch";
      revButton();
      if(!on&&usingKeys&&balls.contains(document.activeElement))$("vMode").focus({preventScroll:true});
      $("vDecor").hidden=on||cove;$("vQuiz").hidden=!on;
      $("cThrow").hidden=on||!cove;
      if(on){more=partying=false;promised();}
      $("cTown").hidden=!cove||on;$("cStreet").hidden=!cove||on||!window.ZStreet;
      $("cReturn").hidden=cove||on||!stage();
      if(stage())$("cReturn").textContent="Visit "+stage().title+" ›";
      myBar();trickRow();if(was&&!on&&cove&&$("myPup").hidden)M?.grow(play);   // a sum round just ended: celebrate a new stage
      $("vHint").classList.remove("counting");
      $("vHint").textContent=on?"Find the right ball!":$("vScene").dataset.renderer==="2d"?"Tap a pup or toss a ball!":"Drag to look · Tap to play";
      mark();
      if(on)next();
      else if(cove){
        $("vHint").textContent=stage().hint||"Tap "+stage().name+" or toss the ball!";
        stepKey="";
      }else showTab(tab);
      nextStep();
      if(was&&!on&&!cove&&document.activeElement===$("vMode"))$("vMode").scrollIntoView({block:"nearest"});
    }
    function tap(i,x,y){
      if(quiz)return;
      if(i===-1)world.toss(x,y,null,gold);
      else{showTab(i);play(610);}
    }
    /* 12-15 My Pup (mypup.js): first visit = pizza box birth; then birthday, growth party, and one ask a day
       (a pup's wish, else my pup is hungry). Three rubs in a row = the pup asks for sums. */
    const M=window.ZMyPup;let rubs=0;
    function myBar(){M?.bar($("myBar"));const s=$("storyOpen");if(!s)return;
      s.hidden=!M?.has();
      // Reinserting the same button drops focus if the child has already left Pizza Street.
      const next=$(cove?"cStreet":"myBar");
      if(next.previousElementSibling!==s)next.before(s);}
    window.addEventListener("pupgrowth",()=>{if(ui.open)myBar();});
    let firstDelivery=false;
    function myStart(token){
      myBar();
      const ask=()=>setTimeout(()=>{if(token!==generation||quiz)return;
        if(ZVillage.reviewCount()){
          $("vHint").textContent=document.documentElement.lang==="ko"?"피자를 눌러 다시 풀어 봐요!":"Tap the pizza to try again!";
          return;
        }
        if(wishReady())world?.ask?.(wishPup(),cove?"":WISH_TEXT[wishPup()]);
        else if(!window.ZToday?.get()&&!window.ZToday?.promise?.()&&M?.hungryToday()&&!world?.next?.()){const g=M.progress();const msg=g.name+": Hungry! Play Number Fetch!";
          world?.ask?.(g.id,msg);
          $("vMode").classList.add("nudge");}},1200);
      if(!M)return ask();
      const age=M.birthday();
      if(age)refresh();
      if(firstDelivery||!M.has())return M.birth(play,ok=>{
        if(ok===false)return ui.close();
        firstDelivery=false;
        const choice=ageChoice();
        if(!choice)return open(true,ok);
        ui.close();tileBadge();choice.focus();
      },undefined,true);
      if(age)return M.party(age,()=>M.grow(play,ask));
      M.grow(play,ask);
    }
    $("cScene").addEventListener("zz-pet",e=>{if(quiz||++rubs<3)return;rubs=-6;if(window.ZToday?.get())return;   // the big button already asks
     
      world?.ask?.(e.detail,(M?.current()===e.detail?M.progress().name:PUPW[e.detail])+": Bring me pizza! Solve sums!");$("vMode").classList.add("nudge");});
    /* 12-16 Pup tricks: the kid teaches my pup 3 tricks and the pup keeps them (mypup.js, per adopted pup). The pup shows
       a short move list (lounge.js trick()), the kid repeats it on four big buttons. No timer, no score, no bones: a
       wrong tap just replays the show, then the right button glows. A learned trick replays with one tap, any visit. */
    const TK={jump:"Jump",spin:"Spin",happy:"Happy",nap:"Nap"},TKN=["Hello","Party","Star"];
    let trick=null,tkGen=0,tkBusy=0;
    const tkWait=(ms,f)=>{const g=tkGen;setTimeout(()=>{if(g===tkGen&&ui.open)f();},ms);};
    const tkAge=()=>Math.min(12,Math.max(6,parseInt(read("zizzan:age"),10)||6));
    const tkList=()=>(M?.tricks?.()||[]).map(s=>s.filter(m=>TK[m])).filter(s=>s.length);
    const tkMsg=t=>{$("tkMsg").textContent=t;};
    function tkLock(on,glow){[...$("tkBtns").children].forEach(b=>{b.disabled=on;b.classList.toggle("show",b.dataset.m===glow);b.classList.remove("hint");});$("tkWatch").disabled=on;}
    function trickRow(){
      const el=$("cTrick"),ok=cove&&!quiz&&!!world?.trick&&!!M?.tricks&&M.has();el.hidden=!ok;if(!ok)return;
      const n=tkList().length;$("tkCount").textContent="Tricks "+n+"/3";
      [...el.querySelectorAll("button")].forEach((b,i)=>{b.className=i===n?"next":"";b.disabled=i>n;
        b.textContent=i<n?"⭐ "+TKN[i]:i===n?"+ Teach":"🔒";
        b.setAttribute("aria-label",i<n?"Show the "+TKN[i]+" trick":i===n?"Teach trick "+(i+1)+" of 3":"Trick "+(i+1)+" is locked");});
    }
    function tkSeq(i){   // 6-8: 1-2 moves, 9-10: 2-3, 11-12: 3-4; never the same list twice, never the same move twice in a row
      const a=tkAge(),len=(a<=8?[1,2,2]:a<=10?[2,3,3]:[3,4,4])[i],keys=Object.keys(TK),old=tkList().map(s=>s.join());
      for(let n=0;n<40;n++){const s=[];while(s.length<len){const m=keys[Math.random()*keys.length|0];if(m!==s[s.length-1])s.push(m);}if(!old.includes(s.join()))return s;}
      return keys.slice(0,len);
    }
    function tkDemo(){
      if(!trick)return;tkGen++;trick.phase="demo";trick.step=0;tkLock(true);tkMsg("Watch "+trick.name+"!");
      trick.seq.forEach((m,k)=>tkWait(700+k*1700,()=>{world?.trick?.(m);tkLock(true,m);tkMsg((k+1)+". "+TK[m]);play(520+k*70);}));
      tkWait(700+trick.seq.length*1700,tkTurn);
    }
    function tkTurn(){
      if(!trick)return;trick.phase="input";tkLock(false);tkMsg("Your turn! Move "+(trick.step+1)+" of "+trick.seq.length);
      const buttons=$("tkBtns");
      if(trick.fails>=trick.hintAt){
        const cue=trick.seq[trick.step];
        buttons.querySelector('[data-m="'+cue+'"]')?.classList.add("hint");
        $("tkMsg").append(" · "+(window.ZKo?.(TK[cue])||TK[cue]));
      }
      if(!ui.contains(document.activeElement)||document.activeElement===ui||$("cTrick").contains(document.activeElement)||document.activeElement.disabled)
        buttons.firstElementChild.focus({preventScroll:true});
    }
    function tkPress(e){
      const b=e.target.closest("button");if(!b||b.disabled||!trick||trick.phase!=="input")return;
      const m=b.dataset.m;tkGen++;trick.phase="busy";tkLock(true,m);   // locked until the pup has moved: fast double taps do nothing
      if(m!==trick.seq[trick.step]){trick.fails++;play(335);world?.think?.();
        tkMsg(trick.fails>=trick.hintAt?"Almost! Watch again. The glowing button will help.":"Oops! Watch "+trick.name+" one more time.");tkWait(1500,tkDemo);return;}
      world?.trick?.(m);play(700+trick.step*70);
      if(++trick.step<trick.seq.length){tkWait(1100,tkTurn);return;}
      const i=trick.i,name=trick.name;
      if(!M.learn(trick.seq)){tkMsg("Could not save the trick. Try again later.");$("tkDone").focus();return;}
      const n=tkList().length;tkMsg(name+" learned the "+TKN[i]+" trick! "+n+"/3");
      $("tkDone").focus({preventScroll:true});
      tkWait(1300,()=>{world?.cheer?.(M.current(),"Great teaching! "+name+" knows "+TKN[i]+"!");play(990);});
      tkWait(4300,()=>{tkEnd();note(n<3?"Next goal: teach "+name+" the "+TKN[n]+" trick!":name+" knows all 3 tricks! Tap a star to see one.");});
    }
    function tkStart(i){
      const g=M?.progress();if(!g||quiz||trick||!world?.trick||!$("myPup").hidden)return;
      const seq=tkSeq(i);trick={i,seq,step:0,fails:0,name:g.name,phase:"demo",hintAt:tkAge()<=8?1:2};
      ui.classList.add("tricking");$("vTrick").hidden=false;world.train(true);world.settle();play(710);tkDemo();
    }
    function tkEnd(){
      tkGen++;tkBusy=0;if(!trick)return;
      const slot=trick.i;
      trick=null;
      ui.classList.remove("tricking");$("vTrick").hidden=true;world?.train?.(false);world?.settle?.();trickRow();
      if(ui.open&&cove&&!quiz)$("cTrick").querySelector('[data-t="'+slot+'"]')?.focus({preventScroll:true});
    }
    function tkShow(i){   // one tap: the pup does a trick it knows
      const s=tkList()[i],g=M?.progress();if(!s||!g||quiz||trick||!world?.trick||!$("myPup").hidden||performance.now()<tkBusy)return;
      tkGen++;tkBusy=performance.now()+s.length*1500+300;play(756);world.say(g.name+": "+TKN[i]+" trick!",s.length*1.5+.5);
      s.forEach((m,k)=>tkWait(k*1500,()=>world?.trick?.(m)));
    }
    $("cTrick").addEventListener("click",e=>{const b=e.target.closest("button");if(!b||b.disabled)return;
      const i=+b.dataset.t,n=tkList().length;if(i<n)tkShow(i);else if(i===n)tkStart(i);});
    $("tkBtns").addEventListener("click",tkPress);
    $("tkWatch").addEventListener("click",()=>{if(trick?.phase==="input"){play(620);tkDemo();}});
    $("tkDone").addEventListener("click",()=>{play(660);tkEnd();});
    $("myBar").addEventListener("click",()=>{if(quiz||trick||!M)return;play(620);M.shop(play,changed=>{if(changed)open();});});
    function stop(){
      correction=null;
      clearExtra();roomUnavailable=false;pendingThrow=null;
      tkEnd();generation++;clearTimeout(timer);clearTimeout(helloTimer);promised();world?.stop();world=null;
      usingKeys=false;
      window.ZToday?.hush();
      ZAdventure.clear();
    }
    async function open(wantCove=true,newborn,missingRoom=false){
      if(!M||$("villageOpen").disabled){
        document.querySelector('#zwHero [data-zw="reload"]')?.focus();
        return;
      }
      stop();restore();tab=0;more=false;partying=owed&&wantCove;owed=false;
      cove=wantCove&&!!stage();roomUnavailable=missingRoom;
      firstDelivery=false;
      ui.classList.toggle("cove",cove);
      $("vScene").hidden=cove;$("cScene").hidden=!cove;
      const loading=$("vLoading");
      loading.hidden=cove;
      if(!cove){
        const field=$("vScene");
        field.inert=true;
        field.setAttribute("aria-busy","true");
        scene.thumbnail(loading.querySelector("canvas"),chosen[0]);
        loading.lastElementChild.textContent=document.documentElement.lang==="ko"?"마을을 준비하고 있어요":"Getting the village ready";
      }
      if(!ui.open){
        // The previous welcome may still be waiting for its queued close event.
        if(!$("myPup").hidden)M.dismiss();
        ui.showModal();
      }
      const token=generation;
      mode(false);
      if(cove){
        // Only a confirmed empty save can skip the room. Its pup is chosen in the delivery.
        if(read("zizzan:mypup:v1")===null){
          firstDelivery=true;
          return myStart(token);
        }
        $("cScene").setAttribute("aria-busy","true");
        try{
          const Stage=stage().mod(),art=await Stage.load({solo:true,newborn});
          if(token!==generation||!ui.open)return;
          // The renderer reads inert to choose the room or the beach on its very first frame.
          $("cScene").inert=quiz;
          world=Stage.start($("cScene"),art,play,()=>gold,()=>!quiz&&!trick);
          // A child can start Number Fetch and answer while the room loads. Keep the live card and its first try.
          if(quiz&&problem&&!problem.done&&!wish?.retry&&world.field){
            world.field(problem.values);
            for(const b of balls.children)if(b.disabled&&!problem.retryButtons?.includes(b))world.missed?.(Number(b.textContent));
          }
          myStart(token);trickRow();nextStep();
          $("cScene").setAttribute("aria-busy","false");
        }catch{
          if(token!==generation||!ui.open)return;
          $("cScene").setAttribute("aria-busy","false");
          // A late pose error must not discard the live question, hint or first-attempt correction.
          if(quiz){roomUnavailable=true;return;}
          return open(false,undefined,true);
        }
        return;
      }
      // Keep a result or a save warning posted while the town artwork was arriving.
      const waitingNote=$("vNote").firstChild;
      let pictures;
      try{pictures=await scene.ready(missingRoom);}
      catch{
        if(token===generation){
          loading.hidden=true;
          $("vScene").setAttribute("aria-busy","false");
          if(!quiz&&$("vNote").firstChild===waitingNote)note("Pictures unavailable. Close and try again.");
        }
        return;
      }
      if(token!==generation||!ui.open)return;
      loading.hidden=true;
      $("vScene").setAttribute("aria-busy","false");
      $("vScene").inert=false;
      // A Canvas2D fallback cannot switch contexts. Retry 3D on a fresh canvas on the next visit.
      if($("vScene").dataset.renderer==="2d"){
        const flat=$("vScene"),fresh=flat.cloneNode(false);
        delete fresh.dataset.renderer;delete fresh.dataset.frames;
        flat.replaceWith(fresh);
        if(!quiz)$("vHint").textContent="Drag to look · Tap to play";
      }
      const canvas=$("vScene");
      const fallback=()=>{
        // Once a canvas has a WebGL context it cannot be reused for Canvas2D.
        const flat=canvas.cloneNode(false);
        canvas.replaceWith(flat);flat.dataset.renderer="2d";
        $("vCamera").hidden=true;
        if(!quiz)$("vHint").textContent="Tap a pup or toss a ball!";
        return scene.start(flat,pack.active(),chosen,tap,play);
      };
      world=window.PupGL&&window.PupModels&&window.PupWorld?
        PupWorld.start(canvas,pack.active(),chosen,tap,play,fallback,pictures):fallback();
      if(pendingThrow){
        // A new question may already be showing. Keep the ball, leave off the old answer.
        const turn=pendingThrow;
        pendingThrow=null;
        world.toss(turn.x,1000,turn.problem===problem?turn.n:"",turn.gold);
      }
    }
    // Home shortcuts must wait for init: a downloaded script alone cannot handle a visit.
    window.ZVillage.canOpen=()=>!!M&&!$("villageOpen").disabled&&(!!window.PupLounge||M.has());
    document.addEventListener("pupmailplay",async e=>{
      const adopted=M?.has(),homeKeys=document.activeElement?.matches(".zw-go:focus-visible");
      play(670);
      const ready=ui.open&&world&&!quiz?null:open(),session=generation;
      await ready;
      if(adopted&&session===generation&&ui.open&&world&&!quiz&&$("myPup").hidden){
        if(e.detail==="tryout"&&tryReady())startTryout();
        else if(e.detail==="review"&&ZVillage.reviewCount())startRevenge();
        else mode(true);
        // Only replace the default dialog focus. The player may have moved while art loaded.
        if(homeKeys&&quiz&&document.activeElement===$("vClose"))balls.firstElementChild?.focus({preventScroll:true});
      }
    });
    // The auto visit and an early tap wait for the same scripts, without waiting for images.
    function enter(){
      setTimeout(()=>{
        $("villageOpen").removeAttribute("aria-busy");
        if(!document.body.classList.contains("noage")&&!document.querySelector("dialog[open]")&&!window.ZToday?.hiding())open();
      },0);
    }
    $("villageOpen").addEventListener("click",e=>{
      const choice=ageChoice();
      if(choice)return choice.focus();
      play(670);
      if(document.readyState==="loading"&&!document.body.classList.contains("noage")){
        e.currentTarget.setAttribute("aria-busy","true");
        return document.addEventListener("DOMContentLoaded",enter,{once:true});
      }
      open();
    });
    $("cTown").addEventListener("click",()=>{play(660);open(false);$("vClose").focus();});
    $("cReturn").addEventListener("click",()=>{play(756);open(true);$("vClose").focus();});
    $("cPet").addEventListener("click",()=>world?.pet?.());
    $("cThrow").addEventListener("click",()=>{
      if(more){
        setMore(false);
        $("cScene").focus({preventScroll:true});
        $("cScene").scrollIntoView({block:"nearest"});
      }
      world?.throwToy?.();
    });
    $("cMore").addEventListener("click",()=>{play(640);setMore(!more);});
    $("cScene").addEventListener("zz-next",nextStep);
    $("cScene").addEventListener("zz-party",e=>{if(e.detail){owed=true;return;}partying=true;stepKey="";nextStep();});
    // The button changes under the finger: a quick second tap must not start the step that just appeared.
    // Only a tap that did something starts this wait, so the first tap in the room always counts.
    $("cNext").addEventListener("click",()=>{if(performance.now()-stepAt<450)return;
      stepAt=performance.now();
      const step=world?.next?.();if(step?.run&&step.kind===$("cNext").dataset.kind){play(700);step.run();}nextStep();
      if(usingKeys&&$("cNext").hidden)$("vMode").focus({preventScroll:true});});
    $("cSay").addEventListener("click",e=>window.ZToday?.listen(e.currentTarget));
    // Today's study opens over the room. Closing it brings the pup back with the care those answers earned.
    function focusStep(){
      // The close event can arrive after the child has already tabbed to another control.
      const active=document.activeElement;
      if(active&&active!==document.body&&active!==ui&&!active.disabled&&
        !active.closest("[hidden],[inert],dialog:not([open])")&&active.getClientRects().length&&
        getComputedStyle(active).visibility==="visible")return;
      const main={today:"cToday",care:"cNext",ask:"vRevenge",fetch:"vMode"}[$("vBar").dataset.big];
      $(more?"cStreet":main||"vMode").focus({preventScroll:true});
    }
    const back=page=>page.addEventListener("close",()=>{if(!ui.open||quiz)return;
        stepAt=performance.now();stepKey="";world?.refresh?.();mode(false);
        focusStep();
      },{once:true});
    $("cToday").addEventListener("click",()=>{if(performance.now()-stepAt<450)return;
      stepAt=performance.now();play(710);
      if(partying)return partyOver();
      if($("cToday").dataset.kind==="bye"){mode(true);if(usingKeys)$("vMode").focus({preventScroll:true});return;}   // whoever still wants to play goes on to Number Fetch, as before
      const page=window.ZToday?.open($("cToday"));if(!page?.open){stepKey="";nextStep();return;}
      back(page);});
    $("cStreet").addEventListener("click",()=>{
      play(660);window.ZToday?.hush();
      // Opening today's delivery from More should also let study resume if it is skipped.
      if(window.ZToday?.get()?.mode==="pizzastreet"&&ZStreet.order?.())ZToday.open($("cStreet"));
      else ZStreet.open();
      const page=$("pizzastreet");if(page?.open)back(page);
    });
    $("vClose").addEventListener("click",()=>ui.close());
    ui.addEventListener("close",()=>{
      if(ui.open)return;
      stop();
      if(firstDelivery){firstDelivery=false;restore();tileBadge();}
    });
    $("vMode").addEventListener("click",()=>{play(710);mode(!quiz);});
    $("vRevenge")?.addEventListener("click",e=>{play(760);const k=e.currentTarget.dataset.kind;if(k==="try")startTryout();else if(k==="wish")startWish();else if(k==="teach")ZTeach.open()||nextStep();else startRevenge();});
    document.addEventListener("teachdone",()=>{if(!ui.open)return;revButton();stepKey="";nextStep();focusStep();});
    $("vChoices").addEventListener("click",choose);
    $("vBalls").addEventListener("click",answer);
    [...$("vTabs").children].forEach((b,i)=>b.addEventListener("click",()=>tap(i)));
    $("resetBtn").addEventListener("click",()=>queueMicrotask(restore));
    function sync(){
      // Keep typed names and the dialog's inert backdrop. Adoption rechecks its offer on save.
      if(ui.open){if(!firstDelivery)open(cove,undefined,!cove&&roomUnavailable);}
      else{restore();tileBadge();}
    }
    window.addEventListener("storage",e=>{
      if(!e.key||e.key==="zizzan:log")correction=null;
      // Changing child or clearing a save invalidates the whole naming flow,
      // even if a later restore puts the same age back.
      if(firstDelivery&&ui.open&&(e.key===null||e.key==="zizzan:age"&&e.oldValue!==e.newValue)){
        ui.close();
        M.dismiss();
        return;
      }
      if(!e.key||e.key===key||e.key.startsWith("zizzan:pack:")||e.key==="zizzan:age"||e.key==="zizzan:ops")sync();
      else if(ui.open&&cove&&!quiz&&/^zizzan:(?:teach:v1|mypup:v1|level)$/.test(e.key)){stepKey="";revButton();nextStep();}
    });
    new MutationObserver(()=>{if(ui.open&&cove&&!quiz)nextStep();})
      .observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
    window.addEventListener("pagehide",stop);
    // 12-15 owner: the village is the main screen. Once an age is picked, the app opens straight into it; the Games button
    // (old close) shows the game list. Skipped for a deep link (#parent etc.) and for the automated shell QA, which drives the list.
    // 12-24 A pup that hid yesterday is found on the home screen first (welcome.js); then it leads into the room.
    // A first choice made while the page loads is still a first visit. Wait for Meet.
    if(!location.hash&&!navigator.webdriver&&window.ZHomeAge&&!window.ZHomeAge.fresh){
      if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",enter,{once:true});
      else enter();
    }
    document.addEventListener("pupanswer",()=>{if(ui.open&&!quiz&&window.ZToday?.hello?.()){stepKey="";nextStep();}});   // 12-25 the answer to yesterday's shadow was still loading when the room opened
    if(!navigator.webdriver)document.addEventListener("pupfound",()=>{if(!document.querySelector("dialog[open]"))open();});
    // The first pageshow can arrive after a child has already started a quiz.
    // A cached page still needs its scene restarted after pagehide stopped it.
    window.addEventListener("pageshow",e=>{if(e.persisted||!ui.open)sync();});
    // The home picker saves the age before this handler. Refresh the same
    // suggestion and accessible label that a restored page would show.
    $("ages")?.addEventListener("click",tileBadge);
    window.addEventListener("progressreset",tileBadge);
    tileBadge();
    const homeIcon=()=>scene.thumbnail($("villageOpen").querySelector("canvas"),chosen[0]);
    function refreshPictures(){
      homeIcon();
      if(!ui.open||cove)return;
      if(!$("vLoading").hidden)scene.thumbnail($("vLoading").querySelector("canvas"),chosen[0]);
      if(!quiz)$("vChoices").querySelectorAll("canvas").forEach((el,j)=>scene.thumbnail(el,tab*3+j));
    }
    scene.furniture.addEventListener("load",refreshPictures);
    scene.houses?.addEventListener("load",refreshPictures,{once:true});
    restore();
  }
  window.ZVillage={init};
})();
