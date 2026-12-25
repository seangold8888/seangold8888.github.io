// 재이의 선물 배달 v2 — 루돌프 썰매를 타고 반짝이는 굴뚝에 선물을 던져 넣는 게임(12-01 재이 요청, 그림 = 뮤즈).
// 조작: 손가락 위아래 = 썰매 높이, 톡 = 선물. 아이 넷 중 하나를 골라 탄다(아이마다 난이도·수학 단계가 다름).
// 밤 5개 + 밤 끝마다 크리스마스 트리 광장(선물 더미에 던지기 보너스). 하늘 아이템: 쿠키(선물 세 개씩)·황금 방울(선물이 굴뚝으로 휘어 감).
// 2번째 밤부터 출발 전 보너스 문제(맞히면 황금 선물 = 굴뚝 판정 넓게). 문제 없이 황금 선물은 안 준다.
// 12-10 옛 아이패드(iPadOS 15 이하) 사파리에는 canvas roundRect 가 없어 그림이 멈춘다 → 없을 때만 채운다
if (typeof CanvasRenderingContext2D !== "undefined" && !CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
  r = Math.max(0, Math.min(Array.isArray(r) ? +r[0] || 0 : +r || 0, Math.abs(w) / 2, Math.abs(h) / 2));
  this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath();
};
import { TREE_KEY, ORN, POWERS, dayOf, readTree, kidTree, canGet, nextOrn, award, hasPower, canGift, giftsOf, awardGift } from "./tree.js?v=1";
const $ = id => document.getElementById(id);
const GQ = window.GameQuiz || null;
const cv = $("cv"), ctx = cv.getContext("2d");
const QS = new URLSearchParams(location.search), QA = QS.get("qa") === "1";
const SAVE_KEY = "sleigh_v2";
const KIDS = [
  { id: "taeo", name: "태오", age: 5, col: "#f5c518", art: 3, label: "쉬움", spd: 0.8, margin: 14, helper: 5, gifts: 8 },
  { id: "yungeon", name: "윤건", age: 7, col: "#ff8a1f", art: 2, label: "보통", spd: 0.9, margin: 9, helper: 4, gifts: 7 },
  { id: "jaei", name: "재이", age: 8, col: "#ff6fae", art: 1, label: "보통+", spd: 1.0, margin: 5, helper: 3, gifts: 6 },
  { id: "yunchan", name: "윤찬", age: 10, col: "#3b8bff", art: 0, label: "어려움", spd: 1.15, margin: 1, helper: 1, gifts: 5 },
];
const NIGHTS = [
  { name: "눈 오는 마을", ic: "🏘️", v: 210, waits: 8, set: ["house"], wind: 0, clouds: 0, tint: null, bg: "bg_sky", boss: 0 },
  { name: "눈보라", ic: "🌨️", v: 230, waits: 9, set: ["house"], wind: 70, clouds: 0, tint: "rgba(120,170,230,.22)", bg: "bg_sky", boss: 1 },
  { name: "아파트 동네", ic: "🏢", v: 245, waits: 10, set: ["apt", "house"], wind: 0, clouds: 0.25, tint: null, bg: "bg_city", boss: 1 },
  { name: "숲속 오두막", ic: "🌲", v: 255, waits: 10, set: ["cabin"], wind: -50, clouds: 0.35, tint: null, bg: "bg_forest", boss: 1 },
  { name: "산타 마을", ic: "🎅", v: 290, waits: 12, set: ["house", "cabin"], wind: 40, clouds: 0.45, tint: null, bg: "bg_santa", boss: 1 },
  { name: "대축제", ic: "🎉", v: 300, waits: 12, set: ["house", "cabin", "apt"], wind: 0, clouds: 0.35, tint: "rgba(255,170,60,.12)", bg: "bg_santa", boss: 2 },
];
const SETS = [5, 6, 6, 7, 7, 8];   // 밤마다 문제(정답 집) 수 — 한 문제 = 숫자 집 3채
for (let i = 0; i < NIGHTS.length; i++) NIGHTS[i].waits = SETS[i];
const ENDLESS = { name: "끝없는 밤", ic: "", v: 230, waits: 999, set: ["house", "cabin", "apt"], wind: 0, clouds: 0.3, tint: null, bg: "bg_sky", boss: 0, endless: true };
// 주말 한 번 = 한 장(밤 2개). 장을 다 깨면 큰 선물.
const CHAPTERS = [
  { name: "1장 · 눈 오는 길", nights: [0, 1], reward: "gold", rewardTxt: "황금 썰매" },
  { name: "2장 · 반짝이는 동네", nights: [2, 3], reward: "rainbow", rewardTxt: "무지개 꼬리" },
  { name: "3장 · 산타 마을", nights: [4, 5], reward: "endless", rewardTxt: "끝없는 밤" },
];
// 썰매 꾸미기(아이마다 따로). 값 = 별
const SHOP = [
  { id: "red", kind: "sleigh", name: "빨간 썰매", ic: "🛷", price: 0 },
  { id: "blue", kind: "sleigh", name: "파란 썰매", ic: "🔵", price: 40 },
  { id: "pink", kind: "sleigh", name: "분홍 썰매", ic: "🩷", price: 40 },
  { id: "gold", kind: "sleigh", name: "황금 썰매", ic: "🌟", price: 120 },
  { id: "star", kind: "trail", name: "별가루 꼬리", ic: "✨", price: 0 },
  { id: "heart", kind: "trail", name: "하트 꼬리", ic: "💗", price: 30 },
  { id: "snow", kind: "trail", name: "눈송이 꼬리", ic: "❄️", price: 30 },
  { id: "rainbow", kind: "trail", name: "무지개 꼬리", ic: "🌈", price: 100 },
  { id: "none", kind: "scarf", name: "목도리 없음", ic: "🦌", price: 0 },
  { id: "green", kind: "scarf", name: "초록 목도리", ic: "🟢", price: 25 },
  { id: "bluesc", kind: "scarf", name: "파란 목도리", ic: "🔷", price: 25 },
];
const SPR = {"house0":{"ar":0.608,"cx":0.33,"cy":0.19,"cw":0.16,"top":[0.416,0.358,0.174,0.147,0.189,0.189,0.189,0.189,0.189,0.189,0.189,0.163,0.229,0.224,0.226,0.274,0.261,0.258,0.261,0.274,0.311,0.087,0.079,0.413]},"house1":{"ar":0.783,"cx":0.3,"cy":0.07,"cw":0.17,"top":[0.371,0.301,0.064,0.026,0.07,0.07,0.07,0.07,0.07,0.07,0.07,0.029,0.122,0.122,0.116,0.113,0.113,0.116,0.13,0.151,0.197,0.246,0.278,0.368]},"house2":{"ar":0.705,"cx":0.27,"cy":0.06,"cw":0.14,"top":[0.334,0.268,0.05,0.058,0.058,0.058,0.058,0.058,0.058,0.058,0.008,0.034,0.111,0.111,0.105,0.105,0.105,0.108,0.124,0.145,0.189,0.229,0.166,0.074]},"house3":{"ar":0.777,"cx":0.27,"cy":0.05,"cw":0.14,"top":[0.243,0.243,0.058,0.049,0.049,0.049,0.049,0.049,0.049,0.049,0.035,0.038,0.122,0.122,0.116,0.113,0.113,0.159,0.162,0.165,0.206,0.075,0.078,0.365]},"house4":{"ar":0.705,"cx":0.26,"cy":0.13,"cw":0.15,"top":[0.005,0.387,0.179,0.139,0.129,0.129,0.129,0.129,0.129,0.113,0.116,0.134,0.218,0.218,0.213,0.211,0.211,0.213,0.229,0.25,0.287,0.332,0.363,0.442]},"house5":{"ar":0.6,"cx":0.24,"cy":0.17,"cw":0.14,"top":[0.426,0.368,0.003,0.168,0.168,0.168,0.168,0.168,0.168,0.171,0.168,0.168,0.232,0.232,0.229,0.226,0.274,0.266,0.266,0.195,0.195,0.345,0.374,0.387]},"cabin0":{"ar":1.134,"cx":0.34,"cy":0.14,"cw":0.14,"top":[0.468,0.432,0.398,0.341,0.3,0.261,0.139,0.139,0.139,0.139,0.139,0.163,0.163,0.154,0.146,0.144,0.149,0.176,0.232,0.268,0.305,0.368,0.415,0.454]},"cabin1":{"ar":0.793,"cx":0.21,"cy":0.17,"cw":0.14,"top":[0.394,0.361,0.334,0.293,0.168,0.168,0.168,0.168,0.079,0.144,0.166,0.207,0.212,0.209,0.201,0.198,0.198,0.204,0.22,0.255,0.304,0.334,0.361,0.399]},"cabin2":{"ar":0.67,"cx":0.29,"cy":0.17,"cw":0.17,"top":[0.425,0.388,0.353,0.33,0.287,0.17,0.17,0.17,0.17,0.17,0.17,0.152,0.17,0.224,0.227,0.224,0.218,0.218,0.218,0.224,0.236,0.256,0.299,0.333]},"apt0":{"ar":0.682,"cx":0.37,"cy":0.15,"cw":0.18,"top":[0.27,0.245,0.24,0.235,0.23,0.149,0.149,0.149,0.149,0.149,0.149,0.149,0.232,0.227,0.222,0.222,0.225,0.23,0.237,0.237,0.237,0.242,0.26,0.725]},"apt1":{"ar":0.708,"cx":0.31,"cy":0.11,"cw":0.2,"top":[0.22,0.212,0.21,0.204,0.135,0.109,0.109,0.109,0.109,0.109,0.109,0.204,0.207,0.202,0.194,0.191,0.191,0.196,0.204,0.21,0.212,0.215,0.231,0.714]},"apt2":{"ar":0.693,"cx":0.32,"cy":0.15,"cw":0.2,"top":[0.263,0.26,0.257,0.147,0.147,0.147,0.147,0.147,0.147,0.147,0.153,0.254,0.257,0.26,0.257,0.251,0.248,0.248,0.248,0.254,0.26,0.263,0.265,0.274]}};
// 지붕선 다듬기: 날리는 눈송이 때문에 튄 칸을 이웃 값으로
for (const k in SPR) { const t = SPR[k].top; for (let i = 0; i < t.length; i++) { const a = t[Math.max(0, i - 1)], b = t[Math.min(t.length - 1, i + 1)], lo = Math.min(a, b); if (t[i] < lo - 0.05 && Math.abs((i + 0.5) / t.length - SPR[k].cx) > SPR[k].cw) t[i] = lo; } }
const SET_H = { house: 200, cabin: 215, apt: 300 };
const SET_N = { house: ["house0", "house1", "house2", "house3", "house4", "house5"], cabin: ["cabin0", "cabin1", "cabin2"], apt: ["apt0", "apt1", "apt2"] };

let save = { kid: 2, best: {}, score: {}, stars: 0, coins: {}, own: {}, equip: {}, endless: {}, chap: {} };
try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || "null"); if (s && typeof s === "object") save = Object.assign(save, s); } catch (_) {}
const store = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (_) {} };
const bestOf = (k, n) => ((save.best[KIDS[k].id] || [])[n] || 0);
["coins", "own", "equip", "endless", "chap"].forEach(k => { if (!save[k] || typeof save[k] !== "object") save[k] = {}; });
const kidId = () => KIDS[kid].id;
const coins = () => save.coins[kidId()] || 0;
const owns = id => { const o = save.own[kidId()] || []; return SHOP.find(x => x.id === id).price === 0 || o.includes(id); };
const equipped = kind => iceOn(kind) ? "ice" : (save.equip[kidId()] || {})[kind] || SHOP.find(x => x.kind === kind && x.price === 0).id;
// 12-25 우리 트리(새 키 하나). 얼음 꼬리·얼음 썰매의 소유와 착용도 여기에만 둔다(sleigh_v2 에는 새 이름을 넣지 않는다)
let forest = { v: 1, kids: {} };
try { forest = readTree(localStorage.getItem(TREE_KEY)); } catch (_) {}
const storeTree = () => { try { localStorage.setItem(TREE_KEY, JSON.stringify(forest)); } catch (_) {} };
const myTree = () => kidTree(forest, kidId());
const iceOwn = kind => hasPower(myTree(), kind === "trail" ? 1 : 5);
const iceOn = kind => (kind === "trail" || kind === "sleigh") && myTree().wear[kind] === "ice" && iceOwn(kind);
const chapDone = (k, c) => CHAPTERS[c].nights.every(n => bestOf(k, n) > 0);

// ---------- 화면 ----------
let W = 1280, H = 720, S = 1, DPR = 1, GROUND = 630;
function resize() {
  DPR = Math.min(2, window.devicePixelRatio || 1);
  const cw = innerWidth, ch = innerHeight;
  cv.width = Math.round(cw * DPR); cv.height = Math.round(ch * DPR);
  S = ch / 720; W = cw / S; H = 720;
  if (W < 640) { S = cw / 640; W = 640; H = ch / S; }
  GROUND = H - 70;
}
addEventListener("resize", resize); resize();

// ---------- 그림 ----------
const IMG = {};
const av = n => /^(house|apt|cabin|kid|face|ic_)/.test(n) ? 9 : 8;   // 12-25 다시 다듬은 그림만 새 번호
const pic = (n, cls = "") => '<img class="gi ' + cls + '" src="art/' + n + ".webp?v=" + av(n) + '" alt="">';   // 글 옆 작은 그림(기기 기본 그림글자 대신)
function img(n) { if (!IMG[n]) { IMG[n] = new Image(); IMG[n].src = "art/" + n + ".webp?v=" + av(n); } return IMG[n]; }
const ok = im => im && im.complete && im.naturalWidth > 0;
// 12-25 글 속 기기 그림글자를 게임 그림으로(글은 그대로 두고 그릴 때만 바꾼다). 캔버스는 txt·runs, DOM 은 em
const EMO = { "🔥": "ic_fire", "⚡": "ic_bolt", "✅": "ic_check", "💡": "ic_bulb", "❓": "ic_q", "⚾": "ic_ball", "☃️": "ic_king", "⛄": "ic_king", "🎄": "tree", "🌟": "ic_star5", "⭐": "ic_star5", "✨": "ic_star5", "💖": "ic_love", "🏠": "ic_home", "🏘️": "ic_home", "🏁": "ic_home", "🌨️": "ic_flake", "💨": "ic_flake", "🏢": "apt0", "🌲": "cabin0", "🎅": "post", "🎉": "gift_gold", "🍪": "orn2", "🔔": "orn0", "🧊": "shield", "🛷": "sleigh_ice" };
const EMO_RE = new RegExp("(" + Object.keys(EMO).join("|") + ")");
const em = s => String(s).split(EMO_RE).map(t => EMO[t] ? pic(EMO[t]) : t).join("");
Object.values(EMO).forEach(img);
["bg_sky", "bg_city", "bg_forest", "bg_santa", "bg_plaza", "boss", "boss_hit", "cloud", "cloud_hit", "fx_ring", "deer_b", "ic_scarf", "king", "king_hit", "shield", "bg_castle", "sleigh", "sleigh_ice", "kid0", "kid1", "kid2", "kid3", "ic_boss", "gift_red", "gift_blue", "gift_green", "gift_purple", "gift_gold", "drift", "drift2", "fence", "post", "ic_hand"].concat(Object.keys(SPR)).forEach(img);
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// 12-25 셋째 바퀴: 한 번 만들어 두고 쓰는 그림들(매 프레임 필터·흐림을 다시 계산하지 않게)
const made = {};
function make(key, w, h, f) { if (!made[key]) { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d")); made[key] = c; } return made[key]; }
const tinted = (n, col, how) => { const im = IMG[n], w = im.naturalWidth, h = im.naturalHeight; return make(n + col, w, h, g => { g.drawImage(im, 0, 0); g.globalCompositeOperation = how; g.fillStyle = col; g.fillRect(0, 0, w, h); g.globalCompositeOperation = "destination-in"; g.drawImage(im, 0, 0); }); };
function halo(key, im, x, y, w, h, col, blur) { const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, pd = blur * 2, k = w / iw; ctx.drawImage(make(key + col, iw + pd * 2, ih + pd * 2, g => { g.shadowColor = col; g.shadowBlur = blur; g.drawImage(im, pd, pd); g.drawImage(im, pd, pd); }), x - pd * k, y - pd * h / ih, w + pd * 2 * k, h + pd * 2 * h / ih); }   // 그림 둘레에 빛 테(그림 포함)
function glow(x, y, rx, ry, rgb, a, mid = 0.5) { ctx.save(); ctx.translate(x, y); ctx.scale(rx, ry); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, "rgba(" + rgb + "," + a + ")"); g.addColorStop(mid, "rgba(" + rgb + "," + a * 0.55 + ")"); g.addColorStop(1, "rgba(" + rgb + ",0)"); ctx.fillStyle = g; ctx.fillRect(-1, -1, 2, 2); ctx.restore(); }   // 가운데 밝고 가장자리 0

// ---------- 소리(녹음 파일만, 말소리 없음) ----------
let AC = null, master = null, soundOn = true;
try { soundOn = localStorage.getItem("sleigh_sound") !== "0"; } catch (_) {}
function audio() {
  if (AC) { if (AC.state === "suspended") AC.resume(); return; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = soundOn ? 0.5 : 0; master.connect(AC.destination); if (kit) kit.load(); } catch (_) { AC = null; }
}
const kit = window.GameSfx ? window.GameSfx.create({ ctx: () => AC, out: () => master, names: ["tap", "press", "go", "throwit", "bell", "sparkle", "star", "unlock", "ice", "hurt", "golden", "winbig", "no", "coin", "magnet", "dash", "whooshbig", "combo", "drumroll", "cheer", "firework", "win", "ooh", "bossin", "storm", "note_bell"] }) : null;
const p = (n, vol, o) => { if (kit && AC) kit.play(n, { vol, ...o }); };
const sfx = {
  throw: () => p("throwit", 0.5, { rate: rnd(0.95, 1.1) }),
  // 선물이 굴뚝에 쏙: 이어서 맞힐수록 종소리가 높아진다
  score: (n, perfect) => { p("bell", 0.5, { rate: 1 + Math.min(n, 7) * 0.05 }); p("coin", 0.4); if (perfect) p("sparkle", 0.45, { at: 0.15 }); },
  miss: () => p("no", 0.4, { rate: 0.9 }),
  star: () => p("star", 0.45),
  item: () => p("unlock", 0.55),
  hit: () => { p("ice", 0.5); p("hurt", 0.45); },
  gold: () => p("golden", 0.65),
  // 12-23 결과 소리는 별 개수대로: 0개 = 아쉬운 탄성(팡파르 없음), 1~2개 = 작은 팡파르, 3개 = 큰 팡파르 + 환호. 별이 하나씩 나올 때 종 한 음(도·미·솔)
  end: (st, big) => {
    if (!kit || !AC) return;
    if (big || st >= 3) { p("winbig", 0.6); if (st >= 3) p("cheer", 0.45, { at: 0.6 }); } else if (st > 0 || big === false) p("win", 0.6); else p("ooh", 0.5);
    [1046.5, 1318.5, 1568].slice(0, st).forEach((f, i) => kit.note(f, { kind: "bell", vol: 0.4, at: 0.45 + i * 0.35 }));
  },
  boss: () => { p("bossin", 0.6); p("storm", 0.28); },
  buy: () => p("tap", 0.5),
  poor: () => p("no", 0.5),
};
// 배경 음악: 썰매 방울 노래. 달리는 동안만 들린다
const ui = (n, rate) => { audio(); p(n, 0.5, rate ? { rate } : undefined); };   // 12-23 메뉴 버튼 소리(첫 손가락에서 소리 장치를 켠 뒤 재생)
const noMotion = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
let bgm = null;
function music() {
  if (!AC || !kit) return;
  if (!bgm) bgm = window.GameSfx.loop(AC, master, "../assets/bgm/sleigh.mp3?v=1", 27.6919, 0, 0.1);
  const v = mode === "play" ? 0.5 : 0; if (bgm.want !== v) { bgm.want = v; bgm.ready.then(() => bgm.volume(bgm.want, 0.8)).catch(() => {}); }
}

// ---------- 상태 ----------
let mode = "title", night = 0, cfg = NIGHTS[0], kid = clamp(save.kid | 0, 0, 3), K = KIDS[kid], gold = false, quizBusy = false;
let houses = [], gifts = [], parts = [], pops = [], pickups = [], items = [], clouds = [], flakes = [], trails = [];
let sleigh = { x: 0, y: 260, ty: 260, bob: 0, cheer: 0, stun: 0, s: 1, ox: 0, oy: 0, run: 0, sad: 0 };   // s·ox·oy = 그림만의 크기·밀림(판정과 무관)
let spawnX = 0, waitsLeft = 0, delivered = 0, sack = 0, combo = 0, runStars = 0, score = 0, shownScore = 0, clock = 0, endT = 0, cool = 0, shake = 0, flash = 0, slow = 0;
let reveal = null, bossWin = false, qz = null, qList = [], qStreak = 0, setsDone = 0, starHint = false, tut = 0, spill = [], triple = 0, magnet = 0, fever = 0, boss = null, bossDone = false, snowballs = [], plaza = null, treeGifts = 0, bgX = 0, farX = 0;
// 12-23 달리는 맛: 정답 대시 · 콤보 배지 · 겨냥선 잠깐 숨김 · 나중에 할 일(화면 걸음에 맞춰 세는 타이머)
let dash = null, busy = false, prevCombo = 0, badge = { pop: 0, drop: 0, n: 0 }, aimHide = 0, todo = [], leaving = false;
const later = (t, f) => todo.push({ t, f });
function clearLater() { todo = []; leaving = false; ["title", "how", "result", "treeView"].forEach(id => $(id).classList.remove("out")); }
const dashOn = () => !!dash && !dash.wait && !noMotion && dash.t < dash.dur;
const FW = ["#ffd84a", "#ff4d6d", "#3ec1ff", "#7ee36a", "#c47dff", "#ffffff"];
function firework(x, y, vol = 0.4) { ring(x, y, "#fff6a8", 130); burst(x, y, noMotion ? 14 : 40, FW, 420, 1.3, 7, true); if (!noMotion) flash = Math.max(flash, 0.18); p("firework", vol, { rate: rnd(0.92, 1.1) }); }
for (let i = 0; i < 150; i++) flakes.push({ x: Math.random(), y: Math.random(), r: rnd(1, 3.4), s: rnd(30, 90), z: Math.random() });

function fallbackQ() {   // 문제 모듈이 없거나 자동 검사일 때: 아이 나이에 맞춘 간단한 문제
  const r = (a, b) => a + Math.floor(Math.random() * (b - a + 1)); let a, b, text, ans;
  if (K.id === "taeo") { a = r(1, 5); b = r(1, 4); text = a + " + " + b; ans = a + b; }
  else if (K.id === "yungeon") { a = r(3, 12); b = r(1, 8); if (Math.random() < 0.5 && a > b) { text = a + " − " + b; ans = a - b; } else { text = a + " + " + b; ans = a + b; } }
  else if (K.id === "jaei") { a = r(11, 39); b = r(2, 9); text = a + " + " + b; ans = a + b; }
  else { a = r(2, 9); b = r(2, 9); text = a + " × " + b; ans = a * b; }
  const ch = new Set([ans]); while (ch.size < 3) { const d = ans + r(-3, 3); if (d >= 0 && d !== ans) ch.add(d); }
  return { text: text + " = ?", answer: ans, choices: [...ch].sort((x, y) => x - y) };
}
function nextQ() {
  let q = null;
  if (qz) { try { q = qz.next({ pace: "quick" }); } catch (_) { q = null; } }
  if (!q || !Array.isArray(q.choices) || q.choices.length < 2) q = fallbackQ();
  return { text: String(q.text), answer: Number(q.answer), choices: q.choices.map(Number).slice(0, 3), raw: q, firstTry: true, tried: false, solved: false, missed: false };
}
function spawnSet() {   // 문제 하나 = 숫자가 붙은 불 켜진 집 3채(사이에 불 꺼진 집이 가끔)
  const q = nextQ(); qList.push(q); q.last = !cfg.endless && waitsLeft === 1;   // 12-23 그 밤의 마지막 문제
  const order = q.choices.slice().sort(() => Math.random() - 0.5);
  order.forEach((num, i) => {
    if (i > 0 && Math.random() < 0.18) { const d = newHouse(spawnX, false); houses.push(d); spawnX += d.w + rnd(40, 90); }
    const hs = newHouse(spawnX, true); hs.num = num; hs.q = q; houses.push(hs); spawnX += hs.w + rnd(130, 210);   // 12-10 선택지 사이를 넓게
  });
  spawnX += Math.max(rnd(620, 760), W * 0.62);   // 12-10 다음 문제까지 여유
}
// 답이 들어간 문제 글: "□" 자리에 답을 넣고, 없으면 뒤에 붙인다(답만 다른 색으로 그리려고 셋으로 나눔)
const solvedText = q => { const i = q.text.indexOf("□"); return i < 0 ? { a: q.text.replace(/\?\s*$/, "") + " ", n: String(q.answer), b: "" } : { a: q.text.slice(0, i), n: String(q.answer), b: q.text.slice(i + 1) }; };
const curQ = () => qList.find(q => !q.solved && !q.missed && houses.some(h => h.q === q && h.x < W + 560)) || null;   // 12-10 문제가 먼저 뜨고 집은 뒤에 들어옴
function newHouse(x, wait) {
  const set = cfg.set[Math.floor(Math.random() * cfg.set.length)], name = SET_N[set][Math.floor(Math.random() * SET_N[set].length)], d = SPR[name];
  const h = SET_H[set] * rnd(0.92, 1.08), w = h * d.ar;
  const hs = { name, x, w, h, wait, done: false, missed: false, glow: 0, wave: 0, cxo: w * d.cx, cw: Math.max(34, w * d.cw * 1.15), d };
  hs.cTop = GROUND - h + d.cy * h + 4;
  return hs;
}
function roofY(hs, x, dx = 0) {
  const t = hs.d.top, u = (x - (hs.x + dx)) / hs.w;
  if (u < 0 || u > 1) return Infinity;
  const f = u * t.length - 0.5, i = clamp(Math.floor(f), 0, t.length - 1), j = clamp(i + 1, 0, t.length - 1), k = clamp(f - i, 0, 1);
  return GROUND - hs.h + (t[i] * (1 - k) + t[j] * k) * hs.h + 6;
}
function begin(n) {
  if (n === "duel") { beginDuel(); return; }
  audio(); clearLater(); night = n; cfg = n === "endless" ? ENDLESS : NIGHTS[n]; K = KIDS[kid];
  qz = null; try { if (GQ && (!navigator.webdriver || QS.get("quiz") === "1")) qz = GQ.forKid(K.id); } catch (_) { qz = null; }
  qList = []; qStreak = 0; setsDone = 0; gold = false; bossWin = false; reveal = null;
  houses = []; gifts = []; parts = []; pops = []; pickups = []; items = []; clouds = []; trails = [];
  waitsLeft = cfg.waits; delivered = 0; sack = cfg.endless ? 10 : cfg.waits + K.gifts + 4; combo = 0; runStars = 0; score = 0; shownScore = 0; endT = 0; cool = 0; clock = 0;
  spill = []; tut = n === 0 ? 5 : 0; triple = 0; magnet = 0; fever = 0; boss = null; bossDone = !cfg.boss; snowballs = []; plaza = null; treeGifts = 0; slow = 0; sleigh.stun = 0; dash = null; prevCombo = 0; badge.pop = badge.drop = 0; aimHide = 0;
  const px = sleigh.x, py = sleigh.y;
  sleigh.x = Math.max(190, W * 0.24); sleigh.y = sleigh.ty = H > 900 ? GROUND - 430 : clamp(240, 120, GROUND - 260);   // 12-23 세로 화면은 낮게 출발(문제 카드와 안 겹치게)
  unpark(px, py);
  spawnX = W + 360;   // 12-10 첫 문제도 먼저 보이고 집은 조금 뒤에
  $("title").hidden = true; $("how").hidden = true; $("result").hidden = true; $("hud").hidden = false; $("throwBtn").hidden = false; $("hWind").hidden = !cfg.wind;
  if (cfg.wind) $("hWind").textContent = cfg.wind > 0 ? "바람 ➜➜➜" : "⬅⬅⬅ 바람";
  mode = "play"; hud();
  banner((cfg.ic + " " + cfg.name).trim(), cfg.endless ? "정답 집마다 선물 +2! 얼마나 멀리 갈까?" : "문제의 정답 숫자 집에 선물을 던져요!");
}
let bannerObj = null, gone = 1;   // gone = 결과 창 뒤에 남은 별·아이템이 흐려지는 정도(1 → 0)
function banner(a, b) { bannerObj = { a, b, t: 2.6, top: !!boss, bar: !!boss && boss.phase !== "down" && boss.phase !== "flee" }; }
function hudPic(id, n) { const e = $(id); if (e.pic !== n) { e.pic = n; e.src = "art/" + n + ".webp?v=" + av(n); } }
function hud() {
  const bs = boss && boss.phase !== "down"; hudPic("hGiftI", bs ? "ic_boss" : "ic_home"); hudPic("hSackI", gold ? "gift_gold" : "gift_red");
  $("hGiftT").textContent = bs ? Math.max(0, boss.hp) + "/" + boss.max : delivered + (cfg.endless ? "" : "/" + cfg.waits);
  $("hSackT").textContent = sack;
  $("hScoreT").textContent = Math.round(shownScore).toLocaleString();
}
const bump = id => { const e = $(id); e.classList.remove("bump"); void e.offsetWidth; e.classList.add("bump"); };
let calm = 1;   // 12-10 대표님 "선택지가 천천히 나와야": 정답 집들이 화면에 있으면 느리게
const speed = () => calm * cfg.v * K.spd * (cfg.endless ? 1 + Math.min(0.8, setsDone * 0.03) : 1) * (plaza && plaza.stop ? 0 : 1) * (dashOn() && !busy ? 1 + 1.3 * (1 - (dash.t / dash.dur) ** 2) : 1);   // 12-23 정답 대시: 숫자 집이 화면에 없을 때만 ×2.3 → 서서히 원래로

// ---------- 입력 ----------
let touch = null;
const yMin = () => 110, yMax = () => GROUND - 250;
cv.addEventListener("pointerdown", e => {
  audio(); if (mode !== "play") return;
  touch = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), moved: false, sy: sleigh.ty };
});
cv.addEventListener("pointermove", e => {
  if (!touch || e.pointerId !== touch.id || mode !== "play") return;
  const dy = (e.clientY - touch.y) / S;
  if (Math.abs(dy) > 10 || Math.abs(e.clientX - touch.x) > 14) touch.moved = true;
  if (touch.moved) sleigh.ty = clamp(touch.sy + dy * 1.15, yMin(), yMax());
});
const up = e => { if (!touch || e.pointerId !== touch.id) return; const dt = performance.now() - touch.t, d = Math.hypot(e.clientX - touch.x, e.clientY - touch.y); if ((!touch.moved && dt < 450) || (dt < 260 && d < 34)) throwGift(); touch = null; };   // 12-10 살짝 밀려도 톡으로(아이 손가락)
cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", () => { touch = null; });
addEventListener("keydown", e => {
  if (mode !== "play") return;
  if (e.code === "Space") { e.preventDefault(); throwGift(); }
  if (e.code === "ArrowUp") sleigh.ty = clamp(sleigh.ty - 40, yMin(), yMax());
  if (e.code === "ArrowDown") sleigh.ty = clamp(sleigh.ty + 40, yMin(), yMax());
});

