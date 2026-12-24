import { WORKS, WORK_STAGES, WORK_PEOPLE, WORK_STATS, WORK_WEAPONS, stagesOfWork } from '../data/works.js';
import { factionKey, person, stats, signature, stage, stageKeys, stageHeroes } from '../data.js';
import { SANGUO_DRILL_STAGE_KEY } from '../data/sanguoRoster.js';
import { difficultyLevels, getDifficulty, setDifficulty } from '../game/difficulty.js';
import { getCombatGrowth, getHeroProgress, nextPerk, weaponEnhanceText } from '../game/progression.js';
import { heroHasArt, heroPortraitArt } from '../game/sideScroller.js';
import { mountDuelCard, closeKidPick } from './duelScroll.js';
import { dashSkill } from '../game/dashSkills.js';
import { canRide, mountFlavor, mountKindOf } from '../game/mountedMoves.js';
import { FAMILY_HERO_IDS, FAMILY_FICTION_NOTE, FAMILY_TECHNIQUES, FAMILY_CALLOUTS, isFamilyHero } from '../data/familyHeroes.js';

// 초상은 전투가 실제로 쓰는 시트의 대기 칸이다 — 시트 판이 올라가도 따라간다.
const portraitFor = id => heroPortraitArt(id) || 'art/side-scroller/' + id + '-painted-sheet-v1.png';
const infoFor = id => WORK_PEOPLE[id]
  ? {p:WORK_PEOPLE[id],s:WORK_STATS[id],w:WORK_WEAPONS[WORK_PEOPLE[id].weapon]?.name}
  : {p:person(id),s:stats(id),w:signature(id).name};
const shortTitle = title => title.split(' · ')[0];
const heroesFor = (work,key) => work === 'sanguo'
  ? [...new Set([...stageHeroes(key),...(key === 'redcliff' ? ['sunshangxiang'] : [])])]
  : WORK_STAGES[key]?.heroes || [];
// Returning from a briefing retains the user's choice without touching saved progression.
let remembered = {work:'sanguo',stageKey:'hulao',heroId:'guanyu',faction:'all',party:'story'};
// 11-21 '바로 출전': 지난번 고른 전장·장수를 기기에 기억해 큰 버튼 하나로 바로 나간다. 자세한 메뉴는 접어 둔다.
const QUICK_KEY='sgz_quick_v1';
try{const q=JSON.parse(localStorage.getItem(QUICK_KEY)||'null'); if(q&&typeof q==='object'&&typeof q.stageKey==='string'&&typeof q.heroId==='string') remembered={...remembered,...q};}catch(e){}
let moreOpen=false;
const QUICK_CSS=`.cm-quick{display:flex;align-items:center;gap:22px;padding:18px 22px;border:2px solid #f0d18e;border-radius:16px;background:linear-gradient(120deg,rgba(239,207,136,.22),rgba(20,36,38,.85) 55%);box-shadow:0 14px 36px rgba(0,0,0,.35)}
.cm-quick-portrait{flex:0 0 132px;height:132px;border-radius:14px;background-color:#0d1a1c;background-size:200% auto;background-position:left top;background-repeat:no-repeat;border:2px solid #f0d18e66}
.cm-quick-text{flex:1;min-width:0;color:#efe3bd}.cm-quick-text small{display:block;color:#a9c3c4;font-size:14px;margin-bottom:6px}.cm-quick-text b{display:block;font-size:30px;line-height:1.2}.cm-quick-text span{display:block;margin-top:6px;color:#d9cc9d;font-size:15px}
.cm-quick-go{flex:0 0 auto;border:0;border-bottom:6px solid #8a6a2c;border-radius:16px;padding:22px 34px;background:linear-gradient(135deg,#ffe08a,#e9b54d);color:#1c2526;font-size:28px;font-weight:900;cursor:pointer;animation:cmQuick 1.6s ease-in-out infinite}
.cm-quick-go:active{transform:translateY(3px);border-bottom-width:3px}
@keyframes cmQuick{0%,100%{box-shadow:0 0 0 0 rgba(255,214,110,.55)}50%{box-shadow:0 0 0 14px rgba(255,214,110,0)}}
.cm-more-toggle{align-self:center;border:1px solid #f0d18e55;border-radius:999px;background:rgba(13,26,28,.7);color:#d9cc9d;font-size:15px;font-weight:800;padding:10px 22px;cursor:pointer}
.command-menu[data-more=false] .cm-columns,.command-menu[data-more=false] .cm-launchbar{display:none}
@media(max-width:680px){.cm-quick{flex-wrap:wrap;gap:12px;padding:14px}.cm-quick-portrait{flex-basis:84px;height:84px}.cm-quick-text b{font-size:20px}.cm-quick-go{width:100%;font-size:22px;padding:16px}}`;


