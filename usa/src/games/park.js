// 캘리포니아 놀이공원(테마파크): 놀이기구 하루. 다섯 개 중에 골라서 → 줄 서고(투덜투덜! ⚡ 라이트닝 패스) → 타고, 세 번. 마지막은 불꽃놀이.
// 하루에 세 개만(다섯 살에게 다섯 개는 길다). 한 번이라도 탄 놀이기구는 '놀이기구 도감'에 남고, 다시 하면 안 탄 것을 고를 수 있다.
// 놀이기구 이름·그림 모두 이 게임만의 것(남의 영화·만화 이름을 쓰지 않는다).
// 퍼레이드 마스코트도 이 게임만의 구름토끼·별곰.
import { cover, text, star, sprite, Particles, Floaters, clamp, rr } from "../engine.js";
import { createQueue } from "./parkqueue.js?v=4";
import { unit, emo } from "./parkkit.js";
import { put } from "./parkart.js";
import { tint, thumb } from "./parktint.js";
import * as racers from "./parkracers.js?v=3";
import * as space from "./parkspace.js?v=3";
import * as pan from "./parkpan.js?v=3";
import * as toy from "./parktoy.js?v=4";
import * as web from "./parkweb.js?v=5";

const FIRE_COLORS = [["#ff5fa2", "#ffd1e8"], ["#ffd23f", "#fff4b8"], ["#5fd4ff", "#d8f6ff"], ["#9b7bff", "#e2d8ff"], ["#7cf06b", "#e0ffd8"]];
const RIDES = [
  { id: "racers", name: "사막 레이서", icon: "🏎️", sub: "사막 자동차 경주", c: "#e0603a", c2: "#ffb36b", mod: racers },
  { id: "space", name: "우주선 탈출", icon: "🚀", sub: "우주선 타고 탈출!", c: "#3a4a8a", c2: "#151a40", mod: space },
  { id: "pan", name: "하늘 돛단배", icon: "⛵", sub: "밤하늘 날아 구름 섬으로", c: "#5a3a9f", c2: "#1a1446", mod: pan },
  { id: "toy", name: "장난감 과녁", icon: "🎯", sub: "빙글빙글 콕콕 맞히기", c: "#d8344f", c2: "#ff9f5a", mod: toy },
  { id: "web", name: "거미줄 대작전", icon: "🕸️", sub: "거미줄로 도망 로봇 잡기", c: "#2a4ab0", c2: "#5a8aff", mod: web, ib: "rgba(10,20,70,.55)" },
];
// 카드에 넣는 실제 배경·탈것(이미 있는 놀이기구 그림). vw = 카드 그림 칸 높이에 대한 탈것 너비
const CARD_ART = {
  racers: { bg: "ride-desert", fx: 0.72, v: "ride-car", vw: 1.15 },
  space: { bg: "ride-hangar", fx: 0.08, v: "ride-pod", vw: 1.2 },
  pan: { bg: "ride-night", fx: 0.3, v: "ride-ship", vw: 0.82 },
  toy: { bg: "ride-booth", fx: 0.5, v: "ride-plate" },
  web: { bg: "ride-lab", fx: 0.12, v: "ride-copier", vw: 0.68 },
};
const DAY = 3;                 // 하루에 타는 놀이기구 수
const MEMO = "parkRides";      // 도감(한 번이라도 탄 놀이기구) 저장 이름
// 첫 줄은 길고(60분!), 다음 줄들은 짧다
const QUEUES = [{ minutes: 60, speed: 1 }, { minutes: 40, speed: 3 }, { minutes: 30, speed: 3.6 }];
const FIRE_SEC = 10;
// 시작 카드 글(장소 목록의 옛 '롤러코스터' 글 대신)
export const TITLE = "놀이기구 하루";
export const GOAL = "줄 서서 투덜이를 달래고 💬<br>놀이기구 다섯 개 중에 세 개 타기!<br>🏎️🚀⛵🎯🕸️";