const GRAV = 820, TOSS_VX = 70, TOSS_VY = -160;
const COLS = ["#ff4d6d", "#3ec1ff", "#7ee36a", "#c47dff", "#ffb13b"];
function throwGift() {
  if (cool > 0 || sleigh.stun > 0) return;
  if (sack <= 0) { pop(sleigh.x, sleigh.y - 80, "선물이 다 떨어졌어요", "#ffb3b3", 22, 1); return; }
  sack--; cool = 0.3; sleigh.cheer = 0.4; if (tut > 1) tut = 1;
  const spread = triple > 0 ? [-55, 0, 55] : [0];
  const bvx = bossVx(), pr = predict(), mg = bvx == null ? magnetAim(pr, true) : null, avx = bvx == null && !mg ? assistVx() : null;
  // 12-23 약속 지키기: 초록 점선(정답 집)·"슝~ 휘어서 쏙!"으로 던진 선물은 날아가는 동안 썰매 빠르기가 변해도 그 굴뚝에 들어간다. off = 원래 떨어질 자리(가운데에서 비낀 만큼) 그대로 → PERFECT 는 여전히 잘 겨냥했을 때만
  const ap = avx != null ? predict(avx) : pr, tg = mg || (bvx == null && isGood(ap.hit) ? ap.hit : null), lim = tg ? tg.cw / 2 + margin() - 4 : 0, off = tg && !mg ? clamp(ap.end[0] - tg.x - tg.cxo, -lim, lim) : 0;
  const vy0 = mg && mg !== pr.hit ? -Math.max(-TOSS_VY, Math.sqrt(2 * GRAV * Math.max(0, sleigh.y + 100 - mg.cTop))) : TOSS_VY;   // 방울: 썰매가 굴뚝보다 낮으면 굴뚝 위로 넘어가게 높이 던진다
  if (avx != null) { pop(sleigh.x + 230, sleigh.y - 120, "슝~ 휘어서 쏙!", "#a8ffb8", 22, 0.8); }
  const th = { ok: false };   // 12-23 한 번 던진 선물 묶음(쿠키 세 개): 하나가 들어가면 나머지는 조용히 사라진다
  for (const s of spread) gifts.push({ x: sleigh.x + 10, y: sleigh.y + 10, vx: (bvx != null ? bvx * rnd(0.9, 1.1) : avx != null ? avx : TOSS_VX) + s, vy: vy0, rot: 0, vr: rnd(-6, 6), col: gold ? "#ffd84a" : COLS[Math.floor(Math.random() * COLS.length)], t: 0, dead: false, bounce: false, th, side: s !== 0, tg: s === 0 ? tg : null, off, mag: !!mg && s === 0 });
  sfx.throw(); if (mg) p("magnet", 0.5); hud(); bump("hSack");
  if (!boss && !(plaza && plaza.stop)) aimHide = 0.35;   // 던진 직후에는 겨냥선을 잠깐 숨긴다
}
function bossVx() {   // 대장전: 대장이 있는 높이에 닿을 때 대장 쪽에 오도록 앞으로 던짐
  if (!boss || boss.phase !== "fight") return null;
  const dy = boss.y - (sleigh.y + 10); if (dy < 20) return null;
  const t = (-TOSS_VY + Math.sqrt(TOSS_VY * TOSS_VY + 2 * GRAV * dy)) / GRAV;
  return (boss.x - (sleigh.x + 10)) / t;
}
function margin() { return K.margin + 8 + (gold ? 16 : 0); }   // 12-10 굴뚝 판정 +8 (쉽게)
// 12-10 대표님 "산타 선물 던지기가 직관적이지 않아 · 조금 더 쉽게": 조금 빗나가도 정답 집 굴뚝으로 휘어 들어간다(아이마다 도움 폭)
const ASSIST = { taeo: 300, yungeon: 240, jaei: 200, yunchan: 150 };   // 던지는 빠르기를 이만큼까지 바꿔 줌(약 ±0.7초 비행 → 착지 ±100~210칸)
const isGood = hs => hs && hs.wait && !hs.done && (!hs.q || hs.num === hs.q.answer);
// 12-23 황금 방울: 던지는 순간 목표 굴뚝 하나를 정한다 = 겨냥선이 굴뚝에 닿는 불 켜진 숫자 집(점선도 금색). 안 닿으면 착지 예상 지점에서 260칸 안 가장 가까운 숫자 집이 정답일 때만 데려간다(틀린 숫자 집으로 끌고 가지 않는다 = 방울 없을 때와 같음).
// 아이가 겨냥한 집으로만 간다(틀린 숫자를 겨냥하면 틀린 집으로 간다 → 계산은 그대로 필요). 불 꺼진 집·이미 받은 집은 대상이 아니다.
// 방울이 없을 때의 도움 휘어짐(assistVx)이 닿는 자리에서는 방울 없을 때와 똑같이 정답 집으로 간다(던질 때만. 점선은 방울 없을 때처럼 그대로 → 새 힌트 없음, 방울 때문에 더 나빠지는 일도 없음).
const lit = hs => !!hs && hs !== "tree" && hs.wait && !hs.done && hs.num != null;
function magnetAim(pr, throwing) {
  if (magnet <= 0 || boss || pr.hit === "tree") return null;
  if (lit(pr.hit)) return pr.hit;
  if (!throwing) return null;
  const avx = assistVx(); if (avx != null) { const h = predict(avx).hit; return lit(h) ? h : null; }
  let best = null, bd = 260; for (const hs of houses) if (lit(hs)) { const d = Math.abs(hs.x + hs.cxo - pr.end[0]); if (d < bd) { bd = d; best = hs; } }
  return isGood(best) ? best : null;
}
function assistVx() {
  const base = predict(); if (base.hit === "tree" || isGood(base.hit)) return null;
  const lim = ASSIST[K.id] || 90; let best = null;
  for (let d = 10; d <= lim; d += 10) for (const sg of [1, -1]) { const v = TOSS_VX + sg * d, pr = predict(v); if (isGood(pr.hit)) { best = v; break; } if (best != null) break; }
  return best;
}
function predict(vxOver) {
  const bv = bossVx(); let x = sleigh.x + 10, y = sleigh.y + 10, vx = vxOver != null ? vxOver : bv != null ? bv : TOSS_VX, vy = TOSS_VY; const dt = 1 / 30, pts = [], v = speed();
  // 12-23 점은 땅 기준(지금 화면에 보이는 집 자리)으로 넣는다 → 점선 끝이 지금 보이는 굴뚝에 닿는다. 대장은 화면에 붙어 있으니 그대로.
  const gs = boss && boss.phase === "fight" ? 0 : 1;
  for (let i = 0; i < 80; i++) {
    const py = y; vy += GRAV * dt; vx += cfg.wind * dt; x += vx * dt; y += vy * dt;
    const sh = v * dt * (i + 1), end = [x + sh * gs, y];
    for (const hs of houses) {
      const cx = hs.x - sh + hs.cxo;
      if (py < hs.cTop && y >= hs.cTop && Math.abs(x - cx) < hs.cw / 2 + margin()) { pts.push(end); return { pts, hit: hs, end }; }
      if (y >= roofY(hs, x, -sh)) return { pts, hit: null, end };
    }
    if (plaza && y >= plaza.zy && Math.abs(x - (plaza.x - sh)) < plaza.zw / 2) return { pts, hit: "tree", end };
    if (boss && boss.phase === "fight" && Math.hypot(x - boss.x, y - boss.y) < 120) return { pts, hit: "tree", end };
    if (y > GROUND) return { pts, hit: null, end };
    if (i % 2 === 0) pts.push(end);
  }
  return { pts, hit: null, end: [x, y] };
}

// ---------- 효과 ----------
function burst(x, y, n, cols, sp = 260, life = 0.9, size = 5, star) { for (let i = 0; i < n; i++) { const a = rnd(0, Math.PI * 2), v = rnd(sp * 0.3, sp); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sp * 0.3, t: life * rnd(0.6, 1), life, c: cols[i % cols.length], r: rnd(size * 0.5, size), g: 1, star: star && i % 3 === 0, rot: rnd(0, 6) }); } }
function ring(x, y, c, r = 70) { parts.push({ ring: true, x, y, t: 0.5, life: 0.5, c, r }); }
function smoke(x, y, cols) { for (let i = 0; i < 10; i++) parts.push({ x: x + rnd(-8, 8), y, vx: rnd(-20, 20), vy: rnd(-120, -60), t: 1.3, life: 1.3, c: cols[i % cols.length], r: rnd(9, 16), g: -0.05, puff: true }); }
// 12-25 글자 풍선: 가까운 글자와 44칸 넘게 띄워 쌓고, 위쪽 단추·대장 체력 막대를 덮지 않는다. 같은 글이 0.2초 안에 또 오면 하나만
const POPX = 200, popTop = size => Math.max(66 / S, boss && boss.phase !== "down" && boss.phase !== "flee" && W >= 1000 ? 118 : 0) + size * 0.7;
function pop(x, y, text, color, size = 28, life = 1) {
  const near = pops.filter(p => p.t > p.life * 0.2 && Math.abs(p.x - x) < POPX), gap = p => Math.max(44, (p.size + size) * 0.65);
  if (near.some(p => p.text === text && p.life - p.t < 0.2)) return;
  const top = popTop(size), y0 = Math.max(y, top); y = y0;
  for (let k = 0; k < 6; k++) { const hit = near.find(p => Math.abs(p.y - y) < gap(p) - 0.5); if (!hit) break; y = hit.y - gap(hit); }
  if (y < top) { y = y0; for (let k = 0; k < 6; k++) { const hit = near.find(p => Math.abs(p.y - y) < gap(p) - 0.5); if (!hit) break; y = hit.y + gap(hit); } }   // 위가 막혔으면 아래로
  pops.push({ x, y, text, color, size, t: life, life });
}
const ouch = text => W >= 1000 ? pop(Math.max(104, sleigh.x - 146), sleigh.y - 142, text, "#ffffff", 25, 1.2) : pop(sleigh.x + 20, sleigh.y - 200, text, "#ffffff", 32, 1.2);   // 맞았을 때 글: 사슴 얼굴이 아니라 썰매 왼쪽 위(콤보 배지 자리), 좁은 화면은 모자 위

