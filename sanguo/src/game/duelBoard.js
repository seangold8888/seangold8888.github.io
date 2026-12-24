// 오늘의 도전장(일기토) — 저장과 날짜 규칙만 모은 순수 함수. 화면은 ui/duelScroll.js, 싸움은 sideScroller.js 가 한다.
// 새 키 sanguo_duel_v1 하나만 쓴다. 기존 저장 키는 건드리지 않는다.
export const DUEL_KEY = 'sanguo_duel_v1';
export const DUEL_SEALS = 2;          // 봉인 줄 = 문제 수
const FIRST_DAY = 2, MAX_WAITING = 2; // 첫날 2장, 안 이긴 도전장은 2장까지만 쌓인다
const KID_RE = /^[a-z0-9_-]{1,24}$/i, DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

// 도전 순서 그대로. 싸움 숫자(profile)는 sideScroller 의 적장 프로필과 같은 뜻이고,
//  moves = 큰 공격 순서(slash 둥글게·thrust 찌르기·rush 돌진·wave 땅울림), windup = 예고(ms), gap = 다음 공격까지(ms),
//  reach = 찌르기·돌진 길이, chain = 이어 치는 횟수, chainWindup = 이어 칠 때 예고(ms), speed = 걸음 배수, breather = 헛쳤을 때 빈틈(ms), swap = 2·3번 그림이 뒤바뀐 시트.
//  rage = 체력 절반 뒤 달라지는 점(적혀 있으면 기존 충격파 대신 한 번 더 이어 친다).
export const DUEL_FOES = Object.freeze([
  { id: 'ganning', name: '감녕', title: '방울 단 쌍도', taunt: '딸랑! 내 방울 소리가 들리면 이미 늦었다!', move: '강야난무', tip: '방울이 울리면 뒤로 빠져라. 빠르지만 헛치면 빈틈!', sfx: 'audio/duel-bells-v1.mp3',
    profile: { kind: 'sword', tint: null, glow: '#5fd0e8', weapon: '금범 쌍도', hitRange: 215, moves: ['slash'], damage: 5.8, windup: 470, gap: 1250, speed: 1.75, breather: 800, hpScale: 6.6 } },
  { id: 'xuchu', name: '허저', title: '호랑이 장수', taunt: '어흥! 내 큰 칼을 한 번이라도 버텨 보아라!', move: '맹호진압격', tip: '칼을 번쩍 들면 뒤로 빠져라. 헛치면 빈틈, 두 배로 아프다!',
    profile: { kind: 'axe', tint: null, glow: '#ffae4a', weapon: '호치 대도', hitRange: 255, moves: ['slash'], damage: 9.6, windup: 820, gap: 3000, speed: .92, breather: 1250, hpScale: 6.6 } },
  { id: 'taishici', name: '태사자', title: '긴 창의 명수', taunt: '내 창은 멀리서도 닿는다. 도망칠 곳은 없다!', move: '동래관통창', tip: '창이 길다! 뒤로 가지 말고 위나 아래로 비켜라.', rage: '이제 두 번 찌른다 — 비키고 또 비켜라!',
    profile: { kind: 'spear', tint: null, glow: '#ff9474', weapon: '동래 장창', hitRange: 200, reach: 420, moves: ['thrust'], damage: 8.2, windup: 720, chainWindup: 620, gap: 1900, speed: 1.1, breather: 1150, hpScale: 6.6 } },
  { id: 'zhangliao', name: '장료', title: '번개 돌격대장', taunt: '눈 깜빡할 새에 끝내 주마! 간다!', move: '소요진 돌격', tip: '멀리서 달려든다! 위나 아래로 비키고 뒤를 쳐라.', rage: '돌격을 두 번 한다 — 비키고 또 비켜라!',
    profile: { kind: 'halberd', tint: null, glow: '#79d4db', weapon: '구겸도', hitRange: 200, reach: 560, moves: ['rush'], damage: 5.8, windup: 660, chainWindup: 600, gap: 1250, speed: 1.5, breather: 1100, hpScale: 6.6 } },
  { id: 'zhaoyun', name: '조운', title: '은빛 창', taunt: '한 번 피했다고 안심하지 마라. 내 창은 멈추지 않는다!', move: '칠진칠출격', tip: '두 번 이어 찌른다! 비키고, 한 번 더 비켜라.', rage: '이제 세 번 이어 찌른다!',
    profile: { kind: 'spear', tint: null, glow: '#a8ecff', weapon: '용담창', hitRange: 200, reach: 380, moves: ['thrust'], chain: 1, damage: 4.8, windup: 680, chainWindup: 540, gap: 2100, speed: 1.25, breather: 1500, hpScale: 7.4 } },
  { id: 'zhangfei', name: '장비', title: '벼락 고함', taunt: '내가 바로 연인 장비다! 땅이 흔들려도 서 있겠느냐!', move: '장판 땅울림', tip: '땅을 치면 물결이 온다. 노란 글씨가 되면 점프!', rage: '땅을 두 번 친다 — 점프하고 또 점프!',
    profile: { kind: 'spear', tint: null, glow: '#ff9a4e', weapon: '장팔사모', hitRange: 190, moves: ['wave'], damage: 9.1, windup: 900, chainWindup: 900, gap: 2300, speed: .95, breather: 1400, hpScale: 7, swap: true } },
  { id: 'lvbu', name: '여포', title: '천하무쌍', taunt: '여섯을 이겼다고? 하하하! 이제 내가 상대다!', move: '적토천하참', tip: '모든 기술을 다 쓴다. 머리 위 글씨를 보고 움직여라!', rage: '붉은 기운 폭발 — 두 번씩 이어 친다!', art: 'art/duel/lvbu-red.webp',
    profile: { kind: 'halberd', tint: null, glow: '#ff2a18', weapon: '방천화극', hitRange: 235, reach: 430, moves: ['slash', 'thrust', 'wave', 'rush'], damage: 6.8, windup: 760, chainWindup: 680, gap: 1700, speed: 1.3, breather: 1350, hpScale: 7.8 } },
].map(Object.freeze));
export const duelFoe = (id) => DUEL_FOES.find((foe) => foe.id === id) || null;
const REGULAR = DUEL_FOES.length - 1, IDS = new Set(DUEL_FOES.map((foe) => foe.id));

