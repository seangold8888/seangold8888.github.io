// 스카이 샷 — 세로로 나는 비행기 슈팅. 별을 먹고 수학 문제를 맞히면 무기가 한 단계씩 세진다.
// 그림은 art/ 의 그림책풍 그림 파일을 쓴다(못 읽으면 캔버스 도형으로 대신 그린다). shadowBlur 는 쓰지 않는다 — 아이패드에서 가장 느리다.
import { dps, weapon, weaponLabel, forkAt, MAINS, SIDES, MAIN_IDS, SIDE_IDS, playerYRange, MAX_WEAPON, enemyHp, bossHp, enemySpeed, formation, isBossWave, BOSS_STAY, SHIELD_LEVELS, bossOf, tuning, TRAILS, unlockedTrails, POWER_HP, chaseHpDps, GATE_TRICKLE, gateHazard } from "./logic.js?v=10";
import * as S from "./sfx.js?v=18";
import * as FX from "./fx.js?v=23";
import { EDITION } from "./edition.js?v=3";
import * as RQ from "./rescue.js?v=1";   // 12-25 별 구조 작전 규칙
import { EN, LANG, L, T, nm, setLang, QUIZ_UI } from "./i18n.js?v=5";   // 화면 글자(11-29 영어판)   // 판마다 다른 값(조종사·제목·돌아가기 링크·수학 아이 목록·외침)

const $ = id => document.getElementById(id);
const canvas = $("sky"), ctx = canvas.getContext("2d", { alpha: false });
FX.init(ctx); FX.loadSheets("art/", 1); FX.loadMist("art/", 1);
// 글꼴이 다 읽힌 뒤에 미리 만든다(먼저 만들면 다른 글꼴로 굳는다)
(document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => FX.prewarm(["#ffb627", "#ff5aa8", "#2fbfff", "#ff9ec4", "#ff7a9c", "#ffd95a", "#7dffb0", "#6fd3ff", "#fff6c8", "#fff2c0", "#ffb24a", "#ffcf5a", "#9fe8ff", "#8fe8ff", "#7fe8ff", "#ff9b3d", "#ffd23a", "#ff60aa", "#46d7ff", "#ffc83c", "#6fdcff", "#4fd0ff", "#ff7ab8", "#ffcc00", "#ff6a00", "#ffffff", "#ffe45c"], Object.values(SHOT_LOOK).map(l => [l.c, l.tl]).concat(RAINBOW4.map(c => [c, 92])))).catch(() => {});
let FW = 360;                         // 놀이판 논리 너비. 세로 화면 360 고정, 가로(패드) 화면은 넓어진다(11-29). 높이는 화면 비율에 맞춘다.
let FH = 640, scale = 1, offX = 0, vw = 0, vh = 0, dpr = 1, bg = null, dprCap = 1.5;   // 계속 무거우면 dprCap 을 1 로 낮춰 칠할 화소를 줄인다
const BEST_KEY = "plane_best_v1", SOUND_KEY = "plane_sound_v1", PILOT_KEY = "plane_pilot_v1", STAR_KEY = "plane_stars_v1", TRAIL_KEY = "plane_trail_v1", BEST_LV_KEY = "plane_bestlv_v1";
// 조종사 넷(edition.js). 고른 조종사의 비행기로 난다.
// kid: 공통 수학 모듈(GameQuiz)의 아이 id. 고른 조종사는 GameQuiz 의 "지금 하는 아이"(gq_kid_v1)와 같이 쓴다.
// 판이 자기 수학 아이 목록을 주면(quizProfiles) GameQuiz 를 그 목록으로 먼저 바꾼다. 가족판은 null(기본 목록 그대로).
if (EN && window.GameQuiz && window.GameQuiz.configure) window.GameQuiz.configure({ textFor: p => (window.QuizEN && window.QuizEN.text(p)) || String(p.text).replace(/□/g, "?"), ui: QUIZ_UI });
if (EDITION.quizProfiles && window.GameQuiz && window.GameQuiz.configure) window.GameQuiz.configure({ profiles: EDITION.quizProfiles, voice: EDITION.shouts !== false, playPass: EDITION.playTimer !== false });
// 11-30 나이 고르기(공개판 agePick). 나이마다 기록을 따로 둔다(id "age7") — 나이를 바꾸면 그 나이 칸 시작 단계에서 다시 자리 찾기.
// 5세 = 9까지 모으기·가르기, 7세 = 1학년, 8세 = 1학년 2학기 100까지의 수, 10세+ = 곱셈구구부터(허브 AGE_BANDS).
// 11-30 광선 차분하게(공개판 calmFx) + 부모 화면 "효과 줄이기"(plane_calm_v1): 광선을 더 가늘고 흐리게, 흔들림·번쩍임·속도선은 FX 쪽에서 줄인다.
const CALM_KEY = "plane_calm_v1";
let calmUser = false; try { calmUser = localStorage.getItem(CALM_KEY) === "1"; } catch (_) {}
document.body.classList.toggle("calm", calmUser);   // 12-23 "효과 줄이기"면 하트 칩 숨쉬기도 끈다(CSS)
const AGE_KEY = "plane_age_v1", AGES = [5, 6, 7, 8, 9, 10];
let age = EDITION.defaultAge || 7;
try { const a = parseInt(localStorage.getItem(AGE_KEY), 10); if (AGES.includes(a)) age = a; } catch (_) {}
function applyAge() {
  if (!EDITION.agePick || !window.GameQuiz || !window.GameQuiz.configure) return;
  const id = "age" + age;
  window.GameQuiz.configure({ profiles: [{ id, name: EN ? "Player" : "플레이어", age }] });
  EDITION.pilots.forEach(p => { p.kid = id; });
  try { window.GameQuiz.setKid(id); } catch (_) {}
}
// 11-30 난이도 등급(공개판 tiers, 제미나이 검수 ④): 나이 버튼 대신 Rookie(5~6세 칸) / Ace(1학년부터, 곱셈까지 열림) / Turbo(10세+ 곱셈부터·문이 빠르다).
// 등급마다 문제 기록을 따로(id rookie/ace/turbo). 문(게이트) 내려오는 속도도 등급별.
const TIER_KEY = "plane_tier_v1";
const TIERS = [
  { id: "rookie", en: "Rookie", ko: "루키", sub: "5-6", icon: "🐣", profile: { age: 6 }, gate: 46 },
  { id: "ace", en: "Ace", ko: "에이스", sub: "7-9", icon: "⭐", profile: { age: 8, start: 11, max: 14 }, gate: 64 },   // 12-04 대표님 "천단위가 너무 커": 날면서 푸는 문제라 상한 14(곱셈구구)   // 12-01 15차 "Ace 12−10 수준" → 11단계(받아올림 두 자리)부터. 11-30 13차 "Ace 문제가 5~6세 수준" → 새 기록은 6단계(십몇 계산)부터
  { id: "turbo", en: "Turbo", ko: "터보", sub: "10+", icon: "🔥", profile: { age: 10, start: 13, max: 16 }, gate: 72,
    fight: { speed: 1.1, hp: 1.15, meteorFrom: 4, gap: 0.9, wave0: 0, extra: true, fill: [1.2, 1.9] } },   // 12-04 대표님 "터보 너무 어렵다·천단위가 너무 커": 문제 13~16단계(곱셈구구·세 자리·나눗셈, 천·만의 자리 없음), 적·문 속도 낮춤   // 12-01 14차 "Turbo 10+ 가 Ace와 같다·11살 유치함" → 6~9단부터, 적 빠르고 단단·파도 촘촘·사이 짧게   // 12-01 13차 "11살에게 유치함" → 새 기록은 13단계(곱셈구구)부터
];
let tier = 1; try { const t = parseInt(localStorage.getItem(TIER_KEY), 10); if (t >= 0 && t < TIERS.length) tier = t; } catch (_) {}
// 12-04 2차 채점 "5살 시작 화면에 고를 것이 너무 많다": Rookie(5~6세)면 시작·끝 화면을 그림과 버튼만 남긴다(나이는 홈에서 이미 골랐다)
const young = () => !!EDITION.tiers && tier === 0;
function applyTier() {
  if (!applyTier.done) { applyTier.done = 1; document.body.classList.toggle("young", young()); }   // 처음 열 때만(판 안에서 Rookie 를 눌러 등급 줄이 사라져 못 돌아가는 일 없게)
  if (!EDITION.tiers || !window.GameQuiz || !window.GameQuiz.configure) return;
  const T0 = TIERS[tier];
  window.GameQuiz.configure({ profiles: [Object.assign({ id: T0.id, name: EN ? T0.en : T0.ko }, T0.profile)] });
  EDITION.pilots.forEach(p => { p.kid = T0.id; });
  try { window.GameQuiz.setKid(T0.id); } catch (_) {}
  gqInst = null;
}
let gqInst = null;   // 이번 판 수학 기록(게이트·필살기 문제가 같은 것을 쓴다 — 둘이 따로 저장하면 서로 덮는다)
const quizInst = () => (gqInst || (gqInst = window.GameQuiz.forKid(PILOTS[pilot].kid)));
if (EDITION.tiers) applyTier(); else applyAge();
const PILOTS = EDITION.pilots;
const PILOT_ART = new Set(PILOTS.map(p => p.art));
// 대장 목록: 판이 bosses 를 주면 그 목록({ id, name, art?, act?, size? }), 없으면 logic.js 의 셋(가족판).
// art: 그림 이름(없으면 id), act: 움직임(boss 비·snowking 눈송이·typhoon 회오리 부하·squirrel 도토리 부채, 없으면 id), size: 그릴 너비,
// shot: 그 대장이 던지는 탄 그림(squirrel 의 도토리), spill: 이기면 쏟아지는 간식 그림들. squirrel 은 판 설정 대장으로만 나온다(가족판 셋에는 없다).
const BOSS_LIST = EDITION.bosses || undefined;
const bossInfo = who => (BOSS_LIST && BOSS_LIST.find(b => b.id === who)) || {};
const bossArt = who => bossInfo(who).art || who, bossAct = who => bossInfo(who).act || who;
const BOSS_EXTRA_ART = (BOSS_LIST || []).flatMap(b => [bossArt(b.id), ...(b.shot ? [b.shot] : []), ...(b.spill || [])]);
// 조종사의 난이도 칸(logic.js PILOT_TUNING)·필살기 칸(fx.js ULTS). 판이 tune/ult 를 주지 않으면 순서 번호 그대로(가족판).
const tuneOf = i => (PILOTS[i] && PILOTS[i].tune != null ? PILOTS[i].tune : i);
const ultOf = i => (PILOTS[i] && PILOTS[i].ult != null ? PILOTS[i].ult : i);
// 11-30 숨겨진 조종사(판 설정 pilots[].unlock = 대장 id): 그 대장을 처음 물리치면 열린다. 공개판 = 도우(다람쥐 두목).
const beatenNow = () => { try { const t = JSON.parse(localStorage.getItem("plane_totals_v1") || "null"); return (t && Array.isArray(t.beaten)) ? t.beaten : []; } catch (_) { return []; } };
const pilotLocked = i => !!(PILOTS[i] && PILOTS[i].unlock && !beatenNow().includes(PILOTS[i].unlock));
let newPilotRun = null;   // 이번 판에 열린 조종사(끝 화면에 한 줄)
let pilot = EDITION.defaultPilot != null ? EDITION.defaultPilot : 1;
try { const saved = parseInt(localStorage.getItem(PILOT_KEY), 10); if (saved >= 0 && saved < PILOTS.length && !pilotLocked(saved)) pilot = saved; } catch (_) {}
// 저장된 조종사가 이미 그 아이면 그대로 둔다(조종사 여럿이 수학 아이 하나를 같이 쓰는 판에서 늘 첫 조종사로 돌아가지 않게).
try { const k = window.GameQuiz && window.GameQuiz.currentKid(); const i = PILOTS.findIndex(p => p.kid === k); if (i >= 0 && !(PILOTS[pilot] && PILOTS[pilot].kid === k)) pilot = i; } catch (_) {}
// 모은 별(맞힌 문제 수)과 고른 꼬리 모양. 판이 끝나도 남는다.
let stars = 0, trail = 0, tune = tuning(tuneOf(pilot)), runStars = 0, starsAtStart = 0;
try { stars = Math.max(0, parseInt(localStorage.getItem(STAR_KEY) || "0", 10) || 0); const t = parseInt(localStorage.getItem(TRAIL_KEY), 10); if (t >= 0 && t < unlockedTrails(stars)) trail = t; } catch (_) {}

/* ---------- 그림 ---------- */
const ART = {}, WHITE = {};           // WHITE: 맞았을 때 번쩍이는 흰 실루엣
let skyTile = null, skySide = 0, skyY = 0;
function whiten(im) {
  const c = document.createElement("canvas"); c.width = im.width; c.height = im.height;
  const x = c.getContext("2d"); x.drawImage(im, 0, 0); x.globalCompositeOperation = "source-in"; x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
  return c;
}
// 조종사 비행기의 짙은 남색 그림자(조금 크게 깔아 테두리처럼 보이게)
const DARK = {};
function darken(im) { const c = whiten(im), x = c.getContext("2d"); x.globalCompositeOperation = "source-in"; x.fillStyle = "rgba(16,14,60,.78)"; x.fillRect(0, 0, c.width, c.height); return c; }
// 11-30 새 적 둘(공개판 extraEnemies): dryer 헤어드라이어(내려와 멈춰 떨다가 아래로 돌진), cat 경쟁 고양이 조종사(옆으로 가로질러 날고, 맞히면 별)
const EXTRA = EDITION.extraEnemies ? ["dryer", "cat"] : [];
// 12-11 density: blind review "enemies look faint against the sky" -> enemy sprites get a dark navy rim (pre-baked silhouette drawn 10% bigger behind them, one extra drawImage).
const RIM = {}, RIM_ART = new Set([...EXTRA, "cloud", "zig", "bolt", "tornado", "hail", "baby", "acorn"]);
const FLASHY = new Set([...EXTRA, ...PILOT_ART, "cloud", "zig", "bolt", "gift", "boss", "tornado", "hail", "baby", "snowking", "typhoon", ...BOSS_EXTRA_ART]);
for (const n of new Set([...EXTRA, ...PILOT_ART, "cloud", "zig", "bolt", "gift", "boss", "star", "drop", "sky", "gun", "helper", "pellet", "candy", "comet", "rainbow", "pop", "meteor", "tornado", "hail", "baby", "flake", "snowking", "typhoon", "heart", "ic_spark", ...BOSS_EXTRA_ART])) {
  const im = new Image();
  im.onload = () => { ART[n] = im; if (n === "sky") skyTile = null; else if (FLASHY.has(n)) WHITE[n] = whiten(im); if (PILOT_ART.has(n)) DARK[n] = darken(im); if (RIM_ART.has(n)) RIM[n] = darken(im); };
  im.src = "art/" + n + ".webp?v=" + (PILOT_ART.has(n) ? EDITION.pilotArtV : 1);
}
// 가운데 (x, y), 너비 w 로 그린다. 그림이 아직 없으면 false.
function sprite(n, x, y, w, hit) {
  const im = ART[n]; if (!im) return false;
  if (hit) w *= 1.12;   // 12-10 대표님 "때리는 맛을 올리자": 맞는 순간 몸이 퐁 부푼다
  const h = w * im.height / im.width;
  if (!hit && RIM[n]) { const rw = w * 1.1, rh = h * 1.1; ctx.drawImage(RIM[n], x - rw / 2, y - rh / 2 + 1.5, rw, rh); }   // 12-11 density: dark rim for contrast
  ctx.drawImage(hit && WHITE[n] ? WHITE[n] : im, x - w / 2, y - h / 2, w, h);
  return true;
}
// 12-25 대장이 맞을 때: 원래 그림 위에 흰 실루엣을 40%만 겹친다. 필살기 중에는 20%만 겹치고 대신 더 크게(1.18배) 움찔한다
function bossSprite(n, x, y, w, hit) {
  const ult = FX.ultActive(), big = ult ? 1.18 : 1.12;
  if (!sprite(n, x, y, hit ? w * big : w)) return false;
  if (hit && WHITE[n]) { const a = ctx.globalAlpha; ctx.globalAlpha = a * (ult ? 0.2 : 0.4); sprite(n, x, y, w * big / 1.12, true); ctx.globalAlpha = a; }
  return true;
}
// 보호막 방울과 무지개 고리는 한 번만 그려 두고 붙인다(매 프레임 그라데이션을 만들지 않는다).
function prerender(size, draw) { const c = document.createElement("canvas"); c.width = c.height = size; draw(c.getContext("2d"), size / 2); return c; }
const bubble = prerender(184, (x, r) => {
  const g = x.createRadialGradient(r, r, r * 0.55, r, r, r - 3);
  g.addColorStop(0, "rgba(140,235,255,0)"); g.addColorStop(0.8, "rgba(140,235,255,.30)"); g.addColorStop(1, "rgba(235,255,255,.95)");
  x.fillStyle = g; x.beginPath(); x.arc(r, r, r - 3, 0, 7); x.fill();
  x.strokeStyle = "rgba(255,255,255,.9)"; x.lineWidth = 5; x.lineCap = "round"; x.beginPath(); x.arc(r, r, r * 0.74, 3.7, 4.5); x.stroke();
});
const aura = prerender(208, (x, r) => {
  const colors = ["#ff7a9c", "#ffb24a", "#ffe45c", "#7dffb0", "#6fd3ff", "#b9a2ff"];
  x.lineWidth = 9; x.lineCap = "round"; x.globalAlpha = 0.85;
  for (let i = 0; i < 12; i++) { x.strokeStyle = colors[i % 6]; x.beginPath(); x.arc(r, r, r - 8, i * Math.PI / 6 + 0.08, (i + 1) * Math.PI / 6 - 0.08); x.stroke(); }
});
// 새 무기 그림도 한 번만 그려 둔다. 레이저 줄기는 가로 그라데이션 띠를 세로로 늘여 붙인다.
function canvasOf(w, h, draw) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); return c; }
function beamTex(rgb) {
  return canvasOf(32, 4, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, "rgba(" + rgb + ",0)"); g.addColorStop(0.28, "rgba(" + rgb + ",.55)"); g.addColorStop(0.42, "rgba(" + rgb + ",1)");
    g.addColorStop(0.5, "#ffffff"); g.addColorStop(0.58, "rgba(" + rgb + ",1)"); g.addColorStop(0.72, "rgba(" + rgb + ",.55)"); g.addColorStop(1, "rgba(" + rgb + ",0)");
    x.fillStyle = g; x.fillRect(0, 0, w, h);
  });
}
const BEAM = {
  pink: beamTex("255,96,170"), cyan: beamTex("70,215,255"), gold: beamTex("255,200,60"),
  rainbow: canvasOf(32, 4, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, w, 0), cs = ["255,122,156", "255,178,74", "255,228,92", "255,255,255", "125,255,176", "111,211,255", "185,162,255"];
    cs.forEach((c, i) => g.addColorStop(i / (cs.length - 1), "rgba(" + c + "," + (i === 0 || i === cs.length - 1 ? 0.15 : 0.95) + ")"));
    x.fillStyle = g; x.fillRect(0, 0, w, h);
  }),
};
const RAINBOW4 = ["#ff7a9c", "#ffd95a", "#7dffb0", "#6fd3ff"];
const beamHex = { pink: "#ff60aa", cyan: "#46d7ff", gold: "#ffc83c", rainbow: "#ff9ec4" };
// 12-11 density: blind review "too few bullets, weak shooting feel". STREAM: volleys per original fire interval.
// WING_W: damage share of one wing bullet vs a center bullet. SHOT_CAP leaves room under the 140 cap for missiles/homing.
const STREAM = 2, WING_W = 0.5, SHOT_CAP = 120, WING_GUNS = [[-17, -6, 0], [17, -6, 0], [-25, -1, -0.05], [25, -1, 0.05]];
var volley = 0;   // var: safe even if fire() runs before this line is reached
// 바탕 탄 그림마다: 빛 색, 그릴 크기(예전보다 크게), 꼬리 길이
const SHOT_LOOK = { pellet: { c: "#ffb627", s: 17, tl: 70 }, candy: { c: "#ff5aa8", s: 21, tl: 74 }, comet: { c: "#2fbfff", s: 20, tl: 84 }, rainbow: { c: "#ff9ec4", s: 25, tl: 92 } };
const CREAM = "#fff6dc";
const missileTex = canvasOf(24, 56, (x) => {          // 위를 보는 미사일(그릴 때 날아가는 쪽으로 돌린다)
  x.lineJoin = "round"; x.lineWidth = 3; x.strokeStyle = CREAM;
  x.fillStyle = "#4a6bd8"; x.beginPath(); x.moveTo(3, 46); x.lineTo(12, 36); x.lineTo(21, 46); x.lineTo(21, 52); x.lineTo(3, 52); x.closePath(); x.stroke(); x.fill();     // 꼬리 날개
  x.fillStyle = "#f4f6ff"; x.beginPath(); x.moveTo(12, 3); x.quadraticCurveTo(19, 12, 18, 22); x.lineTo(18, 46); x.lineTo(6, 46); x.lineTo(6, 22); x.quadraticCurveTo(5, 12, 12, 3); x.closePath(); x.stroke(); x.fill();
  x.fillStyle = "#ff5a6e"; x.beginPath(); x.moveTo(12, 4); x.quadraticCurveTo(17.5, 11, 17.6, 17); x.lineTo(6.4, 17); x.quadraticCurveTo(6.5, 11, 12, 4); x.fill();      // 빨간 코
  x.fillStyle = "#ffb24a"; x.fillRect(6, 28, 12, 4);
});
const bombTex = canvasOf(48, 52, (x) => {
  x.lineWidth = 4; x.strokeStyle = CREAM; x.fillStyle = "#ff8a3d";      // 밝은 주황 폭탄: 어두운 적 탄과 헷갈리지 않게
  x.beginPath(); x.arc(24, 30, 18, 0, 7); x.stroke(); x.fill();
  x.fillStyle = "rgba(255,255,255,.35)"; x.beginPath(); x.arc(17, 23, 6, 0, 7); x.fill();
  x.fillStyle = "#6b6f9e"; x.fillRect(19, 8, 10, 6);
  x.strokeStyle = "#c9a26b"; x.lineWidth = 3; x.beginPath(); x.moveTo(24, 8); x.quadraticCurveTo(28, 2, 34, 4); x.stroke();
  x.fillStyle = "#ffe45c"; x.beginPath(); x.arc(35, 4, 4, 0, 7); x.fill();
});
const boomTex = canvasOf(48, 48, (x) => {             // 바나나 모양 부메랑
  x.lineJoin = "round"; x.lineCap = "round";
  const path = () => { x.beginPath(); x.moveTo(6, 40); x.quadraticCurveTo(10, 8, 42, 8); x.quadraticCurveTo(20, 16, 16, 42); x.closePath(); };
  path(); x.lineWidth = 6; x.strokeStyle = CREAM; x.stroke();
  path(); x.fillStyle = "#ff9b3d"; x.fill();
  x.strokeStyle = "#ffe08a"; x.lineWidth = 3; x.beginPath(); x.moveTo(13, 34); x.quadraticCurveTo(16, 16, 34, 12); x.stroke();
});
const orbTex = prerender(40, (x, r) => {
  const g = x.createRadialGradient(r, r, 2, r, r, r);
  g.addColorStop(0, "#ffffff"); g.addColorStop(0.35, "rgba(150,240,255,1)"); g.addColorStop(0.62, "rgba(90,170,255,.55)"); g.addColorStop(1, "rgba(90,170,255,0)");
  x.fillStyle = g; x.beginPath(); x.arc(r, r, r, 0, 7); x.fill();
});
// 하늘 그림을 위아래로 뒤집어 이어 붙여 끊김 없이 흐르게 한다. 놀이판 화소 크기로 한 번만 만들어 둔다.
// 차가운 남색 덧칠(빛 효과가 살아나게)도 이 그림에 미리 구워 둔다 — 매 프레임 화면 전체를 한 번 더 칠하지 않게. 진하기 세 가지(보통·7~8단계·대장전).
const skyTinted = {};
function sky(tint) {
  const im = ART.sky; if (!im) return null;
  if (!skyTile) {
    for (const k in skyTinted) delete skyTinted[k];
    const w = Math.max(1, Math.round(FW * scale * dpr)), h = Math.round(w * im.height / im.width);
    // 가로 화면 옆 띠(12-25): 놀이판 하늘을 거울처럼 이어 붙이고, 놀이판 쪽 30px 에서 스르르 풀리는 어둠까지 한 장에 구워 둔다(매 프레임 비용을 늘리지 않게)
    const p = w / (FW + 24), s = skySide = offX > 4 ? Math.round((offX / scale + 18) * p) : 0;
    skyTile = document.createElement("canvas"); skyTile.width = w + s * 2; skyTile.height = h * 2;
    const x = skyTile.getContext("2d"), e = 24 * p;   // e: 그림 바깥 12칸을 두 번 접어 놀이판 끝(x=0)에서 거울이 되게
    const row = () => { x.drawImage(im, s, 0, w, h); if (s) for (const k of [0, 1]) { x.save(); if (k) { x.translate(w + s * 2, 0); x.scale(-1, 1); } x.beginPath(); x.rect(0, 0, s + e / 2, h); x.clip(); if (k) { x.translate(w + s * 2, 0); x.scale(-1, 1); x.translate(2 * (s + w - e / 2), 0); } else x.translate(2 * (s + e / 2), 0); x.scale(-1, 1); x.drawImage(im, s, 0, w, h); x.restore(); } };
    x.save(); row(); x.translate(0, h * 2); x.scale(1, -1); row(); x.restore();
    if (s) for (const k of [0, 1]) { const x0 = k ? s + w - e / 2 : s + e / 2, f = 30 * dpr * (k ? 1 : -1), g = x.createLinearGradient(x0, 0, x0 + f, 0); g.addColorStop(0, "rgba(8,12,40,0)"); g.addColorStop(1, "rgba(8,12,40,.42)"); x.fillStyle = g; x.fillRect(k ? x0 : 0, 0, s + e / 2, h * 2); }
  }
  if (!tint) return skyTile;
  let t = skyTinted[tint];
  if (!t) { t = skyTinted[tint] = document.createElement("canvas"); t.width = skyTile.width; t.height = skyTile.height; const x = t.getContext("2d"); x.drawImage(skyTile, 0, 0); x.fillStyle = "rgba(15,35,80," + tint + ")"; x.fillRect(0, 0, t.width, t.height); }
  return t;
}

/* ---------- 소리: sfx.js(Web Audio 합성 효과음 + 조종사 함성 클립). 음성 합성 금지 — 아이패드 마이크가 죽는다 ---------- */
let soundOn = true;
try { soundOn = localStorage.getItem(SOUND_KEY) !== "0"; } catch (_) {}
S.setEnabled(soundOn);
// AudioContext 는 손가락·키가 닿을 때만 만들고 깨운다(iOS).
function audio() { S.unlock(); }
for (const ev of ["pointerdown", "touchend", "keydown", "click"]) addEventListener(ev, audio, { capture: true, passive: true });
addEventListener("pointerdown", () => { if (mode === "start" && EDITION.voiceGuide) setTimeout(() => S.guide("start", 1), 250); }, { passive: true });
const sfx = {
  pop: () => S.play("pop"),
  star: () => S.play("star"),
  no: () => S.play("wrong"),
  hit: () => S.play("playerHit"),
  boss: () => S.play("bossWarn"),
  zap: () => S.play("bolt", level),
  boom: () => S.play("bomb", level),
  kill: big => S.play(big ? "bigPop" : "pop", level),
  warn: () => S.play("warn"),
};

/* ---------- 수학: 공통 모듈 GameQuiz(아이별 단계·기록) ----------
   조종사 = 아이. 문제는 그 아이 나이에 맞는 단계에서 나오고, 기록도 아이별로 따로 쌓인다.
   문제 화면(위쪽 패널·잠금·새 터치만 인정)도 GameQuiz 것을 쓴다. 갈림길 고르기 화면만 이 게임 것. */
const GameQuiz = window.GameQuiz;

/* ---------- 상태 ---------- */
let mode = "start";                  // start | play | quiz | over
let resc = null, rescNext = false, rescMusic = false, palNow = -1, palX = 0, palY = 0, palSpin = 0;   // pal = 같이 나는 별 친구(-1 이면 없음, 그림만)
// 12-25 별 구조 작전(아래쪽 "별 구조 작전" 묶음). null = 끝없는 비행
// 미리보기 비행(시작 화면 뒤): 진짜 엔진을 그대로 돌리지만 소리·문제·하트·필살기·기록은 없다. demoY = 비행기가 나는 높이(시작 패널 바로 위).
let demo = false, demoY = 0, demoT = 0, demoAimT = 0;
let player, bullets, enemies, drops, rain, sparks, clouds, pops, rings, warns, smoke, zaps, bombs, booms;
let over = 0, level, hearts, dist, wave, queue, waveGap, fireT, solved, firstTries, shield, shake, banner, bannerT, halfStep, flash = 0, trailT = 0, clock = 0, bannerBig = false;
let path = {}, missileT = 0, boltT = 0, bombT = 0, boomT = 0, boomSide = 1, orbAng = 0, yr = null;
let spill = [];                       // 다람쥐 두목을 이기면 쏟아지는 간식 그림(그림만, 줍는 것 아님)
// 12-23 위기와 끝: 하트 1개 신호(lowT) · 마지막 하트를 잃은 뒤 0.9초(mode "dying", dieT) · 결과판 단추 잠금(overLock). 모두 advance() 의 실제 시간 걸음으로 센다(타이머 없음 → 앱 전환 뒤에도 안 갇힌다)
let lowT = -1, dieT = 0, planeGone = false, overLock = 0, fillTold = false, miniSafe = false, comboHeld = false;
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// 지금 무기(단계·갈래가 바뀔 때만 새로 만든다)
let wCache = null, wKey = "";
let wLv = -1, wMain, wSide;
function W() { if (level !== wLv || path.main !== wMain || path.side !== wSide) { wLv = level; wMain = path.main; wSide = path.side; wCache = weapon(level, path); } return wCache; }   // 문자열을 만들지 않고 비교(매 프레임 여러 번 불린다)

function reset() {
  resc = rescNext ? newRescueRun() : null; rescNext = false;
  player = { x: FW / 2, y: yr.home, tx: FW / 2, ty: yr.home, inv: 0, tilt: 0 };
  bullets = []; enemies = []; drops = []; rain = []; sparks = []; pops = []; rings = []; warns = []; smoke = []; zaps = []; bombs = []; booms = []; spill = []; snacks = []; flyers = []; pizzaTold = false; fillT = 0.3; snackT = 2.5; flash = 0;
  tune = tuning(tuneOf(pilot)); runStars = 0; starsAtStart = stars;
  { const TF = fightOf(); if (TF) tune = Object.assign({}, tune, { speed: tune.speed * TF.speed, hp: tune.hp * TF.hp, meteorFrom: Math.min(tune.meteorFrom, TF.meteorFrom) }); }   // 12-01 Turbo 전투 배수
  level = 1; hearts = tune.hearts; bumps = 0; dist = 0; wave = (fightOf() && fightOf().wave0) || 0; queue = []; waveGap = 1.2; fireT = 0;
  path = {}; missileT = 0; boltT = 0; bombT = 1; boomT = 0.5; ultAt = -1; ultMini = false; gauge = 0; ultStar = null; ultQueued = false; ultTries = 0; ultEarned = 0; FX.reset();
  zone = 0; runDone = []; runIds = []; runBeat = []; runCombo = 0; if (!demo) { S.guideReset(["start"]); setTimeout(() => say2("star", 1), 3600); }   // 첫 비행 손가락 안내(0.5초)가 먼저
  gate = null; gqInst = null; newPilotRun = null; hpDps = 0; trickleT = 0;   // 12-12: lagged HP floor + gate trickle restart each run
  over = 0; solved = 0; firstTries = 0; shield = 0; shake = 0; banner = ""; bannerT = 0; halfStep = 0; quizCool = 0; gateWait = 0;
  lowT = -1; dieT = 0; planeGone = false; fillTold = false; miniSafe = !!(FILL && FILL.littleSafe) && littleKid();
  // 첫 별 보장: 출발 3~4초에 비행기 바로 앞으로 내려온다(별을 못 만나 수십 초 동안 문제·보상이 없던 문제)
  if (!demo && !resc) drops.push({ x: FW / 2, y: yr.home - 300, vy: 70, t: 0, first: true });
  hud();
}
// 12-25 기본 그림글자(기기마다 모양이 다름) 대신 게임 그림체 스티커. 글 속에 끼운다
function ic(n) { return '<img class="ic" src="art/' + n + '.webp?v=1" alt="" draggable="false">'; }
const icOff = n => ic(n).replace('"ic"', '"ic off"');   // 아직 못 모은 것: 같은 그림을 회색으로
var heartsShown = "";   // var: hud() 가 이 줄보다 먼저 불려도 안전
function hud() {
  const hk = Math.max(0, hearts) + "/" + Math.max(0, tune.hearts - hearts);
  if (hk !== heartsShown) { heartsShown = hk; $("hearts").innerHTML = ic("heart").repeat(Math.max(0, hearts)) + icOff("heart").repeat(Math.max(0, tune.hearts - hearts)); }
  $("hearts").classList.toggle("low", hearts === 1);   // 12-23 하트 1개: 하트 칩이 천천히 숨 쉰다(CSS)
  // 좁은 화면(폰 세로)에서는 "8단계 미사일"처럼 짧게(말줄임표로 잘리지 않게). 긴 이름은 접근성 이름으로 남긴다.
  const full = weaponLabel(level, path), w = W();
  const plus = over ? " " + ic("bolt") + "+" + over : "";
  const wn = weapon(level, path); $("weaponName").innerHTML = (innerWidth <= 420 ? '<i class="lvn">' + level + (over ? "+" + over : "") + "</i>" + (EN && wn.name.length > 10 ? '<span class="lvs">' + wn.name + "</span>" : wn.name) : innerWidth < 520 ? (EN ? "Lv" + level + " " + (wn.name.length > 12 ? wn.name.replace(/ Laser$/, "") : wn.name) : T.wlabel(level, wn.name)) : full) + (innerWidth <= 420 ? "" : plus);   // 14차 "Lv 5 Twin L..." 잘림 → "Lv5 Twin Laser"   // 12-01 13차 "1-Pea Shot 어색" → "Lv 1 Pea Shot"   // 11-30 폰에도 무기 이름(심사: 'Lv 2'만 보여 강해지는 느낌이 없음) — 폰에서는 점을 숨긴다(CSS)   // 폰: 단계만(무기 이름이 말줄임으로 잘리던 것), 진행 점은 옆에
  $("weaponName").title = full;
  $("pips").innerHTML = Array.from({ length: MAX_WEAPON }, (_, i) => '<i class="' + (i < level ? "on" : "") + '"></i>').join("");
  if (resc) $("dist").innerHTML = ic("star") + resc.m.saved; else $("dist").textContent = Math.floor(dist) + "m";
}
function say(text, big) { banner = text; bannerT = big ? 2.4 : 1.8; bannerBig = !!big; }