// ---------- 갱신 ----------
function update(rdt) {
  const dt = slow > 0 ? rdt * 0.35 : rdt; slow = Math.max(0, slow - rdt);
  clock += rdt; flash = Math.max(0, flash - rdt * 2); shake = Math.max(0, shake - rdt);
  if (todo.length) { for (const j of todo) j.t -= rdt; const due = todo.filter(j => j.t <= 0); if (due.length) { todo = todo.filter(j => j.t > 0); due.forEach(j => j.f()); } }
  if (dash) {   // 정답 대시: 느린 화면이 풀리는 순간 출발
    if (dash.wait) { if (slow <= 0) { dash.wait = false; p("dash", 0.5, { rate: Math.min(1.3, 1 + (dash.n - 1) * 0.075) }); if (dash.perfect) p("whooshbig", 0.4); } }
    else { dash.t += rdt; if (dash.t > Math.max(dash.dur, 0.5)) dash = null; }
  }
  aimHide = Math.max(0, aimHide - rdt); badge.pop = Math.max(0, badge.pop - rdt); badge.drop = Math.max(0, badge.drop - rdt);
  { busy = mode === "play" && !boss && houses.some(h => h.q && !h.done && !h.q.solved && !h.q.missed && h.x < W && h.x + h.w > sleigh.x); const want = busy ? 0.62 : 1; calm += (want - calm) * Math.min(1, rdt * 2.5); }
  const v = mode === "play" ? speed() : mode === "title" ? 110 : 0;
  bgX += v * 0.06 * dt; farX += v * 0.3 * dt;
  for (const f of flakes) { f.y += (f.s * (0.6 + f.z) * dt) / H; f.x += ((cfg.wind * 0.7 - v * (0.15 + f.z * 0.3)) * dt) / W; if (f.y > 1) { f.y = 0; f.x = Math.random(); } if (f.x < 0) f.x += 1; if (f.x > 1) f.x -= 1; }
  { const sad = mode === "result" && sleigh.cheer <= 0 ? 1 : 0, k = sad ? 0.5 : 1; sleigh.sad += (sad - sleigh.sad) * Math.min(1, rdt * 5); sleigh.bob += dt * k; sleigh.run += dt * k * (dashOn() ? 10 : 6); }   // 진 판에서는 고개를 숙이고 출렁임·발놀림이 절반 빠르기
  sleigh.cheer = Math.max(0, sleigh.cheer - dt); sleigh.stun = Math.max(0, sleigh.stun - dt);
  sleigh.y += (sleigh.ty - sleigh.y) * Math.min(1, dt * 7);
  if (sleigh.s > 0.05 && Math.random() < dt * (dashOn() ? 90 : 30)) { const tr = equipped("trail"); trails.push({ x: sleigh.x + sleigh.ox - 120 * sleigh.s, y: sleigh.y + sleigh.oy + 50 * sleigh.s + rnd(-6, 6), t: 0.7, shape: tr, c: fever > 0 || tr === "rainbow" ? "hsl(" + Math.round((clock * 400) % 360) + ",100%,65%)" : magnet > 0 ? "#ffd84a" : triple > 0 ? "#ff9ec4" : tr === "heart" ? "#ff7fb0" : tr === "snow" ? "#e6f4ff" : tr === "ice" ? ["#8fe3ff", "#ffffff", "#4fb4ff"][trails.length % 3] : "#fff3a0" }); }
  for (const t of trails) { t.t -= dt; t.x -= (v + 60) * dt; }
  trails = trails.filter(t => t.t > 0);
  for (const p of parts) { p.t -= dt; if (!p.ring) { p.vy += 520 * p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.puff) { p.vx *= 0.98; p.r += dt * 10; } p.x -= (p.puff ? v : 0) * dt; } }
  parts = parts.filter(p => p.t > 0);
  for (const p of pops) { p.t -= rdt; const y = p.y - 34 * rdt; if (y >= popTop(p.size) && !pops.some(q => q !== p && q.y < p.y && y - q.y < 44 && Math.abs(q.x - p.x) < POPX)) p.y = y; }
  pops = pops.filter(p => p.t > 0);
  if (bannerObj) { bannerObj.t -= rdt; if (bannerObj.t <= 0) bannerObj = null; }
  if (mode === "title") { titleDemo(dt); return; }
  if (mode === "result") { if (gone > 0) { gone = Math.max(0, gone - rdt / 0.4); if (!gone) pickups = items = clouds = gifts = spill = []; } parkSleigh(dt); return; }
  gone = 1;
  { const k = Math.min(1, rdt * 7); sleigh.s += (1 - sleigh.s) * k; sleigh.ox -= sleigh.ox * k; sleigh.oy -= sleigh.oy * k; }
  if (mode === "duel") { updateDuel(dt); return; }
  if (mode !== "play") return;
  cool = Math.max(0, cool - dt); triple = Math.max(0, triple - dt); magnet = Math.max(0, magnet - dt); music(rdt);
  shownScore += (score - shownScore) * Math.min(1, dt * 8); if (Math.abs(score - shownScore) > 0.5) hud();
  // 집
  spawnX -= v * dt;
  while (spawnX < W + 80 && waitsLeft > 0) { spawnSet(); waitsLeft--; }
  if (waitsLeft === 0 && !bossDone && !boss && spawnX < W + 80 && houses.every(h => h.x < W * 0.55)) startBoss();
  if (boss) updateBoss(dt);
  if (waitsLeft === 0 && bossDone && !plaza && spawnX < W + 80) plaza = { x: Math.max(spawnX + 260, W + 260), zy: GROUND - 40, zw: 320, stop: false, pile: [] };
  for (const hs of houses) {
    hs.x -= v * dt; hs.glow = Math.max(0, hs.glow - dt); hs.wave = Math.max(0, hs.wave - dt);
    if (hs.q && hs.q.last && !hs.q.said && hs.x < W - 30) { hs.q.said = true; banner("🏁 마지막 집!", "끝까지 정답 굴뚝에 쏙!"); p("drumroll", 0.5); }
    if (hs.q && !hs.q.solved && !hs.q.missed && hs.num === hs.q.answer && hs.x + hs.cxo < sleigh.x - 220) {
      const q = hs.q; q.missed = true; combo = 0; qStreak = 0; houses.forEach(h => { if (h.q === q) h.wait = false; });
      if (q.tried && qz && q.raw && q.raw.raw) { try { qz.record(q.raw, false); } catch (_) {} }
      reveal = { ...solvedText(q), ok: false, t: 1.8 };
      if (cfg.endless) { sack = Math.max(0, sack - 1); hud(); }
    }
  }
  houses = houses.filter(hs => hs.x + hs.w > -80);
  // 트리 광장: 썰매 앞에서 멈추고 5초 동안 선물 더미에 던지기
  if (plaza) {
    plaza.x -= v * dt;
    if (!plaza.stop && !plaza.leave && plaza.x < sleigh.x + 175) { plaza.stop = true; plaza.t = 6; fever = 0; sack += 6; hud(); bump("hSack"); banner("🎄 트리 광장!", "선물 +6! 트리 아래로 던져요!"); sfx.item(); }
    if (plaza.stop) { plaza.t -= dt; if (plaza.t <= 0 || (sack <= 0 && gifts.length === 0)) {   // 12-23 결승: 배너 + 썰매가 솟고 + 트리 위 폭죽 3발, 2.2초 뒤 결과
      plaza.stop = false; plaza.leave = true; touch = null; sleigh.ty = Math.max(150, sleigh.y - 130); sleigh.cheer = 1.2;
      const ok1 = delivered >= Math.ceil(cfg.waits * 0.4);   // 별 1개 이상일 때만 축하 폭죽(별 0개 판은 조용히 보내고 "다시 하기"로)
      banner(ok1 ? "🎄 배달 완료!" : "🎄 광장 놀이 끝!", ok1 ? "정답 집 " + delivered + "채에 선물을 전했어요!" : "다음엔 정답 굴뚝에 쏙 넣어 봐요!"); p("whooshbig", 0.5);
      for (let i = 0; ok1 && i < 3; i++) later(0.15 + i * 0.35, () => { if (mode === "play") { const wide = W >= 1000; firework(W * (wide ? [0.45, 0.68, 0.88] : [0.3, 0.72, 0.5])[i] + rnd(-20, 20), wide ? rnd(330, 410) : GROUND * rnd(0.3, 0.42)); } });   // 넓은 화면은 안내 띠 아래 하늘, 좁은 화면은 트리 위 하늘
      later(2.2, finish);
    } }
  }
  // 하늘 별·아이템
  if (!plaza && !boss && Math.random() < dt * 0.55) pickups.push({ x: W + 30, y: rnd(110, yMax() + 20), t: rnd(0, 6) });
  if (!plaza && !boss && Math.random() < dt * 0.06) items.push({ x: W + 40, y: rnd(120, yMax()), t: 0, kind: Math.random() < 0.5 ? "cookie" : "bell" });
  for (const p of pickups) { p.x -= v * 0.9 * dt; p.t += dt; if (!p.got && Math.hypot(p.x - (sleigh.x + 20), p.y - sleigh.y) < 64) { p.got = true; runStars++; save.stars++; score += 10; sfx.star(); pop(p.x, p.y - 30, starHint ? "+10" : "⭐ 별 = 꾸미기 돈!", "#fff6a8", starHint ? 22 : 24, 1.2); starHint = true; burst(p.x, p.y, 14, ["#fff6a8", "#ffd84a", "#ffffff"], 200, 0.6, 4, true); } }
  pickups = pickups.filter(p => p.x > -40 && !p.got);
  for (const it of items) {
    it.x -= v * 0.85 * dt; it.t += dt;
    if (!it.got && Math.hypot(it.x - (sleigh.x + 20), it.y - sleigh.y) < 70) {
      it.got = true; sfx.item(); flash = 0.3; ring(it.x, it.y, "#ffffff", 90); burst(it.x, it.y, 30, ["#ffd84a", "#ff9ec4", "#ffffff"], 320, 0.9, 6, true);
      if (it.kind === "cookie") { triple = 7; sack += 2; banner("🍪 쿠키 파워!", "7초 동안 선물이 세 개씩!"); }
      else { magnet = 7; banner("🔔 황금 방울!", "7초 동안 선물이 굴뚝으로 쏙!"); }
      hud();
    }
  }
  items = items.filter(i => i.x > -60 && !i.got);
  // 심술 구름(3번째 밤부터): 닿으면 썰매가 빙글, 선물 2개 떨어짐
  if (!plaza && !boss && cfg.clouds && Math.random() < dt * cfg.clouds) clouds.push({ x: W + 80, y: rnd(120, Math.max(130, GROUND - 400)), t: 0, vy: rnd(-25, 25) });
  for (const c of clouds) {
    c.x -= (v + 70) * dt; c.t += dt; const cMax = Math.max(130, GROUND - 390); c.y = clamp(c.y + c.vy * dt, 100, cMax); if (c.y <= 100 || c.y >= cMax) c.vy *= -1;
    if (!c.hit && sleigh.stun <= 0 && Math.abs(c.x - (sleigh.x + 30)) < 90 && Math.abs(c.y - sleigh.y) < 52) {
      c.hit = true; sleigh.stun = 1; shake = 0.35; combo = 0; const lost = Math.min(2, sack); sack -= lost; sfx.hit(); hud(); bump("hSack");
      ouch(lost ? "으악! 선물 -" + lost : "으악!"); burst(sleigh.x, sleigh.y, 22, ["#dfefff", "#ffffff", "#9fb8ff"], 260, 0.8, 6);
    }
  }
  clouds = clouds.filter(c => c.x > -140);
  // 선물
  for (const g of gifts) {
    g.t += dt; const py = g.y;
    if (g.tg && !g.bounce) {   // 12-23 던질 때 정한 굴뚝 하나만 따라간다(황금 방울·초록 겨냥). 굴뚝 높이까지 남은 시간에 맞춰 가로 빠르기를 매번 고친다
      const hs = g.tg, dy = hs.cTop - g.y;
      if (dy > 0 || g.vy < 0) { const t = (-g.vy + Math.sqrt(Math.max(0, g.vy * g.vy + 2 * GRAV * dy))) / GRAV; g.vx = clamp((hs.x + hs.cxo + g.off - v * Math.max(0, t - dt) - g.x) / Math.max(t, dt), -1400, 1400); }
      else g.tg = null;
    }
    g.vy += GRAV * dt; g.vx += cfg.wind * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.rot += g.vr * dt;
    if (g.bounce) { g.x -= v * dt; if (g.t > 0.7 || g.y > GROUND) g.dead = true; continue; }
    if (Math.random() < dt * (g.mag ? 80 : 25)) trails.push({ x: g.x + (g.mag ? rnd(-6, 6) : 0), y: g.y + (g.mag ? rnd(-6, 6) : 0), t: g.mag ? 0.55 : 0.35, c: g.mag ? "#ffd84a" : g.col, r: g.mag ? 8 : 5 });
    let done = false;
    for (const hs of houses) {
      if (g.tg && hs !== g.tg) continue;   // 목표가 있으면 다른 집 지붕·굴뚝에 걸리지 않는다
      const cx = hs.x + hs.cxo;
      const soft = g.side || g.th.ok || !!(hs.q && hs.q.solved);   // 쿠키 옆 선물·이미 들어간 묶음·이미 맞힌 문제의 집: 지붕·틀린 굴뚝에 닿아도 혼내지 않고(콤보 유지) 흰 가루로 사라진다
      if (py < hs.cTop && g.y >= hs.cTop && Math.abs(g.x - cx) < hs.cw / 2 + margin()) {
        g.dead = true; done = true;
        if (soft && !isGood(hs)) { burst(g.x, g.y, 6, ["#ffffff", "#eef3ff"], 110, 0.45, 4); break; }
        if (hs.wait && !hs.done && hs.q && hs.num !== hs.q.answer) {   // 틀린 숫자 집
          hs.wrong = true; hs.wait = false; hs.q.firstTry = false; hs.q.tried = true; combo = 0; qStreak = 0; shake = 0.15;
          smoke(cx, hs.cTop - 6, ["#9aa4c8", "#c7cde6"]); pop(cx, hs.cTop - 50, "다시 생각해 봐요!", "#ffd0d0", 24, 1); sfx.miss();
        } else if (hs.wait && !hs.done) { g.th.ok = true; scoreHouse(hs, Math.abs(g.x - cx) < hs.cw * 0.22); }
        else { smoke(cx, hs.cTop - 6, ["#cccccc", "#eeeeee"]); pop(cx, hs.cTop - 40, hs.done ? "벌써 받았어요" : "불 꺼진 집이에요", "#c9ccff", 19, 0.9); sfx.miss(); }
        break;
      }
      if (!g.tg && g.y >= roofY(hs, g.x)) {
        if (soft) { g.dead = true; done = true; burst(g.x, g.y, 6, ["#ffffff", "#eef3ff"], 110, 0.45, 4); break; }
        g.bounce = true; g.vy = -Math.abs(g.vy) * 0.35; g.vx = 40; g.t = 0; combo = 0; done = true;
        sfx.miss(); pop(g.x, g.y - 30, "아깝다!", "#ffd0d0", 22, 0.8); burst(g.x, g.y, 8, ["#ffffff", "#dfe8ff"], 140, 0.5, 4);
        break;
      }
    }
    if (!done && boss && boss.phase === "fight" && Math.hypot(g.x - boss.x, g.y - boss.y) < 120) { g.dead = true; done = true; hitBoss(g); }
    if (!done && plaza && g.y >= plaza.zy && Math.abs(g.x - plaza.x) < plaza.zw / 2) {
      g.dead = true; treeGifts++; score += 30; plaza.pile.push({ dx: g.x - plaza.x, col: g.col, r: rnd(-0.4, 0.4) });
      sfx.score(Math.min(7, treeGifts), false); burst(g.x, g.y, 20, ["#ffd84a", "#7ef0ff", "#ff6b8a", "#ffffff"], 260, 0.8, 5, true);
      pop(g.x, g.y - 60, "+30", "#ffd84a", 40, 1); hud();
    }
    if (!g.dead && !g.bounce && g.y > GROUND) { g.dead = true; burst(g.x, GROUND, 8, ["#ffffff"], 120, 0.5, 4); }
  }
  gifts = gifts.filter(g => !g.dead);
  if (!plaza && !boss && sack <= 0 && gifts.length === 0) { endT += dt; if (endT > 1.5) finish(); }
  if (combo !== prevCombo) {   // 12-23 콤보 배지: 오르면 통, 3연속에 소리, 끊기면 회색으로 떨어지고 피버도 꺼진다
    if (combo > prevCombo) { if (combo >= 2) badge.pop = 0.15; if (combo === 3) p("combo", 0.45, { at: 0.1 }); }
    else { if (prevCombo >= 2) { badge.drop = 0.3; badge.n = prevCombo; } fever = 0; }
    prevCombo = combo;
  }
  tut = Math.max(0, tut - dt); if (reveal) { reveal.t -= rdt; if (reveal.t <= 0) reveal = null; }
  for (const g of spill) { g.t -= dt; g.vy += 900 * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.rot += g.vr * dt; if (g.y > GROUND - 10) { g.y = GROUND - 10; g.vy *= -0.4; g.vx *= 0.7; } }
  spill = spill.filter(g => g.t > 0);
}
function scoreHouse(hs, perfect) {
  const cx = hs.x + hs.cxo, q = hs.q;
  hs.done = true; hs.glow = 1.2; hs.wave = 2.2; delivered++; combo++; setsDone++;
  if (q) {
    q.solved = true; reveal = { ...solvedText(q), ok: true, t: 1.2 }; houses.forEach(h => { if (h.q === q && h !== hs) h.wait = false; });
    if (qz && q.raw && q.raw.raw) { try { qz.record(q.raw, q.firstTry); } catch (_) {} }
    if (cfg.endless) { sack += 2; hud(); }
  }
  // 12-23 피버: 3연속이면 "다음 정답 집 2채 점수 2배"(시간이 아니라 횟수 → 실제로 받는다). 콤보가 끊기면 꺼진다
  const x2 = fever > 0; if (x2) fever--;
  const pts = (100 + (perfect ? 50 : 0)) * Math.min(5, 1 + Math.floor(combo / 2) * 0.5) * (x2 ? 2 : 1); score += pts;
  const left = waitsLeft + qList.filter(k => !k.solved && !k.missed).length;   // 이 밤에 남은 문제 수: 없으면 "다음 집" 안내를 하지 않고, 한 채면 한 채라고 말한다
  const newGold = !!q && q.firstTry && ++qStreak === 3 && !gold, newFever = combo >= 3 && fever <= 0 && !x2 && left > 0; if (newGold) gold = true;
  if (newFever) { fever = Math.min(2, left); banner(newGold ? "🔥 3연속! 피버 + 황금 선물" : "🔥 피버 타임!", newGold ? "다음 정답 집 " + fever + "채 점수 2배 · 굴뚝도 넓어져요!" : "다음 정답 집 " + fever + "채 점수 2배!"); p("golden", 0.6, { at: 0.3 }); }
  else if (newGold && left > 0) { banner("🌟 정답 3번 연속!", "황금 선물: 굴뚝이 넓어져요!"); sfx.gold(); }
  sfx.score(combo, perfect); flash = perfect ? 0.4 : 0.25; shake = perfect ? 0.2 : 0.12; if (perfect) slow = 0.25;
  if (q && q.last) { slow = 0.4; p("cheer", 0.5); }   // 마지막 정답: 조금 더 느린 화면 + 환호
  dash = { wait: true, t: 0, dur: Math.min(1.1, 0.6 + combo * 0.1), n: combo, perfect }; aimHide = 0.35;
  ring(cx, hs.cTop, perfect ? "#ffd84a" : "#ffffff", perfect ? 120 : 80);
  burst(cx, hs.cTop, perfect ? 56 : 34, ["#ffd84a", "#ff6b8a", "#7ef0ff", "#a6ff7a", "#ffffff"], perfect ? 420 : 340, 1.1, 6, true);
  smoke(cx, hs.cTop - 6, ["#ffb3c7", "#b3e6ff", "#fff1a8", "#d5b3ff"]);
  pop(cx, hs.cTop - 60, perfect ? "PERFECT!" : combo >= 3 ? "쏙! 연속 " + combo + "!" : "쏙!", perfect ? "#ffd84a" : "#ffffff", perfect ? 42 : 34, 1.1);
  pop(cx + 70, hs.cTop - 20, "+" + Math.round(pts) + (x2 ? " (2배!)" : ""), x2 ? "#ffd84a" : "#a6ff7a", x2 ? 30 : 26, 1.1);
  shownScore += (score - shownScore) * 0.6; hud(); bump("hGift"); bump("hScore");
}
function startBoss() {
  const hp = Math.round((5 + night * 1.5 + (cfg.boss === 2 ? 4 : 0)) * (K.id === "taeo" ? 0.7 : K.id === "yunchan" ? 1.3 : 1));
  fever = 0; boss = { phase: "enter", x: W + 220, y: GROUND - 250, t: 0, hp, max: hp, hit: 0, ouch: 0, gh: hp, gt: 0, shot: 2.5, refill: 0 };
  banner("⚡ 눈보라 도깨비!", "선물을 던져 맞혀요!"); sfx.boss(); shake = 0.3; hud();
}
function updateBoss(dt) {
  const b = boss; b.t += dt; b.hit = Math.max(0, b.hit - dt); b.ouch = Math.max(0, b.ouch - dt); b.gt = Math.max(0, b.gt - dt);
  const homeX = Math.max(sleigh.x + 300, W * 0.66), baseY = clamp(GROUND - 260, 300, GROUND - 200);
  if (b.phase === "enter") { b.x += (homeX - b.x) * Math.min(1, dt * 2.5); b.y = baseY + Math.sin(b.t * 2) * 40; if (Math.abs(b.x - homeX) < 8) { b.phase = "fight"; b.ft = 0; sack += 5; hud(); bump("hSack"); pop(sleigh.x + 40, sleigh.y + 128, "선물 +5!", "#a6ff7a", 28, 1); } }
  else if (b.phase === "fight") {
    b.ft += dt; b.x = homeX + Math.sin(b.t * 0.9) * 50; b.y = baseY + Math.sin(b.t * 1.7) * 70;
    b.shot -= dt;
    b.warn = b.shot < 0.6;
    if (b.shot <= 0) {   // 눈덩이 던지기(썰매 쪽으로 포물선)
      b.shot = rnd(1.8, 2.6) / (K.id === "taeo" ? 0.7 : 1);
      const tx = sleigh.x + 30, ty = sleigh.y, T = 1.5, sx = b.x - 60, sy = b.y - 40;
      snowballs.push({ x: sx, y: sy, vx: (tx - sx) / T, vy: (ty - sy) / T - 0.5 * 600 * T, t: 0 });
      p("throwit", 0.35, { rate: 0.8 });
    }
    if (sack <= 0 && gifts.length === 0) { b.refill -= dt; if (b.refill <= 0) { sack += 3; b.refill = 4; hud(); pop(sleigh.x + 40, sleigh.y + 128, "선물 보충 +3", "#a6ff7a", 24, 1); } }
    if (b.ft > 24) { b.phase = "flee"; banner("💨 도깨비가 도망갔어요!", "다음엔 꼭 잡아요!"); }
  } else if (b.phase === "flee") { b.x += 420 * dt; b.y -= 180 * dt; if (b.x > W + 260) { boss = null; bossDone = true; hud(); } }
  else if (b.phase === "down") { b.dt += dt; b.y += (120 + b.dt * 500) * dt; if (b.dt > 1.4) { boss = null; bossDone = true; hud(); } }
  for (const sb of snowballs) {
    sb.t += dt; sb.vy += 600 * dt; sb.x += sb.vx * dt; sb.y += sb.vy * dt;
    if (!sb.dead && sleigh.stun <= 0 && Math.hypot(sb.x - (sleigh.x + 30), sb.y - sleigh.y) < 58) {
      sb.dead = true; sleigh.stun = 0.8; shake = 0.3; combo = 0; const lost = Math.min(1, sack); sack -= lost; sfx.hit(); hud(); bump("hSack");
      ouch(lost ? "철퍼덕! 선물 -1" : "철퍼덕!"); burst(sb.x, sb.y, 18, ["#ffffff", "#dfefff"], 220, 0.6, 6);
    }
  }
  snowballs = snowballs.filter(sb => !sb.dead && sb.y < H + 40 && sb.t < 4);
}
function hitBoss(g) {
  const b = boss; if (!b.gt) b.gh = b.hp; b.gt = 0.3; b.hp--; b.hit = 0.18; b.ouch = 0.55; score += 50; shake = 0.15; bump("hGift");
  sfx.score(Math.min(7, b.max - b.hp), false); ring(b.x, b.y, "#ffffff", 100); burst(g.x, g.y, 24, ["#ffd84a", "#7ef0ff", "#ffffff", "#ff6b8a"], 300, 0.8, 6, true);
  if (b.hp > 0) pop(b.x, b.y - 190, "맞았다! +50", "#ffd84a", 30, 0.8);
  hud();
  if (b.hp <= 0) {
    b.phase = "down"; b.dt = 0; bossWin = true; snowballs = []; score += 500; sack += 3; slow = 0.5; flash = 0.6; shake = 0.5;
    banner("🎉 도깨비를 물리쳤어요!", "훔친 선물을 되찾았어요! +500"); sfx.gold(); p("cheer", 0.5, { at: 0.2 }); hud();
    const bx = b.x, by = b.y;
    for (let i = 0; i < 18; i++) spill.push({ x: bx, y: by, vx: rnd(-320, 320), vy: rnd(-620, -260), rot: rnd(0, 6), vr: rnd(-8, 8), col: COLS[i % COLS.length], t: 2.2 });
    for (let i = 0; i < 4; i++) setTimeout(() => { burst(bx + rnd(-60, 60), by + rnd(-60, 40), 40, ["#ffd84a", "#ff4d6d", "#3ec1ff", "#7ee36a", "#c47dff", "#ffffff"], 460, 1.3, 8, true); ring(bx, by, "#ffd84a", 160); }, i * 180);
  }
}
// 12-25 패널이 떠 있을 때 썰매는 패널 밖 빈 곳(왼쪽 → 안 되면 위)에 온전히 보이게 선다. 자리가 없으면(휴대폰) 숨는다
let parkEl = null;
function parkSleigh(dt) {
  const el = ["title", "how", "shop", "treeView", "result"].map($).find(e => !e.hidden); if (!el || !el.getBoundingClientRect || leaving) return !!el && leaving;
  const r = el.getBoundingClientRect(), g = r.left / S, y0 = 62 / S; let s = Math.min(1, (g - 14) / 316), x = g / 2 - 55 * s, y = Math.max(y0 + 172 * s, H * 0.4);
  if (s < 0.45) { s = Math.min(1, (r.top / S - y0) / 256); x = W / 2 - 55 * s; y = r.top / S - 94 * s; if (s < 0.45) s = 0; }
  if (!parkEl || !s || !sleigh.s) { sleigh.x = x; sleigh.y = y; sleigh.s = s; } parkEl = el;
  const k = Math.min(1, dt * 7); sleigh.x += (x - sleigh.x) * k; sleigh.s += (s - sleigh.s) * k; sleigh.ty = y + Math.sin(clock * 0.8) * 14 * s; return true;
}
// 출발: 서 있던 자리에서 달리는 자리로 미끄러져 간다(그림만. 판정 자리는 처음부터 제자리)
function unpark(x, y) { if (parkEl && sleigh.s > 0.05) { sleigh.ox = x - sleigh.x; sleigh.oy = y - sleigh.y; } else sleigh.s = 1; parkEl = null; sleigh.cheer = 0; }
function titleDemo(dt) {
  if (!houses.length || houses[houses.length - 1].x < W) { const last = houses[houses.length - 1]; houses.push(newHouse(last ? last.x + last.w + rnd(80, 180) : W * 0.55, Math.random() < 0.6)); }
  for (const hs of houses) { hs.x -= 110 * dt; hs.glow = Math.max(0, hs.glow - dt); }
  houses = houses.filter(hs => hs.x + hs.w > -60);
  if (!parkSleigh(dt)) { sleigh.x = Math.max(190, W * 0.24); sleigh.ty = clamp(210, 120, GROUND - 300) + Math.sin(clock * 0.8) * 26; }
  for (const hs of houses) if (hs.wait && !hs.done && Math.abs(hs.x + hs.cxo - sleigh.x - 60) < 30) { hs.done = true; hs.glow = 1.2; burst(hs.x + hs.cxo, hs.cTop, 26, ["#ffd84a", "#ff6b8a", "#7ef0ff", "#ffffff"], 280, 0.9, 5, true); }
}
function chapLine() {   // 이 밤이 든 장의 선물까지 남은 밤
  if (cfg.endless) return "";
  const ci = CHAPTERS.findIndex(c => c.nights.includes(night)); if (ci < 0 || chapDone(kid, ci)) return "";
  const c = CHAPTERS[ci];
  return '<br><span class="rprog">' + pic("gift_red") + " " + c.rewardTxt + "까지: " + c.nights.map(n => pic("ic_check", bestOf(kid, n) > 0 ? "" : "off") + " " + NIGHTS[n].name).join("  ") + "</span>";
}
function finish() {
  if (mode !== "play") return;
  mode = "result"; music(); touch = null; fever = 0;
  pops = [];
  const id = K.id, endless = !!cfg.endless;
  const need2 = Math.ceil(cfg.waits * 0.7), need1 = Math.ceil(cfg.waits * 0.4);
  const st = endless ? 0 : delivered >= cfg.waits ? 3 : delivered >= need2 ? 2 : delivered >= need1 ? 1 : 0;
  const before = CHAPTERS.map((c, i) => chapDone(kid, i));
  let rec = false;
  if (endless) { rec = score > (save.endless[id] || 0); if (rec) save.endless[id] = Math.round(score); }
  else {
    save.best[id] = save.best[id] || []; save.best[id][night] = Math.max(save.best[id][night] || 0, st);
    save.score[id] = save.score[id] || []; rec = score > (save.score[id][night] || 0); if (rec) save.score[id][night] = Math.round(score);
  }
  const earn = runStars + delivered * 3 + st * 5 + (bossWin ? 10 : 0); save.coins[id] = (save.coins[id] || 0) + earn;
  let chapMsg = "";
  CHAPTERS.forEach((c, i) => { if (!before[i] && chapDone(kid, i)) {
    chapMsg = pic("gift_red") + " " + c.name.split(" · ")[0] + " 완성! " + c.rewardTxt + "을(를) 받았어요!";
    if (c.reward !== "endless") { save.own[id] = save.own[id] || []; if (!save.own[id].includes(c.reward)) save.own[id].push(c.reward); }
  } });
  store(); sfx.end(st, endless ? rec : null);
  if (st === 3) { const wide = W >= 1000; [0.1, 0.9, 0.18, 0.82].forEach((k, i) => later(0.5 + i * 0.35, () => { if (mode === "result") firework(W * (wide ? k : 0.5 + (k - 0.5) * 0.7), rnd(120, wide ? 300 : 250), 0.28); })); }   // 별 3개: 패널 뒤 하늘에 폭죽 4발 더
  $("againBtn").classList.toggle("pulse", !endless && st === 0); sleigh.cheer = endless || st > 0 ? 1e9 : 0;
  $("hud").hidden = true; $("throwBtn").hidden = true; $("result").classList.toggle("duel", false); $("result").hidden = false;
  $("rTitle").innerHTML = endless ? "끝없는 밤 끝!" : st === 3 ? "완벽한 배달! " + pic("tree") : st ? "배달 끝! " + pic("gift_red") : "조금만 더! " + pic("ic_flake");
  $("rStars").innerHTML = [0, 1, 2].map(i => '<i class="' + (i < st ? "on" : "") + '" style="transition-delay:' + (0.15 + i * 0.25) + 's">⭐</i>').join("");
  $("rLine").innerHTML = '<span class="rscore">' + Math.round(score).toLocaleString() + "점</span>" + (rec ? '<br><b class="rrec">' + pic("ic_cup") + " 최고 기록!</b>" : "") +
    '<br><span class="rhouse">' + pic("ic_home") + " " + delivered + (endless ? "" : " / " + cfg.waits) + "</span> <span class=\"rcoin\">" + pic("ic_coin") + " +" + earn + "</span>" +
    (!endless && st < 3 ? '<br><small class="rnext">' + (st < 1 ? "⭐ 1개까지 정답 집 " + (need1 - delivered) + "채 더!" : st < 2 ? "⭐⭐ 까지 정답 집 " + (need2 - delivered) + "채 더!" : "⭐⭐⭐ 까지 정답 집 " + (cfg.waits - delivered) + "채 더!") + "</small>" : "") +
    (chapMsg ? '<br><b class="rchap">' + chapMsg + "</b>" : chapLine());
  if (endless) $("rStars").innerHTML = "";
  const last = endless || night >= NIGHTS.length - 1;
  $("nextBtn").hidden = last || st === 0; $("nextBtn").textContent = "다음 밤 ▶ " + (NIGHTS[night + 1] ? NIGHTS[night + 1].name : "");
  $("againBtn").classList.toggle("alt", !$("nextBtn").hidden); $("againBtn").textContent = $("nextBtn").hidden ? "다시 하기 ↻" : "다시 하기";
  gold = false;
}

