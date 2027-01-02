/* Small, local visual prompts. No continuous animation or canvas loop. */
(() => {
  "use strict";
  function clear() {
    const hint=document.getElementById("fetchHelp");
    if(!hint)return;
    document.querySelectorAll('#vBalls [aria-describedby="fetchHelp"]').forEach(b=>b.removeAttribute("aria-describedby"));
    hint.remove();
  }
  function coach(problem, id, preview=false, pick) {
    const hint=window.ZMathHint(problem,pick);
    if (!hint || (preview && !hint.frame)) return;
    clear();
    const box=document.createElement("div");
    box.id="fetchHelp";
    box.setAttribute("role","status");
    box.setAttribute("data-noko","");
    if(!document.getElementById("village")?.classList.contains("cove")){
      const picture=document.createElement("img");
      const dog=["olive","dough","roni","cheddar"][id]||"olive";
      picture.src="village/mypup/"+dog+"_baby.webp";
      picture.alt="";
      box.append(picture);
    }
    const body=document.createElement("div");
    // The child does the moving. A picture with nothing to move is shown as before.
    const ready=held=>{if(held)document.querySelector("#vBalls button:enabled")?.focus({preventScroll:true});};
    if(preview||!window.ZMathHint.hands?.(body,hint,ready))window.ZMathHint.show(body,hint);
    box.append(body);
    document.getElementById("vHint").before(box);
    return true;
  }
  function ruler(x,y) {
    return '<span class="ah-track"><i style="width:'+100*x/Math.max(x,y)+'%"></i><em hidden style="left:'+50*(x+y)/Math.max(x,y)+'%"></em></span>';
  }
  function markMean(question) {
    if (!/mean \(average\)/i.test(question.q)) return;
    document.querySelectorAll("#dogBook .ah-track em").forEach(el=>el.hidden=false);
  }
  // A formula can appear with or without "= ?". Keep interior blanks and ratio signs.
  function sumKey(q) {
    if (typeof q !== "string" || q.length > 40) return "";
    const s=q.trim().replace(/□/g,"?").replace(/\s*=\s*\?$/,"").replace(/-/g,"−").replace(/\*/g,"×");
    if (!/^[0-9 +÷×/−=?().%:]{3,40}$/.test(s) || !/\d/.test(s)) return "";
    // A bare number from an old backup is not a sum. Sequences have a blank among four terms.
    if (!/[+÷×/−:]/.test(s) && !(s.includes("?") && /^\d{1,3}(?: +(?:\d{1,3}|\?)){3}$/.test(s))) return "";
    return s.replace(/\s*([+÷×−:])\s*/g," $1 ").replace(/ +/g," ");
  }
  const dayKey = d => typeof d === "string" ? d.replace(/-0(?=\d(?:-|$))/g,"-") : "";
  const dateStamp = d => d.replace(/-(\d)(?=-|$)/g,"-0$1");
  const valid = x => x && (x.ok===0 || x.ok===1) && typeof x.d==="string" && x.moved!==false;
  const stepOf = r => Number.isInteger(r.l)&&r.l>=1&&r.l<=27&&
    ["pups","time-defenders","village","tryout","wish"].includes(r.g) ? r.l : undefined;
  const reviewId=r=>Number.isInteger(r.h)&&r.h>=0&&r.h<=0xffffffff?
    window.ZGrowth?.reviewKey?.(r.q,r.h)??r.h:null;
  // A single conversation can use a first pick. Never copy a prompt, a name or an ID from the log.
  function conversationPick(r) {
    if(r.ok!==0||!stepOf(r)||r.helped||!Number.isSafeInteger(r.w)||!sumKey(r.q)||
       r.h!==undefined&&reviewId(r)===null)return;
    return window.ZSlips?.choice?.(r.q,r.w,r.k);
  }
  function retryCounts(){return {tried:0,right:0,firstRight:0,later:0};}
  function retrySummary(rows,days,prior,byStep) {
    const missed=new Map(), results=new Map();
    const unverifiedFirst=new Set();
    let unmatched=false;
    for(const x of rows){
      if(!valid(x))continue;
      const d=dayKey(x.d);
      if(!days.has(d)&&!prior.has(d))continue;
      // Only a verified, printable formula is safe as an example. Older text snippets can be truncated.
      const formula=sumKey(x.q);
      // Printed equations distinguish even colliding IDs. A new miss retires that same equation
      // despite a damaged ID, but only matching IDs can prove success. Sequences may be prose in English.
      const id=reviewId(x);
      const signature=x.h===undefined&&formula ? window.ZGrowth?.keyOf?.(formula)??formula.replace(/\s/g,"") : id;
      const key=/[+÷×−:]/.test(formula)?formula.replace(/\s/g,""):signature;
      const stamp=dateStamp(d), source=missed.get(key);
      const before=signature!==null&&source?.signature===signature ? source : null;
      // A review can be saved even when its source predates the window or
      // has no safe key. Never infer a match from abbreviated question text.
      if(x.g==="revenge"&&days.has(d)&&(!before||stamp<=before.stamp)){
        unmatched=true;
        // The first review is already in this period. If its original miss is
        // unknown, a later success cannot establish a first-try result.
        if(key!==null&&!before&&!results.has(key))unverifiedFirst.add(key);
      }
      if(key===null)continue;
      if(source && stamp<source.stamp)continue;
      // A matching ID alone cannot link a child's first pick to a different formula.
      const pick=before?.pick && before.pick.sum===formula && (stepOf(x)||x.g==="revenge") &&
        !x.helped && (x.h===undefined||id!==null) && (!x.ok||x.w===undefined) ? before.pick : undefined;
      if(before && stamp>before.stamp){
        // Count a question once. Freeze its first review and original skill for this
        // period, even when another day's result changes the list of recovered examples.
        if(days.has(d)&&!unverifiedFirst.has(key)){
          const old=results.get(key);
          // Remember a success this period even if a later review removes the example.
          results.set(key,{ok:x.ok,first:old?.first??x.ok,solved:old?.solved||x.ok,
            formula,pick,step:old?old.step:before.step});
        }
        if(x.ok)missed.delete(key);
      }
      if(!x.ok){
        // A fresh miss can retire a solved example even on the day of success.
        // Keep the first answer and the later-day achievement intact.
        const priorResult=results.get(key);
        if(priorResult)priorResult.ok=0;
        // Village reviews have no level. Keep the original skill across an unsuccessful retry.
        const step=stepOf(x)??before?.step;
        missed.set(key,{stamp,step,signature,pick:x.g==="revenge"?pick:conversationPick(x)});
      }
    }
    const summary={...retryCounts(),examples:[],unmatched};
    function count(c,r){
      c.tried++;
      c.right+=r.ok;
      c.firstRight+=r.first;
      if(!r.first&&r.solved)c.later++;
    }
    for(const r of results.values()){
      count(summary,r);
      if(byStep&&r.step)count(byStep[r.step]??=retryCounts(),r);
      if(r.ok&&r.formula)summary.examples.push(r.formula);
      if(r.ok&&r.pick)summary.solvedPick=r.pick;
    }
    return summary;
  }
  function recovered(rows,days,prior) {
    return retrySummary(rows,days,prior).examples;
  }
  // Keep a missing or legacy empty log distinct from an unreadable one.
  function readReportLog(){
    try {
      const rows=JSON.parse(localStorage.getItem("zizzan:log")??"[]");
      if(Array.isArray(rows))return rows;
      if(rows && typeof rows==="object" && !Object.keys(rows).length)return [];
    } catch {}
    return null;
  }
  function reportWeek(rows,keys) {
    const raw=Array.isArray(rows)?rows.slice(-800):[], range=Array.isArray(keys)?keys.slice(-14).map(dayKey):[];
    const days=new Set(range.slice(-7)),prior=new Set(range.slice(0,-7)),minimum=8;
    // Older backups only required day and score. Keep those even if a broken
    // optional field cannot be used as text in the report or parent activity.
    const log=raw.filter(x=>valid(x)&&x.helped!==1).map(x=>({...x,d:dayKey(x.d),
      q:typeof x.q==="string"?x.q:undefined,k:typeof x.k==="string"?x.k:undefined}));
    const current=log.filter(x=>days.has(x.d)),previous=log.filter(x=>prior.has(x.d));
    const check=window.ZPlacement?.validLogRow;
    const damaged=rows===null || !!(check && Array.isArray(rows) && !rows.every(check));
    const partial=damaged || (raw.length>=800 && days.has(log[0]?.d));
    const limited=partial || (raw.length>=800 && prior.has(log[0]?.d));
    const retryByStep={};
    // Without a reliable first attempt, later correct answers cannot establish a recovery.
    const retry=limited ? {...retryCounts(),examples:[]} : retrySummary(log,days,prior,retryByStep);
    // Prefer a confirmed recovery. Otherwise invite a discussion of one recent answer, without diagnosing it.
    let pick=retry.solvedPick;
    if(!limited&&!pick&&window.ZSlips?.choice){
      // A later miss, even an assisted one, retires the praise. It never changes first-try counts.
      const newerMisses=new Set();
      for(let i=raw.length-1;i>=0&&!pick;i--){
        const r=raw[i];
        if(!valid(r)||r.ok||!days.has(dayKey(r.d)))continue;
        const sum=sumKey(r.q), observed=conversationPick(r);
        if(observed && r.g==="village" && r.k && !r.similar && r.corrected===1 && !newerMisses.has(sum))observed.corrected=true;
        if(observed?.corrected||observed?.kind)pick=observed;
        newerMisses.add(sum);
      }
    }
    return {current,previous,partial,limited,damaged,minimum,retry,retryByStep,pick,
      canCompare:!limited && current.length>=minimum && previous.length>=minimum};
  }
  // Keep the English formatter for saved English prompts. At DOMContentLoaded
  // a Korean page changes QuizEN.text to display the Korean question instead.
  const englishText=window.QuizEN?.text;
  // Steps 13, 14 and 16 ask for different quantities with the same operation.
  // Older rows only have a prompt. Do not infer a specific task from ambiguous text.
  function groupTask(step,r){
    if(typeof r.q!=="string"||r.q.length>40||r.k!==(step===16?"div":"mul"))return;
    const q=r.q.replace(/□/g,"?");
    if(/^[가-힣]/.test(q)&&!Object.hasOwn(window.QuizEN?.NOUNS||{},q.split(" ")[0]))return;
    const [a,b]=(q.match(/\d+/g)||[]).map(Number);
    const exact=(n,d)=>n%d===0&&n/d>=2&&n/d<=9;
    const table=n=>step===13?n>=2&&n<=5:n>=6&&n<=9;
    if(step===16&&exact(a,b)){
      if(/^\d{1,2} ÷ [2-9](?: = \?)?$/.test(q))return "divFact";
      if(/^[가-힣]+ \d{1,2}(개|자루|장|권)[을를] [2-9]명에게 똑같이 나누면 한 명에게 \?\1씩$/.test(q))return "divShare";
      if(/^[가-힣]+ \d{1,2}(개|자루|장|권)[을를] [2-9]\1씩 묶으면 \?묶음$/.test(q))return "divGroups";
    }
    if(step!==16){
      if(table(a)&&/^[2-9] × [2-9](?: = \?)?$/.test(q))return "mulFact";
      if(table(a)&&/^[가-힣]+ [2-9](개|자루|장|권)씩 [2-9]묶음은 모두 \?\1$/.test(q))return "mulGroups";
      if(step===13&&/^(?:[2-5]의 [2-9]배는 \?|What is [2-9] times [2-5]\?)$/.test(q))return "mulTimes";
      if(step===14&&/^[2-9] × \? = \d{1,2}$/.test(q)&&exact(b,a))return "mulMissing";
    }
    // English stories are clipped at 40 characters, sometimes before the divisor.
    // Check the actual translation and its saved key instead of guessing from a prefix.
    if(q.length!==40||!Number.isInteger(r.h)||!englishText||!window.QuizEN?.NOUNS||!window.ZGrowth?.keyOf)return;
    const type=step===16?(q.startsWith("Share ")?"divShare":q.startsWith("Put ")?"divGroups":null)
      :q.startsWith("There are ")&&table(b)&&a>=2&&a<=9?"mulGroups":null;
    if(!type)return;
    for(const [text,noun] of Object.entries(QuizEN.NOUNS)){
      if(!q.includes(noun.split(" ")[0]))continue;
      for(const n of b?[b]:[2,3,4,5,6,7,8,9]){
        if(step===16&&(!exact(a,n)||n<2||n>9))continue;
        const other=step===16?a/n:a;
        const visual=type==="divShare"?{size:other,count:n}:{size:n,count:other};
        const en=englishText({type,text,visual});
        if(en?.slice(0,40)===q&&ZGrowth.keyOf(en)===r.h)return type;
      }
    }
  }
  // English logs can stop in the middle of a word. Use the two saved
  // quantities and the translation key. Never infer a missing quantity.
  function storyTitle(step,r,ko,pending,source=r){
    if(!Number.isInteger(r.h)||!englishText||!window.ZGrowth?.keyOf)return;
    const q=r.q, korean=/[가-힣]/.test(q);
    if(q.length>40||(!korean&&q.length!==40))return;
    let numbers=q.match(/\d+/g), original;
    // Some old 15th-step logs have only one number. A still-pending review
    // may hold the full problem. Require the same day, wording, key and result.
    if(numbers?.length===1&&step===15&&source.g==="village"&&dayKey(r.d)&&!korean&&Array.isArray(pending)){
      const matches=pending.filter(m=>m?.g===source.g&&m.k===r.k&&m.l===step&&dayKey(m.d)===dayKey(r.d)&&
        typeof m.q==="string"&&m.q.length<=110&&m.q.startsWith(q)&&ZGrowth.keyOf(m.q)===r.h);
      original=matches[0];
      if(!original||(source.q!==q&&source.q!==original.ko))return;
      numbers=original.q.match(/\d+/g);
      const [a,b]=numbers.map(Number),op=r.k==="add"?"+":"−";
      if(original.a!==(op==="+"?a+b:a-b)||matches.some(m=>{
        const v=m.model?.visual;
        return m.a!==original.a||m.q!==original.q||(m.model&&m.model.type!=="story3")||
          (v&&(v.a!==a||v.b!==b||v.op!==op));
      }))return;
    }
    if(numbers?.length!==2)return;
    const [a,b]=numbers.map(Number);
    function verify(text,visual,en,kr,cue){
      const full=englishText({type:step===15?"story3":"mul21Story",text,visual});
      if(!full||ZGrowth.keyOf(full)!==r.h)return;
      if(korean?q.includes(text):original?full===original.q:full.slice(0,40)===q)
        return {label:ko?kr:en,cue,prefix:full.slice(0,40)};
    }
    if(step===15){
      if(r.k==="add"&&a>=120&&a<=850&&b>=101&&a+b<=999){
        const v={a,b,op:"+"};
        if(/^(?:줄넘기|You jumped rope )/.test(q))return verify("줄넘기",v,"Rope jumps in all","이틀 동안 줄넘기한 횟수",
          ko?`어제 ${a}번, 오늘 ${b}번`:`${a} jumps yesterday, ${b} today`);
        return /^(?:사과|You picked )/.test(q)?verify("사과",v,"Fruit in all","과일의 전체 개수",
          ko?`사과 ${a}개, 배 ${b}개`:`${a} apples and ${b} pears`):
          verify("동화책",v,"Books in all","전체 책 수",
            ko?`동화책 ${a}권, 위인전 ${b}권`:`${a} storybooks and ${b} biographies`);
      }
      if(r.k==="sub"&&a>=230&&a<=999&&b>=101&&b<=a-20){
        const v={a,b,op:"−"};
        if(/^(?:색종이|You had )/.test(q))return verify("색종이",v,"Sheets left","남은 색종이 수",
          ko?`색종이 ${a}장 중 ${b}장 사용`:`${a} sheets, ${b} used`);
        if(/^(?:운동장|There were )/.test(q))return verify("운동장",v,"People left on the playground","운동장에 남은 사람 수",
          ko?`처음 ${a}명, 집에 간 사람 ${b}명`:`${a} people, ${b} went home`);
        return verify("쪽",v,"Pages left","남은 쪽수",
          ko?`${a}쪽 중 ${b}쪽 읽음`:`${a} pages, ${b} read`);
      }
    }
    if(step!==17||r.k!=="mul")return;
    const boxes=q.startsWith("There are "),size=boxes?b:a,count=boxes?a:b;
    if(size<12||size>49||count<2||count>9)return;
    if(boxes||q.startsWith("한 상자에"))return verify("귤",{size,count},"Oranges in boxes","상자에 든 귤 수",
      ko?`${count}상자, 한 상자에 귤 ${size}개`:`${count} boxes, ${size} oranges each`);
    return /^(?:구슬|You collect )/.test(q)?verify("하루",{size,count},"Marbles over several days","며칠 동안 모은 구슬 수",
      ko?`하루에 구슬 ${size}개씩 ${count}일`:`${size} marbles a day for ${count} days`):
      verify("줄",{size,count},"Children in rows","줄을 선 어린이 수",
        ko?`한 줄에 ${size}명씩 ${count}줄`:`${size} children per row, ${count} rows`);
  }
  // Only used across languages. Keep the blank in its original mathematical role.
  function otherLanguageTitle(step,row,ko){
    const {q,k}=row;
    if(!step||q.length>=40)return;
    const values=q.match(/\d+/g)||[], [a,b]=values;
    if((step<=2||step===4)&&k==="sub"&&/^(?:\d+[은는] \d+[과와] \?|\d+ and \? make \d+\.)$/.test(q))
      return ko?a+" + ? = "+b:b+" + ? = "+a;
    if(step<=2&&k==="add"&&/^(?:\d+[과와] \d+[을를] 모으면 \?|\d+ and \d+ make \?)$/.test(q))
      return a+" + "+b+" = ?";
    if(step===18&&k==="div"&&/^(?:\d+ ÷ \d+의 (?:몫은|나머지는) \?|What is the (?:quotient|remainder) of \d+ ÷ \d+\?)$/.test(q)){
      const rem=/나머지|remainder/.test(q);
      return a+" ÷ "+b+" · "+(ko?(rem?"나머지":"몫"):(rem?"Remainder":"Quotient"));
    }
    if(step===25&&k==="other"&&/^(?:[\d, ]+의 평균은 \?|What is the average of [\d, ]+\?)$/.test(q))
      return ko?values.join(", ")+"의 평균":"Average of "+values.join(", ");
    if(step===26&&k==="other"&&/^(?:\d+의 \d+%는 \?|What is \d+% of \d+\?)$/.test(q))
      return ko?b+"의 "+a+"%":b+"% of "+a;
  }
  // A 40-character log prefix can represent opposite questions. Prefer a
  // complete formula or a saved task identity and never print a cut-off prompt.
  function recentMisses(rows,ko,pending,previous=[]) {
    // A review has no step of its own. An earlier week's miss may identify
    // the subject, but must never increase the current week's count.
    const groups=new Map(), originals=new Map();
    if(rows.some(r=>!r.ok&&r.g==="revenge")){
      for(const batch of [previous,rows])for(const r of batch){
        if(!r.ok&&stepOf(r)&&Number.isInteger(r.h)&&r.d)originals.set(reviewId(r),r);
      }
    }
    let incomplete=0;
    for(const row of rows){
      if(row.ok||!row.q)continue;
      const q=row.q, formula=sumKey(q);
      const id=reviewId(row);
      const earlier=row.g==="revenge"&&originals.get(id);
      const source=earlier&&earlier.k===row.k&&dateStamp(dayKey(earlier.d))<dateStamp(dayKey(row.d))?earlier:row;
      const step=stepOf(source)??(row.g==="revenge"&&/^(Number cards: |숫자 카드 )/.test(q)?5:undefined);
      const format=topicFormat(step,row);
      // Reviews have no saved step. A number sequence can be an equation-like
      // string in Korean and a clipped sentence in English. Both share an ID.
      const sequence=formula&&/^\d+ (?:\d+|\?) (?:\d+|\?) (?:\d+|\?)$/.test(formula);
      let label=formula|| (q.length<40?q:""), cards, cue;
      let key=formula&&!sequence?formula:id??label;
      if(format==="biggest2"||format==="smallest2"){
        cards=q.match(/\d+/g).slice(0,3).join(", ");
        key=format+":"+cards;
        label=format==="biggest2"?(ko?"가장 큰 두 자리 수":"Largest two-digit number")
          :(ko?"가장 작은 두 자리 수":"Smallest two-digit number");
        cards=(ko?"숫자 카드 ":"Cards ")+cards;
      }else if(!formula&&(!label||ko!==/[가-힣]/.test(label))){
        if(format)label=topics[step][format][ko?2:1];
        else if(step===15||step===17){
          const story=storyTitle(step,row,ko,pending,source);
          if(story){label=story.label;cue=story.cue;}
        }
        else if([13,14,16].includes(step)){
          const names={mulGroups:["Multiplying equal groups","같은 크기의 묶음으로 곱하기"],
            mulTimes:["Times as many","주어진 수의 몇 배 구하기"],
            divShare:["Equal sharing","똑같이 나누기"],divGroups:["Making equal groups","묶음 수 구하기"]};
          label=names[groupTask(step,row)]?.[ko?1:0]||label;
        }else label=otherLanguageTitle(step,row,ko)||label;
      }
      if(key===""){incomplete++;continue;}
      const entry=groups.get(key)??{label,cards,count:0};
      entry.count++;
      if(label&&(!entry.label||ko===/[가-힣]/.test(label))){
        entry.label=label;
        entry.cue=cue;
      }
      groups.set(key,entry);
    }
    // A clipped retry can inherit a verified title from its original, even
    // if that record appears later in the backup. Hide unresolved prefixes.
    const items=[];
    for(const item of groups.values()){
      if(item.label)items.push(item);
      else incomplete++;
    }
    const visible=items.slice().sort((a,b)=>b.count-a.count).slice(0,6);
    // Verified quantities distinguish stories. Use stable letters only
    // when the visible prompts would still be indistinguishable.
    for(const label of new Set(visible.map(t=>t.label))){
      const same=items.filter(t=>t.label===label&&!t.cards&&visible.includes(t));
      if(same.length<2||new Set(same.map(t=>t.cue)).size===same.length)continue;
      same.forEach((t,i)=>{t.label+=(ko?" · 문항 ":" · Question ")+"ABCDEF"[i];});
    }
    return {items:visible,incomplete};
  }
  // The guide and the pup's wish should model the same skill without replaying a saved prompt.
  function freshStory(skill,rows){
    if(skill?.format!=="story3"&&skill?.format!=="mul21Story")return;
    const asked=new Set(rows.map(r=>r.h));
    return p=>!asked.has(ZGrowth.keyOf(englishText(p)));
  }
  function practiceType(skill){
    if(!skill)return;
    const arithmetic={
      6:{add:"teenAdd",sub:"teenSub"},7:{add:"twoOne",sub:"twoOne"},8:{add:"twoTwo",sub:"twoTwo"},
      9:{add:"carry"},10:{sub:"borrow"},11:{add:"carry2"},12:{sub:"borrow2"},
      13:{mul:["mulGroups","mulTimes"].includes(skill.format)?skill.format:"mulFact"},
      14:{mul:["mulGroups","mulMissing"].includes(skill.format)?skill.format:"mulFact"},
      15:skill.format==="story3"?{add:"story3",sub:"story3"}:{add:"add3",sub:"sub3"},16:{div:["divShare","divGroups"].includes(skill.format)?skill.format:"divFact"},
      17:{mul:skill.format==="mul21Story"?"mul21Story":"mul21"},18:{div:skill.format==="remainder"?"divRem":"divQuot"},20:{mul:"mul22",div:"div2"},
      21:skill.format==="decimal"?{add:"decAddSub",sub:"decAddSub"}:{add:"fracAddSame",sub:"fracSubSame"},
      24:{add:"fracAddDiff",sub:"fracSubDiff"},
      25:{mul:skill.format==="decimal"?"decMul":"fracMul"},
      26:{div:skill.format==="decimal"?"decDiv":"fracDiv"}
    };
    return arithmetic[skill.step]?.[skill.key];
  }
  // A clipped number-card prompt can ask for either the biggest or the smallest
  // number. Verify the original English prompt and saved key before naming a skill.
  function clippedNumberTask(q,h){
    if(!Number.isInteger(h)||!englishText||!window.ZGrowth?.keyOf)return;
    function matches(type,text=q,answer){
      const en=englishText({type,text,answer});
      return en?.slice(0,40)===q&&ZGrowth.keyOf(en)===h;
    }
    const n=Number(q.match(/\d+/)?.[0]);
    if(q.startsWith("Number cards: ")){
      const cards=q.match(/\d+/g)?.slice(0,3)||[];
      if(new Set(cards).size!==3||cards.some(x=>!/^[1-9]$/.test(x)))return;
      const types=["biggest2","smallest2"].filter(type=>matches(type));
      if(types.length===1)return types[0];
    }else if(q.startsWith("You put ")&&n>=51&&n<=99&&n%10){
      return ["boxes","leftover"].find(type=>matches(type));
    }else if(q.startsWith("Fill in ")&&n>=50&&n<=92){
      for(let i=1;i<=3;i++){
        const text=[0,1,2,3].map(j=>j===i?"?":n+j).join(" ");
        if(matches("seq",text))return "seq";
      }
    }else if(q.startsWith("What number is ")&&QuizEN.words){
      const word=q.split('"')[1];
      for(let i=51;i<=99;i++)if(QuizEN.words(i)===word&&matches("readSino",q,i))return "readSino";
    }
  }
  // Some steps cover unrelated topics under "other". Only a known prompt at
  // the right step can identify one. English logs keep just the first 40 characters.
  const topics={
    5:{
      hundred:[/^(?:99보다 1만큼 더 큰 수는 \?|90보다 10만큼 더 큰 수는 \?|10개씩 묶음 10개는 \?|What is (?:1 more than 99|10 more than 90)\?|10 groups of 10 make \?)$/,
        "Counting on by ones or tens","1씩 또는 10씩 세기",
        "Are you counting by ones or tens? Show each jump.","1씩 세나요, 10씩 세나요? 한 번씩 뛰어 세어 보세요."],
      tensCount:[/^(?:10개씩 묶음 [5-9]개는 \?|[5-9] groups of 10 make \?)$/,
        "Groups of ten","10개씩 묶음 세기",
        "Count by tens, once for each group.","묶음 하나에 10개씩, 10씩 뛰어 세어 보세요."],
      tensOnes:[/^(?:10개씩 묶음 [5-9]개와 낱개 [1-9]개는 \?|[5-9] groups of 10 and [1-9] ones make \?)$/,
        "Tens and ones","묶음과 낱개",
        "How many tens are there? Count on with the ones.","10개씩 몇 묶음인가요? 낱개를 이어서 세어 보세요."],
      readKor:[/^(?:(?:쉰|예순|일흔|여든|아흔)(?:하나|둘|셋|넷|다섯|여섯|일곱|여덟|아홉)?[을를] 수로 쓰면 \?|Find (?:fifty|sixty|seventy|eighty|ninety)(?:-(?:one|two|three|four|five|six|seven|eight|nine))? as a number\.)$/,
        "Reading number words","우리말로 수 읽기",
        "Say the number. What digits show the tens and ones?","수를 소리 내어 읽어 보세요. 십의 자리와 일의 자리에 각각 무엇을 쓸까요?"],
      readSino:[/^[오육칠팔구]십[일이삼사오육칠팔구]?[을를] 수로 쓰면 \?$/,
        "Matching number words","한자어로 수 읽기",
        "Listen for the tens first. What comes after them?","몇십인지 먼저 들어 보세요. 그다음에 어떤 수가 들리나요?"],
      nextNum:[/^(?:[5-9]\d보다 1만큼 더 큰 수는 \?|What is 1 more than [5-9]\d\?)$/,
        "One more","1만큼 큰 수",
        "Count one step forward. Which number comes next?","한 칸 앞으로 가 보세요. 다음 수는 무엇인가요?"],
      prevNum:[/^(?:[5-9]\d보다 1만큼 더 작은 수는 \?|What is 1 less than [5-9]\d\?)$/,
        "One less","1만큼 작은 수",
        "Count one step back. Which number comes just before?","1씩 거꾸로 세어 보세요. 처음 수 바로 앞에는 무슨 수가 오나요?"],
      tenMore:[/^(?:[5-9]0보다 10만큼 더 (?:큰|작은) 수는 \?|What is 10 (?:more|less) than [5-9]0\?)$/,
        "Ten more or less","10만큼 큰 수와 작은 수",
        "Do you need one more group of ten or one fewer?","10개짜리 묶음을 하나 더할까요, 하나 뺄까요?"],
      seq:[/^[5-9]\d (?:\? \d\d \d\d|\d\d \? \d\d|\d\d \d\d \?)$/,
        "Number order","수의 순서",
        "Start at the first number and count up by ones.","첫 수에서 시작해 1씩 커지는 순서로 세어 보세요."],
      bigger:[/^(?:[5-9]\d[와과] [5-9]\d 중 더 큰 수는 \?|Which is bigger: [5-9]\d or [5-9]\d\?|[5-9]\d, [5-9]\d, [5-9]\d 중 가장 큰 수는 \?|Which is largest: [5-9]\d, [5-9]\d, or [5-9]\d\?)$/,
        "Finding the larger number","더 큰 수 찾기",
        "Which number has more tens? If they match, compare the ones.","어느 쪽에 10개씩 묶음이 더 많나요? 같으면 낱개를 비교해 보세요."],
      smaller:[/^(?:[5-9]\d[와과] [5-9]\d 중 더 작은 수는 \?|Which is smaller: [5-9]\d or [5-9]\d\?|[5-9]\d, [5-9]\d, [5-9]\d 중 가장 작은 수는 \?|Which is smallest: [5-9]\d, [5-9]\d, or [5-9]\d\?)$/,
        "Finding the smaller number","더 작은 수 찾기",
        "Which number has fewer tens? If they match, compare the ones.","어느 쪽에 10개씩 묶음이 더 적나요? 같으면 낱개를 비교해 보세요."],
      boxes:[/^구슬 [5-9][1-9]개를 한 상자에 10개씩 담으면 가득 찬 상자는 \?개$/,
        "Counting full boxes","가득 찬 상자 수",
        "Make groups of ten. How many full groups did you make?","10개씩 묶어 보세요. 가득 찬 묶음은 몇 개인가요?"],
      leftover:[/^구슬 [5-9][1-9]개를 10개씩 담으면 남는 것은 \?개$/,
        "Ones left over","묶고 남는 낱개",
        "Make groups of ten. How many ones are left over?","10개씩 모두 묶고 나면 낱개가 몇 개 남나요?"],
      biggest2:[/^숫자 카드 [1-9], [1-9], [1-9] 중 2장으로 만든 가장 큰 두 자리 수는 \?$/,
        "Making the largest number","가장 큰 두 자리 수 만들기",
        "Which card should go in the tens place to make the largest number?","가장 큰 수를 만들려면 어떤 카드를 십의 자리에 놓아야 할까요?"],
      smallest2:[/^숫자 카드 [1-9], [1-9], [1-9] 중 2장으로 만든 가장 작은 두 자리 수는 \?$/,
        "Making the smallest number","가장 작은 두 자리 수 만들기",
        "Which card should go in the tens place to make the smallest number?","가장 작은 수를 만들려면 어떤 카드를 십의 자리에 놓아야 할까요?"],
      evenPick:[/^(?:[5-9]\d, [5-9]\d, [5-9]\d 중에서 짝수는 \?|Which number is even: [5-9]\d, [5-9]\d, or [5-9]\d\?)$/,
        "Even numbers","짝수 찾기",
        "Which number can you group in pairs with none left over?","둘씩 짝을 지으면 하나도 남지 않는 수는 무엇인가요?"],
      oddPick:[/^(?:[5-9]\d, [5-9]\d, [5-9]\d 중에서 홀수는 \?|Which number is odd: [5-9]\d, [5-9]\d, or [5-9]\d\?)$/,
        "Odd numbers","홀수 찾기",
        "Which number leaves one over when you make pairs?","둘씩 짝을 지으면 하나가 남는 수는 무엇인가요?"]
    },
    18:{
      placeDigit:[placeQuestion,"Place value","자릿값",
        "Start at the ones place. Which place are you looking for?","일의 자리부터 짚어 보세요. 어느 자리의 숫자를 찾고 있나요?"]
    },
    19:{
      fracOf:[/^(?:\d+의 \d+\/\d+[은는] \?|What is \d+\/\d+ of \d+\?)$/,
        "Fraction of a quantity","분수만큼 구하기",
        "Split the whole into equal parts. How much is one part?","전체를 분모만큼 똑같이 나누면 한 부분은 얼마일까요?"],
      fracCount:[/^(?:분모가 \d+인 단위분수|1\/\d+이 \d+개이면|똑같이 \d+조각으로|\d+\/\d+[은는] 1\/\d+이|The unit fraction with denominator \d+|Cut a shape into \d+ equal|A shape has \d+ equal parts|How many 1\/\d+ pieces|\d+ pieces? of 1\/\d+)/,
        "Understanding fractions","분수의 뜻",
        "How many equal parts make one whole? How many parts do you need?","한 개를 똑같이 몇 조각으로 나눴나요? 그중 몇 조각이 필요할까요?"],
      bigDigit:[/^(?:\d{5}에서 [만천백십일]의 자리 숫자|\d{4,5}[은는] 10000?이 \?개|In \d{5}, which digit is in the |\d{4,5} is how many 10000?s\?|How many groups of 10000? make \d{4,5}\?)/,
        "Place value","큰 수의 자릿값",
        "What is each digit worth in its place?","각 자리의 숫자가 나타내는 수는 얼마일까요?"]
    },
    22:{
      mixMul:[/^\d{1,3} [+−-] [2-9] × [2-9](?: = \?)?$/,
        "Multiply first","곱셈 먼저 하기",
        "Find the multiplication first. What do you add or subtract?","곱셈을 먼저 찾아보세요. 어떤 수를 더하거나 빼야 할까요?"],
      mixParen:[/^\((?:\d{1,2} \+ \d{1,2}\) ×|\d{1,2} [−-] \d{1,2}\) ÷) [2-9](?: = \?)?$/,
        "Parentheses first","괄호 먼저 계산하기",
        "What is the value inside the parentheses? Use it in the next step.","괄호 안을 먼저 계산해 보세요. 그 값을 다음 계산에 어떻게 쓸까요?"],
      mixDiv:[/^\d{1,2} [+−-] \d{1,2} ÷ [2-9](?: = \?)?$/,
        "Divide first","나눗셈 먼저 하기",
        "Find the division first. Do you add or subtract the quotient?","나눗셈을 먼저 찾아보세요. 몫을 더할까요, 뺄까요?"]
    },
    23:{
      gcd:[/^(?:\d+[와과] \d+의 최대공약수|What is the greatest common factor of \d+)/,
        "Greatest common factor","최대공약수",
        "List the factors of both numbers. Which are on both lists?","두 수의 약수를 따로 적어 봐요. 두 곳에 모두 있는 수는 무엇인가요?"],
      lcm:[/^(?:\d+[와과] \d+의 최소공배수|What is the least common multiple of \d+)/,
        "Least common multiple","최소공배수",
        "Count by each number from zero. Where do you first meet again?","0에서 시작해 각 수만큼 뛰어 세면 어디서 처음 다시 만날까요?"],
      factorCount:[/^(?:\d+의 약수는 모두 \?개|How many factors does \d+ have\?)$/,
        "Counting factors","약수의 개수",
        "Which pairs multiply to this number? Count each factor just once.","어떤 두 수를 곱하면 이 수가 될까요? 같은 약수는 한 번만 세어요."]
    },
    27:{
      ratioMissing:[/^\d+ : \d+ = (?:\? : \d+|\d+ : \?)$/,
        "Equivalent ratios","비례식 빈칸 채우기",
        "What factor connects the matching numbers you know?","서로 대응하는 두 수를 찾아보세요. 몇 배가 되었나요?"],
      ratioShare:[/^(?:\d+[을를] \d+ : \d+으?로 나누면|Share \d+ in the ratio \d+ : \d+\.)/,
        "Sharing in a ratio","비례배분",
        "How many equal parts make up the whole in this ratio?","이 비에 맞게 나누려면 전체를 똑같이 몇 몫으로 나누어야 할까요?"],
      percentWhat:[/^(?:\d+의 \?%는 \d+|\d+ is \?% of \d+\.)$/,
        "Finding a percentage","백분율 구하기",
        "Which number is the whole? What would the part be out of 100?","어느 수가 전체인가요? 전체를 100으로 보면 부분은 얼마일까요?"]
    }
  };
  function placeQuestion(q,h) {
    const n=q.match(/[1-9]\d{3}/)?.[0];
    if(!n||new Set(n).size!==4||!englishText||!window.ZGrowth?.keyOf)return false;
    // The English log may end mid-word. Verify the place against all four complete prompts.
    return [..."천백십일"].some((place,at)=>{
      const text=n+"에서 "+place+"의 자리 숫자는 ?";
      const en=englishText({type:"placeDigit",text,visual:{at}});
      return !!en&&(q===text||q===en.slice(0,40))&&ZGrowth.keyOf(en)===h;
    });
  }
  function topicFormat(step,r) {
    if(r.k!=="other"||!topics[step]||typeof r.q!=="string"||r.q.length>40)return;
    const q=r.q.replace(/□/g,"?");
    if(step===5&&q.length===40)return clippedNumberTask(q,r.h);
    return Object.keys(topics[step]).find(k=>{
      const check=topics[step][k][0];
      return typeof check==="function"?check(q,r.h):check.test(q);
    });
  }
  // Only the nine formats offered by Fetch can be a follow-up. Match the original
  // miss, the later review and the new problem without showing saved text.
  function samePractice(row,group) {
    const {step,key,format}=group;
    if(row.k!==(typeof key==="number"?"other":key)||!Number.isInteger(row.h))return false;
    if(step===5||step===18){
      if(topicFormat(step,row)!==format)return false;
      if(format==="placeDigit")return true;
      if(!["biggest2","smallest2","bigger","smaller"].includes(format)||!englishText)return false;
      const text=row.q, cards=format.endsWith("2");
      const nums=text.match(/\d+/g).slice(0,3).map(Number);
      if(new Set(nums).size!==nums.length||nums.some(n=>cards?n<1||n>9:n<51||n>99))return false;
      const en=englishText({type:format,text});
      return !!en&&ZGrowth.keyOf(en)===row.h;
    }
    const text=sumKey(row.q);
    if(!text||ZGrowth.keyOf(text)!==row.h)return false;
    if(step===22&&format==="mixMul"&&topicFormat(step,row)===format){
      const [a,b,c]=text.match(/\d+/g).map(Number);
      const start=text.includes("−")?a-b*c:a;
      return start>=2&&start<=20;
    }
    if(step===25&&key==="mul"&&format==="decimal"&&/^\d\.[1-9] × [1-9]\d?$/.test(text)){
      const [x,y,b]=text.match(/\d+/g).map(Number),a=10*x+y;
      return a>=2&&a<=48&&b>=2&&b<=20&&a*b%10===0;
    }
    if(step!==24||!["add","sub"].includes(key))return false;
    const match=/^(\d+)\/(\d+) ([+−]) (\d+)\/(\d+) = \?\/(\d+)$/.exec(text);
    if(!match||match[2]===match[5]||match[3]!==({add:"+",sub:"−"})[key])return false;
    const [,a,b,,c,d,e]=match, answer=a*(e/b)+(key==="add"?1:-1)*c*(e/d);
    return !!window.ZMathHint?.({type:practiceType(group),q:text,answer})?.parts;
  }
  function verifiedFollowUp(week,group,miss,reviews) {
    const last=reviews.at(-1);
    if(!last || !window.ZGrowth?.keyOf || miss.similar!==1 || miss.g!=="village" ||
       !samePractice(miss,group) || group.format==="mixMul"&&
       sumKey(last.q).includes("−")!==sumKey(miss.q).includes("−"))return false;
    const history=week.previous.concat(week.current), end=history.indexOf(last);
    if(history[end+1]!==miss)return false;
    // A second review is offered only after consecutive miss, failed review and success.
    // It can span the weekly cutoff. Do not count the later success as the first try.
    const before=history[end-1];
    const retry=before?.g==="revenge"&&before.h===last.h&&before.ok===0;
    if(retry&&(before.similar || !samePractice(before,group) || dateStamp(before.d)>=dateStamp(last.d) ||
       reviews.some(r=>r!==last&&r!==before)))return false;
    // A batch has at most three different prompts. Each needs its own matching miss.
    const wins=retry?[last]:reviews;
    if(wins.length>3 || new Set(wins.map(r=>r.h)).size!==wins.length)return false;
    return wins.every((review,i)=>{
      if(review.ok!==1 || review.similar || review.d!==miss.d || review.h===miss.h ||
         history[end+1-wins.length+i]!==review || !samePractice(review,group))return false;
      const q=sumKey(review.q);
      const source=retry?history[end-2]:week.previous.slice().reverse().find(r=>r.h===review.h||q&&sumKey(r.q)===q);
      if(!source || source.ok!==0 || source.similar || source.l!==group.step ||
         !["village","pups","time-defenders"].includes(source.g) || source.h!==review.h ||
         sumKey(source.q)!==q || !samePractice(source,group))return false;
      const gap=(Date.parse(dateStamp(review.d))-Date.parse(dateStamp(source.d)))/86400000;
      return gap>=1&&gap<=7&&(!retry||dateStamp(source.d)<dateStamp(before.d));
    });
  }
  // Keep the summary and the parent activity on the same evidence and practice settings.
  function weeklyFocus(week,ko,ops) {
    const t=(en,kr)=>ko?kr:en;
    const rows=week.current;
    if (!rows.length) return {goal:t("Play one short round together this week.","이번 주에 짧게 한 판 함께 해 보세요."),action:""};
    if (week.partial) return {
      goal:t("Look at one recent question together. The weekly record is incomplete.","이번 주 기록이 일부만 남아 있어요. 최근에 푼 문제 하나를 함께 살펴보세요."),
      action:t("Change one number. Ask what will change in the answer and why.","숫자 하나를 바꾸고 답이 어떻게 달라질지, 왜 그런지 이야기해 보세요.")};
    const tips={
      add:["addition","덧셈",t("Use two small piles of objects. Ask how to find the sum without counting from one.","물건을 두 무더기로 놓고, 1부터 세지 않고 합을 구하는 방법을 물어보세요.")],
      sub:["subtraction","뺄셈",t("After subtracting, ask your child to add back what they took away. Does it make the starting number?","뺄셈을 한 뒤 뺀 수를 다시 더해 보세요. 처음 수가 되나요?")],
      mul:["multiplication","곱셈",t("Draw equal groups. Ask what each number in the multiplication stands for.","같은 수씩 묶어 그려요. 곱셈식에서 각 수가 무엇을 뜻하는지 물어보세요.")],
      div:["division","나눗셈",t("Share a few objects equally. Ask how to check the division by counting all the groups and any leftovers.","물건을 똑같이 나눠요. 나눈 것과 남은 것을 모두 세어 처음 수가 되는지 확인해 보세요.")]
    };
    const selected=ops?ops.split(","):null;
    const groups=new Map(),details=new Map(),misses=new Map();
    function count(map,id,key,r,step,format) {
      const g=map.get(id)||{key,n:0,right:0,step,format};
      g.n++;g.right+=r.ok;map.set(id,g);
      if(map===details&&!r.ok){
        if(!misses.has(g))misses.set(g,[]);
        misses.get(g).push(r);
      }
    }
    for(const r of rows){
      const arithmetic=typeof r.k==="string" && Object.prototype.hasOwnProperty.call(tips,r.k);
      if(selected&&(!arithmetic||!selected.includes(r.k)))continue;
      const step=stepOf(r),key=arithmetic?r.k:step||"other";
      count(groups,key,key,r);
      if(!step)continue;
      if(!arithmetic){
        const type=topicFormat(step,r);
        if(type)count(details,step+":"+type,key,r,step,type);
        continue;
      }
      // Retain the format only. Never put a saved question in the recommendation.
      let format="";
      // A word problem needs more than the operation in common with its example.
      if((step===15||step===17)&&!sumKey(r.q)){
        if(typeof r.q!=="string"||!storyTitle(step,r,ko))continue;
        format=step===15?"story3":"mul21Story";
      }
      if([13,14,16].includes(step)){
        format=groupTask(step,r);
        if(!format)continue;
      }
      if([21,25,26].includes(step)){
        const q=typeof r.q==="string"?r.q:"";
        const fraction=/\d+\/\d+/.test(q),decimal=/\d+\.\d+/.test(q);
        if(fraction===decimal)continue;
        format=fraction?"fraction":"decimal";
      }
      if(step===18&&key==="div"){
        const q=typeof r.q==="string"?r.q:"";
        const remainder=/나머지|remainder/i.test(q),quotient=/몫|quotient|full groups/i.test(q);
        if(remainder===quotient)continue;
        format=remainder?"remainder":"quotient";
      }
      count(details,step+":"+key+":"+format,key,r,step,format);
    }
    const ready=[...groups.values()].filter(g=>g.n>=5);
    const needs=g=>g.n>=5 && g.right/g.n<.8;
    const specific=[...details.values()].filter(needs);
    // Only use an operation-wide average when no eligible step explains that need.
    const weak=specific.concat(ready.filter(g=>needs(g)&&!specific.some(s=>s.key===g.key)))
      .sort((a,b)=>a.right/a.n-b.right/b.n || b.n-a.n)[0];
    // An example is not a diagnosis. For sparse histories, use an unambiguous
    // missed format without pooling reviews into the step score or wish logic.
    let sample;
    if(!weak?.step&&!week.limited){
      const candidates=[...misses.keys()].filter(g=>!weak||weak.key===g.key);
      if(candidates.length===1){
        const g=candidates[0],originals=misses.get(g),group=groups.get(g.key);
        const reviews=rows.filter(r=>r.g==="revenge"&&r.k===originals[0].k);
        // Arithmetic totals also include incorrect reviews. A numeric step key never does.
        const failedReviews=typeof g.key==="string"?reviews.filter(r=>!r.ok).length:0;
        const matches=r=>originals.some(x=>{
          if(dateStamp(x.d)>=dateStamp(r.d))return false;
          const a=sumKey(x.q),b=sumKey(r.q);
          const keyed=Number.isInteger(x.h)&&Number.isInteger(r.h);
          if(keyed&&x.h!==r.h)return false;
          if(g.format==="story3"||g.format==="mul21Story"){
            if(!keyed||!r.q||typeof r.q!=="string"||reviewId(x)!==reviewId(r))return false;
            const from=storyTitle(g.step,x,ko);
            // A 40-character review may end before the second quantity. Verify
            // the entire prefix against the original and its saved ID.
            if(!from)return false;
            if(from.prefix===r.q)return true;
            const to=storyTitle(g.step,r,ko);
            return !!to&&from.label===to.label&&from.cue===to.cue;
          }
          if(a&&b)return a===b;
          if(!keyed||x.h<0||x.h>0xffffffff)return false;
          if(!a&&!b)return true;
          if(g.format!=="seq"||!englishText)return false;
          const en=englishText({type:"seq",text:a||b});
          return en?.slice(0,40)===(a?r.q:x.q)&&window.ZGrowth?.keyOf?.(en)===x.h;
        });
        const onlyExtra=originals.every(x=>x.similar===1);
        if(g.n<5 && group.n-group.right-failedReviews===originals.length &&
          (weak||week.retryByStep?.[g.step]) && (onlyExtra ?
            originals.length===1 && verifiedFollowUp(week,g,originals[0],reviews) :
            reviews.every(matches)))
          sample={step:g.step,key:g.key,format:g.format};
      }
    }
    if(weak) {
      const {key,n,right}=weak,tip=tips[key],level=typeof key==="number";
      const score=t(right+" of "+n+" correct on the first try.",n+"문제 중 "+right+"문제를 첫 시도에 맞혔어요.");
      if(level&&weak.step){
        const [,en,kr,first,next]=topics[key][weak.format],concept=t(en,kr);
        const goal=t("Step "+key+" · "+concept+". Try one question together.",key+"단계 · "+concept+" 문제를 함께 풀어 보세요.");
        return {goal:goal+" "+score,step:key,topic:weak,action:t(first,next),concept};
      }
      if(weak.step){
        const step=weak.step;
        let name=tip[ko?1:0],action=tip[2];
        if(weak.format==="story3"||weak.format==="mul21Story"){
          name=t(name+" word problems",name+" 문장제");
          action=t("Ask what each number means. Draw the story together before writing an equation.",
            "두 수가 각각 무엇을 뜻하는지 물어보세요. 함께 이야기 속 상황을 그린 뒤 식을 세워 보세요.");
        }else if(weak.format==="divShare"){
          name=t("equal sharing","똑같이 나누기");
          action=t("Go around giving one to each friend. How many does each friend get?",
            "친구들에게 돌아가며 하나씩 나눠 주세요. 한 명이 몇 개 받나요?");
        }else if(weak.format==="divGroups"){
          name=t("making equal groups","묶음 수 구하기");
          action=t("Make one group of the given size. Keep going and count the groups.",
            "정해진 개수만큼씩 묶어 보세요. 모두 몇 묶음인가요?");
        }else if(weak.format==="mulMissing"){
          name=t("missing factor","곱셈식 빈칸 채우기");
          action=t("Add one group at a time until you reach the total. How many groups did you make?",
            "전체 수가 될 때까지 한 묶음씩 더해 보세요. 몇 묶음이 되었나요?");
        }else if(weak.format==="mulGroups"){
          name=t("equal groups","같은 크기의 묶음으로 곱하기");
          action=t("Draw the groups. How many are in each? How many in all?",
            "묶음을 그려 보세요. 한 묶음에 몇 개씩 있고, 모두 몇 개인가요?");
        }else if(weak.format==="mulTimes"){
          name=t("times as many","주어진 수의 몇 배 구하기");
          action=t("Repeat the starting amount the given number of times. How many in all?",
            "처음 수를 주어진 횟수만큼 더해 보세요. 모두 얼마인가요?");
        }else if(step===24&&(key==="add"||key==="sub")){
          name=t("fraction "+name+" with unlike denominators","분모가 다른 분수의 "+name);
          action=t("Draw two equal strips. How can you make the pieces the same size? Find a common denominator first.",
            "같은 길이의 띠 두 개를 그려요. 조각의 크기를 같게 하려면 분모를 어떻게 맞춰야 할까요?");
        }else if(weak.format==="remainder"){
          name=t("remainder","나머지 구하기");
          action=t("Make as many full groups as you can. How many objects are left over?",
            "같은 개수씩 묶을 수 있는 만큼 묶어요. 묶음에 들어가지 못한 물건은 몇 개일까요?");
        }else if(weak.format==="quotient"){
          name=t("quotient","몫 구하기");
          action=t("How many full groups can you make? Count the groups, leaving the extra objects aside.",
            "같은 개수씩 묶어 보세요. 남은 물건은 잠시 두고, 완성한 묶음만 세어 봐요.");
        }else if(weak.format==="fraction"){
          name=t("fraction "+name,"분수의 "+name);
          action=t("Ask what the numerator and denominator tell you. Draw equal parts together.",
            "분자와 분모가 무엇을 뜻하는지 물어보고, 같은 크기로 조각을 나눠 그려 보세요.");
        }else if(weak.format==="decimal"){
          name=t("decimal "+name,"소수의 "+name);
          action=t("Ask what each digit is worth. How many tenths make one whole?",
            "각 자리의 숫자가 어떤 크기인지 물어보세요. 0.1이 몇 개 모이면 1일까요?");
        }
        const concept=weak.format||step===24?(ko?name:name[0].toUpperCase()+name.slice(1)):null;
        const goal=concept?"Step "+step+" · "+concept+". Try one question together."
          :"Step "+step+" · Try one "+name+" question together.";
        return {goal:t(goal,step+"단계 · "+name+" 한 문제를 함께 풀어 보세요.")+" "+score,operation:weak,step,action,concept};
      }
      const task=tip?t("Try 5 "+tip[0]+" questions together.",tip[1]+" 5문제를 함께 풀어 보세요."):
        level?t("Look at one question from Step "+key+" together.",key+"단계 문제 하나를 함께 살펴보세요."):
          t("Revisit one question from Other together.","기타 문제 중 하나를 함께 살펴보세요.");
      return {sample,goal:task+" "+score,operation:tip?weak:undefined,step:level?key:undefined,action:tip?tip[2]:t(
        "Ask what the question asks you to find. Have your child show the first step with a drawing or numbers.",
        "무엇을 구하는 문제인지 물어보고, 풀이의 첫 단계를 그림이나 수로 보여 달라고 해 보세요.")};
    }
    const goal=!ready.length?t("Try a few questions together. We can suggest a focus after 5 answers of the same type.",
      "몇 문제만 같이 풀어 보세요. 같은 유형의 답이 5개 이상이면 연습할 부분을 추천해요."):
      t("Pick one question your child solved and talk through the answer.","아이가 맞힌 문제 중 하나를 골라 풀이를 들어 보세요.");
    return {sample,goal,action:t("Take turns explaining. Ask if there is another way to find the answer.",
      "번갈아 풀이를 설명하고, 다른 방법으로도 답을 구할 수 있는지 물어보세요.")};
  }
  // At most 800 saved answers. One decimal near the ends keeps one success
  // or one miss visible, while perfect and all-missed weeks remain 100 and 0.
  function weeklyRate(right,total){
    const p=100*right/total;
    return p<1||p>99?Math.round(p*10)/10:Math.round(p);
  }
  // Extra practice already contributes to the total. Show its first attempts as a subset.
  function oneMoreResult(week,ko){
    if(week.partial)return "";
    const extra=week.current.filter(r=>r.g==="village" && r.similar===1 &&
      Number.isInteger(r.l) && r.l>=1 && r.l<=27);
    if(!extra.length)return "";
    const score=extra.filter(r=>r.ok===1).length+"/"+extra.length;
    return ko?"복습 뒤 한 문제 더 · 첫 시도 정답 "+score+" (전체에 포함)":
      "One more · "+score+" right first try (included in total)";
  }
  function reviewGain(r,ko){
    const missed=r.tried-r.firstRight;
    if(!r.later)return "";
    if(missed===1)return ko?"그때 놓친 문제는 그 뒤 다른 날에 맞혔어요.":"The missed question was solved on a later day.";
    return ko?"그때 놓친 "+missed+"개 중 "+r.later+"개를 그 뒤 다른 날에 맞혔어요.":
      r.later+" of the "+missed+" missed on that review "+(r.later===1?"was":"were")+" solved on a later day.";
  }
  // 12-23 shapes and fractions are not sums, so the answer log cannot show them. One line for parents, from the activities' own totals.
  function beyond(yards,orders,bakes,trays,books,doors,ko){
    const parts=[];
    if(yards>0)parts.push(ko?"도형(넓이·둘레) 마당 "+yards+"개":"Shapes (area and perimeter): "+yards+(yards===1?" yard built":" yards built"));
    if(orders>0)parts.push(ko?"분수 피자 주문 "+orders+"개":"Fractions: "+orders+(orders===1?" pizza order served":" pizza orders served"));
    if(bakes>0)parts.push(ko?"시계 오븐 피자 "+bakes+"판":"Telling the time: "+bakes+(bakes===1?" pizza baked on time":" pizzas baked on time"));
    if(trays>0)parts.push(ko?"규칙 찾기 토핑 "+trays+"판":"Patterns and rules: "+trays+(trays===1?" tray filled":" trays filled"));
    if(books>0)parts.push(ko?"그래프·평균·백분율 장부 "+books+"장":"Graphs, mean and percent: "+books+(books===1?" page finished":" pages finished"));
    if(doors>0)parts.push(ko?"수직선 골목 문 "+doors+"곳":"Number line: "+doors+(doors===1?" door found":" doors found"));
    return parts.length?(ko?"계산 말고도(누적) · ":"Beyond sums (all time) · ")+parts.join(" · "):"";   // totals, not this week's: said so, under a report of seven days
  }
  function sixth(n,ko,of=6){return ko?of+"단계 중 "+n+"단계 해냄":n+" of "+of+" steps done";}   // the label beside each bar
  window.ZAdventure={coach,clear,ruler,markMean,sumKey,recentMisses,recovered,readReportLog,reportWeek,weeklyFocus,practiceType,freshStory,reviewGain,oneMoreResult,weeklyRate,beyond,sixth};
})();

