/** 전투 결과와 누적 성장 보상 화면. */
export function showResult(root, { win, heroName, enemyName, weaponName = '전용 무기', rewards = null, story = null, heroArt = '', bestCombo = 0, onLevelUp, onRetry, onMenu }) {
  const escape = (value) => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const storyNotice = win && story ? `
        <details class="result-story">
          <summary>이 전장에서 배운 이야기</summary>
          <p>${escape(story.lesson)}</p>
          <h3>실제 ${story.work === 'korea' ? '역사' : '이야기'}</h3><p>${escape(story.real)}</p>
          <h3>${story.work === 'korea' ? '게임 속 연출' : '소설 속 이야기'}</h3><p>${escape(story.fiction)}</p>
        </details>` : '';
  const progress = rewards?.after;
  const growthNotice = rewards ? `
        <section class="growth-summary">
          <div class="growth-title"><span>누적 성장</span><b>LV.${progress.level}</b></div>
          <div class="growth-line"><span>장수 경험치 <em>+${rewards.xp}</em></span><strong>${progress.xpNeed ? `${progress.xpCurrent} / ${progress.xpNeed}` : '최고 레벨'}</strong></div>
          <div class="growth-meter hero"><i data-ratio="${progress.xpRatio}"></i></div>
          <div class="growth-line"><span>${weaponName} <em>숙련 +${rewards.mastery}${rewards.quizMastery ? ` (문제 +${rewards.quizMastery})` : ''}</em></span><strong>+${progress.weaponLevel - 1}</strong></div>
          <div class="growth-meter weapon"><i data-ratio="${progress.masteryRatio}"></i></div>
          ${(rewards.heroLevelUps || rewards.weaponLevelUps) ? `<div class="growth-levelup">${rewards.heroLevelUps ? `장수 레벨 +${rewards.heroLevelUps}` : ''}${rewards.heroLevelUps && rewards.weaponLevelUps ? ' · ' : ''}${rewards.weaponLevelUps ? `무기 강화 +${rewards.weaponLevelUps}` : ''}</div>` : ''}
          ${rewards.firstClear ? `<div class="growth-first-clear">첫 승리 보너스 획득</div>` : ''}
          ${rewards.newlyUnlocked?.length ? `<div class="growth-unlocks"><b>새 특성 해금</b>${rewards.newlyUnlocked.map((perk) => `<span>${perk.name} · ${perk.detail}</span>`).join('')}</div>` : ''}
        </section>` : '';
  root.innerHTML = `
    <div class="screen center result-screen">
      <div class="screen-inner stack gap-24 result-layout ${win ? 'is-win' : 'is-loss'}" style="align-items:center;">
        <div class="result-hero" aria-hidden="true"><i></i><div class="result-seal">${win ? '勝' : '敗'}</div></div>
        <div class="eyebrow result-eyebrow">${win ? '전장 제압 · 승리' : '전열 붕괴 · 패배'}</div>
        <div class="h1">${win ? `${enemyName} 격파` : `${heroName} 쓰러짐`}</div>
        <p class="result-copy">${win ? `${heroName}의 무용이 전장에 새겨졌습니다.` : '성장은 남습니다. 전열을 정비하고 다시 도전하세요.'}</p>
        ${bestCombo > 1 ? `<p class="result-combo">최고 연속 <b>${bestCombo}</b></p>` : ''}
        ${growthNotice}
        ${storyNotice}
        <div class="row gap-12 result-actions">
          <button class="btn${win ? '' : ' gold'}" id="btn-retry" style="max-width:220px;" disabled><span class="btn-t">다시 도전</span><span class="btn-k">RETRY</span></button>
          <button class="btn${win ? ' primary' : ''}" id="btn-menu" style="max-width:220px;" disabled><span class="btn-t">전장 선택</span><span class="btn-k">CONTINUE</span></button>
        </div>
      </div>
    </div>
  `;
  const portrait = root.querySelector('.result-hero > i');
  if (heroArt) portrait.style.backgroundImage = `url("${heroArt}")`; else portrait.remove();
  // 성장 줄은 0에서 0.6초 동안 차오르고, 레벨이 올랐으면 다 찬 뒤 소리를 낸다.
  const meters = [...root.querySelectorAll('.growth-meter > i')], screen = root.querySelector('.result-screen');
  for (const meter of meters) { meter.style.transform = 'scaleX(0)'; void meter.offsetWidth; }
  setTimeout(() => { for (const meter of meters) meter.style.transform = `scaleX(${meter.dataset.ratio})`; }, 300);
  if (rewards && (rewards.heroLevelUps || rewards.weaponLevelUps)) setTimeout(() => { if (screen.isConnected) { root.querySelector('.growth-levelup')?.classList.add('on'); onLevelUp?.(); } }, 900);
  // 방금까지 전투 단추를 연타하던 손가락이 결과를 넘겨 버리지 않게 0.7초 동안 잠근다.
  setTimeout(() => { for (const button of screen.querySelectorAll('.result-actions .btn')) button.disabled = false; }, 700);
  root.querySelector('#btn-retry').addEventListener('click', onRetry);
  root.querySelector('#btn-menu').addEventListener('click', onMenu);
}