export function localDay(now = new Date()) {
  return now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
}

const plain = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const pick = (raw, ok) => Object.fromEntries(Object.entries(plain(raw)).filter(([id, v]) => IDS.has(id) && ok(v)));
const count = (max) => (v) => Number.isInteger(v) && v >= 0 && v <= max;
function cleanKid(raw) {
  const k = plain(raw);
  return {
    arrived: Number.isInteger(k.arrived) ? Math.max(0, Math.min(DUEL_FOES.length, k.arrived)) : 0,
    lastDay: DAY_RE.test(k.lastDay) ? k.lastDay : '',
    cut: pick(k.cut, count(DUEL_SEALS)), stamps: pick(k.stamps, (v) => DAY_RE.test(v)),
    losses: pick(k.losses, count(9999)), eased: pick(k.eased, (v) => v === true),
  };
}
export function parseBoard(text) {
  let raw = null; try { raw = JSON.parse(text || 'null'); } catch { /* 깨진 값은 빈 판 */ }
  const kids = {};
  for (const [id, kid] of Object.entries(plain(plain(raw).kids))) if (KID_RE.test(id)) kids[id] = cleanKid(kid);
  return { v: 1, kids };
}
export const stampCount = (kid) => Object.keys(kid.stamps).length;

/** 오늘 열었을 때의 도전장 도착. 새로 온 장수 이름표 목록을 돌려준다. */
export function openDay(kid, today) {
  if (kid.lastDay && today <= kid.lastDay) return [];          // 같은 날이거나 시계가 뒤로 갔으면 아무 일 없음
  const before = kid.arrived, waiting = DUEL_FOES.slice(0, before).filter((foe) => !kid.stamps[foe.id]).length;
  if (!kid.lastDay) kid.arrived = FIRST_DAY;
  else if (before < REGULAR) { if (waiting < MAX_WAITING) kid.arrived = before + 1; }
  else if (before === REGULAR && !waiting) kid.arrived = DUEL_FOES.length;   // 여섯을 다 이긴 다음 날 마지막 도전자
  kid.lastDay = today;
  return DUEL_FOES.slice(before, kid.arrived).map((foe) => foe.id);
}
/** 지금 붙을 상대: 도착했고 아직 못 이긴 첫 장수. 없으면 null(내일을 기다린다). */
export const currentFoe = (kid) => DUEL_FOES.slice(0, kid.arrived).find((foe) => !kid.stamps[foe.id]) || null;
/** 일곱 인장을 다 모은 뒤 날마다 바뀌는 연습 상대. */
export const practiceFoe = (today) => DUEL_FOES[Math.floor(Date.parse(today + 'T00:00:00Z') / 864e5) % DUEL_FOES.length] || DUEL_FOES[0];
export const isChampion = (kid) => stampCount(kid) === DUEL_FOES.length;
export const nextShadow = (kid) => DUEL_FOES[kid.arrived] || null;
export const sealsLeft = (kid, id) => Math.max(0, DUEL_SEALS - (kid.cut[id] || 0));
export function cutSeal(kid, id) { kid.cut[id] = Math.min(DUEL_SEALS, (kid.cut[id] || 0) + 1); return sealsLeft(kid, id); }
/** 결투 끝. 첫 승리면 true(인장·경험치는 이때만). 두 번 지면 그 상대만 한 번 약해진다. */
export function settle(kid, id, win, today) {
  if (win) { if (kid.stamps[id] || sealsLeft(kid, id)) return false; kid.stamps[id] = today; return true; }
  if (!kid.stamps[id]) { kid.losses[id] = (kid.losses[id] || 0) + 1; if (kid.losses[id] >= 2) kid.eased[id] = true; }
  return false;
}

/* ---------- 기기 저장 ---------- */
export function loadKid(kidId) {
  let text = null; try { text = localStorage.getItem(DUEL_KEY); } catch { /* 저장 불가 환경 */ }
  return parseBoard(text).kids[kidId] || cleanKid(null);
}
export function saveKid(kidId, kid) {
  if (!KID_RE.test(kidId || '')) return;
  try { const board = parseBoard(localStorage.getItem(DUEL_KEY)); board.kids[kidId] = kid; localStorage.setItem(DUEL_KEY, JSON.stringify(board)); } catch { /* 저장 불가 환경 */ }
}
