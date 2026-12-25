import { person, signature, stats, stage } from '../data.js';
import { workPerson, workStats, workStage, workWeapon } from '../data/works.js';
import { createScenery, SCENES } from './scenery.js';
import { tintSheet, TROOP_TINT, BOSS_TINT } from './tint.js';
import { getDifficulty, difficultyLevels, attackerBudget } from './difficulty.js';
import { createHudRoot, createEnemyHud, createPlayerHud, showBanner, showBigTitle, showToast } from './hud.js';
import { showResult } from '../ui/result.js';
import { inkWipe } from '../ui/inkWipe.js';
import { awardBattleProgress, getCombatGrowth, weaponEnhanceText } from './progression.js';
import { dashSkill, startDashState, collectDashHits } from './dashSkills.js';
import { combatBounds, clampCombatX, constrainEnemy, waveSpawnX } from './combatBounds.js';
import { MOUNT_PROFILES, drawConsistentMount } from './mountedSprites.js';
import { MOUNT_KIND_BY_HERO, MOUNTED_SPEED_SCALE, MOUNTED_LANE_SCALE, MOUNTED_MOVES, MOUNTED_CHARGE, MOUNTED_SURGE, isMountedAction, mountFlavor, nextMountedChainAction, peekMountedChainAction, mountedHitReady, mountedMoveTargets, mountedKnockback, startMountedCharge, mountedChargeStep, collectChargeHits, mountedSurgeStep, mountedButtonLabels } from './mountedMoves.js';
import { BATTLE_CRY_PACKS, FEMALE_BATTLE_CRY_SEGMENTS, battleCryProfile } from './battleCries.js';
import { elevenVoiceFiles, elevenCallout } from './elevenVoicePacks.js';
import { heroRenderScale } from './heroRenderScale.js';
import { FAMILY_HERO_IDS, FAMILY_RANGED, FAMILY_COMBAT_PROFILES, FAMILY_CALLOUTS, isFamilyHero } from '../data/familyHeroes.js';
import { QUIZ_SCROLL_WAVES, QUIZ_MAX_STEPS, quizTierInfo, addQuizAnswer, quizReward, quizDamage, shiftBattleTimers, quizRewardBanner, quizPreviewHint, quizPowerPercent } from './quizWeapon.js';
import { duelFoe } from './duelBoard.js';
import { familyProjectile, drawFamilyProjectile, drawFamilySpecial, startFamilyTechnique, familyTechniquePulses, familyTechniqueTargets, familyPulseDamage, steerFamilyProjectile, drawFamilyTechniqueImpact, drawFamilyBind } from './familyCombat.js';

const CANVAS_UI_FONT = 'PlayNunito, PlayRound, "Pretendard Variable", Pretendard, "Noto Sans KR", "Malgun Gothic", sans-serif';
const CANVAS_IMPACT_FONT = CANVAS_UI_FONT;
// 처음 말에 오를 때 한 번만 보여 주는 안내. 같은 페이지에서 다시 싸워도 반복하지 않는다.
let mountedTipShown = false;

const HERO_ART = {
  ...Object.fromEntries(FAMILY_HERO_IDS.map(id => [id, { hero: `art/side-scroller/${id}-painted-sheet-v1.png` }])),
  euljimundeok: { hero: 'art/side-scroller/euljimundeok-painted-sheet-v2.png', heroBow: 'art/side-scroller/euljimundeok-bow-painted-sheet-v1.png' },
  ganggamchan: { hero: 'art/side-scroller/ganggamchan-painted-sheet-v2.png', heroBow: 'art/side-scroller/ganggamchan-bow-painted-sheet-v1.png' },
  kwonyul: { hero: 'art/side-scroller/kwonyul-painted-sheet-v2.png', heroBow: 'art/side-scroller/kwonyul-bow-painted-sheet-v1.png' },
  yisunsin: { hero: 'art/side-scroller/yisunsin-painted-sheet-v1.png', heroBow: 'art/side-scroller/yisunsin-bow-painted-sheet-v1.png' },
  erlangshen: { hero: 'art/side-scroller/erlangshen-hero-painted-sheet-v1.png', heroBow: 'art/side-scroller/erlangshen-hero-bow-painted-sheet-v1.png' },
  honghaier: { hero: 'art/side-scroller/honghaier-painted-sheet-v1.png', heroBow: 'art/side-scroller/honghaier-bow-painted-sheet-v1.png' },
  nezha: {
    hero: 'art/side-scroller/nezha-painted-sheet-v1.png',
    heroBow: 'art/side-scroller/nezha-bow-painted-sheet-v1.png',
    mounted: 'art/side-scroller/mounted-nezha-painted-sheet-v1.png',
    mountedBow: 'art/side-scroller/mounted-nezha-bow-painted-sheet-v1.png',
  },
  liubei: {
    hero: 'art/side-scroller/liubei-painted-sheet-v2.png',
    heroBow: 'art/side-scroller/liubei-bow-painted-sheet-v2.png',
    mounted: 'art/side-scroller/mounted-liubei-painted-sheet-v1.png',
    mountedBow: 'art/side-scroller/mounted-liubei-bow-painted-sheet-v3.png',
  },
  guanyu: {
    hero: 'art/side-scroller/guanyu-painted-sheet-v5.png',
    heroBow: 'art/side-scroller/guanyu-bow-painted-sheet-v1.png',
    mounted: 'art/side-scroller/mounted-guanyu-painted-sheet-v2.png',
    mountedBow: 'art/side-scroller/mounted-guanyu-bow-painted-sheet-v1.png',
  },
  zhangfei: {
    hero: 'art/side-scroller/zhangfei-painted-sheet-v2.png',
    heroBow: 'art/side-scroller/zhangfei-bow-painted-sheet-v2.png',
    mounted: 'art/side-scroller/mounted-zhangfei-painted-sheet-v2.png',
    mountedBow: 'art/side-scroller/mounted-zhangfei-bow-painted-sheet-v1.png',
  },
  caocao: { hero: 'art/side-scroller/caocao-painted-sheet-v1.png' },
  zhaoyun: { hero: 'art/side-scroller/zhaoyun-painted-sheet-v2.png' },
  machao: { hero: 'art/side-scroller/machao-painted-sheet-v1.png' },
  huangzhong: {
    hero: 'art/side-scroller/huangzhong-painted-sheet-v1.png',
    heroBow: 'art/side-scroller/huangzhong-bow-painted-sheet-v1.png',
  },
  xiahoudun: { hero: 'art/side-scroller/xiahoudun-painted-sheet-v1.png', heroBow: 'art/side-scroller/xiahoudun-bow-painted-sheet-v1.png' },
  zhangliao: { hero: 'art/side-scroller/zhangliao-painted-sheet-v1.png', heroBow: 'art/side-scroller/zhangliao-bow-painted-sheet-v2.png' },
  xuchu: { hero: 'art/side-scroller/xuchu-painted-sheet-v2.png', heroBow: 'art/side-scroller/xuchu-bow-painted-sheet-v1.png' },
  simayi: { hero: 'art/side-scroller/simayi-painted-sheet-v1.png', heroBow: 'art/side-scroller/simayi-bow-painted-sheet-v1.png' },
  sunquan: { hero: 'art/side-scroller/sunquan-painted-sheet-v1.png', heroBow: 'art/side-scroller/sunquan-bow-painted-sheet-v1.png' },
  taishici: { hero: 'art/side-scroller/taishici-painted-sheet-v1.png', heroBow: 'art/side-scroller/taishici-bow-painted-sheet-v2.png' },
  ganning: { hero: 'art/side-scroller/ganning-painted-sheet-v1.png', heroBow: 'art/side-scroller/ganning-bow-painted-sheet-v1.png' },
  luxun: { hero: 'art/side-scroller/luxun-painted-sheet-v1.png' },
  lvbu: { hero: 'art/side-scroller/lvbu-painted-sheet-v2.png', heroBow: 'art/side-scroller/lvbu-bow-painted-sheet-v2.png' },
  diaochan: { hero: 'art/side-scroller/diaochan-painted-sheet-v1.png' },
  dongzhuo: { hero: 'art/side-scroller/dongzhuo-painted-sheet-v2.png' },
  menghuo: { hero: 'art/side-scroller/menghuo-painted-sheet-v2.png' },
  zhurong: { hero: 'art/side-scroller/zhurong-painted-sheet-v1.png' },
  zhouyu: { hero: 'art/side-scroller/zhouyu-painted-sheet-v2.png', heroBow: 'art/side-scroller/zhouyu-bow-painted-sheet-v1.png' },
  huanggai: { hero: 'art/side-scroller/huanggai-painted-sheet-v2.png', heroBow: 'art/side-scroller/huanggai-bow-painted-sheet-v1.png' },
  zhugeliang: { hero: 'art/side-scroller/zhugeliang-painted-sheet-v1.png' },
  wukong: {
    hero: 'art/side-scroller/wukong-painted-sheet-v1.png',
    heroBow: 'art/side-scroller/wukong-bow-painted-sheet-v2.png',
    mounted: 'art/side-scroller/mounted-wukong-painted-sheet-v1.png',
    mountedBow: 'art/side-scroller/mounted-wukong-bow-painted-sheet-v1.png',
  },
  bajie: {
    hero: 'art/side-scroller/bajie-painted-sheet-v1.png',
    heroBow: 'art/side-scroller/bajie-bow-painted-sheet-v1.png',
    mounted: 'art/side-scroller/mounted-bajie-painted-sheet-v1.png',
    mountedBow: 'art/side-scroller/mounted-bajie-bow-painted-sheet-v1.png',
  },
  wujing: {
    hero: 'art/side-scroller/wujing-painted-sheet-v2.png',
    heroBow: 'art/side-scroller/wujing-bow-painted-sheet-v2.png',
    mounted: 'art/side-scroller/mounted-wujing-painted-sheet-v1.png',
    mountedBow: 'art/side-scroller/mounted-wujing-bow-painted-sheet-v1.png',
  },
  wusong: {
    hero: 'art/side-scroller/wusong-painted-sheet-v1.png',
    heroBow: 'art/side-scroller/wusong-bow-painted-sheet-v1.png',
    mounted: 'art/side-scroller/mounted-wusong-painted-sheet-v2.png',
    mountedBow: 'art/side-scroller/mounted-wusong-bow-painted-sheet-v2.png',
  },
  linchong: {
    hero: 'art/side-scroller/linchong-painted-sheet-v2.png',
    heroBow: 'art/side-scroller/linchong-bow-painted-sheet-v1.png',
    mounted: 'art/side-scroller/mounted-linchong-painted-sheet-v2.png',
    mountedBow: 'art/side-scroller/mounted-linchong-bow-painted-sheet-v1.png',
  },
  lizhishen: {
    hero: 'art/side-scroller/lizhishen-painted-sheet-v2.png',
    heroBow: 'art/side-scroller/lizhishen-bow-painted-sheet-v2.png',
    mounted: 'art/side-scroller/mounted-lizhishen-painted-sheet-v2.png',
    mountedBow: 'art/side-scroller/mounted-lizhishen-bow-painted-sheet-v2.png',
  },
  sunshangxiang: { hero: 'art/side-scroller/sunshangxiang-painted-sheet-v1.png' },
  tieshangongzhu: { hero: 'art/side-scroller/tieshangongzhu-painted-sheet-v3.png' },
  husanniang: { hero: 'art/side-scroller/husanniang-painted-sheet-v2.png' },
};

for (const [id, profile] of Object.entries(MOUNT_PROFILES)) {
  HERO_ART[id].rider = profile.rider;
  if (profile.bow) HERO_ART[id].heroBow = profile.bow;
}

const ART = {
  enemy: 'art/side-scroller/enemy-painted-sheet-v4.png',
  boss: 'art/side-scroller/hulao-boss-painted-sheet-v2.png',
  background: 'art/side-scroller/hulao-arcade-bg-v4.png',
  horse: 'art/side-scroller/red-hare-painted-sheet-v3.png',
  jindouyun: 'art/side-scroller/jindouyun-painted-sheet-v1.png',
  itemPickups: 'art/side-scroller/item-pickups-painted-atlas-v1.png',
  rewardChest: 'art/side-scroller/reward-chest-painted-v1.png',
};

const MOUNT_ART = {
  liubei: 'art/side-scroller/mount-liubei-painted-sheet-v2.png',
  guanyu: 'art/side-scroller/mount-guanyu-painted-sheet-v1.png',
  zhangfei: 'art/side-scroller/mount-zhangfei-painted-sheet-v1.png',
  wukong: 'art/side-scroller/jindouyun-painted-sheet-v1.png',
  nezha: 'art/side-scroller/mount-fenghuolun-painted-sheet-v1.png',
  bajie: 'art/side-scroller/mount-bajie-painted-sheet-v1.png',
  wujing: 'art/side-scroller/mount-wujing-painted-sheet-v1.png',
  wusong: 'art/side-scroller/mount-wusong-painted-sheet-v1.png',
  linchong: 'art/side-scroller/mount-linchong-painted-sheet-v1.png',
  lizhishen: 'art/side-scroller/mount-lizhishen-painted-sheet-v1.png',
  // 적토마는 원래 여포의 말이고, 연의에서 조조를 거쳐 관우에게 간다. 같은 말이라 같은 그림이다.
  lvbu: 'art/side-scroller/red-hare-painted-sheet-v3.png',
};

for (const [id, profile] of Object.entries(MOUNT_PROFILES)) MOUNT_ART[id] = profile.horse;

const BOSS_ART = {
  suiVanguard: 'art/side-scroller/boss-sui-vanguard-painted-sheet-v2.png',
  khitanVanguard: 'art/side-scroller/boss-khitan-vanguard-painted-sheet-v1.png',
  haengjuVanguard: 'art/side-scroller/boss-haengju-vanguard-painted-sheet-v2.png',
  myeongnyangVanguard: 'art/side-scroller/boss-myeongnyang-vanguard-painted-sheet-v1.png',
  yinjiao: 'art/side-scroller/boss-yinjiao-painted-sheet-v1.png',
  honghaier: 'art/side-scroller/boss-honghaier-painted-sheet-v1.png',
  dapeng: 'art/side-scroller/boss-dapeng-painted-sheet-v1.png',
  hunshimowang: 'art/side-scroller/boss-hunshimowang-painted-sheet-v1.png',
  aoguang: 'art/side-scroller/boss-aoguang-painted-sheet-v1.png',
  baigujing: 'art/side-scroller/boss-baigujing-painted-sheet-v1.png',
zhangjiao: 'art/side-scroller/boss-zhangjiao-painted-sheet-v2.png',
  huaxiong: 'art/side-scroller/boss-huaxiong-painted-sheet-v2.png',
  chunyuqiong: 'art/side-scroller/boss-chunyuqiong-painted-sheet-v2.png',
  caochun: 'art/side-scroller/boss-caochun-painted-sheet-v2.png',
  caimao: 'art/side-scroller/boss-caimao-painted-sheet-v2.png',
  xiahoudun: 'art/side-scroller/boss-xiahoudun-painted-sheet-v1.png',
  luxun: 'art/side-scroller/boss-luxun-painted-sheet-v2.png',
  dongzhuo: 'art/side-scroller/dongzhuo-painted-sheet-v2.png',
  sunquan: 'art/side-scroller/sunquan-painted-sheet-v1.png',
  menghuo: 'art/side-scroller/menghuo-painted-sheet-v2.png',
  simayi: 'art/side-scroller/boss-simayi-painted-sheet-v1.png',
  wumawang: 'art/side-scroller/boss-wumawang-painted-sheet-v2.png',
  erlangshen: 'art/side-scroller/boss-erlangshen-painted-sheet-v2.png',
  gaoqiu: 'art/side-scroller/boss-gaoqiu-painted-sheet-v1.png',
  luqian: 'art/side-scroller/boss-luqian-painted-sheet-v1.png',
};

const MOUNT_LABELS = {
  liubei: '백룡마',
  guanyu: '적토마',
  zhangfei: '흑철마',
  wukong: '근두운',
  nezha: '풍화륜',
  bajie: '흑철야저',
  wujing: '유사하 수마',
  wusong: '경양강 준마',
  linchong: '설원 은마',
  lizhishen: '금강마',
  lvbu: '적토마',
};

// 화면·이동음·탑승음을 같은 분류에서 읽는다. 사오정의 수마가 말발굽
// 소리를 내거나 저팔계의 야저가 군마처럼 처리되는 폴백을 막는다.
for (const [id, profile] of Object.entries(MOUNT_PROFILES)) MOUNT_LABELS[id] = profile.label;

const MOUNT_KINDS = MOUNT_KIND_BY_HERO;

// 소설별 적장 프로필. 이름만 바뀌고 같은 화웅 스프라이트를 쓰지 않도록
// 색상·무기·실루엣 장식·공격 사거리까지 보스마다 따로 둔다.
const BOSS_PROFILES = {
  suiVanguard: { kind: 'spear', tint: null, glow: '#bd7471', weapon: '수군 장창', attackRange: 235, hitRange: 218, damage: 20, actionDuration: 590, cooldownScale: 1.05, hpScale: .9 },
  khitanVanguard: { kind: 'sword', tint: null, glow: '#c7a06f', weapon: '거란 곡도', attackRange: 225, hitRange: 210, damage: 22, actionDuration: 520, cooldownScale: .95, hpScale: 1.0 },
  haengjuVanguard: { kind: 'spear', tint: null, glow: '#d5855b', weapon: '공성 장창', attackRange: 240, hitRange: 220, damage: 24, actionDuration: 540, cooldownScale: .92, hpScale: 1.06 },
  myeongnyangVanguard: { kind: 'sword', tint: null, glow: '#93bddd', weapon: '수군 도검', attackRange: 225, hitRange: 212, damage: 26, actionDuration: 490, cooldownScale: .85, hpScale: 1.12 },
  huaxiong: { kind: 'halberd', tint: { from: 0, to: 0, width: 54, sat: 1.10, val: 1.04 }, glow: '#ff7048', weapon: '대감도', attackRange: 210, hitRange: 205, damage: 22, hpScale: 1.02 },
  zhangjiao: { kind: 'staff', tint: { from: 0, to: 46, width: 56, sat: 1.12, val: 1.10 }, glow: '#ffd35d', weapon: '구절장', attackRange: 190, hitRange: 190, damage: 20, hpScale: .98 },
  chunyuqiong: { kind: 'axe', tint: { from: 0, to: 205, width: 54, sat: .82, val: 1.00 }, glow: '#b8d4ff', weapon: '대부', attackRange: 220, hitRange: 210, damage: 24, hpScale: 1.08 },
  caochun: { kind: 'spear', tint: { from: 0, to: 226, width: 54, sat: .88, val: .96 }, glow: '#9bbcff', weapon: '호표창', attackRange: 235, hitRange: 225, damage: 23, hpScale: 1.04 },
  caimao: { kind: 'spear', tint: { from: 0, to: 172, width: 54, sat: .84, val: 1.00 }, glow: '#67e5dd', weapon: '수군장창', attackRange: 225, hitRange: 215, damage: 22, hpScale: .96 },
  xiahoudun: { kind: 'halberd', tint: { from: 0, to: 232, width: 54, sat: .90, val: .94 }, glow: '#89aaff', weapon: '언월극', attackRange: 220, hitRange: 210, damage: 24, hpScale: 1.06 },
  luxun: { kind: 'fan', tint: { from: 0, to: 88, width: 54, sat: .86, val: .98 }, glow: '#b7ed8b', weapon: '우선', attackRange: 235, hitRange: 220, damage: 21, hpScale: .94 },
  // 동탁 — 무겁고 느린 대도. 체력이 두꺼워 연환계 결전이 길게 이어진다.
  dongzhuo: { kind: 'axe', tint: null, glow: '#e0a040', weapon: '상국 대도', attackRange: 230, hitRange: 214, damage: 24, actionDuration: 640, cooldownScale: 1.02, hpScale: 1.24 },
  // 손권 — 합비에서 소요진 다리를 넘어 달아난 군주. 지휘검이라 빠르지만 얇다.
  sunquan: { kind: 'sword', tint: null, glow: '#f2a85c', weapon: '강동 패검', attackRange: 215, hitRange: 204, damage: 22, actionDuration: 470, cooldownScale: .86, hpScale: .96 },
  // 방덕 — 관을 메고 나와 끝까지 항복하지 않은 장수. 그림은 기본 적장 시트에 색만 입힌다.
  pangde: { kind: 'axe', tint: { from: 0, to: 236, width: 56, sat: .78, val: .90 }, glow: '#9fb6e8', weapon: '대도', attackRange: 230, hitRange: 216, damage: 25, actionDuration: 560, cooldownScale: .96, hpScale: 1.10 },
  // 맹획 — 칠종칠금. 한 번씩은 짧게 쓰러지지만 일곱 번 일어난다(bossCaptures).
  menghuo: { kind: 'axe', tint: null, glow: '#e8b04a', weapon: '남만 철퇴', attackRange: 225, hitRange: 212, damage: 23, actionDuration: 600, cooldownScale: 1.0, hpScale: 1.0 },
  simayi: { kind: 'sword', tint: { from: 0, to: 232, width: 54, sat: .90, val: .92 }, glow: '#a6b8ff', weapon: '지휘검', attackRange: 205, hitRange: 198, damage: 22, hpScale: 1.00 },
  // 조인 — 「굳게 지키고 나가 싸우지 마라」. 수비형이라 체력이 두껍고 공격이 느리다.
  caoren: { kind: 'spear', tint: { from: 0, to: 218, width: 54, sat: .86, val: .94 }, glow: '#9fb6e8', weapon: '수성장창', attackRange: 240, hitRange: 228, damage: 23, actionDuration: 600, cooldownScale: 1.12, hpScale: 1.22 },
  // 하후연 — 「사흘에 오백 리」. 반대로 빠르고 얇다.
  xiahouyuan: { kind: 'sword', tint: { from: 0, to: 250, width: 56, sat: .92, val: .95 }, glow: '#c2b0ff', weapon: '정서장검', attackRange: 215, hitRange: 206, damage: 25, actionDuration: 400, cooldownScale: .70, hpScale: .90 },
  // 서유기
  wumawang: { kind: 'bull', tint: { from: 0, to: 340, width: 68, sat: 1.18, val: .88 }, glow: '#ff7a38', weapon: '혼철곤', attackRange: 285, hitRange: 255, damage: 28, actionDuration: 590, cooldownScale: .82, hpScale: 1.18 },
  erlangshen: { kind: 'celestial', tint: { from: 0, to: 212, width: 64, sat: .72, val: 1.08 }, glow: '#a8d7ff', weapon: '삼첨양인도', attackRange: 300, hitRange: 245, damage: 26, actionDuration: 720, cooldownScale: .90, hpScale: .94 },
  // 서유기 확장 — 난이도는 화과산(damage 18)에서 사타령(30)까지 오른다.
  hunshimowang: { kind: 'axe', tint: { from: 0, to: 20, width: 60, sat: 1.00, val: .86 }, glow: '#c8763a', weapon: '대감도', attackRange: 235, hitRange: 220, damage: 18, actionDuration: 620, cooldownScale: 1.10, hpScale: .82 },
  aoguang: { kind: 'staff', tint: { from: 0, to: 186, width: 62, sat: .90, val: 1.04 }, glow: '#5fd8e8', weapon: '용왕 절편', attackRange: 250, hitRange: 232, damage: 21, actionDuration: 560, cooldownScale: 1.00, hpScale: .95 },
  baigujing: { kind: 'betrayer', tint: { from: 0, to: 278, width: 58, sat: .48, val: 1.14 }, glow: '#e6e0f4', weapon: '백골 쌍검', attackRange: 225, hitRange: 212, damage: 23, actionDuration: 400, cooldownScale: .68, hpScale: .86 },
  yinjiao: { kind: 'marshal', tint: { from: 0, to: 266, width: 60, sat: .80, val: 1.00 }, glow: '#c3b2ff', weapon: '칠성검', attackRange: 245, hitRange: 228, damage: 25, actionDuration: 540, cooldownScale: .92, hpScale: 1.06 },
  // 보스 홍해아와 플레이 장수 홍해아는 표가 달라 충돌하지 않는다. 시트 파일은 반드시 다르다.
  honghaier: { kind: 'spear', tint: { from: 0, to: 8, width: 64, sat: 1.20, val: 1.06 }, glow: '#ff6a2c', weapon: '화첨창', attackRange: 260, hitRange: 236, damage: 26, actionDuration: 460, cooldownScale: .74, hpScale: .94 },
  dapeng: { kind: 'celestial', tint: { from: 0, to: 44, width: 66, sat: 1.05, val: 1.10 }, glow: '#f5c542', weapon: '금시조 날개', attackRange: 310, hitRange: 262, damage: 30, actionDuration: 640, cooldownScale: .80, hpScale: 1.32 },
  // 수호지
  gaoqiu: { kind: 'marshal', tint: { from: 0, to: 98, width: 64, sat: .82, val: .92 }, glow: '#e6bc62', weapon: '군령창', attackRange: 250, hitRange: 230, damage: 25, actionDuration: 560, cooldownScale: .88, hpScale: 1.04 },
  luqian: { kind: 'betrayer', tint: { from: 0, to: 225, width: 62, sat: .92, val: .86 }, glow: '#b6c8ff', weapon: '쌍단도', attackRange: 230, hitRange: 220, damage: 24, actionDuration: 430, cooldownScale: .72, hpScale: .88 },
  default: { kind: 'halberd', tint: null, glow: '#ff7048', weapon: '장병기', attackRange: 205, hitRange: 195, damage: 22, hpScale: 1.00 },
};

const ENEMY_ROSTERS = {
  salsu: { faction: '수나라 군', baseHue: 0, names: { soldier: '수나라 보병', archer: '수나라 궁수', heavy: '수나라 중갑병', captain: '수나라 선봉' }, hues: { soldier: 0, archer: 15, heavy: 345, captain: 28 }, weapons: { soldier: 'spear', archer: 'bow', heavy: 'axe', captain: 'halberd' }, accent: '#cf8172' },
  gwiju: { faction: '거란군', baseHue: 42, names: { soldier: '거란 보병', archer: '거란 궁수', heavy: '거란 중갑병', captain: '거란 선봉' }, hues: { soldier: 42, archer: 28, heavy: 50, captain: 16 }, weapons: { soldier: 'blade', archer: 'bow', heavy: 'axe', captain: 'halberd' }, accent: '#c8a46d' },
  haengju: { faction: '왜군 공격대', baseHue: 20, names: { soldier: '공성 보병', archer: '공성 궁수', heavy: '공성 중갑병', captain: '공격대 선봉' }, hues: { soldier: 20, archer: 8, heavy: 32, captain: 350 }, weapons: { soldier: 'spear', archer: 'bow', heavy: 'club', captain: 'halberd' }, accent: '#d8926a' },
  myeongnyang: { faction: '왜군 수군', baseHue: 202, names: { soldier: '갑판 보병', archer: '수군 궁수', heavy: '갑판 중갑병', captain: '수군 선봉' }, hues: { soldier: 202, archer: 188, heavy: 220, captain: 236 }, weapons: { soldier: 'blade', archer: 'bow', heavy: 'spear', captain: 'halberd' }, accent: '#8bbbd3' },
  default: { faction: '적군', baseHue: 0, names: { soldier: '적 병졸', archer: '적 궁수', heavy: '적 중장', captain: '적 부장' }, hues: { soldier: 0, archer: 12, heavy: 28, captain: 345 }, weapons: { soldier: 'blade', archer: 'bow', heavy: 'axe', captain: 'halberd' }, accent: '#d56a45' },
  yellow: { faction: '황건적', baseHue: 46, names: { soldier: '황건 병졸', archer: '황건 궁수', heavy: '황건 장사', captain: '장각 호위대' }, hues: { soldier: 46, archer: 34, heavy: 20, captain: 8 }, weapons: { soldier: 'staff', archer: 'bow', heavy: 'club', captain: 'halberd' }, accent: '#e8bc4c' },
  hulao: { faction: '동탁군', baseHue: 0, names: { soldier: '서량 보병', archer: '서량 궁수', heavy: '서량 중갑', captain: '화웅 선봉대' }, hues: { soldier: 0, archer: 352, heavy: 338, captain: 18 }, weapons: { soldier: 'blade', archer: 'bow', heavy: 'axe', captain: 'halberd' }, accent: '#cf4d3d' },
  lianhuan: { faction: '동탁군', baseHue: 0, names: { soldier: '장안 수비병', archer: '궁궐 궁수', heavy: '서량 중갑', captain: '동탁 친위대' }, hues: { soldier: 352, archer: 340, heavy: 330, captain: 12 }, weapons: { soldier: 'blade', archer: 'bow', heavy: 'axe', captain: 'halberd' }, accent: '#d1607a' },
  hefei: { faction: '손권군', baseHue: 96, names: { soldier: '오군 보병', archer: '오군 궁수', heavy: '강동 중갑', captain: '손권 친위대' }, hues: { soldier: 96, archer: 82, heavy: 112, captain: 30 }, weapons: { soldier: 'spear', archer: 'bow', heavy: 'club', captain: 'halberd' }, accent: '#e8a85c' },
  fancheng: { faction: '우금 칠군', baseHue: 226, names: { soldier: '번성 구원병', archer: '제방 궁수', heavy: '칠군 중갑', captain: '방덕 친위' }, hues: { soldier: 214, archer: 200, heavy: 236, captain: 252 }, weapons: { soldier: 'spear', archer: 'bow', heavy: 'axe', captain: 'halberd' }, accent: '#7fa8c8' },
  // 코끼리 부대는 색만 바꾼 병사가 아니라 전용 그림이다(sheets). 그림이 없으면 중갑병으로 돌아간다.
  nanman: { faction: '남만군', baseHue: 0, names: { soldier: '남만 전사', archer: '독화살 사냥꾼', heavy: '코끼리 부대', captain: '등갑병 대장' }, hues: { soldier: 22, archer: 34, heavy: 0, captain: 14 }, weapons: { soldier: 'spear', archer: 'bow', heavy: 'spear', captain: 'axe' }, accent: '#e0a050', sheets: { heavy: 'art/side-scroller/enemy-nanman-elephant-painted-sheet-v1.png' } },
  wuzhangyuan: { faction: '위군', baseHue: 226, names: { soldier: '위수 수비병', archer: '위군 궁수', heavy: '철갑 위군', captain: '사마의 친위' }, hues: { soldier: 230, archer: 216, heavy: 248, captain: 270 }, weapons: { soldier: 'blade', archer: 'bow', heavy: 'axe', captain: 'halberd' }, accent: '#8f9bd8' },
  guandu: { faction: '원소군', baseHue: 205, names: { soldier: '원소군 보병', archer: '발해 궁수', heavy: '오소 중장', captain: '순우경 친위' }, hues: { soldier: 205, archer: 190, heavy: 224, captain: 250 }, weapons: { soldier: 'blade', archer: 'bow', heavy: 'club', captain: 'halberd' }, accent: '#9db7dc' },
  qianli: { faction: '위군 추격대', baseHue: 226, names: { soldier: '위군 추격병', archer: '하후돈 궁수', heavy: '철갑 추격대', captain: '하후돈 친위' }, hues: { soldier: 226, archer: 212, heavy: 244, captain: 265 }, weapons: { soldier: 'blade', archer: 'bow', heavy: 'axe', captain: 'halberd' }, accent: '#7d9ce0' },
  changban: { faction: '호표기', baseHue: 226, names: { soldier: '호표기 기병', archer: '위군 궁노', heavy: '호표기 중기병', captain: '조순 친위' }, hues: { soldier: 226, archer: 242, heavy: 260, captain: 278 }, weapons: { soldier: 'spear', archer: 'bow', heavy: 'spear', captain: 'halberd' }, accent: '#6d8dc6' },
  redcliff: { faction: '조조 수군', baseHue: 172, names: { soldier: '강동 수군', archer: '연노 수군', heavy: '화전 중장', captain: '채모 수군대장' }, hues: { soldier: 172, archer: 158, heavy: 186, captain: 202 }, weapons: { soldier: 'blade', archer: 'bow', heavy: 'club', captain: 'halberd' }, accent: '#5ed4c7' },
  yiling: { faction: '오군', baseHue: 96, names: { soldier: '오군 보병', archer: '오군 궁수', heavy: '화공 중장', captain: '육손 친위' }, hues: { soldier: 96, archer: 82, heavy: 116, captain: 132 }, weapons: { soldier: 'spear', archer: 'bow', heavy: 'club', captain: 'halberd' }, accent: '#8fbe61' },
  chushi: { faction: '위군', baseHue: 226, names: { soldier: '위군 보병', archer: '위군 궁수', heavy: '철갑 위군', captain: '사마의 친위' }, hues: { soldier: 226, archer: 212, heavy: 244, captain: 264 }, weapons: { soldier: 'blade', archer: 'bow', heavy: 'axe', captain: 'halberd' }, accent: '#8196d5' },
  dongguan: { faction: '조조군 도하부대', baseHue: 218, names: { soldier: '도하 보병', archer: '위수 궁수', heavy: '부교 공병', captain: '조인 수비대' }, hues: { soldier: 218, archer: 204, heavy: 236, captain: 256 }, weapons: { soldier: 'spear', archer: 'bow', heavy: 'axe', captain: 'halberd' }, accent: '#89a6dd' },
  dingjunshan: { faction: '한중 수비군', baseHue: 250, names: { soldier: '한중 보병', archer: '산등성 궁수', heavy: '녹각 방패병', captain: '하후연 친위' }, hues: { soldier: 250, archer: 236, heavy: 264, captain: 280 }, weapons: { soldier: 'blade', archer: 'bow', heavy: 'club', captain: 'halberd' }, accent: '#a99adf' },
  flamemountain: { faction: '우마왕군', baseHue: 46, names: { soldier: '화염산 요괴', archer: '화염 궁귀', heavy: '철우 전위', captain: '우마왕 철위' }, hues: { soldier: 12, archer: 28, heavy: 0, captain: 345 }, weapons: { soldier: 'club', archer: 'bow', heavy: 'axe', captain: 'halberd' }, accent: '#ff8842' },
  heavenpalace: { faction: '천궁', baseHue: 205, names: { soldier: '천병', archer: '천궁 궁수', heavy: '천장 거인', captain: '이랑진군 친위' }, hues: { soldier: 226, archer: 248, heavy: 210, captain: 278 }, weapons: { soldier: 'spear', archer: 'bow', heavy: 'club', captain: 'halberd' }, accent: '#9fc5ff' },
  huaguoshan: { faction: '혼세마왕군', baseHue: 46, names: { soldier: '마왕 졸개', archer: '돌팔매 요괴', heavy: '곰바위 요괴', captain: '혼세 전위' }, hues: { soldier: 40, archer: 28, heavy: 18, captain: 8 }, weapons: { soldier: 'club', archer: 'bow', heavy: 'club', captain: 'axe' }, accent: '#c8763a' },
  donghai: { faction: '동해 수궁군', baseHue: 172, names: { soldier: '새우 병사', archer: '조개 궁수', heavy: '게 장수', captain: '수궁 순찰대' }, hues: { soldier: 186, archer: 200, heavy: 168, captain: 210 }, weapons: { soldier: 'spear', archer: 'bow', heavy: 'club', captain: 'halberd' }, accent: '#5fd8e8' },
  // 백골 진영의 창백한 흰빛은 색상 회전만으로는 안 나온다. 채도를 따로 낮춘다.
  baihuling: { faction: '백골 요괴', baseHue: 205, names: { soldier: '백호령 졸개', archer: '회분 궁귀', heavy: '무덤지기', captain: '백골 시녀' }, hues: { soldier: { to: 272, sat: .34, val: 1.16 }, archer: { to: 258, sat: .30, val: 1.18 }, heavy: { to: 290, sat: .38, val: 1.02 }, captain: { to: 246, sat: .42, val: 1.12 } }, weapons: { soldier: 'blade', archer: 'bow', heavy: 'club', captain: 'blade' }, accent: '#e6e0f4' },
  lianhuadong: { faction: '연화동 요괴', baseHue: 226, names: { soldier: '연화동 졸개', archer: '호리병 궁수', heavy: '금로 역사', captain: '금각 친위' }, hues: { soldier: 266, archer: 250, heavy: 284, captain: 300 }, weapons: { soldier: 'spear', archer: 'bow', heavy: 'axe', captain: 'halberd' }, accent: '#c3b2ff' },
  huoyundong: { faction: '화운동 화귀', baseHue: 0, names: { soldier: '화운동 불귀', archer: '화전 궁귀', heavy: '화차 역사', captain: '성영 친위' }, hues: { soldier: 8, archer: 22, heavy: 0, captain: 34 }, weapons: { soldier: 'spear', archer: 'bow', heavy: 'club', captain: 'halberd' }, accent: '#ff6a2c' },
  shituoling: { faction: '사타령 마군', baseHue: 96, names: { soldier: '사타령 마졸', archer: '금시조 궁귀', heavy: '코끼리 역사', captain: '사자마왕 친위' }, hues: { soldier: 44, archer: 30, heavy: 56, captain: 20 }, weapons: { soldier: 'halberd', archer: 'bow', heavy: 'axe', captain: 'halberd' }, accent: '#f5c542' },
  liangshan: { faction: '관군', baseHue: 96, names: { soldier: '포위 관군', archer: '관군 궁수', heavy: '도통제 중군', captain: '관군 친위' }, hues: { soldier: 0, archer: 14, heavy: 28, captain: 345 }, weapons: { soldier: 'spear', archer: 'bow', heavy: 'axe', captain: 'halberd' }, accent: '#d78557' },
  snowshrine: { faction: '추격 관군', baseHue: 226, names: { soldier: '추격 관군', archer: '산신묘 자객', heavy: '무장 추격대', captain: '육겸 친위' }, hues: { soldier: 0, archer: 18, heavy: 34, captain: 350 }, weapons: { soldier: 'blade', archer: 'bow', heavy: 'axe', captain: 'halberd' }, accent: '#c7d4e6' },
};

const COMBAT_PROFILES = {
  ...FAMILY_COMBAT_PROFILES,
  euljimundeok: { attackTheme: 'water', specialTheme: 'storm', whirlwindTheme: 'water', musouTheme: 'water', arrowColor: '#a1dbea', hitColor: '#78cde1', impactStyle: 'ribbon', audioStyle: 'dual', kinds: { 1: 'sweep', 2: 'reverse', 3: 'wide', special: 'spin' } },
  ganggamchan: { attackTheme: 'solar', specialTheme: 'earth', whirlwindTheme: 'solar', musouTheme: 'solar', arrowColor: '#efd8a6', hitColor: '#e0c081', impactStyle: 'crescent', audioStyle: 'dual', kinds: { 1: 'sweep', 2: 'overhead', 3: 'wide', special: 'overhead' } },
  kwonyul: { attackTheme: 'earth', specialTheme: 'flame', whirlwindTheme: 'earth', musouTheme: 'flame', arrowColor: '#e4b090', hitColor: '#d98b67', impactStyle: 'burst', audioStyle: 'dual', kinds: { 1: 'sweep', 2: 'thrust', 3: 'wide', special: 'wide' } },
  yisunsin: { attackTheme: 'water', specialTheme: 'water', whirlwindTheme: 'storm', musouTheme: 'storm', arrowColor: '#a4d7f1', hitColor: '#80c5e9', impactStyle: 'ribbon', audioStyle: 'dual', kinds: { 1: 'sweep', 2: 'reverse', 3: 'wide', special: 'spin' } },
  liubei: { attackTheme: 'water', specialTheme: 'jade', whirlwindTheme: 'storm', musouTheme: 'solar', arrowColor: '#8ec8ff', hitColor: '#8ec8ff', impactStyle: 'ribbon', audioStyle: 'dual', kinds: { 1: 'sweep', 2: 'reverse', 3: 'wide', special: 'wide', mountedThrust: 'reverse' } },
  guanyu: { attackTheme: 'jade', specialTheme: 'water', whirlwindTheme: 'storm', musouTheme: 'water', arrowColor: '#78e8d0', hitColor: '#62e8c1', impactStyle: 'crescent', audioStyle: 'guandao', kinds: { 1: 'sweep', 2: 'overhead', 3: 'wide', heavy: 'overhead', mountedThrust: 'overhead' } },
  zhangfei: { attackTheme: 'flame', specialTheme: 'inferno', whirlwindTheme: 'flame', musouTheme: 'solar', arrowColor: '#ff9a4e', hitColor: '#ff7548', impactStyle: 'burst', audioStyle: 'spear', kinds: { 1: 'thrust', 2: 'thrust', 3: 'wide', heavy: 'thrust', mountedThrust: 'thrust' } },
  caocao: { attackTheme: 'thunder', specialTheme: 'storm', whirlwindTheme: 'thunder', musouTheme: 'inferno', arrowColor: '#b58cff', hitColor: '#a578ff', impactStyle: 'crescent', audioStyle: 'dual', kinds: { 1: 'sweep', 2: 'reverse', 3: 'wide', special: 'wide', mountedThrust: 'thrust' } },
  zhaoyun: { attackTheme: 'water', specialTheme: 'lightning', whirlwindTheme: 'storm', musouTheme: 'lightning', arrowColor: '#c9f4ff', hitColor: '#83e8ff', impactStyle: 'crescent', audioStyle: 'spear', kinds: { 1: 'thrust', 2: 'thrust', 3: 'wide', special: 'thrust', mountedThrust: 'thrust' } },
  // 마초 — 서량 기병. 같은 창이라도 조운이 '한 점을 꿰뚫는' 창이면 마초는
  // '달리면서 훑는' 창이다. 그래서 2타를 옆으로 후리고 돌진을 주무기로 준다.
  machao: { attackTheme: 'storm', specialTheme: 'lightning', whirlwindTheme: 'storm', musouTheme: 'lightning', arrowColor: '#d8e6ff', hitColor: '#b9d4ff', impactStyle: 'crescent', audioStyle: 'spear', kinds: { 1: 'thrust', 2: 'sweep', 3: 'wide', heavy: 'thrust', special: 'thrust', whirlwind: 'spin', mountedThrust: 'thrust' } },
  // 황충 — 노장의 대도. 느리고 무겁게 내리찍고, 활은 이 게임에서 가장 강하다.
  huangzhong: { attackTheme: 'earth', specialTheme: 'solar', whirlwindTheme: 'earth', musouTheme: 'solar', arrowColor: '#ffd989', hitColor: '#f0b755', impactStyle: 'burst', audioStyle: 'guandao', kinds: { 1: 'overhead', 2: 'sweep', 3: 'wide', heavy: 'overhead', special: 'overhead', mountedThrust: 'sweep' } },
  xiahoudun: { attackTheme: 'thunder', specialTheme: 'thunder', whirlwindTheme: 'storm', musouTheme: 'inferno', arrowColor: '#a9c8ff', hitColor: '#8aaaff', impactStyle: 'crescent', audioStyle: 'guandao', kinds: { 1: 'sweep', 2: 'reverse', 3: 'wide', heavy: 'overhead', special: 'wide' } },
  zhangliao: { attackTheme: 'storm', specialTheme: 'lightning', whirlwindTheme: 'storm', musouTheme: 'thunder', arrowColor: '#c8e8ee', hitColor: '#79d4db', impactStyle: 'crescent', audioStyle: 'guandao', kinds: { 1: 'thrust', 2: 'reverse', 3: 'wide', heavy: 'thrust', special: 'thrust' } },
  xuchu: { attackTheme: 'earth', specialTheme: 'solar', whirlwindTheme: 'earth', musouTheme: 'inferno', arrowColor: '#d6b47a', hitColor: '#d29955', impactStyle: 'burst', audioStyle: 'monkstaff', kinds: { 1: 'overhead', 2: 'overhead', 3: 'wide', heavy: 'overhead', special: 'overhead' } },
  simayi: { attackTheme: 'thunder', specialTheme: 'storm', whirlwindTheme: 'cloud', musouTheme: 'thunder', arrowColor: '#d5defd', hitColor: '#a9b9ff', impactStyle: 'ribbon', audioStyle: 'dual', kinds: { 1: 'sweep', 2: 'reverse', 3: 'thrust', heavy: 'thrust', special: 'spin' } },
  sunquan: { attackTheme: 'solar', specialTheme: 'solar', whirlwindTheme: 'storm', musouTheme: 'inferno', arrowColor: '#ffd18b', hitColor: '#f2a85c', impactStyle: 'ribbon', audioStyle: 'dual', kinds: { 1: 'sweep', 2: 'reverse', 3: 'wide', heavy: 'thrust', special: 'wide' } },
  taishici: { attackTheme: 'lightning', specialTheme: 'lightning', whirlwindTheme: 'storm', musouTheme: 'solar', arrowColor: '#ffd1a4', hitColor: '#ff9474', impactStyle: 'crescent', audioStyle: 'spear', kinds: { 1: 'thrust', 2: 'thrust', 3: 'wide', heavy: 'thrust', special: 'thrust' } },
  ganning: { attackTheme: 'water', specialTheme: 'water', whirlwindTheme: 'storm', musouTheme: 'solar', arrowColor: '#9ee6eb', hitColor: '#56c9d1', impactStyle: 'ribbon', audioStyle: 'dual', kinds: { 1: 'reverse', 2: 'sweep', 3: 'wide', heavy: 'reverse', special: 'spin' } },
  luxun: { attackTheme: 'flame', specialTheme: 'inferno', whirlwindTheme: 'storm', musouTheme: 'inferno', arrowColor: '#d7efaf', hitColor: '#a8d978', impactStyle: 'cloud', audioStyle: 'fan', kinds: { 1: 'sweep', 2: 'wide', 3: 'spin', heavy: 'wide', special: 'spin' } },
  // 여포 — 방천화극의 넓은 호와 무거운 찌르기. 활도 명궁(원문사극).
  lvbu: { attackTheme: 'inferno', specialTheme: 'inferno', whirlwindTheme: 'storm', musouTheme: 'inferno', arrowColor: '#ffb38a', hitColor: '#ff6a4a', impactStyle: 'crescent', audioStyle: 'guandao', kinds: { 1: 'sweep', 2: 'thrust', 3: 'wide', heavy: 'thrust', special: 'wide' } },
  // 초선 — 부채 춤. 꽃잎 바람이 넓게 돌고 빠르다.
  diaochan: { attackTheme: 'storm', specialTheme: 'storm', whirlwindTheme: 'cloud', musouTheme: 'storm', arrowColor: '#ffd0e2', hitColor: '#ff9fc6', impactStyle: 'cloud', audioStyle: 'fan', kinds: { 1: 'sweep', 2: 'reverse', 3: 'spin', heavy: 'wide', special: 'spin' } },
  // 동탁 — 대도로 내려찍는 느린 중갑.
  dongzhuo: { attackTheme: 'earth', specialTheme: 'earth', whirlwindTheme: 'earth', musouTheme: 'inferno', arrowColor: '#e8c27a', hitColor: '#e0a040', impactStyle: 'burst', audioStyle: 'monkstaff', kinds: { 1: 'overhead', 2: 'sweep', 3: 'wide', heavy: 'overhead', special: 'overhead' } },
  // 맹획 — 남만 철퇴로 내려찍고 휩쓴다.
  menghuo: { attackTheme: 'earth', specialTheme: 'earth', whirlwindTheme: 'storm', musouTheme: 'earth', arrowColor: '#f0c070', hitColor: '#e8b04a', impactStyle: 'burst', audioStyle: 'monkstaff', kinds: { 1: 'overhead', 2: 'sweep', 3: 'wide', heavy: 'overhead', special: 'wide' } },
  // 축융부인 — 불꽃 장표로 찌르고 비도를 던진다.
  zhurong: { attackTheme: 'inferno', specialTheme: 'inferno', whirlwindTheme: 'inferno', musouTheme: 'inferno', arrowColor: '#ffb062', hitColor: '#ff7a3a', impactStyle: 'crescent', audioStyle: 'guandao', kinds: { 1: 'thrust', 2: 'sweep', 3: 'thrust', heavy: 'thrust', special: 'spin' } },
  zhouyu: { attackTheme: 'flame', specialTheme: 'inferno', whirlwindTheme: 'storm', musouTheme: 'solar', arrowColor: '#ff9d72', hitColor: '#ff7456', impactStyle: 'ribbon', audioStyle: 'dual', kinds: { 1: 'sweep', 2: 'reverse', 3: 'spin', special: 'wide', mountedThrust: 'reverse' } },
  huanggai: { attackTheme: 'earth', specialTheme: 'flame', whirlwindTheme: 'earth', musouTheme: 'inferno', arrowColor: '#ffc271', hitColor: '#ef9d46', impactStyle: 'burst', audioStyle: 'monkstaff', kinds: { 1: 'overhead', 2: 'wide', 3: 'spin', special: 'overhead', mountedThrust: 'wide' } },
  zhugeliang: { attackTheme: 'storm', specialTheme: 'lightning', whirlwindTheme: 'cloud', musouTheme: 'thunder', arrowColor: '#e2eeff', hitColor: '#9edfff', impactStyle: 'cloud', audioStyle: 'fan', kinds: { 1: 'sweep', 2: 'wide', 3: 'spin', special: 'wide', mountedThrust: 'reverse' } },
  wukong: { attackTheme: 'solar', specialTheme: 'cloud', whirlwindTheme: 'solar', musouTheme: 'solar', arrowColor: '#ffd35e', hitColor: '#ffd35e', impactStyle: 'cloud', audioStyle: 'staff', kinds: { 1: 'sweep', 2: 'spin', 3: 'wide', special: 'spin', whirlwind: 'spin', mountedThrust: 'thrust' } },
  bajie: { attackTheme: 'earth', specialTheme: 'inferno', whirlwindTheme: 'earth', musouTheme: 'flame', arrowColor: '#e0a1ff', hitColor: '#d08aff', impactStyle: 'boar', audioStyle: 'rake', kinds: { 1: 'rake', 2: 'overhead', 3: 'wide', heavy: 'overhead', special: 'rake', mountedThrust: 'rake' } },
  wujing: { attackTheme: 'water', specialTheme: 'storm', whirlwindTheme: 'water', musouTheme: 'storm', arrowColor: '#83dfff', hitColor: '#5ac8f0', impactStyle: 'ribbon', audioStyle: 'crescent', kinds: { 1: 'sweep', 2: 'thrust', 3: 'spin', special: 'thrust', mountedThrust: 'wide' } },
  wusong: { attackTheme: 'flame', specialTheme: 'inferno', whirlwindTheme: 'solar', musouTheme: 'flame', arrowColor: '#ffb45c', hitColor: '#ff8d49', impactStyle: 'burst', audioStyle: 'dual', kinds: { 1: 'reverse', 2: 'sweep', 3: 'wide', special: 'reverse', mountedThrust: 'reverse' } },
  linchong: { attackTheme: 'storm', specialTheme: 'water', whirlwindTheme: 'storm', musouTheme: 'storm', arrowColor: '#9fe7ff', hitColor: '#7ae0ef', impactStyle: 'crescent', audioStyle: 'spear', kinds: { 1: 'thrust', 2: 'wide', 3: 'thrust', special: 'thrust', mountedThrust: 'thrust' } },
  lizhishen: { attackTheme: 'thunder', specialTheme: 'solar', whirlwindTheme: 'thunder', musouTheme: 'inferno', arrowColor: '#ffcf6a', hitColor: '#ffc05c', impactStyle: 'burst', audioStyle: 'monkstaff', kinds: { 1: 'overhead', 2: 'wide', 3: 'spin', heavy: 'overhead', mountedThrust: 'spin' } },
  sunshangxiang: { attackTheme: 'flame', specialTheme: 'solar', whirlwindTheme: 'storm', musouTheme: 'solar', arrowColor: '#ffc76d', hitColor: '#ffb65f', impactStyle: 'crescent', audioStyle: 'dual', kinds: { 1: 'sweep', 2: 'reverse', 3: 'wide', special: 'spin', whirlwind: 'spin' } },
  nezha: { attackTheme: 'flame', specialTheme: 'solar', whirlwindTheme: 'storm', musouTheme: 'inferno', arrowColor: '#ffb877', hitColor: '#ff9a5c', impactStyle: 'burst', audioStyle: 'spear', kinds: { 1: 'thrust', 2: 'spin', 3: 'wide', special: 'spin', whirlwind: 'spin', mountedThrust: 'thrust' } },
  erlangshen: { attackTheme: 'cloud', specialTheme: 'lightning', whirlwindTheme: 'storm', musouTheme: 'thunder', arrowColor: '#cfe3ff', hitColor: '#a8d7ff', impactStyle: 'crescent', audioStyle: 'spear', kinds: { 1: 'sweep', 2: 'overhead', 3: 'wide', heavy: 'overhead', special: 'wide', mountedThrust: 'thrust' } },
  honghaier: { attackTheme: 'inferno', specialTheme: 'flame', whirlwindTheme: 'inferno', musouTheme: 'solar', arrowColor: '#ff8a4a', hitColor: '#ff6a2c', impactStyle: 'burst', audioStyle: 'spear', kinds: { 1: 'thrust', 2: 'sweep', 3: 'overhead', special: 'overhead', whirlwind: 'spin' } },
  tieshangongzhu: { attackTheme: 'storm', specialTheme: 'inferno', whirlwindTheme: 'flame', musouTheme: 'inferno', arrowColor: '#ffb062', hitColor: '#ff8a55', impactStyle: 'cloud', audioStyle: 'fan', kinds: { 1: 'sweep', 2: 'wide', 3: 'spin', special: 'wide', whirlwind: 'spin' } },
  husanniang: { attackTheme: 'water', specialTheme: 'jade', whirlwindTheme: 'storm', musouTheme: 'solar', arrowColor: '#ff667f', hitColor: '#ff8da5', impactStyle: 'ribbon', audioStyle: 'dual', kinds: { 1: 'reverse', 2: 'sweep', 3: 'spin', special: 'wide', whirlwind: 'spin' } },
};

const SPECIAL_CALLOUTS = {
  ...FAMILY_CALLOUTS,
  euljimundeok: { special: { name: '살수 역습', cry: '물길을 읽고 길을 연다' }, musou: { name: '살수 결진', cry: '고구려군이 함께 물러서지 않는다' } },
  ganggamchan: { special: { name: '귀주 결진', cry: '흩어진 진형을 다시 모은다' }, musou: { name: '귀주 대승', cry: '고려의 진형이 길을 지킨다' } },
  kwonyul: { special: { name: '행주 호령', cry: '산성의 방어선을 지킨다' }, musou: { name: '행주 수성진', cry: '함께 지킨 성은 무너지지 않는다' } },
  yisunsin: { special: { name: '명량 파도진', cry: '좁은 바닷길을 지킨다' }, musou: { name: '명량 수군진', cry: '조선 수군이 함께 앞으로 나아간다' } },
  liubei: { special: { name: '덕의검기', cry: '백성을 지키는 쌍검의 기세' }, musou: { name: '인왕쌍룡참', cry: '인의로 난세를 가른다' } },
  guanyu: { special: { name: '청룡일섬', cry: '언월도의 단호한 일격' }, musou: { name: '청룡언월참', cry: '청룡이 전장을 가른다' } },
  zhangfei: { special: { name: '장판뇌후', cry: '함성으로 만군을 멈춘다' }, musou: { name: '만군벽력진', cry: '장팔사모의 폭풍' } },
  caocao: { special: { name: '패왕기습진', cry: '난세를 거머쥐는 진격' }, musou: { name: '간웅천하참', cry: '패도의 검이 적진을 가른다' } },
  machao: { special: { name: '서량질풍창', cry: '서량 기병의 속도 그대로' }, musou: { name: '신위천장군', cry: '강족이 두려워한 이름' } },
  huangzhong: { special: { name: '정군산일격', cry: '때를 기다린 노장의 한 칼' }, musou: { name: '한승백보궁', cry: '흰 수염의 활이 하늘을 덮는다' } },
  xiahoudun: { special: { name: '독안진파', cry: '독안의 기세로 길을 연다' }, musou: { name: '하후철벽진', cry: '철벽처럼 적진을 무너뜨린다' } },
  zhangliao: { special: { name: '소요진돌파령', cry: '번개처럼 진형을 가른다' }, musou: { name: '합비뇌격진', cry: '한 번의 결단으로 전세를 뒤집는다' } },
  xuchu: { special: { name: '호위철벽', cry: '한 걸음도 물러서지 않는다' }, musou: { name: '맹호진압격', cry: '호치의 괴력이 대지를 울린다' } },
  simayi: { special: { name: '위수봉쇄진', cry: '흐름을 읽고 길을 막는다' }, musou: { name: '낭고천뢰진', cry: '기다린 번개가 전장을 가른다' } },
  sunquan: { special: { name: '강동결집령', cry: '강동의 기세를 하나로 모은다' }, musou: { name: '장강패왕진', cry: '장강의 물결처럼 밀어붙인다' } },
  taishici: { special: { name: '동래관통시', cry: '창과 화살이 한 줄기로 꿰뚫는다' }, musou: { name: '태사연노진', cry: '연속 사격으로 길을 연다' } },
  ganning: { special: { name: '금범급습', cry: '물결을 가르며 적진을 습격한다' }, musou: { name: '강야난무', cry: '금범의 쌍도가 밤을 가른다' } },
  luxun: { special: { name: '연영화계', cry: '기다린 불길이 적진을 감싼다' }, musou: { name: '백리화공진', cry: '불꽃의 흐름으로 전장을 지배한다' } },
  lvbu: { special: { name: '방천무쌍', cry: '사람 중에는 여포다' }, musou: { name: '적토천하참', cry: '천하무쌍의 방천화극' } },
  diaochan: { special: { name: '연환화선무', cry: '꽃바람이 고리처럼 이어진다' }, musou: { name: '월하폐월진', cry: '달빛 아래 부채가 춤춘다' } },
  dongzhuo: { special: { name: '폭군대도', cry: '이 상국을 막을 자는 없다' }, musou: { name: '장안압살진', cry: '장안은 내 손 안에 있다' } },
  menghuo: { special: { name: '남만왕철퇴', cry: '이번엔 진짜로 이긴다' }, musou: { name: '칠종불굴진', cry: '몇 번이라도 다시 일어난다' } },
  zhurong: { special: { name: '화신비도', cry: '불의 신의 칼날을 받아라' }, musou: { name: '축융화염진', cry: '남쪽 하늘이 불타오른다' } },
  zhaoyun: { special: { name: '용담은룡파', cry: '한 줄기 은빛 돌파' }, musou: { name: '칠진칠출격', cry: '용담의 창은 멈추지 않는다' } },
  zhouyu: { special: { name: '적벽화신계', cry: '적벽을 물들인 화공' }, musou: { name: '신화주유진', cry: '장강을 뒤덮는 불의 진' } },
  huanggai: { special: { name: '고육화공진', cry: '몸을 던져 전세를 바꾼다' }, musou: { name: '맹장화선충', cry: '결사의 화선 돌격' } },
  zhugeliang: { special: { name: '팔진동남풍', cry: '팔진의 흐름을 뒤집는다' }, musou: { name: '와룡천변진', cry: '와룡이 부르는 천변' } },
  sunshangxiang: { special: { name: '강동비연무', cry: '쌍환이 그리는 불꽃 궤적' }, musou: { name: '화우연환진', cry: '강동의 불꽃이 쏟아진다' } },
  wukong: { special: { name: '제천분신격', cry: '여의봉과 분신의 연격' }, musou: { name: '대성천궁파', cry: '천궁을 뒤흔드는 대성의 힘' } },
  bajie: { special: { name: '천봉구치진', cry: '아홉 갈퀴의 대지 강타' }, musou: { name: '구치붕산격', cry: '천봉원수의 괴력' } },
  wujing: { special: { name: '유사항요참', cry: '유사하의 물결을 두른 참격' }, musou: { name: '창해항요진', cry: '창해가 요기를 삼킨다' } },
  nezha: { special: { name: '건곤환 연격', cry: '불바퀴를 딛고 내리꽂는 창' }, musou: { name: '삼단해회진', cry: '연꽃으로 다시 태어난 몸이 하늘을 달린다' } },
  erlangshen: { special: { name: '천안 관통참', cry: '어떤 변신도 꿰뚫어 본다' }, musou: { name: '현성이랑진', cry: '삼첨양인도가 구름을 가른다' } },
  honghaier: { special: { name: '삼매진화포', cry: '물로도 꺼지지 않는 불' }, musou: { name: '성영화운진', cry: '화운동의 불길이 하늘을 태운다' } },
  tieshangongzhu: { special: { name: '파초열풍진', cry: '거대한 바람의 벽' }, musou: { name: '화염파초풍', cry: '화염산의 열풍이 폭발한다' } },
  wusong: { special: { name: '경양취호격', cry: '취기가 실린 연환격' }, musou: { name: '타호천강진', cry: '맨주먹으로 맹호를 꺾는다' } },
  linchong: { special: { name: '표자두빙창진', cry: '눈보라를 가르는 장창' }, musou: { name: '설풍백련창', cry: '백 번 이어지는 빙설의 찌르기' } },
  lizhishen: { special: { name: '금강선장풍', cry: '수마선장이 대지를 울린다' }, musou: { name: '도해붕산진', cry: '산을 뽑는 금강의 괴력' } },
  husanniang: { special: { name: '일월홍금쇄', cry: '쌍도와 홍금투삭의 연계' }, musou: { name: '일장청월무', cry: '달빛처럼 빠른 쌍도 난무' } },
};
// Gemini TTS 기술명 함성(audio/hero-callouts-gemini-v1, manifest.json). 받아쓰기 검증을 통과한 줄만 싣고,
// 통과 못 한 줄은 예전 v6 녹음을 그대로 쓴다. 가족 영웅은 각자 승인된 목소리를 쓴다.
const GEMINI_CALLOUTS = Object.freeze({
  special: new Set(['euljimundeok','ganggamchan','kwonyul','yisunsin','liubei','guanyu','caocao','machao','huangzhong','xiahoudun','zhangliao','xuchu','simayi','sunquan','taishici','ganning','lvbu','diaochan','dongzhuo','menghuo','zhurong','zhaoyun','huanggai','zhugeliang','wukong','bajie','nezha','erlangshen','tieshangongzhu','linchong','lizhishen','zhangfei','luxun','zhouyu','sunshangxiang','wujing','husanniang','honghaier','wusong']),
  musou: new Set(['euljimundeok','ganggamchan','kwonyul','yisunsin','liubei','guanyu','zhangfei','caocao','machao','xiahoudun','zhangliao','simayi','sunquan','taishici','ganning','lvbu','diaochan','dongzhuo','menghuo','zhurong','zhouyu','huanggai','zhugeliang','sunshangxiang','wukong','wujing','erlangshen','honghaier','tieshangongzhu','wusong','linchong','lizhishen','husanniang','huangzhong','xuchu','luxun','zhaoyun','bajie','nezha']),
});
const DEFAULT_CALLOUT = { special: { name: '고유 필살기', cry: '혼신을 다한 일격' }, musou: { name: '무쌍난무', cry: '전장을 뒤덮는 무쌍의 기세' } };

// 각 탑승 스프라이트의 활 손 위치. 합성 시트마다 기수의 몸 비율이 달라
// 하나의 고정 비율을 쓰면 화살이 손 위/아래에서 생겨 보인다.
const MOUNTED_BOW_ANCHORS = {
  liubei: { height: .705, fx: 30, launch: 62 },
  guanyu: { height: .720, fx: 32, launch: 64 },
  zhangfei: { height: .700, fx: 34, launch: 66 },
  wujing: { height: .710, fx: 31, launch: 63 },
  wusong: { height: .700, fx: 29, launch: 61 },
  linchong: { height: .720, fx: 34, launch: 66 },
  lizhishen: { height: .690, fx: 30, launch: 62 },
  default: { height: .700, fx: 30, launch: 62 },
};

const imageCache = new Map();
const assetBundleCache = new Map();
function loadImage(src) {
  if (imageCache.has(src)) return imageCache.get(src);
  const pending = new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('이미지를 읽지 못했습니다: ' + src));
    image.src = src;
  }).catch((error) => { imageCache.delete(src); throw error; });
  imageCache.set(src, pending);
  return pending;
}
async function loadOptional(src, label) {
  if (!src) return null;
  try { return await loadImage(src); }
  catch (error) { console.warn('선택 자산을 건너뜁니다 (' + label + '):', error); return null; }
}

/**
 * 이 장수의 전용 원화가 실제로 있는가.
 *
 * 없으면 preload 가 관우 시트로 대신 채운다 — 즉 이름만 마초이고 화면에는
 * 관우가 나오는 상태가 된다. 그건 다른 인물을 색만 바꿔 내놓는 것과 같아서
 * 절대 하면 안 된다. 그래서 선택 화면이 이 함수로 미리 걸러 낸다.
 */
export const heroHasArt = (heroId) => !!HERO_ART[heroId];
// 이 시트들은 공격 두 칸이 '베기(2) → 치켜들기(3)' 순으로 그려져 있어, 그대로 쓰면
// 공격이 칼을 들어 올린 채 끝난다. 화면에서는 3→2로 바꿔 '들기 → 베기'로 보인다.
const ATTACK_FRAMES_SWAPPED = new Set(['euljimundeok', 'ganggamchan', 'kwonyul', 'yisunsin', 'wukong', 'wusong']);
export const heroPortraitArt = (heroId) => HERO_ART[heroId]?.hero;

export function preloadSideScroller(heroId = 'guanyu', stageKey = 'hulao', duelFoeId = '') {
  const resolvedHeroId = HERO_ART[heroId] ? heroId : 'guanyu';
  const selectedStage = workStage(stageKey) || stage(stageKey);
  const bossId = duelFoeId || selectedStage?.bossId || 'default';
  const cacheKey = resolvedHeroId + ':' + bossId + ':' + stageKey;
  if (assetBundleCache.has(cacheKey)) return assetBundleCache.get(cacheKey);
  const pending = (async () => {
    const common = Object.fromEntries(await Promise.all(Object.entries(ART).map(async ([key, src]) => [key, await loadImage(src)])));
    const heroSources = HERO_ART[resolvedHeroId];
    const hero = { hero: await loadImage(heroSources.hero) };
    for (const [key, src] of Object.entries(heroSources)) {
      if (key === 'hero') continue;
      if (MOUNT_PROFILES[resolvedHeroId] && (key === 'mounted' || key === 'mountedBow')) continue;
      const image = key === 'rider' ? await loadImage(src) : await loadOptional(src, resolvedHeroId + '.' + key);
      if (image) hero[key] = image;
    }
    const mounts = {};
    const mount = await loadOptional(MOUNT_ART[resolvedHeroId], resolvedHeroId + '.mount');
    if (mount) mounts[resolvedHeroId] = mount;
    const bosses = {};
    // 일기토 도전자는 장수 시트를 그대로 적장 그림으로 쓴다(동탁·손권·맹획과 같은 방식). 여포만 전용 그림이 있고, 못 받으면 원래 시트.
    const boss = duelFoeId ? await loadOptional(duelFoe(duelFoeId)?.art, 'duel.' + bossId) || await loadOptional(HERO_ART[bossId]?.hero, 'boss.' + bossId) : await loadOptional(BOSS_ART[bossId], 'boss.' + bossId);
    const duelArena = duelFoeId ? await loadOptional('art/duel/arena.webp', 'duel.arena') : null;
    if (boss) bosses[bossId] = boss;
    const backgroundSources = selectedStage?.background ? Object.values(selectedStage.background) : [];
    const backgroundEntries = selectedStage?.background
      ? await Promise.all(Object.entries(selectedStage.background).map(async ([key, src]) => [key, await loadOptional(src, stageKey + '.background.' + key)]))
      : [];
    const loadedBackground = Object.fromEntries(backgroundEntries.filter(([, image]) => !!image));
    const backgroundLayers = backgroundEntries.length === 3 && Object.keys(loadedBackground).length === 3 ? loadedBackground : null;
    if (backgroundEntries.length && !backgroundLayers) console.warn('그림 배경 일부를 읽지 못해 절차 배경으로 전환합니다:', stageKey);
    const roleSheets = {};
    for (const [role, src] of Object.entries(ENEMY_ROSTERS[stageKey]?.sheets || {})) {
      const image = await loadOptional(src, stageKey + '.enemy.' + role);
      if (image) roleSheets[role] = image;
    }
    const bundle = { ...common, heroes: { [resolvedHeroId]: hero }, mounts, bosses, backgroundLayers, roleSheets, duelArena };
    bundle.releaseStageBackground = () => {
      backgroundSources.forEach((src) => imageCache.delete(src));
      bundle.backgroundLayers = null;
      assetBundleCache.delete(cacheKey);
    };
    return bundle;
  })().catch((error) => { assetBundleCache.delete(cacheKey); throw error; });
  assetBundleCache.set(cacheKey, pending);
  return pending;
}

function makeAudio(heroId = 'guanyu', stageKey = 'hulao', duelSfx = '') {
  // 브라우저 TTS와 공용 피격 비명은 사용하지 않는다. 선택한 장수의
  // 로컬 마스터링 전투 대사와 무기·원소 레이어만 재생한다.
  // 대표 장수 확장본은 전용 한국어 음성이 준비되기 전까지 기술명 배너와
  // 무기 효과음만 사용한다. 없는 WAV를 요청해 콘솔 404를 만들지 않는다.
  const recordedHeroCallouts = new Set(['xiahoudun','zhangliao','xuchu','simayi','sunquan','taishici','ganning','luxun','lvbu','diaochan','dongzhuo','menghuo','zhurong','liubei','guanyu','zhangfei','caocao','zhaoyun','zhouyu','huanggai','zhugeliang','machao','huangzhong','sunshangxiang','wukong','bajie','wujing','tieshangongzhu','wusong','linchong','lizhishen','husanniang']);
  const hasRecordedHeroCallouts = recordedHeroCallouts.has(heroId);
  // 기본 기술명 외침은 일레븐랩스로 새로 녹음한 장수별 전투 함성(eleven-v3)이고, 못 읽으면 Gemini판을 쓴다.
  // 들숨까지 한 테이크에 담긴 완성 연기라 공용 함성·들숨을 겹치지 않는다.
  // 둘 다 못 읽으면 예전 v6 원음과 공용 함성으로 내려간다. 장판뇌후도 11-02 새로 녹음(대표님 요청).
  const geminiCallout = (action) => GEMINI_CALLOUTS[action].has(heroId)
    ? 'audio/hero-callouts-gemini-v1/' + heroId + '-' + action + '-g1.mp3' : null;
  const v6Callout = (action) => hasRecordedHeroCallouts ? ['audio/hero-callouts-ko-v6/' + heroId + '-' + action + '-v6.wav'] : [];
  const completeTakes = (action) => [elevenCallout(heroId, action), geminiCallout(action)].filter(Boolean);
  const calloutFallbacks = {};
  const completeCallout = {};
  for (const [group, action] of [['voiceSpecial', 'special'], ['voiceMusou', 'musou']]) {
    const takes = completeTakes(action);
    completeCallout[group] = takes.length > 0;
    calloutFallbacks[group] = [...takes.slice(1).map((url) => ({ urls: [url], complete: true })), ...(takes.length && v6Callout(action).length ? [{ urls: v6Callout(action), complete: false }] : [])];
  }
  const battleCry = battleCryProfile(heroId);
  const elevenVoices = elevenVoiceFiles(heroId);
  const FX_NAMES = ['whiff', 'whirl', 'whoosh', 'whooshbig', 'hit', 'hit2', 'hitbig', 'clang', 'fire', 'thunder', 'zap', 'wind', 'ice', 'm_earth', 'boom', 'boombig', 'golden', 'shield', 'charge', 'cast', 'throwit', 'jump', 'unlock', 'thud', 'win', 'splash', 'roar', 'winbig', 'cheer', 'lose', 'levelup', 'drumroll', 'warn', 'combo'];
  const sampleManifest = {
    elevenDash: elevenVoices.dash,
    elevenSpecial: elevenVoices.special,
    elevenMusou: elevenVoices.musou,
    elevenAttack: elevenVoices.attack,
    elevenHeavy: elevenVoices.heavy,
    elevenRanged: elevenVoices.ranged,
    elevenWhirlwind: elevenVoices.whirlwind,
    elevenCounter: elevenVoices.counter,
    footstep: [0, 1, 2, 3].map((index) => 'audio/kenney-impact/footstep_concrete_00' + index + '.ogg'),
    // 효과음은 전부 녹음 파일이다(공용 assets/sfx). 코드로 만든 잡음·합성음은 쓰지 않는다.
    ...Object.fromEntries(FX_NAMES.map((name) => ['fx_' + name, ['../assets/sfx/' + name + '.mp3?v=1']])),
    mountHorse: ['audio/mount-sfx/horse-neigh-pd-v1.ogg'],
    mountBoar: ['audio/mount-sfx/boar-grunt-ccby-v1.ogg'],
    // 적 피격 비명은 아이가 듣기 거칠어 비워 둔다. 영웅의 공격·필살 함성은
    // 아래 battleCry에서 별도로 불러 캐릭터별 프로필로 마스터링한다.
    enemyGrunt: [], enemyDeath: [],
    // Family heroes use their dedicated callouts, never an unrelated general's fallback.
    battleCry: BATTLE_CRY_PACKS[battleCry.pack],
    // v6는 피치업·더블링·소프트클립을 제거한 자연스러운 기술명 원음이다.
    voiceSpecial: completeTakes('special').length ? completeTakes('special').slice(0, 1) : v6Callout('special'),
    voiceMusou: completeTakes('musou').length ? completeTakes('musou').slice(0, 1) : v6Callout('musou'),
    waterSplashLight: [1, 2, 3].map((index) => 'audio/cinematic-water/water-splash-light-0' + index + '-cc0-v1.ogg'),
    waterSplashHeavy: [1, 2, 3].map((index) => 'audio/cinematic-water/water-splash-heavy-0' + index + '-cc0-v1.ogg'),
    breathNeutral: isFamilyHero(heroId) ? [] : ['audio/cinematic-breath/battle-inhale-neutral-cc0-v1.ogg'],
    breathDeep: isFamilyHero(heroId) ? [] : ['audio/cinematic-breath/battle-inhale-deep-cc0-v1.ogg'],
  };
  const voiceProfiles = {
    liubei: { rate: .98, gain: .60, lowpass: 5200, wet: .08 }, guanyu: { rate: .92, gain: .68, lowpass: 4550, wet: .10 }, caocao: { rate: .94, gain: .66, lowpass: 4800, wet: .09 },
    machao: { rate: 1.04, gain: .64, lowpass: 5500, wet: .09 }, huangzhong: { rate: .88, gain: .74, lowpass: 3900, wet: .12 },
    zhaoyun: { rate: 1.00, gain: .61, lowpass: 5400, wet: .08 }, zhouyu: { rate: 1.02, gain: .58, lowpass: 5600, wet: .09 }, huanggai: { rate: .90, gain: .70, lowpass: 4300, wet: .08 }, zhugeliang: { rate: .98, gain: .57, lowpass: 5300, wet: .11 },
    zhangfei: { rate: .90, gain: .74, lowpass: 4200, wet: .08 }, sunshangxiang: { rate: 1.08, gain: .54, lowpass: 6500, highpass: 135, wet: .09 },
    wukong: { rate: 1.05, gain: .63, lowpass: 5900, highpass: 105, wet: .10 }, bajie: { rate: .90, gain: .70, lowpass: 4300, wet: .08 },
    wujing: { rate: .94, gain: .65, lowpass: 4800, wet: .10 }, wusong: { rate: .94, gain: .68, lowpass: 4550, wet: .08 }, linchong: { rate: 1.00, gain: .62, lowpass: 5300, wet: .09 }, lizhishen: { rate: .90, gain: .72, lowpass: 4200, wet: .08 }, tieshangongzhu: { rate: 1.07, gain: .56, lowpass: 6300, highpass: 125, wet: .10 },
    husanniang: { rate: 1.06, gain: .57, lowpass: 6200, highpass: 120, wet: .08 },
    xiahoudun: { rate: .91, gain: .68, lowpass: 4400, wet: .09 }, zhangliao: { rate: .98, gain: .63, lowpass: 5200, wet: .08 }, xuchu: { rate: .86, gain: .74, lowpass: 3700, wet: .08 }, simayi: { rate: .96, gain: .60, lowpass: 5200, wet: .12 },
    sunquan: { rate: .99, gain: .61, lowpass: 5500, wet: .09 }, taishici: { rate: .99, gain: .64, lowpass: 5600, wet: .08 }, ganning: { rate: 1.05, gain: .62, lowpass: 6000, highpass: 105, wet: .07 }, luxun: { rate: 1.06, gain: .58, lowpass: 6400, highpass: 115, wet: .10 },
    lvbu: { rate: .96, gain: .70, lowpass: 5000, wet: .11 }, diaochan: { rate: 1.08, gain: .56, lowpass: 6800, highpass: 140, wet: .11 }, dongzhuo: { rate: .84, gain: .74, lowpass: 3600, wet: .10 },
    menghuo: { rate: .88, gain: .74, lowpass: 3900, wet: .09 }, zhurong: { rate: 1.06, gain: .58, lowpass: 6800, highpass: 135, wet: .10 },
    nezha: { rate: 1.09, gain: .57, lowpass: 6900, highpass: 135, wet: .08 }, erlangshen: { rate: .94, gain: .65, lowpass: 4900, wet: .11 }, honghaier: { rate: 1.10, gain: .58, lowpass: 6500, highpass: 125, wet: .10 },
  };
  const voiceProfile = voiceProfiles[heroId] || { rate: .98, gain: .62, lowpass: 5100, wet: .09 };
  const BGM_VOLUME = .30;
  // 적장전 음악(40초 반복). 원래 곡보다 녹음이 작아 1.5배로 맞춘다.
  const BOSS_MUSIC = '../assets/bgm/sanguo-battle.mp3', DUEL_MUSIC = 'audio/duel-drums-v1.mp3', isDuel = stageKey === 'duel', BOSS_MUSIC_GAIN = isDuel ? .85 : 1.5;
  let ctx, master, sfxBus, musicBus, voiceBus, reverb, bgm, bgmSource, bgmGain, muted = false, loading = false;
  let bossTrack = null, bossRate = 1, musicHushed = false, stopped = false;
  let lastVoiceAt = -Infinity, lastSpecialVoiceAt = -Infinity, lastEnemyVoiceAt = 0, lastMountSfxAt = -Infinity, lastMountVocalAt = -Infinity, musicDuckTimer = 0;
  let activeCallout = null;
  let duckRequests = [];
  const sampleCursor = {};
  const buffers = {};
  const sampleReady = {};
  const activeAudioSources = new Set();
  const trackAudioSource = (source) => {
    activeAudioSources.add(source);
    source.addEventListener('ended', () => activeAudioSources.delete(source), { once: true });
    return source;
  };

  const fetchDecoded = (urls) => Promise.all(urls.map((url) => fetch(url)
    .then((response) => { if (!response.ok) throw new Error('HTTP ' + response.status + ': ' + url); return response.arrayBuffer(); })
    .then((data) => ctx.decodeAudioData(data))));
  const loadSamples = () => {
    if (loading) return;
    loading = true;
    for (const [group, urls] of Object.entries(sampleManifest)) {
      if (!urls.length) { buffers[group] = []; sampleReady[group] = Promise.resolve([]); continue; }
      sampleReady[group] = fetchDecoded(urls)
        .catch(async (error) => {
          for (const fallback of calloutFallbacks[group] || []) {
            console.warn('[audio] callout fallback:', group, error);
            completeCallout[group] = fallback.complete;
            try { return await fetchDecoded(fallback.urls); } catch (next) { error = next; }
          }
          throw error;
        })
        .then((decoded) => (buffers[group] = decoded))
        .catch((error) => { console.warn('[audio] sample load failed:', group, error); return (buffers[group] = []); });
    }
  };

  const ensure = () => {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = .68;
      sfxBus = ctx.createGain();
      sfxBus.gain.value = .86;
      musicBus = ctx.createGain();
      musicBus.gain.value = BGM_VOLUME;
      voiceBus = ctx.createGain();
      voiceBus.gain.value = .80;

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -20;
      compressor.knee.value = 10;
      compressor.ratio.value = 6;
      compressor.attack.value = .002;
      compressor.release.value = .16;

      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -3;
      limiter.knee.value = 0;
      limiter.ratio.value = 20;
      limiter.attack.value = .001;
      limiter.release.value = .08;

      reverb = ctx.createConvolver();
      const impulse = ctx.createBuffer(2, Math.floor(ctx.sampleRate * .92), ctx.sampleRate);
      for (let channel = 0; channel < 2; channel++) {
        const data = impulse.getChannelData(channel);
        for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 4.4);
      }
      reverb.buffer = impulse;
      const wet = ctx.createGain();
      wet.gain.value = .095;

      sfxBus.connect(master);
      musicBus.connect(master);
      reverb.connect(wet).connect(master);
      master.connect(compressor).connect(limiter).connect(ctx.destination);
      voiceBus.connect(limiter);
      loadSamples();
    }
    ctx.resume?.();
    return ctx;
  };

  const route = (node, pan = 0, wet = .08, dryBus = sfxBus) => {
    let output = node;
    if (ctx.createStereoPanner) {
      const panner = ctx.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, pan));
      node.connect(panner);
      output = panner;
    }
    output.connect(dryBus);
    if (wet) {
      const send = ctx.createGain();
      send.gain.value = Math.min(.24, wet);
      output.connect(send).connect(reverb);
    }
  };

  const playSample = (group, gain = .7, rate = 1, pan = 0, wet = .08, filters = null, fade = false) => {
    ensure();
    const choices = buffers[group];
    if (!choices?.length) return false;
    let index = Math.floor(Math.random() * choices.length);
    if (choices.length > 1 && index === sampleCursor[group]) index = (index + 1) % choices.length;
    sampleCursor[group] = index;
    const source = trackAudioSource(ctx.createBufferSource());
    const volume = ctx.createGain();
    source.buffer = choices[index];
    source.playbackRate.value = filters?.fixedRate ? Math.max(.84, rate) : Math.max(.84, rate * (.97 + Math.random() * .06));
    gain = Math.min(filters?.gainCeiling ?? .78, gain);
    const startedAt = ctx.currentTime + Math.max(0, filters?.delay || 0);
    const segments = filters?.segments || [];
    let segment = null;
    if (segments.length) {
      const cursorKey = group + ':segment';
      let segmentIndex = Math.floor(Math.random() * segments.length);
      if (segments.length > 1 && segmentIndex === sampleCursor[cursorKey]) segmentIndex = (segmentIndex + 1) % segments.length;
      sampleCursor[cursorKey] = segmentIndex;
      segment = segments[segmentIndex];
    }
    const sourceOffset = Math.max(0, Math.min(source.buffer.duration - .02, segment?.offset || 0));
    const sourceDuration = Math.max(.02, Math.min(segment?.duration || source.buffer.duration, source.buffer.duration - sourceOffset));
    const duration = Math.max(.06, sourceDuration / source.playbackRate.value);

    // 연속 필살기에서도 두 기술명이 겹치지 않도록 이전 음성을 짧게 교차감쇠한다.
    if (filters?.exclusiveVoice && activeCallout) {
      const previous = activeCallout;
      activeCallout = null;
      try {
        const fadeAt = ctx.currentTime;
        if (typeof previous.volume.gain.cancelAndHoldAtTime === 'function') previous.volume.gain.cancelAndHoldAtTime(fadeAt);
        else previous.volume.gain.cancelScheduledValues(fadeAt);
        previous.volume.gain.setTargetAtTime(.0001, fadeAt, .018);
        previous.source.stop(fadeAt + .075);
      } catch {}
    }

    if (fade) {
      const attack = Math.min(.018, duration * .1);
      const release = Math.min(.085, duration * .18);
      volume.gain.setValueAtTime(.0001, startedAt);
      volume.gain.exponentialRampToValueAtTime(Math.max(.0002, gain), startedAt + attack);
      volume.gain.setValueAtTime(Math.max(.0002, gain), Math.max(startedAt + attack, startedAt + duration - release));
      volume.gain.exponentialRampToValueAtTime(.0001, startedAt + duration);
    } else {
      volume.gain.value = gain;
    }
    let output = source;
    if (filters?.highpass) {
      const high = ctx.createBiquadFilter();
      high.type = 'highpass';
      high.frequency.value = filters.highpass;
      output.connect(high);
      output = high;
    }
    if (filters?.lowpass) {
      const low = ctx.createBiquadFilter();
      low.type = 'lowpass';
      low.frequency.value = filters.lowpass;
      low.Q.value = .55;
      output.connect(low);
      output = low;
    }
    output.connect(volume);
    route(volume, pan, wet, filters?.voice ? voiceBus : sfxBus);
    if (filters?.exclusiveVoice) {
      const handle = { source, volume };
      activeCallout = handle;
      source.addEventListener('ended', () => { if (activeCallout === handle) activeCallout = null; }, { once: true });
    }
    source.start(startedAt, sourceOffset, sourceDuration);
    source.stop(startedAt + duration + .02);
    return true;
  };

  // 녹음 효과음 하나. delay 로 접촉 순간에 맞추고 rate 로 무게를 준다(낮을수록 무겁다).
  const fx = (name, gain = .5, { rate = 1, delay = 0, pan = 0, wet = .06, fixedRate = false } = {}) => playSample('fx_' + name, gain, rate, pan, wet, { delay, gainCeiling: .80, fixedRate });

  const normalizeTechniqueTheme = (theme = 'steel') => ({
    inferno: 'flame', thunder: 'storm', lightning: 'storm', cloud: 'wind',
  }[theme] || theme || 'steel');

  // 화면의 기술 테마를 그대로 전달받아 접촉 프레임에 맞춘다. 이전처럼 영웅의
  // 고정 속성으로 재생하지 않아 물 화면에서 불·금속 소리가 나는 불일치가 없다.
  const elementalStinger = (rawTheme = 'steel', powerful = false, impactAt = .414) => {
    const theme = normalizeTechniqueTheme(rawTheme);
    const power = powerful ? 1 : .76;
    const lead = (seconds) => Math.max(.01, impactAt - seconds);
    if (theme === 'flame') {
      fx('fire', .62 * power, { delay: lead(.12), wet: .13 }); fx('boom', .42 * power, { delay: impactAt });
    } else if (theme === 'storm') {
      fx('zap', .50 * power, { delay: impactAt, pan: .18 }); fx('thunder', .60 * power, { delay: impactAt, wet: .16 });
    } else if (theme === 'wind') {
      fx('wind', .55 * power, { delay: lead(.34), pan: -.35, wet: .18 }); fx('whooshbig', .55 * power, { delay: lead(.12), pan: .35, wet: .16 });
    } else if (theme === 'water') {
      fx('whooshbig', .40 * power, { delay: lead(.20), pan: -.22, wet: .18 });
    } else if (theme === 'frost') {
      fx('ice', .60 * power, { delay: impactAt, wet: .16 });
    } else if (theme === 'earth') {
      fx('m_earth', .65 * power, { delay: impactAt, wet: .10 }); fx('boom', .45 * power, { delay: impactAt, rate: .88 });
    } else if (theme === 'solar') {
      fx('golden', .42 * power, { delay: lead(.10), wet: .17 }); fx('boombig', .52 * power, { delay: impactAt, wet: .13 });
    } else if (theme === 'jade') {
      fx('cast', .48 * power, { delay: lead(.18), pan: -.25, wet: .16 }); fx('shield', .40 * power, { delay: impactAt, pan: .25, wet: .14 });
    } else {
      fx('clang', .46 * power, { delay: impactAt, wet: .08 }); fx('hitbig', .55 * power, { delay: impactAt });
    }

    // 흐르는 계열은 실제 물보라 녹음이 접촉 순간에 터진다. 같은 녹음 반복은 커서와 속도 편차로 피한다.
    if (['water', 'jade', 'storm', 'frost'].includes(theme)) {
      const heavyWater = powerful || theme === 'water';
      playSample(heavyWater ? 'waterSplashHeavy' : 'waterSplashLight', powerful ? .42 : .33, theme === 'frost' ? 1.08 : 1, 0, .19, {
        highpass: 85, lowpass: theme === 'frost' ? 9200 : 11800,
        gainCeiling: .46, delay: impactAt,
      }, true);
      if (powerful) playSample('waterSplashLight', .17, 1.10, .30, .13, {
        highpass: 180, lowpass: 10500, gainCeiling: .20, delay: impactAt + .065,
      }, true);
    }
  };

  const startMusic = () => {
    ensure();
    if (!bgm) {
      bgm = new Audio('audio/the_final_battle.ogg');
      bgm.loop = true;
      bgm.volume = 1;
      bgm.preload = 'auto';
      bgmSource = ctx.createMediaElementSource(bgm);
      bgmGain = ctx.createGain();
      bgmSource.connect(bgmGain).connect(musicBus);
    }
    if (!muted && !bossTrack && !musicHushed && bgm.paused) bgm.play().catch(() => {});
  };

  const loadBossMusic = () => (sampleReady.bossMusic ??= (isDuel ? fetchDecoded([DUEL_MUSIC]).catch(() => fetchDecoded([BOSS_MUSIC])) : fetchDecoded([BOSS_MUSIC])) // 일기토 북을 못 받으면 기존 적장전 곡
    .then((decoded) => (buffers.bossMusic = decoded))
    .catch((error) => { console.warn('[audio] boss music load failed:', error); return (buffers.bossMusic = []); }));

  const holdMusicLevel = (target, release = false) => {
    if (!musicBus || !ctx) return;
    const at = ctx.currentTime;
    const gain = musicBus.gain;
    if (typeof gain.cancelAndHoldAtTime === 'function') gain.cancelAndHoldAtTime(at);
    else { const current = Math.max(.0001, gain.value); gain.cancelScheduledValues(at); gain.setValueAtTime(current, at); }
    gain.linearRampToValueAtTime(Math.max(.0001, target), at + (release ? .42 : .024));
  };

  const refreshMusicDuck = () => {
    const now = performance.now();
    duckRequests = duckRequests.filter((request) => request.until > now);
    const target = musicHushed ? .0001 : duckRequests.length ? Math.min(...duckRequests.map((request) => request.level)) : BGM_VOLUME;
    holdMusicLevel(target, !musicHushed && duckRequests.length === 0);
    clearTimeout(musicDuckTimer);
    if (duckRequests.length) {
      const nextExpiry = Math.min(...duckRequests.map((request) => request.until));
      musicDuckTimer = setTimeout(refreshMusicDuck, Math.max(20, nextExpiry - now + 8));
    }
  };

  const duckMusic = (level = .18, duration = 260) => {
    if (!bgm || muted) return;
    duckRequests.push({ level: Math.max(.08, Math.min(BGM_VOLUME, level)), until: performance.now() + duration });
    refreshMusicDuck();
  };

  const playBattleCry = (powerful = false, delay = 0) => playSample(
    'battleCry',
    battleCry.gain * (powerful ? 1 : .88),
    battleCry.rate * (powerful ? .97 : 1.02),
    (Math.random() - .5) * .10,
    battleCry.wet,
    {
      lowpass: battleCry.lowpass,
      highpass: battleCry.highpass,
      gainCeiling: .84,
      voice: true,
      fixedRate: false,
      delay,
      segments: battleCry.pack === 'female' ? FEMALE_BATTLE_CRY_SEGMENTS : null,
    },
    true,
  );

  // A reviewed take contains the complete performance. Keep its natural pitch
  // and never add a second actor's shout over it. If it has not decoded yet,
  // use the existing local recording for this action rather than playing late.
  const playElevenVoice = (action) => {
    const group = { attack:'elevenAttack', heavy:'elevenHeavy', ranged:'elevenRanged', whirlwind:'elevenWhirlwind', counter:'elevenCounter', dash: 'elevenDash', special: 'elevenSpecial', musou: 'elevenMusou' }[action];
    if (muted || !buffers[group]?.length) return false;
    if (['taeo', 'jaei'].includes(heroId) && !['special', 'musou'].includes(action) && (activeCallout || performance.now() - lastVoiceAt < 1800)) return false;
    const duration = Math.min(5, Math.max(...buffers[group].map(buffer => buffer.duration)));
    const played = playSample(group, action === 'dash' ? .66 : .76, 1, 0, .035, {
      highpass: 70, lowpass: 11500, gainCeiling: .80,
      voice: true, fixedRate: true, exclusiveVoice: true,
    }, true);
    if (played) {
      lastVoiceAt = performance.now();
      duckMusic(action === 'dash' ? .14 : .09, duration * 1000 + 160);
      const at = ctx.currentTime;
      sfxBus.gain.cancelScheduledValues(at);
      sfxBus.gain.setTargetAtTime(.57, at, .018);
      sfxBus.gain.setTargetAtTime(.86, at + duration, .12);
    }
    return played;
  };

  try { ensure(); } catch { ctx = null; }

  return {
    ready() {
      return Promise.all([
        sampleReady.battleCry,
        sampleReady.voiceSpecial, sampleReady.voiceMusou,
        sampleReady.elevenDash, sampleReady.elevenSpecial, sampleReady.elevenMusou,
        sampleReady.elevenAttack, sampleReady.elevenHeavy, sampleReady.elevenRanged,
        sampleReady.elevenWhirlwind, sampleReady.elevenCounter,
        sampleReady.waterSplashLight, sampleReady.waterSplashHeavy,
        sampleReady.breathNeutral, sampleReady.breathDeep,
      ].filter(Boolean));
    },
    startMusic,
    footstep(kind = 'foot') {
      const pan = (Math.random() - .5) * .28;
      if (kind === 'cloud') { fx('whiff', .14, { pan, rate: .9 }); return; }
      if (kind === 'wheels') { fx('whirl', .16, { pan, rate: 1.2, wet: .10 }); return; }
      if (kind === 'waterBeast') { playSample('waterSplashLight', .12, 1.05, pan, .12, { lowpass: 6500 }); return; }
      if (kind === 'boar') { playSample('footstep', .17, .84, pan, .02, { lowpass: 1500 }); return; }
      if (kind === 'horse') { playSample('footstep', .19, .86 + Math.random() * .08, pan, .025, { lowpass: 2100 }); return; }
      playSample('footstep', .13, .98 + Math.random() * .09, pan, .018, { lowpass: 3300 });
    },

    mountEvent(kind = 'horse', phase = 'mount') {
      const now = performance.now();
      // 강제 낙마는 직전 탑승음보다 우선한다. 일반 버튼 난타만 막는다.
      if (!['forced', 'mount'].includes(phase) && now - lastMountSfxAt < 240) return;
      lastMountSfxAt = now;
      startMusic();
      const forced = phase === 'forced', dismount = phase === 'dismount';
      duckMusic(forced ? .19 : dismount ? .25 : .22, forced ? 560 : dismount ? 280 : 680);
      const pan = (Math.random() - .5) * .18;

      // 탈것 표면과 닿는 소리
      if (kind === 'cloud') { fx(dismount ? 'whoosh' : 'whooshbig', dismount ? .35 : .45, { wet: .20 }); return; }
      if (kind === 'wheels') { fx('whirl', dismount ? .35 : .45, { wet: .14 }); if (!dismount) fx('fire', .35, { delay: .05, wet: .12 }); return; }
      if (kind === 'waterBeast') playSample('waterSplashHeavy', forced ? .40 : .32, 1, pan, .22, { gainCeiling: .46 }, true);
      else playSample('footstep', kind === 'boar' ? .24 : .22, .84, pan, .03, { lowpass: kind === 'boar' ? 1550 : 2200 });

      // 소환 직후 실제 탑승은 반드시 들려야 한다. 같은 종류의 일반 소환만
      // 연타 방지하고 mount/forced는 항상 자신만의 울음을 낸다.
      if (!forced && phase !== 'mount' && now - lastMountVocalAt < 620) return;
      lastMountVocalAt = now;
      if (kind === 'horse') {
        if (!dismount) playSample('mountHorse', forced ? .72 : .76, forced ? 1.08 : 1, pan, .08, { lowpass: 9200, highpass: 70, gainCeiling: .78, fixedRate: true }, true);
      } else if (kind === 'boar') {
        playSample('mountBoar', forced ? .72 : dismount ? .48 : .68, forced ? 1.10 : dismount ? .90 : .96, pan, .055, { lowpass: 8600, highpass: 65, gainCeiling: .76, fixedRate: true }, true);
      } else if (kind === 'waterBeast') {
        fx('roar', forced ? .34 : .26, { delay: .06, pan, rate: 1.15, wet: .18 });
      }
    },

    shout(powerful = false) {
      const now = performance.now();
      if (muted || activeCallout) return false;
      if (now - lastVoiceAt < (powerful ? 520 : 760)) return;
      lastVoiceAt = now;
      duckMusic(powerful ? .14 : .21, powerful ? 700 : 360);
      const played = playBattleCry(powerful);
      if (!played) sampleReady.battleCry?.then(() => {
        if (!muted && performance.now() - now < 260) playBattleCry(powerful);
      });
      return played;
    },

    dashCry() {
      if (!playElevenVoice('dash')) return this.shout(true);
      return true;
    },

    skillCry(action) { return playElevenVoice(action); },

    enemyVoice(defeated = false, pan = 0, enemy = null) {
      const key = enemy?.boss ? 'boss' : stageKey === 'flamemountain' ? 'demon' : enemy?.role === 'heavy' ? 'heavy' : enemy?.role === 'archer' ? 'archer' : 'soldier';
      const profiles = {
        soldier: { rate: 1.05, gain: .14, lowpass: 5100, highpass: 105, wet: .035, chance: defeated ? .52 : .08, cooldown: 210 },
        heavy: { rate: .92, gain: .23, lowpass: 3500, highpass: 72, wet: .055, chance: defeated ? .68 : .13, cooldown: 255 },
        archer: { rate: 1.12, gain: .13, lowpass: 5900, highpass: 165, wet: .03, chance: defeated ? .56 : .09, cooldown: 225 },
        demon: { rate: .88, gain: .27, lowpass: 2850, highpass: 58, wet: .12, chance: defeated ? .76 : .16, cooldown: 275 },
        boss: { rate: .87, gain: .32, lowpass: 2600, highpass: 52, wet: .15, chance: defeated ? 1 : .20, cooldown: 310 },
      };
      const profile = profiles[key];
      const group = defeated ? 'enemyDeath' : 'enemyGrunt';
      if (!buffers[group]?.length) return;
      const now = performance.now();
      if (now - lastEnemyVoiceAt < profile.cooldown || Math.random() > profile.chance) return;
      lastEnemyVoiceAt = now;
      const rate = profile.rate * (defeated ? .97 : 1) * (.97 + Math.random() * .06);
      playSample(group, profile.gain * (.92 + Math.random() * .14), rate, pan, profile.wet, profile, true);
      if (defeated) fx('thud', key === 'boss' ? .42 : .26, { pan, rate: key === 'boss' ? .86 : 1 });
    },

    specialCry(powerful = false, theme = 'steel') {
      const now = performance.now();
      if (muted || now - lastSpecialVoiceAt < 760) return;
      lastSpecialVoiceAt = now;
      startMusic();
      const impactAt = powerful ? .451 : .414;
      duckMusic(powerful ? .095 : .11, powerful ? 1600 : 1320);

      const performed = playElevenVoice(powerful ? 'musou' : 'special');
      const voiceGroup = powerful ? 'voiceMusou' : 'voiceSpecial';
      // 기본 함성(eleven-v3·Gemini)은 숨과 기합까지 담긴 완성 연기: 공용 함성·들숨을 겹치지 않는다.
      const completeTake = !performed && completeCallout[voiceGroup];
      if (!performed) {
        // 기존 기술명과 공용 함성은 새 녹음이 없거나 로드되지 않았을 때만 쓴다.
        const voiceToken = lastSpecialVoiceAt;
        const voiceGain = Math.min(.68, (voiceProfile.gain + .06) * (powerful ? .90 : .84));
        const playCry = () => playSample(
          powerful ? 'voiceMusou' : 'voiceSpecial',
          voiceGain,
          1,
          0,
          Math.min(.06, voiceProfile.wet * .55),
          {
            lowpass: Math.min(9800, Math.max(7200, voiceProfile.lowpass + 2400)),
            highpass: Math.max(78, voiceProfile.highpass || 0),
            gainCeiling: .82, voice: true, fixedRate: true, exclusiveVoice: true,
          },
          true,
        );
        if (!playCry()) sampleReady[powerful ? 'voiceMusou' : 'voiceSpecial']?.then(() => {
          if (muted || lastSpecialVoiceAt !== voiceToken || performance.now() - voiceToken > 240) return;
          playCry();
        });

        const battleCryDelay = powerful ? .18 : .11;
        const playHeroCry = () => completeTake || playBattleCry(powerful, battleCryDelay);
        if (!playHeroCry()) sampleReady.battleCry?.then(() => {
          if (muted || lastSpecialVoiceAt !== voiceToken || performance.now() - voiceToken > 240) return;
          playHeroCry();
        });
      }

      // 독자적인 호흡→응축→날 세움→접촉→잔향의 한 타임라인. 실제 CC0
      // 들숨은 낮게 깔고, 물·비·빙결 계열은 접촉(414/451ms)에 물보라가 터진다.
      if (!performed && !completeTake) playSample(powerful ? 'breathDeep' : 'breathNeutral', powerful ? .21 : .16, 1, -.10, .025, {
        highpass: 105, lowpass: 7200, gainCeiling: .23, fixedRate: true,
      }, true);
      fx('charge', powerful ? .26 : .18, { wet: .06 });
      fx('whoosh', .32, { delay: Math.max(.02, impactAt - .105), rate: .9 });
      elementalStinger(theme, powerful, impactAt);
    },

    // 무기별 휘두르는 소리: 같은 녹음도 무기 무게에 맞춰 빠르기를 달리한다.
    swing(heavy = false, style = 'guandao') {
      startMusic();
      const pan = (Math.random() - .5) * .32;
      if (heavy) duckMusic(.23, 150);

      const [name, rate] = {
        spear: ['whiff', 1.25], dual: ['whiff', 1.12], staff: ['whoosh', 1], crescent: ['whirl', 1],
        monkstaff: ['whoosh', .88], rake: ['whoosh', .92], fan: ['wind', 1.15],
      }[style] || ['whiff', .94];
      fx(name, heavy ? .52 : .34, { rate: heavy ? Math.max(.84, rate * .9) : rate, pan });
      if (style === 'dual') fx('whiff', heavy ? .34 : .22, { rate: 1.3, pan: pan + .2, delay: .045 });
      if (heavy) fx('whooshbig', .30, { pan: -pan, wet: .10 });
    },

    bow() {
      startMusic();
      fx('throwit', .50, { pan: .08, rate: 1.15 });
    },

    fan() {
      startMusic();
      duckMusic(.21, 330);
      fx('wind', .50, { pan: -.35, wet: .18 });
      fx('whooshbig', .48, { pan: .35, delay: .10, wet: .14 });
    },

    // 가벼운 타격은 두 녹음을 번갈아, 강타는 묵직한 녹음에 쿵을 더한다.
    hit(heavy = false, context = 'normal') {
      startMusic();
      const pan = (Math.random() - .5) * .38;
      const ultimate = ['musou', 'special', 'whirlwind'].includes(context);
      const scale = ultimate ? .72 : 1;
      if (!ultimate) duckMusic(heavy ? .22 : .25, heavy ? 220 : 105);
      if (heavy) { fx('hitbig', .66 * scale, { pan }); if (!ultimate) fx('thud', .34, { pan: -pan }); }
      else fx(Math.random() < .5 ? 'hit' : 'hit2', .46 * scale, { pan });
    },

    jump() {
      startMusic();
      fx('jump', .30);
    },

    pickup() {
      startMusic();
      fx('unlock', .42, { wet: .08 });
    },

    // 0.3초 기를 모은 뒤 큰 폭발이 터지는 필살기 시퀀스.
    musou(powerful = true) {
      startMusic();
      const impactAt = powerful ? .315 : .275;
      duckMusic(powerful ? .14 : .17, powerful ? 1350 : 1000);
      fx('whooshbig', powerful ? .46 : .34, { pan: -.2, wet: .15 });
      fx(powerful ? 'boombig' : 'boom', powerful ? .66 : .50, { delay: impactAt, wet: .13 });
    },

    win() {
      fx('win', .60, { wet: .10 });
      playSample('playerShout', voiceProfile.gain * .62, Math.max(.94, voiceProfile.rate), 0, .10, voiceProfile, true);
    },

    // 전투 연출용 녹음 효과음 한 개. 음소거·소리 길은 다른 효과음과 같다.
    cue(name, gain = .5, options = {}) { ensure(); fx(name, gain, options); },

    // 적장전 음악: 미리 받아 두었다가 0.4초 동안 원래 곡과 바꿔치기한다. 못 받으면 원래 곡이 그대로 흐른다.
    loadBossMusic() { ensure(); return loadBossMusic(); },
    startBossMusic() {
      ensure();
      loadBossMusic().then((decoded) => {
        if (!decoded.length || bossTrack || musicHushed || stopped) return;
        const at = ctx.currentTime, source = trackAudioSource(ctx.createBufferSource()), gain = ctx.createGain();
        source.buffer = decoded[0]; source.loop = true; source.playbackRate.value = bossRate;
        gain.gain.setValueAtTime(.0001, at); gain.gain.linearRampToValueAtTime(BOSS_MUSIC_GAIN, at + .4);
        source.connect(gain).connect(musicBus); source.start(at);
        bossTrack = source;
        if (!bgm) return;
        bgmGain.gain.setValueAtTime(1, at); bgmGain.gain.linearRampToValueAtTime(.0001, at + .4);
        setTimeout(() => bgm.pause(), 480);
      });
    },
    // 도전자 전용 예고 소리(감녕의 방울). 못 받았으면 false 를 돌려주고 다시 받지 않는다.
    loadDuelSfx() { if (!duelSfx) return; ensure(); sampleReady.duelSfx ??= fetchDecoded([duelSfx]).then((decoded) => (buffers.duelSfx = decoded)).catch(() => (buffers.duelSfx = [])); },
    duelSign() { return playSample('duelSfx', .7, 1, 0, .05); },
    bossRage(on) { bossRate = on ? 1.1 : 1; if (bossTrack) bossTrack.playbackRate.setTargetAtTime(bossRate, ctx.currentTime, .12); },
    // 마지막 한 방·쓰러지는 순간: 음악을 거의 0으로 내린다.
    hushMusic() { ensure(); musicHushed = true; refreshMusicDuck(); },

    isMuted() { return muted; },

    toggleMute() {
      ensure();
      muted = !muted;
      master.gain.setTargetAtTime(muted ? .0001 : .68, ctx.currentTime, .025);
      voiceBus.gain.setTargetAtTime(muted ? .0001 : .80, ctx.currentTime, .018);
      if (bgm) {
        bgm.muted = muted;
        if (!muted && !bossTrack && !musicHushed) bgm.play().catch(() => {});
      }
      return muted;
    },

    pause() {
      if (bgm) bgm.pause();
      ctx?.suspend?.();
    },

    resume() {
      if (muted) return;
      ctx?.resume?.();
      if (bgm?.paused && !bossTrack && !musicHushed) bgm.play().catch(() => {});
    },

    // 12-24 다음 전투가 시작될 때 앞 전투의 소리 장치와 풀어 둔 소리(약 24MB)를 놓아 준다. 결과표 소리가 끝난 뒤라 안전하다.
    dispose() {
      this.stop(); muted = true;
      for (const group of Object.keys(buffers)) { buffers[group] = []; delete sampleReady[group]; }
      ctx?.close?.().catch?.(() => {});
    },

    // keepTail: 승리·패배 소리가 결과표까지 이어지도록 음악만 멈춘다.
    stop(keepTail = false) {
      stopped = true;
      clearTimeout(musicDuckTimer);
      duckRequests = [];
      if (bossTrack) { try { bossTrack.stop(); } catch {} bossTrack = null; }
      if (ctx && !keepTail) {
        for (const source of activeAudioSources) {
          try { source.stop(ctx.currentTime); } catch {}
        }
        activeAudioSources.clear();
      }
      if (!keepTail) activeCallout = null;
      if (bgm) {
        bgm.pause();
        bgm.currentTime = 0;
        bgm.volume = 1;
      }
      if (musicBus && ctx) {
        musicBus.gain.cancelScheduledValues(ctx.currentTime);
        musicBus.gain.setValueAtTime(BGM_VOLUME, ctx.currentTime);
      }
      if (sfxBus && ctx) {
        sfxBus.gain.cancelScheduledValues(ctx.currentTime);
        sfxBus.gain.setValueAtTime(.86, ctx.currentTime);
      }
    },
  };
}
// Explicit cuts and boot anchors keep weapon overhangs in their own pose and
// compensate for transparent padding without modifying the original PNG pixels.
const PAINTED_FRAME_LAYOUTS = {
    // Native 1254px atlases measured in the renderer's normalized 1280-unit space.
    'taeo-painted-sheet-v1.png': [[0,0,640,640,322,610,572],[640,0,640,640,305,597,572],[0,640,640,640,265,597,572],[640,640,640,640,285,597,572]],
    'jaei-painted-sheet-v1.png': [[0,0,640,640,332,627,590],[640,0,640,640,325,620,590],[0,640,640,640,326,593,590],[640,640,640,640,326,585,590]],
    // The net extends 20 units past the lower-row midpoint; cut in the empty gap.
    'yunchan-painted-sheet-v1.png': [[0,0,640,640,322,625,566],[640,0,640,640,331,610,566],[0,640,660,640,253,591,566],[660,640,620,640,282,598,566]],
    'yungeon-painted-sheet-v1.png': [[0,0,640,640,335,628,598],[640,0,640,640,322,615,598],[0,640,640,640,318,594,598],[640,640,640,640,348,592,598]],
    // Erlang's bow poses use a measured transparent divider at y=619px,
    // not the geometric midpoint; keep the lower bow tip out of the idle frame.
    'erlangshen-hero-painted-sheet-v1.png': [[0,0,640,640,310,634,555],[640,0,640,640,320,634,555],[0,640,640,640,320,582,555],[640,640,640,640,320,582,555]],
    'erlangshen-hero-bow-painted-sheet-v1.png': [[0,0,620,632,320,628,608],[620,0,660,632,340,614,608],[0,632,620,648,320,608,608],[620,632,660,648,340,608,608]],
    // Different generated padding must not make Nezha grow when throwing a ring.
    // Seventh field is the standing figure height in the atlas's 1280-unit space.
    'nezha-painted-sheet-v1.png': [[0,0,640,640,300,606,490],[640,0,640,640,310,604,490],[0,640,640,640,310,530,490],[640,640,640,640,310,524,490]],
    'nezha-bow-painted-sheet-v1.png': [[0,0,640,640,320,636,598],[640,0,640,640,320,636,598],[0,640,640,640,340,586,598],[640,640,640,640,320,586,598]],
    // The idle cut stops at x=590: the neighbouring run frame's flame tips reach into it.
    'honghaier-painted-sheet-v1.png': [[0,0,590,640,320,624,598],[640,0,640,640,320,612,598],[0,640,640,640,320,604,598],[640,640,640,640,320,606,598]],
    'honghaier-bow-painted-sheet-v1.png': [[0,0,640,640,320,582,560],[640,0,640,640,320,582,560],[0,640,700,640,340,598,560],[640,640,640,640,320,598,560]],
    'mount-fenghuolun-painted-sheet-v1.png': [[0,0,640,640,320,572,440],[640,0,640,640,320,566,440],[0,640,640,640,320,524,440],[640,640,640,640,320,514,440]],
    'mounted-nezha-painted-sheet-v1.png': [[0,0,640,640,320,610,590],[640,0,640,640,320,608,590],[0,640,640,640,320,610,590],[640,640,640,640,320,612,590]],
    'mounted-nezha-bow-painted-sheet-v1.png': [[0,0,640,640,320,608,590],[640,0,640,640,320,606,590],[0,640,720,640,350,608,590],[640,640,640,640,320,610,590]],
    'zhaoyun-bow-painted-sheet-v1.png': [[0,0,600,608,320,600],[600,0,680,608,360,590],[0,608,600,672,320,620],[600,608,680,672,290,620]],
    'caocao-bow-painted-sheet-v1.png': [[0,0,620,620,320,605],[620,0,660,620,320,590],[0,620,620,660,320,587],[620,620,660,660,290,600]],
    'machao-bow-painted-sheet-v1.png': [[0,0,620,615,320,605],[620,0,660,615,320,598],[0,615,620,665,320,623],[620,615,660,665,290,623]],
    'mount-zhaoyun-painted-sheet-v1.png': [[0,0,620,620,300,565],[620,0,660,620,350,568],[0,620,682,660,320,518],[682,620,598,660,276,562]],
    'mount-caocao-painted-sheet-v1.png': [[0,0,620,620,300,598],[620,0,660,620,330,600],[0,620,686,660,330,555],[686,620,594,660,264,575]],
    'mount-machao-painted-sheet-v1.png': [[0,0,630,620,300,574],[630,0,650,620,330,574],[0,620,650,660,320,500],[650,620,630,660,290,560]],
    'machao-painted-sheet-v1.png': [[0,0,620,620,320,574],[620,0,660,620,350,565],[0,620,600,660,320,536],[600,620,680,660,290,529]],
    'huangzhong-painted-sheet-v1.png': [[0,0,640,640,320,583],[640,0,640,640,320,575],[0,640,640,640,320,544],[640,640,640,640,310,510]],
    'huangzhong-bow-painted-sheet-v1.png': [[0,0,620,600,320,583],[620,0,660,600,350,575],[0,600,620,680,320,605],[620,600,660,680,250,605]],
};
// Where a 1280-unit atlas point lands for drawAtlasFrame(…, x, groundY, height):
// screen = (x + facing*(u-ox)*scale, groundY + (v-oy)*scale). Used to seat riders.
function atlasFrameTransform(image, frame, height) {
  const layout = PAINTED_FRAME_LAYOUTS[image.src?.split('/').pop()]?.[frame];
  if (layout) { const [sx,sy,,,ax,ay,referenceHeight=576] = layout; return { scale: height / referenceHeight, ox: sx + ax, oy: sy + ay }; }
  return { scale: height / 640, ox: (frame % 2) * 640 + 320, oy: Math.floor(frame / 2) * 640 + 640 };
}
function drawAtlasFrame(ctx, image, frame, x, groundY, height, facing = 1, alpha = 1) {
  const layout = PAINTED_FRAME_LAYOUTS[image.src?.split('/').pop()]?.[frame];
  if (layout) {
    const [sx,sy,sw,sh,ax,ay,referenceHeight=576] = layout, unit = image.width / 1280, scale = height / referenceHeight;
    ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x,groundY); ctx.scale(facing,1);
    ctx.drawImage(image,sx*unit,sy*unit,sw*unit,sh*unit,-ax*scale,-ay*scale,sw*scale,sh*scale); ctx.restore(); return;
  }
  const cellW = image.width / 2, cellH = image.height / 2, col = frame % 2, row = Math.floor(frame / 2), width = height * (cellW / cellH);
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, groundY); ctx.scale(facing, 1);
  ctx.drawImage(image, col * cellW, row * cellH, cellW, cellH, -width / 2, -height, width, height); ctx.restore();
}

// 그림 칸마다 발밑 빈자리가 달라(높이의 0~29%) 기준선에 찍은 그림자는 발에서 떨어져 보인다.
// 칸을 작게 한 번만 그려 실제 발 위치(높이 대비 비율)를 재고 기억해 둔다.
const footCache = new WeakMap();
let footProbe = null;
function footOf(image, frame) {
  if (!image) return { up: 0, left: -.2, right: .2 };
  const known = footCache.get(image) || []; footCache.set(image, known);
  if (known[frame]) return known[frame];
  let foot = { up: 0, left: -.2, right: .2 };
  try {
    if (!footProbe) { const probe = document.createElement('canvas'); probe.width = probe.height = 128; footProbe = probe.getContext('2d', { willReadFrequently: true }); }
    footProbe.clearRect(0, 0, 128, 128); drawAtlasFrame(footProbe, image, frame, 64, 120, 110);
    const data = footProbe.getImageData(0, 0, 128, 128).data, solid = (x, y) => data[(y * 128 + x) * 4 + 3] > 128;
    for (let y = 127; y > 70; y--) {
      let count = 0; for (let x = 16; x <= 112; x++) if (solid(x, y)) count++;
      if (count < 3) continue;
      // 한 발로 뛰는 칸도 몸 가운데는 덮는다(±.1).
      let left = 53, right = 74; for (let row = y - 6; row <= y; row++) for (let x = 16; x <= 112; x++) if (solid(x, row)) { left = Math.min(left, x); right = Math.max(right, x); }
      foot = { up: (119 - y) / 110, left: (left - 64) / 110, right: (right - 63) / 110 }; known[frame] = foot; break;
    }
  } catch { /* 재지 못하면 예전처럼 기준선에 찍는다 */ }
  return foot;
}

function createInput(canvas) {
  const down = new Set(), pressed = new Map(), activeSources = new Map(), tapQueue = [], holdQueue = [];
  const BUFFER_MS = 240, HOLD_MS = 260, DOUBLE_TAP_MS = 220;
  const actions = { Space: 'attack', KeyJ: 'attack', KeyK: 'ranged', KeyL: 'skill', KeyI: 'dash', KeyC: 'dash', KeyF: 'mount', KeyM: 'mute' };
  const holdable = new Set(['attack', 'ranged']);
  const directionCodes = { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown' };
  let lastWDown = -Infinity;
  const press = (action, source = action) => {
    const now = performance.now();
    if (!holdable.has(action)) { pressed.set(action, now); return; }
    if (!activeSources.has(source)) activeSources.set(source, { action, downAt: now, holdFired: false });
  };
  const release = (source, cancelled = false) => {
    const state = activeSources.get(source);
    if (!state) return;
    activeSources.delete(source);
    if (cancelled || state.holdFired) return;
    const now = performance.now(), queue = now - state.downAt >= HOLD_MS ? holdQueue : tapQueue;
    queue.push({ action: state.action, at: now });
  };
  const consumeQueued = (queue, name) => {
    const now = performance.now();
    while (queue.length && now - queue[0].at > BUFFER_MS) queue.shift();
    const index = queue.findIndex((entry) => entry.action === name);
    if (index < 0) return false;
    queue.splice(index, 1);
    return true;
  };
  const vibrate = () => { try { navigator.vibrate?.(12); } catch { /* 선택 기능 */ } };
  const onDown = (event) => {
    if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.code)) event.preventDefault();
    down.add(event.code);
    if (event.repeat) return;
    if (event.code === 'KeyW') {
      const now = performance.now();
      if (now - lastWDown <= DOUBLE_TAP_MS) { pressed.set('jump', now); lastWDown = -Infinity; }
      else lastWDown = now;
    }
    if (actions[event.code]) press(actions[event.code], `key:${event.code}`);
  };
  const onUp = (event) => {
    down.delete(event.code);
    release(`key:${event.code}`);
  };
  const touchButtons = [...document.querySelectorAll('[data-touch-action]')];
  const onTouchDown = (event) => {
    event.preventDefault();
    event.currentTarget.classList.add('is-pressed');
    const action = event.currentTarget.dataset.touchAction;
    // 캡처 실패(비활성 포인터 등)가 입력 자체를 삼키면 안 된다.
    try { event.currentTarget.setPointerCapture?.(event.pointerId); } catch { /* 무해 */ }
    if (directionCodes[action]) down.add(directionCodes[action]); else press(action, `pointer:${event.pointerId}`);
  };
  const onTouchUp = (event) => {
    event.currentTarget.classList.remove('is-pressed');
    const action = event.currentTarget.dataset.touchAction;
    if (directionCodes[action]) down.delete(directionCodes[action]);
    else release(`pointer:${event.pointerId}`);
  };
  const onTouchCancel = (event) => {
    event.currentTarget.classList.remove('is-pressed');
    const action = event.currentTarget.dataset.touchAction;
    if (directionCodes[action]) down.delete(directionCodes[action]);
    else release(`pointer:${event.pointerId}`, true);
  };
  // 가상 스틱 — 십자키 탭보다 대각 이동·미세 조작이 훨씬 자연스럽다.
  // 반환값은 -1~1 아날로그. 게임 쪽에서 facing 은 부호만 쓴다.
  const stick = { id: null, x: 0, y: 0 };
  const stickEl = document.getElementById('touch-stick'), nubEl = stickEl?.querySelector('.touch-stick-nub');
  const stickMove = (event) => {
    if (event.pointerId !== stick.id || !stickEl) return;
    const rect = stickEl.getBoundingClientRect(), radius = rect.width / 2;
    let dx = (event.clientX - rect.left - radius) / radius, dy = (event.clientY - rect.top - radius) / radius;
    const len = Math.hypot(dx, dy) || 1; if (len > 1) { dx /= len; dy /= len; }
    const dead = .22;
    stick.x = Math.abs(dx) < dead ? 0 : (dx - Math.sign(dx) * dead) / (1 - dead);
    stick.y = Math.abs(dy) < dead ? 0 : (dy - Math.sign(dy) * dead) / (1 - dead);
    // 점프 버튼을 없앴다 — 스틱을 위로 끝까지 튕기면 점프. 한 번 튕김에
    // 한 번만 발동하도록 걸쇠를 두고, 절반 아래로 내려와야 다시 풀린다.
    if (stick.y < -.88 && !stick.jumpLatch) { stick.jumpLatch = true; press('jump'); }
    else if (stick.y > -.45) stick.jumpLatch = false;
    if (nubEl) nubEl.style.transform = `translate(${dx * radius * .52}px, ${dy * radius * .52}px)`;
  };
  const stickDown = (event) => { event.preventDefault(); stick.id = event.pointerId; try { stickEl.setPointerCapture?.(event.pointerId); } catch { /* 무해 */ } stickMove(event); };
  const stickUp = (event) => { if (event.pointerId !== stick.id) return; stick.id = null; stick.x = stick.y = 0; if (nubEl) nubEl.style.transform = ''; };
  if (stickEl) { stickEl.addEventListener('pointerdown', stickDown); stickEl.addEventListener('pointermove', stickMove); stickEl.addEventListener('pointerup', stickUp); stickEl.addEventListener('pointercancel', stickUp); stickEl.addEventListener('contextmenu', (event) => event.preventDefault()); }
  addEventListener('keydown', onDown); addEventListener('keyup', onUp);
  touchButtons.forEach((button) => { button.addEventListener('pointerdown', onTouchDown); button.addEventListener('pointerup', onTouchUp); button.addEventListener('pointercancel', onTouchCancel); button.addEventListener('contextmenu', (event) => event.preventDefault()); });
  return {
    axis: () => Math.max(-1, Math.min(1, ((down.has('KeyD') || down.has('ArrowRight')) ? 1 : 0) - ((down.has('KeyA') || down.has('ArrowLeft')) ? 1 : 0) + stick.x)),
    axisY: () => Math.max(-1, Math.min(1, ((down.has('KeyS') || down.has('ArrowDown')) ? 1 : 0) - ((down.has('KeyW') || down.has('ArrowUp')) ? 1 : 0) + stick.y)),
    consume(name) {
      const at = pressed.get(name);
      if (at == null) return false;
      pressed.delete(name);
      return performance.now() - at <= BUFFER_MS;
    },
    consumeTap: (name) => consumeQueued(tapQueue, name),
    consumeHold(name) {
      const now = performance.now();
      for (const state of activeSources.values()) {
        if (state.action !== name || state.holdFired || now - state.downAt < HOLD_MS) continue;
        state.holdFired = true; vibrate(); return true;
      }
      if (!consumeQueued(holdQueue, name)) return false;
      vibrate(); return true;
    },
    clear() {
      touchButtons.forEach(button => button.classList.remove('is-pressed'));
      down.clear(); pressed.clear(); activeSources.clear(); tapQueue.length = 0; holdQueue.length = 0; lastWDown = -Infinity;
      stick.id = null; stick.x = stick.y = 0; stick.jumpLatch = false; if (nubEl) nubEl.style.transform = '';
    },
    destroy() {
      removeEventListener('keydown', onDown); removeEventListener('keyup', onUp);
      touchButtons.forEach((button) => { button.removeEventListener('pointerdown', onTouchDown); button.removeEventListener('pointerup', onTouchUp); button.removeEventListener('pointercancel', onTouchCancel); });
      down.clear(); pressed.clear(); activeSources.clear(); tapQueue.length = 0; holdQueue.length = 0;
    },
  };
}

let previousAudio = null;   // 앞 전투의 소리(다음 전투가 시작될 때 놓아 준다)
export async function startSideBattle(heroId = 'guanyu', stageKey = 'hulao', { onExit, duel = null } = {}) {
  // duel: 일기토(1대1) 한 판 옵션. { foe, kid, easy, eased, onFell(win), onEnd(info) } — 없으면 기존 전투 그대로다.
  const assets = await preloadSideScroller(heroId, stageKey, duel?.foe.id), canvas = document.getElementById('stage'), ctx = canvas.getContext('2d', { alpha: false });
  const heroAssets = assets.heroes[heroId] || assets.heroes.guanyu;
  const combatProfile = COMBAT_PROFILES[heroId] || COMBAT_PROFILES.guanyu;
  const heroVisualScale = heroRenderScale(heroId);
  const attackFramesSwapped = ATTACK_FRAMES_SWAPPED.has(heroId);
  const dashTechnique = dashSkill(heroId);
  const callouts = SPECIAL_CALLOUTS[heroId] || DEFAULT_CALLOUT;
  const mountAsset = assets.mounts[heroId] || assets.horse;
  const mountLabel = MOUNT_LABELS[heroId] || '군마';
  const mountKind = MOUNT_KINDS[heroId] || 'horse';
  const mountStyle = mountFlavor(mountKind);
  const isCloudMount = mountKind === 'cloud', isFireWheelMount = mountKind === 'wheels', isBoarMount = mountKind === 'boar', isWaterMount = mountKind === 'waterBeast';
  const familyRanged = FAMILY_RANGED[heroId];
  const rangedStyle = familyRanged ? familyRanged.kind : ['wukong', 'tieshangongzhu', 'zhugeliang', 'luxun', 'diaochan'].includes(heroId) ? 'fan'
    : ['sunshangxiang', 'nezha'].includes(heroId) ? 'ring'
    : heroId === 'husanniang' ? 'lasso'
    : ['honghaier', 'zhurong'].includes(heroId) ? 'fire'
    : 'bow';
  const rangedUsesBase = rangedStyle !== 'bow' && !(['nezha', 'honghaier'].includes(heroId) && heroAssets.heroBow);
  const supportsRanged = rangedUsesBase || !!heroAssets.heroBow;
  const usesConsistentMount = !!MOUNT_PROFILES[heroId] && !!heroAssets.rider;
  const supportsMount = !!MOUNT_ART[heroId] && !!assets.mounts[heroId];
  // New mount profiles always retain the standalone horse and change only a seated rider.
  // Other existing heroes keep their prior composite/special-mount rendering.
  const usesSeatedMountSheet = !usesConsistentMount && supportsMount && ['horse', 'wheels'].includes(mountKind) && !!heroAssets.mounted;
  const supportsMountedRanged = usesSeatedMountSheet ? !!heroAssets.mountedBow : supportsMount && supportsRanged;
  const extra = workPerson(heroId), extraStats = workStats(heroId);
  // 전장 정보. 서유기·한국 명장은 works.js, 삼국지는 원본 gamedata 에서 온다.
  const stageInfo = duel ? { scene: 'hulao', year: '', title: '비무대 · 일기토', mission: duel.foe.tip, bossName: '도전자 ' + duel.foe.name, bossId: duel.foe.id, heroes: [], lesson: '', scene_intro: '' } : workStage(stageKey) || (() => {
    const s = stage(stageKey);
    if (!s || !s.title) return null;
    return {
      scene: SCENES[stageKey] ? stageKey : 'hulao',
      year: s.year, title: s.title, mission: s.mission,
      bossName: s.bossName, bossId: s.bossId, heroes: s.heroes || [],
      lesson: s.lesson || '', scene_intro: s.mission || '',
    };
  })();
  const heroName = extra?.name || person(heroId).name || '관우';
  const bossLabel = stageInfo?.bossName || '호로관 수문장';
  // 진영별 군복. gamedata 에 troop 이 6종 있는데 여태 쓰지 않아 12개 전장이
  // 전부 같은 병사·같은 적장으로 보였다. 삼국지 외 작품은 대응 진영이 없어
  // 전장 분위기에 맞는 것을 골라 준다.
  const WORK_TROOP = {
    flamemountain: 'yellow', heavenpalace: 'yuan', liangshan: 'wu', snowshrine: 'wei',
    salsu: 'wei', gwiju: 'yuan', haengju: 'dong', myeongnyang: 'ship',
    huaguoshan: 'yellow', donghai: 'ship', baihuling: 'yuan', lianhuadong: 'wei', huoyundong: 'dong', shituoling: 'wu',
  };
  const troop = stage(stageKey)?.troop || WORK_TROOP[stageKey] || 'dong';
  const enemyRoster = ENEMY_ROSTERS[stageKey] || ENEMY_ROSTERS.default;
  const enemySheet = tintSheet(assets.enemy, 'troop:' + troop, TROOP_TINT[troop]);
  const enemySheets = Object.fromEntries(Object.entries(enemyRoster.hues).map(([role, hue]) => {
    const shift = typeof hue === 'object' && hue ? hue : { to: hue };
    const tint = { from: enemyRoster.baseHue, to: shift.to, width: shift.width ?? 52, sat: shift.sat ?? .92, val: shift.val ?? (role === 'heavy' ? .88 : 1.04) };
    return [role, assets.roleSheets?.[role] || tintSheet(enemySheet, 'enemy:' + stageKey + ':' + role, [tint])];
  }));
  const bossId = stageInfo?.bossId || stage(stageKey)?.bossId || 'default';
  const bossProfile = duel?.foe.profile || BOSS_PROFILES[bossId] || BOSS_PROFILES.default;
  // 칠종칠금: 남만 전장의 적장은 정해진 횟수만큼 쓰러져야 끝난다. 한 번의 체력은 그만큼 얇다.
  const bossCaptures = Math.max(0, stage(stageKey)?.bossCaptures || 0);
  const dedicatedBossArt = assets.bosses?.[bossId];
  const bossSheet = dedicatedBossArt || tintSheet(assets.boss, 'boss:' + bossId, bossProfile.tint ? [bossProfile.tint] : BOSS_TINT[troop]);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
  // renderScale: 품질을 바닥까지 내려도 느린 기기에서만 캔버스 해상도를 한 단계씩 낮춘다(전투 중 다시 올리지 않는다).
  let renderScale = 1;
  let width = innerWidth, height = innerHeight, dpr = Math.min(devicePixelRatio || 1, 1.75) * renderScale;
  let paintedBackground = assets.backgroundLayers || null;
  let paintedGroundLayer = null;
  if (paintedBackground) {
    // 원경과 지면이 맞닿는 선을 숨기도록 지면 원화의 위쪽만 투명하게 만든다.
    // 전투 중에는 이 버퍼를 1~2회 blit하므로 매 프레임 마스크를 만들지 않는다.
    paintedGroundLayer = document.createElement('canvas');
    paintedGroundLayer.width = paintedBackground.ground.width; paintedGroundLayer.height = paintedBackground.ground.height;
    const groundCtx = paintedGroundLayer.getContext('2d');
    groundCtx.drawImage(paintedBackground.ground, 0, 0);
    groundCtx.globalCompositeOperation = 'destination-in';
    const groundFade = groundCtx.createLinearGradient(0, 0, 0, paintedGroundLayer.height * .18);
    groundFade.addColorStop(0, 'rgba(255,255,255,0)'); groundFade.addColorStop(1, 'rgba(255,255,255,1)');
    groundCtx.fillStyle = groundFade; groundCtx.fillRect(0, 0, paintedGroundLayer.width, paintedGroundLayer.height);
    paintedGroundLayer.__sourceUrl = paintedBackground.ground.src;
  }
  // 그림이 없으면 전체 절차 배경을, 그림이 있으면 가벼운 테마 입자만 준비한다.
  let scenery = stageInfo && stageKey !== 'hulao' ? createScenery(stageInfo.scene, innerWidth, innerHeight, { painted: !!paintedBackground }) : null;
  // 숨겨진 창의 0×0만 안전 크기로 대체한다. 실제 모바일 뷰포트를 640px로
  // 강제하면 캔버스와 DOM HUD의 중심이 달라지고 오른쪽 화면이 잘린다.
  // 캔버스 픽셀 크기만 다시 잡는다. 배경 소품은 건드리지 않아 해상도를 낮출 때 화면이 바뀌어 보이지 않는다.
  const applyCanvasSize = () => {
    dpr = Math.min(devicePixelRatio || 1, 1.75) * renderScale;
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`; canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
  };
  const resize = () => {
    const viewportWidth = innerWidth > 0 ? innerWidth : (document.documentElement.clientWidth || 640);
    const viewportHeight = innerHeight > 0 ? innerHeight : (document.documentElement.clientHeight || 360);
    width = Math.max(1, viewportWidth); height = Math.max(1, viewportHeight);
    applyCanvasSize();
    if (stageInfo && stageKey !== 'hulao') scenery = createScenery(stageInfo.scene, width, height, { painted: !!paintedBackground });
  };
  let resizeFrame = 0;
  const scheduleResize = () => {
    if (resizeFrame) return;
    resizeFrame = requestAnimationFrame(() => { resizeFrame = 0; resize(); });
  };
  resize();

  const growth = getCombatGrowth(heroId);
  const weaponName = workWeapon(heroId)?.name || signature(heroId).name || '전용 무기';
  const hudRoot = createHudRoot(), playerHud = createPlayerHud(hudRoot, heroName, { level: growth.level, weapon: `${weaponName} ${weaponEnhanceText(growth)}` }), bossHud = createEnemyHud(hudRoot, bossLabel);
  if (extra) {
    const fanName = heroId === 'diaochan' ? '비단 부채' : ['zhugeliang','luxun'].includes(heroId) ? '우선' : '파초선';
    const rangedControl = familyRanged?.label || { fan: fanName + ' 공격', ring: heroId === 'nezha' ? '건곤권 투척' : '쌍환 투척', lasso: '홍금투삭', fire: heroId === 'zhurong' ? '화염 비도 투척' : '삼매진화탄', bow: heroId === 'erlangshen' ? '탄궁 발사' : '활쏘기' }[rangedStyle];
    const mountControl = supportsMount ? '<span>F ' + (isFireWheelMount ? '풍화륜' : '승마') + '</span>' : '';
    hudRoot.querySelector('.controls').innerHTML = '<span>WASD 이동 · W 두 번 점프</span><span>J 공격 · 꾹 강공</span><span>K ' + rangedControl + '</span>' + mountControl + '<span>L 필살기</span><span>I 돌진기</span>';
  }
  if (duel) { hudRoot.classList.add('is-duel'); hudRoot.querySelector('.boss-hud .eyebrow').textContent = '일기토 · 1대1'; }
  playerHud.setDashSkill(dashTechnique);
  // 말 위에서는 조작 안내도 기마 기술로 바뀐다. 내리면 원래 안내로 돌아간다.
  const footControlsHtml = hudRoot.querySelector('.controls').innerHTML;
  const mountedControlsHtml = '<span>WASD 이동 · 말 위 점프 없음</span><span>J 찌르기→휩쓸기 · 꾹 ' + mountStyle.stomp + '</span>'
    + (supportsMountedRanged ? '<span>K 말 위 원거리</span>' : '') + '<span>L 필살기 · 달리며</span><span>I ' + mountStyle.charge + '</span><span>F 내리기</span>';
  let shownMountedMode = null;
  const refreshMountedUi = (now) => {
    const mounted = !!player.mounted;
    playerHud.setMountedMode(mounted, mounted ? { ...mountedButtonLabels(mountKind, peekMountedChainAction(player, now)), mountName: mountLabel } : null);
    if (shownMountedMode === mounted) return;
    shownMountedMode = mounted;
    const controls = hudRoot.querySelector('.controls');
    if (controls) controls.innerHTML = mounted ? mountedControlsHtml : footControlsHtml;
  };
  playerHud.setCapabilities(supportsRanged, supportsMount, familyRanged?.label || { fan: heroId === 'diaochan' ? '비단 부채' : ['zhugeliang','luxun'].includes(heroId) ? '우선' : '파초선', ring: heroId === 'nezha' ? '건곤권' : '쌍환', lasso: '투삭', fire: heroId === 'zhurong' ? '화염 비도' : '화염탄', bow: heroId === 'erlangshen' ? '탄궁' : '활' }[rangedStyle], isFireWheelMount ? '풍화륜' : '승마');
  bossHud.show(false); bossHud.setWeapon(bossProfile.weapon); bossHud.setPhase('결전 대기'); playerHud.setObjective(stageInfo?.mission || '호로관의 적군을 돌파하라'); playerHud.setMount(false, mountLabel, supportsMount);
  const input = createInput(canvas), audio = makeAudio(heroId, stageKey, duel?.foe.sfx), worldWidth = 7800;
  previousAudio?.dispose(); previousAudio = audio;
  const touchCapable = (navigator.maxTouchPoints || 0) > 0 || !!globalThis.matchMedia?.('(any-pointer: coarse)')?.matches;
  document.documentElement.classList.add('battle-viewport');
  const preventBrowserGesture = (event) => {
    if (event.type.startsWith('gesture') || event.touches?.length > 1) event.preventDefault();
  };
  for (const type of ['gesturestart', 'gesturechange', 'gestureend', 'touchstart', 'touchmove']) {
    document.addEventListener(type, preventBrowserGesture, { passive: false });
  }
  // 힌트 문구가 키보드 키를 가리키면 아이패드에선 헛말이 된다.
  const touchMode = touchCapable;
  // iOS 는 사용자 제스처 콜스택 안에서만 AudioContext 를 깨울 수 있다.
  // 게임 루프에서 부르는 startMusic 은 사파리가 무시하므로 첫 터치에서 해제.
  const unlockAudio = () => audio.startMusic();
  addEventListener('pointerdown', unlockAudio, { once: true, capture: true });
  // 전투 입력이 열리기 전에 선택 장수의 두 기술명 음성을 디코딩한다.
  // 첫 R/Q가 무음으로 빠지지 않으며, 실패 시에도 전투 시작은 계속된다.
  await audio.ready();
  const diff = duel?.easy ? difficultyLevels()[0] : getDifficulty(); // 5살 칸은 저장값을 바꾸지 않고 이 판만 수련
  const heroStats = extraStats || stats(heroId), maxHp = Math.round((heroStats.hp || 132) * 1.14 * diff.playerHp * growth.hp);
  // 능력치 표를 그대로 전투 수치로 환산한다 — 인물 카드에 적힌 값과 실제
  // 감각이 어긋나면 고른 의미가 없다.
  // 기준은 관우다 — 관우의 표값(공20·기동3.2·사거리90)이 배율 1.0이 되도록
  // 나눈다. 여태 이 환산이 서유기·수호지 인물에게만 걸려 있어서, 삼국지 쪽은
  // 유비·장비를 뺀 전원이 표에 무엇이 적혀 있든 전투에서는 전부 1.0이었다.
  // 마초의 '가장 빠름'도, 황충의 '가장 긴 사거리'도 그래서 숫자로만 존재했다.
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  const fromTable = (source) => ({
    power: clamp(source.power / 20, .68, 1.30),
    speed: clamp(source.speed / 3.2, .85, heroId === 'nezha' ? 4.5 / 3.2 : 1.35),
    reach: clamp(source.range / 90, .74, heroId === 'erlangshen' ? 118 / 90 : 1.22),
    arrow: 1,
  });
  // 유비·장비는 표 환산 이전에 손으로 맞춰 둔 값이 있다. 표대로 바꾸면
  // 장비의 사거리가 1.12에서 0.89로 떨어져 장팔사모의 감각이 무너진다.
  const TUNED = { liubei: { power: .92, speed: 1.10, reach: .88, arrow: 1.16 }, zhangfei: { power: 1.16, speed: .94, reach: 1.12, arrow: .94 } };
  const baseHeroTuning = extraStats ? fromTable(extraStats) : TUNED[heroId] || fromTable(heroStats);
  const heroTuning = { power: baseHeroTuning.power * growth.power, speed: baseHeroTuning.speed * growth.speed, reach: baseHeroTuning.reach * growth.reach, arrow: baseHeroTuning.arrow * growth.arrow };
  // 무기별 공격 문법. 같은 버튼이라도 장수마다 다른 무기를 쓰는 게 보여야 한다.
  //  - guandao(관우 청룡언월도): 크게 휘두르는 호(弧) — 넓고 묵직, 느림
  //  - spear(장비 장팔사모): 직선 찌르기 — 사거리 길고 세로 판정 좁음, 3타째만 후려침
  //  - dual(유비 쌍고검): 짧고 빠른 연속 베기 — 사거리 짧고 회전 빠름
  //  - staff(손오공 여의봉): 빠른 연타 — 사거리 중간, 회전 가장 빠름
  //  - rake(저팔계 구치정파): 세 갈래 갈퀴질 — 느리지만 전방을 긁고 지면을 뒤흔듦
  const historicalWeaponStyles = { liubei: 'dual', guanyu: 'guandao', zhangfei: 'spear', caocao: 'dual', zhaoyun: 'spear', zhouyu: 'dual', huanggai: 'monkstaff', zhugeliang: 'fan', machao: 'spear', huangzhong: 'guandao', xiahoudun: 'halberd', zhangliao: 'halberd', xuchu: 'maul', simayi: 'sword', sunquan: 'sword', taishici: 'spear', ganning: 'dual', luxun: 'fan', lvbu: 'halberd', diaochan: 'fan', dongzhuo: 'maul', menghuo: 'maul', zhurong: 'spear' };
  const weaponStyle = workWeapon(heroId)?.style || historicalWeaponStyles[heroId] || 'guandao';
  const lightAttackMs = weaponStyle === 'staff' ? 235 : weaponStyle === 'dual' || weaponStyle === 'sword' ? 265 : weaponStyle === 'fan' ? 315 : weaponStyle === 'spear' ? 320 : weaponStyle === 'halberd' ? 350 : weaponStyle === 'maul' ? 405 : weaponStyle === 'rake' ? 395 : weaponStyle === 'crescent' ? 340 : weaponStyle === 'monkstaff' ? 375 : 360;
  const player = { x: 330, lane: 0, y: 0, vy: 0, facing: 1, hp: maxHp, maxHp, rage: growth.startingRage, combo: 0, comboUntil: 0, comboStep: 0, attackStep: 1, ko: 0, action: 'idle', actionUntil: 0, hitDone: false, invulnerableUntil: 0, mounted: false, grab: null, grabHits: 0, weaponBoost: 0, actionStarted: 0, actionDuration: 0, afterimageAt: 0, footstepAt: 0, dashReady: 0, whirlwindReady: 0, counterReady: 0, counterUntil: 0 };
  let enemies = [], effects = [], impacts = [], afterimages = [], arrows = [], enemyArrows = [], shockwaves = [], dust = [], floatingTexts = [], cameraX = 0, cameraZoom = 1, cameraKick = 0, shake = 0, colorFlash = 0, hitstopUntil = 0, slowUntil = 0, bossIntroUntil = 0, ambientAt = 0, wave = 0, waveDelay = 0, combatLocked = true, waveGate = 1320, ended = false, lastTime = performance.now(), raf = 0;
  // 전투의 절정. intro = 적장 등장(0.9초), outro = 적장 격파 또는 장수 쓰러짐. 시각은 전부 update 의 now 로 재고, 멈추면 shiftTimers 가 민다.
  let intro = null, outro = null;
  // 위기: 체력 25% 아래에서 켜지고 35%를 넘으면 풀린다. comeback: 0 아직 · 1 역전 기회 진행 중 · 2 이번 전투에서 이미 씀.
  let crisis = false, crisisWarned = false, comeback = 0, heartbeat = null;
  // 연속 공격 단계는 '맞힌' 순간의 연속 수로만 오른다(허공에 휘둘러서는 칭찬이 뜨지 않는다).
  const COMBO_STEPS = [5, 10, 20, 30];
  let comboHit = 0, comboTier = 0, bestCombo = 0;
  const calmMotion = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  // 큰 글자에는 이름만 쓴다: '동탁군 선봉 화웅' → '화웅'. 이름 없이 직책만 있으면(거란 선봉장) 전체를 쓴다.
  const bossShort = ((word) => (/[장군관]$/.test(word) ? bossLabel : word))(bossLabel.split(' ').pop());
  // 멈춤 사유가 둘이다: 탭이 숨겨짐(tabPaused, "일시정지" 문구) · 문제 패널(quizPaused, 문구 없이 조용히).
  // 둘 중 하나라도 있으면 멈추고, 둘 다 풀려야 재개한다. 재개할 때는 멈춰 있던 시간만큼
  // 절대 시각 타이머를 전부 밀어 준다(안 밀면 강화가 즉시 풀리고 적이 한꺼번에 덤빈다).
  let paused = false, tabPaused = false, quizPaused = false, pauseStartedAt = 0, pauseFrameAvg = 16.7;
  const shiftTimers = (delta) => {
    if (!(delta > 0)) return 0;
    let n = shiftBattleTimers({ player, enemies, arrows, enemyArrows, shockwaves }, delta);
    if (hitstopUntil > 0) { hitstopUntil += delta; n += 1; }
    if (slowUntil > 0) { slowUntil += delta; n += 1; }
    if (bossIntroUntil > 0) { bossIntroUntil += delta; n += 1; }
    if (intro) { intro.at += delta; n += 1; }
    if (outro) { outro.at += delta; n += 1; }
    if (heartbeat) { heartbeat.at += delta; n += 1; }
    if (ambientAt > 0) { ambientAt += delta; n += 1; }
    if (rescaleAfter > 0) { rescaleAfter += delta; n += 1; }
    return n;
  };
  const applyPause = (fromTab) => {
    if (ended) return;
    hudRoot.classList.toggle('paused', tabPaused && !quizPaused); hudRoot.classList.toggle('quiz-paused', quizPaused);
    const next = tabPaused || quizPaused;
    if (paused === next) return;
    paused = next; input.clear();
    const t = performance.now();
    // 멈춘 동안의 긴 프레임 간격이 자동 품질 조절에 섞이지 않게 평균을 그대로 보관했다가 되돌린다.
    if (paused) { pauseStartedAt = t; pauseFrameAvg = frameAvg; audio.pause(); }
    else {
      shiftTimers(t - pauseStartedAt); frameAvg = pauseFrameAvg; lastTime = t; audio.resume();
      if (fromTab && !outro) showBanner(hudRoot, '전투 재개', '준비되면 공격을 이어가세요', 900);
    }
  };
  const setPaused = (value) => { if (ended) return; tabPaused = !!value; applyPause(true); };
  const onViewportChange = () => {
    scheduleResize();
    if (!document.hidden) setPaused(false);
  };
  const onVisibility = () => setPaused(document.hidden);
  // 전체화면·방향 전환도 blur를 내보낸다. 실제로 숨긴 탭만 멈춘다.
  const onBlur = () => { if (document.hidden) setPaused(true); };
  const onFocus = () => { if (!document.hidden) setPaused(false); };
  document.addEventListener('visibilitychange', onVisibility);
  addEventListener('resize', onViewportChange); addEventListener('orientationchange', onViewportChange); addEventListener('blur', onBlur); addEventListener('focus', onFocus);
  document.addEventListener('fullscreenchange', onViewportChange);
  globalThis.visualViewport?.addEventListener('resize', onViewportChange);
  globalThis.visualViewport?.addEventListener('scroll', onViewportChange);
  // 적응형 품질. 프레임이 밀리면 화려함을 스스로 깎는다 — 난전에서 끊기는
  // 것보다 파티클 몇 개 덜 나오는 쪽이 훨씬 낫다. 1 = 최상, 0.45 = 최소.
  let quality = 1, frameAvg = 16.7, qualityCap = 1, rescaleAfter = 0;
  // shadowBlur 는 iPad 에서 가장 비싼 캔버스 기능이다. 품질이 .7 아래로 내려가면 어디서 켜든 전부 0 으로 만든다.
  const shadowBlurNative = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'shadowBlur');
  if (shadowBlurNative && shadowBlurNative.set) Object.defineProperty(ctx, 'shadowBlur', {
    configurable: true,
    get() { return shadowBlurNative.get.call(this); },
    set(value) { shadowBlurNative.set.call(this, quality > .7 ? value : 0); },
  });
  const q = () => quality;
  const props = [
    { type: 'crate', x: 920, lane: -46, hp: 2, drop: 'food' },
    { type: 'crate', x: 1510, lane: 38, hp: 2, drop: supportsMount ? 'bell' : 'food' },
    { type: 'crate', x: 2380, lane: -18, hp: 2, drop: 'weapon' },
    { type: 'crate', x: 3220, lane: 48, hp: 3, drop: 'food' },
    { type: 'crate', x: 4180, lane: -30, hp: 3, drop: 'weapon' },
    { type: 'crate', x: 5060, lane: 26, hp: 3, drop: 'food' },
    { type: 'crate', x: 6040, lane: -52, hp: 3, drop: supportsMount ? 'bell' : 'food' },
    { type: 'crate', x: 6980, lane: 34, hp: 4, drop: 'food' },
  ];
  // ? 두루마리 → 수학 문제 → 무기 단계(0~4, 반 칸 단위 0~8). 문제 모듈이 없거나 자동화 브라우저면 두루마리 자체를 만들지 않는다.
  if (duel) props.length = 0; // 비무대에는 상자가 없다. 되살아날 길은 기합 문제 하나뿐이다.
  const quizAvailable = () => typeof globalThis.GameQuiz !== 'undefined' && !!globalThis.GameQuiz?.ask && !globalThis.navigator?.webdriver;
  let quizSteps = 0, quizFirstTries = 0, quizSolved = 0, quizOpen = false, quizKid = null;
  const quizScrollWaves = new Set();
  const quizInfo = () => quizTierInfo(quizSteps);
  const refreshQuizHud = () => { const info = quizInfo(); playerHud.setWeaponTier?.(quizSteps, QUIZ_MAX_STEPS, info.color, info.steps ? info.glow + ' +' + quizPowerPercent(quizSteps) + '%' : '두루마리'); };
  if (quizAvailable()) refreshQuizHud();
  // 파를 쓸어낸 직후, 주인공 앞쪽에 두루마리가 하늘에서 떨어진다. 적이 살아 있으면 만들지 않는다.
  function maybeDropQuizScroll() {
    if (ended || combatLocked || !QUIZ_SCROLL_WAVES.includes(wave) || quizScrollWaves.has(wave) || !quizAvailable()) return;
    if (enemies.some((enemy) => !enemy.deadAt)) return;
    quizScrollWaves.add(wave);
    const x = Math.max(260, Math.min(worldWidth - 260, player.x + 420));
    props.push({ type: 'scroll', x, lane: Math.max(-40, Math.min(40, player.lane * .5)), wave, fall: 1 });
  }
  function expireQuizScrolls() {
    for (const prop of props) if (prop.type === 'scroll' && !prop.collected) {
      prop.collected = true;
      for (let i = 0; i < 10; i++) dust.push({ x: prop.x, y: ground() + prop.lane - 50, vx: (Math.random() - .5) * 160, vy: -40 - Math.random() * 90, life: .4, max: .4, color: '#f3e2b4', element: 'mist', size: 4 + Math.random() * 5 });
    }
  }
  // 기합 파동: 장수 주위로 단계 색 회전 궤적(기존 'spin' 베기 이펙트 재사용)과 파편 고리가 퍼지고, 반경 안 적을 넘어뜨린다.
  function quizPulse(reward, info, now) {
    const palette = info.palette || ['#5c3905', '#ffbf17', '#fff6c6'];
    const y = ground() + player.lane - player.y - (player.mounted ? 190 : 132);
    const layers = reward.pulseScale >= 1 ? 2 : 1;
    for (const facing of [1, -1]) for (let layer = 0; layer < layers; layer++) {
      const life = .62 + layer * .07;
      effects.push({ x: player.x + facing * 40, y, facing, heavy: true, musou: false, kind: 'spin', theme: info.tier >= 4 ? 'flame' : 'solar', palette, scale: reward.pulseScale * (1 + layer * .12), seed: Math.random() * 20, layer, life, max: life });
    }
    const ring = Math.round((reward.pulseScale >= 1 ? 48 : 28) * Math.max(.5, q()));
    for (let i = 0; i < ring; i++) {
      const angle = (i / ring) * Math.PI * 2, speed = (reward.pulseRadius * 1.5) * (.85 + Math.random() * .3);
      dust.push({ x: player.x, y: ground() + player.lane - 26, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed * .28 - 30, life: .5 + Math.random() * .2, max: .7, color: i % 3 ? info.color : '#ffffff', glow: true, element: info.tier >= 4 ? 'ember' : 'shard', rotation: angle, spin: (Math.random() - .5) * 6, size: 3 + Math.random() * 5 });
    }
    colorFlash = Math.max(colorFlash, reward.pulseScale >= 1 ? .28 : .16); shake = Math.max(shake, reward.pulseScale >= 1 ? 12 : 7); cameraKick = Math.max(cameraKick, reward.pulseScale >= 1 ? .09 : .05);
    let knocked = 0;
    for (const enemy of enemies) {
      if (enemy.deadAt || enemy.grabbed) continue;
      const dx = enemy.x - player.x;
      if (Math.abs(dx) > reward.pulseRadius || Math.abs(enemy.lane - player.lane) > 120) continue;
      const dir = Math.sign(dx) || player.facing, resist = enemy.boss ? .35 : enemy.role === 'heavy' ? .7 : 1;
      enemy.x += dir * 150 * resist; enemy.facing = -dir;
      enemy.hitUntil = Math.max(enemy.hitUntil || 0, now + reward.knockMs * (enemy.boss ? .45 : 1));
      if (!enemy.boss) { enemy.knockdownStarted = now; enemy.knockdownUntil = now + reward.knockMs; }
      enemy.attackAt = Math.max(enemy.attackAt || 0, now + reward.knockMs + 300);
      constrainEnemy(enemy, combatBounds(worldWidth, waveGate, combatLocked));
      addImpact(enemy.x, enemy.lane, true, false); knocked += 1;
    }
    return knocked;
  }
  function applyQuizAnswer(firstTry, now) {
    const result = addQuizAnswer(quizSteps, firstTry), reward = quizReward(firstTry);
    quizSteps = result.steps; quizSolved += 1; if (firstTry) quizFirstTries += 1;
    gainRage(reward.rage, false);
    const heal = Math.round(player.maxHp * reward.heal);
    player.hp = Math.min(player.maxHp, player.hp + heal);
    refreshQuizHud();
    const info = quizInfo();
    const banner = quizRewardBanner(weaponName, result, firstTry);
    showBanner(hudRoot, banner.title, banner.sub, 2800);
    quizPulse(reward, info, now);
    if (result.promoted) {
      const count = Math.round((30 + info.tier * 10) * Math.max(.6, q()));
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2, speed = 120 + Math.random() * 300;
        dust.push({ x: player.x, y: ground() + player.lane - 110 - Math.random() * 60, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 80, life: .45 + Math.random() * .4, max: .85, color: i % 3 ? info.color : '#ffffff', glow: true, element: info.tier >= 4 ? 'ember' : 'shard', rotation: Math.random() * 6.28, spin: (Math.random() - .5) * 9, size: 3 + Math.random() * 6 });
      }
    }
    floatText((info.half ? info.tier + '.5' : info.tier) + '단계 · 공격 +' + quizPowerPercent(quizSteps) + '%', player.x, player.lane, info.color, firstTry ? 1.3 : 1.1);
    floatText('+' + heal + ' 체력', player.x, player.lane - 30, '#8dff9a', 1.05);
    audio.pickup(); audio.shout?.(true);
    player.invulnerableUntil = Math.max(player.invulnerableUntil, now + 1500);
    return { result, reward, heal };
  }
  async function openQuizScroll() {
    const GQ = globalThis.GameQuiz;
    if (quizOpen || !GQ) return;
    quizOpen = true; quizPaused = true; applyPause(false);
    const theme = { bg: 'rgba(24,14,10,.96)', accent: '#ffd86b', button: '#3a2416', buttonText: '#fff3d6' };
    let result = null;
    try {
      let kid = duel?.kid || (isFamilyHero(heroId) ? heroId : quizKid || GQ.currentKid?.());
      if (!kid) kid = await GQ.pickKid({ title: '누가 풀어요?', kicker: '? 두루마리', theme });
      if (ended) return;
      quizKid = kid;
      result = await GQ.ask({
        kid, theme, voice: !audio.isMuted?.(),
        title: duel ? '기합 겨루기! 맞히면 ' + duel.foe.name + '의 자세가 무너진다!' : quizSteps >= QUIZ_MAX_STEPS ? '맞히면 무쌍 +50 · 체력 회복!' : '맞히면 ' + weaponName + ' 강화! (지금 공격 +' + quizPowerPercent(quizSteps) + '%)',
        hint: duel ? '맞히면 빈틈! 두 배로 때리자' : quizPreviewHint(weaponName, quizSteps),
        onCorrect: (r) => {
          const next = addQuizAnswer(quizSteps, r.firstTry).steps, reward = quizReward(r.firstTry);
          return (r.firstTry ? '한 번에 정답! ' : '정답! ') + '공격 +' + quizPowerPercent(next) + '% · 무쌍 +' + reward.rage + ' · 체력 +' + Math.round(reward.heal * 100) + '%';
        },
      });
    } catch (error) {
      console.warn('[sanguo] 두루마리 문제를 열지 못했습니다', error);
    }
    if (ended) return;
    quizOpen = false; quizPaused = false; applyPause(false);
    // 다음 파가 문제 닫자마자 덮치지 않게 잠깐 숨을 돌린다.
    waveDelay = Math.min(waveDelay, .4);
    if (result && result.correct) applyQuizAnswer(!!result.firstTry, performance.now());
    else player.invulnerableUntil = Math.max(player.invulnerableUntil, performance.now() + 1500);
  }
  const horse = { x: 0, lane: 0, active: false, mounted: false, facing: 1 };
  // 비무대: 발밑 예고가 단추에 가리지 않게 땅을 올리고, 폰 세로에서는 둘 다 보이게 싸움터를 줄여 그린다.
  const ground = () => height * (!duel || height < 500 ? 0.84 : width < 700 ? .66 : .76);
  const duelZoom = () => (!duel ? 1 : width < 700 ? .64 : height < 500 ? .84 : 1);
  function mountLayout(depthScale = 1) {
    const mountHeight = Math.min(isCloudMount ? 365 : isFireWheelMount ? 330 : isBoarMount ? 350 : isWaterMount ? 380 : 390, height * .60) * depthScale;
    const riderHeight = Math.min(isCloudMount ? 300 : isFireWheelMount ? 310 : isBoarMount ? 285 : 280, height * (isCloudMount || isFireWheelMount ? .47 : .44)) * depthScale;
    const riderLift = mountHeight * (isCloudMount ? .34 : isFireWheelMount ? .28 : isBoarMount ? .31 : isWaterMount ? .33 : .32);
    return {
      mountHeight, riderHeight, riderLift,
      glow: isCloudMount ? '#ffe3a0' : isFireWheelMount ? '#ff9a3d' : isBoarMount ? '#c9b36d' : isWaterMount ? '#7dd9e8' : '#caa56f',
    };
  }
  function bowAnchor() {
    const depthScale = 1 + player.lane * .0014;
    if (!player.mounted) {
      const drawHeight = standingHeroHeight(depthScale);
      return { height: drawHeight * .64, fx: 26 * heroVisualScale, launch: 58 * heroVisualScale };
    }
    if (usesSeatedMountSheet) {
      const config = MOUNTED_BOW_ANCHORS[heroId] || MOUNTED_BOW_ANCHORS.default;
      const drawHeight = Math.min(430, height * .66) * depthScale;
      return { height: drawHeight * config.height, fx: config.fx, launch: config.launch };
    }
    if (usesConsistentMount) {
      const layout = mountLayout(depthScale);
      return { height:layout.mountHeight*.86, fx:70, launch:96 };
    }
    // 특수 탈것은 같은 단독 탈것의 안장 기준에서 손 위치를 계산한다.
    const layout = mountLayout(depthScale);
    return {
      height: layout.riderLift + layout.riderHeight * .62,
      fx: isBoarMount ? 31 : isWaterMount ? 33 : 34,
      launch: isBoarMount ? 64 : isWaterMount ? 65 : 66,
    };
  }

  // Keep every unmounted pose, afterimage and projectile anchor on one scale.
  // Mounted composite sheets already share a horse-sized coordinate system.
  function standingHeroHeight(depthScale = 1) {
    return Math.min(320, height * .50) * depthScale * heroVisualScale;
  }
  function mountTransition(phase, x = player.x, lane = player.lane, facing = player.facing, withSound = true) {
    if (withSound) audio.mountEvent(mountKind, phase);
    const palette = isCloudMount ? ['#fff2b8', '#ffc95e']
      : isFireWheelMount ? ['#fff0a2', '#ff5b28']
      : isBoarMount ? ['#d8a56b', '#70462e']
      : isWaterMount ? ['#b8f3ff', '#3f9fb9']
      : ['#f1cf98', '#9e6844'];
    const count = Math.max(8, Math.round(16 * q()));
    for (let i = 0; i < count; i++) {
      const cloud = isCloudMount, wheels = isFireWheelMount, water = isWaterMount;
      dust.push({
        x: x + (Math.random() - .5) * (cloud ? 120 : 86),
        y: ground() + lane - (cloud ? 70 + Math.random() * 42 : wheels ? 28 + Math.random() * 24 : Math.random() * 18),
        vx: -facing * (35 + Math.random() * 145) + (Math.random() - .5) * 90,
        vy: cloud ? -25 - Math.random() * 90 : wheels ? -85 - Math.random() * 170 : -55 - Math.random() * 145,
        life: .28 + Math.random() * .38, max: .68,
        color: palette[i % palette.length], glow: cloud || wheels || water,
        element: cloud ? 'mist' : wheels ? 'ember' : water ? 'droplet' : i % 3 ? 'droplet' : 'shard',
        size: 3 + Math.random() * (cloud ? 9 : 6),
      });
    }
    colorFlash = Math.max(colorFlash, phase === 'forced' ? .09 : .055);
  }
  function drawHeldFan(progress) {
    const charge = Math.max(0, Math.min(1, progress / .46));
    const release = Math.max(0, Math.min(1, (progress - .46) / .54));
    const opening = .34 + .66 * (charge * charge * (3 - 2 * charge));
    const swingAngle = progress < .46 ? -1.04 + charge * .34 : -.70 + Math.sin(release * Math.PI) * 1.62 + release * .72;
    const wukongFan = heroId === 'wukong';
    ctx.save();
    ctx.rotate(swingAngle); ctx.scale(player.mounted ? 1.12 : 1, opening);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.shadowColor = wukongFan ? '#82e3a0' : '#ff9a55'; ctx.shadowBlur = 12 + opening * 10;
    ctx.strokeStyle = '#6e4825'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(35, 0); ctx.stroke();
    const leaf = ctx.createLinearGradient(22, -48, 116, 46);
    if (wukongFan) { leaf.addColorStop(0, '#d6f2a5'); leaf.addColorStop(.48, '#4fae69'); leaf.addColorStop(1, '#173f2d'); }
    else { leaf.addColorStop(0, '#ffe29a'); leaf.addColorStop(.50, '#e45939'); leaf.addColorStop(1, '#6d171f'); }
    ctx.fillStyle = leaf; ctx.strokeStyle = '#dfb45d'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(20, 0); ctx.quadraticCurveTo(58, -62, 112, -49); ctx.quadraticCurveTo(132, -12, 122, 0); ctx.quadraticCurveTo(132, 12, 112, 49); ctx.quadraticCurveTo(58, 62, 20, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.globalAlpha = .78; ctx.strokeStyle = wukongFan ? '#edf7b8' : '#ffd386'; ctx.lineWidth = 1.6;
    for (let vein = -3; vein <= 3; vein += 1) { ctx.beginPath(); ctx.moveTo(23, 0); ctx.quadraticCurveTo(63, vein * 12, 111, vein * 15); ctx.stroke(); }
    ctx.globalAlpha = 1; ctx.fillStyle = '#f1c76c'; ctx.beginPath(); ctx.arc(2, 0, 7, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  function floatText(label, x, lane, color = '#fff3c2', scale = 1) { floatingTexts.push({ label: String(label), x, lane, y: ground() + lane - 168, vx: (Math.random() - .5) * 18, vy: -64 - Math.random() * 24, life: .82, max: .82, color, scale }); }

  // 전투 구성. 파상 공세 → 부장(중간 보스) → 다시 압박 → 화웅.
  // 3파만에 끝나면 무기 시스템을 써먹어 보기도 전에 스테이지가 끝난다.
  const TOTAL_WAVES = 7; playerHud.setStage(0, TOTAL_WAVES);
  if (duel) audio.loadDuelSfx();
  if (duel) wave = TOTAL_WAVES - 1; // 병사 무리를 건너뛰고 곧바로 적장
  const WAVE_PLAN = {
    1: { label: '선봉대', hint: '앞을 가로막는 적군을 베어라' },
    2: { label: '제 2진', hint: '좌우에서 밀려온다 — 레인을 옮겨 싸워라' },
    3: { label: '중장보병', hint: touchMode ? '단단하다. 공격 4연타 마무리 강공으로 무너뜨려라' : '단단하다. 강공격(E)으로 무너뜨려라' },
    4: { label: '부장 출진', hint: '부장의 지휘 아래 병사가 거세진다 — 부장부터 쓰러뜨려라', miniBoss: true },
    5: { label: '궁수 지원대', hint: '붉은 궤적을 피하고 먼저 궁수를 끊어라', archer: true },
    6: { label: '친위대', hint: touchMode ? '게이지가 차면 필살 버튼이 무쌍이 된다' : '무쌍(Q)으로 길을 열어라' },
    7: { label: '적장 출진', hint: `${bossLabel}을 격파하라`, boss: true },
  };

  const spawnWave = () => {
    wave += 1; waveDelay = 0; combatLocked = true;
    waveGate = Math.min(worldWidth - 240, player.x + 1080);
    const plan = WAVE_PLAN[wave] || WAVE_PLAN[TOTAL_WAVES], waveLabel = enemyRoster.faction + ' · ' + plan.label;
    const bossWave = !!plan.boss, miniBoss = !!plan.miniBoss;
    const difficulty = 1 + Math.max(0, wave - 1) * .075;
    const count = duel ? 1 : Math.max(2, Math.round((bossWave ? 6 : miniBoss ? 5 : 3 + Math.min(wave, 4)) * diff.enemyCount));
    if (bossWave || miniBoss) { bossIntroUntil = performance.now() + 900; cameraKick = bossWave ? .115 : .075; shake = bossWave ? 11 : 7; colorFlash = bossWave ? .16 : .10; }
    if (wave >= TOTAL_WAVES - 2) audio.loadBossMusic();
    if (bossWave) {
      intro = { at: performance.now(), boss: null, guards: [], roared: false, pan: false };
      hudRoot.querySelector('.banner')?.remove(); showBigTitle(hudRoot, bossShort + ' 등장!', 'is-boss');
      audio.cue('drumroll', .62); audio.startBossMusic();
    } else showBanner(hudRoot, waveLabel, plan.hint);
    playerHud.setObjective(duel ? duel.foe.tip : bossWave ? bossLabel + '을 격파하라' : waveLabel + ' 돌파 · ' + wave + '/' + TOTAL_WAVES);
    bossHud.show(bossWave || miniBoss);
    bossHud.setName(bossWave ? bossLabel : miniBoss ? '적 부장' : ''); bossHud.setPhase(bossWave ? '결전 시작' : miniBoss ? '중간 지휘관' : '');
    for (let i = 0; i < count; i++) {
      const isLead = i === count - 1 && (bossWave || miniBoss);
      const fromLeft = wave > 1 && i % 3 === 0 && player.x > 620;
      const side = fromLeft ? -1 : 1;
      let spawnX = waveSpawnX(player.x, side, i, count, Math.random(), combatBounds(worldWidth, waveGate));
      let facing = -side;
      if (bossWave && isLead) {
        // 적장은 병사보다 먼저, 화면 안에 선다. 폰은 화면이 좁아 등장하는 동안 카메라가 다녀온다.
        const bossSide = waveGate - 24 - player.x >= 430 ? 1 : -1, distance = clamp(width * .62 - 190, 430, 560);
        spawnX = clampCombatX(player.x + bossSide * distance, combatBounds(worldWidth, waveGate), 24); facing = -bossSide;
        // 상자 위에 겹쳐 서지 않게 그만큼 더 떨어져 선다.
        const onBox = props.some((prop) => !prop.collected && ['crate', 'scroll'].includes(prop.type) && Math.abs(prop.x - spawnX) < 120);
        if (onBox) spawnX = clampCombatX(spawnX + bossSide * 160, combatBounds(worldWidth, waveGate), 24);
        intro.pan = width < 700 || bossSide < 0 || onBox;
      }
      // 역할을 분리해야 ‘궁수 지원대’가 실제 플레이에서도 읽힌다.
      const role = isLead ? 'captain' : plan.archer && i % 3 !== 0 ? 'archer' : wave >= 3 && i % 3 === 0 ? 'heavy' : 'soldier';
      const roleScale = { soldier: [1, 1], archer: [.82, .92], heavy: [1.42, .68], captain: [1, 1] }[role];
      const baseHp = isLead ? (bossWave ? 460 : 260) : 66 + wave * 16;
      const hp = Math.round(baseHp * difficulty * roleScale[0] * diff.enemyHp * growth.enemyHp * (isLead && bossWave ? (bossProfile.hpScale || 1) * (bossCaptures ? .3 : 1) : 1));
      const baseSpeed = isLead ? (bossWave ? 126 : 118) : 80 + wave * 3 + Math.random() * 24;
      const speed = baseSpeed * roleScale[1];
      const unitName = enemyRoster.names[role] || enemyRoster.names.soldier, weapon = enemyRoster.weapons[role] || 'blade';
      const unit = { x: spawnX, lane: -82 + Math.random() * 150, hp, maxHp: hp, speed, role, unitName, weapon, faction: enemyRoster.faction, accent: isLead ? bossProfile.glow : enemyRoster.accent, facing, action: 'run', actionStarted: 0, actionDuration: 430, actionUntil: 0, attackAt: performance.now() + 500 + Math.random() * 650, hitUntil: 0, deadAt: 0, grabbed: false, boss: isLead, trueBoss: bossWave && isLead, bossId: isLead ? bossId : '', enraged: false };
      if (bossWave && !isLead) { intro.guards.push(unit); continue; }
      if (bossWave) { intro.boss = unit; unit.attackAt = intro.at + 1500; }
      if (duel) { unit.lane = player.lane; unit.speed *= bossProfile.speed; unit.hp = unit.maxHp = Math.round(unit.hp * growth.power * (duel.eased ? .8 : 1)); } // 많이 키운 장수도 결투가 싱겁게 끝나지 않게
      enemies.push(unit);
    }
  };
  // 일기토: 적장은 큰 공격을 미리 보여 주고(windup), 준비 중에는 밀리지 않으며, 헛치면 빈틈(stunUntil)이 난다.
  //  slash 둥글게 벤다 → 뒤로 · thrust 앞으로 길게 찌른다 → 위아래로 · rush 찌르며 달려든다 → 위아래로 · wave 땅을 친다 → 점프
  // duelStep 의 반환값이 true 면 이번 프레임에 다른 행동을 하지 않는다.
  const DUEL_SIGNS = { slash: '← 뒤로! →', thrust: '↕ 비켜!', rush: '↕ 비켜!', wave: '점프!' };
  const duelReach = (move) => (move === 'thrust' || move === 'rush' ? bossProfile.reach : bossProfile.hitRange);
  const duelNextMove = (enemy) => bossProfile.moves[(enemy.moveCount || 0) % bossProfile.moves.length];
  let clashAsked = false, duelMercyUsed = false;
  function duelHits(enemy) {
    const gap = player.x - enemy.x, laneGap = Math.abs(player.lane - enemy.lane);
    if (enemy.move === 'thrust' || enemy.move === 'rush') return gap * enemy.facing > -30 && gap * enemy.facing <= bossProfile.reach && laneGap <= 34;
    return Math.abs(gap) <= bossProfile.hitRange && laneGap <= 62 && !(enemy.move === 'wave' && player.y >= 40);
  }
  // 적장이 쓰러지기 직전이면 한 번은 버틴다. 동시에 쓰러져 지는 일이 없게.
  function duelMercy() {
    const foe = duel && player.hp <= 0 && !duelMercyUsed && enemies.find((enemy) => enemy.trueBoss);
    if (!foe || foe.hp > foe.maxHp * .035) return;
    duelMercyUsed = true; player.hp = 1; floatText('버텼다! 마지막 한 방!', player.x, player.lane - 40, '#ffe27a', 1.4);
  }
  function duelWindup(enemy, now, ms, strike) {
    enemy.action = 'attack'; enemy.actionStarted = now; enemy.actionDuration = ms * 2; enemy.actionUntil = now + ms * 2;
    enemy.strikeAt = now + ms; enemy.strikeMs = ms; enemy.strikeRun = strike;
    if (!audio.duelSign()) audio.cue(ms > 600 ? 'charge' : 'warn', .42, { rate: ms > 600 ? .8 : 1.3, fixedRate: true });
  }
  function duelStep(enemy, now, dt) {
    if (enemy.duelX != null) {
      const drop = enemy.duelHp - enemy.hp;
      enemy.x = enemy.duelX + (enemy.x - enemy.duelX) * (enemy.strikeAt ? 0 : .35);
      enemy.hitUntil = enemy.strikeAt ? 0 : Math.min(enemy.hitUntil, now + 170);
      if (drop > 0 && now < enemy.stunUntil) { const bonus = Math.round(drop); enemy.hp = Math.max(1, enemy.hp - bonus); floatText('두 배! +' + bonus, enemy.x, enemy.lane - 34, '#ffe27a', 1.25); }
    }
    if (now < enemy.rushUntil) { enemy.x += enemy.rushSpeed * dt; return true; }
    if (!clashAsked && enemy.hp <= enemy.maxHp * .5 && quizAvailable()) {
      clashAsked = true; enemy.strikeAt = 0; enemy.strikeRun = enemy.chainRun = null; enemy.chainLeft = 0; enemy.actionUntil = now;
      openQuizScroll().then(() => {
        if (ended || outro) return;
        const t = performance.now();
        enemy.stunUntil = t + 1200; enemy.attackAt = Math.max(enemy.attackAt, t + 1500);
      });
      return true;
    }
    if (enemy.strikeAt) {
      if (now < enemy.strikeAt) return true;
      const run = enemy.strikeRun, hpBefore = player.hp; enemy.strikeAt = 0; enemy.strikeRun = null;
      enemy.actionStarted = now - 220; enemy.actionDuration = 420; enemy.actionUntil = now + 200;
      const countering = now < player.counterUntil; run();
      if (outro || ended) return true;
      shake = Math.max(shake, 9); audio.cue('whooshbig', .5);
      if (enemy.move === 'rush') { enemy.rushUntil = now + 220; enemy.rushSpeed = enemy.facing * clamp((player.x - enemy.x) * enemy.facing + 210, 210, bossProfile.reach) / .22; } // 지나쳐 달려가 등을 보인다
      if (enemy.move === 'wave') {
        audio.cue('boom', .5); shake = Math.max(shake, 14);
        for (const dir of [-1, 1]) shockwaves.push({ x: enemy.x + dir * bossProfile.hitRange, lane: enemy.lane, dir, speed: 560, life: 1.1, max: 1.1, color: bossProfile.glow, hit: player.hp < hpBefore });
      }
      const dodged = player.hp === hpBefore, countered = countering && !player.counterUntil;
      if (enemy.chainLeft > 0 && !countered) {
        // 이어 치기: 몸을 돌려 다시 겨눈다. 빈틈은 마지막 한 번이 빗나갔을 때만 난다.
        enemy.chainLeft -= 1; enemy.chainRun = run;
        return true;
      }
      if (countered) enemy.stunUntil = now + bossProfile.breather + 300;
      else if (dodged) enemy.stunUntil = now + bossProfile.breather;
      if (now < enemy.stunUntil) floatText('빈틈!', enemy.x, enemy.lane - 60, '#ffe27a', 1.5);
      return true;
    }
    if (enemy.chainRun) {
      if (now < enemy.actionUntil) return true;
      const run = enemy.chainRun; enemy.chainRun = null;
      enemy.facing = player.x >= enemy.x ? 1 : -1; enemy.lane += clamp(player.lane - enemy.lane, -80, 80);
      duelWindup(enemy, now, bossProfile.chainWindup, run); enemy.attackAt = Math.max(enemy.attackAt, enemy.strikeAt + bossProfile.gap * diff.cooldown);
      return true;
    }
    return now < enemy.stunUntil;
  }
  // 큰 공격 예고: 닿는 자리를 발밑에 붉게 채우고(몸보다 뒤), 머리 위에 피하는 법을 쓴다(몸보다 앞). 빈틈일 때는 별이 돈다.
  function drawDuelZone(enemy, floorAt, now) {
    if (!enemy.strikeAt) return;
    const x = enemy.x - cameraX, baseY = floorAt - 10, big = 1 / duelZoom();
    ctx.save(); ctx.lineJoin = 'round';
    const fill = clamp(1 - (enemy.strikeAt - now) / enemy.strikeMs, 0, 1), reach = duelReach(enemy.move), straight = enemy.move === 'thrust' || enemy.move === 'rush';
    const zone = (size) => {
      ctx.beginPath();
      if (straight) { const tip = x + enemy.facing * reach * size; ctx.moveTo(x, baseY - 29); ctx.lineTo(tip - enemy.facing * 34 * size, baseY - 29); ctx.lineTo(tip, baseY + 5); ctx.lineTo(tip - enemy.facing * 34 * size, baseY + 39); ctx.lineTo(x, baseY + 39); ctx.closePath(); }
      else ctx.ellipse(x, baseY + 5, reach * size, 62 * size, 0, 0, Math.PI * 2);
    };
    ctx.fillStyle = 'rgba(255,40,20,.34)'; zone(1); ctx.fill();
    ctx.fillStyle = 'rgba(255,60,30,.55)'; zone(Math.max(.02, fill)); ctx.fill();
    ctx.strokeStyle = '#ffe2c8'; ctx.lineWidth = 4 * big; zone(1); ctx.stroke();
    ctx.restore();
  }
  function drawDuelSign(enemy, baseY, now) {
    const x = enemy.x - cameraX, headY = baseY - Math.min(448, height * .67) * .98, big = 1 / duelZoom();
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    if (enemy.strikeAt) {
      const fill = clamp(1 - (enemy.strikeAt - now) / enemy.strikeMs, 0, 1);
      ctx.font = `900 ${Math.round((38 + fill * 12) * (big > 1 ? 1.15 : 1))}px ${CANVAS_IMPACT_FONT}`; ctx.strokeStyle = '#3a0a04'; ctx.lineWidth = 10; ctx.fillStyle = fill > .55 ? '#ffe27a' : '#ff6a48';
      // 넓은 화면에서는 양옆 위 글 상자에 가리지 않게 가운데 쪽에 쓴다.
      const half = ctx.measureText(DUEL_SIGNS[enemy.move]).width / 2 + 12, view = width * big, low = (width < 700 ? 0 : view * .3) + half, high = view * (width < 700 ? 1 : height < 500 ? .59 : .7) - half, textX = clamp(x, low, high);
      ctx.strokeText(DUEL_SIGNS[enemy.move], textX, headY - 10); ctx.fillText(DUEL_SIGNS[enemy.move], textX, headY - 10);
    } else if (now < enemy.stunUntil) {
      ctx.font = `900 ${Math.round(26 * big)}px ${CANVAS_IMPACT_FONT}`; ctx.strokeStyle = 'rgba(40,20,5,.85)'; ctx.lineWidth = 5; ctx.fillStyle = '#ffe27a';
      for (let star = 0; star < 3; star++) { const a = now * .008 + star * Math.PI * 2 / 3; ctx.strokeText('★', x + Math.cos(a) * 46 * big, headY + 22 + Math.sin(a) * 12); ctx.fillText('★', x + Math.cos(a) * 46 * big, headY + 22 + Math.sin(a) * 12); }
    }
    ctx.restore();
  }
  // 적장 등장 0.9초: 북 → 0.45초 포효와 쿵 → 0.6초 병사들이 화면 밖에서 뒤따라 나온다.
  function advanceIntro(now, bounds) {
    const t = now - intro.at, boss = intro.boss;
    if (!intro.roared && t >= 450) {
      intro.roared = true;
      boss.action = 'attack'; boss.actionStarted = now; boss.actionDuration = 450; boss.actionUntil = now + 450;
      audio.cue('roar', .66, { rate: .9, fixedRate: true, wet: .14 }); audio.cue('thud', .6, { rate: .86 });
      shake = Math.max(shake, 15); colorFlash = Math.max(colorFlash, .12);
      impacts.push({ x: boss.x, y: ground() + boss.lane, heavy: true, defeated: true, color: bossProfile.glow, style: 'crack', life: .8, max: .8 });
      for (let i = 0; i < Math.round(26 * q()); i++) dust.push({ x: boss.x + (Math.random() - .5) * 150, y: ground() + boss.lane - Math.random() * 18, vx: (Math.random() - .5) * 420, vy: -50 - Math.random() * 190, life: .3 + Math.random() * .45, max: .75, color: i % 3 ? '#c99a63' : bossProfile.glow, element: 'mist', size: 4 + Math.random() * 7 });
    }
    if (intro.guards.length && t >= 600) {
      const home = player.x - width * .34;
      for (const guard of intro.guards) {
        guard.x = guard.facing < 0 ? Math.max(guard.x, home + width + 90 + Math.random() * 160) : Math.min(guard.x, home - 90);
        guard.attackAt = now + 700 + Math.random() * 650; constrainEnemy(guard, bounds);
      }
      enemies.push(...intro.guards); intro.guards = [];
    }
    if (t >= 900 && !intro.guards.length) intro = null;
  }
  spawnWave();

  function addSlash(type, attackStep = 1) {
    const musou = type === 'musou', burst = musou || type === 'special' || type === 'whirlwind', heavy = type !== 'attack';
    const defaultKind = type === 'dash' || type === 'mountedThrust' ? 'thrust'
      : type === 'heavy' ? (weaponStyle === 'spear' ? 'thrust' : 'overhead')
      : ['musou', 'special', 'whirlwind'].includes(type) ? 'spin'
      : weaponStyle === 'spear' ? (attackStep === 3 ? 'wide' : 'thrust')
      // 장극은 긴 호로 전방을 가르고, 대부는 느리지만 바닥을 울린다.
      : weaponStyle === 'halberd' ? (attackStep === 3 ? 'wide' : attackStep === 2 ? 'reverse' : 'sweep')
      : weaponStyle === 'maul' ? (attackStep === 3 ? 'wide' : 'overhead')
      : weaponStyle === 'sword' ? (attackStep === 3 ? 'thrust' : attackStep === 2 ? 'reverse' : 'sweep')
      // 봉술 — 좌우로 후려치다 3타째에 빙 돌린다.
      : weaponStyle === 'staff' ? (attackStep === 3 ? 'spin' : attackStep === 2 ? 'reverse' : 'sweep')
      : weaponStyle === 'dual' ? (attackStep === 2 ? 'reverse' : attackStep === 3 ? 'wide' : 'sweep')
      : weaponStyle === 'fan' ? (attackStep === 1 ? 'sweep' : attackStep === 2 ? 'wide' : 'spin')
      // 구치정파는 일반 호가 아니라 세 갈래 갈퀴 궤적을 쓴다.
      : weaponStyle === 'rake' ? (attackStep === 2 ? 'overhead' : attackStep === 3 ? 'wide' : 'rake')
      : weaponStyle === 'crescent' ? (attackStep === 2 ? 'thrust' : attackStep === 3 ? 'spin' : 'sweep')
      : weaponStyle === 'monkstaff' ? (attackStep === 2 ? 'wide' : attackStep === 3 ? 'spin' : 'overhead')
      : attackStep === 2 ? 'reverse' : attackStep === 3 ? 'wide' : 'sweep';
    const kind = type === 'dash' ? dashTechnique.kind : type === 'mountedCharge' ? 'thrust' : MOUNTED_MOVES[type] ? MOUNTED_MOVES[type].kind : combatProfile.kinds?.[type === 'attack' ? attackStep : type] || defaultKind;
    const theme = type === 'dash' || type === 'mountedCharge' ? dashTechnique.theme : type === 'mountedStomp' ? 'earth' : musou ? combatProfile.musouTheme : type === 'special' ? combatProfile.specialTheme : type === 'whirlwind' ? combatProfile.whirlwindTheme : combatProfile.attackTheme;
    const palettes = {
      water: ['#07364f', '#21bce8', '#dffbff'],
      jade: ['#073f38', '#35d6a2', '#e8fff4'],
      flame: ['#65150f', '#ff5c26', '#ffe995'],
      thunder: ['#26134f', '#9b63ff', '#fff0ff'],
      lightning: ['#06435c', '#51dfff', '#ffffff'],
      storm: ['#073f50', '#20e0cf', '#e8ffff'],
      inferno: ['#691407', '#ff3d15', '#fff0a0'],
      solar: ['#622b08', '#ffb51b', '#fffbd2'],
      cloud: ['#6e3d0d', '#ffc95e', '#fff9dc'],
      earth: ['#3c2414', '#b97034', '#ffe0a0'],
    };
    // 두루마리 무기 단계: 기본 베기·강공·돌진 궤적은 단계 색(은빛→푸른빛→금빛→불꽃)으로 바뀌고 커진다.
    // 필살기·무쌍은 장수 고유 색을 지키고 단계 색 궤적을 한 겹 더 얹는다.
    const quizWeapon = quizInfo(), quizRecolor = quizWeapon.palette && !burst;
    const palette = quizRecolor ? quizWeapon.palette : palettes[theme] || palettes.solar;
    const element = theme === 'cloud' ? 'mist' : ['flame', 'inferno', 'solar'].includes(theme) ? 'ember' : theme === 'water' ? 'droplet' : theme === 'jade' || theme === 'storm' ? 'leaf' : 'shard';
    const count = musou ? 4 : type === 'special' ? 4 : type === 'whirlwind' ? 3 : kind === 'spin' || kind === 'wide' ? 3 : heavy || kind === 'thrust' ? 2 : 2;
    const max = musou ? .66 : type === 'special' ? .60 : type === 'whirlwind' ? .56 : kind === 'spin' ? .54 : kind === 'wide' ? .46 : heavy ? .42 : .34;
    // 쌍고검은 칼이 짧다 — 호를 작게 그려야 "단검 두 자루"로 읽힌다.
    const baseScale = weaponStyle === 'dual' && type === 'attack' ? .78 : weaponStyle === 'fan' && type === 'attack' ? 1.12 : 1;
    const scale = baseScale * growth.effectScale * quizWeapon.effect;
    // 말 위 필살기·무쌍은 기수가 앞으로 내달리므로 궤적도 함께 따라간다.
    const ride = player.mounted && !!MOUNTED_SURGE[type];
    for (let layer = 0; layer < count; layer++) {
      effects.push({ x: player.x + player.facing * (kind === 'thrust' ? 155 : burst ? 120 : 92), y: ground() + player.lane - player.y - (player.mounted ? 190 : kind === 'overhead' ? 148 : 132), facing: player.facing, heavy, musou: burst, kind, theme, palette, scale, seed: Math.random() * 20, layer, life: max + layer * .045, max: max + layer * .045, ride });
    }
    // 단계 색 덧궤적: 필살기·무쌍(고유 색 유지)과 4단계(불꽃, 한 겹 더 크게).
    if (quizWeapon.palette && (burst || quizWeapon.tier >= 4)) {
      const extraLife = max + count * .045;
      effects.push({ x: player.x + player.facing * (kind === 'thrust' ? 155 : burst ? 120 : 92), y: ground() + player.lane - player.y - (player.mounted ? 190 : kind === 'overhead' ? 148 : 132), facing: player.facing, heavy, musou: burst, kind, theme: quizWeapon.tier >= 4 ? 'flame' : theme, palette: quizWeapon.palette, scale: scale * 1.1, seed: Math.random() * 20, layer: count, life: extraLife, max: extraLife, ride });
    }
    if (heroId === 'honghaier' && ['special', 'musou'].includes(type)) {
      const fireLayers = musou ? 3 : 2;
      for (let layer = 0; layer < fireLayers; layer++) {
        effects.push({ x: player.x + player.facing * (104 + layer * 36), y: ground() + player.lane - player.y - (player.mounted ? 190 : 136), facing: player.facing, heavy: true, musou, kind: 'samadhi', theme: 'inferno', palette: palettes.inferno, scale: growth.effectScale * (1 + layer * .16), seed: Math.random() * 20, layer, life: .78 + layer * .10, max: .78 + layer * .10 });
      }
    }
    // 쌍고검 3타째: 두 칼이 교차하는 X자 베기 — 반대 방향 호를 하나 더 얹는다.
    if (weaponStyle === 'dual' && type === 'attack' && attackStep === 3) {
      effects.push({ x: player.x + player.facing * 92, y: ground() + player.lane - player.y - 132, facing: player.facing, heavy, musou: false, kind: 'reverse', theme: 'jade', palette: palettes.jade, scale: .7, seed: Math.random() * 20, layer: 0, life: max * .92, max: max * .92 });
    }
    // 파편이 튀는 방향도 공격마다 달라야 한다. 찌르기는 앞으로 쏟아지고,
    // 내리찍기는 바닥에서 위로 튀고, 회전기는 사방으로 퍼진다.
    const sparks = Math.round((burst ? 74 : kind === 'wide' || kind === 'spin' ? 52 : heavy ? 42 : 26) * q() * growth.effectScale);
    const baseY = ground() + player.lane;
    for (let i = 0; i < sparks; i++) {
      let sx, sy, svx, svy;
      if (kind === 'thrust') {
        // 앞으로 길게 뻗는 좁은 원뿔
        const reach = 60 + Math.random() * 330;
        sx = player.x + player.facing * reach; sy = baseY - 120 - (Math.random() - .5) * 62;
        svx = player.facing * (240 + Math.random() * 460); svy = (Math.random() - .5) * 130;
      } else if (kind === 'overhead') {
        // 착지 지점에서 바닥을 때리고 위로 튄다
        sx = player.x + player.facing * (40 + Math.random() * 190); sy = baseY - Math.random() * 34;
        svx = (Math.random() - .5) * 460; svy = -180 - Math.random() * 400;
      } else if (kind === 'spin' || musou) {
        // 사방 방사
        const a = Math.random() * Math.PI * 2, sp = 130 + Math.random() * 400;
        sx = player.x + Math.cos(a) * 60; sy = baseY - 110 + Math.sin(a) * 55;
        svx = Math.cos(a) * sp; svy = Math.sin(a) * sp * .7 - 60;
      } else {
        // 베기 — 칼이 지나간 호를 따라 흩어진다
        sx = player.x + player.facing * (55 + Math.random() * (kind === 'wide' ? 260 : 190));
        sy = baseY - 24 - Math.random() * 155;
        svx = player.facing * (90 + Math.random() * 330) + (Math.random() - .5) * 85;
        svy = -65 - Math.random() * 300;
      }
      dust.push({ x: sx, y: sy, vx: svx, vy: svy, life: .38 + Math.random() * .58, max: .96, color: palette[i % 5 === 0 ? 2 : 1], glow: true, element, rotation: Math.random() * Math.PI * 2, spin: (Math.random() - .5) * 11, size: 3 + Math.random() * 8 });
    }
    colorFlash = Math.max(colorFlash, burst ? .19 : kind === 'wide' || heavy ? .11 : .055);
  }

  function addImpact(x, lane, heavy = false, defeated = false) {
    const max = defeated ? .62 : heavy ? .46 : .34;
    const color = combatProfile.hitColor;
    impacts.push({ x, y: ground() + lane - (defeated ? 118 : 128), heavy, defeated, color, style: combatProfile.impactStyle, life: max, max });
    // 강공격·격파는 땅에도 흔적이 남아야 무게가 실린다.
    if (heavy || defeated) impacts.push({ x, y: ground() + lane, heavy, defeated, color, style: 'crack', life: max * 1.5, max: max * 1.5 });
    const count = Math.round((defeated ? 30 : heavy ? 22 : 14) * q());
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI * (.08 + Math.random() * .84), speed = 120 + Math.random() * (defeated ? 360 : 250);
      dust.push({ x, y: ground() + lane - 115 + Math.random() * 30, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: .32 + Math.random() * .5, max: .82, color: i % 4 === 0 ? '#fff4c2' : i % 2 ? '#ef9b42' : '#dbe9df', glow: true, spark: true });
    }
    colorFlash = Math.max(colorFlash, defeated ? .22 : heavy ? .13 : .07);
  }
  function releaseGrab(enemy, thrown = false) {
    if (!enemy) return;
    enemy.grabbed = false;
    if (thrown) { enemy.x += player.facing * 210; enemy.lane += 18; enemy.hitUntil = performance.now() + 520; }
    player.grab = null; player.grabHits = 0;
  }

  function fireArrow(now, charged = false, damageScale = 1) {
    const pushArrow = (arrow) => arrows.push({ ...arrow, damage: (arrow.damage ?? 43) * damageScale, charged, pierce: (arrow.pierce || 0) + (charged ? 1 : 0) + quizInfo().pierce });
    const candidates = enemies.filter((enemy) => !enemy.deadAt && !enemy.grabbed && Math.sign(enemy.x - player.x) === player.facing && Math.abs(enemy.x - player.x) < 1150);
    const target = candidates.sort((a, b) => Math.abs(a.x - player.x) + Math.abs(a.lane - player.lane) * 2.2 - (Math.abs(b.x - player.x) + Math.abs(b.lane - player.lane) * 2.2))[0];
    // 화면에 그리는 활 효과와 똑같은 손 앵커에서 화살을 생성한다.
    const anchor = bowAnchor();
    const enemyDrawH = Math.min(300, height * .47);
    if (familyRanged) {
      const projectile = familyProjectile(heroId, player, target, standingHeroHeight(1 + player.lane * .0014), enemyDrawH, now);
      pushArrow({ ...projectile, pierce: growth.pierce });
      audio.swing(charged, combatProfile.audioStyle);
      return;
    }
    if (heroId === 'erlangshen') {
      // 탄궁은 화살이 아닌 빛 탄환. 기존 차지·관통·성장 계산은 그대로 쓴다.
      const speed = 1180, launchHeight = anchor.height;
      const travel = (target ? Math.max(170, Math.abs(target.x - player.x)) : 820) / speed;
      const targetLane = target?.lane ?? player.lane, targetHeight = target ? enemyDrawH * .56 : launchHeight * .82;
      pushArrow({ kind: 'pellet', x: player.x + player.facing * anchor.launch, lane: player.lane, height: launchHeight, vx: player.facing * speed, laneV: (targetLane - player.lane) / travel, vz: (targetHeight - launchHeight + 260 * travel * travel) / travel, life: 1.35, max: 1.35, hit: false, trailAt: now, phase: Math.random() * Math.PI * 2, color: combatProfile.arrowColor, pierce: growth.pierce });
      audio.bow();
      return;
    }
    if (heroId === 'honghaier') {
      // 홍해아는 활 대신 삼매진화탄을 쏜다. 차지·관통·성장 규칙은
      // 공통 원거리 계층을 그대로 사용해 다른 장수와 조작 감각을 맞춘다.
      const speed = 1080, launchHeight = anchor.height * .90;
      const distance = target ? Math.max(170, Math.abs(target.x - player.x)) : 790, travel = distance / speed;
      const targetLane = target?.lane ?? player.lane, targetHeight = target ? enemyDrawH * .54 : launchHeight * .80;
      pushArrow({ kind: 'samadhi', x: player.x + player.facing * anchor.launch, lane: player.lane, height: launchHeight, vx: player.facing * speed, laneV: (targetLane - player.lane) / travel, vz: (targetHeight - launchHeight + 230 * travel * travel) / travel, life: 1.24, max: 1.24, hit: false, trailAt: now, phase: Math.random() * Math.PI * 2, color: '#ff5b28', damage: 56, pierce: growth.pierce });
      audio.swing(true, 'spear');
      impacts.push({ x: player.x + player.facing * anchor.launch, lane: player.lane, y: ground() + player.lane - launchHeight, life: .34, max: .34, heavy: true, defeated: false, color: '#ff5b28', style: 'burst' });
      for (let i = 0; i < 28; i++) dust.push({ x: player.x + player.facing * anchor.launch, y: ground() + player.lane - launchHeight + (Math.random() - .5) * 42, vx: player.facing * (100 + Math.random() * 290), vy: (Math.random() - .5) * 190, life: .24 + Math.random() * .48, max: .72, color: i % 4 ? '#ff5b28' : '#fff0a2', glow: true, element: 'ember', rotation: Math.random() * 6.28 });
      return;
    }
    if (rangedStyle === 'fan') {
      const ironFan = heroId === 'tieshangongzhu', fanColor = ironFan ? '#ff9a55' : heroId === 'wukong' ? '#8fe6a2' : heroId === 'luxun' ? '#a8d978' : heroId === 'diaochan' ? '#ffb3d1' : '#9edfff';
      const speed = ironFan ? 1100 : 1040, launchHeight = anchor.height * .92, distance = target ? Math.max(180, Math.abs(target.x - player.x)) : 760, travel = distance / speed;
      const targetLane = target?.lane ?? player.lane, targetHeight = target ? enemyDrawH * .56 : launchHeight * .80;
      pushArrow({ kind: 'fan', x: player.x + player.facing * anchor.launch, lane: player.lane, height: launchHeight, vx: player.facing * speed, laneV: (targetLane - player.lane) / travel, vz: (targetHeight - launchHeight + 220 * travel * travel) / travel, life: 1.18, max: 1.18, hit: false, trailAt: now, phase: Math.random() * Math.PI * 2, color: fanColor, damage: ironFan ? 64 : 58, pierce: growth.pierce });
      audio.fan();
      impacts.push({ x: player.x + player.facing * anchor.launch, lane: player.lane, y: ground() + player.lane - launchHeight, life: .30, max: .30, heavy: true, defeated: false, color: fanColor, style: ironFan ? 'burst' : 'cloud' });
      for (let i = 0; i < 26; i++) dust.push({ x: player.x + player.facing * anchor.launch, y: ground() + player.lane - launchHeight + (Math.random() - .5) * 44, vx: player.facing * (90 + Math.random() * 260), vy: (Math.random() - .5) * 160, life: .24 + Math.random() * .42, max: .66, color: i % 3 ? fanColor : '#fff2c7', glow: true, element: ironFan ? 'ember' : i % 2 ? 'droplet' : 'shard' });
      return;
    }
    if (rangedStyle === 'ring' || rangedStyle === 'lasso') {
      const isRing = rangedStyle === 'ring', speed = isRing ? 1120 : 930, launchHeight = anchor.height * .94;
      const distance = target ? Math.max(170, Math.abs(target.x - player.x)) : 790, travel = distance / speed;
      const targetLane = target?.lane ?? player.lane, targetHeight = target ? enemyDrawH * .55 : launchHeight * .82;
      const color = isRing ? '#ffc76d' : '#ff667f';
      pushArrow({ kind: rangedStyle, x: player.x + player.facing * anchor.launch, lane: player.lane, height: launchHeight, vx: player.facing * speed, laneV: (targetLane - player.lane) / travel, vz: (targetHeight - launchHeight + 240 * travel * travel) / travel, life: 1.28, max: 1.28, hit: false, trailAt: now, phase: Math.random() * Math.PI * 2, color, damage: isRing ? 52 : 46, pierce: growth.pierce });
      audio.swing(isRing, 'dual');
      impacts.push({ x: player.x + player.facing * anchor.launch, lane: player.lane, y: ground() + player.lane - launchHeight, life: .26, max: .26, heavy: isRing, defeated: false, color, style: isRing ? 'crescent' : 'ribbon' });
      for (let i = 0; i < 22; i++) dust.push({ x: player.x + player.facing * anchor.launch, y: ground() + player.lane - launchHeight + (Math.random() - .5) * 30, vx: player.facing * (70 + Math.random() * 220), vy: (Math.random() - .5) * 130, life: .20 + Math.random() * .36, max: .56, color: i % 4 ? color : '#fff2c7', glow: true, element: isRing ? 'shard' : 'droplet', rotation: Math.random() * 6.28 });
      return;
    }
    // 황충은 활 자체가 정체성이다 — 다른 장수보다 빠르고 강하고 한 명을 더 뚫는다.
    const masterArcher = ['huangzhong','taishici','lvbu'].includes(heroId);
    const speed = masterArcher ? 1400 : 1180, launchHeight = anchor.height, distance = target ? Math.max(170, Math.abs(target.x - player.x)) : 820, travel = distance / speed;
    const targetLane = target?.lane ?? player.lane, targetHeight = target ? enemyDrawH * .56 : launchHeight * .82;
    pushArrow({ x: player.x + player.facing * anchor.launch, lane: player.lane, height: launchHeight, vx: player.facing * speed, laneV: (targetLane - player.lane) / travel, vz: (targetHeight - launchHeight + (masterArcher ? 190 : 260) * travel * travel) / travel, life: 1.35, max: 1.35, hit: false, trailAt: now, phase: Math.random() * Math.PI * 2, color: combatProfile.arrowColor, damage: masterArcher ? 62 : undefined, pierce: growth.pierce + (masterArcher ? 1 : 0) });
    audio.bow();
    impacts.push({ x: player.x + player.facing * anchor.launch, lane: player.lane, y: ground() + player.lane - launchHeight, life: .24, max: .24, heavy: false, defeated: false, color: combatProfile.arrowColor, style: combatProfile.impactStyle });
    for (let i = 0; i < 18; i++) dust.push({ x: player.x + player.facing * anchor.launch, y: ground() + player.lane - launchHeight + (Math.random() - .5) * 16, vx: -player.facing * (45 + Math.random() * 150), vy: (Math.random() - .5) * 90, life: .18 + Math.random() * .32, max: .50, color: i % 3 ? combatProfile.arrowColor : '#fff6c7', glow: true, element: i % 2 ? 'shard' : 'droplet' });
  }

  function beginAttack(type, now, { charged = false } = {}) {
    if (now < player.actionUntil) return;
    if (type === 'musou' && player.rage < 100) { showBanner(hudRoot, '무쌍 기운 부족', Math.floor(player.rage) + ' / 100', 950); return; }
    if (type === 'dash' && now < player.dashReady) { showBanner(hudRoot, '돌진 재사용 대기', Math.ceil((player.dashReady - now) / 1000) + '초', 950); return; }
    if (type === 'mountedCharge' && now < player.dashReady) { showBanner(hudRoot, '돌격 준비 중', ((player.dashReady - now) / 1000).toFixed(1) + '초', 700); return; }
    if (type === 'whirlwind' && now < player.whirlwindReady) { showBanner(hudRoot, '선풍참 재사용 대기', Math.ceil((player.whirlwindReady - now) / 1000) + '초', 950); return; }
    if (type === 'whirlwind' && player.rage < 25) { showBanner(hudRoot, '선풍참 기운 부족', Math.floor(player.rage) + ' / 25', 950); return; }
    if (type === 'counter' && now < player.counterReady) { showBanner(hudRoot, '반격 재사용 대기', Math.ceil((player.counterReady - now) / 1000) + '초', 950); return; }
    if (type === 'special') {
      if (player.hp <= 12) { showBanner(hudRoot, '필살기 체력 부족', '체력 13 이상에서 사용할 수 있습니다', 1050); return; }
      player.hp -= duel ? 3 : 8; player.invulnerableUntil = now + 980; // 비무대에는 고기가 없어 필살기 값을 낮춘다
    }
    if (type === 'counter') {
      player.counterReady = now + 3200; player.counterUntil = now + 620;
      player.action = 'counter'; player.actionStarted = now; player.actionDuration = 620; player.actionUntil = now + 620; player.hitDone = true;
      audio.startMusic(); if (heroId === 'taeo' || heroId === 'jaei') audio.skillCry('counter'); else audio.shout(false); return;
    }
    if (type === 'dash') {
      releaseGrab(player.grab);
      const direction = input.axis();
      if (Math.abs(direction) > .22) player.facing = Math.sign(direction);
      player.dashCooldownScale = growth.cooldown;
      player.dashReachScale = heroTuning.reach;
      startDashState(player, dashTechnique, now);
      player.dashCooldownTotal = dashTechnique.cooldown * growth.cooldown;
      player.invulnerableUntil = Math.max(player.invulnerableUntil, now + 180);
      showBanner(hudRoot, dashTechnique.name, dashTechnique.tip, 950);
      floatText(dashTechnique.name, player.x, player.lane, dashTechnique.color, 1.15);
    }
    if (type === 'mountedCharge') {
      // 기마 돌격: 고정 거리를 질주하며 길 위의 적을 모두 들이받는다. 질주 중에는 맞지 않는다.
      const direction = input.axis();
      if (Math.abs(direction) > .22) player.facing = Math.sign(direction);
      startMountedCharge(player, now, growth.cooldown);
      showBanner(hudRoot, mountStyle.charge + '!', '말을 달려 적진을 뚫어요', 800);
      floatText(mountStyle.charge + '!', player.x, player.lane, '#ffd36a', 1.22);
      audio.mountEvent(mountKind, 'mount');
      mountTransition('charge', player.x, player.lane, player.facing, false);
      shake = Math.max(shake, 6);
    } else if (MOUNTED_MOVES[type]) {
      floatText((type === 'mountedStomp' ? mountStyle.stomp : MOUNTED_MOVES[type].name.replace(/^말 위 /, '')) + '!', player.x, player.lane - 30, '#ffe6a6', type === 'mountedStomp' ? 1.08 : .9);
    }
    if (type === 'whirlwind') { player.whirlwindReady = now + 4200 * growth.cooldown; player.rage = Math.max(0, player.rage - 25); }
    if (player.grab && type === 'heavy') type = 'throw';
    else if (player.grab && type === 'attack') type = 'grab';
    const heavy = ['heavy', 'throw', 'special', 'dash', 'whirlwind', 'mountedThrust', 'mountedSweep', 'mountedStomp', 'mountedCharge'].includes(type), musou = type === 'musou';
    if (musou) { const move = callouts.musou; player.rage = 0; player.invulnerableUntil = now + 1120; audio.specialCry(true, combatProfile.musouTheme); showBanner(hudRoot, move.name, move.cry); floatText(move.name, player.x, player.lane, combatProfile.hitColor, 1.34); }
    else if (type === 'special') { const move = callouts.special; audio.specialCry(false, combatProfile.specialTheme); showBanner(hudRoot, move.name, move.cry); floatText(move.name, player.x, player.lane, combatProfile.hitColor, 1.24); }
    else if (type === 'whirlwind') { audio.musou(false); audio.shout(true); }
    else if (type !== 'ranged') {
      audio.swing(heavy, combatProfile.audioStyle || weaponStyle);
      if (type === 'dash') audio.dashCry();
      // 기마 기술은 이름 음성이 없다. 기존 함성만 재사용한다(돌격·짓밟기는 큰 함성).
      else if (type === 'mountedCharge' || type === 'mountedStomp') audio.shout(true);
      else if (!['taeo', 'jaei'].includes(heroId) || type === 'mountedThrust') {
        if (type === 'heavy' || isMountedAction(type)) audio.shout(false);
        else if (type === 'attack' && Math.random() < .24) audio.shout(false);
      }
    }
    const duration = musou ? 980 : type === 'whirlwind' ? 720 : type === 'special' ? 900 : type === 'ranged' ? 640 : type === 'dash' ? dashTechnique.duration : type === 'mountedCharge' ? MOUNTED_CHARGE.duration : MOUNTED_MOVES[type] ? MOUNTED_MOVES[type].duration : type === 'throw' ? 560 : heavy ? 510 : lightAttackMs;
    if (type === 'attack') player.attackStep = (now < player.comboUntil ? player.comboStep % 3 : 0) + 1;
    if ((heroId === 'taeo' || heroId === 'jaei') && !['dash', 'special', 'musou'].includes(type) && (type !== 'attack' || player.attackStep === 1)) audio.skillCry(type);
    cameraKick = Math.max(cameraKick, musou || type === 'special' ? .085 : type === 'whirlwind' ? .065 : type === 'mountedCharge' || type === 'mountedStomp' ? .05 : type === 'heavy' || type === 'dash' || type === 'mountedSweep' || (type === 'attack' && player.attackStep === 3) ? .038 : .012);
    player.action = type; player.rangedCharged = type === 'ranged' && charged; player.actionStarted = now; player.actionDuration = duration; player.actionUntil = now + duration; player.hitDone = false;
    player.familyTechnique = startFamilyTechnique(heroId, type, now);
    if (heroId === 'wukong' && ['special', 'musou'].includes(type)) {
      const cloneCount = musou ? 6 : 4;
      for (let i = 0; i < cloneCount; i++) {
        const side = i % 2 ? 1 : -1, rank = Math.floor(i / 2) + 1;
        afterimages.push({ clone: true, x: player.x + side * (62 + rank * 42), lane: player.lane + (i % 3 - 1) * 36, y: player.y, mounted: false, ranged: false, frame: i % 2 ? 2 : 3, facing: side > 0 ? player.facing : -player.facing, life: .68 + rank * .08, max: .68 + rank * .08 });
      }
    }
    player.combo = now < player.comboUntil ? player.combo + 1 : 1; player.comboStep = (player.comboStep % 3) + 1; player.comboUntil = now + 1150;
    if (type !== 'ranged' && !player.familyTechnique) addSlash(type, player.attackStep);
  }
  // 난이도의 rage 배수가 정의만 되고 여태 안 붙어 있었다 — 수련은 무쌍이
  // 빨리 차야 이야기 진행이 편하고, 사지는 천천히 차야 아껴 쓰게 된다.
  // byHit: 적(상자)을 맞혀서 얻은 기운. 역전 기회의 1.5배는 여기에만 붙는다. 한 번 찰 때까지 덤은 많아야 33이라
  // 두루마리 정답 보상(+50)보다 늘 작다.
  function gainRage(amount, byHit = true) {
    const before = player.rage;
    player.rage = Math.min(100, before + amount * diff.rage * (byHit && crisis && comeback === 1 ? 1.5 : 1));
    if (byHit) comboHit = player.combo;
    if (before < 100 && player.rage >= 100) { if (comeback === 1) comeback = 2; audio.cue('charge', .40); }
  }
  // 5·10·20·30 연속에서만 크게 반응한다.
  function refreshCombo() {
    if (player.combo < comboHit) { comboHit = 0; comboTier = 0; }
    bestCombo = Math.max(bestCombo, comboHit);
    const tier = COMBO_STEPS.filter((step) => comboHit >= step).length;
    if (tier <= comboTier) return;
    comboTier = tier; playerHud.comboUp(tier);
    audio.cue('combo', .46, { rate: [1, 1.06, 1.12, 1.18][tier - 1], fixedRate: true });
  }
  function refreshCrisis(now) {
    if (heartbeat && now >= heartbeat.at) {
      for (const offset of [0, .2]) audio.cue('thud', offset ? .5 : .66, { delay: offset, rate: .84, fixedRate: true });
      heartbeat = heartbeat.left > 1 ? { at: now + 850, left: heartbeat.left - 1 } : null;
    }
    const ratio = player.hp / player.maxHp;
    if (!crisis && ratio < .25 && !outro) {
      crisis = true; playerHud.setCrisis(true);
      if (!crisisWarned) {
        // 경고 한 번, 심장처럼 쿵쿵 세 번. 전투당 한 번만 울린다.
        crisisWarned = true; comeback = 1; heartbeat = { at: now + 450, left: 3 }; audio.cue('warn', .5);
        showBigTitle(hudRoot, '역전 기회!', 'is-chance', '적을 맞힐수록 무쌍이 빨리 차요');
      }
    } else if (crisis && ratio > .35) { crisis = false; if (comeback === 1) comeback = 2; playerHud.setCrisis(false); }
  }
  function rewardKoHeal() {
    if (!growth.koHeal) return;
    const amount = Math.max(1, Math.round(player.maxHp * growth.koHeal));
    player.hp = Math.min(player.maxHp, player.hp + amount);
    floatText(`+${amount}`, player.x, player.lane, '#76e1b4', .92);
  }

  function resolveFamilyTechnique(now) {
    const state = player.familyTechnique;
    if (!state || player.action !== state.action || player.actionStarted !== state.started) return;
    for (const pulse of familyTechniquePulses(state, now)) {
      const targets = familyTechniqueTargets(pulse, player, enemies);
      const baseDamage = familyPulseDamage(pulse, quizDamage(pulse.budget * heroTuning.power, now < player.weaponBoost ? 18 : 0, quizSteps));
      const color = familyRanged.color;
      if (['swarm', 'hat-trick'].includes(pulse.mode)) {
        const target = targets.length ? targets[pulse.index % targets.length] : null;
        const shot = familyProjectile(heroId, player, target, standingHeroHeight(1 + player.lane * .0014), Math.min(300, height * .47), now);
        arrows.push({ ...shot, familyTechnique: true, final: pulse.final, damage: baseDamage / heroTuning.arrow,
          homingTarget: pulse.mode === 'swarm' ? target : null, charged: false, pierce: 0 });
        audio.swing(pulse.final, combatProfile.audioStyle);
      } else {
        effects.push({ familyTechnique: true, mode: pulse.mode, x: player.x, lane: player.lane,
          facing: player.facing, range: pulse.range, color, final: pulse.final, life: .42, max: .42 });
        for (const enemy of targets) {
          const critical = growth.critChance > 0 && Math.random() < growth.critChance;
          const damage = Math.round(baseDamage * (critical ? 1.65 : 1));
          enemy.hp = Math.max(0, enemy.hp - damage);
          enemy.hitUntil = Math.max(enemy.hitUntil || 0, now + (pulse.final ? 350 : 150));
          if (pulse.mode === 'bubble') enemy.familyBindUntil = Math.max(enemy.familyBindUntil || 0, now + (enemy.boss ? 140 : pulse.final ? 700 : 420));
          const direction = pulse.mode === 'bubble' ? Math.sign(enemy.x - player.x) || player.facing : player.facing;
          enemy.x += direction * (pulse.final ? pulse.mode === 'kick' ? 110 : 35 : 8);
          constrainEnemy(enemy, combatBounds(worldWidth, waveGate, combatLocked));
          addImpact(enemy.x, enemy.lane, pulse.final, enemy.hp <= 0);
          floatText(`${critical ? '✦ ' : ''}${damage}`, enemy.x, enemy.lane, color, pulse.final ? 1.14 : .96);
          if (enemy.hp <= 0) { enemy.deadAt = now; player.ko++; rewardKoHeal(); gainRage(16); audio.enemyVoice(true, 0, enemy); }
          else audio.enemyVoice(false, 0, enemy);
        }
        if (targets.length) {
          audio.hit(pulse.final, state.action); gainRage(targets.length * 3);
          shake = Math.max(shake, pulse.final ? 12 : 4);
          hitstopUntil = Math.max(hitstopUntil, now + (pulse.final ? 64 : 28));
          if (pulse.final) slowUntil = Math.max(slowUntil, now + 190);
        }
        // Break a crate only once during a cast, not once per pulse.
        if (pulse.final) for (const prop of props) {
          if (!prop.collected && prop.type === 'crate' && Math.abs(prop.x - player.x) <= pulse.range
            && Math.abs(prop.lane - player.lane) <= pulse.lane && (pulse.mode === 'bubble' || (prop.x - player.x) * player.facing >= 0)) {
            prop.hp--; if (prop.hp <= 0) { prop.type = prop.drop; prop.drop = null; addImpact(prop.x, prop.lane, true, false); }
          }
        }
      }
    }
  }

  // 기마 기술 한 대. 적장은 덜 밀리고 넘어지지 않는다.
  function landMountedHit(enemy, action, base, stunMs, now, knockdown = false) {
    const critical = growth.critChance > 0 && Math.random() < growth.critChance;
    const damage = Math.round(quizDamage(base * heroTuning.power, now < player.weaponBoost ? 18 : 0, quizSteps) * (critical ? 1.65 : 1));
    const pan = Math.max(-.8, Math.min(.8, (enemy.x - player.x) / 600));
    enemy.hp = Math.max(0, enemy.hp - damage);
    const shove = mountedKnockback(action, player, enemy), resist = enemy.boss ? .5 : enemy.role === 'heavy' ? .78 : 1;
    enemy.x += shove.x * resist; enemy.lane += shove.lane * resist;
    enemy.hitUntil = Math.max(enemy.hitUntil || 0, now + stunMs * (enemy.boss ? .5 : 1));
    if (knockdown && !enemy.boss) { enemy.knockdownStarted = now; enemy.knockdownUntil = now + stunMs; }
    constrainEnemy(enemy, combatBounds(worldWidth, waveGate, combatLocked));
    floatText(enemy.boss ? `${critical ? '✦ ' : ''}◆ ${damage}` : critical ? `✦ ${damage}` : damage, enemy.x, enemy.lane, enemy.boss ? bossProfile.glow : critical ? '#fff0a6' : combatProfile.hitColor, enemy.boss ? 1.18 : critical ? 1.14 : 1.04);
    addImpact(enemy.x, enemy.lane, true, enemy.hp <= 0);
    if (enemy.hp <= 0) { enemy.deadAt = now; player.ko += 1; rewardKoHeal(); audio.enemyVoice(true, pan, enemy); gainRage(16); }
    else audio.enemyVoice(false, pan, enemy);
  }
  function mountedDustBurst(x, lane, count, spread, lift) {
    const [a, b, c] = mountStyle.colors;
    for (let i = 0; i < count; i++) {
      const side = i % 2 ? 1 : -1;
      dust.push({ x: x + side * Math.random() * spread, y: ground() + lane - (mountKind === 'cloud' ? 60 + Math.random() * 40 : Math.random() * 14), vx: side * (60 + Math.random() * 260), vy: -lift * (.3 + Math.random() * .9), life: .3 + Math.random() * .4, max: .7, color: i % 5 === 0 ? c : i % 2 ? a : b, glow: mountKind !== 'horse' && mountKind !== 'boar', element: mountStyle.element, rotation: Math.random() * 6.28, spin: (Math.random() - .5) * 8, size: 4 + Math.random() * 8 });
    }
  }
  function resolveMountedMove(action, now) {
    const move = MOUNTED_MOVES[action];
    const targets = mountedMoveTargets(action, player, enemies);
    for (const enemy of targets) landMountedHit(enemy, action, move.damage, move.stun, now, !!move.knockdown);
    let crates = 0;
    for (const prop of props) {
      if (prop.collected || prop.type !== 'crate') continue;
      const ahead = (prop.x - player.x) * player.facing;
      if (ahead > move.forward || ahead < -move.back || Math.abs(prop.lane - player.lane) > Math.min(move.lane, 110)) continue;
      prop.hp -= 1; crates += 1; if (prop.hp <= 0) { prop.type = prop.drop; prop.drop = null; addImpact(prop.x, prop.lane, true, false); }
    }
    if (action === 'mountedStomp') {
      // 앞발이 땅을 찍는 순간: 말 둘레로 균열과 흙먼지가 퍼진다(맞은 적이 없어도).
      impacts.push({ x: player.x + player.facing * 60, y: ground() + player.lane, heavy: true, defeated: true, color: mountStyle.colors[1], style: 'crack', life: .9, max: .9 });
      impacts.push({ x: player.x - player.facing * 70, y: ground() + player.lane, heavy: true, defeated: false, color: mountStyle.colors[0], style: 'crack', life: .7, max: .7 });
      mountedDustBurst(player.x, player.lane, Math.round(34 * q()), 150, 330);
      audio.hit(true, action); shake = Math.max(shake, move.shake); colorFlash = Math.max(colorFlash, .10);
    }
    if (targets.length || crates) {
      if (action !== 'mountedStomp') audio.hit(true, action);
      shake = Math.max(shake, move.shake); hitstopUntil = now + (action === 'mountedThrust' ? 52 : 66);
      if (action !== 'mountedThrust') slowUntil = Math.max(slowUntil, now + 150);
      gainRage(targets.length * 7);
    }
  }
  function resolveMountedCharge(now) {
    const targets = collectChargeHits(player, enemies, now);
    for (const enemy of targets) landMountedHit(enemy, 'mountedCharge', MOUNTED_CHARGE.damage, MOUNTED_CHARGE.stun, now, true);
    if (targets.length) { audio.hit(true, 'dash'); gainRage(targets.length * 6); shake = Math.max(shake, 9); hitstopUntil = now + 34; }
    for (const prop of props) {
      if (!prop.collected && prop.type === 'crate' && Math.abs(prop.x - player.x) < MOUNTED_CHARGE.front && Math.abs(prop.lane - player.lane) < MOUNTED_CHARGE.lane) {
        prop.type = prop.drop; prop.drop = null; addImpact(prop.x, prop.lane, true, false);
      }
    }
    if (now >= player.dashEffectAt) {
      addSlash('mountedCharge'); player.dashEffectAt = now + 120;
      // 탈것마다 다른 꼬리: 말·야저는 흙먼지, 근두운은 금빛 구름, 풍화륜은 불꽃, 수마는 물보라.
      mountedDustBurst(player.x - player.facing * 90, player.lane, Math.round(12 * q()), 60, 160);
    }
  }

  function resolveAttack(now) {
    const action = player.action;
    if (player.familyTechnique && ['special', 'musou'].includes(action)) return;
    if (action === 'mountedCharge') { resolveMountedCharge(now); return; }
    if (MOUNTED_MOVES[action]) {
      if (!player.hitDone && mountedHitReady(action, player, now)) { player.hitDone = true; resolveMountedMove(action, now); }
      return;
    }
    if (action === 'dash') {
      // Swept collision: even a fast dash must hit enemies between frame positions.
      const targets = collectDashHits(player, enemies, dashTechnique, now);
      for (const enemy of targets) {
        const damage = Math.round(quizDamage(dashTechnique.damage, now < player.weaponBoost ? 18 : 0, quizSteps) * heroTuning.power);
        enemy.hp = Math.max(0, enemy.hp - damage);
        enemy.hitUntil = now + 350;
        enemy.x += player.facing * dashTechnique.knock;
        addImpact(enemy.x, enemy.lane, true, enemy.hp <= 0);
        floatText(damage, enemy.x, enemy.lane, dashTechnique.color, 1.08);
        if (enemy.hp <= 0) { enemy.deadAt = now; player.ko++; rewardKoHeal(); gainRage(16); audio.enemyVoice(true, 0, enemy); }
        else audio.enemyVoice(false, 0, enemy);
      }
      if (targets.length) { audio.hit(true, 'dash'); gainRage(targets.length * 5); shake = Math.max(shake, 7); }
      if (now >= player.dashEffectAt) { addSlash('dash'); player.dashEffectAt = now + 130; }
      const progress = (now - player.actionStarted) / dashTechnique.duration;
      while (player.dashShots < dashTechnique.shots && progress >= .30 + player.dashShots * .20) {
        fireArrow(now, false, .42); player.dashShots++;
      }
      for (const prop of props) {
        if (!prop.collected && prop.type === 'crate' && Math.abs(prop.x - player.x) < dashTechnique.reach && Math.abs(prop.lane - player.lane) < dashTechnique.lane) {
          prop.type = prop.drop; prop.drop = null; addImpact(prop.x, prop.lane, true, false);
        }
      }
      return;
    }
    if (player.hitDone || !['attack', 'heavy', 'musou', 'special', 'grab', 'throw', 'dash', 'whirlwind', 'ranged', 'mountedThrust'].includes(action)) return;
    const duration = action === 'musou' ? 980 : action === 'whirlwind' ? 720 : action === 'special' ? 900 : action === 'ranged' ? 640 : action === 'dash' ? 470 : action === 'throw' ? 560 : ['heavy', 'grab', 'mountedThrust'].includes(action) ? 510 : lightAttackMs;
    if (player.actionUntil - now > duration * (action === 'dash' ? .66 : .54)) return;
    player.hitDone = true;
    if (action === 'ranged') { fireArrow(now, player.rangedCharged); player.rangedCharged = false; return; }
    const areaAttack = ['musou', 'special', 'whirlwind'].includes(action);
    // 말 위 필살기·무쌍은 앞으로 내달리며 더 멀리 닿는다.
    const mountedBonus = !player.mounted ? 0 : MOUNTED_SURGE[action] ? MOUNTED_SURGE[action].rangeBonus : 100;
    // 무기별 사거리·피해. 찌르기(spear)는 멀리 좁게, 쌍고검(dual)은 짧고 잦게,
    // 언월도(guandao)는 그 사이에서 가장 무겁게.
    const stepRange = weaponStyle === 'spear' ? (player.attackStep === 3 ? 280 : 295)
      : weaponStyle === 'halberd' ? (player.attackStep === 3 ? 294 : 262)
      : weaponStyle === 'maul' ? (player.attackStep === 3 ? 276 : 222)
      : weaponStyle === 'sword' ? (player.attackStep === 3 ? 246 : 205)
      : weaponStyle === 'staff' ? (player.attackStep === 3 ? 275 : 230)
      : weaponStyle === 'dual' ? (player.attackStep === 3 ? 235 : 190)
      : weaponStyle === 'fan' ? (player.attackStep === 3 ? 320 : player.attackStep === 2 ? 278 : 246)
      // 갈퀴는 1타가 전방 긁기, 2타가 내려찍기, 3타가 넓은 휘두르기다.
      : weaponStyle === 'rake' ? (player.attackStep === 3 ? 305 : player.attackStep === 2 ? 238 : 252)
      : weaponStyle === 'crescent' ? (player.attackStep === 3 ? 286 : player.attackStep === 2 ? 252 : 244)
      : weaponStyle === 'monkstaff' ? (player.attackStep === 3 ? 318 : player.attackStep === 2 ? 274 : 248)
      : (player.attackStep === 3 ? 265 : player.attackStep === 2 ? 225 : 205);
    const stepDamage = weaponStyle === 'spear' ? (player.attackStep === 3 ? 44 : player.attackStep === 2 ? 36 : 30)
      : weaponStyle === 'halberd' ? (player.attackStep === 3 ? 51 : player.attackStep === 2 ? 37 : 33)
      : weaponStyle === 'maul' ? (player.attackStep === 3 ? 65 : 48)
      : weaponStyle === 'sword' ? (player.attackStep === 3 ? 42 : player.attackStep === 2 ? 28 : 24)
      : weaponStyle === 'staff' ? (player.attackStep === 3 ? 38 : player.attackStep === 2 ? 24 : 20)
      : weaponStyle === 'dual' ? (player.attackStep === 3 ? 40 : player.attackStep === 2 ? 26 : 22)
      : weaponStyle === 'fan' ? (player.attackStep === 3 ? 51 : player.attackStep === 2 ? 38 : 29)
      : weaponStyle === 'rake' ? (player.attackStep === 3 ? 56 : player.attackStep === 2 ? 45 : 36)
      : weaponStyle === 'crescent' ? (player.attackStep === 3 ? 48 : player.attackStep === 2 ? 35 : 30)
      : weaponStyle === 'monkstaff' ? (player.attackStep === 3 ? 60 : player.attackStep === 2 ? 48 : 38)
      : (player.attackStep === 3 ? 46 : player.attackStep === 2 ? 34 : 28);
    const range = (action === 'attack' ? stepRange + mountedBonus : action === 'dash' ? 385 + mountedBonus : action === 'mountedThrust' ? 410 : areaAttack ? (action === 'whirlwind' ? 310 : 430 + mountedBonus) : ['heavy', 'throw'].includes(action) ? (weaponStyle === 'spear' ? 320 : 270) + mountedBonus : 205 + mountedBonus) * heroTuning.reach * quizInfo().reach;
    const critical = growth.critChance > 0 && Math.random() < growth.critChance;
    const finisherBoost = action === 'attack' && player.attackStep === 3 ? growth.finisher : 1;
    const damage = Math.round(quizDamage((action === 'attack' ? stepDamage : action === 'musou' ? 110 : action === 'special' ? 82 : action === 'whirlwind' ? 66 : action === 'dash' ? 58 : action === 'mountedThrust' ? 64 : action === 'throw' ? 68 : action === 'heavy' ? 54 : player.mounted ? 44 : 30) * heroTuning.power, now < player.weaponBoost ? 18 : 0, quizSteps) * finisherBoost * (critical ? 1.65 : 1));
    let hits = 0;
    if (player.grab && ['grab', 'throw'].includes(action)) {
      const enemy = player.grab; enemy.hp -= damage; if (enemy.hp > 0) audio.enemyVoice(false, Math.max(-.8, Math.min(.8, (enemy.x - player.x) / 600)), enemy); player.grabHits += 1; hits += 1; addImpact(enemy.x, enemy.lane, action === 'throw', enemy.hp <= 0);
      if (action === 'throw' || player.grabHits >= 3 || enemy.hp <= 0) releaseGrab(enemy, true);
      if (enemy.hp <= 0) { enemy.hp = 0; enemy.deadAt = now; player.ko += 1; rewardKoHeal(); audio.enemyVoice(true, Math.max(-.8, Math.min(.8, (enemy.x - player.x) / 600)), enemy); }
    } else {
      for (const enemy of enemies) {
        if (enemy.deadAt || enemy.grabbed) continue; const dx = enemy.x - player.x;
        const laneTolerance = areaAttack ? 118
          : action === 'attack' && weaponStyle === 'spear' && player.attackStep !== 3 ? 52 // 찌르기는 일직선 — 정확히 겨눠야 맞는다
          : action === 'attack' && weaponStyle === 'halberd' ? (player.attackStep === 3 ? 126 : 96)
          : action === 'attack' && weaponStyle === 'maul' ? 118
          : action === 'attack' && weaponStyle === 'sword' ? 70
          : action === 'attack' && weaponStyle === 'staff' && player.attackStep === 3 ? 110 // 봉을 빙 돌리니 주변을 쓸어낸다
          : action === 'attack' && weaponStyle === 'dual' ? 74
          : action === 'attack' && weaponStyle === 'fan' ? (player.attackStep === 3 ? 128 : 102)
          : action === 'attack' && weaponStyle === 'rake' ? (player.attackStep === 3 ? 126 : 98)
          : action === 'attack' && weaponStyle === 'crescent' ? (player.attackStep === 3 ? 112 : 86)
          : action === 'attack' && weaponStyle === 'monkstaff' ? (player.attackStep === 3 ? 132 : 104)
          : action === 'attack' && player.attackStep === 3 ? 84
          : action === 'dash' ? 74 : 66;
        if (Math.abs(enemy.lane - player.lane) <= laneTolerance && Math.abs(dx) <= range && (areaAttack || Math.sign(dx || player.facing) === player.facing)) {
          enemy.hp -= damage; if (enemy.hp > 0) audio.enemyVoice(false, Math.max(-.8, Math.min(.8, (enemy.x - player.x) / 600)), enemy); enemy.hitUntil = now + (['dash', 'mountedThrust'].includes(action) ? 410 : 290); floatText(enemy.boss ? `${critical ? '✦ ' : ''}◆ ${damage}` : critical ? `✦ ${damage}` : damage, enemy.x, enemy.lane, enemy.boss ? bossProfile.glow : critical ? '#fff0a6' : combatProfile.hitColor, enemy.boss ? 1.18 : critical ? 1.14 : 1);
          // 찌르기는 직선으로 강하게 밀어내고, 쌍고검은 얕게 여러 번 민다.
          const knockDirection = areaAttack ? Math.sign(dx || player.facing) : player.facing;
          const knockPower = action === 'dash' ? 135 : action === 'mountedThrust' ? (weaponStyle === 'rake' ? 150 : weaponStyle === 'monkstaff' ? 144 : 112) : action === 'heavy' ? (weaponStyle === 'spear' ? 125 : weaponStyle === 'maul' ? 154 : weaponStyle === 'rake' ? 138 : weaponStyle === 'monkstaff' ? 132 : 95) : action === 'attack' && player.attackStep === 3 ? 90 : weaponStyle === 'spear' ? 80 : weaponStyle === 'halberd' ? 74 : weaponStyle === 'maul' ? 118 : weaponStyle === 'sword' ? 46 : weaponStyle === 'dual' ? 32 : weaponStyle === 'fan' ? 68 : weaponStyle === 'staff' ? 38 : weaponStyle === 'rake' ? 76 : weaponStyle === 'monkstaff' ? 72 : weaponStyle === 'crescent' ? 62 : 48;
          enemy.x += knockDirection * knockPower;
          hits += 1; addImpact(enemy.x, enemy.lane, action === 'attack' ? player.attackStep === 3 : action !== 'grab', enemy.hp <= 0);
          if (enemy.hp <= 0) { enemy.hp = 0; enemy.deadAt = now; player.ko += 1; rewardKoHeal(); audio.enemyVoice(true, Math.max(-.8, Math.min(.8, (enemy.x - player.x) / 600)), enemy); gainRage(16); }
        }
      }
    }
    for (const prop of props) {
      if (prop.collected || prop.type !== 'crate') continue; const dx = prop.x - player.x;
      if (Math.abs(prop.lane - player.lane) < 78 && Math.abs(dx) < range && (areaAttack || Math.sign(dx || player.facing) === player.facing)) {
        prop.hp -= 1; hits += 1; if (prop.hp <= 0) { prop.type = prop.drop; prop.drop = null; addImpact(prop.x, prop.lane, true, false); }
      }
    }
    if (hits) { const powerful = action === 'attack' ? player.attackStep === 3 : action !== 'grab'; audio.hit(powerful, action); shake = ['musou', 'special', 'whirlwind'].includes(action) ? 18 : ['heavy', 'throw', 'dash', 'mountedThrust'].includes(action) || powerful ? 12 : 6; hitstopUntil = now + (powerful ? 64 : 42); if (powerful) slowUntil = Math.max(slowUntil, now + (['musou', 'special'].includes(action) ? 310 : 190)); gainRage(hits * (action === 'whirlwind' ? 3 : 7)); }
  }
  // 절정 연출을 시작한다. 이 동안 장수는 무적이고 조작·줍기·다른 글은 멈춘다. boss 는 쓰러진 적장(승리일 때).
  function beginOutro(win, now, boss = null) {
    if (outro || ended) return;
    duel?.onFell(win); // 인장은 쓰러지는 순간 먼저 저장한다
    if (intro?.guards.length) { enemies.push(...intro.guards); }
    intro = null; outro = { win, at: now, boss, felled: 0, titled: false };
    input.clear(); arrows = []; enemyArrows = []; shockwaves = [];
    releaseGrab(player.grab);
    player.familyTechnique = null; player.hitDone = true; player.counterUntil = 0; player.actionUntil = Math.min(player.actionUntil, now + (win ? 420 : 0));
    hudRoot.classList.add('outro'); hudRoot.querySelectorAll('.banner, .big-title').forEach((el) => el.remove()); playerHud.setCrisis(false);
    audio.hushMusic();
    if (win) {
      hitstopUntil = now + 90; slowUntil = now + 390;
      audio.cue('hitbig', .78, { rate: .84, fixedRate: true }); audio.cue('boombig', .66, { wet: .12 });
      shake = 20; colorFlash = Math.max(colorFlash, .30);
      bossHud.setHp(0); bossHud.setPhase('격파');
    } else {
      hitstopUntil = now + 60; slowUntil = now + 660;
      audio.cue('lose', .62); audio.cue('thud', .55, { delay: .56, rate: .86 });
      playerHud.setHp(0);
      if (player.mounted) { player.mounted = false; horse.mounted = false; horse.active = true; horse.x = player.x - player.facing * 150; horse.lane = player.lane; horse.facing = player.facing; }
    }
  }
  function updateOutro(dt, now) {
    const t = now - outro.at;
    if (input.consume('mute')) audio.toggleMute();
    if (now >= player.actionUntil) player.action = 'idle';
    player.vy -= 1750 * dt; player.y = Math.max(0, player.y + player.vy * dt); if (player.y === 0) player.vy = Math.max(0, player.vy);
    const standing = enemies.filter((enemy) => !enemy.deadAt);
    for (const enemy of standing) if (now > enemy.actionUntil) enemy.action = 'idle';
    if (outro.win) {
      if (standing.length && t >= 420 + outro.felled * 80) {
        // 적장이 무너지면 남은 병사도 가까운 순서로 무너진다. 물리친 수는 직접 쓰러뜨린 것과 똑같이 센다.
        const enemy = standing.sort((a, b) => Math.abs(a.x - outro.boss.x) - Math.abs(b.x - outro.boss.x))[0];
        enemy.hp = 0; enemy.deadAt = now; player.ko += 1; outro.felled += 1;
        addImpact(enemy.x, enemy.lane, false, true); audio.cue('thud', .42);
      }
      if (!outro.titled && t >= 1000) {
        outro.titled = true;
        showBigTitle(hudRoot, bossShort + ' 격파!', 'is-win');
        audio.cue('winbig', .72, { fixedRate: true, wet: .08 }); audio.cue('cheer', .52, { delay: .3 });
        for (let i = 0; i < (calmMotion ? 0 : Math.round(40 * q())); i++) dust.push({ x: cameraX + width * (.1 + Math.random() * .8), y: ground() - Math.random() * height * .25, vx: (Math.random() - .5) * 160, vy: -260 - Math.random() * 360, life: .8 + Math.random() * .7, max: 1.5, color: i % 4 ? '#ffc93c' : '#fff3bd', glow: true, element: 'ember', rotation: Math.random() * 6.28, spin: (Math.random() - .5) * 7, size: 4 + Math.random() * 6 });
      }
      if (t >= 2100) finish(true);
    } else if (t >= 850) finish(false);
  }
  function finish(win) {
    if (ended) return; ended = true; if (quizOpen || globalThis.GameQuiz?.isOpen?.()) { try { globalThis.GameQuiz.close(); } catch {} } quizOpen = false; cancelAnimationFrame(raf); if (resizeFrame) cancelAnimationFrame(resizeFrame); input.destroy(); removeEventListener('pointerdown', unlockAudio, { capture: true }); removeEventListener('resize', onViewportChange); removeEventListener('orientationchange', onViewportChange); document.removeEventListener('visibilitychange', onVisibility); document.removeEventListener('fullscreenchange', onViewportChange); removeEventListener('blur', onBlur); removeEventListener('focus', onFocus); globalThis.visualViewport?.removeEventListener('resize', onViewportChange); globalThis.visualViewport?.removeEventListener('scroll', onViewportChange); for (const type of ['gesturestart', 'gesturechange', 'gestureend', 'touchstart', 'touchmove']) document.removeEventListener(type, preventBrowserGesture); document.documentElement.classList.remove('battle-viewport'); bossHud.remove(); audio.stop(!!outro); if (win && !outro) audio.win(); assets.releaseStageBackground?.(); paintedBackground = null; if (paintedGroundLayer) { paintedGroundLayer.width = paintedGroundLayer.height = 1; paintedGroundLayer = null; }
    // 결과표 뒤에 마지막 전장이 비친다. 화면을 돌려도 빈 곳이 없게 늘려 둔다(다음 전투가 크기를 다시 잡는다).
    canvas.style.width = canvas.style.height = '100%'; canvas.style.objectFit = 'cover';
    if (win) {
      try { localStorage.setItem('sanguo_clear_' + stageKey, '1'); } catch {}
    }
    // 일기토 경험치는 상대마다 첫 승리 때만. 재대결과 패배로는 쌓이지 않는다.
    const rewards = duel && !duel.firstWin ? null : awardBattleProgress(heroId, { win, ko: player.ko, stageKey, difficultyId: diff.id, quizFirstTries });
    if (duel) { setTimeout(() => { document.getElementById('ui').innerHTML = ''; duel.onEnd({ win, rewards, bestCombo, heroName, muted: audio.isMuted(), cue: (name, gain) => audio.cue(name, gain) }); }, 60); return; }
    setTimeout(() => inkWipe(() => { document.getElementById('ui').innerHTML = ''; showResult(document.getElementById('ui'), { win, heroName, heroArt: heroPortraitArt(heroId), bestCombo, onLevelUp: () => audio.cue('levelup', .6), enemyName: bossLabel, weaponName, rewards, story: stageInfo?.work === 'xiyou' || stageInfo?.work === 'korea' ? stageInfo : null, onRetry: () => { document.getElementById('ui').innerHTML = ''; startSideBattle(heroId, stageKey, { onExit }).catch((error) => { console.error(error); onExit?.(); }); }, onMenu: () => onExit?.() }); }, true), outro ? 60 : 450);
  }

  // 맞아서 떨어지면 말은 뒤에 남고, 말 위 기술은 그 자리에서 끊긴다.
  function knockOffMount(now, title, sub) {
    player.mounted = false; horse.mounted = false; horse.active = true;
    horse.x = player.x - player.facing * 120; horse.lane = player.lane; horse.facing = player.facing;
    if (isMountedAction(player.action)) { player.action = 'idle'; player.actionUntil = now; player.hitDone = true; }
    player.mountedChainUntil = 0;
    mountTransition('forced', horse.x, horse.lane, horse.facing); showBanner(hudRoot, title, sub);
  }
  function update(dt, now) {
    if (outro) {
      for (const label of floatingTexts) { label.life -= dt; label.y += label.vy * dt; }
      floatingTexts = floatingTexts.filter((label) => label.life > 0);
      updateOutro(dt, now); advanceEffects(dt, now); return;
    }
    const bounds = combatBounds(worldWidth, waveGate, combatLocked);
    if (intro) advanceIntro(now, bounds);
    // Also recover live units displaced by asynchronous counters/boss attacks.
    for (const enemy of enemies) if (!enemy.deadAt) constrainEnemy(enemy, bounds);
    // Drain scheduled family strikes before an expired animation returns to idle.
    resolveFamilyTechnique(now);
    const axis = input.axis(), laneAxis = input.axisY();
    if (axis || laneAxis) {
      audio.startMusic();
      if (now > player.footstepAt) {
        player.footstepAt = now + (player.mounted ? 150 : 245);
        audio.footstep(player.mounted ? mountKind : 'foot');
        if (player.mounted) {
          if (isCloudMount) {
            // 근두운은 발굽 대신 아래로 흘러내리는 금빛 운무를 남긴다.
            for (let i = 0; i < 4; i++) dust.push({ x: player.x - player.facing * (52 + i * 20), y: ground() + player.lane - 92 + Math.random() * 24, vx: -player.facing * (35 + Math.random() * 95), vy: -18 - Math.random() * 50, life: .28 + Math.random() * .24, max: .52, color: i % 2 ? '#fff0b2' : '#ffc95e', ambient: false, element: 'mist', size: 5 + Math.random() * 8 });
          } else if (isFireWheelMount) {
            // 풍화륜은 발굽 먼지 대신 지면 위에 짧은 불꽃과 푸른 바람선을 남긴다.
            for (let i = 0; i < 6; i++) dust.push({ x: player.x - player.facing * (38 + i * 17), y: ground() + player.lane - 22 - Math.random() * 28, vx: -player.facing * (90 + Math.random() * 170), vy: -70 - Math.random() * 190, life: .22 + Math.random() * .30, max: .52, color: i % 3 ? '#ff6a2c' : '#7fe7ee', ambient: false, glow: true, element: 'ember', size: 4 + Math.random() * 8 });
          } else if (isBoarMount) {
            // 흑철야저는 발굽 대신 낮게 튀는 흙먼지와 잔돌을 남긴다.
            for (let i = 0; i < 5; i++) dust.push({ x: player.x - player.facing * (44 + i * 18), y: ground() + player.lane - 3, vx: -player.facing * (65 + Math.random() * 130), vy: -35 - Math.random() * 95, life: .24 + Math.random() * .28, max: .52, color: i % 2 ? '#9b7044' : '#e1b46d', ambient: false, element: i % 3 ? 'shard' : 'droplet', size: 4 + Math.random() * 7 });
          } else if (isWaterMount) {
            // 유사하 수마는 발굽 먼지 대신 푸른 물방울과 낮은 수막을 남긴다.
            for (let i = 0; i < 5; i++) dust.push({ x: player.x - player.facing * (48 + i * 19), y: ground() + player.lane - 4 - Math.random() * 16, vx: -player.facing * (55 + Math.random() * 125), vy: -25 - Math.random() * 110, life: .28 + Math.random() * .30, max: .58, color: i % 2 ? '#78d7e8' : '#d2f8ff', ambient: false, glow: true, element: 'droplet', size: 3 + Math.random() * 7 });
          } else {
            // 말발굽은 발자국보다 짧고 넓은 먼지 호흡으로 읽혀야 한다.
            for (let i = 0; i < 3; i++) dust.push({ x: player.x - player.facing * (58 + i * 22), y: ground() + player.lane + 2, vx: -player.facing * (35 + Math.random() * 95), vy: -25 - Math.random() * 65, life: .24 + Math.random() * .22, max: .45, color: i === 0 ? '#f3d09a' : '#b77b4d', ambient: false, element: 'droplet', size: 3 + Math.random() * 6 });
          }
        }
      }
    }
    if (input.consume('mute')) { const muted = audio.toggleMute(); showBanner(hudRoot, muted ? '음소거' : '사운드 재생', 'M 키로 전환'); }
    for (const label of floatingTexts) { label.life -= dt; label.y += label.vy * dt; label.x += label.vx * dt; label.vy += 18 * dt; label.vx *= Math.exp(-dt * 4); }
    floatingTexts = floatingTexts.filter((label) => label.life > 0);
    if (now >= player.actionUntil) player.action = axis || laneAxis ? 'run' : 'idle';
    const canStartAction = now >= player.actionUntil;
    if (canStartAction && input.consume('counter')) beginAttack('counter', now);
    else if (canStartAction && input.consume('dash')) beginAttack(player.mounted ? 'mountedCharge' : 'dash', now);
    else if (canStartAction && input.consume('whirlwind')) beginAttack('whirlwind', now);
    // 터치 '필살' 버튼 하나가 필살기와 무쌍을 겸한다 — 게이지가 찼으면 무쌍.
    else if (canStartAction && input.consume('skill')) beginAttack(player.rage >= 100 ? 'musou' : 'special', now);
    else if (canStartAction && input.consume('special')) beginAttack('special', now);
    else if (canStartAction && input.consume('musou')) beginAttack('musou', now);
    else if (canStartAction && input.consumeHold('ranged')) {
      const canRanged = player.mounted ? supportsMountedRanged : supportsRanged;
      if (canRanged) beginAttack('ranged', now, { charged: true });
      else showBanner(hudRoot, player.mounted ? '기마 원거리 자세 없음' : '원거리 자세 없음', player.mounted ? '하마 후 원거리 공격을 사용하세요' : '이 장수는 근접전에 특화되어 있습니다', 1050);
    }
    else if (canStartAction && input.consumeTap('ranged')) {
      const canRanged = player.mounted ? supportsMountedRanged : supportsRanged;
      if (canRanged) beginAttack('ranged', now);
      else showBanner(hudRoot, player.mounted ? '기마 원거리 자세 없음' : '원거리 자세 없음', player.mounted ? '하마 후 원거리 공격을 사용하세요' : '이 장수는 근접전에 특화되어 있습니다', 1050);
    }
    else if (canStartAction && input.consumeHold('attack')) beginAttack(player.mounted ? 'mountedStomp' : 'heavy', now);
    // 연속기: 약·약·약 뒤 네 번째 공격은 강공 마무리. 버튼 하나로 강공까지
    // 닿게 하되, 마무리 뒤엔 사슬을 끊어 다음 연타가 1단부터 다시 붙는다.
    else if (canStartAction && input.consumeTap('attack')) {
      // 말 위에서는 찌르기 → 휩쓸기 2단을 돌려 쓴다(세 번째 탭은 다시 찌르기).
      if (player.mounted) beginAttack(nextMountedChainAction(player, now), now);
      else if (player.comboStep === 3 && now < player.comboUntil) { beginAttack('heavy', now); player.comboStep = 0; }
      else beginAttack('attack', now);
    }

    if (input.consume('mount')) {
      if (now < player.actionUntil) {
        showBanner(hudRoot, '동작 중', '공격이 끝난 뒤 F로 하마할 수 있습니다');
      } else if (!supportsMount) {
        showBanner(hudRoot, '보병 전용 장수', '이 작품의 승마 시트는 사용하지 않습니다');
      } else if (player.mounted) {
        player.mounted = false; horse.mounted = false; horse.active = true; horse.x = player.x - player.facing * 80; horse.lane = player.lane; horse.facing = player.facing;
        player.mountedChainUntil = 0;
        mountTransition('dismount', horse.x, horse.lane, horse.facing);
        showBanner(hudRoot, mountLabel + ' 하강', touchMode ? '승마 버튼으로 다시 탑승' : 'F를 누르면 다시 탑승');
      } else if (horse.active && Math.abs(player.x - horse.x) < 150 && Math.abs(player.lane - horse.lane) < 75) {
        player.mounted = true; horse.mounted = true; horse.facing = player.facing; player.mountedChainUntil = 0;
        mountTransition('mount', player.x, player.lane, player.facing);
        showBanner(hudRoot, mountLabel + ' 탑승', '공격=찌르기→휩쓸기 · 꾹=' + mountStyle.stomp + ' · 돌진=' + mountStyle.charge);
        if (!mountedTipShown) { mountedTipShown = true; showToast(hudRoot, '말 위 기술! 돌격으로 적진을 뚫어요', 4200); }
      } else {
        showBanner(hudRoot, mountLabel + '이(가) 멀리 있다', mountLabel + ' 가까이에서 F를 눌러 탑승');
      }
    }
    if (input.consume('jump') && player.y <= 0.1 && !player.mounted) { player.vy = 760; audio.jump(); }
    const locked = ['heavy', 'musou', 'special', 'throw', 'dash', 'whirlwind', 'counter', 'ranged', 'mountedThrust', 'mountedSweep', 'mountedStomp', 'mountedCharge'].includes(player.action);
    // 스틱은 아날로그(-1~1)라 facing 은 부호만 취한다 — 소수 facing 이
    // 렌더 scale(facing,1)로 들어가면 스프라이트가 홀쭉해진다.
    if (axis && !locked) { player.facing = Math.sign(axis); player.x += axis * 330 * (player.mounted ? MOUNTED_SPEED_SCALE : 1) * heroTuning.speed * dt; if (player.action === 'idle') player.action = 'run'; }
    if (laneAxis && !locked) { player.lane += laneAxis * 205 * (player.mounted ? MOUNTED_LANE_SCALE : 1) * heroTuning.speed * dt; if (player.action === 'idle') player.action = 'run'; }
    if (player.action === 'dash') player.x += player.facing * dashTechnique.speed * (player.mounted ? 1.15 : 1) * dt;
    // 기마 돌격은 정해진 거리만 질주한다. 찌르기는 말이 반 발짝 내딛고, 필살기·무쌍은 앞으로 내달린다.
    if (player.action === 'mountedCharge') { player.x += mountedChargeStep(player, dt); if (laneAxis) player.lane += laneAxis * 120 * dt; }
    else if (MOUNTED_MOVES[player.action] && player.mounted) {
      const move = MOUNTED_MOVES[player.action], progress = (now - player.actionStarted) / move.duration;
      if (progress < move.hitAt) player.x += player.facing * move.step / (move.duration * move.hitAt / 1000) * dt;
    } else if (player.mounted && MOUNTED_SURGE[player.action]) {
      const surge = mountedSurgeStep(player.action, player, now, dt);
      player.x += surge; if (surge) for (const effect of effects) if (effect.ride) effect.x += surge;
    }
    player.lane = Math.max(-92, Math.min(72, player.lane));
    player.vy -= 1750 * dt; player.y = Math.max(0, player.y + player.vy * dt); if (player.y === 0) player.vy = Math.max(0, player.vy);
    player.x = clampCombatX(player.x, bounds); resolveAttack(now); if (now > player.comboUntil) { player.combo = 0; player.comboStep = 0; }
    if (player.grab) { player.grab.x = player.x + player.facing * 66; player.grab.lane = player.lane; player.grab.facing = -player.facing; }
    if (player.mounted) { horse.x = player.x; horse.lane = player.lane; horse.facing = player.facing; }

    for (const arrow of arrows) {
      if (arrow.hit) continue;
      steerFamilyProjectile(arrow, dt, Math.min(300, height * .47));
      arrow.life -= dt; arrow.x += arrow.vx * dt; arrow.lane += arrow.laneV * dt; arrow.height += arrow.vz * dt; arrow.vz -= 520 * dt;
      if (now >= arrow.trailAt) { arrow.trailAt = now + 22; for (let i = 0; i < 3; i++) dust.push({ x: arrow.x - Math.sign(arrow.vx) * (12 + i * 17), y: ground() + arrow.lane - arrow.height + (Math.random() - .5) * 12, vx: -Math.sign(arrow.vx) * (55 + Math.random() * 130), vy: (Math.random() - .5) * 80, life: .18 + Math.random() * .24, max: .42, color: i ? arrow.color : '#ffffff', glow: true, element: i % 2 ? 'shard' : 'droplet', rotation: Math.random() * 6.28 }); }
      for (const enemy of enemies) {
        if (enemy.deadAt || enemy.grabbed || arrow.hitTargets?.has(enemy) || Math.abs(enemy.x - arrow.x) > 58 || Math.abs(enemy.lane - arrow.lane) > 48 || arrow.height < 40 || arrow.height > Math.min(300, height * .47) * .95) continue;
        const arrowCritical = growth.critChance > 0 && Math.random() < growth.critChance * .75;
        const arrowDamage = Math.round(quizDamage((arrow.damage ?? 43) * heroTuning.arrow * (arrow.charged ? 1.6 : 1), !arrow.familyTechnique && now < player.weaponBoost ? 16 : 0, arrow.familyTechnique ? 0 : quizSteps) * (arrowCritical ? 1.65 : 1));
        enemy.hp = Math.max(0, enemy.hp - arrowDamage); if (enemy.hp > 0) audio.enemyVoice(false, Math.max(-.8, Math.min(.8, (enemy.x - player.x) / 600)), enemy);
        floatText(enemy.boss ? `${arrowCritical ? '✦ ' : ''}◆ ${arrowDamage}` : arrowCritical ? `✦ ${arrowDamage}` : arrowDamage, enemy.x, enemy.lane, enemy.boss ? bossProfile.glow : arrowCritical ? '#fff0a6' : arrow.color, enemy.boss ? 1.16 : arrowCritical ? 1.12 : 1);
        enemy.hitUntil = now + 380;
        const projectileDirection = Math.sign(arrow.vx);
        enemy.x += arrow.kind === 'lasso' ? -projectileDirection * 92 : projectileDirection * (arrow.familyTechnique ? arrow.final ? 100 : 12 : arrow.kind === 'ring' ? 44 : 58);
        constrainEnemy(enemy, bounds);
        arrow.hitTargets ??= new Set(); arrow.hitTargets.add(enemy);
        if ((arrow.pierce || 0) > 0) arrow.pierce -= 1; else { arrow.hit = true; arrow.life = 0; }
        addImpact(enemy.x, enemy.lane, true, enemy.hp <= 0);
        for (let i = 0; i < 28; i++) dust.push({ x: enemy.x, y: ground() + enemy.lane - arrow.height, vx: (Math.random() - .5) * 380, vy: (Math.random() - .5) * 280, life: .22 + Math.random() * .48, max: .7, color: i % 4 ? arrow.color : '#fff7d6', glow: true, element: i % 2 ? 'shard' : 'droplet' });
        audio.hit(true); shake = 10; colorFlash = Math.max(colorFlash, .12); hitstopUntil = now + 58; slowUntil = Math.max(slowUntil, now + (enemy.boss ? 190 : 115)); player.combo += 1; player.comboUntil = now + 1200; gainRage(9);
        if (enemy.hp <= 0) { enemy.deadAt = now; player.ko += 1; rewardKoHeal(); audio.enemyVoice(true, Math.max(-.8, Math.min(.8, (enemy.x - player.x) / 600)), enemy); gainRage(12); }
        if (arrow.hit) break;
      }
      if (!arrow.hit && arrow.height < 8) { arrow.hit = true; arrow.life = 0; for (let i = 0; i < 5; i++) dust.push({ x: arrow.x, y: ground() + arrow.lane - 5, vx: (Math.random() - .5) * 80, vy: -30 - Math.random() * 70, life: .2 + Math.random() * .2, max: .4, color: '#b99861' }); }
    }
    arrows = arrows.filter((arrow) => arrow.life > 0 && arrow.x > cameraX - 180 && arrow.x < cameraX + width + 250);

    // 궁수 지원대의 붉은 화살. 플레이어 화살과 분리해 피격 판정을 명확히 한다.
    for (const arrow of enemyArrows) {
      if (arrow.hit) continue;
      arrow.life -= dt; arrow.x += arrow.vx * dt; arrow.lane += arrow.laneV * dt; arrow.height += arrow.vz * dt; arrow.vz -= 520 * dt;
      if (!arrow.hit && Math.abs(player.x - arrow.x) < 54 && Math.abs(player.lane - arrow.lane) < 52 && arrow.height > 32 && arrow.height < Math.min(300, height * .47) * .96) {
        arrow.hit = true; arrow.life = 0;
        if (now >= player.invulnerableUntil) {
          const damage = Math.round(arrow.damage * (1 + Math.max(0, wave - 2) * .06) * diff.enemyDamage * growth.enemyDamage);
          player.hp = Math.max(0, player.hp - damage); player.invulnerableUntil = now + 440; playerHud.hurt(); floatText(`-${damage}`, player.x, player.lane, '#ff9b80', 1.08); audio.hit(false); shake = 7; colorFlash = Math.max(colorFlash, .10); addImpact(player.x, player.lane, false, false);
          if (player.mounted && Math.random() < .15) knockOffMount(now, mountLabel + '에서 이탈', '다시 가까이 가서 F로 탑승');
          if (player.hp <= 0) beginOutro(false, now);
        }
      }
      if (!arrow.hit && arrow.height < 8) { arrow.hit = true; arrow.life = 0; }
    }
    enemyArrows = enemyArrows.filter((arrow) => arrow.life > 0 && arrow.x > cameraX - 240 && arrow.x < cameraX + width + 280);

    // 보스 격노 충격파 — 땅을 타고 오므로 점프 중(y>40)이면 넘는다.
    for (const sw of shockwaves) {
      sw.life -= dt; sw.x += sw.dir * sw.speed * dt;
      if (now >= (sw.trailAt || 0)) {
        sw.trailAt = now + 30;
        for (let i = 0; i < 3; i++) dust.push({ x: sw.x - sw.dir * i * 16, y: ground() + sw.lane - 4 - Math.random() * 22, vx: sw.dir * (40 + Math.random() * 80), vy: -70 - Math.random() * 160, life: .22 + Math.random() * .2, max: .42, color: i ? sw.color : '#fff2cf', glow: true, element: 'shard' });
      }
      if (!sw.hit && Math.abs(player.x - sw.x) < 58 && Math.abs(player.lane - sw.lane) < 64 && player.y < 40) {
        sw.hit = true;
        if (now >= player.invulnerableUntil) {
          const damage = Math.round(16 * diff.enemyDamage * growth.enemyDamage);
          player.hp = Math.max(0, player.hp - damage); player.invulnerableUntil = now + 560; playerHud.hurt();
          floatText(`-${damage}`, player.x, player.lane, sw.color, 1.12); audio.hit(true); shake = Math.max(shake, 11); addImpact(player.x, player.lane, true, false);
          duelMercy();
          if (player.hp <= 0) beginOutro(false, now);
        }
      }
    }
    shockwaves = shockwaves.filter((sw) => sw.life > 0 && sw.x > cameraX - 200 && sw.x < cameraX + width + 240);

    for (const prop of props) {
      if (prop.collected || prop.type === 'crate') continue;
      if (prop.type === 'scroll') {
        if (prop.fall > 0) prop.fall = Math.max(0, prop.fall - dt * 2.4);
        // 떨어지는 중·문제 중·전투 중에는 줍지 않는다(적이 몰려 있는 한가운데서 문제가 뜨지 않게).
        if (prop.fall > .25 || quizOpen || combatLocked || paused) continue;
      }
      if (Math.abs(prop.x - player.x) > 62 || Math.abs(prop.lane - player.lane) > 52) continue;
      prop.collected = true;
      // 먹은 순간 반짝임이 튀어야 "주웠다"가 확실히 읽힌다.
      const tint = PICKUP_STYLE[prop.type]?.color || '#ffe6a2';
      audio.pickup(); colorFlash = Math.max(colorFlash, .10);
      for (let i = 0; i < 26; i++) {
        const angle = -Math.PI * (.1 + Math.random() * .8), speed = 90 + Math.random() * 230;
        dust.push({ x: prop.x, y: ground() + prop.lane - 40 - Math.random() * 30, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: .3 + Math.random() * .45, max: .78, color: i % 3 ? tint : '#ffffff', glow: true, element: i % 2 ? 'shard' : 'droplet', rotation: Math.random() * 6.28, spin: (Math.random() - .5) * 9, size: 3 + Math.random() * 6 });
      }
      if (prop.type === 'food') { player.hp = Math.min(player.maxHp, player.hp + 56); showBanner(hudRoot, '고기 획득', '체력 회복'); }
      else if (prop.type === 'weapon') { player.weaponBoost = now + 14000; showBanner(hudRoot, '명검 획득', '14초 동안 공격력 상승'); }
      else if (prop.type === 'scroll') openQuizScroll();
      else if (prop.type === 'bell') {
        if (player.mounted) {
          // 이미 타고 있을 때 두 번째 탈것을 겹쳐 만들지 않고 현재 탈것을 회복시킨다.
          horse.active = true; horse.mounted = true; horse.x = player.x; horse.lane = player.lane; horse.facing = player.facing;
          showBanner(hudRoot, mountLabel + ' 기력 회복', '현재 탑승 상태 유지');
        } else {
          horse.active = true; horse.mounted = false; horse.x = player.x + player.facing * 260; horse.lane = player.lane; horse.facing = player.facing;
          mountTransition('summon', horse.x, horse.lane, horse.facing);
          showBanner(hudRoot, mountLabel + ' 소환', mountLabel + ' 가까이에서 F로 탑승');
        }
      }
    }

    const attackOrder = enemies.filter((enemy) => !enemy.deadAt && !enemy.grabbed).sort((a, b) => Math.abs(a.x - player.x) + Math.abs(a.lane - player.lane) * 1.8 - (Math.abs(b.x - player.x) + Math.abs(b.lane - player.lane) * 1.8));
    // 부장이 살아 있으면 주변 병사가 지휘를 받아 거세진다 — '부장을 먼저
    // 쓰러뜨려라'는 힌트가 실제 전투 논리로 성립해야 한다.
    const commander = enemies.find((enemy) => enemy.boss && !enemy.trueBoss && !enemy.deadAt);
    for (const enemy of enemies) enemy.rallied = !!commander && !enemy.boss && !enemy.deadAt && Math.abs(enemy.x - commander.x) < 460;
    // 칠종칠금 — 마지막 한 번 전까지는 쓰러진 맹획을 놓아주고 다시 싸운다.
    if (bossCaptures) for (const enemy of enemies) {
      if (!enemy.trueBoss || !enemy.deadAt || (enemy.released || 0) >= bossCaptures - 1) continue;
      enemy.released = (enemy.released || 0) + 1;
      const side = enemy.x >= player.x ? 1 : -1;
      Object.assign(enemy, { deadAt: 0, hp: enemy.maxHp, enraged: false, action: 'hit', actionStarted: now, actionUntil: now + 700, attackAt: now + 1600, x: enemy.x + side * 360, facing: -side });
      const left = bossCaptures - enemy.released;
      showBanner(hudRoot, bossLabel + ' 사로잡음 ' + enemy.released + '/' + bossCaptures, left > 1 ? '놓아준다 — 마음으로 따를 때까지 다시 싸운다' : '마지막 한 번 — 이번에 잡으면 마음으로 따른다');
      audio.bossRage(false);
      bossHud.setPhase('칠종칠금 ' + enemy.released + '/' + bossCaptures, left <= 1);
      colorFlash = Math.max(colorFlash, .10); slowUntil = Math.max(slowUntil, now + 320);
    }
    const fallenBoss = enemies.find((enemy) => enemy.trueBoss && enemy.deadAt);
    if (fallenBoss && !outro) { beginOutro(true, now, fallenBoss); advanceEffects(dt, now); return; }
    let living = 0, boss = null;
    for (const enemy of enemies) {
      if (enemy.deadAt) continue; living += 1; if (enemy.boss) boss = enemy;
      // 등장하는 동안 적장은 제자리에서 위세를 보인다.
      if (intro && enemy === intro.boss) { if (now > enemy.actionUntil) enemy.action = 'idle'; enemy.facing = player.x >= enemy.x ? 1 : -1; constrainEnemy(enemy, bounds); continue; }
      if (now < (enemy.familyBindUntil || 0)) { enemy.action = 'hit'; constrainEnemy(enemy, bounds); continue; }
      // 격노: 속도만 올리면 '조금 빨라졌네'로 끝난다. 새 패턴(충격파)이
      // 나와야 2페이즈가 다른 싸움으로 읽힌다. 충격파는 점프로만 피한다.
      if (enemy.boss && !enemy.enraged && enemy.hp <= enemy.maxHp * .5 && (!duel || ((clashAsked || !quizAvailable()) && !(now < enemy.stunUntil)))) { enemy.enraged = true; enemy.speed *= 1.16; enemy.attackAt = now + 260; enemy.shockwaveAt = duel?.foe.rage ? Infinity : now + 1900; bossHud.setPhase('폭주 · 결전 2단계', true); audio.cue('roar', .58, { wet: .12 }); if (enemy.trueBoss) audio.bossRage(true); showBanner(hudRoot, bossLabel + ' 폭주', duel?.foe.rage ? duel.foe.rage : touchMode ? '땅을 가르는 충격파 — 스틱을 위로 튕겨 점프' : '땅을 가르는 충격파 — W 두 번 눌러 점프'); shake = Math.max(shake, 12); colorFlash = Math.max(colorFlash, .12); slowUntil = Math.max(slowUntil, now + 420); }
      if (duel && duelStep(enemy, now, dt)) { constrainEnemy(enemy, bounds); continue; }
      if (enemy.trueBoss && enemy.enraged && now > (enemy.shockwaveAt || 0) && Math.abs(player.x - enemy.x) < 900 && now > enemy.actionUntil) {
        enemy.shockwaveAt = now + 4200 + Math.random() * 1800;
        enemy.action = 'attack'; enemy.actionStarted = now; enemy.actionDuration = 640; enemy.actionUntil = now + 640;
        const waveDir = Math.sign(player.x - enemy.x) || 1;
        setTimeout(() => {
          if (ended || paused || outro || enemy.deadAt) return;
          const t0 = performance.now();
          shockwaves.push({ x: enemy.x + waveDir * 70, lane: enemy.lane, dir: waveDir, speed: 640, life: 1.5, max: 1.5, color: bossProfile.glow, hit: false });
          audio.hit(true); shake = Math.max(shake, 13); colorFlash = Math.max(colorFlash, .10);
          for (let i = 0; i < 22; i++) dust.push({ x: enemy.x + waveDir * 60, y: ground() + enemy.lane - Math.random() * 26, vx: waveDir * (120 + Math.random() * 340), vy: -60 - Math.random() * 190, life: .3 + Math.random() * .4, max: .7, color: i % 3 ? bossProfile.glow : '#fff2cf', glow: true, element: 'shard', rotation: Math.random() * 6.28 });
        }, 430);
      }
      if (enemy.grabbed) { enemy.action = 'hit'; constrainEnemy(enemy, bounds); continue; }
      const dx = player.x - enemy.x, distance = Math.abs(dx), laneGap = player.lane - enemy.lane;
      enemy.facing = dx >= 0 ? 1 : -1;
      const attackRange = duel ? duelReach(duelNextMove(enemy)) * .9 : enemy.role === 'archer' ? 390 : enemy.boss ? bossProfile.attackRange : 150;
      if (now < enemy.hitUntil) enemy.action = 'hit';
      else if (Math.abs(laneGap) > 24) { enemy.action = 'run'; enemy.lane += Math.sign(laneGap) * enemy.speed * 0.52 * dt; if (distance > 220) enemy.x += Math.sign(dx) * enemy.speed * 0.45 * dt; }
      else if (distance > attackRange) { enemy.action = 'run'; enemy.x += Math.sign(dx) * enemy.speed * dt; }
      // 동시에 달려드는 수를 파에 따라 늘린다. 이게 고정 2명이면 적이 아무리
      // 늘어나도 줄 서서 기다리기만 해 후반이 오히려 심심해진다.
      else if (now > enemy.attackAt && (enemy.boss || attackOrder.indexOf(enemy) < attackerBudget(wave) + (enemy.role === 'archer' ? 1 : 0))) {
        enemy.action = 'attack'; enemy.actionStarted = now; enemy.actionDuration = enemy.role === 'archer' ? 700 : enemy.boss ? (bossProfile.actionDuration || 520) : 430; enemy.actionUntil = now + enemy.actionDuration;
        const cooldown = Math.max(680, 1340 - wave * 55) * diff.cooldown * (enemy.boss ? (bossProfile.cooldownScale || .92) : 1) * (enemy.rallied ? .82 : 1); enemy.attackAt = now + cooldown + Math.random() * 360;
        const strike = () => {
          const strikeNow = performance.now();
          const hitRange = enemy.role === 'archer' ? 520 : enemy.boss ? bossProfile.hitRange : 185;
          if (ended || paused || outro || enemy.deadAt || enemy.grabbed || strikeNow < (enemy.familyBindUntil || 0) || (duel ? !duelHits(enemy) : Math.abs(player.x - enemy.x) > hitRange || Math.abs(player.lane - enemy.lane) > 62)) return;
          if (enemy.role === 'archer' || (enemy.boss && bossProfile.kind === 'celestial')) {
            const drawH = Math.min(300, height * .47), distance = Math.max(180, Math.abs(player.x - enemy.x)), travel = distance / (enemy.boss ? 1120 : 980);
            enemyArrows.push({ x: enemy.x + enemy.facing * 56, lane: enemy.lane, height: drawH * (enemy.boss ? .68 : .62), vx: enemy.facing * (enemy.boss ? 1120 : 980), laneV: (player.lane - enemy.lane) / travel, vz: ((drawH * .56) - drawH * (enemy.boss ? .68 : .62) + 260 * travel * travel) / travel, life: 1.45, max: 1.45, hit: false, trailAt: strikeNow, phase: Math.random() * Math.PI * 2, color: enemy.boss ? bossProfile.glow : '#ff6e63', damage: enemy.boss ? 12 : 8 });
            audio.bow();
            return;
          }
          if (enemy.boss && bossProfile.kind === 'bull') { enemy.x += enemy.facing * 82; shake = Math.max(shake, 10); }
          if (strikeNow < player.counterUntil) {
            player.counterUntil = 0; player.action = 'heavy'; player.actionStarted = strikeNow; player.actionDuration = 360; player.actionUntil = strikeNow + 360; player.hitDone = true;
            enemy.hp = Math.max(0, enemy.hp - (enemy.boss ? 52 : 78)); if (enemy.hp > 0) audio.enemyVoice(false, Math.max(-.8, Math.min(.8, (enemy.x - player.x) / 600)), enemy); enemy.hitUntil = strikeNow + 520; enemy.x -= enemy.facing * 125; addImpact(enemy.x, enemy.lane, true, enemy.hp <= 0); audio.hit(true); audio.shout(true); shake = 15; hitstopUntil = strikeNow + 82; gainRage(18);
            if (enemy.hp <= 0) { enemy.deadAt = strikeNow; player.ko += 1; rewardKoHeal(); audio.enemyVoice(true, Math.max(-.8, Math.min(.8, (enemy.x - player.x) / 600)), enemy); }
            return;
          }
          if (strikeNow < player.invulnerableUntil) return;
          const enemyDamage = Math.round((enemy.boss ? bossProfile.damage : enemy.role === 'heavy' ? 16 : 11) * (1 + Math.max(0, wave - 2) * .09) * diff.enemyDamage * growth.enemyDamage * (enemy.rallied ? 1.12 : 1));
          player.hp = Math.max(0, player.hp - enemyDamage); player.invulnerableUntil = strikeNow + 520; floatText(`-${enemyDamage}`, player.x, player.lane, enemy.boss ? bossProfile.glow : '#ff9b80', enemy.boss ? 1.18 : 1.04); shake = enemy.boss ? 14 : 8; audio.hit(enemy.boss); playerHud.hurt();
          if (player.mounted && Math.random() < (enemy.boss ? .38 : .25)) knockOffMount(strikeNow, '충격으로 ' + mountLabel + ' 이탈', mountLabel + ' 가까이에서 F로 다시 탑승');
          duelMercy();
          if (player.hp <= 0) beginOutro(false, strikeNow);
        };
        if (duel) {
          enemy.move = duelNextMove(enemy); enemy.moveCount = (enemy.moveCount || 0) + 1;
          enemy.chainLeft = (bossProfile.chain || 0) + (enemy.enraged && bossProfile.chainWindup ? 1 : 0);
          duelWindup(enemy, now, bossProfile.windup, strike); enemy.attackAt = enemy.strikeAt + bossProfile.gap * diff.cooldown + Math.random() * 360;
        }
        else setTimeout(strike, enemy.role === 'archer' ? 360 : 250);
      } else if (now > enemy.actionUntil) {
        enemy.action = 'idle';
        if (distance < 205) enemy.lane += Math.sign((enemy.lane - player.lane) || (enemy.x - player.x)) * enemy.speed * .22 * dt;
      }
      for (const other of enemies) {
        if (other === enemy || other.deadAt || other.grabbed) continue;
        const apartX = enemy.x - other.x, apartLane = enemy.lane - other.lane;
        if (Math.abs(apartX) < 72 && Math.abs(apartLane) < 34) {
          enemy.x += Math.sign(apartX || (enemy.x - player.x) || 1) * enemy.speed * .24 * dt;
          enemy.lane += Math.sign(apartLane || enemy.lane || 1) * enemy.speed * .18 * dt;
        }
      }
      constrainEnemy(enemy, bounds);
    }
    if (duel && boss) { boss.duelX = boss.x; boss.duelHp = boss.hp; }
    bossHud.setHp(boss ? boss.hp / boss.maxHp : 0);
    if (!living && !ended) {
      combatLocked = false; waveDelay += dt; maybeDropQuizScroll();
      // 앞에 두루마리가 놓여 있으면 다음 파를 최대 6초까지 기다려 준다(지나치거나 먹으면 바로 진행).
      const scrollAhead = !quizOpen && props.some((prop) => prop.type === 'scroll' && !prop.collected && prop.wave === wave && prop.x > player.x - 140);
      if (wave < TOTAL_WAVES && !quizOpen && waveDelay > (scrollAhead ? 6.0 : 1.0)) { expireQuizScrolls(); spawnWave(); }
      else if (wave >= TOTAL_WAVES && waveDelay > 1.1) finish(true);
    }
    refreshCombo(); refreshCrisis(now);
    advanceEffects(dt, now);
  }
  // 카메라·입자·번쩍임·HUD. 평소 전투와 절정 연출이 같이 쓴다.
  function advanceEffects(dt, now) {
    const cameraLead = player.facing * (player.mounted ? 88 : 42);
    const showBoss = !!intro?.pan && now - intro.at < 640;
    const duelBoss = duel && enemies[0], view = width / duelZoom();
    // 일기토는 둘의 한가운데를 비추되 내 장수가 화면 끝에 잘리지 않게 한다.
    const cameraGoal = duelBoss ? clamp((player.x + duelBoss.x) / 2 - view * (height < 500 ? .4 : .5), player.x - view + 120, player.x - 120)
      : showBoss ? intro.boss.x - width * .56
      // 폰은 좁아서 쓰러지는 몸이 화면 밖으로 나간다: 적장(글자가 뜨기 전까지)이나 쓰러지는 장수 쪽으로 카메라를 옮긴다.
      : outro && width < 700 && !outro.titled ? (outro.win ? outro.boss.x - width * .32 : player.x - player.facing * 150 - width * .5)
      : player.x + cameraLead - width * 0.34;
    cameraX += (Math.max(0, Math.min(worldWidth - width, cameraGoal)) - cameraX) * (1 - Math.exp(-dt * (intro?.pan || (outro && width < 700) ? 13 : 6)));
    if (now > ambientAt) {
      ambientAt = now + 220 + Math.random() * 260;
      dust.push({ x: cameraX + Math.random() * width, y: ground() - 40 - Math.random() * height * .55, vx: -12 + Math.random() * 28, vy: -18 - Math.random() * 34, life: 1.2 + Math.random() * 1.8, max: 3, color: Math.random() > .32 ? '#df7b32' : '#f4c45e', ambient: true, glow: true });
    }
    if ((['musou', 'whirlwind', 'dash', 'heavy', 'mountedCharge', 'mountedSweep'].includes(player.action) || (player.action === 'attack' && player.attackStep === 3)) && now > player.afterimageAt) {
      player.afterimageAt = now + (player.action === 'mountedCharge' ? 46 : player.action === 'musou' ? 52 : player.action === 'dash' || player.action === 'attack' ? 62 : 72);
      const swing = (now - player.actionStarted) / Math.max(1, player.actionDuration) < .46 ? 2 : 3, frame = attackFramesSwapped ? 5 - swing : swing;
      afterimages.push({ x: player.x, lane: player.lane, y: player.y, mounted: player.mounted, ranged: player.action === 'ranged', frame, facing: player.facing, life: .24, max: .24 });
    }
    effects.forEach((effect) => effect.life -= dt); effects = effects.filter((effect) => effect.life > 0);
    impacts.forEach((impact) => impact.life -= dt); impacts = impacts.filter((impact) => impact.life > 0);
    afterimages.forEach((ghost) => ghost.life -= dt); afterimages = afterimages.filter((ghost) => ghost.life > 0);
    dust.forEach((particle) => { particle.life -= dt; particle.x += particle.vx * dt; particle.y += particle.vy * dt; if (particle.rotation != null) particle.rotation += (particle.spin || 0) * dt; if (!particle.ambient) particle.vy += 520 * dt; });
    // 화면 밖 입자는 계속 그려봐야 안 보인다 — 수명 전이라도 버린다.
    const cullL = cameraX - 220, cullR = cameraX + width + 220;
    dust = dust.filter((particle) => particle.life > 0 && particle.x > cullL && particle.x < cullR);
    // 상한선. 무쌍 난타 중에 수천 개까지 불어나면 프레임이 무너진다.
    const dustCap = Math.round(460 * q());
    if (dust.length > dustCap) dust.splice(0, dust.length - dustCap);
    cameraKick *= Math.exp(-dt * 5.2);
    const zoomTarget = now < bossIntroUntil ? (touchCapable ? 1 : 1.085) : 1 + cameraKick * (touchCapable ? .35 : 1);
    if (outro?.win && width >= 700 && !calmMotion) {
      // 마지막 한 방: 0.09초 뒤 빠르게 1.06배로 다가갔다가 글자가 뜰 때 물러난다.
      const t = now - outro.at; cameraZoom = 1 + .06 * (t < 1000 ? clamp((t - 90) / 120, 0, 1) : clamp(1 - (t - 1000) / 400, 0, 1));
    } else cameraZoom += (zoomTarget - cameraZoom) * (1 - Math.exp(-dt * 9));
    colorFlash *= Math.exp(-dt * 15); shake *= Math.exp(-dt * 11);
    playerHud.setDashCooldown(player.dashReady - now, player.dashCooldownTotal || dashTechnique.cooldown * growth.cooldown);
    playerHud.setHp(player.hp / player.maxHp); playerHud.setRage(player.rage / 100); playerHud.setCombo(player.combo); playerHud.setKo(player.ko); playerHud.setStage(wave, TOTAL_WAVES); playerHud.setMount(player.mounted, mountLabel, supportsMount);
    refreshMountedUi(now);
  }
  function drawBackground() {
    if (assets.duelArena) {
      // 비무대 그림 한 장: 난간 위쪽은 천천히, 돌바닥은 발과 같은 빠르기로 흐른다.
      const image = assets.duelArena, cut = .663, edge = Math.min(ground() - 92 * duelZoom(), height * .7), top = image.height * cut, zoom = duelZoom();
      const strip = (sy, sh, y, h, depth) => {
        const w = image.width * (h / sh), first = Math.floor(cameraX * zoom * depth / w);
        for (let i = first; i * w - cameraX * zoom * depth < width; i++) {
          ctx.save(); ctx.translate(i * w - cameraX * zoom * depth + (i % 2 ? w : 0), 0); if (i % 2) ctx.scale(-1, 1);
          ctx.drawImage(image, 0, sy, image.width, sh, 0, y, w + 1, h); ctx.restore();
        }
      };
      strip(0, top, 0, edge, .3); strip(top, image.height - top, edge, height - edge, 1);
      return;
    }
    if (paintedBackground) {
      ctx.fillStyle = '#111217'; ctx.fillRect(0, 0, width, height);
      const drawLayer = (image, depth, y, targetH, alpha = 1) => {
        const scale = Math.max(width / image.width, targetH / image.height);
        const drawW = image.width * scale, drawH = image.height * scale;
        const parallax = ((cameraX * depth) % drawW + drawW) % drawW;
        const drawY = y + (targetH - drawH) * .5;
        ctx.save(); ctx.globalAlpha = alpha; ctx.beginPath(); ctx.rect(0, y, width, targetH); ctx.clip();
        for (let i = -1; i <= 1; i++) {
          const tileX = i * drawW - parallax;
          if (tileX > width || tileX + drawW < 0) continue;
          if (i % 2) { ctx.save(); ctx.translate((i + 1) * drawW - parallax, 0); ctx.scale(-1, 1); ctx.drawImage(image, 0, drawY, drawW, drawH); ctx.restore(); }
          else ctx.drawImage(image, tileX, drawY, drawW, drawH);
        }
        ctx.restore();
      };
      drawLayer(paintedBackground.far, .06, 0, height);
      drawLayer(paintedBackground.mid, .30, 0, height, .88);
      drawLayer(paintedGroundLayer || paintedBackground.ground, 1, height * .54, height * .46);
      const shade = ctx.createLinearGradient(0, 0, 0, height); shade.addColorStop(0, 'rgba(7,10,15,.02)'); shade.addColorStop(.6, 'rgba(11,8,8,.04)'); shade.addColorStop(1, 'rgba(5,3,3,.35)'); ctx.fillStyle = shade; ctx.fillRect(0, 0, width, height);
      scenery?.drawParticles(ctx, cameraX, width, height, performance.now(), q());
      return;
    }
    // 그림 한 장이라도 로드에 실패하면 기존 절차 배경이 안전한 폴백이다.
    if (scenery) {
      scenery.draw(ctx, cameraX, width, height, performance.now(), q());
      if (['salsu', 'gwiju', 'haengju'].includes(stageKey)) {
        // 강가·고개·산성 모두 발밑의 실제 전투 지면이 필요하다.
        const floorTop = ground() - 108;
        const [top, bottom] = scenery.scene.ground;
        const earth = ctx.createLinearGradient(0, floorTop, 0, height);
        earth.addColorStop(0, top); earth.addColorStop(1, bottom);
        ctx.fillStyle = earth; ctx.fillRect(0, floorTop, width, height - floorTop);
        ctx.fillStyle = 'rgba(222,211,175,.23)'; ctx.fillRect(0, floorTop, width, 3);
        const shift = ((cameraX * .7) % 173 + 173) % 173;
        for (let i = -1; i < Math.ceil(width / 173) + 1; i++) {
          const x = i * 173 - shift;
          ctx.fillStyle = 'rgba(20,22,19,.21)'; ctx.fillRect(x + 18, floorTop + 36 + (i % 3) * 21, 65, 2);
          ctx.fillStyle = 'rgba(230,221,188,.11)'; ctx.fillRect(x + 96, floorTop + 95 + (i % 2) * 33, 46, 2);
        }
      } else if (stageKey === 'fancheng') {
        // 앞으로 나아갈수록 물이 차오른다. 판정과 무관한 배경 표현이다.
        const rise = Math.max(0, Math.min(1, cameraX / 5200)), now = performance.now();
        const waterTop = ground() - 96 - rise * 70;
        const flood = ctx.createLinearGradient(0, waterTop, 0, height);
        flood.addColorStop(0, 'rgba(96,124,128,.78)'); flood.addColorStop(.4, 'rgba(70,92,96,.86)'); flood.addColorStop(1, 'rgba(38,50,54,.94)');
        ctx.fillStyle = flood; ctx.fillRect(0, waterTop, width, height - waterTop);
        ctx.fillStyle = 'rgba(214,232,226,.30)'; ctx.fillRect(0, waterTop, width, 2);
        const flow = ((cameraX * .9 + now * .05) % 150 + 150) % 150;
        for (let row = 0; row < 9; row++) {
          const y = waterTop + 14 + row * 26 + Math.sin(now * .002 + row) * 3;
          ctx.fillStyle = 'rgba(214,232,226,' + (.16 - row * .012) + ')';
          for (let x = -150 - flow + (row % 2) * 70; x < width + 150; x += 150) ctx.fillRect(x, y, 48 + (row % 3) * 14, 2);
        }
      } else if (stageKey === 'myeongnyang') {
        // 실제 해전은 배 위 전투다. 원경의 바다는 남기고 발밑에는 갑판을 깐다.
        const deckTop = ground() - 108;
        const wood = ctx.createLinearGradient(0, deckTop, 0, height);
        wood.addColorStop(0, '#80634a'); wood.addColorStop(.55, '#604632'); wood.addColorStop(1, '#35271f');
        ctx.fillStyle = wood; ctx.fillRect(0, deckTop, width, height - deckTop);
        ctx.fillStyle = '#2c2924'; ctx.fillRect(0, deckTop - 11, width, 13);
        ctx.fillStyle = '#b0906d'; ctx.fillRect(0, deckTop + 1, width, 3);
        const plankShift = ((cameraX % 180) + 180) % 180;
        for (let row = 0; row < 12; row++) {
          const y = deckTop + 18 + row * 29;
          ctx.fillStyle = 'rgba(22,14,10,.29)'; ctx.fillRect(0, y, width, 2);
          ctx.fillStyle = 'rgba(204,163,119,.12)'; ctx.fillRect(0, y + 3, width, 1);
          for (let x = -180 - plankShift + (row % 2) * 90; x < width + 180; x += 180) {
            ctx.fillStyle = 'rgba(19,11,8,.25)'; ctx.fillRect(x, y + 3, 2, 26);
          }
        }
      }
      return;
    }
    const image = assets.background, scale = Math.max(width / image.width, height / image.height), drawW = image.width * scale, drawH = image.height * scale, parallax = (cameraX * 0.10) % drawW;
    ctx.fillStyle = '#171716'; ctx.fillRect(0, 0, width, height);
    // 배경 타일은 drawW >= width 라 화면에 최대 2장만 걸친다. 3장을 다 그리면
    // 매 프레임 전체화면 blit 를 한 번 헛으로 하는 셈 — 화면 밖 타일은 건너뛴다.
    for (let i = -1; i <= 1; i++) {
      const tileX = i * drawW - parallax;
      if (tileX > width || tileX + drawW < 0) continue;
      ctx.save();
      if (i % 2) { ctx.translate((i + 1) * drawW - parallax, 0); ctx.scale(-1, 1); ctx.drawImage(image, 0, (height - drawH) * 0.5, drawW, drawH); }
      else ctx.drawImage(image, tileX, (height - drawH) * 0.5, drawW, drawH);
      ctx.restore();
    }
    const shade = ctx.createLinearGradient(0, 0, 0, height); shade.addColorStop(0, 'rgba(9,14,17,.05)'); shade.addColorStop(.62, 'rgba(20,13,8,.03)'); shade.addColorStop(1, 'rgba(6,4,2,.48)'); ctx.fillStyle = shade; ctx.fillRect(0, 0, width, height);
  }

  // 원점 기준으로 만든 그라디언트는 매 프레임 동일하다 — translate 로 옮겨
  // 쓰면 되므로 한 번만 만들어 재사용한다(프레임당 20여 개 생성 제거).
  const gradientCache = {};
  const cachedRadial = (key, r0, r1, stops) => {
    let g = gradientCache[key];
    if (!g) {
      g = ctx.createRadialGradient(0, 0, r0, 0, 0, r1);
      for (const [offset, color] of stops) g.addColorStop(offset, color);
      gradientCache[key] = g;
    }
    return g;
  };

  function drawAtmosphere(now, floorY, foreground = false) {
    ctx.save();
    if (!foreground) {
      const distanceHaze = ctx.createLinearGradient(0, height * .24, 0, floorY); distanceHaze.addColorStop(0, 'rgba(126,157,163,.05)'); distanceHaze.addColorStop(.55, 'rgba(142,160,151,.13)'); distanceHaze.addColorStop(1, 'rgba(82,73,60,.04)'); ctx.fillStyle = distanceHaze; ctx.fillRect(0, height * .18, width, floorY - height * .18);
      const torches = [640, 1320, 2110, 2870, 3650, 4380];
      ctx.globalCompositeOperation = 'screen';
      for (let i = 0; i < torches.length; i++) {
        const x = torches[i] - cameraX, y = floorY - 140 - (i % 3) * 34;
        if (x < -240 || x > width + 240) continue;
        const pulse = 1 + Math.sin(now * .009 + i * 2.1) * .12;
        const glow = cachedRadial('torch', 4, 175, [[0, 'rgba(255,222,125,.42)'], [.18, 'rgba(255,133,44,.20)'], [1, 'rgba(128,38,12,0)']]);
        ctx.save(); ctx.translate(x, y); ctx.scale(pulse, pulse); ctx.fillStyle = glow; ctx.fillRect(-190, -190, 380, 380); ctx.restore();
      }
      ctx.globalCompositeOperation = 'source-over';
      const fogCount = Math.round(8 * q());
      for (let i = 0; i < fogCount; i++) {
        const drift = (now * (.008 + i * .0007) * (i % 2 ? 1 : -1)), x = ((i * 293 - cameraX * (.12 + i * .012) + drift) % (width + 520)) - 260, y = floorY - 76 + (i % 4) * 24 + Math.sin(now * .0015 + i) * 13;
        const fog = cachedRadial('fog', 4, 112, [[0, 'rgba(205,211,195,.10)'], [.5, 'rgba(155,165,151,.055)'], [1, 'rgba(110,119,109,0)']]);
        ctx.save(); ctx.translate(x, y); ctx.scale(2.6 + (i % 3) * .55, .48 + (i % 2) * .16); ctx.fillStyle = fog; ctx.beginPath(); ctx.arc(0, 0, 112, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
    } else {
      const lowShade = ctx.createLinearGradient(0, floorY - 30, 0, height); lowShade.addColorStop(0, 'rgba(13,10,8,0)'); lowShade.addColorStop(1, 'rgba(8,5,4,.52)'); ctx.fillStyle = lowShade; ctx.fillRect(0, floorY - 30, width, height - floorY + 30);
      const smokeCount = Math.round(6 * q());
      for (let i = 0; i < smokeCount; i++) {
        const x = ((i * 347 - cameraX * .42 - now * (.014 + i * .001)) % (width + 460)) - 230, y = floorY + 70 + (i % 3) * 30;
        const smoke = cachedRadial('smoke', 8, 128, [[0, 'rgba(34,28,24,.16)'], [.65, 'rgba(24,21,19,.10)'], [1, 'rgba(16,14,13,0)']]);
        ctx.save(); ctx.translate(x, y); ctx.scale(2.2 + i * .18, .42 + (i % 2) * .16); ctx.fillStyle = smoke; ctx.beginPath(); ctx.arc(0, 0, 128, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
    }
    ctx.restore();
  }

  function drawShadow(x, y, scale = 1, alpha = 0.4, foot = null) {
    const gradient = cachedRadial('shadow', 2, 90, [[0, 'rgba(0,0,0,.72)'], [1, 'rgba(0,0,0,0)']]);
    if (foot) y -= foot.up * foot.height;
    ctx.save(); ctx.translate(x - cameraX, y); ctx.scale(scale, 1); ctx.globalAlpha = alpha; ctx.fillStyle = gradient; ctx.beginPath(); ctx.ellipse(0, 0, 92, 20, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    if (!foot) return;
    // 발 닿는 곳: 발 너비만큼 납작하고 진한 타원 한 겹.
    const contact = cachedRadial('contact', 0, 100, [[0, 'rgba(14,8,4,.95)'], [.55, 'rgba(14,8,4,.78)'], [1, 'rgba(14,8,4,0)']]);
    const half = clamp((foot.right - foot.left) * .5 * foot.height + 20, 46, 170) * (foot.air ? .7 : 1);
    ctx.save(); ctx.translate(x - cameraX + (foot.left + foot.right) * .5 * foot.height * foot.facing, y - 5); ctx.scale(half / 100, .13); ctx.globalAlpha = Math.min(.8, alpha * 1.6); ctx.fillStyle = contact; ctx.beginPath(); ctx.arc(0, 0, 100, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }

  // 아이템 종류별 정체성. 어두운 전장 배경에서 작은 도형만으로는 뭔지
  // 알아볼 수 없어서 색·아이콘·이름표를 함께 준다.
  const PICKUP_STYLE = {
    food: { color: '#ff6a4d', label: '전투식량', detail: '체력 +56', src: [0, 300, 512, 560], width: 88, height: 96 },
    weapon: { color: '#8fd8ff', label: '명검', detail: '공격력 상승', src: [512, 70, 512, 850], width: 78, height: 112 },
    bell: { color: '#ffd24a', label: '소환령', detail: '탈것 호출', src: [1024, 150, 512, 700], width: 102, height: 112 },
    // 아틀라스에 칸이 없어 벡터로 그린다(drawQuizScroll).
    scroll: { color: '#ffd86b', label: '? 두루마리', detail: '문제 풀고 무기 강화' },
  };

  // ? 두루마리. shadowBlur·그라데이션 없이 단색 도형만 쓴다(아이패드).
  function drawQuizScroll(prop, style, lift, pulse, now) {
    const drop = (prop.fall || 0), dropY = drop * drop * 220;
    ctx.save();
    ctx.translate(0, -lift - 36 - dropY);
    ctx.rotate(Math.sin(now * .0024 + prop.x) * .07 + drop * 1.4);
    const w = 84, h = 62;
    // 종이
    ctx.fillStyle = '#f6e6b8'; ctx.strokeStyle = '#6b3f1c'; ctx.lineWidth = 3;
    ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(-w / 2, -h / 2, w, h, 5); else ctx.rect(-w / 2, -h / 2, w, h); ctx.fill(); ctx.stroke();
    ctx.globalAlpha = .55; ctx.strokeStyle = '#c9a56a'; ctx.lineWidth = 1.4;
    for (const yy of [-h * .32, h * .32]) { ctx.beginPath(); ctx.moveTo(-w * .38, yy); ctx.lineTo(w * .38, yy); ctx.stroke(); }
    ctx.globalAlpha = 1;
    // 양쪽 두루마리 축
    for (const side of [-1, 1]) {
      const cx = side * (w / 2 + 3);
      ctx.fillStyle = '#8a4b22'; ctx.strokeStyle = '#3e1f0d'; ctx.lineWidth = 2;
      ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(cx - 6, -h / 2 - 7, 12, h + 14, 5); else ctx.rect(cx - 6, -h / 2 - 7, 12, h + 14); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e2b14e';
      ctx.beginPath(); ctx.arc(cx, -h / 2 - 9, 4.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx, h / 2 + 9, 4.2, 0, Math.PI * 2); ctx.fill();
    }
    // 큰 물음표
    const beat = 1 + pulse * .08;
    ctx.scale(beat, beat);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `900 50px ${CANVAS_IMPACT_FONT}`;
    ctx.lineWidth = 6; ctx.strokeStyle = '#fff7dc'; ctx.strokeText('?', 0, 2);
    ctx.fillStyle = '#c3231a'; ctx.fillText('?', 0, 2);
    ctx.restore();
    if (drop > .25) return;
    // 이름표
    ctx.save();
    ctx.translate(0, -lift + 26);
    ctx.globalAlpha = .82 + pulse * .18;
    ctx.fillStyle = 'rgba(10, 6, 6, .88)'; ctx.strokeStyle = style.color; ctx.lineWidth = 1.5;
    ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(-58, -13, 116, 30, 8); else ctx.rect(-58, -13, 116, 30); ctx.fill(); ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `900 12px ${CANVAS_IMPACT_FONT}`; ctx.fillStyle = '#fff7df'; ctx.fillText(style.label, 0, -4);
    ctx.font = `700 9px ${CANVAS_UI_FONT}`; ctx.fillStyle = style.color; ctx.fillText(style.detail, 0, 10);
    ctx.restore();
  }

  // 무기 단계 빛: 발밑 고리 + 단계 수만큼 떠오르는 불티(4단계는 불꽃 혀). 단색·저비용.
  function drawWeaponAura(x, baseY, now) {
    const info = quizInfo();
    if (!info.steps) return;
    const lv = info.steps / 2;
    const pulse = .5 + Math.sin(now * .007) * .5, mountedScale = player.mounted ? 1.45 : 1;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = .28 + lv * .06 + pulse * .14; ctx.strokeStyle = info.color; ctx.lineWidth = 2 + lv * .7;
    ctx.beginPath(); ctx.ellipse(x, baseY + 2, (46 + lv * 6) * mountedScale, (12 + lv * 1.5) * mountedScale, 0, 0, Math.PI * 2); ctx.stroke();
    const motes = Math.round((2 + lv * 2) * Math.max(.5, q()));
    ctx.fillStyle = info.color;
    for (let i = 0; i < motes; i++) {
      const phase = (now * .00055 + i / motes) % 1, angle = i * 2.399 + now * .0012;
      const px = x + Math.cos(angle) * (30 + (i % 3) * 12) * mountedScale, py = baseY - phase * (150 + lv * 18) * mountedScale;
      ctx.globalAlpha = (1 - phase) * (.45 + lv * .1);
      ctx.beginPath(); ctx.arc(px, py, 2 + lv * .55, 0, Math.PI * 2); ctx.fill();
    }
    if (info.tier >= 4) {
      ctx.fillStyle = '#ffb347';
      for (let i = 0; i < 5; i++) {
        const fx = x + (i - 2) * 16 * mountedScale, flick = 18 + Math.sin(now * .02 + i * 1.7) * 8;
        ctx.globalAlpha = .34 + pulse * .2;
        ctx.beginPath(); ctx.moveTo(fx - 7, baseY + 2); ctx.quadraticCurveTo(fx - 2, baseY - flick * .6, fx, baseY - flick * mountedScale); ctx.quadraticCurveTo(fx + 2, baseY - flick * .6, fx + 7, baseY + 2); ctx.closePath(); ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawProp(prop, floorY, now = 0) {
    if (prop.collected) return;
    const x = prop.x - cameraX, y = floorY + prop.lane;
    // 화면 밖 소품은 그리지 않는다. 상자 하나가 그림자 붙은 그리기 4번이라 전장 전체를 매 프레임 그리면 느리다.
    if (x < -220 || x > width + 220) return;
    const style = PICKUP_STYLE[prop.type];

    if (style) {
      // 아이템은 바닥에서 살짝 떠서 위아래로 흔들린다 — 배경 소품이 아니라
      // "주울 수 있는 것"이라는 신호.
      const bob = Math.sin(now * .004 + prop.x) * 7, lift = 34 + bob, pulse = .5 + Math.sin(now * .006 + prop.x) * .5;
      ctx.save(); ctx.translate(x, y);
      // 바닥 표식 — 발밑에 있으니 밟고 지나가면 된다는 걸 알려준다.
      ctx.save(); ctx.globalAlpha = .30 + pulse * .30; ctx.strokeStyle = style.color; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(0, 0, 34 + pulse * 7, 11 + pulse * 3, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      // 발광 후광
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .30 + pulse * .22;
      const halo = cachedRadial('pickup', 3, 62, [[0, 'rgba(255,255,255,.55)'], [.42, 'rgba(255,255,255,.16)'], [1, 'rgba(255,255,255,0)']]);
      ctx.translate(0, -lift - 14); ctx.fillStyle = halo; ctx.fillRect(-62, -62, 124, 124); ctx.restore();

      // 회전하는 룬 고리 — 평범한 소품이 아니라 "보상"으로 보이게 한다.
      ctx.save(); ctx.translate(0, -lift - 12); ctx.globalCompositeOperation = 'lighter';
      const spin = now * .0011 + prop.x;
      for (const [rot, rx, ry, a] of [[spin, 46, 15, .34], [-spin * .72, 33, 24, .22]]) {
        ctx.save(); ctx.rotate(rot * .35); ctx.globalAlpha = a + pulse * .18;
        ctx.strokeStyle = style.color; ctx.lineWidth = 1.6; ctx.setLineDash([9, 13]); ctx.lineDashOffset = -rot * 26;
        ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
      }
      // 고리를 도는 작은 불티
      for (let i = 0; i < 3; i++) {
        const a = spin * 1.6 + i * 2.09, px = Math.cos(a) * 46, py = Math.sin(a) * 15;
        ctx.globalAlpha = .5 + Math.sin(a) * .3; ctx.fillStyle = '#fff6d8';
        ctx.beginPath(); ctx.arc(px, py, 2.2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();

      if (prop.type === 'scroll') { drawQuizScroll(prop, style, lift, pulse, now); ctx.restore(); return; }
      // 생성형 프리미엄 아이템 아틀라스. 기존의 단순 도형은 로딩 실패 시에만
      // 아래 레거시 드로어로 남기고, 정상 상태에서는 재질이 살아 있는 픽업을 쓴다.
      if (assets.itemPickups && style.src) {
        const [sx, sy, sw, sh] = style.src;
        const dw = style.width, dh = style.height;
        const itemY = -lift - 8, frameY = itemY - dh * .52;
        ctx.save();
        ctx.translate(0, frameY);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = .34 + pulse * .18;
        ctx.shadowColor = style.color; ctx.shadowBlur = 22;
        ctx.strokeStyle = style.color; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(0, 0, Math.max(dw, dh) * .47, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = .24 + pulse * .14;
        ctx.setLineDash([5, 9]); ctx.lineDashOffset = -now * .035;
        ctx.beginPath(); ctx.arc(0, 0, Math.max(dw, dh) * .58, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
        ctx.restore();

        ctx.save();
        ctx.globalAlpha = .98;
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(assets.itemPickups, sx, sy, sw, sh, -dw * .5, itemY - dh * .5, dw, dh);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = .26 + pulse * .18;
        const shineX = -dw * .44 + ((now * .00018 + prop.x * .01) % 1) * dw * 1.7;
        ctx.fillStyle = '#ffffff'; ctx.shadowColor = style.color; ctx.shadowBlur = 12;
        ctx.fillRect(shineX, itemY - dh * .40, Math.max(3, dw * .08), dh * .18);
        ctx.restore();

        ctx.save();
        ctx.translate(0, itemY + 10);
        ctx.globalAlpha = .82 + pulse * .18;
        ctx.fillStyle = 'rgba(10, 6, 6, .88)'; ctx.strokeStyle = style.color; ctx.lineWidth = 1.5;
        ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(-48, -13, 96, 30, 8); else ctx.rect(-48, -13, 96, 30); ctx.fill(); ctx.stroke();
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = `900 12px ${CANVAS_IMPACT_FONT}`; ctx.fillStyle = '#fff7df'; ctx.fillText(style.label, 0, -4);
        ctx.font = `700 9px ${CANVAS_UI_FONT}`; ctx.fillStyle = style.color; ctx.fillText(style.detail, 0, 10);
        ctx.restore();
        ctx.restore();
        return;
      }

      ctx.save(); ctx.translate(0, -lift);
      // 살짝 좌우로 흔들리며 떠 있는 느낌
      ctx.rotate(Math.sin(now * .0022 + prop.x) * .09);
      ctx.shadowColor = style.color; ctx.shadowBlur = 18;
      if (prop.type === 'food') {
        // 뼈 붙은 고깃덩이 — 명암·구운 자국·김까지.
        ctx.save(); ctx.rotate(-.2);
        ctx.strokeStyle = '#2a1109'; ctx.lineWidth = 5; ctx.lineJoin = 'round';
        const meat = ctx.createLinearGradient(-26, -34, 20, 4);
        meat.addColorStop(0, '#d1613a'); meat.addColorStop(.42, '#a3361f'); meat.addColorStop(1, '#5d1a0e');
        ctx.fillStyle = meat;
        ctx.beginPath(); ctx.moveTo(-30, -14); ctx.bezierCurveTo(-34, -36, -6, -44, 12, -33);
        ctx.bezierCurveTo(28, -25, 26, -4, 8, 3); ctx.bezierCurveTo(-12, 10, -26, 4, -30, -14); ctx.closePath();
        ctx.stroke(); ctx.fill();
        // 구운 자국
        ctx.globalAlpha = .5; ctx.strokeStyle = '#3d1206'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(-20, -26); ctx.lineTo(2, -18); ctx.moveTo(-17, -14); ctx.lineTo(6, -6); ctx.stroke();
        // 윤기
        ctx.globalAlpha = .42; ctx.fillStyle = '#ffbe93';
        ctx.beginPath(); ctx.ellipse(-14, -28, 9, 4.5, -.5, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
        // 뼈
        ctx.strokeStyle = '#2a1109'; ctx.lineWidth = 4; ctx.fillStyle = '#f4ecd6';
        ctx.beginPath(); ctx.moveTo(10, -26); ctx.lineTo(42, -17); ctx.lineWidth = 11; ctx.strokeStyle = '#2a1109'; ctx.stroke();
        ctx.lineWidth = 6; ctx.strokeStyle = '#f4ecd6'; ctx.stroke();
        ctx.strokeStyle = '#2a1109'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(46, -20, 7, 0, Math.PI * 2); ctx.arc(45, -11, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
        // 모락모락 김
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .16;
        ctx.strokeStyle = '#ffd9bd'; ctx.lineWidth = 3; ctx.lineCap = 'round';
        for (let i = 0; i < 2; i++) {
          ctx.beginPath();
          for (let s = 0; s <= 5; s++) ctx[s ? 'lineTo' : 'moveTo'](-10 + i * 20 + Math.sin(now * .003 + s * .9 + i) * 6, -40 - s * 11);
          ctx.stroke();
        }
        ctx.restore();
      } else if (prop.type === 'bell') {
        // 조각 새긴 청동 방울 + 술.
        ctx.save();
        ctx.rotate(Math.sin(now * .005 + prop.x) * .16); // 딸랑거리는 흔들림
        ctx.strokeStyle = '#3a2408'; ctx.lineWidth = 4.5; ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(0, -54); ctx.lineTo(0, -44); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, -57, 6, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#e8cf74'; ctx.lineWidth = 2.5; ctx.stroke();
        const brass = ctx.createLinearGradient(-24, -44, 22, -2);
        brass.addColorStop(0, '#ffeaa0'); brass.addColorStop(.35, '#dCA82f'); brass.addColorStop(.72, '#9a6b18'); brass.addColorStop(1, '#5e3d0c');
        ctx.strokeStyle = '#3a2408'; ctx.lineWidth = 4.5; ctx.fillStyle = brass;
        ctx.beginPath(); ctx.moveTo(-15, -44); ctx.bezierCurveTo(-26, -30, -28, -14, -30, -4);
        ctx.lineTo(30, -4); ctx.bezierCurveTo(28, -14, 26, -30, 15, -44); ctx.closePath();
        ctx.stroke(); ctx.fill();
        // 아랫단 테
        ctx.fillStyle = '#f3d886'; ctx.strokeStyle = '#3a2408'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.rect(-33, -6, 66, 8); ctx.fill(); ctx.stroke();
        // 새긴 무늬
        ctx.globalAlpha = .55; ctx.strokeStyle = '#6b4713'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-20, -20); ctx.quadraticCurveTo(0, -27, 20, -20); ctx.moveTo(-17, -13); ctx.quadraticCurveTo(0, -19, 17, -13); ctx.stroke(); ctx.globalAlpha = 1;
        // 하이라이트
        ctx.globalAlpha = .5; ctx.fillStyle = '#fff6cf';
        ctx.beginPath(); ctx.ellipse(-12, -30, 4.5, 11, .28, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
        // 추 + 붉은 술
        ctx.fillStyle = '#7a4a12'; ctx.beginPath(); ctx.arc(0, 6, 6, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#b8302a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(Math.sin(now * .005) * 5, 24); ctx.stroke();
        ctx.restore();
      } else {
        // 보검 — 옥 박은 자루, 물결무늬 도신, 흐르는 빛.
        ctx.save(); ctx.rotate(-.58);
        ctx.strokeStyle = '#101c22'; ctx.lineJoin = 'round';
        const steel = ctx.createLinearGradient(-7, -76, 8, 0);
        steel.addColorStop(0, '#ffffff'); steel.addColorStop(.3, '#cfe6f2'); steel.addColorStop(.55, '#8fb2c6'); steel.addColorStop(1, '#dcecf5');
        ctx.fillStyle = steel; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(0, -84); ctx.lineTo(7, -70); ctx.lineTo(7, -10); ctx.lineTo(-7, -10); ctx.lineTo(-7, -70); ctx.closePath();
        ctx.fill(); ctx.stroke();
        // 도신 중앙 홈
        ctx.globalAlpha = .55; ctx.strokeStyle = '#5f8296'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(0, -76); ctx.lineTo(0, -14); ctx.stroke(); ctx.globalAlpha = 1;
        // 도신을 훑는 빛
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const shimmer = ((now * .0006 + prop.x * .01) % 1);
        ctx.globalAlpha = .5; ctx.fillStyle = '#ffffff';
        ctx.fillRect(-6, -80 + shimmer * 66, 12, 9); ctx.restore();
        // 금 코등이
        const gold = ctx.createLinearGradient(-26, -12, 26, -2);
        gold.addColorStop(0, '#f7dc93'); gold.addColorStop(.5, '#c8992f'); gold.addColorStop(1, '#8a6415');
        ctx.fillStyle = gold; ctx.strokeStyle = '#2c1d06'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(-26, -12); ctx.lineTo(26, -12); ctx.lineTo(20, -2); ctx.lineTo(-20, -2); ctx.closePath(); ctx.fill(); ctx.stroke();
        // 감은 자루
        ctx.fillStyle = '#3f2418'; ctx.strokeStyle = '#1a0f09'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.rect(-6, -2, 12, 32); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#6d4227'; ctx.lineWidth = 2;
        for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-6, 3 + i * 7); ctx.lineTo(6, 6 + i * 7); ctx.stroke(); }
        // 옥 박은 손잡이 끝
        ctx.fillStyle = gold; ctx.strokeStyle = '#2c1d06'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 34, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#57d4c0'; ctx.beginPath(); ctx.arc(0, 34, 3.6, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      // 이름표 — 무슨 효과인지 글자로 못 박는다.
      ctx.save(); ctx.translate(0, -lift - 74); ctx.textAlign = 'center';
      ctx.globalAlpha = .82 + pulse * .18;
      ctx.font = `700 12px ${CANVAS_UI_FONT}`;
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(6,4,3,.92)'; ctx.strokeText(style.label, 0, 0);
      ctx.fillStyle = style.color; ctx.fillText(style.label, 0, 0);
      ctx.restore();
      ctx.restore();
      return;
    }

    ctx.save(); ctx.translate(x, y);
    if (prop.type === 'crate') {
      // 생성형 전용 보물 상자. 기본 상자보다 크게 읽히고, 다음 보상의 색도
      // 상자 틈새에서 미리 보여 주어 부숴야 할 이유가 생긴다.
      if (assets.rewardChest) {
        const damaged = prop.hp <= 1, dropStyle = PICKUP_STYLE[prop.drop] || { color: '#ffe6a2', label: '전리품' };
        const bob = Math.sin(now * .0034 + prop.x) * 2.2, chestW = 172, chestH = 105;
        ctx.save(); ctx.translate(0, bob);
        if (damaged) ctx.rotate(Math.sin(now * .034 + prop.x) * .028);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .22 + Math.sin(now * .006 + prop.x) * .08;
        ctx.shadowColor = dropStyle.color; ctx.shadowBlur = 22; ctx.strokeStyle = dropStyle.color; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(0, -7, 86, 14, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
        ctx.shadowColor = 'rgba(0,0,0,.72)'; ctx.shadowBlur = 14;
        ctx.drawImage(assets.rewardChest, 70, 100, 1340, 850, -chestW * .5, -chestH, chestW, chestH);
        // 봉인 틈새에서 보상색이 새어 나온다. 보상 종류가 멀리서도 구분된다.
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .40 + Math.sin(now * .009 + prop.x) * .16;
        const seam = ctx.createLinearGradient(-58, -63, 58, -63); seam.addColorStop(0, 'rgba(255,255,255,0)'); seam.addColorStop(.5, dropStyle.color); seam.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.strokeStyle = seam; ctx.lineWidth = 3.2; ctx.shadowColor = dropStyle.color; ctx.shadowBlur = 12; ctx.beginPath(); ctx.moveTo(-56, -58); ctx.quadraticCurveTo(0, -64, 56, -58); ctx.stroke();
        ctx.restore();
        if (damaged) {
          ctx.save(); ctx.globalAlpha = .85; ctx.strokeStyle = '#1a0d08'; ctx.lineWidth = 3; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(-31, -72); ctx.lineTo(-18, -49); ctx.lineTo(-32, -32); ctx.lineTo(-16, -11); ctx.moveTo(28, -68); ctx.lineTo(17, -44); ctx.lineTo(31, -26); ctx.stroke(); ctx.restore();
        }
        const pulse = .58 + Math.sin(now * .006 + prop.x) * .28;
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = pulse; ctx.fillStyle = '#fff6d8'; ctx.shadowColor = dropStyle.color; ctx.shadowBlur = 14;
        ctx.beginPath(); ctx.moveTo(0, -129); ctx.lineTo(5, -118); ctx.lineTo(16, -113); ctx.lineTo(5, -108); ctx.lineTo(0, -97); ctx.lineTo(-5, -108); ctx.lineTo(-16, -113); ctx.lineTo(-5, -118); ctx.closePath(); ctx.fill(); ctx.restore();
        ctx.restore();
        ctx.restore();
        return;
      }
      // 구형 코드 경로: 이미지가 누락된 배포에서도 상자가 사라지지 않는다.
      // 군량 궤짝 — 나뭇결·쇠테·리벳까지 넣어 배경과 구분되게.
      const damaged = prop.hp <= 1;
      ctx.save();
      if (damaged) ctx.rotate(Math.sin(now * .02) * .012); // 한 대 맞으면 덜덜 떨린다
      const wood = ctx.createLinearGradient(-38, -70, 38, 2);
      wood.addColorStop(0, '#9c6a34'); wood.addColorStop(.45, '#6d451f'); wood.addColorStop(1, '#33200f');
      ctx.fillStyle = wood; ctx.strokeStyle = '#1c1108'; ctx.lineWidth = 4; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.rect(-38, -70, 76, 70); ctx.fill(); ctx.stroke();
      // 판자 이음새 + 나뭇결
      ctx.strokeStyle = 'rgba(26,15,8,.55)'; ctx.lineWidth = 2;
      for (const py of [-70, -47, -24]) { ctx.beginPath(); ctx.moveTo(-38, py + 23); ctx.lineTo(38, py + 23); ctx.stroke(); }
      ctx.globalAlpha = .3; ctx.strokeStyle = '#c99055'; ctx.lineWidth = 1;
      for (let i = 0; i < 5; i++) { const gy = -64 + i * 14; ctx.beginPath(); ctx.moveTo(-34, gy); ctx.bezierCurveTo(-10, gy - 3, 12, gy + 3, 34, gy); ctx.stroke(); }
      ctx.globalAlpha = 1;
      // 대각 쇠테
      const iron = ctx.createLinearGradient(-30, -60, 30, 0);
      iron.addColorStop(0, '#8d97a0'); iron.addColorStop(.5, '#4d565e'); iron.addColorStop(1, '#2b3238');
      ctx.strokeStyle = iron; ctx.lineWidth = 7; ctx.lineCap = 'butt';
      ctx.beginPath(); ctx.moveTo(-34, -64); ctx.lineTo(34, -6); ctx.moveTo(34, -64); ctx.lineTo(-34, -6); ctx.stroke();
      // 상하 테
      ctx.fillStyle = iron; ctx.strokeStyle = '#171d21'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.rect(-38, -70, 76, 9); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.rect(-38, -11, 76, 11); ctx.fill(); ctx.stroke();
      // 리벳
      ctx.fillStyle = '#b9c3ca';
      for (const [rx, ry] of [[-31, -65], [-11, -65], [11, -65], [31, -65], [-31, -5], [-11, -5], [11, -5], [31, -5]]) { ctx.beginPath(); ctx.arc(rx, ry, 2.4, 0, Math.PI * 2); ctx.fill(); }
      // 맞으면 갈라진 금
      if (damaged) {
        ctx.strokeStyle = '#160c05'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(-16, -60); ctx.lineTo(-8, -44); ctx.lineTo(-18, -32); ctx.lineTo(-6, -16); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(20, -56); ctx.lineTo(12, -40); ctx.lineTo(24, -28); ctx.stroke();
      }
      ctx.restore();
      // 부수면 뭔가 나온다는 힌트 — 상자 위에 작게 반짝이는 표식.
      const twinkle = .45 + Math.sin(now * .005 + prop.x) * .35;
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(0, Math.sin(now * .003 + prop.x) * 3);
      ctx.globalAlpha = twinkle; ctx.fillStyle = '#ffe6a2'; ctx.shadowColor = '#ffcf6a'; ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.moveTo(0, -88); ctx.lineTo(5, -78); ctx.lineTo(15, -73); ctx.lineTo(5, -68); ctx.lineTo(0, -58); ctx.lineTo(-5, -68); ctx.lineTo(-15, -73); ctx.lineTo(-5, -78); ctx.closePath(); ctx.fill(); ctx.restore();
    }
    ctx.restore();
  }

  function drawLayeredMount(screenX, baseY, facing, frame = 0, alpha = 1, ranged = false, depthScale = 1, rider = true) {
    const layout = mountLayout(depthScale);
    if (rider) {
      // 기수를 먼저 그리고 같은 탈것 단독 시트를 앞에 덮는다. 말 몸통이 다리를
      // 자연스럽게 가려 '말 위에 서 있는' 인상을 없애면서 대기·근접·활 모두
      // 단 하나의 말/야저/수마/근두운 그림을 유지한다.
      const riderImage = ranged && !rangedUsesBase ? heroAssets.heroBow : heroAssets.hero;
      const riderBase = baseY - layout.riderLift;
      ctx.save();
      ctx.translate(screenX, riderBase - (frame === 1 ? 2 * depthScale : 0));
      if (frame >= 2) ctx.rotate(-facing * .028);
      drawAtlasFrame(ctx, riderImage, frame, 0, 0, layout.riderHeight, facing, alpha);
      ctx.restore();
    }
    // 군마(여포 적토마)는 공격 칸에서 앞발을 들지 않는다 — 달릴 때만 속보·습보를 번갈아.
    const galloping = ['run', 'dash', 'mountedCharge'].includes(player.action);
    const mountFrame = mountKind === 'horse' && rider ? (galloping ? 1 + Math.floor(performance.now() / (player.action === 'mountedCharge' ? 80 : 125)) % 2 : 0) : frame;
    drawAtlasFrame(ctx, mountAsset, mountFrame, screenX, baseY, layout.mountHeight, facing, alpha);
    if (!rider || mountKind === 'horse') return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = alpha * (.16 + Math.sin(performance.now() * .008) * .035);
    ctx.strokeStyle = layout.glow; ctx.lineWidth = 3; ctx.shadowColor = layout.glow; ctx.shadowBlur = isBoarMount ? 11 : 18;
    ctx.beginPath(); ctx.ellipse(screenX, baseY - layout.mountHeight * .19, layout.mountHeight * .45, layout.mountHeight * .10, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  function drawMountedFigure(screenX, baseY, facing, frame = 0, alpha = 1, ranged = false, depthScale = 1) {
    if (usesConsistentMount) {
      drawConsistentMount(ctx,drawAtlasFrame,{
        horse:mountAsset,rider:heroAssets.rider,x:screenX,y:baseY,
        height:mountLayout(depthScale).mountHeight,facing,alpha,frame,ranged,
        seats:MOUNT_PROFILES[heroId].seats,hip:MOUNT_PROFILES[heroId].hip,frameTransform:atlasFrameTransform,
        moving:['run','dash','mountedCharge'].includes(player.action),now:performance.now()*(player.action==='mountedCharge'?1.55:1),
      });
      return;
    }
    if (usesSeatedMountSheet) {
      const image = ranged && heroAssets.mountedBow ? heroAssets.mountedBow : heroAssets.mounted;
      drawAtlasFrame(ctx, image, frame, screenX, baseY, Math.min(430, height * .66) * depthScale, facing, alpha);
      return;
    }
    drawLayeredMount(screenX, baseY, facing, frame, alpha, ranged, depthScale, true);
  }

  function mountedPoseTilt(now) {
    const pivot = mountLayout(1 + player.lane * .0014).mountHeight * .34;
    if (player.action === 'mountedStomp') {
      const move = MOUNTED_MOVES.mountedStomp, p = Math.max(0, Math.min(1, (now - player.actionStarted) / move.duration));
      const rearEnd = move.hitAt - .12, rise = p < rearEnd ? 1 - Math.pow(1 - p / rearEnd, 2) : p < move.hitAt ? 1 - (p - rearEnd) / .12 : Math.max(0, .12 - (p - move.hitAt)) * .5;
      return { angle: -player.facing * .30 * rise, lift: 0, pivot };
    }
    if (player.action === 'mountedCharge') return { angle: player.facing * .045, lift: 0, pivot: 0 };
    return { angle: 0, lift: 0, pivot };
  }
  function drawChargeStreaks(screenX, baseY, progress) {
    const fade = Math.sin(Math.PI * Math.min(1, progress * 1.1));
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const y = baseY - 30 - i * 38 + Math.sin(i * 2.3) * 8, len = 120 + (i % 3) * 70, start = screenX - player.facing * (60 + (i % 2) * 40);
      ctx.globalAlpha = fade * (.20 + (i % 3) * .08); ctx.strokeStyle = i % 2 ? mountStyle.colors[2] : dashTechnique.color; ctx.lineWidth = 3 + (i % 2) * 2;
      ctx.beginPath(); ctx.moveTo(start, y); ctx.lineTo(start - player.facing * len, y); ctx.stroke();
    }
    ctx.restore();
  }
  function drawHorse(x, baseY, facing, mounted = false, frame = 0, alpha = 1, ranged = false) {
    const sx = x - cameraX, depthScale = 1 + (mounted ? player.lane : horse.lane) * .0014;
    if (mounted) drawMountedFigure(sx, baseY, facing, frame, alpha, ranged, depthScale);
    else drawLayeredMount(sx, baseY, facing, frame, alpha, false, depthScale, false);
  }

  function render(now) {
    ctx.save(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.translate(width * .5, height * .5); ctx.scale(cameraZoom, cameraZoom); ctx.translate(-width * .5, -height * .5); ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake * 0.55); drawBackground(); const floorY = ground(); drawAtmosphere(now, floorY, false);
    ctx.save(); if (duel) { ctx.translate(0, floorY); ctx.scale(duelZoom(), duelZoom()); ctx.translate(0, -floorY); }
    if (!assets.duelArena) for (let i = 0; i < 18; i++) { const x = ((i * 337 - cameraX * 0.62) % (width + 300)) - 120; ctx.fillStyle = `rgba(28,20,13,${0.10 + (i % 3) * 0.025})`; ctx.fillRect(x, floorY + 28 + (i % 4) * 12, 90 + (i % 5) * 18, 3); }
    for (const prop of props) drawProp(prop, floorY, now);
    for (const ghost of afterimages) {
      const alpha = Math.max(0, ghost.life / ghost.max) * (ghost.clone ? .52 : .32), ghostY = floorY + ghost.lane - ghost.y;
      ctx.save(); ctx.globalCompositeOperation = 'screen';
      if (ghost.mounted) drawMountedFigure(ghost.x - cameraX, ghostY, ghost.facing, ghost.frame, alpha, ghost.ranged, 1 + ghost.lane * .0014);
      else drawAtlasFrame(ctx, heroAssets.hero, ghost.frame, ghost.x - cameraX, ghostY, standingHeroHeight(1 + ghost.lane * .0014), ghost.facing, alpha);
      ctx.restore();
    }
    const actors = enemies.map((enemy) => ({ kind: 'enemy', lane: enemy.lane, enemy }));
    actors.push({ kind: 'player', lane: player.lane });
    if (horse.active && !horse.mounted) actors.push({ kind: 'horse', lane: horse.lane - .5 });
    actors.sort((a, b) => a.lane - b.lane);
    for (const actor of actors) {
      if (actor.kind === 'player') {
        const baseY = floorY + player.lane;
        const attacking = ['attack', 'heavy', 'musou', 'special', 'throw', 'grab', 'dash', 'whirlwind', 'counter', 'ranged', 'mountedThrust', 'mountedSweep', 'mountedStomp', 'mountedCharge'].includes(player.action);
        const actionProgress = attacking ? Math.max(0, Math.min(1, (now - player.actionStarted) / Math.max(1, player.actionDuration))) : 0;
        let heroFrame = 0;
        if (player.action === 'ranged') heroFrame = familyRanged ? (actionProgress < .28 ? 0 : actionProgress < .6 ? 2 : 3) : actionProgress < .22 ? 0 : actionProgress < .38 ? 1 : actionProgress < .48 ? 2 : 3;
        // 달리기·공중은 옆모습 보폭 칸(1)을 유지한다. 대기 칸(0)은 정면·3/4라 둘을 번갈아
        // 쓰면 몸이 카메라와 옆을 오가며 꽃게처럼 미끄러진다. 걸음감은 아래 흔들림이 낸다.
        else if (player.action === 'run' || (player.y > 0 && player.action === 'idle')) heroFrame = 1;
        else if (player.action === 'counter') heroFrame = 2;
        else if (attacking) {
          const activeTechnique = player.familyTechnique?.action === player.action && player.familyTechnique.started === player.actionStarted;
          const beatProgress = activeTechnique ? (actionProgress * player.familyTechnique.beats.length) % 1 : actionProgress;
          heroFrame = player.action === 'mountedCharge' ? 2 : beatProgress < .28 ? 0 : beatProgress < .58 ? 2 : 3;
          if (heroFrame >= 2 && attackFramesSwapped) heroFrame = 5 - heroFrame;
        }
        // 적장을 쓰러뜨리고 이름이 뜨면 무기를 치켜든다.
        if (outro?.titled && !player.mounted) heroFrame = attackFramesSwapped ? 3 : 2;
        const strideBob = player.action === 'run' ? Math.abs(Math.sin(now * (player.mounted ? .018 : .023))) * (player.mounted ? 5 : 4) : 0;
        const attackLunge = attacking && !['counter', 'ranged', 'mountedCharge', 'mountedStomp'].includes(player.action) ? Math.sin(Math.PI * actionProgress) * (player.mounted ? 22 : player.action === 'dash' ? 34 : 13) * player.facing : 0;
        // 활 모션 — 스프라이트 프레임만으론 밋밋하다. 시위를 당기는 동안
        // 몸이 뒤로 기울며 낮아지고, 놓는 순간(47%) 앞으로 튕겨 반동을 준다.
        let bowShift = 0, bowDip = 0;
        if (player.action === 'ranged') {
          if (actionProgress < .47) { const drawPull = actionProgress / .47; bowShift = -player.facing * (3 + 12 * drawPull); bowDip = 4 * drawPull; }
          else { const recoil = 1 - (actionProgress - .47) / .53; bowShift = player.facing * 14 * recoil; bowDip = 4 * recoil * .4; }
        }
        const flicker = !outro && now < player.invulnerableUntil && player.action !== 'mountedCharge' && Math.floor(now / 55) % 2 ? 0.38 : 1;
        const depthScale = 1 + player.lane * .0014, floats = isCloudMount || isFireWheelMount;
        const footing = player.mounted ? (floats ? null : usesSeatedMountSheet ? { ...footOf(heroAssets.mounted, 0), height: Math.min(430, height * .66) * depthScale } : { ...footOf(mountAsset, 0), height: mountLayout(depthScale).mountHeight })
          : { ...footOf(player.action === 'ranged' && !rangedUsesBase ? heroAssets.heroBow : heroAssets.hero, heroFrame), height: standingHeroHeight(depthScale) };
        if (footing) { footing.facing = player.facing; footing.air = player.y > 0; }
        drawShadow(player.x + (player.mounted ? 0 : attackLunge + bowShift), baseY + 4, player.mounted ? (isCloudMount ? .98 : isFireWheelMount ? 1.18 : isBoarMount ? 1.45 : 1.5) : 1.15 * heroVisualScale, player.y ? 0.22 : (player.mounted ? (isCloudMount ? .24 : isFireWheelMount ? .28 : isBoarMount ? .40 : .48) : .48), footing);
        drawWeaponAura(player.x - cameraX, baseY + 4, now);
        if (player.mounted) {
          // 전용 합성 시트에서는 활 반동으로 말 전체가 미끄러지지 않게 한다.
          const mountedBowShift = usesSeatedMountSheet || usesConsistentMount ? 0 : bowShift;
          const mountedBowDip = usesSeatedMountSheet || usesConsistentMount ? 0 : bowDip;
          const mountTilt = mountedPoseTilt(now);
          if (mountTilt.angle || mountTilt.lift) {
            // 짓밟기: 뒷발을 축으로 앞발을 들었다가 내리찍는다. 돌격: 앞으로 살짝 숙인다.
            const pivotX = player.x - cameraX - player.facing * mountTilt.pivot;
            ctx.save(); ctx.translate(pivotX, baseY); ctx.rotate(mountTilt.angle); ctx.translate(-pivotX, -baseY - mountTilt.lift);
          }
          if (player.action === 'mountedCharge') drawChargeStreaks(player.x - cameraX, baseY, actionProgress);
          drawHorse(player.x + attackLunge + mountedBowShift, baseY - strideBob + mountedBowDip, player.facing, true, heroFrame, flicker, player.action === 'ranged');
          if (mountTilt.angle || mountTilt.lift) ctx.restore();
        }
        else {
          // 한 칸 보폭에 발끝 기준 앞기울기를 걸음마다 살짝 흔들어 걷는 박자를 만든다.
          const runLean = player.action === 'run' && !player.y ? player.facing * (.03 + Math.sin(now * .023) * .02) : 0;
          ctx.save(); ctx.translate(player.x + attackLunge + bowShift - cameraX, baseY - player.y - strideBob + bowDip); if (runLean) ctx.rotate(runLean);
          if (outro && !outro.win) { const fall = Math.pow(clamp((now - outro.at - 60) / 560, 0, 1), 2); ctx.rotate(-player.facing * fall * 1.34); ctx.translate(0, fall * 34); }
          drawAtlasFrame(ctx, player.action === 'ranged' && !rangedUsesBase ? heroAssets.heroBow : heroAssets.hero, heroFrame, 0, 0, standingHeroHeight(1 + player.lane * .0014), player.facing, flicker);
          ctx.restore();
        }
        if (familyRanged && ['special', 'musou'].includes(player.action)) drawFamilySpecial(ctx, heroId, player.x - cameraX, baseY - player.y, player.facing, standingHeroHeight(), actionProgress, now, player.action === 'musou');
        if (growth.weaponLevel >= 4) {
          const tier = growth.weaponLevel >= 16 ? 3 : growth.weaponLevel >= 10 ? 2 : 1;
          const pulse = .5 + Math.sin(now * .009) * .16, auraX = player.x - cameraX + player.facing * (player.mounted ? 76 : 54 * heroVisualScale), auraY = baseY - player.y - (player.mounted ? 188 : 128 * heroVisualScale);
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = combatProfile.hitColor; ctx.shadowColor = combatProfile.hitColor; ctx.shadowBlur = 12 + tier * 7;
          ctx.globalAlpha = (.10 + tier * .055) * pulse; ctx.lineWidth = 2 + tier;
          ctx.beginPath(); ctx.ellipse(auraX, auraY, 24 + tier * 7, 34 + tier * 9, now * .0015, 0, Math.PI * 2); ctx.stroke();
          if (attacking) {
            ctx.globalAlpha = .16 + tier * .07; ctx.lineWidth = 1.5 + tier * .7;
            for (let arc = 0; arc < tier; arc++) { ctx.beginPath(); ctx.arc(auraX, auraY, 34 + arc * 13 + Math.sin(now * .012 + arc) * 5, -.85, .85); ctx.stroke(); }
          }
          ctx.restore();
        }
        if (player.action === 'counter') {
          const guardPulse = .55 + Math.sin(now * .025) * .2, guardX = player.x - cameraX;
          ctx.save(); ctx.globalAlpha = guardPulse; ctx.strokeStyle = '#9ad6b6'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(guardX, baseY - 112, 76, -.95, .95); ctx.stroke(); ctx.restore();
        }
        // 파초선은 손 앵커에 직접 고정하고, 같은 회전축에서 본체와 바람이 함께 움직인다.
        if (player.action === 'ranged') {
          const anchor = bowAnchor();
          const effectTint = heroId === 'wukong' ? '#8fe6a2' : combatProfile.arrowColor;
          const bowX = player.x + bowShift - cameraX + player.facing * anchor.fx;
          const bowY = baseY - player.y - (familyRanged ? standingHeroHeight(1 + player.lane * .0014) * familyRanged.launch : anchor.height) + bowDip;
          ctx.save(); ctx.translate(bowX, bowY); ctx.scale(player.facing, 1);
          if (rangedStyle === 'fan' && heroId === 'wukong') { ctx.globalCompositeOperation = 'source-over'; drawHeldFan(actionProgress); }
          ctx.globalCompositeOperation = 'lighter';
          if (familyRanged) {
            // Family magic and kicks must not fall through to the drawn bowstring.
            if (actionProgress < .47) {
              ctx.globalAlpha = .3 + actionProgress;
              ctx.scale(.55 + actionProgress, .55 + actionProgress);
              drawFamilyProjectile(ctx, { ...familyRanged, charged: player.rangedCharged }, now);
            }
          } else if (rangedStyle === 'fan') {
            const fanProgress = Math.max(0, Math.min(1, actionProgress));
            if (fanProgress < .47) {
              const charge = fanProgress / .47;
              ctx.globalAlpha = .20 + charge * .52; ctx.shadowColor = effectTint; ctx.shadowBlur = 14 + charge * 26;
              ctx.strokeStyle = effectTint; ctx.lineWidth = 2.4 + charge * 2.6;
              ctx.beginPath(); ctx.arc(18, 0, 10 + charge * 26, 0, Math.PI * 2); ctx.stroke();
              for (let gust = 0; gust < 3; gust++) {
                ctx.globalAlpha = .16 + charge * .28; ctx.lineWidth = 1.5 + gust;
                ctx.beginPath(); ctx.arc(22, 0, 20 + gust * 12 + charge * 15, -.9 - gust * .08, .9 + gust * .08); ctx.stroke();
              }
            } else {
              const blast = 1 - Math.min(1, (fanProgress - .47) / .53);
              ctx.globalAlpha = blast * .78; ctx.shadowColor = effectTint; ctx.shadowBlur = 24;
              ctx.strokeStyle = '#f4edff'; ctx.lineWidth = 5 + blast * 6;
              for (let gust = 0; gust < 4; gust++) {
                const spread = .18 + gust * .16, reach = 92 + (1 - blast) * 120 + gust * 18;
                ctx.beginPath(); ctx.moveTo(10, 0); ctx.quadraticCurveTo(reach * .45, -spread * reach, reach, -spread * reach * .72); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(10, 0); ctx.quadraticCurveTo(reach * .45, spread * reach, reach, spread * reach * .72); ctx.stroke();
              }
              ctx.globalAlpha = blast * .35; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(28 + (1 - blast) * 42, 0, 24 + (1 - blast) * 60, -1.04, 1.04); ctx.stroke();
              ctx.fillStyle = effectTint; ctx.globalAlpha = blast * .56; ctx.beginPath(); ctx.arc(12, 0, 9 + blast * 12, 0, Math.PI * 2); ctx.fill();
            }
          } else if (rangedStyle === 'ring') {
            const charge = Math.min(1, actionProgress / .47), release = actionProgress < .47 ? 0 : Math.min(1, (actionProgress - .47) / .28);
            ctx.shadowColor = effectTint; ctx.shadowBlur = 18 + charge * 22; ctx.strokeStyle = effectTint; ctx.lineWidth = 4;
            for (let ring = 0; ring < (heroId === 'nezha' ? 1 : 2); ring++) {
              ctx.save(); ctx.translate(14 + ring * 12 + release * 86, (ring * 2 - 1) * (10 + release * 12)); ctx.rotate((now * .02 + ring * 1.7) * (ring ? -1 : 1));
              ctx.globalAlpha = actionProgress < .47 ? .38 + charge * .52 : Math.max(0, 1 - release) * .86;
              ctx.beginPath(); ctx.arc(0, 0, 15 + charge * 7, 0, Math.PI * 2); ctx.stroke();
              ctx.globalAlpha *= .72; ctx.strokeStyle = '#fff3bf'; ctx.beginPath(); ctx.arc(0, 0, 10 + charge * 5, -.8, 1.3); ctx.stroke(); ctx.restore();
            }
            if (release > 0) { ctx.globalAlpha = (1 - release) * .55; ctx.strokeStyle = effectTint; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(36 + release * 150, 0); ctx.stroke(); }
          } else if (rangedStyle === 'lasso') {
            const charge = Math.min(1, actionProgress / .47), release = actionProgress < .47 ? 0 : Math.min(1, (actionProgress - .47) / .32);
            ctx.shadowColor = effectTint; ctx.shadowBlur = 15 + charge * 20; ctx.strokeStyle = effectTint; ctx.lineWidth = 4;
            ctx.globalAlpha = actionProgress < .47 ? .34 + charge * .55 : Math.max(0, 1 - release) * .92;
            ctx.beginPath(); ctx.ellipse(22 + release * 78, -5, 18 + charge * 12 + release * 24, 26 + charge * 8, -.28, 0, Math.PI * 2); ctx.stroke();
            ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(2, 14); ctx.bezierCurveTo(42 + release * 55, 38, 74 + release * 92, -34, 116 + release * 150, 0); ctx.stroke();
            if (release > 0) { ctx.globalAlpha *= .55; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(22, 0); ctx.lineTo(98 + release * 120, 0); ctx.stroke(); }
          } else if (rangedStyle === 'fire') {
            const charge = Math.min(1, actionProgress / .47), release = actionProgress < .47 ? 0 : Math.min(1, (actionProgress - .47) / .30);
            const radius = 10 + charge * 18;
            ctx.shadowColor = '#ff4b18'; ctx.shadowBlur = 22 + charge * 30;
            ctx.globalAlpha = actionProgress < .47 ? .40 + charge * .55 : Math.max(0, 1 - release) * .88;
            ctx.fillStyle = '#ff5b28'; ctx.beginPath(); ctx.arc(18 + release * 98, 0, radius + release * 8, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#fff0a2'; ctx.beginPath(); ctx.arc(14 + release * 98, -3, radius * .48, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#ffb32c'; ctx.lineWidth = 4;
            for (let flame = 0; flame < 3; flame++) { ctx.beginPath(); ctx.moveTo(2, (flame - 1) * 8); ctx.quadraticCurveTo(52 + release * 90, Math.sin(now * .02 + flame) * 15, 84 + release * 145, (flame - 1) * 12); ctx.stroke(); }
          } else {
            const arrowTint = combatProfile.arrowColor;
            if (actionProgress < .47) {
              const charge = actionProgress / .47;
              ctx.globalAlpha = .28 + charge * .55; ctx.shadowColor = arrowTint; ctx.shadowBlur = 12 + charge * 20;
              ctx.fillStyle = arrowTint; ctx.beginPath(); ctx.arc(14, 0, 3 + charge * 9, 0, Math.PI * 2); ctx.fill();
              ctx.globalAlpha = .34 + charge * .40; ctx.strokeStyle = arrowTint; ctx.lineWidth = 1.6 + charge * 1.6;
              ctx.beginPath(); ctx.moveTo(14, -34 - charge * 12); ctx.lineTo(14 - charge * 20, 0); ctx.lineTo(14, 34 + charge * 12); ctx.stroke();
            } else {
              const flash = 1 - (actionProgress - .47) / .30;
              if (flash > 0) {
                ctx.globalAlpha = flash * .8; ctx.shadowColor = arrowTint; ctx.shadowBlur = 26;
                ctx.strokeStyle = arrowTint; ctx.lineWidth = 3 + flash * 4;
                ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(10 + (1 - flash) * 120, 0); ctx.stroke();
                ctx.globalAlpha = flash * .55; ctx.beginPath(); ctx.arc(16, 0, 10 + (1 - flash) * 34, 0, Math.PI * 2); ctx.stroke();
              }
            }
          }
          ctx.restore();
        }
      } else if (actor.kind === 'horse') {
        drawShadow(horse.x, floorY + horse.lane + 5, isCloudMount ? 1.18 : isFireWheelMount ? 1.22 : isBoarMount ? 1.42 : isWaterMount ? 1.48 : 1.55, isCloudMount ? .18 : isFireWheelMount ? .22 : isBoarMount ? .38 : isWaterMount ? .42 : .46, isCloudMount || isFireWheelMount ? null : { ...footOf(mountAsset, 0), height: mountLayout(1 + horse.lane * .0014).mountHeight, facing: horse.facing || 1 }); drawHorse(horse.x, floorY + horse.lane, horse.facing || 1, false, Math.floor(now / (isCloudMount ? 360 : isFireWheelMount ? 145 : isBoarMount ? 280 : isWaterMount ? 330 : 420)) % 2, 1);
      } else {
        const enemy = actor.enemy, sinceDeath = enemy.deadAt ? (now - enemy.deadAt) / (enemy === outro?.boss ? 1600 : 700) : 0; if (sinceDeath >= 1) continue;
        const baseY = floorY + enemy.lane;
        const enemyAttackProgress = enemy.action === 'attack' ? Math.max(0, Math.min(1, 1 - (enemy.actionUntil - now) / Math.max(1, enemy.actionDuration || 430))) : 0;
        let frame = enemy.hitUntil > now || enemy.deadAt || enemy.grabbed ? 3 : enemy.action === 'run' ? Math.floor((now + enemy.x * 2.7) / 150) % 2 : enemy.strikeAt ? 2 : enemy.stunUntil > now ? 3 : enemy.action === 'attack' ? (enemyAttackProgress < .5 ? 2 : 3) : 0;
        if (duel && bossProfile.swap && frame > 1) frame = 5 - frame;
        // 전용 그림 병종(코끼리 부대)은 사람보다 크게 그린다.
        const enemyHeight = (enemy.boss ? Math.min(448, height * .67) : enemy.role === 'heavy' ? Math.min(328, height * .51) : Math.min(300, height * .47)) * (!enemy.boss && assets.roleSheets?.[enemy.role] ? 1.34 : 1);
        const enemyLunge = enemy.action === 'attack' ? Math.sin(Math.PI * enemyAttackProgress) * (enemy.boss ? 18 : 8) * enemy.facing : 0;
        drawShadow(enemy.x + enemyLunge, baseY + 5, enemy.boss ? 1.48 : enemy.role === 'heavy' ? 1.05 : .9, 0.40 * (1 - sinceDeath), { ...footOf(enemy.boss ? bossSheet : (enemySheets[enemy.role] || enemySheet), frame), height: enemyHeight * (1 + enemy.lane * .0014), facing: enemy.facing });
        if (!enemy.deadAt) drawFamilyBind(ctx, enemy, cameraX, floorY, now);
        // 부장 지휘권: 부장 발밑 넓은 군기 원 + 지휘받는 병사 발밑 작은 고리.
        // '부장 먼저'가 눈으로 읽혀야 우선순위 선택이 게임플레이가 된다.
        if (!enemy.deadAt && enemy.boss && !enemy.trueBoss) {
          ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = .20 + Math.sin(now * .004) * .07;
          ctx.strokeStyle = bossProfile.glow; ctx.lineWidth = 3; ctx.setLineDash([16, 22]); ctx.lineDashOffset = -now * .04;
          ctx.beginPath(); ctx.ellipse(enemy.x - cameraX, baseY + 5, 190, 44, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
        } else if (enemy.rallied) {
          ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = .26 + Math.sin(now * .008 + enemy.x) * .10;
          ctx.strokeStyle = enemyRoster.accent; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.ellipse(enemy.x - cameraX, baseY + 5, 52, 13, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
        }
        if (duel && !enemy.deadAt) drawDuelZone(enemy, baseY, now);
        const enemyBob = enemy.action === 'run' ? Math.abs(Math.sin((now + enemy.x) * .019)) * 3 : 0;
        const hitRecoil = enemy.hitUntil > now ? Math.sin(Math.min(1, (enemy.hitUntil - now) / 290) * Math.PI) * 22 : 0;
        const enemyX = enemy.x - cameraX + enemyLunge - hitRecoil * enemy.facing, depthScale = 1 + enemy.lane * .0014;
        // 발밑의 커다란 삼각 공격 범위 표시는 캐릭터 그림을 가려 제거했다.
        // 궁수의 활시위 충전 표시는 몸 위에만 작게 남겨 원거리 공격은 읽히게 한다.
        if (enemy.action === 'attack' && enemy.actionUntil > now && enemy.role === 'archer') {
          const warning = Math.max(0, Math.min(1, 1 - (enemy.actionUntil - now) / Math.max(1, enemy.actionDuration || 430))), charge = Math.min(1, warning * 1.45);
          ctx.save(); ctx.translate(enemyX, baseY + 5); ctx.scale(enemy.facing, 1); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .45 + charge * .45; ctx.strokeStyle = '#ff8074'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(52, -88, 22 + charge * 7, -1.15, 1.15); ctx.stroke(); ctx.beginPath(); ctx.moveTo(52, -88); ctx.lineTo(52 + 46 * charge, -88); ctx.stroke(); ctx.restore();
        }
        const knockdown = !enemy.deadAt && enemy.knockdownUntil > now ? Math.max(0, Math.min(1, (now - enemy.knockdownStarted) / Math.max(1, enemy.knockdownUntil - enemy.knockdownStarted))) : -1;
        if (enemy.hitUntil > now && !enemy.deadAt && !(knockdown >= 0 && now - enemy.knockdownStarted > 260)) { const hitAlpha = .16 + Math.sin((enemy.hitUntil - now) * .045) * .10; ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = hitAlpha; ctx.fillStyle = enemy.role === 'archer' ? '#ffb27c' : '#fff4d6'; ctx.beginPath(); ctx.ellipse(enemyX, baseY - 138, enemy.boss ? 112 : 74, enemy.boss ? 174 : 116, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
        if (enemy.boss && !enemy.deadAt) {
          const pulse = (enemy.enraged ? 1.02 : .72) + Math.sin(now * .008) * .14;
          // 보스마다 오라 색도 다르다. 우마왕은 화염 주홍, 이랑진군은 천광,
          // 고구는 금빛 군기, 육겸은 차가운 청색으로 읽힌다.
          ctx.save(); ctx.globalCompositeOperation = 'screen';
          const aura = ctx.createRadialGradient(enemyX, baseY - 170, 10, enemyX, baseY - 170, 205);
          aura.addColorStop(0, bossProfile.glow); aura.addColorStop(.58, bossProfile.glow); aura.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.globalAlpha = pulse * .16; ctx.fillStyle = aura; ctx.fillRect(enemyX - 220, baseY - 390, 440, 440);
          ctx.globalAlpha = pulse * .34; ctx.strokeStyle = bossProfile.glow; ctx.lineWidth = 3; ctx.shadowColor = bossProfile.glow; ctx.shadowBlur = 18;
          ctx.beginPath(); ctx.ellipse(enemyX, baseY - 162, 132 + Math.sin(now * .006) * 8, 194 + Math.sin(now * .006) * 12, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        }
        ctx.save();
        const knockFall = knockdown < 0 ? 0 : knockdown < .2 ? 1 - Math.pow(1 - knockdown / .2, 2) : knockdown > .74 ? (1 - knockdown) / .26 : 1;
        if (knockdown >= 0) {
          // 짓밟기·돌격에 넘어졌다가 일어난다. 넘어진 동안 머리 위에 별이 돈다.
          ctx.translate(enemyX, baseY); ctx.rotate(-enemy.facing * knockFall * 1.15); ctx.translate(-enemyX, -baseY + knockFall * 26);
        } else if (enemy.deadAt) {
          // 쓰러지며 뒤로 밀려나고, 넘어가는 순간 몸이 살짝 눌린다.
          const fall = 1 - Math.pow(1 - Math.min(1, sinceDeath * 1.35), 3);
          ctx.translate(enemyX, baseY);
          ctx.rotate(-enemy.facing * fall * 1.08);
          ctx.scale(1 + fall * .06, 1 - fall * .12);
          ctx.translate(-enemyX, -baseY + fall * 42);
        }
        drawAtlasFrame(ctx, enemy.boss ? bossSheet : (enemySheets[enemy.role] || enemySheet), frame, enemyX, baseY - enemyBob, enemyHeight * depthScale, enemy.facing, enemy === outro?.boss ? Math.min(1, (1 - sinceDeath) * 3) : 1 - sinceDeath);
        // 맞은 직후 흰 섬광 — 어느 적을 때렸는지 난전에서 즉시 읽힌다.
        if (!enemy.deadAt && enemy.hitUntil > now) {
          const flash = Math.min(1, (enemy.hitUntil - now) / 200);
          if (flash > .02) {
            ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = flash * .5;
            drawAtlasFrame(ctx, enemy.boss ? bossSheet : (enemySheets[enemy.role] || enemySheet), frame, enemyX, baseY - enemyBob, enemyHeight * depthScale, enemy.facing, 1);
            ctx.restore();
          }
        }
        ctx.restore();
        if (knockdown >= 0 && knockdown < .9) {
          const headH = (enemy.boss ? Math.min(448, height * .67) : Math.min(300, height * .47)) * .8, tilt = enemy.facing * knockFall * 1.15;
          const starX = enemyX - Math.sin(tilt) * headH, starY = baseY + knockFall * 26 - Math.cos(tilt) * headH - 18;
          ctx.save(); ctx.globalAlpha = Math.min(1, (.9 - knockdown) * 5); ctx.fillStyle = '#ffe27a'; ctx.strokeStyle = 'rgba(40,20,5,.85)'; ctx.lineWidth = 3;
          ctx.font = `900 18px ${CANVAS_IMPACT_FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          for (let star = 0; star < 3; star++) {
            const angle = now * .008 + star * Math.PI * 2 / 3, sx = starX + Math.cos(angle) * 30, sy = starY + Math.sin(angle) * 9;
            ctx.strokeText('★', sx, sy); ctx.fillText('★', sx, sy);
          }
          ctx.restore();
        }
        // 이름난 적장은 공통 스프라이트 위에 소설 속 무기·상징을 얹어
        // 화웅, 우마왕, 이랑진군, 고구, 육겸이 서로 다른 장수로 읽히게 한다.
        if (enemy.boss && !enemy.deadAt && !dedicatedBossArt) {
          const swing = enemy.action === 'attack' ? Math.sin(Math.PI * enemyAttackProgress) : 0;
          const weaponY = baseY - enemyBob - 172;
          ctx.save(); ctx.translate(enemyX + enemy.facing * 22, weaponY); ctx.scale(enemy.facing, 1); ctx.rotate(-.18 + swing * .62);
          ctx.lineCap = 'round'; ctx.lineJoin = 'round';
          ctx.shadowColor = bossProfile.glow; ctx.shadowBlur = enemy.action === 'attack' ? 18 : 8;
          if (bossProfile.kind === 'bull') {
            ctx.strokeStyle = '#2b1a17'; ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(-12, 30); ctx.lineTo(126, -42); ctx.stroke();
            ctx.strokeStyle = '#d7a65a'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(102, -54); ctx.lineTo(142, -43); ctx.lineTo(108, -28); ctx.stroke();
          } else if (bossProfile.kind === 'celestial') {
            ctx.strokeStyle = '#dbeeff'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-8, 34); ctx.lineTo(130, -64); ctx.stroke();
            ctx.strokeStyle = '#8fc8ff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(112, -78); ctx.lineTo(140, -60); ctx.lineTo(112, -44); ctx.stroke();
          } else if (bossProfile.kind === 'marshal') {
            ctx.strokeStyle = '#6e4525'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(0, 34); ctx.lineTo(112, -62); ctx.stroke();
            ctx.fillStyle = '#e8bc62'; ctx.globalAlpha = .9; ctx.beginPath(); ctx.moveTo(74, -80); ctx.lineTo(138, -64); ctx.lineTo(126, -22); ctx.lineTo(77, -35); ctx.closePath(); ctx.fill();
          } else if (bossProfile.kind === 'betrayer') {
            ctx.strokeStyle = '#9fbfff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(6, 14); ctx.lineTo(76, -64); ctx.moveTo(12, 28); ctx.lineTo(92, -38); ctx.stroke();
            ctx.strokeStyle = '#f2f7ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(72, -68); ctx.lineTo(98, -78); ctx.moveTo(88, -42); ctx.lineTo(112, -50); ctx.stroke();
          } else if (bossProfile.kind === 'fan') {
            ctx.strokeStyle = '#74462b'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(5, 26); ctx.lineTo(42, -24); ctx.stroke();
            ctx.strokeStyle = bossProfile.glow; ctx.lineWidth = 3; for (let feather = 0; feather < 5; feather++) { const fy = -64 + feather * 9; ctx.beginPath(); ctx.moveTo(34, -18); ctx.quadraticCurveTo(62, fy - 14, 108, fy); ctx.stroke(); }
          } else if (bossProfile.kind === 'staff') {
            ctx.strokeStyle = '#5c3921'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(-8, 30); ctx.lineTo(104, -72); ctx.stroke();
            ctx.strokeStyle = bossProfile.glow; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(112, -78, 15, 0, Math.PI * 2); ctx.stroke();
          } else if (bossProfile.kind === 'axe') {
            ctx.strokeStyle = '#513421'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(-4, 28); ctx.lineTo(82, -58); ctx.stroke();
            ctx.fillStyle = bossProfile.glow; ctx.beginPath(); ctx.moveTo(72, -78); ctx.lineTo(126, -62); ctx.lineTo(112, -20); ctx.lineTo(80, -36); ctx.closePath(); ctx.fill();
          } else {
            ctx.strokeStyle = '#4b2b20'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-5, 30); ctx.lineTo(118, -60); ctx.stroke();
            ctx.strokeStyle = bossProfile.glow; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(94, -76); ctx.lineTo(136, -60); ctx.lineTo(98, -44); ctx.stroke();
          }
          ctx.restore();
          const crownY = baseY - enemyBob - 300;
          ctx.save(); ctx.translate(enemyX, crownY); ctx.scale(enemy.facing, 1); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = bossProfile.glow; ctx.fillStyle = bossProfile.glow; ctx.shadowColor = bossProfile.glow; ctx.shadowBlur = 12;
          if (bossProfile.kind === 'bull') {
            ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(-46, 18, 46, Math.PI * .90, Math.PI * 1.78); ctx.arc(46, 18, 46, Math.PI * 1.22, Math.PI * 2.10); ctx.stroke();
            ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 32, 12, 0, Math.PI * 2); ctx.stroke();
          } else if (bossProfile.kind === 'celestial') {
            ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(-11, 18); ctx.lineTo(0, 30); ctx.lineTo(11, 18); ctx.closePath(); ctx.fill();
            ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 16, 34, Math.PI * 1.18, Math.PI * 1.82); ctx.stroke();
          } else if (bossProfile.kind === 'marshal') {
            ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-34, 18); ctx.lineTo(0, -12); ctx.lineTo(34, 18); ctx.stroke();
          } else if (bossProfile.kind === 'betrayer') {
            ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 17, 34, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
          }
          ctx.restore();
        }
        if (enemy.role === 'archer' && !enemy.deadAt) {
          const bowY = baseY - enemyBob - (enemy.boss ? 182 : 138);
          ctx.save(); ctx.translate(enemyX + enemy.facing * 18, bowY); ctx.scale(enemy.facing, 1); ctx.rotate(enemy.action === 'attack' ? -.12 + enemyAttackProgress * .24 : -.24); ctx.strokeStyle = '#9b5e2b'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(8, -28); ctx.quadraticCurveTo(34, 0, 8, 28); ctx.stroke(); ctx.strokeStyle = '#ead9b7'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(8, -28); ctx.lineTo(8 - (enemy.action === 'attack' ? enemyAttackProgress * 22 : 0), 0); ctx.lineTo(8, 28); ctx.stroke(); if (enemy.action === 'attack') { ctx.strokeStyle = '#efc889'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(8 - enemyAttackProgress * 22, 0); ctx.lineTo(54, 0); ctx.stroke(); } ctx.restore();
        }
        // 병졸 스프라이트에는 이미 창이 그려져 있다. 예전엔 무기 종류를 보이려고
        // 그 위에 기울인 절차적 창을 한 번 더 그렸는데, 붉은 날이 머리 옆에 비스듬한
        // 막대로 떠서 체력바처럼 오독됐다. 원화의 창만 남기고 겹그리기를 없앤다.
        if (!enemy.boss && !enemy.deadAt && enemy.role !== 'soldier') {
          const labelX = enemy.x - cameraX, labelY = baseY - Math.min(270, height * .43);
          ctx.save(); ctx.globalAlpha = enemy.role === 'archer' ? .82 : .92; ctx.font = `700 12px ${CANVAS_UI_FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillStyle = 'rgba(18,10,8,.72)'; ctx.fillRect(labelX - 62, labelY - 11, 124, 22);
          ctx.strokeStyle = enemy.accent || '#d7b17a'; ctx.lineWidth = 1; ctx.strokeRect(labelX - 62, labelY - 11, 124, 22);
          ctx.fillStyle = '#fff1d0'; ctx.fillText(enemy.unitName || enemy.role, labelX, labelY); ctx.restore();
        }
        if (!enemy.boss && !enemy.deadAt && enemy.hp < enemy.maxHp) {
          const x = Math.round(enemy.x - cameraX), y = Math.round(baseY - Math.min(246, height * .40)), ratio = Math.max(0, Math.min(1, enemy.hp / enemy.maxHp));
          const barColor = enemy.role === 'archer' ? '#ee8260' : enemy.role === 'heavy' ? '#e2b65e' : '#e45b4d';
          ctx.save(); ctx.globalAlpha = .94;
          ctx.fillStyle = 'rgba(8,5,6,.88)'; ctx.fillRect(x - 43, y - 3, 86, 9);
          ctx.strokeStyle = 'rgba(255,230,185,.32)'; ctx.lineWidth = 1; ctx.strokeRect(x - 43.5, y - 3.5, 87, 10);
          ctx.fillStyle = barColor; ctx.fillRect(x - 40, y - 1, 80 * ratio, 5);
          ctx.fillStyle = 'rgba(255,246,214,.42)'; ctx.fillRect(x - 40, y - 1, 80 * ratio, 1);
          ctx.restore();
        }
      }
    }
    // 보스 충격파 — 땅을 가르며 달리는 균열+불꽃 마루. 점프 회피 대상이
    // 명확히 보여야 하므로 바닥에 붙여 크고 밝게 그린다.
    if (duel && enemies[0] && !enemies[0].deadAt && !outro) drawDuelSign(enemies[0], floorY + enemies[0].lane, now);
    for (const sw of shockwaves) {
      const x = sw.x - cameraX, y = floorY + sw.lane, fade = Math.min(1, sw.life / .4);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = fade;
      const crest = ctx.createLinearGradient(x, y - 74, x, y + 6);
      crest.addColorStop(0, 'rgba(255,255,255,0)'); crest.addColorStop(.55, sw.color); crest.addColorStop(1, 'rgba(120,30,8,.55)');
      ctx.fillStyle = crest;
      ctx.beginPath(); ctx.moveTo(x - 54 * sw.dir, y + 4);
      ctx.quadraticCurveTo(x - 8 * sw.dir, y - 78, x + 34 * sw.dir, y - 30);
      ctx.quadraticCurveTo(x + 52 * sw.dir, y - 8, x + 58 * sw.dir, y + 4); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#fff3d2'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x - 40 * sw.dir, y + 2); ctx.quadraticCurveTo(x, y - 62, x + 40 * sw.dir, y - 16); ctx.stroke();
      ctx.globalAlpha = fade * .5; ctx.strokeStyle = sw.color; ctx.lineWidth = 2;
      for (let c = 1; c <= 3; c++) { ctx.beginPath(); ctx.moveTo(x - sw.dir * (58 + c * 34), y + 3); ctx.lineTo(x - sw.dir * (30 + c * 34), y + 3 - c * 2); ctx.stroke(); }
      ctx.restore();
    }
    for (const arrow of [...arrows, ...enemyArrows]) {
      const x = arrow.x - cameraX, y = floorY + arrow.lane - arrow.height, angle = Math.atan2(-arrow.vz, Math.abs(arrow.vx)), dir = Math.sign(arrow.vx);
      ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1); ctx.rotate(angle); ctx.lineCap = 'round';
      ctx.globalCompositeOperation = 'lighter'; ctx.shadowColor = arrow.color; ctx.shadowBlur = 14;
      if (drawFamilyProjectile(ctx, arrow, now)) { ctx.restore(); continue; }
      if (arrow.kind === 'pellet') {
        const radius = arrow.charged ? 10 : 7;
        ctx.globalAlpha = .35; ctx.strokeStyle = arrow.color; ctx.lineWidth = radius;
        ctx.beginPath(); ctx.moveTo(-62, 0); ctx.lineTo(-8, 0); ctx.stroke();
        ctx.globalAlpha = 1; ctx.fillStyle = arrow.color;
        ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(-2, -2, radius * .44, 0, Math.PI * 2); ctx.fill();
        ctx.restore(); continue;
      }
      if (arrow.kind === 'samadhi') {
        const pulse = .86 + Math.sin(now * .025 + arrow.phase) * .14, radius = (arrow.charged ? 18 : 13) * pulse;
        const tail = ctx.createLinearGradient(-150, 0, -5, 0); tail.addColorStop(0, 'rgba(255,55,12,0)'); tail.addColorStop(.55, '#ff3d15'); tail.addColorStop(1, '#fff0a2');
        ctx.globalAlpha = .34; ctx.strokeStyle = '#ff3d15'; ctx.lineWidth = radius * 1.5; ctx.beginPath(); ctx.moveTo(-145, 0); ctx.lineTo(-8, 0); ctx.stroke();
        ctx.globalAlpha = .86; ctx.strokeStyle = tail; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-132, 0); ctx.lineTo(-6, 0); ctx.stroke();
        ctx.globalAlpha = 1; ctx.fillStyle = '#ff5b28'; ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff6b8'; ctx.beginPath(); ctx.arc(-3, -3, radius * .52, 0, Math.PI * 2); ctx.fill();
        ctx.restore(); continue;
      }
      if (arrow.kind === 'fan') {
        const gustPhase = now * .014 + arrow.phase;
        ctx.globalAlpha = .16; ctx.strokeStyle = arrow.color; ctx.lineWidth = 30; ctx.shadowBlur = 28;
        ctx.beginPath(); ctx.moveTo(-170, 0); ctx.lineTo(-12, 0); ctx.stroke();
        ctx.globalAlpha = .80; ctx.strokeStyle = '#f6efff'; ctx.lineWidth = 5;
        for (let blade = 0; blade < 5; blade++) {
          const spread = .18 + blade * .13, reach = 78 + blade * 20;
          ctx.beginPath(); ctx.moveTo(6, 0); ctx.quadraticCurveTo(reach * .42, Math.sin(gustPhase + blade) * 14 - spread * reach, reach, -spread * reach * .68); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(6, 0); ctx.quadraticCurveTo(reach * .42, Math.cos(gustPhase + blade) * 14 + spread * reach, reach, spread * reach * .68); ctx.stroke();
        }
        ctx.globalAlpha = .38; ctx.strokeStyle = '#b59cff'; ctx.lineWidth = 2;
        for (let ring = 0; ring < 3; ring++) { ctx.beginPath(); ctx.arc(26 + ring * 18, 0, 24 + ring * 16, -1.06, 1.06); ctx.stroke(); }
        ctx.restore(); continue;
      }
      if (arrow.kind === 'ring') {
        const spin = now * .022 + arrow.phase;
        ctx.globalAlpha = .22; ctx.strokeStyle = arrow.color; ctx.lineWidth = 18; ctx.beginPath(); ctx.moveTo(-150, 0); ctx.lineTo(-18, 0); ctx.stroke();
        for (let ring = 0; ring < 2; ring++) {
          ctx.save(); ctx.translate(-ring * 24, (ring * 2 - 1) * 10); ctx.rotate(spin * (ring ? -1 : 1));
          ctx.globalAlpha = .92; ctx.strokeStyle = ring ? '#fff1bd' : arrow.color; ctx.lineWidth = ring ? 4 : 7; ctx.shadowBlur = 22;
          ctx.beginPath(); ctx.ellipse(0, 0, 24, 12, .25, 0, Math.PI * 2); ctx.stroke();
          ctx.globalAlpha = .48; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 30, -.7, 1.15); ctx.stroke(); ctx.restore();
        }
        ctx.restore(); continue;
      }
      if (arrow.kind === 'lasso') {
        const wave = Math.sin(now * .021 + arrow.phase);
        ctx.globalAlpha = .24; ctx.strokeStyle = arrow.color; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(-180, 0); ctx.lineTo(-18, 0); ctx.stroke();
        ctx.globalAlpha = .92; ctx.strokeStyle = '#ffb0be'; ctx.lineWidth = 4; ctx.shadowBlur = 20;
        ctx.beginPath(); ctx.ellipse(16, 0, 34 + wave * 5, 21 - wave * 3, -.18, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = arrow.color; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-162, 0);
        for (let step = 1; step <= 8; step++) { const px = -162 + step * 22, py = Math.sin(arrow.phase + now * .025 + step * .85) * 10; ctx.lineTo(px, py); }
        ctx.stroke(); ctx.restore(); continue;
      }
      const trail = ctx.createLinearGradient(-190, 0, -8, 0); trail.addColorStop(0, 'rgba(90,220,255,0)'); trail.addColorStop(.55, arrow.color); trail.addColorStop(1, '#ffffff');
      ctx.globalAlpha = .17; ctx.strokeStyle = arrow.color; ctx.lineWidth = 18; ctx.beginPath(); ctx.moveTo(-185, 0); ctx.lineTo(-12, 0); ctx.stroke();
      ctx.globalAlpha = .74; ctx.strokeStyle = trail; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-175, 0); ctx.lineTo(-8, 0); ctx.stroke();
      ctx.globalAlpha = .9; ctx.strokeStyle = '#edffff'; ctx.lineWidth = 1.8; ctx.stroke();
      for (let spiral = 0; spiral < 2; spiral++) {
        ctx.globalAlpha = .46 - spiral * .12; ctx.strokeStyle = spiral === 1 ? '#ffffff' : arrow.color; ctx.lineWidth = 1.7; ctx.beginPath();
        for (let step = 0; step <= 7; step++) { const px = -165 + step * 22, wave = Math.sin(arrow.phase + now * .018 + step * .86 + spiral * 2.1) * (7 + spiral * 3); if (!step) ctx.moveTo(px, wave); else ctx.lineTo(px, wave); }
        ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over'; ctx.shadowBlur = 5; ctx.globalAlpha = 1; ctx.strokeStyle = '#5a351c'; ctx.lineWidth = 4.5; ctx.beginPath(); ctx.moveTo(-27, 0); ctx.lineTo(25, 0); ctx.stroke();
      ctx.fillStyle = '#f1f5ef'; ctx.beginPath(); ctx.moveTo(37, 0); ctx.lineTo(20, -8); ctx.lineTo(22, 0); ctx.lineTo(20, 8); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#b94732'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-23, 0); ctx.lineTo(-35, -9); ctx.moveTo(-23, 0); ctx.lineTo(-35, 9); ctx.stroke(); ctx.restore();
    }
    for (const effect of effects) {
      if (effect.familyTechnique) { drawFamilyTechniqueImpact(ctx, effect, cameraX, floorY); continue; }
      const t = 1 - effect.life / effect.max, x = effect.x - cameraX;
      const radius = ((effect.kind === 'rake' ? 166 : effect.kind === 'wide' ? 188 : effect.kind === 'spin' ? 176 : effect.heavy ? 170 : 142) + effect.layer * 18) * (effect.scale || 1);
      const starts = { sweep: -1.62, reverse: .65, wide: -2.35, overhead: -2.75, spin: -2.65, rake: -1.12 }, spans = { sweep: 2.18, reverse: -2.1, wide: 3.45, overhead: 2.85, spin: effect.musou ? 5.7 : 4.75, rake: 1.02 };
      const start = (starts[effect.kind] ?? -1.24) + effect.layer * .1, sweep = (spans[effect.kind] ?? 2.5) * (1 - Math.pow(1 - Math.min(1, t * 1.18), 3));
      const alpha = Math.sin(Math.PI * Math.min(1, t * 1.12)) * (effect.musou ? .96 : effect.heavy ? .9 : .8);
      const [deep, main, core] = effect.palette || ['#123342', '#5cdcff', '#ffffff'];
      ctx.save(); ctx.translate(Math.round(x), Math.round(effect.y)); ctx.scale(effect.facing, 1); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      if (effect.kind === 'samadhi') {
        const reach = (110 + Math.min(1, t * 1.7) * (effect.musou ? 410 : 320)) * (effect.scale || 1);
        const width = (38 + Math.sin(Math.PI * Math.min(1, t)) * (effect.musou ? 92 : 68)) * (effect.scale || 1);
        const flame = ctx.createLinearGradient(-30, 0, reach, 0); flame.addColorStop(0, deep); flame.addColorStop(.56, main); flame.addColorStop(1, core);
        ctx.globalCompositeOperation = 'lighter'; ctx.shadowColor = main; ctx.shadowBlur = q() > .7 ? 30 : 0;
        ctx.globalAlpha = alpha * .58; ctx.fillStyle = flame;
        ctx.beginPath(); ctx.moveTo(-34, 0); ctx.quadraticCurveTo(reach * .42, -width * (1 + Math.sin(effect.seed + t * 9) * .12), reach, 0); ctx.quadraticCurveTo(reach * .42, width * (1 + Math.cos(effect.seed + t * 8) * .12), -34, 0); ctx.fill();
        ctx.globalAlpha = alpha * .92; ctx.strokeStyle = core; ctx.lineWidth = 5;
        for (let tongue = 0; tongue < 4; tongue++) { const yy = (tongue - 1.5) * width * .26; ctx.beginPath(); ctx.moveTo(-12, yy * .35); ctx.quadraticCurveTo(reach * .45, yy + Math.sin(effect.seed + t * 13 + tongue) * 20, reach * (.72 + tongue * .07), yy * .55); ctx.stroke(); }
        ctx.globalAlpha = alpha * .55; ctx.strokeStyle = main; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(reach * .56, 0, reach * .48, width * .72, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore(); continue;
      }
      if (effect.kind === 'thrust') {
        const reach = 80 + Math.min(1, t * 2.35) * 335, beam = ctx.createLinearGradient(-70, 0, reach, 0); beam.addColorStop(0, deep); beam.addColorStop(.55, main); beam.addColorStop(1, core);
        ctx.globalCompositeOperation = 'lighter'; ctx.shadowColor = main; ctx.shadowBlur = q() > .7 ? 16 : 0;
        const taper = 7 + (1 - Math.min(1, t * 1.55)) * 7;
        ctx.globalAlpha = alpha * .34; ctx.fillStyle = beam; ctx.beginPath(); ctx.moveTo(-68, -taper * .34); ctx.lineTo(reach, 0); ctx.lineTo(-68, taper * .34); ctx.closePath(); ctx.fill();
        ctx.globalAlpha = alpha * .72; ctx.strokeStyle = beam; ctx.lineWidth = taper; ctx.beginPath(); ctx.moveTo(-62, 0); ctx.lineTo(reach, 0); ctx.stroke();
        ctx.globalAlpha = alpha * .9; ctx.strokeStyle = core; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(-58, 0); ctx.lineTo(reach + 10, 0); ctx.stroke();
        ctx.globalAlpha = alpha * .82; ctx.fillStyle = core; ctx.beginPath(); ctx.moveTo(reach + 14, 0); ctx.lineTo(reach - 10, -7); ctx.lineTo(reach - 2, 0); ctx.lineTo(reach - 10, 7); ctx.closePath(); ctx.fill();
        ctx.shadowBlur = 16;
        for (let bolt = 0; bolt < 3; bolt++) { const by = (bolt - 1) * 10, phase = effect.seed + bolt * 1.7; ctx.globalAlpha = alpha * .48; ctx.strokeStyle = bolt % 2 ? core : main; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(16, by); for (let step = 1; step <= 7; step++) ctx.lineTo(16 + (reach - 16) * step / 7, by + Math.sin(phase + step * 2.3) * 8); ctx.stroke(); }
        ctx.globalAlpha = alpha * (1 - t) * .7; ctx.strokeStyle = core; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(15, 0, 28 + t * 70, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); continue;
      }
      if (effect.kind === 'rake') {
        const reach = 92 + Math.min(1, t * 2.1) * 252;
        ctx.globalCompositeOperation = 'lighter'; ctx.shadowColor = main; ctx.shadowBlur = q() > .7 ? 22 : 0;
        for (let claw = 0; claw < 3; claw++) {
          const offset = (claw - 1) * 26, tilt = (claw - 1) * 8;
          ctx.globalAlpha = alpha * (.62 + claw * .10); ctx.strokeStyle = claw === 1 ? core : main; ctx.lineWidth = 11 - claw * 1.5;
          ctx.beginPath(); ctx.moveTo(-28, offset + 30); ctx.lineTo(reach, offset - 42 + tilt); ctx.stroke();
          ctx.globalAlpha = alpha * .68; ctx.strokeStyle = core; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.moveTo(-20, offset + 27); ctx.lineTo(reach + 12, offset - 40 + tilt); ctx.stroke();
        }
        ctx.globalAlpha = alpha * (1 - t) * .78; ctx.strokeStyle = core; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.ellipse(reach * .56, 46, 58 + t * 100, 13 + t * 18, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore(); continue;
      }
      // shadowBlur 는 비싸다 — 품질이 떨어지면 제일 먼저 끈다('lighter' 합성만으로도 발광은 산다).
      ctx.globalCompositeOperation = 'lighter'; ctx.shadowColor = main; ctx.shadowBlur = q() > .7 ? (effect.musou ? 34 : 24) : 0;
      // 균일한 두께의 호는 "굵은 선"으로 읽힌다. 실제 칼자국은 칼이 가장
      // 빠른 중간이 두껍고 시작·끝으로 갈수록 뾰족하게 사라진다 — 안쪽/바깥쪽
      // 반지름을 따로 흔들어 초승달 리본을 만든다.
      const ribbon = (widthScale, fillStyle, a, radialShift = 0) => {
        const steps = 26, peak = (effect.heavy ? 21 : 16) * widthScale;
        ctx.globalAlpha = a; ctx.fillStyle = fillStyle;
        ctx.beginPath();
        for (let s = 0; s <= steps; s++) {
          const k = s / steps, angle = start + sweep * k;
          const taper = Math.pow(Math.sin(Math.PI * k), .62);
          const r = radius + radialShift + taper * peak;
          const px = Math.cos(angle) * r, py = Math.sin(angle) * r;
          s === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
        }
        for (let s = steps; s >= 0; s--) {
          const k = s / steps, angle = start + sweep * k;
          const taper = Math.pow(Math.sin(Math.PI * k), .62);
          const r = radius + radialShift - taper * peak;
          ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
        }
        ctx.closePath(); ctx.fill();
      };
      const bloom = ctx.createLinearGradient(-radius, -radius, radius, radius);
      bloom.addColorStop(0, deep); bloom.addColorStop(.5, main); bloom.addColorStop(1, core);
      ribbon(1.9, deep, alpha * .30);
      ribbon(1.0, bloom, alpha * .92);
      ribbon(.34, core, alpha, -2);
      if (effect.layer === 0) {
        ctx.globalAlpha = alpha * .48; ctx.strokeStyle = main; ctx.lineWidth = 7; ctx.setLineDash([20, 12]); ctx.lineDashOffset = -t * 90; ctx.beginPath(); ctx.arc(0, 0, radius - 25, start + .08, start + sweep * .96); ctx.stroke(); ctx.setLineDash([]);
      }
      const crests = effect.theme === 'cloud' ? 9 : effect.theme === 'water' ? 8 : effect.theme === 'flame' || effect.theme === 'inferno' ? 7 : 5;
      for (let i = 0; i < crests; i++) {
        const ratio = .12 + i / Math.max(1, crests - 1) * .76, angle = start + sweep * ratio, px = Math.cos(angle) * radius, py = Math.sin(angle) * radius, size = 15 + (i % 3) * 6;
        ctx.save(); ctx.translate(px, py); ctx.rotate(angle + (sweep >= 0 ? Math.PI * .5 : -Math.PI * .5)); ctx.globalAlpha = alpha * (.38 + (i % 2) * .22); ctx.strokeStyle = i % 3 ? main : core; ctx.lineWidth = 3 + (i % 2);
        ctx.beginPath(); ctx.moveTo(-size, 5); ctx.quadraticCurveTo(0, -size * (effect.theme === 'water' ? 1.15 : .72), size, 0); ctx.quadraticCurveTo(4, size * .48, -size * .35, size * .25); ctx.stroke();
        if (['flame', 'inferno', 'solar'].includes(effect.theme)) { ctx.fillStyle = i % 2 ? main : core; ctx.beginPath(); ctx.moveTo(size * .2, 0); ctx.quadraticCurveTo(-size * .1, -size * 1.35, -size * .55, -size * .15); ctx.quadraticCurveTo(-size * .1, size * .35, size * .2, 0); ctx.fill(); }
        ctx.restore();
      }
      if (effect.theme === 'cloud') {
        const cloudT = Math.min(1, t * 1.35);
        ctx.globalAlpha = alpha * .46;
        ctx.strokeStyle = core; ctx.lineWidth = 3.2;
        for (let i = 0; i < 8; i++) {
          const a2 = (i / 8) * Math.PI * 2 + effect.seed, rr = radius * (.58 + cloudT * .24);
          ctx.save(); ctx.translate(Math.cos(a2) * rr, Math.sin(a2) * rr * .66); ctx.rotate(a2 + Math.PI * .5);
          ctx.beginPath(); ctx.arc(-9, 0, 10, 0, Math.PI * 2); ctx.arc(8, -3, 13, 0, Math.PI * 2); ctx.arc(22, 2, 8, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
        }
      } else if (effect.theme === 'water') {
        // 물 참격은 단색 초승달이 아니라 서로 다른 속도의 유선과 흰 포말이
        // 칼날을 따라 말려 들어간다. 반복 원을 피하고 접촉 방향으로 가속한다.
        ctx.shadowBlur = q() > .7 ? 18 : 0;
        for (let stream = 0; stream < 3; stream++) {
          ctx.globalAlpha = alpha * (.54 - stream * .11);
          ctx.strokeStyle = stream === 2 ? core : main;
          ctx.lineWidth = 4.5 - stream;
          ctx.beginPath();
          const segments = 18;
          for (let s = 0; s <= segments; s++) {
            const k = s / segments, a2 = start + sweep * (.07 + k * .88);
            const ripple = Math.sin(k * Math.PI * (3.5 + stream * .6) + effect.seed + stream) * (7 + stream * 3) * Math.sin(Math.PI * k);
            const rr = radius - 20 - stream * 13 + ripple;
            const px = Math.cos(a2) * rr, py = Math.sin(a2) * rr;
            s ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
          }
          ctx.stroke();
        }
        ctx.fillStyle = core;
        for (let foam = 0; foam < 10; foam++) {
          const k = .14 + foam / 12, a2 = start + sweep * k;
          const rr = radius + 9 + Math.sin(effect.seed + foam * 1.7) * 11;
          const bubble = 2.2 + foam % 3 * 1.5;
          ctx.globalAlpha = alpha * (.35 + foam % 2 * .18);
          ctx.beginPath(); ctx.arc(Math.cos(a2) * rr, Math.sin(a2) * rr, bubble, 0, Math.PI * 2); ctx.fill();
        }
      }
      // ── 공격 종류별 고유 연출 ─────────────────────────────────
      // 여기가 없으면 팔레트만 다른 똑같은 초승달이 계속 나온다.
      if (effect.layer === 0) {
        ctx.shadowBlur = 20;
        if (effect.kind === 'sweep') {
          // 1타: 칼끝이 지나간 자리에 남는 잔선 — 빠르고 가볍다.
          ctx.globalAlpha = alpha * .5; ctx.strokeStyle = core; ctx.lineWidth = 2;
          for (let i = 0; i < 5; i++) {
            const k = .18 + i * .17, a2 = start + sweep * k, rr = radius + 20;
            ctx.beginPath(); ctx.moveTo(Math.cos(a2) * (rr - 46 - i * 5), Math.sin(a2) * (rr - 46 - i * 5)); ctx.lineTo(Math.cos(a2) * rr, Math.sin(a2) * rr); ctx.stroke();
          }
        } else if (effect.kind === 'reverse') {
          // 2타: 되돌려 베는 궤적이라 반대로 흐르는 짧은 호를 겹친다.
          ctx.globalAlpha = alpha * .55; ctx.strokeStyle = main; ctx.lineWidth = 3.5;
          ctx.beginPath(); ctx.arc(0, 0, radius * .62, start + sweep * .15, start + sweep * .8); ctx.stroke();
          ctx.globalAlpha = alpha * .35; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.arc(0, 0, radius * .44, start + sweep * .3, start + sweep * .95); ctx.stroke();
        } else if (effect.kind === 'wide') {
          // 3타 마무리: 퍼지는 충격파 + 바닥에 튀는 파편선.
          const burstT = Math.min(1, t * 1.5);
          ctx.globalAlpha = alpha * (1 - burstT) * .8; ctx.strokeStyle = core; ctx.lineWidth = 4 + (1 - burstT) * 5;
          ctx.beginPath(); ctx.arc(0, 0, 60 + burstT * 210, 0, Math.PI * 2); ctx.stroke();
          ctx.globalAlpha = alpha * (1 - burstT) * .6; ctx.lineWidth = 3;
          for (let i = 0; i < 9; i++) {
            const a2 = (i / 9) * Math.PI * 2 + effect.seed, r0 = 60 + burstT * 150, r1 = r0 + 40 + burstT * 60;
            ctx.beginPath(); ctx.moveTo(Math.cos(a2) * r0, Math.sin(a2) * r0); ctx.lineTo(Math.cos(a2) * r1, Math.sin(a2) * r1); ctx.stroke();
          }
        } else if (effect.kind === 'overhead') {
          // 강공격: 위에서 내리꽂는 빛기둥 + 착지 지점 폭발.
          const drop = Math.min(1, t * 1.8);
          const column = ctx.createLinearGradient(0, -300, 0, 40);
          column.addColorStop(0, 'rgba(255,255,255,0)'); column.addColorStop(.55, main); column.addColorStop(1, core);
          ctx.globalAlpha = alpha * (1 - drop) * .75; ctx.strokeStyle = column; ctx.lineWidth = 26 * (1 - drop * .5);
          ctx.beginPath(); ctx.moveTo(0, -300 + drop * 120); ctx.lineTo(0, 30); ctx.stroke();
          ctx.globalAlpha = alpha * (1 - drop) * .85; ctx.strokeStyle = core; ctx.lineWidth = 5;
          ctx.beginPath(); ctx.ellipse(0, 34, 40 + drop * 190, 12 + drop * 44, 0, 0, Math.PI * 2); ctx.stroke();
        } else if (effect.kind === 'spin') {
          // 무쌍·선풍: 서로 다른 속도로 도는 이중 고리 + 도는 꽃잎.
          for (const [mul, rad, lw] of [[1, .78, 5], [-1.5, .52, 3]]) {
            ctx.globalAlpha = alpha * .5; ctx.strokeStyle = mul > 0 ? core : main; ctx.lineWidth = lw;
            ctx.setLineDash([26, 18]); ctx.lineDashOffset = t * 240 * mul;
            ctx.beginPath(); ctx.arc(0, 0, radius * rad, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
          }
          const petals = effect.musou ? 8 : 6;
          for (let i = 0; i < petals; i++) {
            const a2 = (i / petals) * Math.PI * 2 + t * (effect.musou ? 9 : 6), rr = radius * (.9 + Math.sin(t * 6 + i) * .08);
            ctx.save(); ctx.translate(Math.cos(a2) * rr, Math.sin(a2) * rr); ctx.rotate(a2 + Math.PI * .5);
            ctx.globalAlpha = alpha * .68; ctx.fillStyle = i % 2 ? core : main;
            ctx.beginPath(); ctx.moveTo(0, -20); ctx.quadraticCurveTo(11, 0, 0, 22); ctx.quadraticCurveTo(-11, 0, 0, -20); ctx.fill(); ctx.restore();
          }
        }
      }
      ctx.shadowBlur = 18; ctx.globalAlpha = alpha * Math.max(0, 1 - t * 2.2) * .65; ctx.strokeStyle = core; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, 42 + t * 95, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    for (const impact of impacts) {
      const t = 1 - impact.life / impact.max, x = impact.x - cameraX, alpha = Math.pow(1 - t, .8);
      if (impact.style === 'crack') {
        // 지면 균열 — 바닥에 납작하게 퍼지는 방사 균열과 잔광 링.
        const spread = (impact.defeated ? 118 : 84) * (1 - Math.pow(1 - t, 2.2));
        ctx.save(); ctx.translate(Math.round(x), Math.round(impact.y + 4)); ctx.scale(1, .30);
        ctx.globalAlpha = alpha * .8; ctx.lineCap = 'round';
        ctx.strokeStyle = impact.defeated ? '#ffd670' : '#e8b06a'; ctx.lineWidth = 3;
        for (let ray = 0; ray < 6; ray++) {
          const angle = ray / 6 * Math.PI * 2 + impact.x * .7, wobble = Math.sin(impact.x + ray * 3.1) * .4;
          ctx.beginPath(); ctx.moveTo(Math.cos(angle) * 12, Math.sin(angle) * 12);
          ctx.lineTo(Math.cos(angle + wobble * .3) * spread * .6, Math.sin(angle + wobble * .3) * spread * .6);
          ctx.lineTo(Math.cos(angle + wobble * .5) * spread, Math.sin(angle + wobble * .5) * spread); ctx.stroke();
        }
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = alpha * .4;
        ctx.strokeStyle = impact.color; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(0, 0, spread * .85, 0, Math.PI * 2); ctx.stroke();
        ctx.restore(); continue;
      }
      const rays = impact.defeated ? 10 : impact.heavy ? 7 : 5, reach = (impact.defeated ? 94 : impact.heavy ? 64 : 42) * (1 - Math.pow(1 - t, 2));
      ctx.save(); ctx.translate(Math.round(x), Math.round(impact.y)); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = alpha; ctx.shadowColor = impact.color; ctx.shadowBlur = impact.heavy || impact.defeated ? 24 : 15;
      ctx.strokeStyle = impact.defeated ? '#ffd670' : impact.color; ctx.lineWidth = impact.defeated ? 5 : impact.heavy ? 4 : 3; ctx.lineCap = 'round';
      ctx.globalAlpha = alpha * .55; ctx.beginPath(); ctx.arc(0, 0, 18 + reach * .72, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = alpha;
      for (let ray = 0; ray < rays; ray++) { const angle = ray / rays * Math.PI * 2 + .22; ctx.beginPath(); ctx.moveTo(Math.cos(angle) * 8, Math.sin(angle) * 8); ctx.lineTo(Math.cos(angle) * reach, Math.sin(angle) * reach); ctx.stroke(); }
      if (impact.style === 'cloud') {
        ctx.globalAlpha = alpha * .72; ctx.strokeStyle = '#fff6ce'; ctx.lineWidth = 3;
        for (let puff = 0; puff < 5; puff++) { const pa = puff / 5 * Math.PI * 2 + .3, pr = 22 + reach * .42; ctx.beginPath(); ctx.arc(Math.cos(pa) * pr, Math.sin(pa) * pr * .58, 10 + puff % 2 * 5, 0, Math.PI * 2); ctx.stroke(); }
      } else if (impact.style === 'crescent') {
        ctx.globalAlpha = alpha * .88; ctx.strokeStyle = '#eaffff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, reach * .72, -.85, .85); ctx.stroke();
      } else if (impact.style === 'boar') {
        ctx.globalAlpha = alpha * .82; ctx.strokeStyle = '#ffd28a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(0, 20, reach * .90, 18 + reach * .16, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = alpha * .68; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(-reach * .42, -8, 28 + reach * .18, .35, 2.2); ctx.arc(reach * .42, -8, 28 + reach * .18, .94, 2.78); ctx.stroke();
      }
      const core = 8 + (1 - t) * (impact.defeated ? 15 : 9); ctx.rotate(Math.PI * .25); ctx.fillStyle = '#fff3c2'; ctx.fillRect(-core * .5, -core * .5, core, core); ctx.restore();
    }
    for (const label of floatingTexts) {
      const t = 1 - label.life / label.max, alpha = Math.min(1, label.life / .28) * Math.min(1, (1 - t) * 2.4), x = label.x - cameraX, y = label.y;
      ctx.save(); ctx.globalAlpha = alpha; ctx.translate(Math.round(x), Math.round(y)); ctx.scale(label.scale * (1 + t * .08), label.scale * (1 + t * .08)); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `900 18px ${CANVAS_IMPACT_FONT}`; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(18,7,5,.88)'; ctx.strokeText(label.label, 0, 0); ctx.fillStyle = label.color; ctx.shadowColor = label.color; ctx.shadowBlur = 10; ctx.fillText(label.label, 0, 0); ctx.restore();
    }
    if (!combatLocked && wave < TOTAL_WAVES) { const pulse = .55 + Math.sin(now * .008) * .35; ctx.save(); ctx.globalAlpha = pulse; ctx.fillStyle = '#f2d47b'; ctx.font = `800 28px ${CANVAS_IMPACT_FONT}`; ctx.textAlign = 'right'; ctx.fillText('GO  ▶▶', width - 42, height * .47); ctx.restore(); }
    if (combatLocked && waveGate - player.x < 230) {
      const edgeX = Math.min(width / duelZoom() - 18, waveGate - cameraX);
      ctx.save(); ctx.strokeStyle = 'rgba(242,212,123,.45)'; ctx.lineWidth = 2; ctx.setLineDash([7,8]);
      ctx.beginPath(); ctx.moveTo(edgeX, floorY - 100); ctx.lineTo(edgeX, floorY + 72); ctx.stroke();
      ctx.setLineDash([]); ctx.font = `700 13px ${CANVAS_UI_FONT}`; ctx.textAlign = 'right';
      ctx.fillStyle = '#fff0bc'; ctx.strokeStyle = 'rgba(12,18,20,.9)'; ctx.lineWidth = 4;
      const hint = '남은 적 ' + enemies.filter(e => !e.deadAt).length + '명 격파 후 전진';
      if (!duel) { ctx.strokeText(hint, edgeX - 10, floorY - 115); ctx.fillText(hint, edgeX - 10, floorY - 115); }
      ctx.restore();
    }
    for (const particle of dust) {
      const life = Math.max(0, particle.life / particle.max), x = particle.x - cameraX;
      ctx.save(); ctx.globalAlpha = particle.ambient ? life * .55 : life; if (particle.glow) ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = particle.color;
      if (particle.element) {
        // shadowBlur 은 캔버스에서 가장 비싼 연산이다 — 입자 수백 개에 걸면
        // 프레임이 통째로 무너진다. 'lighter' 합성만으로 발광은 충분히 산다.
        const size = (particle.size || 5) * (.55 + life * .75); ctx.translate(x, particle.y); ctx.rotate(particle.rotation || 0);
        if (particle.element === 'droplet') { ctx.beginPath(); ctx.moveTo(size * 1.45, 0); ctx.quadraticCurveTo(-size * .25, -size, -size, 0); ctx.quadraticCurveTo(-size * .25, size, size * 1.45, 0); ctx.fill(); }
        else if (particle.element === 'ember') { ctx.beginPath(); ctx.moveTo(size * 1.6, 0); ctx.quadraticCurveTo(-size * .15, -size * 1.35, -size, 0); ctx.quadraticCurveTo(-size * .1, size * .7, size * 1.6, 0); ctx.fill(); }
        else if (particle.element === 'leaf') { ctx.beginPath(); ctx.ellipse(0, 0, size * 1.35, size * .48, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.72)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-size, 0); ctx.lineTo(size, 0); ctx.stroke(); }
        else if (particle.element === 'mist') { ctx.globalAlpha *= .62; ctx.beginPath(); ctx.arc(-size * .55, 0, size * .8, 0, Math.PI * 2); ctx.arc(size * .35, -size * .18, size, 0, Math.PI * 2); ctx.arc(size * 1.05, size * .08, size * .62, 0, Math.PI * 2); ctx.fill(); }
        else { ctx.rotate(Math.PI * .25); ctx.fillRect(-size * .55, -size * .55, size * 1.1, size * 1.1); }
      }
      else if (particle.spark) { ctx.strokeStyle = particle.color; ctx.lineWidth = 2 + life * 2; ctx.beginPath(); ctx.moveTo(x, particle.y); ctx.lineTo(x - particle.vx * .025, particle.y - particle.vy * .025); ctx.stroke(); }
      else { const size = particle.ambient ? 2 + life * 3 : 3 + life * 6; ctx.fillRect(Math.round(x), Math.round(particle.y), size, particle.ambient ? size : 2 + life * 3); }
      ctx.restore();
    }
    ctx.restore();
    drawAtmosphere(now, floorY, true);
    if (colorFlash > .006) { ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = colorFlash; ctx.fillStyle = '#ffe3a0'; ctx.fillRect(0, 0, width, height); ctx.restore(); }
    const vignette = ctx.createRadialGradient(width * .5, height * .46, height * .28, width * .5, height * .5, Math.max(width, height) * .78); vignette.addColorStop(0, 'rgba(0,0,0,0)'); vignette.addColorStop(1, 'rgba(9,4,3,.20)'); ctx.fillStyle = vignette; ctx.fillRect(0, 0, width, height);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.restore();
  }

  function loop(now) {
    if (ended) return;
    if (paused) { lastTime = now; raf = requestAnimationFrame(loop); return; }
    const rawDt = Math.max(0, Math.min((now - lastTime) / 1000, 0.034)) /* 문제를 닫은 직후 프레임 시각이 lastTime 보다 이를 수 있다 */, dt = rawDt * (now < slowUntil ? .32 : 1);
    // 프레임 시간을 완만하게 평균내서 품질을 조절한다. 순간 튀는 값에
    // 반응하면 품질이 깜빡거려 오히려 거슬린다.
    const frameMs = Math.min(now - lastTime, 60);
    frameAvg += (frameMs - frameAvg) * .05;
    // 한 번 느려져 그림자를 끈 전투에서는 다시 켜지 않는다. 켰다 껐다를 되풀이하면 그게 곧 주기적인 버벅임이 된다.
    if (frameAvg > 26 && quality > .45) { quality = Math.max(.45, quality - .02); if (quality <= .7) qualityCap = .7; }
    else if (frameAvg < 19 && quality < qualityCap) quality = Math.min(qualityCap, quality + .008);
    // 품질을 바닥까지 내려도 느리면 해상도를 낮춘다(최저 60%, 2.5초에 한 단계).
    if (quality <= .46 && frameAvg > 26 && renderScale > .6 && now > rescaleAfter) { renderScale = Math.max(.6, renderScale - .2); rescaleAfter = now + 2500; frameAvg = 20; applyCanvasSize(); }
    lastTime = now;
    if (now >= hitstopUntil) update(dt, now);
    if (ended) return; // 마지막 전장 그림을 그대로 남긴다(finish 가 배경 그림을 이미 놓아줬다)
    render(now);
    raf = requestAnimationFrame(loop);
  }
  // 검증용(주소에 ?qa=1 일 때만): 숨은 창에서도 update/render 를 직접 돌려 두루마리·무기 단계를 확인한다. 평소에는 아무것도 노출하지 않는다.
  try {
    if (new URLSearchParams(globalThis.location?.search || '').get('qa') === '1') globalThis.__sgQuiz = {
      player, update, render, beginAttack, resolveAttack, shiftTimers, spawnWave, finish, openQuizScroll, applyQuizAnswer,
      get enemies() { return enemies; }, get props() { return props; }, get wave() { return wave; }, get locked() { return combatLocked; }, get ended() { return ended; },
      get paused() { return paused; }, get quizOpen() { return quizOpen; }, get quizSteps() { return quizSteps; }, set quizSteps(v) { quizSteps = v; refreshQuizHud(); },
      get quizFirstTries() { return quizFirstTries; }, get quizKid() { return quizKid; }, get quality() { return quality; }, get renderScale() { return renderScale; }, get frameAvg() { return frameAvg; },
      get shockwaves() { return shockwaves; }, get effects() { return effects; }, get heroTuning() { return heroTuning; }, get rage() { return player.rage; }, get cameraX() { return cameraX; },
      get outro() { return outro; }, get intro() { return intro; }, get crisis() { return crisis; }, get comeback() { return comeback; }, get comboTier() { return comboTier; }, get bestCombo() { return bestCombo; },
      stopLoop() { cancelAnimationFrame(raf); },
    };
  } catch {}
  showBanner(hudRoot, stageInfo ? stageInfo.title.split(' · ')[0] : '호로관', `${heroName} · LV.${growth.level} · ${weaponName} +${growth.weaponLevel - 1}`); raf = requestAnimationFrame(loop);
}
