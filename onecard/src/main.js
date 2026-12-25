// 원카드: 화면·애니메이션·차례 진행. 규칙과 컴퓨터 생각은 rules.js(순수 모듈)에 있다.
import * as R from "./rules.js";
import * as Save from "./save.js?v=2";
import { cardEl, backEl, MASCOT, poseSrc, FACE, FACE_NAME, ico } from "./cards.js?v=6";
// 테마 바탕 그림(뮤즈) 미리 받아 두기: 테마를 바꿀 때 깜빡이지 않게
const BG_PRELOAD = id => { const i = new Image(); i.src = `art/bg/${id}.webp`; };
import { sfx, unlock as audioUnlock, setMuted, music, musicRate, musicState } from "./sfx.js?v=4";
const CALM = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches; // 움직임 줄이기: 잔상 없음
import * as P from "./progress.js?v=1";

const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const params = new URLSearchParams(location.search);
const SPEED = Math.min(20, Math.max(0.2, Number(params.get("speed")) || 1)); // 점검용으로만 빠르게
let rng = params.get("seed") ? R.mulberry32(Number(params.get("seed"))) : Math.random;

const S = Save.load();
const KIDS = {
  jaei: { name: "재이", level: "normal", hand: 7, img: "art/jaei.webp" },
  taeo: { name: "태오", level: "easy", hand: 5, img: "art/taeo.webp" },
};
const OPP = [null, { name: "아빠", img: "art/appa.webp" }, { name: "엄마", img: "art/eomma.webp" }];
// 스티커 = 게임 속 그림(모양 친구 포즈·카드배틀 얼굴)을 동그란 배지로 — 시스템 이모지 대신
// 앨범 순서: 모양 친구 8장 먼저 → 카드배틀 얼굴 16장(이길 때마다 새 스티커, 24승까지 겹치지 않음)
const ST_MASCOT = ["heart-2", "gem-2", "bolt-2", "clover-2", "heart-4", "gem-4", "bolt-4", "clover-4"];
const ST_FACE = ["cinderella", "sunwukong", "sejong", "zeus", "mermaid", "guanyu", "yisunshin", "athena", "pinocchio", "nezha", "jangyeongsil", "apollo", "genie", "honggildong", "yugwansun", "heracles"].map(x => "jt2/" + x);
const STICKERS = [...ST_MASCOT, ...ST_FACE];
// 앨범 띠: 가진 스티커를 묶음별로(친구 | 얼굴), 이번에 새로 받은 건 NEW + 반짝
function albumHTML(n, newIdx) {
  const own = Math.min(n, STICKERS.length);
  const part = (from, to) => { let s = ""; for (let i = from; i < Math.min(own, to); i++) s += i === newIdx ? `<span class="stk-new">${stickerHTML(i, "stk new-st")}<b>NEW</b></span>` : stickerHTML(i); return s; };
  const a = part(0, ST_MASCOT.length), b = part(ST_MASCOT.length, STICKERS.length);
  return `<span class="album">${a ? `<span class="al-set">${a}</span>` : ""}${b ? `<span class="al-set face">${b}</span>` : ""}</span>`;
}
const stickerHTML = (i, cls = "stk") => {
  const id = STICKERS[i % STICKERS.length];
  return `<i class="${cls}${id.startsWith("jt2/") ? " face" : ""}" style="background-image:url('art/${id}.webp')"></i>`;
};

// 버튼은 "그 버튼 위에서 눌렀다 뗀" 손가락만 받는다. 카드를 누르는 순간 뜬 창(모양 고르기·결과)의 버튼이
// 같은 손가락의 뒤늦은 click으로 눌리는 일(유령 클릭)을 막는다. 터치 포인터는 처음 누른 요소에 묶여 있다.
function onTap(el, fn) {
  let armed = false;
  el.addEventListener("pointerdown", () => { armed = true; });
  el.addEventListener("pointerup", e => { if (armed) { armed = false; fn(e); } });
  el.addEventListener("pointercancel", () => { armed = false; });
  el.addEventListener("click", e => { if (e.detail === 0) fn(e); }); // 키보드
}

// ---------- 소리 ----------
function applySound() {
  setMuted(!S.sound);
  $$(".sound-btn").forEach(b => { b.innerHTML = ico(S.sound ? "sound-on" : "sound-off"); });
}
$$(".sound-btn").forEach(b => onTap(b, () => { S.sound = !S.sound; Save.save(S); applySound(); }));
document.addEventListener("pointerdown", audioUnlock, { capture: true, passive: true });
applySound();

// ---------- 시간: 판이 바뀌면(gen) 예약된 일은 모두 무시한다 ----------
let gen = 0;
const timers = new Set();
function later(ms, fn) {
  const g = gen;
  const id = setTimeout(() => { timers.delete(id); if (g === gen) fn(); }, ms / SPEED);
  timers.add(id);
  return id;
}
const wait = ms => new Promise(res => later(ms, res));
function cancel(id) { if (id) { clearTimeout(id); timers.delete(id); } }
function stopAll() { gen++; timers.forEach(clearTimeout); timers.clear(); }

// ---------- 화면 ----------
let homeAt = -1e9; // 게임에서 첫 화면으로 돌아온 때
let enterT = 0;
function show(id) {
  if (id === "home" && !$("#game").hidden) homeAt = performance.now();
  // 들어오는 화면만 0.28초 떠오른다(그동안은 안 눌린다). 나가는 쪽은 바로 숨김 — 두 화면이 겹치지 않게
  const el = $("#" + id), other = $(id === "home" ? "#game" : "#home");
  if (el.hidden) {
    clearTimeout(enterT);
    other.classList.remove("enter"); el.classList.add("enter");
    enterT = setTimeout(() => el.classList.remove("enter"), 300);
  }
  ["home", "game"].forEach(s => { $("#" + s).hidden = s !== id; });
  ["suitPick", "result", "oneCard", "themePick"].forEach(s => { $("#" + s).hidden = true; });
  const ce = $("#cele"); if (ce) ce.hidden = true;
  $("#burst").hidden = true;
  $("#game").classList.remove("veiled", "myone", "noinfo", "fell");
  hidePointer();
  // 배경음악은 판 안에서만(첫 화면은 조용히). 긴장 표시·멈춤 자세·단추 잠금은 화면을 바꿀 때 모두 푼다.
  music(id === "game" ? 1 : 0);
  musicRate(1, 0.1);
  $("#game").classList.remove("tense", "oneup", "shout", "cheering");
  $("#pile").classList.remove("hold");
  $("#result").classList.remove("lock");
  if (id === "home") renderHome();
}

// ---------- 테마(탁자·카드 뒷면) ----------
const DECO = {
  night: ["✦", "☾", "★", "✧", "★", "✦"],
  sea: ["🐠", "🫧", "🐙", "🐚", "🫧", "🐬"],
  forest: ["🌳", "🍄", "🌼", "🦋", "🌷", "🐞"],
  candy: ["🍭", "🍬", "🧁", "🍩", "🍓", "🍪"],
  space: ["🪐", "🚀", "🌟", "🛸", "☄️", "🌙"],
  rainbow: ["🌈", "🏰", "🦄", "☁️", "💖", "⭐"],
};
const DECO_POS = [[3, 14], [93, 13], [2, 46], [95, 44], [24, 5], [74, 5]];
function applyTheme(kid) {
  const k = kid || S.last || "jaei";
  let id = S.theme[k];
  if (!P.unlocked(S.stars[k], id)) id = "night";
  document.body.dataset.theme = id;
  BG_PRELOAD(id);
  for (const scr of ["#home", "#game"]) {
    let d = $(scr + " > .theme-deco");
    if (!d) { d = document.createElement("div"); d.className = "theme-deco"; d.setAttribute("aria-hidden", "true"); $(scr).prepend(d); }
    d.innerHTML = (DECO[id] || DECO.night).map((e, i) => `<i style="left:${DECO_POS[i][0]}%;top:${DECO_POS[i][1]}%;--d:${i * .7}s">${e}</i>`).join("");
  }
}

// ---------- 첫 화면 ----------
// 오늘의 도전 → 아이콘 그림
const DAY_ICO = { win: "trophy", seven: "shuffle", face: "crown", one: "sound-on", play: "cards", drawplay: "cards", streak: "fire" };
function stickerRow(n, max) {
  const shown = Math.min(n, max);
  let s = "";
  for (let i = n - shown; i < n; i++) s += stickerHTML(i);
  return s;
}
function renderHome() {
  const ch = P.rollDaily(S); // 날이 바뀌었으면 먼저 새 도전으로
  $$(".kid-card").forEach(c => {
    c.classList.toggle("on", c.dataset.kid === S.last);
    const k = c.dataset.kid, w = S.wins[k], d = S.daily[k];
    // 오늘의 도전 진행은 각자 카드에(과녁 0/1), 위 도전 줄은 한 줄로 짧게
    const kd = `<i class="kd${d.done ? " ok" : ""}">${ico("target")}${d.done ? "✓" : `${d.n}/${ch.goal[k]}`}</i>`;
    c.querySelector(".stickers").innerHTML = (w ? `<em>${ico("trophy")} ${w}승</em><span>${stickerRow(w, 4)}</span>` : `<em>첫 승리 도전!</em>`) + kd;
    c.querySelector(".kstar").innerHTML = starBar(k);
  });
  $$(".opp-btn").forEach(b => b.classList.toggle("on", Number(b.dataset.opp) === S.opp));
  // 오늘의 도전 = 큰 그림 카드(그림 하나 + 짧은 글 + 보상)
  $("#daily").innerHTML = `<span class="d-icon" aria-hidden="true">${ico(DAY_ICO[ch.id])}</span><span class="d-txt"><span class="d-tag">${ico("target")} 오늘의 도전</span><b>${ch.text}</b></span><small class="d-rew">+${P.STAR.daily}${ico("star")}</small>`;
  applyTheme(S.last);
}
// 별 막대: 다음 테마 선물까지
function starBar(k) {
  const s = S.stars[k], nx = P.nextGift(s);
  if (!nx) return `<span class="sb-top">${ico("star")} ${s}</span><span class="sb-done">${ico("trophy")}</span>`;
  return `<span class="sb-top">${ico("star")}${s}</span><span class="sb-bar" title="${nx.theme.name}까지 별 ${nx.left}개"><i style="width:${Math.round(nx.frac * 100)}%"></i></span><span class="sb-next" title="별 ${nx.left}개 더 → ${nx.theme.name}">${ico("gift")}<i class="th-thumb" style="background-image:url('art/bg/${nx.theme.id}.webp')"></i></span>`;
}
// 누르는 순간 그 칸에 금빛 테(시작은 전처럼 손을 뗄 때 바로), 밀고 나가면 원래 칸으로
const markKid = k => $$(".kid-card").forEach(c => c.classList.toggle("on", c.dataset.kid === k));
$$(".kid-card").forEach(c => {
  c.addEventListener("pointerdown", () => markKid(c.dataset.kid));
  for (const t of ["pointercancel", "pointerleave"]) c.addEventListener(t, () => markKid(S.last));
  onTap(c, () => { sfx.pop(); startGame(c.dataset.kid); });
});

