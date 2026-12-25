import { chapters, person, signature, stage, stats } from '../data.js';
import { workPerson, workStats, workStage, workWeapon } from '../data/works.js';
import { getHeroProgress, nextPerk, weaponEnhanceText } from '../game/progression.js';
import { isFamilyHero, FAMILY_FICTION_NOTE } from '../data/familyHeroes.js';

function renderFamilyIntro(root, heroId, stageKey, { onBegin, onBack }) {
  const info = workStage(stageKey) || stage(stageKey);
  const hero = workPerson(heroId), combat = workStats(heroId), weapon = workWeapon(heroId).name;
  root.innerHTML = `
    <div class="screen story-screen"><div class="screen-inner story-layout">
      <div class="story-year">우리 영웅 · 이야기 속 모험</div><div class="story-symbol">${combat.sigil}</div>
      <h1>${hero.name}의 ${info.title.split(' · ')[0]} 모험</h1><p class="story-opening">${FAMILY_FICTION_NOTE}</p>
      <div class="story-panels">
        <section class="story-panel hero-brief"><span class="story-label">출전 영웅</span><h2>${hero.name} <small>${weapon}</small></h2><p>${hero.bio}</p>
          <div class="story-special"><i class="story-seal">${combat.sigil}</i> ${combat.special} · ${combat.style}</div>${growthBrief(heroId, weapon)}</section>
        <section class="story-panel"><span class="story-label">이야기 속 전장</span><h2>${info.title}</h2><p>${info.scene_intro || info.lesson || ''}</p>
          <div class="story-mission"><b>임무</b> ${info.mission || ''}</div></section>
      </div>
      <section class="record-card"><span class="story-label">역사와 상상은 달라요</span><h3>우리 영웅의 참가는 게임 속 상상이에요</h3>
        <div class="record-grid"><p>${info.real || info.lesson || '실제 전투는 많은 사람들이 함께 치른 역사예요. 이 게임의 개인 기술과 모험은 상상한 연출입니다.'}</p><p>${FAMILY_FICTION_NOTE}</p></div></section>
      <div class="story-actions"><button class="btn" id="story-back"><span class="btn-t">다시 선택</span></button><button class="btn primary" id="story-begin"><span class="btn-t">${hero.name} 출진 · 전투 시작</span><span class="btn-k">ENTER</span></button></div>
    </div></div>`;
  wire(root, heroId, onBegin, onBack);
}

function growthBrief(heroId, weaponName) {
  const progress = getHeroProgress(heroId);
  const next = nextPerk(progress);
  return `<div class="story-growth"><b>LV.${progress.level}</b><span>${weaponName} ${weaponEnhanceText(progress)}</span>${next ? `<small>다음 해금 · ${next.name}</small>` : '<small>모든 성장 기술 해금</small>'}</div>`;
}

/** 서유기·한국 명장 전장용 이야기 화면. 삼국지와 같은 뼈대(도입 → 인물 →
 *  장면 → 실제와 이야기 비교)를 쓰되 데이터 출처만 다르다. */
function renderWorkIntro(root, heroId, stageKey, { onBegin, onBack }) {
  const info = workStage(stageKey);
  const hero = workPerson(heroId) || person(heroId);
  const combat = workStats(heroId) || stats(heroId);
  const weaponName = workWeapon(heroId)?.name || signature(heroId).name;
  root.innerHTML = `
    <div class="screen story-screen"><div class="screen-inner story-layout">
      <div class="story-year">${info.year}</div><div class="story-symbol">${combat.sigil}</div>
      <h1>${info.title}</h1><p class="story-opening">${info.scene_intro}</p>
      <div class="story-panels">
        <section class="story-panel hero-brief"><span class="story-label">출전 인물</span>
          <h2>${hero.name} <small>${weaponName}</small></h2><p>${hero.bio}</p>
          <div class="story-special"><i class="story-seal">${combat.sigil}</i> ${combat.special} · ${combat.style}</div>${growthBrief(heroId, weaponName)}</section>
        <section class="story-panel"><span class="story-label">이 장면</span>
          <h2>${info.title.split(' · ').slice(-1)[0]}</h2><p>${info.lesson}</p>
          <div class="story-mission"><b>임무</b> ${info.mission}</div></section>
      </div>
      <section class="record-card"><span class="story-label">실제와 이야기</span><h3>어디까지가 사실일까?</h3>
        <div class="record-grid"><p><b>실제 역사</b>${info.real}</p><p><b>${info.work === 'korea' ? '게임 속 연출' : '이야기 속에서는'}</b>${info.fiction}</p></div></section>
      <div class="story-actions"><button class="btn" id="story-back"><span class="btn-t">다시 선택</span></button><button class="btn primary" id="story-begin"><span class="btn-t">${hero.name} 출진 · 전투 시작</span><span class="btn-k">ENTER</span></button></div>
    </div></div>`;
  wire(root, heroId, onBegin, onBack);
}

