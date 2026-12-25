/** 전투 HUD: 체력·무쌍·콤보·격파·목표·조작 안내. */
export function createHudRoot() {
  const root = document.createElement('div'); root.id = 'hud';
  const touchCapable = (globalThis.navigator?.maxTouchPoints || 0) > 0
    || !!globalThis.matchMedia?.('(any-pointer: coarse)')?.matches;
  root.classList.toggle('touch-capable', touchCapable);
  document.getElementById('ui').appendChild(root); return root;
}

export function createEnemyHud(hudRoot, name) {
  const el = document.createElement('div'); el.className = 'corner tc boss-hud';
  el.innerHTML = `<div class="eyebrow">적 총대장</div><div class="hud-name">${name}</div><div class="boss-weapon" id="boss-weapon"></div><div class="bar boss"><i></i></div><div class="boss-phase" id="boss-phase">결전 대기</div>`;
  hudRoot.appendChild(el); const bar = el.querySelector('.bar > i'), nameEl = el.querySelector('.hud-name'), weaponEl = el.querySelector('#boss-weapon'), phaseEl = el.querySelector('#boss-phase');
  return {
    setHp: (r) => { bar.style.transform = `scaleX(${Math.max(0, Math.min(1, r))})`; },
    // 파마다 다른 지휘관이 나오므로 이름표도 바뀌어야 한다.
    setName: (v) => { if (v) nameEl.textContent = v; },
    setWeapon: (v) => { weaponEl.textContent = v ? `무기 · ${v}` : ''; },
    setPhase: (v, hot = false) => { phaseEl.textContent = v || ''; phaseEl.classList.toggle('hot', !!hot); },
    show: (v) => el.classList.toggle('visible', v),
    remove: () => el.remove(),
  };
}

