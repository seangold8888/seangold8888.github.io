"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const data=require("../cards.json"),KEY="card_collection_unlocks_v1";
const source=fs.readFileSync(path.join(__dirname,"../js/app.js"),"utf8");
function setup(initial={},options={}){
 const map=new Map(Object.entries(initial));
 const box={window:{CardCampaign:{load:()=>({ending:options.ending||0,recruited:options.recruited||[]})}},document:{addEventListener(){}},URLSearchParams,
  location:{hostname:options.preview?"127.0.0.1":"example.test",search:options.preview?"?preview=all":""},
  localStorage:{getItem:k=>map.get(k)||null,setItem(k,v){if(options.blocked)throw Error("quota");map.set(k,String(v));}}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../js/card-view.js"),"utf8"),box);
 vm.runInNewContext(source.replace('document.addEventListener("DOMContentLoaded", init);',`window.qa={isUnlocked,tierGoal,unlockLeadPhrase,unlockDestination,configure(d){cards=d.cards;familyUnlockGoals=d.familyUnlockGoals;tierUnlockGoals=d.tierUnlockGoals;if(!isPreviewMode())loadCollectionLedger();}};`),box);
 box.window.qa.configure(data);
 return {api:box.window.qa,map,card:id=>data.cards.find(c=>c.id===id)};
}
function math(days,problems){const records={};for(let i=0;i<days;i++)records['2026-08-'+String(i*2+1).padStart(2,'0')]=1;return JSON.stringify({cardStudyDays:records,garden:problems});}
test("tiers are strictly graduated, existing card combat objects and starters are not redefined",()=>{
 const q=setup();
 for(const route of ["story","math"]){let prev={studyDays:-1,problems:-1};for(const t of ["D","C","B","A","S"]){const g=data.tierUnlockGoals[route][t];assert.ok(g.studyDays>=prev.studyDays&&g.problems>=prev.problems);prev=g;}}
 for(const c of data.cards.filter(c=>!c.unlock&&!c.unlockAll?.length)){assert.equal(q.api.tierGoal(c),null);assert.equal(q.api.isUnlocked(c),true,c.id);}
 for(const id of ["jaei","taeo","appa","eomma","sseugumi"])assert.equal(q.api.tierGoal(q.card(id)),null);
 assert.ok(data.tierUnlockGoals.math.S.studyDays<data.familyUnlockGoals.appa.studyDays);
});
// 2026-12-11: 이야기 극장이 없어졌다. 그리스 이야기 4편은 궁금해요 카드(wonder_progress_v1)로, 옛 동화는 관문 없이 공부 목표만 남는다.
const WONDER=Function("return "+source.match(/const STORY_WONDER = (\{[^}]+\});/)[1])();
const RETIRED=Function("return "+source.match(/const RETIRED_STORIES = (\[[^\]]+\]);/)[1])();
const wonderDone=ids=>JSON.stringify({version:1,cards:Object.fromEntries(ids.map(id=>[id,{read:1,quiz:1,tries:1}]))});
test("all non-family card tiers enforce BOTH study boundaries and the remaining Wonder/game gate",()=>{
 let retiredOnly=0,gated=0;
 for(const c of data.cards){const first=setup(),g=first.api.tierGoal(c);if(!g)continue;
  const tokens=c.unlockAll||[c.unlock],open=!g.mathOnly&&tokens.every(t=>RETIRED.includes(t));
  if(!g.mathOnly){tokens.forEach(t=>assert.ok(RETIRED.includes(t)||WONDER[t]||t.startsWith("game:"),c.id+" unknown token "+t));open?retiredOnly++:gated++;}
  for(const [days,problems,expected] of [[g.studyDays,g.problems,true],...(g.problems?[[g.studyDays-1,g.problems,false],[g.studyDays,g.problems-1,false]]:[])]){
   const q=setup();q.map.set("math10_state",math(days,problems));
   if(!g.mathOnly&&!open){assert.equal(q.api.isUnlocked(c),false,c.id+" missing source");const wonders=[];for(const token of tokens){
    if(token.startsWith("game:sanguo/"))q.map.set("sanguo_clear_"+token.split("/")[1],"1");
    else if(token.startsWith("game:odyssey/"))q.map.set("ody_progress",JSON.stringify({stages:{[token.split("/")[1]]:{cleared:true}}}));
    else if(WONDER[token])wonders.push(WONDER[token]);
   }q.map.set("wonder_progress_v1",wonderDone(wonders));}
   assert.equal(q.api.isUnlocked(c),expected,c.id+":"+days+"/"+problems);
  }
 }
 assert.ok(retiredOnly>=15&&gated>=20,retiredOnly+"/"+gated);
});
test("legacy flags and historic math eligibility survive upgrade and newly earned cards survive reload",()=>{
 // 업그레이드 전 기록: 다 들은 동화(story_done_)로 이미 모은 카드는 장부로 옮겨져 그대로 남는다.
 const old=setup({story_done_mermaid:"1",story_done_perseus:"1",math10_state:JSON.stringify({stamps:{"2026-09-01":1,"2026-09-02":1,"2026-09-03":1},planDays:7})});
 assert.equal(old.api.isUnlocked(old.card("mermaid")),true);assert.equal(old.api.isUnlocked(old.card("perseus")),true);assert.equal(old.api.isUnlocked(old.card("kimhongdo")),true);
 // 처음 쓰는 기기: 관문이 사라진 동화 카드도 장부 이전 때 공짜로 들어오지 않는다.
 const fresh=setup();assert.equal(fresh.api.isUnlocked(fresh.card("mermaid")),false);assert.deepEqual(JSON.parse(fresh.map.get(KEY)).unlocked,[]);
 fresh.map.set("math10_state",math(5,60));assert.equal(fresh.api.isUnlocked(fresh.card("mermaid")),true,"동화 카드는 공부 목표만 채우면 된다");
 // 그리스 카드: 옛 story_done_ 기록도, 새 궁금해요 기록도 인정한다.
 for(const proof of [{story_done_perseus:"1"},{wonder_progress_v1:wonderDone(["perseus"])}]){
  const q=setup();for(const [k,v] of Object.entries(proof))q.map.set(k,v);assert.equal(q.api.isUnlocked(q.card("perseus")),false);
  q.map.set("math10_state",math(3,30));assert.equal(q.api.isUnlocked(q.card("perseus")),true);
  q.map.delete("math10_state");for(const k of Object.keys(proof))q.map.delete(k);const again=setup(Object.fromEntries(q.map));assert.equal(again.api.isUnlocked(again.card("perseus")),true);
 }
});
test("preview has no migration side effects, broken storage is safe and campaign rewards bypass extra goals",()=>{
 const p=setup({},{preview:true});assert.equal(p.api.isUnlocked(p.card("perseus")),true);assert.equal(p.map.has(KEY),false);
 const q=setup({[KEY]:"broken",math10_state:"null",wonder_progress_v1:"broken"},{blocked:true});assert.equal(q.api.isUnlocked(q.card("perseus")),false);assert.equal(q.api.isUnlocked(q.card("mermaid")),false);
 const r=setup({},{recruited:["perseus"]});assert.equal(r.api.isUnlocked(r.card("perseus")),true);
 assert.equal(setup().api.isUnlocked(q.card("sseugumi")),false);
 assert.equal(setup({},{ending:1}).api.isUnlocked(q.card("sseugumi")),true);
});
test("detail navigation goes to the missing Wonder card first then math, with progress in plain language",()=>{
 const q=setup(),c=q.card("perseus");assert.equal(q.api.unlockDestination(c).href,"../wonder/?card=perseus&from=cards");
 assert.match(q.api.unlockLeadPhrase(c),/「페르세우스」/);assert.match(q.api.unlockLeadPhrase(c),/3일 \+ 30문제/);
 q.map.set("wonder_progress_v1",wonderDone(["perseus"]));assert.equal(q.api.unlockDestination(c).href,"../math/");assert.match(q.api.unlockLeadPhrase(c),/완료/);
 const m=q.card("mermaid");assert.equal(q.api.unlockDestination(m).href,"../math/");assert.match(q.api.unlockLeadPhrase(m),/5일 \+ 60문제/);assert.doesNotMatch(q.api.unlockLeadPhrase(m),/이야기|궁금해요/);
 assert.match(q.api.unlockLeadPhrase(q.card("kimhongdo")),/A등급.*5일 \+ 40문제/);
 assert.doesNotMatch(q.api.unlockLeadPhrase(q.card("kimhongdo")),/이야기|이어서/);
});