/* ---------- 화면 크기 ---------- */
function resize() {
  vw = Math.max(1, innerWidth); vh = Math.max(1, innerHeight);
  dpr = Math.min(devicePixelRatio || 1, dprCap);
  canvas.width = Math.round(vw * dpr); canvas.height = Math.round(vh * dpr);
  // 세로 화면: 폭 360 고정(예전 그대로). 가로 화면(패드): 높이 620 칸 기준으로 키우고 폭을 화면 대부분(최대 680칸)까지 넓힌다(11-29 '가운데 1/3만' 검수)
  const land = vw > vh * 0.9;
  let fieldPx;
  // 판이 padField({ h, maxW })를 주면 그 값으로(11-30 공개판: 높이 540칸·폭 최대 660칸 → 비행기·적이 15% 크게, 가운데 길이 좁아 적이 촘촘)
  const PF = EDITION.padField || { h: 620, maxW: 860 };
  if (land) { scale = vh / PF.h; FW = Math.round(clamp(vw / scale, 360, PF.maxW)); fieldPx = FW * scale; }
  else { FW = 360; fieldPx = Math.min(vw, vh * 0.76); scale = fieldPx / FW; }
  offX = (vw - fieldPx) / 2; FH = vh / scale;
  if (player) { player.tx = clamp(player.tx, 30, FW - 30); player.x = clamp(player.x, 30, FW - 30); }
  // 세로로 움직일 수 있는 구간. 화면 크기가 바뀌면 구간 안에서의 상대 위치를 그대로 옮긴다.
  FX.setField(FW, FH);
  try {
    const hb = document.querySelector(".hud").getBoundingClientRect().bottom; FX.setHud(Math.max(0, hb / scale)); hudBottom = Math.max(0, hb / scale);
    const g = $("ultBar"); g.style.top = Math.round(hb + 36) + "px";   /* 대장 경고 띠(30칸) 아래로 */ g.style.left = Math.round(offX + 8) + "px";      // 필살기 게이지: HUD 바로 아래, 놀이판 왼쪽 끝
  } catch (_) {}
  if (player) hud();
  const oldYr = yr; yr = playerYRange(FH);
  if (player && oldYr) { const f = clamp((player.ty - oldYr.min) / Math.max(1, oldYr.max - oldYr.min), 0, 1); player.ty = player.y = yr.min + f * (yr.max - yr.min); }
  skyTile = null;
  // 하늘 배경은 한 번만 그려 두고 매 프레임 붙인다.
  bg = document.createElement("canvas"); bg.width = canvas.width; bg.height = canvas.height;
  const b = bg.getContext("2d"), g = b.createLinearGradient(0, 0, 0, bg.height);
  g.addColorStop(0, "#131f5c"); g.addColorStop(0.55, "#3b5fc4"); g.addColorStop(1, "#8fd0f4");
  b.fillStyle = g; b.fillRect(0, 0, bg.width, bg.height);
  b.fillStyle = "rgba(8,12,40,.38)";
  b.fillRect(0, 0, offX * dpr, bg.height); b.fillRect((offX + fieldPx) * dpr, 0, bg.width, bg.height);
  clouds = Array.from({ length: 9 }, () => ({ x: rnd(0, FW), y: rnd(0, FH), r: rnd(22, 46), v: rnd(18, 46) }));
}

/* ---------- 입력: 손가락이 가는 만큼 비행기가 앞뒤좌우로 따라간다(잡은 자리와의 차이를 그대로 둔다) ---------- */
let grab = null;
const toField = clientX => (clientX - offX) / scale, toFieldY = clientY => clientY / scale;
canvas.addEventListener("pointerdown", e => { audio(); if (mode !== "play") return; grab = { id: e.pointerId, dx: player.tx - toField(e.clientX), dy: player.ty - toFieldY(e.clientY) }; });
canvas.addEventListener("pointermove", e => {
  if (mode !== "play" || !grab || grab.id !== e.pointerId) return;
  player.tx = clamp(toField(e.clientX) + grab.dx, 30, FW - 30);
  player.ty = clamp(toFieldY(e.clientY) + grab.dy, yr.min, yr.max);
});
const release = e => { if (grab && (!e || grab.id === e.pointerId)) grab = null; };
canvas.addEventListener("pointerup", release); canvas.addEventListener("pointercancel", release);
addEventListener("blur", () => { release(); for (const k in keys) keys[k] = false; });
const keys = {};
addEventListener("keydown", e => {
  keys[e.key] = true;
  // 고르는 화면: 화면이 뜬 뒤 새로 누른 키만 인정한다(누르고 있던 키의 반복 입력은 무시).
  if (e.repeat || !guard || performance.now() < guard.armAt) return;
  freshKeyAt = performance.now();
  const n = parseInt(e.key, 10);
  if (n >= 1 && n <= guard.buttons.length) { e.preventDefault(); guard.onPick(guard.buttons[n - 1], n - 1); }
});
addEventListener("keyup", e => { keys[e.key] = false; });

/* ---------- 실수 터치 막기: 문제·무기 고르는 버튼 ----------
   별을 먹을 때 비행기를 끌던 손가락이 화면에 붙어 있으면, 그 손가락을 뗄 때 답이 눌려 버렸다.
   (1) 화면이 뜨고 LOCK_MS 동안은 버튼이 흐리고 잠겨 있다.
   (2) 잠금이 풀린 뒤 그 버튼 위에서 새로 누르고(pointerdown) 같은 버튼 위에서 뗀(pointerup) 것만 고른 것으로 친다.
       click 하나만 믿지 않는다. 키보드는 화면이 뜬 뒤 새로 누른 Enter/스페이스/숫자키만. */
const LOCK_MS = 700;
let guard = null, freshKeyAt = 0;
function armChoices(panel, buttons, onPick) {
  if (guard && guard.panel !== panel) guard.panel.classList.remove("locked");
  const g = guard = { armAt: performance.now() + LOCK_MS, buttons, onPick, panel, down: null };
  panel.classList.add("locked");
  setTimeout(() => { if (guard === g) panel.classList.remove("locked"); }, LOCK_MS);
  buttons.forEach((b, i) => {
    b.addEventListener("pointerdown", e => { g.down = guard === g && performance.now() >= g.armAt ? { b, id: e.pointerId } : null; });
    b.addEventListener("pointerup", e => {
      const d = g.down; g.down = null;
      if (guard !== g || !d || d.b !== b || d.id !== e.pointerId || performance.now() < g.armAt) return;
      const at = document.elementFromPoint(e.clientX, e.clientY);
      if (at && !b.contains(at)) return;                 // 누른 채 버튼 밖으로 나가서 뗐다
      onPick(b, i);
    });
    b.addEventListener("pointercancel", () => { g.down = null; });
    b.addEventListener("click", e => {
      // 손가락·마우스는 위 pointerup 이 처리한다. 여기서는 키보드로 누른 click(detail 0)만, 그것도 새로 누른 키일 때만.
      if (e.detail === 0 && guard === g && freshKeyAt >= g.armAt && performance.now() - freshKeyAt < 1500) onPick(b, i);
    });
  });
}
function disarm() { if (guard) guard.panel.classList.remove("locked"); guard = null; }

/* ---------- 파도 ---------- */
function bossBar(e) {   // 12-01 15차 "대장 체력 막대가 안 보임" → 크게(160x14)·흰 테·하트 표시
  const w = 160, h = 14, x = e.x - w / 2, y = e.y + 86, k = Math.max(0, e.hp / e.max);
  ctx.fillStyle = "rgba(20,14,50,.75)"; ctx.beginPath(); ctx.roundRect(x - 3, y - 3, w + 6, h + 6, 10); ctx.fill();
  ctx.fillStyle = k > 0.34 ? "#ffd23a" : "#ff8f2e"; ctx.beginPath(); ctx.roundRect(x, y, Math.max(h, w * k), h, 7); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(x - 3, y - 3, w + 6, h + 6, 10); ctx.stroke();
}
function fightOf() { return EDITION.tiers && !demo ? TIERS[tier].fight || null : null; }   // 12-01 등급별 전투(지금은 Turbo만)
function startWave() {
  if (demo && wave >= DEMO_LAST_WAVE) { wave = 1; demoWeapon(); }   // 미리보기는 대장 없이 2~4번째 파도만 돈다
  wave++;
  queue = formation(wave, Math.random, tune, BOSS_LIST).map(f => Object.assign({}, f));
  if (!demo && wave <= 1 && !isBossWave(wave)) { let k = 0; queue = queue.filter(f => f.kind === "gift" || (k++ % 3) !== 1); }   // 12-04 대표님 "초반에 적이 너무 많이 와": 1~2파도는 2/3만
  if (EXTRA.length && !isBossWave(wave)) {
    if (wave >= 3 && Math.random() < 0.45) queue.push({ kind: "dryer", x: 0.2 + Math.random() * 0.6, delay: 0.7 });
    if (EDITION.zones && zone === 3) queue.push({ kind: "dryer", x: 0.25 + Math.random() * 0.2, delay: 0.4 }, { kind: "dryer", x: 0.55 + Math.random() * 0.2, delay: 1.6 });   // 12-01 15차 "드라이어 협곡인데 드라이어가 없음"
    if (wave >= 5 && Math.random() < 0.35) queue.push({ kind: "cat", x: Math.random() < 0.5 ? 0 : 1, delay: 1.4 });
    if (FW > 560) { const add = []; for (const f of queue) if (f.kind === "cloud" || f.kind === "zig") add.push(Object.assign({}, f, { x: Math.min(0.97, f.x + 0.1), delay: f.delay + 0.3 })); queue.push(...add); }   // 11-30 넓은 패드 판: 같은 수의 적이 넓게 퍼져 비어 보이던 것 — 사이사이 한 마리씩 더
    if (fightOf() && fightOf().extra) {   // 12-01 Turbo: 파도마다 지그재그 둘 + 3파도부터 구름 한 줄 더
      if (wave >= 3) queue.push({ kind: "zig", x: 0.2 + Math.random() * 0.25, delay: 0.9 }, { kind: "zig", x: 0.55 + Math.random() * 0.25, delay: 1.3 });   // 12-04 1~2파도는 Turbo도 덜
      if (wave >= 4) { const gap = Math.floor(Math.random() * 5); for (let i = 0; i < 5; i++) if (i !== gap) queue.push({ kind: "cloud", x: (i + 0.5) / 5, delay: 1.8 }); }
      if (wave >= 3 && Math.random() < 0.4) queue.push({ kind: "dryer", x: 0.2 + Math.random() * 0.6, delay: 2.4 });
    }
    if (wave >= 6 && Math.random() < 0.5) { const gap = Math.floor(Math.random() * 5); for (let i = 0; i < 5; i++) if (i !== gap) queue.push({ kind: "cloud", x: (i + 0.5) / 5, delay: 2.2 }); }   // 11-30 중반이 비어 보이던 것
  }
  if (!demo && BOSS_LIST && wave === 6 * BOSS_LIST.length + 1 && FX.zoneBanner) FX.zoneBanner(EN ? "ROUND 2!" : "2회전!", storyTxt("round2") || (EN ? "Bosses are back, stronger!" : "대장들이 더 세져서 돌아왔어요!"), "#ff9ec4");   // 12-01 결말 뒤 다음 목표
  if (isBossWave(wave)) { const bo = bossOf(wave, BOSS_LIST); say2("boss", 9, 0.5); FX.bossIntro(nm(bo), ART[bossArt(bo.id)], EN ? bo.lineEn : bo.line); sfx.boss(); S.play("bossRumble"); setTimeout(() => S.shout("boss"), 1100); addGauge(ULT_RULES.gaugeBossIntro); }
}
function spawn(f) {
  const x = 26 + f.x * (FW - 52), hp = Math.max(1, Math.round(enemyHp(wave) * tune.hp), powerHp(POWER_HP.k)), speed = enemySpeed(wave) * tune.speed;   // 12-12: k 0.2 -> 0.18 on lagged DPS (logic.js POWER_HP)
  if (f.kind === "boss") { const bh = Math.max(Math.round(bossHp(wave) * tune.hp), bossPowerHp(POWER_HP.boss)); enemies.push({ kind: "boss", who: f.who || "boss", x: FW / 2, y: spawnY() - 40, r: 54, hp: bh, max: bh, vy: 110, t: 0, shot: 1.5 }); }
  else if (f.kind === "tornado") enemies.push({ kind: "tornado", x, y: spawnY(), r: 19, hp, max: hp, vy: speed * 0.85, vx: (Math.random() < 0.5 ? -1 : 1) * 105 * tune.speed, t: 0 });
  else if (f.kind === "hail") { const hh = Math.ceil(hp * 2.5); enemies.push({ kind: "hail", x, y: spawnY() - 4, r: 27, hp: hh, max: hh, vy: speed * 0.6, t: rnd(0, 6) }); }
  else if (f.kind === "gift") enemies.push({ kind: "gift", x, y: spawnY(), r: 20, hp: Math.max(1, Math.ceil(hp * 0.5)), max: Math.max(1, Math.ceil(hp * 0.5)), vy: 62, t: rnd(0, 6) });
  else if (f.kind === "meteor") { warns.push({ x: Math.min(FW - 24, Math.max(24, player.x)), t: 1.2 }); sfx.warn(); }   // 경고 먼저, 조금 뒤에 떨어진다
  else if (f.kind === "zig") enemies.push({ kind: "zig", x, y: spawnY(), r: 20, hp, max: hp, vy: speed * 1.2, t: 0, bx: x });
  else if (f.kind === "dryer") { const dh = Math.ceil(hp * 1.4); enemies.push({ kind: "dryer", x, y: spawnY(), r: 22, hp: dh, max: dh, vy: speed * 0.9, t: 0, stopY: FH * rnd(0.22, 0.34), ph: 0, hold: 0 }); }
  else if (f.kind === "cat") { const ch = Math.ceil(hp * 1.6), dir = f.x < 0.5 ? 1 : -1, cy = FH * rnd(0.2, 0.32); enemies.push({ kind: "cat", x: dir > 0 ? -40 : FW + 40, y: cy, by: cy, r: 24, hp: ch, max: ch, vy: 0, vx: dir * 95 * tune.speed, t: 0 }); }
  else if (f.kind === "bolt") enemies.push({ kind: "bolt", x, y: spawnY(), r: 16, hp: Math.ceil(hp * 0.6), max: Math.ceil(hp * 0.6), vy: 150, t: 0 });
  else enemies.push({ kind: "cloud", x, y: spawnY(), r: 24, hp, max: hp, vy: speed, t: rnd(0, 6) });
}
function burst(x, y, color, n = 8) {
  for (let i = 0; i < n && sparks.length < 90; i++) sparks.push({ x, y, vx: rnd(-120, 120), vy: rnd(-140, 80), life: rnd(0.25, 0.55), color });
}

/* ---------- 다람쥐 두목(act "squirrel" — 판 설정 bosses 로만 나온다) ---------- */
// 도토리 부채: 쏠 때마다 0.55초 몸을 흔들며 도토리를 들어 올린 뒤(예고) 3개(두 바퀴째부터 5개)를 비행기 쪽으로 부채꼴로 던진다. 천천히, 빙글빙글.
// 세 번째마다 큰 도토리: 곧장 떨어지다 화면 가운데쯤에서 멈춰 0.75초 번쩍이며 갈라질 세 방향을 점선으로 보여 주고, 작은 도토리 셋으로 갈라진다.
// 간격은 다른 대장과 같은 식(파도·조종사 빠르기)에 every 를 곱한다. 빠르기는 비(118)·거품(92) 사이.
const SQ = { wind: 0.55, every: 1.8, fanV: 100, spread: 0.3, aimMax: 0.6, bigV: 85, bigWarn: 0.75, splitV: 105, splitA: 0.55 };
const sqLater = () => wave > 6 * ((BOSS_LIST && BOSS_LIST.length) || 3);
function squirrelThrow(e) {
  const art = bossInfo(e.who).shot || "acorn", x0 = e.x, y0 = e.y + 40;
  e.throwN = (e.throwN || 0) + 1;
  FX.ring(x0, y0, 70, "#ffd36b", 0.35, 6); S.play("pop");
  if (e.throwN % 3 === 0) { if (rain.length < 30) rain.push({ x: x0, y: y0, vx: 0, vy: SQ.bigV * tune.speed, art, big: true, rot: 0, spin: 3, burstY: Math.max(y0 + 90, FH * 0.42) }); return; }
  const n = sqLater() ? 5 : 3, sp = n === 5 ? SQ.spread * 0.8 : SQ.spread, v = SQ.fanV * tune.speed;
  const a = Math.PI / 2 + clamp(Math.atan2(player.y - y0, player.x - x0) - Math.PI / 2, -SQ.aimMax, SQ.aimMax);   // 비행기 쪽, 너무 옆으로는 안 던진다
  for (let i = 0; i < n && rain.length < 30; i++) { const ai = a + (i - (n - 1) / 2) * sp; rain.push({ x: x0, y: y0, vx: Math.cos(ai) * v, vy: Math.sin(ai) * v, art, rot: rnd(0, 6), spin: (Math.random() < 0.5 ? -1 : 1) * rnd(5, 8) }); }
}
function acornSplit(r) {
  r.dead = true; S.play("bigPop"); FX.ring(r.x, r.y, 90, "#ffb24a", 0.4, 7); FX.sparkleBurst(r.x, r.y, 10, ["#ffd36b", "#c98a4a", "#ffffff"]);
  for (const k of [-1, 0, 1]) if (rain.length < 30) { const a = Math.PI / 2 + k * SQ.splitA, v = SQ.splitV * tune.speed; rain.push({ x: r.x, y: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, art: r.art, rot: rnd(0, 6), spin: k * 7 || 6 }); }
}
// 이기면 훔쳐 간 간식이 쏟아진다(그림만, 줍는 것 아님) + 진짜 별 2개 더(대장 별까지 3개. 별 하나 = 문제 하나 규칙 그대로).
// 간식은 대장 폭발이 한창일 때를 피해 조금 늦게(세계 시간 0.45~1초, 느린 화면이라 실제로는 1.5초쯤 뒤부터) 대장 가운데서 나와
// 낮게 튀어 오르고(화면 위로 나가지 않게), 양옆 벽에 튕기며 화면 가운데 아래까지 떨어져 한 번 통 튄 뒤 사라진다.
function squirrelSpill(who, x, y) {
  const arts = bossInfo(who).spill || ["gift"], y0 = Math.max(y, hudBottom + 90);
  for (let i = 0; i < 8; i++) spill.push({ x: x + rnd(-24, 24), y: y0 + rnd(-8, 12), vx: rnd(-150, 150), vy: rnd(-230, -90), rot: rnd(0, 6), spin: rnd(-5, 5), w: rnd(28, 38), t: 0, life: rnd(1.4, 1.8), delay: 0.45 + i * 0.05, art: arts[i % arts.length], fx: i === 0 });
  for (const k of [-1, 1]) drops.push({ x: clamp(x + k * 50, 30, FW - 30), y: y + 10, vy: 70, t: 0 });
}
function updSpill(dt) {
  for (const s of spill) {
    if (s.delay > 0) { if ((s.delay -= dt) > 0) continue; if (s.fx) { FX.sparkleBurst(s.x, s.y, 24); FX.ring(s.x, s.y, 200, "#ffd95a", 0.6, 10); FX.callout(L("간식을 되찾았어요!"), 5, "#ffe45c", 1.8); S.play("pop"); } }
    s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 480 * dt; s.rot += s.spin * dt;
    if (s.x < 18 || s.x > FW - 18) { s.x = clamp(s.x, 18, FW - 18); s.vx = -s.vx * 0.8; }
    if (!s.hop && s.vy > 0 && s.y > FH * 0.58) { s.hop = true; s.vy = -s.vy * 0.42; s.spin = -s.spin; }    // 한 번 통 튄다
  }
  spill = spill.filter(s => s.t < s.life && s.y < FH + 40);
}
function drawAcorn(r) {
  const w = r.big ? 40 : 24, warn = r.warn > 0, blink = warn && Math.floor(r.warn * 10) % 2 === 1;
  if (warn) {                                           // 갈라질 세 방향(점선) + 오므라드는 고리
    const k = 1 - r.warn / SQ.bigWarn;
    ctx.save(); ctx.strokeStyle = "rgba(255,90,90,.8)"; ctx.lineWidth = 3; ctx.lineCap = "round"; ctx.setLineDash([6, 7]); ctx.beginPath();
    for (const s of [-1, 0, 1]) { const a = Math.PI / 2 + s * SQ.splitA; ctx.moveTo(r.x + Math.cos(a) * 28, r.y + Math.sin(a) * 28); ctx.lineTo(r.x + Math.cos(a) * 96, r.y + Math.sin(a) * 96); }
    ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = "rgba(255,244,190," + (0.95 - k * 0.5).toFixed(2) + ")"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(r.x, r.y, 52 - k * 26, 0, 7); ctx.stroke(); ctx.restore();
  }
  ctx.save(); ctx.translate(r.x, r.y); ctx.rotate(warn ? Math.sin(r.warn * 40) * 0.35 : r.rot || 0);
  if (warn) { const s = 1 + (1 - r.warn / SQ.bigWarn) * 0.25; ctx.scale(s, s); }
  if (!sprite(r.art, 0, 0, w, blink)) { ctx.fillStyle = blink ? "#ffffff" : "#b8783a"; ctx.beginPath(); ctx.ellipse(0, 0, w * 0.4, w * 0.5, 0, 0, 7); ctx.fill(); }
  ctx.restore();
}

/* ---------- 문제 ---------- */
// 문제 화면은 GameQuiz.ask 가 띄운다(위쪽 패널, 0.7초 잠금, 새로 누른 터치만, 숫자키 1~3, 틀리면 그 보기만 꺼짐).
let quiz = null, quizCool = 0, gateWait = 0;   // gateWait: 12-06 5th review "한 판에 문제 1개" - 별을 못 먹어도 약 20초마다 정답 문   // quizCool: 문제를 막 끝낸 뒤 잠깐(선물 별 2개를 연달아 먹어도 문제가 두 번 뜨지 않게)
function openQuiz() {
  if (EDITION.quizGates && GameQuiz && GameQuiz.forKid) return openGate();
  say2("quiz", 1);
  mode = "quiz"; grab = null; S.gate(true);
  const nextFork = forkAt(level + 1);
  const title = level >= MAX_WEAPON ? (over >= 10 ? L("맞히면 별 보너스!") : L("맞히면 파워 업! 공격 +15%"))
    : nextFork === "main" ? L("맞히면 새 무기를 골라요! ") + MAIN_IDS.map(id => MAINS[id].name).join(" · ")
    : nextFork === "side" ? L("맞히면 곁무기를 골라요! ") + SIDE_IDS.map(id => SIDES[id].name).join(" · ")
    : L("맞히면 무기가 세져요 → ") + weapon(level + 1, path).name;
  if (!GameQuiz) { quiz = { firstTry: true }; const r = solve(true, null); resume(r.msg, r.leveled, r.fork); return; }   // 수학 모듈을 못 읽었으면 문제 없이 강화
  quiz = { firstTry: true };
  let outcome = null;
  GameQuiz.ask({
    kid: PILOTS[pilot].kid, title, voice: false,
    pace: warmPace(),               // 11-30 몸풀기: 판마다 처음 두 문제는 집 단계 또는 한 단계 아래의 짧은 문제(초반에 긴 문장제가 나오던 것)
    // 외침은 스카이 샷이 직접 낸다(무기 강화·보호막 때). 겹치지 않게 GameQuiz 외침은 끈다
    theme: { top: 62, bg: "rgb(12,18,58)", accent: "#ffd95a" },
    onWrong: () => sfx.no(),
    onCorrect: r => { outcome = solve(r.firstTry, r.growth); return outcome.msg; },
    onDone: () => { if (mode !== "quiz" || !outcome) return; resume(outcome.msg, outcome.leveled, outcome.fork); },
  });
}
/* ---------- 정답 문(게이트, 11-30 공개판 quizGates — 제미나이 검수 ①) ----------
   별을 먹어도 게임이 멈추지 않는다. 위에 문제가 뜨고, 답이 적힌 문 셋이 천천히 내려온다. 비행기로 정답 문을 지나가면 무기가 세진다.
   - 쏘는 탄은 문을 지나간다(자동 사격으로 아무 문이나 깨지지 않게). 문을 고르는 건 비행기 몸으로만.
   - 틀린 문: 그 문만 터지고 나머지는 계속 내려온다(첫 답 틀림으로 기록). 루키는 정답 문이 반짝여 힌트.
   - 셋 다 놓치면 위에서 다시(조금 더 천천히). 문이 떠 있는 동안 새 적은 안 나오고 다치지 않는다. */