// 도감 읽기·쓰기: 저장소가 막혀도 게임은 그냥 돈다.
function loadEver(env) {
  try {
    const v = env.memo ? env.memo(MEMO) : null;
    return Array.isArray(v) ? v.filter((id, i) => RIDES.some(rd => rd.id === id) && v.indexOf(id) === i) : [];
  } catch (e) { return []; }
}
function saveEver(env, list) {
  try { if (env.memo) env.memo(MEMO, list.slice()); } catch (e) { /* 저장 못 해도 계속 */ }
}

export function create(env) {
  const { sfx } = env;
  const easy = env.easy;
  const fx = new Particles(), fl = new Floaters();
  const BADGE = easy ? 4 : 5;
  let phase = "menu", t = 0, pt = 0, order = 0, queue = null, ride = null, rideId = "", cheeredDone = 0, melts = 0;
  let fireT = 0, launched = 0, nextAuto = 1, done = false, botT = 0;
  const results = {};
  const rockets = [], blasts = [];   // blasts = 터지는 순간의 큰 빛(0.25초)
  let flash = null;                  // 하늘이 그 불꽃 색으로 잠깐 밝아짐(0.12초)
  // 그림이 있으면 그림 마스코트, 아직 없으면 아래 도형 마스코트
  const walkBy = (ctx, kind, x, y, s, t2) => mascot(ctx, kind, x, y, s, t2, env.img("mascot-" + kind));
  const ever = loadEver(env);

  // 메뉴 카드 자리: 가로 화면은 위 3·아래 2, 세로 화면은 다섯 줄
  function cards() {
    const W = env.W, H = env.H, U = unit(env);
    const port = H > W * 1.05;
    const out = [];
    if (port) {
      const top = H * 0.235, avail = H - 190 * U - top, gap = 14 * U;
      const h = Math.min(170 * U, (avail - gap * 4) / 5), w = Math.min(W - 64, 620 * U);
      RIDES.forEach((rd, i) => out.push({ rd, x: (W - w) / 2, y: top + i * (h + gap), w, h, k: h / (206 * U), row: true }));
    } else {
      const top = H * 0.3, gap = 22 * U;
      const h = Math.min(300 * U, (H - 24 * U - top - gap) / 2), w = Math.min((W - 80 - gap * 2) / 3, 330 * U, h * 1.35);
      RIDES.forEach((rd, i) => {
        const r0 = i < 3 ? 0 : 1, n = r0 ? 2 : 3, j = r0 ? i - 3 : i;
        const left = (W - (w * n + gap * (n - 1))) / 2;
        out.push({ rd, x: left + j * (w + gap), y: top + r0 * (h + gap), w, h, k: h / (330 * U), row: false });
      });
    }
    return out;
  }
  function pick(rd) {
    if (results[rd.id]) { sfx.wrong(); env.toast("벌써 탔어요! 다른 걸 골라요 🙂", 1800); return; }
    sfx.pop();
    rideId = rd.id;
    if (!ever.includes(rd.id)) env.toast(`${rd.icon} 처음 타는 놀이기구! 도감에 넣으러 가요`, 2000);
    queue = createQueue(env, { mascot: walkBy, ...QUEUES[order], passes: 1, jokeIndex: order, first: order === 0, gate: { name: rd.name, icon: rd.icon, c: rd.c }, badgeNeed: BADGE, cheeredBefore: cheeredDone });
    phase = "queue"; pt = 0;
  }
  function launch(x, y) {
    rockets.push({ x, y: env.H + 10, tx: x, ty: y, age: 0, c: FIRE_COLORS[launched % FIRE_COLORS.length] });
    launched++; sfx.launch();
  }
  const totalCheered = () => cheeredDone + (queue ? queue.cheered : 0);
  const cur = () => (phase === "queue" ? queue : phase === "ride" ? ride : null);

  const api = {
    id: "park",
    update(dt) {
      t += dt; pt += dt;
      const U = unit(env);
      if (phase === "menu") {
        env.setScore(`🎢 ${order}/${DAY}`);
        env.setProgress(order / DAY * 0.9);
      } else if (phase === "queue") {
        queue.update(dt);
        env.setProgress((order + 0.25 * queue.progress()) / DAY * 0.9);
        if (queue.done) {
          cheeredDone += queue.cheered; melts += queue.melts;
          const rd = RIDES.find(x => x.id === rideId);
          ride = rd.mod.create(env);
          queue = null; phase = "ride"; pt = 0;
        }
      } else if (phase === "ride") {
        ride.update(dt);
        env.setProgress((order + 0.25 + 0.75 * ride.progress()) / DAY * 0.9);
        if (ride.done) {
          if (ride.release) ride.release();
          sfx.stopLoops();
          results[rideId] = ride.result;
          if (!ever.includes(rideId)) { ever.push(rideId); saveEver(env, ever); }
          ride = null; order++; pt = 0;
          if (order >= DAY) {
            phase = "fire"; fireT = 0;
            env.toast("마지막은 불꽃놀이! 하늘을 콕 🎆", 3000);
            sfx.fanfare();
          } else phase = "menu";
        }
      } else if (phase === "fire") {
        fireT += dt;
        if (fireT > nextAuto) { nextAuto += 1.4; launch(env.W * (0.2 + Math.random() * 0.6), env.H * (0.12 + Math.random() * 0.25)); }
        env.setProgress(0.9 + fireT / FIRE_SEC * 0.1);
        env.setScore(`🎆 ${launched}`);
        if (fireT > FIRE_SEC && !done) {
          done = true;
          // 오늘 탄 세 개의 점수 합(놀이기구마다 1~3, 최대 9)
          const sum = RIDES.reduce((n, rd) => n + (results[rd.id] ? results[rd.id].score : 0), 0);
          const badge = cheeredDone >= BADGE;
          const hiT = (easy ? 6 : 7) - (badge ? 1 : 0), midT = (easy ? 4 : 5) - (badge ? 1 : 0);
          const lines = RIDES.map(rd => results[rd.id] && results[rd.id].line).filter(Boolean);
          if (badge) lines.push("🏅 참을성 배지");
          lines.push(`📖 도감 ${ever.length}/${RIDES.length}`);
          env.finish({ stars: sum >= hiT ? 3 : sum >= midT ? 2 : 1, text: lines.join(" · "), chips: lines });
        }
      }
      for (const k of rockets) {
        k.age += dt;
        const p = Math.min(1, k.age / 0.7);
        k.y = env.H + 10 + (k.ty - env.H - 10) * (1 - (1 - p) * (1 - p));
        if (p >= 1 && !k.boom) {
          k.boom = true; sfx.boom();
          blasts.push({ x: k.tx, y: k.ty, c: k.c, age: 0 });
          // 다다다 눌러도 화면이 번쩍번쩍하지 않게 0.4초에 한 번만, 동작 줄이기면 안 한다
          if (!env.calm && (!flash || flash.age > 0.4)) flash = { c: k.c[0], age: 0 };
          fx.burst(k.tx, k.ty, 46, { color: [k.c[0], k.c[0], k.c[1]], speed: 300 * U, size: 7, gravity: 90, drag: 1.4, life: 1.5 });
          fx.burst(k.tx, k.ty, 14, { color: ["#fff"], speed: 120 * U, size: 3, gravity: 60, drag: 1, life: 1.1, kind: "star" });
        }
      }
      for (let i = rockets.length - 1; i >= 0; i--) if (rockets[i].boom) rockets.splice(i, 1);
      for (const b of blasts) b.age += dt;
      while (blasts.length && blasts[0].age > 0.25) blasts.shift();
      if (flash) flash.age += dt;
      fx.update(dt); fl.update(dt);
    },
    down(x, y, id) {
      if (phase === "menu") { const c = cards().find(c => x > c.x && x < c.x + c.w && y > c.y && y < c.y + c.h); if (c) pick(c.rd); }
      else if (phase === "fire") { if (y < env.H * 0.72 && y > 70) launch(x, y); }
      else { const c = cur(); if (c && c.down) c.down(x, y, id); }
    },
    move(x, y, id) { const c = cur(); if (c && c.move) c.move(x, y, id); },
    up(x, y, id) { const c = cur(); if (c && c.up) c.up(x, y, id); },
    release() { const c = cur(); if (c && c.release) c.release(); },
    bot(dt) {
      const c = cur();
      if (c) { c.bot(dt); return; }
      botT += dt;
      if (phase === "menu" && botT > 0.8) { botT = 0; const cs = cards().filter(k => !results[k.rd.id]); const k = cs.find(k => !ever.includes(k.rd.id)) || cs[0]; if (k) api.down(k.x + k.w / 2, k.y + k.h / 2); }
      if (phase === "fire" && botT > 0.7) { botT = 0; api.down(env.W * (0.15 + Math.random() * 0.7), env.H * (0.15 + Math.random() * 0.35)); }
    },
    draw(ctx) {
      const W = env.W, H = env.H, U = unit(env);
      if (phase === "queue") { queue.draw(ctx); fx.draw(ctx); fl.draw(ctx); return; }
      if (phase === "ride") { ride.draw(ctx); if (pt < 0.45) { ctx.fillStyle = `rgba(255,255,255,${1 - pt / 0.45})`; ctx.fillRect(0, 0, W, H); } return; }
      cover(ctx, env.img("bg-park"), 0, 0, W, H, 0.5, 0.42, 1.08);
      if (phase === "menu") {
        ctx.fillStyle = "rgba(30,15,60,.35)"; ctx.fillRect(0, 0, W, H);
        const portM = H > W * 1.05;
        text(ctx, order ? "다음엔 뭐 탈까?" : "뭐부터 탈까?", W / 2, H * (portM ? 0.116 : 0.132), (portM ? 42 : 48) * U, { color: "#fff", stroke: "#7b4bd0", lw: 10 * U });
        text(ctx, order ? `${DAY - order}개 남았어요! 카드를 콕` : "오늘은 다섯 개 중에 세 개! 카드를 콕", W / 2, H * (portM ? 0.157 : 0.186), 25 * U, { color: "#fff36b", stroke: "rgba(50,20,90,.85)", lw: 6 * U });
        dex(ctx, W / 2, H * (portM ? 0.198 : 0.25), U, ever, env);
        for (const c of cards()) card(ctx, c, results[c.rd.id], U, t, !ever.includes(c.rd.id), env);
        const kh = Math.min(170 * U, H * 0.16);
        sprite(ctx, env.kid("cheer", "player"), W * 0.1, H - 6, kh);
        sprite(ctx, env.kid("cheer", "buddy"), W * 0.9, H - 6, kh * 0.9, true);
      } else {
        // 불꽃놀이 피날레
        const a = Math.min(0.55, fireT / 2.5);
        ctx.fillStyle = `rgba(20,10,60,${a})`; ctx.fillRect(0, 0, W, H);
        if (flash && flash.age < 0.12) { ctx.globalAlpha = 0.2 * (1 - flash.age / 0.12); ctx.fillStyle = flash.c; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
        for (const k of rockets) {
          ctx.fillStyle = k.c[1];
          ctx.beginPath(); ctx.arc(k.tx, k.y, 4 * U, 0, 7); ctx.fill();
          ctx.strokeStyle = "rgba(255,230,180,.6)"; ctx.lineWidth = 3 * U;
          ctx.beginPath(); ctx.moveTo(k.tx, k.y); ctx.lineTo(k.tx, k.y + 30 * U); ctx.stroke();
        }
        const kh = Math.min(190 * U, H * 0.2);
        if (!env.hopping) {   // 결과 화면: 카드 옆(세로는 아래)에서 같은 두 아이가 뛰므로 여기서는 뺀다
          footShade(ctx, W * 0.42, H - 66 * U, kh * 0.26); footShade(ctx, W * 0.58, H - 66 * U, kh * 0.28);
          sprite(ctx, env.kid("cheer", "buddy"), W * 0.42, H - 70 * U, kh * 0.9, true);
          sprite(ctx, env.kid("cheer", "player"), W * 0.58, H - 70 * U, kh);
        }
        const span = W + 300 * U;
        for (let i = 0; i < 4; i++) {
          const px = ((fireT * 90 * U + i * span / 4) % span) - 150 * U;
          walkBy(ctx, i % 2 ? "bear" : "bunny", px, H - 14 * U, U * 0.9, fireT + i);
        }
        fireLight(ctx, blasts, fx.list, U);
        fl.draw(ctx); return;
      }
      fx.draw(ctx); fl.draw(ctx);
    },
    summary() {
      return { phase, order, day: DAY, ever: ever.slice(), rides: Object.fromEntries(Object.entries(results).map(([k, v]) => [k, v.score])), cheered: totalCheered(), melts, launched, ride: ride && ride.summary ? ride.summary() : null, queue: queue ? queue.summary() : null };
    },
    // 점검용
    menuCards: () => cards().map(c => ({ id: c.rd.id, x: c.x + c.w / 2, y: c.y + c.h / 2, w: c.w, h: c.h, ridden: !!results[c.rd.id], ever: ever.includes(c.rd.id) })),
    queueInfo: () => (queue ? queue.info() : null),
    queueMeter: v => queue && queue.setMeter(v),
    rideInfo: () => (ride && ride.info ? Object.assign({ id: ride.id }, ride.info()) : null),
  };
  return api;
}

// 놀이기구 도감 띠: 다섯 아이콘 중 탄 것만 또렷하게
// 카드·도감에 놓는 탈것 한 대. 과녁은 접시·풍선·병이 주인공이라 셋을 모아 그린다. 그림이 아직 없으면 false
function vehicle(ctx, env, rd, x, bottom, size, small) {
  const a = CARD_ART[rd.id], im = env.img(a.v);
  if (!im) return false;
  if (rd.id !== "toy") { put(ctx, im, x, bottom, size * a.vw); return true; }
  const ball = env.img("ride-balloon"), glass = env.img("ride-bottle");
  if (!ball || !glass) return false;
  if (!small) { put(ctx, tint(ball, "#4fb0ff"), x - size * 0.55, bottom - size * 0.06, size * 0.44); put(ctx, tint(glass, "#3fbf8f"), x + size * 0.56, bottom, size * 0.42); }
  put(ctx, tint(im, "#ff5f7a"), x, bottom, size * (small ? 0.9 : 0.68));
  return true;
}

function dex(ctx, x, y, U, ever, env) {
  const w = 470 * U, h = 52 * U;
  ctx.fillStyle = "rgba(255,255,255,.92)"; rr(ctx, x - w / 2, y - h / 2, w, h, h / 2); ctx.fill();
  ctx.lineWidth = 4 * U; ctx.strokeStyle = "#7b4bd0"; ctx.stroke();
  text(ctx, `📖 놀이기구 도감 ${ever.length}/${RIDES.length}`, x - w / 2 + 128 * U, y, 23 * U, { color: "#5a2a9a" });
  RIDES.forEach((rd, i) => {
    const ix = x - w / 2 + 270 * U + i * 42 * U;
    ctx.globalAlpha = ever.includes(rd.id) ? 1 : 0.28;
    const tall = { pan: 40, toy: 36, web: 40 }[rd.id] || 32;   // 띠(52U) 안에 들어가는 크기
    if (!vehicle(ctx, env, rd, ix, y + ({ pan: 17, toy: 16, web: 16 }[rd.id] || 9) * U, tall * U, true)) emo(ctx, rd.icon, ix, y, 30 * U);
    ctx.globalAlpha = 1;
  });
}

function card(ctx, c, res, U, t, fresh, env) {
  const { rd, x, y, w, h, row } = c;
  const k = clamp(c.k, 0.6, 1.1), kt = Math.max(0.78, k); // 그림 크기·글자 크기 비율
  const s = res ? 1 : 1 + Math.sin(t * 3 + x + y) * 0.015;
  ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.scale(s, s); ctx.translate(-w / 2, -h / 2);
  ctx.fillStyle = "rgba(0,0,0,.25)"; rr(ctx, 4, 8, w, h, 26 * U * k); ctx.fill();
  const bg = env.img(CARD_ART[rd.id].bg), art = bg && env.img(CARD_ART[rd.id].v);
  if (art) { artCard(ctx, c, res, U, t, fresh, env, bg, k, kt); ctx.restore(); return; }
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, rd.c2); g.addColorStop(1, rd.c);
  ctx.fillStyle = g; rr(ctx, 0, 0, w, h, 26 * U * k); ctx.fill();
  ctx.lineWidth = 5 * U; ctx.strokeStyle = "#fff"; ctx.stroke();
  const ix = row ? 96 * U * k + 10 * U : w / 2, iy = row ? h / 2 : h * 0.36;
  ctx.fillStyle = rd.ib || "rgba(255,255,255,.18)"; ctx.beginPath(); ctx.arc(ix, iy, 72 * U * k, 0, 7); ctx.fill();
  emo(ctx, rd.icon, ix, iy, 84 * U * k);
  const tx = row ? ix + 72 * U * k + (w - ix - 72 * U * k - 110 * U * k) / 2 : w / 2;
  text(ctx, rd.name, tx, row ? h * 0.36 : h * 0.68, 42 * U * kt, { color: "#fff", stroke: "rgba(0,0,0,.35)" });
  text(ctx, rd.sub, tx, row ? h * 0.66 : h * 0.84, 21 * U * kt, { color: "rgba(255,255,255,.92)", weight: 800 });
  badges(ctx, c, res, U, fresh, k, kt, tx, h * 0.88);
  ctx.restore();
}

