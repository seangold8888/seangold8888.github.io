(function(root){
  'use strict';
  /* 패션쇼: 주제 카드 → 꾸미기 → 무대 워킹 → 심사위원 3명의 별점.
     기존 옷장 그림만 다시 쓰고, 옷장 저장(princess:outfits)은 절대 바꾸지 않는다. */
  const KEY='princess:fashion:v1';
  const THEMES=Object.freeze([
    {id:'beach',title:'바닷가 소풍',icon:'🏖️',colors:['#6fc3ff','#5fd9c9','#ffffff','#ffd93d'],line:'파도 소리 들리는 바닷가로 소풍 가요!',likes:'여름 원피스 · 샌들 · 양산 · 바닷속 배경 · 물고기 친구'},
    {id:'ball',title:'왕궁 무도회',icon:'👑',colors:['#ffd93d','#6fc3ff','#c98bff','#ffffff','#ff8fc1'],line:'반짝이는 샹들리에 아래 무도회가 열려요.',likes:'무도회 드레스 · 유리 구두 · 왕관 · 부채 · 무도회장'},
    {id:'snow',title:'눈 오는 날',icon:'❄️',colors:['#ffffff','#6fc3ff','#c98bff','#ff5a6e'],line:'하얀 눈이 펑펑! 따뜻하게 입고 나가요.',likes:'겨울 코트 · 부츠 · 스카프 · 눈 내리는 날 · 토끼 친구'},
    {id:'flower',title:'꽃밭 생일파티',icon:'🌷',colors:['#ff8fc1','#ffd93d','#7ad97a','#ff9a4d'],line:'꽃밭에서 친구 생일파티를 열어요!',likes:'꽃 드레스 · 꽃관 · 꽃다발 · 풍선 · 꽃밭 · 나비 친구'},
    {id:'starry',title:'달빛 밤 산책',icon:'🌙',colors:['#3b3f7a','#8a7dff','#c98bff','#ffd93d'],line:'별이 반짝이는 밤, 살금살금 산책해요.',likes:'달빛 마법사 · 달빛 관 · 요술봉 · 망토 · 밤하늘 · 아기 용'},
    {id:'candy',title:'사탕 나라 파티',icon:'🍭',colors:['#ff8fc1','#c98bff','#6fc3ff','#ffffff'],line:'달콤달콤 사탕 나라에 초대받았어요!',likes:'발레 튜튜 · 큰 리본 · 막대사탕 · 요정 날개 · 사탕 나라 · 햄스터'},
    {id:'hanok',title:'한옥 마당 잔치',icon:'🏮',colors:['#ff8fc1','#ff5a6e','#7ad97a','#ffd93d'],line:'한옥 마당에서 신나는 잔치가 열려요.',likes:'한복 · 꽃신 · 배씨댕기 · 노리개 · 한옥 마당 · 두꺼비'},
    {id:'forest',title:'숲속 탐험',icon:'🌲',colors:['#7ad97a','#8b5a3c','#ff9a4d','#ffd93d'],line:'숲속 비밀 길을 따라 탐험을 떠나요!',likes:'모험가 옷 · 부츠 · 배낭 · 바구니 · 숲속 · 아기 사슴'}
  ].map(t=>Object.freeze({...t,colors:Object.freeze(t.colors)})));
  // 기존 아이템마다 어울리는 주제 꼬리표. 새 그림 없이 기존 id만 쓴다.
  const ITEM_TAGS={
    dress:{ballgown:['ball','starry'],aline:['flower','forest'],party:['flower','candy','beach'],mermaidline:['ball','beach'],hanbok:['hanok'],tutu:['candy','flower'],tail:['beach'],winter:['snow'],star:['starry'],rainbow:['flower','candy'],summer:['beach','flower','forest'],rose:['ball','flower'],adventure:['forest','snow']},
    shoes:{pumps:['ball'],glass:['ball','starry'],boots:['snow','forest','starry'],sneakers:['forest','candy'],sandals:['beach','flower'],ballet:['candy','flower'],rain:['snow','forest'],slippers:['snow'],kkotsin:['hanok']},
    crown:{crown:['ball'],tiara:['ball','snow'],flowers:['flower','hanok','beach'],bow:['candy','flower'],starclip:['starry','beach'],pearls:['beach','ball'],witch:['starry'],bunny:['candy','snow'],catears:['candy'],hennin:['ball'],daenggi:['hanok'],moon:['starry'],veil:['ball']},
    neck:{pearls:['ball','beach'],heart:['candy','flower'],gem:['ball','starry'],scarf:['snow','forest'],choker:['candy','ball'],star:['starry'],norigae:['hanok'],flowerlei:['flower','beach']},
    hand:{wand:['starry','snow'],fan:['ball','hanok'],bouquet:['flower'],umbrella:['beach'],bag:['forest','beach'],balloon:['flower','candy'],book:['starry','forest'],lollipop:['candy'],sword:['forest'],mirror:['ball'],basket:['forest','hanok','beach']},
    back:{fairy:['candy','flower'],butterfly:['flower','forest'],cape:['starry','snow','ball'],angel:['snow'],bat:['starry'],backpack:['forest','beach']},
    pet:{cat:['ball','starry'],dog:['beach','forest'],rabbit:['snow','forest'],bird:['flower','hanok'],frog:['forest'],unicorn:['candy','ball'],deer:['snow','forest'],butterfly:['flower'],dragon:['starry'],hamster:['candy'],mouse:['ball'],fish:['beach'],toad:['hanok']},
    bg:{plain:['candy'],castle:['ball'],forest:['forest'],sea:['beach'],night:['starry'],cherry:['flower'],ballroom:['ball'],snow:['snow'],rainbow:['flower','candy'],candy:['candy'],tower:['starry'],meadow:['flower'],hanok:['hanok'],rosecastle:['ball']}
  };
  const ACCESSORIES=['shoes','crown','neck','hand','back'];
  const COLOR_NAMES={'#ff8fc1':'분홍','#ff5a6e':'빨강','#ff9a4d':'주황','#ffd93d':'노랑','#7ad97a':'초록','#5fd9c9':'민트','#6fc3ff':'하늘','#8a7dff':'보라','#c98bff':'연보라','#ffffff':'하양','#3b3f7a':'남색','#8b5a3c':'갈색'};
  // 주제 카드 창에 비치는 풍경(기존 배경 그림)
  const SCENES={beach:'sea',ball:'castle',snow:'snow',flower:'meadow',starry:'night',candy:'candy',hanok:'hanok',forest:'forest'};
  const JUDGES=Object.freeze([
    {id:'mong',face:'🐰',name:'몽글이',role:'토끼 재봉사',looks:'옷과 색깔'},
    {id:'banjjak',face:'🦉',name:'반짝이',role:'부엉이 보석상',looks:'반짝 장식'},
    {id:'kong',face:'🦔',name:'콩콩이',role:'고슴도치 무대감독',looks:'무대와 친구'}
  ].map(Object.freeze));
  const theme=id=>THEMES.find(t=>t.id===id)||null;
  const tagged=(cat,id,themeId)=>!!id&&(ITEM_TAGS[cat]?.[id]||[]).includes(themeId);
  const suggestions=(cat,themeId)=>Object.keys(ITEM_TAGS[cat]||{}).filter(id=>tagged(cat,id,themeId));
  function wornAccessories(state){
    const tail=state?.dress?.id==='tail';
    return ACCESSORIES.filter(k=>state?.[k]?.id&&!(k==='shoes'&&tail));
  }
  function checklist(themeId,state){
    const t=theme(themeId);state=state||{};
    if(!t)return {dress:false,color:false,accessories:0,bg:false,pet:false};
    const colorful=wornAccessories(state).concat(state.dress?.id?['dress']:[])
      .some(k=>t.colors.includes(String(state[k].color||'').toLowerCase()));
    const rainbow=state.dress?.id==='rainbow'&&tagged('dress','rainbow',t.id);
    return {
      dress:tagged('dress',state.dress?.id,t.id),
      color:colorful||rainbow,
      accessories:wornAccessories(state).filter(k=>tagged(k,state[k].id,t.id)).length,
      bg:tagged('bg',state.bg,t.id),
      pet:tagged('pet',state.pet?.id,t.id)
    };
  }
  const q=s=>'‘'+s+'’';
  /* 심사: 심사위원마다 기본 별 3개에서 시작해 맞춘 만큼 더한다. 절대 3개 아래로 내려가지 않는다. */
  function judge(themeId,state,nameOf){
    const t=theme(themeId);if(!t)return null;state=state||{};
    const name=typeof nameOf==='function'?nameOf:(cat,id)=>id;
    const c=checklist(themeId,state);
    const pick=(cat)=>{const list=suggestions(cat,t.id).filter(id=>state[cat]?.id!==id);return list.length?q(name(cat,list[0])):'';};
    const colorWords=t.colors.slice(0,2).map(x=>COLOR_NAMES[x]).join('·');
    // 1) 몽글이: 옷 + 색깔
    const dressName=state.dress?.id?q(name('dress',state.dress.id)):'';
    let a;
    if(c.dress&&c.color)a={hits:2,text:dressName+'에 색깔까지! '+t.title+'에 딱 맞아요.',tip:''};
    else if(c.dress)a={hits:1,text:dressName+', '+t.title+'에 정말 잘 어울려요!',tip:'💡 '+colorWords+' 색으로 바꿔 봐도 예뻐요.'};
    else if(c.color)a={hits:1,text:'색깔이 정말 예뻐요! 오늘 분위기랑 딱이에요.',tip:pick('dress')?'💡 '+pick('dress')+'도 잘 어울려요.':''};
    else a={hits:0,text:'나만의 멋진 스타일이에요! 당당해서 좋아요.',tip:'💡 '+(pick('dress')?pick('dress')+'에 ':'')+colorWords+' 색은 어때요?'};
    // 2) 반짝이: 장식(신발·왕관·목걸이·손·날개)
    const shiny=wornAccessories(state).filter(k=>tagged(k,state[k].id,t.id)).map(k=>q(name(k,state[k].id)));
    const accTip=()=>{const ideas=ACCESSORIES.filter(k=>!(state[k]?.id&&tagged(k,state[k].id,t.id))).map(pick).filter(Boolean).slice(0,2);return ideas.length?'💡 '+ideas.join(', ')+'도 반짝반짝해요.':'';};
    let b;
    if(shiny.length>=2)b={hits:2,text:shiny.slice(0,2).join(', ')+'! 반짝반짝 완벽해요.',tip:''};
    else if(shiny.length===1)b={hits:1,text:shiny[0]+' 고른 눈이 최고예요!',tip:accTip()};
    else b={hits:0,text:'깔끔하고 멋진 차림이에요!',tip:accTip()};
    // 3) 콩콩이: 무대(배경) + 친구
    const bgName=state.bg?q(name('bg',state.bg)):'',petName=state.pet?.id?q(name('pet',state.pet.id)):'';
    let k;
    if(c.bg&&c.pet)k={hits:2,text:bgName+' 무대에 '+petName+' 친구까지, 무대가 살아나요!',tip:''};
    else if(c.bg)k={hits:1,text:bgName+' 무대가 정말 멋져요!',tip:pick('pet')?'💡 '+pick('pet')+' 친구랑 같이 와도 좋아요.':''};
    else if(c.pet)k={hits:1,text:petName+' 친구랑 함께라 더 즐거워요!',tip:pick('bg')?'💡 '+pick('bg')+' 배경이 잘 어울려요.':''};
    else k={hits:0,text:'워킹이 정말 당당했어요! 박수 짝짝!',tip:'💡 '+[pick('bg')&&pick('bg')+' 배경',pick('pet')&&pick('pet')+' 친구'].filter(Boolean).join(', ')+'도 좋아요.'};
    const judges=[a,b,k].map((r,i)=>({...JUDGES[i],stars:3+r.hits,text:r.text,tip:r.tip}));
    const total=judges.reduce((s,j)=>s+j.stars,0);
    return {themeId:t.id,judges,total,max:15,perfect:total===15};
  }
  function headline(result){
    if(!result)return '';
    if(result.perfect)return '완벽한 무대! 황금 트로피를 받았어요!';
    if(result.total>=13)return '반짝반짝 멋진 무대! 리본을 받았어요!';
    return '당당한 무대! 리본을 받았어요!';
  }
  /* 다음 목표 하나: 아직 안 맞춘 것 중 첫 번째를 고르러 갈 탭과 단추 글. 다 맞췄으면 null. 점수 계산은 건드리지 않는다. */
  function nextGoal(themeId,state,nameOf){
    const t=theme(themeId);if(!t)return null;state=state||{};
    const name=typeof nameOf==='function'?nameOf:(cat,id)=>id,c=checklist(themeId,state);
    const idea=cat=>{const id=suggestions(cat,t.id).find(x=>state[cat]?.id!==x&&state[cat]!==x);return id?q(name(cat,id)):'';};
    const left=(c.dress?0:1)+(c.color?0:1)+(2-Math.min(c.accessories,2))+(c.bg?0:1)+(c.pet?0:1);
    if(!left)return null;
    let tab,what;
    if(!c.dress){tab='dress';what=idea('dress');}
    else if(!c.color){tab='dress';what=t.colors.slice(0,2).map(x=>COLOR_NAMES[x]).join('·')+' 색';}
    else if(c.accessories<2){tab=ACCESSORIES.find(k=>!(state[k]?.id&&tagged(k,state[k].id,t.id))&&suggestions(k,t.id).length&&!(k==='shoes'&&state.dress?.id==='tail'))||'crown';what=idea(tab);}
    else if(!c.bg){tab='bg';what=idea('bg')+' 배경';}
    else{tab='pet';what=idea('pet')+' 친구';}
    return {tab,left,label:left===1?what+'만 고르면 황금 트로피! →':'💡 '+what+' 고르러 가기 →'};
  }
  function emptyShelf(){return {version:1,themes:{},current:null,shows:0};}
  function readShelf(storage){
    try{
      const raw=JSON.parse(storage.getItem(KEY)||'null');
      if(!raw||raw.version!==1||typeof raw.themes!=='object'||!raw.themes)return emptyShelf();
      const themes={};
      for(const t of THEMES){
        const r=raw.themes[t.id];if(!r||typeof r!=='object')continue;
        const best=Math.max(9,Math.min(15,Math.round(+r.best||0)));
        themes[t.id]={best,perfect:r.perfect===true||best===15,count:Math.max(1,Math.round(+r.count||1))};
      }
      return {version:1,themes,current:theme(raw.current)?raw.current:null,shows:Math.max(0,Math.round(+raw.shows||0))};
    }catch(_){return emptyShelf();}
  }
  function writeShelf(storage,shelf){try{storage.setItem(KEY,JSON.stringify(shelf));return true;}catch(_){return false;}}
  function setCurrent(storage,id){const s=readShelf(storage);s.current=theme(id)?id:null;return writeShelf(storage,s);}
  function recordShow(storage,result){
    const s=readShelf(storage),t=result&&theme(result.themeId);if(!t)return {ok:false,shelf:s};
    const prev=s.themes[t.id],next={best:Math.max(prev?.best||0,result.total),perfect:!!(prev?.perfect||result.perfect),count:(prev?.count||0)+1};
    const out={...s,themes:{...s.themes,[t.id]:next},shows:s.shows+1};
    const ok=writeShelf(storage,out);
    return {ok,shelf:ok?out:s,newRibbon:!prev,newTrophy:!!result.perfect&&!prev?.perfect};
  }
  function draw(shelf,exclude,rand=Math.random){
    const fresh=THEMES.filter(t=>t.id!==exclude&&!shelf?.themes?.[t.id]?.perfect);
    const pool=fresh.length?fresh:THEMES.filter(t=>t.id!==exclude);
    return pool[Math.floor(rand()*pool.length)%pool.length];
  }

  function mount(api){
    const d=document;let storage;
    try{storage=root.localStorage;storage.getItem(KEY);}catch(_){storage={getItem:()=>null,setItem:()=>{throw Error('no storage');}};}
    const safeStore={getItem:k=>{try{return storage.getItem(k);}catch(_){return null;}},setItem:(k,v)=>storage.setItem(k,v)};
    const el=(tag,cls,text)=>{const n=d.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
    const label=(n,text)=>root.PrincessIcons?.label?root.PrincessIcons.label(n,text):(n.textContent=text,n);
    const crest=t=>root.PrincessIcons?.crest?root.PrincessIcons.crest(t.id,t.icon):el('span','',t.icon);
    const button=(text,fn,cls='fs-button')=>{const b=label(el('button',cls),text);b.type='button';b.addEventListener('click',fn);return b;};
    const nameOf=(cat,id)=>{try{return api.itemName(cat,id)||id;}catch(_){return id;}};
    const reduce=()=>{try{return root.matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(_){return false;}};

    // ---------- 소리(녹음 파일, 말소리 합성 없음) ----------
    const SOUNDS={clap:['applause',.6],step:['step',.35],star:['star',.45],drum:['drumroll',.45],fanfare:['fanfare',.6],trophy:['winbig',.6],
      ooh:['ooh',.5],cheer:['cheer',.55],firework:['firework',.45],ok:['correct',.55],ready:['levelup',.55]};
    function sfx(kind,opt){const s=SOUNDS[kind];if(s&&api.sfx)try{api.sfx(s[0],s[1],opt);}catch(_){}}
    const STAR_RATES=[1,1.06,1.12,1.19,1.26],OK_RATES=[1,1.12,1.26,1.41,1.5];

    // ---------- 입구 버튼과 진행 막대 ----------
    const navHost=d.querySelector('.outing-nav')||d.querySelector('header');
    const entry=button('🎤 패션쇼',()=>{api.sound('click');openPick();},'fs-button fs-entry');entry.dataset.fashionEntry='true';
    navHost.append(entry);
    const bar=el('section','fs-bar');bar.hidden=true;bar.setAttribute('aria-label','패션쇼 준비');
    const barTitle=el('strong','fs-bar-title'),chips=el('div','fs-chips');
    const goStage=button('',()=>{startShow();settle();},'fs-button fs-primary fs-go'),goReady=el('span','fs-go-ready','준비 완료! ');
    goReady.hidden=true;goStage.append(goReady,label(el('span'),'무대로! 🎤'));
    bar.append(barTitle,chips,goStage,button('🃏 주제',()=>{api.sound('click');openPick();}),button('✕',stopTheme,'fs-button fs-close'));
    bar.lastChild.setAttribute('aria-label','패션쇼 그만하기');
    (d.querySelector('.outing-quest')||navHost).after(bar);

    function dialog(name,cls){
      const node=el('dialog','fs-dialog '+cls),head=el('div','fs-head'),title=label(el('h2'),name);
      title.id='fs-title-'+cls;node.setAttribute('aria-labelledby',title.id);
      head.append(title);node.append(head);d.body.append(node);return {node,head,title};
    }

    // ---------- 주제 카드 뽑기 + 트로피 진열장 ----------
    const pick=dialog('🎤 오늘의 패션쇼 주제','fs-pick');
    pick.head.append(button('닫기',()=>{settle();pick.node.close();}));
    const card=el('div','fs-card'),cardIcon=el('span','fs-card-icon'),cardTitle=el('strong','fs-card-title'),cardLine=el('p','fs-card-line'),cardLikes=el('p','fs-card-likes');
    const cardScene=el('img','fs-card-scene');cardScene.alt='';cardScene.addEventListener('error',()=>{cardScene.hidden=true;});
    card.append(cardScene,cardIcon,cardTitle,cardLine,cardLikes);
    // 다시 열 때 지난 뒤집기 애니메이션이 재생되지 않도록 끝나면 지운다.
    card.addEventListener('animationend',e=>{card.classList.remove('is-pop');if(e.target===card){card.classList.remove('is-flip');card.classList.add('is-pop');}});
    const pickRow=el('div','fs-row');
    pickRow.append(button('🃏 다른 카드 뽑기',()=>{drawn=draw(readShelf(safeStore),drawn?.id);sfx('drum');showCard(true);}),button('👗 이 주제로 꾸미기 →',chooseTheme,'fs-button fs-primary'));
    const shelfTitle=label(el('h3','fs-shelf-title'),'🏆 트로피 진열장'),shelfNote=el('p','fs-shelf-note'),shelfGrid=el('div','fs-shelf');
    pick.node.append(card,pickRow,shelfTitle,shelfNote,shelfGrid);
    let drawn=null,active=null;
    function renderShelf(target,note){
      const s=readShelf(safeStore);target.replaceChildren();
      for(const t of THEMES){
        const r=s.themes[t.id],slot=el('div','fs-slot'+(r?.perfect?' is-trophy':r?' is-ribbon':''));slot.dataset.shelf=t.id;
        // 빈 칸은 글 대신 받을 리본의 그림자. 읽어 주는 이름에는 비어 있다고 남긴다.
        const award=label(el('span','fs-slot-award'),r?.perfect?'🏆':'🎀');award.append(crest(t));slot.append(award,el('strong','',t.title));
        if(r)slot.append(el('small','','별 '+r.best+'개'));else{slot.setAttribute('role','img');slot.setAttribute('aria-label',t.title+' 아직 비어 있어요');}
        target.append(slot);
      }
      if(note){const cleared=Object.keys(s.themes).length,golden=Object.values(s.themes).filter(r=>r.perfect).length;note.textContent='리본 '+cleared+' / '+THEMES.length+' · 황금 트로피 '+golden+' / '+THEMES.length;}
    }
    function showCard(flip){
      card.dataset.theme=drawn.id;cardIcon.replaceChildren(crest(drawn));const scene=api.background(SCENES[drawn.id]);if(cardScene.getAttribute('src')!==scene){cardScene.hidden=false;cardScene.src=scene;}cardTitle.textContent=drawn.title;cardLine.textContent=drawn.line;cardLikes.textContent='좋아해요: '+drawn.likes;
      if(flip&&!reduce()){card.classList.remove('is-flip','is-pop');void card.offsetWidth;card.classList.add('is-flip');}
    }
    function openPick(forceNew){
      const s=readShelf(safeStore),fresh=forceNew===true||!active;drawn=fresh?draw(s,active?.id):active;showCard(fresh);renderShelf(shelfGrid,shelfNote);
      if(!pick.node.open)pick.node.showModal();
    }
    function chooseTheme(){
      active=drawn;setCurrent(safeStore,active.id);settle();pick.node.close();api.sound('tada');refresh();
      api.selectTab('dress');
    }
    function stopTheme(){active=null;setCurrent(safeStore,null);bar.hidden=true;api.sound('click');}
    const CHIP_DEFS=[
      {key:'dress',icon:'👗',label:'옷',tab:'dress'},{key:'color',icon:'🎨',label:'색깔',tab:'dress'},
      {key:'accessories',icon:'💎',label:'장식',tab:'crown'},{key:'bg',icon:'🏰',label:'무대',tab:'bg'},{key:'pet',icon:'🐾',label:'친구',tab:'pet'}
    ];
    // 직전에 본 칩 상태. 같은 주제에서 새로 ✓가 된 칩만 통 튀고 소리가 난다(주제를 막 골랐을 때·✓가 풀릴 때는 조용히).
    let seen=null;
    function refresh(){
      if(!active){bar.hidden=true;seen=null;return;}
      loadArt();bar.hidden=false;const c=checklist(active.id,api.snapshot().state);
      barTitle.replaceChildren(crest(active),' '+active.title);chips.replaceChildren();
      const before=seen&&seen.theme===active.id?seen:null,now={theme:active.id,ok:{},acc:Math.min(c.accessories,2)};
      let count=0,gained=false;
      for(const def of CHIP_DEFS){
        const v=c[def.key],ok=def.key==='accessories'?v>=2:!!v;
        const chip=button(def.icon+' '+def.label+(def.key==='accessories'?' '+Math.min(v,2)+'/2':ok?' ✓':''),()=>{api.sound('click');api.selectTab(def.tab);},'fs-chip'+(ok?' is-ok':''));
        // 색깔 칩은 이 주제가 좋아하는 색 세 개를 그대로 보여 준다
        if(def.key==='color'){const dots=el('span','fs-chip-dots');for(const x of active.colors.slice(0,3)){const i=el('i');i.style.background=x;dots.append(i);}chip.replaceChildren(dots,def.label+(ok?' ✓':''));}
        chip.dataset.check=def.key;chip.setAttribute('aria-label',def.label+(ok?' 잘 어울려요':' 골라 보기'));chips.append(chip);
        now.ok[def.key]=ok;if(ok)count++;
        const fresh=!!before&&ok&&!before.ok[def.key];
        if(fresh)gained=true;
        if(fresh||(before&&def.key==='accessories'&&now.acc>before.acc))chip.classList.add('is-new');
      }
      const all=count===CHIP_DEFS.length;now.all=all;
      goStage.classList.toggle('is-ready',all);goReady.hidden=!all;
      if(gained){sfx('ok',{rate:OK_RATES[count-1],at:.1});if(all&&!before.all)sfx('ready',{at:.36});}
      seen=now;
    }

    // ---------- 무대 ----------
    const show=dialog('🎤 패션쇼','fs-show');
    const skip=button('빨리 보기',()=>{fast=true;flushWaits();}),closeShow=button('닫기',()=>{settle();show.node.close();});
    skip.prepend(el('i','fs-ff'));show.head.append(skip,closeShow);
    const layout=el('div','fs-show-layout'),runway=el('div','fs-runway'),screen=el('div','fs-screen'),screenImg=el('img');screenImg.alt='';screen.append(screenImg);
    const floor=el('div','fs-floor'),spot=el('div','fs-spot'),actor=el('div','fs-actor'),bob=el('div','fs-bob'),sparkles=el('div','fs-sparkles'),curtainL=el('div','fs-curtain fs-curtain-l'),curtainR=el('div','fs-curtain fs-curtain-r');
    const audience=el('div','fs-audience');for(const f of ['🐻','🐱','🐶','🐼','🦊','🐨','🐹','🐧','🐸'])audience.append(el('span','',f));
    const banner=el('div','fs-banner');
    // 상장(황금 트로피·리본 그림)은 무대 위에 크게 떴다가 위쪽 구석으로 작아진다. 그림 경로는 페이지가 준다.
    const award=el('div','fs-award'),awardImg=el('img','fs-award-img');awardImg.alt='';award.append(el('span','fs-award-rays'),awardImg);
    // 무대·커튼·관객·심사위원 그림도 페이지가 경로를 준다. 못 받으면 CSS 도형과 이모지로 남고 다시 받지 않는다.
    const artSrc=name=>{try{return api.art?api.art(name):'';}catch(_){return '';}},badFace=new Set();let artAsked=false;
    function loadArt(){
      if(artAsked)return;artAsked=true;
      for(const n of ['stage','curtain','audience']){const src=artSrc('fashion-v1/'+n);if(!src)continue;const i=new Image();i.onload=()=>show.node.classList.add('has-'+n);i.src=src;}
      for(const j of JUDGES){const src=artSrc('tour-v1/judge-'+j.id);if(src)new Image().src=src;}
    }
    function faceOf(j){
      const face=el('span','fs-judge-face'),src=badFace.has(j.id)?'':artSrc('tour-v1/judge-'+j.id);if(!src){face.textContent=j.face;return face;}
      const i=el('img');i.alt='';i.addEventListener('error',()=>{badFace.add(j.id);face.textContent=j.face;});i.src=src;face.append(i);return face;
    }
    const awardSrc=kind=>{try{return api.award?api.award(kind):'';}catch(_){return '';}};
    awardImg.addEventListener('error',()=>{awardImg.hidden=true;awardImg.removeAttribute('src');award.dataset.fallback=award.dataset.kind==='trophy'?'🏆':'🎀';});
    actor.append(bob);runway.append(screen,floor,spot,actor,sparkles,curtainL,curtainR,audience,banner,award);
    runway.setAttribute('role','img');
    const side=el('div','fs-side'),judgesBox=el('div','fs-judges'),result=el('div','fs-result'),live=el('p','fs-live');live.setAttribute('role','status');
    result.hidden=true;
    const resultIcon=el('span','fs-result-icon'),resultText=el('strong','fs-result-text'),resultStars=el('span','fs-result-stars');
    result.append(resultIcon,resultText,resultStars);
    const actions=el('div','fs-actions');actions.hidden=true;
    const albumBtn=button('📸 앨범에 넣기',saveToAlbum,'fs-button fs-primary');
    // 다음 목표 단추 하나: 리본이면 모자란 것 고르러 가기, 트로피면 다음 주제 뽑기.
    let goal=null;
    // 창이 열리고 닫히는 단추는 누르면 화면이 통째로 바뀐다. 빠르게 두 번 눌렀을 때 두 번째 탭이 새로 나타난 옷·카드에 맞지 않게 0.7초 동안 화면 누름을 막는다.
    // 느린 기기에서는 화면을 그리는 사이 타이머가 먼저 끝나 버려서, 누른 시각으로도 한 번 더 가린다.
    let settleTimer=0,settleAt=-1e4;
    d.addEventListener('click',e=>{if(e.timeStamp-settleAt<700){e.preventDefault();e.stopImmediatePropagation();}},true);
    const settle=()=>{settleAt=performance.now();d.body.classList.add('fs-settle');clearTimeout(settleTimer);settleTimer=setTimeout(()=>d.body.classList.remove('fs-settle'),700);};
    const goalBtn=button('',()=>{const g=goal;settle();show.node.close();if(g){api.sound('click');api.selectTab(g.tab);}else openPick(true);},'fs-button fs-next');
    actions.append(albumBtn,goalBtn,button('🔁 한 번 더 걷기',()=>startShow(true)),button('👗 옷 바꾸기',()=>{settle();show.node.close();}),button('🃏 다른 주제',()=>{show.node.close();openPick(true);}),button('🏆 진열장',()=>{show.node.close();openPick();}));
    side.append(judgesBox,result,live,actions);layout.append(runway,side);show.node.append(layout);
    let token=0,fast=false,run=null,waits=new Set(),saving=false;
    function flushWaits(){for(const w of [...waits]){clearTimeout(w.t);waits.delete(w);w.r();}}
    // always=true 는 '빨리 보기'를 눌렀어도 기다린다(상장 연출용). 창을 닫으면 flushWaits 로 같이 정리된다.
    function wait(ms,mine,always){return new Promise(r=>{if((fast&&!always)||mine!==token)return r();const w={r,t:0};w.t=setTimeout(()=>{waits.delete(w);r();},ms);waits.add(w);});}
    show.node.addEventListener('close',()=>{token++;flushWaits();sparkles.replaceChildren();runway.className='fs-runway';show.node.classList.remove('is-locked');refresh();});
    function scopeIds(svg){
      return svg.replace(/\bid="([^"]+)"/g,(_,id)=>'id="fs-'+id+'"').replace(/url\(#([^)]+)\)/g,(_,id)=>'url(#fs-'+id+')').replace(/href="#([^"]+)"/g,(_,id)=>'href="#fs-'+id+'"');
    }
    function actorSvg(svg){
      const doc=new DOMParser().parseFromString(scopeIds(svg),'image/svg+xml');
      doc.querySelectorAll('[data-studio-background]').forEach(n=>n.remove());
      const s=doc.documentElement;s.setAttribute('aria-hidden','true');s.removeAttribute('role');
      return new XMLSerializer().serializeToString(s);
    }
    function burst(chars,n=14){
      if(reduce())return;
      for(let i=0;i<n;i++){const s=el('span','fs-spark',chars[i%chars.length]);s.style.setProperty('--x',(6+((i*37)%88))+'%');s.style.setProperty('--y',(14+((i*53)%60))+'%');s.style.setProperty('--d',(i*.06)+'s');sparkles.append(s);}
      setTimeout(()=>{if(sparkles.childElementCount>40)sparkles.replaceChildren();},1600);
    }
    // 색종이(CSS만, 24개 이하)
    function confetti(n){
      if(reduce())return;
      const colors=['#ffd93d','#ff8fc1','#ffffff','#6fc3ff','#c98bff','#7ad97a'];
      for(let i=0;i<Math.min(n,24);i++){const c=el('i','fs-confetti');c.style.setProperty('--x',(4+((i*41)%92))+'%');c.style.setProperty('--d',((i%8)*.07)+'s');c.style.setProperty('--r',((i*67)%360)+'deg');c.style.setProperty('--h',Math.round(runway.clientHeight*1.08)+'px');c.style.background=colors[i%colors.length];sparkles.append(c);}
    }
    function starsRow(n){const row=el('span','fs-stars');row.setAttribute('aria-label','별 '+n+'개');for(let i=0;i<5;i++)row.append(el('i',i<n?'on':'','★'));return row;}
    function judgeCard(j){
      const card=el('article','fs-judge');card.dataset.judge=j.id;card.dataset.stars=String(j.stars);
      const face=faceOf(j),who=el('div','fs-judge-who');who.append(el('strong','',j.name),el('small','',j.role));
      const stars=starsRow(0),text=el('p','fs-judge-text',j.text),tip=el('p','fs-judge-tip',j.tip||'');if(!j.tip)tip.hidden=true;
      card.append(face,who,stars,text,tip);return {card,stars};
    }
    // 걷는 동안 미리 깔아 두는 빈 별 카드. 차례가 오면 judgeCard 로 바뀐다.
    function waitingCard(j){const {card}=judgeCard({...j,stars:0,text:j.looks+' 보는 중',tip:''}),dots=el('span','fs-dots');dots.append(el('i'),el('i'),el('i'));card.querySelector('.fs-judge-text').append(dots);card.classList.add('is-waiting');return card;}
    // 걷기와 심사 동안 카드 셋이 오른쪽 판을 채우고(is-tall), 결과가 나오면 .3초 동안 원래 높이로 줄어든다.
    function settleJudges(){
      const cards=[...judgesBox.children],old=cards.map(c=>c.offsetHeight);side.classList.remove('is-tall');if(reduce())return;side.classList.add('is-settling');setTimeout(()=>side.classList.remove('is-settling'),320);
      cards.forEach((c,i)=>{const h=c.offsetHeight;if(old[i]-h>4&&c.animate)c.animate([{height:old[i]+'px'},{height:h+'px'}],{duration:300,easing:'ease-out'});});
    }
    async function startShow(again){
      if(!active)return;loadArt();
      const snap=api.snapshot(),mine=++token;flushWaits();fast=reduce();saving=false;
      run={theme:active,state:JSON.parse(JSON.stringify(snap.state)),princess:snap.princess,result:judge(active.id,snap.state,nameOf),saved:false};
      label(show.title,'🎤 패션쇼 · '+active.title);
      runway.setAttribute('aria-label',run.princess.name+'의 '+active.title+' 패션쇼 무대');
      try{screenImg.src=api.background(run.state.bg);}catch(_){screenImg.removeAttribute('src');}
      try{bob.innerHTML=actorSvg(api.render(run.state,run.princess));}catch(_){bob.replaceChildren(el('p','fs-missing','공주 그림을 불러오지 못했어요.'));}
      banner.replaceChildren(crest(active),' '+active.title);
      judgesBox.replaceChildren(...JUDGES.map(waitingCard));side.classList.add('is-tall');
      result.hidden=true;actions.hidden=true;albumBtn.disabled=false;label(albumBtn,'📸 앨범에 넣기');sparkles.replaceChildren();
      // 상장 그림은 미리 받아 둔다(결과 때 바로 뜨게). 폰에서 한 번 더 걸을 때는 무대가 보이게 맨 위로.
      const kind=run.result.perfect?'trophy':'ribbon';award.dataset.kind=kind;delete award.dataset.fallback;awardImg.hidden=false;
      const src=awardSrc(kind);if(src){if(awardImg.getAttribute('src')!==src)awardImg.src=src;}else{awardImg.hidden=true;award.dataset.fallback=run.result.perfect?'🏆':'🎀';}
      show.node.classList.remove('is-locked');show.node.scrollTop=0;
      skip.hidden=false;live.textContent=again?'한 번 더 무대로!':'곧 무대가 열려요!';
      runway.className='fs-runway is-dark';
      if(!show.node.open)show.node.showModal();
      void runway.offsetWidth;
      sfx('drum');
      await wait(700,mine);if(mine!==token)return;
      runway.classList.add('is-open');live.textContent=run.princess.name+' 입장!';
      await wait(500,mine);if(mine!==token)return;
      runway.classList.add('is-walking');
      for(let i=0;i<6&&mine===token&&!fast;i++){sfx('step');await wait(380,mine);}
      if(mine!==token)return;
      runway.classList.remove('is-walking');runway.classList.add('is-front','is-pose','is-lit');
      live.textContent='반짝! 멋진 포즈!';if(!fast){sfx('clap');sfx('fanfare');}burst(['✨','⭐','💖','✦']);
      await wait(1300,mine);if(mine!==token)return;
      const judges=run.result.judges;
      for(const [n,j] of judges.entries()){
        const {card,stars}=judgeCard(j);judgesBox.children[n].replaceWith(card);
        if(!fast)card.classList.add('is-enter');
        // 폰에서는 심사위원 카드가 화면 아래에 생긴다. 별이 붙는 것이 보이게 카드까지만 내려간다(이미 보이면 그대로).
        try{card.scrollIntoView({block:'nearest',behavior:fast?'auto':'smooth'});}catch(_){}
        await wait(350,mine);if(mine!==token)return;
        for(let i=0;i<5;i++){
          // 마지막 심사위원만, 내 선택으로 갈리는 네 번째 별 앞에서 숨을 죽인다(빨리 보기·줄인 움직임에서는 건너뜀).
          const tense=!fast&&n===judges.length-1&&i===3;
          if(tense){
            runway.classList.add('is-hush');card.classList.add('is-thinking');live.textContent=j.name+'가 고민하고 있어요… 두근두근!';sfx('drum',{dur:.6});
            await wait(600,mine);if(mine!==token)return;
            runway.classList.remove('is-hush');card.classList.remove('is-thinking');live.textContent='반짝! 멋진 포즈!';
          }
          if(i>=j.stars)break;
          stars.children[i].classList.add('on');
          if(!fast){
            sfx('star',{rate:STAR_RATES[i]});
            if(tense)sfx('cheer');
            if(i===4){card.classList.remove('is-enter');card.classList.add('is-five');runway.classList.remove('is-wow');void runway.offsetWidth;runway.classList.add('is-wow');sfx('ooh');}
            await wait(170,mine);if(mine!==token)return;
          }
        }
        await wait(650,mine);if(mine!==token)return;
      }
      finish(mine);
    }
    async function finish(mine){
      if(mine!==token)return;
      const r=run.result,rec=recordShow(safeStore,r),kind=r.perfect?'trophy':'ribbon',emoji=r.perfect?'🏆':'🎀';
      runway.classList.remove('is-hush','is-wow');
      runway.classList.add('is-front','is-pose','is-lit','is-done','is-award');
      result.hidden=false;result.dataset.award=kind;result.classList.toggle('is-trophy',r.perfect);
      const src=awardSrc(kind);
      if(src){const icon=el('img');icon.alt='';icon.addEventListener('error',()=>{resultIcon.textContent=emoji;});icon.src=src;resultIcon.replaceChildren(icon);}else resultIcon.textContent=emoji;
      resultText.textContent=headline(r);
      resultStars.textContent='별 '+r.total+' / '+r.max;
      goal=r.perfect?null:nextGoal(run.theme.id,run.state,nameOf);
      label(goalBtn,goal?goal.label:'🃏 다음 주제 뽑기 →');goalBtn.classList.toggle('is-trophy',!goal);
      // 상장이 뜨는 동안에는 무대와 단추를 누를 수 없다(움직이는 화면에서 잘못 눌림 방지). 닫기는 그대로 된다.
      show.node.classList.add('is-locked');
      actions.hidden=false;skip.hidden=true;settleJudges();
      live.textContent=!rec.ok?'진열장에 저장하지 못했어요. 그래도 무대는 최고였어요!':rec.newTrophy?'진열장에 황금 트로피가 생겼어요!':rec.newRibbon?'진열장에 '+run.theme.title+' 리본이 생겼어요!':'관객들이 계속 박수를 쳐요!';
      if(r.perfect){sfx('trophy');sfx('firework',{at:.15});sfx('cheer',{at:.3});}else{sfx('fanfare');sfx('clap');}
      sparkles.replaceChildren();confetti(r.perfect?24:14);burst(['✨','⭐','✦'],r.perfect?8:5);
      api.notify(r.perfect?'황금 트로피! 🏆':'리본을 받았어요! 🎀');
      const moving=!reduce();
      // 폰에서 심사 카드까지 내려가 있었으면 상장이 뜨는 무대로 먼저 올라간다
      if(moving)try{show.node.scrollTo({top:0,behavior:'smooth'});}catch(_){}
      await wait(1000,mine,moving);if(mine!==token)return;
      // 폰처럼 결과가 화면 아래에 있으면 트로피 글과 단추가 보이는 데까지 내려간다. 이미 보이면 움직이지 않는다.
      try{goalBtn.scrollIntoView({block:'nearest',behavior:moving?'smooth':'auto'});}catch(_){}
      await wait(700,mine,moving);if(mine!==token)return;
      // 상장이 구석으로 비켜나면 인형이 포즈를 한 번 더 한다.
      runway.classList.remove('is-pose');void bob.offsetWidth;runway.classList.add('is-pose','is-award-small');show.node.classList.remove('is-locked');
    }
    function drawStar(ctx,x,y,r,fill){ctx.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.45:r;ctx.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr);}ctx.closePath();ctx.fillStyle=fill;ctx.fill();}
    function roundRect(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
    async function composePhoto(capture){
      const svg=await api.exportSvg(capture.state,capture.princess),png=await api.rasterize(svg,280,453);
      const img=new Image();img.src=png;await img.decode();
      const W=280,H=453,cv=d.createElement('canvas');cv.width=W;cv.height=H;const ctx=cv.getContext('2d');
      ctx.drawImage(img,0,0,W,H);
      const glow=ctx.createRadialGradient(W/2,H*.18,10,W/2,H*.45,H*.62);glow.addColorStop(0,'rgba(255,250,220,.28)');glow.addColorStop(1,'rgba(40,10,60,.18)');ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);
      const font='PlayNunito, PlayRound, "Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif';
      roundRect(ctx,24,10,W-48,30,15);ctx.fillStyle='rgba(255,255,255,.9)';ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='#ffd86a';ctx.stroke();
      ctx.fillStyle='#6b2f74';ctx.font='900 14px '+font;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('패션쇼 · '+capture.theme.title,W/2,26);
      // 리본 또는 트로피 휘장(그림 파일 없이 도형으로)
      const cx=W-42,cy=H-62,gold=capture.result.perfect;
      ctx.fillStyle=gold?'#e5a82f':'#d83e8a';
      ctx.beginPath();ctx.moveTo(cx-14,cy+10);ctx.lineTo(cx-22,cy+42);ctx.lineTo(cx-10,cy+35);ctx.lineTo(cx-4,cy+46);ctx.lineTo(cx,cy+12);ctx.fill();
      ctx.beginPath();ctx.moveTo(cx+14,cy+10);ctx.lineTo(cx+22,cy+42);ctx.lineTo(cx+10,cy+35);ctx.lineTo(cx+4,cy+46);ctx.lineTo(cx,cy+12);ctx.fill();
      ctx.beginPath();ctx.arc(cx,cy,24,0,Math.PI*2);ctx.fillStyle=gold?'#ffd05a':'#ff8fc1';ctx.fill();ctx.lineWidth=3;ctx.strokeStyle='#fff';ctx.stroke();
      drawStar(ctx,cx,cy,14,gold?'#fff6c8':'#fff');
      roundRect(ctx,14,H-38,124,26,13);ctx.fillStyle='rgba(67,36,73,.78)';ctx.fill();
      for(let i=0;i<5;i++)drawStar(ctx,30+i*15,H-25,6.5,'#ffd93d');
      ctx.fillStyle='#fff';ctx.font='900 12px '+font;ctx.textAlign='left';ctx.fillText(String(capture.result.total),106,H-24.5);
      return cv.toDataURL('image/jpeg',.86);
    }
    async function saveToAlbum(){
      if(!run||run.saved||saving)return;
      saving=true;albumBtn.disabled=true;albumBtn.textContent='사진을 담고 있어요…';const capture=run,mine=token;
      try{
        const src=await composePhoto(capture);
        if(mine!==token)return;
        if(!api.saveAlbum({src,name:capture.princess.name+' · '+capture.theme.title+' 패션쇼',t:Date.now()}))throw new Error('storage');
        capture.saved=true;albumBtn.textContent='✓ 앨범에 넣었어요';live.textContent='📚 앨범에 패션쇼 사진을 넣었어요!';api.sound('shutter');
      }catch(e){
        if(mine!==token)return;
        live.textContent=e&&e.message==='storage'?'기기 저장 공간이 부족해요. 앨범 사진을 조금 지운 뒤 다시 눌러 주세요.':'사진을 만들지 못했어요. 다시 눌러 주세요.';
        albumBtn.disabled=false;label(albumBtn,'📸 다시 넣기');
      }finally{if(mine===token)saving=false;}
    }

    const saved=readShelf(safeStore);
    if(saved.current){active=theme(saved.current);refresh();}
    return {refresh,openPick,startShow,get active(){return active;}};
  }
  root.PrincessFashion={KEY,THEMES,ITEM_TAGS,JUDGES,COLOR_NAMES,theme,tagged,suggestions,checklist,judge,headline,nextGoal,readShelf,recordShow,setCurrent,draw,mount};
})(globalThis);