let gate = null;
// 12-06 7th review: 8살 폰 13−9 vs 패드 54+38 — 몸풀기 묶음에서 무작위로 뽑혀 생긴 차이. 7살 이상(Ace·Turbo)은 몸풀기 없이 집 단계부터(TD와 같게)
function warmPace() { const older = EDITION.tiers ? tier >= 1 : age >= 7; return solved < 2 && !older ? "quick" : undefined; }
// 12-12: Rookie tier, or (no tiers) a quiz profile aged 6 or under (family: taeo 5). Gets the gentlest gate pressure.
function littleKid() {
  if (EDITION.tiers) return tier === 0;
  const GQ = window.GameQuiz, k = GQ && GQ.kidById && PILOTS[pilot] ? GQ.kidById(PILOTS[pilot].kid) : null;
  return k && k.age > 0 ? k.age <= 6 : age <= 6;
}
// 12-12: enemies inside the question block are drawn at 22% while a gate is up -> they also can't touch the pup.
function gateHidden(e) { return !!gate && e.kind !== "boss" && e.y < gate.qy; }
// 12-12: shield pops, or a short daze + knockback (never a heart). from: x of what was touched.
function gateBump(from, wrongBubble) {
  const c = gateHazard({ shield, little: littleKid(), wrongBubble });
  if (c === "shield") { shield--; player.inv = Math.max(player.inv, 1.0); S.play("shieldBreak"); if (!wrongBubble) FX.callout(L("보호막이 막아 줬어요"), 6, "#9ff0ff", 1.4, true); hud(); return c; }
  if (c !== "stun") return c;
  player.stun = GATE_TRICKLE.stun; player.inv = Math.max(player.inv, 1.0);
  player.kbx = (player.x < from ? -1 : 1) * 170; player.kby = 230;     // shoved down and away, finger control comes back after the daze
  shake = Math.max(shake || 0, 0.25); FX.shake(0.2); S.play("bossHit");
  if (!wrongBubble) FX.callout(EN ? "Bonk! Dizzy pup!" : "쿵! 어지러워요!", 5, "#ffb3b3", 1.0, true);
  return c;
}
// 12-12: thin trickle of weak clouds while a gate is up (was: zero spawns = a safe pause in disguise).
function gateTrickle(dt) {
  if (enemies.some(e => e.kind === "boss")) return;
  const little = littleKid();
  if ((trickleT -= dt) > 0) return;
  if (enemies.filter(e => e.trickle && !e.dead).length >= (little ? GATE_TRICKLE.maxLittle : GATE_TRICKLE.max)) { trickleT = 0.5; return; }
  trickleT = little ? GATE_TRICKLE.littleEvery : GATE_TRICKLE.every;
  spawn({ kind: "cloud", x: rnd(0.06, 0.94) });
  const e = enemies[enemies.length - 1], hp = Math.max(1, Math.round(enemyHp(wave) * tune.hp * GATE_TRICKLE.hpK));
  e.trickle = true; e.hp = e.max = hp; e.vy *= GATE_TRICKLE.speedK;
}
var trickleT = 0;   // var: reset() may run before this line
function openGate(pace, ult) {
  if (FX.clearBanner) FX.clearBanner();
  const q = quizInst(), p = q.next({ pace: pace || warmPace() });
  const text = (EN && window.QuizEN && (() => { try { return window.QuizEN.text(p); } catch (_) { return null; } })()) || String(p.text).replace(/□/g, "?");
  const nextFork = forkAt(level + 1);
  const title = ult ? L("어려운 문제! 맞히면 필살기!") : level >= MAX_WEAPON ? L("맞히면 별 보너스!") : nextFork ? (nextFork === "main" ? L("맞히면 새 무기를 골라요! ").trim() : L("맞히면 곁무기를 골라요! ").trim()) : L("맞히면 무기가 세져요 → ") + weapon(level + 1, path).name;
  const lines = wrapGate(text, FW < 400 ? 24 : 34);
  // 12-04 채점 "5살은 글을 못 읽음" → 6살 이하(루키)는 문제 밑에 점 그림도 ("1 and 1 make ?" → ●  +  ●  =  ?)
  const GQ = window.GameQuiz, kid = GQ && GQ.kidById ? GQ.kidById(PILOTS[pilot].kid) : null;
  const pic = GQ && GQ.picTokens && kid ? GQ.picTokens(text, kid.age) : null;
  gate = { p, q, text, lines, title, pic, t: 0, first: true, rows: 0, row: [], speed: (EDITION.tiers ? TIERS[tier].gate : 58), hint: littleKid(), ult: !!ult, at: performance.now() };   // 12-12: hint for little kids in every edition (was Rookie only)
  clearShots(); say2("quiz", 1); S.play("star"); gateWait = 0; trickleT = GATE_TRICKLE.first;
  spawnGateRow();
}
function spawnGateRow() {
  const g = gate, lanes = [0.2, 0.5, 0.8].map(f => f * FW), y0 = hudY() + 152 + g.lines.length * 30 + (g.pic ? PIC_H : 0);   // 문제 칸 아래에서 시작
  if (!g.qy) g.qy = y0 + 40;   // 12-12: bottom of the question block incl. the first bubble row (dim + no-touch zone)
  g.rows++; if (g.rows > 1) g.speed *= 0.82;
  g.row = g.p.choices.map((v, i) => ({ x: lanes[i], y: y0, v, ok: Number(v) === Number(g.p.answer), dead: false, pop: 0 }));
}
function updGate(dt) {
  const g = gate; g.t += dt;
  if (g.reveal > 0) { if ((g.reveal -= dt) <= 0) { gate = null; rescueAnswered(false); } return; }   // 12-25 작전: 틀리면 정답 방울이 잠깐 빛나고 끝(첫 선택만 인정)
  const go = g.t > 0.9;    // 문제를 먼저 0.9초 보여 주고 내려오기 시작
  let alive = 0;
  for (const d of g.row) {
    if (d.dead) { d.pop += dt; continue; }
    if (go) d.y += g.speed * dt * (d.y < player.y - 240 ? 2.2 : 1);   // 12-06 7th review "문제판이 30m→106m 동안 떠 있음": 멀 때는 빨리 내려오고 비행기 근처에서만 천천히
    alive++;
    if (Math.abs(player.x - d.x) < 50 && Math.abs(player.y - d.y) < 46) {
      if (d.ok) return passGate(d);
      d.dead = true; g.first = false; sfx.no(); FX.hit(d.x, d.y, "#ff6b6b", 3); const cost = gateBump(d.x, true); const hadCombo = FX.comboNow && FX.comboNow() >= 2; if (FX.breakCombo) FX.breakCombo(); shake = Math.max(shake || 0, 0.25);
      FX.callout(cost === "shield" ? (EN ? "Oops! Shield popped · pick another bubble!" : "앗! 보호막이 터졌어요 · 다른 방울로!") : hadCombo ? (EN ? "Oops! Combo lost · pick another bubble!" : "앗! 콤보가 끊겼어요 · 다른 방울로!") : (EN ? "Oops! Pick another bubble!" : "앗! 다른 방울로!"), 5, "#ffb3b3", 1.4, true);   // 12-12: a wrong bubble costs the shield, else a short daze
      if (g.resc) { g.q.record(g.p, false, { ms: performance.now() - g.at }); g.hint = true; g.reveal = resc.m.little ? 1.2 : 0.8; FX.callout(K("정답은 반짝이는 방울!", "The glowing one was right!"), 6, "#7dffb0", 0.9, true); return; }
    }
  }
  if (!alive || g.row.every(d => d.dead || d.y > FH + 50)) {
    if (g.resc) { if (g.rows >= 2) { gate = null; rescueAnswered(false); } else spawnGateRow(); return; }   // 하나도 안 골랐으면 한 번 더 내려온다
    if (g.rows >= 2) { gate = null; quizCool = 3; FX.callout(g.ult ? (EN ? "Super star comes back!" : "필살기 별이 다시 와요!") : EN ? "Next star, next try!" : "다음 별에서 또!", 5, "#cfd8ff", 1.4); return; }   // 12-12: a missed super question keeps the full gauge, the star returns   // 두 번 다 지나치면 그만(적이 안 나오는 채로 멈춰 있지 않게)
    g.first = false; spawnGateRow();
  }
}
function passGate(d) {
  const g = gate; gate = null;
  if (FX.clearCallout) FX.clearCallout();   // 12-06 5th review: "Oops!"와 "Shield +1"이 한 화면에 같이 뜨던 것
  const growth = g.q.record(g.p, g.first, { ms: performance.now() - g.at });
  FX.sparkleBurst(d.x, d.y, 26); FX.hit(d.x, d.y, "#7dffb0", 4);
  player.stun = 0;
  if (g.ult) return ultReward(g.first);   // 12-12: super question answered through the same bubbles
  if (g.resc) rescueAnswered(true);
  quiz = { firstTry: g.first };
  const r = solve(g.first, growth);
  if (g.resc && r.fork && resc.king) { path = Object.assign({}, path, { [r.fork.kind]: r.fork.kind === "main" ? "laser" : "bomb" }); r.msg = r.fork.levelMsg(); r.fork = null; }   // 12-25 대왕 앞에서는 무기 고르기 창이 끼어들지 않게 저절로 단다
  if (palNow >= 0) palSpin = 0.5;
  mode = "quiz";                      // 갈림길(무기 고르기)이 있으면 resume 이 판을 연다
  resume(r.msg, r.leveled, r.fork);
}
// 긴 문장제는 여러 줄로(한 줄 n 글자 안팎)
const PIC_H = 46;
function drawPic(toks, cx, cy, maxW) {   // 점 그림 한 줄: 수 = 점 묶음(5개씩 두 줄), ? = 점선 네모
  const parts = toks.map(t => /^\d+$/.test(t) ? { n: +t } : t === "?" ? { q: 1 } : { o: t });
  let d = 13, gap = 3;
  const wOf = p => p.n != null ? Math.min(p.n, 5) * (d + gap) + 6 : p.q ? 36 : 22;
  let tw = parts.reduce((a, p) => a + wOf(p) + 6, -6);
  if (tw > maxW) { const k = maxW / tw; d *= k; gap *= k; tw = parts.reduce((a, p) => a + wOf(p) + 6, -6); }
  let x = cx - tw / 2;
  for (const p of parts) {
    const w = wOf(p);
    if (p.n != null) {
      const rows = p.n > 5 ? 2 : 1;
      for (let i = 0; i < p.n; i++) {
        const r = Math.floor(i / 5), c = i % 5, px = x + 3 + c * (d + gap) + d / 2, py = cy + (rows === 2 ? (r ? 1 : -1) * (d + gap) / 2 : 0);
        ctx.fillStyle = "#ffc531"; ctx.beginPath(); ctx.arc(px, py, d / 2, 0, 7); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,.6)"; ctx.beginPath(); ctx.arc(px - d * 0.15, py - d * 0.15, d * 0.18, 0, 7); ctx.fill();
      }
    } else if (p.q) {
      ctx.setLineDash([5, 4]); ctx.strokeStyle = "#ffd95a"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, cy - 16, w, 32, 8) : ctx.rect(x, cy - 16, w, 32); ctx.stroke(); ctx.setLineDash([]);
      FX.label("?", x + w / 2, cy + 1, 22, "#ffd95a");
    } else FX.label(p.o, x + w / 2, cy + 1, 24, "#ffffff");
    x += w + 6;
  }
}
function wrapGate(t, n) { if (t.length <= n) return [t]; const out = []; let cur = ""; for (const w of t.split(" ")) { if ((cur + " " + w).trim().length > n && cur) { out.push(cur); cur = w; } else cur = (cur + " " + w).trim(); } if (cur) out.push(cur); return out.slice(0, 4); }
function drawGate() {
  const g = gate, n = g.lines.length, big = n === 1 && g.text.length <= 18, fs = big ? 28 : 22, ty = hudY() + 74;   // 필살기 게이지(HUD+36px) 아래
  const ph = 30 + n * (fs + 6) + (g.pic ? PIC_H : 0), pw = Math.min(FW - 20, 360);
  /* 12-08 대표님 "문제·대화가 게임 화면을 최소한으로 가리게, 바탕 검은색 없애기": 남색 판 없이 테두리 글자만 */
  if (!g.pic) FX.askLine(g.title, FW / 2, ty - 12, FX.fitLines([g.title], 16, FW - 8), "#ffd95a");   // 12-06 5th review: 5살(점 그림 문제)은 "Get it right to power up" 글자 없이
  // 12-09 대표님 "문제도 너무 피피티 같아": 한 줄 식은 숫자·기호가 하나씩 통통 떨어져 들어오고 계속 살랑, ? 는 두근두근. 긴 문장은 줄마다 튀어 들어옴
  const askFs = big ? fs : FX.fitLines(g.lines, fs, FW - 8);   // 12-25 문장 문제 19 → 22px(휴대폰에서 넘치면 그만큼만 줄인다)
  g.lines.forEach((ln, i) => {
    const y = ty + 18 + i * (fs + 6) + (big ? 14 : 0), toks = /^[\d\s+\-−×÷=?.,()]+$/.test(ln) ? ln.split(/\s+/).filter(Boolean) : null;
    if (!toks) { const k = clamp((g.t - i * 0.05) / 0.22, 0, 1), sc = 0.85 + 0.15 * k + (k < 1 ? Math.sin(k * Math.PI) * 0.12 : 0); /* 12-25 방울과 같은 순간에 글도 보이게(흐려진 채 늦게 뜨던 것) */ ctx.save(); ctx.translate(FW / 2, y); ctx.scale(sc, sc); FX.askLine(ln, 0, 0, askFs, "#ffffff"); ctx.restore(); ctx.globalAlpha = 1; return; }
    let fz = big ? 48 : 27; const tw0 = toks.reduce((a, t) => a + t.length * fz * 0.6 + 10, 0); if (tw0 > FW - 40) fz *= (FW - 40) / tw0;   // 12-11 review: long formulas (4-digit) must stay inside the field with the 1.18x pop
    const wOf = t => t.length * fz * 0.6 + 10, tw = toks.reduce((a, t) => a + wOf(t), 0);
    let x = FW / 2 - tw / 2;
    toks.forEach((t, j) => {
      // 12-10 대표님 "퍼프에서 문제가 더 잘 보이게"(부모 채점 뮤즈 '배움 3점, 그냥 슈팅으로 보임'): 위에서 떨어지던 숫자가 제목과 겹치고 흩어져 보였다
      // → 제자리에서 퐁 커지며 0.4초 안에 식 전체가 다 보이게, 글자도 더 크게. 살랑·두근은 그대로
      const w = wOf(t), k = clamp((g.t - j * 0.04) / 0.2, 0, 1); x += w;   // 첫 장면부터 식 전체가 보임(0.8배에서 퐁)
      const pop = k < 1 ? 0.8 + 0.2 * k + Math.sin(k * Math.PI) * 0.18 : 1, idle = Math.sin(clock * 3 + j * 1.3) * 2;
      const q = t === "?", op = /^[+\-−×÷=]$/.test(t), sc = (q ? 1 + Math.sin(clock * 7) * 0.12 : 1) * pop;
      ctx.save(); ctx.translate(x - w / 2, y + idle); ctx.rotate(Math.sin(clock * 2 + j) * 0.04); ctx.scale(sc, sc);
      FX.label(t, 0, 0, op ? Math.round(fz * 0.85) : fz, q ? "#ffd95a" : op ? "#ff9ec4" : "#ffffff"); ctx.restore();
    });
  });
  if (g.pic) drawPic(g.pic, FW / 2, ty + 18 + n * (fs + 6) + PIC_H / 2 - 4, pw - 24);
  for (const d of g.row) {
    const near = !d.dead && Math.abs(player.x - d.x) < 90 && Math.abs(player.y - d.y) < 80;   // 12-06 7th review: 답 방울 "2"가 강아지 얼굴을 덮던 것 → 비행기 근처를 지날 땐 흐리게
    const a = d.dead ? Math.max(0, 1 - d.pop * 3) : near ? 0.8 : 1;   /* 12-07 10th review "answer 4 fades behind the pup, can't see the hit": 0.45 -> 0.8 */ if (a <= 0) continue;
    const glow = g.hint && !g.first && d.ok ? 0.5 + 0.5 * Math.sin(clock * 8) : 0;
    ctx.globalAlpha = a;
    const r = 34 * (d.dead ? 1 + d.pop * 1.5 : 1);
    if (glow) ctx.drawImage(FX.glow("#7dffb0"), d.x - r * 2, d.y - r * 2, r * 4, r * 4);
    // 12-09 "피피티 같아": 납작한 원 대신 반짝이는 구슬 방울 — 말랑말랑 흔들리고, 둘레에 작은 별이 돈다, 숫자는 크게
    const ix = g.row.indexOf(d), wob = d.dead ? 0 : Math.sin(clock * 4 + ix * 2.1), bx = d.x, by = d.y + wob * 3, rx = r * (1 + wob * 0.04), ry = r * (1 - wob * 0.04);
    const gr = ctx.createRadialGradient(bx - r * 0.35, by - r * 0.4, r * 0.1, bx, by, r);
    if (d.dead) { gr.addColorStop(0, "#ff9aa2"); gr.addColorStop(1, "#b0303c"); } else if (g.ult) { gr.addColorStop(0, "#d9b8ff"); gr.addColorStop(0.55, "#8a3fd6"); gr.addColorStop(1, "#47157a"); } /* 12-12: super question bubbles are purple (like the old super panel) */ else { gr.addColorStop(0, "#8fd0ff"); gr.addColorStop(0.55, "#3a6fe0"); gr.addColorStop(1, "#1d2f8c"); }
    ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(bx, by, rx, ry, 0, 0, 7); ctx.fill();
    ctx.lineWidth = 3.5; ctx.strokeStyle = d.dead ? "#ffb3b3" : glow ? "#7dffb0" : "#ffd95a"; ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,.75)"; ctx.beginPath(); ctx.ellipse(bx - r * 0.38, by - r * 0.45, r * 0.32, r * 0.16, -0.6, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.beginPath(); ctx.arc(bx + r * 0.42, by + r * 0.4, r * 0.09, 0, 7); ctx.fill();
    if (!d.dead) for (let k = 0; k < 4; k++) { const an = clock * 1.8 + k * 1.571 + ix, sr = r + 9, sx = bx + Math.cos(an) * sr, sy = by + Math.sin(an) * sr * 0.9; if (!sprite("ic_spark", sx, sy, 14)) FX.label("✦", sx, sy, 11, "#ffd95a"); }
    FX.label(String(d.v), bx, by + 1, String(d.v).length > 3 ? 22 : 32, "#ffffff");
    ctx.globalAlpha = 1;
  }
}
// 갈림길: 그림 + 짧은 이름 + 큰 버튼 셋. 고르면 onDone.
function drawIcon(x, id, s) {
  x.lineJoin = "round"; x.lineCap = "round";
  if (id === "laser") { x.drawImage(BEAM.pink, s / 2 - 16, 4, 32, s - 18); x.fillStyle = "#fff"; x.beginPath(); x.arc(s / 2, s - 14, 8, 0, 7); x.fill(); }
  else if (id === "missile") {
    for (const [cx, a] of [[s * 0.32, -0.25], [s * 0.68, 0.25]]) {
      x.fillStyle = "rgba(233,238,252,.7)"; for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(cx - Math.sin(a) * (16 + i * 9), s * 0.55 + Math.cos(a) * (16 + i * 9), 4 + i * 2, 0, 7); x.fill(); }
      x.save(); x.translate(cx, s * 0.42); x.rotate(a); x.drawImage(missileTex, -10, -23, 20, 46); x.restore();
    }
  } else if (id === "bolt") {
    const pts = [[s * 0.5, s - 8], [s * 0.38, s * 0.7], [s * 0.6, s * 0.55], [s * 0.3, s * 0.32], [s * 0.55, s * 0.24], [s * 0.78, s * 0.12]];
    x.strokeStyle = "rgba(120,220,255,.6)"; x.lineWidth = 9; x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.stroke();
    x.strokeStyle = "#fff"; x.lineWidth = 3; x.stroke();
    x.fillStyle = "#b9a2ff"; for (const p of [pts[3], pts[5]]) { x.beginPath(); x.arc(p[0], p[1], 7, 0, 7); x.fill(); }
  }
}
function openFork(kind, onDone) {
  say2("fork", 2);
  mode = "quiz"; grab = null; S.gate(true); FX.clearCallout(); FX.clearBanner();   // 15차 카드 뒤로 "Combo" 글자(bo)가 비치던 것 → 12-23 콤보는 지우지 않고 숨기기만(render 의 setHideCombo): 무기를 고르는 동안 콤보를 잃지 않게
  const table = kind === "main" ? MAINS : SIDES, ids = Object.keys(table);
  $("forkKicker").textContent = kind === "main" ? L("새 무기를 골라요!") : L("곁무기를 하나 더 달아요!");
  $("forkTitle").textContent = kind === "main" ? L("어떤 무기가 좋아요?") : L("무엇을 더 달까요?");
  const box = $("forks"); box.innerHTML = "";
  const buttons = ids.map(id => {
    const b = document.createElement("button"); b.type = "button"; b.className = "fork";
    const c = document.createElement("img"); c.alt = ""; c.draggable = false;   // 12-25 무기 여섯 모두 스티커 그림. 큰 무기 그림을 못 받으면 예전 도형으로
    if (kind === "main") c.onerror = () => { const v = document.createElement("canvas"); v.width = v.height = 84; drawIcon(v.getContext("2d"), id, 84); c.replaceWith(v); };
    c.src = "art/ic_" + id + ".webp?v=1";
    const name = document.createElement("b"); name.textContent = table[id].name;
    const tip = document.createElement("span"); tip.textContent = table[id].say;
    b.append(c, name, tip); box.appendChild(b); return b;
  });
  box.classList.remove("picked"); $("fork").classList.remove("bye"); $("fork").hidden = false;
  armChoices($("fork"), buttons, (b, i) => {
    path = Object.assign({}, path, { [kind]: ids[i] }); disarm();
    buttons.forEach(x => { x.disabled = true; }); b.classList.add("ok"); box.classList.add("picked"); S.play("fork"); S.shout("fork", true);
    setTimeout(() => $("fork").classList.add("bye"), 200);   // 고른 칸이 커진 뒤 창이 흐려진다(닫히는 때는 예전 그대로 0.38초)
    setTimeout(() => { $("fork").hidden = true; $("fork").classList.remove("bye"); onDone(); }, 380);
  });
}
// 문제·갈림길이 끝나고 다시 날기 시작한다.
function resume(msg, leveled, fork) {
  if (fork && mode === "quiz") { openFork(fork.kind, () => resume(fork.levelMsg(), true)); return; }
  quizCool = 4;
  player.inv = Math.max(player.inv, 1.2);
  // 무기 강화 순간: 잠깐 멈춤 + 비행기 번쩍 + 퍼지는 고리(가까운 적 탄을 지운다) + 새 무기 이름 띠
  if (leveled) { FX.levelUp(player.x, player.y, msg, weaponColor()); S.play("levelBlast", level); clearShots(player.x, player.y, 150); say2("levelup", 2, 0.4); }
  else say(msg, false);
  hud(); if (mode === "quiz") mode = "play"; if (mode === "play") S.gate(false); last = performance.now();
  if (leveled) levelUpAt = playT;
}
// 적 탄(빗방울·눈송이)을 반짝이로 바꿔 지운다. r 없으면 전부.
function clearShots(x, y, r) {
  for (const d of rain) { if (d.dead || (r && (d.x - x) ** 2 + (d.y - y) ** 2 > r * r)) continue; d.dead = true; FX.sparkleBurst(d.x, d.y, 3); }
}

/* ---------- 필살기: 게이지 → 금빛 필살기 별 → 어려운 문제 → 필살기 ----------
   보통 별 문제(무기 강화)는 예전 그대로이고 필살기를 주지 않는다. 필살기는 이 길 하나뿐이다:
   (1) 싸우는 동안 게이지가 찬다(시간 + 적을 터뜨릴 때 + 콤보 덤 + 대장 등장 덤).
   (2) 가득 차면 크고 느린 금빛 '필살기' 별이 나온다(사라지지 않고, 아래로 빠지면 위에서 다시 내려온다).
   (3) 잡으면 GameQuiz.ask({ pace: "challenge" }) — 공통 모듈이 아이별로 한 단계 위 문제를 낸다(잘하고 있을 때).
   (4) 한 번에 맞히면 큰 필살기(2.2초), 고쳐서 맞히면 작은 필살기(1초, 주변만). 어떤 경우에도 맞히면 눈에 보이는 보상이 있다.
   수학 모듈(GameQuiz)이 없으면 게이지도 별도 없다(예전과 같은 게임). 숫자는 모두 여기 한 곳에서 바꾼다. */
const ULT_RULES = {
  // 큰 필살기(한 번에 맞혔을 때)
  popEnemies: true,       // 화면의 보통 적(선물 풍선·대장 제외)을 모두 터뜨린다
  clearShots: true,       // 적 탄을 모두 지운다
  bossDamagePct: 30,      // 12-07 10th review "after the ult the boss bar barely moves": 10 -> 30. 대장 최대 체력의 몇 % 를 한 번에
  invuln: true,           // 2.2초(+여유) 동안 비행기가 다치지 않는다
  // 작은 필살기(고쳐서 맞혔을 때)
  miniRadius: 130,        // 비행기 둘레 이 거리 안의 보통 적만 터뜨린다(대장 피해 없음, 적 탄은 모두 지움)
  miniInvuln: 1.2,        // 초
  // 게이지(100 이 차면 필살기 별)
  gaugeMax: 100,
  gaugePerSec: 0.55,      // 날기만 해도 1초에
  gaugePerKill: 1.3,      // 적 하나 터뜨릴 때
  gaugeComboBonus: 0.6,   // 콤보 10 이상일 때 하나마다 덤
  gaugeBossIntro: 40,     // 대장이 나올 때 덤(대장전에 필살기를 쓸 수 있게)
  // 필살기 별
  pickupSpeed: 26,        // 아래로 내려오는 빠르기(1초에 칸) — 보통 별(70)보다 훨씬 느리다
  pickupSway: 46,         // 좌우로 흔들리는 폭
  pickupMagnet: 1.7,      // 조종사 자석 거리의 몇 배에서 끌려온다
  pickupLife: 0,          // 0 = 사라지지 않음(아래로 빠지면 위에서 다시)
  holdAfterLevelUp: 1.4,  // 무기 강화 장면 뒤 이만큼은 별을 내보내지 않고 기다린다(겹치지 않게)
};
let playT = 0, gauge = 0, ultStar = null, ultQueued = false, ultAt = -1, ultMini = false, levelUpAt = -9, ultTries = 0, ultEarned = 0, gaugeShown = -1;
const ultOn = () => !!GameQuiz;
function addGauge(n) {
  if (demo || resc || !ultOn() || ultStar || FX.ultActive() || ultAt >= 0 || gauge >= ULT_RULES.gaugeMax) return;
  gauge = Math.min(ULT_RULES.gaugeMax, gauge + n);
}
function paintGauge() {
  const el = $("ultBar"); if (!el) return;
  if (!ultOn()) { el.hidden = true; return; }
  if (resc) { el.hidden = true; gaugeShown = -1; return; }
  const live = mode === "play" || mode === "quiz";
  const pct = gauge >= ULT_RULES.gaugeMax ? 100 : Math.floor(gauge / ULT_RULES.gaugeMax * 20) * 5;     // 5% 단위로만 다시 그린다(DOM 갱신을 줄인다)
  const away = !!gate || FX.ultActive(), bossOn = enemies.some(e => e.kind === "boss");
  const v = pct + (ultStar ? 1000 : 0) + (live ? 0 : 2000) + (away ? 4000 : 0) + (bossOn ? 8000 : 0);   // 12-05 3rd review "Super 칩이 필살기 띠 위로": 숨김·대장 상태가 바뀌어도 다시 그린다(전엔 게이지 값이 같으면 건너뜀)
  if (v === gaugeShown) return; gaugeShown = v;
  el.hidden = !live; el.classList.toggle("full", gauge >= ULT_RULES.gaugeMax);
  $("ultFill").style.width = Math.min(100, v % 1000) + "%";
  $("ultBar").classList.toggle("boss", bossOn);
  $("ultBar").classList.toggle("away", away);   // 12-04 2차 채점 "Super 칩이 문제 띠·필살기 띠를 덮음" → 그동안 숨김   // 12-04 채점 "Full! 칩이 대장 체력 막대를 덮음" → 대장전엔 막대 아래로
  $("ultText").textContent = ultStar ? L("별을 잡아요!") : gauge >= ULT_RULES.gaugeMax ? L("가득!") : L("필살기");
}
// 매 프레임(놀이 중): 게이지가 차면 별을 내보내고, 별을 움직이고, 잡으면 어려운 문제
function updUlt(dt, rdt) {
  if (demo) return;                    // 미리보기 비행에는 필살기 별이 없다
  playT += rdt;
  if (!ultOn()) return;
  addGauge(ULT_RULES.gaugePerSec * dt);
  if (gauge >= ULT_RULES.gaugeMax && !ultStar) {
    const busy = FX.ultActive() || (FX.bossIntroOn && FX.bossIntroOn()) || ultAt >= 0 || playT - levelUpAt < ULT_RULES.holdAfterLevelUp || drops.length > 0;
    ultQueued = busy;
    // 별은 왼쪽 가운데에서 나온다(오른쪽 위 칭찬 글자와 겹치지 않게)
    if (!busy && !gate) { ultStar = { x: FW / 2, bx: rnd(FW * 0.22, FW * 0.38), y: hudY() + 96, t: 0 }; S.play("ultStar"); say2("ultStar", 2); FX.callout(L("필살기 별!"), 3, "#ffd23a", 1.6); }
  }
  if (ultStar) {
    const u = ultStar; u.t += dt;
    let d = Math.hypot(player.x - u.x, player.y - u.y);
    const mag = tune.magnet * ULT_RULES.pickupMagnet;
    if (d < mag) u.held = true;                              // 가까이 오면 흔들림을 멈추고 비행기로 끌려온다
    if (u.held) { u.x += (player.x - u.x) * Math.min(1, dt * 5); u.y += (player.y - u.y) * Math.min(1, dt * 5); }
    else {
      u.y += ULT_RULES.pickupSpeed * dt; u.x = clamp(u.bx + Math.sin(u.t * 1.2) * ULT_RULES.pickupSway, 30, FW - 30);
      if (u.y > FH + 40) u.y = hudY() + 30;               // 놓쳐도 위에서 다시 내려온다(사라지지 않음)
    }
    d = Math.hypot(player.x - u.x, player.y - u.y);
    if (d < 34 && mode === "play" && !gate && !FX.ultActive() && ultAt < 0) openUltQuiz();
  }
  if (ultAt >= 0) { ultAt -= rdt; if (ultAt < 0) startUlt(ultMini); }
}
// HUD 아래 끝(놀이판 좌표). resize 때 잰다.
let hudBottom = 50;
const hudY = () => hudBottom;
// 적이 나오는 줄: HUD 알약 바로 뒤에서 나와 곧바로 HUD 아래로 보이게(예전 -30 → 폰에서 약 70~90칸 아래). 대장이 머무는 줄도 HUD 아래로.
const spawnY = () => Math.max(-30, hudBottom - 34);
// 드라이어 돌진 예고: 내려올 길을 빨간 띠로 깔고 흰 화살표가 아래로 흐른다(아이가 "여기로 온다"를 바로 안다)
function dashLane(x, y0, t) {
  ctx.save(); const g = ctx.createLinearGradient(0, y0, 0, FH); g.addColorStop(0, "rgba(255,40,80,.42)"); g.addColorStop(1, "rgba(255,40,80,0)");
  ctx.globalAlpha = 0.65 + 0.35 * Math.sin(t * 18); ctx.fillStyle = g; ctx.fillRect(x - 26, y0, 52, FH - y0);
  ctx.strokeStyle = "rgba(255,255,255,.95)"; ctx.lineWidth = 6; ctx.lineCap = "round"; ctx.lineJoin = "round";
  for (let i = 0; i < 4; i++) { const yy = y0 + 26 + i * 48 + (t * 110) % 48; ctx.beginPath(); ctx.moveTo(x - 15, yy - 9); ctx.lineTo(x, yy + 6); ctx.lineTo(x + 15, yy - 9); ctx.stroke(); }
  ctx.restore();
}
const bossHoverY = () => Math.max(138, Math.min(hudBottom + 140, yr.min - 110));   // 12-05 2nd review "대장 윗부분이 HUD에 가려짐": +92 → +140 (왕관이 Super 줄 아래로)     // 비행기가 올라갈 수 있는 곳과는 늘 떨어져 있게
function openUltQuiz() {
  // 12-12: with quizGates the super question uses the same fly-into-bubble gate (pace "challenge"); no modal pause
  if (EDITION.quizGates && GameQuiz && GameQuiz.forKid) { S.play("ultStarGet"); ultTries++; FX.clearCallout(); ultStar = null; openGate("challenge", true); return; }
  mode = "quiz"; grab = null; S.gate(true); S.play("ultStarGet"); ultTries++; FX.clearCallout();   // 14차: 창 옆에 "Super star!" 잘린 잔상
  let res = null;
  GameQuiz.ask({
    kid: PILOTS[pilot].kid, title: L("어려운 문제! 맞히면 필살기!"), pace: "challenge", voice: false, quiz: EDITION.quizGates ? quizInst() : undefined,   // 외침은 필살기가 시작될 때 직접 낸다
    theme: { top: 62, bg: "rgb(58,24,110)", accent: "#ffd23a", button: "#ffffff", buttonText: "#3a1870" },   // 14차: 연보라 버튼·보라 글씨 대비 약함 → 흰 버튼   // 11-30 탁한 갈색 → 밝은 보라(특별한 문제)
    onWrong: () => sfx.no(),
    onCorrect: r => {
      res = r; solved++; if (r.firstTry) firstTries++; stars++; runStars++; try { localStorage.setItem(STAR_KEY, String(stars)); } catch (_) {}
      S.play("levelup", 8);
      return r.firstTry ? L("정답! 필살기 발사!") : L("정답! 작은 필살기!");
    },
    onDone: () => {
      if (mode !== "quiz") return;
      armUlt(!(res && res.firstTry));
      mode = "play"; S.gate(false); last = performance.now(); hud();
    },
  });
}
// 12-12: reward for a super question answered via the gate (same rules as the old panel's onCorrect + onDone)
function ultReward(first) {
  solved++; if (first) firstTries++; stars++; runStars++; try { localStorage.setItem(STAR_KEY, String(stars)); } catch (_) {}
  S.play("levelup", 8);
  FX.callout(first ? L("정답! 필살기 발사!") : L("정답! 작은 필살기!"), 5, "#ffd23a", 1.4);
  armUlt(!first); quizCool = 3; hud();
}
// The one place a super move is scheduled (only after a correct super question): first try = big, corrected = mini.
function armUlt(mini) {
  ultStar = null; gauge = 0; gaugeShown = -1; ultEarned++;
  ultMini = mini; ultAt = 0.2;
  player.inv = Math.max(player.inv, 1.2);
}
// 큰 필살기: 조종사마다 다른 큰 공격(2.2초). 작은 필살기: 주변만 1초.
function startUlt(mini) {
  say2("ult", 2);
  const R = ULT_RULES, u = ultOf(pilot);
  const killOne = e => { if (!e.dead) { damage(e, e.hp + 1); S.play("ultHit", u); } };
  if (mini) {
    player.inv = Math.max(player.inv, R.miniInvuln);
    S.play("ultHit", u); S.shout("ult", true);
    const api = { player: () => player };
    FX.miniUltimate(u, api, R.miniRadius);
    clearShots();
    for (const e of enemies) if (targetable(e) && e.kind !== "boss" && e.kind !== "gift" && (e.x - player.x) ** 2 + (e.y - player.y) ** 2 < R.miniRadius * R.miniRadius) killOne(e);
    return;
  }
  if (R.invuln) player.inv = Math.max(player.inv, 2.8);
  // 12-06 8th review "필살기가 빈 화면에 터짐 (Nice!만)": 적이 적으면 구름 떼를 화면 위쪽에 깔고 함께 쓸어 버린다
  { const live = enemies.filter(e => targetable(e) && e.kind !== "boss" && e.kind !== "gift").length;
    if (live < 6 && !enemies.some(e => e.kind === "boss")) for (let i = 0; i < 8 - live; i++) { spawn({ kind: "cloud", x: 0.06 + 0.88 * ((i * 0.381 + 0.13) % 1) }); const e = enemies[enemies.length - 1]; e.y = hudY() + 110 + (i % 3) * 64 + rnd(0, 26); e.vy *= 0.25; FX.ring(e.x, e.y, 40, "#ffffff", 0.3, 3); } }
  S.play("ultStart", u); S.shout("ult", true);
  FX.ultimate(u, ART[PILOTS[pilot].art], {
    targets: () => (R.popEnemies ? enemies.filter(e => targetable(e) && e.kind !== "boss" && e.kind !== "gift") : []),
    kill: killOne,
    bossHit: () => { const b = enemies.find(e => e.kind === "boss" && !e.dead); if (b && R.bossDamagePct > 0) damage(b, b.max * R.bossDamagePct / 100); S.play("ultHit", u); },
    clearShots: () => { if (R.clearShots) clearShots(); },
    player: () => player,
  });
}
// 필살기 별 그리기: 크고 느린 금빛 별 + 도는 빛갈래 + 반짝이 + "필살기" 글씨(보통 문제 별과 확실히 다르게)
function drawUltStar() {
  const u = ultStar; if (!u) return;
  const s = 64 + Math.sin(clock * 5) * 5;
  ctx.drawImage(FX.glow("#ffd23a"), u.x - s, u.y - s, s * 2, s * 2);
  ctx.save(); ctx.translate(u.x, u.y); ctx.rotate(clock * 1.5); ctx.globalAlpha = 0.8; ctx.drawImage(ultRays, -s * 0.95, -s * 0.95, s * 1.9, s * 1.9); ctx.restore(); ctx.globalAlpha = 1;
  if (!sprite("star", u.x, u.y, 58)) star(u.x, u.y, 24, "#ffd23a");
  for (let i = 0; i < 4; i++) { const a = clock * 3 + i * 1.57, r = 38; star(u.x + Math.cos(a) * r, u.y + Math.sin(a) * r, 5, "#fff6a8"); }
}
const ultRays = prerender(128, (x, r) => { x.translate(r, r); for (let i = 0; i < 10; i++) { x.rotate(Math.PI / 5); const g = x.createLinearGradient(0, 0, 0, -r); g.addColorStop(0, "rgba(255,240,170,.95)"); g.addColorStop(1, "rgba(255,200,60,0)"); x.fillStyle = g; x.beginPath(); x.moveTo(-7, 0); x.lineTo(0, -r); x.lineTo(7, 0); x.fill(); } });
// 지금 무기의 대표 색(효과 색)
function weaponColor() {
  const w = W();
  if (w.laser) return beamHex[w.laser.color] || "#ff60aa";
  if (w.missile) return "#ff9b3d";
  if (w.bolt) return "#6fdcff";
  return level >= 7 ? "#4fd0ff" : level >= 4 ? "#ff7ab8" : "#ffd23a";
}
// 정답을 맞힌 순간(GameQuiz 가 기록을 마친 뒤) 보상을 정한다. 반환한 msg 는 패널에 잠깐 뜨고, 닫힌 뒤 resume 이 이어 간다.
function solve(firstTry, growth) {
  quiz = quiz || { firstTry };
  quiz.firstTry = firstTry;
  solved++; if (quiz.firstTry) firstTries++;
  stars++; runStars++; try { localStorage.setItem(STAR_KEY, String(stars)); } catch (_) {}
  let msg;
  // 한 번에 맞히면 바로 한 단계. 고쳐서 맞히면 반 단계(두 번 모이면 한 단계) + 보호막.
  const slowNow = EDITION.slowGrowthFrom && level >= EDITION.slowGrowthFrom && level < MAX_WEAPON;   // 11-30 후반 무기가 1300m 에 끝나던 것
  if (!quiz.firstTry || slowNow) halfStep++;
  let leveled = false;
  const shoutLater = (ev, ms) => setTimeout(() => S.shout(ev, true), ms);      // 보통 별 문제: 예전처럼 강화·보호막 외침(필살기 없음)
  const gains = [], pre = growth && growth.promoted ? T.mathUp(growth.level) : "";
  if (level < MAX_WEAPON && (slowNow ? halfStep >= 2 : (quiz.firstTry || halfStep >= 2))) {
    if (!quiz.firstTry || slowNow) halfStep = 0; level++; leveled = true;
    // 맞힌 그 순간 빰빠밤(1초 안에 느껴지는 보상). 갈림길이 아니면 0.55초 뒤 조종사 함성 — 갈림길이면 고를 때 외친다.
    S.play("levelup", level); if (!forkAt(level)) shoutLater("upgrade", 550);
    const before = weapon(level - 1, path), now = weapon(level, path);
    if ((now.guns || 0) > (before.guns || 0)) gains.push(L("기관총 +") + (now.guns - (before.guns || 0)));
    if ((now.helpers || 0) > (before.helpers || 0)) gains.push(L("호위기 +") + now.helpers);
    if (SHIELD_LEVELS.includes(level)) { shield = Math.min(2, shield + 1); gains.push(L("보호막 +1")); }
  }
  else if (level >= MAX_WEAPON) {
    over = Math.min(10, over + 1); S.play("levelup", level); shoutLater("upgrade", 550);
    if (over % 3 === 0) shield = Math.min(2, shield + 1);
    msg = over >= 10 ? L("파워 최대! 공격 2.5배") : L("파워 업! 공격 +") + Math.round(over * 15) + "%" + (over % 3 === 0 ? L(" · 보호막 +1") : "");
  }
  else { shield = Math.min(2, shield + 1); msg = quiz.firstTry && !slowNow ? L("보호막 +1") : L("정답! 보호막 +1 · 한 번 더 맞히면 무기 강화"); S.play("correct"); shoutLater("shield", 450); }
  // 갈림길 단계면 고른 뒤에 이름이 정해지므로 배너 문구는 그때 만든다.
  const fork = leveled ? forkAt(level) : null;
  const levelMsg = () => pre + weaponLabel(level, path) + "!" + (gains.length ? " " + gains.join(" · ") : "");
  msg = leveled ? (fork ? pre + (fork === "main" ? L("새 무기를 고를 수 있어요!") : L("곁무기를 고를 수 있어요!")) : levelMsg()) : pre + msg;
  quiz = null;
  return { msg, leveled, fork: fork ? { kind: fork, levelMsg } : null };
}

