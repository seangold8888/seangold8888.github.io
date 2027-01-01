// 토핑 대행진 — 저녁 식탁 90초 시험판 (프로토타입, 단일 파일)
(() => {
"use strict";
const parade = window.ZParade;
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
  const root = document.documentElement;
  const width = root.clientWidth || innerWidth, height = root.clientHeight || innerHeight;
  const a = width / Math.max(1, height);
  if (a < 540 / 960) { W = 540; H = Math.round(Math.min(1280, 540 / a)); }
  else { H = 960; W = Math.round(Math.min(1800, 960 * a)); }
  HOR = Math.round(300 + (H - 960) * 0.45); CROWD_Y = H - 170;
  ZOOM = W > 760 ? Math.min(1.32, W / 1050) : 1; UIS = W > 760 ? 1.3 : 1;   // 가로(패드): 위쪽 글자·판도 1.3배
  VHOR = ZC - (ZC - HOR) * ZOOM;   // 보이는 지평선 (12-05: 이 줄이 위 주석 속에 묻혀 있어 늘 300이었다)
  scale = Math.min(width / W, height / H);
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
    m_slip: "NEW: Slippery floor! Steer early!", m_fever: "NEW: Hit the exact number for points ×2!",
    title: "PIZZA PARADE", docTitle: "Pizza Parade", start: "{title}!", startFr: "{title}! +{n} friends",
    storm: "POINTS ×2!", stormBar: "Points ×2", milestone: "WOW! {m} {unit}!", exact: "Exactly {t}! Amazing!",
    gain: "+{g}", oops: "{op} oops!", shieldSave: "Shield saved your {n} streak!", missT: "So close!", missMine: "You picked {op} → {r}", missBest: "Best: {op} → {r}",
    rescue: "{name} brought more friends!", charge: "Charge!", sweep: "Clean sweep!", pizza: "Pizza time!", dodge: "Dodge and attack!", bigBall: "Giant ball! Dodge!",
    ouch: "Ouch! -{n}", dodged: "Dodged!", shieldBreak: "Shield smashed!", shieldCrack: "Cracked! Get more than {n}!", shieldNum: "Number shield!",
    ultReady: "Super move ready!", ultKid: "{name}'s super move!", superPre: "Super ", make: "Make exactly {t}!", more: "More than {n}!",
    tutN: "Swipe to the bigger total", tutL: "◀ Swipe to get MORE {unit}!", tutR: "Swipe to get MORE {unit}! ▶", streak: "×{n}", combo: "Combo {n}",
    ultCharge: "Super", ultTop: "WOOF", ultTopHub: "HYA!", ultBot: "Super!", tap: "Tap!", hya: "Hya!", or: "or", cardMake: "Make {t}", cardMore: "More than {n}",
    next: "Next: {icon} {name} ▶", allDone: "🏆 Super Boss challenge ▶<small>Tougher bosses with giant balls · bones ×2</small>",
    whyDaily: "⭐ Bonus stage: {coin} ×2", whySuper: "👑 Super boss: {coin} ×2", allClear: "🏆 All stages cleared!", superNext: "👑 A Super Boss appears next time!",
    newStage: "New stage unlocked! {icon} {name}", need2: "Get 2 stars to open the next stage", newStk: "New sticker!", starsPlus: "⭐ +{n} stars",
    unlockHint: "2 stars on {lv} unlock {next}",
    rinfo: "{c} / {n} correct", pts: "{n}", notYet: "Not yet", max: "MAX!", wearing: "Wearing", wear: "Wear", bonus: "Bonus ×2", sideBonus: "⭐ Bonus ×2",
    ask: "How old are you? Tap to play!", ageB: "{n}", ageS: "years old", goAge: "Play! · Age {n}", ageChg: "Change age ▾", bookBtn: "📒 Stickers", shopBtn: "💪 Power Up",
    bookTitle: "📒 Sticker Book", bookHint: "1 star = 1 new sticker!", close: "Close", shopTitle: "💪 Power Up", accTitle: "🎩 Dress Up",
    shopHint: "Finish a stage to earn {coin}. More right answers, more {coin}!", again: "Play again!", home: "Home", who: "Who's running?", go: "Go!",
    parents: "Parents", pTitle: "For Parents", pAsk: "Grown-ups: tap these numbers", pWrong: "Not quite — try again", privacy: "📄 Privacy Policy",
    langSwitch: "🌐 한국어로 보기", voOn: "Voice guide: ON", voOff: "Voice guide: OFF", reset: "🗑️ Erase all progress", resetQ: "Erase all stickers, stars and bones on this device? This can't be undone.",
    pNote: "No ads · No tracking · No accounts · No purchases in this version.<br>Progress is saved only on this device.", nextGoal: "Next goal: {g}",
    goal3: "3 stars here → Super Boss", goal2: "2 stars → open {icon} {name}",
    // 12-12: wipe stakes, swarm volley, boss finisher
    oneRescue: "Careful! Only one rescue per stage!", capNote: "A rescue was used: max 2 stars", tired: "Oh no! Everyone's tired!",
    failTitle: "Nice try!",
    tapThrow: "TAP to throw!", finStart: "Final hits! Pick MORE!", finLabel: "Super hit {g}/{n}", finHit: "BIG HIT!", shrug: "Boss shrugged it off! New one!",
  },
  ko: {
    lv: "{lv} 판", clear: "{lv} 판 통과!", goal: "도착", unlockOk: "잠금 해제! {r}", locked: "잠겼다!", slip: "미끄러워! 미리 움직여요!",
    lockEven: "짝수", lockOdd: "홀수", lockGte: "{v} 이상",
    m_gate3: "새 장치: 문 3개! 제일 좋은 문을 골라요!", m_moving: "새 장치: 문이 자리를 바꿔요! 잘 봐요!", m_roll: "새 장치: 굴러오는 공! 피해요!",
    m_lock: "새 장치: 잠긴 문! 조건을 맞추면 열려요!", m_order: "새 장치: 계산 순서! 무엇을 먼저?", m_cage: "새 장치: 친구 구출! 몇 마리 내고 두 배로!",
    m_slip: "새 장치: 미끄러운 바닥! 미리 움직여요!", m_fever: "새 장치: 딱 맞추면 점수 2배!",
    title: "피자 퍼레이드", docTitle: "피자 퍼레이드", start: "{title}!", startFr: "{title}! 친구 +{n}",
    storm: "점수 2배!", stormBar: "점수 2배", milestone: "와르르! {m}마리!", exact: "딱 {t}! 대단해!",
    gain: "+{g}점", oops: "{op} 앗!", shieldSave: "방패가 {n}연속을 지켰어!", missT: "아깝다!", missMine: "내 선택 {op} → {r}", missBest: "정답 {op} → {r}",
    rescue: "", charge: "돌격!", sweep: "싹쓸이!", pizza: "피자로 변신!", dodge: "피하면서 공격!", bigBall: "대왕공이 온다! 피해!",
    ouch: "으앗! -{n}", dodged: "휙! 피했다", shieldBreak: "방패 와장창!", shieldCrack: "방패에 금이 갔어! {n}보다 많게!", shieldNum: "숫자 방패!",
    ultReady: "필살기 준비!", ultKid: "{name} 필살기!", superPre: "슈퍼 ", make: "딱 {t} 만들기!", more: "{n}보다 많게!",
    tutN: "더 큰 수 쪽으로 밀어요", tutL: "◀ 친구가 더 많아지는 쪽으로!", tutR: "친구가 더 많아지는 쪽으로! ▶", streak: "{n}연속", combo: "콤보 {n}",
    ultCharge: "필살기", ultTop: "멍멍", ultTopHub: "얍!", ultBot: "필살기!", tap: "눌러!", hya: "얍!", or: "또는", cardMake: "딱 {t} 만들기", cardMore: "{n}보다 많게",
    next: "다음: {icon} {name} ▶", allDone: "🏆 1판부터 슈퍼 대장 도전 ▶<small>대장이 더 세고 대왕공을 던져요 · 코인 ×2</small>",
    whyDaily: "⭐ 보너스 판: {coin} ×2", whySuper: "👑 슈퍼 대장: {coin} ×2", allClear: "🏆 모든 판 클리어!", superNext: "👑 다음엔 슈퍼 대장이 나와요!",
    newStage: "새 스테이지 열림! {icon} {name}", need2: "별 2개면 다음 스테이지가 열려요", newStk: "새 스티커!", starsPlus: "⭐ 별 +{n}",
    unlockHint: "{lv} 별 2개로 {next} 열기",
    rinfo: "{c} / {n} 정답", pts: "{n}점", notYet: "아직 없음", max: "최고!", wearing: "쓰는 중", wear: "쓰기", bonus: "보너스 ×2", sideBonus: "⭐ 보너스 ×2",
    ask: "몇 살이에요? 누르면 출발!", ageB: "{n}살", ageS: "", goAge: "{n}살로 출발!", ageChg: "나이 바꾸기 ▾", bookBtn: "📒 스티커북", shopBtn: "💪 강해지기",
    bookTitle: "📒 스티커북", bookHint: "별 1개 = 새 스티커 1장!", close: "닫기", shopTitle: "💪 강해지기", accTitle: "🎩 꾸미기",
    shopHint: "판을 끝내면 {coin} 받아요. 맞힐수록 많이!", again: "한 번 더!", home: "처음 화면", who: "누가 달릴까요?", go: "출발!",
    parents: "부모님", pTitle: "부모님 확인", pAsk: "어른만: 아래 숫자를 차례로 눌러 주세요", pWrong: "다시 해 주세요", privacy: "📄 개인정보 처리방침",
    langSwitch: "🌐 View in English", voOn: "음성 안내: 켜짐", voOff: "음성 안내: 꺼짐", reset: "🗑️ 기록 모두 지우기", resetQ: "이 기기의 스티커·별·뼈다귀를 모두 지울까요? 되돌릴 수 없어요.",
    pNote: "광고 없음 · 추적 없음 · 계정 없음 · 이 판엔 결제 없음.<br>기록은 이 기기 안에만 저장돼요.", nextGoal: "다음 목표: {g}",
    goal3: "이 판 별 3개 → 슈퍼 대장", goal2: "별 2개 → {icon} {name} 열림",
    // 12-12: wipe stakes, swarm volley, boss finisher
    oneRescue: "조심! 구조는 한 판에 한 번!", capNote: "구조를 받았어요: 이번 판은 별 최대 2개", tired: "앗! 모두 지쳤어요!",
    failTitle: "다시 해 볼까?",
    tapThrow: "눌러서 던져요!", finStart: "마무리! 더 많아지는 문으로!", finLabel: "필살 {g}/{n}", finHit: "크게 한 방!", shrug: "대장이 버텼어! 다시!",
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
if (document.fonts) { document.fonts.load('40px "Jua"').catch(() => {}); document.fonts.load('40px "Black Han Sans"').catch(() => {}); if (EN) { document.fonts.load('600 40px "Fredoka"').catch(() => {}); document.fonts.load('40px "Lilita One"').catch(() => {}); } }
// 게임식 글자: 그림자 + 굵은 남색 테두리 + 위아래 그라데이션 + 위쪽 하이라이트
// 게임 글씨(그림자+남색 테두리+그라데이션). 굵은 둥근 테두리는 처음 그릴 때 매우 느려서(한 번에 수십 ms),
// 글씨마다 정해진 크기 칸(bucket)으로 한 번 그려 두고 늘려 붙인다. 크기가 매 프레임 바뀌어도 다시 그리지 않음.
(function warmFonts() {
  if (parade) return;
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
// The app already caches the exact glyphs a level uses on first draw.
if (!parade) {
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => setTimeout(warmGlyphs, 300)); else setTimeout(warmGlyphs, 1500);
}
const PTW=new Map(),PP=new Map();   // label widths; parade panel pictures (panel)
const PT=new Map(),PT_SIZES=[12,18,27,40,60,90,135,200,300];let ptM=null;   // parade label pictures (gtext)
function gtext(str, x, y, size, o = {}) {
  str = String(str); if (!str || size < 1) return;
  if(parade){
    // 12-17: every label was stroked and filled as text on every frame (strokeText alone was 12.5% of script time on a
    // 4x-slowed CPU, plus its raster). Each label is now drawn once into a small canvas and blitted. Pictures are kept
    // in a few sizes 1.5x apart and scaled when drawn: a gate label that grows as it comes closer made a new picture
    // (and a new upload to the graphics card) every 4 px, 40-100 ms a frame. The cache is emptied past 500 labels.
    const c1=o.c1||"#fff8e5",bk=PT_SIZES.find(v=>v>=size)||PT_SIZES[PT_SIZES.length-1],r=size/bk,T=ctx.getTransform();
    const k=Math.min(3,Math.max(1,Math.ceil(Math.hypot(T.a,T.b)*r-.05))),key=bk+"|"+k+"|"+c1+"|"+str;   // whole steps: a label that scales in must not make a new picture every frame
    let sp=PT.get(key);
    if(!sp){
      if(PT.size>500)PT.clear();
      const m=ptM||(ptM=document.createElement("canvas").getContext("2d")),font="800 "+bk+"px system-ui, sans-serif";
      let u=PTW.get(str);if(u==null){if(PTW.size>800)PTW.clear();m.font="800 100px system-ui, sans-serif";u=m.measureText(str).width/100;PTW.set(str,u);}   // width is measured once per text, not once per size
      const tw=u*bk,lw=Math.min(11,Math.max(2.4,bk*.15)),pad=Math.ceil(lw)+2,w=tw+pad*2,h=bk*1.5+pad*2;
      const cv=document.createElement("canvas");cv.width=Math.max(1,Math.ceil(w*k));cv.height=Math.max(1,Math.ceil(h*k));
      const g=cv.getContext("2d");g.scale(k,k);g.font=font;g.textAlign="left";g.textBaseline="middle";g.lineJoin="round";g.lineWidth=lw;   // 12-16: heavier ink outline, thin strokes sank into the background
      g.strokeStyle="#0b2530f2";g.strokeText(str,pad,h/2);g.fillStyle=c1;g.fillText(str,pad,h/2);
      sp={cv,tw,w,h,pad};PT.set(key,sp);
    }
    const max=o.max||1800,tw=sp.tw*r,q=tw>max?max/tw:1,al=o.align||"center";
    const x0=(al==="left"?x:al==="right"?x-tw*q:x-tw*q/2)-sp.pad*r*q;
    ctx.drawImage(sp.cv,x0,y-sp.h*r/2,sp.w*r*q,sp.h*r);
    return;
  }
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
  if(parade){
    // 12-16: deep-sea ink plate, cream key line, jade inner hairline (was flat default blue)
    // 12-17: a plate was a gradient, a shadow and three rounded rectangles on every frame, several plates a frame.
    // Each size is drawn once into a picture and blitted (same look). Sizes are rounded to whole units for the key.
    const rr=Math.min(r,13),rim=o.rim||"#fff3d2",T=ctx.getTransform(),k=Math.min(3,Math.max(1,Math.ceil(Math.hypot(T.a,T.b)-.05)));
    const cw=Math.round(w),ch=Math.round(h),key=cw+"|"+ch+"|"+rr+"|"+rim+"|"+k;
    let sp=PP.get(key);
    if(!sp){
      if(PP.size>120)PP.clear();
      const pad=3,cv=document.createElement("canvas");cv.width=Math.max(1,Math.ceil((cw+pad*2)*k));cv.height=Math.max(1,Math.ceil((ch+pad*2+3)*k));
      const g=cv.getContext("2d");g.scale(k,k);g.translate(pad,pad);
      const pg=g.createLinearGradient(0,0,0,ch);pg.addColorStop(0,"#1d5f70f5");pg.addColorStop(1,"#103443f5");
      g.fillStyle="#06181f55";g.beginPath();g.roundRect(0,3,cw,ch,rr);g.fill();
      g.fillStyle=pg;g.lineWidth=2.4;g.strokeStyle=rim;
      g.beginPath();g.roundRect(0,0,cw,ch,rr);g.fill();g.stroke();
      if(cw>12&&ch>12){g.lineWidth=1.2;g.strokeStyle="#6fe0c877";g.beginPath();g.roundRect(3.2,3.2,cw-6.4,ch-6.4,Math.max(1,rr-3));g.stroke();}
      sp={cv,pad};PP.set(key,sp);
    }
    ctx.drawImage(sp.cv,x-sp.pad*w/cw,y-sp.pad*h/ch,(cw+sp.pad*2)*w/cw,(ch+sp.pad*2+3)*h/ch);
    return;
  }
  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.beginPath(); ctx.roundRect(x, y + 4, w, h, r); ctx.fill();
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, o.top || (parade ? "#224b9e" : "#3b2a8a")); g.addColorStop(1, o.bot || (parade ? "#09143a" : "#160c3d"));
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

// ---------- 오디오 (합성, 음성 없음) ----------
let AC = null, master = null, musicBus = null;
// Prepare the output device in the menu. Only a gesture connects and starts sound.
let prepared = null;
if (parade && window.ZIZZAN?.sound !== false && window.AudioContext) requestAnimationFrame(() => {
  if (AC || document.hidden) return;
  try { prepared = new AudioContext(); } catch {}
});
function audioInit() { if (window.ZIZZAN?.sound === false) return;
  if (AC) return;
  try {
    AC = prepared || new (window.AudioContext || window.webkitAudioContext)(); prepared = null;
    master = AC.createGain(); master.gain.value = 0.8; master.connect(AC.destination);
    musicBus = AC.createGain(); musicBus.gain.value = 0.35; musicBus.connect(master);
    loadTracks();
  } catch (e) { AC = null; }
}
function tone(f, dur, type = "sine", vol = 0.2, slide = 0, delay = 0, bus) {
  if (!AC || (S && S.demo && !bus)) return; // 첫 화면 시연 중엔 효과음 없음
  const t = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(bus || master); o.start(t); o.stop(t + dur + 0.02);
}
let noiseBuf = null;
function noise(dur, vol = 0.2, freq = 2000, ftype = "highpass", delay = 0, bus) {
  if (!AC || (S && S.demo && !bus)) return;
  if (!noiseBuf) { noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const t = AC.currentTime + delay, s = AC.createBufferSource(), fl = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = noiseBuf; fl.type = ftype; fl.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(fl); fl.connect(g); g.connect(bus || master); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
}
const SMP = {};
function smp(n, vol = 0.6, rate = 1, delay = 0) {
  if (!AC || !SMP[n]) return false;
  if (S && S.demo) return true;
  const src = AC.createBufferSource(), g = AC.createGain(); src.buffer = SMP[n]; src.playbackRate.value = rate; g.gain.value = vol;
  src.connect(g); g.connect(master); src.start(AC.currentTime + delay); return true;
}
const SFX = {
  pop(i) { if (smp("pop", 0.5, 0.9 + Math.min(i, 24) * 0.04)) return; const f = 520 * Math.pow(2, Math.min(i, 24) / 12); tone(f, 0.09, "triangle", 0.12, f * 1.6); },
  shatter() { if (smp("shatter", 0.7, rand(0.95, 1.08))) return; noise(0.45, 0.35, 3500); for (let i = 0; i < 6; i++) tone(rand(2000, 4200), 0.25, "sine", 0.05, 0, i * 0.03); },
  plus() { if (smp("plus", 0.55)) return; [0, 4, 7, 12].forEach((s, i) => tone(660 * Math.pow(2, s / 12), 0.14, "square", 0.06, 0, i * 0.05)); },
  mult() { if (smp("mult", 0.6)) return; [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => tone(440 * Math.pow(2, s / 12), 0.16, "sawtooth", 0.05, 0, i * 0.04)); tone(110, 0.5, "sine", 0.3, 55); },
  soft() { if (smp("soft", 0.5)) return; tone(330, 0.25, "triangle", 0.12, 220); },
  bark(d = 0) { if (smp("bark", 0.50, rand(0.96, 1.04), d)) return; const f = rand(520, 700); tone(f, 0.07, "square", 0.07, f * 0.55, d); tone(f * 0.7, 0.09, "square", 0.05, f * 0.4, d + 0.08); },
  boom() { if (smp("boom", 0.9)) return; noise(0.9, 0.5, 260, "lowpass"); tone(90, 0.8, "sine", 0.5, 30); },
  ding(i = 0) { if (smp("ding", 0.45, Math.pow(2, Math.min(i, 12) / 24))) return; tone(1320 * Math.pow(2, i / 12), 0.3, "sine", 0.12); tone(1980 * Math.pow(2, i / 12), 0.25, "sine", 0.05); },
  whoosh() { if (smp("whoosh", 0.5)) return; noise(0.35, 0.18, 900, "bandpass"); },
  // 탱탱볼: 일레븐랩스 효과음(없으면 합성음). 음높이를 조금씩 바꿔 매번 다르게
  boing(k = 0) { if (smp(k % 2 ? "ball2" : "ball1", 0.55, rand(0.9, 1.25))) return; const f = 230 + (k % 5) * 30; tone(f, 0.22, "sine", 0.16, f * 2.6); tone(f * 1.5, 0.12, "triangle", 0.05, f * 3.2, 0.01); },
  ballHit(k = 0) { if (smp("ballhit", 0.6, rand(0.92, 1.18))) return; this.boing(k); },
  ballBig() { if (smp("ballbig", 0.8, rand(0.95, 1.05))) return; this.boing(3); },
  fanfare() { if (smp("fanfare", 0.6)) return; [0, 4, 7, 12, 7, 12, 16].forEach((s, i) => tone(523 * Math.pow(2, s / 12), 0.22, "square", 0.07, 0, i * 0.11)); },
  slam(i) { if (smp("slam", 0.6, 1 + Math.min(i, 6) * 0.04)) return; tone(140 + i * 40, 0.3, "square", 0.15, 60); noise(0.25, 0.3, 500, "lowpass"); tone(880 * Math.pow(2, i * 4 / 12), 0.4, "sine", 0.1, 0, 0.05); },
};
// 음악: 연속 정답에 따라 층이 늘어남
const music = { on: false, step: 0, next: 0, layers: 1, duck: 1, bpm: 128 };
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16];
const BASS = [0, 0, 7, 7, 9, 9, 5, 7];
const LEAD = [7, -1, 9, 7, 4, -1, 2, 4, 7, -1, 12, 9, 7, -1, 4, -1];
const TRACK = { run: null, boss: null }, LP = { f: null };
let trackSrc = null, trackName = "";
// Keep the user-gesture audio unlock synchronous. Do not start all 26
// file reads and decoders in the same input handler as the first frame.
async function loadTracks() {
  const load = async (path, bank, key) => {
    try {
      const res = await fetch(path);
      if (res.ok) bank[key] = await AC.decodeAudioData(await res.arrayBuffer());
    } catch (_) { /* Synthesis remains available offline. */ }
  };
  const queue = [[SMP, "bark"], [SMP, "pop"]];
  if (!window.ZScore) queue.unshift([TRACK, "run"]);
  const pup = ["olive", "dough", "roni", "cheddar"][window.ZPack?.active() || 0];
  if (ED.id === "app") queue.splice(1, 0, ...VO_KEYS.slice(0, 4).map(k => [VOB, k]));
  for (const k of ["shatter", "boom", "fanfare", "ball1", "ball2", "ballhit", "ballbig", "plus", "mult", "soft", "ding", "whoosh", "slam", "serve"]) queue.push([SMP, k]);
  if (ED.id === "app") for (const k of VO_KEYS.slice(4)) queue.push([VOB, k]);
  if (!window.ZScore) queue.push([TRACK, "boss"]);
  for (let i = 0; i < queue.length; i += 3) {
    await Promise.all(queue.slice(i, i + 3).map(([bank, k]) =>
      load(k === "bark" && window.ZScore ? `../village/${pup}_bark.mp3` : bank === VOB ? `audio/vo/${LANG}_${k}.mp3` : `audio/${k}.mp3`, bank, k)));
  }
}
// ---------- 음성 안내(11-29, 앱판만): 일레븐랩스 녹음(영어 Laura · 한국어 밝은 소녀), audio/vo/<lang>_<key>.mp3 ----------
// 글 못 읽는 5~6살용. 같은 말이 계속 나오지 않게 판마다 횟수 제한, 겹치지 않게 앞 말이 끝난 뒤에만. 부모님 메뉴에서 끌 수 있음(tp_vo=0).
const VO_KEYS = ["ask", "tut_more", "tut_pick", "make", "exact", "storm", "charge", "boss", "shield", "ult", "win", "sticker", "stage", "oops", "rescue"];
const VO_MAX = { exact: 2, storm: 2, oops: 2, rescue: 2 };   // 나머지는 판마다 1번
const VOB = {}, voCount = {}; let voEnd = 0;
const voOn = () => ED.id === "app" && lsGet("tp_vo") !== "0";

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
const LOOP_END = { run: 28.8, boss: 30.2 };
function playTrack(n) {
  if (!AC || trackName === n) return;
  if (trackSrc) { try { trackSrc.stop(); } catch (e) {} trackSrc = null; }
  trackName = n; if (!TRACK[n]) return;
  if (!LP.f) { LP.f = AC.createBiquadFilter(); LP.f.type = "lowpass"; LP.f.frequency.value = 1200; LP.f.connect(musicBus); }
  trackSrc = AC.createBufferSource(); trackSrc.buffer = TRACK[n]; trackSrc.loop = true; if (LOOP_END[n]) trackSrc.loopEnd = LOOP_END[n]; trackSrc.connect(LP.f); trackSrc.start();
}
function stopTrack() { if (trackSrc) { try { trackSrc.stop(); } catch (e) {} } trackSrc = null; trackName = ""; }
function musicTick() {
  if (!AC || !music.on) return;
  if (window.ZScore) {
    const live = S && !S.demo && S.mode !== "end" && !S.resultShown;
    trackName = live ? (S.mode === "boss" && !S.boss?.dead ? "boss" : "run") : "";
    window.ZScore.cue(AC, trackName === "run" ? "main" : trackName, music.duck * voDuck());
    return;
  }
  const want = S && S.mode === "boss" && TRACK.boss ? "boss" : TRACK.run ? "run" : "";
  if (want) {
    if (trackName !== want) playTrack(want);
    const f = [0, 5000, 9000, 20000, 20000][Math.min(4, music.layers)];   // 12-15 대표님 "악당 부딪힐 때 소리가 멈춰": 맞으면 1단계로 떨어져 700Hz=거의 무음 → 1단계도 또렷하게
    LP.f.frequency.setTargetAtTime(f, AC.currentTime, 0.25);
    musicBus.gain.setTargetAtTime(0.5 * music.duck * voDuck(), AC.currentTime, 0.1);
    return;
  }
  const spb = 60 / music.bpm / 4;
  musicBus.gain.setTargetAtTime(0.35 * music.duck * voDuck(), AC.currentTime, 0.1);
  while (music.next < AC.currentTime + 0.12) {
    const s = music.step % 16, bar = Math.floor(music.step / 16) % 8, d = Math.max(0, music.next - AC.currentTime);
    const root = 130.8 * Math.pow(2, BASS[bar] / 12);
    if (s % 4 === 0) { tone(150, 0.12, "sine", 0.5, 45, d, musicBus); }
    if (s % 4 === 2) tone(root, 0.18, "triangle", 0.25, 0, d, musicBus);
    if (music.layers >= 2) { if (s % 2 === 0) noise(0.04, 0.08, 7000, "highpass", d, musicBus); if (s === 4 || s === 12) noise(0.14, 0.22, 1500, "bandpass", d, musicBus); }
    if (music.layers >= 3) tone(root * 4 * Math.pow(2, SCALE[(s * 3 + bar) % 8] / 12) / 2, 0.08, "square", 0.04, 0, d, musicBus);
    if (music.layers >= 4 && LEAD[s] >= 0) tone(523 * Math.pow(2, (LEAD[s] + BASS[bar]) / 12), 0.16, "sawtooth", 0.05, 0, d, musicBus);
    music.step++; music.next += spb;
  }
}

// ---------- 그림 미리 그리기 ----------
function mk(w, h, fn) { const c = document.createElement("canvas"); c.width = w; c.height = h; fn(c.getContext("2d", {willReadFrequently:true}), w, h); return c; }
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
{ const __zn = (window.ZIZZAN?.nicknames || {}); ED.cast = ED.cast.map(c => __zn[c.id] ? Object.assign({}, c, { name: __zn[c.id] }) : c); if (__zn.dough) ED.ultName = ED.ultName.replace(EN ? "Dough" : "도우", __zn.dough); }
const CROWD_UNIT = ED.id === "hub" ? "friends" : "pups";
const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? w + a : w + b; }; // 받침 → 이/가
// The packaged WebP frames normally arrive before the first run. Only
// draw a temporary dog if that particular frame is actually requested.
const DOG = ED.cast.map((c,i) => {
  const frames = [];
  for (const f of [0,1]) Object.defineProperty(frames,f,{
    configurable:true,
    get() { return this[f] = dogSprite(BREEDS[i % BREEDS.length],f); },
    set(value) { Object.defineProperty(this,f,{value,writable:true,configurable:true}); }
  });
  return frames;
});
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
  { id: "bath", ground: "#b9d7e8", icon: "🛁", name: "호수", title: "거품 호수 대모험", bossName: "거품 대왕!", win: "거품 청소 끝!", swarm: 0.45, throws: 4,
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
  { id: "table", icon: "🍽️", name: "식탁", title: "저녁 식탁 대모험", bossName: "편식 대마왕 야채 냄비!", win: "야채 피자 잔치!", swarm: 0.55, throws: 6,
    floor: ["#f2ecdf", "#e4908c", "#d02a2a"], side: "#3a1c0c", edge: "rgba(120,10,10,.55)", fog: [70, 30, 12], light: [255, 214, 140], sky: ["#3b1d10", "#7a3b1c"],
    props: [["prop_plate", 70], ["prop_candle", 120], ["prop_juice", 96], ["prop_salt", 78]], emo: null,
    course: null },
  { id: "neon", ground: "#1a1035", icon: "🌃", name: "네온 도시", title: "심심 대마왕의 네온 도시", bossName: "심심 대마왕!", win: "색깔이 돌아왔다!", swarm: 0.62, throws: 7,
    floor: ["#2a1f5c", "#3d2b85", "#ff4fd8"], side: "#140b2e", edge: "rgba(255,79,216,.55)", fog: [20, 12, 46], light: [255, 120, 230], sky: ["#0b0620", "#2a1460"],
    props: [["prop_neon_1", 110], ["prop_neon_2", 84]], emo: ["😪", "📺", "🐌", "🌟", "☁️"],
    course: C_(["gate", 1400], ["gate", 3200], ["swarm", 4800], ["target", 6200], ["gate", 8000], ["swarm", 9600], ["gate", 11000], ["gate", 12800], ["swarm", 14400], ["target", 15800], ["gate", 17600], ["swarm", 19200], ["gate", 20600], ["boss", 22600]) },
];
const STG = () => STAGES[(S && S.stage) || 0];
const STAGE_EN = { // [짧은 이름, 제목, 대장, 이겼을 때]
  bath: ["Lake", "Bubble Lake Adventure", "Bubble King!", "Squeaky clean!"],
  bed: ["Bed", "Midnight Bed Adventure", "Nightmare Cloud!", "Sweet dreams party!"],
  teeth: ["Teeth", "Toothbrush Adventure", "Captain Cavity!", "Sparkly smile party!"],
  toys: ["Toys", "Toy Cleanup Adventure", "Toy Mountain Monster!", "All tidy party!"],
  table: ["Dinner", "Dinner Table Adventure", "Picky-Eater Veggie Pot!", "Veggie pizza party!"],
  neon: ["Neon City", "Neon City of Boredom", "Lord Boredom!", "The colors are back!"],
};
if (EN) for (const st of STAGES) [st.name, st.title, st.bossName, st.win] = STAGE_EN[st.id];
const emoCanvas = (e, sz) => mk(sz, sz, g => { g.font = `${Math.round(sz * 0.78)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(e, sz / 2, sz * 0.54); });
const FB = {}; // 그록 그림이 오기 전 임시 그림(이모지)

function foeImg(k) { const st = STG(); return st.id === "table" ? VEG[k] : (ART[`foe_${st.id}_${k + 1}`] || FB[st.id].foe[k]); }
function goodImg(k) { const st = STG(); return st.id === "table" ? DISH[k] : (ART[`good_${st.id}`] || FB[st.id].good); }
function goodList() { const st = STG(); return st.id === "table" ? DISH : [goodImg(0)]; }
// 간식: 앱판=강아지 간식 그림, 허브판=아이 간식(이모지 그림) — 허브판에 뼈다귀·고기가 나오지 않게
const TREATS = ED.treatEmoji ? ED.treatEmoji.map(e => { const c = emoCanvas(e, 96); c.complete = true; c.naturalWidth = 96; return c; })
  : [1, 2, 3, 4].map(i => { const im = new Image(); im.onload = () => im.decode && im.decode().catch(() => {}); im.src = `art/treat${i}.webp`; return im; });
// 그록 그림이 있으면 바꿔 끼움 (없으면 위의 손그림 유지)
const ART = {};
// 그림은 미리 풀어 둔 뒤(decode, 다른 스레드) 쓴다 — 처음 그릴 때 화면이 멈추지 않게
// The first camera needs the pups. Avoid decoding a shop, five boss rounds
// and props for other locations before the child has chosen a level.
function loadArt(name, cb, requested = false) {
  if (parade && !requested && !cb) {
    Object.defineProperty(ART, name, { configurable: true, get() {
      delete ART[name];
      loadArt(name, null, true);
    }});
    return;
  }
  const im = new Image(), ok = () => { if (ART[name]) return; ART[name] = im; cb && cb(im); };
  im.onload = () => { if (im.decode) { im.decode().then(ok, ok); setTimeout(ok, 800); } else ok(); };   // decode 가 늦으면 0.8초 뒤엔 그냥 씀
  im.onerror = () => { if (!im.retried) { im.retried = 1; setTimeout(() => { im.src = `art/g/${name}.webp?r=1`; }, 700); } };   // 12-04 2차 채점: 그림 한 장 못 받으면 배경 없이 하늘색만(욕실 사라짐) → 한 번 더
  im.src = `art/g/${name}.webp`;
}
ED.cast.forEach((c, b) => [1, 2].forEach(f => loadArt(`back_${c.id}_${f}`, im => { DOG[b][f - 1] = im; })));
// 구조·필살기 그림: 앱판은 도우, 허브판은 아이마다
(ED.id === "hub" ? ED.cast.flatMap(c => [`${c.id}_run_front`, `${c.id}_cheer`]) : [ED.heroFront, ED.heroUlt]).forEach(n => loadArt(n));
["broccoli", "carrot", "eggplant"].forEach((n, k) => loadArt(`veg_${n}`, im => { VEG[k] = im; }));
["broccoli_cheeseball", "carrot_cake", "eggplant_pizza"].forEach((n, k) => loadArt(`dish_${n}`, im => { DISH[k] = im; }));
const BALL_NAMES = ["ball_red", "ball_blue", "ball_green", "ball_yellow", "ball_purple", "ball_pink", "ball_glitter"];
[...BALL_NAMES, "ball_big"].forEach(n => loadArt(n));
["cap", "headphones", "ninja", "viking", "cape", "helmet", "wings", "crown", "pepperoni", "mushroom", "olive", "cheese", "pineapple", "tomato"].forEach(n => loadArt("acc_" + n));
// Only the current world competes with the menu and the dog's running frames.
function loadWorldArt(st) {
  if (!st.emo || FB[st.id]) return;
  FB[st.id] = { foe: st.emo.slice(0, 3).map(e => emoCanvas(e, 96)), good: emoCanvas(st.emo[3], 96), boss: emoCanvas(st.emo[4], 320) };
  [`bg_${st.id}`, `foe_${st.id}_1`, `foe_${st.id}_2`, `foe_${st.id}_3`, `good_${st.id}`, `boss_${st.id}`, `boss_${st.id}_hit`, ...st.props.map(p => p[0])].forEach(n => loadArt(n));
}
if (ED.id !== "app") STAGES.forEach(loadWorldArt);
["boss_pot", "boss_pot_hit", "boss_pizza", "fx_bark_wave", "bg_room", "gate_frame", "prop_candle", "prop_juice", "prop_plate", "prop_salt", "cloth_tile"].forEach(n => loadArt(n));
// 12-17: in the app the pictures above load on first use, so the hero's run picture was fetched and decoded inside the
// first frame of a run (a 260-440 ms stall on a slow CPU). Ask for the few pictures every run needs while the child is
// still on the level list; the rest stay lazy.
if (parade) setTimeout(() => { [ED.heroFront, "gate_frame"].forEach(n => { void ART[n]; }); }, 900);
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
function drawIco(k, x, y, s) {
  if(parade && k==="hand"){
    ctx.save();ctx.translate(x,y);ctx.scale(s/72,s/72);
    ctx.strokeStyle="#fff2cd";ctx.lineWidth=3.6;
    ctx.fillStyle="#12383bbf";ctx.beginPath();ctx.arc(0,0,20,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.arc(0,0,7,0,Math.PI*2);ctx.fillStyle="#ffd08c";ctx.fill();ctx.restore();return;
  }
  const im = icoImg(k); if (im.complete && im.naturalWidth) { const r = im.naturalWidth / im.naturalHeight, w = r >= 1 ? s : s * r, h = r >= 1 ? s / r : s; ctx.drawImage(im, x - w / 2, y - h / 2, w, h); } }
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
const sig = n => { n = Math.abs(n); if (!n) return 0; while (n % 10 === 0) n /= 10; return String(n).length; };   // 12-08 암산 난이도: 0 빼고 남는 자리 수
// 12-08 대표님 "13살 문제 짧은 시간에 암산 가능해?": 11~13살 ×·÷는 암산되는 모양만.
// ×2는 늘, ×3~9는 0 빼고 두 자리 이하 수(430×7), 큰 수(×12·×25)는 한 자리 수(300×15)·50 이하에만. ÷는 몫도 두 자리 이하.
const mulE = (c, M, big) => { const vs = [2]; if (sig(c) <= 2) for (let v = 3; v <= 9; v++) vs.push(v); if (sig(c) === 1 || c <= 50) vs.push(...big); const ok = vs.filter(v => c * v <= M); return ok.length ? op("×", pick(ok)) : null; };
const divE = (c, ds, minQ) => { const ok = ds.filter(v => c % v === 0 && c / v >= minQ && sig(c / v) <= 2); return ok.length ? op("÷", pick(ok)) : null; };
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
    [4, c => c <= 9 ? op("×", curTier() < 2 ? pick([2, 5]) : ri(2, 9)) : null],
    [4, c => c >= 6 && c <= 69 ? { steps: [nz("+", R10(10, Math.min(30, 99 - c))), rr("−", 1, 9)] } : null]] },   // 12-06 6th review "8살 문은 큰 수만 고르면 끝": 두 걸음 문(+20 −3)으로 계산해야 고르게
  9: { start: 8, max: 300, ms: [100, 200, 300], slow: 0.6, label: "3학년", ops: [
    [3, c => c < 100 ? rr("+", 10, Math.min(99, 300 - c)) : nz("+", Math.random() < 0.5 ? R10(10, Math.min(90, 300 - c)) : R100(100, Math.min(200, 300 - c)))],
    [2, c => c < 30 ? null : c < 100 ? rr("−", 10, Math.min(99, c - 1)) : nz("−", Math.random() < 0.5 ? R10(10, Math.min(90, c - 1)) : R100(100, Math.min(200, c - 1)))],
    [3, c => c <= 9 ? op("×", ri(2, 9)) : ((c % 10 === 0 && c <= 90) || c <= 30) ? op("×", ri(2, 3)) : null],
    [3, c => { const ds = [2, 3, 4, 5, 6, 7, 8, 9].filter(v => c % v === 0 && c / v >= 2 && c / v <= 9); return ds.length ? op("÷", pick(ds)) : null; }]] },
  10: { start: 20, max: 999, ms: [200, 500, 900], slow: 0.6, label: "4학년", ops: [   // 12-04 대표님 "천단위가 너무 커": 무리 수 999까지(옛 3000)
    [2, c => nz("+", c < 100 ? R10(10, 90) : R100(100, Math.min(400, 999 - c)))],
    [2, c => c < 30 ? null : nz("−", c <= 100 ? R10(10, c - 10) : R100(100, Math.min(400, c - 100)))],
    [3, c => (c <= 90 || (c % 100 === 0 && c <= 300)) && c * 2 <= 999 ? op("×", ri(2, Math.max(2, Math.min(9, Math.floor(999 / c))))) : null],
    [1, c => (c % 10 === 0 && c <= 40) ? op("×", pick([10, 20])) : null],
    [2, c => { const ds = [10, 20, 30, 40, 50, 60, 70, 80, 90].filter(v => c % v === 0 && c / v >= 2 && c / v <= 9).concat([2, 3, 4, 5].filter(v => c % v === 0 && (c / v) % 10 === 0 && c / v >= 20)); return ds.length ? op("÷", pick(ds)) : null; }]] },
  // 11~13살(글로벌 앱 상단): 큰 수의 +/−, 곱셈구구 넘는 ×, 나누어떨어지는 ÷만. 무리 수는 늘 양의 정수
  11: { start: 40, max: 3000, ms: [500, 1000, 2000], slow: 0.65, label: "5학년", ops: [
    [2, c => nz("+", c < 1000 ? R10(10, Math.min(990, 3000 - c)) : R100(100, Math.min(1000, 3000 - c)))],
    [2, c => c < 200 ? null : nz("−", c < 1000 ? R10(10, Math.min(500, c - 20)) : R100(100, Math.min(2000, c - 100)))],
    [3, c => mulE(c, 3000, [10, 11, 12])],
    [3, c => divE(c, [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 10)]] },
  // 12-17 대표님 "12세 피자퍼레이드 문제난이도가 어렵던데": first stage had 610×9, 4990 +500 or ×2 (crowd up to 6000). Now up to 3000
  12: { start: 50, max: 3000, ms: [500, 1500, 2500], slow: 0.65, label: "6학년", ops: [
    [2, c => nz("+", c < 1000 ? R10(50, Math.min(900, 3000 - c)) : R100(100, Math.min(1000, 3000 - c)))],
    [2, c => c < 500 ? null : nz("−", c < 2000 ? R10(10, Math.min(900, c - 50)) : R100(100, Math.min(1500, c - 500)))],
    [3, c => mulE(c, 3000, [10, 11, 12, 20])],
    [3, c => divE(c, [2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15], 20)]] },
  13: { start: 100, max: 9999, ms: [2000, 5000, 9000], slow: 0.7, label: "중1", ops: [
    [2, c => nz("+", c < 1000 ? R10(100, Math.min(900, 9999 - c)) : R100(100, Math.min(3000, 9999 - c)))],
    [2, c => c < 300 ? null : nz("−", c < 2000 ? R10(50, Math.min(900, c - 50)) : R100(100, Math.min(3000, c - 100)))],
    [3, c => mulE(c, 9999, [10, 11, 12, 15, 16, 20, 25])],
    [3, c => divE(c, [2, 3, 4, 5, 6, 8, 9, 10, 12, 15, 16, 20], 20)]] },
};
const opLabel = o => o.steps ? o.steps.map(t => t.op + t.v).join(" → ") : o.op + o.v;
const opHead = o => o.steps ? o.steps[0].op : o.op;
function applyOp(o, c) {
  if (o.steps) return o.steps.reduce((x, t) => applyOp(t, x), c);
  switch (o.op) { case "+": return c + o.v; case "−": return c - o.v; case "×": return c * o.v; case "÷": return Math.floor(c / o.v); }
}
// 12-08 ZIZZAN app: parent picks which operations to practise (ZIZZAN.ops() -> null = all, or {add:1, mul:1, ...})
const OP_KIND = { "+": "add", "−": "sub", "×": "mul", "÷": "div" };
const opsAllow = () => { try { return !S?.demo && window.ZIZZAN && window.ZIZZAN.ops ? window.ZIZZAN.ops() : null; } catch (e) { return null; } };
const opOk = (o, allow) => !allow || (o.steps ? o.steps.every(t => t && allow[OP_KIND[t.op]]) : allow[OP_KIND[o.op]]);
function randOp1(c, age, allow) {
  const list = AGE[age].ops;
  for (let t = 0; t < 40; t++) {
    let r = Math.random() * list.reduce((s, x) => s + x[0], 0);
    for (const [w, fn] of list) { if ((r -= w) <= 0) { const o = fn(c); if (o && opOk(o, allow)) return o; break; } }
  }
  return null;
}
function randOp(c, age) {
  const allow = opsAllow();
  const o = randOp1(c, age, allow);
  if (o || !allow) return o;
  // this age has no allowed op for crowd c: borrow from the nearest other age table (older first, then younger)
  for (let d = 1; d <= 8; d++) for (const a of [age + d, age - d]) { if (!AGE[a]) continue; const b = randOp1(c, a, allow); if (b) return b; }
  return null;   // nothing in any table fits this crowd: genPair falls back to opsFallback
}
// simple pair of an allowed op when no age table fits the crowd (×2/×3 may pass the age max; ÷ only exact)
function opsFallback(c, allow, M) {
  const exactDiv = () => { const ds = [2, 3, 4, 5, 6, 7, 8, 9].filter(v => c % v === 0); return ds.length >= 2 ? shuffle(ds).slice(0, 2).map(v => op("÷", v)) : null; };
  for (const k of shuffle(Object.keys(allow))) {
    if (k === "add" && c + 2 <= M) return [op("+", 1), op("+", 2)];
    if (k === "sub" && c > 3) return [op("−", 1), op("−", 2)];
    if (k === "mul" && c * 2 <= M) return [op("×", 2), op("×", 3)];
    if (k === "div") { const d = exactDiv(); if (d) return d; }
  }
  // crowd past this age's numbers (e.g. ×-only kept doubling): bring it back down — exact ÷ first, else − to a round number in range
  if (c > M) {
    const d = exactDiv(); if (d) return d;
    const a = Math.max(2, Math.round(M * 0.3)), b = Math.max(3, Math.round(M * 0.6));
    return shuffle([op("−", c - a), op("−", c - b)]);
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
  if (age >= 8 && !a.steps && !b.steps && a.op === b.op) return true; // 12-06: 8살도 같은 연산끼리(+4 vs +38)는 숫자만 비교
  if (age >= 9 && a.op === b.op) return true; // 9살+: 같은 연산끼리는 숫자만 비교 → 딱 N 으로
  const s = [a.op, b.op].sort().join("");
  return s === "+−" || s === "×÷" || s === "××" || s === "÷÷";
}
// 어려움(7살+)은 계산해야 알 수 있는 짝만: × vs + , ÷ vs −
function needsMath(a, b) { const s = [a.op, b.op].sort().join(""); return s === "+×" || s === "÷−"; }
// strict: 규칙에 맞는 짝을 못 만들면 null (부르는 쪽이 딱 N 문으로 바꿈)
function genPair(c, age, wantTrap, mMul = 1, strict = false) {
  const M = Math.round(AGE[age].max * mMul), assist = S && !S.demo ? window.ZIZZAN?.practice?.().help || 0 : 0, tier = Math.max(0, (age >= 8 ? Math.max(1, curTier()) : curTier()) - assist);   // 12-06 6th review: 8살+는 첫 판부터 "보통" 차이(차이 큰 쉬운 짝 없음)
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
  const AL = opsAllow(), fb = AL && opsFallback(c, AL, M); if (fb) return fb;
  return c > 3 ? [op("−", 1), op("−", 2)] : [op("+", 1), op("+", 2)];
}
function genTarget2(c, age) {
  const M = AGE[age].max, unit = 100;   // 12-08: 목표는 늘 몇백
  const mulDiv = () => { for (let t = 0; t < 60; t++) { const o = randOp(c, age); if (o && (o.op === "×" || o.op === "÷")) return o; } return null; };
  for (let t = 0; t < 300; t++) {
    const s1 = mulDiv(); if (!s1) return null;
    const c1 = applyOp(s1, c); if (c1 < 4 || c1 > M || c1 % 10 || sig(c1) > 2) continue;   // 둘째 단계 수가 둥글게
    const T = Math.round((c * rand(1.15, 1.9)) / unit) * unit;   // 무리가 늘어나는 둥근 목표
    if (T < unit || T > M || Math.abs(T - c1) < 10 || sig(T - c1) > 2) continue;   // 둘째 걸음도 암산되는 수
    const s2 = T > c1 ? op("+", T - c1) : op("−", c1 - T);
    const s1b = mulDiv(); if (!s1b || (s1b.op === s1.op && s1b.v === s1.v)) continue;
    const c1b = applyOp(s1b, c); if (c1b < 4 || c1b > M || c1b % 10 || sig(c1b) > 2) continue;
    const B0 = T * (1 + (Math.random() < 0.5 ? -1 : 1) * rand(0.1, 0.3)), B = c1b + Math.round((B0 - c1b) / 10) * 10;   // 둘째 단계도 10 단위로
    if (B === T || B < 1 || B > M || Math.abs(B - c1b) < 10 || sig(B - c1b) > 2) continue;
    const s2b = B > c1b ? op("+", B - c1b) : op("−", c1b - B);
    const A = { steps: [s1, s2] }, Bo = { steps: [s1b, s2b] };
    return { opts: Math.random() < 0.5 ? [A, Bo] : [Bo, A], target: T };
  }
  return null;
}
function genTarget(c, age) {
  if (age >= 11 && Math.random() < 0.3) { const g2 = genTarget2(c, age); if (g2) return g2; }   // 12-17 two-step targets less often (was half)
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
// 12-17 대표님 "6~12세 수준": which gimmicks an age meets, and at most 2 in one stage (kept in this order).
const MECH_AGE = { gate3: 6, roll: 6, cage: 6, moving: 8, fever: 8, lock: 10, order: 10, slip: 10 };
function mechFor(m, age) {
  const o = {}; let n = 0;
  for (const k of Object.keys(m)) if (k !== "intro" && MECH_AGE[k] != null && age >= MECH_AGE[k] && n < 2) { o[k] = 1; n++; }
  if (m.intro && o[m.intro]) o.intro = m.intro;
  return o;
}
function levelCourse(i, mech) {
  const L = LEVELS[i];
  if (L.boss) { // 12-05 2nd review "판이 짧다(약 45초)": 대장 앞에 문 하나·무리 하나를 더 넣는다
    const c = STAGES[L.w].course.map(e => e.slice()), b = c.pop(), p = b[1] - 600;
    c.push(["gate", p], ["swarm", p + 1800], ["boss", p + 3800]); return c;
  }
  const M = mech || L.mech, ex = [M.lock && "lock", M.slip && "slip", M.roll && "roll"].filter(Boolean), ev = [];
  let p = 1400, xi = 0;
  const total = 8 + L.n + L.w;   // 12-05: 6 → 8 (판 길이 약 +8초)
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
function unlockedL() {
  const saved = lsGet(KEY("lvl"));
  // Legacy saves count worlds. Resolve the whole world before converting to a level.
  const level = saved == null ? wholeLevel(lsGet(KEY("stage"))) * 5 : wholeLevel(saved);
  return Math.min(LEVELS.length - 1, level);
}
function wholeLevel(value) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
}
function selLevel() {
  const v = lsGet(KEY("lvlsel"));
  return v == null ? unlockedL() : Math.min(unlockedL(), wholeLevel(v));
}
function unlocked() { return Math.floor(unlockedL() / 5); }   // 열린 세계
function selStage() { return Math.floor(selLevel() / 5); }
function coins() { return Math.max(0, +lsGet(KEY("coin")) || 0); }
/* 12-18 playtest: Korean screens showed these boss names in English */
const PARADE_BOSS = !window.ZDepth || window.ZDepth.paintedPack ? STAGES.map(st => st.bossName.replace(/!$/, "")) : EN ? ["River King","Moon Owl","Frost Keeper","Autumn Stag","Harvest King","Night Watcher"] : ["강물 대왕","달밤 부엉이","서리 파수꾼","가을 사슴왕","추수 대왕","밤 파수꾼"];
const UPS = EN ? [
  { id: "start", icon: "🐾", name: "Starter Friends", max: 5, desc: l => `More friends at the start (Lv ${l})` },
  { id: "ult", icon: "💥", name: "Super Move", max: 5, desc: l => `Super move ${l * 25}% faster & stronger` },
] : [
  { id: "start", icon: "🐾", name: "출발 친구", max: 5, desc: l => `출발할 때 친구 더 많이 (${l}단계)` },
  { id: "ult", icon: "💥", name: "필살기", max: 5, desc: l => `필살기 ${l * 25}% 더 빨리·세게` },
];
const UP_COST = [15, 30, 50, 80, 120];
// 12-17 대표님 "6~12세 수준": shop cut to 2 power-ups (start friends, super move). Old Streak Shield / Treat Storm
// levels are paid back once in bones (sum of what they cost) and dropped from the save.
// 12-17 fix: the refund was two writes that could each fail silently (full storage). Coin write failed = refund lost;
// save write failed = paid again on the next call. Now three steps, each safe to try again on a later call:
//  1) one write drops the old levels and notes the bones owed (owe) and the wallet at that moment (at);
//  2) the wallet gets owe (read fresh, so bones earned meanwhile are kept);  3) the note is cleared.
// If 3 fails after 2 worked, the wallet no longer equals `at`, so the next call only clears the note (no second pay).
function lsPut(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
function ups() { let o = {}; try { o = JSON.parse(lsGet(KEY("ups")) || "{}"); } catch (e) {}
  if (!o || typeof o !== "object" || Array.isArray(o)) o = {};
  // 12-17 대표님 "Fix both": in the app the two items now grow with right answers (ZGear), so levels bought with
  // bones are paid back the same way (start, ult) instead of being wasted.
  const OLD = ED.id === "app" ? ["shield", "storm", "start", "ult"] : ["shield", "storm"];
  let back = 0; for (const id of OLD) if (o[id] != null) { const l = Math.max(0, Math.min(id === "shield" ? 3 : 5, +o[id] || 0)); for (let i = 0; i < l; i++) back += UP_COST[i]; }
  if (back || OLD.some(id => id in o)) {
    const n = Object.assign({}, o); for (const id of OLD) delete n[id]; if (back) { n.owe = back; n.at = coins(); }
    if (lsPut(KEY("ups"), JSON.stringify(n))) {
      // A failed credit must remain payable even if a later round changes the wallet.
      if (back && !lsPut(KEY("coin"), String(n.at + back))) {
        lsPut(KEY("ups"), JSON.stringify(o));
        return {start: Math.min(5,Math.max(0,o.start|0)), ult: Math.min(5,Math.max(0,o.ult|0))};
      }
      o = n;
    }
  }
  if (o.owe > 0 && (back || coins() !== o.at || lsPut(KEY("coin"), String(coins() + o.owe)))) {
    const n = Object.assign({}, o); delete n.owe; delete n.at; if (lsPut(KEY("ups"), JSON.stringify(n))) o = n;
  }
  for (const u of UPS) o[u.id] = Math.min(u.max, Math.max(0, +o[u.id] || 0)); return o; }
// 판별 최고 별 · 오늘의 판(날짜마다 열린 판 중 하나, 코인 2배 하루 한 번) · 꾸미기(머리 위 아이템)
function bestL() {
  try {
    const saved = JSON.parse(lsGet(KEY("lbest")) || "{}");
    return saved && typeof saved === "object" ? saved : {};
  } catch (e) { return {}; }
}
// Read through a bounded view. New scores still update just their own saved entry.
function starsAt(record, level) {
  const stars = record[level];
  if (typeof stars === "string" && /^[0-3]$/.test(stars)) return Number(stars);
  return Number.isInteger(stars) && stars >= 0 && stars <= 3 ? stars : 0;
}
function bestStars() {
  const scores = bestL(), worlds = {};
  for (let i = 0; i < LEVELS.length; ++i) {
    const w = Math.floor(i / 5);
    worlds[w] = Math.max(worlds[w] || 0, starsAt(scores, i));
  }
  return worlds;
}
const todayKey = () => { const d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); };
function dailyStage() { const k = todayKey(); let h = 0; for (const ch of k) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h % (unlockedL() + 1); }   // 보너스 판(판 번호)
const dailyDone = () => unlockedL() < 3 || lsGet(KEY("daily")) === todayKey();   /* 12-06 8th review: 첫 판(1-1)부터 "Bonus stage ×2"가 떠서 헷갈림 → 3판 연 뒤부터 */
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
// 12-22 the lead pup runs at its real growth stage, and each stage earned by sums brings one more use of its own trick.
// Tricks work by themselves and never skip a gate or an answer. No adopted pup: grown look, no trick.
const PUP_SKILL = [["Streak keeper", "연속 기록 지키기"], ["Ball blocker", "공 막아주기"], ["Veggie nip", "채소 앙 물기"], ["Bring friends", "친구 데려오기"]];
const GROWN_UP = [["", ""], ["a Junior", "어린이"], ["all grown up", "다 큰 강아지"]];
function pupStage() { try { return parade ? window.ZGrowth?.view(S.captain || 0)?.stage ?? -1 : -1; } catch (e) { return -1; } }
function pupName() { return ED.cast[S.captain || 0].name; }
function pupLine(text) { return pupName() + ": " + text; }
function pupPals() { return Math.max(1, Math.round(AGE[S.age].start * 0.25)) * Math.max(1, S.grow); }
function pupTrick(id) { if (S.demo || (S.captain || 0) !== id || !(S.skill > 0)) return false; S.skill--; return true; }
function growCheck() {
  if (S.demo || !(S.grow >= 0) || S.grow > 1) return;
  window.ZGrowth?.refresh?.();
  const st = pupStage(); if (st <= S.grow) return;
  S.grow = st; S.skill++; window.ZParade?.litter?.(S.captain || 0, st);
  if (S.captain === 0) S.shields++;
  if (S.captain === 3 && S.count > 0) setCount(S.count + pupPals());
  const p = proj(S.cx, 60);
  const news = EN ? `${pupName()} is ${GROWN_UP[st][0]}!` : `${pupName()}: 나 ${GROWN_UP[st][1]} 됐어!`;
  banner(news, "#fde047");
  if (S.receipt) { S.receipt.sub = news; S.receipt.bars = null; S.receipt.until = S.t + 2.6; }   // the sum card covers the banner, so the news goes on the card
  ring(p.x, p.y - 60, "rainbow", 420, 0.8, 26); burst(p.x, p.y - 70, 50, ["#fde047", "#fff", "#facc15"], 10, 1.1, "star"); SFX.fanfare(); vib(60);
}
function newGame(age, demo, lvl) {
  const UP = demo ? { start: 0, ult: 0 } : ups(), li = lvl ?? selLevel(), LV = LEVELS[li], stg = LV.w;
  const MK = demo ? {} : mechFor(LV.mech, age), CO = demo || LV.boss ? LV.course : levelCourse(li, MK);
  // 12-17 app: the two items level up from practice (ZGear.level() 1-5, shared by the three games). No bones spent and
  // nothing saved here: for this run the better of the bought level and the practice level counts.
  const GL = !demo && ED.id === "app" ? clamp(Math.floor(+window.ZGear?.level() || 0), 0, 5) : 0;
  if (GL) { UP.start = Math.max(UP.start, GL); UP.ult = Math.max(UP.ult, GL); }
  loadWorldArt(STAGES[stg]);
  S = {
    stage: stg, lvl: li, mech: MK, up: UP, shields: 0, super: !demo && LV.boss && starsAt(bestL(), li) >= 3, daily: !demo && li === dailyStage() && !dailyDone(),
    age, mode: "run", t: 0, d: 0, speed: V, count: AGE[age].start, shown: AGE[age].start,
    cx: 0, tx: 0, score: 0, streak: 0, best: 0, correct: 0, total: 0, combo: 0, comboT: 0,
    ev: CO.map(([type, p]) => ({ type, p, spawned: false, done: false })),
    end: CO[CO.length - 1][1],
    dogs: [], parts: [], texts: [], rings: [], notes: [], balls: [],
    shake: 0, hitstop: 0, slow: 1, slowT: 0, msHit: {}, flashCol: null, flashA: 0,
    topping: parade ? accOn() : "", boss: null, battle: null, resultT: -1, bannerT: 0, banner: "", bannerCol: "#fff",
    trapLeft: 4, gatesMade: 0, gateIdx: 0, stormT: 0, stormRain: 0, tut: !demo && !lsGet("tp_tut_done"), crowdZ: 0, jump: 0, ultBtn: false, ultGauge: 0,
    tier: demo ? 1 : loadTier(age), hist: [], wrongRun: 0, lastMoveT: -1, log: [], demo: !!demo,
    credit: 0, wipes: 0, failed: false, volleys: [], tapT: 0,   // 12-12: star credit (half for stay-put), wipe count, swarm volleys
    gear: GL, gearLbl: GL ? ["Lv " + UP.start, "Lv " + UP.ult] : null,   // 12-17 item HUD labels, made once per run
  };
  if (demo) { S.count = S.shown = 14; S.dogs = []; } else for (const k in voCount) if (k !== "ask") delete voCount[k];
  syncDogs(true);
  music.on = true; music.layers = 1; music.step = 0; if (AC) music.next = AC.currentTime + 0.05;
  S.grow = S.grown0 = pupStage(); window.ZParade?.litter?.(S.captain || 0, S.grow);
  S.skill = demo ? 0 : Math.max(0, S.grow);
  if (S.skill && S.captain === 0) S.shields = S.skill;   // Olive keeps the streak through the existing shield
  const pals = S.skill && S.captain === 3 ? pupPals() : 0;
  const sb = demo ? 0 : startBonus(age, UP.start) + pals;
  if (sb) { S.count = S.shown = S.count + sb; syncDogs(true); }
  { const __zb = !demo && window.ZIZZAN?.takeBuff?.("parade"); if (__zb) { S.count = S.shown = S.count + (__zb > 1 ? 5 : 3); syncDogs(true); } }
  const ttl = `${STAGES[stg].title} ${lvLabel(li)}`;
  if (!demo) banner(sb ? t("startFr", { title: ttl, n: sb }) : t("start", { title: ttl }), "#fde047");
  if (S.skill) { S.note = pupLine(PUP_SKILL[S.captain][EN ? 0 : 1] + (S.captain === 3 ? " +" + pals : " ×" + S.skill)); S.noteT = 1.9; }
  if (!demo && MK.intro) { S.note = t("m_" + MK.intro); S.noteT = 1.9; }   // 새 장치 안내(시작 배너 다음)
}

// 강아지 배치 (해바라기 씨 배열)
if (parade) ED.cast.forEach((c, i) => { c.scale = parade.size[i]; });   // the running pack keeps the dogs' real order of size
const DOG_CAP = parade ? parade.crowd : 120;
function slot(i) {
  if (parade) return parade.slot(i,S.count);
  if (i === 0) return { x: 0, z: 0 };
  const cols = 7, row = Math.floor((i - 1) / cols), col = (i - 1) % cols;
  const n = Math.min(cols, Math.max(1, S.count - 1 - row * cols));
  return { x: (col - (n - 1) / 2) * 0.19, z: 48 + row * 68 + (col % 2) * 16 };
}   // 12-11 blind r8 "pups too small, read as a black lump": wider spread for bigger pups
function syncDogs(instant, fromX, fromZ) {
  const n = Math.min(DOG_CAP, S.count);
  while (S.dogs.length < n) {
    const i = S.dogs.length, sl = slot(i);
    if(!i && parade) S.captain=window.ZPack?.active()||0;
    S.dogs.push({ i, b: (i+(S.captain||0)+(parade ? [0,2,1,3,1,0,3,2][(i>>2)%8] : 0)) % ED.cast.length, ox: instant ? sl.x : (fromX ?? 0) - S.cx + rand(-0.3, 0.3), oz: instant ? sl.z : (fromZ ?? 100) + rand(0, 200), vy: instant ? 0 : rand(2, 4), y: 0, sc: instant ? 1 : 0, ph: Math.random() * 6 });
  }
  const puffs = Math.max(1, Math.ceil((S.dogs.length - n) / 24));   // a big loss puffs for every few pups, not all of them
  while (S.dogs.length > n) {
    const d = S.dogs.pop(), p = proj(S.cx + d.ox, d.oz + S.crowdZ);
    if (parade && d.i % puffs) continue;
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
const STORM_IMGS = () => [...TREATS, ...(solidPack?[]:goodList())].filter(im => im && (im.complete === undefined || im.complete));
function startStorm() {
  S.stormT = 6; S.stormRain = 0;
  banner(t("storm"), "#f9a8d4"); vo("storm"); SFX.fanfare(); SFX.mult(); vib(60);
  rain(6, STORM_IMGS(), -60, 24, 36); confetti(24);   // 12-04 대표님 "피자 때문에 안 보여": 46개 → 12개, 작게
  const p = proj(S.cx, S.crowdZ + 40); ring(p.x, p.y - 80, "rainbow", 520, 1.0, 30); ring(p.x, p.y - 80, "#f9a8d4", 380, 0.8, 18);
  shake(0.55); flash("#f472b6", 0.22); S.hitstop = 0.12;
}
function rain(n, imgs, y0 = -40, r0 = 34, r1 = 56) {
  for (let i = 0; i < n && S.parts.length < 900; i++) S.parts.push({ kind: "img", x: rand(20, W - 20), y: y0 - rand(0, 500), vx: rand(-40, 40), vy: rand(120, 300), g: 500, life: 3.2, max: 3.2, img: pick(imgs), r: rand(r0, r1), rot: rand(-0.5, 0.5), vr: rand(-3, 3), bounce: 1 });
}
function text(str, x, y, size = 40, col = "#fff", life = 1, vy = -70) { S.texts.push({ str, x, y, size, col, life, max: life, vy }); }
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
    ring(p.x, p.y - 30, "#facc15", 340, 0.8, 20); burst(p.x, p.y - 30, 18, ["#fde047", "#facc15", "#fff"], 7, 0.7, "star");
    banner(t("milestone", { m: S.count, unit: CROWD_UNIT }), "#facc15");   /* 12-06 7th review: "WOW! 5 pups!"인데 머리 위는 6 → 지금 수로 */ SFX.fanfare(); shake(0.3); S.score += m;
  }
}
function updateMusicLayers() { const k = S.streak; music.layers = 1 + (k >= 3) + (k >= 5) + (k >= 10); if (S.mode === "boss") music.layers = Math.max(3, music.layers); }

// 남은 일들을 최선으로 풀었을 때의 수 (문 생성용)
let forceC = null;   // 12-17 refitNext: the count right in front of the next gate
function projected() {
  if (forceC != null) return forceC;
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
const STAY_CREDIT = 0.75;   // 12-12: star credit for a right answer reached without steering or holding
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
  if (!S.demo && window.ZIZZAN && window.ZIZZAN.logAnswer) window.ZIZZAN.logAnswer({ q: c + ": " + e.opts.map(opLabel).join(" or "), k: ({ "+": "add", "−": "sub", "-": "sub", "×": "mul", "÷": "div" })[(o.steps ? o.steps[0].op : o.op)] || "other", ok, moved: moved || !!e.held });   // 12-07 ZIZZAN parent report
  // 12-12: a right answer earns full star credit only if it was a real choice: the kid steered after the gate appeared,
  // or was holding the crowd (finger down / arrow key) during the think zone. Right-by-standing-still = half credit.
  const credit = ok ? (moved || e.held ? 1 : STAY_CREDIT) : 0;
  S.log.push({ c, opts: e.opts.map(opLabel), rs, ok, genTier: e.genTier, tier: S.tier, target: e.target, moved, held: !!e.held, credit });
  if (!S.demo && e.genTier != null) adaptTier(ok, moved || !!e.held);
  const savedChain = !ok && S.shields > 0 && S.streak > 0;
  if (ok) {
    S.correct++; S.credit += credit; S.streak++; S.best = Math.max(S.best, S.streak);
    const exact = e.target != null && mine === e.target;
    const gain = 10 * S.streak * (exact ? 2 : 1) * (S.stormT > 0 ? 2 : 1); S.score += gain;
    if (S.streak % 5 === 0) startStorm();
    if (S.gear && S.ultGauge < 1) { S.ultGauge = Math.min(1, S.ultGauge + 0.12 + 0.04 * S.up.ult + 1e-9); if (S.ultGauge >= 1) SFX.ding(4); }   // 12-17 Super Move charge: 7 right answers at Lv 1, 4 at Lv 5
    shards(p.x, p.y, ROADPX * 0.9 * p.s, ROADPX * 0.9 * p.s, 60);
    SFX.shatter(); vib(30);
    if (opHead(o) === "×") { S.hitstop = 0.15; SFX.mult(); ring(p.x, p.y - 60, "rainbow", 420, 0.8, 26); shake(0.45); flash("#a855f7", 0.18); }
    else { SFX.plus(); ring(p.x, p.y - 60, "#93c5fd", 260, 0.5, 14); shake(0.2); }
    if (exact && S.mech.fever && S.stormT <= 0) startStorm();   // 딱 맞추면 토핑 폭풍(fever 판)
    if (exact) { banner(t("exact", { t: e.target }), "#facc15"); vo("exact"); burst(p.x, p.y - 60, 80, ["#fde047", "#fff", "#facc15"], 11, 1.2, "star"); SFX.fanfare(); flash("#facc15", 0.2); }
    if (!parade) text(opLabel(o), p.x + (gx < 0 ? -60 : 60), p.y - 260, o.steps ? 44 : 56, "#fff", 0.8, -90);
    if (!parade) text(t("gain", { g: gain }), 120, 92 + SAFE_T, 28, "#fde047", 0.6, -30);

  } else {
    if (S.shields > 0 && S.streak > 0) { S.shields--; if (!S.captain && S.skill > 0) S.skill--; banner(pupLine(EN ? "Streak safe!" : "기록은 내가 지켰어!"), "#7dd3fc"); ring(p.x, p.y - 60, "#7dd3fc", 300, 0.6, 18); }
    else S.streak = 0;
    SFX.soft(); vo("oops", 0.3);
    burst(p.x, p.y - 40, 20, ["#e7e5e4", "#a8a29e"], 4, 0.7);
    if (!parade) text(t("oops", { op: opLabel(o) }), p.x + (gx < 0 ? -60 : 60), p.y - 260, o.steps ? 34 : 42, "#fecaca", 0.9);
    const best = e.opts[alt];
    if (N === 2 && !o.steps && !best.steps && e.target == null && !e.shieldGate && !e.finGate) S.retry = [o.op, best.op].sort().join("");   // 다음 보통 문에서 같은 유형 다시
    if (!parade) S.miss = { t: 2.1, mine: t("missMine", { op: opLabel(o), r: mine }), line: t("missBest", { op: opLabel(best), r: other }) };   // 어두운 카드로(바닥 위에서도 읽히게)
  }
  updateMusicLayers();
  if (parade && !S.demo) {
    S.cleanGates = ok ? (S.cleanGates || 0) + 1 : 0;
    const earned = false;   // 12-17: no streak shield any more (too many things to learn for 6-12)
    if (S.cleanGates === 3) S.cleanGates = 0;
    if (earned) {
      S.shields = 1;
      ring(p.x,p.y-45,"#68edff",300,.65,18);
      SFX.fanfare();
    }
    let comparison = "";
    if (!ok) {
      const label = e.target != null ? (EN ? "Goal " : "목표 ") + e.target + " · " :
        N === 3 ? (EN ? "Biggest · " : "가장 큰 수 · ") : (EN ? "Bigger · " : "더 큰 수 · ");
      comparison = label + parade.sum(c, e.opts[bi], applyOp);
      if (comparison.length > 26) comparison = e.target == null ? other + " > " + mine : label + other;
      if (e.target != null && other !== e.target) comparison = label + (EN ? "Closer " : "더 가까운 수 ") + other;
      if ((moved || e.held) && S.age > 6) S.review = comparison;
    }
    S.receipt = {
      until: S.t + (ok ? 1.65 : 2.9), ok,
      bars: ok ? null : { mine, best: other, goal: e.target },
      line: parade.sum(c,o,applyOp),
      sub: ok ? (earned ? (EN ? "3 in a row! Streak shield" : "3연속! 연속 기록 보호막") : "") :
        savedChain ? pupName() + (EN ? ": streak safe! " : ": 기록 지켰어! ") + comparison : comparison
    };
  }
  // 12-23 Both futures: the pack the other gate would have made runs beside ours for a moment.
  if (parade && !S.demo && !S.battle && !e.shieldGate && !e.finGate && other > 0 && other !== mine)
    S.ghost = { n: other, mine, x: N === 3 ? GX3[alt] : alt === 0 ? -0.5 : 0.5, t0: S.t };
  setCount(mine, gx, 80);
  refitNext();
  if (e.spawnT != null) regenFar();
  if (S.tut && S.lastMoveT > 0 && e.gateIdx != null && e.gateIdx >= 1) { S.tut = false; lsSet("tp_tut_done", "1"); }
  if (S.count <= 0) wipe();
  growCheck();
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
// 12-12: crowd hit 0. Ages 5-6: free rescue every time (they cannot read the rule yet), but stars cap at 2 (2 still unlocks).
// Ages 7+: one rescue per stage (stars cap at 2); a second wipe ends the stage gently with a "try again" result (max 1 star).
const FREE_RESCUE_AGE = 6;
function wipe() {
  if (S.demo || S.failed) { if (S.demo) rescue(); return; }
  S.wipes++;
  if (S.age <= FREE_RESCUE_AGE || S.wipes === 1) {
    rescue();
    if (S.age > FREE_RESCUE_AGE) { S.note = t("oneRescue"); S.noteT = 1.7; }
    return;
  }
  S.failed = true; S.failDistance = S.d;
  S.battle = null; S.balls = []; S.notes = []; S.volleys = [];
  if (S.boss) { S.boss.gate = null; S.boss.charge = 0; S.crowdZ = 0; }
  S.mode = "end"; S.resultT = 1.4; S.speed = 0; S.noteT = 0;
  banner(t("tired"), "#93c5fd"); SFX.soft(); shake(0.2);
}

// ---------- 갱신 ----------
let keys = {};
const holding = gate => {
  if (keys.ArrowLeft || keys.ArrowRight) return true;
  if (!drag || !drag.touch) return !!drag;
  if (!drag.moved && performance.now()-drag.at < 110) return false;
  // A second finger can arrive after an ordinary touch has already registered.
  if (!gate.held) (drag.holds ??= []).push(gate);
  return true;
};   // 12-12: finger on screen / arrow held = deliberate lane choice
function update(dt) {
  S.t += dt;
  if (S.flashA > 0) S.flashA = Math.max(0, S.flashA - dt * 1.2);
  S.shake = Math.max(0, S.shake - dt * 1.8);
  if (S.bannerT > 0) S.bannerT -= dt;
  if (S.rescueT > 0) S.rescueT -= dt;
  if (S.noteT > 0) { S.noteT -= dt; if (S.noteT <= 0) banner(S.note, "#86efac"); }
  if (S.pizzaT > 0) S.pizzaT -= dt;
  if (S.stormT > 0) { S.stormT -= dt; S.stormRain -= dt; if (S.stormRain <= 0 && S.mode === "run") { S.stormRain = 0.9; rain(2, STORM_IMGS(), -40, 22, 32); } }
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
    if (parade && d.i) sl.x -= S.cx*.39;
    d.ox += (sl.x - d.ox) * Math.min(1, dt * 5); d.oz += (sl.z - d.oz) * Math.min(1, dt * 5);
    d.sc += (1 - d.sc) * Math.min(1, dt * 8);
    if (d.vy || d.y) { d.y += d.vy * dt * 60; d.vy -= dt * 14; if (d.y < 0) { d.y = 0; d.vy = 0; } }
    d.ph += dt * 16;
  }
  S.shown += (S.count - S.shown) * Math.min(1, dt * 10);

  if (S.mode === "run") updateRun(dt);
  else if (S.mode === "boss") updateBoss(dt);
  if (S.ultGauge >= 1 && S.age >= 6 && S.age <= 7 && (S.battle ? S.battle.t > BATTLE_GRACE : S.mode === "boss")) superMove();   // 12-17 ages 6-7: fires by itself
  if (S.volleys.length) volleyTick(dt);   // 12-12
  else if (S.mode === "end") { S.resultT += dt; if (S.resultT > 3.6 && !S.resultShown) showResult(); }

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
  let f = 1, think = false, think2 = false; S.slip = false;
  for (const e of S.ev) {
    if (S.mode !== "run") return;   // 12-12: a wipe can end the stage mid-loop
    if (e.done) continue;
    const z = e.p - S.d;
    if (!e.spawned && z < SPAWN) spawnEv(e);
    if (!e.spawned) continue;
    if ((e.type === "gate" || e.type === "target") && z < 900 && z > 120) { think = true; if (S.age >= 11 && e.opts && e.opts.some(o => o.steps)) think2 = true; if (holding(e)) e.held = true; }
    if ((e.type === "gate" || e.type === "target") && z <= 0) { passGate(e); if (S.mode !== "run") return; }
    if (e.type === "swarm" && z <= 300 && !S.battle) startBattle(e);   // 12-12: 70 -> 300, the fight now holds the army in front of the crowd
    if (e.type === "boss" && z <= BOSS_Z) { startBoss(e); return; }
    if (e.moving && e.opts && z > 260) { e.swapT = (e.swapT || 0) + dt; if (e.swapT > 1.5) { e.swapT = 0; e.opts.reverse(); e.swapFx = 0.4; SFX.whoosh(); } }
    if (e.swapFx > 0) e.swapFx -= dt;
    if (e.type === "lock" && z <= 0) passLock(e);
    if (e.type === "roll") { e.adv = (e.adv || 0) + dt * 330; if (z - e.adv <= 40) passRoll(e); }
    if (e.type === "slip") { if (z <= 0 && z > -e.len) { S.slip = true; if (!e.said) { e.said = true; banner(t("slip"), "#7dd3fc"); } } if (z <= -e.len) e.done = true; }
    if (e.type === "finish" && z <= 0) { finishRun(e); return; }
  }
  if (think) f = S.demo ? 0.7 : think2 ? 0.55 : Math.min(0.8, AGE[S.age].slow + 0.15);   // 12-08: 11살+ 두 걸음 문은 생각 구간 더 느리게(약 2.3→3.3초) // 생각 시간: 5살 약 4초, 6살 3.5초, 7살+ 3초
  music.duck = think ? 0.55 : 1;
  if (S.battle) { f = 0.08; battleTick(dt); if (S.mode !== "run") return; }   // 12-12: nearly stop during the volley fight (was 0.3) so the army stays in view
  if (S.stormT > 0 && !think && !S.battle) f *= 1.1;   // 12-04 대표님 "너무 어려워": 1.35 → 1.1 // 폭풍: 생각 구간 밖에서만 빨라짐
  S.speed += (V * f - S.speed) * Math.min(1, dt * 2.2);
  S.d += S.speed * dt;
}
// 문은 '다 맞힌다'고 예측한 수로 미리 만든다. 틀려서 실제 수가 달라지면, 아직 먼(생각 구간 전) 문을 실제 수로 다시 만든다.
function regenFar() {
  const far = S.ev.filter(x => x.spawned && !x.done && x.opts && (x.type === "gate" || x.type === "target") && x.p - S.d > 950).sort((a, b) => a.p - b.p);
  for (const x of far) {
    const keep = [x.opts, x.target]; x.opts = null; x.target = undefined;
    if (projected() === x.genC) { [x.opts, x.target] = keep; continue; }
    const keepTier = x.genTier; spawnEv(x); x.genTier = keepTier;
  }
}
// 12-17 대표님 "3000 넘는 수 나오는 판 찾아서 고쳐": gates are made for the count expected when they spawn. If the kid took
// the other door, the next gate could still hold ×2 for a bigger crowd (2110 ×2 = 4220 at age 12, max 3000), and past the
// max only −1 / −2 gates were left. After each gate, the next one is made again when one of its doors would pass the max.
function refitNext() {
  if (S.demo) return;
  const M = AGE[S.age].max, nx = S.ev.filter(x => x.spawned && !x.done && x.opts && (x.type === "gate" || x.type === "target")).sort((a, b) => a.p - b.p)[0];
  if (!nx) return;
  let c = S.count;   // the count at nx: now, plus any open lock on the way (projected() would also count the gates after nx)
  for (const x of S.ev) if (x.type === "lock" && x.spawned && !x.done && x.cond && x.p < nx.p) c = lockOk(x.cond, c) ? Math.min(lockGain(x, c), Math.max(c, M)) : c;
  /* 12-18 playtest: "딱 17 만들기" at 25 pups with +2 / +1. The target was made for the count after a swarm eats every pup it
     can, but tapping saves pups, so no door could hit it (8 of 15 target gates at age 7). Re-aim the target at one of the
     same doors from the real count (doors stay as they are), unless a swarm still lies before the gate. */
  if (nx.target != null && !nx.opts.some(o => applyOp(o, c) === nx.target) && !S.ev.some(x => x.type === "swarm" && !x.done && x.p < nx.p)) {
    const ok = nx.opts.map(o => applyOp(o, c)).filter(r => r >= 1 && r <= M && r !== c);
    const up = ok.filter(r => r > c);
    if (ok.length) { nx.target = pick(up.length ? up : ok); nx.genC = c; }
  }
  if (nx.opts.every(o => applyOp(o, c) <= M)) return;
  const tier = nx.genTier; forceC = c;
  try { nx.opts = null; nx.target = undefined; spawnEv(nx); } finally { forceC = null; }
  nx.genTier = tier;
}
function spawnEv(e) {
  e.spawned = true;
  e.spawnT = S.t; e.genTier = S.tier;
  if (e.type === "gate") {
    const c = projected();
    e.genC = c;
    const idx = e.gateIdx ?? (e.gateIdx = S.gateIdx++);
    if (!S.demo && idx < 2 && S.age < 8 && (e.opts = easyPair(c, S.age))) { e.easy = true; }   /* 12-06 7th review: 8살 첫 안내 문 "+6 vs +15" → 쉬운 짝은 7살 이하만 */
    else if (S.demo) { e.opts = c <= 60 ? [op("×", 2), op("+", ri(3, 9))] : [op("−", ri(10, 30)), op("+", ri(3, 9))]; if (Math.random() < 0.5) e.opts.reverse(); } // 첫 화면 시연: 확 불어나는 장면
    else if (mechGate(e, c)) {}
    else if (Math.random() < (S.age >= 11 ? Math.max(0.4, TARGET_P[S.tier]) : TARGET_P[S.tier])) { const g = genTarget(c, S.age); e.opts = g.opts; e.target = g.target; }
    else if (S.retry && (e.opts = retryPair(c, S.age, S.retry))) { S.retry = null; e.retried = true; }
    else {
      const trap = S.trapLeft > 0 && Math.random() < 0.45, opts = genPair(c, S.age, trap, 1, S.tier >= 1);
      if (opts) { e.opts = opts; if (trap) S.trapLeft--; }
      else { const g = genTarget(c, S.age); e.opts = g.opts; e.target = g.target; }
    }
    const AL = opsAllow();   // 12-08 parent's practice ops: special gates (easy pair, cage, order, 10-maker) can use other ops → plain pair of allowed ops
    if (AL && e.opts && !e.opts.every(o => opOk(o, AL))) { e.easy = false; e.cageGate = false; e.target = undefined; e.opts = genPair(c, S.age, false, 1, false) || e.opts; }
    if (S.mech.moving && !S.demo && e.opts && e.opts.length === 2 && e.target == null && !e.easy && Math.random() < 0.6) e.moving = true;
  } else if (e.type === "lock") { setupLock(e);
  } else if (e.type === "roll") { e.lane = Math.random() < 0.6 ? (S.cx < 0 ? -0.5 : 0.5) : pick([-0.5, 0.5]); e.adv = 0; e.hue = ri(0, 359);
  } else if (e.type === "slip") { e.len = 1500;
  } else if (e.type === "target") {
    const c = projected(); e.genC = c; let g = genTarget(c, S.age);
    const AL = opsAllow(); for (let t = 0; AL && t < 8 && !g.opts.every(o => opOk(o, AL)); t++) g = genTarget(c, S.age);   // 12-08 practice ops
    e.opts = g.opts; e.target = g.target;
  } else if (e.type === "swarm") {
    const c = projected(); e.n = S.age === 8 && c > 12 ? c - ri(4, 9) : S.age >= 9 && !S.demo ? Math.max(10, Math.round(c * 0.055) * 10) : Math.max(2, Math.round(c * STG().swarm)); if (e.n >= c) e.n = Math.max(1, c - 2); e.left = e.n;
    e.veg = []; const shown = Math.min(e.n, 100), cols = Math.min(10, Math.max(3, Math.ceil(Math.sqrt(shown * 1.3))));   // 12-23 one troublemaker per number up to 100, like our own pack
    for (let i = 0; i < shown; i++) e.veg.push({ x: ((i % cols) - (cols - 1) / 2 + (Math.floor(i / cols) % 2 ? .22 : -.22)) * (1.7 / Math.max(cols, 4)), z: Math.floor(i / cols) * 95, k: i % 3, ph: Math.random() * 6, alive: true });
  }
}
// 11-29 피자 퍼레이드: 적 무리를 다 물리치면 대왕 피자가 무리 위로 튀어나와 돌고, 피자 조각이 쏟아진다
function pizzaPop(mini = false) {   // 12-04 mini: 판 중간(무리 이긴 뒤)엔 작은 피자 잠깐 — 큰 피자가 다음 문을 가렸다
  S.pizzaMini = mini; S.pizzaT = mini ? 0.9 : 1.5;
  if(solidPack){if(mini)SFX.mult();return;}
  const sl = [ART.dish_eggplant_pizza, ART.boss_pizza].filter(Boolean);
  if (!solidPack && sl.length) rain(mini ? 5 : 26, sl, -40, mini ? 22 : 34, mini ? 32 : 56);
  const p = proj(S.cx, S.crowdZ + 200); ring(p.x, p.y - 160, "#fbbf24", 420, 0.8, 22); burst(p.x, p.y - 160, 60, ["#fde047", "#fb923c", "#ef4444", "#fff"], 10, 1.1, "star");
  SFX.mult(); shake(0.35);
}
function drawPizzaPop() {
  if (!(S.pizzaT > 0) || !ART.boss_pizza) return;
  const D = S.pizzaMini ? 0.9 : 1.5, age = D - S.pizzaT, k = age < 0.25 ? age / 0.25 * 1.2 : age < 0.4 ? 1.2 - (age - 0.25) / 0.15 * 0.2 : 1, out = S.pizzaT < 0.35 ? S.pizzaT / 0.35 : 1;
  const p = proj(S.cx, S.crowdZ + 200), cx = p.x, cy = p.y - (S.pizzaMini ? 300 : 200) - age * 40, r = (S.pizzaMini ? 60 : 150) * k;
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
    const rnd = c >= 1000 ? 100 : c >= 100 ? 10 : 1, N = Math.max(1, Math.round(c * rand(0.2, 0.65) / rnd) * rnd), cr = (c - N) * 2;   // 12-08: 큰 무리는 몇십·몇백만 내기
    if (c - N < 1 || cr > M) continue;
    const d = Math.max(1, Math.round(c * rand(0.25, 1.0) / rnd) * rnd), alt = c + d;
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
  // 12-17: the +20% reward pushed a crowd near the cap past it (2960 → 3246 at age 12); it now fits under the age max
  e.rew = hi * 2 <= M ? { mul: 2 } : { add: Math.max(1, Math.min(Math.round(hi * 0.2 / 10) * 10, Math.floor((M - hi) / 10) * 10) || 1) };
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
    setCount(Math.min(lockGain(e, S.count), Math.max(S.count, AGE[S.age].max)), 0, 80);   // 12-17 never past the age max
    refitNext();   // 12-17 a ×2 lock doubled the crowd after the next gate was made (2395 ×2 = 4790 at age 12)
  } else { banner(t("locked"), "#fca5a5"); SFX.soft(); shake(0.15); }
}
function drawLock(e, z) {
  if (z < -60 || z > SPAWN + 200 || !e.label) return;
  const fade = clamp((SPAWN + 100 - z) / 400, 0, 1) * (e.done ? Math.max(0, e.flashT || 0) : 1); if (fade <= 0) return;
  const a = proj(-0.98, z), b = proj(0.98, z), hpx = 150 * a.s, w = b.x - a.x;
  ctx.save(); ctx.globalAlpha = fade;
  if(solidPack){panel(a.x,a.y-hpx,w,hpx,9);gtext(e.label,W/2,a.y-hpx/2,77*a.s,{max:w*.8});ctx.restore();return;}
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
    burst(p.x, p.y - 30, 26, ["#fde047", "#f472b6", "#fff"], 6, 0.7); text(t("ouch", { n: lose }), p.x, p.y - 90, 40, "#fecaca"); S.streak = 0; updateMusicLayers();
    if (S.count <= 0) wipe();
  } else { text(t("dodged"), p.x, p.y - 90, 34, "#bbf7d0", 0.8); S.score += 5; SFX.ding(2); }
}
function drawRoll(e, rz) {
  if (rz > SPAWN + 200 || rz < -80) return;
  const p = proj(e.lane, Math.max(rz, -60)), r = 70 * p.s;
  if (rz < 1100) { const w = proj(e.lane, 40); ctx.strokeStyle = `rgba(239,68,68,${0.35 + 0.4 * Math.abs(Math.sin(S.t * 8))})`; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(w.x, w.y, 70 * w.s * 1.6, 20 * w.s * 1.6, 0, 0, 7); ctx.stroke(); }
  if(solidPack)return;
  ctx.fillStyle = "rgba(0,0,0,.22)"; ctx.beginPath(); ctx.ellipse(p.x, p.y, r * 0.9, r * 0.28, 0, 0, 7); ctx.fill();
  drawBall(p.x, p.y - r, r, e.hue, -S.t * 9, 0, 99);
}
function drawSlip(e, z) {
  if(solidPack)return;
  const z0 = Math.max(z, -160), z1 = z + e.len; if (z1 < -160 || z0 > 2600) return;
  const TW = 1.6, a = proj(-TW, Math.min(z1, 2600)), b = proj(TW, Math.min(z1, 2600)), c = proj(TW, z0), d = proj(-TW, z0);
  ctx.save(); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath();
  ctx.fillStyle = "rgba(186,230,253,.42)"; ctx.fill(); ctx.clip();
  ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = 6;
  for (let i = -6; i < 12; i++) { const x = ((i * 90 + S.t * 40) % 1100) - 200; ctx.beginPath(); ctx.moveTo(x, H); ctx.lineTo(x + 260, HOR); ctx.stroke(); }
  ctx.restore();
}
function finishRun(e) {
  e.done = true; S.mode = "end"; S.resultT = 1.4; S.speed = 0;
  banner(t("clear", { lv: lvLabel(S.lvl) }), "#facc15"); pizzaPop(); SFX.fanfare(); if(!solidPack)confetti(120); vo("win", 0.3);
}
function drawFinish(e, z) {
  if (z < -200 || z > SPAWN + 200) return;
  const a = proj(-1.15, z), b = proj(1.15, z), ph = 300 * a.s, sw = 14 * a.s;
  ctx.save(); ctx.globalAlpha = clamp((SPAWN + 100 - z) / 400, 0, 1);
  if(solidPack){gtext(t("goal"),W/2,a.y-ph-42*a.s,70*a.s,{c1:"#ffe3a8"});ctx.restore();return;}
  ctx.fillStyle = "#e5e7eb"; ctx.fillRect(a.x - sw / 2, a.y - ph, sw, ph); ctx.fillRect(b.x - sw / 2, b.y - ph, sw, ph);
  const bh = 46 * a.s, cells = 14, cw = (b.x - a.x) / cells;
  for (let i = 0; i < cells; i++) for (let j = 0; j < 2; j++) { ctx.fillStyle = (i + j) % 2 ? "#111827" : "#f9fafb"; ctx.fillRect(a.x + i * cw, a.y - ph + j * bh / 2, cw + 1, bh / 2 + 1); }
  gtext(t("goal"), (a.x + b.x) / 2, a.y - ph - 40 * a.s, 90 * a.s, { c1: "#fff", c2: "#fde047", c3: "#f59e0b" });
  if (ART.boss_pizza) { ctx.translate((a.x + b.x) / 2, a.y - ph - 120 * a.s); ctx.rotate(S.t * 0.8); drawFit(ART.boss_pizza, 0, 50 * a.s, 100 * a.s); }
  ctx.restore();
}
// 12-12: swarm fight with player input. The army still trades 1:1 with the crowd (slowly, ~3s for the whole army),
// but every tap throws a ball volley that pops ceil(n/6) veggies for free. Tapping 3-4/s saves most of the pups;
// no taps = the old outcome (lose n). A 0.5s grace lets the kid read "TAP" before any pup is lost.
const BATTLE_GRACE = 0.5, BATTLE_SECS = 3.2, VOLLEY_PARTS = 6, TAP_GAP = 0.12;
function startBattle(e) {
  S.battle = { e, t: 0, acc: 0, rate: Math.max(4, e.n / BATTLE_SECS), dmg: Math.max(1, Math.ceil(e.n / VOLLEY_PARTS)), saved: 0, lost: 0 }; S.speed *= 0.35;
  banner(t("charge"), "#fb7185"); vo("charge"); SFX.whoosh();
  const k = Math.floor(e.n / 4);
  if (k && pupTrick(2)) {   // Roni nips a quarter of the army first
    e.left -= k; S.battle.saved += k;
    let keep = Math.ceil(e.left * e.veg.length / e.n); for (const v of e.veg) if (v.alive && --keep < 0) v.alive = false;
    const p = proj(0, Math.max(e.p - S.d, 5));
    banner(pupLine(EN ? `Nip! -${k}` : `앙! 채소 -${k}`), "#fde047"); SFX.bark(); ring(p.x, p.y - 60, "#fde047", 300, 0.6, 18); burst(p.x, p.y - 60, 30, ["#fff", "#fef3c7", "#86efac"], 7, 0.8, "pop");
  }
}
function popVeg(e, costly) {
  e.left--; S.combo++; S.comboT = 1.2; S.score += costly ? 1 : 2;
  const alive = e.veg.filter(v => v.alive);
  const shownLeft = Math.min(alive.length, Math.ceil(e.left * e.veg.length / e.n));
  let v = null;
  if (alive.length > shownLeft) { v = alive[0]; v.alive = false; }
  const zz = e.p - S.d + (v ? v.z : 0), p = proj(v ? v.x : S.cx + rand(-0.4, 0.4), Math.max(zz, 5));
  // 팝콘처럼 터지고 맛있는 요리로 변신
  burst(p.x, p.y - 20, 10, ["#fff", "#fef3c7", "#fde047"], 5, 0.6, "pop");
  if(solidPack){
    const bits=S.ingredients||(S.ingredients=[]);
    if(bits.length>=18)bits.shift();
    bits.push({start:S.t,x:v?v.x:S.cx,z:Math.max(zz,5),kind:S.combo%6,drift:rand(-76,76)});
  }else S.parts.push({ kind: "img", x: p.x, y: p.y - 20, vx: rand(-160, 160), vy: rand(-620, -420), g: 900, life: 1.1, max: 1.1, img: goodImg(v ? v.k : ri(0, 2)), r: 56, pop: 1, rot: 0, vr: rand(-6, 6) });
  SFX.pop(S.combo % 25);
  if (costly) setCount(S.count - 1);
}
// 12-17 app Super Move (only with practice items, S.gear): right answers charge it, faster and stronger with the item
// level. It only fires at something worth it: a veggie army (a share pops for free) or a boss ball in the air (knocked
// away). A tap fires it at every age; ages 6-7 also get it by itself (update()).
function superMove() {
  if (!(S.ultGauge >= 1)) return false;
  const lv = S.up.ult, b = S.battle, bo = S.boss; let p = null;
  if (b && S.mode === "run" && b.e.left > 0) {
    const e = b.e, k = Math.min(e.left, Math.ceil(e.n * (0.25 + 0.1 * lv)));
    e.left -= k; b.saved += k; S.score += k * 2;
    let keep = Math.ceil(e.left * e.veg.length / e.n); for (const v of e.veg) if (v.alive && --keep < 0) v.alive = false;
    p = proj(0, Math.max(e.p - S.d, 5));
  } else if (bo && S.mode === "boss" && bo.phase === 1) {
    let live = 0; for (const x of S.balls) if (!x.hit) live++;
    if (!live) return false;
    S.balls.length = 0; bo.hp = Math.max(0.72, bo.hp - 0.03 * (1 + lv)); bo.hitT = 0.3; bo.hitPop = 1; S.score += 20;
    p = bossPos();
  } else return false;
  S.ultGauge = 0;
  for (const d of S.dogs) d.vy = rand(4, 6);
  banner(EN ? "Super Move!" : "필살기!", "#fde047"); SFX.mult(); SFX.bark(); shake(0.5); flash("#fde047", 0.2); vib(60);
  ring(p.x, p.y - 80, "rainbow", 460, 0.8, 26); burst(p.x, p.y - 80, 40, ["#fde047", "#fff", "#fb923c"], 9, 0.9, "star");
  return true;
}
function throwVolley() {
  const b = S.battle; if (!b || S.mode !== "run" || S.t - S.tapT < TAP_GAP) return;
  S.tapT = S.t; b.taps = (b.taps || 0) + 1; superMove();
  const e = b.e, alive = e.veg.filter(v => v.alive), balls = [];
  for (let i = 0; i < 4; i++) {
    const d = S.dogs.length ? pick(S.dogs) : null, sp = proj(S.cx + (d ? d.ox : rand(-0.2, 0.2)), (d ? d.oz : 40) + S.crowdZ);
    balls.push({ sx: sp.x, sy: sp.y - 40, v: alive.length ? pick(alive.slice(0, 8)) : null, dx: rand(-0.3, 0.3), hue: ri(0, 359), bi: ri(0, BALL_NAMES.length - 1), d: i * 0.03 });
  }
  S.volleys.push({ e, t: 0, T: 0.3, balls, hit: false });
  if (ED.id !== "hub" && Math.random() < 0.4) SFX.bark(); else SFX.whoosh();
  vib(15);
}
function volleyTick(dt) {
  for (const vl of S.volleys) {
    vl.t += dt;
    if (!vl.hit && vl.t >= vl.T) {
      vl.hit = true;
      const b = S.battle;
      if (b && b.e === vl.e) for (let j = 0; j < b.dmg && vl.e.left > 0; j++) { popVeg(vl.e, false); b.saved++; }
      if (S.parts.length < 860) for (const bl of vl.balls) { const p = volleyPos(vl, bl, 1); S.parts.push({ kind: "ball", x: p.x, y: p.y, vx: rand(-260, 260), vy: rand(-480, -300), g: 1500, life: 0.9, max: 0.9, r: 14, hue: bl.hue, rot: 0, vr: rand(-12, 12), bounce: 1, bi: bl.bi, sqT: 0.2 }); }
      SFX.ballHit(ri(0, 9)); shake(0.08);
    }
  }
  S.volleys = S.volleys.filter(v => v.t < v.T + 0.05);
}
function volleyPos(vl, bl, k) {
  const z = vl.e.p - S.d, tp = proj(bl.v ? bl.v.x : bl.dx, Math.max((bl.v ? bl.v.z : 60) + z, 5));
  const tx = tp.x, ty = tp.y - 50 * tp.s - 20;
  return { x: bl.sx + (tx - bl.sx) * k, y: bl.sy + (ty - bl.sy) * k - Math.sin(k * Math.PI) * 160 };
}
function drawVolleys() {
  for (const vl of S.volleys) for (const bl of vl.balls) {
    const k = clamp((vl.t - bl.d) / (vl.T - bl.d), 0, 1); if (k <= 0 || vl.hit) continue;
    const p = volleyPos(vl, bl, k); drawBall(p.x, p.y, 20 - k * 6, bl.hue, vl.t * 14, 0, bl.bi);
  }
}
function battleTick(dt) {
  const b = S.battle, e = b.e;
  b.t += dt;
  if (b.t > BATTLE_GRACE) b.acc += b.rate * dt;
  while (b.acc >= 1 && e.left > 0 && S.count > 0) { b.acc -= 1; b.lost++; popVeg(e, true); }
  if (S.combo > 0 && S.combo % 50 === 0) { SFX.ding(4); shake(0.1); }   // 콤보 글자는 HUD 하나만(겹침 방지)
  if (e.left <= 0 || S.count <= 0) {
    e.done = true; S.battle = null;
    refitNext();   // 12-17 the next gate was made as if the swarm ate e.n pups; it usually eats far fewer (gate for 1185, crowd 2395)
    if (S.count > 0) { if(!solidPack)banner(t("pizza"), "#fbbf24"); confetti(solidPack?12:80); SFX.fanfare(); S.score += 20; vib(40); pizzaPop(true); }
    else wipe();
  }
}

// ---------- 대장전 ----------
function startBoss(e) {
  e.done = true; S.mode = "boss"; S.speed = 0;
  S.boss = { hp: 1, phase: 0, t: 0, throwT: 1.5, throws: 0, noteT: 0, x: 0, hitT: 0, shield: 0, gate: null, charge: 0, dead: false, intro: 2.2, ultT: -1 };
  banner(parade?PARADE_BOSS[S.stage]:S.super ? t("superPre") + STG().bossName : STG().bossName, S.super ? "#facc15" : "#f87171"); SFX.boom(); shake(0.6); flash(S.super ? "#a16207" : "#7f1d1d", 0.3);
  updateMusicLayers(); music.bpm = 140; vo("boss", 0.6);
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
        const hitsPack = Math.abs(S.cx - ball.tx) < (ball.big ? 0.36 : 0.24);
        if (hitsPack && pupTrick(1)) {   // Dough stands in front
          banner(pupLine(EN ? "Blocked it!" : "내가 막았어!"), "#7dd3fc"); ring(p.x, p.y - 60, "#7dd3fc", 300, 0.6, 18); SFX.ballHit(3); SFX.bark(); shake(0.2); vib(30);
        } else if (hitsPack) {
          const lose = Math.max(1, Math.round(S.count * (ball.big ? 0.14 : 0.06))); setCount(S.count - lose); if (ball.big) shake(0.4);
          burst(p.x, p.y - 20, 30, ["#22c55e", "#86efac", "#f97316"], 6, 0.8); shake(0.35); SFX.soft();
          text(t("ouch", { n: lose }), p.x, p.y - 80, 40, "#fecaca"); S.streak = 0; updateMusicLayers();
          if (S.count <= 0) wipe();
        } else { text(t("dodged"), p.x, p.y - 80, 32, "#bbf7d0", 0.8); S.score += 5; SFX.ding(2); burst(p.x, p.y - 10, 12, ["#bbf7d0", "#fff"], 4, 0.5, "star"); }
      }
    }
    S.balls = S.balls.filter(x => x.t < x.T + 0.05);
    if (b.throws >= STG().throws + (S.super ? 2 : 0) && !S.balls.length) startShield();
  } else if (b.phase === 2) {
    const g = b.gate;
    if (g && !g.done) {
      g.z -= dt * 150; const think = g.z > 90;
      music.duck = think ? 0.55 : 1; if (think && holding(g)) g.held = true;
      if (g.z <= 0) { passGate(g, 1); if (S.mode !== "boss") return; b.charge = 0.0001; }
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
        if (b.next === 3) startFinisher(); else newShieldGate();
      }
    }
  } else if (b.phase === 3) {
    if (b.ultT >= 0) ultTick(dt);
    else finisherTick(dt);
  }
}
// 12-12: boss finisher (replaces the single ult tap). 2 right answers (ages 5-6) or 3 (7+) on fast boss gates; each right
// answer = a big hit (pups lunge, boss HP drops a step). Wrong = the boss shrugs it off and a new, easier problem comes.
// The last hit triggers the old hero super move as the KO animation. Gate travel: 2.3s (<=6) / 1.9s (7+), so ~6-10s total.
const FIN_SPEED = () => (S.age <= 6 ? 130 : 160);
function startFinisher() {
  const b = S.boss; b.phase = 3; b.t = 0; b.fin = { need: S.age <= 6 ? 2 : 3, got: 0, miss: 0, wait: 0.9, lunge: 0 };
  banner(t("finStart"), "#fde047"); vo("ult", 0.2); SFX.ding(0);
}
function newFinGate() {
  const b = S.boss, c = S.count, f = b.fin;
  // after a miss, generate at the easiest tier (bigger gap, no traps) so the kid can land it
  const keepTier = S.tier; if (f.miss > 0) S.tier = 0;
  let opts = null;
  try { opts = genPair(c, S.age, false, S.age <= 8 ? 1 : 1.6); } finally { S.tier = keepTier; }
  b.gate = { opts, z: BOSS_Z - 40, done: false, finGate: true, spawnT: S.t };
  SFX.whoosh();
}
function finisherTick(dt) {
  const b = S.boss, f = b.fin; if (!f) return;
  if (f.lunge > 0) { f.lunge += dt; S.crowdZ = Math.sin(Math.min(1, f.lunge / 0.7) * Math.PI) * (BOSS_Z - 60); if (f.lunge >= 0.7) { f.lunge = 0; S.crowdZ = 0; } }
  if (f.wait > 0) {
    f.wait -= dt;
    if (f.wait <= 0) { if (f.got >= f.need) fireUlt(); else newFinGate(); }
    return;
  }
  const g = b.gate; if (!g || g.done) return;
  g.z -= dt * FIN_SPEED(); const think = g.z > 90;
  music.duck = think ? 0.55 : 1; if (think && holding(g)) g.held = true;
  if (g.z > 0) return;
  const ok = passGate(g, 1); if (S.mode !== "boss") return;
  const bp = bossPos();
  if (ok) {
    f.got++; f.lunge = 0.0001;
    S.hitstop = 0.18; shards(bp.x, bp.y - 60, 260, 240, 90); SFX.boom(); shake(0.7); vib(60);
    ring(bp.x, bp.y - 120, "rainbow", 480, 0.8, 26); flash("#fde047", 0.22); burst(bp.x, bp.y - 140, 60, ["#fde047", "#fff", "#fb923c"], 10, 1.0, "star");
    b.hp = Math.max(0.08, 0.38 * (f.need - f.got) / f.need); b.hitT = 0.35; b.hitPop = 1; S.score += 40;
    text(t("finHit"), bp.x, bp.y - 300 * bp.s - 40, 56, "#fde047", 0.9);
    f.wait = f.got >= f.need ? 0.8 : 0.9;
  } else {
    f.miss++; b.hitPop = 0.5; SFX.soft(); shake(0.15);
    banner(t("shrug"), "#fde68a");
    f.wait = 1.2;
  }
}
function startShield() {
  const b = S.boss; b.phase = 2; S.balls = [];
  newShieldGate();
}
function newShieldGate() {
  S.lastMoveT = -1;
  const b = S.boss, c = S.count;
  const opts = genPair(c, S.age, false, S.age <= 8 ? 1 : 1.6), rs = opts.map(o => applyOp(o, c));
  const hi = Math.max(...rs), lo = Math.min(...rs);
  b.shield = lo + Math.floor((hi - lo) / 2);
  if (b.shield < 1) b.shield = 1;
  b.gate = { opts, z: BOSS_Z - 40, done: false, shieldGate: true, spawnT: S.t };
  banner(t("shieldNum"), "#7dd3fc"); vo("shield", 0.4); SFX.whoosh();
}
function fireUlt() {
  const b = S.boss; if (b.ultT >= 0) return;
  b.ultT = 0; S.ultBtn = false; S.jump = 1;
  for (const d of S.dogs) d.vy = rand(5, 8);
  if (ED.id !== "hub") for (let i = 0; i < 3; i++) SFX.bark(i * 0.19); else { SFX.mult(); SFX.fanfare(); }
  banner(ED.id === "hub" ? t("ultKid", { name: castOf(S.kid).name }) : ED.ultName, "#fde047");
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
    SFX.boom(); SFX.boom(); shake(1); vib(150);
    for (let i = 0; i < (solidPack?1:5); i++) ring(bp.x, bp.y - 120, i % 2 ? "#fde047" : "rainbow", 300 + i * 120, 1 + i * 0.15, 24);
    burst(bp.x, bp.y - 120, solidPack?28:160, ["#fde047", "#fb923c", "#f43f5e", "#22c55e", "#fff"], 14, 1.6, "star");
    flash("#fb923c", 0.3); S.score += 100;
  }
  if (prev < 2.1 && b.ultT >= 2.1) {
    banner(STG().win, "#facc15"); vo("win", 0.3); SFX.fanfare(); confetti(solidPack?30:160);
    if(!solidPack)rain(36, TREATS.filter(i => i.complete && i.naturalWidth)); if(!solidPack)rain(30, goodList());
  }
  if (b.ultT >= 2.6 && S.mode !== "end") { S.mode = "end"; S.resultT = 0; music.bpm = 128; }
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
function renderBook(open = false) {
  const own = bookGet();
  $("bookBtnN").textContent = own.length + "/" + STICKERS.length;
  if (parade && !open) return;
  $("bookGrid").innerHTML = STICKERS.map(([id, src, name]) => `<div class="stk${own.includes(id) ? " own" : ""}"><img src="${src}" alt=""><span>${own.includes(id) ? name : "?"}</span></div>`).join("");
  $("bookCount").textContent = `${own.length} / ${STICKERS.length}`;

}
function showResult() {
  S.resultShown = true;
  if (!S.demo && !S.failed && S.total && S.credit/S.total>=.5) window.ZGrowth?.win(S.captain||0,"parade",!!S.boss?.dead);
  if (window.ZIZZAN && window.ZIZZAN.logRun) window.ZIZZAN.logRun();   // 12-07 ZIZZAN parent report: games played
  if (!S.demo) window.ZBook?.finish("parade", !S.failed && S.boss?.dead ? String(STG().id) : null);   // 12-17 one call per real game; a beaten boss passes its stage id (the book keeps the first one only)
  // 12-12: stars use credit (stay-put right answers = 0.5), capped at 2 after a rescue and at 1 when the stage ended in a wipe
  const ratio = S.total ? S.credit / S.total : 0, stars0 = ratio >= 0.8 ? 3 : ratio >= 0.5 ? 2 : 1;
  const stars = S.failed ? Math.min(1, stars0) : S.wipes > 0 ? Math.min(2, stars0) : stars0;
  const aw = awardStickers(stars), box = $("newStk");
  // 코인: 정답 2 + 별 5 + 처음 깬 판 20. 별 2개 이상이면 다음 스테이지 열림
  const li = S.lvl, LV = LEVELS[li], last = LEVELS.length - 1;
  const firstClear = stars >= 2 && unlockedL() === li && li < last;
  const bl = bestL(), wasBest = starsAt(bl, li); if (stars > wasBest) { bl[li] = stars; lsSet(KEY("lbest"), JSON.stringify(bl)); }
  const mult = (S.super ? 2 : 1) * (S.daily ? 2 : 1);
  const earn0 = (S.correct * 2 + stars * 5 + (firstClear ? 20 : 0)) * mult, earn = window.ZIZZAN?.settle ? window.ZIZZAN.settle(earn0, S.correct, { bank: false, toast: true, delay: 1500 }).bones : earn0;
  if (S.daily) lsSet(KEY("daily"), todayKey());
  lsSet(KEY("coin"), String(coins() + earn));
  if (firstClear) lsSet(KEY("lvl"), String(li + 1));
  const nxt = STAGES[LEVELS[Math.min(last, li + 1)].w], canNext = li < last && unlockedL() > li, allDone = li === last && stars >= 2;
  $("next").classList.toggle("hide", !canNext && !allDone);
  if (canNext) { $("next").textContent = t("next", { icon: nxt.icon, name: `${lvLabel(li + 1)} ${nxt.name}` }); $("next").dataset.to = String(li + 1); }
  else if (allDone) { $("next").innerHTML = t("allDone"); $("next").dataset.to = "4"; }
  $("rtitle").textContent = S.failed ? t("failTitle") : LV.boss ? STG().win : t("clear", { lv: lvLabel(li) });
  // 11-29: 결과 화면 축하 — 주인공 넷이 위에서 통통 뛴다(별 수만큼 높이)
  $("rdogs").innerHTML = ED.cast.map((c, i) => `<img src="${c.sticker}" alt="" style="animation-delay:${i * 0.12}s;--hop:${8 + stars * 6}px" onerror="this.remove()">`).join("");
  const why = [S.daily ? t("whyDaily", { coin: ED.coin.name }) : "", S.super ? t("whySuper", { coin: ED.coin.name }) : ""].filter(Boolean).join(" · ");
  const superNew = stars >= 3 && wasBest < 3 && LV.boss;
  // 12-08 store blind "results too wordy": no "New stage unlocked!" line (Next button names it), no "New sticker!" label
  const wipeNote = !S.failed && S.wipes > 0 && stars0 > 2 ? `<div class="unlock dim">${t("capNote")}</div>` : "";
  $("coinGain").innerHTML = (earn > 0 ? `${ED.coin.icon} +${earn}${why ? ` <small>${why}</small>` : ""}` : "") + wipeNote + (allDone && wasBest < 2 ? `<div class="unlock">${t("allClear")}</div>` : "") + (superNew && !firstClear ? `<div class="unlock">${t("superNext")}</div>` : "") + (firstClear || S.failed ? "" : stars < 2 && li < last && unlockedL() === li ? `<div class="unlock dim">${t("need2")}</div>` : stars < 3 && !superNew && LV.boss ? `<div class="unlock dim">${t("nextGoal", { g: t("goal3") })}</div>` : "");
  if (firstClear) setTimeout(() => { SFX.fanfare(); confetti(80); vo("stage"); }, 2600);
  else if (aw.got.length) setTimeout(() => vo("sticker"), 1900);
  box.innerHTML = aw.got.length ? aw.got.map(([, src, name], i) => `<div class="nst" style="animation-delay:${1.9 + i * 0.35}s"><img src="${src}" alt="" onerror="this.className='noimg';this.insertAdjacentHTML('afterend','<div class=emo>⭐</div>')"><span>${name}</span></div>`).join("")
    : `<div class="nlab">${t("starsPlus", { n: stars })}</div>`;
  box.innerHTML += `<div class="bookprog">📒 ${aw.own} / ${STICKERS.length}</div>`;
  aw.got.forEach((_, i) => setTimeout(() => { SFX.ding(7 + i * 2); confetti(20); }, 1900 + i * 350));
  renderBook();
  $("result").classList.toggle("young", S.age <= 6);   // 12-05 4th review "5살 결과 화면 글자 많음": 맞힌 수·보너스 문장·스티커 이름·도감 수 숨김(그림·별·버튼만)
  if(parade){
    $("result").classList.toggle("podium",solidPack);
    $("rdogs").textContent= (EN ? "STAGE " : "스테이지 ")+lvLabel(li);
    if(canNext)$("next").textContent=(EN ? "Next   " : "다음   ")+lvLabel(li+1)+"   ›";
  }
  $("grewUp")?.remove();
  if (S.grown0 >= 0 && S.grow > S.grown0) {   // the pup grew during this run: show it before the stars
    const c = ED.cast[S.captain || 0], el = document.createElement("div"); el.id = "grewUp";
    const im = document.createElement("img"); im.alt = ""; im.src = S.grow === 1 ? `../village/mypup/${c.id}_junior_happy.webp` : c.sticker; im.onerror = () => im.remove();
    const tx = document.createElement("span"), b = document.createElement("b"), sm = document.createElement("small");
    b.textContent = EN ? `${c.name} is ${GROWN_UP[S.grow][0]}!` : `${c.name}: 나 ${GROWN_UP[S.grow][1]} 됐어!`;
    sm.textContent = PUP_SKILL[S.captain || 0][EN ? 0 : 1] + " ×" + S.grow;
    tx.append(b, sm); el.append(im, tx); $("coinGain").before(el);
  }
  if (S.failed) $("again").parentElement.before(window.ZLoseProgress({
    key: KEY("progress"), stage: li, distance: S.failDistance, end: S.end, young: S.age <= 6, ko: !EN
  }));
  $("result").classList.remove("hide");
  const picks = S.log.filter(x => x.moved || x.held);
  const auto = S.log.length - picks.length;
  const fraction = picks.length && picks.filter(x => x.ok).length + "/" + picks.length;
  const result = picks.length ? (EN ? fraction + " correct picks" : "직접 " + fraction + " 정답") :
    (EN ? "No picks" : "직접 선택 0개");
  $("rinfo").textContent = !S.total ? "" : result + (auto ? (EN ? " · " + auto + " auto" : " · 자동 " + auto + "개") : "");
  if(parade && S.review){
    const hint=document.createElement("div");
    hint.textContent=S.review;
    hint.style.cssText="color:#ffda90;font-weight:600;line-height:1.4";
    $("rinfo").append(hint);
  }
  const els = [...document.querySelectorAll(".star")];
  els.forEach(e => e.className = "star");
  els.forEach((e, i) => setTimeout(() => { e.classList.add("slam"); if (i < stars) { e.classList.add("on"); SFX.slam(i); shake(0.4); confetti(30); } else SFX.soft(); }, 400 + i * 450));
  const sc = $("score"); let shown = 0; const target = S.score, t0 = performance.now();
  (function up() { const k = Math.min(1, (performance.now() - t0) / 1400); shown = Math.round(target * (1 - Math.pow(1 - k, 3))); sc.textContent = t("pts", { n: shown }); if (k < 1) requestAnimationFrame(up); else SFX.ding(5); })();
  window.__TP_RESULT = { stars, stars0, credit: S.credit, wipes: S.wipes, failed: S.failed, score: S.score, correct: S.correct, total: S.total, count: S.count };
}

// ---------- 그리기 ----------
// ---------- 고정 배경 층 캐시(11-29 최적화) ----------
// 매 프레임 화면 전체를 칠하던 하늘·배경 그림·전등 빛·바닥 그라데이션, 식탁 위 조명 웅덩이·먼 안개를
// 판(스테이지)·화면 크기마다 한 번만 그려 두고 한 장씩 붙인다. 전체 칠하기 6번 → 2번(발열·버벅임 원인).
const LAYER = { key: "", base: null, over: null };
function layerCanvas(fn) {
  const c = document.createElement("canvas"); c.width = cv.width; c.height = cv.height;
  const x = c.getContext("2d"); x.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0); fn(x); return c;
}
function layers() {
  const st = STG(), bgi = ART[st.id === "table" ? "bg_room" : `bg_${st.id}`];
  const key = st.id + "|" + W + "x" + H + "|" + cv.width + "x" + cv.height + "|" + (bgi ? 1 : 0);
  if (LAYER.key === key) return LAYER;
  const L = st.light.join(","), F = st.fog.join(","), TW = 1.6;
  LAYER.base = layerCanvas(x => {
    if (bgi) { const h = W / bgi.width * bgi.height, y = HOR + 14 - h; if (y > 0) { x.fillStyle = st.sky[0]; x.fillRect(0, 0, W, y + 1); } x.drawImage(bgi, 0, y, W, h); }
    else { const g = x.createLinearGradient(0, 0, 0, HOR); g.addColorStop(0, st.sky[0]); g.addColorStop(1, st.sky[1]); x.fillStyle = g; x.fillRect(0, 0, W, HOR + 2); }
    const lg = x.createRadialGradient(W / 2, 40, 10, W / 2, 40, 460); lg.addColorStop(0, `rgba(${L},.38)`); lg.addColorStop(1, `rgba(${L},0)`); x.fillStyle = lg; x.fillRect(0, 0, W, H);
    if (st.ground) { const gg = x.createLinearGradient(0, HOR, 0, H); gg.addColorStop(0, `rgba(${F},1)`); gg.addColorStop(0.35, st.ground); gg.addColorStop(1, st.ground); x.fillStyle = gg; x.fillRect(0, HOR, W, H - HOR); }
  });
  LAYER.over = layerCanvas(x => {
    const tl = proj(-TW, 2600), tr = proj(TW, 2600), br = proj(TW, -160), bl = proj(-TW, -160);
    x.save(); x.beginPath(); x.moveTo(tl.x, tl.y); x.lineTo(tr.x, tr.y); x.lineTo(br.x, br.y); x.lineTo(bl.x, bl.y); x.closePath(); x.clip();
    const pool = x.createRadialGradient(W / 2, H * 0.62, 40, W / 2, H * 0.62, H * 0.62);
    pool.addColorStop(0, "rgba(255,236,190,.22)"); pool.addColorStop(0.6, "rgba(255,236,190,0)"); pool.addColorStop(1, "rgba(40,10,0,.28)");
    x.fillStyle = pool; x.fillRect(0, HOR, W, H - HOR); x.restore();
    const fg = x.createLinearGradient(0, HOR, 0, HOR + 120); fg.addColorStop(0, `rgba(${F},1)`); fg.addColorStop(1, `rgba(${F},0)`); x.fillStyle = fg; x.fillRect(0, HOR - 2, W, 122);
  });
  LAYER.key = key; return LAYER;
}
function drawBG() {
  const st = STG(), L = st.light.join(",");

  ctx.drawImage(layers().base, 0, 0, W, H);
  // A second layer of each world's own props gives depth without covering the route.
  if (!S.demo) {
    ctx.save();
    for (let side = -1; side <= 1; side += 2) for (let i = 0; i < 5; i++) {
      const z = 180 + ((i * 390 - S.d * 0.35) % 1950 + 1950) % 1950;
      const p = proj(side * 2.12, z), prop = st.props[(i + (side > 0 ? 1 : 0)) % st.props.length], im = ART[prop[0]];
      if (!im || p.x < -160 || p.x > W + 160) continue;
      ctx.globalAlpha = 0.55 + p.s * 0.25;
      ctx.fillStyle = "rgba(40,20,60,.18)"; ctx.beginPath(); ctx.ellipse(p.x, p.y, 50 * p.s, 10 * p.s, 0, 0, 7); ctx.fill();
      drawFit(im, p.x, p.y, prop[1] * 1.45 * p.s);
    }
    ctx.restore();
  }
  // 떠다니는 빛망울
  for (let i = 0; i < 16; i++) { const x = (i * 97 + S.t * 14) % W, y = 30 + (i * 53) % (HOR - 40); ctx.fillStyle = `rgba(${L},${0.06 + 0.05 * Math.sin(S.t * 2 + i)})`; ctx.beginPath(); ctx.arc(x, y, 6 + (i % 4) * 4, 0, 7); ctx.fill(); }
}
// 12-05 2nd review "화면 위쪽 절반이 비어 있다·대장 장면이 짧다": 달리는 내내 이 세계의 대장이 지평선 뒤에서 점점 커지며 기다린다
function drawSkyBoss() {
  if (parade && (S.d < S.end*.62 || S.receipt?.until > S.t || nextGate()?.e.target != null)) return;
  if (S.demo || S.mode !== "run" || S.tutOn) return;   // 12-05 4th review: Swipe 안내 띠가 하늘 대장 머리를 가림 → 안내가 떠 있는 동안 대장 숨김
  const st = STG(), im = ART[st.id === "table" ? "boss_pot" : `boss_${st.id}`] || (FB[st.id] && FB[st.id].boss); if (!im) return;
  const k = clamp(S.d / S.end, 0, 1), top = (W > 760 ? 100 : 70) + SAFE_T, room = HOR + 18 - ZC - (top - ZC) / ZOOM, sz = Math.min(150 + 170 * k, room);   // 위 HUD 줄 아래까지만(패드 확대 고려; VHOR 은 1행 주석 속이라 안 씀)
  if (sz < 70) return;
  const bob = Math.sin(S.t * 1.6) * 6, y = HOR + 18 + bob;
  ctx.save(); ctx.globalAlpha = 0.5 + 0.4 * k;
  const g = ctx.createRadialGradient(W / 2, y - sz * 0.45, 10, W / 2, y - sz * 0.45, sz * 0.8); g.addColorStop(0, "rgba(255,80,80,.28)"); g.addColorStop(1, "rgba(255,80,80,0)");
  ctx.fillStyle = g; ctx.fillRect(W / 2 - sz, y - sz * 1.3, sz * 2, sz * 1.4);
  drawFit(im, W / 2, y, sz);
  ctx.restore();
}
// 체크 식탁보 3색(빨강·분홍·크림) = 그록 cloth_tile 색
const CLOTH = ["#f2ecdf", "#e4908c", "#d02a2a"];
let clothPat = null;
function drawTable() {
  if (parade) return parade.track(ctx,proj,W,H,STG().id,S.d,S.stormT>0);
  const st = STG(), CL = st.floor, F = st.fog.join(","), TW = 1.6, near = -160, far = 2600, step = 90, off = S.d % (step * 2);
  // 식탁 옆면(두께)과 아래 그림자
  const a = proj(-TW, far), b = proj(TW, far), c = proj(TW * 1.08, near), d = proj(-TW * 1.08, near);
  ctx.fillStyle = st.side; ctx.beginPath(); ctx.moveTo(a.x - 8, a.y); ctx.lineTo(b.x + 8, b.y); ctx.lineTo(c.x + 40, H); ctx.lineTo(d.x - 40, H); ctx.fill();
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
      if (S.demo && z > (W > 760 ? 200 : 150)) continue;   // 12-05 4th review: 첫 화면 메뉴 사이로 먼 소품(오리)이 비침
      const p = proj(sx * 1.36, z); if (p.y > H + 80 || p.x < -150 || p.x > W + 150) continue; const s = p.s;
      const name = PROPS[(k + (sx > 0 ? (NP > 2 ? 2 : 1) : 0) + (Math.abs(sx) > 1.5 ? 1 : 0)) % NP], im = ART[name];
      ctx.fillStyle = "rgba(60,0,0,.22)"; ctx.beginPath(); ctx.ellipse(p.x, p.y, 46 * s, 14 * s, 0, 0, 7); ctx.fill();
      if (im) drawFit(im, p.x, p.y + 4 * s, PH[name] * 1.25 * s);
      if (name === "prop_candle" || name === "prop_bed_lamp") { const fl = 1 + Math.sin(S.t * 18 + k) * 0.15; ctx.fillStyle = "rgba(255,200,90,.22)"; ctx.beginPath(); ctx.arc(p.x, p.y - 128 * s, 54 * s * fl, 0, 7); ctx.fill(); }
    }
  }
}
function drawPicOp(o, cx, cy, sc, dw = 400 * sc, dh = 190 * sc) {   // 12-04 채점 "5살 문 그림이 작고 3개면 문 밖으로 삐져나옴" → 문 크기에 맞춰 크게, 3개부터 두 줄
  const n = o.v, rows = n >= 3 ? 2 : 1, cols = Math.ceil(n / rows), signW = 58 * sc, gap = 6 * sc;
  const sz = Math.max(18 * sc, Math.min(96 * sc, (dw * 0.9 - signW) / cols - gap, (dh * 0.78) / rows - gap));
  const w = cols * sz + (cols - 1) * gap, x0 = cx - (w + signW) / 2, y0 = cy - (rows * sz + (rows - 1) * gap) / 2;
  ctx.font = `${Math.round(Math.min(96 * sc, sz * 1.25))}px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.lineWidth = Math.max(2, 10 * sc); ctx.strokeStyle = "#1e1b4b"; ctx.strokeText(o.op, x0 + signW / 2, cy);
  ctx.fillStyle = o.op === "+" ? "#fde047" : "#fb7185"; ctx.fillText(o.op, x0 + signW / 2, cy);
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / cols), c = i % cols, inRow = r === rows - 1 ? n - cols * (rows - 1) : cols;
    const im = TREATS[i % TREATS.length], x = x0 + signW + (cols - inRow) * (sz + gap) / 2 + c * (sz + gap), y = y0 + r * (sz + gap), bob = Math.sin(S.t * 6 + i) * 3 * sc;
    ctx.globalAlpha *= o.op === "−" ? 0.6 : 1;
    if (im && im.complete && im.naturalWidth) ctx.drawImage(im, x, y + bob, sz, sz);
    else { ctx.fillStyle = "#fbbf24"; ctx.beginPath(); ctx.arc(x + sz / 2, y + sz / 2 + bob, sz * 0.4, 0, 7); ctx.fill(); }
    if (o.op === "−") { ctx.globalAlpha /= 0.6; ctx.strokeStyle = "#e11d48"; ctx.lineWidth = Math.max(2, 7 * sc); ctx.beginPath(); ctx.moveTo(x + 6 * sc, y + sz - 6 * sc + bob); ctx.lineTo(x + sz - 6 * sc, y + 6 * sc + bob); ctx.stroke(); }
  }
}
// 12-08 store blind: far gates/foes read too small ("게이트·적이 멀리 작게 보임"). Draw them up to 1.9x when far,
// shrinking back to true size as they reach the crowd (z<=150), so hit lanes near the pups are unchanged.
const farK = z => 1 + 0.9 * clamp((z - 150) / 1000, 0, 1);
const projK = (x, z, k) => { const r = proj(x * k, z); r.s *= k; return r; };
function drawGate(e, z) {
  if (z < -60 || z > SPAWN + 200) return;
  const K = farK(z), proj = (x, zz) => projK(x, zz, K);
  const fade = clamp((SPAWN + 100 - z) / 400, 0, 1);
  const pulse = z < 900 && z > 120 ? 1 + Math.sin(S.t * 10) * 0.04 : 1;
  const NG = e.opts.length, BK = NG === 3 ? 0.97 : 1.1, XS = NG === 3 ? [[-0.96, -0.34], [-0.31, 0.31], [0.34, 0.96]] : [[-0.96, -0.04], [0.04, 0.96]];
  const riseT = parade ? clamp((440 - z) / 260, 0, 1) : 0, rise = riseT * riseT * (3 - 2 * riseT);
  for (let side = 0; side < NG; side++) {
    if (e.done && e.chosen === side) continue;
    const [x0, x1] = XS[side];
    const a = proj(x0, z), b = proj(x1, z);
    // Parade: near the pack the board rises on two posts and gets shorter, so the lead pup stays in view
    // while the sum stays readable. Drawing only: lanes, gateSide and passGate are untouched.
    const fit = 1 - 0.24 * rise, hpx = 190 * fit * a.s * pulse, lift = (parade && parade.boneGate && parade.boneGate() ? 40 + 92 * rise : 132 * rise) * a.s;   // 12-17 bone sign: posts show even far away
    let alpha = fade * (e.done ? Math.max(0, e.flashT || 0) : 1);
    if (alpha <= 0) continue;
    ctx.globalAlpha = alpha;
    // 12-23 judges: "+30−7" on one sign was cramped and small. Two steps are two bone signs now, read from the top down, each number as big as on a one-step gate.
    const st = e.opts[side].steps, pair = !!st && st.length === 2 && NG === 2 && parade && parade.boneGate && parade.boneGate(), up = pair ? parade.boneH(b.x - a.x, BK) * .96 : 0;
    if (parade) {
      const lit = !e.done && gateSide(e) === side;
      parade.gate(ctx, a, b, hpx, lit, (st ? st[pair ? 1 : 0] : e.opts[side]).op, lift, BK);
      if (pair) parade.gate(ctx, a, b, hpx, lit, st[0].op, lift + up, BK, true);
      a.y -= lift;
    }
    else if (ART.gate_frame) { // 그록 전구 문틀: 문 폭에 맞춰 늘림, 생각 구간엔 반짝
      const fw = (b.x - a.x) * 1.04, fh = hpx * 1.12, fx = (a.x + b.x) / 2 - fw / 2, fy = a.y - fh;
      ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.beginPath(); ctx.ellipse((a.x + b.x) / 2, a.y, fw * 0.5, 10 * a.s, 0, 0, 7); ctx.fill();
      ctx.drawImage(ART.gate_frame, fx, fy, fw, fh);
      if (pulse > 1) { ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = alpha * (0.18 + Math.sin(S.t * 10) * 0.12); ctx.drawImage(ART.gate_frame, fx, fy, fw, fh); ctx.restore(); }
    } else {
      const g = ctx.createLinearGradient(0, a.y - hpx, 0, a.y);
      g.addColorStop(0, "rgba(96,165,250,.75)"); g.addColorStop(1, "rgba(129,140,248,.55)");
      ctx.fillStyle = g; ctx.fillRect(a.x, a.y - hpx, b.x - a.x, hpx);
      ctx.strokeStyle = "#facc15"; ctx.lineWidth = Math.max(2, 10 * a.s); ctx.strokeRect(a.x, a.y - hpx, b.x - a.x, hpx);
    }
    const o = e.opts[side];
    const boneH = parade && parade.boneGate && parade.boneGate() ? parade.boneH(b.x - a.x, BK) : 0;   // 12-17 bone sign (app/quest/parade.js): numbers sit on the bone, no ink plaque
    if (parade && !boneH && !(S.age === 5 && !S.demo && (o.op === "+" || o.op === "−"))) {   // 12-16: same ink plaque behind every gate number (no per-answer difference), so the digits stop sinking into the board
      const gw = b.x - a.x, pw = gw * 0.82, ph = hpx * (o.steps ? 0.9 : 0.62), px = (a.x + b.x) / 2 - pw / 2, py = a.y - hpx / 2 - ph / 2;
      ctx.fillStyle = "#103443e6"; ctx.strokeStyle = "#fff3d2"; ctx.lineWidth = Math.max(1.2, 3.2 * a.s);
      ctx.beginPath(); ctx.roundRect(px, py, pw, ph, ph * 0.2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#ffd23f"; ctx.fillRect(px + pw * 0.3, py + ph - Math.max(1.5, 4 * a.s), pw * 0.4, Math.max(1, 2.2 * a.s));
    }
    if (S.age === 5 && !S.demo && (o.op === "+" || o.op === "−")) drawPicOp(o, (a.x + b.x) / 2, a.y - hpx / 2, a.s, b.x - a.x, hpx);
    else if (pair) {
      const cx = (a.x + b.x) / 2, w = b.x - a.x;
      o.steps.forEach((t, i) => { const g = t.op === "×" ? ["#fff8d6", "#ffd23f", "#ff9f1c"] : t.op === "÷" || t.op === "−" ? ["#ffffff", "#ffd1dc", "#ff6b8b"] : ["#ffffff", "#c8f7ff", "#5ad1ff"];
        gtext(t.op + t.v, cx, a.y - hpx / 2 - (i ? 0 : up), Math.min(110 * a.s, boneH * .9), { c1: g[0], c2: g[1], c3: g[2], max: w * .73 }); });
    }
    else if (o.steps) { // 두 단계: 위아래 두 줄
      const cx = (a.x + b.x) / 2, cy = a.y - hpx / 2, w = (b.x - a.x) * 0.8;
      o.steps.forEach((t, i) => { const g = t.op === "×" ? ["#fff8d6", "#ffd23f", "#ff9f1c"] : t.op === "÷" || t.op === "−" ? ["#ffffff", "#ffd1dc", "#ff6b8b"] : ["#ffffff", "#c8f7ff", "#5ad1ff"];
        gtext(t.op + t.v, cx, cy + (boneH ? (i ? .25 : -.25) * boneH : (i ? 50 : -46) * a.s * fit), boneH ? Math.min(64 * a.s * fit, boneH * .44) : 64 * a.s * fit, { c1: g[0], c2: g[1], c3: g[2], max: (b.x - a.x) * (boneH ? (NG === 3 ? .95 : .78) : 0.9) }); });
      gtext("▼", cx, cy + 2 * a.s, boneH ? Math.min(26 * a.s, boneH * .16) : 26 * a.s, { c1: "#ffffff", c2: "#fde047", c3: "#f59e0b" });   // 12-08 store blind r4: "①+20 ②−2" read as clutter -> first step on top, arrow, second step below
    }
    else {
      const good = o.op === "×" ? ["#fff8d6", "#ffd23f", "#ff9f1c"] : o.op === "÷" || o.op === "−" ? ["#ffffff", "#ffd1dc", "#ff6b8b"] : ["#ffffff", "#c8f7ff", "#5ad1ff"];
      gtext(`${o.op}${o.v}`, (a.x + b.x) / 2, a.y - hpx / 2, boneH ? Math.min(110 * a.s, boneH * .9) : (parade ? 110 : 140) * a.s, { c1: good[0], c2: good[1], c3: good[2], max: (b.x - a.x) * (boneH && NG === 3 ? .92 : parade ? .73 : .86) });   // 11-29: 문 글자 1.4배
    }
    if (o.cage) drawCage((a.x + b.x) / 2, a.y - hpx * 1.12 - 4 * a.s, a.s);
    ctx.globalAlpha = 1;
  }
  if (e.moving && !e.done) { const pm = proj(0, z); ctx.globalAlpha = fade; gtext("⇄", pm.x, pm.y - (parade ? 230 + 86 * rise : 95) * pm.s, (parade ? 49 : 70) * pm.s * (1 + Math.max(0, e.swapFx || 0)), { c1: "#fff", c2: "#fde047", c3: "#f59e0b" }); ctx.globalAlpha = 1; }
  if (!e.done && (e.shieldGate || e.finGate) && e.target == null) {   // 12-08: "Make N" is already on the top card; only the shield rule keeps a label over the gates
    const p = proj(0, z), label = e.finGate ? t("finLabel", { g: S.boss.fin.got + 1, n: S.boss.fin.need }) : t("more", { n: S.boss.shield });   // 12-12: finisher gates show the hit count
    ctx.globalAlpha = fade; gtext(label, p.x, p.y - (232 + 86 * rise) * p.s, 64 * p.s, { c1: "#fffbe0", c2: "#ffd23f", c3: "#ff8a00", stroke: "#5a1a00" }); ctx.globalAlpha = 1;
  }
}
function drawSwarm(e, z) {
  if (z < -400 || z > SPAWN + 200 || e.done) return;
  const fade = clamp((SPAWN + 100 - z) / 400, 0, 1); ctx.globalAlpha = fade;
  const K = farK(z), proj = (x, zz) => projK(x, zz, K);
  const vs = e.veg.filter(v => v.alive).sort((a, b) => b.z - a.z);
  const flat = !solidPack || window.ZDepth?.paintedPack;
  if (flat && parade) { ctx.fillStyle = "rgba(6,24,31,.28)"; ctx.beginPath(); for (const v of vs) { const p = proj(v.x, Math.max(z + v.z, -100)), r = 26 * p.s; ctx.moveTo(p.x + r, p.y + 2 * p.s); ctx.ellipse(p.x, p.y + 2 * p.s, r, r * .3, 0, 0, 7); } ctx.fill(); }
  if (flat) for (const v of vs) {
    const p = proj(v.x, Math.max(z + v.z, -100)), s = p.s * (vs.length > 40 ? .92 : 1.15), hop = Math.abs(Math.sin(S.t * 8 + v.ph)) * 14 * s;
    drawFit(small(foeImg(v.k)), p.x, p.y + 4 * s - hop, Math.max(100 * s, vs.length > 40 ? 24 : 34));   // 11-29: 멀어도 적 정체가 보이게 최소 크기
  }
  const p = proj(0, Math.max(z, -100)), back = vs.length ? proj(0, Math.max(z + vs[0].z, -100)) : p;
  gtext(String(e.left), p.x, back.y - Math.max(190 * back.s, 62), Math.max(84 * p.s, 40), { c1: "#f0fff0", c2: "#86efac", c3: "#16a34a", stroke: "#0b3d1e" });
  ctx.globalAlpha = 1;
}
// 작은 그림 캐시(11-29 최적화): 무리 강아지 최대 120마리를 큰 원본(최대 400px)에서 매번 줄여 그리던 것을
// 미리 줄인 128px 캔버스로. 그림자도 한 번에 칠한다(120번 → 1번).
const SMALL = new WeakMap();
function small(im) {
  if (!(im instanceof HTMLImageElement) || !im.complete || !im.naturalWidth) return im;
  let c = SMALL.get(im); if (c) return c;
  const k = Math.min(1, 176 / Math.max(im.width, im.height)); if (k >= 1) { SMALL.set(im, im); return im; }
  c = document.createElement("canvas"); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
  const x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(im, 0, 0, c.width, c.height); SMALL.set(im, c); return c;
}
let solidPack = false;
// 12-16 app pack run cycle (drawing only; slots, S.cx and hit tests untouched).
// Each pup: own cadence and phase, quick ground contact with a small squash, side-to-side weight shift,
// followers trail a little behind a turn and settle, shadows tighten while airborne.
const PK = { t: 0, cx: 0, v: 0, k: 1 };
function packGait(d) {
  const lead = d.i === 0, h1 = (d.i * 0.618034) % 1, h2 = (d.i * 0.381966 + 0.3) % 1;
  const ph = lead ? d.ph : d.ph * (0.86 + 0.28 * h1) + h2 * 6.2832, q = ph / Math.PI, u = q - Math.floor(q), hg = Math.sin(Math.PI * u);
  const air = hg * (0.55 + 0.45 * hg), land = u < 0.16 ? 1 - u / 0.16 : u > 0.9 ? (u - 0.9) * 4 : 0;
  return { ph, h1, h2, air, land, side: Math.sin(ph * 0.5), amp: lead ? 5 : 3.4 + 2.8 * h2 };
}
function drawPackRun(list, accId, accImg) {
  const dtv = clamp(S.t - PK.t, 0, 0.05); let dcx = S.cx - PK.cx; if (Math.abs(dcx) > 0.4 || !dtv) dcx = 0;
  PK.t = S.t; PK.cx = S.cx;
  if (dtv) PK.v += (dcx / dtv - PK.v) * Math.min(1, dtv * 10);
  const lean = clamp(PK.v * 0.07, -0.11, 0.11), lead0 = S.dogs[0], items = [];
  const size = parade.pupSize(S.count); PK.k += (size - PK.k) * Math.min(1, dtv * 5);
  let leader = null;
  for (const { d, z } of list) {
    const g = packGait(d);
    if (d.i === 0) { const p = proj(S.cx, d.oz + S.crowdZ); p.x = clamp(p.x, 68, W - 68); leader = { d, g, x: p.x, y: p.y, s: p.s * d.sc * 1.95, ps: p.s }; continue; }
    const depth = clamp(Math.abs(d.oz - (lead0 ? lead0.oz : 0)) / 200, 0.3, 1);
    d.lx = clamp(((d.lx || 0) - dcx * (0.35 + 0.35 * g.h1) * depth) * Math.exp(-dtv * (7 + 3 * g.h2)), -0.1, 0.1);
    if (d.sc < 0.9 && d.bornT == null) d.bornT = S.t;
    const p = proj(S.cx + d.ox + d.lx, z + Math.sin(g.ph * 0.23 + g.h1 * 6) * 5);
    items.push({ d, g, x: p.x, y: p.y, s: p.s * 1.14 * d.sc * PK.k });
  }
  // 12-22 judges "small dark pups on brown planks": a warm pool of light runs under the pack
  if (items.length) {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const { x, y } of items) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = (x1 - x0) / 2 + 58, ry = (y1 - y0) / 2 + 46;
    ctx.save(); ctx.translate(cx, cy); ctx.scale(1, ry / rx);
    const glow = ctx.createRadialGradient(0, 0, rx * 0.2, 0, 0, rx);
    glow.addColorStop(0, "rgba(255,243,205,.62)"); glow.addColorStop(0.6, "rgba(255,238,190,.38)"); glow.addColorStop(1, "rgba(255,238,190,0)");
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, rx, 0, 7); ctx.fill(); ctx.restore();
  }
  // contact shadows in one path: tighter while the pup is off the ground
  ctx.fillStyle = "rgba(6,24,31,.26)"; ctx.beginPath();
  for (const { d, g, x, y, s } of items) { const k = 1 - 0.3 * clamp(g.air + d.y * 1.2, 0, 1), rx = 15 * s * k; ctx.moveTo(x + rx, y + s); ctx.ellipse(x, y + s, rx, 5 * s * k, 0, 0, 7); }
  ctx.fill();
  const puff = Math.ceil(items.length / 24) || 1;
  const one = (it, lead) => {
    const { d, g, x, y, s } = it, cs = ED.cast[d.b].scale || 1;
    if (!lead && d.bornT != null && d.i % puff === 0) {   // newcomer: short gold ground ring so a gain reads at a glance
      const a = (S.t - d.bornT) / 0.6;
      if (a >= 0 && a < 1) { ctx.strokeStyle = `rgba(255,210,63,${(1 - a).toFixed(2)})`; ctx.lineWidth = Math.max(1, 2.4 * s); ctx.beginPath(); ctx.ellipse(x, y + s, (12 + 22 * a) * s, (4 + 7 * a) * s, 0, 0, 7); ctx.stroke(); }
    }
    if (lead) {   // leader: soft pool, dark core, sunflower-gold ground ring
      const air = clamp(g.air + d.y * 1.2, 0, 1), k = 1 - 0.22 * air;
      ctx.fillStyle = "rgba(6,24,31,.16)"; ctx.beginPath(); ctx.ellipse(x, y + 1.5 * s, 20 * s * k, 6.8 * s * k, 0, 0, 7); ctx.fill();
      ctx.fillStyle = `rgba(6,24,31,${(0.3 - 0.13 * air).toFixed(3)})`; ctx.beginPath(); ctx.ellipse(x, y + 1.5 * s, 11 * s * k, 3.6 * s * k, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = "#ffd23fd9"; ctx.lineWidth = Math.max(1.2, 1.7 * s); ctx.beginPath(); ctx.ellipse(x, y + 1.5 * s, 23 * s, 8 * s, 0, 0, 7); ctx.stroke();
    }
    const img0 = DOG[d.b][Math.floor(g.ph / Math.PI) & 1], young = lead && S.grow >= 0 && S.grow < 2, captain = lead && (!accImg || young) && parade.captain(d.ph, d.b, S.grow);
    ctx.save();
    ctx.translate(x + g.side * 1.3 * s, y + 4 * s - g.air * g.amp * s - d.y * 6 * s);
    ctx.rotate(g.side * 0.028 + lean * (lead ? 0.8 : 1) + (lead ? 0 : -d.lx * 0.9));
    ctx.scale(1 + 0.05 * g.land - 0.02 * g.air, 1 - 0.07 * g.land + 0.035 * g.air);
    if (captain) drawFit(captain, 0, 0, parade.tall[d.b] * s);
    else if (img0 instanceof HTMLImageElement) drawFit(lead ? img0 : small(img0), 0, 0, (lead ? 76 : 88) * s * cs);
    else ctx.drawImage(img0, -32 * s, -64 * s, 64 * s, 64 * s);
    if (lead && !S.demo) window.ZField?.parade(ctx,S.captain||0,0,0,(parade?.tall[d.b]||61)*s,S.t,S.count>1,S.mode==="end"&&!S.failed);
    if (accImg && lead) { const box = 76 * s * cs * (captain ? [0.84, 0.96][S.grow] || 1 : 1), low = accId === "cape" || accId === "wings"; drawFit(accImg, 0, -box * (low ? 0.18 : 0.64), box * (low ? 0.6 : 0.42)); }
    ctx.restore();
  };
  for (const it of items) one(it, false);
  if (leader) { one(leader, true); if (!S.demo) parade.ribbon(ctx, leader.x, leader.y - 14 * leader.ps, leader.ps, S.t, 0, 0); }
}
const GHOST_T = 1.9, PALE = new WeakMap();
function pale(im) {   // one colour for every ghost, so no one mistakes it for the real pack
  im = small(im); if (!im || !im.width) return im;
  let c = PALE.get(im); if (c) return c;
  c = document.createElement("canvas"); c.width = im.width; c.height = im.height;
  const x = c.getContext("2d"); x.drawImage(im, 0, 0, c.width, c.height);
  x.globalCompositeOperation = "source-atop"; x.fillStyle = "rgba(196,232,255,.72)"; x.fillRect(0, 0, c.width, c.height);
  PALE.set(im, c); return c;
}
function drawGhost() {
  const g = S.ghost; if (!g) return;
  const t = S.t - g.t0;
  if (t > GHOST_T || S.battle || S.mode === "end") { S.ghost = null; return; }
  // Ghosts keep to the free side of the road, and their number on screen matches the real pack's scale.
  const right = S.cx < g.x, x = right ? clamp(S.cx + .66, g.x, .74) : clamp(S.cx - .66, -.74, g.x);
  const show = clamp(Math.round(g.n * Math.max(1, S.dogs.length) / Math.max(1, g.mine)), 1, 48), sq = Math.sqrt(show), pups = [];
  const fade = Math.min(1, t * 6, (GHOST_T - t) * 2.2);
  for (let i = 0; i < show; i++) {
    const q = Math.sqrt((i + .5) / show), a = i * 2.39996;
    pups.push({ x: x + Math.cos(a) * q * Math.min(.24, .05 * sq), z: 150 + Math.sin(a) * q * Math.min(170, 28 * sq), i });
  }
  pups.sort((a, b) => b.z - a.z);
  ctx.save(); ctx.globalAlpha = .6 * fade;
  for (const u of pups) {
    const p = proj(u.x, u.z), h = Math.abs(Math.sin(S.t * 9 + u.i * 1.7)), b = u.i % ED.cast.length;
    drawFit(pale(DOG[b][(S.t * 6 + u.i) & 1]), p.x, p.y + 4 * p.s - h * 5 * p.s, 80 * p.s * (ED.cast[b].scale || 1));
  }
  ctx.restore();
}
function drawGhostNumbers() {   // over both packs: ours in gold, the other future in ice blue
  const g = S.ghost; if (!g || g.n === g.mine) return;
  const t = S.t - g.t0, fade = clamp(Math.min(t * 6, (GHOST_T - t) * 2.2), 0, 1), right = S.cx < g.x;
  const x = right ? clamp(S.cx + .66, g.x, .74) : clamp(S.cx - .66, -.74, g.x), a = proj(x, 330), b = proj(S.cx, 330);
  ctx.save(); ctx.globalAlpha = fade;
  gtext(String(g.n), a.x, a.y - 50 * a.s, 70 * a.s, { c1: "#ffffff", c2: "#cfeaff", c3: "#8fc4e8", stroke: "#1d4560" });
  gtext(String(g.mine), b.x, a.y - 50 * a.s, 96 * a.s, { c1: "#fffbe0", c2: "#ffd23f", c3: "#ff9f1c", stroke: "#5a2a00" });
  ctx.restore();
}
function drawDogs() {
  if (S.ghost) drawGhost();
  const accId = accOn(), accImg0 = accId ? ART["acc_" + accId] : null, accImg = accImg0 && small(accImg0);
  if (solidPack && !(window.ZDepth?.paintedPack && !S.resultShown)) {
    const leader=S.dogs[0];
    if (!leader) return;
    const p=proj(S.cx,leader.oz+S.crowdZ);
    p.x=clamp(p.x,60,W-60);
    if(accImg && window.ZDepth.hatIndex(accId)<0){
      const s=p.s*leader.sc*1.68,low=accId==="cape"||accId==="wings";
      drawFit(accImg,p.x,p.y-(low?16:49)*s-leader.y*6*s,(low?45:34)*s);
    }
    if(!S.demo)parade.ribbon(ctx,p.x,p.y-14*p.s,p.s,S.t,0,0);
    return;
  }
  const list = S.dogs.map(d => ({ d, z: d.oz + S.crowdZ })).sort((a, b) => b.z - a.z);
  if (parade) { drawPackRun(list, accId, accImg); return; }
  // 그림자 먼저 한꺼번에
  ctx.fillStyle = "rgba(0,0,0,.18)"; ctx.beginPath();
  for (const { d, z } of list) { if (d.i === 0) continue; const p = proj(S.cx + d.ox, z), s = p.s * 0.9 * d.sc; ctx.moveTo(p.x + 16 * s, p.y); ctx.ellipse(p.x, p.y, 16 * s, 6 * s, 0, 0, 7); }
  ctx.fill();
  const drawOne = (d, x, y, s, lead) => {   // 12-08: outfit only on the lead pup (whole crowd in one outfit read as a lump in blind pairs)
    const bob = Math.abs(Math.sin(d.ph)) * 5 * s, img0 = DOG[d.b][Math.sin(d.ph) > 0 ? 1 : 0], img = lead ? img0 : small(img0), yy = y + 4 * s - bob - d.y * 6 * s;
    if (lead) {   // contact shadow: wide soft pool plus a tight dark core that shrinks while the pup is off the ground
      const air = clamp(Math.abs(Math.sin(d.ph)) + d.y * 1.2, 0, 1), k = 1 - 0.22 * air;
      ctx.fillStyle = "rgba(0,0,0,.14)"; ctx.beginPath(); ctx.ellipse(x, y + 1.5 * s, 19 * s * k, 6.5 * s * k, 0, 0, 7); ctx.fill();
      ctx.fillStyle = `rgba(0,0,0,${(0.26 - 0.12 * air).toFixed(3)})`; ctx.beginPath(); ctx.ellipse(x, y + 1.5 * s, 11 * s * k, 3.6 * s * k, 0, 0, 7); ctx.fill();
    }
    const young = lead && S.grow >= 0 && S.grow < 2, captain = lead && parade && (!accImg || young) && parade.captain(d.ph,d.b,S.grow);
    if (captain) drawFit(captain,x,yy,(parade?.tall[d.b]||61)*s);
    else if (img0 instanceof HTMLImageElement) drawFit(img, x, yy, (lead ? 76 : 88) * s * (ED.cast[d.b].scale || 1));   // 12-11: crowd pups 76 -> 104 (lead already x1.9)
    else ctx.drawImage(img, x - 32 * s, y - 60 * s - bob - d.y * 6 * s, 64 * s, 64 * s);
    if (lead && !S.demo) window.ZField?.parade(ctx,S.captain||0,x,yy,(parade?.tall[d.b]||61)*s,S.t,S.count>1,S.mode==="end"&&!S.failed);
    if (accImg && lead) { const box = 76 * s * (ED.cast[d.b].scale || 1) * (captain ? [0.84, 0.96][S.grow] || 1 : 1), low = accId === "cape" || accId === "wings"; drawFit(accImg, x, yy - box * (low ? 0.18 : 0.64), box * (low ? 0.6 : 0.42)); }
  };
  let leader = null;
  for (const { d, z } of list) {
    if (d.i === 0) { leader = d; continue; }
    const p = proj(S.cx + d.ox, z); drawOne(d, p.x, p.y, p.s * 0.9 * d.sc);
  }
  if (parade && leader) {
    const p = proj(S.cx,leader.oz+S.crowdZ);
    p.x = clamp(p.x,60,W-60);
    drawOne(leader,p.x,p.y,p.s*leader.sc*(solidPack?2.2:1.68),true);
    if(!S.demo)parade.ribbon(ctx,p.x,p.y-14*p.s,p.s,S.t,0,0);
  } else if (leader) { const front = list.length ? list[0].z : S.crowdZ; const p = proj(S.cx, front + 50); drawOne(leader, p.x, p.y, p.s * 0.9 * leader.sc * 1.9, true); }   // 무리 맨 앞(위쪽)에서 이끄는 리더   // 리더: 무리 맨 앞 가운데, 크게(꾸미기가 보이게)
  // 수 표시 (첫 화면 시연·필살기 중엔 숨김: 제목 화면 '14', 필살기 주인공과 겹침)
  if (parade || S.demo || (S.boss && S.boss.ultT >= 0)) return;
  const p = proj(S.cx, S.crowdZ + 40);
  const n = Math.round(S.shown), big = 1 + Math.min(0.5, Math.abs(S.count - S.shown) * 0.05);
  ctx.save(); ctx.translate(p.x, p.y - (accOn() ? 215 : 150) * p.s); ctx.scale(big, big);   // 12-08: outfit only on the lead pup -> lift the count so it does not hide the outfit
  ctx.font = `52px ${FONT}`; const bw = Math.max(124, ctx.measureText(n).width + 70);
  panel(-bw / 2, -34, bw, 66, 33); ctx.fillStyle = "#f6c544"; ctx.beginPath(); ctx.moveTo(-12, 31); ctx.lineTo(12, 31); ctx.lineTo(0, 46); ctx.fill();
  ctx.font = `30px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; if (ED.countIcon) ctx.fillText(ED.countIcon, -bw / 2 + 26, 0); else drawIco("dog", -bw / 2 + 28, -2, 44);
  gtext(String(n), 14, 1, 50, { font: FONT, c1: "#ffffff", c2: "#ffffff", c3: "#cfe8ff" });
  ctx.restore();
}
function drawBoss() {
  const b = S.boss, p = bossPos(), s = p.s * (parade?1.42:1.25);
  if (!solidPack && b.dead && b.ultT > 1.6) { // 야채 피자 잔치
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
  if (solidPack && window.ZDepth?.paintedPack) {   // contact shadow on the 3D deck
    ctx.fillStyle = "rgba(6,24,31,.32)"; ctx.beginPath(); ctx.ellipse(p.x, p.y + 4 * s, 128 * s * grow, 30 * s * grow, 0, 0, 7); ctx.fill();
  }
  if(solidPack && !window.ZDepth?.paintedPack){
    if(b.hits>3 && b.phase===1 && S.bannerT<=.2)gtext(String(b.hits)+"×",W-96,p.y-144*s,36,{c1:"#ffe1a5"});
  }else{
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
  }
  if (b.phase === 2 && b.shield > 0) {
    const r = 210 * s, spin = S.t * 0.4, thick = 18 * s, inner = r * 0.83;
    const corner = (i, rr, dy = 0) => { const a = i / 6 * 6.28 + spin; return [Math.cos(a) * rr, Math.sin(a) * rr + dy]; };
    const hex = (rr, dy = 0) => { ctx.beginPath(); for (let i = 0; i < 6; i++) ctx.lineTo(...corner(i, rr, dy)); ctx.closePath(); };
    ctx.save(); ctx.translate(p.x, p.y - 120 * s);
    // A glass slab: dark lower edge, translucent face, then a bevel band
    // whose six facets are lit from the upper left and shaded below.
    hex(r, thick); ctx.fillStyle = "rgba(8,47,73,.5)"; ctx.fill();
    const sg = ctx.createRadialGradient(-r * 0.25, -r * 0.3, r * 0.1, 0, 0, r); sg.addColorStop(0, "rgba(186,230,253,.28)"); sg.addColorStop(1, "rgba(56,189,248,.55)");
    ctx.fillStyle = sg; hex(r); ctx.fill();
    for (let i = 0; i < 6; i++) {
      const mid = (i + 0.5) / 6 * 6.28 + spin, lit = Math.cos(mid + 2.36);
      ctx.fillStyle = lit > 0 ? `rgba(224,242,254,${0.18 + 0.5 * lit})` : `rgba(12,74,110,${0.25 - 0.4 * lit})`;
      ctx.beginPath(); ctx.moveTo(...corner(i, r)); ctx.lineTo(...corner(i + 1, r)); ctx.lineTo(...corner(i + 1, inner)); ctx.lineTo(...corner(i, inner)); ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = "rgba(12,74,110,.7)"; ctx.lineWidth = 3; hex(inner); ctx.stroke();
    ctx.strokeStyle = "#e0f2fe"; ctx.lineWidth = 6; hex(r); ctx.stroke();
    // A soft glint travels around the rim with the slab's rotation.
    const ga = spin * 2.5 - 2.2, gx = Math.cos(ga) * r * 0.9, gy = Math.sin(ga) * r * 0.9, gl = ctx.createRadialGradient(gx, gy, 0, gx, gy, r * 0.32);
    gl.addColorStop(0, "rgba(255,255,255,.55)"); gl.addColorStop(1, "rgba(255,255,255,0)");
    ctx.save(); hex(r); ctx.clip(); ctx.fillStyle = gl; ctx.fillRect(gx - r * 0.32, gy - r * 0.32, r * 0.64, r * 0.64); ctx.restore();
    ctx.font = `${Math.round(120 * s)}px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.lineWidth = 12; ctx.strokeStyle = "#0c4a6e"; ctx.strokeText(b.shield, 0, 0); ctx.fillStyle = "#fff"; ctx.fillText(b.shield, 0, 0);
    ctx.restore();
  }
  // 날아오는 채소공
  for (const ball of S.balls) {
    const k = Math.min(1, ball.t / ball.T), tp = proj(ball.tx, 0);
    ctx.strokeStyle = `rgba(239,68,68,${0.4 + 0.5 * k})`; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(tp.x, tp.y, 30 + 30 * k, 12 + 10 * k, 0, 0, 7); ctx.stroke();
    if(solidPack)continue;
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
  if(solidPack){
    ctx.save();ctx.translate(x,y);ctx.rotate(rot);
    ctx.fillStyle="#ffdf98";ctx.strokeStyle="#593919";ctx.lineWidth=1.5;
    ctx.beginPath();ctx.moveTo(0,-r);ctx.lineTo(r*.73,0);ctx.lineTo(0,r);ctx.lineTo(-r*.73,0);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle="#fff9dc";ctx.beginPath();ctx.moveTo(0,-r);ctx.lineTo(.26*r,0);ctx.lineTo(-r*.73,0);ctx.fill();
    ctx.restore();return;
  }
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
    ctx.globalAlpha = clamp(k * 2, 0, 1); gtext(t.str, t.x, t.y, t.size * pop, { c1: "#ffffff", c2: t.col, c3: t.col, max: W - 30 });
  }
  ctx.globalAlpha = 1;
}
function drawTutorial() {
  S.tutOn = false;
  if (!S.tut || S.mode !== "run") return;
  const e = S.ev.find(x => x.spawned && !x.done && x.opts && x.gateIdx != null && (x.gateIdx < 2 || !(S.lastMoveT > 0) && x.opts.length === 2 && x.target == null));
  if (!e) return;
  const z = e.p - S.d; if (z > 1500 || z < 40) return;
  const rs = e.opts.map(o => applyOp(o, S.count)), neutral = S.age >= 9, good = neutral ? (Math.sin(S.t * 1.6) > 0 ? 0 : 1) : rs[0] >= rs[1] ? 0 : 1, gx = good === 0 ? -0.5 : 0.5;   // 9살+: 정답을 가리키지 않고 양쪽으로 밀어 보기만
  const k = (S.t * 0.9) % 1, ke = 1 - Math.pow(1 - Math.min(1, k * 1.4), 2), p = proj(S.cx + (gx - S.cx) * ke, 60);
  const a0 = proj(S.cx, 60), a1 = proj(gx, 60);
  ctx.save(); ctx.translate(0, -SAFE_T);   // 손·화살표는 땅 위(노치 보정 빼기)
  // 미는 방향 화살표(무리 → 맞는 문 쪽): 갈매기 3개가 흐름
  ctx.lineWidth = 10; ctx.lineCap = "round"; ctx.lineJoin = "round";
  // Parade: the board rises on posts from z<440 and reaches the chevron row, so the chevrons fade out before it (hand and top line stay).
  const chevA = parade ? clamp((z - 260) / 180, 0, 1) : 1;
  for (let i = 0; i < 3; i++) { const u = ((S.t * 1.6) + i / 3) % 1, x = a0.x + (a1.x - a0.x) * (0.15 + u * 0.8), y = a0.y - 150, d = Math.sign(a1.x - a0.x) || 1;
    ctx.globalAlpha = Math.sin(u * Math.PI) * 0.95 * chevA; ctx.strokeStyle = "#fde047"; ctx.beginPath(); ctx.moveTo(x - 16 * d, y - 22); ctx.lineTo(x + 6 * d, y); ctx.lineTo(x - 16 * d, y + 22); ctx.stroke(); }
  ctx.globalAlpha = k < 0.85 ? 0.95 : (1 - k) * 6;
  ctx.font = `90px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.save(); ctx.translate(p.x, p.y + 20); ctx.rotate((Math.sign(gx - S.cx) || 1) * 0.35 * ke); drawIco("hand", 0, 0, 84); ctx.restore();
  ctx.restore(); ctx.save(); ctx.globalAlpha = 0.95;
  vo(neutral ? "tut_pick" : "tut_more", 0.2);
  const msg = neutral ? t("tutN") : good === 0 ? t("tutL", { unit: CROWD_UNIT }) : t("tutR", { unit: CROWD_UNIT });
  S.tutOn = true; const pw = Math.min(W - 80, 520);
  if (S.age <= 6 || e.target != null || (parade && S.cardOn)) { ctx.restore(); return; }   /* 8th review: "Make exactly N" 문이면 안내 띠는 빼고 손가락만(안내 세 겹) */   /* 12-06 7th review: 5살은 영어 글 못 읽음 → 손가락·화살표만 */
  /* 12-08 대표님 "문제·대화가 게임 화면을 최소한으로 가리게": 판 없이 테두리 글자만 */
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
  if (S.mode === "end" || (S.miss && S.miss.t > 0) || (S.mode === "boss" && S.bannerT > 0)) return;
  const g = nextGate(); if (!g || g.z > 1750) return;
  if (g.e.target == null && !g.e.shieldGate) return;   // 12-05 2nd review "문 패널이 두 번 나온다": 보통 문은 문 위 숫자로만, 규칙 문(딱 N·방패)만 카드
  const e = g.e, cw = Math.min(W - 40, 500), hasT = e.target != null || e.shieldGate, ch = hasT ? 114 : 84, cy = Math.max(VHOR - 108, 132 + SAFE_T + ch / 2), x0 = W / 2 - cw / 2, y0 = cy - ch / 2;
  S.cardOn = true;   // 12-05 4th review: 칭찬 띠(Pizza time 등)가 이 카드 위에 겹침 → 카드가 떠 있는 동안 띠는 안 그림
  ctx.save(); ctx.globalAlpha = clamp((1750 - g.z) / 250, 0, 1);
  if (UIS !== 1) { ctx.translate(W / 2, y0); ctx.scale(UIS, UIS); ctx.translate(-W / 2, -y0); }
  /* 12-08 대표님 "문제·대화가 게임 화면을 최소한으로 가리게": 판 없이 테두리 글자만 */
  if (e.target != null && (!S.tut || !S.tutOn)) vo("make");
  const side = gateSide(e), NG = e.opts.length, rowY = hasT ? y0 + 74 : cy;
  if (hasT) gtext(e.target != null ? t("cardMake", { t: e.target }) : t("cardMore", { n: S.boss.shield }), W / 2, y0 + 25, 28, { font: FONT, c1: "#fffbe0", c2: "#ffd23f", c3: "#ff8a00", stroke: "#5a1a00", max: cw - 30 });
  for (let k = 0; k < NG; k++) {
    const o = e.opts[k], cx = W / 2 + (k - (NG - 1) / 2) * (cw / NG), bw = cw / NG - (NG === 3 ? 14 : 44), bh = 60, c = OPC(o.steps ? o.steps[0].op : o.op);
    if (k === side) { ctx.fillStyle = "rgba(253,224,71,.2)"; ctx.strokeStyle = "#fde047"; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(cx - bw / 2, rowY - bh / 2, bw, bh, 16); ctx.fill(); ctx.stroke();
      ctx.save(); ctx.font = "20px 'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("🐶", cx - bw / 2 + 14, rowY + bh / 2 - 12); ctx.restore(); }   /* 12-07 10th review: the yellow box (where the pack is heading) looked like the right answer → a pup marks it as "you are here" */
    gtext(o.steps ? o.steps.map(x => x.op + x.v).join(" → ") : o.op + o.v, cx, rowY + 1, o.steps ? 36 : 48, { c1: c[0], c2: c[1], c3: c[2], max: bw - 14 });
  }
  // 12-08 store blind round 3 (strict judge: "too much text"): no "or" between the two choices
  ctx.restore();
}
function drawMiss() {
  if (!S.miss || S.miss.t <= 0) return;
  S.miss.t -= 1 / 60;
  const k = S.miss.t, a = Math.max(0, Math.min(1, k * 3, (2.1 - k) * 8)), pop = 1 + Math.max(0, (k - 1.95)) * 0.8;
  ctx.save(); ctx.globalAlpha = a; ctx.translate(W / 2, Math.max(VHOR - 108, 194 + SAFE_T)); ctx.scale(pop * UIS, pop * UIS);   // 식 카드 자리에
  /* 12-08 대표님 "문제·대화가 게임 화면을 최소한으로 가리게": 판 없이 테두리 글자만 */
  gtext(t("missT"), 0, -32, 36, { c1: "#fff", c2: "#fecaca", c3: "#f87171", stroke: "#3b0a10" });
  gtext(S.miss.mine || "", 0, 6, 22, { font: FONT, c1: "#e7e5e4", c2: "#e7e5e4", c3: "#d6d3d1", max: 400 });
  gtext(S.miss.line, 0, 38, 28, { font: FONT, c1: "#fff", c2: "#fde68a", c3: "#facc15", max: 400 });
  ctx.restore();
}
function drawParadeGuide() {
  if (S.mode === "end" || S.rescueT > 0) return;
  const g = nextGate();
  const target = g && g.z < 1750 && g.e.target != null;
  const y = SAFE_T + UIS * (S.mode === "boss" ? 221 : S.stormT>0 ? 190 : 152);
  if (target && !(S.receipt?.until>S.t && g.z>850)) {
    S.cardOn = true;
    if (!S.tut || !S.tutOn) vo("make");
    parade.message(ctx,panel,W,y,UIS,t("cardMake",{t:g.e.target}));
  } else if (S.receipt?.until>S.t && !S.battle) {
    const r=S.receipt;
    S.cardOn=true;
    parade.message(ctx,panel,W,y,UIS,r.line,r.sub,r.ok,r.bars);
  }
  if (S.boss && S.boss.ultT >= 0) return;
  ctx.save();
  const factor = Math.min(UIS,W/540);
  const wide = W >= 1100;
  ctx.translate(wide ? factor*164 : W/2,H-(S.battle ? 151 : 62)*factor);
  ctx.scale(factor,factor);
  panel(-143,-38,286,76,38,{top:"#194695",bot:"#071338"});
  if(!window.ZDepth?.portrait(ctx,[1,3,0,2][S.captain||0],-107,-1,26))drawIco("dog",-107,-1,54);
  ctx.textBaseline="middle";ctx.textAlign="center";
  ctx.font="700 46px PlayNunito, PlayRound, Fredoka,sans-serif";ctx.lineJoin="round";ctx.lineWidth=5;ctx.strokeStyle="#0b2530";ctx.strokeText(String(S.count),-25,0,111);
  ctx.fillStyle="#fff6dc";ctx.fillText(String(S.count),-25,0,111);
  ctx.fillStyle="#ffd23f";ctx.beginPath();ctx.roundRect(-47,25,44,3,1.5);ctx.fill();
  if (S.gear) {
    // 12-17 app item HUD, in the count plate where the old shield beads were (nothing new covers the road):
    // Starter Friends and Super Move with their level; the ring fills as Super Move charges and glows gold when ready.
    const full = S.ultGauge >= 1;
    drawIco("paw", 62, -9, 26); drawIco("boom", 109, -9, 26);
    ctx.lineWidth = 3; ctx.strokeStyle = "#ffffff30"; ctx.beginPath(); ctx.arc(109, -9, 17, 0, 7); ctx.stroke();
    if (S.ultGauge > 0) {
      ctx.strokeStyle = full ? "#ffd23f" : "#8fe8d2"; ctx.globalAlpha = full ? 0.7 + 0.3 * Math.sin(S.t * 9) : 1;
      ctx.beginPath(); ctx.arc(109, -9, 17, -1.5708, -1.5708 + 6.2832 * S.ultGauge); ctx.stroke(); ctx.globalAlpha = 1;
    }
    ctx.font = "600 17px PlayNunito, PlayRound, Fredoka,sans-serif"; ctx.fillStyle = "#bfeee0"; ctx.fillText(S.gearLbl[0], 62, 19);
    ctx.fillStyle = full ? "#ffd23f" : "#bfeee0"; ctx.fillText(S.gearLbl[1], 109, 19);
  } else if (S.shields) {
    ctx.fillStyle="#8fe8d2";ctx.font="700 24px PlayNunito, PlayRound, Fredoka,sans-serif";ctx.fillText("Shield",83,0,87);
  } else {
    for(let i=0;i<3;i++){
      // Lit beads: a drop shadow, a sphere shaded from the upper left and a small specular dot.
      const on=(S.cleanGates||0)>i,bx=55+27*i,by=-9;
      ctx.fillStyle="#02081c88";ctx.beginPath();ctx.ellipse(bx+1.5,by+3,10,9,0,0,7);ctx.fill();
      const bead=ctx.createRadialGradient(bx-3.5,by-4,1,bx,by,11);
      if(on){bead.addColorStop(0,"#fff8c8");bead.addColorStop(.5,"#ffdc4c");bead.addColorStop(1,"#c98a12");}
      else{bead.addColorStop(0,"#3f8a96");bead.addColorStop(.55,"#174a59");bead.addColorStop(1,"#082029");}
      ctx.fillStyle=bead;ctx.strokeStyle="#ffde89";ctx.lineWidth=2;
      ctx.beginPath();ctx.arc(bx,by,10,0,7);ctx.fill();ctx.stroke();
      ctx.fillStyle=on?"#ffffffd0":"#ffffff40";ctx.beginPath();ctx.ellipse(bx-3.6,by-4.2,2.6,1.8,-.6,0,7);ctx.fill();
    }
    ctx.fillStyle="#bfeee0";ctx.font="600 20px PlayNunito, PlayRound, Fredoka,sans-serif";ctx.fillText("Shield",82,16);
  }
  ctx.restore();
}
function drawHUD() {
  drawRescue();
  S.cardOn = false;
  if (parade) { drawGhostNumbers(); drawParadeGuide(); }
  else { drawGateCard(); drawMiss(); }
  ctx.save(); ctx.translate(0, SAFE_T);   // 위쪽 줄(점수·연속·진행·체력·폭풍·안내)은 노치 아래로
  drawTutorial();
  const W0 = W; ctx.scale(UIS, UIS); W = W / UIS;   // 가로 화면: 위쪽 줄을 크게(좌표계 폭을 줄여 오른쪽 정렬 유지)
  ctx.textBaseline = "middle";
  // 점수
  panel(14, 14, 176, 54, 27); starIcon(42, 41, 17);
  gtext(String(S.score), 66, 42, 34, { font: FONT, align: "left", c1: "#ffffff", c2: "#ffe066", c3: "#ffb703" });
  // 연속
  if (S.streak > 0 && S.mode !== "boss") {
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
    ctx.fillStyle = parade?"#e8b46e":hg; ctx.beginPath(); ctx.roundRect(bx + 6, 86, Math.max(0, (bw - 12) * S.boss.hp), 20, 10); ctx.fill();
    ctx.fillStyle = parade?"transparent":"rgba(255,255,255,.35)"; ctx.beginPath(); ctx.roundRect(bx + 10, 88, Math.max(0, (bw - 20) * S.boss.hp), 6, 3); ctx.fill();
    gtext((S.super ? "👑 " + t("superPre") : "") + (parade?PARADE_BOSS[S.stage]:STG().bossName.replace(/!$/, "")), W / 2, 134, 30, { font: FONT, c1: "#fff", c2: "#d9f99d", c3: "#84cc16", stroke: "#1a2e05" });
  } else if (S.mode === "run") {
    const k = clamp(S.d / (S.end - 650), 0, 1);
    const px = W / 2 - 66; panel(px, 30, 132, 22, 11); const pg = ctx.createLinearGradient(0, 33, 0, 49); pg.addColorStop(0, "#fff3a0"); pg.addColorStop(1, "#f59e0b");
    ctx.fillStyle = pg; ctx.beginPath(); ctx.roundRect(px + 4, 34, Math.max(12, 124 * k), 14, 7); ctx.fill();
    if(parade){ctx.fillStyle="#ffe4a9";ctx.beginPath();ctx.arc(px+4+Math.max(12,124*k),41,7.5,0,7);ctx.fill();}else { const sa = ART[STAGE_ART[STG().icon.replace("\uFE0F", "")]]; if (sa) drawFit(sa, px + 4 + Math.max(12, 124 * k), 54, 30); else ctx.fillText(STG().icon, px + 4 + Math.max(12, 124 * k), 40); }
  }
  // 콤보
  if (S.combo > 3 && S.battle) gtext(t("combo", { n: S.combo }), W / 2, (parade ? H * .225 : VHOR + 150) / UIS, Math.min(48, 30 + Math.sqrt(S.combo) * 2), { c1: "#fffbe0", c2: "#ffd23f", c3: "#ff7b00", stroke: "#4a1500" });
  if (S.stormT > 0 && S.mode === "run") {
    const k = Math.min(1, S.stormT / 5), pz = 1 + Math.sin(S.t * 14) * 0.05;
    ctx.save(); ctx.translate(W / 2, 98); ctx.scale(pz, pz);
    const g = ctx.createLinearGradient(-130, 0, 130, 0); ["#f43f5e", "#facc15", "#22c55e", "#3b82f6", "#a855f7"].forEach((c, i) => g.addColorStop(i / 4, c));
    ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.beginPath(); ctx.roundRect(-130, -24, 260, 48, 24); ctx.fill();
    ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(-126, -20, 252 * k, 40, 20); ctx.fill();
    gtext(t("stormBar"), 0, 1, 27, { font: FONT, c1: "#fff", c2: "#fff", c3: "#ffe4f1" }); ctx.restore();
  }
  W = W0; ctx.restore();
  // 배너
  if (S.bannerT > 0 && !(S.cardOn && (parade || S.mode === "run")) && !(parade && (S.tutOn || S.boss?.intro > 0))) {
    const k = S.bannerT, sc = k > 1.4 ? 1 + (k - 1.4) * 1.2 : 1;
    ctx.save(); ctx.globalAlpha = clamp(k * 8 - 0.4, 0, 1); /* 12-06 7th review: 사라질 때 반투명 잔상 → 짧게 */ ctx.translate(W / 2, S.mode === "boss" ? Math.max(VHOR - 108, 150 * UIS + 56 + SAFE_T) : (W > 760 ? 100 : 70) + SAFE_T + 66 * UIS + (parade && S.stormT > 0 ? 34 * UIS : 0));   /* 12-05 3rd review "WOW·Pizza time 띠가 문 숫자를 가림": 달리는 중엔 길(문이 오는 곳) 대신 위 하늘에 */ const runK = S.mode === "boss" ? 1 : 0.64; ctx.scale(sc * UIS * runK, sc * UIS * runK); ctx.rotate(-0.04);   /* 12-06 5th review "Pizza time 띠가 하늘 대장 모자·얼굴 덮음" → 달리는 중엔 작게 */   // 대장전: 대장 얼굴을 가리지 않게 위쪽 카드 자리
    const rw = Math.min((W - 40) / UIS, 600); /* 12-08 대표님 "문제·대화가 게임 화면을 최소한으로 가리게": 판 없이 테두리 글자만 */   // 11-29: 어두운 띠 — 밝은 배경에서도 글자 대비
    gtext(S.banner, 0, 0, 62, { c1: "#ffffff", c2: S.bannerCol, c3: S.bannerCol, max: rw - 30 });
    ctx.restore();
  }
  // 12-12: swarm fight prompt (the old ult button is gone; the boss now ends with math finisher gates)
  if (S.battle && S.mode === "run") {
    const y = H - 58, pz = 1 + Math.sin(S.t * 12) * 0.07, tap = Math.abs(Math.sin(S.t * 9));
    ctx.save(); ctx.translate(W / 2, y); ctx.scale(pz, pz);
    gtext(S.age <= 6 ? t("tap") : t("tapThrow"), 0, 0, S.age <= 6 ? 54 : 44, { c1: "#ffffff", c2: "#ffe066", c3: "#ff9f1c", max: W - 160 });
    ctx.restore();
    drawIco("hand", W - 70, y - 20 + tap * 14, 70 - tap * 8);
    drawIco("hand", 70, y - 20 + (1 - tap) * 14, 62 + tap * 8);
  }
}
function render() {
  ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
  ctx.save();
  if (parade && S && S.mode==="end" && !S.demo && !S.failed && !S.resultShown &&
      window.ZDepth?.supper?.(ctx,W,H,S,lvLabel(S.lvl),SAFE_T)){
    solidPack=true;
    const age=S.resultT-(S.boss?0:1.4);
    const beat=age>=.83?3:age>=.645?2:age>=.496?1:0;
    if(beat>(S.servedBeat||0)){
      S.servedBeat=beat;
      if(!matchMedia("(prefers-reduced-motion: reduce)").matches){
        if(!smp("serve",.5,[1,1,1.12,1.26][beat])){tone([0,392,494,587][beat],.20,"sine",.073);
        tone(151,.09,"sine",.091,62);
        noise(.09,.024,1350,"bandpass");}
      }
    }
    ctx.restore();return;
  }
  if (S && S.shake > 0) { const m = S.shake * S.shake * 18; ctx.translate(rand(-m, m), rand(-m, m)); }
  if (!S) { ctx.fillStyle = "#1b0f0a"; ctx.fillRect(0, 0, W, H); ctx.restore(); return; }
  const scene = parade?.backdrop(ctx,W,H,VHOR,STG().id,S);
  ctx.save(); if (S.demo) ctx.translate(0, parade && W<H ? -H*.044 : -230); // 첫 화면: 강아지 무리가 버튼 위로 보이게
  if (ZOOM !== 1 && !(parade && S.resultShown)) { ctx.translate(W / 2, ZC); ctx.scale(ZOOM, ZOOM); ctx.translate(-W / 2, -ZC); }   // 가로 화면: 세상 전체 확대(HUD 는 그대로)
  if (!scene) drawBG();
  solidPack=!!(parade && window.ZDepth?.run?.(ctx,S,W,H,HOR,CROWD_Y,F,ROADPX,STG().id,accOn(),BOSS_Z));
  if(solidPack && S.resultShown){
    ctx.restore();ctx.restore();return;
  }
  if(!solidPack || window.ZDepth?.paintedPack)drawSkyBoss();
  if(S.demo&&parade)document.documentElement.classList.toggle("pack-preview",solidPack);
  if (!solidPack) drawTable();
  if(parade&&!solidPack&&!S.demo&&!window.ZDepth?.bridge)parade.route(ctx,proj,W,H,STG().id,S.d,S.t,S.cx);
  const objs = [];
  for (const e of S.ev) {
    if (!e.spawned) continue;
    const z = e.p - S.d;
    if (S.demo && (W < H || z > (W > 760 ? 200 : 150))) continue;   // 12-05 4th review: 첫 화면 메뉴 사이로 먼 오리·비누(무리)도 비침 → 시연은 가까운 것만
    if ((e.type === "gate" || e.type === "target") && !(S.demo && z > (W > 760 ? 200 : 150)))   /* 12-05 3rd review: 첫 화면 메뉴 사이로 먼 문이 비침 → 가까운 문만 */ objs.push({ z, f: () => drawGate(e, z) });
    if (e.type === "swarm") objs.push({ z, f: () => drawSwarm(e, z) });
    if (e.type === "lock") objs.push({ z, f: () => drawLock(e, z) });
    if (e.type === "roll" && !e.done) { const rz = z - (e.adv || 0); objs.push({ z: rz, f: () => drawRoll(e, rz) }); }
    if (e.type === "slip" && !e.done) objs.push({ z: 1e6, f: () => drawSlip(e, z) });
    if (e.type === "finish") objs.push({ z, f: () => drawFinish(e, z) });
  }
  if (S.boss) objs.push({ z: BOSS_Z, f: drawBoss });
  if (S.boss && S.boss.gate && !S.boss.gate.done) { const g = S.boss.gate; objs.push({ z: g.z, f: () => drawGate(g, g.z) }); }
  else if (S.boss && S.boss.gate && S.boss.gate.done && S.boss.gate.flashT > 0) { const g = S.boss.gate; objs.push({ z: 0, f: () => drawGate(g, 0) }); }
  // Keep gate lettering readable until the exact crossing frame.
  if(!(parade && S.demo && W<H)) objs.push({ z: S.crowdZ + (parade ? 245 : 60), f: drawDogs });
  objs.sort((a, b) => b.z - a.z).forEach(o => o.f());
  drawUltBeam();
  if(!solidPack&&!(S.demo&&W<H))drawPizzaPop();
  if (!(S.demo && W < H)) drawParts();
  if (!(S.demo && W < H)) drawVolleys();   // 12-12
  ctx.restore();
  if (S.flashA > 0 && !S.demo) { ctx.fillStyle = S.flashCol; ctx.globalAlpha = S.flashA; ctx.fillRect(-20, -20, W + 40, H + 40); ctx.globalAlpha = 1; }
  // 테두리 어둡게
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.75); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,.35)"); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  if (S.demo) { ctx.fillStyle = "rgba(14,8,30,.06)"; ctx.fillRect(0, 0, W, H); }   // 12-05 3rd review: 첫 화면 뒤 시연을 살짝 어둡게(메뉴가 먼저 보이게)
  if (!S.demo && !S.resultShown) drawHUD();
  ctx.restore();
}

// ---------- 자동 진행 (점검용) ----------
function autoplay() {
  let best = null;
  if (S.battle && S.t - S.tapT > 0.3) throwVolley();   // 12-12: auto/demo taps during swarm fights
  const gs = S.ev.filter(e => e.spawned && !e.done && e.opts).map(e => ({ e, z: e.p - S.d }));
  if (S.boss && S.boss.gate && !S.boss.gate.done) gs.push({ e: S.boss.gate, z: S.boss.gate.z });
  gs.sort((a, b) => a.z - b.z);
  if (gs.length && gs[0].z < 700) {
    const e = gs[0].e, bi = bestIdx(e, S.count);
    best = e.opts.length === 3 ? GX3[bi] : bi === 0 ? -0.5 : 0.5;
  } else if (S.balls.length) {
    const ball = S.balls[0]; best = ball.tx > 0 ? ball.tx - 0.6 : ball.tx + 0.6;
  } else { const r = S.ev.find(x => x.type === "roll" && x.spawned && !x.done && x.p - S.d - (x.adv || 0) < 700); if (r) best = r.lane < 0 ? 0.55 : -0.55; }
  if (best != null) { if (Math.abs(S.tx - best) > 0.01) S.lastMoveT = S.t; S.tx = best; }
}

// ---------- 입력 ----------
let drag = null;
function cancelRoad() {
  const press = drag;
  drag = null;
  if (!press?.touch || press.run !== S) return;
  // Undo only this gesture. Keep earlier choices and completed gates.
  for (const gate of press.holds || []) if (!gate.done) gate.held = false;
  if (press.moved && press.last === S.lastMoveT) {
    S.lastMoveT = press.prior;
    S.tx = press.tx;
  }
}
function bindRoad(surface) {
  const fire = () => { if (S.battle) throwVolley(); else superMove(); };
  surface.addEventListener("pointerdown", ev => {
    if (!ev.isPrimary) return;
    if (surface === cv) { touched = true; audioInit(); if (AC && AC.state === "suspended") AC.resume(); }
    if (!S || S.demo || S.resultShown) return;
    const touch = ev.pointerType === "touch";
    if (!touch) fire();
    // A dodge that began before the ball appeared must not spend a charge.
    const ready = S.mode === "boss" && S.boss?.phase === 1 && S.ultGauge >= 1 && S.balls.some(b => !b.hit);
    drag = { id:ev.pointerId, x:ev.clientX, tx:S.tx, touch, at:performance.now(), run:S, battle:S.battle, ready };
    surface.setPointerCapture(ev.pointerId);
  });
  surface.addEventListener("pointermove", ev => {
    if (!drag || ev.pointerId !== drag.id || S !== drag.run) return;
    const dx = ev.clientX - drag.x;
    if (drag.touch && !drag.moved && Math.abs(dx) < 4) return;
    if (!drag.moved || drag.last !== S.lastMoveT) drag.prior = S.lastMoveT;
    drag.moved = true;
    drag.last = S.lastMoveT = S.t;
    S.tx = drag.tx + dx / scale / ZOOM / ROADPX * 1.3;
  });
  surface.addEventListener("pointerup", ev => {
    const press = drag;
    drag = null;
    if (!press?.touch || press.id !== ev.pointerId || press.run !== S || S.resultShown || S.battle !== press.battle) return;
    if (press.battle || (press.ready && !press.moved)) fire();
  });
  surface.addEventListener("pointercancel", cancelRoad);
}
addEventListener("pointerdown", ev => { if (!ev.isPrimary) cancelRoad(); }, true);
addEventListener("blur", cancelRoad);
bindRoad(cv);
addEventListener("keydown", e => { keys[e.key] = true; if (e.key === " " && S) { if (S.battle) throwVolley(); else superMove(); } });
addEventListener("keyup", e => { keys[e.key] = false; });

function start(age, kid) {
  touched = true; audioInit(); if (AC && AC.state === "suspended") AC.resume();
  // 11살 이상: 모든 판을 열어 두고, 처음엔 덜 유치한 네온 도시부터(수학 난이도는 나이가 정함)
  if (age >= 11 && ED.id === "app") { if (unlockedL() < LEVELS.length - 1) lsSet(KEY("lvl"), String(LEVELS.length - 1)); if (lsGet(KEY("lvlsel")) == null) lsSet(KEY("lvlsel"), "25"); }
  $("loseProgress")?.remove();
  $("menu").classList.add("hide"); $("result").classList.add("hide"); document.body.classList.remove("title");
  newGame(age); S.kid = kid || null; window.__TP = S;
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
      <div class="menu2"><a href="../privacy.html${LANG === "ko" ? "?lang=ko" : ""}">${t("privacy")}</a>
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
  document.querySelector(".ask").textContent = t("who");
  box.classList.add("kids");
  box.innerHTML = ED.cast.map(c => `<button class="kidbtn${c.id === last ? " sel" : ""}" data-kid="${c.id}"><img src="${c.sticker}" alt=""><b>${c.name}</b></button>`).join("") + `<button class="gobtn" id="goBtn">${t("go")}</button>`;
  box.querySelectorAll(".kidbtn").forEach(b => b.addEventListener("click", () => { box.querySelectorAll(".kidbtn").forEach(x => x.classList.toggle("sel", x === b)); lsSet("tp_kid", b.dataset.kid); }));
  $("goBtn").addEventListener("click", () => { const id = lsGet("tp_kid") || last, c = castOf(id); start(c.age, c.id); });
} else {
  document.querySelectorAll("[data-age]").forEach(b => b.addEventListener("click", () => { lsSet(KEY("age"), b.dataset.age); start(+b.dataset.age); }));
  const box = document.querySelector(".ages"), saved = +lsGet(KEY("age"));
  if (saved && AGE[saved]) {
    const go = document.createElement("div"); go.className = "agego";
    go.innerHTML = `<button class="gobtn2" id="ageGo">${window.ZIZZAN ? t("go") : t("goAge", { n: saved })}</button><button class="agechg" id="ageChg">${t("ageChg")}</button>`;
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
  bindRoad(bg);
  addEventListener("resize", () => { last = ""; upd(); });
  setInterval(upd, 700); setTimeout(upd, 50);
})();
$("again").addEventListener("click", () => start(S.age, S.kid));
$("next").addEventListener("click", () => { lsSet(KEY("lvlsel"), $("next").dataset.to || String(S.lvl + 1)); start(S.age, S.kid); });
// 판마다 제목(허브판 = 탱탱볼 대작전): 로고 글자를 한 자씩 다시 만든다
{ const ttl = ED.title || t("title"), h1 = document.querySelector(".logo h1"); if (h1) h1.style.fontSize = Math.min(EN ? 76 : 84, Math.floor(480 / (ttl.length * 0.6))) + "px"; if (h1) h1.innerHTML = [...ttl].map(ch => ch === " " ? '<span class="sp"></span>' : `<span>${ch}</span>`).join(""); }
let mapHintTimer;
function renderMap() {
  const keepWorld = document.activeElement?.matches("#map .st");
  const keepLevel = document.activeElement?.matches("#lvls .lv");
  clearTimeout(mapHintTimer);
  const ul = unlockedL(), sl = selLevel(), sw = Math.floor(sl / 5), uw = Math.floor(ul / 5), bl = bestL(), ds = dailyDone() ? -1 : dailyStage();
  // Before the first star there is nothing to choose: the title shows the pups and one button.
  $("menu").classList.toggle("fresh", ED.id === "app" && ul === 0 && !starsAt(bl, 0));
  const title = $("stTitle"), stageName = `${STAGES[sw].title} · ${lvLabel(sl)}`;
  const hint = t("unlockHint", { lv: lvLabel(ul), next: lvLabel(ul + 1) });
  function showLocked(btn) {
    btn.classList.remove("shake"); void btn.offsetWidth; btn.classList.add("shake");
    clearTimeout(mapHintTimer);
    title.textContent = hint;
    mapHintTimer = setTimeout(() => { title.textContent = stageName; }, 4000);
  }
  $("map").innerHTML = STAGES.map((st, i) => `${i ? "<b></b>" : ""}<button class="st${i > uw ? " lock" : ""}${i === sw ? " now" : ""}" data-st="${i}" aria-pressed="${i === sw}"${i > uw ? ` aria-disabled="true" aria-label="${st.name}, ${t("locked")} ${hint}"` : ""}><i>${i > uw ? "🔒" : st.icon}</i>${Math.floor(ds / 5) === i ? '<em class="daily">⭐</em>' : ""}${[0, 1, 2, 3, 4].every(k => starsAt(bl, i * 5 + k) >= 3) ? '<em class="crown">👑</em>' : ""}<small>${st.name}</small></button>`).join("");
  $("map").querySelectorAll(".st").forEach(btn => btn.addEventListener("click", () => {
    const i = +btn.dataset.st; if (i > uw) return showLocked(btn);
    const lv = Math.min(ul, i * 5 + 4); lsSet(KEY("lvlsel"), String(lv)); renderMap(); newGame(7, true, lv); SFX.ding && SFX.ding(3);
  }));
  // 그 세계의 5판: 숫자 + 별, 5판째는 대장(왕관), 보너스 판엔 별 표시
  $("lvls").innerHTML = [0, 1, 2, 3, 4].map(k => { const li = sw * 5 + k, lock = li > ul, st = starsAt(bl, li);
    return `<button class="lv${lock ? " lock" : ""}${li === sl ? " now" : ""}${k === 4 ? " boss" : ""}" data-lv="${li}" aria-pressed="${li === sl}"${lock ? ` aria-disabled="true" aria-label="${t("lv", { lv: lvLabel(li) })}, ${t("locked")} ${hint}"` : ""}><b>${!lock && k === 4 ? "👑" : k + 1}</b><s>${lock ? "🔒" : "★".repeat(st) + "☆".repeat(3 - st)}</s>${li === ds ? '<em>⭐</em>' : ""}</button>`; }).join("");
  $("lvls").querySelectorAll(".lv").forEach(btn => btn.addEventListener("click", () => {
    const li = +btn.dataset.lv; if (li > ul) return showLocked(btn);
    lsSet(KEY("lvlsel"), String(li)); renderMap(); newGame(7, true, li); SFX.ding && SFX.ding(3);
  }));
  title.setAttribute("aria-live", "polite");
  title.textContent = stageName;
  // Both rows are rebuilt when a player changes stages. Keep keyboard focus in the same row.
  if (keepWorld) $("map").querySelector(".now")?.focus({ preventScroll: true });
  if (keepLevel) $("lvls").querySelector(".now")?.focus({ preventScroll: true });
  $("shopBtnN").textContent = `${ED.coin.icon} ${coins()}`;
}
function renderShop() {
  const o = ups(), c = coins(), auto = ED.id === "app" ? window.ZGear?.level() : 0;
  $("shopCoin").textContent = `${ED.coin.icon} ${c} ${ED.coin.name}`;
  $("shopList").innerHTML = UPS.map(u => {
    const l = Math.max(o[u.id], auto || 0), full = l >= u.max, cost = UP_COST[l];
    if (auto) return '<div class="up"><i>'+u.icon+'</i><div class="ut"><b>'+u.name+'</b><span>'+"●".repeat(l)+"○".repeat(u.max-l)+'</span><small>'+(EN ? 'Lv '+l+' · Grows with correct answers' : l+'단계 · 정답을 맞히면 자라요')+'</small></div></div>';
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
    lsSet(KEY("acc"), accOn() === id ? "" : id); window.ZIZZAN?.setWear?.(window.ZPack?.active?.() || 0, accOn());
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
function toTitle() { $("result").classList.add("hide"); $("menu").classList.remove("hide"); document.body.classList.add("title"); renderMap(); newGame(7, true); setTimeout(() => vo("ask"), 700); }
$("menu").addEventListener("pointerdown", ev => { if (ev.target.closest("button")) return; touched = true; audioInit(); if (AC && AC.state === "suspended") AC.resume(); setTimeout(() => vo("ask"), 400); });
$("toMenu").addEventListener("click", toTitle);
$("bookBtn").addEventListener("click", () => { renderBook(true); $("book").classList.remove("hide"); });
$("bookClose").addEventListener("click", () => $("book").classList.add("hide"));
renderBook();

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
  get music() { return { ac: AC ? AC.state : "none", name: trackName, loopEnd: window.ZScore?.loopEnd || (trackSrc ? trackSrc.loopEnd : null), tracks: Object.keys(TRACK) }; },
  vo: () => ({ loaded: Object.keys(VOB).length, count: Object.assign({}, voCount), ac: AC && AC.state }),
  start, get S() { return S; }, fireUlt, STAGES, ups, coins, unlocked, renderMap, genPair, genTarget, applyOp, rescue,
  // 12-12 QA: play a given level, jump just before the next event of a type, force a wipe, throw a volley
  play(age, li) { if (unlockedL() < li) lsSet(KEY("lvl"), String(li)); lsSet(KEY("lvlsel"), String(li)); start(age); },
  skipTo(type, before = 1500) { const e = S.ev.find(x => !x.done && x.type === type); if (!e) return false; for (const x of S.ev) if (x !== e && x.p < e.p && !x.done) x.done = true; S.d = Math.max(S.d, e.p - before); return true; },
  crowd(n) { setCount(n); },
  wipe() { setCount(0); wipe(); }, throwVolley, LEVELS: () => LEVELS.map(L => ({ i: L.i, boss: L.boss, course: L.course.map(c => c[0]).join(",") })),
  sim(sec) { const n = Math.round(sec * 60); for (let i = 0; i < n && S; i++) { if (S.hitstop > 0) { S.hitstop -= 1 / 60; continue; } update(1 / 60); } render(); },
};
})();
