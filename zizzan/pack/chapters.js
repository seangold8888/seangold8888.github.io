/* A short, read-only scene for each day in the four existing story arcs.
   This file loads only when the child opens an earned chapter. */
(() => {
  "use strict";
  const books = [
    [ // Olive follows a scent.
      ["field","play","trail",
        "I put my nose in the grass. Sniff, sniff. Warm bread? A red thread tickled my whiskers.",
        "풀밭에 코를 쏙 묻었어. 킁킁, 따뜻한 빵 냄새가 나! 빨간 실 한 올이 코끝을 간질였어."],
      ["brook","run","banks",
        "Two paw prints on this bank, two on the other. I jumped the stream in one big leap!",
        "개울 이쪽에 발자국 둘, 건너편에 또 둘. 나도 힘껏 뛰어서 개울을 폴짝 건넜어!"],
      ["brook","happy","scarf",
        "A red scarf fluttered in the reeds. One end was coming undone. The thread in the grass fit perfectly.",
        "갈대 사이로 빨간 목도리가 팔랑였어. 풀린 끝자락에 아까 그 빨간 실이 꼭 맞았지."],
      ["hill","play","scarf",
        "A shivering rabbit tried on the scarf. It went around twice, with just enough left for a bow.",
        "오들오들 떨던 토끼에게 목도리를 둘러 줬어. 두 바퀴 감으니 딱 리본을 묶을 만큼 남았지."],
      ["field","run","crumbs",
        "“Come and meet my grandma!” called the rabbit. Around the bend I saw three crumbs, then two more.",
        "“우리 할머니를 만나러 가자!” 토끼가 앞장섰어. 모퉁이에 빵 부스러기 세 개, 그 너머에 두 개가 더 보였어."],
      ["hill","happy","flour",
        "The air smelled sweet and spicy. The rabbit sneezed. Three little puffs of flour rose over the fence.",
        "달콤하고 알싸한 계피 향에 토끼가 재채기했어. 담장 너머로 하얀 밀가루 구름이 세 번, 퐁퐁퐁!"],
      ["bakery","happy","twist",
        "Grandma had twisted two strips of dough into a scarf. “For our best detective!” she said. It was still warm.",
        "할머니가 반죽 두 줄을 꼬아 목도리 빵을 구웠어. “우리 꼬마 탐정에게!” 빵에서 따끈한 김이 모락모락 났지."]
    ],
    [ // Dough waits for the young bird's family.
      ["hill","play","song",
        "I was counting the leaves that fell on my nose. One, two… peep! Leaves don't usually sing.",
        "코 위에 떨어진 나뭇잎을 세고 있었어. 하나, 둘… 삐약! 나뭇잎이 노래도 하나?"],
      ["field","play","chick",
        "Two bright eyes blinked under the hedge. A little bird tried its wings. Flap, flap, plop!",
        "울타리 밑에서 까만 눈 두 개가 깜박였어. 아기 새가 날개를 폈어. 파닥파닥, 폴짝!"],
      ["field","sit","chick",
        "I backed up three steps to give the bird some room. Then I sat very still. Even my tail waited.",
        "아기 새가 편하게 움직이도록 세 걸음 물러났어. 꼬리도 살랑이지 않고 가만히 기다렸지."],
      ["hill","happy","family",
        "One chirp came from below. Two came from above. Mama bird landed beside her little one.",
        "아래에서 짹 한 번, 위에서 짹짹 두 번. 엄마 새가 아기 새 옆에 사뿐히 내려앉았어."],
      ["hill","play","feather",
        "A striped feather drifted down. Four pale stripes, then a dark tip. I tucked it into our adventure book.",
        "깃털 하나가 빙글빙글 내려왔어. 연한 줄무늬 네 개에 까만 끝. 우리 모험책에 책갈피로 꽂았어."],
      ["field","sit","song",
        "Mama sang two short notes and one long one. The little bird sang them back. Can you whistle that tune?",
        "엄마 새가 짧게 두 번, 길게 한 번 노래했어. 아기 새도 따라 했어. 짹짹, 째애액! 너도 해 볼래?"],
      ["hill","run","bird",
        "The little bird flew from the first fence post to the third. I ran beside it, all four paws in the air!",
        "아기 새가 첫 번째 말뚝에서 세 번째 말뚝까지 날았어. 나도 네 발이 모두 뜨도록 옆에서 달렸지!"]
    ],
    [ // Roni makes room for someone smaller.
      ["hill","play","prints",
        "The gate was shut, but a gap at the bottom was just my size. Ears down, tummy flat, and through!",
        "문은 닫혔지만 아래에 내 몸만 한 틈이 있었어. 귀를 접고 배를 바닥에 붙여서 쏙!"],
      ["garden","play","bloom",
        "I turned left at two pink flowers and right at a yellow one. The stems made a tunnel over my head.",
        "분홍 꽃 두 송이에서 왼쪽으로, 노란 꽃 한 송이에서 오른쪽으로! 꽃줄기들이 머리 위로 터널을 만들었어."],
      ["garden","run","trail",
        "The long way home took ten jumps. Through the flowers it took just six. I went back to check.",
        "집까지 큰길로 가면 열 번 뛰어야 하는데 꽃길로 가니 여섯 번이면 됐어. 다시 뛰어 봐도 같았지!"],
      ["hill","run","prints",
        "I raced my shadow home. At the corner I stopped. My shadow stopped too, but the footsteps kept going.",
        "그림자랑 집까지 달리기 시합을 했어. 내가 멈추자 그림자도 멈췄는데, 뒤에서 또각또각 소리가 났어."],
      ["field","play","paw",
        "Beside my paw print was a much smaller one. I put my paw next to it. Two of those would fit inside mine!",
        "내 발자국 옆에 아주 작은 발자국이 있었어. 발을 대 보니 작은 발자국 두 개가 쏙 들어갈 것 같았지."],
      ["garden","sit","eyes",
        "Two green eyes peeked through the flowers. I took one step back. A tiny nose came one step closer.",
        "꽃 사이에서 초록 눈 두 개가 빼꼼 보였어. 내가 한 걸음 물러나자 작은 코가 한 걸음 다가왔지."],
      ["garden","happy","kitten",
        "“Meow!” The kitten showed me an even smaller path. This time I let my new friend lead the way.",
        "“야옹!” 아기 고양이가 더 작은 오솔길을 보여 줬어. 이번엔 새 친구가 앞장서고 내가 뒤따라갔어."]
    ],
    [ // Cheddar chases a ball and takes a bubbly bath.
      ["field","run","ball",
        "My ball bounced once on the path, twice on the grass, then vanished. I heard a great big splash.",
        "공이 길에서 한 번, 풀밭에서 두 번 튀더니 사라졌어. 잠깐 뒤에 첨벙 소리가 났지."],
      ["pond","play","float",
        "A round red dot bobbed between two lily pads. My ball! The ripples made it look like two balls.",
        "연잎 두 장 사이로 빨간 점이 둥실둥실. 내 공이야! 물결에 비친 모습까지 보니 두 개 같았어."],
      ["pond","happy","splash",
        "I paddled with my front paws, then my back paws. All four together worked best. I was swimming!",
        "앞발로 저어 보고 뒷발로도 저어 봤어. 네 발을 다 쓰니 쭉쭉 나아갔어. 나, 헤엄치고 있어!"],
      ["pond","play","ball",
        "I nudged the ball to the bank with my nose. One last push and it rolled straight into your hands.",
        "코로 공을 톡톡 밀며 물가로 돌아왔어. 마지막으로 한 번 더 톡! 공이 네 손 안으로 굴러갔어."],
      ["hill","happy","splash",
        "I shook from my nose to my tail. Drops flew in every direction. A little rainbow appeared over your shoes.",
        "코끝부터 꼬리까지 탈탈탈! 물방울이 사방으로 튀었어. 네 신발 위에 작은 무지개가 떴지."],
      ["hall","play","mud",
        "I left two rows of muddy paw prints. Three on the left and three on the right. Who made that seventh one?",
        "진흙 발자국이 두 줄로 남았어. 왼쪽에 세 개, 오른쪽에 세 개. 그런데 일곱 번째 발자국은 누구 거지?"],
      ["hall","happy","bubbles",
        "The ball had made a round muddy stamp! Into the bath we went. Now two clean noses peek out of the bubbles. One is the ball.",
        "공이 동그란 진흙 도장을 찍었구나! 같이 목욕했어. 거품 위로 내 코랑 빨간 공이 나란히 뽀송뽀송!"]
    ]
  ];
  // Each counted object in the story has a matching cut-out in the picture.
  const paw='<g fill="#a95b39" stroke="#6f3926" stroke-width="2"><ellipse cx="55" cy="68" rx="26" ry="20"/><ellipse cx="23" cy="43" rx="9" ry="13" transform="rotate(-20 23 43)"/><ellipse cx="44" cy="27" rx="9" ry="14"/><ellipse cx="68" cy="28" rx="9" ry="14"/><ellipse cx="88" cy="44" rx="9" ry="13" transform="rotate(22 88 44)"/></g>';
  const ball='<circle cx="55" cy="53" r="38" fill="#ed4036" stroke="#9e3027" stroke-width="2"/><g fill="none" stroke="#fef2a1" stroke-width="8"><path d="M22 36Q59 22 84 77M37 86Q59 39 89 37"/></g><ellipse cx="38" cy="32" rx="11" ry="6" fill="#fff" opacity=".8" transform="rotate(-31 38 32)"/>';
  const chick='<g stroke="#9b5221" stroke-width="2"><path d="M34 79v10h-9M61 78v11H49" stroke-width="4" fill="none"/><path fill="#ffd653" d="M85 44l19-11-7 25c-5 33-60 37-73 12C-2 20 55 4 68 27Q80 35 85 44Z"/><path fill="#ff9c2d" d="M25 40 6 48l19 7Z"/><path fill="#f6a732" d="M56 44q3 31 31 4-15 3-31-4Z"/></g><circle fill="#403537" cx="38" cy="37" r="5"/><circle fill="white" cx="37" cy="35" r="1.8"/><ellipse fill="#e5803d" cx="42" cy="50" rx="8" ry="4"/>';
  const kitten='<path fill="#f7ac50" stroke="#954f2d" stroke-width="3" d="M20 45 21 8 45 26Q55 23 65 26L91 8 90 45Q113 91 55 91T20 45Z"/><path fill="#ffe5bf" d="M55 57C17 42 12 88 55 88S93 42 55 57"/><path stroke="#c6763d" stroke-width="5" stroke-linecap="round" d="M45 29l2 6m8-7v10m10-9-2 6"/><g fill="#65c989" stroke="#234941" stroke-width="2"><ellipse cx="38" cy="54" rx="6" ry="8"/><ellipse cx="72" cy="54" rx="6" ry="8"/></g><path d="M38 50v8m34-8v8" stroke="#162e27" stroke-width="4" stroke-linecap="round"/><g stroke="#6a4432" fill="none" stroke-width="2"><path d="M53 67l2 2 2-2ZM55 68q-2 10-9 5m9-5q2 10 9 5M35 70l-30-3m31 9L7 82m68-12 30-3m-31 9 29 6"/></g>';
  const drops='<g fill="#92e4fb" stroke="#edffff" stroke-width="2"><path d="M36 9C43 34 64 47 41 56S18 42 36 9M13 58Q47 70 31 83T13 58M79 19Q49 43 69 50T79 19M98 59Q70 68 83 79T98 59"/></g>';
  const track=(x,y,scale)=>'<g data-track="" transform="translate('+x+' '+y+') scale('+scale+')">'+paw+'</g>';
  const prints='<g transform="translate(13 0) rotate(15 50 30) scale(.56)">'+paw+'</g><g transform="translate(55 50) rotate(-14 20 30) scale(.46)">'+paw+'</g>';
  const art={
    trail:'<path d="M9 74 Q85 104 92 54 C96 20 26 27 42 54 S76 36 50 26 Q29 18 14 28" stroke="#b12331" stroke-width="6" fill="none" stroke-linecap="round"/>',
    prints, ball, chick, kitten, splash:drops,
    banks:'<path d="M46 4Q70 29 52 53T62 102" stroke="#b5f4fc" stroke-width="16" stroke-linecap="round" fill="none"/>'+
      track(1,3,.38)+track(0,51,.38)+track(73,8,.38)+track(69,60,.38),
    paw:track(-4,14,.77)+track(73,2,.36),
    flour:[20,57,92].map((x,i)=>'<g transform="translate('+x+' '+[61,23,71][i]+')" fill="#fff9e7" stroke="#b98556" stroke-width="2"><path d="M-15 7C-28-2-20-12-11-10C-8-25 13-21 11-9C25-8 23 10 12 10Q-1 18-15 7Z"/></g>').join(""),
    twist:'<g transform="rotate(-26 56 52)" fill="none" stroke-linecap="round"><path d="M10 55Q22 22 40 52T72 53T103 54M10 49Q24 79 40 53T72 51T103 53" stroke="#8e4320" stroke-width="21"/><path d="M10 55Q22 22 40 52T72 53T103 54" stroke="#e18738" stroke-width="16"/><path d="M10 49Q24 79 40 53T72 51T103 53" stroke="#ffbc5b" stroke-width="16"/><path d="M39 51Q57 83 72 54" stroke="#e18738" stroke-width="16"/><path d="M13 46Q23 29 32 42M45 51Q55 33 65 45M80 40Q90 31 98 43" stroke="#ffe29c" stroke-width="4"/></g>',
    scarf:'<g stroke="#902b3a" stroke-width="2"><path fill="#dd2e47" d="M36 28 18 88 46 92 62 33ZM55 28 74 95 99 85 76 24Z"/><path fill="#ed4d58" d="M18 13Q64 24 91 9C107 21 96 37 85 40Q53 53 20 41Q2 36 18 13Z"/></g><path stroke="#ffe186" stroke-width="6" d="M25 65l26 6m-29 4 27 6m20-11 23-10M71 80l23-10"/>',
    crumbs:'<g fill="#ffbd54" stroke="#934721" stroke-width="1.5"><circle cx="12" cy="64" r="8"/><circle cx="31" cy="76" r="7"/><circle cx="36" cy="53" r="9"/><circle cx="79" cy="29" r="8"/><circle cx="98" cy="20" r="7"/></g>',
    family:'<g transform="translate(15 -3) scale(.9)">'+chick+'</g><g transform="translate(44 59) scale(-.38 .38)">'+chick+'</g>',
    bird:'<g transform="translate(9 -5) rotate(15 55 50)">'+chick+'</g>',
    song:'<path fill="#ffdf63" stroke="#7e4d26" stroke-width="2" d="M32 25 88 8v57c1 17-33 22-32 6 0-8 10-13 23-13V32L41 43v35c1 17-33 22-32 6 0-8 10-13 23-13Z"/>',
    feather:'<path fill="#8cbbe1" stroke="#355575" stroke-width="2" d="M26 73Q12 12 94 4Q94 79 26 73Z"/><path stroke="#fcf3d5" fill="none" stroke-width="5" d="M29 61l27 7M36 46l35 12M47 31l34 11M61 20l28 8"/><path stroke="#344963" stroke-width="4" d="M15 91 86 12"/>',
    bloom:'<g fill="#ffc8d4" stroke="#a53257" stroke-width="2">'+[25,77].map(x=>'<circle cx="'+x+'" cy="65" r="18"/><circle cx="'+x+'" cy="65" r="6" fill="#e49b28"/>').join("")+'</g><circle cx="57" cy="24" r="18" fill="#ffd257"/><circle cx="57" cy="24" r="7" fill="#945324"/>',
    eyes:'<g fill="#65c989" stroke="#173e2d" stroke-width="3"><ellipse cx="31" cy="50" rx="19" ry="22"/><ellipse cx="80" cy="50" rx="19" ry="22"/></g><path stroke="#142e20" stroke-width="7" stroke-linecap="round" d="M31 39v23m49-23v23"/>',
    float:'<ellipse cx="55" cy="73" rx="54" ry="19" fill="#65d5e8" stroke="#cef7ff" stroke-width="3"/>'+
      '<g transform="translate(24 7) scale(.56)">'+ball+'</g><ellipse cx="55" cy="76" rx="18" ry="7" fill="#ba574d" opacity=".65"/>'+
      '<g stroke="#2a7d46" stroke-width="2" fill="#a1d74f"><path d="M19 59l12-9a19 12 0 1 0 3 13Z"/><path d="M91 67l-14-6a19 11 0 1 1-3 11Z"/></g>',
    mud:[0,33,66].map(y=>track(1,y,.35)+track(43,y,.35)).join("")+
      '<circle cx="96" cy="51" r="14" fill="#a95b39" stroke="#6f3926" stroke-width="2"/>',
    bubbles:'<g transform="translate(51 35) scale(.52)">'+ball+'<g fill="#b1edfc" fill-opacity=".7" stroke="#fff" stroke-width="2"><circle cx="31" cy="62" r="22"/><circle cx="93" cy="33" r="11"/><circle cx="61" cy="36" r="25"/><circle cx="70" cy="81" r="12"/></g><path stroke="white" stroke-width="5" fill="none" stroke-linecap="round" d="M44 31q2-9 13-11M17 61q3-9 11-10"/>'
  };
  // Earned counts come from the existing journal. Navigating never writes to it.
  window.ZChapterPages = function(dlg,options){
    const {counts,tales,files,start,chapter,ko}=options;
    const t=(en,kr)=>ko?kr:en;
    const body=dlg.querySelector(".book-body");
    const path=(id,pose)=>"village/mypup/"+files[id]+"_baby"+(pose==="sit"?"":"_"+pose)+".webp";
    const unlocked=counts.map((n,i)=>Math.min(n,tales[i].length));
    const ids=files.map((_,id)=>id).filter(id=>unlocked[id]>0);
    let current=ids.includes(start)?start:ids[0], page=0;
    const name=options.name;
    const tabs=ids.map(id=>'<button type="button" data-book-pup="'+id+'"><img src="'+path(id,"sit")+'" alt=""></button>').join("");
    body.innerHTML='<div class="book-art" aria-hidden="true"><img alt=""><svg viewBox="0 0 112 104"></svg></div>'+
      '<div class="book-paper"><div class="book-shelf">'+
      '<div class="book-identity"><b></b><span></span></div>'+
      (ids.length>1?'<div role="group" class="book-pups" aria-label="'+t("Choose a pup","강아지 고르기")+'">'+tabs+'</div>':'')+
      '</div><article aria-live="polite" aria-atomic="true"><h3></h3><p class="episode-copy"></p></article>'+
      '<ol aria-label="'+t("Chapters you can read","읽을 수 있는 이야기")+'"></ol></div>';
    const find=selector=>body.querySelector(selector);
    const artwork=find(".book-art"), list=find("ol");
    const read=window.ZZRead, listen=dlg.querySelector("[data-book-read]");
    const reset=()=>{
      listen.setAttribute("aria-pressed","false");
      listen.setAttribute("aria-label",t("Read this page aloud","이 장면 듣기"));
    };
    const stop=()=>{if(listen.getAttribute("aria-pressed")==="true")read.hush();};
    const voices=()=>{
      listen.hidden=!read?.available?.();
      if(listen.hidden)stop();
    };
    reset();voices();
    document.addEventListener("zzvoiceschanged",voices);
    listen.onclick=()=>{
      if(listen.getAttribute("aria-pressed")==="true")return stop();
      const heading=find("article h3").textContent;
      const text=heading+(/[.?!]$/.test(heading)?" ":". ")+find(".episode-copy").textContent;
      if(read.narrate(text,reset)){
        listen.setAttribute("aria-pressed","true");
        listen.setAttribute("aria-label",t("Stop reading","듣기 멈추기"));
      }
    };
    // Native close events are queued. Stop speech during the action itself.
    dlg.querySelector("[data-book-close]").addEventListener("click",stop);
    dlg.addEventListener("cancel",stop);
    dlg.addEventListener("close",()=>{
      stop();
      document.removeEventListener("zzvoiceschanged",voices);
    },{once:true});
    const tabsByDog=[...body.querySelectorAll("[data-book-pup]")];
    const labels=tabsByDog.map(tab=>name(+tab.dataset.bookPup));
    for(const [i,tab] of tabsByDog.entries()){
      const id=+tab.dataset.bookPup, label=labels[i];
      // Keep the visible nickname first. Only shared names need a second cue.
      const shared=labels.some((other,j)=>j!==i&&other.toLowerCase()===label.toLowerCase());
      const base=shared&&window.ZMyPup?.defaultName?.(id);
      tab.setAttribute("aria-label",base&&base!==label?label+" · "+base:label);
      tab.onclick=()=>open(id,counts[id]-1);
    }
    function open(id,z){
      current=id;
      const n=counts[id], title=name(id);
      find(".book-identity b").textContent=title;
      find(".book-identity span").textContent=t(n+(n===1?" day":" days")+" together","함께한 모험 "+n+"일");
      for(const tab of tabsByDog)tab.setAttribute("aria-pressed",String(+tab.dataset.bookPup===id));
      list.innerHTML=tales[id].slice(0,unlocked[id]).map((pair,i)=>
        '<li><button type="button" data-page="'+i+'">'+(i+1)+'</button></li>').join("");
      list.hidden=unlocked[id]===1;
      for(const btn of list.querySelectorAll("button")){
        const i=+btn.dataset.page;
        btn.setAttribute("aria-label",t("Chapter "+(i+1),(i+1)+"화")+" · "+t(...tales[id][i]));
        btn.onclick=()=>show(i);
      }
      show(z%unlocked[id]);
    }
    function show(n){
      if(n<0 || n>=unlocked[current])return;
      stop();
      page=n;
      const [scene,pose,prop,en,kr]=books[current][n];
      const hero=artwork.querySelector("img");
      hero.src=path(current,pose);
      artwork.dataset.scene=scene;
      artwork.dataset.prop=prop;
      artwork.querySelector("svg").innerHTML=art[prop];
      find("article h3").textContent=t(...tales[current][page]);
      find(".episode-copy").textContent=t(en,kr);
      for(const btn of list.querySelectorAll("button")){
        if(+btn.dataset.page===page)btn.setAttribute("aria-current","page");
        else btn.removeAttribute("aria-current");
      }
    }
    dlg.addEventListener("keydown",e=>{
      if(e.altKey||e.metaKey||e.ctrlKey)return;
      if(e.key!=="ArrowLeft" && e.key!=="ArrowRight")return;
      e.preventDefault();
      show(page+(e.key==="ArrowRight"?1:-1));
      if(!list.hidden)list.querySelector("[aria-current]").focus({preventScroll:true});
    });
    open(current,current===start && chapter!=null?chapter:counts[current]-1);
    dlg.classList.add("illustrated");
  };
})();