/* ---------- 진행 ---------- */
var bumps = 0;   // var: reset() 이 이 줄보다 먼저 불려도 안전
function bumpMini(e) {
  e.dead = true; FX.kill(e.x, e.y, e.r, { silentCombo: true }); FX.breakCombo();
  bumps++; shake = 0.2; FX.shake(0.25); S.play("bossHit");
  const safe = miniSafe;   // 12-23 가족판 6살 이하 칸: 꼬마는 닿기 전에 흩어지고(update), 혹시 닿아도 하트는 안 깎인다("쿵!"과 콤보 끊김만). 7살 이상은 12-08 그대로 3번째에 하트 -1
  if (bumps >= 3 && !safe) { bumps = 0; hurt(); }
  else { player.inv = 0.5; FX.callout(safe ? (EN ? "Bonk!" : "쿵!") : EN ? "Bonk! " + bumps + "/3" : "쿵! " + bumps + "/3", 5, "#ffb3b3", 1.0); }
}
function hurt(from) {
  if (demo || player.inv > 0 || hearts <= 0 || mode === "over" || mode === "dying") return;   // 12-05 3rd review: 끝난 뒤에도 맞아 하트 -4
  if (gate) { const c = gateBump(from == null ? player.x : from, false); if (c === "shield") FX.breakCombo(); if (c !== "heart") return; }   // 12-12: gates are no longer invulnerable: shield / daze (little kids) / heart (older kids, visible danger only)
  if (shield > 0) { shield--; player.inv = 1.2; FX.breakCombo(); FX.callout(L("보호막이 막아 줬어요"), 6, "#9ff0ff", 1.6); S.play("shieldBreak"); return; }
  if (resc && hearts <= 1 && resc.m.phase === "flight") { player.inv = 2.4; FX.breakCombo(); sfx.hit(); FX.shake(0.3); FX.callout(K("별들이 지켜 줬어요! 조금만 더!", "The stars saved you! Hang on!"), 7, "#ffe45c", 1.8, true); return; }   // 12-25 작전 1막에서는 마지막 하트를 잃지 않는다(누구나 대왕까지는 간다)
  hearts--; bumps = 0; player.inv = 1.8; shake = 0.35; FX.shake(0.45); sfx.hit(); hud();
  FX.breakCombo(); FX.stop(0.08); FX.flash("#ff3355", 0.28);   // 12-23 하트·보호막을 잃으면 콤보가 끊긴다(안 맞고 계속 잡기가 실력) + 다칠 때마다 0.08초 멈칫·붉은 번쩍 한 번
  if (hearts === 1) { say2("lowHeart", 2, 0.3); lowT = 0; FX.slow(0.4, 0.35); S.play("lowHeart"); }   // 12-23 하트 1개가 되는 순간 한 번만: 느린 화면 0.35초 + 비행기 위 큰 하트 쿵-쿵(drawLowHeart)
  if (hearts <= 0) { mode = "dying"; dieT = 0; lowT = -1; grab = null; saveRun(); }   // 12-23 결과판을 바로 띄우지 않는다 → advance() 가 0.9초 뒤 gameOver()
}
// 12-23 하트가 1개가 되는 순간 한 번(1.4초): 비행기 바로 위에서 큰 하트가 쿵-쿵 두 번 뛰고 글자 한 줄. 계속 울리는 소리·붉은 화면은 없다
function drawLowHeart() {
  const t = lowT, beat = u => (u > 0 && u < 0.2 ? Math.sin(u / 0.2 * Math.PI) : 0), s = 1 + 0.45 * (beat(t - 0.1) + beat(t - 0.32));
  const hy = Math.max(hudBottom + 96, player.y - 82);
  ctx.globalAlpha = t < 0.1 ? t / 0.1 : t > 1.1 ? Math.max(0, (1.4 - t) / 0.3) : 1;
  const hx = clamp(player.x, 36, FW - 36);   // 12-23 화면 끝에서도 하트·글자가 안 잘리게
  if (!sprite("heart", hx, hy, 46 * s)) FX.label("♥", hx, hy, 40, "#ff7a9c");
  FX.labelIn(EN ? "1 heart left! Careful!" : "하트 1개! 조심!", player.x, hy - 46, 19, "#ffd0dc"); ctx.globalAlpha = 1;
}
// 12-23 콤보가 귀로 들리게: 3부터 처치마다 마림바 음이 올라가고, 10·20·30… 고비와 여러 마리 한꺼번에는 따로 한 번. 필살기 중에는 필살기 소리만
function comboSfx() {
  if (demo || FX.ultActive()) return;
  const c = FX.comboNow(), m = FX.multiNow();
  if (c >= 3) S.play("comboNote", c);
  if (c >= 10 && c % 10 === 0) S.play("comboUp", c);
  if (m === 3 || m === 5 || m === 8) S.play("multiKill", m);
}
// 12-24 기록은 죽는 순간 바로 저장한다(끝 장면 0.9초 사이에 나가도 새 기록이 남게). bestBefore = 이번 판 전의 최고 기록
let bestBefore = 0;
function saveRun() {
  if (resc) return;   // 12-25 작전 판은 최고 거리·미션 기록에 안 쓴다(구한 별은 그때그때 저장)
  bestBefore = 0; try { bestBefore = parseInt(localStorage.getItem(BEST_KEY) || "0", 10) || 0; } catch (_) {}
  const d = Math.floor(dist);
  if (d > bestBefore) { try { localStorage.setItem(BEST_KEY, String(d)); } catch (_) {} }
  try { if (level > (parseInt(localStorage.getItem(BEST_LV_KEY) || "0", 10) || 0)) localStorage.setItem(BEST_LV_KEY, String(level)); } catch (_) {}   // 시작 화면 목표 칸: 가장 높이 올린 무기 단계
  checkMissions();
}
// 12-25 결과 창 숫자를 0.6초 동안 0→값으로 센다(글자만, 저장은 이미 끝난 뒤). 효과 줄이기면 처음부터 값 그대로
function countUp(list) {
  if (FX.reduced()) return;
  const els = list.map(([id, n]) => [$(id), n]), t0 = performance.now();
  const step = () => { const k = Math.min(1, (performance.now() - t0) / 600), e = 1 - (1 - k) * (1 - k); for (const [el, n] of els) if (el) el.textContent = Math.round(n * e); if (k < 1) requestAnimationFrame(step); };
  step();
}
// 시작 창은 0.2초 흐려지며 닫힌다(그동안 눌리지 않는다)
function closeStart() {
  const s = $("start"); if (s.hidden || FX.reduced()) { s.hidden = true; return; }
  s.classList.add("bye"); setTimeout(() => { if (s.classList.contains("bye")) { s.hidden = true; s.classList.remove("bye"); } }, 200);
}
function gameOver() {
  if (resc) return rescueOver();
  if (mode !== "dying") saveRun();
  mode = "over"; grab = null; disarm(); S.gate(false); document.body.classList.add("ended"); if (GameQuiz) GameQuiz.close(); $("fork").hidden = true;
  const best = bestBefore, d = Math.floor(dist), record = d > best;
  say2(record && best > 0 ? "record" : "over", 1, 0.6);
  if (window.ZIZZAN && window.ZIZZAN.earn) window.ZIZZAN.earn(solved);   // 12-07 ZIZZAN app: bones + sticker for the shared album (family hub has no ZIZZAN)
  FX.clearText(); bannerT = 0;   // 끝난 뒤 콤보·칭찬·짧은 알림 글자 지우기(14차: 끝 화면 뒤 Shield +1 잔상)
  { const R = EN ? { dist: "Distance", stars: "Total", solved: "Solved", rec: "New record!", best: "Best ", trail: "New trail: " }
      : { dist: "날아간 거리", stars: "모은 별", solved: "푼 문제", rec: "새 기록!", best: "최고 ", trail: "새 꼬리: " };
    const tr = unlockedTrails(stars) > unlockedTrails(starsAtStart) ? TRAILS[unlockedTrails(stars) - 1].name : "";
    $("overText").innerHTML = '<div class="ostats"><div><b><i id="ocD">' + d + '</i>m</b><span>' + R.dist + '</span></div><div><b>' + ic("star") + '+<i id="ocS">' + runStars + '</i></b><span>' + R.stars + ' ' + stars + '</span></div><div><b>' + solved + '</b><span>' + R.solved + '</span></div></div>' +
      '<p class="orec' + (record ? " hit" : "") + '">' + [record ? ic("ic_trophy") + " " + R.rec : R.best + best + "m", tr ? ic("ic_spark") + " " + R.trail + tr : "", newPilotRun ? ic((PILOTS.find(p => nm(p) === newPilotRun) || PILOTS[0]).art).replace("?v=1", "?v=" + EDITION.pilotArtV) + " " + (EN ? "New pilot: " : "새 조종사: ") + newPilotRun + "!" : ""].filter(Boolean).join(" · ") + '</p>'; }   // 12-08 store blind "results too wordy": record · trail · pilot on one line
  paintTrails(); paintGoals(); paintMissions();
  { const nz = ZONES[zone + 1]; const compact = !!EDITION.ranks;   // 14차 "끝 화면 글 과다": 이룬 미션은 한 줄, 구역은 지도 막대
    const doneHtml = !runDone.length ? "" : compact ? '<p class="omiss1">' + ic("ic_check") + " " + (EN ? runDone.length + (runDone.length > 1 ? " missions" : " mission") + " done! " + ic("star") + "+" + runDone.length * 3 : "미션 " + runDone.length + "개 성공! " + ic("star") + "+" + runDone.length * 3) + "</p>" : '<div class="omiss">' + runDone.map(x => "<div>" + ic("ic_check") + " " + x + "</div>").join("") + "</div>";
    const zmap = compact ? '<div class="ozmap" aria-hidden="true">' + ZONES.map((z, i) => '<i class="' + (i < zone ? "on" : i === zone ? "on cur" : "") + '"></i>').join("") + "<b>🐿️</b></div>" : "";
    $("overText").innerHTML += '<div class="ocol2">' + doneHtml + zmap + (nz ? '<p class="onext">' + (EN ? "Next zone: " + zoneName(nz) + " · " + nz.at + "m" : "다음 구역: " + zoneName(nz) + " · " + nz.at + "m") + "</p>" : "") +
    (missions.length ? '<p class="onext">' + ic("ic_target") + " " + MPOOL[missions[0].id].txt(target(missions[0])) + "</p>" : "") + "</div>"; }   // 12-08: next goal as one line (was a titled box)   // 11-30 다음 목표가 끝 화면에서 사라지던 것
  $("overTitle").textContent = storyTxt("overTitle", { name: nm(PILOTS[pilot]) }) || T.overTitle(nm(PILOTS[pilot]));
  if (STORY) {   // 11-30 이야기 한 줄: 두목을 잡았나 → 소굴에 닿았나 → 소굴까지 남은 거리
    const hide = ZONES[ZONES.length - 1].at, d = Math.floor(dist);
    const line = runBeat.includes(STORY.finalBoss) ? storyTxt("win") : d >= hide ? storyTxt("found") : storyTxt("chase", { m: hide - d });
    if (line) $("overText").insertAdjacentHTML("afterbegin", '<p class="ostory">' + line + "</p>");
  }
  if (EDITION.ranks) {   // 12-01 13차 "11살 요소(랭크)" → 이번 비행 조종사 등급: 거리 + 한 번에 맞힌 문제
    const pts = d + (firstTries || 0) * 60, R = [[0, "🥉", "Cadet", "훈련생"], [700, "🥈", "Pilot", "조종사"], [1800, "🥇", "Ace Pilot", "에이스 조종사"], [3500, "🏅", "Top Pup", "톱 퍼프"], [6000, "👑", "Legend", "전설"]];
    let k = 0; for (let i = 0; i < R.length; i++) if (pts >= R[i][0]) k = i;
    const nx = R[k + 1], rk = R[k];
    $("overText").insertAdjacentHTML("afterbegin", '<p class="orank">' + rk[1] + " " + (EN ? "Rank: <b>" + rk[2] + "</b>" : "등급: <b>" + rk[3] + "</b>") + ('<small>' + (EN ? "Score <b>" + pts + "</b> pts" : "점수 <b>" + pts + "</b>점") + (nx ? (EN ? " · Next: " + nx[2] + " in " + (nx[0] - pts) : " · 다음 " + nx[3] + "까지 " + (nx[0] - pts) + "점") : "") + "</small>") + "</p>");
  }
  { const GQ = window.GameQuiz, kid = GQ && GQ.kidById ? GQ.kidById(PILOTS[pilot].kid) : null; $("over").classList.toggle("young", !!(kid && kid.age <= 6)); }   // 12-05 3rd review "5살 끝 화면 글 과다": 제목·숫자 셋·버튼만
  { const o = $("overPilot"), a = PILOTS[pilot].art; if (o) { o.onerror = () => { o.hidden = true; }; o.hidden = false; o.className = "opilot " + (record ? "hop" : "nod"); o.src = "art/" + a + ".webp?v=" + EDITION.pilotArtV; } }   // 12-25 그 판을 난 조종사가 결과 창에 선다
  countUp([["ocD", d], ["ocS", runStars]]);
  $("over").hidden = false;
  // 12-23 결과판: 아래에서 0.25초 올라온다(CSS). 다 올라온 뒤 0.3초까지 단추 잠금(연타가 "다시 날기"에 맞지 않게). 새 기록 = 팡파르 + 판 위쪽 가장자리 색종이, 아니면 메달 소리 한 번
  { const o = $("over"), c2 = o.querySelector(".ocol2"), old = $("confetti"); if (old) old.remove();
    o.classList.toggle("solo", !c2 || getComputedStyle(c2).display === "none" || ![...c2.children].some(el => getComputedStyle(el).display !== "none"));   // 오른쪽 칸이 비면 한 줄 가운데(패드에서 숫자 셋이 왼쪽에 몰리던 것)
    o.classList.add("fresh"); overLock = 0.55;
    o.classList.toggle("fits", o.scrollHeight <= o.clientHeight + 1);   // 판이 화면에 다 들어올 때만 판 밖(위쪽) 색종이가 보이게 넘침을 연다
    S.play(record ? "fanfare" : "medal");
    if (record && !FX.reduced() && o.classList.contains("fits")) {
      const box = document.createElement("div"), cs = ["#ffd95a", "#ff9ec4", "#7fe3ff", "#9dffb8", "#ffffff"]; box.id = "confetti"; box.setAttribute("aria-hidden", "true");
      for (let i = 0; i < 24; i++) { const p = document.createElement("i"); p.style.cssText = "left:" + (4 + 92 * (i + Math.random()) / 24).toFixed(1) + "%;background:" + cs[i % 5] + ";--dx:" + Math.round(rnd(-44, 44)) + "px;--up:" + Math.round(-rnd(26, 76)) + "px;--r:" + Math.round(rnd(-540, 540)) + "deg;animation-delay:" + rnd(0.25, 0.4).toFixed(2) + "s"; box.appendChild(p); }
      o.appendChild(box);
    } }
}
// 레이저 줄기의 시작점·방향(각 줄기마다). 그리기와 맞히기가 같은 값을 쓴다.
function beamGeo(b) { const a = b[0]; return { ox: player.x + b[1], oy: player.y - 60, sx: Math.sin(a), sy: -Math.cos(a), a }; }
const targetable = e => e.kind !== "meteor" && e.y > -10 && !e.dead;
function explode(x, y, r, dmg, direct, big) {
  for (const m of enemies) if (targetable(m) && (m.x - x) ** 2 + (m.y - y) ** 2 < (r + m.r) ** 2) damage(m, m === direct ? dmg : dmg * 0.6);
  let fy = y;   // 12-25 필살기 중에는 터지는 그림만 대장 얼굴 아래로(판정은 위 그대로)
  if (FX.ultActive()) { const b = enemies.find(e => e.kind === "boss" && !e.dead); if (b && Math.abs(x - b.x) < b.r + r * 1.3) fy = Math.max(y, b.y + b.r + r); }
  if (big) FX.blast(x, fy, r, "#ffcf5a", 0.3); else FX.blast(x, fy, r * 0.75, "#ffb24a", 0.12);
}
// 큰 무기·곁무기(바탕 탄 말고 나머지). 매 프레임 부른다.
function arms(dt, w) {
  if (w.laser) {
    const L = w.laser;
    for (const b of L.beams) {
      const g = beamGeo(b), reach = L.w / 2;
      for (const e of enemies) {
        if (!targetable(e)) continue;
        const rx = e.x - g.ox, ry = e.y - g.oy, along = rx * g.sx + ry * g.sy;
        if (along < -e.r || Math.abs(rx * g.sy - ry * g.sx) > e.r + reach) continue;
        damage(e, L.dps * dt); if (e.kind === "boss" && !e.dead) S.play("bossHit");
        if (Math.random() < dt * 14) FX.hit(e.x + rnd(-6, 6), e.y + e.r * 0.5, beamHex[L.color] || "#ffffff", L.w > 12 ? 2 : 1);
      }
    }
  }
  if (w.missile) {
    const M = w.missile; missileT -= dt;
    if (missileT <= 0) {
      missileT = M.every; S.play("missile", w.level);
      for (let i = 0; i < M.n && bullets.length < 140; i++) {
        const k = i % 2 ? 1 : -1, row = i >> 1;
        bullets.push({ kind: "missile", x: player.x + k * (14 + row * 8), y: player.y + 2, vx: k * (110 + row * 50), vy: -120 - row * 30, dmg: M.dmg, splash: M.splash, life: 3, smokeT: 0 });
      }
    }
  }
  if (w.bolt) {
    const B = w.bolt; boltT -= dt;
    if (boltT <= 0) {
      const hit = []; let from = { x: player.x, y: player.y - 24 }, range = 300;
      while (hit.length < B.chain) {
        let best = null, bd = range * range;
        for (const e of enemies) { if (!targetable(e) || hit.includes(e) || e.y > player.y + 10) continue; const d = (e.x - from.x) ** 2 + (e.y - from.y) ** 2; if (d < bd) { bd = d; best = e; } }
        if (!best) break;
        hit.push(best); from = best; range = 130;
      }
      if (hit.length) {
        boltT = B.every;
        const pts = [[player.x, player.y - 24]];
        let px = player.x, py = player.y - 24;
        for (const e of hit) {
          const dx = e.x - px, dy = e.y - py, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
          for (let s = 1; s <= 3; s++) { const j = rnd(-11, 11); pts.push([px + dx * s / 4 + nx * j, py + dy * s / 4 + ny * j]); }
          pts.push([e.x, e.y]); px = e.x; py = e.y;
          damage(e, B.dmg); FX.zapAt(e.x, e.y, B.chain >= 4 ? 1.3 : 1);
        }
        // 0.36초 동안 남아 깜빡이며, 조금 다르게 꺾인 '메아리' 번개와 번갈아 보인다
        if (zaps.length < 8) zaps.push({ pts, echo: pts.map((p, i) => (i && i < pts.length - 1 ? [p[0] + rnd(-9, 9), p[1] + rnd(-9, 9)] : p)), t: 0.36, big: B.chain >= 4 });
        sfx.zap();
      } else boltT = 0.1;           // 칠 적이 없으면 곧 다시 살핀다
    }
  }
  if (w.orb) {
    const O = w.orb; orbAng += dt * 3.4;
    for (let i = 0; i < O.n; i++) {
      const a = orbAng + i * Math.PI * 2 / O.n, ox = player.x + Math.cos(a) * 46, oy = player.y + Math.sin(a) * 46;
      for (const e of enemies) if (targetable(e) && !(e.cdOrb > 0) && (e.x - ox) ** 2 + (e.y - oy) ** 2 < (e.r + 10) ** 2) { damage(e, O.dmg); e.cdOrb = O.cd; FX.hit(ox, oy, "#9ff0ff", 2); S.play("orb", w.level); }
      for (const r of rain) if (!r.dead && (r.x - ox) ** 2 + (r.y - oy) ** 2 < 15 * 15) { r.dead = true; FX.sparkleBurst(r.x, r.y, 4, ["#d8f6ff", "#9ff0ff"]); S.play("orb", w.level); }       // 빗방울·눈송이를 막아 준다
    }
  }
  if (w.bomb) {
    const K = w.bomb; bombT -= dt;
    if (bombT <= 0 && bombs.length < 4) { bombT = K.every; S.play("bombDrop", w.level); bombs.push({ x: player.x, y: player.y - 24, vy: -320, top: Math.max(70, player.y - 250), dmg: K.dmg, r: K.r, t: 0 }); }
  }
  if (w.boom) {
    const R = w.boom; boomT -= dt;
    if (boomT <= 0 && booms.length < 4) {
      boomT = R.every; S.play("boom", w.level);
      const sides = R.n >= 2 ? [-1, 1] : [boomSide = -boomSide];
      for (const k of sides) booms.push({ k, t: 0, T: 1.15, dmg: R.dmg, x: player.x, y: player.y });
    }
  }
  for (const m of bombs) {
    m.t += dt; m.y += m.vy * dt;
    let go = m.y <= m.top;
    if (!go) for (const e of enemies) if (targetable(e) && (e.x - m.x) ** 2 + (e.y - m.y) ** 2 < (e.r + 12) ** 2) { go = true; break; }
    if (go) { m.dead = true; explode(m.x, m.y, m.r, m.dmg, null, true); sfx.boom(); S.shout("bomb"); }
  }
  for (const m of booms) {
    m.t += dt; const th = m.t / m.T * Math.PI * 2; m.px = m.x; m.py = m.y;
    m.x = player.x + m.k * 58 * Math.sin(th); m.y = player.y - 26 - 120 * (1 - Math.cos(th));
    if (m.t >= m.T) { m.dead = true; continue; }
    for (const e of enemies) if (targetable(e) && !(e.cdBoom > 0) && (e.x - m.x) ** 2 + (e.y - m.y) ** 2 < (e.r + 13) ** 2) { damage(e, m.dmg); e.cdBoom = 0.2; FX.hit(m.x, m.y, "#ffb24a", 2); }
  }
  bombs = bombs.filter(m => !m.dead); booms = booms.filter(m => !m.dead);
  for (const z of zaps) z.t -= dt; zaps = zaps.filter(z => z.t > 0);
  for (const s of smoke) s.t += dt; smoke = smoke.filter(s => s.t < 0.5);
}
function fire() {
  const w = W();
  S.play(w.laser ? "laser" : "shot", w.level);       // 레이저를 달면 바탕 탄 소리 대신 찌잉
  // 총구 번쩍: 탄이 나오는 자리 + 날개 기관총 자리(단계가 오를수록 크게)
  // 1단계부터 넉넉하게: 코끝 큰 번쩍(1발이면 56, 2발이면 40) + 그림만 살짝 눌리는 반동
  const look = SHOT_LOOK[w.bullet] || SHOT_LOOK.pellet, mz = 16 + w.level * 2.4;
  FX.recoil();
  for (const [, dx] of w.shots) FX.muzzle(player.x + dx, player.y - 30, look.c, Math.max(w.shots.length > 1 ? 40 : 56, mz));
  if (FX.qualityNow() >= 0.9) {                         // 날개 기관총 번쩍(느린 기기에서는 뺀다)
    if (w.guns >= 2) for (const k of [-1, 1]) FX.muzzle(player.x + k * 17, player.y - 6, look.c, mz * 0.7);
    if (w.guns >= 4) for (const k of [-1, 1]) FX.muzzle(player.x + k * 25, player.y - 1, look.c, mz * 0.6);
  }
  // 12-11 density: base shots fire STREAM x as often; one volley's damage (w.dmg * shots) is split over the
  // center shots plus wing-gun streams (wing = WING_W share), so total DPS equals dps() exactly (enemy HP scaling unchanged).
  const loud = (++volley % STREAM) === 0, outer = w.guns >= 4 && loud, nW = (w.guns >= 2 ? 2 : 0) + (outer ? 2 : 0);
  const per = w.dmg * w.shots.length / STREAM / (w.shots.length + nW * WING_W);
  for (const [angle, dx] of w.shots) {
    if (bullets.length >= SHOT_CAP) break;
    bullets.push({ x: player.x + dx, y: player.y - 22, vx: Math.sin(angle) * 520, vy: -Math.cos(angle) * 520, dmg: per, pierce: !!w.pierce, beam: !!w.beam, art: w.bullet, hitT: 0 });
  }
  if (nW) for (const [wx, wy, wa] of WING_GUNS) {   // 12-11 density: wing guns now actually shoot (they only flashed before)
    if ((Math.abs(wx) > 20 && !outer) || bullets.length >= SHOT_CAP) continue;
    bullets.push({ x: player.x + wx, y: player.y + wy - 16, vx: Math.sin(wa) * 520, vy: -Math.cos(wa) * 520, dmg: per * WING_W, pierce: !!w.pierce, beam: false, art: w.bullet, hitT: 0, wing: true });
  }
  if (w.homing && loud) for (let i = 0; i < w.homing && bullets.length < 140; i++) bullets.push({ x: player.x + (i ? 48 : -48), y: player.y + 4, vx: i ? 60 : -60, vy: -380, dmg: w.dmg, home: true, life: 2.2, hist: new Float32Array(16).fill(NaN), hi: 0 });
}
// 11-21 최고 단계(8) 뒤에도 계속 강해진다: 맞힐 때마다 파워 +15%(최대 10번 = 2.5배). 예전엔 보호막만 쌓였다.
const powerMul = () => 1 + 0.15 * over;
// 12-09 대표님 "문제를 계속 맞히면 너무 쉬워져 금방 다 죽어 · 대장들이 너무 약해": 적·대장 체력이 지금 내 화력(무기 단계·파워)을 따라 오른다.
// k = 지금 1초 화력의 몇 배. 루키는 덜, 터보는 더. 미리보기(demo)는 예전 그대로.
const tierHpK = () => EDITION.tiers ? [0.6, 1, 1.15][tier] || 1 : 1;
// 12-12: normal enemies follow a lagged DPS (hpDps, logic.js chaseHpDps tau 30 s) so a right answer visibly speeds up kills for a while; bosses use the current DPS.
const powerNow = () => dps(level, path) * powerMul() * tierHpK();
var hpDps = 0;   // var: reset() may run before this line
const powerHp = k => demo ? 0 : Math.round((hpDps || powerNow()) * k);
const bossPowerHp = k => demo ? 0 : Math.round(powerNow() * k);
const BOSS_STAY_NOW = BOSS_STAY + 10;   // 대장이 단단해진 만큼 오래 머문다(26 → 36초, 그래도 못 이기면 물러나 판은 안 막힌다)
function damage(e, amount) {
  amount *= powerMul();
  if (resc && e === resc.king) return hitKing(e, amount);
  const before = e.hp;
  // 12-10 "때리는 맛": 번쩍일 때마다(0.2초에 한 번) 뒤로 2px 툭 밀린다 — 초당 10px 이하라 판 난이도는 그대로. 대장은 깎인 숫자가 튄다
  e.hp -= amount; if (!(e.flash > (e.kind === "boss" ? -0.2 : -0.14))) { e.flash = 0.06; if (e.hp > 0 && e.kind !== "mini" && e.kind !== "boss") { if (e.y > hudY() + 60) e.y -= 2; if (!demo) { FX.ring(e.x, e.y, e.r * 1.5 + 8, "#ffffff", 0.16, 4, e.r * 0.8); FX.sparkleBurst(e.x, e.y - e.r * 0.4, 3, ["#ffffff", "#fff3a0"]); } } }   // 12-10 7차 채점 "졸개는 작은 점뿐": 졸개도 맞을 때마다 몸 둘레로 하얀 고리가 퐁 퍼진다
  if (e.kind === "boss" && e.hp > 0 && !demo && !((e.numT || 0) > clock - 0.12)) { e.numT = clock; pops.push({ x: e.x + rnd(-44, 44), y: e.y - 30 + rnd(-10, 10), t: -0.5, w: 0, txt: String(Math.max(1, Math.round(amount))) }); }      // 연사로 맞아도 계속 하얗게 남지 않도록 번쩍임 사이를 띄운다
  // 대장 고비: 체력 2/3·1/3 을 넘을 때 크게 번쩍(효과만)
  if (e.kind === "boss" && e.hp > 0) for (const f of [2 / 3, 1 / 3]) if (before > e.max * f && e.hp <= e.max * f) { FX.bossPhase(e.x, e.y, f > 0.5 ? L("좋아요! 조금만 더!") : L("거의 다 왔어요!")); S.play("bossPhase"); }
  if (e.hp > 0) return;
  e.dead = true;
  if (e.kind === "cage") return cageOpen(e);
  if (!demo) { if (e.kind === "boss") { FX.stop(0.26); FX.flash("#ffffff", 0.36); FX.zoom(0.03); FX.shake(0.6); } else if (e.r >= 26) { FX.stop(0.045); FX.zoom(0.008); } }   // 12-10 "때리는 맛": 큰 적·대장 쓰러질 때 찰나 멈칫
  if (e.kind === "boss") { if (!demo) { bossBeaten(e.who); say2("bossDown", 9, 0.8); } S.play("bossDown"); setTimeout(() => S.shout("bossDown", true), 900); FX.bossDefeat(e.x, e.y, 170); S.play("chainBoom"); }
  else { sfx.kill(e.r >= 26); if (!FX.ultActive() && e.kind !== "mini") addGauge(ULT_RULES.gaugePerKill + (FX.comboNow() >= 10 ? ULT_RULES.gaugeComboBonus : 0)); FX.kill(e.x, e.y, e.r, { silentCombo: demo, color: e.kind === "gift" ? "#ffd95a" : e.kind === "zig" ? "#c3a8ff" : e.kind === "tornado" ? "#9fe8ff" : "#ffb347" }); comboSfx(); }
  if (e.kind === "gift") burst(e.x, e.y, "#ffd95a", 8);
  if (e.kind === "gift") drops.push({ x: e.x, y: e.y, vy: 70, t: 0 });
  if (e.kind === "cat") drops.push({ x: e.x, y: e.y, vy: 70, t: 0 });
  if (e.kind === "hail") for (const k of [-1, 1]) { const bh = Math.max(1, Math.ceil(e.max * 0.15)); enemies.push({ kind: "baby", x: e.x + k * 14, y: e.y, r: 13, hp: bh, max: bh, vy: e.vy * 1.9, vx: k * 70, t: 0 }); }
  if (e.kind === "boss") { drops.push({ x: e.x, y: e.y, vy: 70, t: 0 }); if (bossAct(e.who) === "squirrel") squirrelSpill(e.who, e.x, e.y); const name = nm(bossOf(wave, BOSS_LIST)); if (hearts < tune.hearts) { hearts++; pops.push({ x: e.x, y: e.y - 20, t: -0.5, w: 60, art: "heart" }); say(T.bossBeat(name, true), true); } else say(T.bossBeat(name, false), true); rain = []; for (const m of enemies) if (m.kind === "tornado") m.hp = 0, m.dead = true; hud(); }
}
// dt: 세계 시간(잠깐 멈춤·느린 화면이면 작아진다). rdt: 실제 시간 — 비행기는 늘 손가락을 그대로 따라간다.
let missionT = 0;
function update(dt, rdt = dt) {
  dist += dt * (9 + wave * 0.6);
  if (!demo) { updZone(); if ((missionT -= rdt) <= 0) { missionT = 0.5; checkMissions(); } if (tutT > 0) { tutT -= rdt; if (grab || level >= 2 || gate) tutT = Math.min(tutT, 0.6); } }
  // 비행기
  const kx = (keys.ArrowRight || keys.d || keys.D ? 1 : 0) - (keys.ArrowLeft || keys.a || keys.A ? 1 : 0);
  const ky = (keys.ArrowDown || keys.s || keys.S ? 1 : 0) - (keys.ArrowUp || keys.w || keys.W ? 1 : 0);
  if (kx) player.tx = clamp(player.tx + kx * 300 * rdt, 30, FW - 30);
  if (ky) player.ty = clamp(player.ty + ky * 260 * rdt, yr.min, yr.max);
  if (!demo) player.ty = clamp(player.ty, yr.min, yr.max);
  const stun = player.stun > 0, follow = stun ? 2.5 : 18;   // 12-12: gate daze = sluggish controls + knockback for ~0.7 s
  if (stun) { player.stun -= rdt; const kd = Math.exp(-6 * rdt); player.x = clamp(player.x + (player.kbx || 0) * rdt, 30, FW - 30); player.y = clamp(player.y + (player.kby || 0) * rdt, yr.min, yr.max); player.kbx = (player.kbx || 0) * kd; player.kby = (player.kby || 0) * kd; }
  const dx = player.tx - player.x; player.x += dx * Math.min(1, rdt * follow); player.tilt += (Math.max(-1, Math.min(1, dx / 30)) - player.tilt) * Math.min(1, rdt * 10);
  player.y += (player.ty - player.y) * Math.min(1, rdt * follow);
  if (player.inv > 0) player.inv -= dt;
  if (!demo) hpDps = chaseHpDps(hpDps, powerNow(), dt);   // 12-12: lagged HP floor
  FX.setPlayer(player.x, player.y); FX.engine(player.x, player.y, level, rdt);
  updUlt(dt, rdt);
  // 발사
  fireT -= dt; if (fireT <= 0) { fire(); fireT = W().every / STREAM; }   // 12-11 density: STREAM x fire rate (damage per bullet split in fire())
  // 파도
  if (gate) updGate(dt);
  if (resc) { updRescue(dt); updRescueFlyers(rdt); }
  else if (!gate && !queue.length && !enemies.some(e => e.kind !== "mini") && !warns.length) { waveGap -= dt; if (waveGap <= 0) { startWave(); waveGap = (fightOf() ? fightOf().gap : 1.1) + (wave <= 2 ? 0.4 : 0); } }   // 12-04 초반 파도 사이 조금 더 (채점 "첫 10초 비어 보임" → 1파도만 2/3, 쉬는 시간 짧게)   // 꼬마(skyFill)는 다음 파도를 막지 않는다
  if (SKYFILL && !gate && !resc) skyFill(dt);
  if (!gate) for (const f of queue) f.delay -= dt;
  else if (!demo && !resc) gateTrickle(dt);   // 12-12: thin trickle of weak clouds during a gate
  while (queue.length && queue[0].delay <= 0) spawn(queue.shift());
  queue = queue.filter(f => { if (f.delay <= 0) { spawn(f); return false; } return true; });
  // 탄
  for (const b of bullets) {
    if (b.kind === "missile") {
      // 처음엔 옆으로 퍼졌다가 가장 가까운 적에게 꺾어 든다. 연기 꼬리를 남긴다.
      b.life -= dt; if (b.life <= 0) b.dead = true;
      let target = null, bestD = 1e9;
      for (const e of enemies) { if (!targetable(e)) continue; const d = (e.x - b.x) ** 2 + (e.y - b.y) ** 2; if (d < bestD) { bestD = d; target = e; } }
      const sp = 440, turn = Math.min(1, dt * 4.5);
      if (target) { const a = Math.atan2(target.y - b.y, target.x - b.x); b.vx += (Math.cos(a) * sp - b.vx) * turn; b.vy += (Math.sin(a) * sp - b.vy) * turn; }
      else { b.vx *= 1 - turn; b.vy += (-sp - b.vy) * turn; }
      b.smokeT -= dt; if (b.smokeT <= 0 && smoke.length < 90) { b.smokeT = 0.04; smoke.push({ x: b.x - b.vx * 0.03, y: b.y - b.vy * 0.03, t: 0 }); }
    }
    else if (b.home) {
      b.life -= dt;
      let target = null, bestD = 1e9;
      for (const e of enemies) { const d = (e.x - b.x) ** 2 + (e.y - b.y) ** 2; if (e.y > 0 && e.kind !== "meteor" && d < bestD) { bestD = d; target = e; } }
      if (target) { const a = Math.atan2(target.y - b.y, target.x - b.x); b.vx += (Math.cos(a) * 420 - b.vx) * Math.min(1, dt * 6); b.vy += (Math.sin(a) * 420 - b.vy) * Math.min(1, dt * 6); }
      if (b.life <= 0) b.dead = true;
      if (b.hist && dt > 0) { b.hist[b.hi * 2] = b.x; b.hist[b.hi * 2 + 1] = b.y; b.hi = (b.hi + 1) & 7; }    // 리본 꼬리용 지난 자리 8개
    }
    b.x += b.vx * dt; b.y += b.vy * dt; if (b.hitT > 0) b.hitT -= dt;
    if (level <= 4 && !b.kind && !b.home && dt > 0 && (b.wk = (b.wk || 0) - dt) <= 0) { b.wk = level <= 3 ? 0.06 : 0.2; FX.wake(b.x, b.y); }    // 탄 옆 마름모 불티(탄이 적은 1~4단계만)
    if (b.y < -20 || b.x < -20 || b.x > FW + 20 || b.y > FH + 20) b.dead = true;
  }
  // 적
  for (const e of enemies) {
    e.t += dt; e.age = (e.age || 0) + dt; e.flash = (e.flash || 0) - dt; if (e.cdOrb > 0) e.cdOrb -= dt; if (e.cdBoom > 0) e.cdBoom -= dt;
    if (e.who === "blackout") updKing(e, dt);
    else if (e.kind === "cage") updCage(e, dt);
    else if (e.kind === "boss") {
      if (e.t > BOSS_STAY_NOW) { e.y -= 90 * dt; if (e.y < -90) { e.dead = true; rain = []; say(L("대장이 도망갔어요")); } }
      else if (e.y < bossHoverY()) e.y += e.vy * dt; else { const lo = FW > 400 ? Math.min(FW / 2, 170 / scale + 90) : 70, hi = FW - 70; e.x = (lo + hi) / 2 + Math.sin(e.t * (bossAct(e.who) === "typhoon" ? 1.5 : 0.9)) * (hi - lo) / 2; }   // 12-07 10th review: pad boss crown sat on the Super gauge (top-left)
      e.shot -= dt;
      // 비는 두 줄기만, 천천히. 가운데는 늘 비워 둔다.
      if (e.shot <= 0 && e.y >= bossHoverY() - 1 && e.t <= BOSS_STAY_NOW) {
        e.shot = Math.max(1.1, 1.8 - wave * 0.02) / Math.max(0.75, tune.speed) * (e.hp < e.max * 0.5 ? 0.7 : 1);   // 12-09 체력 절반 아래면 화나서 더 자주
        if (bossAct(e.who) === "snowking") { for (const k of [-1, 0, 1]) if (rain.length < 30) rain.push({ x: e.x + k * 44, y: e.y + 44, vx: 0, vy: 92 * tune.speed, art: "flake", sway: rnd(0, 6), bx: e.x + k * 44 }); e.shot *= 1.25; }      // 눈송이는 느리지만 좌우로 흔들린다
        else if (bossAct(e.who) === "squirrel") { e.wind = SQ.wind; e.shot *= SQ.every; }     // 몸을 흔드는 예고 뒤에 던진다(아래)
        else if (bossAct(e.who) === "typhoon") { if (enemies.filter(m => m.kind === "tornado").length < 3) { const mh = Math.max(1, Math.round(enemyHp(wave) * tune.hp * 0.6), powerHp(POWER_HP.k * 0.5)); enemies.push({ kind: "tornado", x: e.x, y: e.y + 40, r: 19, hp: mh, max: mh, vy: 70 * tune.speed, vx: (Math.random() < 0.5 ? -1 : 1) * 105 * tune.speed, t: 0 }); } e.shot *= 1.5; }   // 회오리 부하를 내보낸다
        else for (const k of [-1, 1]) if (rain.length < 30) rain.push({ x: e.x + k * 34, y: e.y + 40, vx: k * 22, vy: 118 * tune.speed });
      }
      if (e.wind > 0 && (e.wind -= dt) <= 0 && e.t <= BOSS_STAY_NOW) squirrelThrow(e);
    } else {
      e.y += e.vy * dt;
      if (e.kind === "zig") e.x = Math.min(FW - 24, Math.max(24, e.bx + Math.sin(e.t * 2.6) * 70));
      if (e.kind === "tornado") { e.x += e.vx * dt; if (e.x < 24) { e.x = 24; e.vx = Math.abs(e.vx); } else if (e.x > FW - 24) { e.x = FW - 24; e.vx = -Math.abs(e.vx); } }
      if (e.kind === "dryer") { if (e.ph === 0 && e.y >= e.stopY) { e.ph = 1; e.vy = 0; e.hold = 1.1; } else if (e.ph === 1 && (e.hold -= dt) <= 0) { e.ph = 2; e.vy = 290 * tune.speed; } }   // 멈춰서 1.1초 떨고(예고) 아래로 돌진
      if (e.kind === "cat") { e.x += e.vx * dt; e.y = e.by + Math.sin(e.t * 2.2) * 26; if (e.x < -60 || e.x > FW + 60) e.dead = true; }   // 옆으로 가로질러 지나가면 그만
      if (e.kind === "baby") { e.x = Math.min(FW - 16, Math.max(16, e.x + e.vx * dt)); e.vx *= Math.max(0, 1 - dt * 2.5); }
      if (e.kind === "cloud" || e.kind === "gift") e.x += Math.sin(e.t * 1.7) * 10 * dt;
      if (e.kind === "mini") { e.x = clamp(e.bx + Math.sin(e.t * 2.2) * 18, 16, FW - 16); if (miniSafe && e.y > player.y - 150) { e.dead = true; FX.sparkleBurst(e.x, e.y, 3, ["#ffffff", "#cfe6ff"]); } }   // 12-23 6살 이하 칸: 꼬마 구름은 비행기에 닿기 전에 퐁 흩어진다(부딪힐 일이 없다)
      if (e.y > FH + 40) e.dead = true;                // 지나간 적은 해가 없다
    }
    if (e.kind !== "meteor") for (const b of bullets) {
      if (b.dead || b.hitT > 0) continue;
      const rr = e.r + (b.beam ? 7 : b.kind === "missile" ? 6 : 4);
      if ((b.x - e.x) ** 2 + (b.y - e.y) ** 2 > rr * rr) continue;
      if (b.kind === "missile") { b.dead = true; explode(b.x, b.y, b.splash, b.dmg, e); S.play("missileHit", level); if (e.dead) break; continue; }
      damage(e, b.dmg);
      FX.hit(b.x, b.y - 4, b.home ? "#fff3a8" : (SHOT_LOOK[b.art] || SHOT_LOOK.pellet).c, b.pierce ? 2 : 1);
      if (!e.dead) S.play(e.kind === "boss" ? "bossHit" : "hit");
      if (b.pierce) b.hitT = 0.12; else b.dead = true;
      if (e.dead) break;
    }
    if (!e.dead && e.kind === "mini" && player.inv <= 0 && !gate && (player.x - e.x) ** 2 + (player.y - e.y) ** 2 < (e.r + 14) ** 2) bumpMini(e);   // 12-08 대표님 "부딪혀도 마이너스가 없어": 꼬마에 부딪히면 콤보가 끊기고 점수 없음, 3번째엔 하트 -1
    if (!e.dead && e.kind !== "gift" && e.kind !== "mini" && e.kind !== "cage" && player.inv <= 0 && !gateHidden(e) && (player.x - e.x) ** 2 + (player.y - e.y) ** 2 < (e.r + 12) ** 2) { hurt(e.x);   /* 12-08: 다친 뒤 깜빡이는 동안엔 몸통 박치기로 적을 잡지 못하고 그냥 지나간다 */ if (e.kind !== "boss") { e.dead = true; FX.kill(e.x, e.y, e.r, { silentCombo: true }); } }
  }
  arms(dt, W());
  for (const r of rain) {
    if (r.dead) continue;
    if (r.warn > 0) { if ((r.warn -= dt) <= 0) { acornSplit(r); continue; } }      // 큰 도토리: 멈춰 번쩍이다 갈라진다
    else { r.x += r.vx * dt; r.y += r.vy * dt; }
    if (r.art === "flake") r.x = r.bx + Math.sin(r.y * 0.035 + r.sway) * 26;
    if (r.spin) r.rot += r.spin * dt;
    if (r.big && r.vy && r.y >= r.burstY) { r.vy = 0; r.warn = SQ.bigWarn; S.play("warn"); }
    const hr = r.big ? 20 : r.spin ? 13 : 15;
    if (r.y > FH + 20) r.dead = true; else if ((player.x - r.x) ** 2 + (player.y - r.y) ** 2 < hr * hr) { r.dead = true; hurt(r.x); }
  }
  if (spill.length) updSpill(dt);
  if (flyers.length) updFlyers(rdt);
  for (const s of snacks) {   // 12-01 둥실 피자 조각: 먹으면 필살기 게이지 조금
    s.t += dt; s.y += s.vy * dt; s.x += Math.sin(s.t * 1.6) * 16 * dt;
    const sd = Math.hypot(player.x - s.x, player.y - s.y);
    if (sd < tune.magnet * 0.8) { s.x += (player.x - s.x) * Math.min(1, dt * 5); s.y += (player.y - s.y) * Math.min(1, dt * 5); }
    if (sd < 30) { s.dead = true; sfx.star(); eatPizza(s); burst(s.x, s.y, "#ffd95a", 6); }
    else if (s.y > FH + 30) s.dead = true;
  }
  if (snacks.length) snacks = snacks.filter(s => !s.dead);
  // 별: 가까이 오면 빨려 온다
  for (const d of drops) {
    d.t += dt; d.y += d.vy * dt;
    const dd = Math.hypot(player.x - d.x, player.y - d.y);
    if (dd < tune.magnet) { d.x += (player.x - d.x) * Math.min(1, dt * 6); d.y += (player.y - d.y) * Math.min(1, dt * 6); }
    if (dd < 26) {
      d.dead = true; sfx.star();
      if (mode === "play" && quizCool <= 0 && !gate) openQuiz();
      else if (mode === "play") { addGauge(15); pops.push({ x: d.x, y: d.y - 20, t: -0.5, w: 46, art: "star" }); }   // 연달아 먹은 별 = 필살기 게이지
    }
    else if (d.y > FH + 30) d.dead = true;
  }
  for (const s of sparks) { s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt; if (!s.shape) s.vy += 260 * dt; }
  for (const c of clouds) { c.y += c.v * dt; if (c.y - c.r > FH) { c.y = -c.r; c.x = rnd(0, FW); } }
  skyY += dt * (42 + Math.min(60, wave * 2));
  for (const w of warns) { w.t -= dt; if (w.t <= 0) { w.dead = true; enemies.push({ kind: "meteor", x: w.x, y: spawnY() - 10, r: 15, hp: 1e9, max: 1e9, vy: 430, t: 0 }); } }
  warns = warns.filter(w => !w.dead);
  for (const p of pops) p.t += dt; pops = pops.filter(p => p.t < 0.3);
  for (const r of rings) r.t += dt; rings = rings.filter(r => r.t < 0.6); if (rings.length > 8) rings.splice(0, rings.length - 8);
  if (flash > 0) flash -= dt;
  // 무기가 셀수록 꼬리에 반짝이가 많이 날린다
  trailT -= dt;
  if (trailT <= 0 && sparks.length < 80) { trailT = 0.14 - level * 0.012; sparks.push({ x: player.x + rnd(-7, 7), y: player.y + 40, vx: rnd(-25, 25), vy: rnd(40, 110), life: rnd(0.35, 0.6), shape: TRAILS[trail].id, color: TRAILS[trail].id === "rainbow" ? ["#ff7a9c", "#ffb24a", "#ffe45c", "#7dffb0", "#6fd3ff", "#b9a2ff"][Math.floor(Math.random() * 6)] : TRAILS[trail].id === "heart" ? "#ff6f9c" : TRAILS[trail].id === "flower" ? "#ffb7e0" : TRAILS[trail].id === "note" ? "#ffffff" : ["#ffe45c", "#ff9ec4", "#6fd3ff", "#7dffb0", "#b9a2ff"][level >= 8 ? Math.floor(Math.random() * 5) : level >= 6 ? 2 : level >= 4 ? 1 : 0] }); }
  bullets = bullets.filter(b => !b.dead); enemies = enemies.filter(e => !e.dead); drops = drops.filter(d => !d.dead);
  rain = rain.filter(r => !r.dead); sparks = sparks.filter(s => s.life > 0);
  if (shake > 0) shake -= dt; if (bannerT > 0) bannerT -= dt;
  if (!demo && !resc) $("dist").textContent = Math.floor(dist) + "m";
}

