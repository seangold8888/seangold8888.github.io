(() => {
  "use strict";
  const $=id=>document.getElementById(id);
  const ui=$("village"), scene=window.VillageScene, pack=window.ZPack;
  const titles=["Beach hut","Pizza shop","Castle","Slide","Tree house","Carousel","Daisies","Fountain","Star tree"];
  const needs=[0,3,15,0,6,20,0,10,30];
  const key="zizzan:village:1";
  // Painted stages, one per pup that has one (12-14: Dough's Yard joins Olive's Cove).
  const STAGES={0:{name:"Olive",title:"Pizza Lounge",hint:"Tap a pup · drag a treat · toss the ball!",mod:()=>window.PupLounge},1:{name:"Dough",title:"Pizza Lounge",hint:"Tap a pup · drag a treat · toss the ball!",mod:()=>window.PupLounge},
    2:{name:"Roni",title:"Pizza Lounge",hint:"Tap a pup · drag a treat · toss the ball!",mod:()=>window.PupLounge},3:{name:"Cheddar",title:"Pizza Lounge",hint:"Tap a pup · drag a treat · toss the ball!",mod:()=>window.PupLounge}};
  const stage=()=>{const st=STAGES[pack.active()];return st&&st.mod()?st:null;};
  const ops=["add","sub","mul","div"];
  const rand=n=>Math.floor(Math.random()*n);
  const pick=a=>a[rand(a.length)];
  const read=k=>{try{return localStorage.getItem(k);}catch{return null;}};
  function parse(k){try{return JSON.parse(read(k));}catch{return null;}}
  function write(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true;}catch{return false;}}
  const selectedOps=()=>(read("zizzan:ops")||"").split(",").filter(k=>ops.includes(k));
  function sum(target,starter){
    // 12-14: the shared math level (zizzan:level, set by Top Pups / Pizza Defenders or the parent) wins over the home age.
    const lv=starter||parseInt(read("zizzan:level"),10);
    const age=lv>=1&&lv<=27?(lv<=4?6:lv<=10?7:lv<=14?8:lv<=19?9:lv<=22?10:lv<=25?11:12):Math.min(12,Math.max(6,parseInt(read("zizzan:age"),10)||6));
    const allowed=selectedOps();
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
    const sameDay=(v,day)=>typeof v==="string"&&typeof day==="string"&&v.replace(/-0(?=\d)/g,"-")===day.replace(/-0(?=\d)/g,"-");
    function revQueue(M,log){
      const day=dayKey(new Date());
      if(M===undefined){
        if(sameDay(read(REV_DAY),day))return [];
        M=parse(MISSES);log=parse("zizzan:log");
      }
      if(!Array.isArray(M)||!M.length)return [];
      const reviews=Array.isArray(log)?log.filter(r=>r?.g==="revenge")
        .map(r=>({r,age:daysAgo(r.d)})).filter(({r,age})=>age===0||r.ok===1&&age>-7&&age<7):[];
      const played=reviews.filter(x=>x.age===0).length;
      if(played>=3)return [];
      const allowed=selectedOps();
      // Older quiz rows marked every fraction as division and mixed sums by just one sign.
      const op=(m,filter)=>/[×÷/]/.test(m.q)?operation(m.q,null,filter):m.k||operation(m.q);
      // Backups can contain duplicate prompts out of order. Today's miss supersedes earlier ones too.
      const latest=new Map();
      for(const m of M){
        if(!m||typeof m.q!=="string"||!m.q.trim()||m.q.length>110||!Number.isSafeInteger(m.a)||m.a<0)continue;
        const ago=daysAgo(m.d);
        if(ago<0||ago>7||latest.get(m.q)?.ago<ago)continue;
        latest.delete(m.q);
        latest.set(m.q,{m,ago});
      }
      return [...latest.values()].filter(({m,ago})=>ago>0&&(!allowed.length||allowed.includes(op(m,allowed)))&&
        !reviews.some(({r,age})=>{
          // Keep conflicting old answers intact. A receipt must follow the miss within
          // its seven-day window, even if the device clock has since moved backwards.
          if(age>=ago||ago-age>7)return false;
          const h=window.ZGrowth?.keyOf?.(m.q);
          const match=h!==undefined&&r.h!==undefined?h===r.h:
            [m.q,m.ko].some(q=>typeof q==="string"&&(age===0||q.length<=40)&&
              (r.q===q||r.q===(window.ZAdventure?.sumKey?.(q)||q.slice(0,40))));
          if(!match||age===0||h===undefined)return match;
          // After a clock reset the log's append order can prove a newer first miss.
          const receipt=log.indexOf(r);
          return !log.some((x,i)=>i>receipt&&x?.ok===0&&x.moved!==false&&x.h===h&&sameDay(x.d,m.d));
        })).slice(played-3).map(({m})=>({...m,k:op(m),source:m}));
    }
    function keepMiss(p){
      const q=p.en||p.show||p.q+" = ?";
      // Retry only this append. A missing queue is new, an unreadable one might hold 40 reviews.
      for(let i=0;i<2;i++)try{
        const raw=localStorage.getItem(MISSES),M=JSON.parse(raw??"[]");
        if(!Array.isArray(M)||M.some(m=>!m||typeof m.d!=="string"||typeof m.q!=="string"||
          !m.q.trim()||!Number.isSafeInteger(m.a)||m.a<0))break;
        const L=M.filter(m=>m.q!==q&&m.q!==p.ko);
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
    function revBalls(m){
      // Saved retries can predate type metadata, so recognize both displayed languages.
      const digit=["decAddSub","placeDigit","bigDigit"].includes(m.type)||/0\.[?□]|자리 숫자|which digit is|10000?이 [□?]개|how many 10000?s/i.test(m.q);
      const minimum=/\d\/[?□]/.test(m.q)?1:0;
      const limit=[0,5,9,9,10][m.freshLevel];
      const maximum=digit?9:m.a<=limit?limit:Infinity;
      const valid=x=>Number.isInteger(x)&&x>=minimum&&x<=maximum;
      let pool=Array.isArray(m.c)?m.c:[];
      const nums=(m.q.match(/\d+/g)||[]).map(Number);
      if(/짝수는|홀수는|Which number is (even|odd)/.test(m.q))pool=nums;
      else if(/^(숫자 카드|Number cards:)/.test(m.q)){
        const tens=Math.floor(m.a/10),ones=m.a%10,spare=nums.slice(0,3).find(n=>n!==tens&&n!==ones);
        pool=[10*tens+spare,10*ones+tens];
      }else if(/중 더 (큰|작은) 수|Which is (bigger|smaller):/.test(m.q)){
        const lo=Math.min(...nums),hi=Math.max(...nums);
        pool=[lo,hi,hi-lo>1?lo+1:m.a===hi?lo-1:hi+1];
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
      for(let i=v.length-1;i>0;i--){const j=rand(i+1);[v[i],v[j]]=[v[j],v[i]];}
      return v;
    }
    // The six first attempts also count when a child starts in Fetch or a game.
    let tryo=null;
    const TRY_N=6;
    function tryReady(){return !!(window.ZPlacement?.next()&&window.Curriculum&&window.QuizEN);}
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
          if(!/^\d\d[과와] \d\d 중 더 (큰|작은) 수는 \?$/.test(ko)||big!==ko.includes("큰")||a<51||b<51||a===b)return false;
          expected=big?Math.max(a,b):Math.min(a,b);visual={a:expected,b:0,op:"+"};break;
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
    function tryProblem(lv,seen,target,similar,kind){
      for(let k=0;k<(kind?24:8);k++){
        let p=null;try{p=window.Curriculum.makeProblem(lv,Math.random,kind||similar?.type);}catch{}
        if(!p||kind&&(p.level!==lv||p.type!==kind)||similar&&(p.type!==similar.type||p.level!==lv||typeof p.text!=="string"))continue;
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
      window.ZZRead?.hush();b.classList.add("correct");$("vSum").classList.remove("long");$("vSum").textContent=problem.answer+"!";
      note(level ? (document.documentElement.lang==="ko"?"잘했어요!":"Well done!") :
        first?pupName()+" wags! Next one is a bit harder.":"Got it! Next one is a bit easier.");
      world?.toss([334,560,719][problem.values.indexOf(n)],1000,n,gold);
      timer=setTimeout(()=>{
        if(!ui.open||!quiz||!tryo)return;
        if(!level){
          const step=window.ZPlacement.next();
          if(!step||step.n<=tryo.n){mode(false);return;}
          Object.assign(tryo,step);next();return;
        }
        if(tryo.retest){
          mode(false);play(990);refresh();
          note(document.documentElement.lang==="ko"?"다시 확인했어요! 수학 "+level+"단계":"Check complete! Math step "+level);
          return;
        }
        try{localStorage.setItem("zizzan:tryDay",dayKey(new Date()));
          const s=parseInt(localStorage.getItem("zizzan:slices"),10)||0;if(s<6)localStorage.setItem("zizzan:slices",String(s+1));}catch{}
        addBones(10);tryo=null;mode(false);play(990);refresh();
        note("You made the pack! Math step "+level+". +10 bones, +1 pizza slice");
      },1600);
    }
    /* 12-14 Pup's Daily Wish (cycle 3 with Gemini): once a day one pup (turns by day) asks for 5 sums of the kid's weakest
       kind this week (or the current level if there is not enough data). Done = +15 bones and that pup's big cheer. */
    let wish=null;
    const PUPW=["Olive","Dough","Roni","Cheddar"],WISH_N=5,
      WISH_TEXT=["Olive wants 5 yummy answers for a treat!","Dough needs 5 strong answers to guard the shop!","Roni is too fast! Catch 5 answers with me!","Cheddar got stuck! Help with 5 puzzles?"],
      OP_LV={add:[3,6,7,9,11,15],sub:[3,10,12,15],mul:[13,14,17],div:[16,18]},OP_NAME={add:"adding",sub:"taking away",mul:"times",div:"sharing"};
    function wishPup(){return Math.floor(new Date().setHours(12,0,0,0)/864e5)%4;}
    // 12-15 closed-test trim: no wish on the tryout day, so day one is just tryout + games + lounge (wishes start tomorrow)
    function wishReady(){const t=dayKey(new Date());return !!(window.Curriculum&&window.QuizEN)&&!sameDay(read("zizzan:wishDay"),t)&&!sameDay(read("zizzan:tryDay"),t)&&!tryReady();}
    function wishSkill(){
      const prev=parse("zizzan:wishOp"),skip=prev&&daysAgo(prev.d)===1?prev.op:null;
      const selected=selectedOps(),allowed=selected.length?selected:ops;
      const now=new Date(),keys=Array.from({length:7},(_,i)=>dayKey(new Date(now.getFullYear(),now.getMonth(),now.getDate()-6+i)));
      const week=ZAdventure.reportWeek(parse("zizzan:log"),keys);
      if(week.partial)return null;
      // Rotate only when another skill has enough evidence. A single selected
      // operation must not lose its fraction or decimal exercises overnight.
      const alternatives=allowed.filter(k=>k!==skip);
      const focus=keys=>ZAdventure.weeklyFocus(week,false,keys.join(",")).operation;
      const skill=(skip&&alternatives.length&&focus(alternatives))||focus(allowed);
      if(skill)return skill;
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
    function wishLevel(op){
      const lv=parseInt(read("zizzan:level"),10)||5;if(!op)return lv;
      const L=OP_LV[op],under=L.filter(x=>x<=lv);return under.length?under[under.length-1]:0;   // 0 = that kind is above this child's level
    }
    function starterType(lv,op){
      if(op!=="add"&&op!=="sub")return;
      if(lv===1||lv===2)return op==="add"?"join":"split";
      if(lv===3)return op;
      if(lv===4)return op==="add"?"make10":"from10";
    }
    function chooseWishSkill(){
      const base=wishLevel(null);
      let skill=wishSkill();
      if(skill?.step===24&&base<24&&base>=21)
        skill={...skill,step:21,format:"fraction"};
      if(skill?.key==="div"&&!skill.step&&base>=16)
        skill={key:"div",step:16};
      const kind=skill?.step<=base?starterType(skill.step,skill.key)||ZAdventure.practiceType(skill):null;
      let op=skill?.key||null,lv=kind?skill.step:wishLevel(op);
      if(!lv){op=null;lv=base;}
      Object.assign(wish,{op,lv,kind,base,filter:selectedOps().join(",")});
      if(op)write("zizzan:wishOp",{d:dayKey(new Date()),op});
    }
    function startWish(){
      wish={pup:wishPup(),i:0,seen:[]};
      chooseWishSkill();
      rev=null;tryo=null;mode(true);
    }
    function saveWish(day,round){
      // Only retry the payout. The five answers are already recorded.
      for(let attempt=0;attempt<2&&!round.partial;attempt++)try{
        const prev=readRound("zizzan:wishDay"),raw=readRound("tp_coin_app"),bones=Number(raw);
        if(!/^\d+$/.test(raw??"0")||!Number.isSafeInteger(bones+15))break;
        // A lock can be granted after midnight. Never replace a later or unreadable receipt.
        if(prev!==null&&!(utcDay(prev)<=utcDay(day)))break;
        const claimed=sameDay(prev,day);
        if(!claimed&&!commitRound([["zizzan:wishDay",prev,day],["tp_coin_app",raw,String(bones+15)]],round))continue;
        if($("bankN"))$("bankN").textContent=claimed?bones:bones+15;
        return claimed?"claimed":"paid";
      }catch{}
      return "unknown";
    }
    function wishAnswer(b,n){
      const first=problem.first;
      window.ZZRead?.hush();b.classList.add("correct");$("vSum").classList.remove("long");$("vSum").textContent=problem.answer+"!";
      note(first?"Yes! "+(WISH_N-wish.i-1)+" more for "+PUPW[wish.pup]+".":"Got it! "+(WISH_N-wish.i-1)+" more.");
      world?.toss([334,560,719][problem.values.indexOf(n)],1000,n,gold);
      if(wish.i+1<WISH_N){
        timer=setTimeout(()=>{if(ui.open&&quiz&&wish){wish.i++;next();}},1600);
        return;
      }
      // Save at the last answer, even if the child leaves during the celebration.
      const current=wish,round=problem,id=wish.pup,day=dayKey(new Date());
      const pay=()=>saveWish(day,round);
      function finish(result){
        if(!ui.open||!quiz||wish!==current)return;
        mode(false);play(990);refresh();
        const ko=document.documentElement.lang==="ko";
        if(result==="paid")note("Wish granted! "+PUPW[id]+" loves you! +15 bones");
        else if(result==="claimed")note(ko?"잘했어요! 오늘 소원 보상은 이미 받았어요.":"Great job! You already earned today's wish reward.");
        else note(ko?"다섯 문제를 풀었어요! 보상 저장을 확인할 수 없어요.":"All five done! We couldn't check if the reward was saved.");
        world?.cheer?.(id,PUPW[id]+": You're the best!");
      }
      try{
        if(window.navigator?.locks?.request){
          const saved=navigator.locks.request("zizzan:wishDay",async()=>{
            const result=pay();
            // Another renderer can acquire this lock before its storage events arrive.
            // Allow propagation within the toss animation. This is not an atomic store.
            if(result==="paid")await new Promise(resolve=>setTimeout(resolve,50));
            return result;
          }).catch(pay);
          timer=setTimeout(()=>saved.then(finish),1600);
          return;
        }
      }catch{}
      const result=pay();
      timer=setTimeout(()=>finish(result),1600);
    }
    /* 12-14 cycle 5: the home Village tile shows today's special (tryout / burnt pizzas / a pup's wish), so a kid finds it
       without opening the village first. Same order as the village bar button. */
    function tileBadge(){
      const t=$("villageOpen");if(!t)return;
      let tag=t.querySelector(".vtag");
      const n=revQueue().length,txt=tryReady()?"⭐ Level check":n?"🔥🍕×"+n:wishReady()?"💬 "+PUPW[wishPup()]:"";
      if(!txt){tag?.remove();t.setAttribute("aria-label","Village");return;}
      if(!tag){tag=document.createElement("i");tag.className="vtag";tag.setAttribute("aria-hidden","true");t.append(tag);}
      tag.textContent=txt;t.setAttribute("aria-label","Village: "+(tryReady()?"level check":n?n+" burnt pizzas":PUPW[wishPup()]+" has a wish"));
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
    function addBones(n){try{const b=(parseInt(localStorage.getItem("tp_coin_app"),10)||0)+n;localStorage.setItem("tp_coin_app",String(b));const el=$("bankN");if(el)el.textContent=b;}catch{}}   // 12-17 the home bones pill stayed at the old number until a reload
    let cove=false;
    function restore(){
      total=pack.names.reduce((s,_,i)=>s+pack.read(i).total,0);
      const state=parse(key);
      gold=state?.gold===true;
      stars=[1,2].includes(state?.stars)?state.stars:0;
      chosen=[0,1,2].map(i=>{
        const n=state?.chosen?.[i];
        return [1,2].includes(n)&&total>=needs[i*3+n]?n:0;
      });
      scene.thumbnail($("villageOpen").querySelector("canvas"),chosen[0]);
    }
    function save(){return write(key,{chosen,gold,stars});}
    /* 12-18 playtest: say the name the child gave the adopted pup (pack names are the default English names) */
    function pupName(){try{const p=window.ZMyPup?.progress?.();if(p&&p.name)return p.name;}catch{}return pack.read().name;}
    function note(s){$("vNote").textContent=s;}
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
    let usingKeys=false;
    ui.addEventListener("pointerdown",()=>{usingKeys=false;},{passive:true});
    ui.addEventListener("keydown",e=>{
      if(e.isComposing||e.ctrlKey||e.metaKey||e.altKey)return;
      usingKeys=true;
      if(e.repeat&&(e.key==="Enter"||e.key===" ")&&(balls.contains(e.target)||$("vSimilar")?.contains(e.target)))e.preventDefault();
      if(!balls.contains(e.target))return;
      if(e.key!=="ArrowLeft"&&e.key!=="ArrowRight")return;
      e.preventDefault();
      const choices=[...balls.querySelectorAll("button:enabled")];
      const i=choices.indexOf(e.target);
      choices[(i+choices.length+(e.key==="ArrowRight"?1:-1))%choices.length]?.focus();
    });
    const promptFor=q=>/\?|[.!]$/.test(q)?q:q+" = ?";
    function showBalls(){
      // Keep the original curriculum key for review. Only the wording shown changes.
      const prompt=window.ZMathHint.display(problem.show||promptFor(problem.q));
      const text=prompt.replace(/^(\d+)[은는] (\d+[과와]) \?$/,"$2 얼마를 모으면 $1일까요?");
      $("vSum").textContent=text;
      $("vSum").toggleAttribute("data-parts",text!==prompt);
      $("vSum").classList.toggle("long",text!==prompt||text.length>18);
      window.ZZRead?.say(problem.q);
      // The first number steps use a picture as part of the question.
      if(problem.cur && problem.lv<=10)ZAdventure.coach(problem,M?.current?.(),true);
      const active=document.activeElement;
      const move=usingKeys&&(active===$("vMode")||active===$("vRevenge")||active===document.body||balls.contains(active));
      balls.replaceChildren();
      balls.dataset.digits=String(Math.max(...problem.values.map(value=>String(value).length)));
      for(const value of problem.values){
        const button=document.createElement("button");
        button.type="button";
        button.textContent=value;
        balls.append(button);
      }
      if(move)balls.firstElementChild.focus({preventScroll:true});
    }
    function next(){
      ZAdventure.clear();
      if(wish){
        // Honour a parent change on the next question, without replacing an open card or restarting the reward.
        const allowed=selectedOps();
        if(wish.base!==wishLevel(null)||wish.filter!==allowed.join(","))chooseWishSkill();
        // sums 2 and 4 are easier ones from the child's own level, so a wish is never 5 hard sums in a row
        const easier=wish.op&&(wish.i===1||wish.i===3);
        const targeted=wish.kind&&(!allowed.length||allowed.includes(wish.op));
        // Practise equal pieces between two unlike-denominator questions.
        const same=easier&&targeted&&wish.lv===24;
        const lv=same?21:easier?Math.max(1,Math.min(wish.lv,wish.base)-1):wish.lv;
        const starter=targeted&&starterType(lv,wish.op);
        const kind=same?(wish.op==="add"?"fracAddSame":"fracSubSame"):starter||(!easier&&targeted?wish.kind:null);
        const target=(kind||!easier)?wish.op:null;
        const m=allowed.length&&!kind?null:tryProblem(lv,wish.seen,target,null,kind);
        problem=m?question(m):sum(wish.op,starter?lv:null);
        $("vHint").classList.remove("counting");$("vHint").textContent=PUPW[wish.pup]+"'s wish "+(wish.i+1)+" / "+WISH_N;
        showBalls();
        $("vLabel").textContent="💬 "+PUPW[wish.pup]+"'s wish";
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
        note(rev.i?"Another burnt pizza! Fix it on the first try!":"Burnt pizzas! Sums that beat you before. Fix them!");
        return;
      }
      // 12-17 Number Fetch asked sums by a coarse age band: a 12-year-old on step 12 got "3 − 2" and "4 + 4", and the pup
      // grows on these, so the easiest way to grow it taught the least. With a math step set, the sums come from that
      // step of the real curriculum (3 in 10 from the step below), as the tryout and the wish already do. A parent's
      // "only these operations" choice keeps the old sums, which follow it exactly.
      const step=window.ZPlacement?.next(),track=step?null:window.ZPlacement?.plan();
      const lvq=step?.lv||track?.lv||parseInt(read("zizzan:level"),10);
      if(lvq>=1&&lvq<=27&&window.Curriculum&&window.QuizEN&&!(read("zizzan:ops")||"")){
        const lv=lvq;
        const m=returnPractice(track)||tryProblem(lv,fetchSeen);if(fetchSeen.length>12)fetchSeen.splice(0,fetchSeen.length-12);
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
      mark();
      note(gold?"Pick a ball for "+pupName()+"!":"Get 3 stars to win a golden ball!");
    }
    function saveAnswer(row){
      // An unavailable history must not be replaced by a one-answer log.
      const key="zizzan:log";
      let raw,rows;
      try{raw=localStorage.getItem(key);}
      catch{try{raw=localStorage.getItem(key);}catch{return false;}}
      try{rows=JSON.parse(raw);}catch{}
      if(!Array.isArray(rows))rows=[];
      rows.push(row);
      return write(key,rows.slice(-800));
    }
    // Save the first attempt even if the child leaves before solving. Retries still finish the round.
    function recordFirst(ok){
      if(rev)return recordReview(ok);
      if(problem.similar)return recordExtra(ok);
      const step=tryo||problem.step;
      if(step)problem.placed=window.ZPlacement.answer(step,ok);
      if(problem.track){
        const up=window.ZPlacement.record(problem.track,ok);
        if(up&&write("zizzan:level",up)){
          write("zizzan:levelBest",Math.max(up,+read("zizzan:levelBest")||0));
          window.ZGrowth?.refresh?.();
          try{window.ZGrowth?.celebrateStep?.(problem.track.base,up);}catch(e){}
        }
      }
      if(!ok&&!tryo)problem.missUnconfirmed=!keepMiss(problem);
      problem.logged=saveAnswer({d:dayKey(new Date()),g:tryo?"tryout":wish?"wish":"village",q:problem.q.slice(0,40),
        h:window.ZGrowth?.keyOf?.(problem.en||problem.q),k:problem.op,ok:ok?1:0,l:problem.lv});
      if(problem.logged)refresh();
    }
    function answer(e){
      const b=e.target.closest("button");
      if(!b||!quiz||problem.done||b.disabled)return;
      const n=Number(b.textContent),ok=n===problem.answer;
      if(problem.similar&&problem.first&&!sameVisit(problem.similar)){mode(false);return;}
      const recorded=problem.first?recordFirst(ok):rev&&ok&&rev.i+1===rev.list.length?recordReview(true):true;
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
      if(ok){
        problem.done=true;
        window.ZZRead?.hush();
        if(!problem.similar){
          window.ZBook?.answer(problem.first);
          window.ZMyPup?.solved(problem.first);
        }
      }
      if(problem.first&&!problem.similar)window.ZGrowth?.answer(M?.current(),"village",{q:problem.q,en:problem.en,k:problem.op,ok,lv:problem.lv});
      if(!ok){
        b.disabled=true;problem.first=false;
        if(usingKeys)balls.querySelector("button:enabled")?.focus({preventScroll:true});
        ZAdventure.coach(problem,M?.current?.(),false,n);
        if(problem.missUnconfirmed){
          note(document.documentElement.lang==="ko"?"복습 목록에 안 보일 수 있어요.":"This may not appear in Review.");
          problem.missUnconfirmed=false;
        }else note(n+" is too "+(n<problem.answer?"small. Try a bigger":"big. Try a smaller")+" number.");
        world?.think?.();
        play(335);return;
      }
      ZAdventure.clear();
      myBar();world?.refresh?.();
      if(wish)return wishAnswer(b,n);
      if(tryo)return tryAnswer(b,n);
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
      let slice=false;
      if(won)try{const day=dayKey(new Date());if(localStorage.getItem("zizzan:fetchSlice")!==day){const s=parseInt(localStorage.getItem("zizzan:slices"),10)||0;
        if(s<6){localStorage.setItem("zizzan:slices",String(s+1));slice=true;localStorage.setItem("zizzan:fetchSlice",day);}}}catch{}   // full (6): try again later today
      const saved=save();
      note(!saved||!logged?"Great fetch! Saving is off.":reward?"You won the golden ball!":won?"Three stars! Great fetch!":"Yes! "+pupName()+" got it!");
      world?.toss([334,560,719][problem.values.indexOf(n)],1000,n,gold);
      timer=setTimeout(()=>{
        if(!ui.open||!quiz)return;
        if(won){
          mode(false);
          note(!saved||!logged?"Great fetch! Saving is off.":reward?(slice?"Golden ball + 1 pizza slice! Tap the floor.":"Golden ball unlocked! Tap the floor."):slice?"Three stars! +1 pizza slice for the oven.":"Three stars! Tap the floor to play.");
        }else next();
      },won?2400:1700);
    }
    // Keep the answer, open misses and payout together. The receipt precedes the reward:
    // if restoration itself fails, never erase that receipt and offer a second payout.
    function commitRound(changes,round=problem){
      let done=0;
      try{
        for(const [k,old,value] of changes){
          if(localStorage.getItem(k)!==old)throw Error("changed");
          done++;localStorage.setItem(k,value);
          if(localStorage.getItem(k)!==value)throw Error("not saved");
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
        const m=rev.list[rev.i].source;
        const current=first?revQueue(queue,rows).find(x=>x.q===m.q)?.source:
          queue.slice().reverse().find(x=>x?.q===m.q&&sameDay(x.d,d));
        if(!current||JSON.stringify(current)!==JSON.stringify(first?m:{...m,d}))return false;
        const played=rows.filter(r=>r?.g==="revenge"&&sameDay(r.d,d));
        const previous=played.find(r=>h!==undefined&&r.h!==undefined?r.h===h:r.q===q);
        if(first){
          if(previous||played.length>=3)return false;
          rows.push({d,g:"revenge",q,h,k:problem.op,ok:ok?1:0});
          if(ok){
            // Only clear due copies of this exact question and answer.
            for(let i=queue.length-1;i>=0;i--){
              const x=queue[i];if(x?.q!==m.q||x.a!==m.a)continue;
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
    function extraQuestion(m,receipt){
      if(!receipt||!window.Curriculum||!read("zizzan:curriculum"))return;
      const track=window.ZPlacement?.plan(),prior=parse("zizzan:practice:v1"),ago=daysAgo(m.d);
      if(!track||track.slot!=="at"||track.base!==m.l||track.lv!==m.l||prior?.base!==m.l||
        !Number.isInteger(prior.day)||prior.day>track.state.day||prior.day<track.state.day-ago||
        typeof prior.recent!=="string"||!/^[01]{1,10}$/.test(prior.recent)||!prior.recent.includes("0"))return;
      const day=new Date();day.setDate(day.getDate()-ago);
      if(ago<1||ago>7||!sameDay(m.d,dayKey(day)))return;
      const s={day:receipt.find(([k])=>k===REV_DAY)?.[1],lang:document.documentElement.lang,watch:[...receipt,
        ["zizzan:practice:v1",track.stamp],["zizzan:curriculum",track.c],["zizzan:age",String(track.age)],
        ["zizzan:level",String(track.lv)],["zizzan:ops",null],["zizzan:placement:v1",null]]};
      if(!sameVisit(s))return;
      const log=JSON.parse(receipt[0][1]),misses=JSON.parse(receipt[1][1]);
      if(misses.length>=40||misses.some(x=>!x||typeof x.q!=="string"||x.q===m.q))return;
      const task=originalTask(m,log.slice(0,-1));if(!task)return;
      const avoid=new Set([...log.map(r=>r?.h),...misses.map(x=>window.ZGrowth.keyOf(x.q))]);
      const fresh=tryProblem(m.l,null,null,{...task,avoid});
      if(fresh)return {...question(fresh),cur:1,show:fresh.q,similar:s};
    }
    function recordExtra(ok){
      const p=problem,s=p.similar,[[key,log],[queue,raw]]=s.watch;
      const rows=JSON.parse(log),d=s.day,h=window.ZGrowth.keyOf(p.en);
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
      $("vSum").textContent=ko?"비슷한 문제, 하나 더 풀까요?":"Try one similar question?";
      $("vSum").classList.add("long");$("vHint").textContent=ko?"숫자를 바꿔 봐요!":"New numbers!";
      balls.hidden=true;box.append(start,done);$("vQuiz").append(box);
      if(usingKeys)start.focus({preventScroll:true});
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
      world?.toss([334,560,719][problem.values.indexOf(n)],1000,n,gold);
      timer=setTimeout(()=>{if(ui.open&&quiz&&problem.similar)mode(false);},1700);
    }
    function revAnswer(b,n){
      if(problem.first)rev.won++;
      b.classList.add("correct");
      $("vSum").classList.remove("long");
      $("vSum").textContent=problem.first?"✨🍕 "+problem.answer+"!":String(problem.answer)+"!";
      $("vLabel").textContent=problem.first?"✨ Golden pizza!":"🔥 Burnt pizza!";
      note(problem.first?"Fixed! A golden pizza! +5 bones":"Got it! This one comes back another day.");
      play(problem.first?990:520);
      world?.toss([334,560,719][problem.values.indexOf(n)],1000,n,gold);
      const won=rev.won,all=rev.list.length,slice=problem.slice;
      timer=setTimeout(()=>{
        if(!ui.open||!quiz||!rev)return;
        if(++rev.i<rev.list.length){next();return;}
        let fresh;
        try{fresh=extraQuestion(rev.list[all-1].source,problem.receipt);}catch{}
        delete problem.receipt;rev=null;
        if(fresh)offerExtra(fresh);else mode(false);
        play(870);refresh();
        note((won===all?"All fixed! ":"Nice try! ")+(slice?"+1 pizza slice":"Oven full: +5 bones")+(won<all?" · The rest come back tomorrow.":""));
      },1700);
    }
    function startRevenge(){const list=revQueue();if(!list.length)return;rev={list,i:0,won:0};mode(true);}
    function mode(on){
      if(!on)clearExtra();
      ZAdventure.clear();
      tkEnd();const was=quiz;clearTimeout(timer);quiz=on;if(on)$("vMode").classList.remove("nudge");if(!on){rev=null;tryo=null;wish=null;window.ZZRead?.hush();}
      world?.settle?.();
      ui.classList.toggle("solving",on);
      $("cScene").inert=on;
      $("myBar").inert=on;
      $("vTitle").textContent=tryo?(document.documentElement.lang==="ko"?"단계 찾기":"Level check"):
        on?"Number Fetch":cove?stage().title:"Pup Village";
      $("vMode").textContent=on?(cove?"Free play":"Decorate"):"Number Fetch";
      revButton();
      if(!on&&usingKeys&&balls.contains(document.activeElement))$("vMode").focus({preventScroll:true});
      $("vDecor").hidden=on||cove;$("vQuiz").hidden=!on;
      $("cPet").hidden=$("cThrow").hidden=on||!cove;
      $("cTown").hidden=!cove||on;
      $("cReturn").hidden=cove||on||!stage();
      if(stage())$("cReturn").textContent="Visit "+stage().title+" ›";
      myBar();trickRow();if(was&&!on&&cove&&$("myPup").hidden)M?.grow(play);   // a sum round just ended: celebrate a new stage
      $("vHint").classList.remove("counting");
      $("vHint").textContent=on?"Find the right ball!":$("vScene").dataset.renderer==="2d"?"Tap a pup or toss a ball!":"Drag to look · Tap to play";
      mark();
      if(on)next();
      else if(cove){
        $("vHint").textContent=stage().hint||"Tap "+stage().name+" or toss the ball!";
        note(gold?"Your golden ball is ready!":stars?(3-stars)+" more "+(stars===2?"star":"stars")+" for a golden ball!":"Earn a golden ball with 3 stars!");
      }else showTab(tab);
    }
    function tap(i,x,y){
      if(quiz)return;
      if(i===-1)world.toss(x,y,null,gold);
      else{showTab(i);play(610);}
    }
    /* 12-15 My Pup (mypup.js): first visit = pizza box birth; then birthday, growth party, and one ask a day
       (a pup's wish, else my pup is hungry). Three rubs in a row = the pup asks for sums. */
    const M=window.ZMyPup;let rubs=0;
    function myBar(){M?.bar($("myBar"));if($("storyOpen"))$("storyOpen").hidden=!M?.has();}
    window.addEventListener("pupgrowth",()=>{if(ui.open)myBar();});
    function myStart(token){
      myBar();
      const ask=()=>setTimeout(()=>{if(token!==generation||quiz)return;
        if(ZVillage.reviewCount()){
          $("vHint").textContent=document.documentElement.lang==="ko"?"피자를 눌러 다시 풀어 봐요!":"Tap the pizza to try again!";
          return;
        }
        if(wishReady())world?.ask?.(wishPup(),WISH_TEXT[wishPup()]);
        else if(M?.hungryToday()){const g=M.progress();const msg=g.name+": Hungry! Play Number Fetch!";
          world?.ask?.(g.id,msg);
          $("vMode").classList.add("nudge");}},1200);
      if(!M)return ask();
      const age=M.birthday();
      if(!M.has())return M.birth(play,ok=>ok===false?ui.close():open(),undefined,true);   // 12-18 playtest: first visit could not leave without adopting; "Not now" goes home
      if(age)return M.party(age,()=>M.grow(play,ask));
      M.grow(play,ask);
    }
    $("cScene").addEventListener("zz-pet",e=>{if(quiz||++rubs<3)return;rubs=-6;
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
      if(trick.fails>=trick.hintAt)$("tkBtns").querySelector('[data-m="'+trick.seq[trick.step]+'"]')?.classList.add("hint");
    }
    function tkPress(e){
      const b=e.target.closest("button");if(!b||b.disabled||!trick||trick.phase!=="input")return;
      const m=b.dataset.m;tkGen++;trick.phase="busy";tkLock(true,m);   // locked until the pup has moved: fast double taps do nothing
      if(m!==trick.seq[trick.step]){trick.fails++;play(335);world?.think?.();
        tkMsg(trick.fails>=trick.hintAt?"Almost! Watch again. The glowing button will help.":"Oops! Watch "+trick.name+" one more time.");tkWait(1500,tkDemo);return;}
      world?.trick?.(m);play(700+trick.step*70);
      if(++trick.step<trick.seq.length){tkWait(1100,tkTurn);return;}
      const i=trick.i,name=trick.name;
      if(!M.learn(trick.seq)){tkMsg("Could not save the trick. Try again later.");return;}
      const n=tkList().length;tkMsg(name+" learned the "+TKN[i]+" trick! "+n+"/3");
      tkWait(1300,()=>{world?.cheer?.(M.current(),"Great teaching! "+name+" knows "+TKN[i]+"!");play(990);});
      tkWait(4300,()=>{tkEnd();note(n<3?"Next goal: teach "+name+" the "+TKN[n]+" trick!":name+" knows all 3 tricks! Tap a star to see one.");});
    }
    function tkStart(i){
      const g=M?.progress();if(!g||quiz||trick||!world?.trick||!$("myPup").hidden)return;
      const seq=tkSeq(i);trick={i,seq,step:0,fails:0,name:g.name,phase:"demo",hintAt:tkAge()<=8?1:2};
      ui.classList.add("tricking");$("vTrick").hidden=false;world.train(true);world.settle();play(710);tkDemo();
    }
    function tkEnd(){
      tkGen++;tkBusy=0;if(!trick)return;trick=null;
      ui.classList.remove("tricking");$("vTrick").hidden=true;world?.train?.(false);world?.settle?.();trickRow();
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
      clearExtra();
      tkEnd();generation++;clearTimeout(timer);world?.stop();world=null;
      usingKeys=false;
      window.ZZRead?.hush();
      ZAdventure.clear();
    }
    async function open(wantCove=true){
      stop();restore();tab=0;
      cove=wantCove&&!!stage();
      ui.classList.toggle("cove",cove);
      $("vScene").hidden=cove;$("cScene").hidden=!cove;
      if(!ui.open)ui.showModal();
      const token=generation;
      mode(false);
      if(cove){
        $("cScene").setAttribute("aria-busy","true");
        try{
          const Stage=stage().mod(),art=await Stage.load({solo:true});
          if(token!==generation||!ui.open)return;
          world=Stage.start($("cScene"),art,play,()=>gold,()=>!quiz&&!trick);
          myStart(token);trickRow();
          $("cScene").setAttribute("aria-busy","false");
        }catch{
          if(token===generation&&ui.open)return open(false);
        }
        return;
      }
      try{await scene.ready();}
      catch{if(token===generation)note("Pictures unavailable. Close and try again.");return;}
      if(token!==generation||!ui.open)return;
      if(!quiz)showTab(tab);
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
      world=PupWorld.start(canvas,pack.active(),chosen,tap,play,fallback);
    }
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
    $("villageOpen").addEventListener("click",()=>{play(670);open();});
    $("cTown").addEventListener("click",()=>{play(660);open(false);$("vClose").focus();});
    $("cReturn").addEventListener("click",()=>{play(756);open(true);$("vClose").focus();});
    $("cPet").addEventListener("click",()=>world?.pet?.());
    $("cThrow").addEventListener("click",()=>world?.throwToy?.());
    $("vClose").addEventListener("click",()=>ui.close());
    ui.addEventListener("close",()=>{if(!ui.open)stop();});
    $("vMode").addEventListener("click",()=>{play(710);mode(!quiz);});
    $("vRevenge")?.addEventListener("click",e=>{play(760);const k=e.currentTarget.dataset.kind;if(k==="try")startTryout();else if(k==="wish")startWish();else startRevenge();});
    $("vChoices").addEventListener("click",choose);
    $("vBalls").addEventListener("click",answer);
    [...$("vTabs").children].forEach((b,i)=>b.addEventListener("click",()=>tap(i)));
    $("resetBtn").addEventListener("click",()=>queueMicrotask(restore));
    function sync(){if(ui.open)open(cove);else{restore();tileBadge();}}
    window.addEventListener("storage",e=>{
      if(!e.key||e.key===key||e.key.startsWith("zizzan:pack:")||e.key==="zizzan:age"||e.key==="zizzan:ops")sync();
    });
    window.addEventListener("pagehide",stop);
    // 12-15 owner: the village is the main screen. Once an age is picked, the app opens straight into it; the Games button
    // (old close) shows the game list. Skipped for a deep link (#parent etc.) and for the automated shell QA, which drives the list.
    if(!location.hash&&!navigator.webdriver)setTimeout(()=>{if(!document.body.classList.contains("noage")&&!document.querySelector("dialog[open]"))open();},0);
    // The first pageshow can arrive after a child has already started a quiz.
    // A cached page still needs its scene restarted after pagehide stopped it.
    window.addEventListener("pageshow",e=>{if(e.persisted||!ui.open)sync();});
    tileBadge();
    const homeIcon=()=>scene.thumbnail($("villageOpen").querySelector("canvas"),chosen[0]);
    scene.furniture.addEventListener("load",homeIcon,{once:true});
    scene.houses?.addEventListener("load",homeIcon,{once:true});
    restore();
  }
  window.ZVillage={init};
})();