export function createPlayerHud(hudRoot, name, progress = null) {
  const el = document.createElement('div'); el.className = 'battle-ui';
  const progressText = progress ? `<div class="progress-readout" id="progress-readout"><b>LV.${progress.level}</b><span>${progress.weapon}</span></div>` : '';
  el.innerHTML = `
    <div class="corner tl objective"><div class="objective-head"><div class="eyebrow">전투 목표</div><div class="ko-wrap" aria-label="물리친 수"><strong id="ko-n">0</strong><span>K.O.</span></div><span class="stage-count" id="stage-count">1 / 7</span></div><div id="objective-text">적장을 격파하라</div><div class="stage-meter"><i id="stage-meter-fill"></i></div></div>
    <div class="corner bl player-panel"><div class="hud-name">${name}</div>${progressText}<div class="bar hp"><i></i></div><div class="rage-row"><span>무쌍</span><div class="bar rage"><i></i></div></div><div class="quiz-weapon-row" hidden aria-label="무기 단계"><span>무기</span><b class="qw-pips"><i></i><i></i><i></i><i></i></b><em class="qw-label"></em></div><div class="mount-readout" id="mount-readout">하마 상태</div></div>
    <div class="corner cr combo-wrap"><div class="combo-n" id="combo-n">0</div><div class="combo-t">CHAIN</div></div>
    <div class="corner bc controls"><span>WASD 이동 · W 두 번 점프</span><span>J 공격 · 꾹 강공</span><span>K 활 · 꾹 차지</span><span>L 필살기</span><span>I 돌진기</span><span>F 승마</span></div>
    <div class="touch-controls" aria-label="모바일 전투 조작">
      <div class="touch-stick" id="touch-stick" aria-label="이동 스틱"><div class="touch-stick-nub"></div></div>
      <div class="touch-actions">
        <button type="button" data-touch-action="ranged"><span class="key-code">K</span><span class="key-icon" data-icon="bow" aria-hidden="true"></span><span class="key-label">활</span></button>
        <button type="button" data-touch-action="mount"><span class="key-code">F</span><span class="key-icon" data-icon="horse" aria-hidden="true"></span><span class="key-label">승마</span></button>
        <button type="button" data-touch-action="skill"><span class="key-code">L</span><span class="key-icon" data-icon="flash" aria-hidden="true"></span><span class="key-label">필살기</span></button>
        <button type="button" data-touch-action="dash"><span class="key-code">I</span><span class="key-icon" data-icon="wind" aria-hidden="true"></span><span class="key-label">돌진기</span><span class="key-sub">준비 완료</span></button>
        <button type="button" data-touch-action="attack"><span class="key-code">J</span><span class="key-icon" data-icon="blade" aria-hidden="true"></span><span class="key-label">공격</span><span class="key-sub">꾹 · 강공</span></button>
      </div>
    </div>
    <div class="dash-readout"></div>
    <div class="damage-vignette"></div><div class="crisis-edge"></div>`;
  hudRoot.appendChild(el);
  const hp = el.querySelector('.bar.hp > i'), rage = el.querySelector('.bar.rage > i');
  const combo = el.querySelector('#combo-n'), ko = el.querySelector('#ko-n'), objective = el.querySelector('#objective-text'), stageCount = el.querySelector('#stage-count'), stageFill = el.querySelector('#stage-meter-fill'), mountReadout = el.querySelector('#mount-readout');
  const quizRow = el.querySelector('.quiz-weapon-row');
  const vignette = el.querySelector('.damage-vignette'), skillButton = el.querySelector('[data-touch-action=skill]');
  const dashButton = el.querySelector('[data-touch-action=dash]');
  const attackButton = el.querySelector('[data-touch-action=attack]'), mountButton = el.querySelector('[data-touch-action=mount]');
  const comboWrap = el.querySelector('.combo-wrap'), comboText = el.querySelector('.combo-t');
  let comboShown = 0, comboTier = 0, koShown = 0;
  const calm = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const pop = (node, scale, duration) => { if (!calm) node.animate?.([{ transform: `scale(${scale})` }, { transform: 'scale(1)' }], { duration, easing: 'ease-out' }); };
  let dashText = '', dashSkillInfo = null, footMountLabel = '승마', mountedMode = false, mountedLabels = null;
  const setText = (node, text) => { if (node && node.textContent !== text) node.textContent = text; };
  // 도보/기마에 따라 같은 버튼의 글자를 바꾼다. 아이가 '지금 누르면 무엇이 나가는지'를 버튼에서 읽는다.
  const applyMode = () => {
    const labels = mountedMode ? mountedLabels : null;
    setText(attackButton.querySelector('.key-label'), labels ? labels.attack : '공격');
    setText(attackButton.querySelector('.key-sub'), labels ? labels.attackSub : '꾹 · 강공');
    attackButton.setAttribute('aria-label', labels ? '말 위 공격 ' + labels.attack + ', 길게 누르면 짓밟기' : '공격, 길게 누르면 강공');
    if (dashSkillInfo) {
      setText(dashButton.querySelector('.key-label'), labels ? labels.dash : dashSkillInfo.name);
      dashButton.setAttribute('aria-label', labels ? labels.dashName : '돌진기 ' + dashSkillInfo.name);
      dashButton.title = labels ? labels.dashName + ' · 말을 달려 적진을 뚫어요 · I / C' : dashSkillInfo.name + ' · ' + dashSkillInfo.tip + ' · I / C';
      setText(el.querySelector('.dash-readout'), labels ? labels.dashName + ' · 말을 달려 적진을 뚫어요' : '돌진기 · ' + dashSkillInfo.tip);
    }
    if (!mountButton.classList.contains('unavailable')) {
      setText(mountButton.querySelector('.key-label'), labels ? labels.mount : footMountLabel);
      mountButton.setAttribute('aria-label', labels ? (labels.mountName || '탈것') + '에서 내리기' : footMountLabel);
      mountButton.title = labels ? (labels.mountName || '탈것') + '에서 내리기 · F' : footMountLabel;
    }
    el.classList.toggle('mounted-mode', !!labels);
    dashText = '';
  };
  return {
    setDashSkill(skill) {
      dashSkillInfo = skill;
      dashButton.querySelector('.key-label').textContent = skill.name;
      dashButton.style.setProperty('--dash-color', skill.color);
      dashButton.setAttribute('aria-label', '돌진기 ' + skill.name);
      dashButton.title = skill.name + ' · ' + skill.tip + ' · I / C';
      el.querySelector('.dash-readout').textContent = '돌진기 · ' + skill.tip;
    },
    setDashCooldown(remaining, total) {
      const cooling = remaining > 0;
      dashButton.classList.toggle('cooling', cooling);
      dashButton.setAttribute('aria-disabled', String(cooling));
      dashButton.style.setProperty('--cooldown', Math.max(0, Math.min(1, remaining / total)));
      const text = cooling ? (remaining / 1000).toFixed(1) + '초' : mountedMode ? '준비 완료' : '돌진기 · 준비 완료';
      if (text !== dashText) { dashButton.querySelector('.key-sub').textContent = text; dashText = text; }
    },
    setCapabilities(ranged, mounted, rangedLabel = '활', mountLabel = '승마') {
      footMountLabel = mountLabel;
      for (const [action, enabled, label] of [['ranged', ranged, rangedLabel], ['mount', mounted, mountLabel]]) {
        const button = el.querySelector('[data-touch-action=' + action + ']');
        button.classList.toggle('unavailable', !enabled);
        button.querySelector('.key-label').textContent = label;
        // 활이 아닌 원거리(부채·투척)와 말이 아닌 탈것은 그 느낌에 맞는 그림으로
        button.querySelector('.key-icon').dataset.icon = action === 'mount' ? (label === '승마' ? 'horse' : 'wind') : /활|탄궁/.test(label) ? 'bow' : /부채|우선|파초선/.test(label) ? 'wind' : 'flash';
        let availability = button.querySelector('.availability');
        if (!availability) { availability = document.createElement('span'); availability.className = 'key-sub availability'; button.appendChild(availability); }
        availability.textContent = enabled ? '' : '미지원';
        availability.hidden = enabled;
        button.setAttribute('aria-disabled', String(!enabled));
        button.setAttribute('aria-label', label + (enabled ? '' : ' 미지원'));
        button.title = enabled ? label : '이 장수의 ' + label + ' 자세는 아직 준비되지 않았습니다';
      }
    },
    setHp(r) { hp.style.transform = `scaleX(${Math.max(0, Math.min(1, r))})`; },
    // 필살 버튼 하나가 무쌍까지 겸한다 — 게이지가 차면 버튼 자체가 빛나야
    // "지금 누르면 무쌍"이 손끝에서 읽힌다.
    setRage(r) { const ready = r >= 0.999; rage.style.transform = `scaleX(${Math.max(0, Math.min(1, r))})`; rage.classList.toggle('ready', ready); if (skillButton) { skillButton.classList.toggle('ready', ready); skillButton.querySelector('.key-label').textContent = ready ? '무쌍' : '필살기'; } },
    // 끊기면 마지막 숫자를 남긴 채 0.2초에 사라진다(0 이 번쩍 보이지 않게).
    setCombo(n) {
      if (n === comboShown) return;
      comboShown = n; comboWrap.classList.toggle('active', n > 1);
      if (n > 1) { combo.textContent = n; pop(combo, 1.07, 80); }
      else if (n === 1) { comboTier = 0; delete comboWrap.dataset.tier; comboText.textContent = 'CHAIN'; combo.textContent = n; }
    },
    // 5·10·20·30 연속: 크게 튕기고 색과 칭찬이 바뀐다.
    comboUp(tier) {
      if (tier <= comboTier) return;
      comboTier = tier; comboWrap.dataset.tier = tier; comboText.textContent = ['좋아!', '대단해!', '무쌍!', '전설!'][tier - 1];
      requestAnimationFrame(() => pop(combo, 1.35, 150));
    },
    setKo(n) { if (n === koShown) return; if (n > koShown) pop(ko, 1.2, 180); koShown = n; ko.textContent = n; },
    // 체력 바닥: 체력줄이 두꺼워지고 가장자리가 붉어진다. 붉은 빛은 2초 뒤 옅게 남는다(CSS).
    setCrisis(on) { el.classList.toggle('crisis', on); },
    // 폰에서는 꼬리(' · 1/7', 머리 줄에 이미 있음)를 숨기고, 긴 적장 이름 대신 짧은 말을 보인다(CSS).
    setObjective(text) {
      const [, main, tail = ''] = text.match(/^(.*?)( · \d+\/\d+)?$/s);
      objective.textContent = main; objective.dataset.short = /격파하라$/.test(main) ? '적장을 격파하라' : '';
      if (tail) { const small = document.createElement('span'); small.className = 'objective-tail'; small.textContent = tail; objective.appendChild(small); }
    },
    setStage(wave, total) { const safeTotal = Math.max(1, total || 1); stageCount.textContent = `${Math.min(safeTotal, Math.max(1, wave || 1))} / ${safeTotal}`; stageFill.style.transform = `scaleX(${Math.max(0, Math.min(1, (wave || 0) / safeTotal))})`; },
    // labels: mountedButtonLabels() 결과. 같은 값이면 DOM을 건드리지 않는다.
    setMountedMode(mounted, labels = null) {
      const next = !!mounted && !!labels;
      if (next === mountedMode && (!next || (labels.attack === mountedLabels?.attack && labels.dash === mountedLabels?.dash && labels.icon === mountedLabels?.icon))) return;
      mountedMode = next; mountedLabels = next ? labels : null; applyMode();
    },
    // ? 두루마리 무기 단계. steps = 반 칸 단위(0~8), 칸 4개를 꽉 참/반/빈 칸으로 그린다. 처음 부르면 줄이 나타난다.
    setWeaponTier(steps, maxSteps = 8, color = '#ffd86b', label = '') {
      if (!quizRow) return;
      quizRow.hidden = false; quizRow.style.setProperty('--qw-color', color);
      quizRow.querySelectorAll('.qw-pips > i').forEach((pip, i) => { const fill = Math.max(0, Math.min(2, steps - i * 2)); pip.className = fill >= 2 ? 'full' : fill === 1 ? 'half' : ''; });
      quizRow.setAttribute('aria-label', '무기 ' + Math.floor(steps / 2) + '단계' + (steps % 2 ? ' 반' : '') + ' / ' + Math.floor(maxSteps / 2));
      setText(quizRow.querySelector('.qw-label'), label);
      quizRow.classList.remove('bump'); void quizRow.offsetWidth; quizRow.classList.add('bump');
    },
    setMount(mounted, label, supported = true) { mountReadout.textContent = !supported ? '도보 전투' : mounted ? `탑승 · ${label || '군마'}` : `하마 · ${label || '군마'} 대기`; mountReadout.classList.toggle('mounted', !!mounted); },
    hurt() { vignette.classList.remove('on'); void vignette.offsetWidth; vignette.classList.add('on'); },
  };
}

