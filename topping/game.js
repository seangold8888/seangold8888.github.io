// 토핑 대행진 — 저녁 식탁 90초 시험판 (프로토타입, 단일 파일)
(() => {
"use strict";
// 게임판 크기는 화면 비율을 따른다(11-29 출시 검수: 폰 위아래 회색 띠, 패드 가로 양옆 60% 빈칸).
//  세로 화면: 폭 540 고정, 높이가 길어짐(최대 1280) — 늘어난 만큼 하늘·길이 길어진다.
//  가로 화면: 높이 960 고정, 폭이 넓어짐(최대 1800) — 식탁·소품·배경이 옆까지 찬다.
let W = 540, H = 960, HOR = 300, CROWD_Y = 790, ZOOM = 1, VHOR = 300, SAFE_T = 0, UIS = 1;
const ZC = 520;   // 가로 화면 확대 중심(높이). 확대하면 길·무리·문이 커져 넓은 화면을 채운다
const F = 320, ROADPX = 240;
const Q = new URLSearchParams(location.search);
const QA = Q.has("qa"), AUTO = Q.has("auto");
const cv = document.getElementById("c"), ctx = cv.getContext("2d");
const wrap = document.getElementById("wrap");
let scale = 1, dpr = 1;
function fit() {
  const a = innerWidth / Math.max(1, innerHeight);
  if (a < 540 / 960) { W = 540; H = Math.round(Math.min(1280, 540 / a)); }
  else { H = 960; W = Math.round(Math.min(1800, 960 * a)); }
  HOR = Math.round(300 + (H - 960) * 0.45); CROWD_Y = H - 170;
  ZOOM = W > 760 ? Math.min(1.32, W / 1050) : 1; UIS = W > 760 ? 1.3 : 1;   // 가로(패드): 위쪽 글자·판도 1.3배 VHOR = ZC - (ZC - HOR) * ZOOM;   // 보이는 지평선
  scale = Math.min(innerWidth / W, innerHeight / H);
  // 노치·다이나믹 아일랜드: CSS env(safe-area-inset-top) 를 게임 단위로
  try { const pr = document.getElementById("safeProbe"); SAFE_T = pr ? pr.getBoundingClientRect().height / scale : 0; } catch (e) { SAFE_T = 0; }
  dpr = Math.min(1.5, window.devicePixelRatio || 1);   // 2배면 폰에서 칠할 픽셀이 너무 많아 버벅임
  wrap.style.width = W * scale + "px"; wrap.style.height = H * scale + "px"; wrap.style.setProperty("--s", scale);
  wrap.style.setProperty("--w", W); wrap.style.setProperty("--h", H);
  cv.width = Math.round(W * scale * dpr); cv.height = Math.round(H * scale * dpr);
}
addEventListener("resize", fit); fit();

// ---------- 언어(11-29): 앱판 = 영어 기본, 한국어는 첫 화면 🌐 버튼으로. 허브판(edition-hub.js lang:"ko") = 한국어 기본 ----------
const LANG = (() => {
  const q = Q.get("lang"); if (q === "en" || q === "ko") return q;
  let s = null; try { s = localStorage.getItem("tp_lang"); } catch (e) {}
  if (s === "en" || s === "ko") return s;
  return (window.TP_EDITION && window.TP_EDITION.lang) || "en";
})();
const EN = LANG === "en";
document.documentElement.lang = LANG; document.body.classList.toggle("en", EN);
const I18N = {
  en: {
    lv: "Stage {lv}", clear: "Stage {lv} clear!", goal: "GOAL", unlockOk: "Unlocked! {r}", locked: "Locked!", slip: "Slippery! Steer early!",
    lockEven: "EVEN", lockOdd: "ODD", lockGte: "{v} or more",
    m_gate3: "NEW: 3 gates! Pick the best one!", m_moving: "NEW: Gates swap places! Watch closely!", m_roll: "NEW: Rolling balls! Dodge them!",
    m_lock: "NEW: Locked gate! Match the rule to unlock!", m_order: "NEW: Order matters! Which step first?", m_cage: "NEW: Rescue! Pay some pups, then double!",
    m_slip: "NEW: Slippery floor! Steer early!", m_fever: "NEW: Hit the exact number for a Treat Storm!",
    title: "PIZZA PARADE", docTitle: "Pizza Parade", start: "{title}!", startFr: "{title}! +{n} friends",
    storm: "TREAT STORM!", stormBar: "Treat storm · points ×2", milestone: "WOW! {m} {unit}!", exact: "Exactly {t}! Amazing!",
    gain: "+{g}", oops: "{op} oops!", shieldSave: "Shield saved your {n} streak!", missT: "So close!", missMine: "You picked {op} → {r}", missBest: "Best: {op} → {r}",
    rescue: "{name} brought more friends!", charge: "Charge!", sweep: "Clean sweep!", pizza: "Pizza time!", dodge: "Dodge and attack!", bigBall: "Giant ball! Dodge!",
    ouch: "Ouch! -{n}", dodged: "Dodged!", shieldBreak: "Shield smashed!", shieldCrack: "Cracked! Get more than {n}!", shieldNum: "Number shield!",
    ultReady: "Super move ready!", ultKid: "{name}'s super move!", superPre: "Super ", make: "Make exactly {t}!", more: "More than {n}!",
    tutN: "◀ Swipe to pick a gate ▶", tutL: "◀ Swipe to get MORE {unit}!", tutR: "Swipe to get MORE {unit}! ▶", streak: "{n} in a row", combo: "Combo {n}",
    ultCharge: "Super", ultTop: "WOOF", ultTopHub: "HYA!", ultBot: "Super!", tap: "Tap!", hya: "Hya!", or: "or", cardMake: "Make exactly {t}", cardMore: "More than {n}",
    next: "Next: {icon} {name} ▶", allDone: "🏆 Super Boss challenge ▶<small>Tougher bosses with giant balls · bones ×2</small>",
    whyDaily: "⭐ Bonus stage: {coin} ×2", whySuper: "👑 Super boss: {coin} ×2", allClear: "🏆 All stages cleared!", superNext: "👑 A Super Boss appears next time!",
    newStage: "New stage unlocked! {icon} {name}", need2: "Get 2 stars to open the next stage", newStk: "New sticker!", starsPlus: "⭐ +{n} stars",
    rinfo: "{c} / {n} correct", pts: "{n}", notYet: "Not yet", max: "MAX!", wearing: "Wearing", wear: "Wear", bonus: "Bonus ×2", sideBonus: "⭐ Bonus ×2",
    ask: "How old are you? Tap to play!", ageB: "{n}", ageS: "years old", goAge: "Play! · Age {n}", ageChg: "Change age ▾", bookBtn: "📒 Stickers", shopBtn: "💪 Power Up",
    bookTitle: "📒 Sticker Book", bookHint: "1 star = 1 new sticker!", close: "Close", shopTitle: "💪 Power Up", accTitle: "🎩 Dress Up",
    shopHint: "Finish a stage to earn {coin}. More right answers, more {coin}!", again: "Play again!", home: "Home", who: "Who's running?", go: "Go!",
    parents: "Parents", pTitle: "For Parents", pAsk: "Grown-ups: tap these numbers", pWrong: "Not quite — try again", privacy: "📄 Privacy Policy",
    langSwitch: "🌐 한국어로 보기", voOn: "Voice guide: ON", voOff: "Voice guide: OFF", reset: "🗑️ Erase all progress", resetQ: "Erase all stickers, stars and bones on this device? This can't be undone.",
    pNote: "No ads · No tracking · No accounts · No purchases in this version.<br>Progress is saved only on this device.", nextGoal: "Next goal: {g}",
    goal3: "3 stars here → Super Boss", goal2: "2 stars → open {icon} {name}",
  },
  ko: {
    lv: "{lv} 판", clear: "{lv} 판 통과!", goal: "도착", unlockOk: "잠금 해제! {r}", locked: "잠겼다!", slip: "미끄러워! 미리 움직여요!",
    lockEven: "짝수", lockOdd: "홀수", lockGte: "{v} 이상",
    m_gate3: "새 장치: 문 3개! 제일 좋은 문을 골라요!", m_moving: "새 장치: 문이 자리를 바꿔요! 잘 봐요!", m_roll: "새 장치: 굴러오는 공! 피해요!",
    m_lock: "새 장치: 잠긴 문! 조건을 맞추면 열려요!", m_order: "새 장치: 계산 순서! 무엇을 먼저?", m_cage: "새 장치: 친구 구출! 몇 마리 내고 두 배로!",
    m_slip: "새 장치: 미끄러운 바닥! 미리 움직여요!", m_fever: "새 장치: 딱 맞추면 토핑 폭풍!",
    title: "토핑 대행진", docTitle: "토핑 대행진 시험판", start: "{title}!", startFr: "{title}! 친구 +{n}",
    storm: "토핑 폭풍!", stormBar: "토핑 폭풍 점수 ×2", milestone: "와르르! {m}마리!", exact: "딱 {t}! 대단해!",
    gain: "+{g}점", oops: "{op} 앗!", shieldSave: "방패가 {n}연속을 지켰어!", missT: "아깝다!", missMine: "내 선택 {op} → {r}", missBest: "정답 {op} → {r}",
    rescue: "", charge: "돌격!", sweep: "싹쓸이!", pizza: "피자로 변신!", dodge: "피하면서 공격!", bigBall: "대왕공이 온다! 피해!",
    ouch: "으앗! -{n}", dodged: "휙! 피했다", shieldBreak: "방패 와장창!", shieldCrack: "방패에 금이 갔어! {n}보다 많게!", shieldNum: "숫자 방패!",
    ultReady: "필살기 준비!", ultKid: "{name} 필살기!", superPre: "슈퍼 ", make: "딱 {t} 만들기!", more: "{n}보다 많게!",
    tutN: "◀ 밀어서 문을 골라요 ▶", tutL: "◀ 친구가 더 많아지는 쪽으로!", tutR: "친구가 더 많아지는 쪽으로! ▶", streak: "{n}연속", combo: "콤보 {n}",
    ultCharge: "필살기", ultTop: "멍멍", ultTopHub: "얍!", ultBot: "필살기!", tap: "눌러!", hya: "얍!", or: "또는", cardMake: "딱 {t} 만들기", cardMore: "{n}보다 많게",
    next: "다음: {icon} {name} ▶", allDone: "🏆 1판부터 슈퍼 대장 도전 ▶<small>대장이 더 세고 대왕공을 던져요 · 코인 ×2</small>",
    whyDaily: "⭐ 보너스 판: {coin} ×2", whySuper: "👑 슈퍼 대장: {coin} ×2", allClear: "🏆 모든 판 클리어!", superNext: "👑 다음엔 슈퍼 대장이 나와요!",
    newStage: "새 스테이지 열림! {icon} {name}", need2: "별 2개면 다음 스테이지가 열려요", newStk: "새 스티커!", starsPlus: "⭐ 별 +{n}",
    rinfo: "{c} / {n} 정답", pts: "{n}점", notYet: "아직 없음", max: "최고!", wearing: "쓰는 중", wear: "쓰기", bonus: "보너스 ×2", sideBonus: "⭐ 보너스 ×2",
    ask: "몇 살이에요? 누르면 출발!", ageB: "{n}살", ageS: "", goAge: "{n}살로 출발!", ageChg: "나이 바꾸기 ▾", bookBtn: "📒 스티커북", shopBtn: "💪 강해지기",
    bookTitle: "📒 스티커북", bookHint: "별 1개 = 새 스티커 1장!", close: "닫기", shopTitle: "💪 강해지기", accTitle: "🎩 꾸미기",
    shopHint: "판을 끝내면 {coin} 받아요. 맞힐수록 많이!", again: "한 번 더!", home: "처음 화면", who: "누가 달릴까요?", go: "출발!",
    parents: "부모님", pTitle: "부모님 확인", pAsk: "어른만: 아래 숫자를 차례로 눌러 주세요", pWrong: "다시 해 주세요", privacy: "📄 개인정보 처리방침",
    langSwitch: "🌐 View in English", voOn: "음성 안내: 켜짐", voOff: "음성 안내: 꺼짐", reset: "🗑️ 기록 모두 지우기", resetQ: "이 기기의 스티커·별·뼈다귀를 모두 지울까요? 되돌릴 수 없어요.",
    pNote: "광고 없음 · 추적 없음 · 계정 없음 · 이 판엔 결제 없음.<br>기록은 이 기기 안에만 저장돼요.", nextGoal: "다음 목표: {g}",
    goal3: "이 판 별 3개 → 슈퍼 대장", goal2: "별 2개 → {icon} {name} 열림",
  },
};
const t = (k, v = {}) => String(I18N[LANG][k] ?? I18N.en[k] ?? k).replace(/\{(\w+)\}/g, (_, n) => v[n] ?? "");

const rand = (a, b) => a + Math.random() * (b - a);
const ri = (a, b) => Math.floor(rand(a, b + 1));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pick = a => a[Math.floor(Math.random() * a.length)];
const proj = (x, z) => { const s = F / (F + z); return { x: W / 2 + x * ROADPX * s, y: HOR + (CROWD_Y - HOR) * s, s }; };
// 영어 = Fredoka(둥근 본문) + Lilita One(굵은 게임 제목), 한국어 = 주아 + 검은고딕. 글자가 없으면 다음 글꼴로 넘어감
const FONT = EN ? 'PlayNunito, PlayRound, "Fredoka","Jua","Apple SD Gothic Neo",sans-serif' : 'PlayNunito, PlayRound, "Jua","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
const BIG = EN ? 'PlayNunito, PlayRound, "Lilita One","Black Han Sans","Jua",sans-serif' : 'PlayNunito, PlayRound, "Black Han Sans","Jua","Apple SD Gothic Neo",sans-serif';
if (document.fonts) { document.fonts.load('40px "Jua"'); document.fonts.load('40px "Black Han Sans"'); if (EN) { document.fonts.load('600 40px "Fredoka"'); document.fonts.load('40px "Lilita One"'); } }
// 게임식 글자: 그림자 + 굵은 남색 테두리 + 위아래 그라데이션 + 위쪽 하이라이트
// 게임 글씨(그림자+남색 테두리+그라데이션). 굵은 둥근 테두리는 처음 그릴 때 매우 느려서(한 번에 수십 ms),
// 글씨마다 정해진 크기 칸(bucket)으로 한 번 그려 두고 늘려 붙인다. 크기가 매 프레임 바뀌어도 다시 그리지 않음.
(function warmFonts() {
  try {
    const me = document.currentScript && document.currentScript.src; if (!me || !document.fonts) return;
    fetch(me).then(r => r.text()).then(t => {
      const ko = [...new Set((t + ED.cast.map(c => c.name).join("")).match(/[가-힣]/g) || [])].join("") + "0123456789!?×÷+−";
      document.fonts.load(`40px ${BIG}`, ko); document.fonts.load(`40px ${FONT}`, ko);
    }).catch(() => {});
  } catch (e) {}
})();
const GT_BUCKETS = [20, 28, 36, 48, 64, 84, 110, 140];
const gtCache = new Map();
// 글꼴이 늦게 도착하면 그 전에 대체 글꼴로 만든 글씨 그림을 버리고 다시 만든다
if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", () => gtCache.clear());
function gtSprite(str, bucket, font, c1, c2, c3, st) {
  const key = str + "|" + bucket + "|" + font + "|" + c1 + c2 + c3 + st;
  let e = gtCache.get(key);
  if (e) { gtCache.delete(key); gtCache.set(key, e); return e; }
  const R = Math.min(2, Math.max(1, scale * dpr)), size = bucket * R, mc = document.createElement("canvas").getContext("2d");
  mc.font = `${size}px ${font}`; const tw = Math.ceil(mc.measureText(str).width), pad = Math.ceil(size * 0.3);
  const mk2 = () => { const c = document.createElement("canvas"); c.width = Math.max(1, tw + pad * 2); c.height = Math.ceil(size * 1.7); const x = c.getContext("2d"); x.font = mc.font; x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round"; return [c, x]; };
  const [c, x] = mk2(), [f, y] = mk2(), cx = c.width / 2, cy = c.height / 2;
  // 테두리 = 글자를 둥글게 여러 번 찍기(굵은 strokeText 보다 훨씬 빠름)
  const ring = (r, col, dy) => { x.fillStyle = col; const n = Math.max(12, Math.min(32, Math.round(r * 0.9))); for (let i = 0; i < n; i++) { const a = i / n * 6.2832; x.fillText(str, cx + Math.cos(a) * r, cy + dy + Math.sin(a) * r); } x.fillText(str, cx, cy + dy); };
  x.globalAlpha = 0.45; ring(Math.max(1.5, size * 0.13), "#000", size * 0.09); x.globalAlpha = 1;
  ring(Math.max(1.5, size * 0.11), st, 0);
  const g = y.createLinearGradient(0, cy - size * 0.5, 0, cy + size * 0.45); g.addColorStop(0, c1); g.addColorStop(0.55, c2); g.addColorStop(1, c3);
  y.fillStyle = g; y.fillText(str, cx, cy);
  y.globalAlpha = 0.35; y.lineWidth = Math.max(1, size * 0.04); y.strokeStyle = "#fff"; y.strokeText(str, cx, cy - size * 0.03);
  e = { c, f, tw: tw / R, w: c.width / R, h: c.height / R };
  gtCache.set(key, e);
  if (gtCache.size > 400) gtCache.delete(gtCache.keys().next().value);
  return e;
}
// 자주 쓰는 숫자·기호·짧은 말은 한가할 때 미리 만들어 둔다(게임 중 첫 등장 때 멈칫 없게)
function warmGlyphs() {
  const jobs = [], bs = [48, 64, 84];
  const toks = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "+", "−", "×", "÷"];
  const ST = [[BIG, "#ffffff", "#ffe066", "#ffe066", "#2a1050"], [BIG, "#ffffff", "#c8f7ff", "#5ad1ff", "#2a1050"], [BIG, "#ffffff", "#ffd1dc", "#ff6b8b", "#2a1050"], [BIG, "#fff8d6", "#ffd23f", "#ff9f1c", "#2a1050"],
    [FONT, "#ffffff", "#ffe066", "#ffb703", "#2a1050"], [FONT, "#ffffff", "#ffffff", "#cfe8ff", "#2a1050"]];
  for (const st of ST) for (const b of (st[0] === BIG ? bs : [36, 48])) for (const t of toks) if (st[0] === BIG || /^[0-9]$/.test(t)) jobs.push([t, b, st]);
  const step = () => { const t0 = performance.now(); while (jobs.length && performance.now() - t0 < 6) { const [t, b, st] = jobs.shift(); gtSprite(t, b, ...st); } if (jobs.length) setTimeout(step, 40); };
  step();
}
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => setTimeout(warmGlyphs, 300)); else setTimeout(warmGlyphs, 1500);
function gtext(str, x, y, size, o = {}) {
  str = String(str); if (!str || size < 1) return;
  const c1 = o.c1 || "#ffffff", c2 = o.c2 || "#ffe066", st = o.stroke || "#2a1050", font = o.font || BIG;
  const bucket = GT_BUCKETS.find(b => b >= size) || GT_BUCKETS[GT_BUCKETS.length - 1];
  // 숫자는 한 자씩(점수·콤보·마리 수가 바뀌어도 새로 그리지 않게), 글자 덩어리는 통째로
  const parts = (str.match(/[0-9]|[^0-9]+/g) || []).map(t => gtSprite(t, bucket, font, c1, c2, o.c3 || c2, st));
  const tw = parts.reduce((a, e) => a + e.tw, 0);
  let k = size / bucket; if (o.max && tw * k > o.max) k = o.max / tw;
  const al = o.align || "center";
  let cx = al === "left" ? x : al === "right" ? x - tw * k : x - tw * k / 2;
  const xs = parts.map(e => { const v = cx - (e.w - e.tw) / 2 * k; cx += e.tw * k; return v; });
  for (const layer of ["c", "f"]) parts.forEach((e, i) => ctx.drawImage(e[layer], xs[i], y - e.h * k / 2, e.w * k, e.h * k));
}
// 게임 UI 판: 남색 그라데이션 + 금테 + 위쪽 광택
function panel(x, y, w, h, r, o = {}) {
  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.beginPath(); ctx.roundRect(x, y + 4, w, h, r); ctx.fill();
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, o.top || "#3b2a8a"); g.addColorStop(1, o.bot || "#160c3d");
  ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = o.rim || "#f6c544"; ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,.18)"; ctx.beginPath(); ctx.roundRect(x + 4, y + 3, w - 8, h * 0.42, r * 0.8); ctx.fill();
  ctx.restore();
}
function starIcon(x, y, r) {
  ctx.save(); ctx.translate(x, y); ctx.beginPath();
  for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * 0.45 : r; ctx.lineTo(Math.sin(i * Math.PI / 5) * rr, -Math.cos(i * Math.PI / 5) * rr); }
  ctx.closePath(); const g = ctx.createLinearGradient(0, -r, 0, r); g.addColorStop(0, "#fff7ae"); g.addColorStop(1, "#f59e0b");
  ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = "#7c2d12"; ctx.stroke(); ctx.restore();
}

// ---------- 오디오 (녹음 파일만) ----------
let AC = null, master = null, musicBus = null;
const LIM_TRIM = 0.88;   // 누름 장치 뒤 되돌림 값(작은 소리가 전과 같은 크기로 나오게 잰 값)
const RM = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);   // 움직임 줄이기: 12-23에 넣은 속도선·먼지·카드 튀기는 뺀다(소리·속도는 그대로)
function audioInit() {
  if (AC) return;
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    master = AC.createGain(); master.gain.value = 0.8;
    // 12-23: 대장 쓰러질 때 큰 소리가 겹쳐 출력이 1.0 을 넘었다(찢어짐) → 마지막에 누름 장치 하나. 뒤의 gain 은 브라우저가 자동으로 키우는 만큼 되돌림
    if (AC.createDynamicsCompressor) {
      const lim = AC.createDynamicsCompressor(), trim = AC.createGain();
      lim.threshold.value = -3; lim.knee.value = 3; lim.ratio.value = 12; lim.attack.value = 0.002; lim.release.value = 0.15; trim.gain.value = LIM_TRIM;
      master.connect(lim); lim.connect(trim); trim.connect(AC.destination);
    } else master.connect(AC.destination);
    musicBus = AC.createGain(); musicBus.gain.value = 0.35; musicBus.connect(master);
    loadTracks(); loadVO(); if (KIT) KIT.load();
  } catch (e) { AC = null; }
}
const KIT = window.GameSfx ? window.GameSfx.create({ ctx: () => AC, out: () => master, names: ["tap", "go", "press",   // 단추 소리를 맨 먼저 받고 푼다(첫 탭에 바로 나게)
  "correct", "golden", "no", "note_bell", "whoosh", "stamp", "thud",
  "tick", "combo", "levelup", "star", "sparkle", "dash", "drumroll", "winbig", "cheer", "applause", "hitbig", "whistle", "bat", "kickball", "block", "ooh", "charge", "dribble", "whooshbig", "medal"] }) : null;
