// One six-question assessment and practice track per installation, shared across the math games.
(() => {
  "use strict";
  const key="zizzan:placement:v1", level="zizzan:level", school="zizzan:curriculum", practice="zizzan:practice:v1";
  // [grade entry, ceiling, two review steps]. These are estimates on the common 27-skill ladder.
  const bands={
    kr:[[1,4,1,1],[3,12,1,2],[11,16,6,9],[15,20,11,13],[20,23,15,16],[22,26,19,20],[26,27,22,23]],
    us:[[3,10,1,2],[9,13,3,6],[13,19,9,11],[17,21,13,15],[20,25,15,17],[23,27,20,22],[26,27,22,23]]
  };
  function read(k){try{return localStorage.getItem(k);}catch{return null;}}
  function json(k){try{return JSON.parse(read(k));}catch{return null;}}
  function put(k,v){try{if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,String(v));return true;}catch{return false;}}
  function saved(){const lv=Number(read(level));return Number.isInteger(lv)&&lv>=1&&lv<=27?lv:0;}
  function curriculum(){
    const c=read(school);
    if(c==="kr"||c==="us")return c;
    const first=read("zizzan:language") || (typeof document!=="undefined" && document.documentElement.lang);
    const initial=first==="ko"?"kr":"us";put(school,initial);return initial;
  }
  function choose(c){
    if(c!=="kr"&&c!=="us")return false;
    if(curriculum()===c)return true;
    if(!put(school,c))return false;
    cancel();put(key,null);put(practice,null);return true;
  }
  function band(a){
    let age=Number(a??read("zizzan:age"));
    if(!Number.isFinite(age)||age<5)return null;
    age=Math.max(6,Math.min(12,Math.round(age)));
    const c=curriculum(),[start,top,first,second]=bands[c][age-6];
    return {age,curriculum:c,grade:age-(c==="kr"?6:5),start,top,first,second};
  }
  function gradeOf(lv){
    const kr=curriculum()==="kr";
    const ends=kr?[10,14,19,21,25]:[2,8,12,16,19,22];
    return (kr?1:0)+ends.filter(last=>lv>last).length;
  }
  function restart(){
    const b=band(),base=saved();
    if(!b||!base||read("zizzan:ops"))return false;
    return put(key,JSON.stringify({age:b.age,c:b.curriculum,base,trail:[]}));
  }
  function cancel(){if(json(key)?.base)put(key,null);}
  function next(cap=27){
    const b=band(),base=saved();
    if(!b||read("zizzan:ops"))return null;
    const raw=json(key),valid=raw?.age===b.age&&(!raw.c||raw.c===b.curriculum)&&(raw.base||0)===base;
    if(base&&!valid)return null;
    const trail=valid&&Array.isArray(raw.trail)&&raw.trail.length<6&&raw.trail.every(x=>Number.isInteger(x)&&x&&Math.abs(x)<=b.top)?raw.trail:[];
    const n=trail.length,last=trail[n-1],turn=trail.some(x=>x*last<0);
    let aim=n ? Math.abs(last)+Math.sign(last)*(turn?1:2) : b.first;
    if(n===1&&last>0)aim=b.second;
    if(n===2&&trail.every(x=>x>0))aim=b.start;
    return {age:b.age,c:b.curriculum,base,retest:!!base,trail,n,lv:Math.max(1,Math.min(aim,b.top,cap))};
  }
  function answer(step,right){
    const current=next();
    if(!step||!current||current.age!==step.age||step.c!==current.c||step.base!==current.base||step.n!==current.n||step.lv!==current.lv)return;
    const trail=current.trail.concat(right?step.lv:-step.lv);
    if(trail.length<6){put(key,JSON.stringify({age:step.age,c:step.c,base:step.base,trail}));return;}
    // One lucky answer may change the next question but cannot place a child at that step.
    const hits=trail.filter(x=>x>0).sort((a,b)=>b-a),last=trail[5];
    const lv=Math.max(1,Math.min(hits[1]||Math.min(...trail.map(Math.abs))-1,Math.abs(last)+(last<0?-1:0)));
    if(!put(level,lv))return;
    put(level+"Best",Math.max(lv,step.base,Number(read(level+"Best"))||0));
    put(key,null);put(practice,JSON.stringify({base:lv,recent:""}));
    const pack=json("zizzan:mypup:v1");
    let dirty=false;
    for(const dog of Object.values(pack?.pups||{})){
      if(dog?.start===0){dog.start=step.base||lv;dirty=true;}
    }
    if(dirty)put("zizzan:mypup:v1",JSON.stringify(pack));
    window.ZGrowth?.refresh?.();
    return lv;
  }
  function plan(){
    const base=saved(),b=band();
    if(!base||!b||read("zizzan:ops")||next())return null;
    let state=json(practice);
    if(state?.base!==base||typeof state.recent!=="string"){
      // A returning child can qualify immediately using actual attempts at this step.
      const log=json("zizzan:log");
      const recent=Array.isArray(log)?log.filter(x=>x?.l===base&&["village","pups","time-defenders"].includes(x.g)).slice(-10).map(x=>x.ok?1:0).join(""):"";
      state={base,recent};
    }
    const support=Math.max(0,Math.min(base-1,state.support|0));
    // Five first tries unlock a pair two steps higher. Leave a short final stretch
    // and use at most four more pairs to reach grade entry. Never jump past the grade entry.
    const retry=state.retry&&state.streak>=1;
    const jump=!support&&base<b.start&&!state.settled&&(state.stride||retry||state.streak>=5);
    // 12-19: past the grade top a child keeps climbing to step 27, but only on 9 of the last 10 first tries (no fast pass).
    const up=jump||(!support&&base<27&&(state.fast&&base<b.top||state.recent.length===10&&state.recent.replace(/0/g,"").length>=9));
    const lv=jump?Math.min(b.start,base+(state.stride||(retry?state.retry:2))):up?base+1:base-support;
    return {base,lv,slot:up?"up":support?"builder":"at",jump:!!jump,state,age:b.age,c:b.curriculum,stamp:read(practice)};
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
    if(!q||q.base!==saved()||read("zizzan:ops")||next()||q.stamp!==read(practice))return;
    const b=band();
    if(!b||q.age!==b.age||q.c!==b.curriculum)return;
    let s={...q.state},up;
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
    if(put(practice,JSON.stringify(s)))return up;
  }
  // A bounded, non-animated diagram. Only transform an unambiguous two-operand expression.
  function picture(text){
    const m=/^\s*(\d{1,5})\s*([+−×÷-])\s*(\d{1,5})\s*=\s*[?□]\s*$/.exec(text);
    if(!m)return "";
    const a=+m[1],b=+m[3],op=m[2],dots=n=>"●".repeat(n);
    if(!a||!b)return "";
    if(op==="×"){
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
  window.ZPlacement={gradeOf,cue,picture,band,curriculum,choose,next,answer,restart,cancel,plan,record};
})();