// ---------- 그리기 ----------
function draw() {
  ctx.setTransform(DPR * S, 0, 0, DPR * S, 0, 0);
  ctx.save();
  if (shake > 0) ctx.translate(rnd(-1, 1) * shake * 30, rnd(-1, 1) * shake * 30);
  drawBg();
  const helper = mode === "play";   // 12-10 점선 안내는 모든 밤·모든 아이에게(예전: 앞쪽 밤만)
  const pr = helper ? predict() : null;
  // 12-23 겨냥 표시는 한 가지 말만: 점선·굴뚝 고리가 초록 = 정답 집에 들어감, 흰색 = 겨냥은 했지만 초록 아님, 금색 = 황금 방울이 데려갈 굴뚝
  const showAim = !!pr && gifts.length < 3 && sack > 0 && sleigh.stun <= 0 && aimHide <= 0;
  // 12-25 대표님: 정답을 알려 주는 초록(점선·굴뚝 고리·"지금 톡!")은 5살 칸에만. 다른 칸은 맞든 틀리든 겨냥한 곳을 흰색으로만 보여 준다(판정·휘어짐 도움은 그대로)
  const good = K.id === "taeo" && !!pr && (pr.hit === "tree" || isGood(pr.hit));
  const mt = showAim ? magnetAim(pr) : null;
  let tapNow = false;
  if (mode === "duel") drawDuel();
  if (plaza) drawPlaza();
  if (boss) drawBoss();
  for (const hs of houses) drawHouse(hs, mt === hs || gifts.some(g => g.mag && g.tg === hs) ? "gold" : showAim && pr.hit === hs ? (good ? "good" : "aim") : "");
  ctx.globalAlpha = gone;
  for (const p of pickups) drawStar(p.x, p.y + Math.sin(p.t * 3) * 6, 18, "#ffe45c", p.t);
  for (const it of items) drawItem(it);
  for (const c of clouds) drawCloud(c);
  ctx.globalAlpha = 1;
  if (showAim) {
    const pts = pr.pts;
    ctx.fillStyle = mt ? "rgba(255,216,74,.98)" : good ? "rgba(140,255,160,.98)" : "rgba(255,255,255,.75)"; ctx.strokeStyle = "rgba(20,16,60,.6)"; ctx.lineWidth = 2;
    // 12-25 점 = 눈덩이. 썰매 쪽은 작게, 끝은 크게, 점 사이를 흘러간다(점 자리 계산은 그대로)
    const ball = ok(IMG.ic_ball) && (mt ? tinted("ic_ball", "#ffbf3a", "multiply") : good ? tinted("ic_ball", "#6dff8a", "multiply") : IMG.ic_ball), fl = noMotion ? 0 : clock * 2 % 1;
    pts.forEach(([x, y], i) => { if (!ball) { ctx.beginPath(); ctx.arc(x, y, good || mt ? 7 : 6, 0, 7); ctx.fill(); ctx.stroke(); return; } const q = pts[i + 1]; if (!q) return; const u = (i + fl) / Math.max(1, pts.length - 1), z = 14 + 8 * u; ctx.globalAlpha = i ? 1 : fl; ctx.drawImage(ball, x + (q[0] - x) * fl - z / 2, y + (q[1] - y) * fl - z / 2, z, z); });
    ctx.globalAlpha = 1;
    tapNow = good && !boss;   // 12-10 언제 던질지 바로 보이게(글자는 썰매를 그린 뒤에 그린다)
    // 눈밭 착지 고리는 집에 닿지 않을 때만(집에 닿으면 굴뚝 고리 하나만 남긴다)
    const lp = pts[pts.length - 1]; if (lp && !mt && (!pr.hit || pr.hit === "tree")) { if (!drawRing(lp[0], lp[1] + 18, 36, good ? "good" : "")) { ctx.strokeStyle = good ? "rgba(140,255,160,.95)" : "rgba(255,255,255,.7)"; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(lp[0], lp[1] + 18, 26, 9, 0, 0, 7); ctx.stroke(); } }
  }
  if (cfg.wind && mode === "play") {   // 바람 줄(바람 방향으로 흐름)
    ctx.strokeStyle = "rgba(220,240,255,.35)"; ctx.lineWidth = 3; ctx.lineCap = "round";
    for (let i = 0; i < 9; i++) { const sp = cfg.wind > 0 ? 1 : -1, len = 70, x0 = ((i * 173 + clock * 420 * sp) % (W + 200) + W + 200) % (W + 200) - 100, y0 = 130 + (i * 97) % Math.max(200, GROUND - 330);
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(x0 + sp * len * 0.5, y0 - 8, x0 + sp * len, y0); ctx.stroke(); }
    ctx.lineCap = "butt";
  }
  for (const t of trails) {
    ctx.globalAlpha = Math.max(0, t.t / 0.7);
    if (t.shape === "heart") { ctx.fillStyle = t.c; ctx.beginPath(); ctx.arc(t.x - 3, t.y - 2, 4, 0, 7); ctx.arc(t.x + 3, t.y - 2, 4, 0, 7); ctx.moveTo(t.x - 7, t.y); ctx.lineTo(t.x, t.y + 8); ctx.lineTo(t.x + 7, t.y); ctx.fill(); }
    else if (t.shape === "snow") { ctx.strokeStyle = t.c; ctx.lineWidth = 2; ctx.beginPath(); for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; ctx.moveTo(t.x - Math.cos(a) * 6, t.y - Math.sin(a) * 6); ctx.lineTo(t.x + Math.cos(a) * 6, t.y + Math.sin(a) * 6); } ctx.stroke(); }
    else if (t.shape === "ice") { const r = 11; ctx.fillStyle = t.c; ctx.strokeStyle = "rgba(20,70,150,.55)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(t.x, t.y - r); ctx.lineTo(t.x + r * 0.55, t.y); ctx.lineTo(t.x, t.y + r); ctx.lineTo(t.x - r * 0.55, t.y); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    else drawStar(t.x, t.y, t.r || 5, t.c, 0);
  }
  ctx.globalAlpha = 1;
  for (const g of spill) { ctx.globalAlpha = Math.min(1, g.t) * gone; drawGift(g.x, g.y, g.rot, g.col, 2.1); ctx.globalAlpha = 1; }
  for (const sb of snowballs) { ctx.fillStyle = "rgba(160,220,255,.35)"; ctx.beginPath(); ctx.arc(sb.x, sb.y, 34, 0, 7); ctx.fill(); ctx.fillStyle = "#ffffff"; ctx.strokeStyle = "#3f78d0"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(sb.x, sb.y, 22, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = "rgba(160,190,240,.7)"; ctx.beginPath(); ctx.arc(sb.x + 4, sb.y + 5, 6, 0, 7); ctx.fill(); }
  if (mode === "play" && dashOn() && !busy) {   // 12-23 정답 대시: 흰 속도선이 왼쪽으로 스친다(썰매 뒤, 한쪽 끝이 풀리는 가는 줄 9개)
    ctx.lineCap = "round"; const a = 0.8 * (1 - dash.t / dash.dur);
    for (let i = 0; i < 9; i++) { const len = 110 + (i * 53) % 130, x = W + 240 - ((clock * (1500 + (i % 5) * 220) + i * 311) % (W + 480)), y = 96 + (i * 131 + 17) % Math.max(200, GROUND - 190), gl = ctx.createLinearGradient(x, 0, x + len, 0); gl.addColorStop(0, "rgba(255,255,255,0)"); gl.addColorStop(1, "rgba(255,255,255," + a + ")"); ctx.strokeStyle = gl; ctx.lineWidth = 2 + (i % 3) * 0.5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y); ctx.stroke(); }
    ctx.lineCap = "butt";
  }
  drawSleigh();
  if (mode === "play" && (combo >= 2 || badge.drop > 0)) {   // 12-23 콤보 배지(썰매 왼쪽 위): 2연속부터, 오를 때 통, 끊기면 회색으로 떨어짐
    const off = combo < 2, n = off ? badge.n : combo, size = Math.min(40, 26 + (n - 2) * 3), sc = 1 + (badge.pop / 0.15) * 0.4;
    ctx.save(); ctx.globalAlpha = off ? badge.drop / 0.3 : 1; ctx.translate(Math.max(66, sleigh.x - 128), Math.max(sleigh.y - 104, 66 / S + 30) + (off ? (1 - badge.drop / 0.3) * 46 : 0)); ctx.scale(sc, sc);
    txt(off ? "×" + n : "🔥×" + n, 0, 0, size, off ? "#a4a9c0" : "#ffb13b");
    if (!off && fever > 0) txt("2배 🏠×" + fever, 0, size * 0.5 + 15, 17, "#fff3a0");
    ctx.restore();
  }
  ctx.globalAlpha = gone; for (const g of gifts) drawGift(g.x, g.y, g.rot, g.col, 2.4); ctx.globalAlpha = 1;   // 12-10 선물 크게 · 썰매 앞에 그려서 던지는 순간부터 보이게
  for (const p of parts) {
    const a = Math.max(0, p.t / p.life);
    if (p.ring) { ctx.globalAlpha = a; const r = p.r * (1.2 - a), w = r * 0.18, g = ctx.createRadialGradient(p.x, p.y, r - w, p.x, p.y, r + w); g.addColorStop(0, p.c + "00"); g.addColorStop(0.5, p.c); g.addColorStop(1, p.c + "00"); ctx.strokeStyle = g; ctx.lineWidth = w * 2; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.stroke(); continue; }   // 퍼지는 고리: 양쪽 가장자리가 풀리는 띠
    ctx.globalAlpha = a * (p.puff ? 0.6 : 1);
    if (p.star) drawStar(p.x, p.y, p.r * 1.6, p.c, 0); else { ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#fff";
  for (const f of flakes) { ctx.globalAlpha = 0.5 + f.z * 0.4; ctx.beginPath(); ctx.arc(f.x * W, f.y * H, f.r * (0.6 + f.z * 0.6), 0, 7); ctx.fill(); }
  ctx.globalAlpha = 1;
  for (const p of pops) {
    const a = Math.min(1, p.t / p.life * 2.5), sc = 1 + Math.max(0, (p.t - p.life + 0.15) / 0.15) * 0.3;
    ctx.save(); ctx.globalAlpha = a; ctx.translate(p.x, p.y); ctx.scale(sc, sc);
    txt(p.text, 0, 0, p.size, p.color); ctx.restore();
  }
  if (bannerObj && (mode === "play" || mode === "duel")) {
    const b = bannerObj, a = Math.min(1, b.t * 2, (2.6 - b.t) * 4), wide = W >= 1000;
    // 안내 띠: 넓은 화면은 오른쪽 위(썰매·집 글자와 안 겹침), 좁은 화면은 썰매 반대쪽
    // 대장전(넓은 화면)은 위 가운데: 대장 머리·"맞았다!"와 안 겹치게. 띠를 글 너비로 줄여 대장 체력 막대 왼쪽에 둔다
    const top = wide && b.top, bar = top && b.bar, room = W - Math.min(380, W * 0.4) - 56 - sleigh.x - 96, fit = (t, z, lo) => { while (bar && z > lo && runs([t], 0, 0, z, "", false, true) > room - 32) z--; return z; };   // 대장 막대가 떠 있으면 모자와 막대 사이 너비에 글을 맞춘다
    const fa = fit(b.a, bar ? 28 : top ? 32 : 36, 20), fb = fit(b.b, 21, 15), tw2 = top ? Math.max(runs([b.a], 0, 0, fa, "", false, true), runs([b.b], 0, 0, fb, "", false, true)) + (bar ? 32 : 44) : 540;
    const bx = top ? (bar ? sleigh.x + 96 + room / 2 : Math.min(W - 20 - tw2 / 2, Math.max(W / 2, sleigh.x + 200 + tw2 / 2))) : wide ? W - 310 : W / 2, y = top ? Math.max(114, 66 / S + 40) + (reveal ? 104 : 0) : wide ? 240 : (sleigh.y < GROUND * 0.42 ? clamp(GROUND - 330, sleigh.y + 210, GROUND - 240) : Math.max(124, 66 / S + 40) + (K.id === "taeo" || K.id === "yungeon" ? 152 : 94)), bw2 = wide ? tw2 : Math.min(600, W - 40);
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = "rgba(20,14,60,.8)"; rr(bx - bw2 / 2, y - 52, bw2, 100, 24); ctx.fill();
    ctx.strokeStyle = "rgba(255,216,74,.9)"; ctx.lineWidth = 3; ctx.stroke();
    txt(b.a, bx, y - 14, fa, "#ffd84a"); txt(b.b, bx, y + 26, fb, "#ffffff"); ctx.restore();
  }
  const cq = mode === "play" ? (reveal ? revealCard() : curQ()) : mode === "duel" ? duelCard() : null;
  if (cq) {   // 지금 문제: 넓은 화면은 위 가운데, 숫자 집에 정답을 던져요
    const list = cq.list || [cq.text]; let size = 34; const tw = () => runs(list, 0, 0, size, "", false, true); const wide = mode === "play" && W >= 1000, right = (innerWidth - 78) / S; while (tw() > Math.min(620, wide ? right - sleigh.x - 220 : W - 120) && size > 18) size -= 2;   // 넓은 화면 배달은 아이 얼굴·모자 오른쪽에서 시작하게
    const w = Math.min(Math.max(tw() + 120, 260), W - 40), cx2 = mode === "duel" && W >= 1000 ? clamp(W * 0.62, w / 2 + 20, W - w / 2 - 20) : wide ? Math.max(W / 2, Math.min(sleigh.x + 190 + w / 2, right - w / 2)) : W / 2, cy2 = mode === "duel" && W >= 1000 ? 108 : Math.max(124, 66 / S + 40);   // 결투 넓은 화면은 위쪽 단추를 비켜 있으니 올려서 사과 세기 줄이 맨 위 방패를 안 가리게
    ctx.fillStyle = cq.rv ? (cq.rv.ok ? "rgba(225,255,225,.97)" : "rgba(255,240,215,.97)") : "rgba(255,255,255,.96)"; rr(cx2 - w / 2, cy2 - 34, w, 68, 22); ctx.fill(); ctx.strokeStyle = cq.rv ? (cq.rv.ok ? "#3fbf5f" : "#ff9a3c") : "#ffd84a"; ctx.lineWidth = 5; ctx.stroke();
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; if (ok(IMG.gift_red)) ctx.drawImage(IMG.gift_red, cx2 - w / 2 + 12, cy2 - 24, 48, 48);
    runs(list, cx2 + 18, cy2 + 2, size, "#2a1a6a");
    if (!cq.rv && (K.id === "taeo" || K.id === "yungeon")) drawCounting(cq.text, cx2, cy2 + 58);
  }
  if (tapNow) {
    const qb = Math.max(124, 66 / S + 40) + (cq && !cq.rv && (K.id === "taeo" || K.id === "yungeon") ? 100 : 38), hop = noMotion ? 0 : Math.abs(Math.sin(clock * 7)) * 9, pu = 1 + Math.sin(clock * 10) * 0.08;
    let ty = Math.max(sleigh.y - 20, qb + 28); if (bannerObj && W >= 1000 && Math.abs(ty - 240) < 78) ty = 322;   // 오른쪽 위 안내 띠가 떠 있는 동안은 띠 아래로
    ctx.save(); ctx.translate(Math.min(W - 100, sleigh.x + 305), ty - hop); ctx.scale(pu, pu); txt("지금 톡!", -20, 0, 34, "#a8ffb8"); if (ok(IMG.gift_red)) ctx.drawImage(IMG.gift_red, 52, -23, 44, 44); ctx.restore();
  }
  if (mode === "play" && tut > 0) {   // 첫 판: 손가락이 위아래로 움직이다 톡
    const k = (5 - tut) % 2.5, fx = sleigh.x + 60, fy = sleigh.y + 110 + (k < 1.6 ? Math.sin(k / 1.6 * Math.PI * 2) * 60 : 0);
    ctx.save(); ctx.globalAlpha = Math.min(1, tut);
    if (k >= 1.6) { const r = (k - 1.6) * 90; ctx.strokeStyle = "rgba(255,255,255," + (1 - (k - 1.6) / 0.9) + ")"; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(fx, fy - 20, r, 0, 7); ctx.stroke(); }
    drawHand(fx, fy + (k >= 1.6 && k < 1.8 ? 8 : 0), 78);
    txt(k < 1.6 ? "위아래로 움직여요" : "톡! 선물 던지기", fx, fy + 62, 26, "#ffffff"); ctx.restore();
  }
  if (mode === "play" && (triple > 0 || magnet > 0)) {   // 아이템 남은 시간
    const k = triple > 0 ? triple / 7 : magnet / 7, c = triple > 0 ? "#ff9ec4" : "#ffd84a";
    ctx.fillStyle = "rgba(20,14,60,.7)"; rr(sleigh.x - 60, sleigh.y - 128, 120, 12, 6); ctx.fill(); ctx.fillStyle = c; rr(sleigh.x - 60, sleigh.y - 128, 120 * k, 12, 6); ctx.fill();
  }
  ctx.restore();
  if (flash > 0) { ctx.fillStyle = "rgba(255,230,140," + flash * 0.35 + ")"; ctx.fillRect(0, 0, W, H); }
}
function drawCounting(text, cx, y) {   // "3 + 2" 같은 작은 수는 사과로 세어 볼 수 있게
  const m = /(\d+)\s*([+\-−])\s*(\d+)/.exec(text); if (!m) return;
  const a = +m[1], b = +m[3], sub = m[2] !== "+"; if (a > 10 || b > 10 || a + b > 15) return;
  const n = sub ? a : a + b, step = 40, w = n * step + (sub ? 0 : 34) + 28; y += 6;
  ctx.fillStyle = "rgba(255,255,255,.94)"; rr(cx - w / 2, y - 28, w, 56, 18); ctx.fill(); ctx.strokeStyle = "#ffd84a"; ctx.lineWidth = 3; ctx.stroke();
  ctx.font = "34px 'Apple Color Emoji','Segoe UI Emoji',sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  let x = cx - w / 2 + 12 + step / 2;
  for (let i = 0; i < n; i++) {
    if (!sub && i === a) { ctx.fillStyle = "#2a1a6a"; ctx.font = "900 32px PlayNunito, PlayRound, 'Pretendard Variable', sans-serif"; ctx.fillText("+", x - 3, y + 1); ctx.font = "34px 'Apple Color Emoji','Segoe UI Emoji',sans-serif"; x += 34; }
    ctx.fillText("🍎", x, y + 1);
    if (sub && i >= a - b) { ctx.strokeStyle = "#e0245e"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x - 15, y - 15); ctx.lineTo(x + 15, y + 15); ctx.stroke(); }
    x += step;
  }
}
function drawHand(x, y, z) { if (ok(IMG.ic_hand)) ctx.drawImage(IMG.ic_hand, x - z / 2, y - z / 2, z, z); }
// 글과 그림을 한 줄로: list = [글자 또는 { t 글자, c 색 }]. 그림글자는 글자 높이만 한 그림으로(못 불러오면 그림글자 그대로). 가운데 맞춤, 돌려주는 값 = 너비
function runs(list, x, y, size, color, stroke, dry) {
  const F = "900 " + size + "px PlayNunito, PlayRound, 'Pretendard Variable', system-ui, sans-serif", h = size * 1.2; ctx.font = F;
  const it = []; let w = 0;
  for (const r of list) for (const t of String(r.t ?? r).split(EMO_RE)) { if (!t) continue; const im = IMG[EMO[t]], k = ok(im) && Math.min(1, 1.3 * im.naturalHeight / im.naturalWidth), o = k ? { im, h: h * k, w: h * k * im.naturalWidth / im.naturalHeight } : { t, w: ctx.measureText(t).width, c: r.c || color }; it.push(o); w += o.w; }
  if (dry) return w;
  let u = x - w / 2; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.lineJoin = "round"; ctx.lineWidth = Math.max(5, size * 0.22); ctx.strokeStyle = "rgba(20,16,60,.9)";
  for (const pass of stroke ? [0, 1] : [1]) { let v = u; for (const o of it) { if (o.im) { if (pass) ctx.drawImage(o.im, v, y - o.h / 2 - size * 0.04, o.w, o.h); } else if (pass) { ctx.fillStyle = o.c; ctx.fillText(o.t, v, y); } else ctx.strokeText(o.t, v, y); v += o.w; } }
  ctx.textAlign = "center"; return w;
}
function txt(s, x, y, size, color) {
  if (EMO_RE.test(s)) { runs([s], x, y, size, color, true); return; }
  ctx.font = "900 " + size + "px PlayNunito, PlayRound, 'Pretendard Variable', system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.lineWidth = Math.max(5, size * 0.22); ctx.lineJoin = "round"; ctx.strokeStyle = "rgba(20,16,60,.9)"; ctx.strokeText(s, x, y); ctx.fillStyle = color; ctx.fillText(s, x, y);
}
function drawBg() {
  if (cfg.duel) { drawCastle(); return; }
  const sky = IMG[cfg.bg] && ok(IMG[cfg.bg]) ? IMG[cfg.bg] : IMG.bg_sky;
  if (ok(sky)) {   // 밤하늘 그림을 좌우 뒤집어 이어 붙인다(이음새 없게)
    const sh = GROUND + 40, sw = sky.naturalWidth * sh / sky.naturalHeight, off = (bgX % (sw * 2));
    for (let i = -1; i < 3; i++) {
      const x = i * sw - off;
      if (x > W || x + sw < 0) continue;
      if (((i % 2) + 2) % 2) { ctx.save(); ctx.translate(x + sw, 0); ctx.scale(-1, 1); ctx.drawImage(sky, 0, 0, sw, sh); ctx.restore(); }
      else ctx.drawImage(sky, x, 0, sw, sh);
    }
  } else { ctx.fillStyle = "#16163f"; ctx.fillRect(0, 0, W, H); }
  if (cfg.tint) { ctx.fillStyle = cfg.tint; ctx.fillRect(0, 0, W, GROUND); }
  if (H > 760) { const g = ctx.createLinearGradient(0, 0, 0, H * 0.25); g.addColorStop(0, "#0b1033"); g.addColorStop(1, "rgba(11,16,51,0)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H * 0.25); }
  if (W < 700) { const g = ctx.createLinearGradient(0, H * 0.2, 0, GROUND - 60); g.addColorStop(0, "rgba(16,22,63,0)"); g.addColorStop(0.35, "rgba(16,22,63,.3)"); g.addColorStop(0.7, "rgba(16,22,63,.3)"); g.addColorStop(1, "rgba(16,22,63,0)"); ctx.fillStyle = g; ctx.fillRect(0, H * 0.2, W, GROUND - 60 - H * 0.2); }   // 좁은 화면: 트리·가로등 줄을 한 겹 눌러 썰매가 앞으로 나오게(배경은 한 장이라 그 띠만)
  // 가까운 눈 언덕(빠르게 흐름)
  const dr = img("drift");
  if (ok(dr)) for (let i = -1; i < W / 260 + 2; i++) { const n = Math.floor(farX / 260) + i, x = i * 260 - (farX % 260), w = 330 + (((n % 3) + 3) % 3) * 40, h = w * dr.naturalHeight / dr.naturalWidth; ctx.drawImage(dr, x, GROUND + 26 - h * 0.72, w, h); }
  else { ctx.fillStyle = "rgba(235,243,255,.9)";
  for (let i = -1; i < W / 300 + 2; i++) { const x = i * 300 - (farX % 300); ctx.beginPath(); ctx.ellipse(x + 150, GROUND + 10, 190, 38 + (i % 3) * 8, 0, Math.PI, 0); ctx.fill(); } }
  const gg = ctx.createLinearGradient(0, GROUND, 0, H); gg.addColorStop(0, "rgba(236,244,249,0)"); gg.addColorStop(16 / (H - GROUND), "#ecf4f9"); gg.addColorStop(1, "#c9d9f6");   // 위 16px 은 눈 더미 색으로 풀려 곧은 경계가 없다
  ctx.fillStyle = gg; ctx.fillRect(0, GROUND, W, H - GROUND);
  drawNear();
}
function drawCastle() {   // 얼음성 밤: 성문이 대왕 뒤에 오고, 눈밭 시작선이 대왕 발밑에 오게. 좁은 화면은 그림 아래로 눈밭이 이어진다
  const im = IMG.bg_castle, g = duelGeo();
  if (!ok(im)) { const q = ctx.createLinearGradient(0, 0, 0, H); q.addColorStop(0, "#0b1a55"); q.addColorStop(0.7, "#2a5fb8"); q.addColorStop(1, "#c9d9f6"); ctx.fillStyle = q; ctx.fillRect(-20, -20, W + 40, H + 40); return; }
  const ar = im.naturalWidth / im.naturalHeight, h = Math.max((g.ky + g.kh / 2) / 0.77, (W + 30) / ar), w = h * ar;
  ctx.fillStyle = "#b9cdf5"; ctx.fillRect(-20, -20, W + 40, H + 40);
  ctx.drawImage(im, clamp(g.kx - w * 0.815, W + 15 - w, -15), -15, w, h);
  if (h < H + 10) { const q = ctx.createLinearGradient(0, h - 160, 0, h - 14); q.addColorStop(0, "rgba(185,205,245,0)"); q.addColorStop(1, "#b9cdf5"); ctx.fillStyle = q; ctx.fillRect(-20, h - 160, W + 40, 147);
    const f = ctx.createLinearGradient(0, h - 14, 0, H + 20); f.addColorStop(0, "#b9cdf5"); f.addColorStop(1, "#7fa3e6"); ctx.fillStyle = f; ctx.fillRect(-20, h - 14, W + 40, H + 34 - h);
    for (const [y, x, rx] of [[0.2, 0.36, 0.5], [0.47, 0.7, 0.62], [0.72, 0.28, 0.58]]) { ctx.save(); ctx.globalAlpha = 0.12; ctx.translate(x * W, h + (H - h) * y); ctx.scale(rx * W, 13); const q = ctx.createRadialGradient(0, 0, 0.2, 0, 0, 1); q.addColorStop(0, "#1d3f9a"); q.addColorStop(0.7, "#1d3f9a"); q.addColorStop(1, "rgba(29,63,154,0)"); ctx.fillStyle = q; ctx.fillRect(-1, -1, 2, 2); ctx.restore(); }   // 눈밭 결: 가로로 긴 옅은 줄 3개
    [["drift", 0.12, 0.9, 380], ["drift", 0.66, 1.02, 380]].forEach(([n, x, y, dw]) => { const o = img(n); if (ok(o)) ctx.drawImage(o, x * W, h + (H - h) * y - dw * 0.3, dw, dw * o.naturalHeight / o.naturalWidth); });   // 눈 더미는 맨 아래 한 줄만
  }
}
function drawNear() {   // 맨 앞 눈밭: 눈 더미·작은 전나무·가로등(빠르게 흘러 속도감)
  const seg = 220, off = (farX * 2.2) % seg, by = H - Math.max(18, (H - GROUND) * 0.35);
  for (let i = -1; i < W / seg + 2; i++) {
    const x = i * seg - off, k = ((Math.floor((farX * 2.2) / seg) + i) % 4 + 4) % 4;
    const near = img(["drift2", "fence", "drift", "post"][k]);
    if (ok(near)) {   // 12-22 눈밭 소품 그림: 눈 더미·울타리·사탕 기둥
      const w = [190, 170, 170, 92][k], h = w * near.naturalHeight / near.naturalWidth;
      ctx.drawImage(near, x + 100 - w / 2, by + (k === 1 ? 8 : 16) - h, w, h); continue;
    }
    ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.ellipse(x + 60, by + 6, 80, 22, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = "rgba(150,175,225,.35)"; ctx.beginPath(); ctx.ellipse(x + 70, by + 8, 70, 8, 0, 0, Math.PI); ctx.fill();
    if (k === 1) {   // 작은 전나무
      ctx.fillStyle = "#1f7a43"; for (let j = 0; j < 3; j++) { ctx.beginPath(); ctx.moveTo(x + 150 - 26 + j * 5, by - j * 16); ctx.lineTo(x + 150, by - 34 - j * 16); ctx.lineTo(x + 150 + 26 - j * 5, by - j * 16); ctx.fill(); }
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x + 150, by - 66, 5, 0, 7); ctx.fill();
      for (let j = 0; j < 4; j++) { ctx.fillStyle = ["#ff4d6d", "#ffd84a", "#3ec1ff", "#a6ff7a"][(j + Math.floor(clock * 3)) % 4]; ctx.beginPath(); ctx.arc(x + 138 + j * 8, by - 12 - (j % 2) * 18, 3.5, 0, 7); ctx.fill(); }
    } else if (k === 3) {   // 가로등
      ctx.fillStyle = "#3a2f4a"; ctx.fillRect(x + 148, by - 70, 6, 70);
      ctx.fillStyle = "rgba(255,220,120,.35)"; ctx.beginPath(); ctx.arc(x + 151, by - 74, 22, 0, 7); ctx.fill();
      ctx.fillStyle = "#ffe08a"; ctx.beginPath(); ctx.arc(x + 151, by - 74, 8, 0, 7); ctx.fill();
    }
  }
}
function drawStar(x, y, r, c, t) {
  ctx.save(); ctx.translate(x, y); if (t) ctx.rotate(Math.sin(t * 2) * 0.3);
  if (r > 10) {   // 주울 별: 은은한 빛 + 별 그림(못 불러오면 아래 다각형)
    const q = r * 2, gl = ctx.createRadialGradient(0, 0, r * 0.3, 0, 0, q); gl.addColorStop(0, "rgba(255,240,150,.45)"); gl.addColorStop(1, "rgba(255,240,150,0)"); ctx.fillStyle = gl; ctx.fillRect(-q, -q, q * 2, q * 2);
    if (ok(IMG.ic_star5)) { ctx.drawImage(IMG.ic_star5, -r * 1.2, -r * 1.2, r * 2.4, r * 2.4); ctx.restore(); return; }
  }
  ctx.fillStyle = c; ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r; ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q); } ctx.closePath(); ctx.fill();
  if (r > 10) { ctx.strokeStyle = "#b8860b"; ctx.lineWidth = 2; ctx.stroke(); }
  ctx.restore();
}
// 12-10 대표님 "선물도 플로우로 그리자": 선물 = Flow Nano Banana 3 그림(색 5가지), 못 불러오면 예전 벡터 그림
const GIFT_ART = { "#ff4d6d": "gift_red", "#3ec1ff": "gift_blue", "#7ee36a": "gift_green", "#c47dff": "gift_purple", "#ffb13b": "gift_red", "#ffd84a": "gift_gold" };
function drawGift(x, y, rot, col, s) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  if (col === "#ffd84a") glow(0, 0, 32, 32, "255,216,96", 0.8);
  const gi = IMG[GIFT_ART[col]];
  if (ok(gi)) { ctx.drawImage(gi, -19, -21, 38, 38); ctx.restore(); return; }
  ctx.fillStyle = col; rr(-14, -12, 28, 24, 4); ctx.fill(); ctx.strokeStyle = "rgba(40,20,40,.55)"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "rgba(0,0,0,.15)"; ctx.fillRect(-14, 6, 28, 6);
  ctx.fillStyle = "#fff"; ctx.fillRect(-3, -12, 6, 24); ctx.fillRect(-14, -3, 28, 6);
  ctx.beginPath(); ctx.ellipse(-6, -15, 6, 4, -0.5, 0, 7); ctx.ellipse(6, -15, 6, 4, 0.5, 0, 7); ctx.fill();
  ctx.restore();
}
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, Math.max(0.1, h), r); }
// 금 방울 고리(착지점·굴뚝). kind: "" 기본 | "aim" 흰 빛 테 | "good" 초록(5살만) | "gold" 방울이 데려갈 굴뚝(깜박)
function drawRing(x, y, rx, kind, a = 1) {
  const im = IMG.fx_ring; if (!ok(im)) return false;
  const w = rx * 2, h = Math.min(42, w * im.naturalHeight / im.naturalWidth);
  ctx.save(); ctx.globalAlpha *= kind === "gold" && !noMotion && Math.sin(clock * 22) <= 0 ? 0.45 : a;
  if (kind) halo("ring", im, x - w / 2, y - h / 2, w, h, kind === "good" ? "#3dff74" : kind === "gold" ? "#ffd84a" : "#ffffff", 22); if (kind === "good") ctx.drawImage(tinted("fx_ring", "#6dff8a", "color"), x - w / 2, y - h / 2, w, h); else if (!kind) ctx.drawImage(im, x - w / 2, y - h / 2, w, h);
  ctx.restore(); return true;
}
function drawHouse(hs, aim) {
  const im = IMG[hs.name], x = hs.x, y = GROUND - hs.h;
  if (hs.done && hs.glow > 0) {    // 맞은 집 빛: 가운데 밝고 가장자리 0, 지붕 위~땅까지만
    ctx.save(); ctx.translate(x + hs.w / 2, y + hs.h * 0.48); ctx.scale(hs.w * 0.95, hs.h * 0.52);   // 더하기(lighter)로 칠하면 흰 눈밭에서 하얗게 타서 그냥 겹친다
    const gl = ctx.createRadialGradient(0, 0, 0.1, 0, 0, 1), a = Math.min(1, hs.glow); gl.addColorStop(0, "rgba(255,214,110," + 0.9 * a + ")"); gl.addColorStop(0.55, "rgba(255,205,100," + 0.55 * a + ")"); gl.addColorStop(1, "rgba(255,205,100,0)"); ctx.fillStyle = gl; ctx.fillRect(-1, -1, 2, 2); ctx.restore();
  }
  ctx.fillStyle = "rgba(24,40,96,.3)"; ctx.beginPath(); ctx.ellipse(x + hs.w * 0.52, GROUND - 3, hs.w * 0.54, 11, 0, 0, 7); ctx.fill();   // 12-25 발밑 그림자
  if (ok(im)) {
    if (!hs.wait && !hs.done) { ctx.save(); ctx.filter = "brightness(.62) saturate(.7) hue-rotate(-12deg)"; ctx.drawImage(im, x, y, hs.w, hs.h); ctx.restore(); }
    else if (hs.wait && !hs.done) {
      ctx.save(); ctx.globalCompositeOperation = "lighter"; const gl = ctx.createRadialGradient(x + hs.w / 2, y + hs.h * 0.62, 10, x + hs.w / 2, y + hs.h * 0.62, hs.w * 0.75);
      gl.addColorStop(0, "rgba(255,200,90," + (0.32 + 0.1 * Math.sin(clock * 4)) + ")"); gl.addColorStop(1, "rgba(255,200,90,0)"); ctx.fillStyle = gl; ctx.fillRect(x - hs.w * 0.3, y, hs.w * 1.6, hs.h * 1.1); ctx.restore();
      ctx.drawImage(im, x, y, hs.w, hs.h);
    }
    else ctx.drawImage(im, x, y, hs.w, hs.h);
  }
  const cx = x + hs.cxo;
  if (hs.wait && !hs.done && mode !== "result") {   // 결과 창이 뜨면 풍선·고리는 그리지 않는다(패널에 잘려 보였다)
    const pulse = 0.5 + 0.5 * Math.sin(clock * 6), m = margin();
    ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = "rgba(255,210,90," + (0.18 + pulse * 0.18) + ")"; ctx.beginPath(); ctx.ellipse(cx, hs.cTop, hs.cw / 2 + m + 14, 24, 0, 0, 7); ctx.fill(); ctx.restore();
    if (!drawRing(cx, hs.cTop - 2, hs.cw / 2 + m + 10 + pulse * 4, aim, aim ? 1 : 0.6 + pulse * 0.4)) { ctx.strokeStyle = aim === "gold" ? "rgba(255,216,74," + (noMotion || Math.sin(clock * 22) > 0 ? 1 : 0.4) + ")" : aim === "good" ? "rgba(140,255,160," + (0.75 + pulse * 0.25) + ")" : aim === "aim" ? "rgba(255,255,255," + (0.8 + pulse * 0.2) + ")" : "rgba(255,220,90," + (0.55 + pulse * 0.45) + ")"; ctx.lineWidth = aim === "gold" ? 8 : aim ? 6 : 4;
    ctx.beginPath(); ctx.ellipse(cx, hs.cTop - 2, hs.cw / 2 + m + 4 + pulse * 4, 11 + pulse * 2, 0, 0, 7); ctx.stroke(); }
    const by = hs.cTop - 58 + Math.sin(clock * 3 + hs.x * 0.01) * 6, rad = hs.num != null ? 32 : 22;
    ctx.fillStyle = "rgba(255,255,255,.96)"; ctx.beginPath(); ctx.arc(cx, by, rad, 0, 7); ctx.fill();
    ctx.strokeStyle = "#ffd84a"; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,.96)"; ctx.beginPath(); ctx.moveTo(cx - 9, by + rad - 4); ctx.lineTo(cx, by + rad + 12); ctx.lineTo(cx + 9, by + rad - 4); ctx.fill();
    if (hs.num != null) { const t = String(hs.num); ctx.font = "900 " + (t.length > 3 ? 22 : t.length > 2 ? 26 : 32) + "px PlayNunito, PlayRound, 'Pretendard Variable', system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#2a1a6a"; ctx.fillText(t, cx, by + 2); }
    else drawGift(cx, by + 2, 0, "#ff4d6d", 0.68);
  }
  if (hs.wrong) { txt("✕", cx, hs.cTop - 40, 40, "#ff8fa3"); }
  if (hs.done && hs.wave > 0) {
    ctx.globalAlpha = Math.min(1, hs.wave); runs(["💖"], cx + Math.sin(clock * 4) * 6, hs.cTop - 30 - (2.2 - hs.wave) * 30, 28, "#fff"); ctx.globalAlpha = 1;
  }
}
function drawBoss() {
  const b = boss, hurt = (b.ouch > 0 || b.phase === "down") && ok(IMG.boss_hit), im = hurt ? IMG.boss_hit : IMG.boss, hgt = hurt ? 310 * 384 / 380 : 310, w = ok(im) ? hgt * im.naturalWidth / im.naturalHeight : 180;
  ctx.save(); ctx.translate(b.x, b.y);
  if (b.phase === "down") { ctx.rotate(b.dt * 9); ctx.scale(Math.max(0.05, 1 - b.dt * 1.1), Math.max(0.05, 1 - b.dt * 1.1)); ctx.globalAlpha = Math.max(0, 1 - b.dt / 0.8); }
  if (b.phase !== "down") { const q = 200 + Math.sin(clock * 5) * 8; glow(0, 0, q, q, "150,175,255", 0.5); }
  if (b.hit > 0) ctx.translate(Math.sin(clock * 90) * 8, 0);
  if (ok(im)) ctx.drawImage(im, -w / 2, -hgt / 2, w, hgt);
  ctx.restore();
  if (b.phase === "fight" && b.warn) { const k = Math.sin(clock * 30) > 0; txt("!", b.x - 40, b.y - 190, 64, k ? "#ff4d6d" : "#ffffff"); }
  if (b.phase === "fight" || b.phase === "enter") {   // 위쪽 체력 막대
    const bw = Math.min(380, W * 0.4), bx = W >= 1000 ? W - bw - 30 : Math.min(W / 2 - bw / 2, (innerWidth - 134) / S - bw - 10), by = W >= 1000 ? 70 : H - 52;
    ctx.fillStyle = "rgba(22,36,86,.94)"; rr(bx - 8, by - 8, bw + 16, 48, 16); ctx.fill(); ctx.strokeStyle = "rgba(255,220,120,.6)"; ctx.lineWidth = 2; ctx.stroke();
    const px = bx + 44, pw = bw - 48, ph = 16, py = by + 17, fr = v => pw * clamp(v / b.max, 0, 1), face = ok(IMG.ic_boss);
    txt((face ? "" : "⚡ ") + (cfg.boss === 2 ? "눈보라 도깨비 대왕" : "눈보라 도깨비"), px + pw / 2, by + 5, 18, "#dcebff");
    ctx.fillStyle = "#0c1540"; rr(px, py, pw, ph, 8); ctx.fill();
    if (b.gt > 0) { ctx.fillStyle = "rgba(255,255,255," + b.gt / 0.3 + ")"; rr(px, py, fr(b.gh), ph, 8); ctx.fill(); }   // 방금 줄어든 만큼 흰 잔상
    if (b.hp > 0) { const g = ctx.createLinearGradient(0, py, 0, py + ph); g.addColorStop(0, "#ff9db8"); g.addColorStop(0.45, "#ff5f8a"); g.addColorStop(1, "#d92f62"); ctx.fillStyle = g; rr(px, py, fr(b.hp), ph, 8); ctx.fill(); ctx.fillStyle = "rgba(255,255,255,.65)"; rr(px + 6, py + 2.5, Math.max(1, fr(b.hp) - 12), 2, 1); ctx.fill(); }
    if (face) ctx.drawImage(IMG.ic_boss, bx - 18, by - 12, 56, 56);
  }
}
// 12-24 광장 그림은 아래가 네모나게 잘려 있어, 아래 18%를 한 번만 흐리게 만들어 땅에 스민다
let plazaPic = null;
function plazaArt(im) {
  if (plazaPic) return plazaPic;
  const c = document.createElement("canvas"), h = im.naturalHeight, g = c.getContext("2d"); c.width = im.naturalWidth; c.height = h;
  g.drawImage(im, 0, 0); g.globalCompositeOperation = "destination-in";
  const f = g.createLinearGradient(0, h * 0.82, 0, h); f.addColorStop(0, "#000"); f.addColorStop(1, "transparent"); g.fillStyle = f; g.fillRect(0, 0, c.width, h);
  return plazaPic = c;
}
function drawPlaza() {
  const x = plaza.x, base = GROUND + 4, im = IMG.bg_plaza;
  // 트리 광장 그림(뮤즈): 그림 가운데 트리가 선물 더미 자리에 오게
  const ph = GROUND * 1.02, pw = ok(im) ? ph * im.naturalWidth / im.naturalHeight : 0, th = ph * 0.72;
  if (ok(im)) ctx.drawImage(plazaArt(im), x - pw / 2, GROUND + 30 - ph, pw, ph);
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + clock; ctx.globalAlpha = 0.5 + 0.5 * Math.sin(clock * 6 + k); drawStar(x + Math.cos(a) * 70, GROUND - th * 0.45 + Math.sin(a) * 120, 5, "#fff6a8", 0); }
  ctx.globalAlpha = 1;
  // 선물 더미 자리
  const pulse = 0.5 + 0.5 * Math.sin(clock * 6);
  if (plaza.stop) { ctx.strokeStyle = "rgba(255,220,90," + (0.5 + pulse * 0.5) + ")"; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(x, plaza.zy + 10, plaza.zw / 2, 22, 0, 0, 7); ctx.stroke(); }
  plaza.pile.forEach((p, i) => drawGift(x + p.dx * 0.6, base - 22 - Math.floor(i / 6) * 34, p.r, p.col, 1.7));
  if (plaza.stop) {
    txt("⏱ " + Math.ceil(plaza.t), x, Math.max(120, GROUND - th - 20), 34, "#ffffff");
    const bob2 = Math.sin(clock * 6) * 10; txt("⬇ 트리 아래로 던져요!", x, Math.max(160, GROUND - th - 20) + 44 + bob2, 28, "#ffe45c");
  }
}
function drawItem(it) {
  const y = it.y + Math.sin(it.t * 3) * 8;
  ctx.save(); ctx.translate(it.x, y);
  ctx.fillStyle = "rgba(255,255,255,.25)"; ctx.beginPath(); ctx.arc(0, 0, 34 + Math.sin(it.t * 6) * 3, 0, 7); ctx.fill();
  ctx.strokeStyle = it.kind === "cookie" ? "#ff9ec4" : "#ffd84a"; ctx.lineWidth = 4; ctx.stroke();
  runs([it.kind === "cookie" ? "🍪" : "🔔"], 0, 2, 38, "#fff"); ctx.restore();
}
function drawCloud(c) {
  const x = c.x, y = c.y, wob = Math.sin(c.t * 4) * 3, im = c.hit && ok(IMG.cloud_hit) ? IMG.cloud_hit : IMG.cloud;
  if (ok(im)) {
    const w = 172, h = w * im.naturalHeight / im.naturalWidth; ctx.save(); ctx.translate(x, y + 6 + wob); if (c.hit) { ctx.globalAlpha *= 0.75; if (!noMotion) ctx.rotate(Math.sin(c.t * 16) * 0.06); }
    if (!c.hit && Math.sin(c.t * 9) > 0.6 && ok(IMG.ic_bolt)) ctx.drawImage(IMG.ic_bolt, -20, 44, 40, 40);
    ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore(); return;
  }
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = c.hit ? "rgba(160,170,200,.6)" : "#7d86b5";
  for (const [dx, dy, r] of [[-46, 8, 30], [-14, -12, 38], [26, -6, 34], [52, 10, 26], [0, 14, 34]]) { ctx.beginPath(); ctx.arc(dx, dy + wob, r, 0, 7); ctx.fill(); }
  ctx.fillStyle = "#1a1030"; ctx.beginPath(); ctx.arc(-14, 0, 5, 0, 7); ctx.arc(14, 0, 5, 0, 7); ctx.fill();
  ctx.strokeStyle = "#1a1030"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-24, -12); ctx.lineTo(-6, -6); ctx.moveTo(24, -12); ctx.lineTo(6, -6); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 18, 9, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
  if (Math.sin(c.t * 9) > 0.6) { ctx.strokeStyle = "#ffe45c"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(10, 40); ctx.lineTo(0, 58); ctx.lineTo(12, 58); ctx.lineTo(2, 78); ctx.stroke(); }
  ctx.restore();
}
// 어질어질: 별 다섯이 모자 둘레를 돈다(뒤쪽 별은 모자 뒤에 작게, 앞쪽 별은 앞에 크게)
function dizzy(x, y, a, front) {
  if (!a || !ok(IMG.ic_star5)) return; ctx.save(); ctx.globalAlpha *= a;
  for (let i = 0; i < 5; i++) { const t = (noMotion ? 0.4 : clock * 5) + i * Math.PI * 0.4, sn = Math.sin(t); if ((sn > 0) !== front) continue; const z = 24 + sn * 8; ctx.drawImage(IMG.ic_star5, x + Math.cos(t) * 74 - z / 2, y + sn * 17 - z / 2, z, z); }
  ctx.restore();
}
const TINT = { blue: "hue-rotate(205deg) saturate(1.2)", pink: "hue-rotate(315deg) saturate(.9) brightness(1.15)", gold: "sepia(1) saturate(4) hue-rotate(-12deg) brightness(1.12)" };   // 썰매 색(놀이 화면·꾸미기 칸 공통)
// 달리는 둘째 자세: 썰매 그림에서 사슴만 다리 모은 그림(deer_b, x 440~)으로 바꿔 끼운 한 장. 못 불러오면 원래 한 장
const gathered = (im, ice) => ok(IMG.deer_b) && im.naturalWidth === 664 ? make("run" + ice, 664, 360, g => { g.drawImage(im, 0, 0); g.clearRect(440, 0, 224, 360); g.clearRect(420, 260, 20, 100); g.drawImage(IMG.deer_b, 440, 0); }) : im;
function drawSleigh() {
  if (sleigh.s < 0.05) return;
  const kd = IMG["kid" + K.art], ice = equipped("sleigh") === "ice" && ok(IMG.sleigh_ice), im0 = ice ? IMG.sleigh_ice : IMG.sleigh, tuck = !noMotion && ok(im0) && Math.floor(sleigh.run) % 2 === 1, im = tuck ? gathered(im0, ice) : im0, pic1 = ok(im0);
  const bob = Math.sin(sleigh.bob * 3) * 5, spin = sleigh.stun > 0 ? Math.sin(sleigh.stun * 20) * 0.25 : Math.sin(sleigh.bob * 2) * 0.03;
  const sw = 300, sh = sw * (pic1 ? im0.naturalHeight / im0.naturalWidth : 0.54);
  const lunge = mode === "play" && dashOn() && dash.t < 0.5 ? 46 * (dash.t < 0.12 ? dash.t / 0.12 : (1 - (dash.t - 0.12) / 0.38) ** 2) : 0;   // 12-23 정답 대시: 앞으로 46칸 튀어나갔다 0.5초에 돌아옴(그림만)
  if (fever > 0) {   // 피버: 가장자리가 풀리는 무지개 빛
    ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.translate(sleigh.x + 40 + lunge, sleigh.y + bob); ctx.scale(225, 125); const hu = "hsla(" + Math.round((clock * 300) % 360) + ",100%,60%,", g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, hu + ".6)"); g.addColorStop(0.55, hu + ".34)"); g.addColorStop(1, hu + "0)"); ctx.fillStyle = g; ctx.fillRect(-1, -1, 2, 2); ctx.restore();
  }
  ctx.save(); ctx.translate(sleigh.x + sleigh.ox + 40 * sleigh.s + lunge, sleigh.y + sleigh.oy + bob); ctx.rotate(spin + sleigh.sad * 0.105); ctx.scale(sleigh.s, sleigh.s);
  const far = W < 700 && (mode === "play" || mode === "duel"); if (far) glow(15, -10, 200, 130, "10,16,60", mode === "play" ? 0.62 : 0.2, 0.6);   // 좁은 화면: 뒤 그림에 묻히지 않게 남색 그늘
  // 썰매 중심이 (0,0), 썰매 몸통(왼쪽 62%) 안에 아이
  const ox = -sw * 0.45, oy = -sh * 0.55;
  if (ok(kd)) {
    // 아이 그림 = 몸(원래 163×108 비율) 위에 산타 모자가 그려진 칸(위 62%·오른쪽 14% 여백 포함)
    const kh = sh * 0.62, bw = kh * 163 / 108, lift = sleigh.cheer > 0 ? (mode === "result" && !noMotion ? -14 * Math.abs(Math.sin(sleigh.bob * 6)) : -10) : 0;   // 성공 결과 창에서는 신나서 들썩들썩
    const daze = sleigh.stun > 0 ? Math.min(1, sleigh.stun * 5) : 0, kx = ox + sw * 0.33 - bw / 2, ky = oy + sh * 0.52 - kh + lift + Math.max(daze, sleigh.sad) * 8;   // 맞거나 지면 8칸 내려앉는다
    if (far) { halo("kid" + K.art, kd, kx, ky - kh * 0.62, bw * 1.14, kh * 1.62, "#ffffff", 16); if (pic1) halo("sl" + ice + tuck, im, ox, oy, sw, sh, "#ffffff", 20); }   // 달빛 테
    dizzy(kx + bw * 0.6, ky - kh * 0.32, daze, false);
    ctx.drawImage(kd, kx, ky - kh * 0.62, bw * 1.14, kh * 1.62);
    dizzy(kx + bw * 0.6, ky - kh * 0.32, daze, true);
  }
  if (pic1) {
    const col = equipped("sleigh"), f = TINT[col] || "";
    if (f) {
      ctx.save(); ctx.beginPath(); ctx.rect(ox - 10, oy - 10, sw * 0.66 + 10, sh + 20); ctx.clip(); ctx.filter = f; ctx.drawImage(im, ox, oy, sw, sh); ctx.restore();
      ctx.save(); ctx.beginPath(); ctx.rect(ox + sw * 0.66, oy - 10, sw, sh + 20); ctx.clip(); ctx.drawImage(im, ox, oy, sw, sh); ctx.restore();
      if (col === "gold") { ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.25 + 0.15 * Math.sin(clock * 5); drawStar(ox + sw * 0.2 + Math.sin(clock * 3) * 40, oy + sh * 0.5, 10, "#fff6a8", clock); ctx.restore(); }
    } else ctx.drawImage(im, ox, oy, sw, sh);
    const sc = equipped("scarf");
    if (sc !== "none") { if (ok(IMG.ic_scarf)) ctx.drawImage(sc === "green" ? IMG.ic_scarf : tinted("ic_scarf", "#3b82f6", "color"), ox + sw * 0.78, oy + sh * 0.44, 44, 44); }
  }
  // 루돌프 코 반짝
  const g = 0.6 + 0.4 * Math.sin(clock * 6);
  ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = "rgba(255,60,60," + 0.45 * g + ")"; ctx.beginPath(); ctx.arc(ox + sw * 0.955, oy + sh * 0.39, 18 + g * 6, 0, 7); ctx.fill(); ctx.restore();
  ctx.restore();
}

