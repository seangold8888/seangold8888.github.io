// Pick one language before game modules read their own settings.
// A new link can select a language. Going back should retain the most recent choice.
(() => {
 "use strict";
 const keys=["tp_lang","plane_lang_v1","td_lang_v1"];
 const shared="zizzan:language";
 const valid=s=>s==="ko"||s==="en";
 // A missed read is not a missing preference. Leave unknown values alone at startup.
 function read(k){
   for(let i=0;i<2;i++)try{return localStorage.getItem(k)??null}catch{}
 }
 const store=lang=>{
   for(const k of [shared,...keys])try{if(read(k)!==lang)localStorage.setItem(k,lang)}catch{}
 };
 const previous=read(shared);
 const query=new URLSearchParams(location.search).get("lang");
 const game=document.currentScript.dataset.game;
 const own=keys[["parade","pups","time-defenders"].indexOf(game)];
 const mine=own&&read(own);
 const back=globalThis.performance?.getEntriesByType?.("navigation")?.[0]?.type==="back_forward";
 const state=globalThis.history?.state;
 const fallback=state?.zizzanLink===query;
 const stale=back&&!fallback&&valid(previous)&&valid(query)&&query!==previous;
 let lang=valid(previous)?previous:valid(mine)?mine:keys.map(read).find(valid);
 if(!lang)lang=/^ko\b/i.test(navigator.language)?"ko":"en";
 if(valid(query)&&!stale)lang=query;
 // Migrate once, before a language toggle or link can overwrite the previous school.
 const school=read("zizzan:curriculum");
 if(previous!==undefined&&school!==undefined&&!["kr","us"].includes(school))try{
   localStorage.setItem("zizzan:curriculum",(valid(previous)?previous:lang)==="ko"?"kr":"us");
 }catch{}
 document.documentElement.lang=lang;
 if(previous!==undefined||valid(query))store(lang);
 const saved=read(shared);
 // Remember a failed choice only on this history entry. On cold Back, the
 // old saved language is not a new choice if the link had to carry it.
 const keep=valid(query)&&query===lang&&saved!==lang;
 if((keep||state?.zizzanLink)&&(state==null||Object.prototype.toString.call(state)==="[object Object]")){
   try{
     const entry={...state};
     if(keep)entry.zizzanLink=lang;
     else delete entry.zizzanLink;
     history.replaceState(entry,"",location.href);
   }catch{}
 }
 // Each game reads its own key before falling back to its default. If a write
 // failed, keep a URL override for this page and its reload only.
 function languageURL(choice){
   const url=new URL(location.href);
   if(read(shared)===choice&&(!own||read(own)===choice))url.searchParams.delete("lang");
   else url.searchParams.set("lang",choice);
   return url.href;
 }
 function updateURL(choice){
   try{history.replaceState(history.state,"",languageURL(choice));}catch{}
 }
 if(stale||own&&read(own)!==lang&&query!==lang)updateURL(lang);
 window.addEventListener("pageshow",e=>{
   const now=read(shared);
   if(!e.persisted||!valid(now)||now===saved||now===lang)return;
   const url=languageURL(now);
   if(url===location.href)location.reload();
   else location.replace(url);
 });
 const next=lang==="ko"?"en":"ko";
 if(game){
   // Save before the game's own handler reloads this page.
   document.addEventListener("click",e=>{
     if(!e.target.closest?.("#langBtn,#pLang"))return;
     store(next);
     updateURL(next);
   },true);
   return;
 }
 document.addEventListener("DOMContentLoaded",()=>{
   const button=document.getElementById("languageChoice");
   // 12-23 both languages stand on the button and the one in use is marked. The other one alone ("한국어" on an English screen) was read as the language in use.
   button.innerHTML=[["en","EN"],["ko","한"]].map(([code,label])=>"<span"+(code===lang?' class="on"':"")+">"+label+"</span>").join("");
   button.setAttribute("aria-label",lang==="ko"?"Switch to English":"한국어로 보기");
   button.onclick=()=>{
     store(next);
     location.replace(languageURL(next));
   };
   if(lang==="ko"){
     for(const a of document.querySelectorAll('a[href="privacy.html"],a[href="credits.html"]'))a.search="?lang=ko";
     if(window.QuizEN)window.QuizEN.text=p=>String(p.text||"").replace(/□/g,"?");
   }
 });
})();