// 테마 고르기 창
let themeKid = "jaei";
function renderThemePick() {
  $$(".tk-btn").forEach(b => b.classList.toggle("on", b.dataset.kid === themeKid));
  const s = S.stars[themeKid];
  $("#themeStars").innerHTML = `${ico("star")} ${s}`;
  $("#themeGrid").innerHTML = P.THEMES.map(t => {
    const open = s >= t.need, on = S.theme[themeKid] === t.id || (!P.unlocked(s, S.theme[themeKid]) && t.id === "night");
    return `<button type="button" class="th-btn th-${t.id}${open ? "" : " locked"}${on ? " on" : ""}" data-theme="${t.id}">
      <span class="th-wrap"><span class="th-prev"><i class="th-back"></i><em>${t.icon}</em></span>${open ? "" : `<span class="th-lock"><i></i><span>${ico("star")}${t.need}</span></span>`}</span><b>${t.name}</b><small>${open ? (on ? "쓰는 중 ✓" : "열림") : "&nbsp;"}</small></button>`;
  }).join("");
  $$(".th-btn").forEach(b => onTap(b, () => {
    if (b.classList.contains("locked")) { sfx.wrong(); b.classList.remove("shake"); void b.offsetWidth; b.classList.add("shake"); return; }
    sfx.suit(); S.theme[themeKid] = b.dataset.theme; Save.save(S); applyTheme(themeKid); renderThemePick();
  }));
  applyTheme(themeKid);
}
onTap($(".theme-btn"), () => { sfx.tap(); themeKid = S.last || "jaei"; $("#themePick").hidden = false; renderThemePick(); });
$$(".tk-btn").forEach(b => onTap(b, () => { sfx.tap(); themeKid = b.dataset.kid; renderThemePick(); }));
onTap($("#themeClose"), () => { sfx.tap(); $("#themePick").hidden = true; renderHome(); });
$$(".opp-btn").forEach(b => onTap(b, () => { sfx.tap(); S.opp = Number(b.dataset.opp); Save.save(S); renderHome(); }));
(function titleFan() {
  const fan = $("#titleFan");
  [{ id: "H1", s: "H", r: 1 }, { id: "D3", s: "D", r: 3 }, { id: "S7", s: "S", r: 7 }, { id: "C2", s: "C", r: 2 }].forEach((c, i) => {
    const e = cardEl(c);
    e.style.setProperty("--i", i - 1.5);
    fan.appendChild(e);
  });
})();

// ---------- 크기 계산 ----------
const L = { cw: 80, ch: 112, tw: 90, hw: 80, handH: 140, rows: 1 };
function safe() {
  const p = $("#safeProbe") || (() => {
    const d = document.createElement("div");
    d.id = "safeProbe";
    d.style.cssText = "position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)";
    document.body.appendChild(d);
    return d;
  })();
  const cs = getComputedStyle(p);
  return { t: parseFloat(cs.paddingTop) || 0, r: parseFloat(cs.paddingRight) || 0, b: parseFloat(cs.paddingBottom) || 0, l: parseFloat(cs.paddingLeft) || 0 };
}
function layout(nArg) {
  const W = innerWidth, H = innerHeight, sf = safe();
  const portrait = H > W * 1.15;
  const short = !portrait && H < 520; // 휴대폰 가로: 위 줄을 조금 줄이고 카드에 높이를 더 준다
  const top = Math.round(Math.min(110, Math.max(short ? 58 : 64, H * 0.12))); // 상대 카드 부채가 보이게 조금 넉넉히
  const avail = H - sf.t - sf.b - top - (short ? 10 : 18);
  const usableW = W - sf.l - sf.r - 24;
  // 손패 칸 높이는 판 내내 고정(탁자 크기가 흔들리지 않게). 그 안에서 줄 수·카드 크기를 고른다.
  // 세로 화면은 손패를 한 줄 부채로(두 줄이면 위 줄 이름·보석이 가려진다) → 칸도 한 줄 높이만
  // 큰 화면(태블릿)은 카드를 더 크게(최대 손패 176px·탁자 214px) — 빈 여백을 줄인다
  const HW_MAX = 176, TW_MAX = 214;
  // 세로 휴대폰: 가운데 빈 곳까지 손패 칸으로(탁자는 폭이 정하는 크기만 남김) → 카드가 크고 위로 올라온다
  // 휴대폰(세로·가로): 모든 카드가 화면 안에(밀기 없음). 카드 수가 늘면 카드를 줄이고, 세로는 5장부터 두 줄(줄끼리 안 겹침).
  // 낼 카드는 들리고 옆 카드와 한 장만큼 띄워 통째로 보이게, 나머지는 왼쪽 위 숫자·모양(34%)이 보이게 겹친다.
  const strip = portrait || short;
  const twByW = (usableW - 40) / 2.3;
  const handH = portrait ? Math.min(avail * 0.56, Math.max(avail * 0.36, avail - 8 - 96 - twByW * 1.48))
    : Math.min(avail * (short ? 0.555 : 0.52), HW_MAX * 1.4 * 1.74);
  const n = Math.max(1, nArg != null ? nArg : (G ? G.st.hands[0].length : 7));
  let ROWF = 0.48;
  let best = null;
  if (strip) {
    const rows = portrait && n >= 5 ? 2 : 1, per = Math.ceil(n / rows);
    ROWF = 1.22; // 아래 줄이 위 줄을 안 가림(위로 들린 카드 18%까지 여유)
    // 순서는 그대로, 카드마다 적어도 52%(이름표 반 이상)는 보이게 고르게 겹친다. 낼 카드는 옆으로 자리를 더 잡지 않고 위로 들린다.
    const byW = usableW / (1 + 0.52 * (per - 1));
    const byH = handH / (1.4 * (1.26 + ROWF * (rows - 1)));
    best = { rows, hw: Math.max(46, Math.min(HW_MAX, byW, byH)) };
  } else for (let rows = 1; rows <= 3; rows++) {
    const per = Math.ceil(n / rows);
    const byW = usableW / (1 + 0.55 * (per - 1)); // 고르게 겹치고 낼 카드는 위로 들림
    const byH = handH / (1.4 * (1.26 + ROWF * (rows - 1))); // 아래 6% 여유: 카드가 화면 끝에 안 닿게
    const hw = Math.min(HW_MAX, byW, byH);
    if (!best || hw > best.hw * 1.08) best = { rows, hw };
  }
  const { rows, hw } = best;
  L.rowf = ROWF;
  L.strip = strip;
  document.body.classList.toggle("striphand", strip);
  const tableH = avail - handH - 8;
  const infoH = portrait ? 96 : 0;
  const tw = Math.max(44, Math.min(TW_MAX, (tableH - infoH) / (short ? 1.43 : 1.48), portrait ? (usableW - 40) / 2.3 : (usableW - 60) / 3.5));
  Object.assign(L, { tw, hw, handH, rows, top, usableW, portrait });
  const root = document.documentElement.style;
  root.setProperty("--top", top + "px");
  root.setProperty("--tw", tw.toFixed(1) + "px");
  root.setProperty("--hw", hw.toFixed(1) + "px");
  root.setProperty("--hand-h", handH.toFixed(1) + "px");
  root.setProperty("--av", Math.round(Math.min(top - 18, 72)) + "px");
  document.body.classList.toggle("portrait", portrait);
  document.body.classList.toggle("tinyhand", hw < 76); // 손패 카드가 작으면 이름표는 숨기고 보석·숫자만
}
addEventListener("resize", () => { layout(L.lastN); if (G) render(); if (G && G.phase === "one") placeOne(); });
// 손패 띠: 밀면 화살표·손가락 위치를 다시
$("#hand").addEventListener("scroll", () => { updateHandArrows(); placePointerSoon(); }, { passive: true });
for (const [sel, dir] of [["#handL", -1], ["#handR", 1]]) {
  const b = $(sel);
  if (b) onTap(b, () => { const h = $("#hand"); sfx.tap(); try { h.scrollBy({ left: dir * h.clientWidth * 0.7, behavior: "smooth" }); } catch (e) { h.scrollLeft += dir * h.clientWidth * 0.7; } });
}

// ---------- 게임 상태 ----------
let G = null;
const handEls = new Map();
// 반응 배지(4·5·6)와 외침 양옆 친구(2) 그림을 첫 판에 한 번만 미리 받는다(처음 뜰 때 비지 않게)
let posesAsked = false;
function preloadPoses() {
  if (posesAsked) return;
  posesAsked = true;
  for (const s of R.SUITS) for (const n of [2, 4, 5, 6]) new Image().src = poseSrc(s, n);
}

function startGame(kid) {
  stopAll();
  const K = KIDS[kid];
  S.last = kid; Save.save(S);
  G = {
    kid, K, level: K.level, n: S.opp,
    st: R.newGame({ players: 1 + S.opp, handSize: K.hand, rng }),
    phase: "deal", busy: true, hint: false, dealt: null, pileHold: 0, hide: null, oneTimer: 0,
    earn: 0, streak: 0, starsBefore: S.stars[kid], dailyDone: false,
  };
  applyTheme(kid);
  preloadPoses();
  P.rollDaily(S);
  starPill(false);
  G.dealt = G.st.hands.map(() => 0);
  handEls.clear();
  L.lastN = -1;
  $("#hand").innerHTML = "";
  show("game");
  buildOpps();
  layout();
  render();
  deal(gen);
}

async function deal(g) {
  const st = G.st;
  await wait(250);
  for (let k = 0; k < G.K.hand; k++) {
    for (let p = 0; p < st.players; p++) {
      if (g !== gen) return;
      G.dealt[p]++;
      sfx.deal();
      const to = p === 0 ? null : oppRect(p);
      if (to) flyBack(rect($("#deck")), to, 260);
      render();
      await wait(80);
    }
  }
  await wait(250);
  G.dealt = null;
  G.pileShown = true;
  sfx.flick();
  render();
  await wait(350);
  G.busy = false;
  advance();
}

function advance() {
  if (!G) return;
  const st = G.st;
  $("#passBtn").hidden = !(st.turn === 0 && st.drawn);
  render();
  if (st.winner >= 0) return finish();
  if (st.pending) return openOneCard();
  if (st.turn === 0) return startMyTurn();
  G.phase = "ai";
  setStatus(`${OPP[st.turn].name} 차례…`);
  thinking(st.turn);
  later(900, () => aiTurn(st.turn));
}

function startMyTurn() {
  const st = G.st;
  G.phase = "play";
  cancel(G.hintTimer);
  G.hint = G.kid === "taeo" || !!st.drawn || !!G.quickHint;
  // 손가락 안내: 태오는 1.5초 머뭇거리면, 재이는 6초 뒤(반짝 안내와 같이)
  G.pointOK = !!st.drawn || !!G.quickHint; // 벌칙·못 낸 뽑기 뒤에는 손가락을 바로
  G.quickHint = false;
  cancel(G.ptrTimer);
  if (G.kid === "taeo" && !G.pointOK) G.ptrTimer = later(1500, () => { if (G.phase === "play" && G.st.turn === 0) { G.pointOK = true; placePointerSoon(); } });
  if (!G.hint) G.hintTimer = later(6000, () => { if (G.phase === "play" && G.st.turn === 0) { G.hint = true; G.pointOK = true; render(); } });
  sfx.turn();
  render();
  later(330 * SPEED, scrollToHint); // 카드가 자리 잡은 뒤(CSS 0.25초 미끄러짐, 실제 시간) 밀기
}