const kp = (n, vol, o) => { if (KIT && AC && !(S && S.demo)) KIT.play(n, { vol, ...o }); };   // 첫 화면 시연 중엔 효과음 없음
// 단추 소리: 첫 화면은 시연 중이라 kp() 가 막는다 → 손가락 입력 안에서 바로 낸다
function ui(n, vol = 0.5) { touched = true; audioInit(); if (AC && AC.state === "suspended") AC.resume(); if (KIT && AC) KIT.play(n, { vol }); }
const SMP = {};
function smp(n, vol = 0.6, rate = 1, delay = 0) {
  if (!AC || !SMP[n]) return false;
  if (S && S.demo) return true;
  const src = AC.createBufferSource(), g = AC.createGain(); src.buffer = SMP[n]; src.playbackRate.value = rate; g.gain.value = vol;
  src.connect(g); g.connect(master); src.start(AC.currentTime + delay); return true;
}
const SFX = {
  pop(i) { smp("pop", 0.5, 0.9 + Math.min(i, 24) * 0.04); },
  shatter() { smp("shatter", 0.7, rand(0.95, 1.08)); },
  plus() { kp("correct", 0.5, { rate: 1 + Math.min(0.42, Math.max(0, S.streak - 1) * 0.06) }); },   // 연속으로 맞힐수록 높은 소리
  mult() { kp("golden", 0.6); },
  soft() { kp("no", 0.4); },
  bark(d = 0) { smp("bark", 0.45, rand(0.85, 1.25), d); },
  boom() { smp("boom", 0.9); },
  ding(i = 0) { if (KIT && AC && !(S && S.demo)) KIT.note(1320 * Math.pow(2, i / 12), { vol: 0.4, kind: "bell" }); },
  whoosh() { kp("whoosh", 0.4); },
  // 탱탱볼: 음높이를 조금씩 바꿔 매번 다르게
  boing(k = 0) { smp(k % 2 ? "ball2" : "ball1", 0.55, rand(0.9, 1.25)); },
  ballHit() { smp("ballhit", 0.6, rand(0.92, 1.18)); },
  ballBig() { smp("ballbig", 0.8, rand(0.95, 1.05)); },
  fanfare() { smp("fanfare", 0.6); },
  slam(i) { kp("stamp", 0.7, { rate: 1 + i * 0.08 }); KIT && AC && KIT.note(880 * Math.pow(2, i * 4 / 12), { vol: 0.35, at: 0.05, kind: "bell" }); },
};
// 음악: 연속 정답에 따라 층이 늘어남
const music = { on: false, layers: 1, duck: 1 };
const TRACK = { run: null, boss: null }, LP = { f: null };
let trackSrc = null, trackName = "";
function loadTracks() {
  for (const n of ["bark", "shatter", "boom", "fanfare", "pop", "ball1", "ball2", "ballhit", "ballbig"]) fetch(`audio/${n}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => AC.decodeAudioData(b)).then(buf => { SMP[n] = buf; }).catch(() => {});
  for (const n of ["run", "boss"]) fetch(`audio/${n}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => AC.decodeAudioData(b)).then(buf => { TRACK[n] = buf; }).catch(() => {});
}
// ---------- 음성 안내(11-29, 앱판만): 일레븐랩스 녹음(영어 Laura · 한국어 밝은 소녀), audio/vo/<lang>_<key>.mp3 ----------
// 글 못 읽는 5~6살용. 같은 말이 계속 나오지 않게 판마다 횟수 제한, 겹치지 않게 앞 말이 끝난 뒤에만. 부모님 메뉴에서 끌 수 있음(tp_vo=0).
const VO_KEYS = ["ask", "tut_more", "tut_pick", "make", "exact", "storm", "charge", "boss", "shield", "ult", "win", "sticker", "stage", "oops", "rescue"];
const VO_MAX = { exact: 2, storm: 2, oops: 2, rescue: 2 };   // 나머지는 판마다 1번
const VOB = {}, voCount = {}; let voEnd = 0;
const voOn = () => ED.id === "app" && lsGet("tp_vo") !== "0";
function loadVO() { if (ED.id !== "app") return; for (const k of VO_KEYS) fetch(`audio/vo/${LANG}_${k}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => AC.decodeAudioData(b)).then(buf => { VOB[k] = buf; }).catch(() => {}); }
function vo(k, delay = 0) {
  if (!AC || !VOB[k] || !voOn() || (k !== "ask" && S && S.demo)) return;
  const n = voCount[k] || 0, at = AC.currentTime + delay;
  if (n >= (VO_MAX[k] || 1) || at < voEnd) return;
  voCount[k] = n + 1;
  const src = AC.createBufferSource(), g = AC.createGain(); src.buffer = VOB[k]; g.gain.value = 1.1; src.connect(g); g.connect(master); src.start(at);
  voEnd = at + VOB[k].duration + 0.2;
}
const voDuck = () => (AC && AC.currentTime < voEnd ? 0.4 : 1);   // 말하는 동안 음악 줄이기
// music_v1 곡은 끝 1~3초가 페이드아웃·무음 → 소리가 끝나는 지점에서 되감음 (audio/RECORD.md)
const LOOP_END = { run: 28.8, boss: 30.2, volley: 39.822 }, LOOP_START = { volley: 3.669 };   // volley: 80박(이음새가 비슷한 두 박)
function playTrack(n) {
  if (!AC || trackName === n) return;
  if (trackSrc) { try { trackSrc.stop(); } catch (e) {} trackSrc = null; }
  trackName = n; if (!TRACK[n]) return;
  if (!LP.f) { LP.f = AC.createBiquadFilter(); LP.f.type = "lowpass"; LP.f.frequency.value = 1200; LP.f.connect(musicBus); }
  trackSrc = AC.createBufferSource(); trackSrc.buffer = TRACK[n]; trackSrc.loop = true; if (LOOP_END[n]) trackSrc.loopEnd = LOOP_END[n]; if (LOOP_START[n]) trackSrc.loopStart = LOOP_START[n]; trackSrc.connect(LP.f); trackSrc.start();
}
function stopTrack() { if (trackSrc) { try { trackSrc.stop(); } catch (e) {} } trackSrc = null; trackName = ""; }
function musicTick() {
  if (!AC || !music.on || (S && S.vb && vbTrk === "wait")) return;   // 배구 곡을 받는 동안은 틀던 곡 그대로(다른 곡이 잠깐 났다 바뀌지 않게)
  const want = S && S.vb && vbTrack() || (S && S.mode === "boss" && TRACK.boss ? "boss" : TRACK.run ? "run" : "");
  if (want) {
    if (trackName !== want) playTrack(want);
    if (want === "volley" && trackSrc) trackSrc.playbackRate.value = S.vb.gauge >= S.vb.max - 2 ? 1.07 : 1;   // 끝이 가까우면 곡이 빨라진다
    const f = [0, 700, 1600, 4000, 20000][Math.min(4, music.layers)];
    LP.f.frequency.setTargetAtTime(f, AC.currentTime, 0.25);
    musicBus.gain.setTargetAtTime(0.5 * music.duck * voDuck(), AC.currentTime, 0.1);
    return;
  }
}

// ---------- 그림 미리 그리기 ----------
function mk(w, h, fn) { const c = document.createElement("canvas"); c.width = w; c.height = h; fn(c.getContext("2d"), w, h); return c; }
const BREEDS = [
  { body: "#2b2522", fur: "#3d3531", ear: "poodle", collar: "#22c55e" },   // 올리브
  { body: "#1f1a18", fur: "#2e2724", ear: "chi", collar: "#ef4444" },      // 로니
  { body: "#e0a43c", fur: "#f2c063", ear: "golden", collar: "#3b82f6" },   // 체다
  { body: "#efe9dd", fur: "#ffffff", ear: "chi", collar: "#3b6fd6" },      // 도우 (흰 진돗개, 파란 스카프)
];
function dogSprite(b, frame) {
  return mk(64, 64, (g) => {
    g.translate(32, 36);
    // 다리
    g.fillStyle = b.body;
    const lo = frame ? 4 : -4;
    [[-11, 14 + lo], [11, 14 - lo], [-7, 18 - lo], [7, 18 + lo]].forEach(([x, y]) => { g.beginPath(); g.ellipse(x, y, 4.5, 6, 0, 0, 7); g.fill(); });
    // 꼬리
    g.strokeStyle = b.fur; g.lineWidth = 6; g.lineCap = "round";
    g.beginPath(); g.moveTo(0, 12); g.quadraticCurveTo(frame ? 10 : -10, 18, frame ? 6 : -6, 26); g.stroke();
    // 몸
    g.fillStyle = b.body; g.beginPath(); g.ellipse(0, 6, 15, 14, 0, 0, 7); g.fill();
    if (b.ear === "poodle") { g.fillStyle = b.fur; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; g.beginPath(); g.arc(Math.cos(a) * 11, 6 + Math.sin(a) * 10, 5, 0, 7); g.fill(); } }
    // 목걸이
    g.fillStyle = b.collar; g.beginPath(); g.ellipse(0, -5, 12, 4, 0, 0, 7); g.fill();
    // 머리 (뒤통수)
    g.fillStyle = b.body; g.beginPath(); g.arc(0, -13, 12, 0, 7); g.fill();
    g.fillStyle = b.fur;
    if (b.ear === "poodle") { for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(-8 + i * 2.7, -22 + Math.sin(i) * 2, 5.5, 0, 7); g.fill(); } g.beginPath(); g.ellipse(-13, -10, 6, 9, 0.2, 0, 7); g.ellipse(13, -10, 6, 9, -0.2, 0, 7); g.fill(); }
    if (b.ear === "chi") { g.fillStyle = b.body; [[-1, 1]].forEach(() => {}); g.beginPath(); g.moveTo(-12, -16); g.lineTo(-19, -34); g.lineTo(-4, -22); g.fill(); g.beginPath(); g.moveTo(12, -16); g.lineTo(19, -34); g.lineTo(4, -22); g.fill(); g.fillStyle = "#d9a07a"; g.beginPath(); g.moveTo(-11, -18); g.lineTo(-16, -30); g.lineTo(-7, -22); g.fill(); g.beginPath(); g.moveTo(11, -18); g.lineTo(16, -30); g.lineTo(7, -22); g.fill(); }
    if (b.ear === "golden") { g.beginPath(); g.ellipse(-12, -10, 6, 10, 0.35, 0, 7); g.ellipse(12, -10, 6, 10, -0.35, 0, 7); g.fill(); g.fillStyle = "rgba(255,255,255,.25)"; g.beginPath(); g.arc(-3, -17, 4, 0, 7); g.fill(); }
    // 하이라이트
    g.fillStyle = "rgba(255,255,255,.12)"; g.beginPath(); g.ellipse(-5, 0, 6, 8, -0.4, 0, 7); g.fill();
  });
}
// 판 설정. 앱판 기본값 = 올리브·도우·로니·체다. 허브판은 edition-hub.js 가 window.TP_EDITION 으로 아이 넷을 넣는다.
const ED = Object.assign({
  id: "app", picker: "age",
  cast: [
    { id: "olive", name: "올리브", sticker: "art/g/dog_olive_1.webp" }, { id: "dough", name: "도우", sticker: "art/g/dog_dough_1.webp" },
    { id: "roni", name: "로니", sticker: "art/g/dog_roni_1.webp" }, { id: "cheddar", name: "체다", sticker: "art/g/dog_cheddar_1.webp" },
  ],
  coin: { icon: "🦴", name: "뼈다귀" },
  hero: "dough", heroFront: "dough_run_front", heroUlt: "dough_howl", ultName: "도우 하울링 필살기!", ultShout: "아우우우~!",
}, EN ? { // 앱판 영어: 강아지 이름은 그대로 읽히는 영어 이름, 화폐 = 뼈다귀(bones)
  cast: [
    { id: "olive", name: "Olive", sticker: "art/g/dog_olive_1.webp" }, { id: "dough", name: "Dough", sticker: "art/g/dog_dough_1.webp" },
    { id: "roni", name: "Roni", sticker: "art/g/dog_roni_1.webp" }, { id: "cheddar", name: "Cheddar", sticker: "art/g/dog_cheddar_1.webp" },
  ],
  coin: { icon: "🦴", name: "bones" }, ultName: "Dough's Howl Attack!", ultShout: "Awooo~!",
} : {}, window.TP_EDITION || {});
// 허브판이 영어로 열리면: 아이 이름·제목·화폐를 영어로(edition-hub.js 의 nameEn / titleEn)
if (EN) { ED.cast = ED.cast.map(c => c.nameEn ? Object.assign({}, c, { name: c.nameEn }) : c); if (ED.titleEn) ED.title = ED.titleEn; if (ED.coinEn) ED.coin = ED.coinEn; }
const CROWD_UNIT = ED.id === "hub" ? "friends" : "pups";
const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? w + a : w + b; }; // 받침 → 이/가
const DOG = ED.cast.map((c, i) => [dogSprite(BREEDS[i % BREEDS.length], 0), dogSprite(BREEDS[i % BREEDS.length], 1)]);
function face(g, x, y, s, mad = true) {
  g.fillStyle = "#fff"; g.beginPath(); g.ellipse(x - 7 * s, y, 5 * s, 6 * s, 0, 0, 7); g.ellipse(x + 7 * s, y, 5 * s, 6 * s, 0, 0, 7); g.fill();
  g.fillStyle = "#111"; g.beginPath(); g.arc(x - 6 * s, y + 1.5 * s, 2.6 * s, 0, 7); g.arc(x + 6 * s, y + 1.5 * s, 2.6 * s, 0, 7); g.fill();
  g.fillStyle = "#fff"; g.beginPath(); g.arc(x - 5 * s, y, 1 * s, 0, 7); g.arc(x + 7 * s, y, 1 * s, 0, 7); g.fill();
  g.strokeStyle = "#111"; g.lineWidth = 2.4 * s; g.lineCap = "round";
  if (mad) { g.beginPath(); g.moveTo(x - 12 * s, y - 9 * s); g.lineTo(x - 3 * s, y - 6 * s); g.moveTo(x + 12 * s, y - 9 * s); g.lineTo(x + 3 * s, y - 6 * s); g.stroke(); }
  g.beginPath(); g.arc(x, y + 12 * s, 4 * s, 1.1 * Math.PI, 1.9 * Math.PI); g.stroke();
  g.fillStyle = "rgba(255,90,120,.45)"; g.beginPath(); g.arc(x - 12 * s, y + 7 * s, 3 * s, 0, 7); g.arc(x + 12 * s, y + 7 * s, 3 * s, 0, 7); g.fill();
}
const VEG = [
  mk(80, 80, g => { // 브로콜리
    g.fillStyle = "#86c06c"; g.beginPath(); g.roundRect(30, 44, 20, 30, 8); g.fill();
    g.fillStyle = "#2f8a3a"; [[40, 26, 18], [24, 34, 13], [56, 34, 13], [30, 20, 11], [50, 20, 11], [40, 14, 10]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); });
    g.fillStyle = "#45a84f"; [[34, 22, 5], [48, 28, 5], [26, 32, 4]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); });
    face(g, 40, 54, 0.75);
  }),
  mk(80, 80, g => { // 당근
    g.fillStyle = "#3f9b3f"; [[-0.4], [0], [0.4]].forEach(([a]) => { g.save(); g.translate(40, 16); g.rotate(a); g.beginPath(); g.ellipse(0, -6, 5, 12, 0, 0, 7); g.fill(); g.restore(); });
    g.fillStyle = "#f97316"; g.beginPath(); g.moveTo(18, 18); g.quadraticCurveTo(40, 10, 62, 18); g.quadraticCurveTo(50, 60, 40, 78); g.quadraticCurveTo(30, 60, 18, 18); g.fill();
    g.strokeStyle = "#c2410c"; g.lineWidth = 2; [[26, 46], [52, 40], [30, 60]].forEach(([x, y]) => { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 7, y - 2); g.stroke(); });
    face(g, 40, 34, 0.75);
  }),
  mk(80, 80, g => { // 가지
    g.fillStyle = "#7c3aed"; g.beginPath(); g.ellipse(40, 50, 22, 26, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(40, 26, 14, 16, 0, 0, 7); g.fill();
    g.fillStyle = "#a78bfa"; g.beginPath(); g.ellipse(32, 42, 5, 10, -0.3, 0, 7); g.fill();
    g.fillStyle = "#3f9b3f"; g.beginPath(); g.moveTo(26, 14); g.lineTo(54, 14); g.lineTo(46, 22); g.lineTo(40, 16); g.lineTo(34, 22); g.fill(); g.fillRect(37, 2, 6, 12);
    face(g, 40, 46, 0.8);
  }),
];
const DISH = [
  mk(56, 56, g => { g.fillStyle = "#fde047"; g.beginPath(); g.arc(28, 28, 20, 0, 7); g.fill(); g.fillStyle = "#16a34a"; [[20, 22], [33, 20], [26, 34], [37, 32]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }); g.fillStyle = "rgba(255,255,255,.7)"; g.beginPath(); g.arc(20, 18, 5, 0, 7); g.fill(); }),
  mk(56, 56, g => { g.fillStyle = "#c2853f"; g.beginPath(); g.moveTo(6, 44); g.lineTo(50, 44); g.lineTo(28, 10); g.fill(); g.fillStyle = "#fff7ed"; g.beginPath(); g.moveTo(10, 38); g.lineTo(46, 38); g.lineTo(28, 10); g.fill(); g.fillStyle = "#f97316"; g.beginPath(); g.ellipse(28, 26, 3, 7, 0.3, 0, 7); g.fill(); }),
  mk(56, 56, g => { g.fillStyle = "#e7b05a"; g.beginPath(); g.moveTo(28, 50); g.lineTo(6, 10); g.quadraticCurveTo(28, 2, 50, 10); g.fill(); g.fillStyle = "#ef4444"; g.beginPath(); g.moveTo(28, 44); g.lineTo(10, 13); g.quadraticCurveTo(28, 7, 46, 13); g.fill(); g.fillStyle = "#fde68a"; g.fillRect(14, 14, 28, 6); g.fillStyle = "#7c3aed"; [[22, 20], [34, 22], [28, 32]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }); }),
];
// ---------- 스테이지 ----------
// 순서 = 기획서(거품 욕실 → 한밤 침대 → 양치 시간 → 장난감 정리 → 저녁 식탁). 판마다 길어지고 적·대장이 세짐.
const C_ = (...a) => a.map(([t, p]) => [t, p]);
const STAGES = [
  { id: "bath", ground: "#b9d7e8", icon: "🛁", name: "욕실", title: "거품 욕실 대모험", bossName: "거품 대왕!", win: "보송보송 목욕 끝!", swarm: 0.45, throws: 4,
    floor: ["#f5fbff", "#bfe3f7", "#7cc7ec"], side: "#8fbfdc", edge: "rgba(30,90,140,.45)", fog: [196, 224, 240], light: [200, 235, 255], sky: ["#5aa9d6", "#cfeaf7"],
    props: [["prop_bath_duck", 80], ["prop_bath_soap", 66]], emo: ["🫧", "💦", "🧼", "🦆", "🛁"],
    course: C_(["gate", 1400], ["gate", 3200], ["target", 5000], ["swarm", 6600], ["gate", 8000], ["gate", 9800], ["swarm", 11400], ["gate", 12800], ["target", 14400], ["boss", 16400]) },
  { id: "bed", ground: "#17173f", icon: "🛏️", name: "침대", title: "한밤 침대 대모험", bossName: "깜깜 악몽 구름!", win: "꿈나라 별 잔치!", swarm: 0.5, throws: 5,
    floor: ["#d9defc", "#9aa6f0", "#5b5fd6"], side: "#2b2a6e", edge: "rgba(40,30,120,.55)", fog: [34, 34, 86], light: [190, 200, 255], sky: ["#0f1240", "#3b3f8f"],
    props: [["prop_bed_pillow", 74], ["prop_bed_lamp", 96]], emo: ["🦟", "⏰", "🌫️", "⭐", "⛈️"],
    course: C_(["gate", 1400], ["gate", 3200], ["swarm", 4800], ["gate", 6200], ["target", 8000], ["swarm", 9600], ["gate", 11000], ["gate", 12800], ["swarm", 14400], ["gate", 15800], ["boss", 17800]) },
  { id: "teeth", ground: "#c4e8db", icon: "🪥", name: "양치", title: "양치 시간 대모험", bossName: "충치 대장!", win: "반짝반짝 이 잔치!", swarm: 0.55, throws: 6,
    floor: ["#f2fdf7", "#b4f0d5", "#4fd1a5"], side: "#79c4ad", edge: "rgba(15,110,90,.45)", fog: [206, 240, 228], light: [215, 255, 240], sky: ["#5cc6a8", "#d8f7ec"],
    props: [["prop_teeth_cup", 96], ["prop_teeth_paste", 70]], emo: ["🦠", "🦠", "🍬", "🦷", "👑"],
    course: C_(["gate", 1400], ["gate", 3200], ["gate", 5000], ["swarm", 6600], ["gate", 8000], ["target", 9800], ["swarm", 11400], ["gate", 12800], ["gate", 14600], ["swarm", 16200], ["gate", 17600], ["boss", 19600]) },
  { id: "toys", ground: "#d9a066", icon: "🧸", name: "장난감", title: "장난감 정리 대모험", bossName: "장난감 산더미 괴물!", win: "말끔 정리 잔치!", swarm: 0.6, throws: 6,
    floor: ["#fff4d6", "#fdc88a", "#f59e7b"], side: "#c98a4b", edge: "rgba(140,70,20,.45)", fog: [244, 214, 166], light: [255, 236, 190], sky: ["#f6c453", "#fff0c2"],
    props: [["prop_toys_bear", 92], ["prop_toys_box", 80]], emo: ["🧱", "🚗", "🧩", "🎁", "🧸"],
    course: C_(["gate", 1400], ["gate", 3200], ["swarm", 4800], ["gate", 6200], ["gate", 8000], ["swarm", 9600], ["gate", 11000], ["target", 12800], ["gate", 14600], ["swarm", 16200], ["gate", 17600], ["gate", 19400], ["boss", 21400]) },
  { id: "table", ground: "#2b150b", icon: "🍽️", name: "식탁", title: "저녁 식탁 대모험", bossName: "편식 대마왕 야채 냄비!", win: "야채 피자 잔치!", swarm: 0.55, throws: 6,
    floor: ["#f2ecdf", "#e4908c", "#d02a2a"], side: "#3a1c0c", edge: "rgba(120,10,10,.55)", fog: [70, 30, 12], light: [255, 214, 140], sky: ["#3b1d10", "#7a3b1c"],
    props: [["prop_plate", 70], ["prop_candle", 120], ["prop_juice", 96], ["prop_salt", 78]], emo: null,
    course: null },
  { id: "neon", ground: "#1a1035", icon: "🌃", name: "네온 도시", title: "심심 대마왕의 네온 도시", bossName: "심심 대마왕!", win: "색깔이 돌아왔다!", swarm: 0.62, throws: 7,
    floor: ["#2a1f5c", "#3d2b85", "#ff4fd8"], side: "#140b2e", edge: "rgba(255,79,216,.55)", fog: [20, 12, 46], light: [255, 120, 230], sky: ["#0b0620", "#2a1460"],
    props: [["prop_neon_1", 110], ["prop_neon_2", 84]], emo: ["😪", "📺", "🐌", "🌟", "☁️"],
    course: C_(["gate", 1400], ["gate", 3200], ["swarm", 4800], ["target", 6200], ["gate", 8000], ["swarm", 9600], ["gate", 11000], ["gate", 12800], ["swarm", 14400], ["target", 15800], ["gate", 17600], ["swarm", 19200], ["gate", 20600], ["boss", 22600]) },
];
const STG = () => S && S.vb ? VB_STG : STAGES[(S && S.stage) || 0];
const STAGE_EN = { // [짧은 이름, 제목, 대장, 이겼을 때]
  bath: ["Bath", "Bubble Bath Adventure", "Bubble King!", "Squeaky clean!"],
  bed: ["Bed", "Midnight Bed Adventure", "Nightmare Cloud!", "Sweet dreams party!"],
  teeth: ["Teeth", "Toothbrush Adventure", "Captain Cavity!", "Sparkly smile party!"],
  toys: ["Toys", "Toy Cleanup Adventure", "Toy Mountain Monster!", "All tidy party!"],
  table: ["Dinner", "Dinner Table Adventure", "Picky-Eater Veggie Pot!", "Veggie pizza party!"],
  neon: ["Neon City", "Neon City of Boredom", "Lord Boredom!", "The colors are back!"],
};
if (EN) for (const st of STAGES) [st.name, st.title, st.bossName, st.win] = STAGE_EN[st.id];
const emoCanvas = (e, sz) => mk(sz, sz, g => { g.font = `${Math.round(sz * 0.78)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(e, sz / 2, sz * 0.54); });
const FB = {}; // 그록 그림이 오기 전 임시 그림(이모지)
for (const st of STAGES) if (st.emo) FB[st.id] = { foe: st.emo.slice(0, 3).map(e => emoCanvas(e, 96)), good: emoCanvas(st.emo[3], 96), boss: emoCanvas(st.emo[4], 320) };
function foeImg(k) { const st = STG(); return st.id === "table" ? VEG[k] : (ART[`foe_${st.id}_${k + 1}`] || FB[st.id].foe[k]); }
function goodImg(k) { const st = STG(); return st.id === "table" ? DISH[k] : (ART[`good_${st.id}`] || FB[st.id].good); }
function goodList() { const st = STG(); return st.id === "table" ? DISH : [goodImg(0)]; }
// 간식: 앱판=강아지 간식 그림, 허브판=아이 간식(이모지 그림) — 허브판에 뼈다귀·고기가 나오지 않게
const TREATS = ED.treatEmoji ? ED.treatEmoji.map(e => { const c = emoCanvas(e, 96); c.complete = true; c.naturalWidth = 96; return c; })
  : [1, 2, 3, 4].map(i => { const im = new Image(); im.onload = () => im.decode && im.decode().catch(() => {}); im.src = `art/treat${i}.webp`; return im; });
// 그록 그림이 있으면 바꿔 끼움 (없으면 위의 손그림 유지)
const ART = {};
// 그림은 미리 풀어 둔 뒤(decode, 다른 스레드) 쓴다 — 처음 그릴 때 화면이 멈추지 않게
function loadArt(name, cb) {
  const im = new Image(), ok = () => { if (ART[name]) return; ART[name] = im; cb && cb(im); };
  im.onload = () => { if (im.decode) { im.decode().then(ok, ok); setTimeout(ok, 800); } else ok(); };   // decode 가 늦으면 0.8초 뒤엔 그냥 씀
  im.src = `art/g/${name}.webp`;
}
ED.cast.forEach((c, b) => [1, 2].forEach(f => loadArt(`back_${c.id}_${f}`, im => { DOG[b][f - 1] = im; })));
// 구조·필살기 그림: 앱판은 도우, 허브판은 아이마다
(ED.id === "hub" ? ED.cast.flatMap(c => [`${c.id}_run_front`, `${c.id}_cheer`]) : [ED.heroFront, ED.heroUlt]).forEach(n => loadArt(n));
if (ED.id === "hub") ED.cast.forEach(c => loadArt(`kid_${c.id}`));   // 수 풍선 얼굴
["broccoli", "carrot", "eggplant"].forEach((n, k) => loadArt(`veg_${n}`, im => { VEG[k] = im; }));
["broccoli_cheeseball", "carrot_cake", "eggplant_pizza"].forEach((n, k) => loadArt(`dish_${n}`, im => { DISH[k] = im; }));
const BALL_NAMES = ["ball_red", "ball_blue", "ball_green", "ball_yellow", "ball_purple", "ball_pink", "ball_glitter"];
[...BALL_NAMES, "ball_big"].forEach(n => loadArt(n));
["cap", "headphones", "ninja", "viking", "cape", "helmet", "wings", "crown"].forEach(n => loadArt("acc_" + n));
for (const st of STAGES) if (st.emo) [`bg_${st.id}`, `foe_${st.id}_1`, `foe_${st.id}_2`, `foe_${st.id}_3`, `good_${st.id}`, `boss_${st.id}`, `boss_${st.id}_hit`, ...st.props.map(p => p[0])].forEach(n => loadArt(n));
["boss_pot", "boss_pot_hit", "boss_pizza", "fx_bark_wave", "bg_room", "gate_frame", "prop_candle", "prop_juice", "prop_plate", "prop_salt", "cloth_tile"].forEach(n => loadArt(n));
function drawFit(im, cx, by, box) { if (!im || (im instanceof HTMLImageElement && !(im.complete && im.naturalWidth))) return; const r = im.width / im.height, w = r >= 1 ? box : box * r, h = r >= 1 ? box / r : box; ctx.drawImage(im, cx - w / 2, by - h, w, h); }
// ---------- 게임 전용 아이콘(11-29): 이모지는 안드로이드·기종마다 모양이 달라서 직접 그린 그림으로 바꾼다 ----------
// 굵은 남색 테두리(#2a1050) + 밝은 색 = 게임 글씨와 같은 결. 화면 글자 속 이모지는 iconify() 가 자동으로 그림으로 바꿈.
const IKB = 'stroke="#2a1050" stroke-linejoin="round" stroke-linecap="round"', IK = IKB + ' stroke-width="4"';   // 굵기를 따로 줄 땐 IKB(속성 중복이면 그림이 깨짐)
const ICON_SVG = {
  book: `<rect x="12" y="8" width="40" height="48" rx="6" fill="#8b5cf6" ${IK}/><rect x="12" y="8" width="9" height="48" rx="3" fill="#6d28d9" ${IK}/><path d="M37 20l3 6 6.5 1-4.7 4.6 1.1 6.4L37 35l-5.9 3 1.1-6.4-4.7-4.6 6.5-1z" fill="#fde047" ${IKB} stroke-width="3"/>`,
  power: `<path d="M36 4L14 36h14l-4 24 26-34H35z" fill="#fde047" ${IK}/><path d="M33 10L21 30" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>`,
  hat: `<ellipse cx="32" cy="50" rx="26" ry="7" fill="#7c3aed" ${IK}/><path d="M17 49V18c0-4 30-4 30 0v31" fill="#8b5cf6" ${IK}/><rect x="17" y="36" width="30" height="7" fill="#f472b6" ${IKB} stroke-width="3"/>`,
  parents: `<circle cx="23" cy="18" r="9" fill="#fcd9b6" ${IK}/><path d="M8 56c0-14 6-22 15-22s15 8 15 22z" fill="#3b82f6" ${IK}/><circle cx="44" cy="30" r="7" fill="#fcd9b6" ${IK}/><path d="M33 58c0-11 5-17 11-17s11 6 11 17z" fill="#f97316" ${IK}/>`,
  globe: `<circle cx="32" cy="32" r="24" fill="#38bdf8" ${IK}/><path d="M32 8c-9 8-9 40 0 48M32 8c9 8 9 40 0 48M10 26h44M10 38h44" fill="none" ${IKB} stroke-width="3"/><path d="M20 18c4 3 8 2 10 6s-4 6-2 10" fill="none" stroke="#22c55e" stroke-width="5" stroke-linecap="round"/>`,
  lock: `<path d="M20 28v-7a12 12 0 0 1 24 0v7" fill="none" ${IKB} stroke-width="6"/><rect x="13" y="27" width="38" height="30" rx="7" fill="#fbbf24" ${IK}/><circle cx="32" cy="40" r="4" fill="#2a1050"/><rect x="30" y="41" width="4" height="9" rx="2" fill="#2a1050"/>`,
  star: `<path d="M32 5l8 17 18.5 2.5-13.5 13 3.3 18.5L32 47l-16.3 9 3.3-18.5-13.5-13L24 22z" fill="#fde047" ${IK}/><path d="M25 22l5-10" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>`,
  crown: `<path d="M8 46l-2-28 14 12 12-18 12 18 14-12-2 28z" fill="#fbbf24" ${IK}/><rect x="8" y="46" width="48" height="9" rx="3" fill="#f59e0b" ${IK}/><circle cx="32" cy="35" r="4" fill="#ef4444" ${IKB} stroke-width="2"/>`,
  trophy: `<path d="M18 8h28v14a14 14 0 0 1-28 0z" fill="#fbbf24" ${IK}/><path d="M18 13H8c0 10 5 14 11 14M46 13h10c0 10-5 14-11 14" fill="none" ${IK}/><rect x="28" y="35" width="8" height="10" fill="#f59e0b" ${IKB} stroke-width="3"/><rect x="18" y="45" width="28" height="10" rx="3" fill="#a16207" ${IK}/>`,
  bone: `<path d="M18 26a7 7 0 1 1 8-9l12 12a7 7 0 1 1 9 8 7 7 0 1 1-8 9L27 34a7 7 0 1 1-9-8z" fill="#fff7ed" ${IK} transform="rotate(-8 32 32)"/>`,
  paw: `<ellipse cx="32" cy="42" rx="13" ry="11" fill="#d97706" ${IK}/><circle cx="15" cy="27" r="6" fill="#d97706" ${IK}/><circle cx="25" cy="16" r="6" fill="#d97706" ${IK}/><circle cx="39" cy="16" r="6" fill="#d97706" ${IK}/><circle cx="49" cy="27" r="6" fill="#d97706" ${IK}/>`,
  shield: `<path d="M32 5l22 8v16c0 15-10 25-22 30C20 54 10 44 10 29V13z" fill="#38bdf8" ${IK}/><path d="M32 13v38c8-4 14-11 14-22V18z" fill="#0ea5e9"/>`,
  rainbow: `<path d="M6 48a26 26 0 0 1 52 0" fill="none" stroke="#2a1050" stroke-width="22"/><path d="M8 48a24 24 0 0 1 48 0" fill="none" stroke="#ef4444" stroke-width="6"/><path d="M14 48a18 18 0 0 1 36 0" fill="none" stroke="#facc15" stroke-width="6"/><path d="M20 48a12 12 0 0 1 24 0" fill="none" stroke="#22c55e" stroke-width="6"/>`,
  boom: `<path d="M32 4l6 14 14-8-4 15 14 4-13 8 9 12-15-2-2 15-9-12-9 12-2-15-15 2 9-12-13-8 14-4-4-15 14 8z" fill="#fb923c" ${IK}/><circle cx="32" cy="32" r="9" fill="#fde047"/>`,
  doc: `<path d="M14 6h26l12 12v40H14z" fill="#fff" ${IK}/><path d="M40 6v12h12" fill="#e2e8f0" ${IK}/><path d="M21 30h22M21 39h22M21 48h14" ${IKB} stroke-width="3"/>`,
  trash: `<rect x="14" y="18" width="36" height="40" rx="5" fill="#94a3b8" ${IK}/><rect x="9" y="11" width="46" height="8" rx="3" fill="#cbd5e1" ${IK}/><path d="M26 11V6h12v5M25 28v20M32 28v20M39 28v20" fill="none" ${IKB} stroke-width="3"/>`,
  fire: `<path d="M32 4c4 12 18 18 18 34a18 18 0 0 1-36 0c0-9 5-13 8-19 2 6 5 8 7 8-2-9 0-16 3-23z" fill="#f97316" ${IK}/><path d="M32 30c3 6 9 8 9 15a9 9 0 0 1-18 0c0-5 4-7 5-11 1 3 3 4 4 4-1-3 0-6 0-8z" fill="#fde047"/>`,
  hand: `<path d="M24 34V12a5 5 0 0 1 10 0v16l2-1a5 5 0 0 1 7 2l1 1a5 5 0 0 1 7 3v1a5 5 0 0 1 6 4v8c0 11-8 16-18 16h-4c-7 0-11-3-14-8l-8-13a5 5 0 0 1 8-6z" fill="#fff" ${IK}/><path d="M34 29v8M43 31v7" ${IKB} stroke-width="3"/>`,
  dog: null,   // 무리 배지: 도우 스티커 그림을 씀
};
const icoURL = k => "data:image/svg+xml;charset=utf-8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${ICON_SVG[k]}</svg>`);
const ICO_IMG = {};
function icoImg(k) { if (!ICO_IMG[k]) { const im = new Image(); im.src = k === "dog" ? "art/g/dog_dough_1.webp" : icoURL(k); ICO_IMG[k] = im; } return ICO_IMG[k]; }
function drawIco(k, x, y, s) { const im = icoImg(k); if (im.complete && im.naturalWidth) { const r = im.naturalWidth / im.naturalHeight, w = r >= 1 ? s : s * r, h = r >= 1 ? s / r : s; ctx.drawImage(im, x - w / 2, y - h / 2, w, h); } }
// 판 아이콘 = 그 판의 '좋은 것' 그림(욕실=오리, 침대=별, 양치=반짝 이, 장난감=상자, 식탁=가지 피자, 네온=네온 별)
const STAGE_ART = { "🛁": "good_bath", "🛏": "good_bed", "🪥": "good_teeth", "🧸": "good_toys", "🍽": "dish_eggplant_pizza", "🌃": "good_neon" };
const EMO_ICON = { "📒": "book", "💪": "power", "🎩": "hat", "👪": "parents", "🌐": "globe", "🔒": "lock", "⭐": "star", "👑": "crown", "🏆": "trophy",
  "🦴": "bone", "🐾": "paw", "🛡": "shield", "🌈": "rainbow", "💥": "boom", "📄": "doc", "🗑": "trash", "🔥": "fire", "👆": "hand" };
const EMO_RE = new RegExp(`(${[...Object.keys(EMO_ICON), ...Object.keys(STAGE_ART)].join("|")})\\uFE0F?`, "gu");
window.EMO_ICON_PUBLIC = Object.assign({}, EMO_ICON, STAGE_ART);
const emoSrc = e => STAGE_ART[e] ? `art/g/${STAGE_ART[e]}.webp` : icoURL(EMO_ICON[e]);
function iconify(root) {
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), list = [];
  for (let n = tw.nextNode(); n; n = tw.nextNode()) { EMO_RE.lastIndex = 0; if (EMO_RE.test(n.nodeValue)) list.push(n); }
  for (const n of list) {
    const frag = document.createDocumentFragment(); let last = 0; const v = n.nodeValue; EMO_RE.lastIndex = 0;
    for (let m; (m = EMO_RE.exec(v));) {
      if (m.index > last) frag.append(v.slice(last, m.index));
      const im = document.createElement("img"); im.className = "ico" + (STAGE_ART[m[1]] ? " ico-st" : " ico-" + EMO_ICON[m[1]]); im.alt = ""; im.src = emoSrc(m[1]); frag.append(im);
      last = m.index + m[0].length;
    }
    if (last < v.length) frag.append(v.slice(last));
    n.replaceWith(frag);
  }
}

// ---------- 나이별 문 ----------
// 2022 개정 초등 수학 기준, 만 나이 (7살=1학년). 11-19 제미나이·그록 검수 반영.
//  5살: 10까지 +1~3/−1~2 (문은 간식 그림 개수로)     6살: 받아올림 없이 (합 ≤10, 십몇은 일의 자리만)
//  7살 1학년: (몇)+(몇) 합≤18, 십몇−몇, 두 자리±한 자리·몇십은 받아올림/내림 없이
//  8살 2학년: 두 자리 ± (결과 ≤99), 곱셈구구(쉬움·보통 2·5단, 어려움 2~9단)
//  9살 3학년: ≤300, 세 자리는 몇십·몇백만, 몇십×몇, 나눗셈구구(몫 ≤9)
//  10살 4학년: 20부터 몇십·몇백 단위만, 몇십×몇·몇십×몇십, 몇백÷몇십(몫 ≤9)
const op = (o, v) => ({ op: o, v });
const R10 = (lo, hi) => (hi < lo ? null : ri(Math.ceil(lo / 10), Math.floor(hi / 10)) * 10);
const R100 = (lo, hi) => (hi < lo ? null : ri(Math.ceil(lo / 100), Math.floor(hi / 100)) * 100);
const nz = (o, v) => (v == null || v < 1 ? null : op(o, v));
const rr = (o, lo, hi) => (hi < lo ? null : op(o, ri(lo, hi)));
const curTier = () => (S && S.tier != null ? S.tier : 1);
const AGE = {
  5: { start: 2, max: 10, ms: [5, 10], slow: 0.45, label: "유치원", ops: [
    [6, c => rr("+", 1, Math.min(3, 10 - c))],
    [3, c => rr("−", 1, Math.min(2, c - 1))]] },
  6: { start: 3, max: 19, ms: [10, 15], slow: 0.52, label: "유치원", ops: [
    [5, c => rr("+", 1, Math.min(5, c < 10 ? 10 - c : 9 - c % 10))],
    [3, c => rr("−", 1, Math.min(5, c <= 10 ? c - 1 : c % 10))]] },
  7: { start: 5, max: 99, ms: [30, 50, 90], slow: 0.6, label: "1학년", ops: [
    [4, c => rr("+", 1, c <= 9 ? Math.min(9, 18 - c) : Math.min(9, 9 - c % 10))],
    [2, c => nz("+", R10(10, Math.min(30, 99 - c)))],
    [3, c => c <= 10 ? rr("−", 1, c - 1) : c <= 18 ? rr("−", 2, Math.min(9, c - 1)) : rr("−", 1, c % 10)],
    [1, c => c >= 20 ? nz("−", R10(10, Math.min(30, c - 1))) : null]] },
  8: { start: 6, max: 99, ms: [40, 70, 99], slow: 0.6, label: "2학년", ops: [
    [3, c => rr("+", 11, Math.min(49, 99 - c))],
    [2, c => nz("+", R10(10, Math.min(40, 99 - c)))],
    [1, c => rr("+", 2, Math.min(9, 99 - c))],
    [2, c => c > 20 ? rr("−", 11, Math.min(39, c - 1)) : null],
    [4, c => c <= 9 ? op("×", curTier() < 2 ? pick([2, 5]) : ri(2, 9)) : null]] },
  9: { start: 8, max: 300, ms: [100, 200, 300], slow: 0.6, label: "3학년", ops: [
    [3, c => c < 100 ? rr("+", 10, Math.min(99, 300 - c)) : nz("+", Math.random() < 0.5 ? R10(10, Math.min(90, 300 - c)) : R100(100, Math.min(200, 300 - c)))],
    [2, c => c < 30 ? null : c < 100 ? rr("−", 10, Math.min(99, c - 1)) : nz("−", Math.random() < 0.5 ? R10(10, Math.min(90, c - 1)) : R100(100, Math.min(200, c - 1)))],
    [3, c => c <= 9 ? op("×", ri(2, 9)) : ((c % 10 === 0 && c <= 90) || c <= 30) ? op("×", ri(2, 3)) : null],
    [3, c => { const ds = [2, 3, 4, 5, 6, 7, 8, 9].filter(v => c % v === 0 && c / v >= 2 && c / v <= 9); return ds.length ? op("÷", pick(ds)) : null; }]] },
  10: { start: 20, max: 3000, ms: [500, 1000, 2000], slow: 0.6, label: "4학년", ops: [
    [2, c => nz("+", c < 100 ? R10(10, 90) : R100(100, Math.min(900, 3000 - c)))],
    [2, c => c < 30 ? null : nz("−", c <= 100 ? R10(10, c - 10) : R100(100, Math.min(900, c - 100)))],
    [3, c => (c <= 90 || (c % 100 === 0 && c <= 300)) ? op("×", ri(2, 9)) : null],
    [1, c => (c % 10 === 0 && c <= 90) ? op("×", pick([10, 20, 30])) : null],
    [2, c => { const ds = [10, 20, 30, 40, 50, 60, 70, 80, 90].filter(v => c % v === 0 && c / v >= 2 && c / v <= 9).concat([2, 3, 4, 5].filter(v => c % v === 0 && (c / v) % 10 === 0 && c / v >= 20)); return ds.length ? op("÷", pick(ds)) : null; }]] },
  // 11~13살(글로벌 앱 상단): 큰 수의 +/−, 곱셈구구 넘는 ×, 나누어떨어지는 ÷만. 무리 수는 늘 양의 정수
  11: { start: 40, max: 3000, ms: [500, 1000, 2000], slow: 0.65, label: "5학년", ops: [
    [2, c => nz("+", c < 1000 ? R10(10, Math.min(990, 3000 - c)) : R100(100, Math.min(1000, 3000 - c)))],
    [2, c => c < 200 ? null : nz("−", c < 1000 ? R10(10, Math.min(500, c - 20)) : R100(100, Math.min(2000, c - 100)))],
    [3, c => c * 2 <= 3000 ? op("×", ri(2, Math.max(2, Math.min(12, Math.floor(3000 / c))))) : null],
    [3, c => { const ds = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter(v => c % v === 0 && c / v >= 10); return ds.length ? op("÷", pick(ds)) : null; }]] },
  12: { start: 60, max: 6000, ms: [1000, 3000, 5000], slow: 0.65, label: "6학년", ops: [
    [2, c => nz("+", c < 1000 ? R10(50, Math.min(900, 6000 - c)) : R100(100, Math.min(2000, 6000 - c)))],
    [2, c => c < 500 ? null : nz("−", c < 2000 ? R10(10, Math.min(900, c - 50)) : R100(500, Math.min(9000, c - 500)))],
    [3, c => c * 2 <= 6000 ? op("×", ri(2, Math.max(2, Math.min(15, Math.floor(6000 / c))))) : null],
    [1, c => c * 25 <= 6000 ? op("×", pick([20, 25])) : null],
    [3, c => { const ds = [2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15].filter(v => c % v === 0 && c / v >= 20); return ds.length ? op("÷", pick(ds)) : null; }]] },
  13: { start: 100, max: 9999, ms: [2000, 5000, 9000], slow: 0.7, label: "중1", ops: [
    [2, c => nz("+", c < 1000 ? R10(100, Math.min(900, 9999 - c)) : R100(100, Math.min(3000, 9999 - c)))],
    [2, c => c < 300 ? null : nz("−", c < 2000 ? R10(50, Math.min(900, c - 50)) : R100(100, Math.min(3000, c - 100)))],
    [3, c => c * 2 <= 9999 ? op("×", ri(2, Math.max(2, Math.min(20, Math.floor(9999 / c))))) : null],
    [3, c => { const ds = [2, 3, 4, 5, 6, 8, 9, 10, 12, 15, 16, 20].filter(v => c % v === 0 && c / v >= 20); return ds.length ? op("÷", pick(ds)) : null; }]] },
};
const opLabel = o => o.steps ? o.steps.map(t => t.op + t.v).join(" ") : o.op + o.v;
const opHead = o => o.steps ? o.steps[0].op : o.op;
function applyOp(o, c) {
  if (o.steps) return o.steps.reduce((x, t) => applyOp(t, x), c);
  switch (o.op) { case "+": return c + o.v; case "−": return c - o.v; case "×": return c * o.v; case "÷": return Math.floor(c / o.v); }
}
function randOp(c, age) {
  const list = AGE[age].ops;
  for (let t = 0; t < 40; t++) {
    let r = Math.random() * list.reduce((s, x) => s + x[0], 0);
    for (const [w, fn] of list) { if ((r -= w) <= 0) { const o = fn(c); if (o) return o; break; } }
  }
  return null;
}
// 학년 안 자동 난이도: 0 쉬움(차이 큼, 한 학년 아래 섞음, 함정 없음) 1 보통 2 어려움(차이 작음, 계산 필요한 짝만)
// 올림 = 최근 5문 중 4문 정답(문 앞에서 움직여 고른 정답만 셈), 내림 = 2문 연속 오답. 판 끝나도 나이별로 기억.
const TIER_GAP = [[0.3, 1], [0.1, 0.5], [0.06, 0.2]]; // [최소, 최대] 차이 비율
const TARGET_P = [0, 0.2, 0.35]; // 딱 N 문 비율
function tierOp(c, age, tier) {
  const lower = { 6: 5, 7: 6, 8: 7, 9: 8, 12: 11, 13: 12 }[age]; // 10살은 몇백 단위가 깨져서 섞지 않음
  const o = tier === 0 && lower && c <= AGE[lower].max && Math.random() < 0.5 ? randOp(c, lower) : null;
  return o || randOp(c, age);
}
// 숫자만 보면 끝나는 짝 (+ vs −, × vs ÷, ×끼리, ÷끼리)
function trivialPair(a, b, age) {
  if (age >= 9 && a.op === b.op) return true; // 9살+: 같은 연산끼리는 숫자만 비교 → 딱 N 으로
  const s = [a.op, b.op].sort().join("");
  return s === "+−" || s === "×÷" || s === "××" || s === "÷÷";
}
// 어려움(7살+)은 계산해야 알 수 있는 짝만: × vs + , ÷ vs −
function needsMath(a, b) { const s = [a.op, b.op].sort().join(""); return s === "+×" || s === "÷−"; }
// strict: 규칙에 맞는 짝을 못 만들면 null (부르는 쪽이 딱 N 문으로 바꿈)
function genPair(c, age, wantTrap, mMul = 1, strict = false) {
  const M = Math.round(AGE[age].max * mMul), tier = curTier();
  if (tier === 0) wantTrap = false;
  for (let pass = 0; pass < 3; pass++) {
    if (pass === 2 && strict) return null;
    const [gMin, gMax] = pass < 2 ? TIER_GAP[tier] : [0, 1];
    for (let t = 0; t < 400; t++) {
      const a = tierOp(c, age, tier), b = tierOp(c, age, tier);
      if (!a || !b) continue;
      const ra = applyOp(a, c), rb = applyOp(b, c);
      if (ra === rb || Math.abs(ra - rb) < 2 || Math.max(ra, rb) > M || Math.min(ra, rb) < 1) continue;
      const gap = Math.abs(ra - rb) / Math.max(ra, rb);
      if (gap < gMin || gap > gMax) continue;
      if (a.op === b.op && a.v === b.v) continue;
      if (pass < 2 && tier >= 1 && trivialPair(a, b, age)) continue;
      if (pass < 2 && tier === 2 && age >= 7 && !needsMath(a, b)) continue;
      if (wantTrap && pass === 0) {
        const m = a.op === "×" ? [a, ra, b, rb] : b.op === "×" ? [b, rb, a, ra] : null;
        if (!m || m[2].op !== "+" || m[3] <= m[1]) continue;
      }
      return Math.random() < 0.5 ? [a, b] : [b, a];
    }
  }
  return anyPair(c, age, M);
}
// 규칙 없이라도 그 학년 연산으로 만든 짝 (마지막 수단)
function anyPair(c, age, M = AGE[age].max) {
  for (let t = 0; t < 400; t++) {
    const a = randOp(c, age), b = randOp(c, age);
    if (!a || !b) continue;
    const ra = applyOp(a, c), rb = applyOp(b, c);
    if (ra !== rb && ra >= 1 && rb >= 1 && ra <= M && rb <= M) return [a, b];
  }
  return c > 3 ? [op("−", 1), op("−", 2)] : [op("+", 1), op("+", 2)];
}
function genTarget2(c, age) {
  const M = AGE[age].max, unit = M >= 6000 ? 100 : 50;
  const mulDiv = () => { for (let t = 0; t < 60; t++) { const o = randOp(c, age); if (o && (o.op === "×" || o.op === "÷")) return o; } return null; };
  for (let t = 0; t < 300; t++) {
    const s1 = mulDiv(); if (!s1) return null;
    const c1 = applyOp(s1, c); if (c1 < 4 || c1 > M || c1 % 10) continue;   // 둘째 단계 수가 둥글게
    const T = Math.round((c * rand(1.15, 1.9)) / unit) * unit;   // 무리가 늘어나는 둥근 목표
    if (T < unit || T > M || Math.abs(T - c1) < 10) continue;
    const s2 = T > c1 ? op("+", T - c1) : op("−", c1 - T);
    const s1b = mulDiv(); if (!s1b || (s1b.op === s1.op && s1b.v === s1.v)) continue;
    const c1b = applyOp(s1b, c); if (c1b < 4 || c1b > M || c1b % 10) continue;
    const B0 = T * (1 + (Math.random() < 0.5 ? -1 : 1) * rand(0.1, 0.3)), B = c1b + Math.round((B0 - c1b) / 10) * 10;   // 둘째 단계도 10 단위로
    if (B === T || B < 1 || B > M || Math.abs(B - c1b) < 10) continue;
    const s2b = B > c1b ? op("+", B - c1b) : op("−", c1b - B);
    const A = { steps: [s1, s2] }, Bo = { steps: [s1b, s2b] };
    return { opts: Math.random() < 0.5 ? [A, Bo] : [Bo, A], target: T };
  }
  return null;
}
function genTarget(c, age) {
  if (age >= 11 && Math.random() < 0.65) { const g2 = genTarget2(c, age); if (g2) return g2; }
  const M = AGE[age].max;
  if (age === 7 && c < 10 && Math.random() < 0.5) { // 1학년 핵심: 10 만들기
    const want = 10 - c, others = [];
    for (let v = 1; v <= Math.min(9, 18 - c); v++) if (v !== want) others.push(v);
    if (others.length) { const a = op("+", want), b = op("+", pick(others)); return { opts: Math.random() < 0.5 ? [a, b] : [b, a], target: 10 }; }
  }
  for (let t = 0; t < 600; t++) {
    const a = randOp(c, age), b = randOp(c, age);
    if (!a || !b) continue;
    const ra = applyOp(a, c), rb = applyOp(b, c);
    if (ra === rb || ra < 1 || rb < 1 || ra > M || rb > M) continue;
    if (a.op === "−" || ra < c) continue; // 목표는 늘어나는 쪽
    if (age >= 7 && (b.op === "−" || b.op === "÷")) continue; // 두 쪽 다 계산해 봐야 알게
    if (age === 8 && a.op === "+" && b.op === "+" && a.v % 10 !== 0 && b.v % 10 !== 0) continue; // 2학년: 한쪽은 몇십
    return { opts: Math.random() < 0.5 ? [a, b] : [b, a], target: ra };
  }
  const p = anyPair(c, age), rs = p.map(o => applyOp(o, c));
  return { opts: p, target: rs[Math.random() < 0.5 ? 0 : 1] };
}