// 12-25: 실제 배경과 탈것이 보이는 카드. 세로 카드는 위 62%, 줄 카드(휴대폰)는 왼쪽이 그림 칸이고 나머지는 카드 색 띠에 글자.
function artCard(ctx, c, res, U, t, fresh, env, bg, k, kt) {
  const { rd, w, h, row } = c, R = 26 * U * k;
  const pw = row ? h * 1.32 : w, ph = row ? h : h * 0.62;
  ctx.save(); rr(ctx, 0, 0, w, h, R); ctx.clip();
  const g = ctx.createLinearGradient(0, row ? 0 : ph, 0, h);
  g.addColorStop(0, rd.c); g.addColorStop(1, shade(rd.c));
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.drawImage(thumb(rd.id, bg, pw, ph, CARD_ART[rd.id].fx), 0, 0, pw, ph);
  // 그림 칸 바닥 그늘 + 띠와 만나는 흰 선
  const sg = ctx.createLinearGradient(0, ph * 0.55, 0, ph);
  sg.addColorStop(0, "rgba(20,8,40,0)"); sg.addColorStop(1, "rgba(20,8,40,.4)");
  ctx.fillStyle = sg; ctx.fillRect(0, ph * 0.55, pw, ph * 0.45);
  ctx.fillStyle = "rgba(255,255,255,.9)";
  if (row) ctx.fillRect(pw - 2 * U, 0, 4 * U, h); else ctx.fillRect(0, ph - 2 * U, w, 4 * U);
  const bob = res ? 0 : Math.sin(t * 2.4 + c.x + c.y) * 4 * U * k, size = row ? h * (rd.id === "toy" ? 0.76 : 0.92) : ph * 0.9, vb = ph * (row ? 0.86 : 0.93);
  ctx.fillStyle = "rgba(10,4,24,.35)"; ctx.beginPath(); ctx.ellipse(pw / 2, vb, size * 0.5, 7 * U * k, 0, 0, 7); ctx.fill();
  if (!vehicle(ctx, env, rd, pw / 2, vb + bob - 3 * U * k, size)) emo(ctx, rd.icon, pw / 2, ph / 2, size * 0.6);
  ctx.restore();
  rr(ctx, 0, 0, w, h, R); ctx.lineWidth = 5 * U; ctx.strokeStyle = "#fff"; ctx.stroke();
  const tx = row ? pw + (w - pw - (res ? 126 * U * k : 0)) / 2 : w / 2, low = row && fresh && !res;
  text(ctx, rd.name, tx, row ? h * (low ? 0.47 : 0.36) : h * 0.755, (row ? 38 : 40) * U * kt, { color: "#fff", stroke: "rgba(0,0,0,.35)" });
  text(ctx, rd.sub, tx, row ? h * (low ? 0.76 : 0.64) : h * 0.9, 21 * U * kt, { color: "rgba(255,255,255,.95)", weight: 800 });
  badges(ctx, c, res, U, fresh, k, kt, tx, row ? h * 0.86 : h * 0.52);
}
// 색을 조금 어둡게(띠 아래쪽)
function shade(hex) { return "#" + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.74).toString(16).padStart(2, "0")).join(""); }