// ---------- 첫 화면: 아이 고르기 + 밤 고르기 ----------
let pick = 0;
const maxOpen = () => { let m = 0; for (let i = 0; i < NIGHTS.length - 1; i++) if (bestOf(kid, i) > 0) m = i + 1; else break; return m; };
const endlessOpen = () => chapDone(kid, 2);
function paintKids() {
  $("kids").innerHTML = KIDS.map((k, i) => '<button type="button" class="kid' + (i === kid ? " on" : "") + '" data-k="' + i + '" style="--kc:' + k.col + '"><span class="kage">' + k.age + '살</span><img src="art/face' + k.art + '.webp?v=9" alt=""><b>' + k.name + "</b><small>" + ["⭐", "⭐⭐", "⭐⭐⭐", "⭐⭐⭐⭐"][i] + " " + k.label + "</small>" + (i === kid ? '<span class="kgo">▶ 한 번 더 누르면 출발</span>' : "") + "</button>").join("");
}
function paintNights() {
  pick = Math.min(pick, maxOpen());
  const nb = i => '<button type="button" class="night' + (i === pick ? " on" : "") + '" data-n="' + i + '"' + (i > maxOpen() ? " disabled" : "") + '><span class="ic">' + (i > maxOpen() ? pic("ic_lock") : em(NIGHTS[i].ic)) + "</span>" + NIGHTS[i].name + '<span class="st">' + "⭐".repeat(bestOf(kid, i)) + "</span></button>";
  $("nights").innerHTML = CHAPTERS.map((c, ci) => '<div class="chap' + (chapDone(kid, ci) ? " done" : "") + '"><div class="chn"><span class="cn1">' + c.name.split(" · ")[0] + '</span><span class="cn2"> · ' + c.name.split(" · ")[1] + "</span>" + (chapDone(kid, ci) ? " " + pic("ic_check") : ' <span class="cn3">' + pic("gift_red") + " " + c.rewardTxt + "</span>") + '</div><div class="chb">' + c.nights.map(nb).join("") + "</div></div>").join("") +
    (endlessOpen() ? '<button type="button" class="night endless' + (pick === "endless" ? " on" : "") + '" data-n="endless">끝없는 밤<span class="st">' + (save.endless[kidId()] ? "최고 " + save.endless[kidId()] : "") + "</span></button>" : "");
  paintTree();
  $("goBtn").textContent = KIDS[kid].name + ", 출발!";
  $("shopBtn").innerHTML = pic("sleigh", "wide") + (innerHeight < 520 ? " 꾸미기 " : " 썰매 꾸미기 · ") + pic("ic_coin") + " " + coins();
}
$("kids").addEventListener("click", e => { const b = e.target.closest("button[data-k]"); if (!b) return; if (+b.dataset.k === kid) { start(pick); return; } kid = +b.dataset.k; K = KIDS[kid]; save.kid = kid; store(); pick = maxOpen(); paintKids(); paintNights(); ui("tap", 1.25); });
$("nights").addEventListener("click", e => { const b = e.target.closest("button[data-n]"); if (!b || b.disabled) return; pick = b.dataset.n === "endless" ? "endless" : +b.dataset.n; paintNights(); ui("tap"); });
// 썰매 꾸미기 — 칸 그림은 실제로 끼었을 때와 같은 그림·같은 색 필터(사슴은 물들이지 않음)
const miniSleigh = id => '<span class="mini"><img src="art/' + (id === "ice" ? "sleigh_ice" : "sleigh") + '.webp?v=8" alt="" style="filter:' + (TINT[id] || "none") + '"><img src="art/sleigh.webp?v=8" alt=""></span>';
const shopPic = it => it.kind === "sleigh" ? miniSleigh(it.id) : it.kind === "trail" ? pic("ic_" + it.id) : it.id === "none" ? '<span class="deer"></span>' : pic("ic_scarf", it.id);
function paintShop() {
  $("shopCoins").innerHTML = pic("ic_coin") + " " + coins();
  const t = myTree(), ice = [["trail", "얼음 꼬리", pic("shield"), 1], ["sleigh", "얼음 썰매", miniSleigh("ice"), 5]].map(([kind, name, ic, need]) => { const own = iceOwn(kind), on = iceOn(kind);
    return '<button type="button" class="shopit ice' + (on ? " on" : "") + (own ? "" : " lock") + '" data-ice="' + kind + '"><span class="sic">' + ic + "</span><b>" + name + "</b><small>" + (on ? "끼는 중" : own ? "끼기" : pic("tree") + " " + t.orn.length + "/" + need) + "</small></button>"; }).join("");
  $("shopGrid").innerHTML = ice + SHOP.map(it => { const own = owns(it.id), on = equipped(it.kind) === it.id;
    return '<button type="button" class="shopit' + (on ? " on" : "") + (own ? "" : " lock") + '" data-id="' + it.id + '"><span class="sic">' + shopPic(it) + "</span><b>" + it.name + "</b><small>" + (on ? "끼는 중" : own ? "끼기" : pic("ic_coin") + " " + it.price) + "</small></button>"; }).join("");
}
$("shopBtn").addEventListener("click", () => { ui("press"); $("title").hidden = true; $("shop").hidden = false; paintShop(); });
$("shopClose").addEventListener("click", () => { ui("press"); $("shop").hidden = true; $("title").hidden = false; paintNights(); });
$("shopGrid").addEventListener("click", e => {
  const ib = e.target.closest("button[data-ice]");
  if (ib) { const kind = ib.dataset.ice, t = myTree(); if (!iceOwn(kind)) { sfx.poor(); ib.classList.add("shake"); setTimeout(() => ib.classList.remove("shake"), 400); return; } if (iceOn(kind)) return; t.wear[kind] = "ice"; storeTree(); sfx.buy(); paintShop(); return; }
  const b = e.target.closest("button[data-id]"); if (!b) return; const it = SHOP.find(x => x.id === b.dataset.id), id = kidId();
  if (!owns(it.id)) { if (coins() < it.price) { sfx.poor(); b.classList.add("shake"); setTimeout(() => b.classList.remove("shake"), 400); return; } save.coins[id] = coins() - it.price; save.own[id] = save.own[id] || []; save.own[id].push(it.id); sfx.gold(); }
  else sfx.buy();
  save.equip[id] = save.equip[id] || {}; save.equip[id][it.kind] = it.id; store(); if (myTree().wear[it.kind]) { delete myTree().wear[it.kind]; storeTree(); } paintShop();
});
function toTitle() { clearLater(); mode = "title"; sleigh.cheer = 0; music(); cfg = pick === "endless" ? ENDLESS : NIGHTS[pick]; $("shop").hidden = true; houses = []; gifts = []; pops = []; clouds = []; items = []; pickups = []; plaza = null; $("result").hidden = true; $("hud").hidden = true; $("throwBtn").hidden = true; $("treeView").hidden = true; $("title").hidden = false; paintKids(); paintNights(); }

