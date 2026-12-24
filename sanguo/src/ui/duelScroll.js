// 오늘의 도전장 — 첫 화면 족자, 봉인 문제, VS 등장, 인장 결과. 규칙은 game/duelBoard.js, 싸움은 sideScroller 의 duel 옵션.
import { DUEL_FOES, DUEL_SEALS, loadKid, saveKid, localDay, openDay, currentFoe, nextShadow, sealsLeft, cutSeal, settle, stampCount, practiceFoe, isChampion } from '../game/duelBoard.js';
import { heroPortraitArt, preloadSideScroller } from '../game/sideScroller.js';
import { elevenCallout } from '../game/elevenVoicePacks.js';
import { WORK_PEOPLE } from '../data/works.js';
import { person } from '../data.js';

const GQ = () => (globalThis.GameQuiz?.ask ? globalThis.GameQuiz : null);
const QUIZ_THEME = { bg: 'rgba(40,16,10,.97)', accent: '#ffd86b', button: '#5a2418', buttonText: '#fff3d6' };
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
// 전용 그림이 있는 도전자(여포)는 그 그림을, 나머지는 장수 시트의 첫 칸을 얼굴로 쓴다.
const face = (id, cls = '', art = DUEL_FOES.find((foe) => foe.id === id)?.art) => `<span class="duel-face ${cls}" style="background-image:${art ? `url('${art}')` : `url('${heroPortraitArt(id)}')`}"></span>`;
const heroFace = (id) => face(id, '', null);
const heroName = (id) => (WORK_PEOPLE[id] || person(id)).name || '';
const kidInfo = (id) => GQ()?.KIDS.find((kid) => kid.id === id) || null;
const medals = (kid, fresh = '', tap = false) => `<div class="duel-medals" aria-label="인장 ${stampCount(kid)}개 / ${DUEL_FOES.length}개">${DUEL_FOES.map((foe, i) => {
  const got = !!kid.stamps[foe.id];
  const mark = `<i class="${got ? 'got' : ''} ${foe.id === fresh ? 'fresh' : ''}" style="--i:${got ? i : 7}">${got ? '' : i === DUEL_FOES.length - 1 ? '？' : i + 1}</i>`;
  return tap && got ? `<button type="button" data-rematch="${foe.id}" aria-label="${foe.name}와 연습 한 판">${mark}</button>` : mark;
}).join('')}</div>`;
// 봉인 줄은 왼쪽·오른쪽 반쪽 두 장이라 끊어질 때 갈라진다.
const cords = (left) => Array.from({ length: DUEL_SEALS }, (_, i) => `<span class="duel-cord ${i < DUEL_SEALS - left ? 'gone' : ''}"><i></i><i></i></span>`).join('');

/* ---------- 소리: 첫 손가락 입력 안에서 장치를 만들고 녹음 파일만 튼다 ---------- */
let ac = null, kit = null, quiet = false;   // quiet: 결투에서 소리를 껐으면 족자 소리도 끈 채로 둔다
function sound(name, vol = .5, opts = {}) {
  if (quiet) return;
  try {
    if (!ac) {
      const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext; if (!Ctx || !globalThis.GameSfx) return;
      ac = new Ctx(); kit = globalThis.GameSfx.create({ ctx: () => ac, out: () => ac.destination, names: ['page', 'clang', 'thud', 'boombig', 'golden', 'whooshbig'] }); kit.load();
    }
    if (ac.state === 'suspended') ac.resume();
    if (name) kit.play(name, { vol, ...opts });
  } catch { /* 소리가 없어도 진행한다 */ }
}
async function foeShout(id) {
  if (quiet) return;
  try {
    // 새 일레븐랩스 외침을 먼저, 못 읽으면 예전 Gemini 외침을 쓴다.
    const load = async (url) => { const res = await fetch(url); if (!res.ok) throw new Error('HTTP ' + res.status); return ac.decodeAudioData(await res.arrayBuffer()); };
    const old = 'audio/hero-callouts-gemini-v1/' + id + '-musou-g1.mp3', fresh = elevenCallout(id, 'musou');
    const buffer = await (fresh ? load(fresh).catch(() => load(old)) : load(old)), src = ac.createBufferSource(), gain = ac.createGain();
    gain.gain.value = .8; src.buffer = buffer; src.connect(gain); gain.connect(ac.destination); src.start();
  } catch { /* 외침이 없어도 진행한다 */ }
}