// '처음!' 딱지와 '탔다!' 도장·별
function badges(ctx, c, res, U, fresh, k, kt, tx, starY) {
  const { w, h, row } = c;
  if (fresh && !res) {
    // 아직 도감에 없는 놀이기구: '처음!' 딱지
    const bw = 92 * U * kt, bh = 34 * U * kt, bx = w - bw - 14 * U, by = 12 * U;
    ctx.fillStyle = "#ffe14d"; rr(ctx, bx, by, bw, bh, bh / 2); ctx.fill();
    ctx.lineWidth = 3 * U; ctx.strokeStyle = "#e08a00"; ctx.stroke();
    text(ctx, "✨ 처음!", bx + bw / 2, by + bh / 2, 19 * U * kt, { color: "#8a4a00" });
  }
  if (res) {
    ctx.fillStyle = "rgba(255,255,255,.55)"; rr(ctx, 0, 0, w, h, 26 * U * k); ctx.fill();
    ctx.save(); ctx.translate(row ? w - 74 * U * k : w - 70 * U * k, row ? h / 2 : 64 * U * k); ctx.rotate(-0.2);
    ctx.strokeStyle = "#e0344f"; ctx.lineWidth = 6 * U; ctx.beginPath(); ctx.arc(0, 0, 52 * U * k, 0, 7); ctx.stroke();
    text(ctx, "탔다!", 0, -6 * U * k, 28 * U * kt, { color: "#e0344f" });
    ctx.restore();
    for (let i = 0; i < 3; i++) star(ctx, (row ? tx : w / 2) + (i - 1) * 44 * U * kt, row ? starY : h * 0.52, 18 * U * kt, i < res.score ? "#ffe14d" : "#ddd", i < res.score ? "#d97706" : "#aaa");
  }
}