// ---------- 상태 ----------
let S = null;
let pickKid = null;   // 허브판 첫 화면에서 고른 아이(시연 무리의 맨 앞 그림용)
const COURSE = [
  ["gate", 1400], ["gate", 3200], ["gate", 5000], ["swarm", 6600],
  ["gate", 8000], ["gate", 9800], ["swarm", 11400],
  ["gate", 12800], ["target", 14600], ["gate", 16400], ["swarm", 18000],
  ["gate", 19400], ["gate", 21200], ["boss", 23200],
];
STAGES[4].course = COURSE;
// ---------- 30판(11-29, 제미나이 지도 반영): 세계 6 × 5판, 5판째 = 대장전. 판마다 새 장치 하나를 소개 ----------
// 장치: gate3 문 3개 · moving 문이 자리 바꿈 · roll 굴러오는 공 · lock 잠긴 문(조건 맞으면 ×2) · order 계산 순서 문
//       cage 친구 구출(몇 마리 내고 ×2) · slip 미끄러운 바닥 · fever 딱 맞추면 토핑 폭풍. intro = 그 판 시작 때 새 장치 안내
const LV_MECH = [
  {}, {}, { gate3: 1, intro: "gate3" }, { gate3: 1 }, { gate3: 1 },
  { moving: 1, intro: "moving" }, { moving: 1, gate3: 1 }, { roll: 1, intro: "roll" }, { roll: 1, moving: 1 }, { roll: 1, gate3: 1 },
  { lock: 1, intro: "lock" }, { lock: 1, gate3: 1 }, { lock: 1, moving: 1 }, { order: 1, intro: "order" }, { order: 1, lock: 1 },
  { cage: 1, intro: "cage" }, { cage: 1, gate3: 1 }, { cage: 1, roll: 1 }, { slip: 1, intro: "slip" }, { slip: 1, cage: 1 },
  { order: 1, lock: 1, slip: 1 }, { slip: 1, roll: 1, moving: 1 }, { fever: 1, order: 1, intro: "fever" }, { gate3: 1, lock: 1, cage: 1, roll: 1 }, { fever: 1, slip: 1, order: 1 },
  { fever: 1, gate3: 1 }, { fever: 1, order: 1, lock: 1 }, { gate3: 1, moving: 1, roll: 1, slip: 1, lock: 1 }, { cage: 1, fever: 1, roll: 1 }, { gate3: 1, order: 1, lock: 1, cage: 1, moving: 1 },
];
const LEVELS = LV_MECH.map((mech, i) => ({ i, w: Math.floor(i / 5), n: i % 5 + 1, boss: i % 5 === 4, mech }));
const lvLabel = i => `${Math.floor(i / 5) + 1}-${i % 5 + 1}`;
// 1~4판 길: 판·세계가 뒤로 갈수록 길어진다. 장치 칸(lock·slip·roll)은 짝수 칸마다 돌아가며, 끝은 도착선(finish)
function levelCourse(i) {
  const L = LEVELS[i]; if (L.boss) return STAGES[L.w].course;
  const M = L.mech, ex = [M.lock && "lock", M.slip && "slip", M.roll && "roll"].filter(Boolean), ev = [];
  let p = 1400, xi = 0;
  const total = 6 + L.n + L.w;
  for (let k = 0; k < total; k++) {
    const x = k >= 2 && ex.length && k % 2 === 0 ? ex[xi++ % ex.length] : null;
    if (x === "lock") { ev.push(["gate", p], ["lock", p + 650]); p += 2100; }
    else if (x === "slip") { ev.push(["slip", p], ["gate", p + 750]); p += 2200; }
    else if (x === "roll") { ev.push(["roll", p]); p += 1300; ev.push(["gate", p]); p += 1700; }
    else if (k >= 2 && k % 3 === 2) { ev.push(["swarm", p]); p += 1600; }
    else if (k >= 3 && k % 4 === 3) { ev.push(["target", p]); p += 1800; }
    else { ev.push(["gate", p]); p += 1800; }
  }
  ev.push(["finish", p + 300]);
  return ev;
}
for (const L of LEVELS) L.course = levelCourse(L.i);
const V = 430, SPAWN = 1900;
function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
// 첫 문 2개: 그 나이 연산 중 + 하나, − 하나 (+가 항상 정답). 첫 판이 아니어도 판 시작은 쉽게.
function retryPair(c, age, kind) {   // kind = 틀린 문 연산 두 개(정렬). 같은 짝으로, 답은 다르게
  const M = AGE[age].max;
  for (let t = 0; t < 300; t++) {
    const a = randOp(c, age), b = randOp(c, age);
    if (!a || !b || [a.op, b.op].sort().join("") !== kind) continue;
    const ra = applyOp(a, c), rb = applyOp(b, c);
    if (ra === rb || ra < 1 || rb < 1 || ra > M || rb > M || Math.abs(ra - rb) < 2) continue;
    return [a, b];
  }
  return null;
}
function easyPair(c, age) {
  const M = AGE[age].max;
  for (let t = 0; t < 200; t++) {
    const a = randOp(c, age), b = randOp(c, age);
    if (!a || !b || a.op !== "+" || b.op !== "−") continue;
    const ra = applyOp(a, c), rb = applyOp(b, c);
    if (ra > M || rb < 1) continue;
    return Math.random() < 0.5 ? [a, b] : [b, a];
  }
  for (let t = 0; t < 300; t++) { // − 가 안 되는 수면: ×·÷ 없이 차이가 큰 짝 (+40 vs +11)
    const a = randOp(c, age), b = randOp(c, age);
    if (!a || !b || "×÷".includes(a.op) || "×÷".includes(b.op)) continue;
    const ra = applyOp(a, c), rb = applyOp(b, c);
    if (ra > M || rb > M || ra < 1 || rb < 1 || Math.abs(ra - rb) / Math.max(ra, rb) < 0.35) continue;
    return [a, b];
  }
  return null;
}
// 해금(별 2개 이상으로 깨면 다음 판), 코인, 강화 4종 — 판마다 강해짐
const KEY = k => `tp_${k}_${ED.id}`;
// 판 단위 저장(tp_lvl·tp_lvlsel·tp_lbest). 옛 세계 단위 저장(tp_stage)이 있으면 그 세계 첫 판까지 연다
function unlockedL() { const v = lsGet(KEY("lvl")); if (v == null) return Math.min(LEVELS.length - 1, Math.max(0, +lsGet(KEY("stage")) || 0) * 5); return Math.min(LEVELS.length - 1, Math.max(0, +v || 0)); }
function selLevel() { const v = lsGet(KEY("lvlsel")); return v == null ? unlockedL() : Math.min(unlockedL(), Math.max(0, +v || 0)); }
function unlocked() { return Math.floor(unlockedL() / 5); }   // 열린 세계
function selStage() { return Math.floor(selLevel() / 5); }
function coins() { return Math.max(0, +lsGet(KEY("coin")) || 0); }
const UPS = EN ? [
  { id: "start", icon: "🐾", name: "Starter Friends", max: 5, desc: l => `More friends at the start (Lv ${l})` },
  { id: "shield", icon: "🛡️", name: "Streak Shield", max: 3, desc: l => `Keeps your streak ${l}× after a miss` },
  { id: "storm", icon: "🌈", name: "Treat Storm", max: 5, desc: l => `Storm lasts ${5 + l}s` },
  { id: "ult", icon: "💥", name: "Super Move", max: 5, desc: l => `Super move ${l * 25}% faster & stronger` },
] : [
  { id: "start", icon: "🐾", name: "출발 친구", max: 5, desc: l => `출발할 때 친구 더 많이 (${l}단계)` },
  { id: "shield", icon: "🛡️", name: "연속 방패", max: 3, desc: l => `틀려도 연속 지키기 ${l}번` },
  { id: "storm", icon: "🌈", name: "토핑 폭풍", max: 5, desc: l => `폭풍 ${5 + l}초` },
  { id: "ult", icon: "💥", name: "필살기", max: 5, desc: l => `필살기 ${l * 25}% 더 빨리·세게` },
];
const UP_COST = [15, 30, 50, 80, 120];
function ups() { let o = {}; try { o = JSON.parse(lsGet(KEY("ups")) || "{}"); } catch (e) {} for (const u of UPS) o[u.id] = Math.min(u.max, Math.max(0, +o[u.id] || 0)); return o; }
// 판별 최고 별 · 오늘의 판(날짜마다 열린 판 중 하나, 코인 2배 하루 한 번) · 꾸미기(머리 위 아이템)
function bestL() { try { return JSON.parse(lsGet(KEY("lbest")) || "{}"); } catch (e) { return {}; } }
function bestStars() { const b = bestL(), o = {}; for (const k in b) { const w = Math.floor(+k / 5); o[w] = Math.max(o[w] || 0, b[k]); } return o; }   // 세계별 최고 별(옆 패널)
const todayKey = () => { const d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); };
function dailyStage() { const k = todayKey(); let h = 0; for (const ch of k) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h % (unlockedL() + 1); }   // 보너스 판(판 번호)
const dailyDone = () => lsGet(KEY("daily")) === todayKey();
const ACCS = [
  { id: "cap", name: "거꾸로 모자", cost: 30 }, { id: "headphones", name: "게이머 헤드폰", cost: 50 }, { id: "ninja", name: "닌자 머리띠", cost: 60 },
  { id: "viking", name: "바이킹 투구", cost: 80 }, { id: "cape", name: "영웅 망토", cost: 100 }, { id: "helmet", name: "우주 헬멧", cost: 120 },
  { id: "wings", name: "무지개 날개", cost: 150 }, { id: "crown", name: "황금 왕관", cost: 200 },
];
if (EN) ["Backward Cap", "Gamer Headphones", "Ninja Headband", "Viking Helmet", "Hero Cape", "Space Helmet", "Rainbow Wings", "Golden Crown"].forEach((n, i) => { ACCS[i].name = n; });
function accOwned() { try { return JSON.parse(lsGet(KEY("accs")) || "[]"); } catch (e) { return []; } }
const accOn = () => lsGet(KEY("acc")) || "";
function startBonus(age, l) { const st = AGE[age].start; return Math.min(st * 2, l * Math.max(1, Math.round(st * 0.4))); }
function loadTier(age) { try { const r = localStorage.getItem("tp_tier_" + age); const v = +r; return r != null && v >= 0 && v <= 2 ? v : 1; } catch (e) { return 1; } }
function adaptTier(ok, moved) {
  if (ok) { S.wrongRun = 0; if (moved) S.hist.push(1); } else { S.wrongRun++; S.hist.push(0); }
  if (S.hist.length > 5) S.hist.shift();
  if (S.hist.length >= 5 && S.hist.filter(x => x).length >= 4 && S.tier < 2) { S.tier++; S.hist = []; }
  if (S.wrongRun >= 2 && S.tier > 0) { S.tier--; S.wrongRun = 0; S.hist = []; }
  try { localStorage.setItem("tp_tier_" + S.age, S.tier); } catch (e) {}
}
function newGame(age, demo, lvl) {
  const UP = demo ? { start: 0, shield: 0, storm: 0, ult: 0 } : ups(), li = lvl ?? selLevel(), LV = LEVELS[li], stg = LV.w;
  S = {
    stage: stg, lvl: li, mech: demo ? {} : LV.mech, up: UP, shields: UP.shield, super: !demo && LV.boss && (bestL()[li] || 0) >= 3, daily: !demo && li === dailyStage() && !dailyDone(),
    age, mode: "run", t: 0, d: 0, speed: V, count: AGE[age].start, shown: AGE[age].start,
    cx: 0, tx: 0, score: 0, streak: 0, best: 0, correct: 0, total: 0, combo: 0, comboT: 0,
    ev: LV.course.map(([type, p]) => ({ type, p, spawned: false, done: false })),
    end: LV.course[LV.course.length - 1][1],
    dogs: [], parts: [], texts: [], rings: [], notes: [], balls: [],
    shake: 0, hitstop: 0, slow: 1, slowT: 0, msHit: {}, flashCol: null, flashA: 0,
    boss: null, battle: null, resultT: -1, bannerT: 0, banner: "", bannerCol: "#fff",
    trapLeft: 4, gatesMade: 0, gateIdx: 0, stormT: 0, stormRain: 0, tut: !demo && !lsGet("tp_tut_done"), crowdZ: 0, jump: 0, ultBtn: false, ultGauge: 0,
    tier: demo ? 1 : loadTier(age), hist: [], wrongRun: 0, lastMoveT: -1, log: [], demo: !!demo,
  };
  if (demo) { S.count = S.shown = 14; S.dogs = []; } else for (const k in voCount) if (k !== "ask") delete voCount[k];
  syncDogs(true);
  music.on = true; music.layers = 1;
  const sb = demo ? 0 : startBonus(age, UP.start);
  if (sb) { S.count = S.shown = S.count + sb; syncDogs(true); }
  const ttl = `${STAGES[stg].title} ${lvLabel(li)}`;
  if (!demo) banner(sb ? t("startFr", { title: ttl, n: sb }) : t("start", { title: ttl }), "#fde047");
  if (!demo && LV.mech.intro) { S.note = t("m_" + LV.mech.intro); S.noteT = 1.9; }   // 새 장치 안내(시작 배너 다음)
}

// 강아지 배치 (해바라기 씨 배열)
const DOG_CAP = 120;
function slot(i) { const r = 0.05 * Math.sqrt(i + 0.5), a = i * 2.39996; return { x: Math.cos(a) * r, z: Math.sin(a) * r * 260 + r * 120 }; }
// 12-23 허브판: 고른 아이가 맨 앞 주인공(0번 자리). 0번 그림과 고른 아이 그림을 맞바꾼다 — 무리 수·배치는 그대로, 구조로 다시 생겨도 유지
function castB(i) {
  const b = i % ED.cast.length; if (ED.id !== "hub") return b;
  const kb = Math.max(0, ED.cast.findIndex(c => c.id === ((S && S.kid) || pickKid)));
  return b === 0 ? kb : b === kb ? 0 : b;
}
function syncDogs(instant, fromX, fromZ) {
  const n = Math.min(DOG_CAP, S.count);
  while (S.dogs.length < n) {
    const i = S.dogs.length, sl = slot(i);
    S.dogs.push({ i, b: castB(i), ox: instant ? sl.x : (fromX ?? 0) - S.cx + rand(-0.3, 0.3), oz: instant ? sl.z : (fromZ ?? 100) + rand(0, 200), vy: instant ? 0 : rand(2, 4), y: 0, sc: instant ? 1 : 0, ph: Math.random() * 6 });
  }
  while (S.dogs.length > n) {
    const d = S.dogs.pop(), p = proj(S.cx + d.ox, d.oz + S.crowdZ);
    burst(p.x, p.y - 10, 6, ["#fff", "#d6d3d1"], 3, 0.5);
  }
}

// ---------- 연출 도구 ----------
function burst(x, y, n, cols, sp = 6, life = 0.8, kind = "spark") {
  for (let i = 0; i < n && S.parts.length < 900; i++) {
    const a = rand(0, 6.28), v = rand(0.3, 1) * sp * 60;
    S.parts.push({ kind, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sp * 25, g: 600, life, max: life, col: pick(cols), r: rand(3, 7), rot: rand(0, 6), vr: rand(-10, 10), img: null });
  }
}
function shards(x, y, w, h, n) {
  for (let i = 0; i < n && S.parts.length < 900; i++) {
    S.parts.push({ kind: "shard", x: x + rand(-w / 2, w / 2), y: y + rand(-h, 0), vx: rand(-420, 420), vy: rand(-650, -100), g: 1100, life: rand(0.7, 1.2), max: 1.2, col: pick(["rgba(147,197,253,.9)", "rgba(191,219,254,.95)", "rgba(255,255,255,.9)", "rgba(196,181,253,.9)"]), r: rand(8, 20), rot: rand(0, 6), vr: rand(-14, 14) });
  }
}
function confetti(n, y0 = -20) {
  for (let i = 0; i < n && S.parts.length < 900; i++) S.parts.push({ kind: "conf", x: rand(0, W), y: y0 - rand(0, 200), vx: rand(-60, 60), vy: rand(80, 260), g: 120, life: 3, max: 3, col: pick(["#f43f5e", "#facc15", "#22c55e", "#3b82f6", "#a855f7", "#fb923c"]), r: rand(5, 10), rot: rand(0, 6), vr: rand(-8, 8) });
}
const STORM_IMGS = () => [...TREATS, ...goodList()].filter(im => im && (im.complete === undefined || im.complete));
function startStorm() {
  S.stormT = 5 + (S.up.storm || 0); S.stormRain = 0;
  banner(t("storm"), "#f9a8d4"); vo("storm"); SFX.fanfare(); SFX.mult(); vib(60);
  rain(46, STORM_IMGS(), -60); confetti(60);
  const p = proj(S.cx, S.crowdZ + 40); ring(p.x, p.y - 80, "rainbow", 520, 1.0, 30); ring(p.x, p.y - 80, "#f9a8d4", 380, 0.8, 18);
  shake(0.55); flash("#f472b6", 0.22); S.hitstop = 0.12;
}
function rain(n, imgs, y0 = -40) {
  for (let i = 0; i < n && S.parts.length < 900; i++) S.parts.push({ kind: "img", x: rand(20, W - 20), y: y0 - rand(0, 500), vx: rand(-40, 40), vy: rand(120, 300), g: 500, life: 3.2, max: 3.2, img: pick(imgs), r: rand(34, 56), rot: rand(-0.5, 0.5), vr: rand(-3, 3), bounce: 1 });
}
function text(str, x, y, size = 40, col = "#fff", life = 1, vy = -70) { S.texts.push({ str, x, y, size, col, life, max: life, vy }); }
// 12-24: 무리 옆 글자(+N·앗!·으앗!). 제자리에 떠 있으면 커지는 수 풍선·앞으로 나가는 주인공과 겹쳤다 → 그릴 때마다 무리를 따라가며 비켜 선다(drawParts). side: -1 왼쪽 / 1 오른쪽
function tagText(str, side, y, size, col) { S.texts = S.texts.filter(t => !t.side); text(str, 0, y, size, col, 0.9, -90); S.texts[S.texts.length - 1].side = side; }
function ring(x, y, col, maxR = 260, life = 0.6, w = 14) { S.rings.push({ x, y, col, maxR, life, max: life, w }); }
function banner(str, col = "#fff") { if (S.demo) return; if (S.stormT > 4.2 && str !== t("storm")) return; S.banner = str; S.bannerCol = col; S.bannerT = 1.6; }
function shake(a) { S.shake = Math.min(1, S.shake + a); }
let touched = false;
function vib(ms) { if (!touched || (S && S.demo)) return; try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} }
function flash(col, a = 0.25) { S.flashCol = col; S.flashA = Math.min(0.35, a); } // 전체 흰 번쩍임 금지, 색 낮은 알파만

function setCount(n, fromX, fromZ) {
  const prev = S.count; S.count = Math.max(0, Math.round(n));
  syncDogs(false, fromX, fromZ);
  for (const m of AGE[S.age].ms) if (prev < m && S.count >= m && !S.msHit[m]) {
    S.msHit[m] = true; const p = proj(S.cx, 0);
    ring(p.x, p.y - 30, "#facc15", 340, 0.8, 20); burst(p.x, p.y - 30, 50, ["#fde047", "#facc15", "#fff"], 9, 1.1, "star");
    banner(t("milestone", { m, unit: CROWD_UNIT }), "#facc15"); kp("levelup", 0.6); shake(0.3); S.score += m;   // 12-23: 팡파르는 폭풍·도착·대장 승리에만
  }
}
function updateMusicLayers() { const k = S.streak; music.layers = 1 + (k >= 3) + (k >= 5) + (k >= 10); if (S.mode === "boss" || S.vb) music.layers = Math.max(3, music.layers); }

// 남은 일들을 최선으로 풀었을 때의 수 (문 생성용)
function projected() {
  let c = S.count;
  for (const e of S.ev) {
    if (!e.spawned || e.done) continue;
    if (e.opts) { const rs = e.opts.map(o => applyOp(o, c)); c = e.target != null ? e.target : Math.max(...rs); }
    else if (e.type === "lock" && e.cond) c = lockOk(e.cond, c) ? lockGain(e, c) : c;
    else if (e.type === "swarm" && e.n != null) c = Math.max(1, c - e.left);
  }
  return c;
}

// ---------- 문 통과 ----------
const GX3 = [-0.62, 0, 0.62];
function gateSide(e) { return e.opts.length === 3 ? (S.cx < -0.32 ? 0 : S.cx > 0.32 ? 2 : 1) : (S.cx < 0 ? 0 : 1); }
function bestIdx(e, c) { const rs = e.opts.map(o => applyOp(o, c)); let bi = 0; rs.forEach((r, i) => { if (e.target != null ? Math.abs(r - e.target) < Math.abs(rs[bi] - e.target) : r > rs[bi]) bi = i; }); return bi; }
function passGate(e, z = 0) {
  const side = gateSide(e), c = S.count, N = e.opts.length;
  const rs = e.opts.map(o => applyOp(o, c)), mine = rs[side], bi = bestIdx(e, c);
  const alt = bi === side ? rs.findIndex((_, i) => i !== side) : bi, other = rs[alt];
  const ok = e.target != null ? Math.abs(mine - e.target) <= Math.abs(rs[bi] - e.target) : mine >= rs[bi];
  e.chosen = side; e.done = true; e.flashT = 0.6;
  const gx = N === 3 ? GX3[side] : side === 0 ? -0.5 : 0.5, p = proj(gx, Math.max(z, 1));
  const o = e.opts[side];
  S.total++;
  const moved = S.lastMoveT >= (e.spawnT ?? -1);
  S.log.push({ c, opts: e.opts.map(opLabel), rs, ok, genTier: e.genTier, tier: S.tier, target: e.target, moved });
  if (!S.demo && e.genTier != null) adaptTier(ok, moved);
  if (ok) {
    S.correct++; S.streak++; S.best = Math.max(S.best, S.streak);
    const exact = e.target != null && mine === e.target;
    const gain = 10 * S.streak * (exact ? 2 : 1) * (S.stormT > 0 ? 2 : 1); S.score += gain;
    if (S.streak % 5 === 0) startStorm();
    shards(p.x, p.y, ROADPX * 0.9 * p.s, ROADPX * 0.9 * p.s, 60);
    SFX.shatter(); vib(30);
    if (opHead(o) === "×") { S.hitstop = 0.15; SFX.mult(); ring(p.x, p.y - 60, "rainbow", 420, 0.8, 26); shake(0.45); flash("#a855f7", 0.18); }
    else { SFX.plus(); ring(p.x, p.y - 60, "#93c5fd", 260, 0.5, 14); shake(0.2); }
    if (exact && S.mech.fever && S.stormT <= 0) startStorm();   // 딱 맞추면 토핑 폭풍(fever 판)
    if (exact) { banner(t("exact", { t: e.target }), "#facc15"); vo("exact"); burst(p.x, p.y - 60, 80, ["#fde047", "#fff", "#facc15"], 11, 1.2, "star"); kp("star", 0.6); flash("#facc15", 0.2); }
    if (S.streak >= 3 && S.streak % 5) kp("combo", 0.4, { rate: 1 + Math.min(0.3, (S.streak - 3) * 0.05) });   // 3연속부터 한 겹 더(5연속은 폭풍 소리가 대신)
    S.goldT = 0.3;   // 수 풍선 금색 번쩍
    tagText(opLabel(o), gx < 0 ? 1 : -1, p.y - 230, o.steps ? 52 : 72, "#fde047");   // 12-23: 연한 바닥에 묻히지 않게 노랑·크게
    text(t("gain", { g: gain }), 120, 92 + SAFE_T, 28, "#fde047", 0.6, -30);

  } else {
    if (S.shields > 0 && S.streak > 0) { S.shields--; banner(t("shieldSave", { n: S.streak }), "#7dd3fc"); ring(p.x, p.y - 60, "#7dd3fc", 300, 0.6, 18); }
    else S.streak = 0;
    SFX.soft(); vo("oops", 0.3);
    burst(p.x, p.y - 40, 20, ["#e7e5e4", "#a8a29e"], 4, 0.7);
    tagText(t("oops", { op: opLabel(o) }), gx < 0 ? 1 : -1, p.y - 260, o.steps ? 34 : 42, "#fecaca");
    const best = e.opts[alt];
    if (N === 2 && !o.steps && !best.steps && e.target == null && !e.shieldGate) S.retry = [o.op, best.op].sort().join("");   // 다음 보통 문에서 같은 유형 다시
    S.miss = { t: 2.1, mine: t("missMine", { op: opLabel(o), r: mine }), line: t("missBest", { op: opLabel(best), r: other }) };   // 어두운 카드로(바닥 위에서도 읽히게)
  }
  updateMusicLayers();
  setCount(mine, gx, 80);
  if (e.spawnT != null) regenFar();
  if (S.tut && e.gateIdx != null && e.gateIdx >= 1) { S.tut = false; lsSet("tp_tut_done", "1"); }
  if (S.count <= 0) rescue();
  return ok;
}
function castOf(id) { return ED.cast.find(c => c.id === id) || ED.cast[0]; }
function rescuer() {
  if (ED.id !== "hub") return { name: castOf(ED.hero).name, front: ED.heroFront };
  const c = ED.cast.find(x => x.id !== S.kid) || ED.cast[0];
  return { name: c.name, front: `${c.id}_run_front` };
}
function rescue() {
  setCount(AGE[S.age].start, S.cx, 300);
  const r = rescuer(); S.rescueImg = r.front;
  banner(EN ? t("rescue", { name: r.name }) : `${josa(r.name, "이가", "가")} 친구들을 데리고 왔어!`, "#93c5fd"); SFX.fanfare(); vo("rescue", 0.2); S.rescueT = 1.6; if (ED.id !== "hub") { SFX.bark(0); SFX.bark(0.15); }
}

// ---------- 갱신 ----------
let keys = {};
function update(dt) {
  S.t += dt;
  if (S.flashA > 0) S.flashA = Math.max(0, S.flashA - dt * 1.2);
  S.shake = Math.max(0, S.shake - dt * 1.8);
  if (S.bannerT > 0) S.bannerT -= dt;
  if (S.rescueT > 0) S.rescueT -= dt;
  if (S.noteT > 0) { S.noteT -= dt; if (S.noteT <= 0) banner(S.note, "#86efac"); }
  if (S.pizzaT > 0) S.pizzaT -= dt;
  if (S.stormT > 0) { S.stormT -= dt; S.stormRain -= dt; if (S.stormRain <= 0 && S.mode === "run") { S.stormRain = 0.3; rain(5, STORM_IMGS(), -40); } }
  if (S.comboT > 0) S.comboT -= dt; else S.combo = 0;
  for (const e of S.ev) if (e.flashT > 0) e.flashT -= dt * 1.5;
  if (S.boss && S.boss.gate && S.boss.gate.flashT > 0) S.boss.gate.flashT -= dt * 1.5;
  // 조종
  if (keys.ArrowLeft || keys.ArrowRight) S.lastMoveT = S.t;
  if (keys.ArrowLeft) S.tx -= dt * 2.4; if (keys.ArrowRight) S.tx += dt * 2.4;
  if (AUTO || S.demo) autoplay();
  S.tx = clamp(S.tx, -0.85, 0.85);
  S.cx += (S.tx - S.cx) * Math.min(1, dt * (S.slip ? 1.7 : 12));   // 미끄러운 바닥: 늦게 따라옴

  // 강아지 움직임
  for (const d of S.dogs) {
    const sl = slot(d.i);
    d.ox += (sl.x - d.ox) * Math.min(1, dt * 5); d.oz += (sl.z - d.oz) * Math.min(1, dt * 5);
    d.sc += (1 - d.sc) * Math.min(1, dt * 8);
    if (d.vy || d.y) { d.y += d.vy * dt * 60; d.vy -= dt * 14; if (d.y < 0) { d.y = 0; d.vy = 0; } }
    d.ph += dt * 16 * Math.max(1, S.speed / V);   // 빨리 달리면 발도 빨리
  }
  if (S.goldT > 0) S.goldT -= dt;
  pickTick();
  S.shown += (S.count - S.shown) * Math.min(1, dt * 10);

  if (S.mode === "run") updateRun(dt);
  else if (S.mode === "boss") updateBoss(dt);
  else if (S.mode === "volley") updateVolley(dt);
  else if (S.mode === "end") { S.resultT += dt; music.duck = 0.3; if (S.finT != null && !S.resultShown) finishTick(dt); if (S.resultT > 3.6 && !S.resultShown) showResult(); }   // 도착~결과: 음악을 줄여 축하 소리가 들리게

  // 입자
  for (const p of S.parts) {
    p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; p.life -= dt;
    if (p.sqT > 0) p.sqT -= dt;
    if (p.bounce && p.y > H - 60 && p.vy > 0) { p.vy *= p.kind === "ball" ? -0.62 : -0.45; p.y = H - 60; p.bounce--; if (p.kind === "ball") { p.sqT = 0.18; if (Math.random() < 0.25) SFX.boing(ri(0, 9)); } }
  }
  S.parts = S.parts.filter(p => p.life > 0 && p.y < H + 80);
  for (const t of S.texts) { t.y += t.vy * dt; t.life -= dt; }
  S.texts = S.texts.filter(t => t.life > 0);
  for (const r of S.rings) r.life -= dt;
  S.rings = S.rings.filter(r => r.life > 0);
}