// ---------- 손가락 안내 ----------
// 손가락이 가리킬 카드 한 장: 뽑은 카드 → 같은 모양·같은 숫자 보통 카드(컴퓨터 '보통'과 같은 생각) → 정말 없을 때만 7
function hintCardId(st) {
  const legal = R.legalCards(st, 0);
  if (!legal.length) return null;
  if (st.drawn) return legal.some(c => c.id === st.drawn) ? st.drawn : null;
  const m = R.aiChoose(st, 0, "normal");
  return m.type === "play" ? m.cardId : legal[0].id;
}
let ptrT = 0;
function hidePointer() { const p = $("#pointer"); if (p) p.hidden = true; clearTimeout(ptrT); }
function placePointerSoon() { clearTimeout(ptrT); ptrT = setTimeout(placePointer, 330 / SPEED); }
function placePointer() {
  const p = $("#pointer");
  // (이기기 직전에는 금빛 딱지 "이거 내면 승리!"가 손가락을 대신한다: 둘이 겹치지 않게)
  if (!G || G.dealt || G.busy || G.phase !== "play" || G.st.turn !== 0 || G.st.winner >= 0 || !G.hint || !G.pointOK || $("#handWrap").classList.contains("win")) { p.hidden = true; return; }
  const st = G.st;
  const id = hintCardId(st);
  let target = id ? handEls.get(id) : null;
  if (!id && !st.drawn && R.canDraw(st)) target = $("#deck");
  if (!target) { p.hidden = true; return; }
  const b = target.getBoundingClientRect();
  p.hidden = false;
  const size = Math.max(40, Math.min(64, b.width * 0.5));
  p.style.fontSize = size + "px";
  // 카드 위에서 아래로 가리킨다: 손끝이 카드 윗변에 닿고(출렁여도) 왼쪽 위 숫자·이름표는 안 가림
  const onCard = target !== $("#deck");
  p.style.left = (b.left + b.width * (onCard ? 0.6 : 0.5) - size / 2) + "px";
  p.style.top = Math.max(4, b.top - size * (onCard ? 1.32 : 1.05)) + "px";
}

// ---------- 그리기 ----------
function rect(e) { const b = e.getBoundingClientRect(); return { left: b.left, top: b.top, width: b.width, height: b.height }; }

function buildOpps() {
  const box = $("#opps");
  box.innerHTML = "";
  box.classList.toggle("two", G.n === 2);
  for (let p = 1; p <= G.n; p++) {
    const o = document.createElement("div");
    o.className = "opp";
    o.dataset.p = p;
    o.innerHTML = `<div class="av"><img src="${OPP[p].img}" alt=""></div>
      <div class="opp-info"><b>${OPP[p].name}</b><div class="mini"></div></div>
      <span class="count"></span><span class="last-tag">1장!</span><div class="bubble" hidden></div>`;
    box.appendChild(o);
  }
}

function render() {
  if (!G) return;
  renderOpps();
  renderTable();
  renderHand();
  placePointerSoon();
  // 누구든 1장 남은 동안: 음악이 조금 빨라지고 탁자 가장자리에 금빛 테가 숨쉰다(풀리면 원래대로)
  const tense = !G.dealt && G.st.winner < 0 && G.st.hands.some(h => h.length === 1);
  if (tense !== !!G.tense) {
    G.tense = tense;
    musicRate(tense ? 1.12 : 1, tense ? 0.4 : 0.6);
    $("#game").classList.toggle("tense", tense);
  }
}

function renderOpps() {
  const st = G.st;
  $$(".opp").forEach(o => {
    const p = Number(o.dataset.p);
    const n = G.dealt ? G.dealt[p] : st.hands[p].length;
    o.classList.toggle("active", !G.dealt && st.winner < 0 && st.turn === p);
    o.classList.toggle("one", n === 1);
    o.querySelector(".count").innerHTML = `<i class="cb" aria-hidden="true"></i>×${n}`;
    o.querySelector(".count").setAttribute("aria-label", `카드 ${n}장`);
    const mini = o.querySelector(".mini");
    const want = Math.min(n, 8);
    while (mini.children.length > want) mini.lastChild.remove();
    while (mini.children.length < want) mini.appendChild(Object.assign(document.createElement("i"), { className: "mb" }));
    // 부채꼴로 펼친 카드 뒷면(장 수가 한눈에)
    Array.from(mini.children).forEach((c, k) => c.style.setProperty("--f", (k - (want - 1) / 2).toFixed(2)));
    mini.style.setProperty("--n", want);
  });
}

function renderTable() {
  const st = G.st;
  const deck = $("#deck");
  const drawable = R.canDraw(st);
  deck.classList.toggle("empty", !drawable);
  $("#deckCount").textContent = st.deck.length;
  const pile = $("#pile");
  pile.innerHTML = "";
  if (G.pileShown) {
    const upto = st.pile.length - G.pileHold;
    for (let i = Math.max(0, upto - 3); i < upto; i++) {
      const c = cardEl(st.pile[i]);
      const h = [...st.pile[i].id].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7);
      c.style.transform = i === upto - 1 ? `rotate(${(h % 7) - 3}deg)` : `rotate(${(h % 21) - 10}deg) translate(${(h % 9) - 4}px, ${(h % 5) - 2}px)`;
      pile.appendChild(c);
      // 맨 위가 7이면 카드 위에 '고른 모양' 큰 도장(♠7이어도 지금은 ♣ — 헷갈리지 않게)
      if (i === upto - 1 && st.pile[i].r === 7 && upto === st.pile.length) {
        const w = document.createElement("div");
        w.className = `wild-pick s-${st.suit}`;
        w.textContent = R.SUIT_SYM[st.suit];
        c.appendChild(w);
      }
    }
  }
  const showSuit = G.pileShown ? st.suit : null;
  const badge = $("#suitBadge");
  badge.hidden = !showSuit;
  if (showSuit) {
    $("#suitSym").textContent = R.SUIT_SYM[showSuit];
    badge.className = `suit-badge s-${showSuit}` + (R.topCard(st).r === 7 ? " wild" : "");
    badge.dataset.suit = showSuit;
    badge.title = MASCOT[showSuit].name;
  }
  const mine = !G.dealt && st.turn === 0 && st.winner < 0 && G.phase === "play";
  const legal = mine ? R.legalCards(st, 0) : [];
  deck.classList.toggle("pulse", mine && !legal.length && !st.drawn && drawable);
  deck.classList.toggle("mine", mine && !st.drawn);
  $("#handWrap").classList.toggle("mine", mine);
  if (mine) {
    const t = R.topCard(st);
    if (st.drawn) setStatus(legal.length ? "뽑은 카드를 낼까?" : "");
    else if (!legal.length) setStatus(`${G.K.name} 차례!\n${L.portrait ? "↑ 카드 뽑기" : "← 카드 뽑기"}`); // 짧게: 덱 쪽을 가리킨다
    else if (G.kid === "taeo") setStatus(`${G.K.name} 차례!\n반짝이는 카드를 내요`);
    else {
      // 글자 대신 그림: 큰 모양 + 작은 카드(숫자) — 5살도 읽게
      setStatus(`${G.K.name} 차례!`);
      $("#status").insertAdjacentHTML("beforeend", `<span class="st-hint"><b class="st-suit s-${st.suit}">${R.SUIT_SYM[st.suit]}</b><small>또는</small><b class="st-card s-${t.s}">${R.rankLabel(t.r)}</b></span>`);
    }
  }
  // 7로 모양이 바뀐 뒤 2초: 모양 동그라미가 콩콩 + 새 모양 친구가 크게
  if (showSuit && G.morphUntil && Date.now() < G.morphUntil) badge.classList.add("morph");
  else if (showSuit && G.suitFxUntil && Date.now() < G.suitFxUntil) badge.classList.add("changed");
}

function setStatus(t) { $("#status").textContent = t; }

function handPositions(n, full) {
  const wrap = $("#hand");
  const W = wrap.clientWidth || L.usableW;
  const hw = L.hw, hch = hw * 1.4, rows = L.rows;
  const rf = L.rowf || 0.48;
  const need = hch * (1.26 + rf * (rows - 1));
  const y0 = Math.max(0, L.handH - need) * (L.portrait ? 0.45 : 0.6) + hch * 0.2;
  // 줄마다 고르게: 카드 순서 그대로, 옆 카드에 가려도 왼쪽 52% 이상(숫자·모양·이름표 반)은 보이게. 낼 카드는 위로 들린다(CSS).
  void full;
  const per = Math.ceil(n / rows);
  const out = [];
  for (let row = 0, k = 0; row < rows; row++) {
    const cnt = Math.min(per, n - k);
    const s = cnt > 1 ? Math.min(hw * 1.06, (W - hw) / (cnt - 1)) : 0;
    const total = hw + s * (cnt - 1);
    const x0 = Math.max(0, (W - total) / 2);
    for (let i = 0; i < cnt; i++, k++) out.push({ x: x0 + i * s, y: y0 + row * hch * rf });
  }
  return out;
}

function renderHand() {
  const st = G.st;
  let cards = st.hands[0];
  if (G.dealt) cards = cards.slice(0, G.dealt[0]);
  cards = R.sortHand(cards);
  const want = cards.length;
  if (L.lastN !== want) { L.lastN = want; layout(want); }
  const mine = !G.dealt && st.turn === 0 && st.winner < 0 && G.phase === "play";
  const legal = new Set(mine ? R.legalCards(st, 0).map(c => c.id) : []);
  const pos = handPositions(cards.length, cards.map(c => legal.has(c.id) || st.drawn === c.id));
  const keep = new Set(cards.map(c => c.id));
  for (const [id, e] of handEls) if (!keep.has(id)) { e.remove(); handEls.delete(id); }
  const wrap = $("#hand");
  cards.forEach((c, i) => {
    let e = handEls.get(c.id);
    if (!e) {
      e = cardEl(c);
      bindCardTap(e, c.id);
      handEls.set(c.id, e);
      e.style.left = pos[i].x + "px";
      e.style.top = pos[i].y + "px";
    }
    wrap.appendChild(e); // 순서대로 다시 붙여서 오른쪽 카드가 위에 오게
    e.style.left = pos[i].x + "px";
    e.style.top = pos[i].y + "px";
    // 낼 수 있는 카드는 겹친 줄 맨 앞으로(두 줄 손패에서 가려지지 않게)
    // 내 차례엔 낼 수 있는 카드만 들려서 반짝, 나머지는 살짝 어둡게(한 가지 신호). 뽑은 카드는 초록 반짝.
    const can = legal.has(c.id);
    // 두 줄 손패일 때만 낼 카드를 맨 앞으로(한 줄이면 들린 것만으로 숫자가 보이고, 옆 카드 숫자를 가리지 않게)
    e.style.zIndex = i + 1; // 순서대로(오른쪽 카드가 위) — 낼 카드는 위로 들려서 보인다
    e.classList.toggle("can", can && st.drawn !== c.id);
    e.classList.toggle("drawn", st.drawn === c.id);
    e.classList.toggle("dim", mine && !can);
    e.classList.toggle("wincard", can && cards.length === 1); // 이거 내면 승리
    e.style.visibility = G.hide === c.id ? "hidden" : "";
  });
  // 내 카드가 1장: 손패 위에 "원카드!" 표시(언제나 보이게)
  const one = !G.dealt && st.winner < 0 && st.hands[0].length === 1;
  // 그 한 장을 지금 낼 수 있으면 빨간 딱지 대신 금빛 "이거 내면 승리!"(겹치지 않게 하나만)
  const winNow = one && mine && legal.size === 1;
  $("#meTag").textContent = winNow ? "이거 내면 승리!" : one ? "1장 남았어요!" : "";
  $("#handWrap").classList.toggle("one", one);
  $("#handWrap").classList.toggle("win", winNow);
  updateHandArrows();
  clearTimeout(arrowT); arrowT = setTimeout(updateHandArrows, 330); // 카드가 자리로 미끄러진 뒤(0.25초) 다시
}
let arrowT = 0;

