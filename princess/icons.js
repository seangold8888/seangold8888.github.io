'use strict';
// Small illustrated enamel charms: one palette, lighting direction and outline.
// Inline vectors stay crisp on iPad and work offline without image downloads.
globalThis.PrincessIcons=(()=>{
  let serial=0;
  const art={
    princess:`<path d="M15 50V29C15 9 49 9 49 29V50Q32 57 15 50Z" fill="@ink"/><path d="M18 57Q20 45 32 45T46 57" fill="@rose"/><path d="M27 41V48L32 52L37 48V41" fill="@skin"/><path d="M20 28Q19 45 32 47Q45 45 44 28L34 20Q29 29 20 28Z" fill="@skin"/><path d="M21 31Q23 29 25 31M39 31Q41 29 43 31" fill="none"/><path d="M28 39Q32 42 36 39" fill="none" stroke="#b75574"/><path d="M20 19L18 8L27 12L32 4L38 12L47 8L44 20Z" fill="@gold" stroke="#b88737"/><path d="M29 14L32 10L35 14L32 18Z" fill="@rose" stroke="#b84e83"/><path d="M22 22Q25 19 28 20" fill="none" stroke="#e8c58b"/><circle cx="19" cy="36" r="2" fill="@gold"/><circle cx="45" cy="36" r="2" fill="@gold"/>`,
    hair:`<path d="M13 48C5 36 12 14 26 9C42 4 53 15 51 31L47 51Q38 57 31 48C45 34 35 28 36 19C27 30 15 27 20 44L24 51Q18 54 13 48Z" fill="@ink"/><path d="M29 13C14 22 10 34 17 46M35 15C27 30 44 37 37 48" fill="none" stroke="#c3a1a7" stroke-width="2.3"/><path d="M17 48Q10 33 21 21" fill="none" stroke="#eed2c3" stroke-width="1"/><g transform="rotate(-24 46 44)"><rect x="39" y="29" width="15" height="29" rx="5" fill="@gold" stroke="#b88737"/><path d="M43 34H51M43 39H51M43 44H51M43 49H51M43 54H50" stroke="#966132" stroke-width="2"/></g>`,
    dress:`<path d="M23 7L28 10H36L41 7L45 17L38 24L39 31Q43 42 54 53Q32 62 10 53Q22 41 25 31L26 24L19 17Z" fill="@blue" stroke="#4d69a4"/><path d="M28 11Q32 16 36 11M25 33Q22 43 17 51M39 33Q42 45 47 52M31 33L29 54" fill="none" stroke="#ddf6ff" stroke-width="2"/><path d="M25 28H39V33H25Z" fill="@gold" stroke="#bd9550"/><path d="M32 30Q22 23 21 30Q24 36 32 30Q40 23 43 29Q42 36 32 30Z" fill="@pearl" stroke="#7a94c0"/><circle cx="32" cy="30" r="2.5" fill="@gold"/><path d="M15 53Q33 58 49 53" fill="none" stroke="#7da8e7"/>`,
    shoes:`<path d="M11 29L17 13L25 21Q24 34 36 37L53 43Q60 46 57 51H28Q15 49 12 40L10 55H6L7 31Z" fill="@rose" stroke="#a6437b"/><path d="M17 17L22 22Q21 37 36 40L51 45" fill="none" stroke="#ffe3f4" stroke-width="3"/><path d="M28 51H56M8 32L7 53" fill="none" stroke="#d5ab51" stroke-width="3"/><path d="M38 39L42 34L47 39L42 44Z" fill="@pearl" stroke="#ac75a7"/><path d="M42 36V42M39 39H45" stroke="white" stroke-width="1"/>`,
    crown:`<path d="M11 44L6 19L20 29L32 9L44 29L58 19L53 44Z" fill="@gold" stroke="#b88431"/><rect x="11" y="43" width="42" height="11" rx="4" fill="@gold" stroke="#b88431"/><path d="M15 39L12 29L21 34L32 18L43 34L52 29L49 39" fill="none" stroke="#fff4c7" stroke-width="2.5"/><path d="M27 35L32 27L37 35L32 42Z" fill="@rose" stroke="#ad4672"/><path d="M32 30L30 35L32 38" fill="none" stroke="#ffe2ef"/><circle cx="6" cy="17" r="3" fill="@pearl"/><circle cx="32" cy="7" r="3" fill="@pearl"/><circle cx="58" cy="17" r="3" fill="@pearl"/><path d="M18 48H25M39 48H46" stroke="#fff7d2" stroke-width="2"/>`,
    neck:`<path d="M16 10C2 26 17 46 32 48C47 46 62 26 48 10" fill="none" stroke="#c39a54" stroke-width="3"/>${[[16,11],[12,18],[12,26],[15,34],[21,40],[27,44],[48,11],[52,18],[52,26],[49,34],[43,40],[37,44]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="4" fill="@pearl" stroke="#b2a4bd" stroke-width="1"/>`).join('')}<path d="M25 49L32 42L39 49L32 59Z" fill="@rose" stroke="#b88737" stroke-width="2.5"/><path d="M32 45L28 49L32 55" fill="none" stroke="#fff0fa" stroke-width="1.5"/>`,
    hand:`<path d="M13 55L43 20" stroke="#8063ba" stroke-width="7"/><path d="M12 53L41 20" stroke="#e6d5ff" stroke-width="2"/><path d="M41 6L45 16L56 18L48 26L50 37L40 31L30 36L32 25L24 17L36 16Z" fill="@gold" stroke="#b88737"/><path d="M41 12L42 21L50 20L44 24L45 30L40 27L35 30L37 23L31 20L39 20Z" fill="#fff3c4" stroke="none"/><path d="M15 14V22M11 18H19M53 45V53M49 49H57" stroke="#bc88de" stroke-width="2"/><circle cx="23" cy="39" r="2" fill="@rose" stroke="none"/>`,
    back:`<path d="M29 30C20 6 3 5 6 24Q9 36 25 36C4 36 10 58 24 49L31 37" fill="@violet" stroke="#8061bb"/><path d="M35 30C44 6 61 5 58 24Q55 36 39 36C60 36 54 58 40 49L33 37" fill="@blue" stroke="#6682bb"/><path d="M12 17Q19 18 27 31M14 43L26 37M52 17Q45 18 37 31M50 43L38 37" fill="none" stroke="#f3eaff" stroke-width="2.5"/><path d="M30 22L26 16M34 22L38 16" fill="none"/><ellipse cx="32" cy="34" rx="3" ry="13" fill="@gold" stroke="#a77d4e"/><circle cx="32" cy="22" r="4" fill="@pearl"/>`,
    pet:`<path d="M13 28L12 10L27 20Q32 18 37 20L52 10L51 29Q58 53 32 55Q6 53 13 28Z" fill="@pearl" stroke="#947c9f"/><path d="M17 24L17 17L23 22M41 22L47 17L47 24" fill="@rose" stroke="none"/><ellipse cx="23" cy="34" rx="2.5" ry="3.5" fill="#54435f" stroke="none"/><ellipse cx="41" cy="34" rx="2.5" ry="3.5" fill="#54435f" stroke="none"/><path d="M28 40Q32 36 36 40L32 44Z" fill="@rose" stroke="none"/><path d="M25 45Q29 49 32 44Q35 49 39 45M8 38L18 40M7 45H17M46 40L56 38M47 45H57" fill="none" stroke="#947c9f" stroke-width="1.5"/><circle cx="18" cy="41" r="3" fill="#f2c1d5" stroke="none"/><circle cx="46" cy="41" r="3" fill="#f2c1d5" stroke="none"/>`,
    bg:`<path d="M9 55V29H22V55M42 55V29H55V55" fill="@pearl" stroke="#8f83ad"/><path d="M20 55V22H44V55Z" fill="@pearl" stroke="#8f83ad"/><path d="M18 23L32 7L46 23ZM6 30L15 17L24 30ZM40 30L49 17L58 30Z" fill="@violet" stroke="#8061bb"/><path d="M32 7V2L42 5L32 8" fill="@rose" stroke="#b96591"/><path d="M27 55V44Q32 35 37 44V55" fill="@gold" stroke="#b88737"/><path d="M29 28H35V34H29ZM13 35H17V41H13ZM47 35H51V41H47Z" fill="@blue" stroke="#7c9ebe"/><path d="M6 56H58" stroke="#c2aad7" stroke-width="3"/>`
  };
  const palettes={gold:['#fff4be','#edc76c','#be883b'],rose:['#ffe3f1','#ec82b2','#b44481'],blue:['#e0f9ff','#7dbfe9','#4e80be'],pearl:['#ffffff','#f0e9f6','#c9bcd9'],ink:['#cba58c','#76515a','#352a48'],skin:['#fff0de','#f5c9ae','#e3a88b'],violet:['#f1e4ff','#c3a1ed','#8a68c6']};
  function render(key){
    if(!Object.hasOwn(art,key))throw new Error('Unknown wardrobe icon: '+key);
    const id='wardrobe-icon-'+(++serial);
    const defs=Object.entries(palettes).map(([name,colors])=>`<linearGradient id="${id}-${name}" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="${colors[0]}"/><stop offset=".5" stop-color="${colors[1]}"/><stop offset="1" stop-color="${colors[2]}"/></linearGradient>`).join('');
    return `<svg class="wardrobe-icon" data-wardrobe-icon="${key}" viewBox="0 0 64 64" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><defs>${defs}</defs><g stroke="#6e526f" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${art[key].replace(/@(\w+)/g,(_,name)=>'url(#'+id+'-'+name+')')}</g></svg>`;
  }
  /* 단추·제목의 기기 그림글자를 같은 재질의 그림으로 바꿔 보여 준다. 글자는 <s> 안에 그대로 남아서
     읽는 이름이 바뀌지 않고, 그림을 못 받으면(body.has-pi-*) 옛 그림글자가 그대로 보인다. */
  const PICS=['🎲','📸','📚','🔊','🔇','🏠','💌','📖','🎤','🔁','🃏','🎯'],SAME={'📷':'📸','📔':'📚'},DRAWN={'👗':'dress','👑':'crown','💎':'crown','🏰':'bg','🐾':'pet'},AWARD={'🏆':'trophy','🎀':'ribbon'};
  const CRESTS=['beach','ball','snow','flower','starry','candy','hanok','forest'];
  const CUT=new RegExp('('+[...PICS,...Object.keys(SAME),...Object.keys(DRAWN),...Object.keys(AWARD)].join('|')+')','u');
  function holder(kind,emoji){const i=document.createElement('i'),s=document.createElement('s');i.className='pi pi-'+kind;s.textContent=emoji;i.append(s);return i;}
  const cell=(i,n)=>{i.style.setProperty('--px',n%4);i.style.setProperty('--py',n>>2);return i;};
  function pic(emoji){
    if(DRAWN[emoji]){const i=holder('drawn',emoji);i.insertAdjacentHTML('beforeend',render(DRAWN[emoji]));return i;}
    if(AWARD[emoji])return holder(AWARD[emoji],emoji);
    return cell(holder('icons',emoji),PICS.indexOf(SAME[emoji]||emoji));
  }
  const crest=(id,emoji='')=>cell(holder('crests',emoji),Math.max(0,CRESTS.indexOf(id)));
  function label(node,text){node.replaceChildren(...String(text).split(CUT).filter(Boolean).map(x=>CUT.test(x)?pic(x):document.createTextNode(x)));return node;}
  if(typeof document!=='undefined'&&typeof Image!=='undefined')for(const [name,src] of [['icons','fashion-v2/icons.webp'],['crests','fashion-v2/crests.webp'],['trophy','fashion-v1/trophy.webp'],['ribbon','fashion-v1/ribbon.webp']]){
    const i=new Image();i.onload=()=>document.body?.classList.add('has-pi-'+name);i.src='assets/'+src;
  }
  return Object.freeze({render,label,crest,keys:Object.freeze(Object.keys(art))});
})();