function wire(root, heroId, onBegin, onBack) {
  let active = true;
  const cleanup = () => {
    if (!active) return;
    active = false;
    removeEventListener('keydown', key);
  };
  // 전투 진입에서 전체 화면·가로 회전을 강제하면 iPad Safari가 blur/focus를
  // 중간에 놓쳐 조작부가 사라질 수 있다. 화면 방향은 플레이어의 선택으로 둔다.
  const begin = () => {
    cleanup();
    onBegin(heroId);
  };
  const back = () => { cleanup(); onBack(); };
  const key = (event) => {
    if (event.code === 'Enter') begin(event);
    if (event.code === 'Escape') back();
  };
  root.querySelector('#story-back').addEventListener('click', back);
  root.querySelector('#story-begin').addEventListener('click', begin);
  addEventListener('keydown', key);
}

export function showStoryIntro(root, { heroId = 'guanyu', stageKey = 'hulao', onBegin, onBack }) {
  if (isFamilyHero(heroId)) return renderFamilyIntro(root, heroId, stageKey, { onBegin, onBack });
  if (workStage(stageKey)) return renderWorkIntro(root, heroId, stageKey, { onBegin, onBack });
  // 호로관 외 삼국지 전장 — 원본 데이터의 임무·교훈으로 같은 뼈대를 채운다.
  if (stageKey !== 'hulao') {
    const s = stage(stageKey), hero = person(heroId), combat = stats(heroId);
    root.innerHTML = `
      <div class="screen story-screen"><div class="screen-inner story-layout">
        <div class="story-year">${s.year}</div><div class="story-symbol">${combat.sigil}</div>
        <h1>${s.title}</h1><p class="story-opening">${s.mission || ''}</p>
        <div class="story-panels">
          <section class="story-panel hero-brief"><span class="story-label">출전 장수</span>
            <h2>${hero.name} <small>${signature(heroId).name}</small></h2><p>${hero.bio}</p>
            <div class="story-special"><i class="story-seal">${combat.sigil}</i> ${combat.special} · ${combat.style}</div>${growthBrief(heroId, signature(heroId).name)}</section>
          <section class="story-panel"><span class="story-label">이 전장</span>
            <h2>${s.bossName || ''}</h2><p>${s.lesson || ''}</p>
            <div class="story-mission"><b>임무</b> ${s.mission || ''}</div></section>
        </div>
        ${s.midTip ? `<section class="record-card"><span class="story-label">알아두기</span><h3>${s.title.split(' · ')[0]}</h3><div class="record-grid"><p>${s.midTip}</p></div></section>` : ''}
        <div class="story-actions"><button class="btn" id="story-back"><span class="btn-t">다시 선택</span></button><button class="btn primary" id="story-begin"><span class="btn-t">${hero.name} 출진 · 전투 시작</span><span class="btn-k">ENTER</span></button></div>
      </div></div>`;
    return wire(root, heroId, onBegin, onBack);
  }

  const chapter = chapters().find((item) => item.id === 'hulao');
  const battlefield = stage('hulao');
  const hero = person(heroId), combat = stats(heroId);
  const opening = chapter.events.find((event) => event.type === 'story');
  const warmWine = chapter.events.find((event) => event.type === 'story' && event.text?.includes('온주참화웅'));
  const threeHeroes = chapter.events.find((event) => event.type === 'story' && event.text?.includes('삼영전여포'));
  const scene = heroId === 'guanyu' ? warmWine : threeHeroes;
  const fact = heroId === 'guanyu' ? chapter.events.find((event) => event.type === 'fact' && event.title.includes('화웅')) : chapter.events.find((event) => event.type === 'fact' && event.title.includes('삼영전여포'));
  root.innerHTML = `
    <div class="screen story-screen"><div class="screen-inner story-layout">
      <div class="story-year">${chapter.year} · 제2장</div><div class="story-symbol">${chapter.symbol}</div><h1>${chapter.title}</h1><p class="story-opening">${opening.text}</p>
      <div class="story-panels"><section class="story-panel hero-brief"><span class="story-label">출전 장수</span><h2>${hero.name} <small>${signature(heroId).name}</small></h2><p>${hero.bio}</p><div class="story-special"><i class="story-seal">${combat.sigil}</i> ${combat.special} · ${combat.style}</div>${growthBrief(heroId, signature(heroId).name)}</section>
      <section class="story-panel"><span class="story-label">${scene.badge}</span><h2>${battlefield.title}</h2><p>${scene.text}</p><div class="story-mission"><b>임무</b> ${battlefield.mission}</div></section></div>
      <section class="record-card"><span class="story-label">정사와 연의</span><h3>${fact.title}</h3><div class="record-grid"><p><b>역사 기록</b>${fact.history}</p><p><b>삼국지연의</b>${fact.novel}</p></div></section>
      <div class="story-actions"><button class="btn" id="story-back"><span class="btn-t">장수 다시 선택</span></button><button class="btn primary" id="story-begin"><span class="btn-t">${hero.name} 출진 · 전투 시작</span><span class="btn-k">ENTER</span></button></div>
    </div></div>`;
  wire(root, heroId, onBegin, onBack);
}