// 카드 누르기: 손가락을 뗄 때(조금 밀었으면 스크롤로 보고 무시) — 휴대폰 손패 띠를 옆으로 밀 수 있게
function bindCardTap(e, id) {
  let down = null;
  const lift = () => e.classList.remove("press", "press-no");
  const far = ev => Math.abs(ev.clientX - down.x) + Math.abs(ev.clientY - down.y) + Math.abs($("#hand").scrollLeft - down.sl) >= 14;
  e.addEventListener("pointerdown", ev => {
    down = { x: ev.clientX, y: ev.clientY, sl: $("#hand").scrollLeft };
    try { e.setPointerCapture(ev.pointerId); } catch (err) { /* 옛 브라우저 */ } // 마우스도 카드 밖에서 떼면 들린 카드가 내려오게
    ev.preventDefault();
    // 손가락이 닿는 순간 바로 반응(내 차례만): 낼 카드는 더 들리며 톡, 못 내는 카드는 살짝 눌리기만
    if (!G || G.busy || G.dealt || G.phase !== "play" || G.st.turn !== 0 || G.st.winner >= 0) return;
    if (R.legalCards(G.st, 0).some(c => c.id === id)) { e.classList.add("press"); sfx.press(); }
    else e.classList.add("press-no");
  });
  e.addEventListener("pointermove", ev => { if (down && far(ev)) lift(); }); // 밀면 원래대로
  e.addEventListener("pointerup", ev => {
    lift();
    if (!down) return;
    const moved = far(ev);
    down = null;
    if (!moved) onCardTap(id, e);
  });
  e.addEventListener("pointercancel", () => { down = null; lift(); });
}
// 손패 띠가 넘치면 양옆 화살표(밀 수 있다는 표시)
function updateHandArrows() {
  const h = $("#hand"), l = $("#handL"), r = $("#handR");
  if (!l) return;
  const over = L.strip && h.scrollWidth > h.clientWidth + 4;
  l.hidden = !over || h.scrollLeft < 6;
  r.hidden = !over || h.scrollLeft > h.scrollWidth - h.clientWidth - 6;
}
// 내 차례가 되면 손가락이 가리킬 카드(없으면 첫 낼 카드)가 보이게 띠를 밀어 둔다
function scrollToHint() {
  if (!G || !L.strip) return;
  const h = $("#hand");
  if (h.scrollWidth <= h.clientWidth + 4) return;
  const id = hintCardId(G.st);
  const e = id && handEls.get(id);
  if (!e) return;
  const x = parseFloat(e.style.left) || 0;
  const want = Math.max(0, Math.min(x - (h.clientWidth - L.hw) / 2, h.scrollWidth - h.clientWidth));
  try { h.scrollTo({ left: want, behavior: SPEED > 1 ? "auto" : "smooth" }); } catch (err) { h.scrollLeft = want; }
  requestAnimationFrame(updateHandArrows);
  later(500, () => { updateHandArrows(); placePointerSoon(); });
}

function oppRect(p) {
  const o = $(`.opp[data-p="${p}"] .av`);
  return o ? rect(o) : { left: innerWidth / 2, top: 0, width: 40, height: 40 };
}