/* ---------- 12-01 하늘 채우기(판 설정 skyFill) ----------
   13차 심사 "빈 하늘·적 밀도"(+4~5) — 적을 늘리면 7살에게 어려워지므로, 한 번 맞으면 터지고 닿아도 하트가 안 깎이는 구역 꼬마 줄과
   둥실 떠내려오는 피자 조각(먹으면 필살기 게이지 조금)으로 화면을 채운다. 대장전·정답 문 중에는 쉰다. 꼬마는 필살기 게이지를 안 채운다. */
// 12-23 가족판도 꼬마 구름 줄을 켠다(평소 비행의 26~41%가 빈 하늘). edition.js 는 세 파일이 같은 ?v= 로 부르므로 가족판 기본값을 여기에 둔다.
// look: 꼬마 그림 고정(art/baby.webp — 구역별 코드 그림을 안 탄다) · maxFoes: 보통 적이 이만큼 있으면 꼬마 줄을 안 낸다(빈 하늘 채우기 전용) · littleSafe: 6살 이하 칸은 부딪혀도 하트 그대로 · tip: 판마다 처음 한 번 "꼬마 구름을 쏴요!"
const FILL = EDITION.skyFill || (EDITION.id === "family" ? { snacks: [], look: "baby", maxFoes: 3, littleSafe: true, tip: true } : null);
const SKYFILL = !!FILL, SNACK_ART = (FILL && FILL.snacks) || [];
const MINI_LOOK = ["baby", "bubble", "dust", "ember", "spark", "baby", "acorn"];   // 구역마다 다른 꼬마: 천둥 꼬마구름·비누 방울·먼지 뭉치·뜨거운 바람·폭죽 불꽃·폭풍 꼬마·도토리
let fillT = 2, snackT = 4, snacks = [], flyers = [], pizzaTold = false;
// 12-09 대표님 "피자 먹으면 뭐가 되는지 모르겠어": 먹은 피자가 필살기 칸으로 날아가 꽂히고, 칸이 통 튀며 "+12" — 처음 한 번은 말로도
const PIZZA_GAUGE = 12;
function gaugeSpot() {
  const el = $("ultFill"), bar = $("ultBar");
  if (el && bar && !bar.hidden && !bar.classList.contains("away")) { const r = el.getBoundingClientRect(); if (r.width) return { x: toField(r.left + Math.min(r.width, 60) * 0.5), y: toFieldY(r.top + r.height / 2) }; }
  return { x: 60, y: hudY() + 14 };
}
function eatPizza(s) {
  const can = mode === "play" && !FX.ultActive() && ultOn() && !ultStar && gauge < ULT_RULES.gaugeMax;
  flyers.push({ x: s.x, y: s.y, sx: s.x, sy: s.y, t: 0, art: s.art, give: can });
  if (!pizzaTold && can) { pizzaTold = true; FX.callout(EN ? "Pizza fills your SUPER!" : "피자를 먹으면 필살기가 차요!", 4, "#ffd95a", 2.2, !!gate); }   // 12-11 review: with a gate open the tip goes under the answer bubbles, not over the formula
}
function updFlyers(rdt) {
  for (const f of flyers) {
    f.t += rdt; const k = Math.min(1, f.t / 0.5), e = k * k, T = gaugeSpot();
    f.x = f.sx + (T.x - f.sx) * e; f.y = f.sy + (T.y - f.sy) * e - Math.sin(k * Math.PI) * 60;
    if (k >= 1 && !f.done) {
      f.done = true;
      if (f.give) { addGauge(PIZZA_GAUGE); const b = $("ultBar"); if (b) { b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump"); } S.play("ultStarGet"); }
      FX.sparkleBurst(T.x, T.y, 8, ["#ffd95a", "#ffb24a", "#ffffff"]);
      pops.push({ x: T.x + 46, y: T.y + 4, t: -0.5, w: 0, txt: f.give ? "+" + PIZZA_GAUGE : (ultStar || gauge >= ULT_RULES.gaugeMax ? (EN ? "FULL" : "가득") : "") });
    }
  }
  if (flyers.length) flyers = flyers.filter(f => !f.done);
}
function drawFlyers() {
  for (const f of flyers) { const k = Math.min(1, f.t / 0.5), w = 40 * (1 - k * 0.45); ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.t * 9); sprite(f.art, 0, 0, w); ctx.restore(); }
}
function skyFill(dt) {
  if (enemies.some(e => e.kind === "boss") || isBossWave(wave)) return;
  if (demo && !EDITION.skyFill) return;   // 12-23 가족판 기본값은 시작 화면 미리보기에는 안 쓴다(첫 화면 그대로)
  if (!demo && wave < 2) return;   // 12-04 "초반에 적이 너무 많이": 꼬마 줄은 2파도부터, 6파도 전엔 뜸하게
  let minis = 0; for (const e of enemies) if (e.kind === "mini") minis++;
  if (FILL.maxFoes && enemies.length <= 1 && !queue.length) fillT = Math.min(fillT, 0.3);   // 12-23 하늘이 (거의) 비면 다음 꼬마 줄을 당긴다
  if ((fillT -= dt) <= 0) {
    fillT = (fightOf() ? rnd(fightOf().fill[0], fightOf().fill[1]) : rnd(1.3, 2.1)) * 0.7 + (wave < 3 ? 1.2 : wave < 4 ? 0.5 : 0.2);   // 12-08 store blind "few enemies, weak shooting": from wave 3 rows come at full pace (waves 1-2 stay calm, 12-04)   // 12-11 density: base gap x0.7
    // 12-11 density: blind review "too few enemies/bullets". Mini rows grow 3/4 -> 4-6 and come as formations (stair / flat row with a gap / V),
    // each mini has ~0.6x HP so the whole row takes the same total damage to clear as the old row (pops in 1-2 volleys). Caps 9/11 -> 16/20 total incl. the new row.
    const busy = !demo && wave >= 4, rowN = busy ? 6 : wave >= 3 ? 5 : 4;   // 12-08 대표님 "부딪히면 손해 → 조금 어려워": 붐비는 줄은 4파도부터
    if (FILL.maxFoes && enemies.length - minis >= (miniSafe ? 1 : FILL.maxFoes)) fillT = 0.5;   // 12-23 보통 적이 넉넉하면 쉬고 0.5초 뒤 다시 본다
    else if (enemies.length + rowN <= (busy ? 20 : 16) && minis + rowN <= (busy ? 14 : 11)) {   // 12-11 density: hard cap incl. the new row (phones)
      if (FILL.tip && !fillTold && !demo) { fillTold = true; FX.callout(EN ? "Shoot the baby clouds!" : "꼬마 구름을 쏴요!", 4, "#bfe6ff", 1.5, true); }   // 12-23 먹는 것으로 오해하지 않게
      const look = FILL.look || MINI_LOOK[Math.min(zone, MINI_LOOK.length - 1)], hp0 = Math.max(1, Math.ceil(enemyHp(wave) * tune.hp * 0.3), powerHp(0.035)), hp = Math.max(1, Math.round(hp0 * 0.6 * 2) / 2);
      const shape = Math.random(), dir = Math.random() < 0.5 ? -1 : 1, sp = 0.12, half = (rowN - 1) / 2;
      // 12-11 density: formation width stays <= ~0.6 of the screen so there is always open sky to dodge into; flat rows also leave one hole.
      const x0 = shape < 0.4 ? rnd(0.15, 0.85) : rnd(0.12 + half * sp, 0.88 - half * sp), hole = shape >= 0.4 && shape < 0.7 ? Math.floor(rnd(0, rowN)) : -1;
      for (let i = 0; i < rowN; i++) {
        if (i === hole) continue;
        const fx = shape < 0.4 ? x0 + dir * i * 0.09 : x0 + (i - half) * sp, fy = shape < 0.4 ? i * 34 : shape < 0.7 ? 0 : Math.abs(i - half) * 30;
        const x = 26 + clamp(fx, 0.04, 0.96) * (FW - 52); enemies.push({ kind: "mini", look, x, bx: x, y: spawnY() - fy, r: 14, hp, max: hp, vy: 78, t: shape < 0.4 ? i * 0.6 : 0 });
      }
    }
  }
  if (SNACK_ART.length && (snackT -= dt) <= 0) {
    // 12-08 store blind "first screens look empty" (enemy count stays low on purpose, 12-04): early waves get an arc of 3 pizza slices, more often
    const early = wave <= 2, n = early ? 3 : 1, x0 = rnd(80, FW - 80), art = SNACK_ART[Math.floor(Math.random() * SNACK_ART.length)];
    snackT = early ? rnd(4.5, 6.5) : rnd(9, 13);
    for (let i = 0; i < n; i++) snacks.push({ x: clamp(x0 + (i - (n - 1) / 2) * 46, 30, FW - 30), y: spawnY() - Math.abs(i - (n - 1) / 2) * 28, vy: 58, t: rnd(0, 6), art });
  }
}
function drawMini(e, hit) {
  const x = e.x, y = e.y + Math.sin(e.t * 4) * 2, L = e.look;
  ctx.fillStyle = "rgba(24,30,84,.55)"; ctx.beginPath(); ctx.arc(x, y + 3, 19, 0, 7); ctx.fill();   // 14차: 흰 구름 위에서 안 보임 → 짙은 그림자 원   // 12-11 density: shadow .42 -> .55 for contrast
  if (L === "baby" || L === "acorn") { ctx.save(); ctx.translate(x, y); if (L === "acorn") ctx.rotate(e.t * 2); const ok = sprite(L, 0, 0, L === "acorn" ? 28 : 34, hit); ctx.restore(); if (ok) return; }
  if (L === "bubble") {
    ctx.fillStyle = hit ? "rgba(255,255,255,.9)" : "rgba(170,235,255,.45)"; ctx.beginPath(); ctx.arc(x, y, 14, 0, 7); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.95)"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,.9)"; ctx.beginPath(); ctx.ellipse(x - 5, y - 6, 4, 2.5, -0.6, 0, 7); ctx.fill();
    ctx.fillStyle = "#1c2350"; ctx.beginPath(); ctx.arc(x - 4, y + 1, 1.6, 0, 7); ctx.arc(x + 4, y + 1, 1.6, 0, 7); ctx.fill(); return;
  }
  if (L === "spark") { ctx.drawImage(FX.glow("#ff9ef0"), x - 22, y - 22, 44, 44); ctx.save(); ctx.translate(x, y); ctx.rotate(e.t * 3); star(0, 0, 12, hit ? "#ffffff" : "#ffd0f6"); ctx.restore(); return; }
  puff(x, y, 15, hit ? "#ffffff" : L === "dust" ? "#c9c0b2" : L === "ember" ? "#ffb48a" : "#a9b6e6", "smile");
}

