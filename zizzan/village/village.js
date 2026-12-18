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
  function sum(){
    // 12-14: the shared math level (zizzan:level, set by Top Pups / Pizza Defenders or the parent) wins over the home age.
    const lv=parseInt(read("zizzan:level"),10);
    const age=lv>=1&&lv<=27?(lv<=4?6:lv<=10?7:lv<=14?8:lv<=19?9:lv<=22?10:lv<=25?11:12):Math.min(12,Math.max(6,parseInt(read("zizzan:age"),10)||6));
    const filter=(read("zizzan:ops")||"").split(",");
    const allowed=ops.filter(x=>filter.includes(x));
    const op=pick(allowed.length?allowed:ops.slice(0,age<7?1:age<8?2:age<9?3:4));
    const limit=age<6?5:age<7?10:age<8?20:age<10?50:age<12?100:250;
    const factor=age<8?3:age<10?6:age<12?10:12;
    let n=2+rand(limit-1),a=1+rand(n-1),b=n-a;
    if(op==="mul"||op==="div"){
      a=2+rand(factor-1);b=1+rand(factor);n=a*b;
    }
    const reverse=op==="sub"||op==="div";
    const answer=reverse?a:n;
    const q=(reverse?n:a)+" "+["+","−","×","÷"][ops.indexOf(op)]+" "+b;
    const step=age>8&&op==="mul"?b:1;
    const values=[answer,Math.max(0,answer-step),answer+step];
    if(rand(2)){
      if(answer>step&&rand(2))values[2]=answer-step-1;
      else values[1]=answer+step+1;
    }
    for(let i=2;i>0;i--){const j=rand(i+1);[values[i],values[j]]=[values[j],values[i]];}
    return {q,op,answer,values,age,a,b,first:true,done:false};
  }
  function init(refresh,play,dayKey){
    let total,chosen,gold,stars,tab,world,quiz,problem,generation=0,timer,rev=null;const fetchSeen=[];
    /* 12-14 Revenge Pizza (cycle 1 with Gemini): sums missed on an earlier day (zizzan:misses, written by zizzan-bridge.js
       and by Number Fetch) come back here, up to 3, once a day. Beat each one on the first try = it leaves the list and
       pays 5 bones; finishing the round = +1 pizza slice. A sum missed again stays for another day. */
    const MISSES="zizzan:misses",REV_DAY="zizzan:revenge";
    function daysAgo(d){const p=String(d).split("-").map(Number);if(p.length!==3)return 99;return Math.round((new Date().setHours(0,0,0,0)-new Date(p[0],p[1]-1,p[2]).getTime())/864e5);}
    function revQueue(){
      if(read(REV_DAY)===dayKey(new Date()))return [];
      const M=parse(MISSES);if(!Array.isArray(M))return [];
      const log=parse("zizzan:log"),day=dayKey(new Date());
      const played=Array.isArray(log)?log.filter(x=>x&&x.d===day&&x.g==="revenge").length:0;
      if(played>=3)return [];
      return M.filter(m=>m&&m.q&&isFinite(m.a)&&daysAgo(m.d)>=1&&daysAgo(m.d)<=7).slice(played-3);
    }
    function keepMiss(q,a,c){const M=parse(MISSES),L=(Array.isArray(M)?M:[]).filter(m=>m&&m.q!==q);L.push({d:dayKey(new Date()),q,a,c,g:"village"});write(MISSES,L.slice(-40));}
    function dropMiss(q){const M=parse(MISSES);if(Array.isArray(M))write(MISSES,M.filter(m=>m&&m.q!==q));}
    window.ZVillage.reviewCount=()=>tryReady()?0:revQueue().length;
    function revBalls(m){
      let v=(Array.isArray(m.c)?m.c.map(Number).filter(x=>isFinite(x)):[]).filter((x,i,a)=>a.indexOf(x)===i);
      if(!v.includes(m.a))v.unshift(m.a);
      for(const d of [1,-1,2,-2,10])if(v.length<3&&m.a+d>=0&&!v.includes(m.a+d))v.push(m.a+d);
      v=[m.a,...v.filter(x=>x!==m.a).slice(0,2)];
      for(let i=v.length-1;i>0;i--){const j=rand(i+1);[v[i],v[j]]=[v[j],v[i]];}
      return v;
    }
    /* 12-14 Pup Tryout (cycle 2 with Gemini): no shared level yet (zizzan:level) = 6 quick sums from the real curriculum
       (pups/vendor/curriculum.js + quiz-en.js) that start at the home age and jump +2 when right / -2 when wrong on the first
       try. The highest step answered right first try becomes the level every game starts from. +10 bones, +1 slice. */
    let tryo=null;
    const TRY_N=6,TRY_START={5:1,6:3,7:5,8:9,9:11,10:17};   // 12-19 대표님 "10살 난이도 올려": 10+ starts at 3rd-grade (2-digit) x 1-digit, was 2nd-grade times tables (13)
    // 12-16 top step by home age: up to 9 -> 19, 10 -> 22, 11 -> 25, 12 -> 27 (steps 20-27 = grades 4-6, Curriculum.UPPER)
    // 12-17b: the youngest had no real top (a 6-year-old who aced the tryout got step 13 and the games then went on to
    // three-digit sums). Tryout top: 6 -> 8, 7 -> 12, 8 -> 16, 9 -> 19 (a year or so ahead at most); a parent can still set any step.
    const lvTop=()=>{const a=parseInt(read("zizzan:age"),10)||0;return a>=12?27:a===11?25:a===10?22:a===9?19:a===8?16:a===7?12:a===6?8:19;};
    function tryReady(){const v=parseInt(read("zizzan:level"),10);return !(v>=1&&v<=27)&&!!(window.Curriculum&&window.QuizEN);}
    function tryProblem(lv,seen){
      for(let k=0;k<8;k++){
        let p=null;try{p=window.Curriculum.makeProblem(lv,Math.random);}catch{}
        if(!p)continue;
        const ans=Number(p.answer),q=String(window.QuizEN.text(p)||"");
        if(!Number.isFinite(ans)||!q||/[\uac00-\ud7a3]/.test(q)||q.length>110||(seen&&seen.includes(q)&&k<7))continue;
        if(seen)seen.push(q);
        return {q,a:ans,c:Array.isArray(p.distractors)?p.distractors:[]};
      }
      return {q:(lv+2)+" + "+lv+" = ?",a:lv+lv+2,c:[]};
    }
    function startTryout(){
      const age=Math.min(10,Math.max(5,parseInt(read("zizzan:age"),10)||6));
      tryo={lv:TRY_START[age],i:0,best:0,fail:99,start:TRY_START[age],seen:[]};rev=null;mode(true);
    }
    function tryAnswer(b,n){
      const first=problem.first,lv=tryo.lv;
      const log=parse("zizzan:log"),rows=Array.isArray(log)?log:[];
      rows.push({d:dayKey(new Date()),g:"tryout",q:String(problem.q).slice(0,40),k:"other",ok:first?1:0,l:lv});
      if(write("zizzan:log",rows.slice(-800)))refresh();
      if(first)tryo.best=Math.max(tryo.best,lv);else tryo.fail=Math.min(tryo.fail,lv);
      tryo.lv=Math.min(lvTop(),Math.max(1,lv+(first?2:-2)));
      window.ZZRead?.hush();b.classList.add("correct");$("vSum").classList.remove("long");$("vSum").textContent=problem.answer+"!";
      note(first?pupName()+" wags! Next one is a bit harder.":"Got it! Next one is a bit easier.");
      world?.toss([334,560,719][problem.values.indexOf(n)],1000,n,gold);
      timer=setTimeout(()=>{
        if(!ui.open||!quiz||!tryo)return;
        if(++tryo.i<TRY_N){next();return;}
        // Gemini review: a lucky guess must not lock a high step. Level = best step right first try, but below the lowest miss.
        const level=Math.min(lvTop(),Math.max(1,tryo.best?Math.min(tryo.best,tryo.fail-1):tryo.fail-1));
        // 12-17: the tryout is placement, not growth. A pup is always adopted before the tryout (start 0), so its "2 new
        // math steps" to grow up were met at once (Steps 2/2 after 30 sums). Same rule as the games (zizzan-bridge.js seedPupStart).
        try{const ms=JSON.parse(localStorage.getItem("zizzan:mypup:v1"));let hit=false;
          if(ms&&ms.pups&&typeof ms.pups==="object")for(const k in ms.pups){const q=ms.pups[k];if(q&&typeof q==="object"&&q.start===0){q.start=level;hit=true;}}
          if(hit){localStorage.setItem("zizzan:mypup:v1",JSON.stringify(ms));window.ZGrowth?.refresh?.();}}catch{}
        try{localStorage.setItem("zizzan:level",String(level));localStorage.setItem("zizzan:levelBest",String(level));localStorage.setItem("zizzan:tryDay",dayKey(new Date()));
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
    function wishReady(){const t=dayKey(new Date());return !!(window.Curriculum&&window.QuizEN)&&read("zizzan:wishDay")!==t&&read("zizzan:tryDay")!==t&&!tryReady();}
    function weakOp(){
      const L=parse("zizzan:log"),by={};
      (Array.isArray(L)?L:[]).filter(r=>r&&OP_LV[r.k]&&daysAgo(r.d)<=7).forEach(r=>{(by[r.k]=by[r.k]||[]).push(r.ok?1:0);});
      // Gemini review: not the same weak kind two days running (yesterday's wish kind sits out)
      const prev=parse("zizzan:wishOp"),skip=prev&&daysAgo(prev.d)===1?prev.op:null;
      let best=null,bp=2;for(const k in by){const a=by[k];if(a.length<5||k===skip)continue;const p=a.reduce((s,x)=>s+x,0)/a.length;if(p<bp){bp=p;best=k;}}
      return bp<0.9?best:null;
    }
    function wishLevel(op){
      const lv=parseInt(read("zizzan:level"),10)||5;if(!op)return lv;
      const L=OP_LV[op],under=L.filter(x=>x<=lv);return under.length?under[under.length-1]:0;   // 0 = that kind is above this child's level
    }
    function startWish(){
      let op=weakOp(),lv=wishLevel(op);if(!lv){op=null;lv=wishLevel(null);}
      wish={pup:wishPup(),op,lv,base:parseInt(read("zizzan:level"),10)||lv,i:0,seen:[]};rev=null;tryo=null;mode(true);
      if(op)write("zizzan:wishOp",{d:dayKey(new Date()),op});
    }
    function wishAnswer(b,n){
      const first=problem.first;
      const log=parse("zizzan:log"),rows=Array.isArray(log)?log:[];
      rows.push({d:dayKey(new Date()),g:"wish",q:String(problem.q).slice(0,40),k:wish.op||"other",ok:first?1:0,l:wish.lv});
      if(write("zizzan:log",rows.slice(-800)))refresh();
      if(!first)keepMiss(problem.q,problem.answer,problem.values);
      window.ZZRead?.hush();b.classList.add("correct");$("vSum").classList.remove("long");$("vSum").textContent=problem.answer+"!";
      note(first?"Yes! "+(WISH_N-wish.i-1)+" more for "+PUPW[wish.pup]+".":"Got it! "+(WISH_N-wish.i-1)+" more.");
      world?.toss([334,560,719][problem.values.indexOf(n)],1000,n,gold);
      timer=setTimeout(()=>{
        if(!ui.open||!quiz||!wish)return;
        if(++wish.i<WISH_N){next();return;}
        const id=wish.pup;
        try{localStorage.setItem("zizzan:wishDay",dayKey(new Date()));}catch{}
        addBones(15);wish=null;mode(false);play(990);refresh();
        note("Wish granted! "+PUPW[id]+" loves you! +15 bones");
        world?.cheer?.(id,PUPW[id]+": You're the best!");
      },1600);
    }
    /* 12-14 cycle 5: the home Village tile shows today's special (tryout / burnt pizzas / a pup's wish), so a kid finds it
       without opening the village first. Same order as the village bar button. */
    function tileBadge(){
      const t=$("villageOpen");if(!t)return;
      let tag=t.querySelector(".vtag");
      const n=revQueue().length,txt=tryReady()?"⭐ Tryout":n?"🔥🍕×"+n:wishReady()?"💬 "+PUPW[wishPup()]:"";
      if(!txt){tag?.remove();t.setAttribute("aria-label","Village");return;}
      if(!tag){tag=document.createElement("i");tag.className="vtag";tag.setAttribute("aria-hidden","true");t.append(tag);}
      tag.textContent=txt;t.setAttribute("aria-label","Village: "+(tryReady()?"pup tryout":n?n+" burnt pizzas":PUPW[wishPup()]+" has a wish"));
    }
    function revButton(){tileBadge();const b=$("vRevenge");if(!b)return;
      if(tryReady()){b.hidden=!!quiz;b.textContent="⭐ Tryout";b.dataset.kind="try";b.setAttribute("aria-label","Pup tryout: 6 quick sums to find your math step");return;}
      const n=revQueue().length;
      // Burnt pizzas (3 quick sums) come before the wish (5 sums), so a short revenge is never stuck behind the wish
      if(!n&&wishReady()){b.hidden=!!quiz;b.textContent="💬 "+PUPW[wishPup()];b.dataset.kind="wish";b.setAttribute("aria-label",PUPW[wishPup()]+" has a wish: 5 sums");return;}
      b.hidden=!!quiz||!n;b.textContent="🔥🍕×"+n;b.dataset.kind="rev";b.setAttribute("aria-label","Burnt pizzas: "+n+" sums you missed before");}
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
      $("vLabel").setAttribute("aria-label",quiz||cove?stars+" of 3 stars":"My village");
      ui.classList.toggle("has-gold",gold);
    }
    function next(){
      ZAdventure.clear();
      if(wish){
        // sums 2 and 4 are easier ones from the child's own level, so a wish is never 5 hard sums in a row
        const m=tryProblem(wish.op&&(wish.i===1||wish.i===3)?Math.max(1,Math.min(wish.lv,wish.base)-1):wish.lv,wish.seen);
        problem={q:m.q,answer:m.a,values:revBalls(m),op:"other",a:0,b:0,age:99,first:true,done:false};
        $("vSum").textContent=/\?/.test(m.q)?m.q:m.q+" = ?";
        $("vSum").classList.toggle("long",m.q.length>18);window.ZZRead?.say(m.q);
        $("vHint").classList.remove("counting");$("vHint").textContent=PUPW[wish.pup]+"'s wish "+(wish.i+1)+" / "+WISH_N;
        $("vBalls").replaceChildren();
        for(const value of problem.values){const b=document.createElement("button");b.textContent=value;$("vBalls").append(b);}
        $("vLabel").textContent="💬 "+PUPW[wish.pup]+"'s wish";
        if(!wish.i)note(wish.op?"Some "+OP_NAME[wish.op]+" practice, just for "+PUPW[wish.pup]+"!":WISH_TEXT[wish.pup]);
        return;
      }
      if(tryo){
        const m=tryProblem(tryo.lv,tryo.seen);
        problem={q:m.q,answer:m.a,values:revBalls(m),op:"other",a:0,b:0,age:99,first:true,done:false};
        $("vSum").textContent=/\?/.test(m.q)?m.q:m.q+" = ?";
        $("vSum").classList.toggle("long",m.q.length>18);window.ZZRead?.say(m.q);
        $("vHint").classList.remove("counting");$("vHint").textContent="Pup tryout "+(tryo.i+1)+" / "+TRY_N;
        $("vBalls").replaceChildren();
        for(const value of problem.values){const b=document.createElement("button");b.textContent=value;$("vBalls").append(b);}
        $("vLabel").textContent="⭐ Pup tryout!";
        note(tryo.i?"Keep going! Pick the right ball.":"Join the pack! 6 quick sums so the games fit you.");
        return;
      }
      if(rev){
        const m=rev.list[rev.i];
        problem={q:m.q,answer:m.a,values:revBalls(m),op:"other",a:0,b:0,age:99,first:true,done:false};
        $("vSum").textContent=/\?/.test(m.q)?m.q:m.q+" = ?";
        $("vSum").classList.toggle("long",m.q.length>18);window.ZZRead?.say(m.q);
        $("vHint").classList.remove("counting");$("vHint").textContent="Burnt pizza "+(rev.i+1)+" / "+rev.list.length;
        $("vBalls").replaceChildren();
        for(const value of problem.values){const b=document.createElement("button");b.textContent=value;$("vBalls").append(b);}
        $("vLabel").textContent="🔥 Burnt pizza!";
        note(rev.i?"Another burnt pizza! Fix it on the first try!":"Burnt pizzas! Sums that beat you before. Fix them!");
        return;
      }
      $("vSum").classList.remove("long");
      // 12-17 Number Fetch asked sums by a coarse age band: a 12-year-old on step 12 got "3 − 2" and "4 + 4", and the pup
      // grows on these, so the easiest way to grow it taught the least. With a math step set, the sums come from that
      // step of the real curriculum (3 in 10 from the step below), as the tryout and the wish already do. A parent's
      // "only these operations" choice keeps the old sums, which follow it exactly.
      const lvq=parseInt(read("zizzan:level"),10);
      if(lvq>=1&&lvq<=27&&window.Curriculum&&window.QuizEN&&!(read("zizzan:ops")||"")){
        const m=tryProblem(Math.max(1,lvq-(Math.random()<.3?1:0)),fetchSeen);if(fetchSeen.length>12)fetchSeen.splice(0,fetchSeen.length-12);
        const show=/\?/.test(m.q)?m.q:m.q+" = ?";
        problem={q:/ = \?$/.test(show)&&!/[A-Za-z]/.test(show)?show.slice(0,-4):m.q,show,answer:m.a,values:revBalls(m),
          op:/×/.test(m.q)?"mul":/÷/.test(m.q)?"div":/−/.test(m.q)?"sub":/\+/.test(m.q)?"add":"other",a:0,b:0,age:99,first:true,done:false,cur:1};
        $("vSum").textContent=show;$("vSum").classList.toggle("long",show.length>18);window.ZZRead?.say(m.q);
      }else{
      const old=problem?.q;
      for(let i=0;i<10;i++){problem=sum();if(old!==problem.q)break;}
      $("vSum").textContent=problem.q+" = ?";
      }
      const hint=$("vHint");
      const {a,b,op,age}=problem;
      const countable=age<=7 && a+b<=10 && (op==="add"||op==="sub");
      hint.classList.toggle("counting",countable);
      hint.textContent=countable?"":"Find the right ball!";
      if(countable){
        for(let i=0;i<a+b;i++){
          const dot=document.createElement("i");
          if(i>=a)dot.className=op==="add"?"plus":"minus";
          hint.append(dot);
        }
      }
      $("vBalls").replaceChildren();
      for(const value of problem.values){
        const b=document.createElement("button");
        b.textContent=value;$("vBalls").append(b);
      }
      mark();
      note(gold?"Pick a ball for "+pupName()+"!":"Get 3 stars to win a golden ball!");
    }
    function answer(e){
      const b=e.target.closest("button");
      if(!b||!quiz||problem.done||b.disabled)return;
      const n=Number(b.textContent);
      // Record the first tap before the child can leave or the animation can be interrupted.
      if(rev&&problem.first)recordReview(n===problem.answer);
      if(n!==problem.answer){
        b.disabled=true;problem.first=false;
        ZAdventure.coach(problem,M?.current?.());
        note(n+" is too "+(n<problem.answer?"small. Try a bigger":"big. Try a smaller")+" number.");
        world?.think?.();
        play(335);return;
      }
      problem.done=true;
      ZAdventure.clear();
      window.ZBook?.answer(!!problem.first);window.ZMyPup?.solved(problem.first);window.ZGrowth?.answer(M.current(),"village",{q:problem.q,k:problem.op,ok:problem.first,lv:problem.lv});myBar();world?.refresh?.();   // 12-15 a village sum grows my pup too (12-16: only when right on the first try; the lounge redraws it at once)
      if(wish)return wishAnswer(b,n);
      if(tryo)return tryAnswer(b,n);
      if(rev)return revAnswer(b,n);
      if(!problem.first)keepMiss(problem.cur?problem.show:problem.q+" = ?",problem.answer,problem.values);
      const log=parse("zizzan:log"),rows=Array.isArray(log)?log:[];
      rows.push({d:dayKey(new Date()),g:"village",q:problem.q,k:problem.op,ok:problem.first?1:0});
      const logged=write("zizzan:log",rows.slice(-800));
      if(logged)refresh();
      b.classList.add("correct");
      $("vSum").textContent=!problem.cur?problem.q+" = "+n:/[A-Za-z]/.test(problem.show)?n+"!":problem.show.replace("?",n);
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
    function recordReview(ok){
      const log=parse("zizzan:log"),rows=Array.isArray(log)?log:[],d=dayKey(new Date());
      const q=ZAdventure.sumKey(problem.q)||String(problem.q).slice(0,40);
      const sign=/^\d+\s*([+−×÷])\s*\d+$/.exec(q);
      const k=sign?({"+":"add","−":"sub","×":"mul","÷":"div"})[sign[1]]:"other";
      rows.push({d,g:"revenge",q,k,ok:ok?1:0});
      if(!ok){
        const queue=parse(MISSES);
        if(Array.isArray(queue))write(MISSES,queue.map(m=>m&&m.q===problem.q?{...m,d}:m));
      }
      if(write("zizzan:log",rows.slice(-800)))refresh();
    }
    function revAnswer(b,n){
      if(problem.first){dropMiss(problem.q);rev.won++;addBones(5);refresh();}
      b.classList.add("correct");
      $("vSum").classList.remove("long");
      $("vSum").textContent=problem.first?"✨🍕 "+problem.answer+"!":String(problem.answer)+"!";
      $("vLabel").textContent=problem.first?"✨ Golden pizza!":"🔥 Burnt pizza!";
      note(problem.first?"Fixed! A golden pizza! +5 bones":"Got it! This one comes back another day.");
      play(problem.first?990:520);
      world?.toss([334,560,719][problem.values.indexOf(n)],1000,n,gold);
      const won=rev.won,all=rev.list.length;let slice=false;
      if(rev.i+1===all){
        try{
          localStorage.setItem(REV_DAY,dayKey(new Date()));
          const s=parseInt(localStorage.getItem("zizzan:slices"),10)||0;if(s<6){localStorage.setItem("zizzan:slices",String(s+1));slice=true;}else addBones(5);
        }catch{}
      }
      timer=setTimeout(()=>{
        if(!ui.open||!quiz||!rev)return;
        if(++rev.i<rev.list.length){next();return;}
        rev=null;mode(false);play(870);refresh();
        note((won===all?"All fixed! ":"Nice try! ")+(slice?"+1 pizza slice":"Oven full: +5 bones")+(won<all?" · The rest come back tomorrow.":""));
      },1700);
    }
    function startRevenge(){const list=revQueue();if(!list.length)return;rev={list,i:0,won:0};mode(true);}
    function mode(on){
      ZAdventure.clear();
      tkEnd();const was=quiz;clearTimeout(timer);quiz=on;if(on)$("vMode").classList.remove("nudge");if(!on){rev=null;tryo=null;wish=null;window.ZZRead?.hush();}
      world?.settle?.();
      ui.classList.toggle("solving",on);
      $("vMode").textContent=on?(cove?"Free play":"Decorate"):"Number Fetch";
      revButton();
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
          if(matchMedia("(max-height:710px), (max-width:380px)").matches) $("vHint").textContent=window.ZKo?.(msg)??msg;
          else world?.ask?.(g.id,msg);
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
      tkEnd();generation++;clearTimeout(timer);world?.stop();world=null;
    }
    async function open(wantCove=true){
      stop();restore();tab=0;
      cove=wantCove&&!!stage();
      ui.classList.toggle("cove",cove);
      $("vTitle").textContent=cove?stage().title:"Pup Village";
      $("vScene").hidden=cove;$("cScene").hidden=!cove;
      if(!ui.open)ui.showModal();
      const token=generation;
      mode(false);
      if(cove){
        $("cScene").setAttribute("aria-busy","true");
        try{
          const Stage=stage().mod(),art=await Stage.load();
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
      const adopted=M?.has();
      play(670);
      const ready=open(),session=generation;
      await ready;
      if(adopted&&session===generation&&ui.open&&world&&!quiz&&$("myPup").hidden){
        if(e.detail==="review"&&ZVillage.reviewCount())startRevenge();
        else mode(true);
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
    window.addEventListener("pageshow",sync);
    tileBadge();
    scene.furniture.addEventListener("load",()=>scene.thumbnail($("villageOpen").querySelector("canvas"),chosen[0]),{once:true});
    restore();
  }
  window.ZVillage={init};
})();
