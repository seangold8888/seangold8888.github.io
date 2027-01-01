// One six-question assessment and practice track per installation, shared across the math games.
(() => {
  "use strict";
  const key="zizzan:placement:v1", level="zizzan:level", school="zizzan:curriculum", practice="zizzan:practice:v1";
  // [grade entry, ceiling, two review steps]. These are estimates on the common 27-skill ladder.
  const bands={
    kr:[[1,4,1,1],[3,12,1,2],[11,16,6,9],[15,20,11,13],[20,23,15,16],[22,26,19,20],[26,27,22,23]],
    us:[[3,10,1,2],[9,13,3,6],[13,19,9,11],[17,21,13,15],[20,25,15,17],[23,27,20,22],[26,27,22,23]]
  };
  // A missing key is null. A failed read stays unknown after one retry.
  function read(k){
    for(let i=0;i<2;i++)try{return localStorage.getItem(k)??null;}catch{}
  }
  function parse(raw){try{return JSON.parse(raw);}catch{}}
  function json(k){return parse(read(k));}
  function filtered(){const ops=read("zizzan:ops");return ops===undefined||!!ops;}
  function put(k,v){
    try{
      if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,String(v));
      return (localStorage.getItem(k)??null)===(v===null?null:String(v));
    }catch{return false;}
  }
  // A course or level change touches the check, the saved step and sometimes a pup's starting step.
  // Read before the first write. Keep the earlier check available when a write is refused.
  let partial=false;
  function change(values){
    partial=false;
    const written=[];
    try{
      const before=Object.keys(values).map(k=>[k,localStorage.getItem(k)??null]);
      for(const [k,old] of before){
        if(old===values[k])continue;
        written.push([k,old]);
        if(!put(k,values[k]))throw Error("save");
      }
      return true;
    }catch{
      for(const [k,old] of written.reverse()){
        try{
          if((localStorage.getItem(k)??null)!==old&&!put(k,old))partial=true;
        }catch{partial=true;}
      }
      return false;
    }
  }
  function saved(){
    const raw=read(level),lv=Number(raw);
    if(raw!==undefined)return Number.isInteger(lv)&&lv>=1&&lv<=27?lv:0;
  }
  function initialCourse(){
    const lang=read("zizzan:language");
    if(lang===undefined)return null;
    const first=lang || (typeof document!=="undefined" && document.documentElement.lang);
    if(first==="es-419")return /^ko\b/i.test(globalThis.navigator?.language)?"kr":"us";
    return first==="ko"?"kr":"us";
  }
  function curriculum(){
    const c=read(school);
    if(c!==null)return c==="kr"||c==="us"?c:null;
    const initial=initialCourse();
    // The Spanish sample never selects a school on the family’s behalf.
    if(initial && globalThis.document?.documentElement?.lang!=="es-419")put(school,initial);
    return initial;
  }
  function choose(c){
    if(c!=="kr"&&c!=="us")return false;
    partial=false;
    const current=read(school);
    if(current===undefined)return false;
    if(current===c)return true;
    if(current===null){
      const initial=initialCourse();
      if(!initial)return false;
      if(initial===c)return put(school,c);
    }
    if(!change({[school]:c,[key]:null,[practice]:null}))return false;
    check++;
    return true;
  }
  function band(a){
    let age=Number(a??read("zizzan:age"));
    if(!Number.isFinite(age)||age<5)return null;
    age=Math.max(6,Math.min(12,Math.round(age)));
    const c=curriculum();
    if(!c)return null;
    const [start,top,first,second]=bands[c][age-6];
    return {age,curriculum:c,grade:age-(c==="kr"?6:5),start,top,first,second};
  }
  function gradeOf(lv){
    const kr=curriculum()==="kr";
    const ends=kr?[10,14,19,21,25]:[2,8,12,16,19,22];
    return (kr?1:0)+ends.filter(last=>lv>last).length;
  }
  let check=0; // A cancelled card must not answer a replacement check in the same session.
  function restart(){
    const b=band(),base=saved();
    if(!b||!base||filtered())return false;
    if(!put(key,JSON.stringify({age:b.age,c:b.curriculum,base,trail:[]})))return false;
    check++;return true;
  }
  function cancel(){
    if(!json(key)?.base || !put(key,null))return false;
    check++;
    return true;
  }
  const recent=(then,day)=>Number.isInteger(then)&&then<=day&&day-then<7;
  function oldCheckDay(trail){
    const log=json("zizzan:log");
    if(!Array.isArray(log))return;
    const rows=log.slice(-800).filter(x=>["village","tryout","pups","time-defenders"].includes(x?.g)).slice(-trail.length);
    if(rows.length!==trail.length)return;
    let last;
    for(let i=0;i<trail.length;i++){
      const row=rows[i], day=logDay(row.d);
      if(day===undefined||(i&&!recent(last,day))||row.l!==Math.abs(trail[i])||row.ok!==Number(trail[i]>0))return;
      last=day;
    }
    return last;
  }
  function next(cap=27){return filtered()?null:pending(cap,band(),saved())??null;}
  // An unavailable check cannot start a replacement or authorize a promotion.
  function pending(cap,b,base){
    if(!b||base===undefined)return;
    const source=read(key),raw=parse(source);
    if(source!==null&&!Array.isArray(raw?.trail))return;
    const valid=raw?.age===b.age&&(!raw.c||raw.c===b.curriculum)&&(raw.base||0)===base;
    if(base&&!valid)return null;
    let trail=valid&&Array.isArray(raw.trail)&&raw.trail.length<6&&raw.trail.every(x=>Number.isInteger(x)&&x&&Math.abs(x)<=b.top)?raw.trail:[];
    const day=today();
    if(trail.length){
      // Games log before answer(). Date a verified legacy trail before that new row arrives.
      if(raw.day===undefined){
        raw.day=oldCheckDay(trail);
        if(recent(raw.day,day))put(key,JSON.stringify(raw));
      }
      if(!recent(raw.day,day))trail=[];
    }
    const n=trail.length,last=trail[n-1],turn=trail.some(x=>x*last<0);
    let aim=n ? Math.abs(last)+Math.sign(last)*(turn?1:2) : b.first;
    if(n===1&&last>0)aim=b.second;
    if(n===2&&trail.every(x=>x>0))aim=b.start;
    return {age:b.age,c:b.curriculum,base,retest:!!base,trail,n,day,check,lv:Math.max(1,Math.min(aim,b.top,cap))};
  }
  function answer(step,right){
    const current=next();
    if(!step||!current||current.age!==step.age||step.c!==current.c||step.base!==current.base||step.n!==current.n||step.lv!==current.lv)return;
    if(step.check!==check||!recent(step.day,current.day))return;
    const trail=current.trail.concat(right?step.lv:-step.lv);
    if(trail.length<6){put(key,JSON.stringify({age:step.age,c:step.c,base:step.base,trail,day:current.day}));return;}
    // One lucky answer may change the next question but cannot place a child at that step.
    const hits=trail.filter(x=>x>0).sort((a,b)=>b-a),last=trail[5];
    const lv=Math.max(1,Math.min(hits[1]||Math.min(...trail.map(Math.abs))-1,Math.abs(last)+(last<0?-1:0)));
    if(setLevel(lv,step))return lv;
  }
  function setLevel(lv,step){
    partial=false;
    if(!Number.isInteger(lv)||lv<1||lv>27)return false;
    const packKey="zizzan:mypup:v1", values={[level]:String(lv)};
    try{
      const pack=JSON.parse(localStorage.getItem(packKey)??"null");
      let dirty=false;
      for(const dog of Object.values(pack?.pups||{})){
        if(dog?.start===0){dog.start=step?.base||lv;dirty=true;}
      }
      if(dirty)values[packKey]=JSON.stringify(pack);
      if(step){
        const best=Number(localStorage.getItem(level+"Best"))||0;
        values[level+"Best"]=String(Math.max(lv,step.base,best));
        values[practice]=JSON.stringify({base:lv,recent:""});
      }
    }catch{return false;}
    values[key]=null;
    if(!change(values))return false;
    check++;
    window.ZGrowth?.refresh?.();
    return true;
  }
  // Count local calendar days, including 23- and 25-hour days at clock changes.
  function today(){
    const d=new Date();
    return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5;
  }
  function logDay(text){
    if(typeof text!=="string"||!/^\d{4}-\d{1,2}-\d{1,2}$/.test(text))return;
    const [y,m,d]=text.split("-").map(Number),date=new Date(Date.UTC(y,m-1,d));
    if(date.getUTCFullYear()===y&&date.getUTCMonth()+1===m&&date.getUTCDate()===d)return +date/864e5;
  }
  // Match the backup's two required fields. Local placement also recognizes an
  // older, undated step log. Never invent a day for it or include it in a week.
  function validLogRow(r){
    if(!r||(r.ok!==0&&r.ok!==1))return false;
    if(r.d!==undefined)return logDay(r.d)!==undefined;
    return Number.isInteger(r.l)&&r.l>=1&&r.l<=27&&["village","pups","time-defenders"].includes(r.g);
  }
  // Skills are estimated from real, dated first attempts at a curriculum step.
  // A review reuses its original problem. Parade has its own unlevelled questions.
  function stepRows(rows){
    if(!Array.isArray(rows))return [];
    const day=today();
    return rows.slice(-800).filter(r=>r && (r.ok===0||r.ok===1) && r.moved!==false && r.helped!==1 &&
      Number.isInteger(r.l)&&r.l>=1&&r.l<=27&&logDay(r.d)<=day&&
      ["village","tryout","wish","pups","time-defenders"].includes(r.g));
  }
  function afterBreak(s,day){
    if(recent(s.day,day))return false;
    // Fresh evidence decides the next climb. Keep the confirmed step and support range.
    s.day=day;s.recent="";
    if(s.streak>0&&!s.support)s.streak=0;
    delete s.probe;delete s.stride;delete s.fast;
    delete s.retry;delete s.missed;delete s.settled;
    return true;
  }
  function plan(){
    const base=saved(),b=band();
    if(!base||filtered())return null;
    const assessment=pending(27,b,base);
    if(assessment)return null;
    // Games use their own progression if no plan is supplied. Keep this card
    // on the confirmed step without replacing support or counting a probe.
    const pause=()=>({base,lv:base,slot:"at",state:{base,recent:""},paused:true});
    if(assessment===undefined)return pause();
    const day=today();
    const stamp=read(practice);
    let state=parse(stamp);
    if(stamp!==null&&(!Number.isInteger(state?.base)||typeof state.recent!=="string"))return pause();
    const resume=state?.base===base&&typeof state.recent==="string";
    if(!resume||!Number.isInteger(state.day)){
      // Older saves have no practice date. Only use evidence from the relevant step.
      const log=json("zizzan:log"),lv=resume&&state.probe?state.probe:base;
      const rows=(Array.isArray(log)?log.slice(-800):[]).filter(x=>x?.l===lv&&x.moved!==false&&x.similar!==1&&x.filtered!==1&&x.helped!==1&&(x.ok===0||x.ok===1)&&
        ["village","pups","time-defenders"].includes(x.g)).slice(-10);
      if(resume)state.day=logDay(rows[rows.length-1]?.d);
      else{
        state={base,recent:""};
        const dated=rows.some(x=>x.d!==undefined);
        for(const x of rows){
          const when=dated?logDay(x.d):day;
          if(when===undefined||when>day)continue;
          afterBreak(state,when);
          state.day=when;state.recent+=x.ok;
        }
      }
    }
    afterBreak(state,day);
    const support=Math.max(0,Math.min(base-1,state.support|0));
    // Five first tries unlock a pair two steps higher. Leave a short final stretch
    // and use at most four more pairs to reach grade entry. Never jump past the grade entry.
    const retry=state.retry&&state.streak>=1;
    const jump=!support&&base<b.start&&!state.settled&&(state.stride||retry||state.streak>=5);
    // 12-19: past the grade top a child keeps climbing to step 27, but only on 9 of the last 10 first tries (no fast pass).
    const up=jump||(!support&&base<27&&(state.fast&&base<b.top||state.recent.length===10&&state.recent.replace(/0/g,"").length>=9));
    const lv=jump?Math.min(b.start,base+(state.stride||(retry?state.retry:2))):up?base+1:base-support;
    return {base,lv,slot:up?"up":support?"builder":"at",jump:!!jump,state,age:b.age,c:b.curriculum,stamp};
  }
  // The save stays at the last confirmed step. If even one step down is hard,
  // narrow the range between successes and misses using only practice items.
  function supportStep(s,q){
    const low=s.low||1, high=s.high||q.base;
    if(s.streak<=-2){
      const lv=q.slot==="at"?q.base-1:Math.floor((Math.min(low,q.lv-1)+q.lv)/2);
      const target=Math.max(1,lv);
      return {base:q.base,recent:"",support:q.base-target,low:Math.min(low,target),high:q.lv};
    }
    if(q.slot==="builder"&&s.streak>=2){
      const lv=high-q.lv>1?Math.floor((q.lv+high)/2):q.lv+1;
      return {base:q.base,recent:"",support:q.base-lv,low:q.lv,high:lv>=high?q.base:high};
    }
    return s;
  }
  // Only a fresh first attempt on the same course can confirm a promotion.
  function record(q,ok){
    if(!q||q.paused||q.base!==saved()||filtered())return;
    const b=band();
    if(!b||q.age!==b.age||q.c!==b.curriculum||pending(27,b,q.base)!==null||q.stamp!==read(practice))return;
    const day=today();
    let s={...q.state},up;
    // An old challenge can also be left open while the app is in the background.
    if(afterBreak(s,day)&&q.slot==="up"){put(practice,JSON.stringify(s));return;}
    if(q.slot==="up"){
      if(!ok){
        s={base:q.base,recent:""};
        // Return to familiar problems before trying a smaller gap.
        if(q.jump&&q.lv>q.base+1){s.retry=Math.floor((q.lv-q.base)/2);s.missed=q.lv;}
        else if(q.base<b.start)s.settled=true;
      }
      else if(s.probe!==q.lv)s.probe=q.lv;
      else{
        up=q.lv;
        s={base:up,recent:""};
        if(q.jump&&up<b.start){
          // Bisect a missed interval. Once close, require normal evidence again.
          const gap=b.start-up, missed=q.state.missed;
          if(missed){
            if(missed-up>2){s.stride=Math.floor((missed-up)/2);s.missed=missed;}else s.settled=true;
          }else s.stride=Math.min(7,Math.max(3,gap-3));
        }
        if(!q.jump&&up>=b.start&&!q.state.fast)s.fast=true;
      }
    }else{
      if(q.slot==="at")s.recent=(s.recent+(ok?"1":"0")).slice(-10);
      s.streak=ok?Math.max(0,s.streak||0)+1:Math.min(0,s.streak||0)-1;
      s=supportStep(s,q);
    }
    s.day=day;
    if(put(practice,JSON.stringify(s)))return up;
  }
  // A bounded, non-animated diagram. Only transform an unambiguous two-operand expression.
  function picture(text){
    const m=/^\s*(\d{1,5})\s*([+−×÷-])\s*(\d{1,5})\s*=\s*[?□]\s*$/.exec(text);
    if(!m)return "";
    const a=+m[1],b=+m[3],op=m[2],dots=n=>"●".repeat(n);
    if(!a||!b)return "";
    if(op==="×"){
      // The retry picture also shows b groups, each containing a dots.
      if(a>=2&&b>=2&&a*b<=10)return Array(b).fill(dots(a)).join("  ");
      const n=Math.min(a,b),k=Math.max(a,b);
      if(n<=4&&k<=5)return Array(n).fill(dots(k)).join("  ");
      if(n<=4)return Array(n).fill(k).join(" + ");
      return k+" × ("+Math.floor(n/2)+" + "+Math.ceil(n/2)+")";
    }
    if(op==="÷")return b+" × ? = "+a;
    if(op==="+"&&a+b<=12)return dots(a)+" + "+dots(b);
    if(op!=="+"&&a<=12&&a>b)return dots(a-b)+" ×".repeat(b);
    const tens=b-b%10;
    return tens&&b%10?a+" "+op+" "+tens+" "+op+" "+(b%10):a+" → "+op+b+" → ?";
  }
  function cue(q,text){
    const ko=document.documentElement.lang==="ko";
    if(q?.jump)return (ko?"★ 도전! ":"★ Challenge! ")+q.base+" → "+q.lv;
    if(q?.slot==="up")return ko?"★ 한 단계 도전!":"★ Try the next step!";
    if(q?.slot==="builder")return picture(text)||(ko?"천천히, 한 단계씩!":"One step at a time!");
    return "";
  }
  window.ZPlacement={gradeOf,cue,picture,band,curriculum,choose,next,answer,restart,cancel,plan,record,
    validLogRow,stepRows,setLevel,incomplete:()=>partial};
})();
