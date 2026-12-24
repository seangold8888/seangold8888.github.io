// Local ElevenLabs recordings only: the game never calls a paid API.
// Catchphrases stay intact; named techniques may have their own performance.
import { FAMILY_SKILL_MAP, familySkillLines } from '../../../assets/audio/family-skill-voices.js?v=4';
// Actions with several lines keep them all; playback picks among them without repeating.
const skillPack = hero => Object.freeze(Object.fromEntries(Object.keys(FAMILY_SKILL_MAP[hero]).map(action => [action, Object.freeze(familySkillLines(hero, action).map(line => line.file.replace(/^sanguo\//, '')))])));
// Catchphrase for dash/musou; special also takes turns among the shared skill lines (11-14 new shouts).
const familyPack = (hero, file) => Object.freeze(Object.fromEntries(
  ['dash', 'special', 'musou'].map(action => {
    const lines = familySkillLines(hero, action).map(line => line.file.replace(/^sanguo\//, ''));
    return [action, lines.length ? Object.freeze(lines) : `audio/hero-callouts-eleven-v2/${file}`];
  }),
));
export const ELEVEN_VOICE_PACKS = Object.freeze({
  taeo: skillPack('taeo'),
  jaei: skillPack('jaei'),
  yunchan: familyPack('yunchan', 'yunchan-callout-v2.wav'),
  yungeon: familyPack('yungeon', 'yungeon-callout-v2.wav'),
});

// Ages describe the approved fictional performance, not real child recordings.
export const FAMILY_VOICE_PREVIEWS = Object.freeze({
  taeo: { phrase: '치앗! 촤! 치앗! 촤!', specialPhrase: '메가냅터킥!', role: '5살 남자아이풍 · 태권 용사' },
  jaei: { phrase: '김태오!', specialPhrase: '물통 바꿔줘!', role: '8살 여자아이풍 · 방울 마법사' },
  yunchan: { phrase: '마마보이!', role: '10살 남자아이풍 · 곤충 탐험가' },
  yungeon: { phrase: '너무 쉽잖아!', role: '7살 남자아이풍 · 불꽃 스트라이커' },
});

// 12-24 대표님 지시: 장수 기술 외침을 일레븐랩스로 전부 새로 녹음해 기본 음성으로 쓴다.
// (audio/hero-callouts-eleven-v3, manifest.json) 목록에 없는 줄은 Gemini판이 기본이다.
export const ELEVEN_CALLOUTS = Object.freeze({
  special: new Set(['zhangfei','xuchu','xiahoudun','dongzhuo','menghuo','lizhishen','wusong','machao','zhaoyun','taishici','ganning','linchong','erlangshen','guanyu','caocao','lvbu','zhangliao','wujing','liubei','sunquan','zhouyu','zhugeliang','luxun','simayi','huangzhong','huanggai','euljimundeok','ganggamchan','kwonyul','yisunsin','diaochan','zhurong','sunshangxiang','tieshangongzhu','husanniang','wukong','nezha','honghaier','bajie']),
  musou: new Set(['zhangfei','xuchu','xiahoudun','dongzhuo','menghuo','lizhishen','wusong','machao','zhaoyun','taishici','ganning','linchong','erlangshen','guanyu','caocao','lvbu','zhangliao','wujing','liubei','sunquan','zhouyu','zhugeliang','luxun','simayi','huangzhong','huanggai','euljimundeok','ganggamchan','kwonyul','yisunsin','diaochan','zhurong','sunshangxiang','tieshangongzhu','husanniang','wukong','nezha','honghaier','bajie']),
});
export const elevenCallout = (heroId, action) => ELEVEN_CALLOUTS[action]?.has(heroId)
  ? `audio/hero-callouts-eleven-v3/${heroId}-${action}-e3.mp3` : null;

// Earlier alternative takes stay selectable per hero on the listening page.
export const WARRIOR_VOICE_PREVIEWS = Object.freeze(Object.fromEntries([
  'liubei', 'guanyu', 'caocao', 'zhaoyun', 'machao', 'huangzhong',
  'xiahoudun', 'zhangliao', 'xuchu', 'simayi', 'sunquan', 'taishici',
  'ganning', 'luxun', 'zhouyu', 'huanggai', 'zhugeliang', 'sunshangxiang',
  'wukong', 'bajie', 'wujing', 'tieshangongzhu', 'nezha', 'erlangshen',
  'honghaier', 'euljimundeok', 'ganggamchan', 'kwonyul', 'yisunsin',
].map(id => [id, `audio/warrior-callouts-eleven-v2/${id}-special-v2.wav`])));

export function warriorVoiceSelected(heroId) {
  try { return !!WARRIOR_VOICE_PREVIEWS[heroId] && localStorage.getItem(`sanguo_warrior_voice_${heroId}`) === 'new'; }
  catch { return false; }
}

export function selectWarriorVoice(heroId, selected) {
  if (!WARRIOR_VOICE_PREVIEWS[heroId]) return false;
  try { localStorage.setItem(`sanguo_warrior_voice_${heroId}`, selected ? 'new' : 'original'); return true; }
  catch { return false; }
}

export function elevenVoiceFiles(heroId) {
  const pack = ELEVEN_VOICE_PACKS[heroId] || (warriorVoiceSelected(heroId) ? { special: WARRIOR_VOICE_PREVIEWS[heroId] } : null);
  return Object.fromEntries(['attack', 'heavy', 'ranged', 'whirlwind', 'counter', 'dash', 'special', 'musou'].map(action => [
    action, typeof pack?.[action] === 'string' ? [pack[action]] : Array.isArray(pack?.[action]) ? [...pack[action]] : [],
  ]));
}
