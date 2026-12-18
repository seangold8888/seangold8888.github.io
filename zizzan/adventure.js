/* Small, local visual prompts. No continuous animation or canvas loop. */
(() => {
  "use strict";
  const lang = (en,ko) => document.documentElement.lang === "ko" ? ko : en;
  function clear() { document.getElementById("fetchHelp")?.remove(); }
  function coach(problem, id) {
    clear();
    const m = /^\s*(\d{1,5})\s*([+−×÷-])\s*(\d{1,5})\s*(?:=\s*\?)?\s*$/.exec(problem.q);
    if (!m) return;
    const a=+m[1], op=m[2], b=+m[3], plus=op==="+", sub=op==="−"||op==="-";
    let tip, art="";
    const count=plus?a+b:sub?a-b:op==="×"?a*b:a/b;
    if (count!==problem.answer || count<0 || !Number.isInteger(count)) return;
    const balls=(n,c)=>('<i class="'+c+'"></i>').repeat(n);
    if ((plus||sub) && Math.max(count,a)<=20) {
      tip=plus?lang("Count both colours","두 색 공을 모두 세어 봐"):lang("Count the balls left","줄을 그은 공은 빼고 세어 봐");
      art='<span class="ah-dots">'+balls(plus?a:count,"sky")+balls(b,plus?"sun":"away")+'</span>';
    } else if (plus||sub) {
      const step=b-b%10, sign=plus?"+":"−";
      if (step && step!==b) {
        tip=lang("Split the last number","뒤의 수를 나누어 봐");
        art=a+" "+sign+" "+step+" "+sign+" "+(b-step);
      } else {
        tip=lang("Try the reverse","거꾸로 생각해 봐");
        art=plus?"? − "+a+" = "+b:"? + "+b+" = "+a;
      }
    } else if (op==="×") {
      tip=lang("Build equal groups","똑같이 묶어 봐");
      const n=Math.min(a,b), k=Math.max(a,b);
      art=n>0&&n<=5?Array(n).fill(k).join(" + "):a+" × "+Math.floor(b/2)+" + "+a+" × "+Math.ceil(b/2);
    } else {
      tip=lang("Which number fits?","곱셈으로 확인해 봐");
      art=b+" × ? = "+a;
    }
    const box=document.createElement("div");
    box.id="fetchHelp"; box.setAttribute("role","status");
    const dog=["olive","dough","roni","cheddar"][id]||"olive";
    box.innerHTML='<img alt="" src="village/mypup/'+dog+'_baby.webp"><div>'+tip+'<strong>'+art+'</strong></div>';
    document.getElementById("vHint").before(box);
  }
  function ruler(x,y) {
    return '<span class="ah-track"><i style="width:'+100*x/Math.max(x,y)+'%"></i><em hidden style="left:'+50*(x+y)/Math.max(x,y)+'%"></em></span>';
  }
  function markMean(question) {
    if (!/mean \(average\)/i.test(question.q)) return;
    document.querySelectorAll("#dogBook .ah-track em").forEach(el=>el.hidden=false);
  }
  // Game screens store the same sum with different spacing, minus signs and "= ?" endings.
  function sumKey(q) {
    if (typeof q !== "string" || q.length > 40) return "";
    const s=q.trim().replace(/\s*=\s*\?$/,"").replace(/-/g,"−").replace(/\*/g,"×");
    if (!/^[0-9 +÷×/−=?().%]{3,40}$/.test(s) || !/\d/.test(s)) return "";
    return s.replace(/\s*([+÷×−])\s*/g," $1 ").replace(/ +/g," ");
  }
  function recovered(rows,days,prior) {
    const missed=new Map(), later=new Set();
    for(const x of rows){
      if(!days.has(x.d)&&!prior.has(x.d))continue;
      const q=sumKey(x.q);
      if(!q)continue;
      if(!x.ok){missed.set(q,x.d);later.delete(q)}
      else if(days.has(x.d)&&missed.has(q)&&missed.get(q)!==x.d)later.add(q);
    }
    return [...later];
  }
  window.ZAdventure={coach,clear,ruler,markMean,sumKey,recovered};
})();