function layer(html, cls = '') {
  document.querySelector('.duel-layer')?.remove();
  const el = document.createElement('div'); el.className = 'duel-layer ' + cls; el.innerHTML = html; document.body.appendChild(el);
  return el;
}
// 화면이 움직이는 동안 같은 자리를 두 번 눌러 엉뚱한 단추가 눌리지 않게 잠근다.
function arm(el, ms, handlers) {
  const buttons = [...el.querySelectorAll('button')]; buttons.forEach((b) => { b.disabled = true; });
  setTimeout(() => buttons.forEach((b) => { b.disabled = false; }), ms);
  for (const [selector, fn] of Object.entries(handlers)) el.querySelector(selector)?.addEventListener('click', fn);
}

/* ---------- 첫 화면 카드 ---------- */
// 아이 고르기 창은 뒤 단추를 막지 않는다. 메뉴를 떠나거나 다시 그릴 때 닫아야 전투 위에 남지 않고, 창이 빌린 놀이 시간도 바로 돌아간다.
let picking = false;
export function closeKidPick() { if (picking) { picking = false; GQ()?.close(); } }
let openNext = false;   // 이긴 뒤 "다음 도전장 열기"로 돌아오면 족자가 바로 펼쳐진다
export function mountDuelCard(slot, ctx) {
  if (!slot) return;
  const refresh = () => mountDuelCard(slot, ctx);
  const kidId = GQ()?.currentKid?.() || '', kid = loadKid(kidId);
  if (kidId && openDay(kid, localDay()).length) saveKid(kidId, kid);
  const champion = isChampion(kid), foe = champion ? practiceFoe(localDay()) : kidId ? currentFoe(kid) : DUEL_FOES[0], shadow = foe ? null : nextShadow(kid), left = foe && !champion ? sealsLeft(kid, foe.id) : 0;
  const fresh = !!left && !kid.cut[foe.id];   // 아직 한 줄도 안 끊은 새 도전장
  slot.innerHTML = `<section class="duel-card ${left ? 'sealed' : ''} ${champion ? 'champion' : ''}" aria-label="오늘의 도전장">
    ${fresh ? '<strong class="duel-new">NEW</strong>' : ''}
    <button type="button" class="duel-open" ${foe ? '' : 'disabled'}>
      ${champion ? '<span class="duel-flag"></span>' : foe ? face(foe.id) : face((shadow || DUEL_FOES[0]).id, 'shadow')}
      <span class="duel-card-text"><small>${champion ? '천하제일 깃발을 걸었다!' : foe ? '도전장이 왔다!' : '내일 도착'}</small><b>${champion ? `오늘의 연습 상대<em>${foe.name}</em>` : foe ? `${foe.name}<em>${foe.title}</em>` : '다음 도전자는… 누구?'}</b>
      <q>${foe ? foe.taunt : '오늘 도전장은 다 물리쳤다!'}</q></span>
      ${foe ? `<span class="duel-card-go">${champion ? '연습 한 판' : left ? '도전장 펼치기' : '일기토 출전!'}</span>` : ''}
    </button>
    <div class="duel-card-foot">${medals(kid, '', true)}<button type="button" class="duel-kid">${kidId ? `${kidInfo(kidId)?.name || ''}의 인장판 · 바꾸기` : '누구 인장판?'}</button></div>
  </section>`;
  const pick = async () => { picking = true; const id = await GQ()?.pickKid({ title: '누구의 인장판이에요?', kicker: '오늘의 도전장', theme: QUIZ_THEME }); picking = false; refresh(); return id; };
  slot.querySelector('.duel-kid').addEventListener('click', () => { if (!GQ()?.isOpen?.()) pick(); });
  slot.querySelector('.duel-open').addEventListener('click', async () => {
    sound('page', .5);
    if (GQ()?.isOpen?.()) return;
    if (!kidId && GQ()) { if (await pick()) slot.querySelector('.duel-open')?.click(); return; }
    if (foe) openScroll(foe, kidId, ctx, refresh);
  });
  slot.querySelectorAll('[data-rematch]').forEach((b) => b.addEventListener('click', () => {
    if (GQ()?.isOpen?.()) return; sound('page', .5);
    openScroll(DUEL_FOES.find((item) => item.id === b.dataset.rematch), kidId, ctx, refresh);
  }));
  if (openNext) { openNext = false; if (foe && !champion) openScroll(foe, kidId, ctx, refresh); }
}