/* ---------- 그리기 ---------- */
function puff(x, y, r, body, face) {
  ctx.fillStyle = body;
  ctx.beginPath();
  for (const [cx, cy, cr] of [[x - r * 0.55, y + r * 0.1, r * 0.62], [x + r * 0.55, y + r * 0.1, r * 0.62], [x, y - r * 0.25, r * 0.78]]) { ctx.moveTo(cx + cr, cy); ctx.arc(cx, cy, cr, 0, Math.PI * 2); }
  ctx.fill();
  if (!face) return;
  ctx.fillStyle = "#1c2350";
  ctx.beginPath(); ctx.arc(x - r * 0.26, y - r * 0.12, r * 0.09, 0, 7); ctx.arc(x + r * 0.26, y - r * 0.12, r * 0.09, 0, 7); ctx.fill();
  ctx.strokeStyle = "#1c2350"; ctx.lineWidth = 2; ctx.lineCap = "round";
  ctx.beginPath();
  if (face === "grump") { ctx.moveTo(x - r * 0.2, y + r * 0.2); ctx.quadraticCurveTo(x, y + r * 0.08, x + r * 0.2, y + r * 0.2); ctx.moveTo(x - r * 0.42, y - r * 0.34); ctx.lineTo(x - r * 0.14, y - r * 0.24); ctx.moveTo(x + r * 0.42, y - r * 0.34); ctx.lineTo(x + r * 0.14, y - r * 0.24); }
  else { ctx.moveTo(x - r * 0.18, y + r * 0.1); ctx.quadraticCurveTo(x, y + r * 0.28, x + r * 0.18, y + r * 0.1); }
  ctx.stroke();
}
function star(x, y, r, color) {
  ctx.fillStyle = color; ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.46 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath(); ctx.fill();
}
function drawPlane() {
  const w = W();
  if (!FX.OFF.plane) FX.engineGlow(player.x, player.y);         // 세 겹 엔진 불꽃(깜빡일 때도 남겨 비행기 자리가 보이게)
  if (!FX.OFF.plane) FX.muzzleAura(player.x, player.y - 34, level, weaponColor());   // 총구 기운: 4단계 구슬 → 8단계 도는 빛갈래(비행기 뒤)
  // 다친 뒤 무적 깜빡임: 사라지지 않고 반투명으로(아이가 비행기를 놓치지 않게)
  const dying = mode === "dying", pf = dying ? 0.25 : FX.planeFlash;   // 12-23 마지막 하트를 잃은 멈칫 동안은 하얗게
  const blink = !dying && player.inv > 0 && !FX.ultActive() && FX.planeFlash <= 0 && Math.floor(player.inv * 12) % 2;
  ctx.save(); ctx.translate(player.x, player.y); if (blink) ctx.globalAlpha = 0.35;
  if (w.aura) { ctx.save(); ctx.rotate(clock * 1.8); ctx.drawImage(aura, -52, -50, 104, 104); ctx.restore(); }
  if (w.helpers) for (const k of [-1, 1]) sprite("helper", k * 48, 12 + Math.sin(clock * 4 + k) * 3, 30);       // 양옆 호위기
  const sq = FX.squash;                                                                                         // 발사 반동(그림만 살짝 눌림)
  ctx.save(); ctx.translate(0, sq.dy); ctx.rotate(player.tilt * 0.2); ctx.scale((1 - Math.abs(player.tilt) * 0.16) * sq.sx, sq.sy);   // 기울 때 살짝 좁아져 몸을 트는 느낌
  const PS = EDITION.pilotScale || 1;   // 11-30 판마다 조종사 그림 크기(강아지 비행기는 옆으로 넓어 1.3배)
  const dk = EDITION.pilotDark === false ? null : DARK[PILOTS[pilot].art]; if (dk && !FX.OFF.plane) {   // 11-30 판 설정 pilotDark:false = 짙은 테 없이(강아지 비행기는 크림 테가 이미 있음)
   const im = ART[PILOTS[pilot].art], hw = 64 * PS, hh = hw * im.height / im.width; ctx.drawImage(dk, -hw / 2, -hh / 2, hw, hh); }   // 짙은 테: 흰 빛 속에서도 비행기가 보이게
  const ZW = window.ZIZZAN && window.ZIZZAN.wear, PIM = ART[PILOTS[pilot].art], PW = 56 * PS, PH = PIM ? PW * PIM.height / PIM.width : 0;   // 12-07 ZIZZAN app: Closet outfit on the pilot pup
  if (ZW && PIM) ZW(ctx, PIM, -PW / 2, -PH / 2, PW, PH, "back");
  if (!sprite(PILOTS[pilot].art, 0, 0, 56 * PS)) { ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.ellipse(0, 0, 10, 24, 0, 0, 7); ctx.fill(); ctx.fillStyle = "#ff8fb4"; ctx.fillRect(-30, 4, 60, 9); }
  if (ZW && PIM) ZW(ctx, PIM, -PW / 2, -PH / 2, PW, PH, "front");
  if (pf > 0 && WHITE[PILOTS[pilot].art]) { ctx.globalAlpha = Math.min(1, pf * 4); sprite(PILOTS[pilot].art, 0, 0, 56 * PS * (1 + pf * 0.5), true); ctx.globalAlpha = 1; }
  const GUNS = EDITION.pilotGuns !== false;   // 11-30 망토 영웅 판은 날개가 없어 날개 위 기관총 그림을 뺀다(탄은 그대로)
  if (GUNS && w.guns >= 2) for (const k of [-1, 1]) sprite("gun", k * 17, 2, 15);                                     // 날개 위 기관총
  if (GUNS && w.guns >= 4) for (const k of [-1, 1]) sprite("gun", k * 25, 7, 13);
  ctx.restore();
  if (shield > 0 && mode !== "over") { ctx.drawImage(bubble, -46, -44, 92, 92); if (shield > 1) { ctx.globalAlpha = 0.7; ctx.drawImage(bubble, -54, -52, 108, 108); ctx.globalAlpha = 1; } }
  ctx.restore();
}
let paneled = false;
function render() {
  FX.setBossGold(bossMood > 0.3);
  if (FX.setHideCombo) FX.setHideCombo(!!gate || warns.length > 0 || mode === "quiz" || (comboHeld && enemies.some(e => e.kind === "boss")));   /* 12-23 대장만 있을 때는 멈춘 콤보 숫자가 대장 얼굴을 가리지 않게 숨긴다 */   /* 12-07 overlap check: the danger "!" sat under "10 combo" -> combo steps away while a warning is up */ { const pn = mode === "quiz" || mode === "pause"; if (pn !== paneled) { paneled = pn; document.body.classList.toggle("paneled", pn); } } if (mode === "over") FX.clearCallout();   // 14차: 끝난 뒤 필살기 끝 칭찬(All gone!)이 끝 화면 뒤로   // 14차: 창 뒤로 HUD(Super 게이지) 비침
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (bg) ctx.drawImage(bg, 0, 0);
  // 카메라: 흔들림(cam.x/y) + 살짝 당겨 보기(cam.z, 놀이판 가운데 기준)
  const k = scale * dpr, cz = FX.cam.z, cx = FW / 2, cy = FH / 2;
  ctx.setTransform(k * cz, 0, 0, k * cz, offX * dpr + k * (cx * (1 - cz) + FX.cam.x), k * (cy * (1 - cz) + FX.cam.y));
  // 12-25 화면 품질: 하늘·구역 색·밤·폭풍을 화면 끝까지 한 번에 칠한다(옆 띠 어둠은 sky() 가 구워 둠, 흰 이음선 없음)
  const side = offX > 4 ? offX / scale + 30 : 0; FX.setSide(offX > 4 ? offX / scale : 0);
  ctx.save(); ctx.beginPath(); ctx.rect(-side, 0, FW + side * 2, FH); ctx.clip();
  // 하늘(남색 덧칠을 미리 구운 그림): 보통 0.24 · 7~8단계 0.32 · 대장전 0.36
  const tile = sky(FX.OFF.tint ? 0 : isBossWave(wave) && enemies.length ? 0.36 : level >= 7 ? 0.32 : 0.24);
  if (tile) {
    const mid = tile.width - skySide * 2, th = FW * tile.height / mid, ex = 12 + skySide * (FW + 24) / mid;
    for (let y = (skyY % th) - th; y < FH + 12; y += th) ctx.drawImage(tile, -ex, y, FW + ex * 2, th + 0.5);
  }
  else { ctx.fillStyle = "#2a4f8f"; ctx.fillRect(-side - 12, 0, FW + side * 2 + 24, FH); ctx.globalAlpha = 0.16; for (const c of clouds) puff(c.x, c.y, c.r, "#ffffff"); ctx.globalAlpha = 1; }
  drawZoneTint(side);                                   // 구역 하늘 색(11-29)
  FX.drawBack(42 + Math.min(60, (wave || 0) * 2), lastRdt, resc ? 0.35 : 1 - 0.6 * bossMood);     // 흐르는 구름 두 층 + 빠를 때 속도선
  FX.drawDim();                                         // 필살기 동안 하늘만 어둡게(12-25 적·대장보다 먼저 칠해 대장이 제 색으로 보이게)
  for (const s of snacks) { ctx.globalAlpha = 0.8; ctx.fillStyle = "rgba(255,170,40,.4)"; ctx.beginPath(); ctx.arc(s.x, s.y, 16, 0, 7); ctx.fill(); ctx.strokeStyle = "rgba(120,50,10,.6)"; ctx.lineWidth = 2; ctx.stroke();   // 12-04 대표님 "피자 때문에 잘 안 보여": 작게·드물게·살짝 투명   // 14차: 흰 구름 위 대비
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(Math.sin(s.t * 2) * 0.25); sprite(s.art, 0, 0, 24); ctx.restore(); ctx.globalAlpha = 1; }
  for (const d of drops) { ctx.fillStyle = "rgba(255,240,150,.38)"; ctx.beginPath(); ctx.arc(d.x, d.y, 24 + Math.sin(d.t * 6) * 3, 0, 7); ctx.fill(); if (!sprite("star", d.x, d.y, 38)) star(d.x, d.y, 15, "#ffd95a"); }
  for (const e of enemies) {
    const hit = e.flash > 0 && mode !== "over" && mode !== "dying";   // 12-05 3rd review: 끝 화면 뒤 적이 번쩍임(하얀 실루엣) 그대로 멈춤
    ctx.globalAlpha = (e.age || 0) < 0.3 ? Math.max(0, (e.age || 0) / 0.3) : 1;
    if (e.kind !== "boss" && e.y < hudBottom + 44) ctx.globalAlpha *= 0.3;   // 12-06 6th review: Super 게이지 줄(HUD+36)까지 흐리게
    if (gateHidden(e)) ctx.globalAlpha *= 0.22;   /* 12-12: fixed question-block zone (was: everything above the falling bubble row, which reached the pup); hidden enemies cannot touch the pup */   // 12-05 4th review "적이 문제 칸·답 방울 위에 겹침": 문이 떠 있는 동안 문제 칸 높이의 적은 흐리게   // 12-05 3rd review "적 구름이 위 HUD 위로": 표시줄 뒤에선 흐리게   // 막 나온 적은 0.3초 동안 스르르 나타난다(HUD 바로 아래에서 툭 튀어나오지 않게)
    const bob = Math.sin(e.t * 3) * 1.5;                 // 살짝 둥실거린다
    if (e.who === "blackout") drawKing(e, bob, hit);
    else if (e.kind === "cage") drawCage(e, hit);
    else if (e.kind === "boss" && e.wind > 0) {               // 다람쥐 두목 예고: 몸을 흔들고 도토리를 들어 올린다(빛 + 점점 커짐)
      const k = 1 - e.wind / SQ.wind, wx = e.x + Math.sin(e.wind * 60) * 5, art = bossInfo(e.who).shot || "acorn";
      if (!bossSprite(bossArt(e.who), wx, e.y + bob, bossInfo(e.who).size || 160, hit)) puff(wx, e.y, e.r, "#8a5a3a", "grump");
      ctx.drawImage(FX.glow("#ffd36b"), e.x - 30, e.y + 10, 60, 60); sprite(art, e.x, e.y + 40 - k * 6, 12 + k * 14);
      ctx.fillStyle = "rgba(0,0,0,.4)"; ctx.fillRect(e.x - 50, e.y + 84, 100, 8); ctx.fillStyle = "#ff7a9c"; ctx.fillRect(e.x - 50, e.y + 84, 100 * Math.max(0, e.hp / e.max), 8);
    }
    else if (e.kind === "boss") { if (!bossSprite(bossArt(e.who || "boss"), e.x, e.y + bob, bossInfo(e.who).size || (e.who === "boss" || !e.who ? 176 : 160), hit)) puff(e.x, e.y, e.r, hit ? "#ffffff" : "#4a4f7c", "grump"); bossBar(e); }
    else if (e.kind === "tornado" && sprite("tornado", e.x + Math.sin(e.t * 14) * 1.5, e.y, 46, hit)) {}
    else if (e.kind === "hail" && sprite("hail", e.x, e.y + bob, 76, hit)) {}
    else if (e.kind === "baby" && (FILL && FILL.look === "baby" && FX.drawDanger(e.x, e.y, 31), sprite("baby", e.x, e.y, 36, hit))) {}   // 12-23 가족판 꼬마 줄이 같은 그림을 쓴다 → 우박에서 갈라져 나온 꼬마(닿으면 하트 -1)는 적 탄과 같은 빨간 위험 고리로 구별
    else if (e.kind === "dryer") { if (e.ph === 1) dashLane(e.x, e.y + 34, e.t); /* 12-05 2nd review "정체 모를 검은 고리": 빈 고리 둘 → 돌진할 길 */ if (!sprite("dryer", e.x + (e.ph === 1 ? Math.sin(e.t * 40) * 2.5 : 0), e.y + (e.ph === 0 ? bob : 0), 64, hit)) puff(e.x, e.y, e.r, hit ? "#ffffff" : "#f3c9a8", "grump"); }
    else if (e.kind === "cat") { ctx.save(); ctx.translate(e.x, e.y); if (e.vx < 0) ctx.scale(-1, 1); const ok = sprite("cat", 0, 0, 74, hit); ctx.restore(); if (!ok) puff(e.x, e.y, e.r, hit ? "#ffffff" : "#b59cff", "smile"); }
    else if (e.kind === "tornado" || e.kind === "hail" || e.kind === "baby") puff(e.x, e.y, e.r, hit ? "#ffffff" : "#bcd3ee", "grump");
    else if (e.kind === "mini") drawMini(e, hit);
    else if (e.kind === "meteor") continue;               // 별똥별은 적 탄과 함께 맨 위쪽에 그린다(효과에 가리지 않게)
    else if (e.kind === "gift" && sprite("gift", e.x, e.y + 24 + bob, 44, hit)) {}
    else if (e.kind === "bolt" && sprite("bolt", e.x, e.y, 36, hit)) {}
    else if ((e.kind === "cloud" || e.kind === "zig") && sprite(resc && ART.shade && e.kind === "cloud" ? "shade" : e.kind, e.x, e.y + bob, e.kind === "zig" ? 60 : 68, hit)) {}
    else if (e.kind === "gift") { ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(e.x, e.y + e.r); ctx.lineTo(e.x, e.y + e.r + 16); ctx.stroke(); ctx.fillStyle = hit ? "#ffffff" : "#ff9ec4"; ctx.beginPath(); ctx.ellipse(e.x, e.y, e.r * 0.86, e.r, 0, 0, 7); ctx.fill(); star(e.x, e.y, 10, "#ffd95a"); }
    else if (e.kind === "bolt") { ctx.fillStyle = hit ? "#ffffff" : "#ffe45c"; ctx.beginPath(); ctx.moveTo(e.x + 4, e.y - 18); ctx.lineTo(e.x - 10, e.y + 2); ctx.lineTo(e.x - 1, e.y + 2); ctx.lineTo(e.x - 5, e.y + 18); ctx.lineTo(e.x + 10, e.y - 3); ctx.lineTo(e.x + 1, e.y - 3); ctx.closePath(); ctx.fill(); }
    else puff(e.x, e.y, e.r, hit ? "#ffffff" : e.kind === "zig" ? "#b9a2ff" : "#8f9bd6", e.kind === "zig" ? "smile" : "grump");
  }
  ctx.globalAlpha = 1;
  // 미사일 연기 꼬리
  if (smoke.length && mode !== "over" && !forkOpen()) { ctx.fillStyle = "#eef2ff"; for (const s of smoke) { const k = s.t / 0.5; ctx.globalAlpha = (1 - k) * 0.6; ctx.beginPath(); ctx.arc(s.x, s.y, 3.5 + k * 11, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; }
  // 레이저 줄기(미리 그려 둔 띠를 늘여 붙인다) — 바깥 번짐 + 속 줄기 + 줄기를 타고 오르는 빛 고리 + 총구 빛
  const wNow = (mode !== "start" || demo) && mode !== "over" && !planeGone ? W() : null;   // 12-23 폭발한 비행기는 레이저·구슬도 같이 사라진다
  const hiQ = FX.qualityNow() >= 0.6;
  // 12-25 무기 고르기 창 아랫변 위쪽·결과 창 뒤에서는 내 탄을 그리지 않는다(그림만, 탄 목록·판정은 그대로)
  const shotTop = mode === "over" ? 1e9 : forkOpen() ? $("fork").getBoundingClientRect().bottom / scale + 20 : -1e9;
  if (wNow && wNow.laser && !(mode === "quiz" && !$("fork").hidden)) {   // 12-05 4th review: 무기 고르는 창 뒤로 고르기 전 레이저가 보이던 것
    const L = wNow.laser, tex = BEAM[L.color] || BEAM.pink, flick = 0.82 + Math.sin(clock * 40) * 0.12, hx = beamHex[L.color] || "#ff60aa";
    for (const b of L.beams) {
      // 굵기가 1초에 10번 ±15% 꿈틀거린다. 어두운 받침 → 바깥 번짐 → 속 줄기 → 단단한 흰 심(단계가 높을수록 굵게)
      const cw = calmUser ? 0.62 : EDITION.calmFx ? 0.8 : 1, ca = calmUser ? 0.5 : EDITION.calmFx ? 0.72 : 1;   // 차분한 광선: 굵기·밝기
      const g = beamGeo(b), len = (g.oy + 20) / Math.max(0.3, -g.sy), half = cw * L.w * (1.1 + Math.sin(clock * 62.8 + b[1]) * (cw < 1 ? 0.06 : 0.15));
      ctx.save(); ctx.translate(g.ox, g.oy); ctx.rotate(g.a);
      if (hiQ && cw === 1) { ctx.globalAlpha = 1; ctx.drawImage(FX.darkStrip, -half * 2.6, -len, half * 5.2, len); }
      if (hiQ) { ctx.globalAlpha = 0.32 * ca * ca; ctx.drawImage(tex, -half * 2.2, -len, half * 4.4, len); }
      ctx.globalAlpha = (cw < 1 ? 0.8 : flick) * ca; ctx.drawImage(tex, -half, -len, half * 2, len);
      ctx.globalAlpha = 1; ctx.fillStyle = "#ffffff"; const core = Math.max(2.5, L.w * 0.32); ctx.fillRect(-core / 2, -len, core, len);
      ctx.globalAlpha = 0.7; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.6;
      if (hiQ && cw === 1) for (let i = 0; i < 4; i++) { const yy = -((clock * 520 + i * len / 4) % len); ctx.beginPath(); ctx.ellipse(0, yy, half * 1.3, half * 0.35, 0, 0, 7); ctx.stroke(); }
      ctx.globalAlpha = 1; const mz = L.w * (hiQ ? 3.4 : 1.8) + Math.sin(clock * 30) * 3; ctx.drawImage(FX.glow(hx), -mz, -mz, mz * 2, mz * 2);
      ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(0, 0, L.w * 0.6 + Math.sin(clock * 30) * 1.2, 0, 7); ctx.fill();
      ctx.restore();
    }
  }
  for (const b of bullets) {
    if (b.y < shotTop) continue;
    const ba = ctx.globalAlpha = b.y < hudBottom + 8 ? 0.25 : 1;   // 12-25 문제 방울이 떠 있는 동안은 흐리게 하지 않고 꼬리 없는 작은 캡슐로만(방울·문제 글은 탄보다 나중에 그린다)
    // 12-07 10th review: shots drew over the top progress bar
    if (b.kind === "missile") {
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(Math.atan2(b.vy, b.vx) + Math.PI / 2);
      ctx.drawImage(FX.glow("#ff9b3d"), -12, 6, 24, 24);
      ctx.fillStyle = Math.floor(clock * 30) % 2 ? "#ffe45c" : "#ff9b3d"; ctx.beginPath(); ctx.arc(0, 16, 5, 0, 7); ctx.fill();
      ctx.drawImage(missileTex, -8, -18, 16, 36); ctx.restore();
    }
    else if (b.home) {
      // 리본 꼬리: 지난 자리 8개를 이어 점점 가늘게
      if (b.hist && !gate) { ctx.lineCap = "round"; let px = b.x, py = b.y; for (let i = 1; i < 8; i++) { const j = ((b.hi - i) & 7) * 2, qx = b.hist[j], qy = b.hist[j + 1]; if (qx !== qx) break; ctx.globalAlpha = 0.75 * ba * (1 - i / 8); ctx.strokeStyle = i & 1 ? "#ffe45c" : "#ff9ec4"; ctx.lineWidth = 7 * (1 - i / 9); ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(qx, qy); ctx.stroke(); px = qx; py = qy; } ctx.globalAlpha = ba; }
      const hs = EDITION.calmFx || calmUser ? 15 : 20; ctx.drawImage(FX.glow("#ffe45c"), b.x - hs * 0.8, b.y - hs * 0.8, hs * 1.6, hs * 1.6);
      if (!sprite("star", b.x, b.y, hs)) star(b.x, b.y, hs * 0.4, "#fff3a8");
    }
    else {
      // 늘어난 캡슐 탄(흰 심 + 색 몸통 + 바깥 번짐) + 끝이 가늘어지는 리본 꼬리. 12-25 나란한 가운데 탄 사이에 얼룩으로 보이던 사탕·혜성·무지개 그림은 뺐다(그 무기들은 모두 두 줄).
      const look = SHOT_LOOK[b.art] || SHOT_LOOK.pellet, c = b.art === "rainbow" ? RAINBOW4[Math.floor((b.y + b.x) / 24) & 3] : look.c;
      const bs = b.wing ? 0.85 : 1;   // 12-11 density: wing streams a bit smaller. 12-25: center 1.18 -> 1 (shots merged into one light pillar)
      if (!FX.OFF.bglow) { if (hiQ && !gate) { const im = FX.bullet(c, look.tl); ctx.drawImage(im, b.x - 16 * bs, b.y - 32 * bs, 32 * bs, im.height / 2 * bs); } else ctx.drawImage(FX.capsule(c), b.x - 9 * bs, b.y - 20 * bs, 18 * bs, 32 * bs); }   // 꼬리+캡슐 한 장(느린 기기·문제 중에는 꼬리 없이)
    }
  }
  ctx.globalAlpha = 1;
  for (const m of bombs) { if (m.y < shotTop) continue; ctx.drawImage(FX.glow("#ffd23a"), m.x - 22, m.y - 22, 44, 44); ctx.save(); ctx.translate(m.x, m.y); ctx.rotate(m.t * 5); ctx.drawImage(bombTex, -15, -16, 30, 32); ctx.restore(); }
  for (const m of booms) {
    if (m.y < shotTop) continue;
    // 잔상 셋 + 빛
    for (let i = 3; i >= 1; i--) { const tt = Math.max(0, m.t - i * 0.035), th = tt / m.T * Math.PI * 2, gx = player.x + m.k * 58 * Math.sin(th), gy = player.y - 26 - 120 * (1 - Math.cos(th)); ctx.globalAlpha = 0.22 * (4 - i) / 3; ctx.save(); ctx.translate(gx, gy); ctx.rotate(tt * 16 * m.k); ctx.drawImage(boomTex, -15, -15, 30, 30); ctx.restore(); }
    ctx.globalAlpha = 1; ctx.drawImage(FX.glow("#ffb24a"), m.x - 24, m.y - 24, 48, 48);
    ctx.save(); ctx.translate(m.x, m.y); ctx.rotate(m.t * 16 * m.k); ctx.drawImage(boomTex, -17, -17, 34, 34); ctx.restore();
  }
  // 번개: 넓은 번짐 + 굵은 파란 띠 + 가는 흰 줄
  if (mode !== "over" && !forkOpen()) for (const z of zaps) {
    const fl = Math.floor(clock * 20) & 1, pts = fl ? z.echo : z.pts;
    ctx.globalAlpha = Math.min(1, z.t / 0.1) * (fl ? 0.75 : 1); ctx.lineJoin = "round"; ctx.lineCap = "round";
    ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.strokeStyle = "rgba(30,8,60,.35)"; ctx.lineWidth = z.big ? 26 : 20; ctx.stroke();                 // 어두운 받침
    ctx.strokeStyle = "rgba(0,245,255,.35)"; ctx.lineWidth = z.big ? 20 : 15; ctx.stroke();
    ctx.strokeStyle = "#00f5ff"; ctx.lineWidth = z.big ? 9 : 7; ctx.stroke();
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = z.big ? 4 : 3; ctx.stroke();
  } ctx.globalAlpha = 1;
  for (const s of sparks) {
    ctx.globalAlpha = Math.min(1, s.life * 3); ctx.fillStyle = s.color;
    if (s.shape === "heart") { ctx.beginPath(); ctx.moveTo(s.x, s.y + 5); ctx.bezierCurveTo(s.x - 9, s.y - 2, s.x - 4, s.y - 8, s.x, s.y - 3); ctx.bezierCurveTo(s.x + 4, s.y - 8, s.x + 9, s.y - 2, s.x, s.y + 5); ctx.fill(); }
    else if (s.shape === "star") star(s.x, s.y, 6, s.color);
    else if (s.shape === "flower") { ctx.beginPath(); for (let i = 0; i < 5; i++) { const a = i * 1.2566; ctx.moveTo(s.x + Math.cos(a) * 3.5 + 3, s.y + Math.sin(a) * 3.5); ctx.arc(s.x + Math.cos(a) * 3.5, s.y + Math.sin(a) * 3.5, 3, 0, 7); } ctx.fill(); ctx.fillStyle = "#ffe45c"; ctx.beginPath(); ctx.arc(s.x, s.y, 2.2, 0, 7); ctx.fill(); }
    else if (s.shape === "note") { ctx.font = "900 15px PlayNunito, PlayRound, 'Pretendard Variable', system-ui, sans-serif"; ctx.textAlign = "center"; ctx.fillText("♪", s.x, s.y + 5); }
    else if (s.shape === "rainbow") { ctx.beginPath(); ctx.arc(s.x, s.y, 4.5, 0, 7); ctx.fill(); }
    else ctx.drawImage(FX.dot(s.color), s.x - 4, s.y - 4, 8, 8);
  } ctx.globalAlpha = 1;
  for (const p of pops) { if (p.txt !== undefined) { if (p.txt) { const k = (p.t + 0.5) / 0.8; ctx.globalAlpha = Math.min(1, (1 - k) * 2.5); FX.label(p.txt, p.x, p.y - k * 18, 20, "#ffe45c"); } continue; } if (p.art) { const k = (p.t + 0.5) / 0.8; ctx.globalAlpha = Math.min(1, (1 - k) * 2.5); sprite(p.art, p.x, p.y - k * 50, p.w); continue; } const k = p.t / 0.3; ctx.globalAlpha = 1 - k * k; sprite("pop", p.x, p.y, p.w * (0.45 + k * 0.75)); } ctx.globalAlpha = 1;
  if (flyers.length) drawFlyers();
  FX.drawWorld();                                       // 폭발·불꽃·고리·필살기(적 탄과 비행기 아래)
  for (const s of spill) { if (s.delay > 0) continue; ctx.globalAlpha = Math.min(1, (s.life - s.t) * 2.5, s.t * 8); ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.rot); sprite(s.art, 0, 0, s.w); ctx.restore(); } ctx.globalAlpha = 1;   // 쏟아지는 간식(대장 폭발 위)
  for (const w of warns) {
    if (Math.floor(w.t * 8) % 2) continue;
    ctx.fillStyle = "rgba(255,90,90,.16)"; ctx.fillRect(w.x - 18, 0, 36, FH);
    ctx.fillStyle = "#ff5a5a"; ctx.beginPath(); ctx.arc(w.x, hudBottom + 62, 15, 0, 7); ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.font = "900 22px PlayNunito, PlayRound, 'Pretendard Variable', system-ui, sans-serif"; ctx.textAlign = "center"; ctx.fillText("!", w.x, hudBottom + 70);   // 12-06 7th review: 경고 "!"가 진행바·Super 게이지 위에 겹치던 것
  }
  if (palNow >= 0 && !planeGone) drawPal();
  if ((mode !== "start" || demo) && !planeGone) drawPlane();
  if (wNow && wNow.orb) {
    ctx.lineCap = "round";
    for (let i = 0; i < wNow.orb.n; i++) {
      const a = orbAng + i * Math.PI * 2 / wNow.orb.n;
      if (hiQ) { ctx.globalAlpha = 0.45; ctx.strokeStyle = "#7fe8ff"; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(player.x, player.y, 46, a - 0.85, a); ctx.stroke();     // 구슬 리본 꼬리(느린 기기에서는 뺀다)
        ctx.globalAlpha = 0.8; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(player.x, player.y, 46, a - 0.5, a); ctx.stroke(); ctx.globalAlpha = 1; }
      const ox = player.x + Math.cos(a) * 46, oy = player.y + Math.sin(a) * 46;
      ctx.drawImage(FX.glow("#7fe8ff"), ox - 22, oy - 22, 44, 44); ctx.drawImage(orbTex, ox - 14, oy - 14, 28, 28);
    }
  }
  for (const r of rings) { const k = r.t / 0.6; ctx.globalAlpha = 1 - k; ctx.strokeStyle = r.color || "#ffe45c"; ctx.lineWidth = 7 * (1 - k) + 1; ctx.beginPath(); ctx.arc(r.x, r.y, 20 + k * (r.max || 330), 0, 7); ctx.stroke(); } ctx.globalAlpha = 1;
  drawUltStar();
  if (resc) drawRescueFlyers();
  if (lowT >= 0 && mode === "play") drawLowHeart();
  if (player.stun > 0 && !demo) for (let k = 0; k < 3; k++) { const an = clock * 6 + k * 2.094, sx = player.x + Math.cos(an) * 22, sy = player.y - 52 + Math.sin(an) * 7; if (!sprite("ic_spark", sx, sy, 18)) FX.label("✦", sx, sy, 15, "#fff6a8"); }   // 12-12: dizzy stars over the pup during a gate daze
  // 적 탄·별똥별은 맨 위(비행기·모든 아군 효과 위): 빨강 ↔ 짙은 색으로 깜빡이는 위험 고리(아군 효과는 이 모양·색을 쓰지 않는다)
  for (const r of rain) { if (r.orb) { FX.drawDanger(r.x, r.y, 17); ctx.drawImage(orbShot, r.x - 14, r.y - 14, 28, 28); continue; } FX.drawDanger(r.x, r.y, r.big ? 24 : 14); if (r.spin) { drawAcorn(r); continue; } if (r.art !== "flake") { ctx.fillStyle = "rgba(20,30,80,.55)"; ctx.beginPath(); ctx.arc(r.x, r.y + 1, 11, 0, 7); ctx.fill(); }
    if (r.art === "flake" ? sprite("flake", r.x, r.y, 24) : sprite("drop", r.x, r.y, 20)) continue; ctx.fillStyle = "#9fe2ff"; ctx.beginPath(); ctx.ellipse(r.x, r.y, 5, 8, 0, 0, 7); ctx.fill(); }
  for (const e of enemies) if (e.kind === "meteor") { FX.drawDanger(e.x, e.y - 6, 24); if (!sprite("meteor", e.x, e.y - 12, 36)) { ctx.fillStyle = "#c9762f"; ctx.beginPath(); ctx.arc(e.x, e.y, 15, 0, 7); ctx.fill(); } }
  if (ultStar) FX.label(L("필살기"), ultStar.x, ultStar.y + 40, 15, "#ffe45c");   // 12-25 글자만 적 탄보다 나중에(물방울이 글자를 덮던 것). 별 그림은 적 탄 아래 그대로 — 탄이 숨지 않게
  if (gate) drawGate();
  FX.drawTop();                                         // 가장자리 빛·번쩍임·조종사 띠·강화 띠·콤보·칭찬 한 칸
  drawBossBar(); drawTut();
  // 짧은 알림(보호막·대장 물리침 등): 화면 가운데 아래쪽(위에서 오는 적을 가리지 않게)
  if (bannerT > 0 && mode === "play") { ctx.globalAlpha = Math.min(1, bannerT * 4);   // 12-01 14차 잔상: 끝 화면·창 뒤로 비치지 않게, 흐린 꼬리 짧게
    ctx.font = (bannerBig ? "900 22px" : "800 19px") + " PlayNunito, PlayRound, 'Pretendard Variable', system-ui, sans-serif"; ctx.textAlign = "center"; ctx.lineWidth = 5; ctx.lineJoin = "round"; ctx.strokeStyle = "rgba(16,26,80,.85)"; ctx.fillStyle = bannerBig ? "#ffe45c" : "#ffffff";
    // 11-30 긴 글은 화면 폭에 맞춰 여러 줄로(양옆이 잘리던 것)
    const lines = []; let cur = ""; for (const w of String(banner).split(" ")) { const t = cur ? cur + " " + w : w; if (cur && ctx.measureText(t).width > FW - 28) { lines.push(cur); cur = w; } else cur = t; } if (cur) lines.push(cur);
    const lh = bannerBig ? 27 : 24, y0 = FH * 0.56 - (lines.length - 1) * lh / 2;
    lines.forEach((ln, i) => { ctx.strokeText(ln, FW / 2, y0 + i * lh); ctx.fillText(ln, FW / 2, y0 + i * lh); }); ctx.globalAlpha = 1; }
  ctx.restore();
}

let last = performance.now(), lastRdt = 0, lastFrameAt = 0;
// 한 걸음: 실제 시간 rdt → 효과 엔진이 정한 세계 빠르기(잠깐 멈춤·느린 화면)를 곱해 세계를 움직인다. 비행기는 rdt 로.
function advance(rdt) {
  lastRdt = rdt;
  if (mode === "dying") {   // 12-23 마지막 하트: 0.08초 멈칫(하얀 비행기) → 비행기 자리에서 큰 폭발·비행기 사라짐 → 0.35초 lose → 0.9초 결과판
    const t0 = dieT; dieT += rdt;
    if (t0 < 0.08 && dieT >= 0.08) { planeGone = true; FX.blast(player.x, player.y, 74, "#ffcf5a", 0.5); FX.ring(player.x, player.y, 190, "#ffffff", 0.5, 7, 20, 0.05); FX.sparkleBurst(player.x, player.y, 14, ["#ffd95a", "#ff9ec4", "#ffffff"]); S.play("planeBoom"); }
    if (t0 < 0.35 && dieT >= 0.35) S.play("lose");
    if (dieT >= 0.9) gameOver();
  }
  if (lowT >= 0 && mode === "play" && (lowT += rdt) > 1.4) lowT = -1;
  if (overLock > 0 && (overLock -= rdt) <= 0) $("over").classList.remove("fresh");
  updBossMood(rdt);
  const playing = (mode === "play" || demo) && !document.hidden;
  const ts = playing ? FX.timeScale() : 0, dt = rdt * ts;
  if (playing && quizCool > 0) quizCool -= dt;
  if (playing && !demo && mode === "play" && EDITION.quizGates && !resc && !gate && !FX.ultActive() && bossMood < 0.05) { gateWait += dt;   /* 12-09 대장전엔 시간 문제 없음(대장에 집중) */ if (gateWait > 20 && quizCool <= 0) openQuiz(); }
  if (playing && demo) {
    // 미리보기: 효과음·외침을 문제 화면처럼 막아 둔 채 한 걸음(막아도 통과하는 정답 축하음은 미리보기에서 나올 일이 없다)
    demoPilot(rdt); S.gate(true);
    try { update(dt, rdt); } finally { S.gate(false); }
  } else if (playing) {
    if (!FX.ultActive()) FX.speedLines(level >= 8 ? 0.6 : level >= 5 ? 0.3 : 0);
    if (bossMood > 0.3) FX.edgeGlow("#ff3355", 0.25 + 0.15 * Math.sin(clock * 3)); else FX.edgeGlow(weaponColor(), level >= 8 ? 1 : level >= 7 ? 0.5 : 0);   // 12-09 대장전: 붉은 가장자리가 숨 쉬듯
    update(dt, rdt);
  } else if (mode !== "play" && mode !== "pause") { skyY += rdt * 42; for (const c of clouds) { c.y += c.v * rdt; if (c.y - c.r > FH) { c.y = -c.r; c.x = rnd(0, FW); } } }
  // 12-23 콤보 시계 멈춤: 문제 문·필살기·대장 등장·멈춤 중이거나 화면에 쏠 수 있는 보통 적이 하나도 없으면 안 깎인다(잘 잡을수록 다음 파도를 기다리다 잃던 것). 대장만 남았을 때도 멈춘다(2초 안에 못 잡는다)
  comboHeld = mode !== "play" || demo || !!gate || FX.ultActive() || !!(FX.bossIntroOn && FX.bossIntroOn()) || !enemies.some(e => e.kind !== "boss" && targetable(e) && e.y > hudBottom && e.y < player.y - 10);   // 비행기보다 아래로 지나간 적은 쏠 수 없으니 세지 않는다
  FX.holdCombo(comboHeld);
  FX.update(mode === "quiz" || mode === "pause" ? 0 : dt || (mode === "play" || demo ? 0 : rdt), rdt);
  paintGauge();
}
function frame(now) {
  const rdt = Math.min(0.034, Math.max(0, (now - last) / 1000)); last = now; clock += rdt;
  const t0 = performance.now();
  advance(rdt);
  render();
  if (lastFrameAt && now - lastFrameAt < 100) FX.frameTime(now - lastFrameAt); lastFrameAt = now;    // 숨은 탭(드문 프레임)은 품질 판단에서 뺀다
  if (dprCap > 1 && FX.qualityNow() < 0.6 && (devicePixelRatio || 1) > 1) { dprCap = 1; resize(); }  // 가장 낮은 품질: 화면 해상도를 1배로
  workMs += (performance.now() - t0 - workMs) * 0.05;
  requestAnimationFrame(frame);
}
let workMs = 0;

/* ---------- 시작 ---------- */
function begin() {
  if (mode === "over" && overLock > 0) return;   // 12-23 결과판이 막 올라온 0.55초는 잠금
  if (mode === "over" && resc) { rescNext = true; $("over").classList.remove("resc"); $("againBtn").textContent = againText; $("againBtn").classList.remove("small"); }   // 작전 결과판의 단추는 작전을 한 번 더
  document.body.classList.remove("at-start");
  let tut = false; try { tut = !localStorage.getItem(TUT_KEY); localStorage.setItem(TUT_KEY, "1"); } catch (_) {}
  tutT = tut ? 6 : young() ? 3.5 : 0; if (tut) setTimeout(() => say2("drag", 1), 500);   // 5살 칸은 판마다 3초 "끌어서 날아요" 손가락
  demo = false; document.body.classList.remove("attract", "ended"); disarm(); if (GameQuiz) { GameQuiz.close(); GameQuiz.setKid(PILOTS[pilot].kid); } quiz = null; closeStart(); $("over").hidden = true; $("fork").hidden = true; reset(); mode = "play"; last = performance.now(); S.gate(false); document.body.classList.toggle("turbo", !!fightOf()); if (fightOf() && FX.zoneBanner) setTimeout(() => { if (mode === "play") FX.zoneBanner("🔥 TURBO", EN ? "Faster, tougher, harder math!" : "더 빠르고 더 세고 더 어려운 문제!", "#ff9d3c"); }, 400); S.setPilot(PILOTS[pilot].kid); audio(); S.play("go"); }
$("startBtn").addEventListener("click", begin);
$("againBtn").addEventListener("click", begin);
{ const cb = $("changeBtn"); if (cb) { cb.textContent = (EDITION.story && EDITION.story[EN ? "changeEn" : "changeKo"]) || (EN ? "Change pilot" : "조종사 바꾸기");
  cb.addEventListener("click", () => { if (mode !== "over" || overLock > 0) return; S.play("tap"); if (resc) { $("over").classList.remove("resc"); $("againBtn").textContent = againText; $("againBtn").classList.remove("small"); paintRescue(); } $("over").hidden = true; document.body.classList.remove("ended"); mode = "start"; $("start").classList.remove("bye"); $("start").hidden = false; startDemo(); }); } }
const soundBtn = $("sound");
function paintSound() { soundBtn.setAttribute("aria-pressed", String(soundOn)); }   // 끔 표시(빗금)는 CSS
soundBtn.addEventListener("click", () => { soundOn = !soundOn; try { localStorage.setItem(SOUND_KEY, soundOn ? "1" : "0"); } catch (_) {} S.setEnabled(soundOn, true); paintSound(); if (soundOn) S.play("tap"); });
paintSound();
// 판 이름·돌아가기 링크(edition.js). 가족판 값은 index.html 에 적힌 것과 같다. home 이 null 인 판은 링크를 뺀다.
if (EDITION.title) document.title = EDITION.title;
{ const h = document.querySelector("#start h1"); if (h && EDITION.heading) h.textContent = EDITION.heading; }
// 11-30 브랜드 표기(공개판 brand): 제목 위 작은 글씨
// 11-30 패드 첫 화면 양옆 그림(공개판 padArt): 왼쪽 조종사 셋, 오른쪽 마지막 대장. 넓은 가로 화면에서만 보인다(CSS).
if (EDITION.padArt) { const mk = (cls, srcs) => { const d = document.createElement("div"); d.className = "padart " + cls; d.setAttribute("aria-hidden", "true"); d.innerHTML = srcs.map(s => '<img alt="" src="' + s + '">').join(""); document.body.appendChild(d); };
  mk("left", PILOTS.filter((p, i) => !pilotLocked(i)).map(p => "art/" + p.art + ".webp?v=" + EDITION.pilotArtV)); mk("right", [EDITION.padArt]); }
{ const h = document.querySelector("#start h1"); if (h && EDITION.brand) { const b = document.createElement("p"); b.className = "brand"; b.textContent = EDITION.brand; h.before(b); } }
for (const a of document.querySelectorAll("a.back, a.home")) {
  if (!EDITION.home) { a.remove(); continue; }
  a.setAttribute("href", EDITION.home.href);
  if (a.classList.contains("back")) a.setAttribute("aria-label", EDITION.home.aria); else a.textContent = EDITION.home.label;
}
const pilotBox = $("pilots");
// 조종사를 고르면 공통 수학 모듈의 "지금 하는 아이"도 같이 바뀐다(문제 수준·기록이 그 아이 것으로).
function pickPilot(i) {
  if (!(i >= 0 && i < PILOTS.length)) return;
  if (pilotLocked(i)) { const bo = bossInfo(PILOTS[i].unlock); FX.callout(EN ? "Beat " + (bo.nameEn || bo.name || "the last boss") + " to unlock!" : (bo.name || "마지막 대장") + "을 이기면 열려요!", 6, "#ffd95a", 1.8); sfx.no(); return; }
  pilot = i; try { localStorage.setItem(PILOT_KEY, String(i)); } catch (_) {}
  if (GameQuiz) GameQuiz.setKid(PILOTS[i].kid);
  S.setPilot(PILOTS[i].kid);
  [...pilotBox.children].forEach((c, k) => c.setAttribute("aria-pressed", String(k === i)));
  paintGo(); paintRescue();   // 별 구조 작전 띠·같이 나는 별 친구도 이 아이 것으로
}
// 큰 출발 버튼에 고른 조종사 이름(지난번 조종사가 미리 골라져 있어 한 번만 누르면 바로 난다)
function paintGo() { $("startBtn").textContent = T.go(nm(PILOTS[pilot])); }
if ((EDITION.pilotScale || 1) > 1) document.body.classList.add("wide-pilots");   // 11-30 옆으로 넓은 강아지 비행기: 카드 그림을 폭 기준으로 크게
function paintPilots() {
  pilotBox.innerHTML = "";
  PILOTS.forEach((p, i) => {
    const lock = pilotLocked(i), b = document.createElement("button"); b.type = "button"; b.className = "pilot" + (lock ? " locked" : ""); b.setAttribute("aria-pressed", String(i === pilot));
    b.innerHTML = '<img src="art/' + p.art + '.webp?v=' + EDITION.pilotArtV + '" alt="" draggable="false"><span>' + (lock ? "🔒 ???" : nm(p)) + "</span>";
    if (lock) b.setAttribute("aria-label", EN ? "Locked pilot" : "잠긴 조종사");
    b.addEventListener("click", () => { pickPilot(i); if (!pilotLocked(i)) sfx.star(); });
    pilotBox.appendChild(b);
  });
}
paintPilots();
// 꼬리 꾸미기: 모은 별만큼 열린다.
function paintTrails() {
  const box = $("trails"), open = unlockedTrails(stars);
  // 꾸미기 칩: 모은 별 / 다음 꼬리까지(막대). 다 열었으면 별 수만.
  const next = TRAILS[open], prevNeed = TRAILS[open - 1] ? TRAILS[open - 1].need : 0;
  $("starCount").innerHTML = ic("star") + " " + stars + (next ? "/" + next.need : "");
  $("decoFill").style.width = (next ? Math.round(100 * (stars - prevNeed) / Math.max(1, next.need - prevNeed)) : 100) + "%";
  $("decoBtn").setAttribute("aria-label", T.decoAria(stars, next));
  box.innerHTML = "";
  TRAILS.forEach((t, i) => {
    const b = document.createElement("button"); b.type = "button"; b.className = "trail"; if (i >= open) b.setAttribute("aria-disabled", "true"); b.setAttribute("aria-pressed", String(i === trail));   // 12-23 잠긴 꼬리도 누르면 톡 소리(disabled 는 눌림이 안 온다)
    b.setAttribute("aria-label", T.trailAria(t.name, t.need, i >= open));
    b.innerHTML = "<i>" + ic(t.icon) + "</i><span>" + (i >= open ? ic("star") + t.need : t.name) + "</span>";
    b.addEventListener("click", () => { if (i >= open) { S.play("tap"); return; } trail = i; try { localStorage.setItem(TRAIL_KEY, String(i)); } catch (_) {} paintTrails(); sfx.star(); });
    box.appendChild(b);
  });
}
paintTrails();
// 꾸미기 줄은 작은 칩 뒤에 접어 둔다(시작 화면 글·줄을 줄인다). 누르면 펼친다.
$("decoBtn").addEventListener("click", () => {
  const box = $("trails"), open = box.hidden; box.hidden = !open; $("decoBtn").setAttribute("aria-expanded", String(open)); sfx.star();
  if (demo) measureDemo();
});
// 목표 칸: 최고 거리·가장 높이 올린 무기 단계(아직 없으면 숨김). 별·꼬리는 꾸미기 칩이 보여 준다.
function paintGoals() {
  let best = 0, lv = 0;
  try { best = parseInt(localStorage.getItem(BEST_KEY) || "0", 10) || 0; lv = parseInt(localStorage.getItem(BEST_LV_KEY) || "0", 10) || 0; } catch (_) {}
  const b = $("goalBest"), l = $("goalLv");
  b.hidden = !best; b.innerHTML = ic("ic_trophy") + " " + best + "m"; b.setAttribute("aria-label", T.bestAria(best));
  l.hidden = !lv; l.innerHTML = ic("bolt") + " " + T.lvShort(Math.min(lv, MAX_WEAPON)); l.setAttribute("aria-label", T.lvAria(Math.min(lv, MAX_WEAPON)));
}
paintGoals(); paintGo();
S.setPilot(PILOTS[pilot].kid);           // 함성 클립은 첫 터치(소리 깨우기) 뒤에 이 조종사 것만 받는다

/* ---------- 미리보기 비행(시작 화면 뒤) ---------- */
const DEMO_LAST_WAVE = 4;
function demoWeapon() { level = 4 + (Math.random() < 0.5 ? 1 : 0); path = { main: MAIN_IDS[Math.floor(Math.random() * MAIN_IDS.length)] }; }
// 비행기는 시작 패널 바로 위에서 난다(패널에 가리지 않게). 화면 크기·패널 높이가 바뀌면 다시 잰다.
function measureDemo() {
  let top = vh;
  try { const r = $("start").getBoundingClientRect(); if (r.height) top = r.top; } catch (_) {}
  demoY = clamp(top / scale - 78, Math.min(yr.home, hudBottom + 150), yr.home);
  // 12-01 13차 "대표 그림 아래로 강아지 머리가 끼어 보임" → 대표 그림이 떠 있으면 비행기를 그림 한가운데 뒤에 숨긴다(탄만 그림 위로 나간다)
  const ka = document.getElementById("keyart");
  if (ka && ka.style.display !== "none" && !$("start").hidden && !document.body.classList.contains("ka-side")) { const r = ka.getBoundingClientRect(); if (r.height > 0) demoY = Math.max(yr.min, (r.top + r.height * 0.55) / scale); }
}
function startDemo() {
  document.body.classList.add("at-start");
  reset(); demo = true; demoT = 0; demoAimT = 0; demoWeapon(); wave = 1; waveGap = 0.3;
  measureDemo(); player.y = player.ty = demoY;
  document.body.classList.add("attract");
}
// 자동 조종: 가장 가까운 위쪽 적 밑으로 천천히 옮겨 가며 쏜다. 적이 없으면 좌우로 느리게 흔든다.
function demoPilot(rdt) {
  demoT += rdt;
  if ((demoAimT -= rdt) <= 0) { demoAimT = 0.5; measureDemo(); }
  let best = null, bd = 1e9;
  for (const e of enemies) { if (!targetable(e) || e.y > player.y - 40) continue; const d = Math.abs(e.x - player.x) + (player.y - e.y) * 0.3; if (d < bd) { bd = d; best = e; } }
  const want = best ? best.x : FW / 2 + Math.sin(demoT * 0.7) * FW * 0.3, gap = want - player.tx;
  player.tx = clamp(player.tx + Math.sign(gap) * Math.min(Math.abs(gap), 170 * rdt), 24, FW - 24);
  player.ty = demoY + Math.sin(demoT * 1.3) * 10;
}


/* ---------- 11-29: 계속할 목표 — 구역(거리)·다음 대장 막대·미션 3개·대장 도감·음성 안내·첫 비행 손가락 ---------- */
// 음성 안내(공개판만): editions/<판>/vo/<lang>_<key>.mp3
const GUIDE_KEYS = ["start", "drag", "star", "quiz", "levelup", "fork", "boss", "bossDown", "ultStar", "ult", "lowHeart", "zone", "mission", "record", "over"];
if (EDITION.voiceGuide) S.setGuide(EDITION.voiceGuide.base + LANG + "_", GUIDE_KEYS);
const say2 = (k, n = 1, d = 0) => { if (!demo && EDITION.voiceGuide) S.guide(k, n, d); };
// 구역: 멀리 갈수록 하늘 색이 바뀌고 이름이 뜬다(금지어는 쓰지 않는다)
const ZONES = EDITION.zones || [   // 11-30 판이 구역 이름을 주면 그것으로(공개판 = 개가 무서워하는 것들 → 다람쥐 소굴)
  { at: 0, ko: "맑은 하늘", en: "Sunny Sky", tint: null },
  { at: 400, ko: "구름 골짜기", en: "Cloud Valley", tint: "rgba(255,190,120,.16)" },
  { at: 1000, ko: "노을 섬", en: "Sunset Isles", tint: "rgba(255,120,80,.26)" },
  { at: 1800, ko: "무지개 만", en: "Rainbow Bay", tint: "rgba(200,120,255,.22)" },
  { at: 2800, ko: "달빛 바다", en: "Moonlight Sea", tint: "rgba(20,30,90,.38)" },
  { at: 4000, ko: "은하수 길", en: "Milky Way Road", tint: "rgba(10,10,60,.46)" },
  { at: 5500, ko: "우주 끝", en: "Edge of Space", tint: "rgba(0,0,30,.54)" },
];
const zoneName = z => (EN ? z.en : z.ko);
const zoneAt = d => { let i = 0; for (let k = 0; k < ZONES.length; k++) if (d >= ZONES[k].at) i = k; return i; };
let zone = 0;
function updZone() {
  if (demo || resc) return;
  const z = zoneAt(dist); if (z <= zone) return;
  zone = z; FX.clearCallout(); /* 12-23 구역이 바뀌어도 콤보는 그대로(전엔 clearText 로 콤보까지 지웠다) */ if (FX.zoneBanner) FX.zoneBanner((EN ? "Zone " : "구역 ") + (z + 1), zoneName(ZONES[z])); else FX.callout((EN ? "Zone " : "구역 ") + (z + 1) + " · " + zoneName(ZONES[z]), 6, "#9fe8ff", 2.2); S.play("star"); say2("zone", 9);
}
function drawZoneTint(side) { if (resc) return drawNight(side); const z = ZONES[demo ? 0 : zone]; if (z && z.tint) { ctx.globalAlpha = 1 - 0.8 * bossMood; /* 12-25 대장전에는 노을·무지개 구역 색을 걷어 구름이 분홍으로 물들지 않게 */ ctx.fillStyle = z.tint; ctx.fillRect(-side, 0, FW + side * 2, FH); ctx.globalAlpha = 1; } if (bossMood > 0.01) drawBossSky(side); }
// 12-09 대표님 "대장이 나오면 분위기가 바뀌어야 돼 · 배경도 바뀌고": 대장전엔 하늘이 보랏빛 폭풍으로 어두워지고, 비가 비스듬히 오고, 가끔 먼 번개가 번쩍, 가장자리가 붉게
let bossMood = 0, bossMusicOn = false, thunderT = 3, thunder = null;
const RAIN = Array.from({ length: 46 }, () => ({ x: Math.random(), y: Math.random(), v: 0.9 + Math.random() * 0.6, l: 14 + Math.random() * 16 }));
function updBossMood(rdt) {
  const bossOn = !demo && (mode === "play" || mode === "quiz") && (enemies.some(e => e.kind === "boss") || (FX.bossIntroOn && FX.bossIntroOn()));
  bossMood += ((bossOn ? 1 : 0) - bossMood) * Math.min(1, rdt * (bossOn ? 1.6 : 0.9));
  if (resc || rescMusic) { const on = !!resc && !demo && soundOn && (mode === "play" || mode === "quiz"); rescMusic = on; S.rescueMusic(on, resc && resc.king ? (resc.king.ph === "soft" ? 1.14 : 1.06) : 1, !!resc && resc.t < 1); }   // 12-25 작전은 대장전까지 작전 음악 한 곡
  const want = bossOn && soundOn && !resc;
  if (want !== bossMusicOn) { bossMusicOn = want; S.bossMusic(want, mode !== "play" && mode !== "quiz"); }
  if (bossMood > 0.5 && !FX.reduced() && (thunderT -= rdt) <= 0) { thunderT = rnd(3, 6.5); thunder = { t: 0, x: rnd(FW * 0.1, FW * 0.9), seed: Math.random() * 99 }; }
  if (thunder && (thunder.t += rdt) > 0.5) thunder = null;
  for (const r of RAIN) { r.y += r.v * rdt * 1.4; r.x -= rdt * 0.18; if (r.y > 1.05) { r.y = -0.05; r.x = Math.random() * 1.2; } if (r.x < -0.05) r.x += 1.1; }
}
function drawBossSky(side) {
  const m = bossMood, g = ctx.createLinearGradient(0, 0, 0, FH);
  g.addColorStop(0, "rgba(14,16,58," + (0.62 * m).toFixed(3) + ")"); g.addColorStop(0.55, "rgba(30,22,84," + (0.42 * m).toFixed(3) + ")"); g.addColorStop(1, "rgba(58,26,92," + (0.34 * m).toFixed(3) + ")");
  ctx.fillStyle = g; ctx.fillRect(-side, 0, FW + side * 2, FH);
  if (thunder) {   // 먼 번개: 하늘 전체가 잠깐 하얗게 + 지그재그 빛줄기(구름 뒤)
    const k = thunder.t / 0.5, a = (k < 0.12 ? 1 : k < 0.2 ? 0.3 : k < 0.3 ? 0.8 : 1 - k) * m;
    ctx.fillStyle = "rgba(220,200,255," + (0.22 * a).toFixed(3) + ")"; ctx.fillRect(-side, 0, FW + side * 2, FH);
    ctx.strokeStyle = "rgba(240,230,255," + (0.85 * a).toFixed(3) + ")"; ctx.lineWidth = 3; ctx.beginPath();
    let x = thunder.x, y = 0; ctx.moveTo(x, y); for (let i = 1; i <= 9; i++) { y = FH * 0.5 * i / 9; x += Math.sin(thunder.seed + i * 2.7) * 22; ctx.lineTo(x, y); } ctx.stroke();
  }
  ctx.strokeStyle = "rgba(200,190,255," + (0.28 * m).toFixed(3) + ")"; ctx.lineWidth = 1.5; ctx.beginPath();   // 비스듬한 비
  for (const r of RAIN) { const x = r.x * (FW + side * 2) - side, y = r.y * FH; ctx.moveTo(x, y); ctx.lineTo(x - r.l * 0.3, y + r.l); } ctx.stroke();
}
// 다음 대장까지 막대(6파도마다 대장): HUD 아래 가운데, 끝에 다음 대장 그림
const forkOpen = () => mode === "quiz" && !$("fork").hidden;
function drawBossBar() {
  if (forkOpen()) return;   // 12-25 무기 고르는 동안: 안내 글과 한 줄에 겹쳐서 숨김
  if (resc) return drawRescueHud();
  if (demo || mode === "over") return;
  if (enemies.some(e => e.kind === "boss") || (FX.bossIntroOn && FX.bossIntroOn())) return;   // 12-06 9th review: 대장 체력바·경고 줄무늬와 진행바가 한 줄에 겹침 → 대장전엔 진행바 숨김
  const k = isBossWave(wave) ? 1 : (wave % 6) / 6, w = Math.min(150, FW * 0.36), x = FW / 2 - w / 2, y = hudY() + 14;
  ctx.fillStyle = "rgba(10,16,52,.55)"; ctx.beginPath(); ctx.roundRect(x - 4, y - 6, w + 36, 14, 7); ctx.fill();
  ctx.fillStyle = isBossWave(wave) ? (Math.sin(clock * 10) > 0 ? "#ff7a9c" : "#ffd95a") : "#ffd95a"; ctx.beginPath(); ctx.roundRect(x, y - 3, Math.max(4, w * k), 8, 4); ctx.fill();
  const nb = bossOf(isBossWave(wave) ? wave : (Math.floor(wave / 6) + 1) * 6, BOSS_LIST); sprite(bossArt(nb.id), x + w + 16, y + 1, 26);
}
// 미션: 3개가 늘 열려 있고, 다 하면 별 3개 + 같은 종류 다음 단계로
const MISSION_KEY = "plane_missions_v1", TOTAL_KEY = "plane_totals_v1";
const MPOOL = {
  dist: { tiers: [300, 800, 1500, 2500, 4000, 6000], txt: n => (EN ? "Fly " + n + "m in one flight" : "한 판에 " + n + "m 날기") },
  first: { tiers: [5, 10, 15, 25, 40], txt: n => (EN ? "Get " + n + " right on the first try in one flight" : "한 판에 " + n + "문제 한 번에 맞히기") },
  boss: { tiers: [1, 3, 6, 10, 20], txt: n => (n === 1 && storyTxt("bossOne", { n })) || storyTxt("boss", { n }) || (EN ? "Defeat " + n + (n === 1 ? " boss" : " bosses") + " in all" : "대장 모두 " + n + "번 물리치기") },
  level: { tiers: [4, 6, 8], txt: n => (EN ? "Reach weapon Lv " + n : "무기 " + n + "단계 만들기") },
  stars: { tiers: [20, 50, 100, 200, 400], txt: n => (EN ? "Collect " + n + " stars in all" : "별 모두 " + n + "개 모으기") },
  combo: { tiers: [10, 20, 40, 60], txt: n => (EN ? "Get a " + n + " combo" : n + " 콤보 만들기") },
};
let totals = { boss: 0, beaten: [] }, missions = [], runDone = [], runIds = [], runBeat = [];
// 11-30 판 설정 story: 끝 화면·미션 글을 이야기(간식 되찾기)에 맞춘다. 없으면 예전 글 그대로.
const STORY = EDITION.story || null;
const storyTxt = (k, v) => { const s = STORY && STORY[k + (EN ? "En" : "Ko")]; return s == null ? null : String(s).replace(/\{(\w+)\}/g, (_, n) => (v && v[n] != null ? v[n] : "")); };
try { const t = JSON.parse(localStorage.getItem(TOTAL_KEY) || "null"); if (t) totals = Object.assign(totals, t); } catch (_) {}
try { missions = JSON.parse(localStorage.getItem(MISSION_KEY) || "null") || []; } catch (_) { missions = []; }
if (!Array.isArray(missions) || missions.length !== 3) missions = [{ id: "dist", t: 0 }, { id: "first", t: 0 }, { id: "boss", t: 0 }];
const saveM = () => { try { localStorage.setItem(MISSION_KEY, JSON.stringify(missions)); localStorage.setItem(TOTAL_KEY, JSON.stringify(totals)); } catch (_) {} };
const target = m => MPOOL[m.id].tiers[Math.min(m.t, MPOOL[m.id].tiers.length - 1)];
let runCombo = 0;
function mValue(m) {
  switch (m.id) {
    case "dist": return Math.floor(dist || 0); case "first": return firstTries || 0; case "boss": return totals.boss;
    case "level": return level || 0; case "stars": return stars; case "combo": return runCombo;
  }
  return 0;
}
function checkMissions() {
  if (demo || resc || mode === "start") return;
  runCombo = Math.max(runCombo, FX.comboNow ? FX.comboNow() : 0);
  missions.forEach((m, i) => {
    if (runIds.includes(m.id) || mValue(m) < target(m)) return;   // 한 판에 같은 미션은 한 번만(다음 단계는 다음 판에)
    runIds.push(m.id);
    runDone.push(MPOOL[m.id].txt(target(m)));
    stars += 3; runStars += 3; try { localStorage.setItem(STAR_KEY, String(stars)); } catch (_) {}
    FX.callout((EN ? "Mission complete! ⭐+3" : "미션 성공! ⭐+3"), 7, "#7dffb0", 2.2); S.play("levelup", 6); say2("mission", 9, 0.3);
    const P = MPOOL[m.id];
    if (m.t + 1 < P.tiers.length) { m.t++; while (m.t + 1 < P.tiers.length && P.tiers[m.t] <= mValue(m)) m.t++; }   // 11-30 이미 넘긴 단계는 건너뛴다(8548m 날고 다음 미션이 800m 이던 것)
    else { const used = missions.map(x => x.id), free = Object.keys(MPOOL).filter(k => !used.includes(k)); missions[i] = { id: free.length ? free[Math.floor(Math.random() * free.length)] : m.id, t: 0 }; }
    saveM();
  });
}
function bossBeaten(who) {
  const first = !totals.beaten.includes(who); runBeat.push(who);
  totals.boss++; if (first) totals.beaten.push(who); saveM();
  if (first) { const i = PILOTS.findIndex(p => p.unlock === who); if (i >= 0) { newPilotRun = nm(PILOTS[i]); setTimeout(() => { if (FX.zoneBanner) FX.zoneBanner(EN ? "NEW PILOT!" : "새 조종사!", (EN ? "Unlocked: " : "열렸어요: ") + newPilotRun, "#ffd95a"); S.play("levelup", 8); }, 2600); paintPilots(); } }
}
// 시작 화면: 미션 3개 + 대장 도감(물리친 대장만 색)
function paintMissions() {
  const box = $("missions"); if (!box) return;
  const list = BOSS_LIST || [{ id: "boss" }, { id: "snowking" }, { id: "typhoon" }];
  box.innerHTML = '<p class="mtitle">' + (storyTxt("missionTitle") || ic("ic_target") + (EN ? " Missions · " + ic("star") + "+3 each" : " 미션 · 하나에 " + ic("star") + "+3")) + "</p>" +
    missions.map(m => { const v = Math.min(mValue(m), target(m)), k = Math.round(100 * v / target(m)); return '<div class="mrow"><span>' + MPOOL[m.id].txt(target(m)) + '</span><i class="meter"><i style="width:' + k + '%"></i></i></div>'; }).join("") +
    '<p class="mtitle">' + (storyTxt("book") || ic("ic_crown") + (EN ? " Boss Book " : " 대장 도감 ")) + totals.beaten.filter(b => list.some(x => x.id === b)).length + "/" + list.length + '</p><div class="bossbook">' +
    list.map(b => '<img src="art/' + bossArt(b.id) + '.webp" alt="" class="' + (totals.beaten.includes(b.id) ? "" : "unseen") + '">').join("") + "</div>";
  const chip = $("missionBtn"); if (chip) chip.innerHTML = ic("ic_target") + (EN ? " Missions" : " 미션");
}
const missionBtn = $("missionBtn");
paintMissions();
if (missionBtn) missionBtn.addEventListener("click", () => { const b = $("missions"), open = b.hidden; b.hidden = !open; missionBtn.setAttribute("aria-expanded", String(open)); paintMissions(); sfx.star(); if (demo) measureDemo(); });
// 첫 비행: 손가락으로 끄는 법(비행기 둘레 손 그림, 움직이면 사라짐)
const TUT_KEY = "plane_tut_v1";
let tutT = 0;
function drawTut() {
  if (tutT <= 0 || demo || mode !== "play" || gate) return;   // 14차: 정답 문이 뜬 뒤에도 Drag to fly! 가 남던 것
  const a = Math.min(1, tutT), x = clamp(player.x, 86, FW - 86) + Math.sin(clock * 3) * 60;
  const y = Math.min(player.y + 70, FH - 32);
  ctx.globalAlpha = a; ctx.fillStyle = "rgba(255,255,255,.25)"; ctx.beginPath(); ctx.arc(x, y, 26, 0, 7); ctx.fill();
  ctx.font = "40px 'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("👆", x, y + 6);
  if (!young()) FX.label(EN ? "Drag to fly!" : "끌어서 날아요!", clamp(player.x, 66, FW - 66), player.y + 118 > FH - 16 ? player.y - 84 : player.y + 118, 16, "#ffffff");
}
/* ---------- 11-29: 화면 글자(영어판)·멈춤·부모 확인·언어 ---------- */
(function applyTexts() {
  if (EDITION.tagEn || EDITION.tagKo) document.body.classList.add("has-story");
  // 11-30 대표 그림(판 설정 keyArt): 첫 화면 위쪽에 걸고, 아래 시작 판과 겹치면 줄이거나 숨긴다(뒤 게임 움직임은 사이로 보이게).
  if (EDITION.keyArt) {
    const st = $("start"), ka = document.createElement("img");
    ka.id = "keyart"; ka.className = "keyart"; ka.alt = ""; ka.decoding = "async";
    ka.src = "art/" + EDITION.keyArt + ".webp?v=" + (EDITION.keyArtV || 1);
    st.parentNode.insertBefore(ka, st);
    const fit = () => {
      if (st.hidden) return;
      // 12-01 13차 "패드 가로 대표 그림이 손톱만 함" → 넓은 가로 화면에서는 시작 판을 오른쪽으로 비키고 대표 그림을 왼쪽에 크게
      const land = innerWidth >= 900 && innerHeight >= 600 && innerWidth > innerHeight * 1.15;
      document.body.classList.toggle("ka-side", land);
      if (land) {
        const sr = st.getBoundingClientRect(), room = sr.left - 48, w = Math.min(room, 820, (innerHeight * 0.82) * 16 / 9);
        ka.style.display = w < 260 ? "none" : ""; ka.style.width = Math.round(w) + "px";
        ka.style.left = Math.round(24 + (room - w) / 2) + "px"; ka.style.top = Math.round((innerHeight - w * 9 / 16) / 2) + "px"; ka.style.transform = "none";
        return;
      }
      ka.style.left = ""; ka.style.transform = "";
      const top = 10 + (parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--sat")) || 0);
      const room = st.getBoundingClientRect().top - top - 10, w = Math.min(innerWidth * 0.92, 640);
      const h = Math.min(w * 9 / 16, room);
      ka.style.display = h < 110 ? "none" : "";
      ka.style.width = Math.round(h * 16 / 9) + "px"; ka.style.top = top + "px";
    };
    addEventListener("resize", fit);
    if (window.ResizeObserver) new ResizeObserver(fit).observe(st);
    new MutationObserver(fit).observe(st, { attributes: true, attributeFilter: ["hidden"] });
    fit();
  }
  if (!EN && EDITION.tagKo) { const t = document.querySelector("#start .tag"); if (t) t.innerHTML = EDITION.tagKo; }
  if (!EN) return;
  const set = (sel, txt, html) => { const el = document.querySelector(sel); if (el) el[html ? "innerHTML" : "textContent"] = txt; };
  set("#start .tag", EDITION.tagEn || "Grab <b>" + ic("star") + " stars</b> and answer to power up!", true);
  const deco = $("decoBtn"); if (deco && deco.childNodes[1] && deco.childNodes[1].nodeType === 3) deco.childNodes[1].textContent = " Trails ";
  set("#forkKicker", "Pick a new weapon!"); set("#forkTitle", "Which weapon do you want?");
  set("#overTitle", "Great flight!"); set("#againBtn", "Fly again");
  set("#ultText", "Super");
  $("sky").setAttribute("aria-label", (EDITION.heading || "Sky Shot") + ". Drag to fly. Grab stars and answer math questions to power up.");
  $("hearts").setAttribute("aria-label", "Hearts left");
})();
const pauseBtn = $("pauseBtn"), pausePanel = $("pause");
function pauseGame() {
  if (mode !== "play" || demo) return;
  mode = "pause"; grab = null; S.gate(true); pausePanel.hidden = false;
}
function resumeGame() {
  if (mode !== "pause") return;
  pausePanel.hidden = true; mode = "play"; S.gate(false); last = performance.now(); player.inv = Math.max(player.inv, 0.8);
}
if (pauseBtn) {
  pauseBtn.setAttribute("aria-label", L("멈춤"));
  pauseBtn.addEventListener("click", () => { if (mode === "pause") { resumeGame(); S.play("tap"); } else if (mode === "play" && !demo) { S.play("tap"); pauseGame(); } });   // 12-23 단추 소리(멈추면 효과음이 막히므로 멈추기 전에)
  $("pauseTitle").textContent = L("멈춤"); $("resumeBtn").textContent = L("계속하기"); $("quitBtn").textContent = L("그만 날기");
  $("resumeBtn").addEventListener("click", () => { if (mode !== "pause") return; resumeGame(); S.play("tap"); });
  $("quitBtn").addEventListener("click", () => { if (mode !== "pause") return; pausePanel.hidden = true; mode = "play"; gameOver(); S.play("tap"); });
  // 다른 앱으로 가거나 화면을 끄면 저절로 멈춘다(아이 앱 기본)
  document.addEventListener("visibilitychange", () => { if (document.hidden) pauseGame(); });
}
// 언어 버튼(시작 화면): 지금 언어를 보여 주고 누르면 바뀐다
const agesEl = $("ages");
if (agesEl) {
  if (EDITION.tiers) {
    const drawTiers = () => { agesEl.innerHTML = TIERS.map((T0, i) => '<button type="button" class="age tier' + (i === tier ? " on" : "") + '" data-tier="' + i + '" aria-pressed="' + (i === tier) + '"><span>' + T0.icon + " " + (EN ? T0.en : T0.ko) + "</span><small>" + T0.sub + "</small></button>").join(""); };
    agesEl.setAttribute("aria-label", EN ? "Choose your level" : "난이도 고르기");
    drawTiers(); agesEl.hidden = false;
    agesEl.addEventListener("click", e => { const b = e.target.closest("button[data-tier]"); if (!b) return; tier = +b.dataset.tier; try { localStorage.setItem(TIER_KEY, String(tier)); } catch (_) {} applyTier(); drawTiers(); });
  } else if (EDITION.agePick) {
    const drawAges = () => { agesEl.innerHTML = '<span class="alabel">' + (EN ? "Age" : "나이") + '</span>' + AGES.map(a => '<button type="button" class="age' + (a === age ? " on" : "") + '" data-age="' + a + '" aria-pressed="' + (a === age) + '">' + (a === 10 ? "10+" : a) + "</button>").join(""); };
    agesEl.setAttribute("aria-label", EN ? "How old are you?" : "몇 살이에요?");
    drawAges(); agesEl.hidden = false;
    agesEl.addEventListener("click", e => { const b = e.target.closest("button[data-age]"); if (!b) return; age = +b.dataset.age; try { localStorage.setItem(AGE_KEY, String(age)); } catch (_) {} applyAge(); drawAges(); });
  } else agesEl.remove();
}
const langBtn = $("langBtn");
if (langBtn) { langBtn.innerHTML = ic("ic_globe") + (EN ? " English" : " 한국어"); langBtn.addEventListener("click", () => setLang(EN ? "ko" : "en")); }
// 부모 확인(공개판만, edition.parentGate): 숫자를 글자로 읽고 순서대로 눌러야 열린다 → 개인정보 요약·언어·기록 지우기
const DIGW = EN ? ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"] : ["영", "일", "이", "삼", "사", "오", "육", "칠", "팔", "구"];
const PTXT = EN ? { title: "For Parents", ask: "Grown-ups: tap these numbers", wrong: "Not quite — try again",
  note: "No ads · No tracking · No accounts · No purchases in this version.<br>Progress is saved only on this device.", lang: "🌐 한국어로 보기", reset: "🗑️ Erase all progress",
  resetQ: "Erase all stars, records and trails on this device? This can't be undone.", close: "Close", calmOff: "✨ Reduce effects: off", calmOn: "✨ Reduce effects: on" }
  : { title: "부모님 확인", ask: "어른만: 아래 숫자를 차례로 눌러 주세요", wrong: "다시 해 주세요",
  note: "광고 없음 · 추적 없음 · 계정 없음 · 이 판엔 결제 없음.<br>기록은 이 기기 안에만 저장돼요.", lang: "🌐 View in English", reset: "🗑️ 기록 모두 지우기",
  resetQ: "이 기기의 별·기록·꼬리를 모두 지울까요? 되돌릴 수 없어요.", close: "닫기", calmOff: "✨ 효과 줄이기: 꺼짐", calmOn: "✨ 효과 줄이기: 켜짐" };
FX.setReduced(calmUser);
function openParent() {
  const box = $("parent"); let code = [1 + Math.floor(Math.random() * 9), Math.floor(Math.random() * 10), Math.floor(Math.random() * 10)], typed = "", wrong = false;
  const close = () => { box.hidden = true; };
  const draw = () => {
    box.innerHTML = '<h1>👪 ' + PTXT.title + '</h1><p>' + (wrong ? '<span style="color:#fca5a5">' + PTXT.wrong + '</span><br>' : "") + PTXT.ask + '<br><b class="pcode">' + code.map(d => DIGW[d]).join(", ") + '</b></p>' +
      '<p class="pin">' + ("●".repeat(typed.length) || "&nbsp;") + '</p><div class="pad">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, "✕", 0, "⌫"].map(k => '<button type="button" data-k="' + k + '">' + k + '</button>').join("") + '</div>';
    box.querySelectorAll("[data-k]").forEach(b => b.addEventListener("click", () => {
      const k = b.dataset.k;
      if (k === "✕") return close();
      if (k === "⌫") typed = typed.slice(0, -1); else typed += k;
      if (typed.length === 3) { if (typed === code.join("")) return menu(); wrong = true; typed = ""; code = [1 + Math.floor(Math.random() * 9), Math.floor(Math.random() * 10), Math.floor(Math.random() * 10)]; }
      draw();
    }));
  };
  const menu = () => {
    box.innerHTML = '<h1>👪 ' + PTXT.title + '</h1><p>' + PTXT.note + '</p><div class="pmenu"><button type="button" id="pCalm">' + (calmUser ? PTXT.calmOn : PTXT.calmOff) + '</button><button type="button" id="pLang">' + PTXT.lang + '</button><button type="button" id="pReset" class="warn">' + PTXT.reset + '</button></div><button class="go" type="button" id="pClose">' + PTXT.close + '</button>';
    $("pClose").addEventListener("click", close);
    $("pCalm").addEventListener("click", () => { calmUser = !calmUser; FX.setReduced(calmUser); document.body.classList.toggle("calm", calmUser); try { localStorage.setItem(CALM_KEY, calmUser ? "1" : "0"); } catch (_) {} $("pCalm").textContent = calmUser ? PTXT.calmOn : PTXT.calmOff; });
    $("pLang").addEventListener("click", () => setLang(EN ? "ko" : "en"));
    $("pReset").addEventListener("click", () => { if (!confirm(PTXT.resetQ)) return; try { Object.keys(localStorage).filter(k => k.startsWith("plane_") && k !== "plane_lang_v1").forEach(k => localStorage.removeItem(k)); } catch (_) {} location.reload(); });
  };
  draw(); box.hidden = false;
}
const parentBtn = $("parentBtn");
if (parentBtn) { if (EDITION.parentGate) { parentBtn.hidden = false; parentBtn.textContent = "👪 " + L("부모님"); parentBtn.addEventListener("click", openParent); } else parentBtn.remove(); }
addEventListener("resize", () => { resize(); if (demo) measureDemo(); });
/* ---------- 12-25 별 구조 작전 ----------
   규칙은 rescue.js(방패는 첫 선택 정답으로만 깨진다). 여기는 화면·움직임만. resc 가 null 이면 아래는 하나도 안 돈다(끝없는 비행 그대로).
   1막: 그림자 구름 사이로 별 우리 셋 → 쏴서 열면 문제 → 정답이면 별 + 빛 폭탄. 2막: 깜깜 대왕. 폭탄이 먼저 방패를 깨고, 쏠수록 방패가 흔들려 별 우리를 뱉는다. */
const RESCUE_ON = EDITION.id === "family" && !!GameQuiz && !!EDITION.quizGates, K = (ko, en) => (EN ? en : ko);
const RT = { cageAt: [2.6, 30, 58], flight: 80, fightMax: 15, soft: 16, shake: 8.5 };   // 초(문제 문이 떠 있는 동안은 안 센다)
if (RESCUE_ON) for (const n of ["blackout", "shade", "cage", "friends"]) {
  const im = new Image();
  im.onload = () => {
    if (n === "friends") { const w = im.width / 7; for (let k = 0; k < 7; k++) ART["pal" + k] = canvasOf(w, im.height, x => x.drawImage(im, -k * w, 0)); return; }
    if (n !== "blackout") { ART[n] = im; WHITE[n] = whiten(im); if (n === "shade") RIM[n] = darken(im); return; }
    [["king", 0], ["kingSoft", 1]].forEach(([id, k]) => { const w = im.width / 2; ART[id] = canvasOf(w, im.height, x => x.drawImage(im, -k * w, 0)); WHITE[id] = whiten(ART[id]); });   // 한 장에 두 모습(왼쪽 방패 / 오른쪽 속살)
  };
  im.src = "art/" + n + ".webp?v=1";
}
// 12-25 지도·오늘 별 6개는 아이마다 따로(plane_starmap_v1_<아이 id>). 한 아이가 6개를 다 모아도 다른 아이 몫은 그대로. 나이·등급을 고르는 판은 한 사람이라 한 벌.
const mapKey = () => (EDITION.agePick || EDITION.tiers ? RQ.MAP_KEY : RQ.MAP_KEY + "_" + PILOTS[pilot].kid);
const loadStarMap = () => { let raw = null; try { raw = localStorage.getItem(mapKey()); } catch (_) {} return RQ.readMap(raw, RQ.dayOf()); };
const saveStarMap = m => { try { localStorage.setItem(mapKey(), JSON.stringify(m)); } catch (_) {} };
function newRescueRun() { return { m: RQ.newRescue(littleKid()), t: 0, cage: 0, gapT: 1.2, group: 0, gateIn: 0, king: null, endT: 0, result: "", added: 0, full: false, flyers: [], log: [], fightT: 0, gateT: 0 }; }
function beginRescue() {
  if (mode !== "start" && mode !== "over") return;
  const map = loadStarMap(); if (!map.seen) { map.seen = 1; saveStarMap(map); }
  $("rmap").hidden = true; rescNext = true; begin();
}
// 구한 별은 그 순간 지도에 저장한다(중간에 나가도 남는다)
function rescueStar() { const map = loadStarMap(), r = RQ.addStar(map); map.seen = 1; if (r) resc.added++; else resc.full = true; saveStarMap(map);
  if (r && r.done) { resc.done = r.con; palNow = map.friend; palX = player.x; palY = player.y - 90; palSpin = 0.9; resc.palT = 1; }   // 별자리 완성 = 별 친구가 그 자리에서 바로 같이 난다
}
// how: "" 가운데로 내려온다 · "run" 졸개가 들고 이리저리 달아난다 · "guard" 지킴이 둘이 앞을 돈다 · "king" 대왕이 뱉었다
function spawnCage(x, y, how = "") {
  const hp = Math.max(3, Math.round(powerNow() * (how === "run" ? 1.2 : how === "guard" ? 1.3 : 1.6))), e = { kind: "cage", how, x, bx: x, y, r: 34, hp, max: hp, vy: 0, t: 0, y1: Math.max(hudBottom + 150, FH * 0.3) };
  enemies.push(e);
  if (how === "guard") for (const k of [0, 1]) { const gh = Math.max(2, Math.round(powerNow() * 0.7)); enemies.push({ kind: "cloud", guard: e, gk: k, x, y, r: 26, hp: gh, max: gh, vy: 0, t: 0 }); }
  S.play("rescueCage"); FX.callout(how === "run" ? K("졸개가 별을 들고 달아나요! 쫓아가요!", "They're running off with a star! Chase it!") : how === "guard" ? K("지킴이부터 쏴요! 그다음 별 우리!", "Pop the guards, then the cage!") : K("별 우리다! 쏴서 열어요!", "Star cage! Shoot it open!"), 6, "#ffe45c", 1.8, true);
}
// 오래 못 열면 비행기 앞으로 다가오고, 그래도 두면 저절로 열린다(판이 멈춰 있지 않게). 별은 여전히 문제를 맞혀야 구한다
function updCage(e, dt) {
  const late = e.how === "king" ? 3.5 : 11;
  if (e.t > late + 4) { e.dead = true; cageOpen(e); return; }
  const y1 = e.t > late ? Math.max(e.y1, player.y - 170) : e.y1;
  if (e.y < y1) e.y = Math.min(y1, e.y + (e.how || e.t > 4 ? 130 : 220) * dt);
  if (e.t > late) e.bx += (player.x - e.bx) * Math.min(1, dt * 3);
  const sw = e.t > late ? 0.03 : e.how === "run" ? 0.36 : e.how ? 0.16 : 0.08;
  if (e.how === "run" && e.t < late) e.bx = FW / 2;
  e.x = clamp(e.bx + Math.sin(e.t * (e.how === "run" ? 1.35 : 0.9)) * FW * sw, 60, FW - 60);
  for (const g of enemies) if (g.guard === e) { const a = e.t * 1.9 + g.gk * 3.1416; g.x = clamp(e.x + Math.cos(a) * 58, 30, FW - 30); g.y = e.y + 52 + Math.sin(a) * 16; }
}
function cageOpen(e) {
  if (e.opened) return; e.opened = true;
  for (const o of enemies) if (o.kind !== "boss" && o !== e) { o.dead = true; FX.sparkleBurst(o.x, o.y, 3); }   // 문제를 푸는 동안 부딪힐 것이 없게 졸개·예고를 치운다
  queue = []; warns = [];
  resc.gateIn = 0.55; resc.gx = e.x; resc.gy = e.y; clearShots(); FX.ring(e.x, e.y, 120, "#ffd95a", 0.5, 8); FX.sparkleBurst(e.x, e.y, 20); S.play("rescueBreak"); }
function updRescue(dt) {
  const R = resc, m = R.m;
  if (!R.told) { R.told = 1; FX.zoneBanner(K("별 구조 작전", "Star Rescue"), K("별 우리를 쏴서 열어요!", "Shoot the star cages!"), "#ffe45c"); }
  if (R.palT > 0 && !gate && (R.palT -= dt) <= 0) { const f = K(...RQ.NAMES[R.done]); FX.zoneBanner(K("별자리 완성!", "Constellation done!"), K(f + " 친구가 왔어요!", f + " joins you!"), "#ffe45c"); FX.sparkleBurst(palX, palY, 24); S.play("rescueFriend"); }
  if (R.endT > 0) { player.inv = 2; if ((R.endT -= dt) <= 0) gameOver(); return; }
  if (gate) { R.gateT += dt; return; }
  R.fightT += dt;
  if (R.gateIn > 0) { if ((R.gateIn -= dt) <= 0) openRescueGate(); return; }
  const cageUp = enemies.some(e => e.kind === "cage");
  if (m.phase === "flight") {
    R.t += dt;
    if (R.cage < RQ.FLIGHT_CAGES && !cageUp && R.t >= RT.cageAt[R.cage]) { R.cage++; spawnCage(FW * 0.5, spawnY(), ["", "run", "guard"][R.cage - 1]); }
    // 졸개 줄: 기존 대형을 그대로 쓰되 선물·별똥별·대장은 뺀다
    // 다음 줄은 앞줄이 거의 비었을 때만(끝없는 비행과 같은 박자). 별 우리가 떠 있을 때는 우리를 쏠 수 있게 두 마리만
    if (!queue.length && R.t < RT.flight - 4 && enemies.filter(e => e.kind !== "cage").length <= 1 && (R.gapT -= dt) <= 0) {
      wave = Math.min(3, 1 + Math.floor(R.t / 25)); R.gapT = 0.8;
      queue = cageUp ? [0.12, 0.88].map(x => ({ kind: "cloud", x, delay: 0 })) : formation(wave, Math.random, tune).filter(f => f.kind !== "gift" && f.kind !== "meteor");
    }
    if (R.t >= RT.flight && R.cage >= RQ.FLIGHT_CAGES && !cageUp) kingEnter();
  }
}
function openRescueGate() {
  openGate();
  gate.resc = true; gate.title = resc.m.phase === "flight" ? K("첫 방울이 정답이면 별을 구해요!", "First bubble right = star saved!") : K("첫 방울이 정답이면 방패가 와장창!", "First bubble right = shield smash!");
}
function rescueAnswered(ok) {
  const R = resc, m = R.m, was = m.phase; RQ.answer(m, ok); R.log.push(ok ? 1 : 0);
  if (ok) {
    rescueStar(); S.play("rescueStar"); shield = Math.min(2, shield + 1);   // 구한 별이 보호막도 한 겹(맞힌 만큼 안전하다)
    R.flyers.push({ x: player.x, y: player.y - 40, t: 0, dur: 0.9, to: was === "flight" ? "bomb" : "king" });
    if (was === "flight") FX.callout(K("별을 구했다! 빛 폭탄 +1", "Star saved! Light bomb +1"), 7, "#ffe45c", 1.8, true);
  } else {
    quizCool = 3;
    FX.callout(was === "flight" ? K("별을 놓쳤어요. 다음 별은 꼭!", "Missed it. Get the next one!") : K("대왕이 화났다! 피해요!", "The king is mad! Dodge!"), 7, "#ffb3b3", 1.6, true);
    if (R.king) R.king.n = 0;
    if (R.king) kingState(m.phase === "flee" ? "flee" : resc.m.little ? "fight" : "rage");
  }
  hud();
}
/* 깜깜 대왕 */
function kingEnter() {
  RQ.enterBoss(resc.m); queue = []; wave = 3;
  if (hearts < tune.hearts) { hearts++; pops.push({ x: player.x, y: player.y - 40, t: -0.5, w: 54, art: "heart" }); hud(); }   // 대장전 앞에서 하트 하나 채워 준다
  for (const e of enemies) { e.dead = true; FX.sparkleBurst(e.x, e.y, 4); }
  const hp = 1; resc.king = { kind: "boss", who: "blackout", x: FW / 2, y: spawnY() - 60, r: 62, hp, max: hp, vy: 100, t: 0, ph: "enter", pt: 0, shot: 2, n: 0, wob: 0, jolt: 0 };
  enemies.push(resc.king);
  FX.bossIntro(K("깜깜 대왕", "Blackout King"), ART.king, K("별은 다 내 거야!", "All the stars are mine!")); sfx.boss(); S.play("bossRumble"); setTimeout(() => S.shout("boss"), 1100);
}
function kingState(ph) { const k = resc.king; k.ph = ph; k.pt = 0; k.shot = ph === "fight" ? 1.1 : 0; k.wob = 0; k.spin = null; if (ph === "rage") S.play("warn"); if (ph === "fight" && !resc.shook) { resc.shook = 1; FX.callout(K("마구 쏴서 방패를 흔들어요!", "Keep shooting! Shake that shield!"), 7, "#ffe45c", 2, true); } }
const orb = (x, y, vx, vy) => { if (rain.length < 40) rain.push({ x, y, vx: vx * tune.speed, vy: vy * tune.speed, orb: true }); };
function breakShield(e) {
  const m = resc.m; e.jolt = 0.6;
  FX.stop(0.09); FX.shake(0.6); FX.flash("#ffffff", 0.3); FX.blast(e.x, e.y, 110, "#b9a2ff", 0.4); FX.ring(e.x, e.y, 260, "#ffe45c", 0.6, 10); FX.sparkleBurst(e.x, e.y, 26, ["#b9a2ff", "#ffffff", "#7fe3ff", "#ffe45c"]); S.play("rescueBreak");
  // 깨진 방패 조각
  for (let i = 0; i < 14 && sparks.length < 90; i++) { const a = i / 14 * 6.283; sparks.push({ x: e.x + Math.cos(a) * 80, y: e.y + Math.sin(a) * 70, vx: Math.cos(a) * 200, vy: Math.sin(a) * 160 - 60, life: rnd(0.5, 0.9), color: i % 2 ? "#cdbcff" : "#7fe3ff", shape: "star" }); }
  FX.callout(m.shield > 0 ? K("방패 와장창! 남은 방패 " + m.shield, "Smash! " + m.shield + " shields left") : K("방패가 다 깨졌다! 마구 쏴요!", "Shields gone! Fire away!"), 7, "#ffe45c", 1.6, true);
}
function kingAfterHit(e) { const m = resc.m; if (m.phase === "soft") { kingState("soft"); e.hp = e.max = Math.max(20, Math.round(powerNow() * 4.2)); S.play("bossPhase"); } else if (m.phase === "flee") kingState("flee"); else kingState("fight"); }
function updKing(e, dt) {
  const R = resc, m = R.m, hy = bossHoverY(), home = e.y >= hy - 1; e.pt += dt; if (e.jolt > 0) e.jolt -= dt;
  if (e.ph === "flee") { e.y -= 120 * dt; if (e.y < -110 && !R.endT) { e.dead = true; R.king = null; R.result = "flee"; R.endT = 0.4; } return; }
  if (e.ph === "soft") e.y += (Math.max(hy, Math.min(yr.min - 80, yr.home - 280)) - e.y) * Math.min(1, dt * 1.5);   // 힘이 빠져 축 처져 내려온다(번개처럼 짧은 무기도 닿게)
  if (!home) { e.y = Math.min(hy, e.y + e.vy * dt); return; }
  { const lo = 92, hi = FW - 92; e.sway = (e.sway || 0) + dt * (gate || e.ph === "strike" || e.ph === "enter" ? 0.15 : e.ph === "soft" ? 0.8 : 0.7); e.x += ((lo + hi) / 2 + Math.sin(e.sway) * (hi - lo) / 2 - e.x) * Math.min(1, dt * 3); }
  if (gate || R.gateIn > 0 || enemies.some(c => c.kind === "cage")) { e.pt -= dt; return; }          // 문제 중에는 쏘지 않는다
  if (e.ph === "enter") { if (e.pt > 0.5) kingState("strike"); }
  else if (e.ph === "strike") {                                                                      // 모은 빛 폭탄이 먼저 날아간다
    if (!m.bombs) { if (!R.flyers.length) kingAfterHit(e); return; }
    if (e.pt > 0.7 && !R.flyers.some(f => f.to === "strike")) { e.pt = 0; R.flyers.push({ x: player.x, y: player.y - 40, t: 0, dur: 0.55, to: "strike" }); S.play("rescueBomb"); }
  }
  else if (e.ph === "fight") {
    if ((e.shot -= dt) <= 0) {
      e.n++; e.shot = (m.little ? 2.8 : 2.2) / Math.max(0.75, tune.speed);
      // 방패가 깨질수록 새 공격이 섞인다: 부채 → 퍼짐 → 졸개 → 별똥별(예고 줄) → 소용돌이
      const kinds = m.little ? [1, 0, 1, 4] : m.shield > 3 ? [1, 2, 0] : m.shield > 1 ? [1, 3, 0, 2, 4] : [4, 1, 3, 2, 0], kind = kinds[(e.n - 1) % kinds.length], x0 = e.x, y0 = e.y + 50;
      if (kind === 4) { e.spin = { n: m.little ? 5 : 9, t: 0, a: 0.35 }; S.play("whirlShot"); }
      else if (kind === 3) { warns.push({ x: clamp(player.x, 24, FW - 24), t: 1.2 }, { x: clamp(player.x + (player.x < FW / 2 ? 1 : -1) * FW * 0.34, 24, FW - 24), t: 1.5 }); sfx.warn(); }
      else if (kind === 0) { for (const f of [0.2, 0.5, 0.8]) spawn({ kind: "cloud", x: f + rnd(-0.08, 0.08) }); }   // 졸개를 부른다
      else if (m.little) for (const k of [-1, 1]) orb(x0 + k * 40, y0, k * 20, 100);
      else if (kind === 1) { const a = clamp(Math.atan2(player.y - y0, player.x - x0), 0.9, 2.24); for (const k of [-1, 0, 1]) orb(x0, y0, Math.cos(a + k * 0.32) * 120, Math.sin(a + k * 0.32) * 120); }
      else for (let i = 0; i < 5; i++) orb(x0, y0, Math.cos(0.55 + i * 0.51) * 105, Math.sin(0.55 + i * 0.51) * 105);
    }
    if (e.hitFor > 0) { e.hitFor -= dt; e.wob = Math.min(1, e.wob + dt / RT.shake); }   // 맞히고 있는 시간만큼 찬다(무기 종류와 상관없이 8.5초면 가득)
    // 쏘면 방패가 흔들린다(깨지지는 않는다). 다 흔들리거나 시간이 되면 별 우리를 뱉는다
    if (e.spin && (e.spin.t -= dt) <= 0) { const s = e.spin; s.t = 0.14; orb(e.x, e.y + 50, Math.cos(s.a) * 105, Math.sin(s.a) * 105); s.a += m.little ? 0.6 : 0.31; if (--s.n <= 0) e.spin = null; }
    if (e.wob >= 1 && !e.fullTold) { e.fullTold = true; S.play("rescueFull"); FX.ring(e.x, e.y, 170, "#ffe45c", 0.4, 7); FX.shake(0.25); }
    if (e.wob >= 1 || e.pt > RT.fightMax) { e.fullTold = false; e.spin = null; spawnCage(e.x, e.y + 50, "king"); e.jolt = 0.5; S.play("bigPop"); e.pt = 0; e.wob = 0; const c = enemies[enemies.length - 1]; c.y1 = e.y + 135; }
  }
  else if (e.ph === "rage") {                                                                         // 1.2초 예고 뒤 넓은 탄막 한 번(한 칸이 비어 있다)
    if (!e.lane) { const n = Math.max(6, Math.round(FW / 62)), px = clamp(Math.floor(player.x / FW * n), 0, n - 1); e.lane = { n, hole: clamp(px + (Math.random() < 0.5 ? -2 : 2), 0, n - 2) }; }
    if (e.pt > 1.2) { const L0 = e.lane; e.lane = null; for (let i = 0; i < L0.n; i++) if (i !== L0.hole && i !== L0.hole + 1) orb((i + 0.5) * FW / L0.n, e.y + 40 + Math.abs(i - L0.n / 2) * 4, 0, 165); S.play("boom"); FX.shake(0.4); kingState("fight"); }
  }
  else if (e.ph === "soft") { if ((e.shot -= dt) <= 0) { e.shot = 1.5; for (const k of [-1, 1]) orb(e.x + k * 30, e.y + 40, k * 60, 120); } if (e.pt > RT.soft) { m.phase = "flee"; kingState("flee"); } }
}
function hitKing(e, amount) {
  const m = resc.m;
  if (!(e.flash > -0.2)) e.flash = 0.06;
  if (m.phase !== "soft" || e.ph !== "soft") { if (e.ph === "fight") e.hitFor = 0.3; return; }
  e.hp -= amount * (e.pt > 10 ? 8 : e.pt > 7.5 ? 4 : e.pt > 5 ? 2 : 1);
  if (!((e.numT || 0) > clock - 0.12)) { e.numT = clock; pops.push({ x: e.x + rnd(-44, 44), y: e.y - 30 + rnd(-10, 10), t: -0.5, w: 0, txt: String(Math.max(1, Math.round(amount))) }); }
  if (e.hp > 0) return;
  e.dead = true; resc.king = null; RQ.finish(m); resc.result = "win"; resc.endT = 2.6; rain = []; player.inv = 3;
  for (const o of enemies) if (o !== e) { o.dead = true; FX.sparkleBurst(o.x, o.y, 4); }
  rescueStar(); { const map = loadStarMap(); map.wins++; saveStarMap(map); }
  FX.stop(0.26); FX.flash("#ffffff", 0.36); FX.shake(0.6); FX.bossDefeat(e.x, e.y, 180); S.play("bossDown"); S.play("chainBoom"); setTimeout(() => S.shout("bossDown", true), 900);
  resc.flyers.push({ x: e.x, y: e.y, t: 0, dur: 1.4, to: "big" }); say(K("왕별을 구했다! 작전 성공!", "King star saved! Mission complete!"), true); hud();
}
// 날아가는 별·빛 폭탄(실제 시간)
function updRescueFlyers(rdt) {
  const R = resc, e = R.king;
  for (const f of R.flyers) { f.t += rdt; if (f.t < f.dur || f.done || f.to === "big") continue; f.done = true;
    if (f.to === "strike" && e) { RQ.strike(R.m); breakShield(e); }
    else if (f.to === "king" && e) { breakShield(e); kingAfterHit(e); }
    else if (f.to === "bomb") { S.play("star"); R.bump = 0.4; } }
  R.flyers = R.flyers.filter(f => !f.done); if (R.bump > 0) R.bump -= rdt;
}
const bombSpot = i => ({ x: 26 + i * 25, y: hudY() + 24 });
function drawRescueFlyers() {
  for (const f of resc.flyers) {
    const k = Math.min(1, f.t / f.dur), q = k * k * (3 - 2 * k), e = resc.king; let tx = FW / 2, ty = FH * 0.4;
    if (f.to === "bomb") ({ x: tx, y: ty } = bombSpot(Math.max(0, resc.m.bombs - 1))); else if (f.to !== "big" && e) { tx = e.x; ty = e.y; }
    const x = f.x + (tx - f.x) * q, y = f.y + (ty - f.y) * q - Math.sin(k * Math.PI) * 50, s = f.to === "big" ? 60 + q * 70 : 40;
    ctx.drawImage(FX.glow("#ffe45c"), x - s, y - s, s * 2, s * 2);
    ctx.save(); ctx.translate(x, y); ctx.rotate(f.to === "big" ? Math.sin(clock * 4) * 0.15 : f.t * 9); if (!sprite("star", 0, 0, s)) star(0, 0, s * 0.45, "#ffd95a"); ctx.restore();
  }
}
// 무대: 깜깜 밤하늘(하늘 그림 + 남색 덧칠 + 깜빡이는 작은 별)
const NIGHT = Array.from({ length: 34 }, (_, i) => ((h, k) => [h(k, 1), h(k, 2), 0.8 + h(k, 3) * 1.5, h(k, 4) * 6])((k, s) => { const v = Math.sin(k * 127.1 + s * 311.7) * 43758.5; return v - Math.floor(v); }, i));
function drawNight(side) {
  const g = ctx.createLinearGradient(0, 0, 0, FH); g.addColorStop(0, "rgba(8,8,42,.86)"); g.addColorStop(0.6, "rgba(22,20,84,.74)"); g.addColorStop(1, "rgba(58,40,120,.6)");
  ctx.fillStyle = g; ctx.fillRect(-side, 0, FW + side * 2, FH); ctx.fillStyle = "#fff6c8";
  for (const [x, y, r, p] of NIGHT) { ctx.globalAlpha = 0.35 + 0.35 * Math.sin(clock * 2 + p); ctx.beginPath(); ctx.arc(x * (FW + side * 2) - side, (y * FH + skyY * 0.35) % FH, r, 0, 7); ctx.fill(); }
  ctx.globalAlpha = 1;
}
const orbShot = prerender(48, (x, r) => { x.fillStyle = "#ffffff"; x.beginPath(); x.arc(r, r, 19, 0, 7); x.fill(); const g = x.createRadialGradient(r - 4, r - 5, 2, r, r, 15); g.addColorStop(0, "#ffd08a"); g.addColorStop(1, "#ff7a1a"); x.fillStyle = g; x.beginPath(); x.arc(r, r, 14.5, 0, 7); x.fill(); });
function drawCage(e, hit) {
  const x = e.x, y = e.y + Math.sin(e.t * 3) * 2, s = 78 + Math.sin(e.t * 6) * 3;
  ctx.drawImage(FX.glow("#ffd95a"), x - 62, y - 62, 124, 124);
  for (const k of [-1, 1]) sprite("shade", x + k * 38, y - 44 + Math.sin(e.t * 5 + k) * 3, 44);
  if (!sprite("cage", x, y, s, hit)) { star(x, y, 20, "#ffd95a"); ctx.strokeStyle = "#cdbcff"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, 32, 0, 7); ctx.stroke(); }
  const k = clamp(e.hp / e.max, 0, 1); ctx.fillStyle = "rgba(10,12,50,.8)"; ctx.fillRect(x - 30, y + 48, 60, 8); ctx.fillStyle = "#ffd95a"; ctx.fillRect(x - 28, y + 50, 56 * k, 4);
}
function drawKing(e, bob, hit) {
  const m = resc.m, shields = m.shield + resc.flyers.filter(f => f.to === "king").length, soft = e.ph === "soft", j = e.jolt > 0 ? Math.sin(e.jolt * 60) * 6 : e.ph === "rage" ? Math.sin(clock * 70) * 4 : (FX.reduced() ? 2 : 1 + e.wob * 8) * e.wob * Math.sin(clock * (34 + e.wob * 26)), x = e.x + j, y = e.y + bob * 2;
  if (e.lane) { const L0 = e.lane, w = FW / L0.n; ctx.fillStyle = "rgba(255,110,40," + (0.2 + 0.12 * Math.sin(clock * 24)).toFixed(3) + ")"; for (let i = 0; i < L0.n; i++) if (i !== L0.hole && i !== L0.hole + 1) ctx.fillRect(i * w, e.y + 60, w - 3, FH); }   // 예고: 올 길만 주황, 빈 길로 피한다
  if (gate) { ctx.save(); ctx.globalAlpha = 0.2; if (!sprite("king", x, y, 158)) puff(x, y, 60, "#2b2560", "grump"); ctx.restore(); ctx.globalAlpha = 1; return; }   // 문제 글자가 대왕 얼굴에 겹치지 않게 물러난다
  ctx.drawImage(FX.glow(soft ? "#ff9ec4" : "#9a7dff"), x - 130, y - 130, 260, 260);
  if (!sprite(soft ? "kingSoft" : "king", x, y, soft ? 158 + Math.sin(clock * 9) * 5 + (hit ? 10 : 0) : 158)) puff(x, y, 60, soft ? "#c9a8ff" : "#2b2560", "grump");
  if (soft) { bossBar(e); return; }
  // 어둠 방패: 남은 겹만큼 겹겹이 도는 고리
  ctx.lineCap = "round";
  for (let i = 0; i < shields; i++) { const r = 84 + i * 8, a0 = clock * (i % 2 ? -0.7 : 0.8) + i; ctx.strokeStyle = hit ? "#ffffff" : ["#b9a2ff", "#8f7bff", "#7fb0ff", "#c58bff", "#8fe0ff"][i]; ctx.lineWidth = 4.5; ctx.globalAlpha = 0.9; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(x, y, r, a0 + k * 2.094, a0 + k * 2.094 + 1.6); ctx.stroke(); } }
  ctx.globalAlpha = 1;
  for (let i = 0; i < RQ.SHIELDS; i++) { ctx.fillStyle = i < shields ? "#b9a2ff" : "rgba(255,255,255,.18)"; ctx.strokeStyle = "#14123c"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(e.x - 40 + i * 20, e.y + 100, 7.5, 0, 7); ctx.fill(); ctx.stroke(); }
  if (e.ph === "fight" && !gate) {   // 흔들림 막대: 다 차면 별 우리를 뱉는다
    const w = 156, bx = clamp(e.x - w / 2, 14, FW - w - 34), by = e.y + 116, full = e.wob >= 1;
    ctx.fillStyle = "rgba(10,12,50,.85)"; ctx.beginPath(); ctx.roundRect(bx - 3, by - 3, w + 6, 20, 10); ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = full && Math.floor(clock * 10) % 2 ? "#ffffff" : e.wob > 0.66 ? "#ff9a3c" : "#ffe45c"; ctx.beginPath(); ctx.roundRect(bx, by, Math.max(12, w * e.wob), 14, 7); ctx.fill();
    if (!sprite("cage", bx + w + 14, by + 6, 30 + (full ? Math.sin(clock * 16) * 4 : 0))) star(bx + w + 14, by + 6, 11, "#ffe45c");
  }
}
// 작전 표시줄(HUD 아래): 빛 폭탄 칸 셋, 1막은 대왕까지 남은 길
function drawRescueHud() {
  const m = resc.m; if (mode === "over") return;
  if (m.phase === "flight" || m.bombs) for (let i = 0; i < 3; i++) { const p = bombSpot(i), on = i < m.bombs - resc.flyers.filter(f => f.to === "bomb").length, s = on && i === m.bombs - 1 && resc.bump > 0 ? 1 + resc.bump : 1; ctx.fillStyle = "rgba(10,12,50,.7)"; ctx.beginPath(); ctx.arc(p.x, p.y, 12, 0, 7); ctx.fill(); ctx.strokeStyle = on ? "#ffe45c" : "rgba(255,255,255,.45)"; ctx.lineWidth = 2; ctx.stroke(); if (on) { ctx.drawImage(FX.glow("#ffe45c"), p.x - 20 * s, p.y - 20 * s, 40 * s, 40 * s); star(p.x, p.y, 9 * s, "#ffe45c"); } }
  if (m.phase === "flight" && !gate) { const w = Math.min(130, FW * 0.32), x = FW - w - 44, y = hudY() + 24, k = clamp(resc.t / RT.flight, 0, 1); ctx.fillStyle = "rgba(10,12,50,.7)"; ctx.beginPath(); ctx.roundRect(x - 4, y - 7, w + 8, 14, 7); ctx.fill(); ctx.fillStyle = "#b9a2ff"; ctx.beginPath(); ctx.roundRect(x, y - 3, Math.max(5, w * k), 6, 3); ctx.fill(); sprite("king", x + w + 20, y, 34); }
}
// 작전 결과판: 구한 별 → 별자리에 박히는 그림 → 내일 몇 개 더
let againText = "";
function drawPal() {   // 같이 나는 별 친구: 비행기 옆을 따라오고, 맞히면 한 바퀴 돈다(그림만, 부딪히거나 쏘지 않는다)
  const dt = Math.min(0.05, lastRdt), left = palX < player.x ? player.x > 100 : player.x > FW - 100, k = Math.min(1, dt * 5);
  if (!palX) { palX = player.x + 84; palY = player.y + 30; }
  palX += (clamp(player.x + (left ? -84 : 84), 26, FW - 26) - palX) * k; palY += (player.y + 26 + Math.sin(clock * 2.6) * 7 - palY) * k; if (palSpin > 0) palSpin -= dt;
  ctx.globalAlpha = gate ? 0.55 : 1; ctx.drawImage(FX.glow("#ffe9a0"), palX - 40, palY - 40, 80, 80);
  ctx.save(); ctx.translate(palX, palY); ctx.rotate(palSpin > 0 && !FX.reduced() ? (0.5 - Math.min(0.5, palSpin)) * 12.566 : Math.sin(clock * 3) * 0.12); if (!sprite("pal" + palNow, 0, 0, 54 + (palSpin > 0 ? 10 : 0))) star(0, 0, 15, "#ffd95a"); ctx.restore(); ctx.globalAlpha = 1;
}
function rescueOver() {
  const R = resc, m = R.m, map = loadStarMap(), win = R.result === "win", all = RQ.allDone(map), full = map.today >= RQ.DAY_CAP, done = R.done != null, con = done ? R.done : all ? Math.max(0, map.friend) : map.cur, n = map.cons[con], left = RQ.SIZES[con] - n, got = m.saved + (win ? 1 : 0), name = K(...RQ.NAMES[con]);
  mode = "over"; grab = null; disarm(); S.gate(false); gate = null; GameQuiz.close(); $("fork").hidden = true; document.body.classList.add("ended"); FX.clearText(); bannerT = 0;
  $("overTitle").textContent = win ? K("작전 성공!", "Mission complete!") : R.result === "flee" ? K("대왕이 달아났어요!", "The king ran away!") : K("잘 싸웠어요!", "Good fight!");
  $("overText").innerHTML = '<p class="rgot">' + K("구한 별 <b>" + got + "개</b>", "Stars saved <b>" + got + "</b>") + '</p><div class="rstars" aria-hidden="true">' + ic("star").repeat(got) + icOff("star").repeat(Math.max(0, 6 - got)) + "</div>" + RQ.conSvg(con, n, Math.min(R.added, n)) +
    '<p class="rnext">' + (all && !done ? K("별자리 일곱 개를 모두 완성했어요!", "All seven constellations are complete!") : left <= 0 ? K(name + " 별자리 완성! 이제 " + name + " 친구와 같이 날아요", name + " complete! Your star friend flies with you") : K(name + " 별자리까지 별 <b>" + left + "개</b> 더!", "<b>" + left + "</b> more for the " + name + "!")) + "</p>" +
    (!win && m.shield > 0 ? '<p class="rtip">' + K("대왕의 방패가 " + m.shield + "겹 남았어요. 첫 방울에 맞히면 깨져요!", m.shield + " shields left. First-try answers break them!") + "</p>" : "") +
    (all && !done ? (map.friend < 0 ? "" : '<p class="rtip">' + K(name + " 친구와 같이 날았어요", "You flew with your " + name + " friend") + "</p>")
      : all ? '<p class="rtip">' + K("별자리 일곱 개를 모두 완성했어요! 대단해요!", "All seven constellations are complete! Amazing!") + "</p>"
      : full ? '<p class="rtip">' + K("오늘 별 여섯 개를 다 모았어요! 내일은 " + RQ.NAMES[map.cur][0] + " 별자리에 별 " + Math.min(6, RQ.SIZES[map.cur] - map.cons[map.cur]) + "개를 채워요", "All 6 stars for today! Tomorrow: " + Math.min(6, RQ.SIZES[map.cur] - map.cons[map.cur]) + " more for the " + RQ.NAMES[map.cur][1]) + "</p>" : "");
  $("againBtn").textContent = all || full ? K("연습으로 한 번 더 (지도 별은 그대로)", "Practice again (map stars stay)") : K("한 번 더 출동!", "Go again!"); $("againBtn").classList.toggle("small", all || full);
  if ($("overPilot")) $("overPilot").hidden = true;
  const o = $("over"); o.classList.add("solo", "resc"); o.classList.remove("young", "fits"); { const c = $("confetti"); if (c) c.remove(); }
  o.hidden = false; o.classList.add("fresh"); overLock = 0.55; S.play(win ? "rescueWin" : "medal");
  paintTrails(); paintGoals(); paintRescue();
}
function paintRescue() {
  const b = $("rescueBtn"); if (!b) return; b.hidden = !RESCUE_ON; if (!RESCUE_ON) return;
  const map = loadStarMap(), c = map.cur, all = RQ.allDone(map), full = map.today >= RQ.DAY_CAP; palNow = map.friend; if (palNow >= 0) palX = 0;
  b.innerHTML = RQ.conSvg(c, map.cons[c]) + '<span class="rt"><b>' + K("별 구조 작전", "Star Rescue") + "</b><small>" + (all ? K("별자리 일곱 개 모두 완성!", "All 7 constellations done!") : full ? K("오늘 별 6/6 다 모음! 내일 또 와요", "Today 6/6! Come back tomorrow") : K(RQ.NAMES[c][0] + " 별자리 ", RQ.NAMES[c][1] + " ") + map.cons[c] + "/" + RQ.SIZES[c] + K(" · 오늘 별 ", " · Today ") + map.today + "/" + RQ.DAY_CAP) + "</small></span>" + (map.seen ? "" : '<i class="rnew">NEW</i>');
}
/* 별자리 지도 판(작전 전에 뜬다). 처음 온 아이에게는 놀이 방법 그림 셋, 그다음부터는 오늘 구할 친구 고르기 + 모은 별 친구 */
let mapHow = false, mapLock = 0;
function paintMap() {
  const map = loadStarMap(), all = RQ.allDone(map), full = map.today >= RQ.DAY_CAP, got = RQ.friends(map), nmOf = i => K(...RQ.NAMES[i]), box = $("rmap");
  const pal = i => '<i class="fr" style="--f:' + i + '"></i>';
  const how = '<div class="rhow"><div><img src="art/cage.webp?v=1" alt=""><b>1</b><span>' + K("별 우리를<br>쏴서 열어요", "Shoot the<br>star cage") + '</span></div><div><em>5</em><b>2</b><span>' + K("첫 방울에<br>정답이면 별!", "First bubble<br>right = star!") + '</span></div><div><i class="kg"></i><b>3</b><span>' + K("모은 별로 대왕<br>방패를 깨요", "Stars smash the<br>king's shield") + "</span></div></div>" +
    '<p class="rline">' + K("별 5개를 모으면 <b>토끼 친구</b>가 옆에서 같이 날아요!", "Collect 5 stars and a <b>rabbit friend</b> flies with you!") + "</p>";
  const today = '<div class="rday" aria-label="' + K("오늘 모은 별 ", "Stars today ") + map.today + "/" + RQ.DAY_CAP + '"><span>' + K("오늘 별", "Today") + "</span>" + ic("star").repeat(map.today) + icOff("star").repeat(RQ.DAY_CAP - map.today) + "</div>";
  const cs = all ? [] : RQ.choices(map);
  const picks = '<p class="rline">' + (all ? K("별자리를 모두 완성했어요! 같이 날 친구를 골라요", "Every constellation is complete! Pick a friend to fly with") : cs.length > 1 ? K("다음에 누구를 구할까요?", "Who will you rescue next?") : K(nmOf(cs[0]) + " 별자리를 채워요", "Fill the " + nmOf(cs[0]))) + '</p><div class="rpick n' + cs.length + '">' +
    cs.map(i => '<button type="button" data-con="' + i + '" aria-pressed="' + (i === map.cur) + '">' + RQ.conSvg(i, map.cons[i]) + "<b>" + nmOf(i) + "</b><span>" + ic("star") + " " + map.cons[i] + "/" + RQ.SIZES[i] + "</span></button>").join("") + "</div>";
  const pals = '<div class="rpals" role="group" aria-label="' + K("별 친구", "Star friends") + '">' + RQ.SIZES.map((_, i) => got.includes(i) ? '<button type="button" data-pal="' + i + '" aria-label="' + nmOf(i) + '" aria-pressed="' + (map.friend === i) + '">' + pal(i) + "</button>" : '<span class="lock">' + pal(i) + "</span>").join("") + "</div>" +
    '<p class="rsmall">' + (got.length ? map.friend >= 0 ? K(nmOf(map.friend) + " 친구가 같이 날아요 · 친구 " + got.length + "/7", nmOf(map.friend) + " flies with you · " + got.length + "/7 friends") : K("친구를 누르면 같이 날아요", "Tap a friend to fly together") : K("별자리를 완성하면 별 친구가 생겨요", "Complete a constellation to get a star friend")) + "</p>";
  box.innerHTML = '<button type="button" class="rx" id="rmapX" aria-label="' + K("닫기", "Close") + '">✕</button>' + (mapHow ? "" : '<button type="button" class="rq" id="rmapHow" aria-label="' + K("놀이 방법", "How to play") + '">?</button>') +
    "<h1>" + (mapHow ? K("별 구조 작전", "Star Rescue") : K("별자리 지도", "Star Map")) + "</h1>" + '<div class="rbody">' + (mapHow ? how : "<div>" + today + picks + "</div><div>" + pals + "</div>") + "</div>" +
    '<button type="button" class="go' + (!mapHow && (full || all) ? " small" : "") + '" id="rmapGo">' + (!mapHow && all ? K("대왕과 한 판 더!", "Fight the king again!") : !mapHow && full ? K("연습 출동 (오늘 별은 다 모았어요)", "Practice (today's stars are done)") : K("출동!", "Go!")) + "</button>";
}
function openMap() { if (mode !== "start") return; S.play("tap"); S.loadRescue(); mapHow = !loadStarMap().seen; mapLock = performance.now() + 450; paintMap(); $("start").hidden = true; $("rmap").hidden = false; }
function closeMap() { $("rmap").hidden = true; const s = $("start"); s.hidden = false; s.style.pointerEvents = "none"; setTimeout(() => { s.style.pointerEvents = ""; }, 400); paintRescue(); }   // 닫은 자리를 두 번 눌러 엉뚱한 단추가 눌리지 않게
againText = $("againBtn").textContent; paintRescue();
if ($("rescueBtn") && RESCUE_ON) {
  $("rescueBtn").addEventListener("click", openMap);
  $("rmap").addEventListener("click", ev => {
    const b = ev.target.closest("button"); if (!b || performance.now() < mapLock) return;
    if (b.id === "rmapGo") return beginRescue();
    if (b.id === "rmapX") { S.play("tap"); if (mapHow && loadStarMap().seen) { mapHow = false; mapLock = performance.now() + 300; return paintMap(); } return closeMap(); }
    if (b.id === "rmapHow") { mapHow = true; mapLock = performance.now() + 300; S.play("tap"); return paintMap(); }
    const map = loadStarMap(); if (b.dataset.con) RQ.pick(map, +b.dataset.con); else if (b.dataset.pal) RQ.pickFriend(map, +b.dataset.pal);
    saveStarMap(map); palNow = map.friend; palX = 0; if (b.dataset.pal && palNow >= 0) S.play("rescueStar"); else S.play("tap"); paintMap();
  });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && mode === "start") { paintRescue(); if (!$("rmap").hidden) paintMap(); } });   // 켜 둔 채 날이 바뀌면 오늘 별을 새로 센다
}