// weeklySnapshot(rows, key, ko) -> HTML string. Pure: no storage, listeners, links, names or question text.
// rows = parsed zizzan:log, oldest first ({d:"Y-M-D", ok:0|1, k:"add|sub|mul|div|other"}). key = 14 local day keys, oldest first.
function weeklySnapshot(rows, key, ko) {
  var t = function (en, kr) { return ko ? kr : en; };
  var R = Array.isArray(rows) ? rows : [], days = Array.isArray(key) ? key.slice(-14).map(String) : [], cur = {}, prev = {};
  days.slice(-7).forEach(function (d) { cur[d] = 1; });
  days.slice(0, -7).forEach(function (d) { prev[d] = 1; });
  var L = R.filter(function (x) { return x && typeof x === "object" && (x.ok === 0 || x.ok === 1) && typeof x.d === "string"; });
  var C = L.filter(function (x) { return cur[x.d] === 1; }), P = L.filter(function (x) { return prev[x.d] === 1; });
  var right = function (a) { return a.reduce(function (s, x) { return s + x.ok; }, 0); };
  var pct = function (a, b) { return Math.round(100 * a / b); };
  var n = C.length, ok = right(C), pn = P.length, pok = right(P), seen = {}, nd = 0, MIN = 8;
  C.forEach(function (x) { if (seen[x.d] !== 1) { seen[x.d] = 1; nd++; } });
  // The log keeps only the latest 800 answers. If it starts inside the 14 days, older answers may be missing, so do not compare.
  var cut = R.length >= 800 && L.length > 0 && (cur[L[0].d] === 1 || prev[L[0].d] === 1);
  var NAMES = { add: ["addition", "덧셈"], sub: ["subtraction", "뺄셈"], mul: ["multiplication", "곱셈"], div: ["division", "나눗셈"] };
  var big = Object.keys(NAMES).map(function (k) {
    var g = C.filter(function (x) { return x.k === k; });
    return { k: k, n: g.length, ok: right(g) };
  }).filter(function (s) { return s.n >= 5; });
  var weak = big.filter(function (s) { return s.ok < s.n; }).sort(function (a, b) { return a.ok / a.n - b.ok / b.n || b.n - a.n; })[0];
  var goal = !n ? t("Play one short round together this week.", "이번 주에 짧게 한 판 함께 해 보세요.")
    : weak ? t("Try 5 " + NAMES[weak.k][0] + " questions together. In the last 7 days " + weak.ok + " of " + weak.n + " were right first try.",
        NAMES[weak.k][1] + " 5문제를 함께 풀어 보세요. 최근 7일 동안 " + weak.n + "문제 중 " + weak.ok + "문제를 첫 시도에 맞혔어요.")
    : big.length ? t("No type with 5 or more answers had a miss. Ask your child to explain one answer aloud.",
        "5문제 이상 푼 유형에서는 틀린 문제가 없었어요. 답 하나를 아이가 소리 내어 설명해 보게 해 주세요.")
    : t("Play one more round today. A focus can be picked once one type has 5 or more answers.",
        "오늘 한 판 더 해 보세요. 한 유형을 5문제 이상 풀면 집중할 부분을 고를 수 있어요.");
  var cmp = !n ? t("No practice recorded in the last 7 days.", "최근 7일 동안 연습 기록이 없어요.")
    : n < MIN ? t("Compare weeks after " + MIN + " answers in each week.", "각 주에 " + MIN + "문제 이상 풀면 지난주와 비교할 수 있어요.")
    : cut ? t("Based on the latest 800 answers so there is no comparison with the previous 7 days.", "최근 800문제만 기준이라 지난 7일과는 비교하지 않아요.")
    : pn >= MIN ? t("Last 7 days " + pct(ok, n) + "% of " + n + " answers right first try. Previous 7 days " + pct(pok, pn) + "% of " + pn + ". Question types and levels differ so treat this as a rough guide.",
        "최근 7일은 " + n + "문제 중 " + pct(ok, n) + "%, 그 전 7일은 " + pn + "문제 중 " + pct(pok, pn) + "%를 첫 시도에 맞혔어요. 문제 유형과 단계가 달라 참고만 해 주세요.")
    : t("Not enough answers to compare with the previous 7 days. That needs " + MIN + " or more in each week.",
        "그 전 7일과 비교하기엔 기록이 부족해요. 각 주에 " + MIN + "문제 이상 필요해요.");
  var again = ZAdventure.recovered(L, new Set(days.slice(-7)), new Set(days.slice(0,-7))).length;
  var tile = function (v, label) { return "<div><b>" + v + "</b><span>" + label + "</span></div>"; };
  return '<section class="z-week"' + (ko ? ' lang="ko"' : "") + ' aria-label="' + t("Last 7 days", "최근 7일") + '">' +
    '<div class="zw-h" role="heading" aria-level="3">' + t("Last 7 days at a glance", "최근 7일 한눈에 보기") + "</div>" +
    '<div class="zw-tiles">' + tile(n, t("answers", "푼 문제")) +
    tile(n >= MIN ? pct(ok, n) + "%" : n ? ok + "/" + n : "–", t("right first try", "첫 시도 정답")) +
    tile(nd + "/7", t("practice days", "연습한 날")) + "</div>" +
    (again ? '<div class="zw-cmp"><b>' + t("First try on a later day", "다른 날 첫 시도에 성공") + '</b> · ' +
      t(again + (again === 1 ? " previously missed sum" : " previously missed sums"), "전에 틀렸던 문제 " + again + "개") + '</div>' : "") +
    '<div class="zw-goal"><b>' + t("Next small goal", "다음 작은 목표") + "</b><div>" + goal + "</div></div>" +
    '<div class="zw-cmp">' + cmp + "</div>" +
    '<div class="zw-note">' + t("Practice feedback only, not a school assessment.", "연습 기록이며 학교 평가가 아니에요.") + "</div></section>";
}