/* ---------- 족자 펼침: 도전자를 먼저 보여 주고, 문제 두 개로 봉인을 끊는다 ---------- */
function openScroll(foe, kidId, ctx, refresh) {
  const kid = loadKid(kidId), practice = !!kid.stamps[foe.id]; let left = practice ? 0 : sealsLeft(kid, foe.id);
  const el = layer(`<div class="duel-sheet" role="dialog" aria-label="${foe.name}의 도전장">
      <button type="button" class="duel-close" aria-label="닫기">✕</button>
      <div class="duel-who">${face(foe.id)}<div><small>${practice ? '연습 한 판' : '도전장'}</small><h2>${foe.name}<em>${foe.title}</em></h2><q>${foe.taunt}</q><p>비기 <b>${foe.move}</b></p></div></div>
      <div class="duel-secret"><p><b>이기는 법</b>${foe.tip}</p>${cords(left)}</div>
      ${GQ() ? `<button type="button" class="duel-main"></button>` : '<p class="duel-note">문제 책을 불러오지 못했어요. 나중에 다시 펼쳐 봐요.</p>'}
      <button type="button" class="duel-sub" data-how>놀이 방법</button>
    </div>`);
  const main = el.querySelector('.duel-main'), secret = el.querySelector('.duel-secret');
  const label = () => { secret.classList.toggle('open', !left); if (main) { main.textContent = left ? `문제 ${left}개로 봉인 끊기` : '⚔️ 일기토 출전!'; main.classList.toggle('go', !left); } };
  label();
  let busy = false;
  arm(el, 350, {
    '[data-how]': () => { if (!busy) showHow(() => openScroll(foe, kidId, ctx, refresh), '알았어요'); },
    '.duel-close': () => { if (!busy) { el.remove(); refresh(); } },
    '.duel-main': async () => {
      if (busy) return; busy = true;
      if (!left) {
        // 첫 결투 전에 한 번은 피하는 법을 그림으로 보여 준다.
        if (!stampCount(kid) && !Object.keys(kid.losses).length) showHow(() => startFight(foe, kidId, ctx), '알았다, 출전!'); else startFight(foe, kidId, ctx);
        return;
      }
      while (left && el.isConnected) {
        await GQ().ask({ kid: kidId, theme: QUIZ_THEME, title: `봉인 줄 ${DUEL_SEALS - left + 1} / ${DUEL_SEALS}`, hint: '맞히면 줄이 끊어진다!',
          onCorrect: () => { const now = loadKid(kidId); left = cutSeal(now, foe.id); saveKid(kidId, now); return '싹둑! 봉인 줄이 끊어졌다!'; } });
        const cord = el.querySelectorAll('.duel-cord')[DUEL_SEALS - left - 1];
        cord?.classList.add('snap'); sound('clang', .55, { rate: left ? 1 : 1.15 });
        await wait(520); cord?.classList.add('gone'); if (left) label();
      }
      label(); sound('golden', .5);
      main.disabled = true; await wait(300); main.disabled = false; busy = false;
    },
  });
}

/* ---------- 놀이 방법: 그림 세 칸 ---------- */
function showHow(done, label) {
  const spot = (cls, sign, text) => `<li><span class="duel-how-art ${cls}"><em>${sign}</em><i></i></span><b>${text}</b></li>`;
  const el = layer(`<div class="duel-sheet duel-how"><h2>일기토 놀이 방법</h2>
      <ol>${spot('danger', '← 뒤로! →', '바닥이 빨개지면 글씨대로 피하기')}${spot('open', '★ 빈틈! ★', '별이 돌면 지금이다! 두 배로 때리기')}${spot('clash', '?', '기합 문제를 맞히면 큰 빈틈이 난다')}</ol>
      <button type="button" class="duel-main go">${label}</button></div>`);
  arm(el, 600, { '.duel-main': () => { sound('page', .5); done(); } });
}

