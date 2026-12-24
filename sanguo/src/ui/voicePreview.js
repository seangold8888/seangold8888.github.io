import { loadData, person } from '../data.js';
import { workPerson } from '../data/works.js';
import { ELEVEN_CALLOUTS, ELEVEN_VOICE_PACKS, FAMILY_VOICE_PREVIEWS, WARRIOR_VOICE_PREVIEWS, elevenCallout, selectWarriorVoice, warriorVoiceSelected } from '../game/elevenVoicePacks.js';
import { FAMILY_SKILL_LINES } from '../../../assets/audio/family-skill-voices.js?v=4';

const grid = document.getElementById('voice-grid');
const status = document.getElementById('voice-status');
let activeAudio = null;
const nameOf = id => (workPerson(id) || person(id)).name || id;

async function start() {
  await loadData();
  const response = await fetch('audio/warrior-callouts-eleven-v2/manifest.json');
  if (!response.ok) throw new Error('목소리 목록을 읽을 수 없습니다.');
  const manifest = await response.json();
  // 전투 기본 함성: 일레븐랩스 새 녹음(eleven-v3), 거기 없는 줄은 Gemini판. 목록을 못 읽어도 선택 화면은 그대로 쓴다.
  const packs = await Promise.all(['audio/hero-callouts-eleven-v3', 'audio/hero-callouts-gemini-v1'].map(dir =>
    fetch(`${dir}/manifest.json`).then(r => r.ok ? r.json() : null).catch(() => null)));
  const firstIds = ['liubei', 'guanyu', 'zhangfei'];
  const heroIds = [...new Set([...firstIds, ...Object.keys(WARRIOR_VOICE_PREVIEWS), ...ELEVEN_CALLOUTS.musou, ...ELEVEN_CALLOUTS.special])];
  const ids = [...Object.keys(FAMILY_VOICE_PREVIEWS), ...heroIds];
  for (const id of ids) {
    const family = FAMILY_VOICE_PREVIEWS[id];
    const info = family || manifest.heroes[id];
    const card = document.createElement('section'); card.className = 'voice-card'; card.dataset.hero = id;
    card.dataset.work = workPerson(id)?.work || 'sanguo';
    const title = document.createElement('h2'); title.textContent = nameOf(id);
    card.append(title);
    if (!family) {
      for (const action of ['special', 'musou']) {
        const take = packs[0]?.heroes?.[id]?.[action] || packs[1]?.heroes?.[id]?.[action]; if (!take) continue;
        const label = document.createElement('p'); label.className = 'voice-default';
        label.textContent = `기본 함성 · ${action === 'musou' ? '무쌍' : '필살'}: ${take.text}!`;
        const clip = document.createElement('audio'); clip.controls = true; clip.preload = 'none';
        clip.src = elevenCallout(id, action) || `audio/hero-callouts-gemini-v1/${id}-${action}-g1.mp3`;
        clip.setAttribute('aria-label', `${nameOf(id)} 기본 ${action === 'musou' ? '무쌍' : '필살'} 함성 듣기`);
        clip.addEventListener('play', () => { if (activeAudio && activeAudio !== clip) activeAudio.pause(); activeAudio = clip; });
        clip.addEventListener('error', () => { status.textContent = `${nameOf(id)} 기본 함성을 읽지 못했어요.`; });
        card.append(label, clip);
      }
      if (!WARRIOR_VOICE_PREVIEWS[id]) { grid.append(card); continue; }
    }
    const phrase = document.createElement('p'); phrase.textContent = (family ? '' : '다른 목소리 · 필살: ') + (info?.specialPhrase || info?.phrase || '필살기 함성');
    const audio = document.createElement('audio'); audio.controls = true; audio.preload = 'none';
    audio.src = family ? [].concat(ELEVEN_VOICE_PACKS[id].special)[0] : WARRIOR_VOICE_PREVIEWS[id];
    audio.setAttribute('aria-label', `${nameOf(id)} ${family ? '' : '다른 목소리 '}필살기 함성 듣기`);
    audio.addEventListener('play', () => { if (activeAudio && activeAudio !== audio) activeAudio.pause(); activeAudio = audio; });
    audio.addEventListener('error', () => { status.textContent = `${nameOf(id)} 목소리를 읽지 못했어요. 연결을 확인하고 다시 들어보세요.`; });
    const button = document.createElement('button'); button.type = 'button';
    const update = () => {
      const selected = !!family || warriorVoiceSelected(id);
      button.textContent = FAMILY_SKILL_LINES[id] ? '기술별 함성 적용 · 멀티버스 / 삼국지' : family ? '게임 적용 중 · 돌진 / 필살 / 무쌍' : selected ? '선택됨 · 기본 함성으로 돌아가기' : '이 목소리 전투에서 쓰기';
      button.setAttribute('aria-pressed', String(selected)); button.disabled = !!family;
    };
    button.addEventListener('click', () => {
      const selected = !warriorVoiceSelected(id);
      if (!selectWarriorVoice(id, selected)) { status.textContent = '이 브라우저에서 선택을 저장할 수 없어요.'; return; }
      update(); status.textContent = `${nameOf(id)}의 ${selected ? '이 목소리' : '기본 함성'}를 선택했어요. 다음 출진부터 적용됩니다.`;
    });
    update(); card.append(phrase, audio, button);
    if (family?.specialPhrase && !FAMILY_SKILL_LINES[id]) {
      const catchphrase = document.createElement('p'); catchphrase.textContent = `돌진 / 무쌍: ${family.phrase}`;
      const catchphraseAudio = audio.cloneNode(); catchphraseAudio.src = [].concat(ELEVEN_VOICE_PACKS[id].dash)[0];
      catchphraseAudio.setAttribute('aria-label', `${nameOf(id)} 기존 돌진과 무쌍 기합 듣기`);
      catchphraseAudio.addEventListener('play', () => { if (activeAudio && activeAudio !== catchphraseAudio) activeAudio.pause(); activeAudio = catchphraseAudio; });
      catchphraseAudio.addEventListener('error', () => { status.textContent = `${nameOf(id)} 기존 기합을 읽지 못했어요.`; });
      card.append(catchphrase, catchphraseAudio);
    }
    if (FAMILY_SKILL_LINES[id]) {
      for (const line of Object.values(FAMILY_SKILL_LINES[id])) {
        if (line.file.replace(/^sanguo\//, '') === [].concat(ELEVEN_VOICE_PACKS[id].special)[0]) continue;
        const label = document.createElement('p'); label.textContent = line.phrase;
        const clip = document.createElement('audio'); clip.controls = true; clip.preload = 'none'; clip.src = line.file.replace(/^sanguo\//, '');
        clip.setAttribute('aria-label', `${nameOf(id)} ${line.phrase} 듣기`);
        clip.addEventListener('play', () => { if (activeAudio && activeAudio !== clip) activeAudio.pause(); activeAudio = clip; });
        clip.addEventListener('error', () => { status.textContent = `${nameOf(id)} ${line.phrase} 음성을 읽지 못했어요.`; });
        card.append(label, clip);
      }
    }
    if (family) { const note = document.createElement('p'); note.className = 'voice-note'; note.textContent = `${family.role} · 창작 성우 연기`; card.append(note); }
    grid.append(card);
  }
  status.textContent = `우리 영웅 4명 적용 · 장수 ${heroIds.length}명 기본 함성 새로 녹음 · 다른 목소리 ${Object.keys(WARRIOR_VOICE_PREVIEWS).length}명 선택 가능`;
  document.querySelectorAll('nav [data-work]').forEach(button => button.addEventListener('click', () => {
    document.querySelectorAll('nav [data-work]').forEach(other => other.setAttribute('aria-pressed', String(other === button)));
    for (const card of grid.children) card.hidden = button.dataset.work !== 'all' && card.dataset.work !== button.dataset.work;
    if (activeAudio) activeAudio.pause();
  }));
}
start().catch(error => { status.textContent = error.message; });