// 발밑 그림자
function footShade(ctx, x, y, w) { ctx.fillStyle = "rgba(0,0,0,.22)"; ctx.beginPath(); ctx.ellipse(x, y, w, w * 0.2, 0, 0, 7); ctx.fill(); }

// 불꽃놀이 빛: 터지는 순간의 큰 빛 원 + 꼬리를 끄는 알갱이. 겹칠수록 밝아지게(lighter) 그린다.
const glows = {};   // 색마다 빛 원 그림 한 장(매 프레임 그라데이션을 새로 만들지 않게)
function glow(c) {
  if (glows[c[0]]) return glows[c[0]];
  const im = document.createElement("canvas"); im.width = im.height = 128;
  const x = im.getContext("2d"), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "#fff"); g.addColorStop(0.25, c[1]); g.addColorStop(0.55, c[0] + "88"); g.addColorStop(1, c[0] + "00");
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return (glows[c[0]] = im);
}
function fireLight(ctx, blasts, list, U) {
  ctx.save(); ctx.globalCompositeOperation = "lighter";
  for (const b of blasts) {
    const p = b.age / 0.25, R = (60 + 150 * p) * U;
    ctx.globalAlpha = 1 - p; ctx.drawImage(glow(b.c), b.x - R, b.y - R, R * 2, R * 2);
  }
  for (const p of list) {
    const k = 1 - p.age / p.life, a = Math.min(1, k * 1.5), r = p.r * U * (0.5 + k * 0.5) * Math.min(1, 0.12 + p.age * 2.4);   // 막 터졌을 때는 가늘게(흰 덩어리로 뭉치지 않게)
    if (p.kind === "star") { ctx.globalAlpha = a; star(ctx, p.x, p.y, p.r * 1.4, p.color, "rgba(0,0,0,0)", p.age * 6); continue; }
    // 혜성 모양 한 붓: 머리는 알갱이, 꼬리는 지나온 쪽으로 가늘어진다
    const sp = Math.hypot(p.vx, p.vy) || 1, ux = p.vx / sp, uy = p.vy / sp, len = r + sp * Math.min(p.age, 0.24);
    ctx.globalAlpha = a * 0.8; ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.moveTo(p.x - ux * len, p.y - uy * len); ctx.lineTo(p.x - uy * r, p.y + ux * r);
    ctx.quadraticCurveTo(p.x + (ux - uy) * r, p.y + (uy + ux) * r, p.x + ux * r, p.y + uy * r);
    ctx.quadraticCurveTo(p.x + (ux + uy) * r, p.y + (uy - ux) * r, p.x + uy * r, p.y - ux * r); ctx.closePath(); ctx.fill();
    // 머리 속 흰 심지(작은 네모면 충분하다)
    const q = r * 0.62; ctx.globalAlpha = a * 0.7 * Math.min(1, p.age * 3); ctx.fillStyle = "#fff"; ctx.fillRect(p.x - q / 2, p.y - q / 2, q, q);
  }
  ctx.restore();
}