export function showWorkSelect(root,{onConfirm,onBack,onDuel}) {
  let {work,stageKey,heroId,faction='all',party='story'} = remembered;
  let pickerOpen = false;
  const list = () => work === 'sanguo'
    ? stageKeys().map(key=>({key,...stage(key)}))
    : stagesOfWork(work).map(key=>({key,...WORK_STAGES[key]}));

  const deploy = () => {if(heroId&&heroHasArt(heroId)){closeKidPick();onConfirm(heroId,stageKey);}};

  function render(focus='') {
    closeKidPick();
    const priorScroll = root.querySelector('.command-menu')?.scrollTop || 0;
    const priorShell = root.querySelector('.cm-shell')?.scrollTop || 0; // 아이패드는 안쪽 칸이 스크롤된다
    const stages=list();
    if(!stages.some(s=>s.key===stageKey))stageKey=stages[0].key;
    const selected=stages.find(s=>s.key===stageKey);
    const familyMode=party==='family';
    const heroes=familyMode ? FAMILY_HERO_IDS : heroesFor(work,stageKey);
    const rosterMode=!familyMode && work==='sanguo' && stageKey===SANGUO_DRILL_STAGE_KEY;
    const visibleHeroes=rosterMode && faction!=='all' ? heroes.filter(id=>factionKey(id)===faction) : heroes;
    if(!visibleHeroes.includes(heroId) || !heroHasArt(heroId)) heroId=visibleHeroes.find(heroHasArt) || '';
    remembered={work,stageKey,heroId,faction,party};
    try{localStorage.setItem(QUICK_KEY,JSON.stringify({work,stageKey,heroId,party}));}catch(e){}
    if(!document.getElementById('cm-quick-css')){const st=document.createElement('style');st.id='cm-quick-css';st.textContent=QUICK_CSS;document.head.appendChild(st);}
    const hero=heroId ? infoFor(heroId) : null;
    if(!hero) moreOpen=true;
    const progress=heroId ? getHeroProgress(heroId) : null;
    const growth=heroId ? getCombatGrowth(heroId) : null;
    const upcoming=heroId ? nextPerk(progress) : null;
    const difficulty=getDifficulty();
    const readyStages=stages.filter(s=>heroesFor(work,s.key).some(heroHasArt)).length;
    const info=WORK_STAGES[stageKey];
    const mission=selected.mission || info?.scene_intro || '';
    root.innerHTML=`
      <div class="screen command-menu" data-more="${moreOpen}"><main class="cm-shell">
        <header class="cm-header">
          <a class="play-home" href="../game/">← 놀이터</a>
          <div><div class="cm-eyebrow">레전드 워 · 출진 준비</div><h1>${WORKS[work]?.name || '삼국지'}</h1><p>전장을 고르고, 함께할 장수를 선택하세요.</p><a class="cm-voice-link" href="./voices.html">장수 함성 듣기 →</a></div>
          <nav class="cm-worlds" aria-label="고전 선택">${Object.values(WORKS).map(w=>`<button type="button" data-work="${w.id}" aria-pressed="${w.id===work}" ${w.ready?'':'disabled'}>${w.name}${w.ready?'':' · 준비 중'}</button>`).join('')}</nav>
        </header>

        ${hero?`<section class="cm-quick" aria-label="바로 출전"><span class="cm-quick-portrait" style="background-image:url('${portraitFor(heroId)}')" role="img" aria-label="${hero.p.name}"></span>
          <div class="cm-quick-text"><small>${moreOpen?'고른 전장·장수':'지난번 그대로'}</small><b>${hero.p.name}</b><span>${shortTitle(selected.title)} · ${difficulty.name} 난이도</span></div>
          <button type="button" class="cm-quick-go" id="menu-quick">바로 출전!</button></section>`:''}
        <div id="duel-slot"></div>
        <button type="button" class="cm-more-toggle" id="menu-more" aria-expanded="${moreOpen}">${moreOpen?'▲ 접기':'전장 · 장수 · 난이도 바꾸기 ▾'}</button>
        <div class="cm-columns">
          <section class="cm-panel cm-battlefields" aria-labelledby="cm-stage-heading">
            <div class="cm-section-heading"><h2 id="cm-stage-heading"><span>01</span> 전장 선택</h2><small>${readyStages}개 출전 가능</small></div>
            <button type="button" class="cm-stage-toggle" aria-expanded="${pickerOpen}" aria-controls="cm-stage-grid"><span><small>선택한 전장</small><b>${shortTitle(selected.title)}</b></span><span>변경 ${pickerOpen?'−':'＋'}</span></button>
            <div class="cm-stages" id="cm-stage-grid" data-open="${pickerOpen}">${stages.map((s,i)=>{
              const ready=heroesFor(work,s.key).some(heroHasArt);
              return `<button type="button" class="cm-stage ${ready?'':'coming'}" data-stage="${s.key}" aria-pressed="${s.key===stageKey}"><span class="cm-stage-number">${String(work === 'sanguo' ? i+1 : s.chapter).padStart(2,'0')}</span><span><b>${shortTitle(s.title)}</b><small>${ready ? s.year || '고전 속 전장' : '장수 원화 준비 중'}</small></span><span class="cm-stage-mark" aria-hidden="true">${s.key===stageKey?'✓':ready?'':'…'}</span></button>`;
            }).join('')}</div>
            <p class="cm-map-note">번호순으로 이어지는 이야기 · 전장을 고르면 출전 장수가 보여요.</p>
          </section>

          <section class="cm-panel cm-deployment" aria-labelledby="cm-hero-heading">
            <div class="cm-stage-brief ${stageKey==='hulao'?'painted':''}"><div class="cm-eyebrow">${selected.year || '고전 속 이야기'} · 선택한 전장</div><h2>${selected.title}</h2><p>적장 · ${selected.bossName || selected.boss || '전장의 적장'}</p></div>
            <div class="cm-section-heading"><h2 id="cm-hero-heading"><span>02</span> ${familyMode?'우리 영웅 선택':rosterMode?'대표 장수 선택':'장수 선택'}</h2><small>${visibleHeroes.filter(heroHasArt).length}명 출전 가능</small></div>
            <nav class="cm-factions cm-parties" aria-label="영웅 모음 선택"><button type="button" data-party="story" aria-pressed="${!familyMode}">이야기 장수</button><button type="button" data-party="family" aria-pressed="${familyMode}">우리 영웅 <small>태오 · 재이 · 윤찬 · 윤건</small></button></nav>
            ${familyMode?`<p class="cm-family-note">${FAMILY_FICTION_NOTE}</p><p class="cm-family-note"><b>${FAMILY_CALLOUTS[heroId]?.special.name || ''}</b> · ${FAMILY_TECHNIQUES[heroId]?.tip || ''}<br>필살 버튼 · 기운 100이면 무쌍으로 강화</p>`:''}
            ${rosterMode?`<nav class="cm-factions" aria-label="대표 장수 진영 필터">${[['all','전체'],['shu','촉'],['wei','위'],['wu','오'],['qun','군웅']].map(([key,label])=>`<button type="button" data-faction="${key}" aria-pressed="${key===faction}">${label}</button>`).join('')}</nav>`:''}
            <div class="cm-heroes" id="hero-grid" data-roster="${rosterMode}">${visibleHeroes.map(id=>{
              const {p,s}=infoFor(id), ready=heroHasArt(id), level=getHeroProgress(id).level;
              return `<button type="button" class="cm-hero ${ready?'':'coming'}" data-hero="${id}" aria-pressed="${id===heroId}" ${ready?'':'disabled'}>
                ${ready?`<span class="cm-portrait" style="background-image:url('${portraitFor(id)}')" role="img" aria-label="${p.name}"></span>`:`<span class="cm-portrait cm-placeholder">${s?.sigil || p.name.slice(0,1)}</span>`}
                <span class="cm-hero-check" aria-hidden="true">${id===heroId?'✓':''}</span><span class="cm-hero-name"><b>${p.name}</b><small>${ready?'LV.'+level:'준비 중'}</small></span>
                <span class="cm-hero-role">${s?.style || '고유 무예'}</span>
                <span class="cm-hero-skill">${ready?dashSkill(id).name:'전용 원화 준비 중'}</span></button>`;
            }).join('')}</div>
            ${!hero?'<p class="cm-unavailable" role="status">이 전장은 장수 원화 준비 중입니다. 다른 전장을 선택해 주세요.</p>':''}
            <div class="cm-difficulty"><div class="cm-section-heading"><h2><span>03</span> 난이도</h2></div><div class="cm-difficulties" aria-label="난이도 선택">${difficultyLevels().map(d=>`<button type="button" data-diff="${d.id}" aria-pressed="${d.id===difficulty.id}" title="${d.sub}"><b>${d.name}</b><small>${{easy:'편하게',normal:'균형 있게',hard:'도전적으로'}[d.id] || d.sub}</small></button>`).join('')}</div></div>
            <details class="cm-details"><summary>임무 · 성장 · 기술 자세히</summary><div><p><b>이번 임무</b> ${mission}</p>${hero?`<p><b>${hero.p.name}</b> ${hero.w} ${weaponEnhanceText(progress)} · 체력 ${hero.s.hp} · 공격 ${hero.s.power} · 사거리 ${hero.s.range}</p><p><b>돌진기</b> ${dashSkill(heroId).name} — ${dashSkill(heroId).tip}</p>${canRide(heroId)?`<p><b>말 위 기술</b> 공격=찌르기→휩쓸기 · 꾹=${mountFlavor(mountKindOf(heroId)).stomp} · 돌진=${mountFlavor(mountKindOf(heroId)).charge}</p>`:''}<p><b>누적 성장</b> 체력 +${Math.round((growth.hp-1)*100)}% · 공격 +${Math.round((growth.power-1)*100)}%</p>${upcoming?`<p><b>다음 성장</b> ${upcoming.name}</p>`:''}`:''}<p>${info?.real || selected.lesson || ''}</p>${info?.fiction?`<p>${info.fiction}</p>`:''}</div></details>
          </section>
        </div>
        <footer class="cm-launchbar">
          <div class="cm-selection" aria-live="polite"><small>출진할 준비</small><strong>${shortTitle(selected.title)} <span>／</span> ${hero?.p.name || '장수 준비 중'}</strong><span>${difficulty.name} 난이도 · 다음 화면에서 이야기 확인</span></div>
          <button type="button" class="cm-launch" id="menu-deploy" ${hero?'':'disabled'}>${hero?hero.p.name+'로 출진':'다른 전장을 선택하세요'} <span aria-hidden="true">→</span></button>
        </footer>
        ${onBack?'<button type="button" class="cm-back" id="btn-back">← 처음 화면으로</button>':''}
      </main></div>`;
    if(focus)root.querySelector(focus)?.focus({preventScroll:true});
    if(onDuel&&hero)mountDuelCard(root.querySelector('#duel-slot'),{heroId,onDuel});
    // 족자까지 놓인 뒤에 되돌려야 보던 자리가 그대로다
    root.querySelector('.command-menu').scrollTop=priorScroll;root.querySelector('.cm-shell').scrollTop=priorShell;
    root.querySelectorAll('[data-work]').forEach(b=>b.addEventListener('click',()=>{
      work=b.dataset.work;stageKey=work==='sanguo'?'hulao':stagesOfWork(work)[0];if(!isFamilyHero(heroId))heroId='';faction='all';pickerOpen=false;render('[data-work="'+work+'"]');
    }));
    root.querySelector('.cm-stage-toggle').addEventListener('click',()=>{pickerOpen=!pickerOpen;render('.cm-stage-toggle');});
    root.querySelectorAll('[data-stage]').forEach(b=>b.addEventListener('click',()=>{
      stageKey=b.dataset.stage;const key=factionKey(heroId);faction=stageKey===SANGUO_DRILL_STAGE_KEY && ['shu','wei','wu','qun'].includes(key) ? key : stageKey===SANGUO_DRILL_STAGE_KEY ? 'shu' : 'all';pickerOpen=false;
      render(matchMedia('(max-width: 680px)').matches?'.cm-stage-toggle':'[data-stage="'+stageKey+'"]');
    }));
    root.querySelectorAll('[data-faction]').forEach(b=>b.addEventListener('click',()=>{faction=b.dataset.faction;render('[data-faction="'+faction+'"]');}));
    root.querySelectorAll('[data-party]').forEach(b=>b.addEventListener('click',()=>{party=b.dataset.party;render('[data-party="'+party+'"]');}));
    root.querySelectorAll('[data-hero]:not(:disabled)').forEach(b=>b.addEventListener('click',()=>{heroId=b.dataset.hero;render('[data-hero="'+heroId+'"]');}));
    root.querySelectorAll('[data-diff]').forEach(b=>b.addEventListener('click',()=>{setDifficulty(b.dataset.diff);render('[data-diff="'+b.dataset.diff+'"]');}));
    root.querySelector('#menu-deploy').addEventListener('click',deploy);
    root.querySelector('#menu-quick')?.addEventListener('click',deploy);
    root.querySelector('#menu-more').addEventListener('click',()=>{moreOpen=!moreOpen;render('#menu-more');
      if(moreOpen)root.querySelector('#menu-more').scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});});
    root.querySelector('#btn-back')?.addEventListener('click',()=>onBack?.());
  }
  render();
}