// ---------- 출발 ----------
async function start(n, el = $("title")) {
  if (quizBusy || leaving) return;
  K = KIDS[kid];
  if (!save.how) { ui("press"); showHow(() => depart($("how"), n)); return; }   // 12-10 처음 한 번은 그림 설명 먼저
  depart(el, n);
}
// 12-23 출발: 출발 소리 + 패널이 0.25초 작아지며 사라진 뒤 달리기 시작(움직임 줄이기 설정이면 바로)
function depart(el, n) {
  if (leaving) return; audio(); p("go", 0.55);
  if (noMotion) { begin(n); return; }
  leaving = true; el.classList.add("out"); later(0.25, () => begin(n));
}
function showHow(then) {
  const five = KIDS[kid].id === "taeo"; $("how3i").innerHTML = '<span class="dots' + (five ? " g" : "") + '">' + pic("ic_ball").repeat(3) + "</span>" + pic("ic_home");   // 12-25 초록 안내는 5살 칸만
  $("how3").innerHTML = five ? "점선이 <b>초록색</b>으로 바뀌고 <b>“지금 톡!”</b>이 뜨면" : "점선 끝이 <b>정답 집 굴뚝</b>에 닿으면";
  $("title").hidden = true; $("how").hidden = false;
  $("howOk").onclick = () => { save.how = 1; store(); if (then) { then(); return; } ui("press"); $("how").hidden = true; toTitle(); };
}
$("howBtn").addEventListener("click", () => { ui("press"); showHow(null); });
$("throwBtn").addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); audio(); if (mode === "play") throwGift(); else if (mode === "duel") duelThrow(); });
$("goBtn").addEventListener("click", () => start(pick));
$("againBtn").addEventListener("click", () => { if (cfg.duel) startDuel($("result")); else start(night, $("result")); });
$("nextBtn").addEventListener("click", () => { pick = night + 1; start(night + 1, $("result")); });
$("homeBtn").addEventListener("click", () => { ui("press"); pick = cfg.endless ? "endless" : maxOpen(); toTitle(); });
const sb = $("soundBtn");
const paintSound = () => { sb.setAttribute("aria-pressed", String(soundOn)); if (master) master.gain.value = soundOn ? 0.5 : 0; };
sb.addEventListener("click", () => { soundOn = !soundOn; try { localStorage.setItem("sleigh_sound", soundOn ? "1" : "0"); } catch (_) {} audio(); paintSound(); });
paintSound();