export function mascot(ctx, kind, x, y, s, t, im) {
  const bob = Math.abs(Math.sin(t * 5)) * 8 * s;
  footShade(ctx, x, y + 2 * s, (kind === "bunny" ? 46 : 32) * s);
  if (im) { put(ctx, im, x, y + 4 * s - bob, (kind === "bunny" ? 122 : 112) * s * im.width / im.height); return; }
  ctx.save();
  ctx.translate(x, y - bob);
  if (kind === "bunny") {
    // 구름토끼: 몽실몽실 구름 몸통에 긴 귀
    ctx.fillStyle = "#ffffff"; ctx.strokeStyle = "#c9d6f2"; ctx.lineWidth = 3 * s;
    [[-16, -84, 10, 34], [16, -84, 10, 34]].forEach(([ex, ey, rx, ry], i) => {
      ctx.save(); ctx.translate(ex * s, ey * s); ctx.rotate((i ? 1 : -1) * 0.18);
      ctx.beginPath(); ctx.ellipse(0, 0, rx * s, ry * s, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#ffc1dc"; ctx.beginPath(); ctx.ellipse(0, 2 * s, rx * 0.5 * s, ry * 0.7 * s, 0, 0, 7); ctx.fill();
      ctx.restore(); ctx.fillStyle = "#ffffff";
    });
    [[0, -30, 34], [-28, -18, 22], [28, -18, 22], [0, -62, 28]].forEach(([cx, cy, rad]) => { ctx.beginPath(); ctx.arc(cx * s, cy * s, rad * s, 0, 7); ctx.fill(); });
    ctx.fillStyle = "#3a2a3a";
    ctx.beginPath(); ctx.arc(-9 * s, -64 * s, 3.5 * s, 0, 7); ctx.arc(9 * s, -64 * s, 3.5 * s, 0, 7); ctx.fill();
    ctx.fillStyle = "#ff9cc0"; ctx.beginPath(); ctx.arc(-17 * s, -56 * s, 5 * s, 0, 7); ctx.arc(17 * s, -56 * s, 5 * s, 0, 7); ctx.fill();
    ctx.strokeStyle = "#3a2a3a"; ctx.lineWidth = 2.5 * s; ctx.beginPath(); ctx.arc(0, -57 * s, 5 * s, 0.2, Math.PI - 0.2); ctx.stroke();
  } else {
    // 별곰: 노란 곰, 배에 별
    ctx.fillStyle = "#ffcf5a"; ctx.strokeStyle = "#d9962b"; ctx.lineWidth = 3 * s;
    [[-22, -84], [22, -84]].forEach(([ex, ey]) => { ctx.beginPath(); ctx.arc(ex * s, ey * s, 11 * s, 0, 7); ctx.fill(); ctx.stroke(); });
    ctx.beginPath(); ctx.ellipse(0, -28 * s, 30 * s, 32 * s, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -68 * s, 27 * s, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#fff1c9"; ctx.beginPath(); ctx.ellipse(0, -60 * s, 12 * s, 9 * s, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#3a2a1a";
    ctx.beginPath(); ctx.arc(-10 * s, -72 * s, 3.5 * s, 0, 7); ctx.arc(10 * s, -72 * s, 3.5 * s, 0, 7); ctx.arc(0, -63 * s, 3.5 * s, 0, 7); ctx.fill();
    star(ctx, 0, -26 * s, 14 * s, "#ffffff", "#f0a63a");
  }
  ctx.restore();
}