// 적장 등장·격파처럼 전투에서 몇 번 없는 순간에만 쓰는 큰 글자. 격파 글자는 결과표가 뜰 때까지 남는다.
export function showBigTitle(hudRoot, text, kind, sub = '') {
  hudRoot.querySelector('.big-title')?.remove();
  const el = document.createElement('div');
  el.className = 'big-title ' + kind; el.setAttribute('role', 'status');
  el.style.setProperty('--n', Math.max(6, Math.min(9, text.length)));
  const main = document.createElement('b'); main.textContent = text; el.appendChild(main);
  if (sub) { const small = document.createElement('small'); small.textContent = sub; el.appendChild(small); }
  // 움직임 줄이기 설정에서는 애니메이션이 곧바로 끝나 버려 시간으로 지운다.
  if (kind !== 'is-win') {
    if (globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) setTimeout(() => el.remove(), 1500);
    else el.addEventListener('animationend', (event) => { if (event.target === el) el.remove(); });
  }
  hudRoot.appendChild(el);
}

const bannerState = new WeakMap();

// 배너와 겹치지 않는 작은 안내 쪽지. 처음 말에 탔을 때 한 번만 쓴다.
export function showToast(hudRoot, text, duration = 3600) {
  const toast = document.createElement('div');
  toast.className = 'hud-toast'; toast.setAttribute('role', 'status'); toast.textContent = String(text ?? '');
  hudRoot.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add('on'));
  setTimeout(() => { toast.classList.remove('on'); setTimeout(() => toast.remove(), 260); }, Math.max(800, duration));
  return toast;
}

export function showBanner(hudRoot, title, sub, duration = 2200) {
  const previous = bannerState.get(hudRoot);
  if (previous) {
    cancelAnimationFrame(previous.frame);
    clearTimeout(previous.hideTimer);
    clearTimeout(previous.removeTimer);
  }

  const el = previous?.el?.isConnected ? previous.el : document.createElement('div');
  if (!el.isConnected) {
    el.className = 'banner';
    el.innerHTML = '<div class="banner-t"></div><div class="banner-s"></div>';
    hudRoot.appendChild(el);
  }
  el.querySelector('.banner-t').textContent = String(title ?? '');
  el.querySelector('.banner-s').textContent = String(sub ?? '');
  el.classList.remove('on');
  void el.offsetWidth;

  const state = { el, frame: 0, hideTimer: 0, removeTimer: 0 };
  state.frame = requestAnimationFrame(() => el.classList.add('on'));
  state.hideTimer = setTimeout(() => {
    el.classList.remove('on');
    state.removeTimer = setTimeout(() => {
      if (bannerState.get(hudRoot) !== state) return;
      el.remove();
      bannerState.delete(hudRoot);
    }, 180);
  }, Math.max(350, duration));
  bannerState.set(hudRoot, state);
}