// ---------- 12-25 얼음성 결투: 눈사람 대왕 앞의 숫자 얼음 방패 3개 중 정답 방패를 골라 선물로 깬다 ----------
// 타이밍이 아니라 "어느 방패가 정답인가"만 고른다. 썰매는 겨냥한 방패에 착 붙어 따라다니고(방패가 움직여도 겨냥이 안 바뀐다), 던진 선물은 그 방패에만 맞는다.
// 문제 하나에 선물 하나(고쳐 던지기 없음). 선물 7개, 정답 5번(5살 칸 4번)이면 격파. 기존 밤의 집·아이템·도움 코드는 쓰지 않는다.
const DUEL = { name: "얼음성 결투", ic: "☃️", v: 0, waits: 7, set: ["house"], wind: 0, clouds: 0, tint: null, bg: "bg_castle", boss: 0, duel: true };
const DUEL_IN = 1.45;   // 문제가 먼저 뜨고 0.85초 뒤 방패가 날아든다(보기보다 계산 먼저). 이때부터 던질 수 있다
const DUEL_SFX = ["m_glass", "hitbig", "clang", "carddraw", "pop", "whoosh", "bat", "correct"];
let D = null, duelHint = true, nagAt = 0, duelTouch = null, duelBgm = null;
function duelMusic() {
  if (!AC || !window.GameSfx) return;
  if (!duelBgm) { if (mode !== "duel") return; duelBgm = window.GameSfx.loop(AC, master, "snd/duel.mp3?v=1", 27.826, 0, 0.1); }
  const v = mode === "duel" && D && D.phase !== "win" && D.phase !== "lose" ? 0.5 : 0;
  if (duelBgm.want !== v) { duelBgm.want = v; duelBgm.ready.then(() => duelBgm.volume(duelBgm.want, 0.6)).catch(() => {}); }
}
function duelGeo() {   // 넓은 화면 = 썰매 | 방패 세 단 | 대왕, 좁은 화면 = 대왕이 위, 방패는 그 아래(던지기 단추 위까지)
  if (W >= 700) { const top = 222, gap = (GROUND - 38 - top) / 3; return { sx: Math.max(190, W * 0.2), hx: W * 0.585, kx: W - Math.max(165, W * 0.15), ky: GROUND - 205, kh: 390, top, gap, h: 120 }; }
  const dn = K.id === "taeo" || K.id === "yungeon" ? 54 : 0, kh = clamp((GROUND - 230) * 0.32, 200, 340) - dn / 2, top = 240 + dn + kh, gap = (H - 130 / S - 44 - top) / 3;
  return { sx: 150, hx: W - 130, kx: W * 0.64, ky: 236 + dn + kh / 2, kh, top, gap, h: Math.min(130, gap * 0.86) };
}
const slotY = (g, i) => g.top + g.gap * (i + 0.5 + (3 - D.sh.length) / 2);
function startDuel(el) { if (quizBusy || leaving) return; K = KIDS[kid]; depart(el, "duel"); }
function beginDuel() {
  audio(); clearLater(); cfg = DUEL; K = KIDS[kid]; if (kit && AC) kit.load(DUEL_SFX);
  qz = null; try { if (GQ && (!navigator.webdriver || QS.get("quiz") === "1")) qz = GQ.forKid(K.id); } catch (_) { qz = null; }
  qList = []; houses = []; gifts = []; parts = []; pops = []; pickups = []; items = []; clouds = []; trails = []; spill = []; snowballs = [];
  boss = null; plaza = null; dash = null; reveal = null; gold = false; combo = fever = triple = magnet = slow = shake = flash = 0; sleigh.stun = 0; touch = duelTouch = null; bannerObj = null;
  const max = K.id === "taeo" ? 4 : 5;
  duelHint = !myTree().intro;
  D = { phase: "intro", t: 0, pt: 0, max, hp: max, left: DUEL.waits, asked: 0, right: 0, aim: 1, sh: [], q: null, want: false, shot: null, ball: null, hop: 0, hit: 0, face: 0, orn: -1, dizzy: false, bonus: 0, fixes: 0, throwT: 0, taunt: 2.6, swap: 2, sw: null, kin: 0, earn: 0 };
  const g = duelGeo(), px = sleigh.x, py = sleigh.y; sleigh.x = g.sx; sleigh.y = sleigh.ty = g.top + g.gap * 1.5; unpark(px, py);
  ["title", "how", "result", "shop", "treeView"].forEach(id => { $(id).hidden = true; }); $("hud").hidden = false; $("throwBtn").hidden = false; $("hWind").hidden = true; $("hScore").hidden = true;
  mode = "duel"; duelHud(); music(); duelMusic(); sfx.boss();
  banner("☃️ 눈사람 대왕!", "정답 방패를 깨서 " + max + "번 맞혀요!");
}
function duelHud() { hudPic("hGiftI", "ic_king"); hudPic("hSackI", "gift_red"); $("hGiftT").textContent = Math.max(0, D.hp) + "/" + D.max; $("hSackT").textContent = D.left; }
function duelPhase(ph) { D.phase = ph; D.pt = 0; }
function duelAsk() {
  if (D.left < D.hp) { duelEnd(false); return; }   // 남은 선물로는 이길 수 없으면 바로 끝(헛수고 없게)
  const q = nextQ(); D.q = q; D.asked++; reveal = null; D.want = D.fix = D.back = false; D.shot = D.ball = D.sw = null; D.swap = D.dizzy ? 1e9 : 2.4; D.dizzy = false; D.taunt = 3.4; D.come = false;
  const g = duelGeo(); D.sh = q.choices.map(num => [Math.random(), num]).sort((a, b) => a[0] - b[0]).map(([, num], i) => ({ num, slot: i, y: 0, dx: 0, shake: 0, glow: 0, broken: false }));
  D.sh.forEach(s => { s.y = slotY(g, s.slot); }); D.aim = clamp(D.aim, 0, D.sh.length - 1);
  duelPhase("ask"); p("pop", 0.35);
  if (D.hp === 1) { pop(g.kx, g.ky + g.kh * 0.2, "마지막 한 방!", "#ffd84a", 34, 1.6); p("drumroll", 0.45); }
}
const duelOpen = () => (D.phase === "ask" && D.pt >= DUEL_IN) || (D.phase === "fix" && !D.want && !D.shot);
function duelNag() { if (D.t < nagAt) return; nagAt = D.t + 0.9; p("no", 0.35); const s = D.sh.find(o => o.num === D.q.answer), g = duelGeo(); if (s) { s.shake = 0.3; pop(g.hx + s.dx, s.y - g.h * 0.75, "빛나는 방패를 톡!", "#ffd84a", 30, 1); } }
function duelThrow() {
  if (!D || !duelOpen() || D.want || D.shot) return;
  if (D.fix && D.sh[D.aim].num !== D.q.answer) { duelNag(); return; }   // 틀린 뒤에는 빛나는 정답 방패를 골라야 넘어간다(단추만 연타해서는 못 지나간다)
  D.want = true; duelHint = false; if (!myTree().intro) { myTree().intro = 1; storeTree(); }   // 썰매가 겨냥한 방패 높이에 닿는 순간 나간다(0.1~0.2초)
}
function duelHitShield() {
  const s = D.sh[D.shot.aim], q = D.q, right = s.num === q.answer, g = duelGeo(), x = g.hx + s.dx;
  if (D.fix) {   // 다시 맞힌 것: 배웠다는 표시만(선물·대왕 체력·학습 기록은 첫 답 그대로)
    D.shot = null; s.broken = true; D.fixes++; reveal.ok = true; duelPhase("fixed"); p("correct", 0.45); p("m_glass", 0.4); ring(x, s.y, "#ffd84a", 100); burst(x, s.y, noMotion ? 8 : 18, ["#dff4ff", "#a9dcff", "#ffffff", "#ffd84a"], 300, 0.8, 7, true);
    pop(x, s.y - 20, "맞아, " + q.answer + "!", "#a6ff7a", 36, 1); return;
  }
  if (qz && q.raw && q.raw.raw) { try { qz.record(q.raw, right); } catch (_) {} }
  D.left--; reveal = { ...solvedText(q), ok: right, t: 9 };
  if (right) {
    D.right++; combo++; s.broken = true; D.shot.leg = 2; duelPhase("good");
    p("m_glass", 0.6, { rate: 1 + Math.min(combo, 6) * 0.04 }); p("ice", 0.45); shake = 0.12; ring(x, s.y, "#ffffff", 110);
    for (let i = 0; i < (noMotion ? 10 : 26); i++) { const a = rnd(0, 6.3), v = rnd(140, 480); parts.push({ x: x + rnd(-50, 50), y: s.y + rnd(-40, 40), vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, t: rnd(0.5, 0.95), life: 0.95, c: ["#dff4ff", "#a9dcff", "#6fb8f5", "#ffffff"][i % 4], r: rnd(5, 13), g: 1.2, star: i % 3 === 0, rot: 0 }); }
  } else {
    combo = 0; s.shake = 0.5; D.shot.leg = 3; D.shot.vx = -260; D.shot.vy = -320; duelPhase("bad"); p("clang", 0.5); sfx.miss();
    pop(x, s.y - 30, "튕!", "#ffffff", 34, 0.7); D.sh.forEach(o => { if (o.num === q.answer) o.glow = 1; });
  }
  duelHud(); bump("hSack");
}
function duelHitKing() {
  const g = duelGeo(); D.shot = null; D.hp--; D.hit = 0.5; D.face = 1; duelHud(); bump("hGift");
  p("hitbig", 0.55); p("bell", 0.5, { rate: 1 + Math.min(combo, 6) * 0.06 }); shake = 0.28; flash = 0.3; if (!noMotion) slow = D.hp ? 0.22 : 0.6;
  ring(g.kx - 40, g.ky, "#ffd84a", 150); burst(g.kx - 40, g.ky, noMotion ? 14 : 34, ["#ffffff", "#dfefff", "#ffd84a", "#ff6b8a"], 420, 1, 9, true);
  if (D.hp <= 0) { duelEnd(true); return; }
  pop(g.kx - 30, g.ky - g.kh * 0.3, combo >= 2 ? combo + "연속 퍽!" : "퍽!", "#ffd84a", Math.min(58, 40 + combo * 4), 1.1);
  if (combo % 2 === 0 && hasPower(myTree(), 3)) D.back = true;   // 3일째 힘: 2연속 정답이면 대왕이 던진 눈덩이를 되받아친다(별 +2, 다음 문제에서 방패가 안 움직임. 이기는 데 필요한 정답 수는 그대로)
  if (D.hp === 2) { pop(g.kx - 20, g.ky + g.kh * 0.12, "대왕이 화났다! 💢", "#ff9aa8", 28, 1.6); p("storm", 0.3); }
}
const josa = w => (w.charCodeAt(w.length - 1) - 44032) % 28 ? "을" : "를";
function duelEnd(win) {   // 끝나는 순간 먼저 저장하고, 보여 주기는 그 뒤에
  const g = duelGeo(); D.won = win; D.earn = D.right * 3 + D.bonus + (win ? 10 : 0); save.coins[K.id] = (save.coins[K.id] || 0) + D.earn; store(); D.gift = win && awardGift(myTree(), dayOf()); D.orn = win ? award(myTree(), dayOf(), save.equip[K.id] || {}) : -1; if (D.orn >= 0 || D.gift) storeTree();
  duelPhase(win ? "win" : "lose"); duelTouch = null; reveal = null; D.shot = D.ball = null; $("throwBtn").hidden = true;
  if (win) {
    D.sh = []; banner("🎉 대왕을 이겼어요!", D.orn >= 0 ? ORN[D.orn].name + josa(ORN[D.orn].name) + " 되찾았다!" : D.gift ? "오늘의 선물 상자를 되찾았다!" : "빼앗긴 선물을 되찾았다!"); p("hitbig", 0.5); sfx.gold(); p("cheer", 0.55, { at: 0.2 }); sleigh.cheer = 3;
    for (let i = 0; i < (noMotion ? 6 : 16); i++) spill.push({ x: g.kx, y: g.ky, vx: rnd(-420, 160), vy: rnd(-680, -300), rot: rnd(0, 6), vr: rnd(-8, 8), col: COLS[i % COLS.length], t: 2.8 });
    [0.5, 1, 1.5].forEach((t, i) => later(t, () => { if (mode === "duel") firework(W * [0.3, 0.72, 0.5][i], GROUND * [0.3, 0.36, 0.26][i]); }));
  } else { banner("☃️ 대왕이 도망갔어요!", "체력이 " + D.hp + "칸 남았어요. 한 번 더!"); p("ooh", 0.5); }
}
function updateDuel(dt) {
  const g = duelGeo(), d = D; d.t += dt; d.pt += dt; d.hop = Math.max(0, d.hop - dt); d.hit = Math.max(0, d.hit - dt); d.face = Math.max(0, d.face - dt); d.throwT = Math.max(0, d.throwT - dt); duelMusic();
  for (const q of spill) { q.t -= dt; q.vy += 900 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.rot += q.vr * dt; if (q.y > GROUND - 10) { q.y = GROUND - 10; q.vy *= -0.4; q.vx *= 0.7; } } spill = spill.filter(q => q.t > 0);
  sleigh.x += (g.sx - sleigh.x) * Math.min(1, dt * 8);
  // 방패 자리: 화난 대왕(체력 2 이하)은 이웃한 방패 둘의 자리를 천천히 바꾼다(서로 비켜 지나가 숫자가 겹치지 않게). 던질 때는 멈춘다
  if (d.phase === "ask" && d.hp <= 2 && d.sh.length > 1 && !d.want && !d.shot && !d.sw) { d.swap -= dt; if (d.swap <= 0) { const i = Math.floor(Math.random() * (d.sh.length - 1)); d.sw = { a: d.sh.find(s => s.slot === i), b: d.sh.find(s => s.slot === i + 1), i, k: 0 }; d.swap = 1.5; p("whoosh", 0.2); } }
  for (const s of d.sh) { s.y = slotY(g, s.slot); s.dx = 0; s.sm = 1; s.shake = Math.max(0, s.shake - dt); }
  if (d.sw) {
    const w = d.sw; w.k = Math.min(1, w.k + dt / 1.2); const e = w.k * w.k * (3 - 2 * w.k), c = Math.sin(e * Math.PI), b = c * g.h * (W >= 700 ? 0.7 : 0.45); w.a.sm = w.b.sm = W >= 700 ? 1 : 1 - c * 0.34;   // 좁은 화면은 작아지며 비켜 간다
    w.a.y = slotY(g, w.i + e); w.a.dx = -b; w.b.y = slotY(g, w.i + 1 - e); w.b.dx = b;
    if (w.k >= 1) { w.a.slot = w.i + 1; w.b.slot = w.i; w.a.dx = w.b.dx = 0; d.sw = null; }
  }
  const tg = d.sh[d.shot ? d.shot.aim : d.aim]; if (tg && d.phase !== "bad" && !(d.ball && d.back)) sleigh.ty = tg.y;
  sleigh.y += (sleigh.ty - sleigh.y) * Math.min(1, dt * 12);
  if (d.want && tg && Math.abs(sleigh.y - tg.y) < 26) { d.want = false; d.shot = { x: sleigh.x + 60, y: sleigh.y, rot: 0, aim: d.aim, leg: 1, col: COLS[d.asked % COLS.length] }; sleigh.cheer = 0.4; sfx.throw(); if (!d.fix) duelPhase("fly"); }
  if (d.shot) {
    const s = d.shot, tx = s.leg === 1 ? g.hx + tg.dx - g.h * 0.35 : g.kx - 30, ty = s.leg === 1 ? tg.y : g.ky, step = 1650 * dt, L = Math.hypot(tx - s.x, ty - s.y); s.rot += dt * 11;
    if (s.leg === 3) { s.vy += 1500 * dt; s.x += s.vx * dt; s.y += s.vy * dt; if (s.y > GROUND) d.shot = null; }
    else if (L <= step) { s.x = tx; s.y = ty; if (s.leg === 1) duelHitShield(); else duelHitKing(); }
    else { s.x += (tx - s.x) / L * step; s.y += (ty - s.y) / L * step; trails.push({ x: s.x, y: s.y, t: 0.4, c: s.col, r: 7 }); }
  }
  if (d.phase === "intro") { if (d.pt > 2.7) duelAsk(); }
  else if (d.phase === "ask" || d.phase === "fix") { if (!d.fix && !d.come && d.pt > 0.85) { d.come = true; d.hop = 0.45; p("carddraw", 0.4); } d.taunt -= dt; if (d.taunt <= 0) { d.taunt = 2.8; d.hop = 0.45; if (++d.kin % 2) pop(g.kx - 60, g.ky - g.kh * 0.36, ["호호호!", "골라 봐!", "어렵지?"][(d.kin >> 1) % 3], "#ffffff", 26, 1.2); } }
  else if (d.phase === "good") {
    if (d.back) {   // 되받아치기: 대왕이 던지고 → 썰매가 받아쳐 → 대왕이 맞는다
      if (!d.ball && !d.thrown && d.pt > 0.85) { d.thrown = true; d.throwT = 0.4; d.ball = { x: g.kx - 90, y: g.ky - 70, k: 0 }; p("throwit", 0.4, { rate: 0.8 }); }
      if (d.ball) { const b = d.ball, kx = g.kx - 60, ky = g.ky - 60, sx = sleigh.x + 90, sy = sleigh.y - 10; b.k += dt / (b.hit ? 0.3 : 0.45); const e = b.hit ? 1 - b.k : b.k; b.x = kx + (sx - kx) * e; b.y = ky + (sy - ky) * e - Math.sin(clamp(e, 0, 1) * Math.PI) * (b.hit ? 20 : 80);
        if (b.k >= 1 && !b.hit) { b.hit = true; b.k = 0; p("bat", 0.6); sleigh.cheer = 0.6; ring(sx, sy, "#8fe3ff", 90); pop(sleigh.x + 40, sleigh.y + 130, "받아쳤다!", "#8fe3ff", 34, 1); if (!noMotion) slow = 0.15; }
        else if (b.k >= 1) { d.ball = null; d.bonus += 2; d.dizzy = true; d.hit = 0.5; d.face = 1.6; shake = 0.2; p("hitbig", 0.5); p("star", 0.45, { at: 0.1 }); burst(kx, ky, noMotion ? 10 : 24, ["#ffffff", "#8fe3ff", "#ffd84a"], 380, 0.9, 8, true); pop(g.kx - 30, g.ky - g.kh * 0.3, "어질어질~ ⭐+2", "#ffd84a", 34, 1.2); } }
    }
    if (d.pt > (d.back ? 2.9 : 1.7)) { d.thrown = false; duelAsk(); }
  }
  else if (d.phase === "fixed") { if (d.pt > 1) duelAsk(); }
  else if (d.phase === "bad") {   // 대왕의 눈덩이 한 방(선물은 더 잃지 않는다) + 정답 방패가 빛난다
    if (!d.ball && !d.thrown && d.pt > 0.2) { d.thrown = true; d.throwT = 0.4; d.ball = { x: g.kx - 90, y: g.ky - 70, x0: g.kx - 90, y0: g.ky - 70, k: 0 }; p("throwit", 0.4, { rate: 0.8 }); }
    if (d.ball) { const b = d.ball; b.k += dt / 0.5; b.x = b.x0 + (sleigh.x + 40 - b.x0) * b.k; b.y = b.y0 + (sleigh.y - b.y0) * b.k - Math.sin(Math.min(1, b.k) * Math.PI) * 90;
      if (b.k >= 1) { d.ball = null; sleigh.stun = 0.7; shake = 0.25; sfx.hit(); burst(sleigh.x + 40, sleigh.y, 18, ["#ffffff", "#dfefff"], 240, 0.6, 7); pop(sleigh.x + 20, sleigh.y + 140, "철퍼덕!", "#ffffff", 32, 0.9); } }
    if (d.pt > (K.id === "taeo" ? 1.3 : 1.1)) { d.thrown = false; d.fix = true; d.taunt = 2.8; duelPhase("fix"); }   // 정답 방패를 직접 톡 해야 다음 문제
  }
  else if (d.pt > (d.won ? 3.2 : 2.2)) finishDuel();
}
const revealCard = () => ({ rv: reveal, list: [reveal.ok ? "✅ " : "💡 정답: ", reveal.a, { t: reveal.n, c: reveal.ok ? "#138a3a" : "#d9600a" }, reveal.b] });
function duelCard() { if (reveal) return revealCard(); return D && D.q && D.phase !== "intro" && D.phase !== "win" && D.phase !== "lose" ? D.q : null; }
function drawDuel() {
  const g = duelGeo(), d = D, im = (d.face > 0 || d.phase === "win") && ok(IMG.king_hit) ? IMG.king_hit : ok(IMG.king) ? IMG.king : IMG.boss, sp = IMG.shield, angry = d.hp <= 2 && d.phase !== "win";
  // 대왕
  const enter = d.phase === "intro" ? Math.max(0, 1 - d.pt / 0.9) ** 2 : 0, hop = Math.sin(Math.min(1, d.hop / 0.45) * Math.PI) * 26, sq = d.hit > 0 ? Math.sin(d.hit / 0.5 * Math.PI) * 0.16 : Math.sin(d.t * 3) * 0.015;
  let kx = g.kx + enter * 520 + (d.hit > 0 ? d.hit * 70 : 0) - Math.sin(Math.min(1, d.throwT / 0.4) * Math.PI) * 40, ky = g.ky - hop;
  ctx.save();
  if (d.phase === "win") { const k = d.pt; kx -= k * 90; ky += -430 * k + 420 * k * k; ctx.globalAlpha = clamp(2.4 - k, 0, 1); }
  if (d.phase === "lose") kx += Math.max(0, d.pt - 0.5) ** 2 * 420;
  const kw = ok(im) ? g.kh * im.naturalWidth / im.naturalHeight : g.kh;
  ctx.fillStyle = "rgba(20,40,90,.28)"; ctx.beginPath(); ctx.ellipse(kx, g.ky + g.kh * 0.48, kw * 0.36, 16, 0, 0, 7); ctx.fill();
  if (angry) { ctx.fillStyle = "rgba(255,70,90," + (0.16 + 0.08 * Math.sin(d.t * 8)) + ")"; ctx.beginPath(); ctx.arc(kx, ky, g.kh * 0.52, 0, 7); ctx.fill(); }
  ctx.translate(kx + (angry && !noMotion ? Math.sin(d.t * 40) * 2 : 0), ky + g.kh / 2); if (d.phase === "win" && !noMotion) ctx.rotate(d.pt * 5); ctx.scale(1 + sq, 1 - sq);
  if (ok(im)) { ctx.drawImage(im, -kw / 2, -g.kh, kw, g.kh); if (d.hit > 0.36) { ctx.globalCompositeOperation = "lighter"; ctx.drawImage(im, -kw / 2, -g.kh, kw, g.kh); } }
  ctx.restore();
  if (d.phase !== "win" && d.phase !== "lose" && d.phase !== "intro") { ctx.fillStyle = "rgba(20,14,60,.72)"; rr(g.kx - d.max * 19 - 14, g.ky - g.kh / 2 - 32, d.max * 38 + 28, 42, 21); ctx.fill(); const hi = IMG.ic_love; ctx.font = "28px 'Apple Color Emoji','Segoe UI Emoji',sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#ffffff";
    for (let i = 0; i < d.max; i++) { const on = i < d.hp, x = g.kx + (i - (d.max - 1) / 2) * 38, y = g.ky - g.kh / 2 - 11; if (!ok(hi)) { ctx.fillText(on ? "❤️" : "🤍", x, y); continue; } ctx.save(); if (!on) { ctx.globalAlpha = 0.4; ctx.filter = "grayscale(1) brightness(3)"; } ctx.drawImage(hi, x - 16, y - 16, 32, 32); ctx.restore(); } }
  // 방패
  if (W < 700) { ctx.fillStyle = "rgba(20,40,90,.22)"; ctx.beginPath(); ctx.ellipse(sleigh.x + 10, sleigh.y + 92, 118, 12, 0, 0, 7); ctx.fill(); }   // 좁은 화면: 눈밭 위 썰매 그림자
  if (d.phase === "win" || d.phase === "lose") return;
  const w = g.h * 1.3, aimI = d.shot ? d.shot.aim : d.aim;
  if ((d.fix ? d.phase === "fix" && !d.shot : d.phase === "ask" && d.pt > DUEL_IN) && d.sh[d.aim]) {
    const s = d.sh[d.aim], x0 = sleigh.x + 215, x1 = g.hx + s.dx - w / 2 - 14, y = sleigh.y + (s.y - sleigh.y) * 0.5, fl = noMotion ? 0 : clock * 2 % 1;   // 겨냥 눈덩이 줄(배달과 같은 모양)
    for (let x = x0 + fl * 30, i = 0; x < x1; x += 30, i++) { const z = 14 + 8 * clamp((x - x0) / Math.max(1, x1 - x0), 0, 1); ctx.globalAlpha = i ? 1 : fl; if (ok(IMG.ic_ball)) ctx.drawImage(IMG.ic_ball, x - z / 2, y - z / 2, z, z); else { ctx.fillStyle = "rgba(255,255,255,.75)"; ctx.beginPath(); ctx.arc(x, y, 4.5, 0, 7); ctx.fill(); } }
    ctx.globalAlpha = 1;
  }
  d.sh.forEach((s, i) => {
    if (s.broken) return;
    const k = d.phase === "ask" ? clamp((d.pt - 0.85 - s.slot * 0.14) / 0.22, 0, 1) : 1; if (k <= 0) return;
    const on = i === aimI && (d.phase === "ask" || d.phase === "fly" || d.phase === "fix"), gl = s.glow > 0 && (d.phase === "bad" || d.fix), dim = d.phase === "good" || ((d.phase === "bad" || d.fix) && !gl);
    const x = g.kx + (g.hx + s.dx - g.kx) * k + (s.shake > 0 ? Math.sin(s.shake * 70) * 9 : 0), y = s.y + Math.sin(d.t * 2.2 + i * 2) * 3, z = (0.3 + 0.7 * k) * (s.sm || 1) * (on ? 1.08 : gl ? 1.08 + Math.sin(d.t * 12) * 0.04 : 1);
    ctx.save(); ctx.translate(x, y); ctx.scale(z, z); ctx.globalAlpha = dim ? 0.45 : 1;
    const lit = on && !gl;
    if (lit || W < 700) { ctx.fillStyle = lit ? "rgba(10,24,80,.34)" : "rgba(20,40,90,.22)"; ctx.beginPath(); ctx.ellipse(0, g.h * 0.5, w * 0.4, g.h * 0.1, 0, 0, 7); ctx.fill(); }
    if (ok(sp) && (gl || (lit && W < 700))) halo("sp", sp, -w / 2, -g.h / 2, w, g.h, gl ? "#ffd84a" : "#ffffff", gl ? 34 : 26);   // 정답 = 금빛 테, 휴대폰에서 고른 방패 = 흰 테
    else if (gl) { ctx.strokeStyle = "#ffd84a"; ctx.lineWidth = 14; rr(-w / 2 + 4, -g.h / 2 + 4, w - 8, g.h - 8, 26); ctx.stroke(); }
    if (ok(sp)) { ctx.drawImage(sp, -w / 2, -g.h / 2, w, g.h); if (lit) { ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha *= 0.32; ctx.drawImage(sp, -w / 2, -g.h / 2, w, g.h); ctx.restore(); } } else { ctx.fillStyle = "#d8f0ff"; ctx.strokeStyle = "#5aa6e8"; ctx.lineWidth = 6; rr(-w / 2 + 4, -g.h / 2 + 4, w - 8, g.h - 8, 26); ctx.fill(); ctx.stroke(); }
    const t = String(s.num); ctx.font = "900 " + Math.round(g.h * (t.length > 3 ? 0.32 : t.length > 2 ? 0.4 : 0.5)) + "px PlayNunito, PlayRound, 'Pretendard Variable', system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round"; ctx.lineWidth = 9; ctx.strokeStyle = "#ffffff"; ctx.strokeText(t, 0, 4); ctx.fillStyle = "#14266b"; ctx.fillText(t, 0, 4);
    ctx.restore();
  });
  if (d.shot) drawGift(d.shot.x, d.shot.y, d.shot.rot, d.shot.col, 2.4);
  if (d.ball) { ctx.fillStyle = "#ffffff"; ctx.strokeStyle = "#3f78d0"; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(d.ball.x, d.ball.y, 32, 0, 7); ctx.fill(); ctx.stroke(); }
  if (duelHint && d.phase === "ask" && d.pt > DUEL_IN) {   // 처음 한 번: 손가락이 위아래 → 톡
    const k = d.t % 2.6, fx = sleigh.x + 60, fy = sleigh.y + 96 + (k < 1.6 ? Math.sin(k / 1.6 * Math.PI * 2) * 46 : 0);
    drawHand(fx, fy, 76); txt(k < 1.6 ? "위아래로 방패 고르기" : "톡! 던지기", fx, fy + 54, 24, "#ffffff");
  }
  if (d.phase === "fix" && !d.shot && d.pt > 0.5) { const s = d.sh.find(o => o.num === d.q.answer); if (s) drawHand(g.hx + s.dx + w * 0.3, s.y + g.h * 0.42 + (noMotion ? 0 : Math.abs(Math.sin(d.t * 5)) * 12), 76); }
}
// 트리 그림 한 벌: 첫 화면 작은 트리·큰 트리, 트리 보기, 결과 화면이 같이 쓴다. fly = 방금 받은 장식(크게 나타나 자리로 날아가 걸린다)
// 완성 뒤 쌓이는 선물 상자 자리(%): 아랫줄 6개 → 윗줄 5개. 그 뒤로는 글자의 수만 늘어난다
const GIFT_AT = [[25, 92], [75, 92], [8, 92], [92, 92], [42, 92], [58, 92], [17, 81], [83, 81], [33, 81], [67, 81], [50, 81]], GIFT_COL = ["red", "blue", "gold", "green", "purple"];
const giftImg = '<img class="oimg" src="art/gift_red.webp?v=8" alt="선물 상자">';
const giftsHtml = (n, fly) => GIFT_AT.slice(0, n).map(([x, y], i) => ({ y, h: '<img class="torn' + (fly && i === Math.min(n, GIFT_AT.length) - 1 ? " fly" : "") + '" style="left:' + x + "%;top:" + y + "%;width:18%;--dx:" + (50 - x) + ";--dy:" + (45 - y) + '" src="art/gift_' + GIFT_COL[i % 5] + '.webp?v=8" alt="">' })).sort((a, b) => a.y - b.y).map(o => o.h).join("");   // 윗줄이 뒤에 오게
const treeHtml = (t, fly = -1, flyGift = false) => '<span class="tree' + (t.orn.length >= ORN.length ? " full" : "") + '"><img class="tbase" src="art/tree.webp?v=8" alt="">' + t.orn.map(i => '<img class="torn' + (i === fly ? " fly" : "") + '" style="left:' + ORN[i].x + "%;top:" + ORN[i].y + "%;width:" + ORN[i].w + "%;--dx:" + (50 - ORN[i].x) + ";--dy:" + (45 - ORN[i].y) + '" src="art/orn' + i + '.webp?v=8" alt="">').join("") + giftsHtml(giftsOf(t), flyGift) + "</span>";
const ornImg = (i, cls = "") => '<img class="oimg ' + cls + '" src="art/orn' + i + '.webp?v=8" alt="' + (cls ? "" : ORN[i].name) + '">';
const nextPower = n => { const k = Object.keys(POWERS).map(Number).find(x => x > n); return k ? { n: k, ...POWERS[k] } : null; };
function paintTree() {
  const t = myTree(), n = t.orn.length, can = canGet(t, dayOf()), nx = nextOrn(t), html = treeHtml(t), gn = giftsOf(t), more = canGift(t, dayOf()), cnt = gn ? pic("gift_red") + " " + gn : n + "/7";
  $("treeBtn").innerHTML = html + "<b>" + cnt + "</b>"; $("bigTree").innerHTML = html + "<b>" + KIDS[kid].name + "의 트리 " + cnt + "</b>";
  $("duelNew").hidden = !can && !more; $("duelNew").textContent = n ? "오늘!" : "NEW";
  $("duelSay").innerHTML = can ? "오늘의 장식을 되찾자!" : more ? "오늘의 선물을 되찾자!" : nx < 0 ? "내일 선물 상자 " + giftImg : "내일 장식 " + ornImg(nx, "shade");
}
function paintTreeView() {
  const t = myTree(), n = t.orn.length, can = canGet(t, dayOf()), nx = nextOrn(t), pw = nextPower(n), gn = giftsOf(t), more = canGift(t, dayOf());
  $("tvTitle").innerHTML = pic("tree") + " " + KIDS[kid].name + "의 트리 " + n + "/7"; $("tvTree").innerHTML = treeHtml(t);
  $("tvList").innerHTML = ORN.map((o, i) => { const own = t.orn.includes(i), P = POWERS[i + 1]; return '<span class="tvit' + (own ? " on" : i === nx ? " next" : "") + '">' + ornImg(i, own ? "" : "shade") + "<small>" + (P ? em(P.ic) + " " + P.name : own ? o.name : "?") + "</small></span>"; }).join("");
  $("tvSay").innerHTML = nx < 0 ? (gn ? "트리 아래 선물 상자 " + gn + "개! " : "트리 완성! ") + (more ? "대왕을 이기면 오늘의 선물 상자가 하나 쌓여요." : "내일 또 하나 쌓아요!") : can ? "눈사람 대왕을 이기면 장식 하나를 되찾아요. 하루에 하나씩!" : "오늘 장식은 받았어요. 내일 또 하나!" + (pw ? " " + pw.n + "개가 되면 " + em(pw.ic) + " " + pw.name : "");
  $("tvGo").innerHTML = pic("ic_king") + (can || more ? " 겨루기!" : " 또 겨루기");
}
function duelResult(d) {
  const t = myTree(), n = t.orn.length, nx = nextOrn(t), can = canGet(t, dayOf()), got = d.orn >= 0, P = got && POWERS[n], pw = nextPower(n), more = canGift(t, dayOf());
  $("rTitle").innerHTML = got ? (n >= ORN.length ? "트리 완성! " + pic("ic_star5") : ORN[d.orn].name + josa(ORN[d.orn].name) + " 되찾았다!") : d.gift ? "선물 상자를 되찾았다! " + pic("gift_red") : d.won ? "대왕을 이겼다! " + pic("gift_gold") : "아까워요! " + pic("ic_king");
  $("rStars").innerHTML = d.won ? '<span class="rtree">' + treeHtml(t, d.orn, d.gift) + "</span>" : '<span class="rkeep"><img class="rking" src="art/king.webp?v=8" alt="">' + (can ? ornImg(nx) : more ? giftImg : "") + "</span>";
  const tomorrow = nx < 0 ? '<br><span class="rtom">내일은 선물 상자 ' + giftImg + "</span>" : '<br><span class="rtom">내일의 장식 ' + ornImg(nx, "shade") + "</span>";
  $("rLine").innerHTML = '<span class="rduel">정답 ' + d.right + " / " + d.asked + '</span> <span class="rcoin">' + pic("ic_coin") + " +" + d.earn + "</span>" +
    (P && n < ORN.length ? '<br><b class="rchap">' + em(P.ic) + " " + P.name + (n === 3 ? ": 2번 연속 맞히면 눈덩이를 받아쳐요!" : josa(P.name) + " 얻었어요!") + "</b>" + ((n === 1 && !iceOn("trail")) || (n === 5 && !iceOn("sleigh")) ? '<br><small class="rnext">썰매 꾸미기에서 낄 수 있어요</small>' : "") : got && n >= ORN.length ? '<br><b class="rchap">장식 7개를 모두 되찾았어요!</b>' : got && pw ? '<br><small class="rnext">트리 ' + n + "/7 · " + pw.n + "개가 되면 " + em(pw.ic) + " " + pw.name + "</small>" : d.gift ? '<br><b class="rchap">트리 아래 선물 상자 ' + giftsOf(t) + "개!</b>" : "") +
    (d.won ? tomorrow : '<br><small class="rnext">대왕 체력이 ' + d.hp + "칸 남았어요!" + (can ? " 오늘의 장식을 되찾아 오자!" : more ? " 오늘의 선물을 되찾아 오자!" : "") + "</small>");
  if (got || d.gift) { p("unlock", 0.55, { at: 0.5 }); p("sparkle", 0.5, { at: noMotion ? 0.6 : 1.7 }); if (got && n >= ORN.length) { p("fanfare", 0.5, { at: 1.9 }); [0.2, 0.8, 0.14, 0.86, 0.5].forEach((k, i) => later(0.6 + i * 0.45, () => { if (mode === "result") firework(W * k, rnd(110, 260), 0.3); })); } }
}
function finishDuel() {
  const d = D; mode = "result"; sleigh.cheer = d.won ? 1e9 : 0; duelMusic(); touch = duelTouch = null; pops = []; combo = 0; sfx.end(d.won ? 3 : 0, null);
  $("hud").hidden = true; $("hScore").hidden = false; $("throwBtn").hidden = true; $("result").classList.toggle("duel", true); $("result").hidden = false; $("nextBtn").hidden = true;
  duelResult(d);
  $("againBtn").classList.remove("alt"); $("againBtn").classList.toggle("pulse", !d.won); $("againBtn").textContent = d.won ? "한 번 더 ↻" : "다시 도전 ↻";
}
// 조작: 끌면 가까운 방패로, 톡 = 던지기. 방패를 바로 톡 누르면 그 방패를 겨냥해 던진다(손가락 실수가 오답이 되지 않게)
const duelNear = y => { let b = 0; D.sh.forEach((s, i) => { if (Math.abs(s.y - y) < Math.abs(D.sh[b].y - y)) b = i; }); return b; };
const duelAimTo = i => { if (i !== D.aim && D.sh[i]) { D.aim = i; duelHint = false; p("tap", 0.35, { rate: 1.3 }); } };
cv.addEventListener("pointerdown", e => { if (mode !== "duel" || duelTouch || !D.sh.length || (D.phase !== "ask" && D.phase !== "fix")) return; duelTouch = { ph: D.phase, id: e.pointerId, x: e.clientX, y: e.clientY, sy: D.sh[D.aim].y, q: D.q, moved: false }; });
cv.addEventListener("pointermove", e => { const t = duelTouch; if (mode !== "duel" || !t || e.pointerId !== t.id || t.q !== D.q || t.ph !== D.phase || !duelOpen() || D.want) return; const dy = e.clientY - t.y; if (Math.abs(dy) > 14) t.moved = true; if (t.moved) duelAimTo(duelNear(t.sy + dy / S * 1.3)); });
cv.addEventListener("pointerup", e => { const t = duelTouch; if (!t || e.pointerId !== t.id) return; duelTouch = null; if (mode !== "duel" || t.moved || t.q !== D.q || t.ph !== D.phase || !duelOpen() || D.want) return;
  const g = duelGeo(), x = e.clientX / S, y = e.clientY / S, i = D.sh.findIndex(s => Math.abs(x - g.hx - s.dx) < g.h * 0.72 && Math.abs(y - s.y) < g.h * 0.55); if (i >= 0) duelAimTo(i); duelThrow(); });