/* ---------- VS → 결투 → 인장 ---------- */
async function startFight(foe, kidId, ctx) {
  const { heroId, onDuel } = ctx, kid = loadKid(kidId);
  sound('whooshbig', .6); foeShout(foe.id);
  const vs = layer(`<div class="duel-side hero">${heroFace(heroId)}<b>${heroName(heroId)}</b></div><div class="duel-side foe">${face(foe.id)}<b>${foe.name}</b><q>${foe.move}</q></div><strong>VS</strong><p>${foe.tip}</p>`, 'duel-vs');
  setTimeout(() => sound('boombig', .6), 420);
  if (foe.art) vs.classList.add('boss');
  await Promise.all([wait(1600), preloadSideScroller(heroId, 'duel', foe.id).catch(() => null)]);
  const duel = {
    foe, kid: kidId, easy: (kidInfo(kidId)?.age || 9) <= 5, eased: !!kid.eased[foe.id], firstWin: false,
    onFell(win) { const now = loadKid(kidId); this.firstWin = settle(now, foe.id, win, localDay()); saveKid(kidId, now); },
    onEnd(info) { quiet = info.muted; showEnd(this, info, kidId, ctx); },
  };
  await onDuel(heroId, duel);
  vs.classList.add('off'); setTimeout(() => vs.remove(), 260);
}
function showEnd(duel, info, kidId, ctx) {
  const { foe } = duel, kid = loadKid(kidId), next = currentFoe(kid), shadow = nextShadow(kid);
  const growth = info.rewards ? `<p class="duel-growth">${info.heroName} 경험치 +${info.rewards.xp}${info.rewards.heroLevelUps ? ' · 레벨 업!' : ''}</p>` : '';
  const champion = duel.firstWin && isChampion(kid);
  const menuButton = '<button type="button" class="duel-sub" data-menu>첫 화면으로</button>';
  const winBody = !duel.firstWin ? `<div class="duel-stamp">${face(foe.id)}</div><h2>연습 승리! 솜씨가 늘었다</h2><p class="duel-tip"><b>연속 공격</b>최고 ${info.bestCombo}번</p><button type="button" class="duel-main go" data-menu>첫 화면으로</button>`
    : champion ? `<div class="duel-stamp champion"><span class="duel-flag"></span></div><h2>천하제일! 인장 일곱 개를 다 모았다!</h2>${growth}${medals(kid, foe.id)}<button type="button" class="duel-main go" data-menu>깃발 걸러 가기</button>`
    : `<div class="duel-stamp">${face(foe.id)}<i style="--i:${DUEL_FOES.indexOf(foe)}"></i></div><h2>${foe.name}의 인장 획득!</h2>${growth}${medals(kid, foe.id)}
      ${next ? `<button type="button" class="duel-main go" data-next>다음 도전장 열기 · ${next.name}</button>${menuButton}`
        : `<div class="duel-tomorrow">${shadow ? face(shadow.id, 'shadow') : ''}<p><b>내일 도착</b>${stampCount(kid) === DUEL_FOES.length - 1 ? '마지막 도전자가 온다…!' : '다음 도전자는… 누구?'}</p></div><button type="button" class="duel-main go" data-menu>좋아, 내일 보자!</button>`}`;
  const el = layer(info.win ? `<div class="duel-sheet duel-end win">${winBody}</div>`
    : `<div class="duel-sheet duel-end"><div class="duel-stamp">${face(foe.id)}</div><h2>아깝다! 다시 붙어 볼까?</h2><p class="duel-tip"><b>이기는 법</b>${foe.tip}</p>
      ${kid.eased[foe.id] && !kid.stamps[foe.id] ? `<p class="duel-growth">${foe.name}도 지쳤다! 체력이 줄었다</p>` : ''}
      <button type="button" class="duel-main go" data-again>⚔️ 다시 붙기</button>${menuButton}</div>`, 'duel-result');
  if (info.win) setTimeout(() => { info.cue('thud', .7); info.cue(champion ? 'fanfare' : 'golden', .5); }, 450);
  const leave = () => { el.remove(); duel.onMenu(); };
  arm(el, info.win ? 900 : 700, { '[data-menu]': leave, '[data-next]': () => { openNext = true; sound('page', .5); leave(); }, '[data-again]': () => startFight(foe, kidId, ctx) });
}