function updateRun(dt) {
  if (S.demo && S.d > S.end - 2600) { newGame(7, true, S.lvl); return; } // 첫 화면: 대장 앞에서 처음부터 다시
  let f = 1, think = false, rest = 0, fin = null, hold = false; S.slip = false;
  for (const e of S.ev) {
    if (e.done) continue;
    const z = e.p - S.d;
    if (e.type === "finish") fin = e; else rest++;
    if (!e.spawned && z < SPAWN) spawnEv(e);
    if (!e.spawned) continue;
    if (e.type === "roll" || ((e.type === "gate" || e.type === "target") && z <= 120)) hold = true;   // 굴러오는 공이 있거나 문 바로 앞(120 안)이면 대시 없음
    // 12-23: 대시로 빨라진 채 문에 다가오면 100 앞(1000)부터 미리 늦춘다 — 생각 시간이 줄지 않게
    // 2차: 식 카드가 보이는 시간(카드 뜸 → 통과)도 덜 줄게, 빨라진 동안 나온 문은 카드를 문이 생길 때(1900)부터 보여 주고(e.cardZ), 빠를수록 더 일찍(1000~1200) 늦춘다
    const ez = clamp(900 + (S.speed / V - 1) * 850, 1000, 1200);
    if ((e.type === "gate" || e.type === "target") && !e.early && z >= 900 && z < ez && S.speed > V * 1.05) e.early = ez;
    if ((e.type === "gate" || e.type === "target") && !e.cardZ && z > CARD_Z && S.speed > V * 1.05) e.cardZ = SPAWN;
    if ((e.type === "gate" || e.type === "target") && z < (e.early || 900) && z > 120) { think = true; }
    if ((e.type === "gate" || e.type === "target") && z <= 0) passGate(e);
    if (e.type === "swarm" && z <= 70 && !S.battle) { S.battle = { e, tick: 0 }; banner(t("charge"), "#fb7185"); vo("charge"); SFX.whoosh(); }
    if (e.type === "boss" && z <= BOSS_Z) { startBoss(e); return; }
    if (e.moving && e.opts && z > 260) { e.swapT = (e.swapT || 0) + dt; if (e.swapT > 1.5) { e.swapT = 0; e.opts.reverse(); e.swapFx = 0.4; SFX.whoosh(); } }
    if (e.swapFx > 0) e.swapFx -= dt;
    if (e.type === "lock" && z <= 0) passLock(e);
    if (e.type === "roll") { e.adv = (e.adv || 0) + dt * 330; if (z - e.adv <= 40) passRoll(e); }
    if (e.type === "slip") { if (z <= 0 && z > -e.len) { S.slip = true; if (!e.said) { e.said = true; banner(t("slip"), "#7dd3fc"); } } if (z <= -e.len) e.done = true; }
    if (e.type === "finish" && z <= 0) { finishRun(e); return; }
  }
  if (think) f = S.demo ? 0.7 : Math.min(0.8, AGE[S.age].slow + 0.15); // 생각 시간: 5살 약 4초, 6살 3.5초, 7살+ 3초
  music.duck = think ? 0.55 : 1;
  if (S.battle) { f = 0.3; battleTick(dt); }
  // 12-23 속도 변화(연출만, 점수·별과 무관): 연속 정답 대시 1.1/1.2/1.3배, 폭풍 1.35배(합쳐도 1.5배까지), 마지막 문 뒤 도착선까지 1.5배.
  // 생각 구간·떼싸움·문 바로 앞·굴러오는 공이 있는 동안은 적용하지 않는다.
  const last = !S.demo && fin && !rest;
  if (!think && !S.battle) {
    const dash = S.demo || hold ? 1 : [1, 1.1, 1.2, 1.3][Math.min(3, S.streak)];
    f = last ? 1.5 : Math.min(1.5, dash * (S.stormT > 0 ? 1.35 : 1)); // 폭풍: 생각 구간 밖에서만 빨라짐
  }
  if (last) {
    music.layers = 4;   // 음악 필터 다 열기
    if (!S.drum && fin.p - S.d <= V * 1.5 * 1.6) { S.drum = true; kp("drumroll", 0.5); }   // 북 소리가 도착선에서 끝나게
  }
  const tgt = V * f;
  // 대시에서 줄일 때는 빨리(문 앞에서 평소 속도로), 평소 속도 가까이 올라온 뒤 대시로 넘어갈 때도 빨리(휙 튀어나가는 느낌). 그 밖은 전과 같은 2.2
  const quick = (S.speed > V * 1.02 && tgt < S.speed) || (tgt > V * 1.02 && S.speed >= V * 0.93 && tgt > S.speed);
  S.speed += (tgt - S.speed) * Math.min(1, dt * (quick ? 6 : 2.2));
  S.d += S.speed * dt;
  // 빨라지는 순간 휙 소리 + 달리는 동안 발밑 먼지
  const fast = !think && !S.battle && S.speed > V * 1.05;
  if (fast && !S.dashOn) { S.dashOn = true; kp("dash", 0.4, { rate: last ? 1.12 : 1 }); }
  else if (S.dashOn && S.speed < V * 1.02) S.dashOn = false;
  if (S.dashOn && !RM && !S.demo && (S.dustT = (S.dustT || 0) - dt) <= 0 && S.parts.length < 400) {
    S.dustT = 0.06; const p = proj(S.cx + rand(-0.14, 0.14), rand(-30, 20));
    S.parts.push({ kind: "spark", x: p.x, y: p.y, vx: rand(-80, 80), vy: rand(140, 280), g: -260, life: 0.34, max: 0.34, col: "rgba(255,255,255,.8)", r: rand(4, 8), rot: 0, vr: 0 });
  }
}
// 12-23 고르는 쪽이 바뀌는 순간: 틱 소리 + 위 식 카드가 튄다(판정은 그대로 gateSide).
// 손 떨림으로 연달아 나지 않게 경계에서 0.06 넘게 들어왔을 때만, 0.12초에 한 번 — 이 여유(S.pickSide)는 소리와 튀기에만 쓴다.
// 길 위 문·식 카드의 노란 표시는 여유 없이 늘 실제 판정 쪽(gateSide)이다(표시와 판정이 어긋나면 안 됨).
const CARD_Z = 1750;   // 식 카드가 뜨는 거리(대시 중에 생긴 문은 e.cardZ = 1900)
function pickTick() {
  const g = S.demo || S.mode === "end" ? null : nextGate();
  if (!g || g.z > (g.e.cardZ || CARD_Z)) { S.pickE = null; return; }
  const e = g.e, side = gateSide(e);
  if (S.pickE !== e) { S.pickE = e; S.pickSide = side; return; }
  if (side === S.pickSide) return;
  const edge = e.opts.length === 3 ? Math.min(Math.abs(S.cx + 0.32), Math.abs(S.cx - 0.32)) : Math.abs(S.cx);
  if (edge < 0.06 || S.t - (S.pickT ?? -9) < 0.12) return;
  S.pickSide = side; S.pickT = S.t; kp("tick", 0.3);
}
const pickPop = (e, side) => (S.pickE === e && side === S.pickSide && S.pickT != null ? clamp(1 - (S.t - S.pickT) / 0.15, 0, 1) : 0);
// 문은 '다 맞힌다'고 예측한 수로 미리 만든다. 틀려서 실제 수가 달라지면, 아직 먼(생각 구간 전) 문을 실제 수로 다시 만든다.
function regenFar() {
  const far = S.ev.filter(x => x.spawned && !x.done && x.opts && (x.type === "gate" || x.type === "target") && x.p - S.d > 950).sort((a, b) => a.p - b.p);
  for (const x of far) {
    const keep = [x.opts, x.target]; x.opts = null; x.target = undefined;
    if (projected() === x.genC) { [x.opts, x.target] = keep; continue; }
    const keepTier = x.genTier; spawnEv(x); x.genTier = keepTier;
  }
}
function spawnEv(e) {
  e.spawned = true;
  e.spawnT = S.t; e.genTier = S.tier;
  if (e.type === "gate") {
    const c = projected();
    e.genC = c;
    const idx = e.gateIdx ?? (e.gateIdx = S.gateIdx++);
    if (!S.demo && idx < 2 && S.age < 11 && (e.opts = easyPair(c, S.age))) { e.easy = true; }
    else if (S.demo) { e.opts = c <= 60 ? [op("×", 2), op("+", ri(3, 9))] : [op("−", ri(10, 30)), op("+", ri(3, 9))]; if (Math.random() < 0.5) e.opts.reverse(); } // 첫 화면 시연: 확 불어나는 장면
    else if (mechGate(e, c)) {}
    else if (Math.random() < (S.age >= 11 ? Math.max(0.4, TARGET_P[S.tier]) : TARGET_P[S.tier])) { const g = genTarget(c, S.age); e.opts = g.opts; e.target = g.target; }
    else if (S.retry && (e.opts = retryPair(c, S.age, S.retry))) { S.retry = null; e.retried = true; }
    else {
      const trap = S.trapLeft > 0 && Math.random() < 0.45, opts = genPair(c, S.age, trap, 1, S.tier >= 1);
      if (opts) { e.opts = opts; if (trap) S.trapLeft--; }
      else { const g = genTarget(c, S.age); e.opts = g.opts; e.target = g.target; }
    }
    if (S.mech.moving && !S.demo && e.opts && e.opts.length === 2 && e.target == null && !e.easy && Math.random() < 0.6) e.moving = true;
  } else if (e.type === "lock") { setupLock(e);
  } else if (e.type === "roll") { e.lane = Math.random() < 0.6 ? (S.cx < 0 ? -0.5 : 0.5) : pick([-0.5, 0.5]); e.adv = 0; e.hue = ri(0, 359);
  } else if (e.type === "slip") { e.len = 1500;
  } else if (e.type === "target") {
    const c = projected(); e.genC = c; const g = genTarget(c, S.age); e.opts = g.opts; e.target = g.target;
  } else if (e.type === "swarm") {
    const c = projected(); e.n = S.age === 8 && c > 12 ? c - ri(4, 9) : S.age >= 9 && !S.demo ? Math.max(10, Math.round(c * 0.055) * 10) : Math.max(2, Math.round(c * STG().swarm)); if (e.n >= c) e.n = Math.max(1, c - 2); e.left = e.n;
    e.veg = []; const shown = Math.min(e.n, 60), cols = Math.min(8, Math.max(3, Math.ceil(Math.sqrt(shown * 2))));
    for (let i = 0; i < shown; i++) e.veg.push({ x: ((i % cols) - (cols - 1) / 2) * (1.7 / Math.max(cols, 4)), z: Math.floor(i / cols) * 70, k: i % 3, ph: Math.random() * 6, alive: true });
  }
}
// 11-29 피자 퍼레이드: 적 무리를 다 물리치면 대왕 피자가 무리 위로 튀어나와 돌고, 피자 조각이 쏟아진다
function pizzaPop() {
  S.pizzaT = 1.5;
  const sl = [ART.dish_eggplant_pizza, ART.boss_pizza].filter(Boolean);
  if (sl.length) rain(26, sl, -40);
  const p = proj(S.cx, S.crowdZ + 200); ring(p.x, p.y - 160, "#fbbf24", 420, 0.8, 22); burst(p.x, p.y - 160, 60, ["#fde047", "#fb923c", "#ef4444", "#fff"], 10, 1.1, "star");
  SFX.mult(); shake(0.35);
}
function drawPizzaPop() {
  if (!(S.pizzaT > 0) || S.pizzaTop || !ART.boss_pizza) return;
  const age = 1.5 - S.pizzaT, k = age < 0.25 ? age / 0.25 * 1.2 : age < 0.4 ? 1.2 - (age - 0.25) / 0.15 * 0.2 : 1, out = S.pizzaT < 0.35 ? S.pizzaT / 0.35 : 1;
  const p = proj(S.cx, S.crowdZ + 200), cx = p.x, cy = p.y - 200 - age * 40, r = 150 * k;
  ctx.save(); ctx.globalAlpha = out;
  const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, r * 1.6); g.addColorStop(0, "rgba(253,224,71,.55)"); g.addColorStop(1, "rgba(253,224,71,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r * 1.6, 0, 7); ctx.fill();
  ctx.translate(cx, cy); ctx.rotate(age * 2.2); drawFit(ART.boss_pizza, 0, r, r * 2); ctx.restore();
}