cv.addEventListener("pointercancel", () => { duelTouch = null; });
addEventListener("keydown", e => { if (mode !== "duel" || !D.sh.length || !duelOpen() || D.want) return; if (e.code === "Space") { e.preventDefault(); duelThrow(); } const st = e.code === "ArrowUp" ? -1 : e.code === "ArrowDown" ? 1 : 0; if (st) duelAimTo(D.sh.findIndex(s => s.slot === clamp(D.sh[D.aim].slot + st, 0, D.sh.length - 1))); });
$("duelBtn").addEventListener("click", () => startDuel($("title")));
const openTree = () => { if (leaving) return; ui("press"); paintTreeView(); $("title").hidden = true; $("treeView").hidden = false; };
$("treeBtn").addEventListener("click", openTree); $("bigTree").addEventListener("click", openTree);
$("tvGo").addEventListener("click", () => startDuel($("treeView")));
$("tvClose").addEventListener("click", () => { ui("press"); toTitle(); });
document.addEventListener("visibilitychange", () => { if (!document.hidden && mode === "title") paintTree(); });   // 밤새 켜 두었다가 다시 보면 새날 장식으로

let last = performance.now();
function frame(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; update(dt); draw(); requestAnimationFrame(frame); }
pick = maxOpen(); toTitle(); requestAnimationFrame(frame);
if (QA) window.__sleigh = { duel: { start: () => begin("duel"), throw: duelThrow, aim: i => { if (D) D.aim = i; }, tick: (dt, n = 1) => { for (let i = 0; i < n; i++) update(dt); }, get d() { return D; } }, begin, start, throwGift, step: (dt, n = 1) => { for (let i = 0; i < n; i++) update(dt); draw(); }, q: () => curQ(), get s() { return { mode, delivered, sack, night, coins: coins(), score: Math.round(score), tree: treeGifts, houses: houses.length, plaza: !!plaza, boss: boss ? boss.phase + ":" + boss.hp : (bossDone ? "done" : "-"), fever: fever > 0, x2: fever, combo, dash: dashOn() && !busy, y: Math.round(sleigh.y) }; }, boss: () => boss, houses: () => houses, sleigh, setKid: i => { kid = i; K = KIDS[i]; }, item: k => { items.push({ x: sleigh.x + 20, y: sleigh.y, t: 0, kind: k }); }, cloud: () => clouds.push({ x: sleigh.x + 30, y: sleigh.y, t: 0, vy: 0 }), speed, margin, aim: () => { const h = predict().hit; return h === "tree" ? "tree" : isGood(h) ? "good:" + h.name : lit(h) ? "wrong" : ""; } };
