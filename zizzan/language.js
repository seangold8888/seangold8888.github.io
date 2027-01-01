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
  // Translate the first screen before the full dictionary arrives. One observer
  // keeps using the same rules for nicknames, fields and accessible labels.
  const terms = {
    "Sound": "소리", "Sound on": "소리 켜짐", "Sound off": "소리 꺼짐", "Parents": "부모님", "How old are you?": "몇 살이에요?", "My age": "내 나이",
    "Pup Village": "강아지 마을", "Meet your pup!": "내 강아지를 만나요!", "⭐ Level check": "⭐ 단계 찾기",
    "Pizza Parade": "피자 퍼레이드", "Pizza Top Pups": "피자 탑 퍼피", "Pizza Defenders": "피자 디펜더스",
    "Pick the right gate, grow your pup pack!":"강아지가 더 많아지는 문을 골라요!",
    "Fly up and pop the right answer!":"정답 풍선을 향해 날아가요!",
    "Answer right to build towers, save the pizza!":"문제를 풀고 탑을 세워 피자를 지켜요!",
    "Meet my pup": "내 강아지 만나기", "Opening Pup Village…": "강아지 마을로 가고 있어요…",
    "Reload village": "마을 다시 불러오기",
    // The first delivery can finish before the optional full dictionary arrives.
    "Pizza Lounge": "피자 라운지", "Number Fetch": "숫자 공놀이", "Throw": "던지기", " Games": " 게임", "Games: go to the game list": "게임: 게임 목록으로 가기",
    "My pup": "내 강아지", "Yay!": "야호!",
    "A pizza delivery… for you?": "피자 배달… 나한테 온 걸까?", "Open the pizza box": "피자 상자 열기", "Tap the box!": "상자를 눌러 봐요!", "Not now": "나중에",
    "Puppies! Pick your very own pup.": "강아지들이에요! 나만의 강아지를 골라요.", "Pup name": "강아지 이름", "Back": "뒤로", "Done": "완료",
    "Strategist": "전략가", "Guardian": "수호자", "Trail Scout": "길잡이", "Team Buddy": "팀 친구",
    "Spots patterns.": "규칙을 찾아내요.", "Stands watch.": "든든하게 지켜요.", "Finds the way.": "길을 찾아요.", "Rallies friends.": "친구들을 모아요.",
    "Could not save. Please check your storage and try again.": "저장하지 못했어요. 저장 공간을 확인하고 다시 해 보세요.",
    "My stickers": "내 스티커", "Stickers": "스티커", "Pup closet": "강아지 옷장", "Closet": "옷장", "Bones": "뼈다귀", "bones": "뼈다귀",
    "Dog Book": "강아지 도감", "Practice journey": "연습 여행", "Pup Club":"강아지 클럽", "Dig": "보물", "Treasure Dig": "보물 파기", "Pup Mail": "강아지 편지", "Mail": "편지",
    "Feedback": "의견 보내기", "Email feedback": "메일로 의견 보내기",
    "Tell us what you liked or where you got stuck. The email includes the app version. Please do not send names, personal details or your backup code.": "좋았던 점이나 어려웠던 점을 알려 주세요. 메일에는 앱 버전이 포함돼요. 이름 등 개인정보와 백업 코드는 보내지 마세요.",
    "What happened? Please do not include names, personal details or your backup code.": "어떤 일이 있었나요?\n이름 등 개인정보와 백업 코드는 보내지 마세요.",
    "Pup Village: Level check": "강아지 마을: 단계 찾기"
  };
  function tr(s) {
    if (window.ZKo) return window.ZKo(s);
    if (document.documentElement.lang !== "ko") return s;
    const key = s.replace(/\s+/g, " ");
    if (Object.prototype.hasOwnProperty.call(terms, key)) return terms[key];
    if (/^Name your .+!$/.test(key)) return "내 강아지에게 이름을 지어 줘요!";
    var m = /^Welcome, (.+)!$/.exec(key);
    if (m) return "반가워, " + m[1] + "!";
    m = /^Solve sums with (.+) and watch your pup grow\.$/.exec(key);
    if (m) {
      var name = m[1], last = name.charCodeAt(name.length - 1);
      var final = /[가-힣]$/.test(name) ? (last - 0xAC00) % 28 : /(?:[lmn]|ng)$/i.test(name);
      return name + (final ? "과" : "와") + " 함께 문제를 풀면 강아지가 쑥쑥 자라요.";
    }
    m = /^Baby (Strategist|Guardian|Trail Scout|Team Buddy)$/.exec(key);
    if (m) return "아기 " + terms[m[1]];
    m = /^(.+), Baby, (\d+ \/ \d+) sums$/.exec(key);
    if (m) return m[1] + ", 아기, " + m[2] + "문제";
    return /^Age \d+$/.test(s) ? s.slice(4) + "살" : s;
  }
  /* ---------- DOM ---------- */
  var SKIP = "script,style,[data-noko],#familyAmount,#gateQ,#gateTyped,#vSum,#bankN,#closetN,.wordmark,#albumN";
  var ATTRS = ["aria-label", "title", "placeholder", "alt"];
  function skipped(el) { return !el || el.nodeType !== 1 || !!el.closest(SKIP); }
  function doText(n) {
    // Keep answers and form values intact while still localizing their accessible labels.
    if (skipped(n.parentNode) || n.parentNode.closest("textarea,input,select,#vBalls")) return;
    var v = n.nodeValue, t = tr(v);
    if (t !== v) n.nodeValue = t;
  }
  function doAttr(el, a) { var v = el.getAttribute(a); if (v) { var t = tr(v); if (t !== v) el.setAttribute(a, t); } }
  function doAttrs(el) { for (var i = 0; i < ATTRS.length; i++) if (el.hasAttribute(ATTRS[i])) doAttr(el, ATTRS[i]); }
  function scan(node) {
    if (!node) return;
    if (node.nodeType === 3) { doText(node); return; }
    if (node.nodeType !== 1 || skipped(node)) return;
    doAttrs(node);
    var w = document.createTreeWalker(node, 5 /* elements + text */), n;
    while ((n = w.nextNode())) {
      if (n.nodeType === 3) doText(n);
      else if (!n.closest(SKIP)) doAttrs(n);
    }
  }
  function onChange(list) {
    for (var i = 0; i < list.length; i++) {
      var r = list[i];
      if (r.type === "childList") { for (var k = 0; k < r.addedNodes.length; k++) scan(r.addedNodes[k]); }
      else if (r.type === "characterData") doText(r.target);
      else if (r.attributeName && !skipped(r.target)) doAttr(r.target, r.attributeName);
    }
  }
  let watching = false;
  function watch() {
    if (watching || typeof MutationObserver === "undefined") return;
    watching = true;
    new MutationObserver(onChange).observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  window.ZHomeKo = {terms, scan, watch, text: tr};
  if (lang === "ko") watch();

 document.addEventListener("DOMContentLoaded",()=>{
   const button=document.getElementById("languageChoice");
   // 12-23 both languages stand on the button and the one in use is marked. The other one alone ("한국어" on an English screen) was read as the language in use.
   for(const label of document.querySelectorAll("#languageChoice span")){
     if(label.lang==="ko")label.textContent="한";
     label.classList.toggle("on",label.lang===lang);
   }
   button.setAttribute("aria-label",lang==="ko"?"Switch to English":"한국어로 보기");
   button.onclick=()=>{
     store(next);
     location.replace(languageURL(next));
   };
   button.disabled=false;
   if(lang==="ko"){
     for(const a of document.querySelectorAll('a[href="privacy.html"],a[href="credits.html"]'))a.search="?lang=ko";
     if(window.QuizEN)window.QuizEN.text=p=>String(p.text||"").replace(/□/g,"?");
   }
 });
})();