// ---------- 30판 장치(11-29) ----------
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
// 장치 문: 구출(8살+), 계산 순서(7살+), 문 3개. 만들었으면 true
function mechGate(e, c) {
  const M = S.mech; if (!M || S.demo) return false;
  if (M.cage && S.age >= 8 && Math.random() < 0.38 && (e.opts = genCage(c, S.age))) { e.cageGate = true; return true; }
  if (M.order && S.age >= 7 && Math.random() < 0.42 && (e.opts = genOrder(c, S.age))) return true;
  if (M.gate3 && Math.random() < 0.5 && (e.opts = gen3(c, S.age))) return true;
  e.opts = null; return false;
}
function gen3(c, age) {
  const p = genPair(c, age, false, 1, false); if (!p) return null;
  const M = AGE[age].max, rs = p.map(o => applyOp(o, c));
  for (let t = 0; t < 300; t++) {
    const o = tierOp(c, age, curTier()); if (!o) continue;
    const r = applyOp(o, c); if (r < 1 || r > M || rs.some(x => Math.abs(x - r) < 2)) continue;
    if (p.some(x => x.op === o.op && x.v === o.v)) continue;
    return shuffle([...p, o]);
  }
  return null;
}
// 같은 두 계산, 순서만 다름: (c+k)×m 과 c×m+k — 먼저 무엇을 하느냐에 따라 결과가 다르다
function genOrder(c, age) {
  const M = AGE[age].max;
  for (let t = 0; t < 300; t++) {
    const m = age < 9 ? pick([2, 3]) : ri(2, 5), k = age < 9 ? ri(1, 9) : age < 11 ? ri(2, 20) : R10(10, 90);
    const sub = age >= 9 && c > k + 1 && Math.random() < 0.4, a = op(sub ? "−" : "+", k), b = op("×", m);
    const A = { steps: [a, b] }, B = { steps: [b, a] }, ra = applyOp(A, c), rb = applyOp(B, c);
    if (ra < 1 || rb < 1 || ra > M || rb > M || Math.abs(ra - rb) < 2) continue;
    return shuffle([A, B]);
  }
  return null;
}
// 친구 구출: N마리를 내고 우리를 열면 ×2. 다른 문은 그냥 더하기 — 어느 쪽이 더 많은지 계산
function genCage(c, age) {
  const M = AGE[age].max;
  for (let t = 0; t < 300; t++) {
    const N = Math.max(1, Math.round(c * rand(0.2, 0.65))), cr = (c - N) * 2;
    if (c - N < 1 || cr > M) continue;
    const alt = c + Math.max(1, Math.round(c * rand(0.25, 1.0))), d = alt - c;
    if (alt > M || Math.abs(alt - cr) < 2) continue;
    const A = { steps: [op("−", N), op("×", 2)], cage: true }, B = op("+", d);
    return shuffle([A, B]);
  }
  return null;
}
function drawCage(x, y, s) {
  const w = 74 * s, h = 58 * s, im = DOG[0] && DOG[0][0];
  ctx.save(); ctx.fillStyle = "rgba(20,10,30,.45)"; ctx.fillRect(x - w / 2, y - h, w, h);
  if (im && im.width) drawFit(im, x, y - 3 * s, h * 0.95);
  ctx.strokeStyle = "#e2e8f0"; ctx.lineWidth = Math.max(1.5, 4 * s); ctx.strokeRect(x - w / 2, y - h, w, h);
  for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(x - w / 2 + i * w / 5, y - h); ctx.lineTo(x - w / 2 + i * w / 5, y); ctx.stroke(); }
  ctx.restore();
}
// 잠긴 문: 바로 앞 문 결과 중 하나만 조건을 맞추게 고른다(작은 쪽이 맞으면 '작게 가서 ×2'가 더 나은지 계산)
const lockOk = (cd, c) => cd.k === "even" ? c % 2 === 0 : cd.k === "odd" ? c % 2 === 1 : c >= cd.v;
const lockGain = (e, c) => e.rew.mul ? c * e.rew.mul : c + e.rew.add;
function setupLock(e) {
  const prev = [...S.ev].filter(x => x.p < e.p && x.opts).pop(), M = AGE[S.age].max;
  const base = prev ? (prev.genC ?? S.count) : S.count, rs = prev ? prev.opts.map(o => applyOp(o, base)) : [S.count], lo = Math.min(...rs), hi = Math.max(...rs);
  const cands = [];
  if (S.age >= 7 && lo % 2 !== hi % 2) cands.push({ k: lo % 2 ? "odd" : "even" });
  cands.push({ k: "gte", v: hi > 20 ? Math.ceil(hi / 10) * 10 - (hi % 10 ? 10 : 0) || hi : hi });
  e.cond = pick(cands);
  if (e.cond.k === "gte" && !rs.some(r => r >= e.cond.v)) e.cond.v = hi;
  e.rew = hi * 2 <= M ? { mul: 2 } : { add: Math.max(1, Math.round(hi * 0.2 / 10) * 10 || 1) };
  const cTxt = e.cond.k === "even" ? t("lockEven") : e.cond.k === "odd" ? t("lockOdd") : t("lockGte", { v: e.cond.v });
  e.label = `${cTxt} → ${e.rew.mul ? "×2" : "+" + e.rew.add}`;
}
function passLock(e) {
  e.done = true; e.flashT = 0.6;
  if (!e.cond) return;
  const p = proj(0, 1);
  if (lockOk(e.cond, S.count)) {
    const r = e.rew.mul ? "×2" : "+" + e.rew.add; banner(t("unlockOk", { r }), "#86efac"); e.open = true;
    shards(p.x, p.y, ROADPX * 1.6, ROADPX, 80); SFX.shatter(); SFX.mult(); ring(p.x, p.y - 80, "rainbow", 420, 0.8, 24); S.score += 30;
    setCount(lockGain(e, S.count), 0, 80);
  } else { banner(t("locked"), "#fca5a5"); SFX.soft(); shake(0.15); }
}
function drawLock(e, z) {
  if (z < -60 || z > SPAWN + 200 || !e.label) return;
  const fade = clamp((SPAWN + 100 - z) / 400, 0, 1) * (e.done ? Math.max(0, e.flashT || 0) : 1); if (fade <= 0) return;
  const a = proj(-0.98, z), b = proj(0.98, z), hpx = 150 * a.s, w = b.x - a.x;
  ctx.save(); ctx.globalAlpha = fade;
  ctx.fillStyle = e.open ? "rgba(134,239,172,.35)" : "rgba(76,29,149,.42)"; ctx.fillRect(a.x, a.y - hpx, w, hpx);
  ctx.strokeStyle = "#fbbf24"; ctx.lineWidth = Math.max(2, 9 * a.s); ctx.strokeRect(a.x, a.y - hpx, w, hpx);
  drawIco("lock", a.x + 40 * a.s, a.y - hpx / 2, 60 * a.s);
  gtext(e.label, (a.x + b.x) / 2 + 20 * a.s, a.y - hpx / 2, 80 * a.s, { c1: "#fffbe0", c2: "#ffd23f", c3: "#ff8a00", stroke: "#3b0764", max: w * 0.78 });
  ctx.restore();
}
function passRoll(e) {
  e.done = true; const p = proj(e.lane, 40);
  if (Math.abs(S.cx - e.lane) < 0.36) {
    const lose = Math.max(1, Math.round(S.count * 0.08)); setCount(S.count - lose); shake(0.35); SFX.soft();
    burst(p.x, p.y - 30, 26, ["#fde047", "#f472b6", "#fff"], 6, 0.7); tagText(t("ouch", { n: lose }), S.cx < 0 ? 1 : -1, p.y - 200, 40, "#fecaca"); S.streak = 0; updateMusicLayers();
    if (S.count <= 0) rescue();
  } else { text(t("dodged"), p.x, p.y - 90, 34, "#bbf7d0", 0.8); S.score += 5; SFX.ding(2); }
}
function drawRoll(e, rz) {
  if (rz > SPAWN + 200 || rz < -80) return;
  const p = proj(e.lane, Math.max(rz, -60)), r = 70 * p.s;
  if (rz < 1100) { const w = proj(e.lane, 40); ctx.strokeStyle = `rgba(239,68,68,${0.35 + 0.4 * Math.abs(Math.sin(S.t * 8))})`; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(w.x, w.y, 70 * w.s * 1.6, 20 * w.s * 1.6, 0, 0, 7); ctx.stroke(); }
  ctx.fillStyle = "rgba(0,0,0,.22)"; ctx.beginPath(); ctx.ellipse(p.x, p.y, r * 0.9, r * 0.28, 0, 0, 7); ctx.fill();
  drawBall(p.x, p.y - r, r, e.hue, -S.t * 9, 0, 99);
}
function drawSlip(e, z) {
  const z0 = Math.max(z, -160), z1 = z + e.len; if (z1 < -160 || z0 > 2600) return;
  const TW = 1.6, a = proj(-TW, Math.min(z1, 2600)), b = proj(TW, Math.min(z1, 2600)), c = proj(TW, z0), d = proj(-TW, z0);
  ctx.save(); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath();
  ctx.fillStyle = "rgba(186,230,253,.42)"; ctx.fill(); ctx.clip();
  ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = 6;
  for (let i = -6; i < 12; i++) { const x = ((i * 90 + S.t * 40) % 1100) - 200; ctx.beginPath(); ctx.moveTo(x, H); ctx.lineTo(x + 260, HOR); ctx.stroke(); }
  ctx.restore();
}
function finishRun(e) {
  e.done = true; S.mode = "end"; S.resultT = 1.4; S.speed = 0; S.finT = 0; S.dashOn = false;
  banner(t("clear", { lv: lvLabel(S.lvl) }), "#facc15"); confetti(120); vo("win", 0.3); vib(60);
  if (!S.total || S.correct / S.total >= 0.5) { kp("winbig", 0.6); kp("cheer", 0.5); } else kp("levelup", 0.6);   // 2차: 큰 축하 소리(환호)는 절반 넘게 맞힌 판(별 2개부터)에만. 그 밖은 작은 도착 소리
  const p = proj(S.cx, 60); ring(p.x, p.y - 40, "#fde047", 420, 0.7, 22); burst(p.x, p.y - 60, 50, ["#fde047", "#fb923c", "#fff"], 9, 1.0, "star");
}
// 12-23 도착 연출(게임 시간 S.finT 로, 타이머 없음): 무리가 0.6초마다 앞줄부터 물결처럼 폴짝, 0.5초 뒤 위쪽에 작은 피자
function finishTick(dt) {
  const a = S.finT; S.finT += dt;
  if (a < 0.5 && S.finT >= 0.5) {
    S.pizzaT = 1.5; S.pizzaTop = true; SFX.mult();
    const sl = [ART.dish_eggplant_pizza, ART.boss_pizza].filter(Boolean); if (sl.length) rain(20, sl, -40);
  }
  for (const d of S.dogs) { const w = x => Math.floor((x - 0.08 - (d.i % 10) * 0.035) / 0.6); if (w(S.finT) > w(a) && d.y === 0) d.vy = d.i ? 2.6 : 1.3; }   // 맨 앞(크게 그리는 주인공)은 낮게: 도착 문 위로 머리가 튀어나오지 않게
}
// 도착: 고른 아이가 돌아서서 환호(1.2초). 도착 문보다 앞에 그리고, '도착' 글자를 가리지 않는 크기로
function drawFinishCheer() {
  if (S.finT == null || S.finT >= 1.3 || !S.kid || !S.leadP) return;
  const fim = ART[`${S.kid}_cheer`]; if (!fim) return;
  const p = S.leadP, fo = S.finT > 1.1 ? (1.3 - S.finT) / 0.2 : 1, k = Math.min(1, S.finT / 0.16), pop = k < 1 ? k * 1.08 : 1 + 0.08 * Math.max(0, 1 - (S.finT - 0.16) / 0.12), hop = Math.abs(Math.sin(S.finT * 9)) * 12;
  const by = p.y + 30, sz = clamp(by - (CROWD_Y - 277) - 14, 110, 200) * pop, gy = by - sz * 0.55;
  ctx.save(); ctx.globalAlpha = fo;
  const g = ctx.createRadialGradient(p.x, gy, 10, p.x, gy, sz * 0.85); g.addColorStop(0, "rgba(253,224,71,.55)"); g.addColorStop(1, "rgba(253,224,71,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, gy, sz * 0.85, 0, 7); ctx.fill();
  drawFit(fim, p.x, by - hop, sz); ctx.restore();
}
function drawTopPizza(by) {   // by = 통과 띠 윗변. 띠·'도착' 글자·아이들을 가리지 않는 자리
  if (!(S.pizzaT > 0) || !S.pizzaTop || !ART.boss_pizza) return;
  const age = 1.5 - S.pizzaT, k = age < 0.25 ? age / 0.25 * 1.2 : age < 0.4 ? 1.2 - (age - 0.25) / 0.15 * 0.2 : 1, out = S.pizzaT < 0.35 ? S.pizzaT / 0.35 : 1;
  const r = 78 * k, cx = W / 2, cy = by - 92;
  ctx.save(); ctx.globalAlpha = out;
  const g = ctx.createRadialGradient(cx, cy, 6, cx, cy, r * 1.6); g.addColorStop(0, "rgba(253,224,71,.6)"); g.addColorStop(1, "rgba(253,224,71,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r * 1.6, 0, 7); ctx.fill();
  ctx.translate(cx, cy); ctx.rotate(age * 2.2); drawFit(ART.boss_pizza, 0, r, r * 2); ctx.restore();
}
function drawFinish(e, z) {
  if (z < -200 || z > SPAWN + 200) return;
  const a = proj(-1.15, z), b = proj(1.15, z), ph = 300 * a.s, sw = 14 * a.s;
  ctx.save(); ctx.globalAlpha = clamp((SPAWN + 100 - z) / 400, 0, 1);
  ctx.fillStyle = "#e5e7eb"; ctx.fillRect(a.x - sw / 2, a.y - ph, sw, ph); ctx.fillRect(b.x - sw / 2, b.y - ph, sw, ph);
  const bh = 46 * a.s, cells = 14, cw = (b.x - a.x) / cells;
  for (let i = 0; i < cells; i++) for (let j = 0; j < 2; j++) { ctx.fillStyle = (i + j) % 2 ? "#111827" : "#f9fafb"; ctx.fillRect(a.x + i * cw, a.y - ph + j * bh / 2, cw + 1, bh / 2 + 1); }
  gtext(t("goal"), (a.x + b.x) / 2, a.y - ph - 40 * a.s, 90 * a.s, { c1: "#fff", c2: "#fde047", c3: "#f59e0b" });
  if (ART.boss_pizza && !S.pizzaTop) { ctx.translate((a.x + b.x) / 2, a.y - ph - 120 * a.s); ctx.rotate(S.t * 0.8); drawFit(ART.boss_pizza, 0, 50 * a.s, 100 * a.s); }
  ctx.restore();
}
function battleTick(dt) {
  const b = S.battle, e = b.e;
  b.tick -= dt;
  if (b.tick > 0) return;
  b.tick = 0.045;
  const k = Math.max(1, Math.ceil(Math.min(S.count, e.left) / 18));
  for (let j = 0; j < k && e.left > 0 && S.count > 0; j++) {
    e.left--; S.combo++; S.comboT = 1.2; S.score += 1;
    const alive = e.veg.filter(v => v.alive);
    const shownLeft = Math.min(alive.length, Math.ceil(e.left * e.veg.length / e.n));
    let v = null;
    if (alive.length > shownLeft) { v = alive[0]; v.alive = false; }
    const zz = e.p - S.d + (v ? v.z : 0), p = proj(v ? v.x : S.cx + rand(-0.4, 0.4), Math.max(zz, 5));
    // 팝콘처럼 터지고 맛있는 요리로 변신
    burst(p.x, p.y - 20, 10, ["#fff", "#fef3c7", "#fde047"], 5, 0.6, "pop");
    S.parts.push({ kind: "img", x: p.x, y: p.y - 20, vx: rand(-160, 160), vy: rand(-620, -420), g: 900, life: 1.1, max: 1.1, img: goodImg(v ? v.k : ri(0, 2)), r: 56, pop: 1, rot: 0, vr: rand(-6, 6) });
    SFX.pop(S.combo % 25);
    setCount(S.count - 1);
  }
  if (S.combo > 0 && S.combo % 50 === 0) { SFX.ding(4); shake(0.1); }   // 콤보 글자는 HUD 하나만(겹침 방지)
  shake(0.06);
  if (e.left <= 0 || S.count <= 0) {
    e.done = true; S.battle = null;
    if (S.count > 0) { banner(t("pizza"), "#fbbf24"); confetti(80); kp("sparkle", 0.6); S.score += 20; vib(40); pizzaPop(); }
    else rescue();
  }
}

// ---------- 대장전 ----------
function startBoss(e) {
  e.done = true; S.mode = "boss"; S.speed = 0;
  S.boss = { hp: 1, phase: 0, t: 0, throwT: 1.5, throws: 0, noteT: 0, x: 0, hitT: 0, shield: 0, gate: null, charge: 0, dead: false, intro: 2.2, ultT: -1 };
  banner(S.super ? t("superPre") + STG().bossName : STG().bossName, S.super ? "#facc15" : "#f87171"); SFX.boom(); shake(0.6); flash(S.super ? "#a16207" : "#7f1d1d", 0.3);
  updateMusicLayers(); vo("boss", 0.6);
}
const BOSS_Z = 380;
function bossPos() { const b = S.boss; return proj(b.x + Math.sin(S.t * 1.3) * 0.15, BOSS_Z); }
function updateBoss(dt) {
  const b = S.boss; b.t += dt; b.hitT = Math.max(0, b.hitT - dt);
  music.duck = 1;
  if (b.intro > 0) { b.intro -= dt; if (b.intro <= 0) { b.phase = 1; banner(EN || ED.id === "hub" ? t("dodge") : "피하면서 멍멍!", "#fde047"); } return; }
  // 무리 일제 사격: 0.3초마다 4~7발 빛 구슬
  if (b.phase === 1 || b.phase === 2) {
    b.noteT -= dt;
    const gateNear = b.phase === 2 && b.gate && !b.gate.done;   // 방패 문이 오는 동안엔 공을 안 던짐(문 숫자를 가리지 않게)
    if (b.noteT <= 0 && S.dogs.length && !gateNear) {
      b.noteT = 0.3;
      const n = Math.min(5, 2 + Math.floor(S.count / 40));
      for (let i = 0; i < n; i++) { const d = pick(S.dogs), p = proj(S.cx + d.ox, d.oz); S.notes.push({ x: p.x, y: p.y - 30, t: -i * 0.04, T: 0.5, sx: p.x, sy: p.y - 30, hue: [48, 330, 190, 120, 270, 20][Math.floor(Math.random() * 6)], ox: rand(-70, 70), bi: ri(0, BALL_NAMES.length - 1) }); }
      if (ED.id !== "hub" && Math.random() < 0.3) SFX.bark(); else SFX.whoosh && Math.random() < 0.4 && SFX.whoosh();
    }
  }
  for (const n of S.notes) {
    n.t += dt; if (n.t < 0) continue; const bp = bossPos(), k = Math.min(1, n.t / n.T);
    n.px = n.x; n.py = n.y;
    n.x = n.sx + (bp.x + n.ox - n.sx) * k; n.y = n.sy + (bp.y - 150 - n.sy) * k - Math.sin(k * Math.PI) * 170;
    if (k >= 1) {
      n.dead = true;
      if (b.phase === 2) { burst(n.x, n.y, 6, ["#a5f3fc", "#fff"], 3, 0.3); b.shieldHit = 0.12; if (S.parts.length < 860) S.parts.push({ kind: "ball", x: n.x, y: n.y, vx: rand(-300, 300), vy: rand(-500, -300), g: 1500, life: 1.1, max: 1.1, r: 15, hue: n.hue, rot: 0, vr: rand(-12, 12), bounce: 2, bi: n.bi, sqT: 0.25 }); if (Math.random() < 0.4) SFX.boing(ri(0, 9)); }
      else {
        const dmg = 0.004 * (1 + S.count / 80) * (1 + 0.2 * (S.up.ult || 0)) * (S.super ? 0.7 : 1);
        b.hp = Math.max(b.phase === 1 ? 0.72 : 0, b.hp - dmg); b.hitT = 0.18; b.hits = (b.hits || 0) + 1; b.hitPop = 1;
        burst(n.x, n.y, 8, [`hsl(${n.hue},100%,70%)`, "#fff", "#fde047"], 6, 0.35, "star");
        ring(n.x, n.y, "#ffffff", 60, 0.2, 5);
        if (S.parts.length < 860 && b.hits % 2 === 0) S.parts.push({ kind: "ball", x: n.x, y: n.y, vx: (n.x - bp.x >= 0 ? 1 : -1) * rand(180, 380), vy: rand(-620, -420), g: 1500, life: 1.3, max: 1.3, r: 15, hue: n.hue, rot: 0, vr: rand(-12, 12), bounce: 2, bi: n.bi, sqT: 0.25 });
        if (b.hits % 2 === 0) SFX.ballHit(b.hits);
        S.score += 1;
        if (b.hits % 6 === 0) { shake(0.12); SFX.pop && SFX.pop(b.hits % 25); }
      }
    }
  }
  if (b.hitPop > 0) b.hitPop = Math.max(0, b.hitPop - dt * 4);
  if (b.shieldHit > 0) b.shieldHit -= dt;
  S.notes = S.notes.filter(n => !n.dead);
  if (b.phase === 1) {
    b.throwT -= dt;
    if (b.throwT <= 0 && b.throws < STG().throws + (S.super ? 2 : 0)) {
      b.throwT = 1.25; b.throws++;
      const big = S.super && b.throws % 3 === 0;
      S.balls.push({ tx: clamp(S.cx + rand(-0.25, 0.25), -0.85, 0.85), t: 0, T: big ? 1.35 : 1.15, k: ri(0, 2), fx: b.x, big });
      if (big) banner(t("bigBall"), "#facc15");
      SFX.whoosh();
    }
    for (const ball of S.balls) {
      ball.t += dt;
      if (ball.t >= ball.T && !ball.hit) {
        ball.hit = true; const p = proj(ball.tx, 0);
        if (Math.abs(S.cx - ball.tx) < (ball.big ? 0.36 : 0.24)) {
          const lose = Math.max(1, Math.round(S.count * (ball.big ? 0.14 : 0.06))); setCount(S.count - lose); if (ball.big) shake(0.4);
          burst(p.x, p.y - 20, 30, ["#22c55e", "#86efac", "#f97316"], 6, 0.8); shake(0.35); SFX.soft();
          tagText(t("ouch", { n: lose }), S.cx < 0 ? 1 : -1, p.y - 200, 40, "#fecaca"); S.streak = 0; updateMusicLayers();
          if (S.count <= 0) rescue();
        } else { text(t("dodged"), p.x, p.y - 80, 32, "#bbf7d0", 0.8); S.score += 5; SFX.ding(2); burst(p.x, p.y - 10, 12, ["#bbf7d0", "#fff"], 4, 0.5, "star"); }
      }
    }
    S.balls = S.balls.filter(x => x.t < x.T + 0.05);
    if (b.throws >= STG().throws + (S.super ? 2 : 0) && !S.balls.length) startShield();
  } else if (b.phase === 2) {
    const g = b.gate;
    if (g && !g.done) {
      g.z -= dt * 150; const think = g.z > 90;
      music.duck = think ? 0.55 : 1;
      if (g.z <= 0) { passGate(g, 1); b.charge = 0.0001; }
    }
    if (b.charge > 0) {
      b.charge += dt; S.crowdZ = Math.sin(Math.min(1, b.charge / 0.9) * Math.PI) * (BOSS_Z - 60);
      if (b.charge >= 0.45 && !b.chargeHit) {
        b.chargeHit = true; const bp = bossPos();
        if (S.count > b.shield) {
          S.hitstop = 0.22; shards(bp.x, bp.y - 60, 320, 300, 140); SFX.shatter(); SFX.boom(); shake(0.8); vib(80);
          ring(bp.x, bp.y - 120, "rainbow", 520, 0.9, 30); flash("#38bdf8", 0.25);
          b.hp = Math.min(b.hp, 0.38); b.hitT = 0.3; b.shield = 0; S.score += 50;
          banner(t("shieldBreak"), "#7dd3fc"); b.next = 3;
        } else {
          b.shield -= Math.floor(S.count / 2); shake(0.3); SFX.soft();
          banner(t("shieldCrack", { n: b.shield }), "#fde68a"); b.next = 2;
        }
      }
      if (b.charge >= 0.9) {
        b.charge = 0; S.crowdZ = 0; b.chargeHit = false;
        if (b.next === 3) startUlt(); else newShieldGate();
      }
    }
  } else if (b.phase === 3) {
    if (b.ultT < 0) { S.ultGauge = Math.min(1, S.ultGauge + dt / (1.2 / (1 + 0.25 * (S.up.ult || 0)))); S.ultBtn = S.ultGauge >= 1; if (AUTO && S.ultBtn && b.t > 1) fireUlt(); }
    else ultTick(dt);
  }
}
function startShield() {
  const b = S.boss; b.phase = 2; S.balls = [];
  newShieldGate();
}
function newShieldGate() {
  const b = S.boss, c = S.count;
  const opts = genPair(c, S.age, false, S.age <= 8 ? 1 : 1.6), rs = opts.map(o => applyOp(o, c));
  const hi = Math.max(...rs), lo = Math.min(...rs);
  b.shield = lo + Math.floor((hi - lo) / 2);
  if (b.shield < 1) b.shield = 1;
  b.gate = { opts, z: BOSS_Z - 40, done: false, shieldGate: true };
  banner(t("shieldNum"), "#7dd3fc"); vo("shield", 0.4); SFX.whoosh();
}
function startUlt() {
  const b = S.boss; b.phase = 3; b.t = 0; S.ultGauge = 0;
  banner(t("ultReady"), "#fde047"); vo("ult", 0.2); SFX.ding(0);
}
function fireUlt() {
  const b = S.boss; if (b.ultT >= 0) return;
  b.ultT = 0; S.ultBtn = false; S.jump = 1;
  for (const d of S.dogs) d.vy = rand(5, 8);
  if (ED.id !== "hub") for (let i = 0; i < 8; i++) SFX.bark(i * 0.07); else { SFX.mult(); SFX.fanfare(); }
  banner(ED.id === "hub" ? t("ultKid", { name: castOf(S.kid).name }) : ED.ultName, "#fde047");
  if (ED.id === "hub") { // 아이마다 자기 스킬 외침(허브 공용 KidVoices)
    try { const v = castOf(S.kid).voice; if (v && window.KidVoices) KidVoices.shout(v, AC ? { ctx: AC, out: master, force: true, reason: "ult" } : { force: true, reason: "ult" }); } catch (e) {}
  }
}
function ultTick(dt) {
  const b = S.boss; const prev = b.ultT; b.ultT += dt;
  const bp = bossPos();
  if (b.ultT > 0.35 && b.ultT < 1.5) {
    b.hp = Math.max(0, b.hp - dt * 0.38); b.hitT = 0.2; shake(0.12);
    if (Math.random() < 0.6) burst(bp.x + rand(-80, 80), bp.y - rand(40, 200), 6, ["#fde047", "#fff", "#fb923c"], 6, 0.5, "star");
    if (prev <= 0.35) { SFX.mult(); ring(W / 2, CROWD_Y - 40, "#fde047", 500, 0.7, 30); }
  }
  if (prev < 1.5 && b.ultT >= 1.5) {
    b.hp = 0; b.dead = true; S.slow = 0.25; S.slowT = 0.9; S.hitstop = 0.12;
    SFX.boom(); kp("hitbig", 0.7); shake(1); vib(150);   // 12-23: 같은 큰 소리 2개가 겹쳐 찢어짐 → 하나 + 타격음
    for (let i = 0; i < 5; i++) ring(bp.x, bp.y - 120, i % 2 ? "#fde047" : "rainbow", 300 + i * 120, 1 + i * 0.15, 24);
    burst(bp.x, bp.y - 120, 160, ["#fde047", "#fb923c", "#f43f5e", "#22c55e", "#fff"], 14, 1.6, "star");
    flash("#fb923c", 0.3); S.score += 100;
  }
  if (prev < 2.1 && b.ultT >= 2.1) {
    banner(STG().win, "#facc15"); vo("win", 0.3); SFX.fanfare(); confetti(160);
    rain(36, TREATS.filter(i => i.complete && i.naturalWidth)); rain(30, goodList());
  }
  if (b.ultT >= 2.6 && S.mode !== "end") { S.mode = "end"; S.resultT = 0; }
}

// ---------- 결과 ----------
const $ = id => document.getElementById(id);
// 스티커: 별 1개 = 새 스티커 1장 (판마다 확실히 받음). 다 모으면 '완성' 표시.
const STICKERS = [
  ...ED.cast.map(c => [c.id, c.sticker, c.name]),
  ["cheeseball", "art/g/dish_broccoli_cheeseball.webp", "브로콜리 치즈볼"], ["carrotcake", "art/g/dish_carrot_cake.webp", "당근 케이크"], ["eggpizza", "art/g/dish_eggplant_pizza.webp", "가지 피자"],
  ...[0, 1, 2, 3].map(i => ["t" + (i + 1), ED.treatEmoji ? TREATS[i].toDataURL() : `art/treat${i + 1}.webp`, "간식 " + (i + 1)]),
  ["pizza", "art/g/boss_pizza.webp", "대왕 피자"], ["pot", "art/g/boss_pot.webp", "편식 대마왕"],
  ["g_bath", "art/g/good_bath.webp", "반짝 오리"], ["b_bath", "art/g/boss_bath.webp", "거품 대왕"],
  ["g_bed", "art/g/good_bed.webp", "꿈나라 별"], ["b_bed", "art/g/boss_bed.webp", "악몽 구름"],
  ["g_teeth", "art/g/good_teeth.webp", "반짝 이"], ["b_teeth", "art/g/boss_teeth.webp", "충치 대장"],
  ["g_toys", "art/g/good_toys.webp", "장난감 상자"], ["b_toys", "art/g/boss_toys.webp", "산더미 괴물"],
  ["g_neon", "art/g/good_neon.webp", "네온 별"], ["b_neon", "art/g/boss_neon.webp", "심심 대마왕"],
];
const STK_EN = { cheeseball: "Broccoli Cheese Ball", carrotcake: "Carrot Cake", eggpizza: "Eggplant Pizza", t1: "Treat 1", t2: "Treat 2", t3: "Treat 3", t4: "Treat 4",
  pizza: "Giant Pizza", pot: "Veggie Pot", g_bath: "Shiny Duck", b_bath: "Bubble King", g_bed: "Dream Star", b_bed: "Nightmare Cloud", g_teeth: "Sparkly Tooth", b_teeth: "Captain Cavity",
  g_toys: "Toy Box", b_toys: "Toy Monster", g_neon: "Neon Star", b_neon: "Lord Boredom" };
if (EN) for (const x of STICKERS) if (STK_EN[x[0]]) x[2] = STK_EN[x[0]];
if (!ED.treatEmoji) { const TN = EN ? ["Bone Biscuit", "Paw Cookie", "Meaty Bone", "Heart Cookie"] : ["뼈다귀 과자", "발바닥 쿠키", "고기 뼈", "하트 쿠키"]; for (const x of STICKERS) { const m = /^t([1-4])$/.exec(x[0]); if (m) x[2] = TN[m[1] - 1]; } }
function bookGet() { try { return JSON.parse(lsGet("tp_book_" + ED.id) || "[]"); } catch (e) { return []; } }
function awardStickers(n) {
  const own = bookGet(), got = [];
  for (let i = 0; i < n; i++) { const left = STICKERS.filter(x => !own.includes(x[0])); if (!left.length) break; const pickd = pick(left); own.push(pickd[0]); got.push(pickd); }
  lsSet("tp_book_" + ED.id, JSON.stringify(own)); lsSet("tp_stars", String((+lsGet("tp_stars") || 0) + n));
  return { got, own: own.length };
}
function renderBook() {
  const own = bookGet();
  $("bookGrid").innerHTML = STICKERS.map(([id, src, name]) => `<div class="stk${own.includes(id) ? " own" : ""}"><img src="${src}" alt=""><span>${own.includes(id) ? name : "?"}</span></div>`).join("");
  $("bookCount").textContent = `${own.length} / ${STICKERS.length}`;
  $("bookBtnN").textContent = `${own.length}/${STICKERS.length}`;
}
function showResult() {
  S.resultShown = true;
  const S0 = S, later = (f, ms) => setTimeout(() => { if (S === S0) f(); }, ms);   // 12-24: 별·스티커·새 판 축하는 이 결과 화면에서만(바로 다음 판을 시작하면 새 판에서 팡파르·색종이가 터졌다)
  const ratio = S.total ? S.correct / S.total : 0, stars = ratio >= 0.8 ? 3 : ratio >= 0.5 ? 2 : 1;
  const aw = awardStickers(stars), box = $("newStk");
  // 코인: 정답 2 + 별 5 + 처음 깬 판 20. 별 2개 이상이면 다음 스테이지 열림
  const li = S.lvl, LV = LEVELS[li], last = LEVELS.length - 1;
  const firstClear = stars >= 2 && unlockedL() === li && li < last;
  const bl = bestL(), wasBest = bl[li] || 0; if (stars > wasBest) { bl[li] = stars; lsSet(KEY("lbest"), JSON.stringify(bl)); }
  const mult = (S.super ? 2 : 1) * (S.daily ? 2 : 1);
  const earn = (S.correct * 2 + stars * 5 + (firstClear ? 20 : 0)) * mult;
  if (S.daily) lsSet(KEY("daily"), todayKey());
  lsSet(KEY("coin"), String(coins() + earn));
  if (firstClear) lsSet(KEY("lvl"), String(li + 1));
  const nxt = STAGES[LEVELS[Math.min(last, li + 1)].w], canNext = li < last && unlockedL() > li, allDone = li === last && stars >= 2;
  $("next").classList.toggle("hide", !canNext && !allDone);
  if (canNext) { $("next").textContent = t("next", { icon: nxt.icon, name: `${lvLabel(li + 1)} ${nxt.name}` }); $("next").dataset.to = String(li + 1); }
  else if (allDone) { $("next").innerHTML = t("allDone"); $("next").dataset.to = "4"; }
  $("rtitle").textContent = LV.boss ? STG().win : t("clear", { lv: lvLabel(li) });
  // 11-29: 결과 화면 축하 — 주인공 넷이 위에서 통통 뛴다(별 수만큼 높이)
  // 12-25: 고른 아이는 크게 환호하는 그림(못 받으면 보통 그림)
  const big = ED.id === "hub" && S.kid;
  //        정답이 절반에 못 미치면(도착 소리와 같은 기준) 만세 대신 서 있는 그림
  const calm = !!S.total && S.correct / S.total < 0.5;
  $("rdogs").innerHTML = ED.cast.map((c, i) => c.id === big ? `<img class="big" src="${calm ? c.sticker : `art/g/${c.id}_cheer.webp`}" alt="" style="--hop:${calm ? 0 : 8 + stars * 6}px" onerror="this.onerror=()=>this.remove();this.src='${c.sticker}'">` : `<img src="${c.sticker}" alt="" style="animation-delay:${i * 0.12}s;--hop:${8 + stars * 6}px" onerror="this.remove()">`).join("");
  const why = [S.daily ? t("whyDaily", { coin: ED.coin.name }) : "", S.super ? t("whySuper", { coin: ED.coin.name }) : ""].filter(Boolean).join(" · ");
  const superNew = stars >= 3 && wasBest < 3 && LV.boss;
  $("coinGain").innerHTML = `${ED.coin.icon} +${earn}${why ? ` <small>${why}</small>` : ""}` + (allDone && wasBest < 2 ? `<div class="unlock">${t("allClear")}</div>` : "") + (superNew && !firstClear ? `<div class="unlock">${t("superNext")}</div>` : "") + (firstClear ? `<div class="unlock">${t("newStage", { icon: nxt.icon, name: `${lvLabel(li + 1)} ${nxt.name}` })}</div>` : stars < 2 && li < last && unlockedL() === li ? `<div class="unlock dim">${t("need2")}</div>` : stars < 3 && !superNew && LV.boss ? `<div class="unlock dim">${t("nextGoal", { g: t("goal3") })}</div>` : "");
  if (firstClear) later(() => { SFX.fanfare(); confetti(80); vo("stage"); }, 2600);
  else if (aw.got.length) later(() => vo("sticker"), 1900);
  box.innerHTML = aw.got.length ? `<div class="nlab">${t("newStk")}</div>` + aw.got.map(([, src, name], i) => `<div class="nst" style="animation-delay:${1.9 + i * 0.35}s"><img src="${src}" alt="" onerror="this.className='noimg';this.insertAdjacentHTML('afterend','<div class=emo>⭐</div>')"><span>${name}</span></div>`).join("")
    : `<div class="nlab">${t("starsPlus", { n: stars })}</div>`;
  box.innerHTML += `<div class="bookprog">📒 ${aw.own} / ${STICKERS.length}</div>`;
  aw.got.forEach((_, i) => later(() => { SFX.ding(7 + i * 2); confetti(20); }, 1900 + i * 350));
  renderBook();
  $("result").classList.remove("hide"); tapLock = performance.now() + 450;
  $("rinfo").textContent = t("rinfo", { c: S.correct, n: S.total });
  const els = [...document.querySelectorAll(".star")];
  els.forEach(e => e.className = "star");
  els.forEach((e, i) => later(() => { e.classList.add("slam"); if (i < stars) { e.classList.add("on"); SFX.slam(i); shake(0.4); confetti(30); } else SFX.soft(); }, 400 + i * 450));
  if (stars === 3) later(() => kp("applause", 0.5), 400 + 2 * 450 + 250);   // 별 3개가 다 찍히면 박수
  const sc = $("score"); let shown = 0; const target = S.score, t0 = performance.now();
  (function up() { const k = Math.min(1, (performance.now() - t0) / 1400); shown = Math.round(target * (1 - Math.pow(1 - k, 3))); sc.textContent = t("pts", { n: shown }); if (k < 1) requestAnimationFrame(up); else if (S === S0) SFX.ding(5); })();
  window.__TP_RESULT = { stars, score: S.score, correct: S.correct, total: S.total, count: S.count };
}

// ---------- 그리기 ----------
// ---------- 고정 배경 층 캐시(11-29 최적화) ----------
// 매 프레임 화면 전체를 칠하던 하늘·배경 그림·전등 빛·바닥 그라데이션, 식탁 위 조명 웅덩이·먼 안개를
// 판(스테이지)·화면 크기마다 한 번만 그려 두고 한 장씩 붙인다. 전체 칠하기 6번 → 2번(발열·버벅임 원인).
const LAYER = { key: "", base: null, over: null }, BGW = {};   // BGW: 가로 화면 전용 넓은 벽 그림(bgw_)을 부른 적 있는 세계(못 받아도 다시 부르지 않음)
function layerCanvas(fn) {
  const c = document.createElement("canvas"); c.width = cv.width; c.height = cv.height;
  const x = c.getContext("2d"); x.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0); fn(x); return c;
}
function layers() {
  const st = STG(), bgi = ART[st.id === "table" ? "bg_room" : `bg_${st.id}`];
  // 가로 화면: 지평선 위 띠가 낮고 넓어 보통 그림은 걸레받이만 보인다 → 옆으로 긴 벽 그림을 덮는다(없으면 보통 그림 그대로)
  const wn = W > 760 && ZOOM >= 1 && st.id !== "volley" ? (st.id === "table" ? "bgw_room" : `bgw_${st.id}`) : "", wide = ART[wn];
  if (wn && !BGW[wn]) { BGW[wn] = 1; loadArt(wn); }
  // 12-25: 길 바깥 = 그 방의 바닥 그림(floor_). 벽 그림처럼 한 번만 부르고, 못 받으면 예전 단색 바닥 그대로. 배구는 자기 코트 그대로
  const fn = st.id === "volley" ? "" : st.id === "table" ? "floor_room" : `floor_${st.id}`, flo = ART[fn];
  if (fn && !BGW[fn]) { BGW[fn] = 1; loadArt(fn); }
  const key = st.id + "|" + W + "x" + H + "|" + cv.width + "x" + cv.height + "|" + (bgi ? 1 : 0) + (wide ? 1 : 0) + (flo ? 1 : 0);
  if (LAYER.key === key) return LAYER;
  const L = st.light.join(","), F = st.fog.join(","), TW = 1.6;
  LAYER.base = layerCanvas(x => {
    if (bgi) { const h = W / bgi.width * bgi.height, y = HOR + 14 - h; if (y > 0) { x.fillStyle = st.sky[0]; x.fillRect(0, 0, W, y + 1); } x.drawImage(bgi, 0, y, W, h); }
    else { const g = x.createLinearGradient(0, 0, 0, HOR); g.addColorStop(0, st.sky[0]); g.addColorStop(1, st.sky[1]); x.fillStyle = g; x.fillRect(0, 0, W, HOR + 2); }
    if (wide) { const top = ZC - ZC / ZOOM, a = wide.width / wide.height, w = Math.max(W / ZOOM, (HOR + 14 - top) * a) * 1.03, h = w / a; x.drawImage(wide, (W - w) / 2, HOR + 14 - h, w, h); }   // 확대된 화면에 보이는 만큼을 덮음(1.03 = 화면 흔들림 여유)
    const lg = x.createRadialGradient(W / 2, 40, 10, W / 2, 40, 460); lg.addColorStop(0, `rgba(${L},.38)`); lg.addColorStop(1, `rgba(${L},0)`); x.fillStyle = lg; x.fillRect(0, 0, W, H);
    if (st.ground) { const gg = x.createLinearGradient(0, HOR, 0, H); gg.addColorStop(0, `rgba(${F},1)`); gg.addColorStop(0.35, st.ground); gg.addColorStop(1, st.ground); x.fillStyle = gg; x.fillRect(0, HOR, W, H - HOR); }
    if (flo) {
      const y0 = HOR, k = Math.max(W / ZOOM * 1.03 / flo.width, (ZC + (H - ZC) / ZOOM + 14 - y0) / flo.height); x.drawImage(flo, W / 2 - flo.width * k / 2, y0, flo.width * k, flo.height * k);   // 보이는 만큼을 덮음(가운데 정렬)
      // 길이 바닥보다 한 단 높게: 길 옆 두께(진한 띠) + 바깥으로 옅어지는 그림자
      const side = (sx, w, c) => { const a = proj(sx * TW, 2600), b = proj(sx * (TW + w), 2600), d = proj(sx * (TW + w), -160), e = proj(sx * TW, -160); x.fillStyle = c; x.beginPath(); x.moveTo(a.x, a.y); x.lineTo(b.x, b.y); x.lineTo(d.x, d.y); x.lineTo(e.x, e.y); x.fill(); };
      for (const sx of [-1, 1]) { for (let i = 16; i > 0; i--) side(sx, 0.07 + i * 0.024, "rgba(20,24,56,.034)"); side(sx, 0.07, st.side); side(sx, 0.07, "rgba(20,24,56,.22)"); }
    }
  });
  LAYER.over = layerCanvas(x => {
    const tl = proj(-TW, 2600), tr = proj(TW, 2600), br = proj(TW, -160), bl = proj(-TW, -160);
    x.save(); x.beginPath(); x.moveTo(tl.x, tl.y); x.lineTo(tr.x, tr.y); x.lineTo(br.x, br.y); x.lineTo(bl.x, bl.y); x.closePath(); x.clip();
    const pool = x.createRadialGradient(W / 2, H * 0.62, 40, W / 2, H * 0.62, H * 0.62);
    pool.addColorStop(0, "rgba(255,236,190,.22)"); pool.addColorStop(0.6, "rgba(255,236,190,0)"); pool.addColorStop(1, "rgba(40,10,0,.28)");
    x.fillStyle = pool; x.fillRect(0, HOR, W, H - HOR); x.restore();
    const fg = x.createLinearGradient(0, HOR, 0, HOR + 120); fg.addColorStop(0, `rgba(${F},1)`); fg.addColorStop(1, `rgba(${F},0)`); if (flo) x.globalAlpha = 0.5; x.fillStyle = fg; x.fillRect(0, HOR - 2, W, 122); x.globalAlpha = 1;
    if (flo) { const sh = x.createLinearGradient(0, HOR, 0, HOR + 36); sh.addColorStop(0, "rgba(20,30,60,.34)"); sh.addColorStop(1, "rgba(20,30,60,0)"); x.fillStyle = sh; x.fillRect(0, HOR, W, 36); }   // 걸레받이 아래 그림자
  });
  LAYER.key = key; LAYER.floor = !!flo; return LAYER;
}
function drawBG() {
  const st = STG(), L = st.light.join(",");
  ctx.drawImage(layers().base, 0, 0, W, H);
  // 떠다니는 빛망울
  for (let i = 0; i < 16; i++) { const x = (i * 97 + S.t * 14) % W, y = 30 + (i * 53) % (HOR - 40); ctx.fillStyle = `rgba(${L},${0.06 + 0.05 * Math.sin(S.t * 2 + i)})`; ctx.beginPath(); ctx.arc(x, y, 6 + (i % 4) * 4, 0, 7); ctx.fill(); }
}
// 체크 식탁보 3색(빨강·분홍·크림) = 그록 cloth_tile 색
const CLOTH = ["#f2ecdf", "#e4908c", "#d02a2a"];
let clothPat = null;
function drawTable() {
  const st = STG(), CL = st.floor, F = st.fog.join(","), TW = 1.6, near = -160, far = 2600, step = 90, off = S.d % (step * 2);
  // 식탁 옆면(두께)과 아래 그림자
  const a = proj(-TW, far), b = proj(TW, far), c = proj(TW * 1.08, near), d = proj(-TW * 1.08, near);
  if (!layers().floor) { ctx.fillStyle = st.side; ctx.beginPath(); ctx.moveTo(a.x - 8, a.y); ctx.lineTo(b.x + 8, b.y); ctx.lineTo(c.x + 40, H); ctx.lineTo(d.x - 40, H); ctx.fill(); }   // 바닥 그림이 있으면 길 옆 두께·그림자는 바탕 캐시에 들어 있다
  const tl = proj(-TW, far), tr = proj(TW, far), br = proj(TW, near), bl = proj(-TW, near);
  ctx.save(); ctx.beginPath(); ctx.moveTo(tl.x, tl.y); ctx.lineTo(tr.x, tr.y); ctx.lineTo(br.x, br.y); ctx.lineTo(bl.x, bl.y); ctx.closePath(); ctx.clip();
  // 체크 칸: 색마다 한 경로로 모아 3번만 칠한다(칸마다 칠하던 240번 → 3번, 11-29 최적화). 칸 경계가 뜨지 않게 같은 순서로 그린다
  const paths = [new Path2D(), new Path2D(), new Path2D()];
  for (let z = far; z > near - step; z -= step) {
    const z0 = z - off, z1 = z0 + step; if (z1 < near) continue;
    const row = Math.round((z0 + S.d) / step);
    for (let i = 0; i < 8; i++) {
      const x0 = -TW + i * TW / 4, x1 = x0 + TW / 4;
      const p0 = proj(x0, z0), p1 = proj(x1, z0), p2 = proj(x1, z1), p3 = proj(x0, z1), P = paths[(row & 1) + (i & 1)];
      P.moveTo(p0.x, p0.y); P.lineTo(p1.x, p1.y); P.lineTo(p2.x, p2.y); P.lineTo(p3.x, p3.y); P.closePath();
    }
  }
  for (let k = 0; k < 3; k++) { ctx.fillStyle = CL[k]; ctx.fill(paths[k]); }
  // 천 결(그록 타일을 아주 옅게) + 조명 웅덩이 + 가장자리 어둡게
  if (ART.cloth_tile && !clothPat) clothPat = ctx.createPattern(ART.cloth_tile, "repeat");
  if (clothPat && st.id === "table") { ctx.globalAlpha = 0.1; ctx.globalCompositeOperation = "multiply"; ctx.fillStyle = clothPat; ctx.fillRect(0, HOR, W, H - HOR); ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1; }
  ctx.restore();
  // 식탁보 앞 단(주름 띠)
  ctx.strokeStyle = st.edge; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(tl.x, tl.y); ctx.lineTo(bl.x, bl.y); ctx.moveTo(tr.x, tr.y); ctx.lineTo(br.x, br.y); ctx.stroke();
  // 조명 웅덩이 + 먼 쪽 안개(캐시 한 장)
  ctx.drawImage(layers().over, 0, 0, W, H);
  // 가장자리 소품: 그록 그림 (접시·촛대·주스·소금통)
  const PS = 520, poff = S.d % PS, PROPS = st.props.map(p => p[0]), PH = Object.fromEntries(st.props), NP = PROPS.length;
  for (let z = 2400 - poff; z > -220; z -= PS) {
    const k = Math.round((z + S.d) / PS);
    for (const sx of W > 760 ? [-1, 1, -2.1, 2.1] : [-1, 1]) {   // 가로 화면: 바깥 줄 소품을 더 놓아 옆이 비지 않게
      const p = proj(sx * 1.36, z); if (p.y > H + 80 || p.x < -150 || p.x > W + 150) continue; const s = p.s;
      const name = PROPS[(k + (sx > 0 ? (NP > 2 ? 2 : 1) : 0) + (Math.abs(sx) > 1.5 ? 1 : 0)) % NP], im = ART[name];
      ctx.fillStyle = "rgba(60,0,0,.22)"; ctx.beginPath(); ctx.ellipse(p.x, p.y, 46 * s, 14 * s, 0, 0, 7); ctx.fill();
      if (im) drawFit(im, p.x, p.y + 4 * s, PH[name] * 1.25 * s);
      if (name === "prop_candle" || name === "prop_bed_lamp") { const fl = 1 + Math.sin(S.t * 18 + k) * 0.15; ctx.fillStyle = "rgba(255,200,90,.22)"; ctx.beginPath(); ctx.arc(p.x, p.y - 128 * s, 54 * s * fl, 0, 7); ctx.fill(); }
    }
  }
}
function drawPicOp(o, cx, cy, sc) {
  const n = o.v, sz = 62 * sc, gap = 6 * sc, w = n * sz + (n - 1) * gap, signW = 54 * sc;
  const x0 = cx - (w + signW) / 2;
  ctx.font = `${Math.round(90 * sc)}px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.lineWidth = Math.max(2, 10 * sc); ctx.strokeStyle = "#1e1b4b"; ctx.strokeText(o.op, x0 + signW / 2, cy);
  ctx.fillStyle = o.op === "+" ? "#fde047" : "#fb7185"; ctx.fillText(o.op, x0 + signW / 2, cy);
  for (let i = 0; i < n; i++) {
    const im = TREATS[i % TREATS.length], x = x0 + signW + i * (sz + gap), bob = Math.sin(S.t * 6 + i) * 3 * sc;
    ctx.globalAlpha *= o.op === "−" ? 0.6 : 1;
    if (im && im.complete && im.naturalWidth) ctx.drawImage(im, x, cy - sz / 2 + bob, sz, sz);
    else { ctx.fillStyle = "#fbbf24"; ctx.beginPath(); ctx.arc(x + sz / 2, cy + bob, sz * 0.4, 0, 7); ctx.fill(); }
    if (o.op === "−") { ctx.globalAlpha /= 0.6; ctx.strokeStyle = "#e11d48"; ctx.lineWidth = Math.max(2, 7 * sc); ctx.beginPath(); ctx.moveTo(x + 6 * sc, cy + sz / 2 - 6 * sc + bob); ctx.lineTo(x + sz - 6 * sc, cy - sz / 2 + 6 * sc + bob); ctx.stroke(); }
  }
}
function drawGate(e, z) {
  if (z < -60 || z > SPAWN + 200) return;
  const fade = clamp((SPAWN + 100 - z) / 400, 0, 1);
  const pulse = z < 900 && z > 120 ? 1 + Math.sin(S.t * 10) * 0.04 : 1;
  const NG = e.opts.length, XS = NG === 3 ? [[-0.96, -0.34], [-0.31, 0.31], [0.34, 0.96]] : [[-0.96, -0.04], [0.04, 0.96]];
  for (let side = 0; side < NG; side++) {
    if (e.done && e.chosen === side) continue;
    const [x0, x1] = XS[side];
    const a = proj(x0, z), b = proj(x1, z), hpx = 190 * a.s * pulse;
    let alpha = fade * (e.done ? Math.max(0, e.flashT || 0) : 1);
    if (alpha <= 0) continue;
    ctx.globalAlpha = alpha;
    if (ART.gate_frame) { // 그록 전구 문틀: 문 폭에 맞춰 늘림, 생각 구간엔 반짝
      const fw = (b.x - a.x) * 1.04, fh = hpx * 1.12, fx = (a.x + b.x) / 2 - fw / 2, fy = a.y - fh;
      ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.beginPath(); ctx.ellipse((a.x + b.x) / 2, a.y, fw * 0.5, 10 * a.s, 0, 0, 7); ctx.fill();
      ctx.drawImage(ART.gate_frame, fx, fy, fw, fh);
      if (pulse > 1) { ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = alpha * (0.18 + Math.sin(S.t * 10) * 0.12); ctx.drawImage(ART.gate_frame, fx, fy, fw, fh); ctx.restore(); }
      if (!e.done && S.pickE === e && side === gateSide(e)) {   // 12-23: 지금 고른 쪽 문 = 바닥 노란 빛 + 문틀 밝게(바뀐 순간 더 밝게). 밝히는 쪽은 늘 실제 판정(gateSide)과 같다
        const pk = pickPop(e, side);
        ctx.save(); ctx.globalAlpha = alpha * (0.45 + 0.4 * pk); ctx.fillStyle = "#fde047"; ctx.beginPath(); ctx.ellipse((a.x + b.x) / 2, a.y + 4 * a.s, fw * 0.56, 20 * a.s, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = "#fde047"; ctx.lineJoin = "round"; ctx.globalAlpha = alpha * (0.3 + 0.3 * pk); ctx.lineWidth = Math.max(3, 20 * a.s); ctx.beginPath(); ctx.roundRect(fx, fy, fw, fh, fw * 0.16); ctx.stroke();
        ctx.globalAlpha = alpha * (0.85 + 0.15 * pk); ctx.lineWidth = Math.max(1.5, 7 * a.s); ctx.strokeStyle = "#fff7ad"; ctx.stroke();
        ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = alpha * (0.15 + 0.5 * pk); ctx.drawImage(ART.gate_frame, fx, fy, fw, fh); ctx.restore();
      }
    } else {
      const g = ctx.createLinearGradient(0, a.y - hpx, 0, a.y);
      g.addColorStop(0, "rgba(96,165,250,.75)"); g.addColorStop(1, "rgba(129,140,248,.55)");
      ctx.fillStyle = g; ctx.fillRect(a.x, a.y - hpx, b.x - a.x, hpx);
      ctx.strokeStyle = "#facc15"; ctx.lineWidth = Math.max(2, 10 * a.s); ctx.strokeRect(a.x, a.y - hpx, b.x - a.x, hpx);
    }
    const o = e.opts[side];
    if (S.age === 5 && !S.demo && (o.op === "+" || o.op === "−")) drawPicOp(o, (a.x + b.x) / 2, a.y - hpx / 2, a.s);
    else if (o.steps) { // 두 단계: 위아래 두 줄
      const cx = (a.x + b.x) / 2, cy = a.y - hpx / 2, w = (b.x - a.x) * 0.8;
      o.steps.forEach((t, i) => { const g = t.op === "×" ? ["#fff8d6", "#ffd23f", "#ff9f1c"] : t.op === "÷" || t.op === "−" ? ["#ffffff", "#ffd1dc", "#ff6b8b"] : ["#ffffff", "#c8f7ff", "#5ad1ff"];
        gtext((i ? "② " : "① ") + t.op + t.v, cx, cy + (i ? 40 : -36) * a.s, 96 * a.s, { c1: g[0], c2: g[1], c3: g[2], max: (b.x - a.x) * 0.9 }); });
    }
    else {
      const good = o.op === "×" ? ["#fff8d6", "#ffd23f", "#ff9f1c"] : o.op === "÷" || o.op === "−" ? ["#ffffff", "#ffd1dc", "#ff6b8b"] : ["#ffffff", "#c8f7ff", "#5ad1ff"];
      gtext(`${o.op}${o.v}`, (a.x + b.x) / 2, a.y - hpx / 2, 140 * a.s, { c1: good[0], c2: good[1], c3: good[2], max: (b.x - a.x) * 0.86 });   // 11-29: 문 글자 1.4배
    }
    if (o.cage) drawCage((a.x + b.x) / 2, a.y - hpx * 1.12 - 4 * a.s, a.s);
    ctx.globalAlpha = 1;
  }
  if (e.moving && !e.done) { const pm = proj(0, z); ctx.globalAlpha = fade; gtext("⇄", pm.x, pm.y - 95 * pm.s, 70 * pm.s * (1 + Math.max(0, e.swapFx || 0)), { c1: "#fff", c2: "#fde047", c3: "#f59e0b" }); ctx.globalAlpha = 1; }
  if (!e.done && (e.target != null || e.shieldGate)) {
    const p = proj(0, z), label = e.target != null ? t("make", { t: e.target }) : t("more", { n: S.boss.shield });
    ctx.globalAlpha = fade; gtext(label, p.x, p.y - 232 * p.s, 64 * p.s, { c1: "#fffbe0", c2: "#ffd23f", c3: "#ff8a00", stroke: "#5a1a00" }); ctx.globalAlpha = 1;
  }
}
function drawSwarm(e, z) {
  if (z < -400 || z > SPAWN + 200 || e.done) return;
  const fade = clamp((SPAWN + 100 - z) / 400, 0, 1); ctx.globalAlpha = fade;
  const vs = e.veg.filter(v => v.alive).sort((a, b) => b.z - a.z);
  for (const v of vs) {
    const p = proj(v.x, Math.max(z + v.z, -100)), s = p.s * 1.25, hop = Math.abs(Math.sin(S.t * 8 + v.ph)) * 10 * s;
    drawFit(foeImg(v.k), p.x, p.y + 4 * s - hop, Math.max(100 * s, 38));   // 11-29: 멀어도 적 정체가 보이게 최소 크기
  }
  const p = proj(0, Math.max(z, -100));
  gtext(String(e.left), p.x, p.y - Math.max(190 * p.s, 70), Math.max(84 * p.s, 40), { c1: "#f0fff0", c2: "#86efac", c3: "#16a34a", stroke: "#0b3d1e" });
  ctx.globalAlpha = 1;
}
// 작은 그림 캐시(11-29 최적화): 무리 강아지 최대 120마리를 큰 원본(최대 400px)에서 매번 줄여 그리던 것을
// 미리 줄인 128px 캔버스로. 그림자도 한 번에 칠한다(120번 → 1번).
const SMALL = new WeakMap();
function small(im) {
  if (!(im instanceof HTMLImageElement) || !im.complete || !im.naturalWidth) return im;
  let c = SMALL.get(im); if (c) return c;
  const k = Math.min(1, 128 / Math.max(im.width, im.height)); if (k >= 1) { SMALL.set(im, im); return im; }
  c = document.createElement("canvas"); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
  const x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(im, 0, 0, c.width, c.height); SMALL.set(im, c); return c;
}
function drawDogs() {
  const accId = accOn(), accImg0 = accId ? ART["acc_" + accId] : null, accImg = accImg0 && small(accImg0);
  const list = S.dogs.map(d => ({ d, z: d.oz + S.crowdZ })).sort((a, b) => b.z - a.z);
  // 그림자 먼저 한꺼번에
  ctx.fillStyle = "rgba(0,0,0,.18)"; ctx.beginPath();
  for (const { d, z } of list) { if (d.i === 0) continue; const p = proj(S.cx + d.ox, z), s = p.s * 0.9 * d.sc; ctx.moveTo(p.x + 16 * s, p.y); ctx.ellipse(p.x, p.y, 16 * s, 6 * s, 0, 0, 7); }
  ctx.fill();
  // 12-25: 좌우로 움직이면 발끝을 축으로 몸이 기울고(무리는 조금씩 늦게), 발이 닿을 때 눌리고 뜰 때 늘어난다. 큰 무리는 눌림을 앞줄 8명까지만
  const ldt = clamp(S.t - (S.leanT ?? S.t), 0, 0.1); S.leanT = S.t;
  if (ldt > 0 && !RM) { const g = clamp((S.cx - (S.leanX ?? S.cx)) / ldt * 0.075, -0.157, 0.157), l = S.lean || 0; S.lean = l + (g - l) * (1 - Math.exp(-ldt / (Math.abs(g) > Math.abs(l) ? 0.05 : 0.15))); }   // 빨리 기울고 천천히 선다
  S.leanX = S.cx; let sq = list.length > 14 ? 8 : 99;
  const drawOne = (d, x, y, s, lead) => {
    const bob = Math.abs(Math.sin(d.ph)) * 5 * s, img0 = DOG[d.b][Math.sin(d.ph) > 0 ? 1 : 0], img = lead ? img0 : small(img0), yy = y + 4 * s - bob - d.y * 6 * s;
    if (lead) { ctx.fillStyle = "rgba(0,0,0,.18)"; ctx.beginPath(); ctx.ellipse(x, y, 16 * s, 6 * s, 0, 0, 7); ctx.fill(); }
    if (!lead) d.ln = (d.ln || 0) + ((S.lean || 0) * 0.6 - (d.ln || 0)) * (1 - Math.exp(-ldt / (0.05 * (1 + d.i % 4))));
    const ln = lead ? S.lean || 0 : d.ln, squ = !RM && (lead || sq-- > 0), tf = !RM && (squ || Math.abs(ln) > 0.004);
    if (tf) { const k = Math.abs(Math.sin(d.ph)), fy = y + 4 * s; ctx.save(); ctx.translate(x, fy); ctx.rotate(ln); if (squ) ctx.scale(1.06 - 0.1 * k, 0.92 + 0.13 * k); ctx.translate(-x, -fy); }
    if (img0 instanceof HTMLImageElement) drawFit(img, x, yy, 76 * s * (ED.cast[d.b].scale || 1));
    else ctx.drawImage(img, x - 32 * s, y - 60 * s - bob - d.y * 6 * s, 64 * s, 64 * s);
    if (accImg) { const box = 76 * s * (ED.cast[d.b].scale || 1), low = accId === "cape" || accId === "wings"; drawFit(accImg, x, yy - box * (low ? 0.18 : 0.64), box * (low ? 0.6 : 0.42)); }
    if (tf) ctx.restore();
  };
  let leader = null;
  for (const { d, z } of list) {
    if (d.i === 0) { leader = d; continue; }
    const p = proj(S.cx + d.ox, z); drawOne(d, p.x, p.y, p.s * 0.9 * d.sc);
  }
  let headY = null, head0 = null;
  if (leader) {   // 리더: 무리 맨 앞(위쪽) 가운데, 크게(꾸미기가 보이게)
    const front = list.length ? list[0].z : S.crowdZ, p = proj(S.cx, front + 50), s = p.s * 0.9 * leader.sc * 1.9;
    // 12-23 도착: 1.2초 동안은 맨 앞 자리에 고른 아이의 환호 그림이 선다(drawFinishCheer, 도착 문 앞에 그림)
    const cheer = S.finT != null && S.finT < 1.3 && !!S.kid && !!ART[`${S.kid}_cheer`]; S.leadP = p;
    if (!cheer || S.finT > 1.1) drawOne(leader, p.x, p.y, s, true);
    headY = p.y + 4 * s - leader.y * 6 * s - 76 * s * (ED.cast[leader.b].scale || 1);
    // 자리 잡았을 때(폴짝·새 친구 합류로 앞으로 밀리기 전)의 머리 높이. 풍선을 머리 위에 둘지 발 아래에 둘지는 이것으로 정한다(뛰는 동안 자리가 뒤집히지 않게)
    let fz = 0; for (let i = 0; i < S.dogs.length; i++) fz = Math.max(fz, slot(i).z);
    const p0 = proj(S.cx, fz + 50), s0 = p0.s * 0.9 * 1.9; head0 = p0.y + 4 * s0 - 76 * s0 * (ED.cast[leader.b].scale || 1);
  }
  // 수 표시 (첫 화면 시연·필살기·도착 뒤엔 숨김: 제목 화면 '14', 필살기 주인공과 겹침, 도착 문·환호와 겹침)
  if (S.demo || (S.boss && S.boss.ultT >= 0) || S.finT != null || (S.vb && !S.vb.bub)) return;   // 배구: 문을 고르는 동안에만(초록 고리를 가리지 않게)
  const p = proj(S.cx, S.crowdZ + 40);
  const n = Math.round(S.shown), big = 1 + Math.min(0.5, Math.abs(S.count - S.shown) * 0.05), gold = S.goldT > 0;
  // 12-23: 풍선이 주인공을 가리지 않게(전에는 무리 가운데 위 150 고정이라 작은 무리에서 주인공 머리·몸을 가렸다).
  //  작은 무리(주인공이 가까이 있음) = 머리 바로 위. 큰 무리(주인공이 멀리 앞에 있음) = 머리 위는 다가오는 문 글자·안내 띠와 겹치므로 주인공 발 아래(예전 자리보다 위로는 안 감).
  //  12-23 2차: 출발 폴짝·새 친구 합류 때 풍선이 머리 위 ↔ 발 아래로 뒤집히며 주인공 머리를 덮고 지나갔다.
  //  → 어느 쪽에 둘지는 자리 잡았을 때의 머리(head0)로 정하고, 주인공에게서 멀어지는 쪽은 바로 따라가고(뛰는 머리에 닿지 않게) 돌아올 때만 부드럽게.
  //    머리 위 ↔ 발 아래를 바꿀 때는 주인공 위를 지나가지 않게 한 번에 옮기고 0.15초에 다시 나타난다.
  const oldY = p.y - 150 * p.s, minY = ZC + (VHOR + 70 + 44 * UIS + 16 - ZC) / ZOOM + 34, upY = headY != null ? headY - 54 : oldY;
  // 12-25: 가로 화면에서 다가온 문이 풍선 뒤로 오면 비켜선다. 왼쪽·오른쪽 문 = 그쪽 바깥으로, 세 갈래의 가운데 문 = 아이 발 아래(문 숫자보다 아래)로. 한 번 비켜선 문은 지날 때까지 유지(왔다 갔다 떨지 않게)
  const ng = W > 760 && !S.vb ? nextGate() : null;
  if (ng && S.midE !== ng.e && S.bubY != null && proj(0, ng.z).y > S.bubY + 46 - 80 * big - 30) S.midE = ng.e;
  const gN = ng && S.midE === ng.e ? ng.e.opts.length : 0, gs = gN ? (S.pickE === ng.e ? S.pickSide : gateSide(ng.e)) : 0, push = !gN ? 0 : gN === 3 ? gs - 1 : gs ? 1 : -1, mid = gN === 3 && gs === 1, mp = mid ? proj(0, ng.z) : null;
  const near = !mid && !S.vb && head0 != null && head0 - 54 >= oldY - 0.2 * (CROWD_Y - HOR) && head0 - 54 >= minY - 24;
  // 머리 위일 때: 안내 띠 자리(minY)보다 24 안쪽까지는 띠 아래에 멈추고, 새 친구가 와서 주인공이 잠깐 더 앞으로 나가면 머리를 그대로 따라간다(머리를 덮는 것보다 띠에 잠깐 걸치는 쪽이 낫다)
  const tgtY = near ? Math.min(oldY, upY >= minY - 24 ? Math.max(minY, upY) : upY) : headY != null ? Math.max(oldY, S.leadP.y + 44, mid ? Math.min(mp.y - 40 * mp.s + 40, ZC + (H - ZC) / ZOOM - 50) : 0) : oldY;
  const bdt = clamp(S.t - (S.bubT ?? S.t), 0, 0.1); S.bubT = S.t;
  if (S.bubY == null || near !== S.bubNear) { S.bubA = S.bubY == null ? 1 : 0; S.bubY = tgtY; S.bubNear = near; if (gN === 3) S.bubK = push; }
  else if (near ? tgtY < S.bubY : tgtY > S.bubY) S.bubY = tgtY;
  else S.bubY += (tgtY - S.bubY) * (1 - Math.exp(-bdt * 14));
  S.bubA = Math.min(1, S.bubA + bdt / 0.15);
  ctx.font = `52px ${FONT}`; const face = ED.id === "hub" && ART["kid_" + (S.kid || ED.cast[0].id)], bw = Math.max(face ? 130 : 124, ctx.measureText(n).width + (face ? 80 : 70));
  if (push) S.bubE = Math.min(proj(0.98, ng.z).x - W / 2 + bw / 2 * big + 12, W / 2 / ZOOM - bw / 2 * big - 10);   // 길 가운데에서 비켜선 풍선 가운데까지(화면 안). 0.15초에 비켜서고 문을 지나면 돌아온다
  S.bubK = (S.bubK || 0) + clamp(push - (S.bubK || 0), -bdt / 0.15, bdt / 0.15);
  const bx = p.x + (W / 2 + Math.sign(S.bubK) * (S.bubE || 0) - p.x) * Math.abs(S.bubK);
  ctx.save(); ctx.globalAlpha = S.bubA; ctx.translate(bx, S.bubY + 46); ctx.scale(big, big); ctx.translate(0, -46);   // 수가 바뀔 때 커지는 것은 꼬리 끝을 축으로 위쪽으로(머리를 덮지 않게)
  S.tagBox = { x: bx, hw: bw / 2 * big, top: Math.min(headY ?? 1e9, S.bubY + 46 - 80 * big) };   // 풍선+주인공이 차지한 자리(tagText 가 비켜 설 곳)
  if (gold) { const gg = ctx.createRadialGradient(0, 0, 10, 0, 0, bw * 0.9); gg.addColorStop(0, `rgba(253,224,71,${S.goldT / 0.3 * 0.7})`); gg.addColorStop(1, "rgba(253,224,71,0)"); ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(0, 0, bw * 0.9, 0, 7); ctx.fill(); }
  panel(-bw / 2, -34, bw, 66, 33, gold ? { top: "#ffe066", bot: "#f59e0b", rim: "#ffffff" } : {}); const tip = clamp((p.x - bx) / big, 16 - bw / 2, bw / 2 - 16), tb = clamp(tip, 45 - bw / 2, bw / 2 - 45); ctx.fillStyle = "#f6c544"; ctx.beginPath(); ctx.moveTo(tb - 12, 31); ctx.lineTo(tb + 12, 31); ctx.lineTo(tip, 46); ctx.fill();   // 꼬리는 늘 아이 쪽으로
  ctx.font = `30px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";   if (face) {   // 고른 아이 얼굴(기기 그림글자 대신)
    const fx = -bw / 2 + 32, q = face.height * (S.kid === "k2" ? 0.5 : 0.42), fcx = face.width * ({ k2: 0.46, k3: 0.36 }[S.kid] || 0.43);
    ctx.save(); ctx.beginPath(); ctx.arc(fx, -1, 22, 0, 7); ctx.fillStyle = "#bfe3ff"; ctx.fill(); ctx.clip(); ctx.drawImage(face, fcx - q / 2, face.height * 0.02, q, q, fx - 22, -23, 44, 44); ctx.restore();
    ctx.strokeStyle = "#f6c544"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(fx, -1, 22, 0, 7); ctx.stroke();
  } else if (ED.countIcon) ctx.fillText(ED.countIcon, -bw / 2 + 26, 0); else drawIco("dog", -bw / 2 + 28, -2, 44);
  gtext(String(n), face ? 19 : 14, 1, 50, { font: FONT, c1: "#ffffff", c2: "#ffffff", c3: "#cfe8ff" });
  ctx.restore();
}
function drawBoss() {
  const b = S.boss, p = bossPos(), s = p.s * 1.25;
  if (b.dead && b.ultT > 1.6) { // 야채 피자 잔치
    const k = Math.min(1, (b.ultT - 1.6) * 3), r = 230 * s * (k < 1 ? k * 1.15 : 1);
    const wim = ART.boss_pizza || goodImg(0);   // 피자 퍼레이드: 어느 판이든 대장은 대왕 피자로
    if (wim) { ctx.save(); ctx.translate(p.x, p.y - 120 * s); ctx.rotate(S.t * 0.6); drawFit(wim, 0, r, r * 2); ctx.restore(); return; }
    ctx.save(); ctx.translate(p.x, p.y - 120 * s); ctx.rotate(S.t * 0.6);
    ctx.fillStyle = "#e7b05a"; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
    ctx.fillStyle = "#ef4444"; ctx.beginPath(); ctx.arc(0, 0, r * 0.86, 0, 7); ctx.fill();
    ctx.fillStyle = "#fde68a"; ctx.beginPath(); ctx.arc(0, 0, r * 0.8, 0, 7); ctx.fill();
    for (let i = 0; i < 9; i++) { const a = i * 0.7, rr = r * (0.25 + (i % 3) * 0.2); ctx.drawImage(DISH[i % 3], Math.cos(a) * rr - 18 * s, Math.sin(a) * rr - 18 * s, 36 * s, 36 * s); }
    ctx.restore();
    return;
  }
  if (b.dead) return;
  const y0 = p.y, wob = Math.sin(S.t * 3) * 6 * s, grow = b.intro > 0 ? Math.min(1, (2.2 - b.intro) * 1.5) : 1;
  if (S.super && !b.dead) { const ag = ctx.createRadialGradient(p.x, p.y - 150 * s, 20, p.x, p.y - 150 * s, 260 * s); ag.addColorStop(0, "rgba(253,224,71,.55)"); ag.addColorStop(1, "rgba(253,224,71,0)"); ctx.fillStyle = ag; ctx.globalAlpha = 0.75 + Math.sin(S.t * 5) * 0.25; ctx.beginPath(); ctx.arc(p.x, p.y - 150 * s, 260 * s, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
  const bst = STG(), bkey = bst.id === "table" ? "boss_pot" : `boss_${bst.id}`, bimg = ART[bkey] || (FB[bst.id] && FB[bst.id].boss);
  if (bimg) {
    const im = b.hitT > 0.12 && ART[bkey + "_hit"] ? ART[bkey + "_hit"] : bimg;
    const sq = (b.hitPop || 0) * 0.07;
    ctx.save(); ctx.translate(p.x + (b.hitPop ? rand(-4, 4) : 0), y0 + wob * 0.3); ctx.scale(grow * (1 + sq), grow * (1 - sq)); drawFit(im, 0, 10 * s, 360 * s);
    if (b.hitT > 0) { ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = Math.min(0.3, b.hitT * 1.6); drawFit(im, 0, 10 * s, 360 * s); }
    ctx.restore();
    if (S.super && ART.acc_crown && bst.id !== "neon" && bst.id !== "teeth") { ctx.save(); ctx.translate(p.x, y0 - 330 * s * grow + Math.sin(S.t * 3) * 4); drawFit(ART.acc_crown, 0, 0, 120 * s); ctx.restore(); }
    if (b.hits > 3 && b.phase === 1 && !b.dead && S.bannerT <= 0.2) { const hp = 1 + (b.hitPop || 0) * 0.25; ctx.save(); ctx.translate(W / 2 + (W - 120 * ZOOM - W / 2) / ZOOM, ZC + (228 - ZC) / ZOOM); ctx.rotate(0.1); /* 확대 화면에서도 화면 안에 */ ctx.scale(hp, hp); gtext(`${b.hits} HIT!`, 0, 0, 44, { c1: "#ffffff", c2: "#ffe066", c3: "#ff8a00", stroke: "#5a1a00", max: 210 }); ctx.restore(); }
  } else {
  ctx.save(); ctx.translate(p.x, y0); ctx.scale(grow, grow);
  // 김
  for (let i = 0; i < 4; i++) { const t = (S.t * 0.6 + i / 4) % 1; ctx.fillStyle = `rgba(255,255,255,${0.35 * (1 - t)})`; ctx.beginPath(); ctx.arc(-60 * s + i * 40 * s, -250 * s - t * 120 * s, (20 + t * 30) * s, 0, 7); ctx.fill(); }
  // 채소 머리카락
  ctx.drawImage(VEG[0], -110 * s, -300 * s + wob, 110 * s, 110 * s);
  ctx.drawImage(VEG[2], 10 * s, -300 * s - wob, 100 * s, 100 * s);
  ctx.save(); ctx.translate(-120 * s, -200 * s); ctx.rotate(-0.6); ctx.drawImage(VEG[1], -40 * s, -60 * s, 80 * s, 80 * s); ctx.restore();
  ctx.save(); ctx.translate(120 * s, -200 * s); ctx.rotate(0.6); ctx.drawImage(VEG[1], -40 * s, -60 * s, 80 * s, 80 * s); ctx.restore();
  // 냄비 몸
  ctx.fillStyle = "#991b1b"; ctx.beginPath(); ctx.ellipse(-150 * s, -110 * s, 30 * s, 18 * s, 0, 0, 7); ctx.ellipse(150 * s, -110 * s, 30 * s, 18 * s, 0, 0, 7); ctx.fill();
  const pg = ctx.createLinearGradient(-140 * s, 0, 140 * s, 0); pg.addColorStop(0, "#7f1d1d"); pg.addColorStop(0.4, "#dc2626"); pg.addColorStop(1, "#7f1d1d");
  ctx.fillStyle = pg; ctx.beginPath(); ctx.roundRect(-140 * s, -200 * s, 280 * s, 200 * s, 40 * s); ctx.fill();
  ctx.fillStyle = "#d6d3d1"; ctx.beginPath(); ctx.ellipse(0, -200 * s, 150 * s, 26 * s, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#57534e"; ctx.beginPath(); ctx.ellipse(0, -200 * s, 130 * s, 18 * s, 0, 0, 7); ctx.fill();
  face(ctx, 0, -110 * s, 3.2 * s);
  if (b.hitT > 0) { ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = "rgba(255,200,120,.35)"; ctx.beginPath(); ctx.roundRect(-140 * s, -200 * s, 280 * s, 200 * s, 40 * s); ctx.fill(); ctx.globalCompositeOperation = "source-over"; }
  ctx.restore();
  }
  // 방패
  if (b.phase === 2 && b.shield > 0) {
    const r = 210 * s;
    ctx.save(); ctx.translate(p.x, p.y - 120 * s);
    const sg = ctx.createRadialGradient(0, 0, r * 0.3, 0, 0, r); sg.addColorStop(0, "rgba(125,211,252,.15)"); sg.addColorStop(1, "rgba(56,189,248,.55)");
    ctx.fillStyle = sg; ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + S.t * 0.4; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#e0f2fe"; ctx.lineWidth = 6; ctx.stroke();
    ctx.font = `${Math.round(120 * s)}px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.lineWidth = 12; ctx.strokeStyle = "#0c4a6e"; ctx.strokeText(b.shield, 0, 0); ctx.fillStyle = "#fff"; ctx.fillText(b.shield, 0, 0);
    ctx.restore();
  }
  // 날아오는 채소공
  for (const ball of S.balls) {
    const k = Math.min(1, ball.t / ball.T), tp = proj(ball.tx, 0);
    ctx.strokeStyle = `rgba(239,68,68,${0.4 + 0.5 * k})`; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(tp.x, tp.y, 30 + 30 * k, 12 + 10 * k, 0, 0, 7); ctx.stroke();
    const z = BOSS_Z * (1 - k), bp = proj(ball.fx + (ball.tx - ball.fx) * k, z), arc = Math.sin(k * Math.PI) * 260 * bp.s + 150 * bp.s * (1 - k);
    const sz = 90 * bp.s * 1.2 * (ball.big ? 1.9 : 1); ctx.save(); ctx.translate(bp.x, bp.y - arc); ctx.rotate(S.t * 8); drawFit(foeImg(ball.k), 0, sz / 2, sz); ctx.restore();
  }
}
function drawUltBeam() {
  const b = S.boss; if (!b || b.ultT < 0.35 || b.ultT > 1.55) return;
  const bp = bossPos(), k = Math.min(1, (b.ultT - 0.35) * 4), wdt = 120 + Math.sin(S.t * 40) * 20;
  ctx.save(); ctx.globalCompositeOperation = "lighter";
  const g = ctx.createLinearGradient(W / 2, CROWD_Y, bp.x, bp.y - 120);
  g.addColorStop(0, "rgba(253,224,71,.0)"); g.addColorStop(0.2, "rgba(253,224,71,.7)"); g.addColorStop(1, "rgba(251,146,60,.9)");
  ctx.fillStyle = g; ctx.beginPath();
  const ex = bp.x, ey = bp.y - 120 * k;
  if (ED.bigBall === false) { ctx.moveTo(W / 2 - wdt, CROWD_Y); ctx.lineTo(W / 2 + wdt, CROWD_Y); ctx.lineTo(ex + 40, ey); ctx.lineTo(ex - 40, ey); ctx.fill(); }
  if (ED.bigBall !== false) { // 대왕 탱탱볼: 무리에서 날아가 대장 위에서 통통 튐
    const u = b.ultT - 0.35, fly = Math.min(1, u / 0.35), bx = W / 2 + (bp.x - W / 2) * fly, hop = Math.abs(Math.sin(Math.max(0, u - 0.35) * 9));
    const top = bp.y - 205 * 1.25 * bp.s * 1.6 - 40;   // 11-29: 대장 얼굴을 가리지 않게 머리 위에서 튐
    const by = fly < 1 ? CROWD_Y - 120 + (top - CROWD_Y + 120) * fly - Math.sin(fly * Math.PI) * 200 : top - hop * 105;
    const sq = fly >= 1 ? Math.max(0, 0.3 - hop * 0.6) : 0;
    ctx.restore(); ctx.fillStyle = "rgba(0,0,0,.22)"; ctx.beginPath(); ctx.ellipse(bx, bp.y - 40, 70 * (1.1 - hop * 0.4), 18, 0, 0, 7); ctx.fill();
    drawBall(bx, by, 62, (S.t * 120) % 360, u * 6, sq, 99); ctx.save();
    if (fly >= 1 && hop < 0.12 && !b.lastBounce) { b.lastBounce = true; SFX.ballBig(); shake(0.25); burst(bx, by + 60, 24, ["#fde047", "#fff", "#f472b6"], 8, 0.5, "star"); ring(bx, by + 60, "#fff", 200, 0.3, 12); }
    if (hop > 0.3) b.lastBounce = false;
  }
  if (ART.fx_bark_wave && ED.id !== "hub" && ED.bigBall === false) { for (let i = 0; i < 3; i++) { const t = ((b.ultT * 2.5) + i / 3) % 1, mx = W / 2 + (bp.x - W / 2) * t, my = CROWD_Y - 40 + (bp.y - 120 - CROWD_Y + 40) * t, sz = 200 + 260 * (1 - t); ctx.globalAlpha = 0.9 * (1 - t * 0.6); ctx.drawImage(ART.fx_bark_wave, mx - sz / 2, my - sz / 2, sz, sz); } ctx.globalAlpha = 1; }
  ctx.restore();
  const uim = ART[ED.id === "hub" ? `${S.kid}_cheer` : ED.heroUlt];
  if (uim) { // 주인공이 앞에 서서 필살기 → 파동
    const pop = Math.min(1, (b.ultT - 0.35) * 6), sz = 260 * (0.6 + 0.4 * pop) * (1 + Math.sin(S.t * 30) * 0.02);
    ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.6;
    for (let i = 0; i < 3; i++) { const t = ((b.ultT * 3) + i / 3) % 1; ctx.strokeStyle = "rgba(147,197,253,1)"; ctx.lineWidth = 14 * (1 - t); ctx.beginPath(); ctx.arc(W / 2, CROWD_Y - 150, 60 + t * 260, 0, 7); ctx.stroke(); }
    ctx.restore();
    drawFit(uim, W / 2, CROWD_Y + 10, sz);
  }
  if (ED.bigBall === false) gtext(ED.id === "hub" ? t("hya") : ED.ultShout, W / 2, CROWD_Y - 330, 70 + Math.sin(S.t * 30) * 6, { c1: "#ffffff", c2: "#bfdbfe", c3: "#60a5fa", stroke: "#0b2a5a" });
}
// 탱탱볼: 반질반질한 고무공(색 줄무늬 + 광택), sq = 찌그러짐(0~0.4)
function drawBall(x, y, r, hue, rot = 0, sq = 0, bi = -1) {
  const im = bi === 99 ? ART.ball_big : bi >= 0 ? ART[BALL_NAMES[bi % BALL_NAMES.length]] : null;
  if (im) { ctx.save(); ctx.translate(x, y); ctx.scale(1 + sq, 1 - sq); ctx.rotate(rot); const d = r * 2.15; ctx.drawImage(im, -d / 2, -d / 2 * im.height / im.width, d, d * im.height / im.width); ctx.restore(); return; }
  ctx.save(); ctx.translate(x, y); ctx.scale(1 + sq, 1 - sq); ctx.rotate(rot);
  ctx.fillStyle = "#1e1b4b"; ctx.beginPath(); ctx.arc(0, 0, r + 2.5, 0, 7); ctx.fill();
  const g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r); g.addColorStop(0, `hsl(${hue},100%,78%)`); g.addColorStop(0.6, `hsl(${hue},95%,55%)`); g.addColorStop(1, `hsl(${hue},90%,38%)`);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.clip();
  ctx.fillStyle = `hsla(${(hue + 160) % 360},100%,70%,.9)`; ctx.fillRect(-r, -r * 0.22, r * 2, r * 0.44); ctx.restore();
  ctx.rotate(-rot); ctx.fillStyle = "rgba(255,255,255,.85)"; ctx.beginPath(); ctx.ellipse(-r * 0.35, -r * 0.42, r * 0.28, r * 0.17, -0.5, 0, 7); ctx.fill();
  ctx.restore();
}
function drawParts() {
  for (const p of S.parts) {
    const a = clamp(p.life / p.max * 1.5, 0, 1); ctx.globalAlpha = a;
    if (p.kind === "img") { if (!p.img || (p.img instanceof HTMLImageElement && !(p.img.complete && p.img.naturalWidth))) continue; /* 못 불러온 그림은 건너뜀 */
      let r = p.r; if (p.pop) { const age = p.max - p.life; r *= age < 0.12 ? age / 0.12 * 1.35 : age < 0.24 ? 1.35 - (age - 0.12) / 0.12 * 0.35 : 1; if (age < 0.3) { ctx.save(); ctx.globalAlpha = (0.3 - age) / 0.3; ctx.strokeStyle = "#fde047"; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.4 + age * 3), 0, 7); ctx.stroke(); ctx.restore(); } }
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.drawImage(p.img, -r / 2, -r / 2, r, r); ctx.restore(); }
    else if (p.kind === "shard") { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.col; ctx.beginPath(); ctx.moveTo(0, -p.r); ctx.lineTo(p.r * 0.6, p.r * 0.4); ctx.lineTo(-p.r * 0.5, p.r * 0.6); ctx.fill(); ctx.restore(); }
    else if (p.kind === "ball") { const sq = p.sqT > 0 ? p.sqT * 1.6 : 0; drawBall(p.x, p.y, p.r, p.hue, p.rot, sq, p.bi); }
    else if (p.kind === "conf") { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.col; ctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); ctx.restore(); }
    else if (p.kind === "star") { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.col; ctx.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? p.r * 0.45 : p.r * 1.3; ctx.lineTo(Math.cos(i * 0.628) * r, Math.sin(i * 0.628) * r); } ctx.fill(); ctx.restore(); }
    else { ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (p.kind === "pop" ? 1.4 : 1), 0, 7); ctx.fill(); }
  }
  ctx.globalAlpha = 1;
  if (S.notes.length) {
    ctx.save(); ctx.lineCap = "round";
    for (const n of S.notes) {
      if (n.t <= 0) continue; const k = Math.min(1, n.t / n.T), r = 19 - k * 6;   // 멀어질수록 작게
      const gy = n.sy + 30 + (bossPos().y - n.sy - 30) * k, gx = n.sx + (bossPos().x + n.ox - n.sx) * k; // 바닥 그림자
      ctx.fillStyle = "rgba(0,0,0,.18)"; ctx.beginPath(); ctx.ellipse(gx, gy, r * 0.9, r * 0.3, 0, 0, 7); ctx.fill();
      const st = k < 0.12 ? (0.12 - k) * 2 : 0;   // 던질 때 살짝 늘어남
      drawBall(n.x, n.y, r, n.hue, n.t * 14, -st, n.bi);
    }
    ctx.restore();
  }
  for (const r of S.rings) {
    const k = 1 - r.life / r.max; ctx.globalAlpha = (1 - k) * (r.col === "rainbow" ? 0.55 : 1); ctx.lineWidth = r.w * (1 - k) + 2;
    if (r.col === "rainbow") { const g = ctx.createConicGradient ? ctx.createConicGradient(S.t * 3, r.x, r.y) : null; if (g) { ["#f43f5e", "#facc15", "#22c55e", "#3b82f6", "#a855f7", "#f43f5e"].forEach((c, i) => g.addColorStop(i / 5, c)); ctx.strokeStyle = g; } else ctx.strokeStyle = "#facc15"; }
    else ctx.strokeStyle = r.col;
    ctx.beginPath(); ctx.arc(r.x, r.y, r.maxR * (0.15 + 0.85 * Math.sqrt(k)), 0, 7); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  for (const t of S.texts) {
    const k = t.life / t.max, pop = k > 0.85 ? 1 + (k - 0.85) * 4 : 1;
    if (t.side && S.tagBox) {   // 가로 화면 = 무리 옆(길 안쪽) / 세로 화면 = 옆자리가 좁아 머리·풍선 위(올라갈 땐 바로, 내려올 땐 부드럽게)
      ctx.font = `${t.size}px ${BIG}`; const B = S.tagBox, hw = ctx.measureText(t.str).width / 2 * pop + 8;
      if (W > 760) t.x = B.x + t.side * (B.hw + hw + 10);
      else { t.x = clamp(B.x, hw + 8, W - hw - 8); const y = B.top - t.size * 0.6 - 6 - (1 - k) * 16; t.y = t.ty = t.ty == null || y < t.ty ? y : t.ty + (y - t.ty) * 0.15; }
    }
    ctx.globalAlpha = clamp(k * 2, 0, 1); gtext(t.str, t.x, t.y, t.size * pop, { c1: "#ffffff", c2: t.col, c3: t.col, max: W - 30 });
  }
  ctx.globalAlpha = 1;
}
function drawTutorial() {
  if (!S.tut || S.mode !== "run") return;
  const e = S.ev.find(x => x.spawned && !x.done && x.opts && x.gateIdx != null && x.gateIdx < 2);
  if (!e) return;
  const z = e.p - S.d; if (z > 1500 || z < 40) return;
  const rs = e.opts.map(o => applyOp(o, S.count)), neutral = S.age >= 9, good = neutral ? (Math.sin(S.t * 1.6) > 0 ? 0 : 1) : rs[0] >= rs[1] ? 0 : 1, gx = good === 0 ? -0.5 : 0.5;   // 9살+: 정답을 가리키지 않고 양쪽으로 밀어 보기만
  const k = (S.t * 0.9) % 1, ke = 1 - Math.pow(1 - Math.min(1, k * 1.4), 2), p = proj(S.cx + (gx - S.cx) * ke, 60);
  const a0 = proj(S.cx, 60), a1 = proj(gx, 60);
  ctx.save(); ctx.translate(0, -SAFE_T);   // 손·화살표는 땅 위(노치 보정 빼기)
  // 미는 방향 화살표(무리 → 맞는 문 쪽): 갈매기 3개가 흐름
  ctx.lineWidth = 10; ctx.lineCap = "round"; ctx.lineJoin = "round";
  for (let i = 0; i < 3; i++) { const u = ((S.t * 1.6) + i / 3) % 1, x = a0.x + (a1.x - a0.x) * (0.15 + u * 0.8), y = Math.min(a0.y - 150, S.bubY != null ? ZC + (S.bubY - ZC) * ZOOM - 34 * ZOOM - 30 : 1e9), d = Math.sign(a1.x - a0.x) || 1;   // 12-23: 머리 위로 올라간 수 풍선 위에
    ctx.globalAlpha = Math.sin(u * Math.PI) * 0.95; ctx.strokeStyle = "#fde047"; ctx.beginPath(); ctx.moveTo(x - 16 * d, y - 22); ctx.lineTo(x + 6 * d, y); ctx.lineTo(x - 16 * d, y + 22); ctx.stroke(); }
  ctx.globalAlpha = k < 0.85 ? 0.95 : (1 - k) * 6;
  ctx.font = `90px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.save(); ctx.translate(p.x, p.y + 20); ctx.rotate((Math.sign(gx - S.cx) || 1) * 0.35 * ke); drawIco("hand", 0, 0, 84); ctx.restore();
  ctx.restore(); ctx.save(); ctx.globalAlpha = 0.95;
  vo(neutral ? "tut_pick" : "tut_more", 0.2);
  const msg = neutral ? t("tutN") : good === 0 ? t("tutL", { unit: CROWD_UNIT }) : t("tutR", { unit: CROWD_UNIT });
  const pw = Math.min(W - 80, 520); panel(W / 2 - pw / 2, 72, pw, 56, 28); // 문을 가리지 않게 화면 위 띠에
  gtext(msg, W / 2, 101, 34, { font: FONT, c1: "#fffbe0", c2: "#ffe066", c3: "#ffb703", max: pw - 30 });
  ctx.restore();
}
function drawRescue() {
  const rim = ART[S.rescueImg || ED.heroFront]; if (!(S.rescueT > 0) || !rim) return;
  const k = 1 - S.rescueT / 1.6, e = 1 - Math.pow(1 - Math.min(1, k * 1.4), 3);
  const y = HOR + 40 + (CROWD_Y - 40 - HOR) * e, sz = 70 + 260 * e, bob = Math.abs(Math.sin(S.t * 18)) * 12 * e;
  ctx.save(); ctx.globalAlpha = k > 0.8 ? (1 - k) * 5 : 1;
  ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.beginPath(); ctx.ellipse(W / 2, y, sz * 0.32, sz * 0.08, 0, 0, 7); ctx.fill();
  const g = ctx.createRadialGradient(W / 2, y - sz * 0.5, 10, W / 2, y - sz * 0.5, sz * 0.9); g.addColorStop(0, "rgba(147,197,253,.55)"); g.addColorStop(1, "rgba(147,197,253,0)");
  ctx.fillStyle = g; ctx.fillRect(W / 2 - sz, y - sz * 1.4, sz * 2, sz * 1.6);
  drawFit(rim, W / 2, y - bob, sz);
  ctx.restore();
}
// 11-29: 위쪽 큰 식 카드 — 문이 멀어 숫자가 작을 때도 두 문의 식을 크게 미리 보여 준다(지금 서 있는 쪽은 노란 테)
const OPC = op => op === "×" ? ["#fff8d6", "#ffd23f", "#ff9f1c"] : op === "÷" || op === "−" ? ["#ffffff", "#ffd1dc", "#ff6b8b"] : ["#ffffff", "#c8f7ff", "#5ad1ff"];
function nextGate() {
  if (S.boss && S.boss.gate && !S.boss.gate.done) return { e: S.boss.gate, z: S.boss.gate.z };
  let best = null;
  for (const e of S.ev) if (e.spawned && !e.done && e.opts) { const z = e.p - S.d; if (z > 0 && (!best || z < best.z)) best = { e, z }; }
  return best;
}
function drawGateCard() {
  if (S.mode === "end" || (S.miss && S.miss.t > 0) || ((S.mode === "boss" || S.vb) && S.bannerT > 0)) return;
  const g = nextGate(); if (!g || g.z > (g.e.cardZ || CARD_Z)) return;
  const e = g.e, cw = Math.min(W - 40, 500), hasT = e.target != null || e.shieldGate, ch = hasT ? 114 : 84, cy = Math.max(VHOR - 108, 132 + SAFE_T + ch / 2), x0 = W / 2 - cw / 2, y0 = cy - ch / 2;
  ctx.save(); ctx.globalAlpha = clamp(((e.cardZ || CARD_Z) - g.z) / 250, 0, 1);
  if (UIS !== 1) { ctx.translate(W / 2, y0); ctx.scale(UIS, UIS); ctx.translate(-W / 2, -y0); }
  panel(x0, y0, cw, ch, 22, { top: "#2b1f6e", bot: "#120a33" });
  if (e.target != null && !S.tut) vo("make");
  const side = gateSide(e), NG = e.opts.length, rowY = hasT ? y0 + 74 : cy;
  if (hasT) gtext(e.target != null ? t("cardMake", { t: e.target }) : t("cardMore", { n: S.boss.shield }), W / 2, y0 + 25, 28, { font: FONT, c1: "#fffbe0", c2: "#ffd23f", c3: "#ff8a00", stroke: "#5a1a00", max: cw - 30 });
  for (let k = 0; k < NG; k++) {
    const o = e.opts[k], cx = W / 2 + (k - (NG - 1) / 2) * (cw / NG), bw = cw / NG - (NG === 3 ? 14 : 44), bh = 60, c = OPC(o.steps ? o.steps[0].op : o.op);
    const pk = k === side && !RM ? pickPop(e, k) : 0;   // 12-23: 고르는 쪽이 바뀐 순간 0.15초 112%
    if (pk > 0) { ctx.save(); ctx.translate(cx, rowY); ctx.scale(1 + 0.12 * pk, 1 + 0.12 * pk); ctx.translate(-cx, -rowY); }
    if (k === side) { ctx.fillStyle = `rgba(253,224,71,${0.2 + 0.25 * pk})`; ctx.strokeStyle = "#fde047"; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(cx - bw / 2, rowY - bh / 2, bw, bh, 16); ctx.fill(); ctx.stroke(); }
    gtext(o.steps ? o.steps.map(x => x.op + x.v).join(" ") : o.op + o.v, cx, rowY + 1, o.steps ? 36 : 48, { c1: c[0], c2: c[1], c3: c[2], max: bw - 14 });
    if (pk > 0) ctx.restore();
  }
  if (NG === 2) gtext(t("or"), W / 2, rowY, 24, { font: FONT, c1: "#e7e5e4", c2: "#e7e5e4", c3: "#d6d3d1" });
  ctx.restore();
}
function drawMiss() {
  if (!S.miss || S.miss.t <= 0) return;
  S.miss.t -= 1 / 60;
  const k = S.miss.t, a = Math.max(0, Math.min(1, k * 3, (2.1 - k) * 8)), pop = 1 + Math.max(0, (k - 1.95)) * 0.8;
  ctx.save(); ctx.globalAlpha = a; ctx.translate(W / 2, Math.max(VHOR - 108, 194 + SAFE_T)); ctx.scale(pop * UIS, pop * UIS);   // 식 카드 자리에
  panel(-215, -62, 430, 124, 26, { top: "#4c1d24", bot: "#1f0a0e", rim: "#fca5a5" });
  gtext(t("missT"), 0, -32, 36, { c1: "#fff", c2: "#fecaca", c3: "#f87171", stroke: "#3b0a10" });
  gtext(S.miss.mine || "", 0, 6, 22, { font: FONT, c1: "#e7e5e4", c2: "#e7e5e4", c3: "#d6d3d1", max: 400 });
  gtext(S.miss.line, 0, 38, 28, { font: FONT, c1: "#fff", c2: "#fde68a", c3: "#facc15", max: 400 });
  ctx.restore();
}
// 12-23 속도선: 대시·폭풍·막판 질주로 평소보다 빠를 때 화면 양옆 가장자리에만 흰 줄(14개). 움직임 줄이기 설정이면 없음
function drawSpeedLines() {
  if (RM || S.demo || S.mode !== "run") return;
  const k = clamp((S.speed / V - 1.04) / 0.26, 0, 1); if (k <= 0) return;
  const vx = W / 2, vy = ZC - (ZC - HOR) * ZOOM;   // 길이 모이는 점
  ctx.save(); ctx.lineCap = "round";
  for (let i = 0; i < 14; i++) {
    const ex = i & 1 ? W : 0, ey = vy + (H - vy) * (0.1 + 0.85 * ((i * 0.618) % 1)), u = (S.t * (1.5 + (i % 3) * 0.35) + i * 0.37) % 1;
    const t0 = 0.7 + 0.24 * u, t1 = t0 + 0.07 + 0.05 * k, a = Math.sin(u * Math.PI) * k, w = 3 + (i % 3) * 2;
    ctx.beginPath(); ctx.moveTo(vx + (ex - vx) * t0, vy + (ey - vy) * t0); ctx.lineTo(vx + (ex - vx) * t1, vy + (ey - vy) * t1);
    ctx.globalAlpha = a * 0.3; ctx.strokeStyle = "#1e3a8a"; ctx.lineWidth = w + 4; ctx.stroke();   // 밝은 바닥에서도 보이게 어두운 밑줄
    ctx.globalAlpha = a * 0.8; ctx.strokeStyle = "#fff"; ctx.lineWidth = w; ctx.stroke();
  }
  ctx.restore();
}
// 통과 띠 높이. 가로 화면(확대)에서는 도착 때 띠가 '도착' 글자를 덮어서 그때만 60 올린다
const bannerY = () => VHOR + 70 - (S.finT != null && ZOOM > 1 ? 60 : 0);
function drawHUD() {
  drawSpeedLines();
  drawRescue();
  drawGateCard();
  drawMiss();
  ctx.save(); ctx.translate(0, SAFE_T);   // 위쪽 줄(점수·연속·진행·체력·폭풍·안내)은 노치 아래로
  drawTutorial();
  const W0 = W; ctx.scale(UIS, UIS); W = W / UIS;   // 가로 화면: 위쪽 줄을 크게(좌표계 폭을 줄여 오른쪽 정렬 유지)
  ctx.textBaseline = "middle";
  // 점수
  if (!S.vb) { panel(14, 14, 176, 54, 27); starIcon(42, 41, 17); gtext(String(S.score), 66, 42, 34, { font: FONT, align: "left", c1: "#ffffff", c2: "#ffe066", c3: "#ffb703" }); }
  // 연속
  if (S.streak > 0 && S.mode !== "boss" && !S.vb) {
    const f = 1 + Math.sin(S.t * 12) * 0.06 * Math.min(1, S.streak / 3);
    const sw = EN ? 176 : 136; ctx.save(); ctx.translate(W - 14 - sw / 2, 42); ctx.scale(f, f);
    if (S.streak >= 5) panel(-sw / 2, -27, sw, 54, 27, { top: "#ff8a3d", bot: "#c2410c", rim: "#fff1a8" }); else panel(-sw / 2, -27, sw, 54, 27);
    drawIco("fire", -sw / 2 + 24, 0, 30);
    gtext(t("streak", { n: S.streak }), 14, 1, 28, { font: FONT, c1: "#fff", c2: "#fff3c4", c3: "#ffd166", max: sw - 52 }); ctx.restore();
  }
  // 진행 막대 / 대장 체력
  if (S.mode === "boss" && S.boss && !S.boss.dead) {
    const bw = Math.min(W - 112, 560), bx = (W - bw) / 2;
    panel(bx, 80, bw, 32, 16, { top: "#4a1d1d", bot: "#1f0a0a" });
    const hg = ctx.createLinearGradient(0, 86, 0, 106); hg.addColorStop(0, "#d9f99d"); hg.addColorStop(0.5, "#4ade80"); hg.addColorStop(1, "#15803d");
    ctx.fillStyle = hg; ctx.beginPath(); ctx.roundRect(bx + 6, 86, Math.max(0, (bw - 12) * S.boss.hp), 20, 10); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.beginPath(); ctx.roundRect(bx + 10, 88, Math.max(0, (bw - 20) * S.boss.hp), 6, 3); ctx.fill();
    if (!(S.bannerT > 0)) gtext((S.super ? "👑 " + t("superPre") : "") + STG().bossName.replace(/!$/, ""), W / 2, 134, 30, { font: FONT, c1: "#fff", c2: "#d9f99d", c3: "#84cc16", stroke: "#1a2e05" });
  } else if (S.mode === "run") {
    const k = clamp(S.d / (S.end - 650), 0, 1);
    const px = W / 2 - 66; panel(px, 30, 132, 22, 11); const pg = ctx.createLinearGradient(0, 33, 0, 49); pg.addColorStop(0, "#fff3a0"); pg.addColorStop(1, "#f59e0b");
    ctx.fillStyle = pg; ctx.beginPath(); ctx.roundRect(px + 4, 34, Math.max(12, 124 * k), 14, 7); ctx.fill();
    ctx.font = `22px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; { const sa = ART[STAGE_ART[STG().icon.replace("\uFE0F", "")]]; if (sa) drawFit(sa, px + 4 + Math.max(12, 124 * k), 54, 30); else ctx.fillText(STG().icon, px + 4 + Math.max(12, 124 * k), 40); }
  }
  if (S.vb) drawVbHUD();
  // 콤보
  if (S.combo > 3 && S.battle) gtext(t("combo", { n: S.combo }), W / 2, (VHOR + 150) / UIS, Math.min(48, 30 + Math.sqrt(S.combo) * 2), { c1: "#fffbe0", c2: "#ffd23f", c3: "#ff7b00", stroke: "#4a1500" });
  if (S.stormT > 0 && S.mode === "run") {
    const k = Math.min(1, S.stormT / 5), pz = 1 + Math.sin(S.t * 14) * 0.05;
    ctx.save(); ctx.translate(W / 2, 98); ctx.scale(pz, pz);
    const g = ctx.createLinearGradient(-130, 0, 130, 0); ["#f43f5e", "#facc15", "#22c55e", "#3b82f6", "#a855f7"].forEach((c, i) => g.addColorStop(i / 4, c));
    ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.beginPath(); ctx.roundRect(-130, -24, 260, 48, 24); ctx.fill();
    ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(-126, -20, 252 * k, 40, 20); ctx.fill();
    gtext(t("stormBar"), 0, 1, 27, { font: FONT, c1: "#fff", c2: "#fff", c3: "#ffe4f1" }); ctx.restore();
  }
  W = W0; ctx.restore();
  if (S.vb) drawVbHint();
  if (S.finT != null) drawTopPizza(bannerY() - 44 * UIS);
  // 배너
  if (S.bannerT > 0) {
    const k = S.bannerT, sc = k > 1.4 ? 1 + (k - 1.4) * 1.2 : 1;
    ctx.save(); ctx.globalAlpha = clamp(k * 4 - 0.1, 0, 1); const low = S.mode === "boss" || !!S.vb, bh = low ? 64 : 88, fs = low ? 46 : 62;
    // 대장전·배구: 체력 막대(배구는 게이지 줄, drawVbHUD 의 y0+42) 바로 아래 낮은 띠 — 대장 머리를 덮지 않게
    ctx.translate(W / 2, low ? SAFE_T + ((S.vb ? (W > 700 ? 62 : 120) : 112) + 40) * UIS : bannerY()); ctx.scale(sc * UIS, sc * UIS); ctx.rotate(-0.04);
    ctx.font = `${fs}px ${BIG}`; const rw = Math.min((W - 40) / UIS, 600, Math.max(300, ctx.measureText(S.banner).width + 80));   // 12-25: 글자 길이에 맞춘 남색 판 + 금테(식 카드와 같은 색)
    panel(-rw / 2, -bh / 2, rw, bh, bh / 2, { top: "#2b1f6e", bot: "#120a33" });
    gtext(S.banner, 0, 0, fs, { c1: "#ffffff", c2: S.bannerCol, c3: S.bannerCol, max: rw - 30 });
    ctx.restore();
  }
  // 필살기 버튼
  if (S.mode === "boss" && S.boss.phase === 3 && S.boss.ultT < 0) {
    const r = 78, x = W / 2, y = H - 120, k = S.ultGauge;
    ctx.fillStyle = "rgba(20,10,50,.7)"; ctx.beginPath(); ctx.arc(x, y, r + 10, 0, 7); ctx.fill();
    if (!S.ultBtn) { // 차오르는 동안: 아래부터 노랗게 차오름 + 글자
      ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.clip();
      ctx.fillStyle = "rgba(250,204,21,.55)"; ctx.fillRect(x - r, y + r - 2 * r * k, 2 * r, 2 * r * k); ctx.restore();
      gtext(t("ultCharge"), x, y, 30, { font: FONT, c1: "#fff", c2: "#fde68a", c3: "#fbbf24" });
    }
    ctx.strokeStyle = "#fde047"; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(x, y, r + 4, -Math.PI / 2, -Math.PI / 2 + k * 6.283); ctx.stroke();
    if (S.ultBtn && !S.ultBuzz) { S.ultBuzz = true; vib([40, 60, 40]); SFX.ding(6); }
    if (S.ultBtn) {
      const pz = 1 + Math.sin(S.t * 10) * 0.08; ctx.save(); ctx.translate(x, y); ctx.scale(pz, pz);
      const g = ctx.createRadialGradient(0, -20, 10, 0, 0, r); g.addColorStop(0, "#fef08a"); g.addColorStop(1, "#f97316"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
      ctx.font = `26px ${FONT}`; ctx.textAlign = "center"; ctx.fillStyle = "#7c2d12"; ctx.fillText(ED.id === "hub" ? t("ultTopHub") : t("ultTop"), 0, -12); ctx.fillText(t("ultBot"), 0, 20); ctx.restore();
      gtext(t("tap"), x, y - r - 34, 30, { font: FONT });
      drawIco("hand", x + 70 + Math.sin(S.t * 8) * 8, y + 70 + Math.abs(Math.sin(S.t * 8)) * 10, 64);
    }
  }
}
function render() {
  ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
  ctx.save();
  if (S && S.shake > 0) { const m = S.shake * S.shake * 18, k = 1 + 2 * m / Math.min(W, H); ctx.translate(W / 2 + rand(-m, m), H / 2 + rand(-m, m)); ctx.scale(k, k); ctx.translate(-W / 2, -H / 2); }   // 12-25: 흔들린 만큼 살짝 키워 화면 끝에 빈 띠가 드러나지 않게
  if (!S) { ctx.fillStyle = "#1b0f0a"; ctx.fillRect(0, 0, W, H); ctx.restore(); return; }
  ctx.save(); if (S.demo) ctx.translate(0, -230); // 첫 화면: 강아지 무리가 버튼 위로 보이게
  if (ZOOM !== 1) { ctx.translate(W / 2, ZC); ctx.scale(ZOOM, ZOOM); ctx.translate(-W / 2, -ZC); }   // 가로 화면: 세상 전체 확대(HUD 는 그대로)
  drawBG(); drawTable();
  const bare = S.demo && W > 760;   // 12-25: 가로 첫 화면은 단추가 가운데를 채워서 문·무리가 조각조각 비친다 → 길과 옆 소품만
  const objs = [];
  for (const e of S.ev) {
    if (!e.spawned || bare) continue;
    const z = e.p - S.d;
    if ((e.type === "gate" || e.type === "target") && !(S.demo && z > 480)) objs.push({ z, f: () => drawGate(e, z) });
    if (e.type === "swarm") objs.push({ z, f: () => drawSwarm(e, z) });
    if (e.type === "lock") objs.push({ z, f: () => drawLock(e, z) });
    if (e.type === "roll" && !e.done) { const rz = z - (e.adv || 0); objs.push({ z: rz, f: () => drawRoll(e, rz) }); }
    if (e.type === "slip" && !e.done) objs.push({ z: 1e6, f: () => drawSlip(e, z) });
    if (e.type === "finish") objs.push({ z, f: () => drawFinish(e, z) });
  }
  if (S.vb) objs.push({ z: 1e6, f: drawVbFloor }, { z: S.vb.bz, f: drawVbBoss }, { z: S.vb.bz - 170, f: drawVbNet }, { z: 1, f: drawVbRing });
  if (S.boss) objs.push({ z: BOSS_Z, f: drawBoss });
  if (S.boss && S.boss.gate && !S.boss.gate.done) { const g = S.boss.gate; objs.push({ z: g.z, f: () => drawGate(g, g.z) }); }
  else if (S.boss && S.boss.gate && S.boss.gate.done && S.boss.gate.flashT > 0) { const g = S.boss.gate; objs.push({ z: 0, f: () => drawGate(g, 0) }); }
  if (!bare) objs.push({ z: S.crowdZ + 60, f: drawDogs });
  objs.sort((a, b) => b.z - a.z).forEach(o => o.f());
  drawFinishCheer();
  drawUltBeam();
  drawPizzaPop();
  if (S.vb) drawVbBalls();
  if (!bare) drawParts();
  ctx.restore();
  if (S.flashA > 0 && !bare) { ctx.fillStyle = S.flashCol; ctx.globalAlpha = S.flashA; ctx.fillRect(-20, -20, W + 40, H + 40); ctx.globalAlpha = 1; }
  // 테두리 어둡게
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.75); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,.35)"); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  ctx.restore();
  if (!S.demo && !S.resultShown) drawHUD();   // 점수·식 카드·띠는 흔들지 않는다
}

// ---------- 자동 진행 (점검용) ----------
function autoplay() {
  let best = null;
  const gs = S.ev.filter(e => e.spawned && !e.done && e.opts).map(e => ({ e, z: e.p - S.d }));
  if (S.boss && S.boss.gate && !S.boss.gate.done) gs.push({ e: S.boss.gate, z: S.boss.gate.z });
  gs.sort((a, b) => a.z - b.z);
  if (gs.length && gs[0].z < 700) {
    const e = gs[0].e, bi = bestIdx(e, S.count);
    best = e.opts.length === 3 ? GX3[bi] : bi === 0 ? -0.5 : 0.5;
  } else if (S.vb) { if (S.vb.ball) best = S.vb.ball.tx;
  } else if (S.balls.length) {
    const ball = S.balls[0]; best = ball.tx > 0 ? ball.tx - 0.6 : ball.tx + 0.6;
  } else { const r = S.ev.find(x => x.type === "roll" && x.spawned && !x.done && x.p - S.d - (x.adv || 0) < 700); if (r) best = r.lane < 0 ? 0.55 : -0.55; }
  if (best != null) { if (Math.abs(S.tx - best) > 0.01) S.lastMoveT = S.t; S.tx = best; }
}

// ---------- 입력 ----------
let drag = null;
cv.addEventListener("pointerdown", ev => {
  touched = true; audioInit(); if (AC && AC.state === "suspended") AC.resume();
  if (!S) return;
  const r = cv.getBoundingClientRect(), x = (ev.clientX - r.left) / scale, y = (ev.clientY - r.top) / scale;
  if (S.mode === "boss" && S.ultBtn && Math.hypot(x - W / 2, y - (H - 110)) < 95) { fireUlt(); return; }
  drag = { x: ev.clientX, tx: S.tx }; cv.setPointerCapture(ev.pointerId);
});
cv.addEventListener("pointermove", ev => { if (!drag || !S) return; S.lastMoveT = S.t; S.tx = drag.tx + (ev.clientX - drag.x) / scale / ZOOM / ROADPX * 1.3; });
const endDrag = () => { drag = null; };
cv.addEventListener("pointerup", endDrag); cv.addEventListener("pointercancel", endDrag);
addEventListener("keydown", e => { keys[e.key] = true; if (e.key === " " && S && S.ultBtn) fireUlt(); });
addEventListener("keyup", e => { keys[e.key] = false; });

function start(age, kid) {
  touched = true; audioInit(); if (AC && AC.state === "suspended") AC.resume();
  // 11살 이상: 모든 판을 열어 두고, 처음엔 덜 유치한 네온 도시부터(수학 난이도는 나이가 정함)
  if (age >= 11 && ED.id === "app") { if (unlockedL() < LEVELS.length - 1) lsSet(KEY("lvl"), String(LEVELS.length - 1)); if (lsGet(KEY("lvlsel")) == null) lsSet(KEY("lvlsel"), "25"); }
  $("menu").classList.add("hide"); $("result").classList.add("hide"); document.body.classList.remove("title");
  newGame(age); S.kid = kid || null; window.__TP = S;
  // 12-23 출발 반응: 무리가 한 번 폴짝(0.3초) + 발밑 고리. 맨 앞은 고른 아이
  for (const d of S.dogs) { d.b = castB(d.i); d.vy = 1.9; }
  const p = proj(0, 30); ring(p.x, p.y - 10, "#fde047", 230, 0.45, 14); ring(p.x, p.y - 10, "#ffffff", 150, 0.35, 8);
}
// ---------- 화면 글자(언어) · 언어 버튼 · 부모 확인 ----------
(function applyTexts() {
  if (ED.id !== "hub") document.title = t("docTitle");
  const set = (sel, v, html) => { const el = document.querySelector(sel); if (el) el[html ? "innerHTML" : "textContent"] = v; };
  set(".ask", t("ask"));
  if (EN) document.querySelectorAll("[data-age]").forEach(b => { b.innerHTML = `<b>${t("ageB", { n: b.dataset.age })}</b><small>${t("ageS")}</small>`; });   // 한국 학제(유치원·1학년·중1) 대신 나이만
  set("#bookBtn", `${t("bookBtn")} <span id="bookBtnN"></span>`, true);
  set("#shopBtn", `${t("shopBtn")} <span id="shopBtnN"></span>`, true);
  set("#book h2", t("bookTitle")); set("#book > .hint:not(#bookCount)", t("bookHint")); set("#bookClose", t("close"));
  set("#shop h2", t("shopTitle")); set("#shop .acctitle", t("accTitle")); set("#shop > .hint", t("shopHint", { coin: ED.coin.name })); set("#shopClose", t("close"));
  set("#again", t("again")); set("#toMenu", t("home"));
  set("#parentLbl", t("parents"));
  const lb = $("langBtn"); lb.textContent = EN ? "🌐 English" : "🌐 한국어";   // 지금 언어를 보여 주고, 누르면 바뀜
  lb.addEventListener("click", () => { lsSet("tp_lang", EN ? "ko" : "en"); location.reload(); });
})();
// 부모 확인(애플 키즈·구글 패밀리): 숫자를 글자로 보여 주고(“seven, two, nine”) 순서대로 눌러야 열림 — 글 못 읽는 아이가 우연히 못 엶
const DIGW = EN ? ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"] : ["영", "일", "이", "삼", "사", "오", "육", "칠", "팔", "구"];
function openParent() {
  const box = $("parent"); let code = [ri(1, 9), ri(0, 9), ri(0, 9)], typed = "", wrong = false;
  const close = () => box.classList.add("hide");
  const draw = () => {
    box.innerHTML = `<h2>👪 ${t("pTitle")}</h2><div class="pq">${wrong ? `<span style="color:#fca5a5">${t("pWrong")}</span><br>` : ""}${t("pAsk")}<br><b>${code.map(d => DIGW[d]).join(", ")}</b></div>
      <div class="pin">${"●".repeat(typed.length) || "&nbsp;"}</div>
      <div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, "✕", 0, "⌫"].map(k => `<button data-k="${k}">${k}</button>`).join("")}</div>`;
    box.querySelectorAll("[data-k]").forEach(b => b.addEventListener("click", () => {
      const k = b.dataset.k;
      if (k === "✕") return close();
      if (k === "⌫") typed = typed.slice(0, -1); else typed += k;
      if (typed.length === 3) { if (typed === code.join("")) return parentMenu(); wrong = true; typed = ""; code = [ri(1, 9), ri(0, 9), ri(0, 9)]; }
      draw();
    }));
  };
  const parentMenu = () => {
    box.innerHTML = `<h2>👪 ${t("pTitle")}</h2><div class="note">${t("pNote")}</div>
      <div class="menu2"><a href="privacy.html?lang=${LANG}" target="_blank" rel="noopener">${t("privacy")}</a>
      <button id="pVo">${voOn() ? t("voOn") : t("voOff")}</button><button id="pLang">${t("langSwitch")}</button><button id="pReset" class="warn">${t("reset")}</button></div>
      <button class="x" id="pClose">${t("close")}</button>`;
    $("pClose").addEventListener("click", close);
    $("pVo").addEventListener("click", () => { lsSet("tp_vo", voOn() ? "0" : "1"); $("pVo").textContent = voOn() ? t("voOn") : t("voOff"); });
    $("pLang").addEventListener("click", () => { lsSet("tp_lang", EN ? "ko" : "en"); location.reload(); });
    $("pReset").addEventListener("click", () => {
      if (!confirm(t("resetQ"))) return;
      try { Object.keys(localStorage).filter(k => k.startsWith("tp_") && k !== "tp_lang").forEach(k => localStorage.removeItem(k)); } catch (e) {}
      location.reload();
    });
  };
  draw(); box.classList.remove("hide");
}
// 화면 글자 속 이모지 → 게임 아이콘(새로 그려지는 메뉴·결과·상점도 자동)
iconify(document.body);
{ let q = false; new MutationObserver(() => { if (q) return; q = true; queueMicrotask(() => { q = false; iconify(document.body); }); }).observe(document.body, { childList: true, subtree: true, characterData: true }); }
if (ED.id === "app") { $("parentBtn").classList.remove("hide"); $("parentBtn").addEventListener("click", openParent); }
if (ED.picker === "kid") { // 허브판: 아이 얼굴 4개 + 큰 출발. 고른 아이 = 나이(난이도)
  const box = document.querySelector(".ages"), last = lsGet("tp_kid") || ED.cast[1].id;
  pickKid = last;
  document.querySelector(".ask").textContent = t("who");
  box.classList.add("kids");
  box.innerHTML = ED.cast.map(c => `<button class="kidbtn${c.id === last ? " sel" : ""}" data-kid="${c.id}"><img src="${c.sticker}" alt=""><b>${c.name}</b></button>`).join("") + `<button class="gobtn" id="goBtn">${t("go")}</button>`;
  box.querySelectorAll(".kidbtn").forEach(b => b.addEventListener("click", () => {
    box.querySelectorAll(".kidbtn").forEach(x => x.classList.toggle("sel", x === b)); lsSet("tp_kid", b.dataset.kid); pickKid = b.dataset.kid;
    if (S && S.demo) for (const d of S.dogs) d.b = castB(d.i);   // 뒤에서 달리는 시연 무리의 맨 앞도 바로 그 아이로
    // 12-23: 고른 카드가 0.28초 눌렸다 튄다(떠 있는 애니메이션은 건드리지 않게 따로 얹음)
    if (!RM && b.animate) b.animate([{ scale: "1" }, { scale: "1.16 .82", offset: 0.35 }, { scale: ".93 1.1", offset: 0.65 }, { scale: "1" }], { duration: 280, easing: "ease-out" });
  }));
  $("goBtn").addEventListener("click", () => { const id = lsGet("tp_kid") || last, c = castOf(id); start(c.age, c.id); });
} else {
  document.querySelectorAll("[data-age]").forEach(b => b.addEventListener("click", () => { lsSet(KEY("age"), b.dataset.age); start(+b.dataset.age); }));
  const box = document.querySelector(".ages"), saved = +lsGet(KEY("age"));
  if (saved && AGE[saved]) {
    const go = document.createElement("div"); go.className = "agego";
    go.innerHTML = `<button class="gobtn2" id="ageGo">${t("goAge", { n: saved })}</button><button class="agechg" id="ageChg">${t("ageChg")}</button>`;
    box.before(go); box.classList.add("hide"); document.querySelector(".ask").classList.add("hide");
    $("ageGo").addEventListener("click", () => start(saved));
    $("ageChg").addEventListener("click", () => { box.classList.toggle("hide"); document.querySelector(".ask").classList.toggle("hide"); });
  }
}
// 가로 화면(아이패드): 세로 게임판 양옆을 스테이지 배경 + 정보 패널로 채운다 (11-21 "양옆이 빈칸")
(function sidePanels() {
  const css = document.createElement("style");
  css.textContent = `#tpBg{position:fixed;inset:-40px;background:#1b0f0a center/cover no-repeat;filter:blur(16px) brightness(.5) saturate(1.25);z-index:0;transition:background-image .4s}
  .tpSide{position:fixed;top:50%;transform:translateY(-50%);display:none;flex-direction:column;align-items:center;gap:14px;color:#fff;text-align:center;font-family:${FONT};pointer-events:none}
  body.wide .tpSide{display:flex}
  .tpSide .card{background:rgba(20,10,30,.55);border:2px solid rgba(255,255,255,.18);border-radius:22px;padding:14px 16px;box-shadow:0 10px 30px rgba(0,0,0,.35);backdrop-filter:blur(6px)}
  .tpSide .big{font-size:58px;line-height:1}.tpSide .nm{font-size:26px;margin-top:4px;text-shadow:0 2px 0 #0008}
  .tpSide .dots{display:grid;grid-template-columns:repeat(3,auto);gap:8px 12px;font-size:15px}
  .tpSide .dots div{display:flex;flex-direction:column;align-items:center;gap:2px;opacity:.45}.tpSide .dots div.on{opacity:1}.tpSide .dots div.cur{transform:scale(1.18)}
  .tpSide .dots i{font-style:normal;font-size:28px}.tpSide .dots s{text-decoration:none;color:#ffd84a;font-size:13px;letter-spacing:-1px}
  .tpSide img{width:150px;height:150px;object-fit:contain;filter:drop-shadow(0 8px 14px #0009)}
  .tpSide .stat{font-size:26px;display:flex;gap:8px;align-items:center;justify-content:center}`;
  document.head.appendChild(css);
  const bg = document.createElement("div"); bg.id = "tpBg"; document.body.prepend(bg);
  const L = document.createElement("div"), R = document.createElement("div");
  L.className = R.className = "tpSide"; document.body.append(L, R);
  let last = "";
  function upd() {
    const side = (innerWidth - W * scale) / 2, wide = side >= 170;
    document.body.classList.toggle("wide", wide);
    const st = (S && !S.demo) ? S.stage : selStage(), stg = STAGES[st] || STAGES[0];
    const bgId = stg.id === "table" ? "bg_room" : "bg_" + stg.id;
    const kid = ED.picker !== "kid" ? null : (S && S.kid) ? castOf(S.kid) : castOf(lsGet("tp_kid") || ED.cast[1].id);
    const bs = bestStars(), un = unlocked(), dy = dailyStage();
    const key = [wide, side | 0, st, bgId, kid && kid.id, coins(), bookGet().length, JSON.stringify(bs), un].join("|");
    if (key === last) return; last = key;
    bg.style.backgroundImage = `url(art/g/${bgId}.webp)`;
    if (!wide) return;
    const w = Math.min(side - 24, 260) + "px";
    L.style.left = R.style.right = Math.max(12, (side - parseFloat(w)) / 2) + "px"; L.style.width = R.style.width = w;
    L.innerHTML = `<div class="card"><div class="big">${stg.icon}</div><div class="nm">${stg.name}</div>${Math.floor(dy / 5) === st && !dailyDone() ? `<div style="color:#ffd84a;font-size:18px">${t("sideBonus")}</div>` : ""}</div>
      <div class="card dots">${STAGES.map((x, i) => `<div class="${i <= un ? "on" : ""}${i === st ? " cur" : ""}"><i>${i <= un ? x.icon : "🔒"}</i><s>${"★".repeat(bs[i] || 0)}${"☆".repeat(3 - (bs[i] || 0))}</s></div>`).join("")}</div>`;
    R.innerHTML = `${kid && kid.sticker ? `<div class="card"><img src="${kid.sticker}" alt=""><div class="nm">${kid.name}</div></div>` : ""}
      <div class="card"><div class="stat">${ED.coin.icon} ${coins()}</div><div class="stat">📒 ${bookGet().length} / ${STICKERS.length}</div></div>`;
  }
  // 양옆 빈 곳을 밀어도 무리가 움직인다(아이 손가락이 게임판 밖에 있어도)
  bg.addEventListener("pointerdown", ev => { if (!S || S.demo || S.resultShown) return; drag = { x: ev.clientX, tx: S.tx }; bg.setPointerCapture(ev.pointerId); });
  bg.addEventListener("pointermove", ev => { if (!drag || !S) return; S.lastMoveT = S.t; S.tx = drag.tx + (ev.clientX - drag.x) / scale / ZOOM / ROADPX * 1.3; });
  bg.addEventListener("pointerup", () => { drag = null; }); bg.addEventListener("pointercancel", () => { drag = null; });
  addEventListener("resize", () => { last = ""; upd(); });
  setInterval(upd, 700); setTimeout(upd, 50);
})();
// 12-23 단추 소리: 아이 단추 tap, 출발 go, 나머지(결과·상점·스티커북·판 고르기) press. 꺼진 단추는 click 이 오지 않는다
// 2차: 첫 탭 소리가 늦었다(손을 뗀 뒤에야 오디오를 켜고 파일을 풀어서). 단추에 손가락이 닿는 순간(pointerdown) 미리 켜 둔다 — 소리는 그대로 손을 뗄 때(click) 난다
wrap.addEventListener("pointerdown", ev => { if (AC || !ev.target.closest("button")) return; touched = true; audioInit(); if (AC && AC.state === "suspended") AC.resume(); }, true);
wrap.addEventListener("click", ev => { const b = ev.target.closest("button"); if (!b) return; if (b.matches(".kidbtn")) ui("tap", 0.6); else if (b.matches("#goBtn,#ageGo,[data-age]")) ui("go", 0.55); else ui("press", 0.6); });
// 12-25: 화면이 바뀌는 순간의 두 번째 탭이 새로 나타난 단추를 누르지 않게 잠깐 막는다(결과가 떠오를 때, 결과 → 처음 화면)
let tapLock = 0;
wrap.addEventListener("click", ev => { if (performance.now() < tapLock) { ev.stopPropagation(); ev.preventDefault(); } }, true);
$("again").addEventListener("click", () => start(S.age, S.kid));
$("next").addEventListener("click", () => { lsSet(KEY("lvlsel"), $("next").dataset.to || String(S.lvl + 1)); start(S.age, S.kid); });
// 판마다 제목(허브판 = 탱탱볼 대작전): 로고 글자를 한 자씩 다시 만든다
{ const ttl = ED.title || t("title"), h1 = document.querySelector(".logo h1"); if (h1) h1.style.fontSize = `min(${Math.min(EN ? 76 : 84, Math.floor(480 / (ttl.length * 0.6)))}px, var(--ttl, 999px))`; if (h1) h1.innerHTML = [...ttl].map(ch => ch === " " ? '<span class="sp"></span>' : `<span>${ch}</span>`).join(""); }
function renderMap() {
  const ul = unlockedL(), sl = selLevel(), sw = Math.floor(sl / 5), uw = Math.floor(ul / 5), bl = bestL(), ds = dailyDone() ? -1 : dailyStage();
  $("map").innerHTML = STAGES.map((st, i) => `${i ? "<b></b>" : ""}<button class="st${i > uw ? " lock" : ""}${i === sw ? " now" : ""}" data-st="${i}"><i>${i > uw ? "🔒" : st.icon}</i>${Math.floor(ds / 5) === i ? '<em class="daily">⭐</em>' : ""}${[0, 1, 2, 3, 4].every(k => (bl[i * 5 + k] || 0) >= 3) ? '<em class="crown">👑</em>' : ""}<small>${st.name}</small></button>`).join("");
  $("map").querySelectorAll(".st").forEach(btn => btn.addEventListener("click", () => {
    const i = +btn.dataset.st; if (i > uw) { btn.classList.remove("shake"); void btn.offsetWidth; btn.classList.add("shake"); return; }
    const lv = Math.min(ul, i * 5 + 4); lsSet(KEY("lvlsel"), String(lv)); renderMap(); newGame(7, true, lv); SFX.ding && SFX.ding(3);
  }));
  // 그 세계의 5판: 숫자 + 별, 5판째는 대장(왕관), 보너스 판엔 별 표시
  $("lvls").innerHTML = [0, 1, 2, 3, 4].map(k => { const li = sw * 5 + k, lock = li > ul, st = bl[li] || 0;
    return `<button class="lv${lock ? " lock" : ""}${li === sl ? " now" : ""}${k === 4 ? " boss" : ""}" data-lv="${li}"><b>${lock ? "🔒" : k === 4 ? "👑" : k + 1}</b><s>${lock ? "" : "★".repeat(st) + "☆".repeat(3 - st)}</s>${li === ds ? '<em>⭐</em>' : ""}</button>`; }).join("");
  $("lvls").querySelectorAll(".lv").forEach(btn => btn.addEventListener("click", () => {
    const li = +btn.dataset.lv; if (li > ul) { btn.classList.remove("shake"); void btn.offsetWidth; btn.classList.add("shake"); return; }
    lsSet(KEY("lvlsel"), String(li)); renderMap(); newGame(7, true, li); SFX.ding && SFX.ding(3);
  }));
  $("stTitle").textContent = `${STAGES[sw].title} · ${lvLabel(sl)}`;
  $("shopBtnN").textContent = `${ED.coin.icon} ${coins()}`;
}
function renderShop() {
  const o = ups(), c = coins();
  $("shopCoin").textContent = `${ED.coin.icon} ${c} ${ED.coin.name}`;
  $("shopList").innerHTML = UPS.map(u => {
    const l = o[u.id], full = l >= u.max, cost = UP_COST[l];
    return `<div class="up"><i>${u.icon}</i><div class="ut"><b>${u.name}</b><span>${"●".repeat(l)}${"○".repeat(u.max - l)}</span><small>${l ? u.desc(l) : t("notYet")}${full ? "" : ` → ${u.desc(l + 1)}`}</small></div>` +
      `<button data-up="${u.id}" ${full || c < cost ? "disabled" : ""}>${full ? t("max") : `${ED.coin.icon} ${cost}`}</button></div>`;
  }).join("");
  const own = accOwned(), on = accOn();
  $("accList").innerHTML = ACCS.map(a => { const has = own.includes(a.id), eq = on === a.id;
    return `<button class="acc${eq ? " on" : ""}" data-acc="${a.id}" ${!has && c < a.cost ? "disabled" : ""}><img src="art/g/acc_${a.id}.webp" alt=""><b>${a.name}</b><span>${eq ? t("wearing") : has ? t("wear") : `${ED.coin.icon} ${a.cost}`}</span></button>`; }).join("");
  $("accList").querySelectorAll("img").forEach(im => { im.onerror = () => { im.style.visibility = "hidden"; }; });
  $("accList").querySelectorAll("[data-acc]").forEach(b => b.addEventListener("click", () => {
    const id = b.dataset.acc, a = ACCS.find(x => x.id === id), own2 = accOwned();
    if (!own2.includes(id)) { if (coins() < a.cost) return; lsSet(KEY("coin"), String(coins() - a.cost)); own2.push(id); lsSet(KEY("accs"), JSON.stringify(own2)); }
    lsSet(KEY("acc"), accOn() === id ? "" : id);
    audioInit(); SFX.fanfare && SFX.fanfare(); renderShop(); renderMap();
  }));
  $("shopList").querySelectorAll("[data-up]").forEach(b => b.addEventListener("click", () => {
    const o2 = ups(), id = b.dataset.up, l = o2[id], cost = UP_COST[l];
    if (coins() < cost || l >= UPS.find(u => u.id === id).max) return;
    lsSet(KEY("coin"), String(coins() - cost)); o2[id] = l + 1; lsSet(KEY("ups"), JSON.stringify(o2));
    audioInit(); SFX.fanfare && SFX.fanfare(); renderShop(); renderMap();
  }));
}
$("shopBtn").addEventListener("click", () => { renderShop(); $("shop").classList.remove("hide"); });
$("shopClose").addEventListener("click", () => $("shop").classList.add("hide"));
function toTitle() { $("result").classList.add("hide"); $("menu").classList.remove("hide"); document.body.classList.add("title"); renderMap(); newGame(7, true); vbStrip(); setTimeout(() => vo("ask"), 700); }
$("menu").addEventListener("pointerdown", ev => { if (ev.target.closest("button")) return; touched = true; audioInit(); if (AC && AC.state === "suspended") AC.resume(); setTimeout(() => vo("ask"), 400); });
$("toMenu").addEventListener("click", () => { toTitle(); tapLock = performance.now() + 450; });
$("bookBtn").addEventListener("click", () => { renderBook(); $("book").classList.remove("hide"); });
$("bookClose").addEventListener("click", () => $("book").classList.add("hide"));
renderBook();

// ---------- 탱탱 배구 대회(12-24, 허브판만) ----------
// 대장전의 "피해라"를 뒤집은 "받아쳐라". 문(기존 생성기 spawnEv·판정 passGate 그대로)을 맞힌 뒤의 공만 힘 공 → 게이지가 차면 황금 스파이크 문 → 맞혀야 승리·컵.
// 코인·별·스티커·판 열림은 주지 않는다(showResult 를 거치지 않음). 저장은 새 키 tp_volley_v1 하나.
/* vb-rules:start — topping/tests/volley.test.js 가 이 구간만 떼어 검사한다 */
const VB_KEY = "tp_volley_v1";
// 컵마다 공이 다르다. plan: G = 문, 숫자 = 공 개수 / T 공 시간 배율 / w 받는 폭 배율 / side 떨어지는 자리(좌우 폭) / alt 좌우를 바꿀 확률 / mid 가운데 공 확률 / fast 7살부터 곱하는 공 시간(이때 고리도 0.92배, 5~6살은 그대로) / dbl 구간 마지막 2구 연달아
const VB_CUPS = [
  { max: 7, plan: ["G", 2, "G", 3, "G", 2, "G", 3], T: 1, w: 1, side: [0.42, 0.74], alt: 0.7, mid: 0.2 },
  { max: 7, plan: ["G", 2, "G", 3, "G", 2, "G", 3], T: 0.94, w: 1, side: [0.6, 0.82], alt: 0.6, mid: 0.1, fast: 0.86 },
  { max: 10, plan: ["G", 2, "G", 3, "G", 2, "G", 3], T: 0.94, w: 1, side: [0.5, 0.76], alt: 1, mid: 0, fast: 0.84 },
  { max: 10, plan: ["G", 2, "G", 3, "G", 2, "G", 3], T: 0.82, w: 0.96, side: [0.45, 0.78], alt: 0.75, mid: 0.12, fast: 0.84 },
  { max: 12, plan: ["G", 3, "G", 4, "G", 3, "G", 4], T: 0.84, w: 0.92, side: [0.45, 0.8], alt: 0.75, mid: 0.12, fast: 0.82, dbl: true },
];
const vbTune = a => a <= 5 ? { T: 1.7, w: 0.34, g: 3.4 } : a === 6 ? { T: 1.6, w: 0.32, g: 3.2 } : a <= 8 ? { T: 1.5, w: 0.3, g: 3.1 } : { T: 1.35, w: 0.27, g: 3.2 };   // 공 나는 시간·받는 폭·문이 오는 시간
const vbT = (age, c) => vbTune(age).T * c.T * (age >= 7 ? c.fast || 1 : 1);
const vbDay = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");   // 기기 날짜
function vbAll(raw) { try { const o = JSON.parse(raw); return o && typeof o === "object" && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } }
function vbRec(raw, kid) {   // 값이 없거나 깨져 있으면 빈 선반
  const r = vbAll(raw)[kid] || {}, n = v => Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
  return { cups: (Array.isArray(r.cups) ? r.cups : []).filter(x => /^\d{4}-\d\d-\d\d$/.test(x)).slice(0, 5), streak: n(r.streak), perf: n(r.perf), balls: n(r.balls) };
}
// 오늘 할 경기: 새 컵(fresh)은 앞 컵을 딴 날이 오늘이 아니어야. 아니면 마지막으로 딴 컵의 재경기
function vbToday(r, day) { const n = r.cups.length, fresh = n < 5 && r.cups[n - 1] !== day; return { cup: fresh ? n + 1 : n, fresh }; }
function vbSave(raw, kid, day, m) {   // 이긴 순간 한 번. m = { fresh, cup, streak, perf, balls }
  const all = vbAll(raw), r = vbRec(raw, kid), best = m.streak > r.streak || (m.streak === r.streak && m.perf > r.perf);
  if (m.fresh && r.cups.length === m.cup - 1) r.cups.push(day);
  r.perf = m.streak > r.streak ? m.perf : m.streak === r.streak ? Math.max(r.perf, m.perf) : r.perf;   // 완벽 수는 최고 연속 기록과 한 짝
  r.streak = Math.max(r.streak, m.streak); r.balls += m.balls;
  all[kid] = r; return { json: JSON.stringify(all), best, rec: r };
}
const vbAim = (c, side, rnd) => { const s = rnd() < c.alt ? -side : side; return { side: s, tx: s * (rnd() < c.mid ? 0.1 + rnd() * 0.15 : c.side[0] + rnd() * (c.side[1] - c.side[0])) }; };
const vbHelp = (v, d) => { v.help = Math.max(0, Math.min(3, v.help + d)); };   // 연달아 놓치면 고리를 넓히고 공을 느리게(최대 3단계), 다시 잘 받으면 한 단계씩 되돌림
const vbW = v => Math.min(0.6, v.w * (1 + 0.25 * v.help));
/* vb-rules:end */
Object.assign(I18N.ko, { vbTitle: "탱탱 배구 대회", vbNew: "NEW", vbGo: "도전!", vbHi: "배구왕 점보 볼!", vbHiCup: "{cup} 도전!", vbHiRe: "점점 빨라지는 재경기!", vbDemo: "공을 받아쳐요!", vbNice: "좋아, 그렇게!", vbTry: "연습 공! 초록 고리로 끌어요!", vbGate: "맞는 문 = 힘 공!", vbPow: "힘 충전!", vbHintPow: "초록 고리로! 힘 공을 받아쳐요!", vbHintNo: "힘이 없어요… 다음 문을 맞혀요!",
  vbHit: "퍽!", vbBlock: "막혔다!", vbMiss: "아깝다!", vbPerf: "완벽!", vbHelp: "고리가 커졌어요!", vbSpikeHint: "맞히면 황금 스파이크!", vbRetry: "다른 숫자로 다시!", vbSpike: "황금 스파이크!", vbWin: "이겼다!", vbRow: "힘 공 {n}연속",
  vbCups: ["동컵", "은컵", "금컵", "무지개컵", "왕관컵"], vbGot: "{cup}을 땄어요!", vbFlaw: "퍼펙트 경기!", vbEnd: "힘 공 최고 {b}번 연속 · 완벽 모두 {p}번", vbBest: "내 최고 기록!", vbTmr: "내일은 {cup}에 도전!", vbAllDone: "컵 5개를 다 모았어요!", vbSubToday: "오늘은 {cup}에 도전!", vbQuit: "그만할까요?", vbStay: "계속하기" });
Object.assign(I18N.en, { vbTitle: "Volley Cup", vbNew: "NEW", vbGo: "Go!", vbHi: "Jumbo Ball!", vbHiCup: "{cup} match!", vbHiRe: "Rematch: faster and faster!", vbDemo: "Bump it back!", vbNice: "Nice bump!", vbTry: "Practice! Drag to the green ring!", vbGate: "Right gate = power ball!", vbPow: "Power up!", vbHintPow: "To the green ring! Bump the power ball!", vbHintNo: "No power… get the next gate right!",
  vbHit: "POW!", vbBlock: "Blocked!", vbMiss: "So close!", vbPerf: "Perfect!", vbHelp: "Bigger ring!", vbSpikeHint: "Get it right for a golden spike!", vbRetry: "Try new numbers!", vbSpike: "Golden spike!", vbWin: "You win!", vbRow: "{n} power in a row",
  vbCups: ["Bronze Cup", "Silver Cup", "Gold Cup", "Rainbow Cup", "Crown Cup"], vbGot: "You won the {cup}!", vbFlaw: "Flawless game!", vbEnd: "Best run: {b} power balls · {p} perfect in all", vbBest: "New best!", vbTmr: "Tomorrow: {cup}!", vbAllDone: "All 5 cups collected!", vbSubToday: "Today: {cup}!", vbQuit: "Stop playing?", vbStay: "Keep going" });
const vbCupName = k => I18N[LANG].vbCups[k - 1];
const VB_FAR = 1150, VB_GZ = 950, VB_LZ = 60;   // 상대가 물러나는 거리·문이 나오는 거리·공이 떨어지는 자리(무리 한가운데)
const VB_STG = { id: "volley", ground: "#ecca9c", floor: ["#a9e4df", "#93d8d3", "#80ccc8"], side: "#d9b184", edge: "rgba(20,100,110,.45)", fog: [252, 224, 188], light: [255, 255, 255], sky: ["#6bcaff", "#a9e0ff"], props: [["volley_bird", 84], ["volley_ball", 46]] };
const vbShake = a => { if (!RM) shake(a); }, vbRe = {};   // vbRe: 오늘 이긴 뒤 재경기 횟수(창을 닫으면 처음부터)
let vbTrk = "";   // 전용 곡: "" 안 받음 / wait / ok / fail
function vbMusicLoad() { if (vbTrk || !AC) return; vbTrk = "wait"; fetch("audio/volley.mp3").then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => AC.decodeAudioData(b)).then(buf => { TRACK.volley = buf; vbTrk = "ok"; }).catch(() => { vbTrk = "fail"; }); }
function vbTrack() { return TRACK.volley ? "volley" : TRACK.boss ? "boss" : ""; }
function startVolley(age, kid) {
  const rec = vbRec(lsGet(VB_KEY), kid), td = vbToday(rec, vbDay(new Date())), C = VB_CUPS[td.cup - 1], re = td.fresh ? 0 : Math.min(4, vbRe[kid] || 0), tn = vbTune(age);
  start(age, kid); vbMusicLoad();
  Object.assign(S, { mode: "volley", stage: 3, ev: [], mech: {}, tut: false, super: false, daily: false, shields: 0, note: null, noteT: 0, speed: 0 });
  S.vb = { ph: "intro", t: 0, C, ...td, max: C.max, first: !rec.cups.length, step: 0, left: 0, serveT: 0, gauge: 0, power: false, bz: 1500, tz: BOSS_Z, bx: 0, pose: "", poseT: 0, pop: 0, ball: null, out: null,
    streak: 0, best: 0, perf: 0, caught: 0, thrown: 0, wrong: 0, missed: 0, missRow: 0, okRow: 0, help: 0, tries: 0, side: Math.random() < 0.5 ? 1 : -1, hint: "", gaugeFx: 0, dribT: 0, g: tn.g, w: tn.w * C.w * (C.fast && age >= 7 ? 0.92 : 1), T: Math.max(0.85, vbT(age, C) * Math.pow(0.94, re)) };
  banner(t(td.fresh ? "vbHiCup" : "vbHiRe", { cup: vbCupName(td.cup) }), "#fb923c"); updateMusicLayers(); vbUI("exit");
}
const vbPos = () => proj(S.vb.bx, S.vb.bz);
function vbNext() {
  const v = S.vb, P = v.C.plan; v.t = 0;
  if (v.gauge >= v.max) return vbGate(true);
  const extra = v.step >= P.length, k = extra ? (v.step - P.length) % 2 ? "S" : "G" : P[v.step]; v.step++;   // 모자라면 [문 1 + 느린 공 1] 보충
  if (k === "G") return vbGate(false, extra);
  v.ph = "rally"; v.slow = k === "S"; v.left = v.slow || !v.power ? 1 : k; v.serveT = 0.5; v.hint = t(v.power ? "vbHintPow" : "vbHintNo");   // 틀린 뒤의 힘 없는 공은 1개만
}
function vbGate(spike, near) {
  const v = S.vb, z = near ? VB_GZ * 0.6 : VB_GZ, e = { type: "gate", p: S.d + z, done: false, spike, cardZ: SPAWN };
  v.ph = "gate"; v.bub = true; v.t = 0; v.tz = VB_FAR; v.power = false; v.dribT = 0.9; S.ev = [e]; spawnEv(e);
  const two = e.opts.some(o => o.steps); S.speed = z / (v.g * (near ? 0.85 : 1) + (two ? 2 : 0)); v.hint = t(spike ? "vbSpikeHint" : "vbGate"); kp(spike ? "sparkle" : "whoosh", 0.45);   // 두 단계 계산 문은 2초 더(암산할 시간)
}
function vbServe() {
  const v = S.vb, demo = v.ph === "demo", prac = v.ph === "prac"; let tx = S.cx; S.miss = null; v.bub = false;   // 오답 카드는 공을 던질 때 지운다
  if (prac) { v.side = S.cx > 0 ? -1 : 1; tx = v.side * 0.5; }
  else if (!demo) { ({ side: v.side, tx } = vbAim(v.C, v.side, Math.random)); v.thrown++; v.left--; }
  v.ball = { tx, fx: v.bx, fz: v.bz, t: 0, T: demo ? 1.4 : v.T * (1 + 0.12 * v.help) * (v.slow || prac ? 1.15 : 1), st: "in", demo, prac, power: !prac && v.power, w: Math.min(0.6, vbW(v) * (prac ? 1.15 : 1)), pts: v.slow ? 2 : 1 };
  v.pose = ""; v.pop = 1; kp("bat", 0.45); SFX.whoosh();
}
function vbLand(b) {
  const v = S.vb; if (b.demo) b.tx = S.cx;
  const p = proj(b.tx, VB_LZ), dx = Math.abs(S.cx - b.tx);
  if (b.demo || dx < b.w) {
    b.st = "ret"; b.t = 0; b.perf = b.power && dx < v.w * 0.36;
    if (!b.demo && !b.prac) { v.caught++; v.missRow = 0; if (++v.okRow >= 3 && v.help) { v.okRow = 0; vbHelp(v, -1); } if (b.power) { v.streak++; v.best = Math.max(v.best, v.streak); if (b.perf) v.perf++; } }
    for (const d of S.dogs) if (!d.y) d.vy = rand(1.4, 2.2) * (b.power ? 1.35 : 1);
    kp("kickball", 0.7, { rate: 1 + Math.min(0.4, v.streak * 0.05) }); if (KIT && AC) KIT.note(660 * Math.pow(2, Math.min(12, v.streak * 1.5) / 12), { vol: 0.35, kind: "bell" });
    ring(p.x, p.y - 50, b.power ? "#fde047" : "#ffffff", b.power ? 240 : 170, 0.4, 14); burst(p.x, p.y - 60, b.power ? 26 : 12, b.power ? ["#fde047", "#fff", "#fb923c"] : ["#fff", "#bbf7d0"], 6, 0.5, "star"); vbShake(0.15); vib(25);
    if (b.perf) { text(t("vbPerf"), clamp(p.x, W * 0.28, W * 0.72), p.y - 230, 66, "#fde047", 0.8, -50); kp("star", 0.5, { rate: 1.1 }); ring(p.x, p.y - 50, "rainbow", 330, 0.55, 20); burst(p.x, p.y - 60, 24, ["#fde047", "#fff", "#f472b6"], 9, 0.7, "star"); }
  } else {
    b.st = "miss"; b.t = 0; b.dir = b.tx < S.cx ? -1 : 1; kp("thud", 0.6); kp("ooh", 0.35);
    if (!b.prac) { v.streak = 0; v.okRow = 0; v.missed++; if (++v.missRow >= 2) { v.missRow = 0; if (v.help < 3) { vbHelp(v, 1); v.helpMsg = true; } } }
    text(t("vbMiss"), clamp(p.x, W * 0.2, W * 0.8), p.y - 90, 42, "#cbd5e1", 0.9); burst(p.x, p.y, 10, ["#e7e5e4", "#a8a29e"], 3, 0.5);
  }
}
function vbArrive(b) {
  const v = S.vb, p = vbPos(), y = p.y - 200 * p.s;
  if (b.power || b.demo) {
    v.pose = "hit"; v.poseT = 0.75; v.pop = 1; S.hitstop = b.perf ? 0.13 : 0.09; kp("hitbig", 0.75); vbShake(b.perf ? 0.6 : 0.45); vib(50);
    ring(p.x, y, b.demo ? "#ffffff" : "rainbow", b.perf ? 420 : 330, 0.55, 22); burst(p.x, y, b.perf ? 60 : 40, ["#fde047", "#fff", "#fb923c", "#f43f5e"], b.perf ? 12 : 9, 0.8, "star");
    if (b.demo) banner(t("vbDemo"), "#86efac");
    else { v.gauge = Math.min(v.max, v.gauge + b.pts); v.gaugeFx = 0.5; text(t("vbHit"), p.x, y - 40, 76, "#fde047", 0.8); SFX.ding(Math.min(14, v.gauge * 2)); if (v.gauge >= v.max) { kp("levelup", 0.6); v.left = 0; } }
  } else {
    v.pop = 0.6; kp("block", 0.7); v.out = { x: p.x, y, vx: (p.x > W / 2 ? 1 : -1) * 330, vy: -420, t: 0.9 };
    ring(p.x, y, "#94a3b8", 120, 0.3, 8); if (b.prac) text(t("vbNice"), W / 2, p.y + 40, 60, "#86efac", 0.9); else text(t("vbBlock"), p.x, y - 40, 44, "#cbd5e1", 0.8);
  }
}
function updateVolley(dt) {
  const v = S.vb, b = v.ball; if (v.pause) return; v.t += dt; music.duck = v.ph === "gate" ? 0.75 : 1;
  v.poseT -= dt; if (v.poseT <= 0 && v.pose === "hit") v.pose = "";
  v.pop = Math.max(0, v.pop - dt * 4); v.gaugeFx = Math.max(0, v.gaugeFx - dt);
  v.bz += (v.tz - v.bz) * Math.min(1, dt * 5); v.bx += (Math.sin(S.t * 1.1) * 0.22 - v.bx) * Math.min(1, dt * 3);
  if (v.out) { const o = v.out; o.t -= dt; o.vy += 1300 * dt; o.x += o.vx * dt; o.y += o.vy * dt; if (o.t <= 0) v.out = null; }
  S.d += S.speed * dt;
  if (b) {
    b.t += dt; if (b.demo && b.st === "in") b.tx = S.cx;
    if (b.st === "in" && b.t >= b.T) vbLand(b);
    else if (b.st === "ret" && b.t >= 0.42) { v.ball = null; vbArrive(b); }
    else if (b.st === "miss" && b.t >= 0.6) v.ball = null;
  }
  if (v.helpMsg && !v.ball) { v.helpMsg = false; banner(t("vbHelp"), "#86efac"); kp("sparkle", 0.4); }
  if (v.power && v.ph === "rally" && !RM && (v.dustT = (v.dustT || 0) - dt) <= 0) { v.dustT = 0.12; const p = proj(S.cx + rand(-0.3, 0.3), rand(0, 90)); S.parts.push({ kind: "star", x: p.x, y: p.y - 20, vx: 0, vy: -90, g: -120, life: 0.6, max: 0.6, col: "#fde047", r: rand(5, 9), rot: 0, vr: 3 }); }
  if (v.ph === "intro") { if (v.t > 0.6 && !v.wh) { v.wh = true; kp("whistle", 0.5); }   // 첫 탭 직후엔 소리 파일이 아직 안 풀려 조금 뒤에
    if (v.t > 1) { v.t = 0; v.hint = t("vbTry"); if (v.first) { v.ph = "demo"; v.hint = ""; vbServe(); } else v.ph = "prac"; } }   // 시연은 첫 컵을 딸 때까지만
  else if (v.ph === "demo") { if (!v.ball && v.t > 0.9) { v.ph = "prac"; v.t = v.first ? -0.15 : 0; v.hint = t("vbTry"); } }
  else if (v.ph === "prac") {   // 연습 공 1개(게이지와 무관). 놓치면 한 번만 더
    if (!v.ball && v.t > 0.3) { if (!v.tries || (v.tries === 1 && !v.pracOk)) { v.tries++; vbServe(); } else { v.hint = ""; vbWait(0.25); } }
    else if (v.ball && v.ball.st === "ret") v.pracOk = true;
    if (v.ball) v.t = 0;
  }
  else if (v.ph === "wait") { if (v.t >= v.waitT) v.then ? v.then() : vbNext(); }
  else if (v.ph === "rally") {
    if (!v.ball) {
      if (v.left <= 0) return vbWait(v.gauge >= v.max ? 0.7 : 0.2);
      v.serveT -= dt; if (v.serveT < 0.35 && v.pose !== "hit") v.pose = "wind";
      if (v.serveT <= 0) { vbServe(); v.serveT = v.C.dbl && v.left === 1 ? 0.12 : 0.5; }   // 왕관컵: 구간 마지막 2구는 연달아
    }
  } else if (v.ph === "gate") {
    const e = S.ev[0]; v.dribT -= dt; if (v.dribT <= 0) { v.dribT = 0.9; kp("dribble", 0.3); }
    if (e.p - S.d <= 0) {
      if (S.streak % 5 === 4) S.streak++;   // 5연속 토핑 폭풍은 달리기 판 전용
      const ok = passGate(e); S.texts = S.texts.filter(x => x.size !== 28);   // '+점' 글자는 이 놀이에 없음
      S.speed = 0; if (!ok) { v.wrong++; v.streak = 0; }
      if (e.spike) { if (ok) vbSpike(); else { v.hint = t("vbRetry"); vbWait(1.4, () => vbGate(true)); } return; }
      v.tz = BOSS_Z; v.power = ok; v.hint = t(ok ? "vbHintPow" : "vbHintNo");
      if (ok) { banner(t("vbPow"), "#fde047"); kp("charge", 0.5); const p = proj(S.cx, 40); ring(p.x, p.y - 40, "#fde047", 300, 0.6, 20); }
      vbWait(ok ? 0.35 : 1.1);   // 틀렸을 때는 정답 카드를 읽을 시간
    }
  } else if (v.ph === "spike") {
    const T = v.t, pr = v.pt; v.pt = T;
    if (pr < 1.05 && T >= 1.05) {
      const p = vbPos(), y = p.y - 190 * p.s; v.pose = "dizzy"; v.poseT = 99; v.pop = 1; v.gauge = v.max;
      S.hitstop = 0.14; S.slow = 0.3; S.slowT = 0.8; SFX.boom(); kp("hitbig", 0.7); vbShake(1); vib(150); if (!RM) flash("#fb923c", 0.3);
      for (let i = 0; i < (RM ? 1 : 2 + Math.min(4, v.best >> 1)); i++) ring(p.x, y, i % 2 ? "#fde047" : "rainbow", 260 + i * 110, 0.9 + i * 0.12, 22);   // 힘 공을 이어 칠수록 큰 스파이크(판정과 무관)
      burst(p.x, y, RM ? 30 : 70 + v.best * 8, ["#fde047", "#fb923c", "#f43f5e", "#22c55e", "#fff"], 13, 1.5, "star");
    }
    if (pr < 1.75 && T >= 1.75) { banner(t("vbWin"), "#facc15"); kp("winbig", 0.7); kp("cheer", 0.5); confetti(RM ? 30 : 150); for (const d of S.dogs) d.vy = rand(2, 4); }
    if (T >= 3.1) { v.ph = "done"; v.t = 0; S.bannerT = 0; if (!RM) confetti(60); vbUI("end"); }
  }
}
function vbWait(sec, then) { const v = S.vb; v.ph = "wait"; v.t = 0; v.waitT = sec; v.then = then || null; }
function vbSpike() {
  const v = S.vb;
  const r = vbSave(lsGet(VB_KEY), S.kid, vbDay(new Date()), { fresh: v.fresh, cup: v.cup, streak: v.best, perf: v.perf, balls: v.caught }); lsSet(VB_KEY, r.json);   // 이긴 순간 먼저 저장하고 연출
  v.res = r; vbRe[S.kid] = v.fresh ? 1 : (vbRe[S.kid] || 0) + 1; vbUI("");
  v.ph = "spike"; v.bub = false; v.t = v.pt = 0; v.tz = BOSS_Z; v.hint = ""; v.power = false; banner(t("vbSpike"), "#fde047"); SFX.mult(); kp("whooshbig", 0.5); music.layers = 4;
  for (const d of S.dogs) d.vy = rand(4, 6);
  try { const n = castOf(S.kid).voice; if (n && window.KidVoices) KidVoices.shout(n, AC ? { ctx: AC, out: master, force: true, reason: "ult" } : { force: true, reason: "ult" }); } catch (e) {}
}
const vbShelf = (r, now, slam) => VB_CUPS.map((_, i) => `<i class="${i < r.cups.length ? "own" : i === now ? "now" : ""}${i === slam ? " slam" : ""}"><img src="art/g/volley_cup_${i + 1}.webp" alt="" onerror="this.style.visibility='hidden'"></i>`).join("");
// 단추 층: exit = 경기 중 ✕ / ask = 그만할까요 / end = 끝 화면 / "" = 없음
function vbUI(k) {
  for (const id of ["vbExit", "vbAsk", "vbEnd"]) $(id).classList.toggle("hide", id !== { exit: "vbExit", ask: "vbAsk", end: "vbEnd" }[k]);
  if (k === "ask" || k === "end") vbGuard($(k === "ask" ? "vbAsk" : "vbEnd"));
  if (k !== "end") return;
  const v = S.vb, r = v.res.rec, n = r.cups.length, nx = n < 5 ? t("vbTmr", { cup: vbCupName(n + 1) }) : t("vbAllDone"), flaw = !v.wrong && !v.missed;
  $("vbEndH").textContent = v.fresh ? t("vbGot", { cup: vbCupName(v.cup) }) : t(flaw ? "vbFlaw" : "vbWin");
  $("vbEndT").innerHTML = t("vbEnd", { b: v.best, p: v.perf }) + (v.fresh && flaw || v.res.best ? `<br><b>${v.fresh && flaw ? t("vbFlaw") + " " : ""}${v.res.best ? t("vbBest") : ""}</b>` : "");
  $("vbEndS").innerHTML = vbShelf(r, n, v.fresh ? v.cup - 1 : -1); $("vbEndN").textContent = nx; if (v.fresh) kp("medal", 0.6);
}
function vbGuard(el) { el.style.pointerEvents = "none"; setTimeout(() => { el.style.pointerEvents = ""; }, 550); }   // 같은 자리를 두 번 눌러 새로 뜬 단추까지 눌리지 않게
function vbHome() { vbUI(""); toTitle(); vbGuard($("menu")); }
function vbStrip() {   // 첫 화면 띠: 고른 아이의 컵 선반
  const b = $("vbBtn"); if (!b) return;
  const r = vbRec(lsGet(VB_KEY), lsGet("tp_kid") || pickKid), td = vbToday(r, vbDay(new Date())), n = r.cups.length;
  b.querySelector("small").textContent = n >= 5 ? t("vbAllDone") : td.fresh ? t("vbSubToday", { cup: vbCupName(td.cup) }) : t("vbTmr", { cup: vbCupName(n + 1) });
  b.querySelector(".shelf").innerHTML = vbShelf(r, td.fresh ? n : -1, -1);
  const em = b.querySelector("em"); em.textContent = t(n ? "vbGo" : "vbNew"); em.classList.toggle("hide", !!n && !td.fresh);
}
// 그리기: 코트 → 네트·상대 → 고리 → 무리 → 공
function vbQuad(x0, x1, z0, z1) { const a = proj(x0, z1), b = proj(x1, z1), c = proj(x1, z0), d = proj(x0, z0); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath(); ctx.fill(); }
function drawVbFloor() {
  const v = S.vb, far = v.bz + 260;
  ctx.fillStyle = "rgba(247,166,92,.86)"; vbQuad(-1.02, 1.02, -150, far);
  ctx.fillStyle = "rgba(255,255,255,.92)"; vbQuad(-1.05, -1.0, -150, far); vbQuad(1.0, 1.05, -150, far); vbQuad(-1.05, 1.05, far - 14, far + 8);
  if (v.power && v.ph !== "gate") { const p = proj(S.cx, 50), r = 190 + Math.sin(S.t * 9) * 14, g = ctx.createRadialGradient(p.x, p.y, 10, p.x, p.y, r); g.addColorStop(0, "rgba(253,224,71,.95)"); g.addColorStop(1, "rgba(253,224,71,0)"); ctx.save(); ctx.translate(0, p.y * 0.55); ctx.scale(1, 0.45); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fill(); ctx.restore(); }
  const b = v.ball; if (!b || b.st !== "in") return;
  const p = proj(b.tx, VB_LZ), rx = b.w * ROADPX * p.s, on = b.demo || Math.abs(S.cx - b.tx) < b.w;
  ctx.fillStyle = on ? "rgba(34,197,94,.85)" : "rgba(34,197,94,.5)"; ctx.beginPath(); ctx.ellipse(p.x, p.y, rx, rx * 0.4, 0, 0, 7); ctx.fill();
  if (b.power) { ctx.fillStyle = "rgba(253,224,71,.9)"; ctx.beginPath(); ctx.ellipse(p.x, p.y, v.w * 0.36 * ROADPX * p.s, v.w * 0.145 * ROADPX * p.s, 0, 0, 7); ctx.fill(); }   // 한가운데 = 완벽
}
function drawVbRing() {   // 무리 위에도 보이는 고리 테두리 + 줄어드는 시간 고리
  const v = S.vb, b = v.ball; if (!b || b.st !== "in") return;
  const p = proj(b.tx, VB_LZ), k = Math.min(1, b.t / b.T), rx = b.w * ROADPX * p.s, q = 1 + (1 - k) * 1.1;
  ctx.lineWidth = 11; ctx.strokeStyle = "#14532d"; ctx.beginPath(); ctx.ellipse(p.x, p.y, rx, rx * 0.4, 0, 0, 7); ctx.stroke();
  ctx.lineWidth = 6; ctx.strokeStyle = "#4ade80"; ctx.stroke();
  ctx.lineWidth = 5; ctx.strokeStyle = "rgba(255,255,255,.95)"; ctx.beginPath(); ctx.ellipse(p.x, p.y, rx * q, rx * 0.4 * q, 0, 0, 7); ctx.stroke();
  if (!b.demo && (b.prac || (v.first && v.thrown <= 4)) && Math.abs(S.cx - b.tx) >= b.w) drawIco("hand", p.x + 8, p.y - 30 + Math.sin(S.t * 10) * 8, 70);
}
function vbBall(x, y, d, gold, rot) {
  if (gold) { const g = ctx.createRadialGradient(x, y, d * 0.2, x, y, d); g.addColorStop(0, "rgba(253,224,71,.95)"); g.addColorStop(1, "rgba(251,146,60,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, d, 0, 7); ctx.fill(); }
  const im = ART.volley_ball; if (!im) return drawBall(x, y, d / 2, 180, rot, 0, 3);
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.drawImage(im, -d / 2, -d / 2 * im.height / im.width, d, d * im.height / im.width); ctx.restore();
}
function drawVbBoss() {
  const v = S.vb, p = vbPos(), s = p.s * 1.25, sq = v.pop * 0.12, wind = v.pose === "wind", im = ART[v.pose === "hit" ? "volley_boss_hit" : v.pose === "dizzy" ? "volley_boss_dizzy" : "volley_boss"] || ART.ball_big;
  ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.beginPath(); ctx.ellipse(p.x, p.y, 120 * s, 26 * s, 0, 0, 7); ctx.fill();
  const hop = v.ph === "gate" ? Math.abs(Math.sin(S.t * 7)) * 26 * s : v.pose === "dizzy" ? 0 : wind ? 24 * s : Math.abs(Math.sin(S.t * 3)) * 10 * s;
  ctx.save(); ctx.translate(p.x + (v.pose === "hit" && !RM ? rand(-5, 5) : 0), p.y - hop); if (v.pose === "dizzy") ctx.rotate(Math.sin(S.t * 5) * 0.09); ctx.scale(1 + sq - (wind ? 0.05 : 0), 1 - sq + (wind ? 0.07 : 0)); drawFit(im, 0, 8 * s, 360 * s); ctx.restore();
  if (v.ph === "gate") { const h = Math.abs(Math.sin((0.9 - v.dribT) / 0.9 * Math.PI)); vbBall(p.x + 190 * s, p.y - 40 * s - h * 150 * s, 90 * s, false, S.t * 3); }
  else if (v.ph === "rally" && !v.ball && v.left > 0 && v.pose !== "hit") vbBall(p.x - 60 * s, p.y - hop - 385 * s, 95 * s, false, S.t * 4);
}
function drawVbNet() {
  const v = S.vb, z = v.bz - 170, a = proj(-1.12, z), b = proj(1.12, z), im = ART.volley_net; if (!im) return;
  const w = b.x - a.x, h = w * im.height / im.width; ctx.drawImage(im, a.x, a.y - h, w, h);
}
function drawVbBalls() {
  const v = S.vb, b = v.ball;
  if (v.out) vbBall(v.out.x, v.out.y, 58, false, S.t * 14);
  if (b) {
    const bp = vbPos();
    if (b.st === "in") { const k = Math.min(1, b.t / b.T), p = proj(b.fx + (b.tx - b.fx) * k, b.fz + (VB_LZ - b.fz) * k), y = p.y - Math.sin(k * Math.PI) * 230 * p.s - (200 * (1 - k) + 60 * k) * p.s;
      ctx.fillStyle = "rgba(0,0,0,.22)"; ctx.beginPath(); ctx.ellipse(p.x, p.y, 40 * p.s, 13 * p.s, 0, 0, 7); ctx.fill(); vbBall(p.x, y, 112 * p.s, b.power, S.t * 8); }
    else if (b.st === "ret") { const k = Math.min(1, b.t / 0.42), a = proj(b.tx, VB_LZ), ey = bp.y - 200 * bp.s, ay = a.y - 90;
      for (let i = b.power ? 4 : 0; i >= 0; i--) { const q = Math.max(0, k - i * 0.07), d = (112 * (1 - q) + 62 * q) * (b.perf ? 1.5 : b.power ? 1.25 : 1); ctx.globalAlpha = i ? 0.35 - i * 0.06 : 1; vbBall(a.x + (bp.x - a.x) * q, ay + (ey - ay) * q - Math.sin(q * Math.PI) * 130, d, b.power, S.t * 16); } ctx.globalAlpha = 1; }
    else { const k = b.t / 0.6, a = proj(b.tx, VB_LZ); ctx.globalAlpha = 1 - k * 0.6; vbBall(a.x + b.dir * k * 190, a.y - 40 - Math.abs(Math.sin(k * Math.PI * 1.5)) * 130 * (1 - k * 0.5) + k * 90, 112, false, b.dir * k * 9); ctx.globalAlpha = 1; }
  }
  if (v.ph === "spike" && v.t < 1.05) {
    const T = v.t, a = proj(S.cx, 60), bp = vbPos(), up = Math.min(1, T / 0.65), k = clamp((T - 0.72) / 0.33, 0, 1), top = HOR + 40, x = a.x + (bp.x - a.x) * k, y = T < 0.72 ? a.y - 150 + (top - a.y + 150) * (1 - (1 - up) * (1 - up)) : top + (bp.y - 170 * bp.s - top) * k;
    for (let i = 3; i > 0; i--) { const q = Math.max(0, k - i * 0.12); if (k > 0) { ctx.globalAlpha = 0.22; vbBall(a.x + (bp.x - a.x) * q, top + (bp.y - 170 * bp.s - top) * q, 190, true, 0); } } ctx.globalAlpha = 1;
    vbBall(x, y, 190 + 30 * Math.sin(T * 30), true, T * 14);
  }
  if (v.ph === "intro" && v.fresh && ART[`volley_cup_${v.cup}`]) drawFit(ART[`volley_cup_${v.cup}`], W / 2, HOR + 380, 180 * Math.min(1, v.t * 5));   // 오늘 노리는 컵
  if (v.ph !== "spike" && v.ph !== "done") return;
  // 이긴 아이. 끝 화면에서는 왼쪽 위로 옮기고 오른쪽에 딴 컵
  const done = v.ph === "done", m = done ? Math.min(1, v.t * 3) : 0, cup = done && v.fresh && ART[`volley_cup_${v.cup}`], im = ART[`${S.kid}_cheer`], k = done ? 1 : Math.min(1, v.t * 5), y0 = CROWD_Y + 6 + (H * 0.57 - CROWD_Y) * m, x0 = W / 2 - (cup ? 130 * m : 0);
  if (im) { const hop = Math.abs(Math.sin(S.t * 6)) * 22; ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.beginPath(); ctx.ellipse(x0, y0, 80, 18, 0, 0, 7); ctx.fill(); drawFit(im, x0, y0 + 4 - hop, 270 * (0.5 + 0.5 * k)); }
  if (cup) { const x = W / 2 + 130, y = y0 - 110, z = 210 * m * (1 + Math.sin(S.t * 4) * 0.03), g = ctx.createRadialGradient(x, y, 20, x, y, 190); g.addColorStop(0, "rgba(255,247,173,.95)"); g.addColorStop(1, "rgba(253,224,71,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 190, 0, 7); ctx.fill(); drawFit(cup, x, y + z / 2, z); }
}
function drawVbHUD() {   // drawHUD 안, 위쪽 줄 좌표(UIS 배율)
  const v = S.vb, n = v.max, st = Math.min(34, (W - 140) / n, W > 700 ? 300 / n : 99), bw = n * st + 74, x0 = (W - bw) / 2, y0 = W > 700 ? 20 : 78, yc = y0 + 21;   // 가로 화면: 식 카드와 겹치지 않게 맨 위 가운데
  panel(x0, y0, bw, 42, 21, { top: "#5b2a12", bot: "#2a1005" });
  if (ART.volley_boss) drawFit(ART.volley_boss, x0 + 30, y0 + 46, 56);
  for (let i = 0; i < n; i++) { const x = x0 + 60 + st / 2 + i * st, on = i < v.gauge, fx = on && i === v.gauge - 1 ? 1 + v.gaugeFx * 1.4 : 1;
    if (on) vbBall(x, yc, Math.min(27, st * 0.85) * fx, fx > 1 || v.gauge >= n, 0); else { ctx.fillStyle = "rgba(255,255,255,.16)"; ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, yc, Math.min(11, st * 0.34), 0, 7); ctx.fill(); ctx.stroke(); } }
  if (v.streak >= 2 && v.ph !== "gate" && v.ph !== "done") { panel(W - 14 - 170, 15, 170, 54, 27); gtext(t("vbRow", { n: v.streak }), W - 99, 43, 25, { font: FONT, c1: "#fff", c2: "#dcfce7", c3: "#86efac", max: 150 }); }
}
function drawVbHint() { const v = S.vb; if (!v.hint || v.ph === "spike" || v.ph === "done") return; const w = Math.min(W - 40, 480) * UIS, y = H - 34 * UIS; if (w > W - 30) return; ctx.save(); ctx.translate(W / 2, y); ctx.scale(UIS, UIS); const pw = w / UIS; panel(-pw / 2, -23, pw, 46, 23); gtext(v.hint, 0, 1, 25, { font: FONT, c1: "#fffbe0", c2: "#ffe066", c3: "#ffb703", max: pw - 30 }); ctx.restore(); }
if (ED.id === "hub") {
  ["bg_volley", "volley_boss", "volley_boss_hit", "volley_boss_dizzy", "volley_ball", "volley_net", "volley_bird", ...VB_CUPS.map((_, i) => `volley_cup_${i + 1}`)].forEach(n => loadArt(n));
  const b = document.createElement("button"); b.id = "vbBtn"; b.className = "vbbtn";
  b.innerHTML = `<img class="jb" src="art/g/volley_boss.webp" alt=""><span class="vt"><b>${t("vbTitle")}</b><small></small></span><span class="shelf"></span><em></em>`;
  b.querySelector(".jb").onerror = e => { e.target.style.visibility = "hidden"; };
  document.querySelector("#menu .bottom").prepend(b);
  b.addEventListener("click", () => { const c = castOf(lsGet("tp_kid") || pickKid); startVolley(c.age, c.id); });
  document.querySelector(".ages").addEventListener("click", vbStrip);   // 아이를 바꾸면 그 아이 선반
  document.addEventListener("visibilitychange", () => { if (!document.hidden) vbStrip(); });   // 켜 둔 채 날이 바뀌었을 때
  const box = document.createElement("div");
  box.innerHTML = `<button id="vbExit" class="vbexit hide" aria-label="${t("home")}">✕</button>
    <div id="vbAsk" class="ov hide"><h2>${t("vbQuit")}</h2><div class="row"><button id="vbStay">${t("vbStay")}</button><button id="vbQuit" class="vbhome">${t("home")}</button></div></div>
    <div id="vbEnd" class="ov hide"><h2 id="vbEndH"></h2><div class="vbpanel"><div id="vbEndS" class="shelf"></div><div id="vbEndT"></div><div id="vbEndN"></div></div><div class="row"><button id="vbAgain" class="nextbtn">${t("again")}</button><button id="vbHome" class="vbhome">${t("home")}</button></div></div>`;
  wrap.append(...box.children);
  $("vbExit").addEventListener("click", () => { S.vb.pause = true; vbUI("ask"); });
  $("vbStay").addEventListener("click", () => { S.vb.pause = false; vbUI("exit"); });
  $("vbQuit").addEventListener("click", vbHome); $("vbHome").addEventListener("click", vbHome);
  $("vbAgain").addEventListener("click", () => startVolley(S.age, S.kid));
}

// ---------- 루프 ----------
let last = performance.now();
const TS = +(Q.get("speed") || 1);
function frame(now) {
  let dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (S) {
    if (S.hitstop > 0) { S.hitstop -= dt; dt = 0; }
    if (S.slowT > 0) { S.slowT -= dt; dt *= S.slow; }
    dt *= TS;
    const n = TS > 1 ? Math.ceil(TS) : 1;
    for (let i = 0; i < n; i++) if (dt > 0) update(dt / n);
  }
  musicTick();
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
if (Q.get("age")) start(+Q.get("age")); else toTitle();
// 점검용 구간 시간 재기(?qa=1 일 때만)
if (QA) { window.__PROF = {}; const W_ = (n, f) => function (...a) { const t = performance.now(); try { return f.apply(this, a); } finally { const d = performance.now() - t; const o = __PROF[n] || (__PROF[n] = { n: 0, max: 0, sum: 0, arg: "" }); o.n++; o.sum += d; if (d > o.max) { o.max = d; o.arg = String(a[0]).slice(0, 30); } } };
  render = W_("render", render); drawParts = W_("drawParts", drawParts); drawHUD = W_("drawHUD", drawHUD); drawDogs = W_("drawDogs", drawDogs); drawGate = W_("drawGate", drawGate); drawTable = W_("drawTable", drawTable); drawBG = W_("drawBG", drawBG); drawSwarm = W_("drawSwarm", drawSwarm); drawBoss = W_("drawBoss", drawBoss); drawRescue = W_("drawRescue", drawRescue); drawTutorial = W_("drawTutorial", drawTutorial); gtSprite = W_("gtSprite", gtSprite); drawFit = W_("drawFit", drawFit); panel = W_("panel", panel); update = W_("update", update); }
if (QA) window.__TP_API = {
  get music() { return { ac: AC ? AC.state : "none", name: trackName, loopEnd: trackSrc ? trackSrc.loopEnd : null, tracks: Object.keys(TRACK) }; },
  vo: () => ({ loaded: Object.keys(VOB).length, count: Object.assign({}, voCount), ac: AC && AC.state }),
  start, startVolley, get S() { return S; }, fireUlt, STAGES, ups, coins, unlocked, renderMap, genPair, genTarget, applyOp, rescue,
  step(dt) { if (S.hitstop > 0) S.hitstop -= dt; else update(dt); },   // 그리지 않고 한 칸(자동 플레이 통계용)
  sim(sec) { const n = Math.round(sec * 60); for (let i = 0; i < n && S; i++) { if (S.hitstop > 0) { S.hitstop -= 1 / 60; continue; } update(1 / 60); } render(); },
};
})();
