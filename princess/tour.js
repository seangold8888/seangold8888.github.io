(function(root){
  'use strict';
  /* 도도의 도전장(왕국 패션 투어): 봉투 문제 3개 → 연 취향을 보고 꾸미기 → 도도의 모델과 비밀 심사 대결.
     점수는 PrincessFashion.judge()/checklist() 를 부르기만 한다. 저장은 새 키 하나(princess_tour_v1)만 쓴다. */
  const KEY='princess_tour_v1',ART='assets/tour-v1/';
  /* 도시마다: 주제, 도도 모델의 가장 낮은 점수, 모델 코디(base=12점)와 한 단계씩 1점 오르는 바꾸기(ups, 14점까지), 봉투 속 취향 그림.
     order = 심사위원이 별을 드는 차례, style = both(양쪽 동시) | chase(도도가 먼저 다 받고 내가 쫓아감) | hold(내가 먼저 받고 도도가 쫓아옴). */
  const CITIES=Object.freeze([
    {id:'breeze',name:'꽃바람 마을',icon:'🌷',theme:'flower',score:12,order:[0,1,2],style:'both',models:['lotus','sahara','moon'],show:'crown',
      base:{dress:{id:'rose',color:'#8a7dff'},shoes:{id:'glass',color:'#c98bff'},crown:{id:'flowers',color:'#ffffff'},neck:{id:'gem',color:'#8a7dff'},hand:{id:'fan',color:'#c98bff'},back:null,pet:{id:'butterfly'},bg:'castle'},
      ups:[{hand:{id:'bouquet',color:'#ffffff'}},{dress:{id:'rose',color:'#ff8fc1'}}],
      hints:{dress:[['dress','aline'],['dress','party'],['dress','tutu']],acc1:[['crown','flowers'],['shoes','sandals'],['back','butterfly']],acc2:[['hand','bouquet'],['hand','balloon'],['neck','flowerlei']],bg:[['bg','meadow'],['bg','cherry'],['bg','rainbow']],pet:[['pet','butterfly'],['pet','bird']]}},
    {id:'wave',name:'파도 항구',icon:'🌊',theme:'beach',score:12,order:[2,0,1],style:'chase',models:['sunny','frost','sahara'],show:'held-prop',
      base:{dress:{id:'summer',color:'#ff9a4d'},shoes:{id:'sneakers',color:'#ff9a4d'},crown:{id:'bow',color:'#ff5a6e'},neck:null,hand:{id:'umbrella',color:'#ff9a4d'},back:null,pet:{id:'dog'},bg:'castle'},
      ups:[{shoes:{id:'sandals',color:'#ff9a4d'}},{bg:'sea'}],
      hints:{dress:[['dress','summer'],['dress','party'],['dress','tail']],acc1:[['shoes','sandals'],['crown','pearls'],['neck','flowerlei']],acc2:[['hand','umbrella'],['hand','basket'],['back','backpack']],bg:[['bg','sea']],pet:[['pet','fish'],['pet','dog']]}},
    {id:'snowy',name:'눈꽃 고개',icon:'❄️',theme:'snow',score:13,order:[1,2,0],style:'both',models:['lotus','sunny','moon'],show:'held-prop',
      base:{dress:{id:'winter',color:'#8a7dff'},shoes:{id:'ballet',color:'#8a7dff'},crown:{id:'bow',color:'#ffd93d'},neck:null,hand:{id:'wand',color:'#ffd93d'},back:null,pet:{id:'rabbit'},bg:'forest'},
      ups:[{shoes:{id:'boots',color:'#8a7dff'}},{dress:{id:'winter',color:'#c98bff'}}],
      hints:{dress:[['dress','winter'],['dress','adventure']],acc1:[['shoes','boots'],['shoes','slippers'],['crown','bunny']],acc2:[['neck','scarf'],['back','cape'],['hand','wand']],bg:[['bg','snow']],pet:[['pet','rabbit'],['pet','deer']]}},
    {id:'sweet',name:'사탕 골목',icon:'🍭',theme:'candy',score:13,order:[1,0,2],style:'hold',models:['sahara','moon','sunny'],show:'crown',
      base:{dress:{id:'tutu',color:'#7ad97a'},shoes:{id:'sandals',color:'#ffd93d'},crown:{id:'bow',color:'#ff9a4d'},neck:null,hand:null,back:null,pet:{id:'dog'},bg:'candy'},
      ups:[{hand:{id:'lollipop',color:'#ff9a4d'}},{dress:{id:'tutu',color:'#6fc3ff'}}],
      hints:{dress:[['dress','tutu'],['dress','party'],['dress','rainbow']],acc1:[['crown','bow'],['crown','catears'],['crown','bunny']],acc2:[['hand','lollipop'],['hand','balloon'],['back','fairy']],bg:[['bg','candy'],['bg','rainbow'],['bg','plain']],pet:[['pet','hamster'],['pet','unicorn']]}},
    {id:'lantern',name:'초롱 마당',icon:'🏮',theme:'hanok',score:13,order:[2,1,0],style:'both',models:['sunny','lotus','sahara'],show:'crown',
      base:{dress:{id:'hanbok',color:'#8a7dff'},shoes:{id:'ballet',color:'#8a7dff'},crown:{id:'daenggi',color:'#6fc3ff'},neck:null,hand:null,back:null,pet:{id:'bird'},bg:'rosecastle'},
      ups:[{shoes:{id:'kkotsin',color:'#8a7dff'}},{bg:'hanok'}],
      hints:{dress:[['dress','hanbok']],acc1:[['shoes','kkotsin'],['crown','flowers']],acc2:[['neck','norigae'],['hand','fan'],['crown','daenggi']],bg:[['bg','hanok']],pet:[['pet','toad'],['pet','bird']]}},
    {id:'moonhill',name:'달빛 언덕',icon:'🌙',theme:'starry',score:14,order:[0,2,1],style:'chase',models:['sahara','briar','lotus'],show:'held-prop',
      base:{dress:{id:'star',color:'#6fc3ff'},shoes:{id:'ballet',color:'#ffffff'},crown:{id:'flowers',color:'#ffffff'},neck:null,hand:{id:'wand',color:'#ffffff'},back:null,pet:{id:'cat'},bg:'forest'},
      ups:[{bg:'night'},{dress:{id:'star',color:'#8a7dff'}}],
      hints:{dress:[['dress','star'],['dress','ballgown']],acc1:[['crown','moon'],['crown','starclip'],['crown','witch']],acc2:[['hand','wand'],['back','cape'],['neck','star']],bg:[['bg','night'],['bg','tower']],pet:[['pet','dragon'],['pet','cat']]}},
    {id:'palace',name:'왕궁 대무대',icon:'👑',theme:'ball',score:14,order:[1,0,2],style:'both',models:['moon','sahara','lotus'],show:'crown',
      base:{dress:{id:'ballgown',color:'#7ad97a'},shoes:{id:'ballet',color:'#7ad97a'},crown:{id:'tiara',color:'#5fd9c9'},neck:null,hand:null,back:null,pet:{id:'rabbit'},bg:'ballroom'},
      ups:[{hand:{id:'fan',color:'#5fd9c9'}},{dress:{id:'ballgown',color:'#c98bff'}}],
      hints:{dress:[['dress','ballgown'],['dress','mermaidline'],['dress','rose']],acc1:[['crown','crown'],['crown','tiara'],['crown','veil']],acc2:[['hand','fan'],['neck','pearls'],['shoes','glass']],bg:[['bg','ballroom'],['bg','castle'],['bg','rosecastle']],pet:[['pet','unicorn'],['pet','cat'],['pet','mouse']]}}
  ]);
  // 도장을 받은 날의 연습 대결. 도장은 없고, 내일 도시를 미리 보여 주지 않게 투어에 없는 주제를 쓴다.
  const STUDIO=Object.freeze({id:'studio',name:'도도의 숲속 연습실',icon:'🌲',theme:'forest',score:12,order:[2,1,0],style:'hold',models:['moon','lotus','sunny'],show:'held-prop',
    base:{dress:{id:'adventure',color:'#6fc3ff'},shoes:{id:'ballet',color:'#6fc3ff'},crown:null,neck:null,hand:{id:'basket',color:'#ffffff'},back:null,pet:{id:'deer'},bg:'rainbow'},
    ups:[{back:{id:'backpack',color:'#6fc3ff'}},{dress:{id:'adventure',color:'#7ad97a'}}],
    hints:{dress:[['dress','adventure'],['dress','aline'],['dress','summer']],acc1:[['shoes','boots'],['shoes','sneakers'],['neck','scarf']],acc2:[['hand','basket'],['back','backpack'],['hand','book']],bg:[['bg','forest']],pet:[['pet','deer'],['pet','rabbit'],['pet','frog']]}});
  const TOTAL=7,MOST=14;   // 모델은 14점까지만: 비밀을 다 따라 15점이면 언제나 확실히 이긴다
  const SECRETS=['dress','color','acc1','acc2','bg','pet'];   // 봉투 i 는 SECRETS[2i], SECRETS[2i+1]
  const dayOf=(d=new Date())=>d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();
  const city=id=>CITIES.find(c=>c.id===id)||null,place=id=>id===STUDIO.id?STUDIO:city(id);
  const isObj=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
  function empty(){return {v:1,kid:null,stamps:{},lastStampDay:'',sketch:[],today:null,next:null,lap:0,crowned:false};}
  function clean(raw){
    const s=empty();if(!isObj(raw)||raw.v!==1)return s;
    if(typeof raw.kid==='string')s.kid=raw.kid;
    if(isObj(raw.stamps))for(const c of CITIES)if(isObj(raw.stamps[c.id]))s.stamps[c.id]={day:String(raw.stamps[c.id].day||''),gold:raw.stamps[c.id].gold===true};
    if(typeof raw.lastStampDay==='string')s.lastStampDay=raw.lastStampDay;
    if(Array.isArray(raw.sketch))s.sketch=[...new Set(raw.sketch.filter(city))];
    const t=raw.today;
    if(isObj(t)&&typeof t.day==='string'&&city(t.city)&&Array.isArray(t.open)&&t.open.length===6)
      s.today={day:t.day,city:t.city,open:t.open.map(x=>x===true),extra:t.extra===true,tries:Math.max(0,Math.round(+t.tries||0)),foe:t.foe>=9&&t.foe<=15?Math.min(MOST,Math.round(t.foe)):0,peak:t.peak>=9&&t.peak<=15?Math.round(t.peak):0,sig:typeof t.sig==='string'?t.sig:''};
    if(city(raw.next))s.next=raw.next;
    s.lap=Math.max(0,Math.round(+raw.lap||0));s.crowned=raw.crowned===true;
    return s;
  }
  /* 아이마다 도장판이 따로다. 처음 한 아이(kid)는 전과 같은 자리, 다른 아이는 같은 키의 others[아이] 에 둔다. */
  function raw(storage){try{const r=JSON.parse(storage.getItem(KEY)||'null');return isObj(r)&&r.v===1?r:null;}catch(_){return null;}}
  const other=(r,kid)=>!!(r&&kid&&typeof r.kid==='string'&&r.kid!==kid);
  function read(storage,kid){const r=raw(storage);return other(r,kid)?{...clean(isObj(r.others)?r.others[kid]:null),kid}:clean(r);}
  function write(storage,s){
    const r=raw(storage),others=r&&isObj(r.others)?r.others:null;
    try{storage.setItem(KEY,JSON.stringify(other(r,s.kid)?{...r,others:{...others,[s.kid]:s}}:others?{...s,others}:s));return true;}catch(_){return false;}
  }
  // 이번 바퀴에 아직 도장이 없는 도시(2바퀴째는 금 도장이 없는 도시)
  const left=s=>CITIES.filter(c=>s.lap?!s.stamps[c.id]?.gold:!s.stamps[c.id]);
  /* 다음 도시. scoreOf 를 주면 지금 옷으로 이미 14점이 넘는 도시는 미룬다(입던 옷 그대로 이기는 날이 없게). */
  function nextCity(s,scoreOf){
    const list=left(s),easy=c=>!scoreOf||scoreOf(c)<MOST,want=list.find(c=>c.id===s.next);
    return want&&easy(want)?want:list.find(easy)||want||list[0]||null;
  }
  const stampedOn=(s,day)=>s.lastStampDay===day;
  // 오늘의 도전장. 도장을 이미 받은 날이거나 금 도장까지 다 모았으면 null.
  function challenge(s,day,scoreOf){
    if(stampedOn(s,day))return null;
    let t=s.today;
    if(!(t&&t.day===day&&left(s).some(c=>c.id===t.city)))t=null;
    const fresh=!t||!(t.open[0]||t.open[2]||t.open[4]);
    if(fresh){   // 봉투를 열기 전까지만 도시를 다시 고른다
      const keepIt=t&&!(scoreOf&&scoreOf(city(t.city))>=MOST),c=keepIt?city(t.city):nextCity(s,scoreOf);if(!c)return null;
      if(!t||t.city!==c.id)t={day,city:c.id,open:[false,false,false,false,false,false],extra:false,tries:0,foe:0,peak:0,sig:''};
      if(scoreOf)t.peak=Math.max(t.peak,scoreOf(c));   // 봉투를 열기 전에 옷을 벗어 상대를 약하게 만들지 못하게 가장 높았던 점수를 기억
    }
    return s.today=t;
  }
  const answered=(t,i)=>t.open[i*2];
  const ready=t=>!!t&&answered(t,0)&&answered(t,1)&&answered(t,2);
  function openEnvelope(t,i,firstTry){t.open[i*2]=true;if(firstTry)t.open[i*2+1]=true;return t;}
  /* 도도는 내 옷보다 한 점(금 도장 바퀴는 두 점) 더 꾸며 온다. 그래서 입던 옷 그대로는 못 이기고 하나는 더 맞춰야 한다. */
  const foeScore=(c,start,lap)=>Math.min(MOST,Math.max(c.score,start+1)+(lap?1:0));
  function foeState(c,score,judge){
    let st=JSON.parse(JSON.stringify(c.base));
    for(const up of c.ups){if(judge(c.theme,st).total>=score)break;st={...st,...JSON.parse(JSON.stringify(up))};}
    return st;
  }
  function marks(list){const n=Math.min(list.accessories,2);return [!!list.dress,!!list.color,n>=1,n>=2,!!list.bg,!!list.pet];}
  function win(s,t,day,scoreOf){
    s.stamps[t.city]={day,gold:s.lap>0};s.lastStampDay=day;
    if(!s.sketch.includes(t.city))s.sketch.push(t.city);
    s.today=null;s.next=null;
    if(!left(s).length){s.lap++;s.crowned=true;}   // 7개를 다 모으면 왕관, 다음 날부터 금 도장 바퀴
    s.next=nextCity(s,scoreOf)?.id||null;return s;
  }
  /* 별을 여는 차례. 한 칸 = 심사위원 한 명이 별을 드는 것(sides: 누구 별인지). */
  function steps(c){
    const go=sides=>c.order.map(j=>({j,sides}));
    return c.style==='both'?go(['me','foe']):c.style==='chase'?[...go(['foe']),...go(['me'])]:[...go(['me']),...go(['foe'])];
  }

  function mount(api){
    const d=document,F=root.PrincessFashion,G=root.GameQuiz;if(!F||!G)return null;
    let storage;try{storage=root.localStorage;}catch(_){storage=null;}
    const store={getItem:k=>storage?storage.getItem(k):null,setItem:(k,v)=>storage.setItem(k,v)};
    let save=read(store,G.currentKid()),drill=null,lastDrill='';   // drill: 도장을 받은 뒤의 연습 대결(저장하지 않는다)
    const look=()=>api.snapshot().state,scoreOf=c=>F.judge(c.theme,look()).total;
    // 놀고 있는 중에 자정이 지나면 푼 봉투를 새 날짜로 이어 준다(다음 날 새로 열면 전처럼 새 도전장).
    function today(){
      const t=save.today,day=dayOf();
      if(t&&t.day!==day&&!stampedOn(save,day)&&(!view.hidden||bar.isConnected)&&[0,1,2].some(i=>answered(t,i))){t.day=day;keep();}
      return challenge(save,day,scoreOf);
    }
    const cur=()=>today()||drill;
    const sigOf=st=>JSON.stringify([st.dress,st.shoes,st.crown,st.neck,st.hand,st.back,st.pet,st.bg]);
    function dress(t){const c=place(t.city),now=scoreOf(c);t.foe=foeScore(c,Math.max(now,t.peak),t.drill?0:save.lap);t.sig=now>=MOST?sigOf(look()):'';}
    const keep=()=>write(store,save);
    const el=(tag,cls,text)=>{const n=d.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
    const label=(n,text)=>root.PrincessIcons?.label?root.PrincessIcons.label(n,text):(n.textContent=text,n);
    // 마을 이름 앞의 주제 문장(그림을 못 받으면 옛 그림글자)
    const crest=(c,emoji)=>root.PrincessIcons?.crest?root.PrincessIcons.crest(c.theme,emoji):el('span','',emoji);
    const button=(text,fn,cls='tour-btn')=>{const b=label(el('button',cls),text);b.type='button';b.addEventListener('click',fn);return b;};
    const reduce=()=>{try{return root.matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(_){return false;}};
    const sfx=(name,vol,o)=>{try{api.sfx(name,vol,o);}catch(_){}};
    // 소리 끔이면 문제 정답 외침(아이 녹음)도 끈다.
    const voiceOn=()=>!(api.muted&&api.muted());
    // 그림을 못 받으면 이모지로 바꾸고 다시 받지 않는다.
    const broken=new Set();
    function pic(name,cls,emoji){
      const box=el('span',cls);if(broken.has(name)){box.classList.add('is-emoji');box.textContent=emoji;return box;}
      const i=el('img');i.alt='';i.draggable=false;i.addEventListener('error',()=>{broken.add(name);i.remove();box.classList.add('is-emoji');box.textContent=emoji;});
      i.src=ART+name+'.webp';box.append(i);return box;
    }
    // 바탕 그림(작업실·커튼)은 다 받았을 때만 body 에 표시를 붙인다. 못 받으면 옛 그라데이션·줄무늬 그대로, 다시 받지 않는다.
    const asked=new Set();
    function backdrop(name,src){if(asked.has(name))return;asked.add(name);const i=new Image();i.onload=()=>d.body.classList.add('has-'+name);i.src=src;}
    // 화면이 통째로 바뀐 직후 같은 자리를 또 눌러 엉뚱한 단추가 눌리지 않게 잠깐 막는다(문제 패널은 자기 잠금이 따로 있다).
    // hold: 그동안은 연타가 이어지면 손을 멈출 때까지(0.4초) 계속 막는다.
    let lockTill=0,holdTill=0;const lock=(ms=600,hold=0)=>{lockTill=performance.now()+ms;holdTill=performance.now()+hold;};
    d.addEventListener('click',e=>{const now=performance.now();if(now<lockTill&&!e.target.closest?.('.gq-layer')){e.preventDefault();e.stopImmediatePropagation();lockTill=Math.max(lockTill,Math.min(holdTill,now+400));}},true);

    // ---------- 인형 그림(창마다 id 가 겹치지 않게 이름을 바꾼다) ----------
    let scopeN=0;
    function svgOf(raw){
      const pre='tr'+(++scopeN)+'-';
      const text=raw.replace(/\bid="([^"]+)"/g,(_,x)=>'id="'+pre+x+'"').replace(/url\(#([^)]+)\)/g,(_,x)=>'url(#'+pre+x+')').replace(/href="#([^"]+)"/g,(_,x)=>'href="#'+pre+x+'"');
      const svg=new DOMParser().parseFromString(text,'image/svg+xml').documentElement;
      svg.setAttribute('aria-hidden','true');svg.removeAttribute('role');return d.importNode(svg,true);
    }
    function doll(state,princess){
      const svg=svgOf(api.render(state,princess));
      svg.querySelectorAll('[data-studio-background]').forEach(n=>n.remove());
      return svg;
    }
    const modelOf=(c,mine)=>{const id=c.models.find(x=>x!==mine);return api.princessById(id);};
    function foeOf(c,score){
      const p=modelOf(c,api.snapshot().princess.id);
      return {princess:p,state:{hairStyle:p.hair,hairColor:p.hairColor,...foeState(c,score,F.judge)}};
    }
    // 내일 모델: 검은 그림자 + 장식 하나만 색으로
    function silhouette(c){
      const foe=foeOf(c,c.score),box=el('div','tour-sil');
      try{const a=doll(foe.state,foe.princess),b=doll(foe.state,foe.princess);a.classList.add('is-dark');b.classList.add('is-only');b.dataset.show=c.show;
        b.querySelectorAll(c.show==='crown'?'[data-attachment="head"]':'[data-wear-layer="held-prop"]').forEach(n=>n.classList.add('tour-lit'));box.append(a,b);}catch(_){box.append(el('span','','❓'));}
      return box;
    }

    // ---------- 대결 곡: 기존 곡을 멈춘 뒤에 틀고, 완전히 끈 뒤에 되돌린다 ----------
    let song=null,songTimer=0,songBad=false,songOn=false;
    function songStart(){
      songOn=true;const ac=api.audio&&api.audio();
      if(!ac||songBad||song||songTimer||d.hidden||!root.GameSfx?.loop||!api.duelSeconds)return;
      api.holdBgm(true);
      songTimer=setTimeout(()=>{songTimer=0;song=root.GameSfx.loop(ac,null,ART+'duel.mp3?v=1',api.duelSeconds,.42,.3);
        song.ready.catch(()=>{songBad=true;song=null;api.holdBgm(false);});},650);
    }
    function songPause(){clearTimeout(songTimer);songTimer=0;if(song){song.stop();song=null;}api.holdBgm(false);}
    function songStop(){songOn=false;songPause();}
    d.addEventListener('visibilitychange',()=>{if(!songOn)return;if(d.hidden)songPause();else songStart();});

    // ---------- 입구 ----------
    const entry=button('',()=>{sfx('page',.45);openHome();},'tour-entry');
    const say=el('span','tour-entry-say'),cnt=el('small','tour-entry-count');
    const face=el('span','tour-entry-face'),fresh=el('b','tour-new','NEW');
    entry.append(say,face,cnt,fresh);
    d.getElementById('stageWrap').append(entry);
    const golds=()=>Object.values(save.stamps).filter(x=>x.gold).length,count=()=>save.lap?golds():Object.keys(save.stamps).length;
    let faceName='';
    function refreshEntry(){
      const c=today(),t=c||drill,prep=ready(t)&&bar.isConnected;
      entry.hidden=prep;entry.classList.toggle('is-new',!!c);fresh.hidden=!c;
      say.textContent=t?(ready(t)?'이어서 대결!':'오늘의 도전장!'):left(save).length?'내일 또 올게!':'한 판 더 할래?';
      cnt.textContent=(save.crowned?'👑 ':'')+(save.lap?'금 도장 ':'도장 ')+(save.lap&&!left(save).length?TOTAL:count())+'/'+TOTAL;
      const f=save.crowned?'dodo-friend':'dodo-dare';if(f!==faceName){faceName=f;face.replaceChildren(pic(f,'tour-entry-pic','🦚'));}
      entry.setAttribute('aria-label','도도의 도전장. '+say.textContent+' '+cnt.textContent);
    }

    // ---------- 큰 창(다이얼로그 대신 고정 판: 문제 패널이 이 위에 떠야 한다) ----------
    const view=el('section','tour');view.hidden=true;view.setAttribute('role','dialog');view.setAttribute('aria-modal','true');view.setAttribute('aria-label','도도의 도전장');
    d.body.append(view);
    const behind=()=>[d.querySelector('header'),d.querySelector('.outing-nav'),d.querySelector('main'),bar].filter(Boolean);
    let busy=false,token=0,fast=false;const waits=new Set();
    function flush(){for(const w of [...waits]){clearTimeout(w.t);waits.delete(w);w.r();}}
    function wait(ms,mine){return new Promise(r=>{if(fast||mine!==token)return r();const w={r,t:0};w.t=setTimeout(()=>{waits.delete(w);r();},ms);waits.add(w);});}
    function open(cls,...nodes){token++;flush();if(cls!=='tour-duel')songStop();view.className='tour '+cls;view.replaceChildren(...nodes);view.hidden=false;view.scrollTop=0;behind().forEach(n=>{n.inert=true;});lock();}
    function closeView(){
      today();token++;flush();songStop();if(G.isOpen())G.close();busy=false;view.hidden=true;view.replaceChildren();behind().forEach(n=>{n.inert=false;});lock();refreshBar();refreshEntry();
    }
    const closeBtn=()=>{const b=button('✕',()=>{sfx('tap',.4);closeView();},'tour-x');b.setAttribute('aria-label','닫기');return b;};
    // 형제가 같은 기기를 쓸 때: 누구 도장판인지 보여 주고 바꾼다.
    function load(kid){save=read(store,kid);save.kid=kid;drill=null;bar.remove();d.body.classList.remove('tour-prep');keep();}
    function whoBtn(){
      const k=G.kidById(G.currentKid()||save.kid);if(!k)return '';
      const b=button(k.name+' 차례 ⇄',async()=>{
        if(busy)return;busy=true;const mine=token;sfx('tap',.4);
        const kid=await G.pickKid({title:'누가 해요?',theme:THEME});if(mine!==token)return;
        busy=false;if(kid!==save.kid)load(kid);openHome();
      },'tour-btn tour-who');b.setAttribute('aria-label',k.name+' 차례. 다른 사람으로 바꾸기');return b;
    }
    const speech=(text)=>el('p','tour-say',text);
    function stampRow(freshId){
      const row=el('div','tour-stamps'),n=Object.keys(save.stamps).length;row.setAttribute('aria-label','도시 도장 '+n+' / '+TOTAL+(golds()?', 금 도장 '+golds():''));
      CITIES.forEach((c,i)=>{
        const got=save.stamps[c.id],s=el('span','tour-slot'+(got?' is-got':'')+(got?.gold?' is-gold':'')+(c.id===freshId?' is-fresh':''));
        s.append(got?pic('stamp-'+c.id,'tour-slot-pic',c.icon):el('b','',String(i+1)));row.append(s);
      });
      let crown=el('span','tour-slot is-crown');
      if(save.crowned){crown=button('',()=>{sfx('sparkle',.5);openCrown();},'tour-slot is-crown is-won');crown.setAttribute('aria-label','왕관 수여식 다시 보기');}
      crown.append(pic('crown','tour-slot-pic','👑'));row.append(crown);return row;
    }
    function tomorrowCard(){
      const c=nextCity(save),box=el('div','tour-next');
      if(!c){box.append(el('strong','','금 도장까지 모두 모았어요! 도도는 이제 단짝 친구!'));return box;}
      const copy=el('div','tour-next-copy');copy.append(el('small','',save.lap?'내일은 금 도장 도전!':'내일의 도전장'),el('strong','',c.name),el('span','','누굴까? 무슨 옷일까?'));
      box.append(silhouette(c),copy);return box;
    }
    const DARE=['내 모델이 더 예쁠걸? 나랑 겨뤄 볼래?','어제는 봐준 거야! 오늘은 진짜 실력!','흥, 밤새 새 옷을 골랐다고!','달콤한 옷엔 내가 최고지!','이번엔 심사위원이 내 편일걸?','이제 두 개 남았어. 절대 못 줘!','마지막 도장이야. 온 힘을 다할 거야!'];
    const CRY=['으악, 내 깃털! 내일은 안 져!','아이코, 줄자가 엉켰잖아!','이럴 수가! 내일 다시 와!','내 사탕 같은 옷이 지다니!','흑, 너 정말 잘 꾸민다!','하나 남았어… 큰일이다!','졌다! 네가 진짜 최고야!'];
    function howTo(){
      const box=el('ol','tour-how');box.setAttribute('aria-label','놀이 방법');
      const one=(art,text)=>{const li=el('li');li.append(art,el('span','',text));box.append(li);};
      one(pic('letter-shut','tour-how-pic','✉️'),'문제를 맞혀 비밀 열기');
      const w=el('span','tour-how-pic');w.append(itemArt('dress','aline','#ff8fc1'));one(w,'비밀대로 옷 입히기');
      one(label(el('span','tour-how-pic is-emoji'),'🏆'),'별이 더 많으면 도장!');return box;
    }
    function openHome(){
      backdrop('atelier',ART+'atelier.webp');
      const c=cur();
      if(c&&(answered(c,0)||answered(c,1)||answered(c,2))){if(ready(c)){startPrep();return;}return openLetters();}
      const copy=el('div','tour-home-copy'),n=Object.keys(save.stamps).length,row=el('div','tour-row');
      if(c){
        copy.append(speech(save.lap?'친구야, 이번엔 금 도장을 걸고 겨루자!':DARE[Math.min(n,6)]),stampRow());
        if(!n)copy.append(howTo());
        copy.append(button('💌 도전장 열기',()=>start(openLetters),'tour-btn is-main'));
      }else{
        copy.append(speech(!left(save).length?'우리 매일 같이 놀자, 친구야!':save.lap?'친구야, 오늘도 멋졌어! 내일 또 겨루자!':'오늘은 네가 이겼어. 내일은 안 져!'),stampRow(),tomorrowCard(),button('🎯 연습 대결 한 판 더! (문제 1개)',()=>start(practice),'tour-btn is-main'));
      }
      if(save.sketch.length){row.append(button('📔 도도의 스케치북 '+save.sketch.length+'/'+TOTAL,()=>{sfx('page',.45);openSketch();}));copy.append(row);}
      open('tour-home',whoBtn(),closeBtn(),pic(save.crowned?'dodo-friend':c?'dodo-dare':'dodo-shock','tour-dodo','🦚'),copy);
    }
    async function start(then){
      if(busy)return;busy=true;const mine=token;sfx('unlock',.5);
      let kid=G.currentKid();if(!kid)kid=await G.pickKid({title:'누가 해요?',theme:THEME});
      if(mine!==token)return;
      busy=false;if(kid!==save.kid)load(kid);else keep();then();
    }
    // 연습 대결: 한 문제를 풀어야 비밀이 열린다(한 번에 맞히면 6개, 고쳐 맞히면 3개). 도장은 없다.
    async function practice(){
      if(busy)return;busy=true;const mine=token;
      const r=await G.ask({voice:voiceOn(),kid:G.currentKid()||save.kid,title:'연습 대결 비밀 열기',theme:THEME,onWrong:()=>sfx('no',.25),onCorrect:x=>{sfx('correct',.5);return x.firstTry?'비밀이 모두 열려요!':'비밀 세 개가 열려요!';}});
      if(mine!==token)return;busy=false;
      const all=[STUDIO,...CITIES.filter(c=>save.stamps[c.id])],easy=all.filter(c=>scoreOf(c)<MOST),pool=easy.filter(c=>c.id!==lastDrill);
      const list=pool.length?pool:easy.length?easy:all,c=list.includes(STUDIO)?STUDIO:list[Math.floor(Math.random()*list.length)];
      lastDrill=c.id;drill={drill:true,day:dayOf(),city:c.id,open:[0,1,2,3,4,5].map(i=>r.firstTry||i%2===0),extra:false,tries:0,foe:0,peak:0,sig:''};dress(drill);
      sfx('unlock',.55);if(r.firstTry)sfx('gem',.4,{at:.18});openLetters();
    }

    // ---------- 도도의 스케치북: 이긴 모델의 코디를 내 인형에게 입혀 본다 ----------
    let before=null;   // 입혀 보기 전 옷(이번에 켠 동안만 기억)
    function openSketch(){
      const head=el('div','tour-letters-head'),title=el('div','tour-title');
      title.append(el('small','','이긴 도시의 코디가 모여요'),el('strong','','도도의 스케치북'));
      const mini=button('←',()=>{sfx('tap',.4);openHome();},'tour-x');mini.setAttribute('aria-label','뒤로');head.append(mini,title,closeBtn());
      const book=el('div','tour-book');
      CITIES.forEach((c,i)=>{
        const has=save.sketch.includes(c.id),card=el(has?'button':'div','tour-page'+(has?'':' is-empty'));
        if(has){
          card.type='button';card.dataset.sketch=c.id;const f=foeOf(c,MOST),bg=el('img','tour-page-bg');bg.alt='';bg.src=api.itemPath('bg',f.state.bg);
          try{card.append(bg,doll(f.state,f.princess));}catch(_){}
          const cap=el('span','',' '+c.name);cap.prepend(crest(c,c.icon));card.append(cap);card.addEventListener('click',()=>{sfx('page',.45);tryOn(c);});
        }else card.append(el('b','','?'),el('span','',(i+1)+'번째 도시'));
        book.append(card);
      });
      const foot=el('div','tour-foot'),now=api.snapshot();
      if(before&&before.id===now.princess.id)foot.append(button('↩ 아까 입던 옷으로',()=>{const b=before;before=null;api.wear(b.state);api.notify('아까 옷으로 돌아왔어요');closeView();}));
      else foot.append(el('p','tour-note','마음에 드는 옷을 눌러 내 인형에게 입혀 봐요!'));
      open('tour-pick tour-sketch',head,book,foot);
    }
    function tryOn(c){
      const now=api.snapshot(),f=foeOf(c,MOST),st={...now.state,...f.state,hairStyle:now.state.hairStyle,hairColor:now.state.hairColor};
      const box=el('div','tour-try'),a=el('div','tour-try-doll');try{a.append(doll(st,now.princess));}catch(_){}
      const act=el('div','tour-home-copy');act.append(speech('이 옷으로 갈아입을까? 지금 옷은 다시 돌려놓을 수 있어요.'),
        button('👗 입혀 보기',()=>{before={id:now.princess.id,state:now.state};api.wear(f.state);sfx('sparkle',.5);api.notify(c.name+' 코디를 입었어요!');closeView();},'tour-btn is-main'),
        button('아니야, 그대로 둘래',()=>{sfx('tap',.4);openSketch();}));
      box.append(a,act);open('tour-home tour-tryon',closeBtn(),box);
    }

    // ---------- 왕관 수여식 ----------
    function openCrown(){
      const snap=api.snapshot(),st={...snap.state,crown:null},arena=el('div','tour-throne'),act=el('div','tour-throne-doll');
      try{act.append(doll(st,snap.princess));}catch(_){}
      act.append(pic('crown','tour-throne-crown','👑'));
      const ring=el('div','tour-ring');CITIES.forEach((c,i)=>{const s=pic('stamp-'+c.id,'tour-ring-pic'+(save.stamps[c.id]?.gold?' is-gold':''),c.icon);s.style.setProperty('--i',i);ring.append(s);});
      const fx=el('div','tour-fx');arena.append(el('div','tour-rays'),ring,act,pic('dodo-friend','tour-throne-dodo','🦚'),fx);
      const copy=el('div','tour-throne-copy');copy.append(el('strong','',left(save).length?'왕국 패션 투어 완주!':'금 도장까지 완주!'),speech('네가 이 왕국 최고의 디자이너야. 우리 이제 친구 하자!'),
        button('💛 좋아, 친구 하자!',()=>{sfx('sparkle',.5);openHome();},'tour-btn is-main'));
      open('tour-crowning',closeBtn(),arena,copy);const mine=token;
      sfx('drumroll',.4);wait(reduce()?0:1100,mine).then(()=>{if(mine!==token)return;arena.classList.add('is-crowned');sfx('fanfare',.55);sfx('cheer',.45,{at:.4});confetti(fx);});
    }

    // ---------- 봉투 3개 = 문제 3개 ----------
    const THEME={bg:'rgba(74,26,82,.97)',accent:'#ffd86a',buttonText:'#4b285d',ok:'#8ff0b4',top:'max(70px,16vh)'};
    // 봉투 문제 창은 화면 맨 위에 띄우고, 창 높이만큼 봉투 묶음을 내려 마을 제목과 심사위원 얼굴이 늘 창 아래에 보이게 한다.
    const ASK={...THEME,top:'max(12px,env(safe-area-inset-top))'};
    function makeRoom(mine){
      const top=view.querySelector('.tour-letters-head').offsetTop-view.scrollTop;let timer=0;
      const stop=()=>clearInterval(timer),fit=()=>{
        if(mine!==token)return stop();
        const p=d.querySelector('.gq-layer:not([hidden]) .gq-panel');if(!p)return;
        view.style.setProperty('--ask-shift',Math.max(0,Math.round(p.getBoundingClientRect().bottom+14-top))+'px');view.classList.add('is-asking');
      };
      timer=setInterval(fit,60);return stop;   // 다시 풀기로 창이 길어져도 따라간다
    }
    const LOOKS=['옷 비밀','장식 비밀','무대 비밀'];
    const name=(cat,id)=>api.itemName(cat,id)||id;
    // 옷장 단추와 같은 그림(고른 색까지). 한 화면에 여러 번 나와도 색이 섞이지 않게 이름을 바꾼다.
    function itemArt(cat,id,color){
      if(cat==='pet'||cat==='bg'){const i=el('img');i.src=api.itemPath(cat,id);i.alt='';i.className=cat==='bg'?'is-bg':'';i.addEventListener('error',()=>i.replaceWith(el('small','',name(cat,id))));return i;}
      try{const svg=svgOf(api.thumb(cat,id,color));svg.classList.add('tour-thumb');return svg;}catch(_){return el('small','',name(cat,id));}
    }
    const ACC=['shoes','crown','neck','hand','back'];
    // 맞춘 칩은 내가 고른 물건, 안 맞춘 칩은 힌트 그림(이미 맞춘 칸의 물건은 빼고)으로 보여 준다.
    function chipInfo(c,k,st,yes){
      const info=secretInfo(c,k),fit=ACC.filter(a=>st[a]&&F.suggestions(a,c.theme).includes(st[a].id)&&!(a==='shoes'&&st.dress?.id==='tail'));
      if(yes){
        if(k==='color'){const hit=['dress',...ACC].map(a=>st[a]?.color).find(x=>info.colors.includes(String(x||'').toLowerCase()));return {...info,colors:hit?[hit]:info.colors};}
        const cat=k==='acc1'?fit[0]:k==='acc2'?fit[1]:k,own=k==='bg'?st.bg:st[cat]?.id;
        return own?{...info,tab:cat,mine:[cat,own,st[cat]?.color]}:info;
      }
      if(k==='acc1'||k==='acc2'){const free=[...c.hints[k],...c.hints.acc1,...c.hints.acc2].filter(p=>!fit.includes(p[0]));if(free.length)return {...info,tab:free[0][0],pics:free};}
      return info;
    }
    function secretInfo(c,k){
      const t=F.theme(c.theme);
      if(k==='color')return {label:'이런 색',tab:'dress',colors:t.colors};
      const pics=c.hints[k],tab=pics[0][0];
      return {tint:t.colors[0]==='#ffffff'?t.colors[1]:t.colors[0],label:k==='acc1'?'장식 하나':k==='acc2'?'장식 둘':k==='bg'?'배경':k==='pet'?'친구':'드레스',tab,pics};
    }
    function secretArt(info,n){
      const box=el('span','tour-art');
      if(info.colors){for(const x of info.colors){const i=el('i','tour-dot');i.style.background=x;box.append(i);}return box;}
      if(info.mine){box.append(itemArt(...info.mine));return box;}
      for(const [cat,id] of info.pics.slice(0,n))box.append(itemArt(cat,id,info.tint));
      return box;
    }
    function secretRow(c,k,opened){
      const row=el('div','tour-secret'+(opened?' is-open':''));row.dataset.secret=k;
      if(!opened){row.append(el('b','','?'),el('span','','아직 비밀'));return row;}
      const info=secretInfo(c,k);row.append(secretArt(info,3),el('span','',info.label));return row;
    }
    function openLetters(fresh){
      const t=cur();if(!t)return openHome();
      backdrop('atelier',ART+'atelier.webp');
      const c=place(t.city),th=F.theme(c.theme),head=el('div','tour-letters-head'),title=el('div','tour-title');
      const where=el('small','',' '+c.name+(t.drill?' · 연습(도장 없음)':save.lap?' · 금 도장 도전':''));where.prepend(crest(c,th.icon));
      title.append(where,el('strong','',th.title));
      head.append(pic('dodo-dare','tour-mini','🦚'),title,t.drill?'':whoBtn(),closeBtn());
      const row=el('div','tour-letters');
      F.JUDGES.forEach((j,i)=>{
        const done=answered(t,i),card=el(done?'div':'button','tour-letter'+(done?' is-open':'')+(fresh===i?' is-fresh':''));
        if(!done){card.type='button';card.addEventListener('click',()=>ask(i,card));}
        card.dataset.letter=String(i);
        const who=el('div','tour-letter-who');who.append(pic('judge-'+j.id,'tour-face',j.face),el('strong','',j.name),el('small','',LOOKS[i]));
        card.append(who,pic(done?'letter-open':'letter-shut','tour-env',done?'📨':'✉️'));
        if(done){const box=el('div','tour-secrets');box.append(secretRow(c,SECRETS[i*2],true),secretRow(c,SECRETS[i*2+1],t.open[i*2+1]));card.append(box);}
        else card.append(el('span','tour-letter-go','문제 풀고 열기'));
        row.append(card);
      });
      const all=ready(t),foot=el('div','tour-foot');
      foot.append(el('p','tour-note',all?'이 비밀대로 꾸미면 별을 많이 받아요!':'한 번에 맞히면 비밀이 두 개 다 열려요!'));
      if(all)foot.append(button('👗 꾸미러 가기',()=>{sfx('sparkle',.5);startPrep();},'tour-btn is-main'));
      open('tour-pick',head,row,foot);
    }
    async function ask(i,card){
      if(busy)return;busy=true;const mine=token;card.classList.add('is-asking');sfx('page',.45);
      const t=today();if(!t){busy=false;return openHome();}
      const roomDone=makeRoom(mine);
      const r=await G.ask({voice:voiceOn(),kid:G.currentKid()||save.kid,title:F.JUDGES[i].name+'의 비밀 봉투',theme:ASK,
        onWrong:()=>sfx('no',.25),onCorrect:x=>{sfx('correct',.5);return x.firstTry?'비밀 두 개가 열려요!':'비밀 하나가 열려요!';}});
      roomDone();if(mine!==token)return;
      if(!t.foe)dress(t);
      openEnvelope(t,i,r.firstTry);keep();busy=false;
      sfx('unlock',.55);if(r.firstTry)sfx('gem',.4,{at:.18});openLetters(i);view.classList.add('is-back');
    }

    // ---------- 꾸미기 막대(기존 패션쇼 막대와 같은 자리·같은 모양) ----------
    const bar=el('section','fs-bar tour-bar');bar.setAttribute('aria-label','도도와의 대결 준비');
    const barTitle=el('strong','fs-bar-title'),chips=el('div','fs-chips tour-chips');
    const go=button('대결 무대로!',()=>{
      const t=cur();
      if(t&&t.sig&&t.sig===sigOf(look())){sfx('no',.25);go.classList.remove('is-shy');void go.offsetWidth;go.classList.add('is-shy');api.notify('도도가 벌써 본 옷이에요! 하나는 새로 골라 봐요');return;}
      duel();},'fs-button fs-primary fs-go tour-go');
    const quit=button('✕',()=>{sfx('tap',.4);drill=null;bar.remove();d.body.classList.remove('tour-prep');refreshEntry();},'fs-button fs-close');quit.setAttribute('aria-label','대결 준비 잠깐 멈추기');
    const tipLine=el('p','tour-bar-tip');
    bar.append(barTitle,chips,go,quit,tipLine);
    let seen=null;
    function startPrep(){
      const t=cur();if(!ready(t))return openHome();
      if(!bar.isConnected){(d.querySelector('.fs-bar')||d.querySelector('.outing-nav')).after(bar);d.body.classList.add('tour-prep');}
      seen=null;closeView();api.selectTab('dress');backdrop('foe-curtain',ART+'curtain-teal.webp');
      api.loadSfx?.();   // 처음 쓰는 큰 소리(승리·환호)는 늦으면 재생기가 버린다. 꾸미는 동안 미리 받아 둔다
      // 도도 모델 그림을 미리 받아 둔다(무대에서 바로 보이게)
      try{const c=place(t.city),f=foeOf(c,t.foe),text=api.render(f.state,f.princess);for(const m of new Set([...text.matchAll(/href="([^"#]+)"/g)].map(x=>x[1]))){const i=new Image();i.src=m.replace(/&amp;/g,'&');}}catch(_){}
    }
    function refreshBar(){
      if(!bar.isConnected)return;
      const t=cur();
      if(!ready(t)){bar.remove();d.body.classList.remove('tour-prep');refreshEntry();return;}
      const c=place(t.city),st=look(),ok=marks(F.checklist(c.theme,st));
      barTitle.replaceChildren(pic('dodo-dare','tour-bar-pic','🦚'),d.createTextNode(c.name));chips.replaceChildren();
      let known=0,good=0,gained=false;
      SECRETS.forEach((k,i)=>{
        const opened=t.open[i];let chip;
        if(!opened){chip=button('?',()=>{sfx('tap',.35);chip.classList.remove('is-shy');void chip.offsetWidth;chip.classList.add('is-shy');api.notify('쉿! 아직 비밀이에요');},'fs-chip tour-chip is-secret');chip.setAttribute('aria-label','아직 비밀');}
        else{
          const yes=ok[i],info=chipInfo(c,k,st,yes);known++;if(yes)good++;
          chip=button('',()=>{sfx('tap',.4);api.selectTab(info.tab);},'fs-chip tour-chip'+(yes?' is-ok':''));
          chip.append(secretArt(info,1),el('span','tour-chip-t',info.label));if(yes)chip.append(el('b','','✓'));
          chip.setAttribute('aria-label',info.label+(yes?' 맞췄어요':' 고르러 가기'));
          if(seen&&yes&&!seen[i]){chip.classList.add('is-new');gained=true;}
        }
        chip.dataset.secret=k;chips.append(chip);
      });
      const all=known===good,stuck=!!t.sig&&t.sig===sigOf(st);go.classList.toggle('is-ready',all&&!stuck);
      tipLine.textContent=stuck?'도도가 이 옷을 벌써 봤어요. 하나는 새로 골라 봐요!':all?(known<6?'본 비밀은 다 맞췄어요! 무대로 가 볼까요?':'완벽해요! 대결 무대로 출발!'):'✓ 가 없는 그림을 눌러 옷을 골라요!';
      if(gained){sfx('correct',.5,{rate:[1,1,1.12,1.26,1.41,1.5,1.6][good]||1,at:.1});if(all)sfx('levelup',.5,{at:.36});}
      seen=ok.map((x,i)=>x&&t.open[i]);
    }

    // ---------- 대결 무대 ----------
    function side(cls,who,state,princess){
      const s=el('div','tour-side '+cls),bg=el('img','tour-side-bg'),act=el('div','tour-act');bg.alt='';
      try{bg.src=api.itemPath('bg',state.bg);}catch(_){}
      try{act.append(doll(state,princess));}catch(_){act.append(el('p','','그림을 불러오지 못했어요.'));}
      const plate=el('div','tour-plate'),num=el('b','tour-num','0');plate.append(el('span','',who),num,el('i','','★'));
      s.append(bg,el('div','tour-floor'),act,plate);return {s,num,act};
    }
    const stars=cls=>{const r=el('span',cls);for(let i=0;i<5;i++)r.append(el('i','','★'));return r;};
    async function duel(){
      const day=dayOf(),t=cur();if(!ready(t)){return openHome();}
      const c=place(t.city),snap=api.snapshot(),foe=foeOf(c,t.foe),plan=steps(c);
      const mineR=F.judge(c.theme,snap.state),foeR=F.judge(c.theme,foe.state);
      t.tries++;keep();
      const head=el('div','tour-duel-head'),skip=button('',()=>{fast=true;flush();},'tour-x tour-skip');skip.append(el('i','fs-ff'));skip.setAttribute('aria-label','빨리 보기');
      const place_=el('strong','',' '+c.name+' 대결');place_.prepend(crest(c,c.icon));
      head.append(place_,skip,closeBtn());
      const arena=el('div','tour-arena is-dark'),me=side('is-me','나',snap.state,snap.princess),fo=side('is-foe','도도 모델',foe.state,foe.princess);
      const cover=el('div','tour-cover');cover.append(el('b','','?'));fo.s.append(cover);
      me.big=stars('tour-big');fo.big=stars('tour-big');me.s.append(me.big);fo.s.append(fo.big);
      const spot=el('div','tour-spot'),mid=el('div','tour-mid');let dodo=pic('dodo-dare','tour-mid-pic','🦚');mid.append(dodo,el('b','','VS'));
      const fx=el('div','tour-fx');arena.append(me.s,fo.s,mid,spot,fx);
      const judges=el('div','tour-judges'),live=el('p','tour-live');live.setAttribute('role','status');
      const rows=[];for(const j of c.order){const J=F.JUDGES[j],r=el('div','tour-judge'),a=stars('tour-stars'),b=stars('tour-stars'),f=el('div','tour-judge-who');f.append(pic('judge-'+J.id,'tour-face',J.face),el('small','',J.name));r.append(a,f,b);judges.append(r);rows[j]={r,me:a,foe:b};}
      const panel=el('div','tour-panel');panel.append(live,judges);
      open('tour-duel',head,arena,panel);
      const mine=token;fast=reduce();songStart();
      const log=(root.__tourLog=root.__tourLog||[]);log.length=0;
      live.textContent='무대가 열려요!';sfx('drumroll',.45);
      await wait(700,mine);if(mine!==token)return;
      arena.classList.remove('is-dark');arena.classList.add('is-in');live.textContent=snap.princess.name+' 입장!';
      for(let i=0;i<4&&!fast&&mine===token;i++){sfx('step',.35);await wait(300,mine);}
      if(mine!==token)return;
      me.act.classList.add('is-pose');if(!fast)sfx('applause',.45);
      await wait(700,mine);if(mine!==token)return;
      live.textContent='도도의 모델은… 짜잔!';fo.s.classList.add('is-shown');sfx('whoosh',.5);sfx('ooh',.45,{at:.25});
      await wait(1100,mine);if(mine!==token)return;
      // 별을 받은 쪽 인형이 기뻐서 까딱(움직이는 중이면 끝난 뒤의 별부터)
      const cheer=act=>{const now=performance.now();if(fast||now-(+act.dataset.cheer||-1e4)<620)return;act.dataset.cheer=now;act.classList.remove('is-star');void act.offsetWidth;act.classList.add('is-star');};
      const pt={me:0,foe:0},box={me,foe:fo},got={me:mineR,foe:foeR};
      if(c.style!=='both'){live.textContent=c.style==='chase'?'도도 모델이 먼저 별을 받아요!':'내가 먼저 별을 받아요!';await wait(800,mine);if(mine!==token)return;}
      for(let n=0;n<plan.length;n++){
        const {j,sides}=plan[n],row=rows[j],J=F.JUDGES[j],last=n===plan.length-1,two=sides.length===2,quick=!two&&n<3;
        row.r.classList.add('is-on');spot.replaceChildren(pic('judge-'+J.id,'tour-face',J.face),el('small','',J.name));spot.classList.add('is-on');
        for(const k of ['me','foe'])box[k].big.classList.toggle('is-on',sides.includes(k));
        for(const k of sides)[...box[k].big.children].forEach(x=>x.classList.remove('on'));
        if(last){
          const need=pt.foe-pt.me;
          live.textContent=two?(need===0?pt.me+' 대 '+pt.foe+', 똑같아! 마지막 심사위원…':pt.me+' 대 '+pt.foe+'! 마지막 심사위원…')
            :c.style==='chase'?(need>0?'별 '+need+'개면 따라잡아! 마지막 심사위원…':'벌써 따라잡았다! 마지막 심사위원…'):(need<0?'도도가 '+pt.foe+'개까지 쫓아왔어! 마지막 심사위원…':'어떡해! 마지막 심사위원…');
          arena.classList.add('is-hush');log.push({hush:true,a:pt.me,b:pt.foe,fast});if(!fast)sfx('drumroll',.4,{dur:.6});
          await wait(900,mine);if(mine!==token)return;arena.classList.remove('is-hush');
        }else{
          if(!two&&n===3)live.textContent=c.style==='chase'?'도도는 '+pt.foe+'개! 이제 내가 쫓아가요!':'나는 '+pt.me+'개! 도도가 쫓아와요!';
          else if(!quick||n===0&&two)live.textContent=J.name+'의 별은 몇 개?';
          await wait(quick?200:!two&&n===3?1000:350,mine);if(mine!==token)return;
        }
        const lead=pt.me-pt.foe;
        for(let i=0;i<5;i++){
          let any=false;
          for(const k of sides)if(i<got[k].judges[j].stars){
            any=true;cheer(box[k].act);row[k].children[i].classList.add('on');box[k].big.children[i].classList.add('on');
            box[k].num.textContent=String(++pt[k]);box[k].num.classList.remove('is-pop');void box[k].num.offsetWidth;box[k].num.classList.add('is-pop');
          }
          if(!any)break;
          if(!fast)sfx('star',.45,{rate:[1,1.06,1.12,1.19,1.26][i]*(two||quick?1:1.12)});
          await wait(quick?90:last&&i>=2?420:i>=2?260:130,mine);if(mine!==token)return;
        }
        arena.dataset.lead=pt.me>pt.foe?'me':pt.me<pt.foe?'foe':'tie';log.push({judge:j,sides:sides.join('+'),a:pt.me,b:pt.foe});
        if(!fast&&n>0&&!quick&&Math.sign(pt.me-pt.foe)!==Math.sign(lead))sfx('ooh',.5);
        await wait(quick?180:550,mine);if(mine!==token)return;
      }
      const a=pt.me,b=pt.foe,won=a>=b,wasDrill=!!t.drill,lap=save.lap;let crowned=false;
      if(won){if(wasDrill)drill=null;else{win(save,t,day,scoreOf);crowned=save.lap>lap;}keep();}   // 이긴 순간 먼저 저장하고 나서 축하한다
      log.push({won,a,b});skip.remove();lock(900,5000);spot.classList.remove('is-on');
      arena.classList.add(won?'is-win':'is-lose');
      const next=pic(won?'dodo-shock':'dodo-proud','tour-mid-pic','🦚');dodo.replaceWith(next);dodo=next;
      const res=el('div','tour-result'+(won?' is-win':''));
      if(won){
        live.textContent=a===b?'동점이면 도전자 승리! '+a+' 대 '+b:'이겼다! '+a+' 대 '+b;
        sfx('winbig',.6);sfx('cheer',.5,{at:.3});confetti(fx,40);
        const acts=el('div','tour-row');
        if(crowned)acts.append(button('👑 왕관 받으러 가기!',()=>openCrown(),'tour-btn is-main'));
        else acts.append(button(wasDrill?'🎯 한 판 더! (문제 1개)':'🎯 연습 한 판 더!',()=>practiceFrom(),'tour-btn'),button('내일 또 만나!',()=>{sfx('tap',.4);closeView();},'tour-btn is-main'));
        res.append(speech(wasDrill?'연습인데도 잘하네! 진짜 대결은 내일이야!':CRY[Math.min(Object.keys(save.stamps).length,7)-1]),stampRow(wasDrill?'':c.id),tomorrowCard(),acts);
      }else{
        const hidden=t.open.some(x=>!x);
        live.textContent='아깝다! '+a+' 대 '+b;sfx('no',.3);
        res.append(speech(hidden?'호호! 비밀을 다 알아도 이길 수 있을까?':'호호! 옷을 바꾸고 다시 와 봐!'));
        res.append(hidden?button('💌 한 문제 더 풀고 비밀 다 보기',()=>extra(t),'tour-btn is-main'):button('👗 바꿔 입고 다시 겨루기',()=>{sfx('tap',.4);startPrep();},'tour-btn is-main'));
      }
      // 판정 뒤 1.2초는 무대를 그대로 두고 큰 글자와 빛살로 축하한 다음, 무대가 줄면서 결과 판이 올라온다(움직임 줄이기면 바로).
      const calm=reduce();fast=calm;
      if(!calm){
        if(won)me.act.before(el('div','tour-glory'));
        me.s.append(el('b','tour-shout',won?'이겼다!':'아깝다!'));
        await wait(1200,mine);if(mine!==token)return;
        lock(900,3000);
      }
      const from=arena.getBoundingClientRect();
      if(won&&!wasDrill)sfx('stamp',.6,{at:.75});   // 도장이 찍히는 그림과 같은 때
      panel.append(res);view.classList.add('is-end');view.scrollTop=0;
      if(!calm)settleStage(arena,panel,from,mine);
    }
    // 무대 높이를 옛 크기에서 새 크기로 0.35초 동안 줄이고, 결과 판은 무대 아래 끝에 붙어 같이 올라온다.
    function settleStage(arena,panel,from,mine){
      const to=arena.getBoundingClientRect(),gap=from.height-to.height;
      if(Math.abs(gap)<8||Math.abs(from.width-to.width)>2)return;   // 가로 휴대폰은 결과 판이 옆에 생긴다
      view.classList.add('is-settling');arena.style.height=from.height+'px';panel.style.transform='translateY('+gap+'px)';
      // 새 그림이 한 번 그려진 다음에 움직여야 처음이 끊기지 않는다
      requestAnimationFrame(()=>requestAnimationFrame(()=>{
      arena.style.transition='height .35s ease-in-out';panel.style.transition='transform .35s ease-in-out';
      arena.style.height=to.height+'px';panel.style.transform='translateY(0)';
      setTimeout(()=>{for(const n of [arena,panel])n.style.height=n.style.transform=n.style.transition='';if(mine===token)view.classList.remove('is-settling');},400);}));
    }
    function practiceFrom(){songStop();bar.remove();d.body.classList.remove('tour-prep');practice();}
    async function extra(t){
      if(busy)return;busy=true;const mine=token;sfx('page',.45);
      await G.ask({voice:voiceOn(),kid:G.currentKid()||save.kid,title:'남은 비밀을 다 보여 줄게!',theme:THEME,pace:'quick',onWrong:()=>sfx('no',.25),onCorrect:()=>{sfx('correct',.5);return '비밀이 모두 열렸어요!';}});
      if(mine!==token)return;
      t.open=t.open.map(()=>true);t.extra=true;keep();busy=false;sfx('unlock',.55);sfx('gem',.4,{at:.18});openLetters();
    }
    function confetti(host,n=24){
      if(reduce())return;const colors=['#ffd93d','#ff8fc1','#fff','#6fc3ff','#7ad97a'];
      for(let i=0;i<n;i++){const c=el('i','tour-conf');c.style.setProperty('--x',(3+(i*41)%94)+'%');c.style.setProperty('--d',(n>24?(i*7%n)*.02:(i%8)*.07)+'s');c.style.setProperty('--r',((i*67)%360)+'deg');c.style.background=colors[i%5];host.append(c);}
      setTimeout(()=>host.replaceChildren(),2900);
    }

    backdrop('atelier',ART+'atelier.webp');   // 꾸미기 화면 바탕도 도도의 작업실
    if(root.matchMedia?.('(orientation:portrait) and (max-width:700px)').matches)backdrop('atelier-tall',ART+'atelier-tall.webp');
    refreshEntry();
    // 켜 둔 채 날이 바뀌어도 새 도전장이 보이게
    d.addEventListener('visibilitychange',()=>{if(!d.hidden&&view.hidden)refreshEntry();});
    return {refresh:refreshBar,open:openHome,close:closeView};
  }
  root.PrincessTour={KEY,CITIES,STUDIO,SECRETS,TOTAL,MOST,steps,left,dayOf,empty,clean,read,write,challenge,answered,ready,openEnvelope,foeScore,foeState,marks,win,nextCity,mount};
})(globalThis);