// ---------- 날아가는 카드 ----------
function flyNode(node, from, to, ms, spin = 0, mid = 0, delay = 0) {
  node.classList.add("flying");
  node.style.setProperty("--cw", to.width + "px");
  node.style.left = to.left + "px";
  node.style.top = to.top + "px";
  $("#fly").appendChild(node);
  const sx = from.width / to.width;
  const dx = from.left + from.width / 2 - (to.left + to.width / 2);
  const dy = from.top + from.height / 2 - (to.top + to.height / 2);
  let anim;
  try {
    const frames = [
      { transform: `translate(${dx}px, ${dy}px) scale(${sx}) rotate(${spin}deg)` },
      { transform: "translate(0,0) scale(1) rotate(0deg)" },
    ];
    // mid: 가운데쯤 크게 부풀며 위로 떠서(벌칙 카드가 잘 보이게) 날아간다
    if (mid) frames.splice(1, 0, { offset: 0.45, transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 50}px) scale(${mid}) rotate(${-spin}deg)` });
    anim = node.animate(frames, { duration: ms / SPEED, delay: delay / SPEED, fill: "backwards", easing: mid ? "ease-in-out" : "cubic-bezier(.25,.8,.35,1)" });
  } catch (e) { anim = null; }
  const done = anim && anim.finished ? anim.finished : wait(ms + delay);
  return done.catch(() => {}).then(() => node.remove());
}
function pileRect() { const r = rect($("#pile")); return r; }
function flyBack(from, to, ms = 320, mid = 0) {
  const b = backEl();
  return flyNode(b, from, { left: to.left, top: to.top, width: to.width, height: to.width * 1.4 }, ms, 10, mid);
}
// 원카드 벌칙: 덱에서 크게 부풀며 천천히(0.6초) 날아가 쿵 + 흔들
async function penaltyFly(to, shakeEl) {
  const d = rect($("#deck"));
  const w = Math.max(to.width, 56);
  const dst = { left: to.left + to.width / 2 - w / 2, top: to.top + to.height / 2 - w * 0.7, width: w, height: w * 1.4 };
  await flyBack(d, dst, 600, Math.max(1.5, d.width / w * 1.3));
  sfx.flick();
  if (shakeEl) { shakeEl.classList.remove("thud"); void shakeEl.offsetWidth; shakeEl.classList.add("thud"); }
  const c = centerOf(dst);
  // 위쪽(상대 얼굴)이면 아래로, 손패면 위로 띄운다 — 화면 밖으로 안 나가게
  floatText("pen-float", "+1장", c.x, c.y < innerHeight * 0.3 ? c.y + w * 0.8 : c.y - w * 0.7 - 34, 900); // 카드 숫자를 안 가리게 카드 위로
}
function smallFrom(r) { const w = r.width * 0.7; return { left: r.left + (r.width - w) / 2, top: r.top + r.height * 0.1, width: w, height: w * 1.4 }; }

// ---------- 아이 차례 ----------
function onCardTap(id, e) {
  if (!G || G.busy || G.dealt) return;
  const st = G.st;
  if (st.winner >= 0) return;
  if (G.phase === "one") return;
  if (st.turn !== 0) { toast(`${OPP[st.turn].name} 차례예요. 잠깐만!`); return; }
  if (G.phase !== "play") return;
  const legal = R.legalCards(st, 0);
  const card = st.hands[0].find(c => c.id === id);
  if (!card) return;
  if (!legal.some(c => c.id === id)) {
    sfx.wrong();
    e.classList.remove("shake"); void e.offsetWidth; e.classList.add("shake");
    if (st.drawn) toast("방금 뽑은 카드만 낼 수 있어요");
    else toast(`${R.SUIT_SYM[st.suit]} 모양이나 ${R.rankLabel(R.topCard(st).r)}만 낼 수 있어요`);
    return;
  }
  if (card.r === 7 && st.hands[0].length > 1) {
    G.phase = "suit";
    G.seven = id;
    sfx.suit();
    const sp = $("#suitPick");
    sp.classList.add("opening"); setTimeout(() => sp.classList.remove("opening"), 200 / SPEED); // 뜨는 0.2초는 안 눌린다(연달아 누른 손가락)
    sp.hidden = false;
    return;
  }
  kidPlay(id);
}

$$(".suit-btn").forEach(b => onTap(b, () => {
  if (!G || G.phase !== "suit") return;
  $("#suitPick").hidden = true;
  G.phase = "play";
  kidPlay(G.seven, b.dataset.suit);
}));
onTap($("#suitCancel"), () => {
  if (!G || G.phase !== "suit") return;
  sfx.tap();
  $("#suitPick").hidden = true;
  G.phase = "play";
});

async function kidPlay(id, suit) {
  const st = G.st, g = gen;
  G.busy = true;
  cancel(G.hintTimer);
  $("#passBtn").hidden = true;
  const e = handEls.get(id);
  const from = e ? rect(e) : rect($("#hand"));
  const card = st.hands[0].find(c => c.id === id);
  const fromDraw = st.drawn === id;
  const prevSuit = st.suit;
  const ev = R.play(st, 0, id, suit);
  G.pileHold = 1;
  G.phase = "anim";
  setStatus(""); // 지난 차례 안내(♥ 또는 5)가 남지 않게
  hidePointer();
  // 손을 떼는 바로 그 순간 던지는 소리. 마지막 한 장(last)은 크고 느리게 날아가 쾅 — 평소 팝업 없이 곧장 승리 화면으로.
  const last = !!ev.win, to = pileRect(), ms = last ? 550 : 340, mid = last ? 1.5 : 0;
  G.finale = last;
  last ? sfx.lastThrow() : sfx.throwCard(G.streak);
  render();
  // 날아가는 카드 뒤에 모양 색 잔상 두 장
  if (!CALM) for (const k of [2, 1]) flyNode(Object.assign(document.createElement("i"), { className: `trail t${k} s-${card.s}` }), from, to, ms, -6, mid, k * 28);
  await flyNode(cardEl(card), from, to, ms, -6, mid);
  if (g !== gen) return;
  G.pileHold = 0;
  last ? sfx.bigHit() : sfx.flick();
  render();
  // 착! 반짝 + 별 + 연속 + 아빠·엄마 반응 + 오늘의 도전
  G.streak++;
  if (last) bigLandFx(card); else landFx(card, true, prevSuit);
  // 7이면 곧 화면 가득 친구가 나오니 떠오르는 글자(+1⭐·연속)는 빼고 알약만 콩
  const big = card.r === 7 && !ev.win;
  // 마지막 한 장도 별은 똑같이 받는다(칩·소리만 없이: 결과 창에서 한꺼번에 센다)
  gain(P.STAR.play + (G.streak >= 3 ? 1 : 0), big || last, last ? null : G.streak >= 3 ? "연속 카드" : "맞는 카드");
  if (!last) {
    if (G.streak >= 2) { if (big) sfx.streak(G.streak); else streakFx(G.streak); }
    if (FACE[card.id]) facePop(card);
    kidPlayReaction(card);
  }
  daily("play", last);
  if (card.r === 7) daily("seven", last);
  if (FACE[card.id]) daily("face", last);
  if (fromDraw) daily("drawplay", last);
  if (G.streak === 3) daily("streak", last);
  if (card.r === 7 && !ev.win) await announceSuit(ev.suit, `${R.SUIT_NAME[ev.suit]}로 바꿨어요!`);
  G.busy = false;
  advance();
}

$("#deck").addEventListener("pointerdown", ev => { ev.preventDefault(); kidDraw(); });
async function kidDraw() {
  if (!G || G.busy || G.dealt) return;
  const st = G.st;
  if (st.winner >= 0 || G.phase === "one") return;
  if (st.turn !== 0) { toast(`${OPP[st.turn].name} 차례예요. 잠깐만!`); return; }
  if (G.phase !== "play") return;
  if (st.drawn) { toast("뽑은 카드를 내거나 '안 낼래'를 눌러요"); return; }
  const g = gen;
  G.busy = true;
  G.streak = 0;
  cancel(G.hintTimer);
  hidePointer();
  const ev = R.draw(st, 0, rng);
  if (ev.reshuffled) toast("카드를 다시 섞었어요", "shuffle");
  if (ev.card) {
    G.hide = ev.card.id;
    render();
    const slot = handEls.get(ev.card.id);
    sfx.draw();
    if (slot) await flyBack(rect($("#deck")), rect(slot), 320);
    if (g !== gen) return;
    G.hide = null;
  }
  if (!ev.card) { toast("뽑을 카드가 없어요. 통과!"); render(); await wait(700); }
  else if (ev.playable) {
    G.hint = true;
    G.busy = false;
    toast("이 카드 낼 수 있어요!", "sparkle");
    $("#passBtn").hidden = false;
    render();
    return;
  } else { render(); toast("못 내요. 다음 차례!"); sfx.noPlay(); G.quickHint = true; await wait(650); }
  if (g !== gen) return;
  G.busy = false;
  advance();
}
onTap($("#passBtn"), () => {
  if (!G || G.busy || G.phase !== "play" || !G.st.drawn || G.st.turn !== 0) return;
  sfx.tap();
  R.pass(G.st, 0);
  $("#passBtn").hidden = true;
  advance();
});

// ---------- 컴퓨터 차례 ----------
async function aiTurn(p) {
  const st = G.st, g = gen;
  if (st.turn !== p || st.winner >= 0 || st.pending) return;
  $$(".opp .think").forEach(t => { t.hidden = true; });
  let m = R.aiChoose(st, p, G.level, rng);
  if (m.type === "draw") {
    const ev = R.draw(st, p, rng);
    if (ev.reshuffled) toast("카드를 다시 섞었어요", "shuffle");
    if (ev.card) {
      sfx.draw();
      await flyBack(rect($("#deck")), oppRect(p), 340);
      if (g !== gen) return;
      render();
    } else bubble(p, "통과!");
    if (ev.playable) {
      await wait(550);
      if (g !== gen) return;
      m = R.aiChoose(st, p, G.level, rng);
      if (m.type === "play") await aiPlay(p, m);
      else R.pass(st, p);
    } else if (ev.card) react(p, pick(["😭", "😅", "🙄"]), pick(["으앙, 없다~", "한 장 뽑을게…", "에잇, 없네!", "음… 뽑아야겠다"]), "sad");
    if (g !== gen) return;
    advance();
    return;
  }
  await aiPlay(p, m);
  if (g !== gen) return;
  advance();
}

async function aiPlay(p, m) {
  const st = G.st, g = gen;
  const card = st.hands[p].find(c => c.id === m.cardId);
  const prevSuit = st.suit;
  const ev = R.play(st, p, m.cardId, m.suit);
  G.pileHold = 1;
  render();
  await flyNode(cardEl(card), smallFrom(oppRect(p)), pileRect(), 380, 8);
  if (g !== gen) return;
  G.pileHold = 0;
  sfx.flick();
  render();
  landFx(card, false, prevSuit);
  if (FACE[card.id]) facePop(card);
  if (card.r === 7 && !ev.win) {
    bubble(p, `${R.SUIT_SYM[ev.suit]} ${R.SUIT_NAME[ev.suit]}로 바꿀게!`);
    await announceSuit(ev.suit, null, `${OPP[p].name}: ${R.SUIT_NAME[ev.suit]}!`);
  }
}

function mascotPop(s, n, ms = 1100) {   // 모양 친구가 잠깐 튀어나와 반응(6 = 깜짝)
  const f = document.createElement("div");
  f.className = `suit-flash s-${s}`;
  f.append(R.SUIT_SYM[s], Object.assign(document.createElement("img"), { src: poseSrc(s, n), alt: "" }));
  $("#pile").appendChild(f);
  setTimeout(() => f.remove(), ms);
}
// 7을 내면: 고른 모양 친구가 화면 가로 가득 "짠!" (빛줄기 + 큰 모양 + 이름)
async function announceSuit(s, msg, label) {
  // 더미·위 줄을 가리는 큰 띠 대신: '지금 모양' 동그라미가 커지며 새 모양으로 휙 바뀌고(0.8초),
  // 옆에 새 모양 친구 + 짧은 말이 붙는다. 그 뒤 2초 동안 동그라미가 콩콩.
  sfx.suit();
  G.morphUntil = Date.now() + 800 / SPEED;
  G.suitFxUntil = Date.now() + 2800 / SPEED;
  render();
  const br = $("#suitBadge").getBoundingClientRect();
  const say = document.createElement("div");
  say.className = `suit-say s-${s}`;
  say.setAttribute("aria-hidden", "true");
  say.innerHTML = `<img src="${poseSrc(s, 3)}" alt=""><b>${label || msg || R.SUIT_NAME[s] + "!"}</b>`;
  // 동그라미 바로 아래 가운데(더미를 안 가리게), 화면 안으로
  say.style.top = (br.bottom + 10) + "px";
  say.style.left = Math.max(130, Math.min(innerWidth - 130, br.left + br.width / 2)) + "px";
  $("#fly").appendChild(say);
  setTimeout(() => say.remove(), 1500 / SPEED);
  later(820, () => { if (G) render(); });
  later(2850, () => { if (G) render(); });
  await wait(800);
}
// 같은 모양을 이어 내면 그 모양 친구가 더미 뒤에서 깡총
function mascotPeek(s, mine) {
  const r = pileRect();
  const d = document.createElement("img");
  d.className = "mascot-peek" + (mine ? " mine" : "");
  d.src = poseSrc(s, 2); d.alt = "";
  const h = Math.max(54, Math.min(130, r.width * 0.8));
  d.style.height = h + "px";
  d.style.left = (r.left + r.width - h * 0.35) + "px";
  d.style.top = (r.top - h * 0.45) + "px";
  $("#fly").appendChild(d);
  setTimeout(() => d.remove(), 900 / SPEED);
}

// ---------- 원카드! ----------
// 글 못 읽는 아이도 알게: 내 버튼 = 내 얼굴 + '원카드!', 잡기 버튼 = 상대 얼굴 + 파란 고리 + '잡기'
const oneBtnHTML = (img, word) => `<span class="ob-face" aria-hidden="true"><img src="${img}" alt=""></span><b>${word}</b>`;
function openOneCard() {
  const st = G.st, p = st.pending.player;
  G.phase = "one";
  const layer = $("#oneCard"), bar = $("#oneBar");
  setStatus(""); // 작은 '원카드!' 글자는 빼고 가운데 큰 버튼 하나로
  layer.hidden = false;
  $("#game").classList.add("oneup"); // 단추가 떠 있는 동안 상대 말풍선은 흐리게
  layer.classList.toggle("mine", p === 0);
  layer.classList.toggle("theirs", p !== 0);
  layer.classList.remove("hurry");
  bar.style.animation = "none"; void bar.offsetWidth;
  if (p === 0) {
    $("#oneCap").innerHTML = `<img src="${G.K.img}" alt="">카드가 1장! 빨리 눌러요!`;
    $("#oneBtn").innerHTML = oneBtnHTML(G.K.img, "원카드!");
    const t = R.aiCatchDelay(G.level);
    bar.style.animation = `oneBar ${t / SPEED}ms linear forwards`;
    G.oneTimer = later(t, () => resolveOne(1));
    oneTicks(t);
  } else {
    $("#oneCap").innerHTML = `<img src="${OPP[p].img}" alt="">${OPP[p].name} 카드가 1장! 먼저 눌러서 잡아요!`;
    $("#oneBtn").innerHTML = oneBtnHTML(OPP[p].img, "원카드!<small>잡기</small>"); // 한 규칙 한 낱말: 둘 다 '원카드!'
    bar.style.animation = "";
    // 아이가 볼 수 있게 큰 버튼은 적어도 2.5초 떠 있다(컴퓨터가 외치는 건 그 뒤)
    // (점검용 빠르기 ?speed 와 상관없이 실제 2.5초 — later()가 SPEED로 나누므로 곱해 둔다)
    const d0 = R.aiSelfCallDelay(G.level, rng), d = d0 == null ? null : Math.max(2500 * SPEED, d0);
    G.oneTimer = d == null ? later(5000, expireOne) : later(d, () => resolveOne(p));
    oneTicks(0);
  }
  sfx.pop();
  render();
  placeOne();
}
// 단추·안내·막대 자리: 더미 맨 위 카드와 내 카드를 안 덮는 빈 곳을 재서 넣는다(카드가 콩 하는 중이라 움직임을 뺀 offset 값으로).
// 가로 = 더미 오른쪽('지금 모양' 아래, 좁으면 그 자리까지), 세로 = 더미와 내 카드 사이(왼쪽 안내·막대, 오른쪽 단추)
function spot(e) { let x = 0, y = 0; for (let o = e; o; o = o.offsetParent) { x += o.offsetLeft; y += o.offsetTop; } return { x, y, w: e.offsetWidth, h: e.offsetHeight }; }
function placeOne() {
  const layer = $("#oneCard"), box = $("#oneBox"), game = $("#game"), pile = spot($("#pile")), hand = spot($("#handWrap"));
  const mine = layer.classList.contains("mine"), W = innerWidth, H = innerHeight, sf = safe();
  const tw = pile.w, handTop = hand.y + Math.min(...[...handEls.values()].map(e => parseFloat(e.style.top) || 0));
  const right = pile.x + tw * 1.1, below = pile.y + pile.h + tw * 0.05;
  let ob, left, top, width, height, noinfo = true;
  if (L.portrait) {
    top = below; height = handTop - below; left = 12 + sf.l; width = W - sf.r - 12 - left;
    ob = Math.min(280, W * 0.46, Math.max(116, height - 20));
  } else {
    left = right + 10; width = W - sf.r - 12 - left;
    const badge = spot($("#suitBadge")), under = badge.y + badge.h * 1.16 + 6, bottom = mine ? H - sf.b - 14 : handTop - 8, EXTRA = 126; // 안내 + 막대 + 사이
    const fit = t => Math.min(280, width - 36, bottom - t - EXTRA);
    top = under; ob = fit(under); noinfo = ob < 200;
    if (noinfo) { top = L.top + sf.t + 6; ob = Math.max(130, fit(top)); }
    height = noinfo ? Math.max(ob + EXTRA, bottom - top) : ob + EXTRA;
  }
  layer.classList.toggle("side", L.portrait);
  layer.style.setProperty("--ob", ob.toFixed(1) + "px");
  Object.assign(box.style, { left: left + "px", top: top + "px", width: width + "px", height: height + "px" });
  game.classList.add("veiled");
  game.classList.toggle("myone", mine);
  game.classList.toggle("noinfo", noinfo);
}
function closeOne() {
  $("#oneCard").hidden = true;
  $("#game").classList.remove("oneup", "veiled", "myone", "noinfo");
}
$("#oneBtn").addEventListener("pointerdown", ev => { ev.preventDefault(); resolveOne(0); });
// 단추가 떠 있는 동안 째깍: 내 것(total = 제한 시간)은 끝으로 갈수록 촘촘·높게(2.5초면 0.46 → 0.21초 간격, 7번), 잡기(total 0)는 0.45초 고른 간격.
// 단추 둘레 고리가 같은 박자로 뛴다. 같은 시계(later)를 쓰므로 판이 바뀌면 사라지고, 누르거나 시간이 끝나면 바로 끊긴다.
function oneTicks(total) {
  let at = total ? total * 0.14 : 450;
  const step = () => {
    if (!G || G.phase !== "one") return;
    const k = total ? Math.min(1, at / total) : 0, btn = $("#oneBtn");
    sfx.tick(1 + 0.4 * k);
    btn.classList.remove("tk"); void btn.offsetWidth; btn.classList.add("tk");
    if (k > 0.5) $("#oneCard").classList.add("hurry");
    const gap = total ? total * (0.2 - 0.12 * k) : 450;
    at += gap;
    if (!total || at < total - 60) G.tickTimer = later(gap, step);
  };
  cancel(G.tickTimer);
  G.tickTimer = later(at, step);
}

async function resolveOne(caller) {
  if (!G || G.phase !== "one") return;
  const st = G.st, g = gen;
  cancel(G.oneTimer);
  cancel(G.tickTimer);
  G.phase = "anim";
  closeOne();
  const r = R.callOneCard(st, caller, rng);
  if (!r) { advance(); return; }
  // 원카드가 끝나면 바로 다음 차례 안내를 다시(빈 칸으로 두지 않게), 아이 차례면 손가락도 곧바로
  setStatus(st.turn === 0 ? `${G.K.name} 차례!` : `${OPP[st.turn].name} 차례…`);
  G.quickHint = true;
  if (r.type === "safe" && r.player === 0) {
    sfx.oneCard();
    burst("원카드!", "good", ["H", "S"]);
    confettiPop(); shakeScreen();
    gain(P.STAR.oneSafe, false, "원카드 성공");
    for (let q = 1; q <= G.n; q++) react(q, pick(["😮", "😲", "😳"]), null, "shock");
    daily("one");
    await wait(1100);
  } else if (r.type === "safe") {
    sfx.pop();
    bubble(r.player, "원카드!");
    toast(`${OPP[r.player].name}가 먼저 외쳤어요!`);
    await wait(1000);
  } else if (r.player === 0) {
    react(caller, "😆", "원카드! 내가 먼저!", "happy");
    sfx.oops();
    mascotPop(G.st.suit, 6);
    if (r.card) {
      G.hide = r.card.id;
      render();
      const slot = handEls.get(r.card.id);
      if (slot) await penaltyFly(rect(slot), $("#handWrap"));
      G.hide = null;
      render(); // 받은 카드가 바로 손에 보이게 + 1초 반짝
      const got = handEls.get(r.card.id);
      if (got) { got.classList.add("newcard"); setTimeout(() => got.classList.remove("newcard"), 1100 / SPEED); }
    }
    await wait(900);
  } else {
    sfx.caught();
    burst("잡았다!", "catch", ["D", "C"]);
    react(r.player, "😱", "으악!", "shock");
    gain(P.STAR.caught, false, "잡았다");
    if (r.card) await penaltyFly(oppRect(r.player), $(`.opp[data-p="${r.player}"]`));
    react(r.player, "😵", "으악! 1장…", "sad"); // 카드를 받는 순간 한 번 더
    render();
    await wait(900);
  }
  if (g !== gen) return;
  advance();
}

function expireOne() {
  if (!G || G.phase !== "one") return;
  const p = G.st.pending.player;
  cancel(G.tickTimer);
  R.expireOneCard(G.st);
  closeOne();
  bubble(p, "휴~");
  toast("이번엔 그냥 지나갔어요");
  G.phase = "anim";
  later(700, advance);
}

// ---------- 신나는 효과: 별·착지·연속·얼굴 카드·아빠엄마 반응 ----------
// 장식용 무작위는 Math.random(게임 rng는 건드리지 않아 seed 점검이 그대로)
const pick = a => a[Math.floor(Math.random() * a.length)];
function centerOf(r) { return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
function floatText(cls, text, x, y, ms = 1000, icon) {
  const f = document.createElement("div");
  f.className = cls;
  f.textContent = text;
  if (icon) f.insertAdjacentHTML("beforeend", ico(icon));
  f.style.left = x + "px";
  f.style.top = y + "px";
  $("#fly").appendChild(f);
  setTimeout(() => f.remove(), ms / SPEED);
}
function gain(n, quiet, why) {
  if (!G || !n) return;
  G.earn += n;
  S.stars[G.kid] += n;
  Save.save(S);
  starPill(true);
  if (why) starWhy(`${why} +${n}`);
  if (quiet) return;
  sfx.star();
  const c = centerOf(pileRect());
  if (!why) floatText("star-float", `+${n}`, c.x, c.y - pileRect().height * 0.35, 1000, "star"); // 까닭이 있으면 카드 옆 큰 칩이 대신
  // 별이 위 '모은 별' 알약으로 날아 들어간다(첫 카드부터 바로 보이는 보상)
  for (let k = 0; k < Math.min(n, 3); k++) later(150 + k * 120, () => flyStar($("#pile"), $("#starPill"), $("#fly"), 600));
}
// 별을 받은 까닭을 별 알약 아래 작은 칩으로(맞는 카드 +1, 원카드 성공 +2 …)
let whyT = 0;
function starWhy(text) {
  // 낸 카드(더미) 바로 위에 크고 짧게 — 별은 거기서 튀어 올라 위 별 알약으로 날아간다
  const b = pileRect();
  let c = $("#starWhy");
  if (!c) { c = document.createElement("div"); c.id = "starWhy"; c.className = "star-why"; $("#fly").appendChild(c); }
  c.innerHTML = ico("star") + " " + text;
  // 원카드 단추·외침이 떠 있거나 곧 뜰 때(1장 남음)는 별 알약 바로 아래로 비켜서 상대 칸·더미를 안 덮는다
  const corner = !!G.st.pending || !$("#oneCard").hidden || !$("#burst").hidden;
  const pill = $("#starPill"), pc = centerOf(rect(pill)); // 알약이 콩 커지는 중이라 가운데 + 본래 크기로 잰다
  c.classList.toggle("corner", corner);
  c.style.top = (corner ? pc.y + pill.offsetHeight / 2 + (L.portrait ? 10 : 8) : Math.max(L.top + 6, b.top - 8)) + "px";
  c.style.left = corner ? "auto" : (b.left + b.width / 2) + "px";
  c.style.right = corner ? (L.portrait ? 12 : innerWidth - pc.x - pill.offsetWidth / 2) + "px" : "auto";
  c.classList.remove("show"); void c.offsetWidth; c.classList.add("show");
  clearTimeout(whyT);
  whyT = setTimeout(() => c.classList.remove("show"), 1500 / SPEED);
}
// 위 별 알약: 모은 별 전체 + 이번 판 +N (첫 화면 숫자와 같은 숫자)
function starPill(bump) {
  if (!G) return;
  $("#starNum").textContent = S.stars[G.kid];
  const d = $("#starDelta");
  d.textContent = G.earn ? `+${G.earn}` : "";
  d.hidden = !G.earn;
  if (!bump) return;
  const pill = $("#starPill");
  pill.classList.remove("bump"); void pill.offsetWidth; pill.classList.add("bump");
}
function daily(type, quiet) {
  if (!G) return;
  const r = P.bumpDaily(S, G.kid, type);
  if (!r) return;
  Save.save(S);
  if (r.done) {
    G.dailyDone = true;
    gain(P.STAR.daily, true, quiet ? null : "오늘의 도전"); // 조용히(마지막 카드·승리)일 때는 칩도 없이: 결과 창에 따로 나온다
    if (!quiet) later(500, () => { sfx.unlock(); burst("도전 성공!", "good", null, "target"); });
  } else if (!quiet) goalChip(`${ico(DAY_ICO[r.ch.id])} 오늘의 도전 ${r.n}/${r.goal}`);
}
let chipT = 0;
function goalChip(text) {
  const c = $("#goalChip");
  c.innerHTML = text;
  c.classList.remove("show"); void c.offsetWidth; c.classList.add("show");
  clearTimeout(chipT);
  chipT = setTimeout(() => c.classList.remove("show"), 1600 / SPEED);
}
function landFx(card, mine, prevSuit) {
  const pile = $("#pile"), table = $("#table");
  pile.classList.remove("land"); void pile.offsetWidth; pile.classList.add("land");
  table.classList.remove("jolt"); void table.offsetWidth; table.classList.add("jolt");
  if (card.r !== 7 && card.s === prevSuit) mascotPeek(card.s, mine);
  const r = pileRect(), c = centerOf(r);
  const fx = document.createElement("div");
  fx.className = `impact s-${card.s}` + (mine ? " mine" : "");
  fx.style.left = c.x + "px";
  fx.style.top = c.y + "px";
  fx.style.setProperty("--r", r.width + "px");
  const n = mine ? 10 : 6;
  for (let i = 0; i < n; i++) {
    const s = document.createElement("i");
    s.textContent = i % 3 === 2 ? "✦" : R.SUIT_SYM[card.s];
    s.style.setProperty("--a", (i / n) * 360 + (mine ? 0 : 18) + "deg");
    fx.appendChild(s);
  }
  $("#fly").appendChild(fx);
  setTimeout(() => fx.remove(), 750 / SPEED);
  // 남는 반짝이(0.5초 더) + 작은 "탁!" — 어느 카드든 내려앉으면
  const glow = document.createElement("div");
  glow.className = `landed-glow s-${card.s}`;
  Object.assign(glow.style, { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px" });
  glow.innerHTML = "<i>✦</i><i>✧</i><i>✦</i><i>✧</i><b>탁!</b>";
  $("#fly").appendChild(glow);
  setTimeout(() => glow.remove(), 1250 / SPEED);
}
// 마지막 한 장 착지: 쾅 → 0.12초 멈춤 → 금빛 고리 두 개 + 금빛 별 + 화면 흔들(흰 번쩍·평소 팝업 없음)
function bigLandFx(card) {
  const pile = $("#pile");
  pile.classList.remove("land");
  pile.classList.add("hold");
  later(120, () => {
    pile.classList.remove("hold"); void pile.offsetWidth; pile.classList.add("land");
    shakeScreen();
    const r = pileRect(), c = centerOf(r);
    const fx = document.createElement("div");
    fx.className = `impact mine gold s-${card.s}`;
    fx.style.left = c.x + "px";
    fx.style.top = c.y + "px";
    fx.style.setProperty("--r", r.width + "px");
    for (let i = 0; i < 10; i++) {
      const s = document.createElement("i");
      s.textContent = i % 2 ? "✦" : "★";
      s.style.setProperty("--a", i * 36 + "deg");
      fx.appendChild(s);
    }
    fx.appendChild(document.createElement("u")); // 두 번째 고리
    $("#fly").appendChild(fx);
    setTimeout(() => fx.remove(), 900 / SPEED);
  });
}
// 상대가 고민하는 0.9초: 상대 칸에 점 세 개가 차오르고 작은 마림바 한 음(조용한 빈틈을 채운다)
function thinking(p) {
  const o = $(`.opp[data-p="${p}"]`);
  if (!o) return;
  let t = o.querySelector(".think");
  if (!t) { t = document.createElement("span"); t.className = "think"; t.setAttribute("aria-hidden", "true"); t.innerHTML = "<i></i><i></i><i></i>"; o.appendChild(t); }
  t.hidden = true; void t.offsetWidth; t.hidden = false; // 점이 처음부터 다시 차오르게
  later(380, () => { if (G && G.phase === "ai" && G.st.turn === p) sfx.think(); });
}
// 원카드 성공: 색종이 + 화면 살짝 흔들
function confettiPop() {
  const box = document.createElement("div");
  box.className = "confetti-pop";
  const cols = ["#ff5f9e", "#ffb21e", "#2fbf71", "#3b8cff", "#a46bff"];
  for (let i = 0; i < 28; i++) {
    const p = document.createElement("i");
    p.style.setProperty("--a", (i / 28) * 360 + "deg");
    p.style.setProperty("--d", (60 + (i * 37) % 40) + "vmin");
    p.style.background = cols[i % cols.length];
    box.appendChild(p);
  }
  $("#fly").appendChild(box);
  setTimeout(() => box.remove(), 1300 / SPEED);
}
function shakeScreen() { const g = $("#game"); g.classList.remove("shake-all"); void g.offsetWidth; g.classList.add("shake-all"); }
function streakFx(n) {
  sfx.streak(n);
  const r = pileRect(), c = centerOf(r);
  floatText("streak-float", `${n}연속!`, c.x, r.top + r.height + 10, 1100, n >= 3 ? "fire" : null);
}
function facePop(card) {
  const f = FACE[card.id];
  const d = document.createElement("div");
  d.className = `face-pop s-${card.s}`;
  d.innerHTML = `<img src="art/${f}.webp" alt=""><b>${FACE_NAME[f]}!</b>`;
  const r = pileRect(), c = centerOf(r);
  d.style.left = c.x + "px";
  d.style.top = c.y + "px";
  d.style.setProperty("--s", Math.max(90, Math.min(170, r.width * 1.05)) + "px");
  $("#fly").appendChild(d);
  setTimeout(() => d.remove(), 1100 / SPEED);
}
// 상대 반응: 시스템 이모지(emo) 대신 '지금 모양' 친구의 표정을 흰 동그라미 배지로 — 4 엄지척 · 5 울음 · 6 깜짝
const MOOD_POSE = { happy: 4, sad: 5, shock: 6 };
function react(p, emo, text, mood) {
  const o = $(`.opp[data-p="${p}"]`);
  if (!o) return;
  let e = o.querySelector(".emo");
  if (!e) { e = document.createElement("span"); e.className = "emo"; o.querySelector(".av").after(e); }
  const im = new Image();
  e.classList.add("wait"); // 그림이 올 때까지(못 받으면 끝까지) 빈 배지는 안 보인다
  im.onload = () => { if (im.parentNode === e) e.classList.remove("wait"); };
  im.alt = "";
  im.src = poseSrc(G.st.suit, MOOD_POSE[mood] || 4);
  e.replaceChildren(im);
  e.classList.remove("show"); void e.offsetWidth; e.classList.add("show");
  o.classList.remove("happy", "sad", "shock"); void o.offsetWidth;
  if (mood) o.classList.add(mood);
  clearTimeout(o._mt);
  o._mt = setTimeout(() => { o.classList.remove("happy", "sad", "shock"); e.classList.remove("show"); }, 1500 / SPEED);
  if (text) bubble(p, text);
}
function kidPlayReaction(card) {
  const who = FACE[card.id];
  if (who === "appa") return react(1, "😳", "어? 아빠 얼굴이다!", "shock");
  if (who === "eomma" && G.n === 2) return react(2, "😳", "어머, 엄마 카드네!", "shock");
  const p = 1 + Math.floor(Math.random() * G.n);
  if (card.r === 7) return react(p, "😮", "앗! 모양을 바꿨다!", "shock");
  const left = G.st.hands[0].length;
  if (left === 2) return react(p, "😨", "벌써 2장?!", "shock");
  if (Math.random() < 0.4) react(p, pick(["😮", "🤔", "😆", "👍"]), pick([`오~ ${G.K.name} 잘한다!`, "좋은 카드네!", "흠… 어쩌지?", "앗, 그 카드!", "제법인데?"]), null);
}

// ---------- 말풍선·알림 ----------
function bubble(p, text) {
  const b = $(`.opp[data-p="${p}"] .bubble`);
  if (!b) return;
  b.textContent = text;
  b.classList.toggle("aside", !!b.parentNode.querySelector(".emo.show")); // 반응 배지가 떠 있으면 그 바깥으로 비킨다
  b.hidden = false;
  b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop");
  clearTimeout(b._t);
  b._t = setTimeout(() => { b.hidden = true; }, 1600 / SPEED);
}
let toastT = 0;
function toast(text, icon) {
  const t = $("#toast");
  t.textContent = text;
  if (icon) t.insertAdjacentHTML("beforeend", " " + ico(icon));
  t.classList.remove("show"); void t.offsetWidth; t.classList.add("show");
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove("show"), 1700 / SPEED);
}
// pals = 글자 양옆에 세울 모양 친구 둘(껑충 그림)
function burst(text, kind, pals, icon) {
  const b = $("#burst");
  b.className = "burst " + kind;
  b.innerHTML = "";
  const t = document.createElement("b");
  t.textContent = text;
  if (icon) t.insertAdjacentHTML("beforeend", ico(icon));
  if (pals) { const [l, r] = pals.map(s => Object.assign(document.createElement("img"), { src: poseSrc(s, kind === "lose" ? 6 : 2), alt: "" })); t.prepend(l); t.append(r); }
  b.appendChild(t);
  b.hidden = false;
  // 금빛 반짝이 14개: 글자 네모 바깥 테두리에서 출발해 밖으로(글자를 안 덮는다)
  const px = parseFloat(getComputedStyle(t).fontSize) * .5, rx = t.offsetWidth / 2 + px * .6, ry = t.offsetHeight / 2 + px * .6;
  const half = innerWidth / 2 - px * .5, lim = v => Math.max(-half, Math.min(half, v)); // 좁은 화면에서도 화면 안
  for (let i = 0; i < 14; i++) {
    const s = document.createElement("i");
    const a = ((i + .5) / 14) * Math.PI * 2, c = Math.cos(a), n = Math.sin(a), k = 1 / Math.max(Math.abs(c), Math.abs(n));
    const x = c * k * rx, y = n * k * ry;
    s.style.cssText = `--x0:${lim(x).toFixed(1)}px;--y0:${y.toFixed(1)}px;--x1:${lim(x * 1.12 + c * px * 2.4).toFixed(1)}px;--y1:${(y * 1.12 + n * px * 2.4).toFixed(1)}px;--k:${i % 2 ? .62 : 1}`;
    b.appendChild(s);
  }
  $("#game").classList.add("shout"); // 외침 동안 '지금 모양'·차례 글은 흐리게
  $("#game").classList.toggle("oneup", kind !== "catch"); // 상대 말풍선도 흐리게(잡았을 때 "으악!"은 보여야 하니 그대로)
  $("#handWrap").classList.add("hush"); // 큰 글자가 떠 있는 동안 같은 자리의 "1장 남았어요!" 딱지는 잠깐 숨긴다
  setTimeout(() => { b.hidden = true; $("#game").classList.remove("shout", "oneup"); $("#handWrap").classList.remove("hush"); }, 1200 / SPEED);
}

// ---------- 끝 ----------
function finish() {
  const st = G.st, w = st.winner, g = gen;
  G.phase = "over";
  cancel(G.hintTimer);
  hidePointer();
  const k = G.kid;
  S.games[k]++;
  if (w === 0) S.wins[k]++;
  gain(P.STAR.game + (w === 0 ? P.STAR.win : 0), true);
  if (w === 0) daily("win", true);
  Save.save(S);
  setStatus(w === 0 ? "다 냈다!" : `${OPP[w].name} 승리`);
  if (w === 0) for (let q = 1; q <= G.n; q++) react(q, pick(["😭", "😵", "🥲"]), q === 1 ? "졌다~ 대단해!" : null, "sad");
  else { react(w, "😎", "내가 이겼다!", "happy"); loseBeat(w); }
  $$(".opp .think").forEach(t => { t.hidden = true; });
  music(0.4); // 승리·패배 소리가 잘 들리게 배경음악은 작게
  // 마지막 한 장을 내고 이겼으면 착지 0.35초 뒤 바로 승리 화면(그 밖에는 전처럼 0.9초)
  later(G.finale && w === 0 ? 350 : 900, () => {
    if (g !== gen) return;
    const won = w === 0;
    won ? sfx.win() : sfx.lose();
    // 환호 + 폭죽 두 발(화면 위 두 모서리 CSS 폭죽과 같은 때: 0.5초·1.1초)
    if (won) { sfx.cheer(); later(500, () => sfx.firework(0)); later(1100, () => sfx.firework(1)); }
    $("#resultFace").src = won ? G.K.img : OPP[w].img;
    // 지면: 친구 넷이 크게 엉엉(눈물) + "다시 해 볼까?" — 이긴 창과 색부터 다르게(파랑)
    $("#resultTitle").textContent = won ? `${G.K.name} 승리!` : "다시 해 볼까?";
    $("#resultText").textContent = won ? "스티커 1장 받았어요!" : `${OPP[w].name}가 이겼어요. 그래도 별을 모았어요!`;
    $("#againBtn").textContent = won ? "한 판 더! ▶" : "다시 하기 ▶";
    const n = S.wins[k];
    // 이기면 새 스티커가 크게 날아와 붙는다
    $("#resultStickers").innerHTML = !n ? "" : `<em>${n}승</em>${albumHTML(n, won && n <= STICKERS.length ? n - 1 : -1)}`;
    $("#resultStickers").classList.toggle("new", won);
    $$("#result .rm").forEach((m, i) => { m.src = poseSrc(m.dataset.suit, won ? 2 : 5); m.style.setProperty("--d", (i * 0.12) + "s"); });
    const tears = $("#resultTears");
    const tease = won ? "" : `<b class="tease">${pick(["헤헤~", "메롱~", "또 하자~"])}</b>`;
    tears.innerHTML = won ? "" : tease + [11, 17, 27, 33, 67, 73, 83, 89].map((x, i) => `<i style="left:${x}%;--d:${(i * 0.37) % 1.4}s">${ico("drop")}</i>`).join("");
    // 지면 두 걸음: 잠깐 엉엉 → 친구들이 주먹 불끈 "다시!" (덜 벌받는 느낌), 이긴 아빠·엄마는 장난스럽게 씰룩
    $("#result").classList.remove("cheer");
    if (!won) later(1800, () => {
      if (g !== gen) return;
      $$("#result .rm").forEach(m => { m.src = poseSrc(m.dataset.suit, 3); });
      tears.innerHTML = tease + `<b class="cheer-say">다시!</b>`.repeat(4);
      placeCheers();
      $$("#result .rm").forEach(m => { m.onload = placeCheers; }); // 자세 그림마다 폭이 달라 다 온 뒤 한 번 더
      $("#result").classList.add("cheer");
      sfx.pop();
    });
    if (!won) showGain(g); // 이기면 결과 창이 뜰 때 센다(축하 화면 뒤에서 미리 세지 않게)
    const conf = $("#confetti");
    conf.innerHTML = "";
    if (won) for (let i = 0; i < 44; i++) {
      const c = document.createElement("i");
      c.style.left = (i * 37) % 100 + "%";
      c.style.setProperty("--d", ((i * 53) % 20) / 10 + "s");
      c.style.color = ["#ff5f9e", "#ffb21e", "#2fbf71", "#3b8cff", "#a46bff"][i % 5];
      c.textContent = ["♥", "★", "♦", "♠", "♣", "✦"][i % 6];
      conf.appendChild(c);
    }
    if (!won) $("#burst").hidden = true; // 결과 창이 떠오르는 동안 뒤 글자가 겹쳐 비치지 않게(어둠 막은 화면이 바뀔 때 show() 가 걷는다)
    $("#result").classList.toggle("lost", !won);
    if (!won) { // 진 순간을 연달아 누른 손가락에 밑에서 뜬 단추가 눌리지 않게 0.5초 잠근다(이긴 창과 같은 규칙)
      const r = $("#result"); r.classList.add("lock"); setTimeout(() => r.classList.remove("lock"), 500);
      r.hidden = false; return;
    }
    // 이기면: 먼저 화면 가득 축하(얼굴 크게 + 친구들 춤 + 새 스티커 날아감) 2초 → 그다음 작은 정리 창
    celebrate(n);
    later(2000, () => openResult());
  });
}
// "다시!" 알약을 친구마다 머리 바로 위에(낮은 가로 화면은 얼굴 동그라미와 안 겹치게 발밑)
function placeCheers() {
  const rms = $$("#result .rm"), low = innerHeight <= 600;
  $$("#resultTears .cheer-say").forEach((b, i) => {
    const m = rms[i];
    b.style.left = m.offsetLeft + m.offsetWidth / 2 + "px";
    b.style.top = (low ? m.offsetTop + m.offsetHeight - b.offsetHeight * 0.8 : m.offsetTop - b.offsetHeight - 8) + "px";
    b.style.setProperty("--d", i * 0.1 + "s");
  });
}
// 진 순간 한 박자(결과 창이 뜨기 전 0.9초): 어두워짐 → 이긴 상대 얼굴이 자기 칸에서 가운데로 커지며 나옴 → "아빠 승리" + 친구 둘 깜짝
function loseBeat(w) {
  const from = oppRect(w), s = G.st.suit;
  $("#game").classList.add("veiled", "fell", "noinfo");
  burst(`${OPP[w].name} 승리`, "lose", [s, R.SUITS[(R.SUITS.indexOf(s) + 2) % 4]]);
  const f = Object.assign(document.createElement("img"), { className: "lose-face", src: OPP[w].img, alt: "" });
  $("#burst").prepend(f);
  if (CALM) return;
  const to = rect(f), dx = from.left + from.width / 2 - (to.left + to.width / 2), dy = from.top + from.height / 2 - (to.top + to.height / 2);
  try {
    f.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${from.width / to.width})` }, { offset: .75, transform: "scale(1.1)" }, { transform: "none" }],
      { duration: 380 / SPEED, easing: "cubic-bezier(.3, .8, .4, 1)" });
  } catch (e) { /* 옛 브라우저: 바로 가운데에 */ }
}
// 축하 화면 → 결과 창(한 번만). 축하 화면을 눌러서 넘겼으면(byTap) 연달아 누른 손가락에 밑에서 뜬 '한 판 더'·'처음'이 같이 눌리지 않게 0.5초 잠근다.
function openResult(byTap) {
  if (!G || G.phase !== "over" || G.resultOpen) return;
  G.resultOpen = true;
  const ce = $("#cele"), r = $("#result");
  if (ce) ce.hidden = true;
  if (byTap) { r.classList.add("lock"); setTimeout(() => r.classList.remove("lock"), 500); }
  r.hidden = false;
  sfx.applause();
  showGain(gen);
}
function celebrate(n) {
  let c = $("#cele");
  if (!c) { c = document.createElement("section"); c.id = "cele"; c.className = "cele"; c.setAttribute("aria-hidden", "true"); $("#app").appendChild(c); }
  const ms = ["H", "D", "S", "C"].map((s, i) => `<img class="cm cm${i}" src="${poseSrc(s, 2)}" alt="">`).join("");
  const st = n && n <= STICKERS.length ? stickerHTML(n - 1, "stk cele-st") : "";
  const stars = Array.from({ length: 16 }, (_, i) => `<i style="--a:${i * 22.5}deg;--d:${(i % 4) * 0.12}s">${ico("star")}</i>`).join("");
  // 폭죽 두 발: 화면 위쪽 두 모서리(얼굴·"승리!"·친구들을 안 가림), 점 12개씩, 소리와 같은 때 터진다
  const fw = [0, 1].map(k => `<div class="fw fw${k}">${Array.from({ length: 12 }, (_, i) => `<i style="--a:${i * 30}deg"></i>`).join("")}</div>`).join("");
  c.innerHTML = `<div class="cele-rays"></div><div class="cele-stars">${stars}</div>${fw}${ms}<img class="cele-face" src="${G.K.img}" alt=""><b class="cele-title">${G.K.name} 승리!</b>${st}`;
  // 눌러서 넘기기는 0.6초 뒤부터(마지막 카드를 연달아 누른 손가락에 축하가 바로 꺼지지 않게)
  const shown = performance.now();
  c.onpointerdown = () => { if (performance.now() - shown > 600 / SPEED) openResult(true); };
  c.hidden = false;
  $("#game").classList.add("cheering"); // 뒤에 남은 말풍선·칩은 숨긴다
}
// 결과 창: 이번 판 별 세기 → 다음 테마까지 막대 → 새 테마 열림
function showGain(g) {
  const k = G.kid, before = G.starsBefore, after = S.stars[k], earn = after - before;
  const box = $("#resultGain");
  const nx0 = P.nextGift(before), nx = P.nextGift(after);
  const fresh = P.newlyUnlocked(before, after);
  const dly = G.dailyDone ? `<span class="rg-daily">${ico("target")} 도전 성공 +${P.STAR.daily}${ico("star")}</span>` : "";
  let bar;
  if (fresh.length) {
    const t = fresh[fresh.length - 1];
    bar = `<div class="rg-unlock"><span class="rg-gift">${ico("gift")}</span><span class="rg-ut"><small>새 테마 열렸다!</small><b><i class="th-thumb" style="background-image:url('art/bg/${t.id}.webp')"></i>${t.name}</b></span><button type="button" class="rg-use" data-theme="${t.id}">바로 쓰기</button></div>`;
  } else if (nx) {
    const f0 = nx0 && nx0.theme.id === nx.theme.id ? nx0.frac : 0;
    bar = `<div class="rg-bar"><span class="sb-bar"><i style="width:${Math.round(f0 * 100)}%" data-to="${Math.round(nx.frac * 100)}"></i></span><span class="rg-next"><i class="th-thumb" style="background-image:url('art/bg/${nx.theme.id}.webp')"></i>별 ${nx.left}개 더 → 이 탁자!</span></div>`;
  } else bar = `<div class="rg-bar"><span class="rg-next">테마를 다 모았어요! ${ico("trophy")}</span></div>`;
  box.innerHTML = `<div class="rg-row"><span class="rg-stars">+<b id="rgNum">0</b>${ico("star")}</span><span class="rg-arrow">➜</span>` +
    `<span class="rg-total"><span class="rg-jar" aria-hidden="true">${ico("jar")}</span><small>별 저금통</small>${ico("star")}<b id="rgTotal">${before}</b></span></div>${dly}${bar}`; // +N ➜ 저금통 은 한 줄, 도전 보상은 따로
  const use = box.querySelector(".rg-use");
  if (use) {
    later(650, () => sfx.unlock());
    onTap(use, () => { sfx.suit(); S.theme[k] = use.dataset.theme; Save.save(S); applyTheme(k); use.textContent = "쓰는 중 ✓"; use.disabled = true; });
  }
  // 2~3초 축하: 별이 하나씩 저금통으로 날아가 퐁(숫자 올라감) → 다 들어가면 막대 채우기
  let i = 0;
  const steps = Math.min(earn, 15), num = $("#rgNum"), tot = $("#rgTotal");
  const tick = () => {
    i++;
    const got = Math.round(earn * i / steps), last = i >= steps;
    num.textContent = got;
    sfx.star();
    flyStar(num, tot);
    later(450, () => {
      tot.textContent = before + got;
      const t = tot.parentElement; t.classList.remove("bump"); void t.offsetWidth; t.classList.add("bump");
      if (last) { const bi = box.querySelector(".sb-bar i[data-to]"); if (bi) bi.style.width = bi.dataset.to + "%"; }
    });
    if (!last) later(130, tick);
  };
  if (steps > 0) later(500, tick);
}
// 별 하나가 from → to 로 날아간다(결과 창의 저금통, 게임 중엔 위 별 알약)
function flyStar(from, to, host = $("#result"), ms = 450) {
  const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
  const st = document.createElement("i");
  st.className = "rg-fly";
  st.innerHTML = ico("star");
  st.style.left = (a.left + a.width / 2) + "px";
  st.style.top = (a.top + a.height / 2) + "px";
  host.appendChild(st);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
  try {
    st.animate([
      { transform: "translate(-50%,-50%) scale(.6)", opacity: 1 },
      { transform: `translate(calc(-50% + ${dx / 2}px), calc(-50% + ${dy / 2 - 40}px)) scale(1.3)`, opacity: 1, offset: .5 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.7)`, opacity: .9 },
    ], { duration: ms / SPEED, easing: "ease-in-out", fill: "forwards" });
  } catch (e) { /* 옛 브라우저: 그냥 사라짐 */ }
  setTimeout(() => st.remove(), (ms + 30) / SPEED);
}
onTap($("#againBtn"), () => { sfx.pop(); startGame(G ? G.kid : S.last || "jaei"); });
onTap($("#homeBtn"), () => { sfx.tap(); stopAll(); G = null; show("home"); });
onTap($("#quitBtn"), () => { sfx.tap(); stopAll(); G = null; show("home"); });
// ← 로 첫 화면에 온 손가락의 뒤늦은 click(유령 클릭)이나 연달아 누른 두 번째 탭이 같은 자리의 "← PLAYGROUND" 링크로 게임을 나가지 않게:
// 그 링크에서 누르기 시작했고, 첫 화면이 뜬 지 0.5초가 지났을 때만 나간다(키보드는 그대로).
let downEl = null, homeDown = false;
document.addEventListener("pointerdown", e => { downEl = e.target; homeDown = performance.now() - homeAt > 500; }, true);
$(".back-hub").addEventListener("click", e => { if (e.detail && !(homeDown && e.currentTarget.contains(downEl))) e.preventDefault(); });
// 게임 시간이 끝나 안내 창(play-timer.js)이 덮이면 소리를 모두 끈다(저장된 🔊 설정과 판은 그대로)
new MutationObserver((_, ob) => { if (document.querySelector(".hub-play-over")) { ob.disconnect(); setMuted(true); } }).observe(document.body, { childList: true });

// 점검용 손잡이(게임에는 영향 없음)
window.__ONECARD = {
  P, get S() { return S; },
  R,
  get G() { return G; },
  get L() { return L; },
  get music() { return musicState(); },
  setRng(seed) { rng = R.mulberry32(seed); },
  // 점검: 내 차례에 손패·탁자를 바꿔 놓고 다시 그린다
  rig(fn) { fn(G.st); L.lastN = -1; render(); if (G.st.turn === 0 && G.st.winner < 0 && !G.st.pending) startMyTurn(); },
  cardEl, backEl,
};

// ?gallery=1 : 카드 52장 + 뒷면을 한눈에(그림 점검용)
function gallery() {
  const g = document.createElement("div");
  g.className = "gallery";
  for (const s of R.SUITS) {
    const row = document.createElement("div");
    row.className = "g-row";
    const tag = document.createElement("div");
    tag.className = `g-tag s-${s}`;
    tag.innerHTML = `<img src="${poseSrc(s, 1)}" alt=""><b>${R.SUIT_SYM[s]} ${MASCOT[s].name}</b><small>${MASCOT[s].kind}</small>`;
    row.appendChild(tag);
    for (let r = 1; r <= 13; r++) row.appendChild(cardEl({ id: s + r, s, r }));
    g.appendChild(row);
  }
  const last = document.createElement("div");
  last.className = "g-row";
  last.append(backEl());
  g.appendChild(last);
  document.body.appendChild(g);
}

layout();
show("home");
if (params.get("gallery")) gallery();
