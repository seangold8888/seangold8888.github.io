/* Small, local visual prompts. No continuous animation or canvas loop. */
(() => {
  "use strict";
  function clear() { document.getElementById("fetchHelp")?.remove(); }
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
    window.ZMathHint.show(body,hint);
    box.append(body);
    document.getElementById("vHint").before(box);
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
  const dayKey = d => typeof d === "string" ? d.replace(/-0(?=\d)/g,"-") : "";
  const valid = x => x && (x.ok===0 || x.ok===1) && typeof x.d==="string" && x.moved!==false;
  const stepOf = r => Number.isInteger(r.l)&&r.l>=1&&r.l<=27&&
    ["pups","time-defenders","village","tryout","wish"].includes(r.g) ? r.l : undefined;
  function retrySummary(rows,days,prior,byStep) {
    const missed=new Map(), results=new Map();
    for(const x of rows){
      if(!valid(x))continue;
      const d=dayKey(x.d);
      if(!days.has(d)&&!prior.has(d))continue;
      // Only a verified, printable formula is safe as an example. Older text snippets can be truncated.
      const formula=sumKey(x.q);
      // A number sequence can be all digits in Korean and a sentence in English.
      const id=Number.isInteger(x.h)&&x.h>=0&&x.h<=0xffffffff?x.h:null;
      const key=id??(formula ? window.ZGrowth?.keyOf?.(formula)??formula.replace(/\s/g,"") : null);
      if(key===null)continue;
      const stamp=d.replace(/-(\d)(?=-|$)/g,"-0$1"), before=missed.get(key);
      if(before && stamp<before.stamp)continue;
      if(before && stamp>before.stamp){
        // The first answer on each later day resolves or renews the miss. Keep one outcome per task.
        if(days.has(d))results.set(key,{ok:x.ok,formula,step:before.step});
        if(x.ok)missed.delete(key);
      }
      if(!x.ok){
        // Village reviews have no level. Keep the original skill across an unsuccessful retry.
        const step=stepOf(x)??before?.step;
        missed.set(key,{stamp,step});
      }
    }
    if(byStep)for(const r of results.values())if(r.step){
      const count=byStep[r.step]||(byStep[r.step]={tried:0,right:0});
      count.tried++;count.right+=r.ok;
    }
    const wins=[...results.values()].filter(x=>x.ok);
    return {tried:results.size,right:wins.length,examples:wins.map(x=>x.formula).filter(Boolean)};
  }
  function recovered(rows,days,prior) {
    return retrySummary(rows,days,prior).examples;
  }
  function reportWeek(rows,keys) {
    const raw=Array.isArray(rows)?rows.slice(-800):[], range=Array.isArray(keys)?keys.slice(-14).map(dayKey):[];
    const days=new Set(range.slice(-7)),prior=new Set(range.slice(0,-7)),minimum=8;
    const log=raw.filter(valid).map(x=>({...x,d:dayKey(x.d)}));
    const current=log.filter(x=>days.has(x.d)),previous=log.filter(x=>prior.has(x.d));
    const partial=raw.length>=800 && days.has(log[0]?.d);
    const limited=partial || (raw.length>=800 && prior.has(log[0]?.d));
    const retryByStep={};
    return {current,previous,partial,limited,minimum,retry:retrySummary(log,days,prior,retryByStep),retryByStep,
      canCompare:!limited && current.length>=minimum && previous.length>=minimum};
  }
  // The guide and the pup's wish should model the same skill without replaying a saved prompt.
  function practiceType(skill){
    if(!skill)return;
    const arithmetic={
      6:{add:"teenAdd",sub:"teenSub"},7:{add:"twoOne",sub:"twoOne"},8:{add:"twoTwo",sub:"twoTwo"},
      9:{add:"carry"},10:{sub:"borrow"},11:{add:"carry2"},12:{sub:"borrow2"},
      13:{mul:"mulFact"},14:{mul:"mulFact"},15:{add:"add3",sub:"sub3"},16:{div:"divFact"},
      17:{mul:"mul21"},18:{div:skill.format==="remainder"?"divRem":"divQuot"},20:{mul:"mul22",div:"div2"},
      21:skill.format==="decimal"?{add:"decAddSub",sub:"decAddSub"}:{add:"fracAddSame",sub:"fracSubSame"},
      24:{add:"fracAddDiff",sub:"fracSubDiff"},
      25:{mul:skill.format==="decimal"?"decMul":"fracMul"},
      26:{div:skill.format==="decimal"?"decDiv":"fracDiv"}
    };
    return arithmetic[skill.step]?.[skill.key];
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
    const groups=new Map(),details=new Map();
    function count(map,id,key,r,step,format) {
      const g=map.get(id)||{key,n:0,right:0,step,format};
      g.n++;g.right+=r.ok;map.set(id,g);
    }
    for(const r of rows){
      const arithmetic=typeof r.k==="string" && Object.prototype.hasOwnProperty.call(tips,r.k);
      if(selected&&(!arithmetic||!selected.includes(r.k)))continue;
      const step=stepOf(r),key=arithmetic?r.k:step||"other";
      count(groups,key,key,r);
      if(!arithmetic||!step)continue;
      // These steps mix fractions and decimals for the very same operation.
      // Retain the format only. Never put a saved question in the recommendation.
      let format="";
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
    if(weak) {
      const {key,n,right}=weak,tip=tips[key],level=typeof key==="number";
      const score=t(right+" of "+n+" correct on the first try.",n+"문제 중 "+right+"문제를 첫 시도에 맞혔어요.");
      if(weak.step){
        const step=weak.step;
        let name=tip[ko?1:0],action=tip[2];
        if(step===24&&(key==="add"||key==="sub")){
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
        return {goal:t("Step "+step+" · Try one "+name+" question together.",
          step+"단계 · "+name+" 한 문제를 함께 풀어 보세요.")+" "+score,operation:weak,step,action};
      }
      const task=tip?t("Try 5 "+tip[0]+" questions together.",tip[1]+" 5문제를 함께 풀어 보세요."):
        level?t("Look at one question from Step "+key+" together.",key+"단계 문제 하나를 함께 살펴보세요."):
          t("Revisit one question from Other together.","기타 문제 중 하나를 함께 살펴보세요.");
      return {goal:task+" "+score,operation:tip?weak:undefined,step:level?key:undefined,action:tip?tip[2]:t(
        "Ask what the question asks you to find. Have your child show the first step with a drawing or numbers.",
        "무엇을 구하는 문제인지 물어보고, 풀이의 첫 단계를 그림이나 수로 보여 달라고 해 보세요.")};
    }
    const goal=!ready.length?t("Try a few questions together. We can suggest a focus after 5 answers of the same type.",
      "몇 문제만 같이 풀어 보세요. 같은 유형의 답이 5개 이상이면 연습할 부분을 추천해요."):
      t("Pick one question your child solved and talk through the answer.","아이가 맞힌 문제 중 하나를 골라 풀이를 들어 보세요.");
    return {goal,action:t("Take turns explaining. Ask if there is another way to find the answer.",
      "번갈아 풀이를 설명하고, 다른 방법으로도 답을 구할 수 있는지 물어보세요.")};
  }
  window.ZAdventure={coach,clear,ruler,markMean,sumKey,recovered,reportWeek,weeklyFocus,practiceType};
})();

// weeklySnapshot(rows, key, ko) -> HTML string. Pure: no storage, listeners, links, names or question text.
// rows = parsed zizzan:log, oldest first ({d:"Y-M-D", ok:0|1, k:"add|sub|mul|div|other"}). key = 14 local day keys, oldest first.
function weeklySnapshot(rows, key, ko, week=ZAdventure.reportWeek(rows,key), focus=ZAdventure.weeklyFocus(week,ko)) {
  var t = function (en, kr) { return ko ? kr : en; };
  var C=week.current, P=week.previous, again=week.retry, MIN=week.minimum;
  var right = function (a) { return a.reduce(function (s, x) { return s + x.ok; }, 0); };
  var pct = function (a, b) { return Math.round(100 * a / b); };
  var n=C.length, ok=right(C), pn=P.length, pok=right(P), nd=new Set(C.map(x=>x.d)).size;
  var goal=focus.goal;
  var cmp = !n ? t("No practice recorded in the last 7 days.", "최근 7일 동안 연습 기록이 없어요.")
    : week.partial ? t("These figures cover the latest 800 saved answers. Some days may be missing, so the two periods aren’t compared.",
        "저장된 최근 800개 응답 기준이에요. 빠진 날이 있을 수 있어 그 전 7일과 비교하지 않아요.")
    : week.limited ? t("Only the latest 800 answers are saved. The previous 7 days may be incomplete, so there’s no comparison.",
        "최근 800개 응답만 저장돼요. 그 전 7일의 기록이 일부 빠졌을 수 있어 비교하지 않아요.")
    : week.canCompare ? t("Last 7 days " + pct(ok, n) + "% of " + n + " answers right first try. Previous 7 days " + pct(pok, pn) + "% of " + pn + ". Question types and levels differ so treat this as a rough guide.",
        "최근 7일은 " + n + "문제 중 " + pct(ok, n) + "%, 그 전 7일은 " + pn + "문제 중 " + pct(pok, pn) + "%를 첫 시도에 맞혔어요. 문제 유형과 단계가 달라 참고만 해 주세요.")
    : t("Not enough answers to compare with the previous 7 days. That needs " + MIN + " or more in each week.",
        "그 전 7일과 비교하기엔 기록이 부족해요. 각 주에 " + MIN + "문제 이상 필요해요.");
  var retry = again.tried ? t(again.right + " of " + again.tried + " correct on the first try.",
    again.tried + "개 중 " + again.right + "개를 첫 시도에 맞혔어요.") :
    t("No later-day retries recorded yet.", "다른 날 다시 푼 기록이 아직 없어요.");
  var tile = function (v, label) { return "<div><b>" + v + "</b><span>" + label + "</span></div>"; };
  return '<section class="z-week"' + (ko ? ' lang="ko"' : "") + ' aria-label="' + t("Last 7 days", "최근 7일") + '">' +
    '<div class="zw-h" role="heading" aria-level="3">' + t("Last 7 days at a glance", "최근 7일 한눈에 보기") + "</div>" +
    '<div class="zw-tiles">' + tile(n, week.partial?t("saved answers","저장된 응답"):t("answers", "푼 문제")) +
    tile(n >= MIN ? pct(ok, n) + "%" : n ? ok + "/" + n : "–", t("right first try", "첫 시도 정답")) +
    tile((week.partial && nd<7 ? "≥" : "") + nd + "/7", t("practice days", "연습한 날")) + "</div>" +
    (n ? '<div class="zw-cmp"><b>' + t("Missed questions retried on another day", "다른 날 다시 푼 오답") + '</b><br>' +
      retry + (again.tried ? " " + t("Each question counts once.", "같은 문제는 한 번만 세요.") : "") + "</div>" : "") +
    '<div class="zw-goal"><b>' + t("Next small goal", "다음 작은 목표") + "</b><div>" + goal + "</div></div>" +
    '<div class="zw-cmp">' + cmp + "</div>" +
    '<div class="zw-note">' + t("Practice feedback only, not a school assessment.", "연습 기록이며 학교 평가가 아니에요.") + "</div></section>";
}