resize(); startDemo();
// 미리보기·테스트가 프레임 없이도 한 걸음씩 돌려 볼 수 있게 내놓는다(주소에 ?qa=1 일 때만).
if (new URLSearchParams(location.search).get("qa") === "1") window.__plane = { begin, kinds: () => enemies.map(e => e.kind + (e.ph != null ? ":" + e.ph : "")), count: () => ({ n: enemies.filter(e => e.kind !== "boss" && e.kind !== "gift").length, wave, dist: Math.round(dist || 0), mode }), immortal: () => { try { player.inv = 1e9; } catch (_) {} }, step: dt => { advance(dt); render(); }, tick: dt => { advance(dt); }, render, fx: () => Object.assign(FX.qa(), { workMs: +workMs.toFixed(2) }), ult: () => startUlt(false), miniUlt: () => startUlt(true), fxApi: FX, ultRules: ULT_RULES, ultState: () => ({ gauge, star: ultStar ? { x: ultStar.x, y: ultStar.y } : null, queued: ultQueued, at: ultAt, tries: ultTries, earned: ultEarned, on: ultOn() }), fillGauge: v => { gauge = v; }, catchUltStar: () => { if (ultStar) { ultStar.x = player.x; ultStar.y = player.y; ultStar.held = true; } }, kill: e => damage(e, e.hp + 1), power: () => ({ over, mul: powerMul(), shield }), solveAt: (lv, first = true) => { level = lv; quiz = { firstTry: first }; return solve(first, null); }, demo: () => ({ on: demo, y: demoY, top: yr.min, wave, level, path, enemies: enemies.length, hearts }), get s() { return { mode, demo, level, hearts, wave, dist, solved, enemies: enemies.length, bullets: bullets.length, drops: drops.length, shield, pilot, stars, trail }; }, set: o => { if (o.level) level = o.level; if (o.main || o.side) path = Object.assign({}, path, o.main ? { main: o.main } : {}, o.side ? { side: o.side } : {}); if (o.shield != null) shield = o.shield; if (o.wave) wave = o.wave; if (o.dist) dist = o.dist; if (o.stars != null) { stars = o.stars; paintTrails(); } if (o.trail != null) trail = o.trail; hud(); }, spawn, player: () => player, answer: () => { const q = GameQuiz && GameQuiz.peek(); return q && q.kind === "ask" ? q.answer : null; }, quiz: () => (GameQuiz ? GameQuiz.peek() : null), setPilot: i => pickPilot(i), world: () => ({ enemies, drops, rain }), pizza: () => eatPizza({ x: player.x, y: player.y - 40, art: SNACK_ART[0] || "pop" }), drop: () => drops.push({ x: player.x, y: player.y - 60, vy: 70, t: 0 }), hurt, path: () => path, yr: () => yr, openQuiz, openFork: kind => openFork(kind, () => resume(weaponLabel(level, path) + "!", true)), guard: () => { if (guard) return { panel: guard.panel.id, armIn: Math.round(guard.armAt - performance.now()) }; const q = GameQuiz && GameQuiz.peek(); return q ? { panel: "quiz", armIn: q.armIn } : null; }, extra: () => ({ smoke: smoke.length, zaps: zaps.length, bombs: bombs.length, booms: booms.length }), gate: () => gate && { text: gate.text, row: gate.row.map(d => ({ x: d.x, y: d.y, v: d.v, ok: d.ok, dead: d.dead })) }, sfxLog: () => S.qa.log(), sfx: S.qa, solve: firstTry => { const r = solve(firstTry !== false, null); return r; } };
if (window.__plane) Object.assign(window.__plane, { rescue: beginRescue, resc: () => resc, field: () => ({ FW, FH, scale, offX }), quit: gameOver });
requestAnimationFrame(frame);