// weeklySnapshot(rows, key, ko) -> HTML string. Pure: no storage, listeners, links, names or raw question text.
// slip = optional, already escaped name of the commonest slip (slips.js).
// rows = parsed zizzan:log, oldest first ({d:"Y-M-D", ok:0|1, k:"add|sub|mul|div|other"}). key = 14 local day keys, oldest first.
function weeklySnapshot(rows, key, ko, week=ZAdventure.reportWeek(rows,key), focus=ZAdventure.weeklyFocus(week,ko), slip="") {
  var t = function (en, kr) { return ko ? kr : en; };
  var C=week.current, P=week.previous, again=week.retry, MIN=week.minimum;
  var right = function (a) { return a.reduce(function (s, x) { return s + x.ok; }, 0); };
  var pct = ZAdventure.weeklyRate;
  var n=C.length, ok=right(C), pn=P.length, pok=right(P), nd=new Set(C.map(x=>x.d)).size;
  var goal=focus.goal;
  var extra=ZAdventure.oneMoreResult(week,ko);
  // What was done comes before what was not. The activities keep no dates for their steps, so this is all of them, not this week's.
  var acts = {ZYard:t("area","넓이"),ZPizza:t("fractions","분수"),ZClock:t("telling the time","시계"),ZMachine:t("patterns","규칙"),ZOrders:t("graphs","그래프"),ZStreet:t("number line","수직선")};
  var hands = Object.keys(acts).filter(function (k) { return window[k]?.total?.() > 0; });
  var steps = hands.map(function (k) { var c = window[k].done?.().length; return c ? acts[k] + " " + t(c + (c === 1 ? " step" : " steps"), c + "개\u00a0단계") : ""; }).filter(Boolean);
  var cmp = !n ? hands.length
      ? (steps.length ? t("Done so far: ", "지금까지 해 본 것: ") + steps.join(", ") + "." : t("Hands-on maths, like area and fractions, is counted below.", "넓이·분수처럼 손으로 하는 수학은 바로 아래에 있어요.")) +
        "<br>" + t("No quick sums recorded in the last 7 days.", "최근 7일에는 빠른 셈 기록이 없어요.")
      : t("No sums answered in the last 7 days.", "최근 7일 동안 푼 계산 문제가 없어요.")
    : week.damaged ? t("We don't compare weeks when some answers are unreadable.", "일부 답을 읽을 수 없어 두 주의 결과를 비교하지 않았어요.")
    : week.partial ? t("These figures cover the latest 800 saved answers. Some days may be missing, so the two periods aren’t compared.",
        "저장된 최근 800개 응답 기준이에요. 빠진 날이 있을 수 있어 그 전 7일과 비교하지 않아요.")
    : week.limited ? t("Only the latest 800 answers are saved. The previous 7 days may be incomplete, so there’s no comparison.",
        "최근 800개 응답만 저장돼요. 그 전 7일의 기록이 일부 빠졌을 수 있어 비교하지 않아요.")
    : week.canCompare ? t("Last 7 days " + pct(ok, n) + "% of " + n + " answers right first try. Previous 7 days " + pct(pok, pn) + "% of " + pn + ". Question types and levels differ so treat this as a rough guide.",
        "최근 7일은 " + n + "문제 중 " + pct(ok, n) + "%, 그 전 7일은 " + pn + "문제 중 " + pct(pok, pn) + "%를 첫 시도에 맞혔어요. 문제 유형과 단계가 달라 참고만 해 주세요.")
    : t("Not enough answers to compare with the previous 7 days. That needs " + MIN + " or more in each week.",
        "그 전 7일과 비교하기엔 기록이 부족해요. 각 주에 " + MIN + "문제 이상 필요해요.");
  var retry = again.tried ? t("First review per question in the last 7 days · " + again.firstRight + " of " + again.tried + " correct.",
    "최근 7일 안의 문제별 첫 복습 정답 · " + again.tried + "개 중 " + again.firstRight + "개") :
    again.unmatched ? t("Review activity was recorded. No first review could be matched to an earlier mistake.",
      "복습은 기록됐어요. 원래 오답과 첫 복습을 연결해 확인할 수 없었어요.") :
    t("No later-day retries recorded yet.", "다른 날 다시 푼 기록이 아직 없어요.");
  if(again.later)retry+="<br>"+ZAdventure.reviewGain(again,ko);
  if(again.tried&&again.unmatched)retry+="<br>"+t("Only matched questions count toward this result.",
    "이전 날짜의 오답과 연결된 문제만 집계했어요.");
  var tile = function (v, label) { return "<div><b>" + v + "</b><span>" + label + "</span></div>"; };
  // One bar per operation, best first, so a parent sees the strong and the weak one without reading.
  var names = {add:t("Addition","덧셈"),sub:t("Subtraction","뺄셈"),mul:t("Multiplication","곱셈"),div:t("Division","나눗셈")};
  var bars = Object.keys(names).map(function (k) {
    var a = C.filter(function (x) { return x.k === k; });
    return {k:k, n:a.length, ok:right(a)};
  }).filter(function (b) { return b.n >= 3; }).sort(function (a, b) { return b.ok/b.n - a.ok/a.n || b.n - a.n; });
  var skills = bars.length ? '<div class="zw-skills" role="list">' + bars.map(function (b) {
    var share = Math.round(100*b.ok/b.n);
    return '<div role="listitem"' + (share < 80 ? ' class="low"' : "") + '><span>' + names[b.k] + '</span><i aria-hidden="true"><i style="width:' + share + '%"></i></i><b>' + b.ok + "/" + b.n + "</b></div>";
  }).join("") + "</div>" : "";
  var talk = "", sample = week.pick;
  if (sample && !week.limited) {
    var title, evidence, question;
    if (again.solvedPick) {
      // The Family guide keeps the worked examples. A free report celebrates the operation.
      var operation = names[{"+":"add","−":"sub","×":"mul","÷":"div"}[sample.sum.split(" ")[1]]];
      title = t("Solved on another day", "다시 해냈어요");
      evidence = t("Your child tried the " + operation.toLowerCase() + " problem again and got it right.",
        "지난번에 놓친 " + operation + " 문제를 다른 날 다시 풀어 맞혔어요.");
      question = t("Can you show the pup how you solved it this time?", "이번에는 어떻게 풀었는지 강아지에게 알려 줄래?");
    } else {
      evidence = sample.sum + t(" · first pick ", " · 첫 선택 ") + sample.pick;
      if (sample.corrected) {
        title = t("Solved after a hint", "힌트 뒤에 풀었어요");
        evidence += t(" → next pick " + sample.answer + " (correct)", " → 다시 골라 정답 " + sample.answer);
        question = t("Which part of the hint helped you?", "힌트에서 어떤 부분이 도움이 됐어?");
      } else {
        title = t("Talk it through together", "함께 이야기해요");
        evidence += t(" · answer ", " · 정답 ") + sample.answer;
        question = window.ZSlips?.coach?.(sample.sum, sample.pick, ko);
      }
    }
    var escapeText = function (s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); };
    if (question) talk = '<div class="zw-coach" data-noko><b>' + title + '</b><div>' + escapeText(evidence) +
      '</div><p>“' + escapeText(question) + '”</p></div>';
  }
  var fold = !week.damaged && !week.partial, small =
    (extra ? '<div class="zw-cmp">' + extra + "</div>" : "") +
    (n && !week.limited ? '<div class="zw-cmp"><b>' + t("Missed questions retried on another day", "다른 날 다시 푼 오답") + '</b><br>' + retry + "</div>" : "") +
    (n ? '<div class="zw-cmp">' + cmp + "</div>" : "");
  return '<section class="z-week"' + (ko ? ' lang="ko"' : "") + ' aria-label="' + t("Last 7 days", "최근 7일") + '">' +
    '<div class="zw-h" role="heading" aria-level="3">' + t("Last 7 days at a glance", "최근 7일 한눈에 보기") + "</div>" +
    (n ? '<div class="zw-tiles">' + tile(n, week.partial?t("saved answers","저장된 응답"):t("answers", "응답 수")) +
    tile(n >= MIN ? pct(ok, n) + "%" : n ? ok + "/" + n : "–", t("right first try", "첫 시도 정답")) +
    tile((week.partial && nd<7 ? "≥" : "") + nd + "/7", t("practice days", "연습한 날")) + "</div>" : '<p class="zw-none">' + cmp + "</p>") +
    skills +
    '<div class="zw-goal"><b>' + t("Next small goal", "다음 작은 목표") + "</b><div>" + goal + "</div>" + (slip && n ? '<div class="zw-slip">' + t("Seen at least twice · ", "두 번 이상 나온 유형 · ") + slip + "</div>" : "") + "</div>" +
    talk +
    (fold && small ? '<details class="zw-more"><summary>' + t("More about this week", "이번 주 자세히 보기") + "</summary>" + small + "</details>" : small) +
    '<div class="zw-note">' + (n && n < 20 ? t("Only " + n + (n === 1 ? " answer" : " answers") + " so far. The rate says more after about 20.", "아직 " + n + "문제예요. 20문제쯤 쌓이면 정답률을 더 믿을 수 있어요.") + "<br>" : "") + t("Practice feedback only, not a school assessment.", "연습 기록이며 학교 평가가 아니에요.") + "</div></section>";
}
