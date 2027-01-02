/* One step, not the result. The two quiz cards and Number Fetch use the
   same problem. The original math text survives translation in text or ko. */
(() => {
  "use strict";
  const t = (en, ko) => document.documentElement.lang === "ko" ? ko : en;
  const clue = (en, ko, line = "") => ({tip:t(en,ko), line});

  // Save only the curriculum kind and numeric parts needed for a later clue.
  // Imported backups can contain stale or damaged values, so filter on read too.
  function model(problem) {
    const type=problem?.type;
    if (typeof type!=="string" || !/^[A-Za-z][A-Za-z0-9]{0,24}$/.test(type)) return;
    const v=problem.visual || problem.raw?.visual;
    if (!v) return {type};
    const visual={};
    for (const name of ["a","b","total","size","count","left","den","num","per"]) {
      if (Number.isSafeInteger(v[name]) && v[name]>=0 && v[name]<=1000000) visual[name]=v[name];
    }
    if (v.op==="+" || v.op==="−") visual.op=v.op;
    return {type,visual};
  }

  function frame(a, b, mode) {
    if (!Number.isInteger(a) || !Number.isInteger(b) || a<0 || b<0 || a+b>20) return null;
    const hint = mode === "add" ? clue("Count both sets of balls.", "두 색 공을 모두 세어 봐요.", a+" + "+b)
      : mode === "sub" ? clue("Count the balls without a cross.", "줄을 긋지 않은 공을 세어 봐요.", (a+b)+" − "+b)
      : clue("How many empty spots?", "빈칸이 몇 개일까요?", a+" + ? = "+(a+b));
    hint.frame = {a,b,mode};
    return hint;
  }

  function tens(n) {
    if (n<10 || n>100) return null;
    const count=Math.floor(n/10), ones=n%10;
    const label=t(count+(count===1?" ten":" tens")+(ones?" and "+ones+(ones===1?" one":" ones"):""),
      "10개씩 "+count+"묶음"+(ones?", 낱개 "+ones+"개":""));
    const help=ones ? clue("Count by tens, then add the ones.", "10씩 센 뒤 낱개를 더해요.", label)
      : clue("Count by tens.", "10씩 세어 봐요.", label);
    help.tens={count,ones};
    return help;
  }

  function simple(a, op, b, answer) {
    if (op === "+" || op === "−") {
      const plus = op === "+";
      if ((plus ? a+b : a-b) !== answer || answer < 0) return null;
      if (Math.max(a,answer) <= 20) {
        const help=frame(plus?a:answer,b,plus?"add":"sub");
        if (help && plus && a<10 && b<10 && answer>10)
          help.tip=t("How many more does "+a+" need to make 10?",a+"에 몇 개를 더하면 10이 될까요?");
        if (help && !plus && a>10 && answer<10 && b<10)
          help.tip=t("How many can you take from "+a+" to get to 10?",a+"에서 먼저 몇 개를 빼면 10이 될까요?");
        return help;
      }
      const tens = b - b%10;
      if (tens && b%10) return clue("Separate the ones.", "일의 자리를 따로 떼어 계산해요.", a+" "+op+" "+tens+" "+op+" "+b%10);
      if (!tens && a%10 && (plus ? a%10+b>10 : a%10<b)) {
        const step = plus ? 10-a%10 : a%10;
        return clue("Stop at a ten first.", "먼저 10의 배수를 만들어요.", a+" "+op+" "+step+" "+op+" "+(b-step));
      }
      return clue("Check with the opposite operation.", "반대 계산으로 확인해요.", "? "+(plus?"−":"+")+" "+b+" = "+a);
    }
    if (op === "×" && a*b === answer) {
      if (!a || !b) return clue("How many in zero groups?", "묶음이 하나도 없으면 몇 개일까요?");
      if (a===1 || b===1) return clue("Think of just one group.", "한 묶음에 몇 개일까요?");
      // As in the group pictures, a is the size of each group and b is the count.
      if (b<=4) return clue("Add equal groups.", "같은 크기의 묶음을 더해요.", Array(b).fill(a).join(" + "));
      const split = b>10 && b%10 ? b-b%10 : Math.floor(b/2);
      return clue("Multiply each pair first, then add.", "괄호 안의 곱을 먼저 구한 뒤 더해요.",
        "("+a+" × "+split+") + ("+a+" × "+(b-split)+")");
    }
    if (op === "÷" && b && a/b === answer) return clue("Which factor is missing?", "곱셈으로 확인해요.", b+" × ? = "+a);
    return null;
  }

  // Two-digit sums and times tables get a picture as well as the written step.
  function drawn(help, a, op, b) {
    if (!help || help.frame || help.tens || help.groups) return help;
    if (op==="+" && a>0 && b>0 && a+b<=100 || op==="−" && a<100 && b>0 && b<=a) {
      help.base={a,b,op};
      // Checking backwards does not match the blocks. Count what the picture shows.
      if (help.line.startsWith("?")) {
        help.tip=op==="+" ? t("Count the sticks by tens, then the squares.","막대는 10씩 세고 네모를 더 세어 봐요.")
          : t("Count only what is not crossed out.","줄을 긋지 않은 것만 세어 봐요.");
        help.line=a+" "+op+" "+b;
      }
    }
    else if (op==="×" && a>1 && b>1 && a<10 && b<10) help.array={a,b};
    return help;
  }

  const equation = /^(\d{1,5})\s*([+−×÷])\s*(\d{1,5})(?:\s*=\s*\?)?$/;
  const normalize = text => text.trim().replace(/□/g,"?").replace(/-/g,"−").replace(/=$/,"=?");
  function hint(p) {
    const text = p?.ko || p?.text || p?.q;
    if (typeof text !== "string" || text.length>150) return null;
    const q = normalize(text), pair = equation.exec(q);
    const type = p.type || p.raw?.type, v = p.visual || p.raw?.visual || {};
    const answer = pair ? p.answer : Number(p.answer);
    if (!q || !Number.isSafeInteger(answer) || answer<0) return null;
    // Two saved equations can have the same answer but need different pictures.
    if (pair) for (const other of [p.q,p.text]) {
      if (other == null || other === text) continue;
      if (typeof other !== "string" || other.length>150) return null;
      const shown = equation.exec(normalize(other));
      if (shown && (+shown[1]!==+pair[1] || shown[2]!==pair[2] || +shown[3]!==+pair[3])) return null;
    }
    // A division fact with the sharing model asks for the amount in each bowl.
    if (pair && type==="divFact" && verifiedGroups(p,type,q))
      return clue("How many per group? Check by multiplying.", "한 묶음에 몇 개일까요? 곱해서 확인해요.", "? × "+pair[3]+" = "+pair[1]);
    if (pair) return drawn(simple(+pair[1],pair[2],+pair[3],answer),+pair[1],pair[2],+pair[3]);
    const hole = /^(\d+)\s*([+×])\s*\?\s*=\s*(\d+)$/.exec(q);
    if (hole) {
      const a=+hole[1], total=+hole[3];
      if (hole[2]==="+" && a+answer===total && total<=20) return frame(a,answer,"missing");
      // Step 14 asks for a missing factor before division appears in step 16.
      // Start with a single group. A nearby wrong choice can show a child's own grouping.
      if (hole[2]==="×" && type==="mulMissing") {
        if (a<2 || a>9 || answer<2 || answer>9 || a*answer!==total ||
            (v.size!==undefined && v.size!==a) || (v.count!==undefined && v.count!==answer)) return null;
        const h=clue("Count in equal groups until you reach the total.", "한 묶음씩 더해 전체 수가 될 때까지 세어 봐요.");
        h.groups={size:a,count:1};
        return h;
      }
      if (hole[2]==="×" && a && a*answer===total) return clue("How many equal groups?", "몇 묶음이 될까요?", total+" ÷ "+a);
    }
    // Read original operands instead of extracting numbers from a translated sentence.
    const nums = (q.match(/\d+/g)||[]).map(Number);
    const [a,b,c,d,e] = nums;
    switch(type) {
      case "join": case "split": case "split10": {
        // An old saved frame may have the same answer but entirely different counters.
        if (!Number.isInteger(v.a) || !Number.isInteger(v.total) || v.a<1 || v.a>=v.total || v.total>20) return null;
        if (type==="join") {
          if (!/^(?:\d+[와과] \d+[을를] 모으면 \?|\d+ and \d+ make \?)$/.test(q) ||
              a!==v.a || a+b!==v.total || answer!==v.total) return null;
          return frame(a,b,"add");
        }
        if (type==="split10" && v.total!==10) return null;
        const korean=/^\d+[은는] \d+[과와] \?$/.test(q);
        if (!korean && !/^\d+ and \? make \d+\.?$/.test(q)) return null;
        if ((korean?b:a)!==v.a || (korean?a:b)!==v.total || v.total-v.a!==answer) return null;
        return frame(v.a,answer,"missing");
      }
      case "three": {
        const signs=/^\d{1,3}\s*([+−])\s*\d{1,3}\s*([+−])\s*\d{1,3}(?:\s*=\s*\?)?$/.exec(q);
        if (!signs || a+(signs[1]==="+"?b:-b)+(signs[2]==="+"?c:-c)!==answer) return null;
        return clue("Start on the left.", "왼쪽부터 차례대로 계산해요.", "("+a+" "+signs[1]+" "+b+")");
      }
      case "story3": return drawn(simple(v.a,v.op,v.b,answer),v.a,v.op,v.b);
      case "mulGroups": case "mulTimes": case "mul21Story":
      case "divGroups": case "divShare": {
        const groups=verifiedGroups(p,type,q);
        if (!groups) return null;
        if (groups.mode==="share") return clue("How many per friend? Check by multiplying.",
          "한 명이 받는 수는 얼마일까요? 곱해서 확인해요.", "? × "+groups.count+" = "+a);
        if (groups.mode==="pack") return clue("How many groups make the total?",
          "몇 묶음을 모으면 전체 수가 될까요?", groups.size+" × ? = "+a);
        return drawn(clue("Multiply the group size by the number of groups.", "한 묶음의 수에 묶음 수를 곱해요.", groups.size+" × "+groups.count),groups.size,"×",groups.count);
      }
      case "divQuot": case "divRem": {
        const groups=q.startsWith("How many full groups of ");
        if (nums.length!==2 || !(type==="divQuot"?/몫|quotient|full groups/:/나머지|remainder/).test(q)) return null;
        const total=groups?b:a, size=groups?a:b;
        if (!size || v.size!==size || v.size*v.count+v.left!==total || v.left<0 || v.left>=size ||
            (type==="divQuot"?v.count:v.left)!==answer) return null;
        return type==="divQuot" ? clue("Count full groups only.", "가득 찬 묶음만 세어요.", "("+size+" × ?) + "+v.left+" = "+total)
          : clue("Subtract the number in all full groups from the total.", "전체에서 묶음에 들어간 수를 빼요.", total+" − ("+size+" × "+v.count+")");
      }
      case "evenPick": return clue("Even numbers end in one of these digits.", "짝수의 끝자리를 살펴봐요.", "0 · 2 · 4 · 6 · 8");
      case "oddPick": return clue("Odd numbers end in one of these digits.", "홀수의 끝자리를 살펴봐요.", "1 · 3 · 5 · 7 · 9");
      case "bigger": case "smaller": return clue("Compare tens first, then ones.", "십의 자리, 일의 자리 순으로 비교해요.");
      case "biggest2": return clue("Put the biggest digit in the tens place.", "가장 큰 숫자를 십의 자리에 놓아요.");
      case "smallest2": return clue("Start with the smallest nonzero digit.", "0이 아닌 가장 작은 숫자부터 놓아요.");
      case "nextNum": case "prevNum": case "tenMore": case "hundred": {
        if (type==="hundred" && a===10 && b===10 && answer===100) return tens(answer);
        const en=/more than|less than/.test(q);
        const start=en?b:a, step=en?a:b;
        const up=/큰|more than/.test(q), down=/작은|less than/.test(q);
        if (up===down || ![1,10].includes(step) || start+(up?step:-step)!==answer) return null;
        const line=start+(up?" + ":" − ")+step;
        return step===10 ? clue("Count one ten forward or back.", "10만큼 앞으로 또는 뒤로 가요.",line)
          : clue("Count one step forward or back.", "1만큼 앞으로 또는 뒤로 가요.",line);
      }
      case "seq": return clue("Count forward by ones.", "1씩 커지는 순서로 세어요.");
      case "boxes": return clue("Look at the tens digit.", "십의 자리를 찾아요.");
      case "leftover": return clue("Look at the ones digit.", "일의 자리를 찾아요.");
      case "tensCount": case "tensOnes": case "readKor": case "readSino":
        return tens(answer);
      case "placeDigit": case "bigDigit": {
        // Grouping by a thousand asks for a count, not the digit at a named place.
        const groups=/^(\d+)(?:[은는] (10000?)이 \?개| is how many (10000?)s\?)$/.exec(q);
        const shown=/^How many groups of (10000?) make (\d+)\?$/.exec(q);
        if(groups||shown){
          const unit=Number(shown?shown[1]:groups[2]||groups[3]),total=shown?b:a;
          if(type!=="bigDigit"||answer<2||answer>9||unit*answer!==total)return null;
          return clue("Count equal groups to reach the total.",unit+"씩 묶어서 전체 수를 만들어요.",unit+" × ? = "+total);
        }
        return clue("Start at the ones place on the right.", "오른쪽 일의 자리부터 세어 봐요.", String(a).split("").join("  "));
      }
      case "fracCount": {
        const bottom=q.includes("/?"), {den,num}=v;
        const h=bottom ? clue("Count all equal parts.", "똑같이 나눈 전체 조각 수를 세어요.")
          : clue("Count the pieces you have.", "고른 조각의 수를 세어요.");
        if (den===undefined && num===undefined) return h; // Older reviews may lack a model.
        if (!Number.isInteger(den) || !Number.isInteger(num) || den<2 || den>9 || num<1 || num>=den ||
            (bottom?den:num)!==answer || !q.includes("?") || !q.includes("/")) return null;
        // Both languages ask for a unit fraction, a denominator or the number of chosen parts.
        const forms=bottom ? (num===1?[[den,1]]:[[den,num,num]]) :
          [[1,den,num,den],[num,1,den,den],[num,den,1,den]];
        if (!forms.some(f=>f.length===nums.length && f.every((x,i)=>x===nums[i]))) return null;
        h.groups={size:0,count:den,selected:num};
        return h;
      }
      case "fracOf": {
        const {den,num,per}=v, total=den*per;
        if (![den,num,per].every(Number.isInteger) || den<2 || den>6 || num<1 || num>=den ||
            per<2 || per>9 || per*num!==answer || nums.length!==3 || !q.includes(num+"/"+den) ||
            !(a===total && b===num && c===den || a===num && b===den && c===total)) return null;
        const h=clue("Split equally. Take as many groups as the top number.", "똑같이 나눈 뒤 분자만큼 묶음을 모아요.");
        h.groups={size:per,count:den,selected:num};
        return h;
      }
      case "fracSubSame": case "fracAddSame": case "fracAddDiff": case "fracSubDiff": {
        const plus=q.includes("+");
        if (!/^\d+\/\d+\s*[+−]\s*\d+\/\d+\s*=\s*\?\/\d+$/.test(q) || plus!==type.startsWith("fracAdd") ||
            e<2 || e>24 || !b || !d || e%b!==0 || e%d!==0 || a<1 || c<1 || a>=b || c>=d) return null;
        if (type.endsWith("Same")) {
          if (b!==d || b!==e || (plus?a+c:a-c)!==answer) return null;
          return plus ? clue("Add just the numerators.", "분자끼리 더해요.", a+" + "+c)
            : clue("Subtract just the numerators.", "분자끼리 빼요.", a+" − "+c);
        }
        const left=a*(e/b), right=c*(e/d);
        if ((plus?left+right:left-right)!==answer) return null;
        const h=clue("Use the same size pieces.", "조각의 크기를 같게 만들어요.",
          left+"/"+e+(plus?" + ":" − ")+right+"/"+e);
        h.parts={a,b,c,d,unit:e};
        return h;
      }
      case "fracReduce": {
        if (!/^\d+\/\d+\s*=\s*\?\/\d+$/.test(q) || !b || !c || b%c || a/(b/c)!==answer) return null;
        const by=b/c;
        return clue("Divide the top and bottom by "+by+".", "분자와 분모를 모두 "+by+(by===3?"으로":"로")+" 나눠요.", a+" ÷ "+by);
      }
      case "fracMul":
        if (!/^\d+\/\d+\s*×\s*\d+(?:\s*=\s*\?)?$/.test(q) || !b || a*c!==b*answer) return null;
        return clue("Find one part first.", "한 조각의 크기부터 구해요.", "("+c+" ÷ "+b+") × "+a);
      case "fracDiv":
        if (!/^\d+\s*÷\s*(?:\d+\/\d+|\(\d+\/\d+\))(?:\s*=\s*\?)?$/.test(q) || !b || !c || a*c!==b*answer) return null;
        return clue("Multiply by the reciprocal.", "나누는 분수를 뒤집어 곱해요.", a+" × "+c+"/"+b);
      case "decAddSub": return clue("Count tenths.", "0.1이 몇 개인지 계산해요.", b+(q.includes("+")?" + ":" − ")+d);
      case "decMul": return clue("Multiply as whole numbers, then divide by 10.", "자연수로 곱한 다음 10으로 나눠요.", "("+ (10*a+b)+" × "+c+") ÷ 10");
      case "decDiv": return clue("Multiply both numbers by 10.", "두 수에 똑같이 10을 곱해요.");
      case "mixMul": case "mixDiv":
        return clue("Do this part first.", "곱셈이나 나눗셈부터 계산해요.", b+(type==="mixMul"?" × ":" ÷ ")+c);
      case "mixParen": return clue("Work inside the brackets first.", "괄호 안부터 계산해요.", q.split(")")[0]+")");
      case "factorCount": return clue("Find factor pairs. Count each different number once.", "곱셈 짝을 찾고 서로 다른 수를 한 번씩 세어요.", "? × ? = "+a);
      case "gcd": return clue("Find the largest number that divides both.", "두 수를 나누어떨어지게 하는 가장 큰 수를 찾아요.");
      case "lcm": return clue("Skip-count by each number. Find the first match.", "두 수의 배수 중 처음 겹치는 수를 찾아요.");
      case "average": return clue("Add the numbers, then divide by how many.", "모두 더한 후 개수로 나눠요.", "("+nums.join(" + ")+") ÷ "+nums.length);
      case "percentOf": return clue("Percent means out of 100.", "퍼센트는 100분의 몇이에요.", a+" × "+b+" ÷ 100");
      case "percentWhat": {
        const en=q.includes("% of "), part=en?a:b, whole=en?b:a;
        if (!whole || part*100!==answer*whole) return null;
        return clue("Divide the part by the whole, then multiply by 100.", "부분을 전체로 나누고 100을 곱해요.", part+" ÷ "+whole+" × 100");
      }
      case "ratioShare": {
        const small=/작은|smaller/.test(q), big=/큰|bigger|larger/.test(q);
        if (!b || !c || small===big) return null;
        const parts=small?Math.min(b,c):Math.max(b,c);
        if (a/(b+c)*parts!==answer) return null;
        if (parts===1) return clue("Find the size of one share.", "한 몫의 크기를 구해요.", a+" ÷ ("+b+" + "+c+")");
        return clue("Find one share, then take "+parts+".", "한 몫을 구한 뒤 "+parts+"배 해요.",
          a+" ÷ ("+b+" + "+c+") × "+parts);
      }
      case "ratioMissing": {
        const right=q.endsWith("?"), base=right?a:b, other=right?b:a;
        if (!base || !other || !c || c%base || other*(c/base)!==answer) return null;
        return clue("Use the same multiplier on both sides.", "앞뒤에 같은 수를 곱해요.",
          other+" × ("+c+" ÷ "+base+")");
      }
      default: return null;
    }
  }
  // Use the wording to distinguish sharing among friends from making packs of a given size.
  // A plain arithmetic prompt in Number Fetch may have no saved curriculum model.
  function verifiedGroups(p,type,q=String(p.q||p.text||p.ko||"").trim().replace(/□/g,"?")){
    const nums=(q.match(/\d+/g)||[]).map(Number);
    if(nums.length!==2||q.length>150)return;
    const [a,b]=nums, v=p.visual||p.raw?.visual;
    let mode,size,count;
    if((!type||type==="mulFact")&&/^\d+\s*×\s*\d+(?:\s*=\s*\?)?$/.test(q)){
      mode="times";size=a;count=b;
    }else if((type==="mulGroups"&&/씩 \d+묶음은 모두 \?|^There are \d+ groups of \d+ .+ in all\?$/.test(q))||
             (type==="mulTimes"&&/^\d+의 \d+배는 \?$|^What is \d+ times \d+\?$/.test(q))){
      mode="times";[size,count]=/^[A-Z]/.test(q)?[b,a]:[a,b];
    }else if(type==="mul21Story"){
      // Only the English box story gives the number of groups first.
      mode="times";
      if(/^There are \d+ boxes with \d+ oranges/.test(q))[size,count]=[b,a];
      else if(/^(?:한 상자에 귤이 |한 줄에 |구슬을 하루에 |\d+ kids stand in each row|You collect \d+ marbles a day)/.test(q))[size,count]=[a,b];
      else return;
    }else if(((!type||type==="divFact")&&/^\d+\s*÷\s*\d+(?:\s*=\s*\?)?$/.test(q))||
             (type==="divShare"&&/명에게 똑같이 나누면 한 명에게 \?|^Share .+ equally among \d+ friends\. .+ does each friend get\?$/.test(q))){
      mode="share";size=p.answer;count=b;
    }else if(type==="divGroups"&&/씩 묶으면 \?묶음$|^Put .+ into groups of \d+\. How many groups are there\?$/.test(q)){
      mode="pack";size=b;count=p.answer;
    }else return;
    if(!Number.isInteger(p.answer)||size<2||count<2||size>(type==="mul21Story"?49:9)||count>9||
       size*count!==(mode==="times"?p.answer:a))return;
    if((type||v)&&(v?.size!==size||v?.count!==count||v.kind&&v.kind!=="groups"))return;
    return {mode,size,count,friends:type==="divShare"};
  }

  // A choice can reveal a useful contrast, but it cannot tell us why a child
  // chose it. Only refer to quantities that can be checked against this question.
  function choiceTip(p,pick,help) {
    const answer=p.answer, type=p.type||p.raw?.type, options=p.choices||p.values;
    if (!Number.isSafeInteger(pick) || pick===answer || !Array.isArray(options) ||
        !options.includes(pick) || !options.includes(answer)) return;
    const q=String(p.ko||p.text||p.q).replace(/-/g,"−");
    const [a,b,c]=(q.match(/\d+/g)||[]).map(Number);
    // The games load math-hints without the parent report. Check only the visible sum
    // and its three actual choices. A different sign must not explain the same pick.
    if(/^\d{1,3}\s*[+−]\s*\d{1,3}(?:\s*=\s*[?□])?$/.test(q)&&
        options.length===3&&new Set(options).size===3&&options.every(x=>Number.isSafeInteger(x)&&x>=0)){
      const sum=s=>s.replace(/\s+/g,"").replace(/-/g,"−").replace(/=[?□]$/,"");
      if([p.q,p.ko,p.text].some(s=>s!=null&&(typeof s!=="string"||sum(s)!==sum(q))))return;
      const x=Math.floor(a/10)%10,y=Math.floor(b/10)%10;
      if(q.includes("−")){
        if(a<=20||a-b!==answer||pick===a+b)return;
        const gap=b%10-a%10, borrow=gap>0;
        const columns=(Math.floor(a/100)-Math.floor(b/100))*100+Math.abs(x-y)*10+Math.abs(gap);
        const checkOnes=borrow&&(pick-answer===10||pick-answer===2*gap||pick===columns);
        const checkTens=x-Number(borrow)<y&&(pick-answer===100||pick===columns);
        // Keep the second line on the same trade, without subtracting the tens first.
        if(checkOnes&&x){
          help.line=t("Tens","십의 자리")+" · "+x+" − 1";
          return t("In "+a+", what is the tens digit after trading one ten for ones?", a+"에서 10짜리 묶음 하나를 풀면 십의 자리는 몇이 될까요?");
        }
        // If the tens column is empty, make tens before trading one for ones.
        if(checkOnes||checkTens){
          help.line=t("Tens","10짜리 묶음")+" · "+x+" + 10";
          return t("In "+a+", if you trade one hundred first, how many tens will you have?", a+"에서 먼저 100짜리 묶음 하나를 풀면 10짜리가 몇 묶음일까요?");
        }
        return;
      }
      if(a+b!==answer||answer<=20||pick===Math.abs(a-b))return;
      const ones=a%10+b%10,carry=ones>=10?1:0;
      if(answer-pick===10&&carry){
        help.line=t("Ones","일의 자리")+" · "+a%10+" + "+b%10;
        return t("Do the ones make a ten? Carry it to the tens place.", "일의 자리에서 만든 10을 십의 자리에 더해 보세요.");
      }
      if(answer-pick===100&&x+y+carry>=10){
        help.line=t("Tens","십의 자리")+" · "+x+" + "+y+(carry?" + 1":"");
        return t("Did you carry from the tens to the hundreds place?", "십의 자리에서 백의 자리로 1을 받아올렸나요?");
      }
    }
    switch(type){
      case "mulFact": case "mulGroups": case "mulTimes":
      case "divFact": case "divShare": case "divGroups": case undefined: {
        if(options.length===3&&new Set(options).size===3&&options.every(x=>Number.isSafeInteger(x)&&x>=0)){
          const groups=verifiedGroups(p,type);
          if(groups&&groups.size*groups.count<=10)help.groups=groups;
        }
        break;
      }
      case "mulMissing":
        if (help.groups && Math.abs(pick-answer)===1) {
          help.groups.count=pick;
          help.groups.tried=true;
          return pick<answer ? t("Try one more group. Does the total match?", "한 묶음 더하면 전체 수와 같아질까요?")
            : t("Try one fewer group. Does the total match?", "한 묶음 빼면 전체 수와 같아질까요?");
        }
        break;
      case "fracCount":
        if (help.groups && /\/[?□]/.test(q) && pick===help.groups.selected)
          return t("That counts the chosen pieces. Count every piece.", "고른 조각 수예요. 전체 조각을 세어 봐요.");
        break;
      case "fracOf":
        if (help.groups && pick===help.groups.size)
          return t("That is one group. Take as many as the top number.", "한 묶음의 수예요. 분자만큼 묶음을 모아요.");
        break;
      case "bigger": case "smaller": {
        const nums=c===undefined?[a,b]:[a,b,c],big=type==="bigger";
        if(new Set(nums).size!==nums.length||!nums.every(n=>n>=51&&n<=99)||
            (big?Math.max(...nums):Math.min(...nums))!==answer)break;
        if(nums.length===2&&!nums.includes(pick))
          return t("Choose one of the two numbers in the question.", "문제에 나온 두 수 중에서 골라요.");
        if(nums.length!==3||!nums.includes(pick))break;
        if(Math.floor(answer/10)===Math.floor(pick/10))
          return t("Compare the ones in numbers with the same tens.", "십의 자리가 같은 수끼리 일의 자리를 비교해요.");
        return big ? t("Look for a number with more tens.", "십의 자리 숫자가 더 큰 수를 찾아봐요.")
          : t("Look for a number with fewer tens.", "십의 자리 숫자가 더 작은 수를 찾아봐요.");
      }
      case "biggest2": case "smallest2": {
        const large=type==="biggest2", cards=[a,b,c].sort((x,y)=>large?y-x:x-y);
        if (new Set(cards).size===3 && cards.every(v=>v>0&&v<10) &&
            answer===10*cards[0]+cards[1] && pick===10*cards[0]+cards[2])
          return large ? t("Keep the tens. Pick the larger card left for the ones.", "십의 자리는 맞아요. 남은 카드 중 큰 수를 일의 자리에 놓아요.")
            : t("Keep the tens. Pick the smaller card left for the ones.", "십의 자리는 맞아요. 남은 카드 중 작은 수를 일의 자리에 놓아요.");
        break;
      }
      case "divRem": case "divQuot": {
        // The main clue already checks the grouping against the problem.
        const v=p.visual||p.raw?.visual;
        if (type==="divRem" && /나머지|remainder/.test(q) && pick>=v?.size)
          return t("The remainder is less than "+v.size+".", "나머지는 "+v.size+"보다 작아요.");
        if (type==="divQuot" && /몫|quotient|full groups/.test(q) && pick===v?.left)
          return t("That is what's left. Count full groups.", "남은 수예요. 가득 찬 묶음을 세어요.");
        break;
      }
      case "factorCount": {
        // Check the original number and answer, including older saved questions.
        if (a<2 || a>50 || !/^(?:\d+의 약수는 모두 [□?]개|How many factors does \d+ have\?)$/.test(q)) break;
        let count=0;
        for (let k=1;k<=a;k++) if (a%k===0) count++;
        if (answer!==count) break;
        if (pick===Math.ceil(count/2))
          return t("Count the different numbers in the pairs.", "짝에 나온 서로 다른 수를 세어요.");
        if (count%2 && pick===count+1)
          return t("Count each factor only once.", "같은 약수는 한 번만 세어요.");
        break;
      }
      case "ratioShare":
        if (pick===a-answer && /나누면|in the ratio/.test(q))
          return pick<answer ? t("That's the smaller part. Find the bigger one.", "작은 쪽이에요. 큰 쪽을 구해요.")
            : t("That's the bigger part. Find the smaller one.", "큰 쪽이에요. 작은 쪽을 구해요.");
        break;
      case "placeDigit": {
        const digits=String(a), from=digits.indexOf(String(pick)), to=digits.indexOf(String(answer));
        const names=[/천의 자리|thousands place/,/백의 자리|hundreds place/,/십의 자리|tens place/,/일의 자리|ones place/];
        if (digits.length!==4 || new Set(digits).size!==4 || pick<0 || pick>9 || from<0 ||
            !names[to]?.test(q) || Math.abs(to-from)!==1) break;
        return to<from ? t("Look one place to the left of "+pick+".", pick+"에서 왼쪽으로 한 자리 옮겨 봐요.")
          : t("Look one place to the right of "+pick+".", pick+"에서 오른쪽으로 한 자리 옮겨 봐요.");
      }
      case "mixMul": {
        const plus=q.includes("+"), sign=plus?1:-1;
        if (/^\d+\s*[+−]\s*\d+\s*×\s*\d+/.test(q) && a+sign*b*c===answer && (a+sign*b)*c===pick)
          return plus ? t("No brackets here. Multiply before adding.", "괄호가 없어요. 먼저 곱하고 나서 더해요.")
            : t("No brackets here. Multiply before subtracting.", "괄호가 없어요. 먼저 곱하고 나서 빼요.");
        break;
      }
      case "fracAddDiff":
        if (help.parts && pick===a+c)
          return t("Match the denominators before adding the numerators.", "분자를 더하기 전에 두 분수의 분모를 같게 해요.");
        break;
      case "decMul":
        if (/^\d+\.\d\s*×/.test(q) && (a*10+b)*c===pick && answer*10===pick)
          return t("The product "+pick+" is ten times too big. Divide it by 10.", "구하려는 값의 10배를 골랐어요. "+pick+" ÷ 10을 해 봐요.");
    }
  }
  const chosen=new WeakSet();   // hints that already explain the wrong ball
  window.ZMathHint = function (p,pick) {
    const help=hint(p);
    if (!help || /NaN|undefined|Infinity/.test(help.line)) return null;
    // Imported reviews can carry a valid Korean prompt alongside a different visible one.
    if (p.ko && p.q && p.q!==p.ko && /^(mul|div|frac|join$|split(?:10)?$)/.test(p.type)) {
      const shown=hint({...p,ko:undefined,text:p.q});
      if (!shown || shown.line!==help.line) return null;
    }
    const own=choiceTip(p,pick,help);
    if (own) {help.tip=own; chosen.add(help);}
    return help;
  };
  window.ZMathHint.model = model;
  // Change only what the child sees. Older reviews still use the original text as a key.
  window.ZMathHint.display = function (text) {
    if (typeof text !== "string") return text;
    return text.replace(/^(\d+\s*÷\s*)(\d+\/\d+)(?=\s*(?:=\s*(?:[?□]|\d+))?\s*$)/,"$1($2)")
      .replace(/^(\d+, \d+, \d+ 중 가장 (?:큰|작은) 수는) \?$/,"$1?")
      .replace(/^(\d+, \d+, \d+ 중에서 (?:짝수|홀수)는) \?$/,"$1?")
      .replace(/^(\d+ groups of 10 and 1) ones make \?$/,"$1 more make ?")
      .replace(/^You put ([5-9][1-9]) marbles in boxes, 10 in each box\. How many boxes are full\?$/,"You have $1 marbles. Each box holds 10. How many boxes can you fill?")
      .replace(/^(There are \d+ groups of \d+ sheets of colored paper\. How many sheets) of colored paper in all\?$/,"$1 in all?")
      .replace(/^What is the quotient of (\d+) ÷ (\d+)\?$/,"How many full groups of $2 fit into $1?")
      .replace(/^(\d+) is how many (10000?)s\?$/,"How many groups of $2 make $1?")
      .replace(/^Cut a shape into (\d) equal pieces\. ([2-9]) pieces is \2\/\?$/,"A shape has $1 equal parts. $2 parts make $2/?");
  };
  function fractionBars({a,b,c,d,unit}) {
    const bars=document.createElement("span");
    bars.className="ah-fractions";
    bars.setAttribute("role","img");
    const names=[];
    for (const [num,den] of [[a,b],[c,d]]) {
      const group=unit/den, filled=num*group;
      const row=document.createElement("span");
      const left=num+"/"+den, right=filled+"/"+unit;
      names.push(left+" = "+right);
      let cells="";
      for(let i=0;i<unit;i++) {
        const edge=i && i%group===0?" boundary":"";
        cells+='<i class="'+(i<filled?"fill":"")+edge+'"></i>';
      }
      row.innerHTML='<b>'+left+'</b><span>'+cells+'</span><b>'+right+'</b>';
      bars.append(row);
    }
    bars.setAttribute("aria-label",names.join(". "));
    return bars;
  }
  function equalGroups({size,count,tried,selected}) {
    const row=document.createElement("strong");
    row.className="ah-groups"+(selected?(size?" portions":" fraction"):count>6?" compact":"");
    row.setAttribute("role","group");
    row.setAttribute("aria-label",selected?t("One whole in equal parts", "똑같이 나눈 전체"):
      tried?t("The groups you chose", "선택한 묶음들"):t("One example group", "한 묶음의 예"));
    for(let i=0;i<count;i++){
      const part=document.createElement("span");
      part.setAttribute("role","img");
      // Mark each piece separately so it can be counted without announcing the answer.
      if (i<selected) part.className="selected";
      part.setAttribute("aria-label",!selected?t("One equal group", "같은 크기의 한 묶음"):
        i<selected?t("Chosen part", "고른 조각"):t("Other part", "나머지 조각"));
      part.innerHTML="<i></i>".repeat(size);
      row.append(part);
    }
    return row;
  }
  // Leave the short text and equation available to the flight canvas.
  function showSmallGroups(body,{mode,size,count,friends}) {
    const share=mode==="share",pack=mode==="pack",total=size*count;
    const row=equalGroups({size:share?0:size,count:pack?1:count});
    row.setAttribute("role","img");
    row.className+=" ah-units";
    if(share||pack){
      const dots=document.createElement("span");
      dots.className="ah-loose";
      dots.innerHTML="<i></i>".repeat(share?total:total-size);
      if(share){
        body.textContent=friends?t("Give one to each until none are left. How many per friend?","남김없이 하나씩 나눠요. 한 명이 몇 개 받나요?")
          :t("Put one in each until none are left. How many per bowl?","남김없이 하나씩 나눠요. 한 그릇에 몇 개일까요?");
        row.className+=" ah-share";
        const bowls=t(total+" dots and "+count+" empty bowls.","점 "+total+"개와 빈 그릇 "+count+"개.");
        row.setAttribute("aria-label",bowls+(friends?t(" One bowl per friend."," 한 명당 그릇 하나예요."):""));
        const arrow=document.createElement("b");
        arrow.className="ah-arrow";arrow.textContent="→";
        row.prepend(dots,arrow);
      }else{
        body.textContent=t("Put "+size+" in each group. How many groups?",size+"개씩 묶어요. 모두 몇 묶음일까요?");
        row.setAttribute("aria-label",t(total+" dots. The first group has "+size+".","점 "+total+"개 중 "+size+"개를 먼저 묶었어요."));
        row.append(dots);
      }
    }else{
      body.textContent=t("Count the dots in all the groups.","묶음 속 점을 모두 세어 봐요.");
      row.setAttribute("aria-label",t(count+" groups of "+size+" dots.","점 "+size+"개씩 "+count+"묶음."));
    }
    body.append(row);
  }
  /* 12-22 Base-ten blocks and rows of dots. A stick is ten, a square is one. The
     dashed box marks ten ones: made while adding, opened up while subtracting. */
  const BLUE="#137591", SUN="#e0761a", OFF="#d9cdbf";
  function rod(x, fill, away) {
    let s='<rect x="'+x+'" y="1" width="7" height="50" rx="1.5" fill="'+fill+'"/>';
    for (let i=1;i<10;i++) s+='<path d="M'+x+' '+(1+i*5)+'h7" stroke="#fff" stroke-width=".8"/>';
    return s+(away?'<path d="M'+(x-1)+' 50L'+(x+8)+' 2" stroke="#a02f2f" stroke-width="2"/>':"");
  }
  function one(n, x, fill, away) {
    const cx=x+Math.floor(n/5)*10+(n<10?0:5), cy=2+(n%5)*10;
    return '<rect x="'+cx+'" y="'+cy+'" width="8" height="8" rx="1.5" fill="'+fill+'"/>'+
      (away?'<path d="M'+(cx-1)+' '+(cy+9)+'l10 -10" stroke="#a02f2f" stroke-width="2"/>':"");
  }
  function picture(width, height, body, label) {
    if (label===null) return {w:width,h:height,body};
    const box=document.createElement("span");
    box.className="ah-picture";
    box.setAttribute("role","img");
    box.setAttribute("aria-label",label);
    box.innerHTML='<svg viewBox="0 0 '+width+' '+height+'" style="--w:'+width+'" aria-hidden="true">'+body+"</svg>";
    return box;
  }
  // step: undefined = the finished picture. 0 = untouched, 1 = ten ones tied into a stick or a stick opened.
  function baseTen({a,b,op}, label, step) {
    const at=Math.floor(a/10), ao=a%10, bt=Math.floor(b/10), bo=b%10;
    let x=2, s="";
    if (op==="+") {
      for (let i=0;i<at;i++,x+=9) s+=rod(x,BLUE);
      if (at && bt) x+=5;
      for (let i=0;i<bt;i++,x+=9) s+=rod(x,SUN);
      const tied=step===1 && ao+bo>=10;
      if (tied) {x+=5; s+=rod(x,"#2b8a3e"); x+=9;}
      x+=8;
      for (let i=tied?10:0;i<ao+bo;i++) s+=one(tied?i-10:i,x,i<ao?BLUE:SUN);
      if (tied) return picture(x+22,52,s,label);
      if (ao+bo>=10) s+='<rect x="'+(x-3)+'" y="0" width="24" height="52" rx="4" fill="none" stroke="#7a3d00" stroke-width="1.6" stroke-dasharray="4 3"/>';
      return picture(x+Math.max(1,Math.ceil((ao+bo)/5))*10+8,52,s,label);
    }
    // Open one ten only when there are too few ones to take away.
    const open=ao<bo && step!==0?1:0, tens=at-open, ones=ao+open*10, cut=step===undefined || step===2;
    for (let i=0;i<tens;i++,x+=9) s+=rod(x,!cut || i<tens-bt?BLUE:OFF,cut && i>=tens-bt);
    x+=8;
    for (let i=0;i<ones;i++) s+=one(i,x,!cut || i<ones-bo?BLUE:OFF,cut && i>=ones-bo);
    if (open) s+='<rect x="'+(x-3)+'" y="0" width="24" height="52" rx="4" fill="none" stroke="#7a3d00" stroke-width="1.6" stroke-dasharray="4 3"/>';
    return picture(x+Math.max(1,Math.ceil(ones/5))*10+8,52,s,label);
  }
  function dotRows({a,b}, label) {
    const cut=b<=4?0:Math.floor(b/2);   // the same split as the written step
    let s="";
    for (let row=0;row<b;row++) for (let i=0;i<a;i++)
      s+='<circle cx="'+(5+i*10)+'" cy="'+(5+row*9+(cut && row>=cut?5:0))+'" r="3.7" fill="'+((cut?row>=cut:row%2)?SUN:BLUE)+'"/>';
    return picture(a*10,b*9+(cut?6:1),s,label);
  }
  // The plane draws on a canvas, so it takes the same picture as an SVG file.
  window.ZMathHint.art = function (hint) {
    const art=hint?.base ? baseTen(hint.base,null) : hint?.array ? dotRows(hint.array,null) : null;
    return art && {w:art.w,h:art.h,svg:'<svg xmlns="http://www.w3.org/2000/svg" width="'+art.w*3+'" height="'+art.h*3+
      '" viewBox="0 0 '+art.w+' '+art.h+'">'+art.body+"</svg>"};
  };
  // Use the same model in both games and the village. Stored text stays plain.
  window.ZMathHint.show = function (body, hint) {
    if(hint.groups?.mode)return showSmallGroups(body,hint.groups);
    body.textContent=hint.tip;
    if (hint.groups) body.append(equalGroups(hint.groups));
    if (hint.parts) body.append(fractionBars(hint.parts));
    if (hint.base) body.append(baseTen(hint.base,t("Blocks: sticks of ten and single ones.","수 모형: 막대는 10, 네모는 1이에요.")));
    if (hint.array) body.append(dotRows(hint.array,t(hint.array.b+" rows of "+hint.array.a+" dots.","점 "+hint.array.a+"개씩 "+hint.array.b+"줄.")));
    if (hint.line) {
      const line=document.createElement("strong");
      line.textContent=hint.line;
      if (hint.tens) {
        const {count,ones}=hint.tens;
        line.className="ah-blocks";
        line.setAttribute("role","img");
        line.setAttribute("aria-label",hint.line);
        line.innerHTML='<span>'+'<i class="ah-ten"></i>'.repeat(count)+'</span>'+
          (ones?'<span class="ah-ones">'+'<i></i>'.repeat(ones)+'</span>':'');
      } else if (hint.frame) {
        const {a,b,mode}=hint.frame;
        line.className="ah-dots";
        line.setAttribute("role","img");
        line.setAttribute("aria-label",hint.line);
        // Separate sets of five so young readers can see how many make a ten.
        const style=mode==="add"?"sun":mode==="missing"?"empty":"away";
        line.innerHTML='<i class="sky"></i>'.repeat(a)+('<i class="'+style+'"></i>').repeat(b);
      }
      body.append(line);
    }
  };

  /* 12-23 Number Fetch only: the child moves the balls. One big button does one move at a time, so it
     works with a finger, a key or a switch. The picture stops where the thinking starts: it never
     says the answer. Returns false when this hint has nothing to move. */
  window.ZMathHint.hands = function (body, hint, onDone) {
    const steps=moves(hint);
    if (!steps) return false;
    const pile=document.createElement("button");
    pile.type="button"; pile.className="ah-pile";
    const say=text=>{ body.firstChild.nodeType===3 ? body.firstChild.data=text : body.prepend(text); };
    let n=0;
    const show=()=>{
      const old=body.querySelector(".ah-move"), at=steps.draw(n);
      old ? old.replaceWith(at) : body.append(at);
      at.classList.add("ah-move");
      if (n) say(steps.say(n));
      if (n<steps.count) { pile.innerHTML=steps.button(n); return; }
      const held=document.activeElement===pile;
      pile.remove(); body.classList.add("ah-ready"); onDone?.(held);
    };
    window.ZMathHint.show(body,hint);
    body.querySelector(".ah-dots,.ah-units,.ah-picture")?.remove();
    if (hint.base) body.querySelector("strong")?.remove();
    if (steps.first && !chosen.has(hint)) say(steps.first);
    show(); body.append(pile);
    pile.onclick=()=>{ if (n<steps.count) { n++; show(); } };
    return true;
  };
  const balls=(style,n)=>('<i class="'+style+'"></i>').repeat(Math.max(0,n));
  function row(html, label) {
    const el=document.createElement("strong");
    el.className="ah-dots"; el.setAttribute("role","img"); el.setAttribute("aria-label",label);
    el.innerHTML=html; return el;
  }
  const pileOf=(html,text)=>(html?'<span aria-hidden="true">'+html+"</span>":"")+"<b>"+text+"</b>";
  function moves(hint) {
    if (hint.frame) {
      const {a,b,mode}=hint.frame, all=a+b;
      if (!a || !b) return null;
      if (mode==="add") {
        // Make the ten first and leave the rest in the pile: that is the whole idea of the strategy.
        const room=a<10 && all>10 ? 10-a : b, size=a<10 ? 10 : 20;
        return {count:room,
          draw:n=>row(balls("sky",a)+balls("sun",n)+balls("empty",size-a-n)+(n===room && room<b ? '<em></em>'+balls("sun",b-n) : ""),
            t(a+" and "+n+" more in the ten-frame.","열 칸에 "+a+"개와 "+n+"개를 넣었어요.")),
          say:n=>n<room ? (a<10 && all>10 ? t(10-a-n+" more to make 10.","10까지 "+(10-a-n)+"개 더!") : t("Keep going!","좋아요, 계속!"))
            : room<b ? t("That makes 10! How many are left over?","10이 됐어요! 남은 공은 몇 개일까요?") : t("Now count them all.","이제 모두 세어 봐요."),
          button:n=>pileOf(balls("sun",b-n),t("Move one","하나 옮기기"))};
      }
      if (mode==="sub") return {count:b,
        draw:n=>row(balls("sky",all-n)+balls("empty",(all>10?20:10)-all+n),t(n+" taken away.",n+"개를 뺐어요.")),
        say:n=>n===b ? t("How many are still in the frame?","몇 개가 남았을까요?")
          : all>10 && all-n===10 ? t("10 left! Take away "+(b-n)+" more.","10개 남았어요! "+(b-n)+"개 더 빼요.")
          : t("Take away "+(b-n)+" more.",b-n+"개 더 빼요."),
        button:n=>pileOf(balls("away",n),t("Take one away","하나 빼기"))};
      return {count:b,
        draw:n=>row(balls("sky",a)+balls("sun",n)+balls("empty",b-n),t(a+" balls and some empty spots.","공 "+a+"개와 빈칸이 있어요.")),
        say:n=>n===b ? t("Full! How many did you put in?","다 찼어요! 몇 개를 넣었을까요?") : t("Fill every empty spot.","빈칸을 다 채워 봐요."),
        button:()=>pileOf(balls("sun",1),t("Put one in","하나 넣기"))};
    }
    const g=hint.groups;
    if (g?.mode==="share" || g?.mode==="pack") {
      const share=g.mode==="share", rounds=share ? g.size : g.count, each=share ? g.count : g.size, total=g.size*g.count;
      if (rounds<2 || rounds>10) return null;
      return {count:rounds,
        draw:n=>{
          const el=equalGroups({size:share?n:g.size,count:share?g.count:Math.max(1,n)});
          if (!share && !n) el.replaceChildren();
          el.className+=" ah-units"+(share?" ah-share":"");
          el.setAttribute("role","img");
          el.setAttribute("aria-label",t(total-n*each+" dots left.","점 "+(total-n*each)+"개가 남았어요."));
          if (n<rounds) {
            const loose=document.createElement("span");
            loose.className="ah-loose"; loose.innerHTML="<i></i>".repeat(total-n*each);
            share ? el.prepend(loose) : el.append(loose);
          }
          return el;
        },
        say:n=>n<rounds ? t(total-n*each+" left. Keep going!",total-n*each+"개 남았어요. 계속!")
          : share ? (g.friends ? t("All shared! How many does one friend have?","다 나눴어요! 한 명이 몇 개 받았나요?") : t("All shared! How many in one bowl?","다 나눴어요! 한 그릇에 몇 개일까요?"))
          : t("All packed! How many groups?","다 묶었어요! 모두 몇 묶음일까요?"),
        button:()=>pileOf("",share ? t("Give one to each","하나씩 나눠 주기") : t("Pack "+each,each+"개 묶기"))};
    }
    if (hint.base) {
      const {a,b,op}=hint.base, plus=op==="+", regroup=plus ? a%10+b%10>=10 : a%10<b%10, label=t("Blocks: sticks of ten and single ones.","수 모형: 막대는 10, 네모는 1이에요.");
      if (plus && !regroup) return null;
      const count=plus ? 1 : regroup ? 2 : 1;
      return {count,
        first:plus ? t("Tie ten ones into one stick.","낱개 10개를 막대 하나로 묶어 봐요.")
          : regroup ? t("Not enough ones. Open a stick of ten.","낱개가 모자라요. 막대 하나를 풀어 봐요.") : "",
        draw:n=>baseTen(hint.base,label,plus ? n : regroup ? n : n ? 2 : 0),
        say:n=>plus ? t("Ten ones became a stick. Count the sticks, then the squares.","낱개 10개가 막대 하나! 막대를 세고 낱개를 세어요.")
          : n<count ? t("Now there are enough ones.","이제 낱개가 넉넉해요.") : t("Count what is not crossed out.","줄을 긋지 않은 것만 세어 봐요."),
        button:n=>pileOf("",plus ? t("Tie up 10 ones","낱개 10개 묶기") : regroup && !n ? t("Open a stick of ten","막대 하나 풀기") : t("Take away "+b,b+" 빼기"))};
    }
    return null;
  }
})();
