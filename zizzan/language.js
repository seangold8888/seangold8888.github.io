// Pick one language before game modules read their own settings.
// A game that reloaded after its own language switch can change the shared preference.
(() => {
 "use strict";
 const keys=["tp_lang","plane_lang_v1","td_lang_v1"];
 const shared="zizzan:language";
 const valid=s=>s==="ko"||s==="en";
 const read=k=>{try{return localStorage.getItem(k)}catch{return null}};
 const store=lang=>{
   for(const k of [shared,...keys])try{if(read(k)!==lang)localStorage.setItem(k,lang)}catch{}
 };
 const previous=read(shared);
 const query=new URLSearchParams(location.search).get("lang");
 const game=document.currentScript.dataset.game;
 const mine=game?read(keys[["parade","pups","time-defenders"].indexOf(game)]):null;
 let lang=valid(previous)?previous:/^ko\b/i.test(navigator.language)?"ko":"en";
 if(!valid(previous))lang=keys.map(read).find(valid)||lang;
 if(valid(mine)&&mine!==previous)lang=mine;
 if(valid(query))lang=query;
 // Migrate once, before a language toggle or link can overwrite the previous school.
 if(!["kr","us"].includes(read("zizzan:curriculum")))try{
   localStorage.setItem("zizzan:curriculum",(valid(previous)?previous:lang)==="ko"?"kr":"us");
 }catch{}
 document.documentElement.lang=lang;
 store(lang);
 window.addEventListener("pageshow",e=>{
   if(e.persisted&&valid(read(shared))&&read(shared)!==lang)location.replace(location.pathname+location.hash);
 });
 if(game)return;
 document.addEventListener("DOMContentLoaded",()=>{
   const button=document.getElementById("languageChoice");
   button.textContent=lang==="ko"?"EN":"한국어";
   button.setAttribute("aria-label",lang==="ko"?"Switch to English":"한국어로 보기");
   button.onclick=()=>{
     const next=lang==="ko"?"en":"ko";
     store(next);
     const url=new URL(location.href);
     if(read(shared)===next)url.searchParams.delete("lang");
     else url.searchParams.set("lang",next);
     location.replace(url.href);
   };
   if(lang==="ko"){
     for(const a of document.querySelectorAll('a[href="privacy.html"],a[href="credits.html"]'))a.search="?lang=ko";
     if(window.QuizEN)window.QuizEN.text=p=>String(p.text||"").replace(/□/g,"?");
   }
 });
})();