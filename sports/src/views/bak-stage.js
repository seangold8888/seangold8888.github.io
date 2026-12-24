// 박 터뜨리기 그림(2.5D 무대): 운동장 그림판 + 장대 끝 박(그림 4장) + 단상 위 수비수 개 + 아이(shoot 아틀라스) + 콩주머니.
// 약속: createView({ root, kid, dog, juice, safe }) → { render(run, dt, mood), cue(ev), toScreen, actorRect, destroy }
// 그림을 못 받으면 단순한 모양으로 대신 그려 놀이는 이어진다(loadImage 는 한 번만 요청한다).
import { createStage } from "../render/stage.js?v=1";
import { createActor, loadKidSprites, loadImage } from "../render/sprites.js?v=1";
import { loadAtlas } from "../render/pose-card.js?v=1";
import * as R from "../events/bak-rules.js?v=1";

const ART = new URL("../../art/", import.meta.url).href, V = 1, TAU = Math.PI * 2;
const FONT = "PlayNunito, PlayRound, Pretendard Variable, Pretendard, system-ui, sans-serif";
const CANDY = ["#ff4d4d", "#ffd23f", "#3ec1ff", "#7cdb5a", "#ffffff", "#ff9a3c"];
const BAG = { tap: 74, big: 122, gold: 100, rainbow: 118 }, DOG_H = { cheddar: 235, olive: 215, roni: 175, dough: 400 }, BAK = 270;

export function createView({ root, kid, dog, juice, safe, gold = false }) {
  const st = createStage(root, { eventId: "bak" }), calm = juice.calm();
  const KH = 340 * (kid.scale || 1), im = {};
  for (const n of ["bak0", "bak1", "bak2", "bak3", "bag-red", "bag-blue", "bag-gold", "bag-rainbow", "pole", "stand", dog, ...(gold ? ["bakgold"] : [])]) loadImage(ART + `bak/${n}.webp?v=${V}`).then(x => { im[n] = x; });
  let actor = null, bg = null, run = null, eatT = 9, hitT = 9, burstT = -1, emptyT = 0, dogX = 0, dogTop = 0, prize = null, prizeT = 0;
  if (!["cheddar", "olive", "roni", "dough"].includes(dog)) dog = "cheddar";
  loadKidSprites(kid.id, ["idle"]).then(async sp => {
    for (const [k, f] of [["shoot", "shoot"], ["idle", "shoot-idle"], ["cheer", "shoot-cheer"]]) { const at = await loadAtlas(kid.id, f); if (at) sp.atlases[k] = at; }
    actor = createActor(sp);
  });
  loadImage(ART + "bg/field.webp?v=3").then(img => { if (img) bg = { img, sky: avg(img, 0, 0.03, "#2f7be8"), floor: avg(img, 0.96, 0.04, "#b08458") }; });
  function avg(img, y0, h, fb) { try { const c = document.createElement("canvas"); c.width = c.height = 1; const x = c.getContext("2d"); x.drawImage(img, 0, img.height * y0, img.width, img.height * h, 0, 0, 1, 1); const d = x.getImageData(0, 0, 1, 1).data; return `rgb(${d[0]},${d[1]},${d[2]})`; } catch (_) { return fb; } }

  /* ---------- 카메라: 아이~박이 흔들리는 끝까지 늘 다 보이게 ---------- */
  function frameCam(s) {
    const W = st.W || 1, H = st.H || 1, sa = safe(), short = W > H && H < 500;
    const left = R.KID_X - 125, right = R.AIM.x + s.P.amp[2] + BAK / 2 + 8, top = R.AIM.y - BAK / 2 - 40, bottom = 34;
    const bot = H - sa.bottom, fit = t => Math.min(W / (right - left), (H - t - bot) / (bottom - top));
    let topPx = sa.top + 4; if (!short && fit(sa.bannerBottom) >= fit(topPx) * 0.86) topPx = sa.bannerBottom;
    const k = fit(topPx), slack = H - topPx - bot - (bottom - top) * k;
    st.lookAt((left + right) / 2, bottom - (H - bot - slack * 0.35 - H / 2) / k, (k * 1000) / H);
    if (st.t < 0.1) { st.cam.x = st.cam.tx; st.cam.y = st.cam.ty; st.cam.zoom = st.cam.tzoom; }
  }
  function backdrop(g) {
    const v = st.view(), cx = st.cam.x, cy = st.cam.y, x0 = cx - v.w / 2 - 20, x1 = cx + v.w / 2 + 20, y0 = cy - v.h / 2 - 20, y1 = cy + v.h / 2 + 20;
    if (!bg) { g.fillStyle = "#6db7f2"; g.fillRect(x0, y0, x1 - x0, -80 - y0); g.fillStyle = "#b08458"; g.fillRect(x0, -80, x1 - x0, y1 + 80); return; }
    const Hi = Math.max(1000, ((v.w * 1.04 + 40) * bg.img.height) / bg.img.width), Wi = (Hi * bg.img.width) / bg.img.height, top = 40 - 0.93 * Hi;
    const sky = g.createLinearGradient(0, Math.min(y0, top - 300), 0, top); sky.addColorStop(0, "#1a56c9"); sky.addColorStop(1, bg.sky);
    g.fillStyle = sky; g.fillRect(x0, y0, x1 - x0, Math.max(0, top - y0) + 2);
    g.drawImage(bg.img, cx - Wi / 2, top, Wi, Hi);
    g.fillStyle = bg.floor; g.fillRect(x0, top + Hi - 1, x1 - x0, Math.max(0, y1 - top - Hi + 1));
    const yb = top + Hi, clear = bg.floor.startsWith("rgb(") ? bg.floor.replace("rgb(", "rgba(").replace(")", ",0)") : "rgba(176,132,88,0)";          // 그림판 아래 끝을 땅 색으로 부드럽게
    const fade = g.createLinearGradient(0, yb - 70, 0, yb); fade.addColorStop(0, clear); fade.addColorStop(1, bg.floor); g.fillStyle = fade; g.fillRect(x0, yb - 70, x1 - x0, 70);
  }
  const shadow = (g, x, y, w, a = 0.3) => { g.fillStyle = `rgba(40,25,10,${a})`; g.beginPath(); g.ellipse(x, y, w, w * 0.2, 0, 0, TAU); g.fill(); };
  function pic(g, name, x, y, w, rot = 0, sx = 1, sy = 1, fb = "#ffcf3a") {          // 가운데 기준
    g.save(); g.translate(x, y); g.rotate(rot); g.scale(sx, sy);
    const i = im[name];
    if (i) { const h = w * i.height / i.width; g.drawImage(i, -w / 2, -h / 2, w, h); }
    else { g.fillStyle = fb; g.beginPath(); g.arc(0, 0, w * 0.42, 0, TAU); g.fill(); }
    g.restore();
  }
  function label(g, x, y, text, fill, ink = "#fff", size = 40) {
    g.font = `900 ${size}px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle";
    const w = g.measureText(text).width + size;
    g.fillStyle = fill; g.beginPath(); g.roundRect(x - w / 2, y - size * 0.8, w, size * 1.6, size * 0.8); g.fill();
    g.fillStyle = ink; g.fillText(text, x, y + 2);
  }

  /* ---------- 장대 + 박 ---------- */
  function drawBak(g, s) {
    const x = R.bakX(s), th = Math.asin(Math.max(-0.95, Math.min(0.95, (x - R.POLE.x) / R.POLE.L))) + s.kick * 0.12, L = R.POLE.L;
    g.save(); g.translate(R.POLE.x, R.POLE.y); g.rotate(th);
    if (im.pole) g.drawImage(im.pole, -17, -L, 34, L + 20); else { g.fillStyle = "#4f86ff"; g.fillRect(-13, -L, 26, L + 20); }
    g.translate(0, -L); g.rotate(-th * 0.45);
    const e = Math.exp(-hitT * 7) * (hitT < 1 ? 1 : 0), sq = e * Math.cos(hitT * 34) * 0.14, n = burstT >= 0 ? 3 : s.stage;
    const glow = n === 2 ? 0.55 + Math.sin(st.t * 7) * 0.2 : 0;
    if (gold && n < 3 && !calm && Math.random() < 0.12) st.sparkle(x + (Math.random() - 0.5) * BAK, R.AIM.y + (Math.random() - 0.5) * BAK, "#fff3a0");
    if (glow || n === 3) { const r = BAK * (n === 3 ? 1.1 : 0.8), gr = g.createRadialGradient(0, 0, 10, 0, 0, r); gr.addColorStop(0, `rgba(255,240,150,${n === 3 ? 0.8 : glow})`); gr.addColorStop(1, "rgba(255,240,150,0)"); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); }
    const pop = n === 3 ? 1 + 0.5 * Math.exp(-burstT * 6) : 1;
    // 터진 그림은 아래로 늘어진 색종이까지 있어 위(리본)를 맞춰 조금 크게
    if (n === 3 && im.bak3) { const w = BAK * 1.62 * pop, h = w * im.bak3.height / im.bak3.width; g.drawImage(im.bak3, -w / 2, -BAK * 0.56, w, h);
      g.font = `900 ${w * 0.13}px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#e2283a";          // 현수막 글씨
      ["만", "세", "!"].forEach((c, i) => g.fillText(c, w * 0.006, -BAK * 0.56 + h * (0.4 + i * 0.19))); }
    else pic(g, gold && !n && im.bakgold ? "bakgold" : "bak" + n, 0, 0, BAK, 0, (1 + sq) * pop, (1 - sq) * pop);
    // 남은 칸(다음 단계까지)
    if (burstT < 0 && s.stage < 2) {
      const base = s.stage ? s.P.cells[0] : 0, total = R.goalCells(s) - base, done = s.cells - base, w = Math.min(26, 250 / total);
      g.fillStyle = "rgba(20,30,70,.55)"; g.beginPath(); g.roundRect(-total * w / 2 - 8, -BAK * 0.5 - 44, total * w + 16, 30, 15); g.fill();
      for (let i = 0; i < total; i++) { g.fillStyle = i < done ? "#ffd23f" : "rgba(255,255,255,.35)"; g.beginPath(); g.arc((i - (total - 1) / 2) * w, -BAK * 0.5 - 29, w * 0.36, 0, TAU); g.fill(); }
    }
    g.restore();
  }
  function drawStand(g) {
    const w = 560, x = R.GX + 40;
    shadow(g, x, 14, 300, 0.35);
    if (im.stand) { const h = -R.STAGE_Y + 26; g.drawImage(im.stand, x - w / 2, R.STAGE_Y - 12, w, h); }
    else { g.fillStyle = "#c98a4b"; g.fillRect(x - w / 2, R.STAGE_Y, w, 10 - R.STAGE_Y); }
  }

  /* ---------- 개: 서 있는 그림을 코드로 폴짝·납작(움직임만) ---------- */
  function drawDog(g, s) {
    const d = s.dog, h = DOG_H[dog], t = st.t, lp = R.leap(s), party = burstT >= 0;
    const hop = Math.max(lp, d.hop > 0 ? Math.sin((d.hop / 0.45) * Math.PI / 2) : 0);
    const top = Math.max(30, -(R.pathAt(R.GATE).y - R.STAGE_Y) - h * 0.72);          // 입이 콩주머니 길에 닿는 높이
    let sx = 1, sy = 1, lift = hop * top, tilt = 0, flip = true, x = d.x;
    if (d.mode !== "olive" || lp || d.hop) x += (R.GX + 30 - d.x) * hop * 0.7;
    const guard = R.guarded(s) && !party;
    if (party && burstT < 0.55) { const k = burstT / 0.55; lift = Math.sin(k * Math.PI) * 150; sx = 0.9; sy = 1.14; x += calm ? 0 : Math.sin(t * 50) * 5; }          // 깜짝!
    else if (party) { const w = (burstT - 0.55) * 7; lift = Math.abs(Math.sin(w)) * (h > 300 ? 50 : 95); tilt = Math.sin(w) * 0.1; flip = Math.floor(w / Math.PI / 2) % 2 === 0; const q = Math.max(0, 1 - Math.abs(Math.sin(w)) * 4); sy = 1 - q * 0.12; sx = 1 + q * 0.08; }          // 같이 신나서 폴짝폴짝
    else if (hop > 0.02) { sx = 0.94; sy = 1.08; tilt = -0.22 * hop; }
    else if (d.state === "chew") { const c = Math.sin(t * 16); sx = 1.03 + c * 0.03; sy = 0.97 - c * 0.03; }
    else if (d.state === "crouch") { const k = Math.min(1, d.t / 0.2); sy = 1 - 0.2 * k; sx = 1 + 0.1 * k; }
    else if (d.state === "alert") { sy = 0.9 + Math.sin(t * 20) * 0.012; sx = 1.05; x += Math.sin(t * 24) * 3; }
    else if (d.state === "nap") { flip = false; sy = 0.9 + Math.sin(t * 3) * 0.02; sx = 1.05; }
    else if (d.state === "rest") { flip = false; sy = 1 + Math.sin(t * 3) * 0.015; }
    else if (d.state === "walk") { flip = s.hold > 0.12 ? d.x > R.GX : d.dir < 0; const run = d.mode === "roni"; lift = Math.abs(Math.sin(t * (run ? 15 : 8))) * (run ? 16 : 9); if (run) tilt = -0.07; if (guard) { sy = 0.93; sx = 1.04; } }
    dogX = x; dogTop = R.STAGE_Y - h * sy - lift;
    shadow(g, x, R.STAGE_Y + 4, h * 0.34 * (1 - hop * 0.4), 0.32);
    g.save(); g.translate(x, R.STAGE_Y + 6 - lift); g.rotate(flip ? tilt * -1 : tilt); g.scale((flip ? -1 : 1) * sx, sy);
    if (im[dog]) g.drawImage(im[dog], -h / 2, -h, h, h); else { g.fillStyle = "#c98a4b"; g.beginPath(); g.ellipse(0, -h * 0.4, h * 0.4, h * 0.35, 0, 0, TAU); g.fill(); }
    g.restore();
    if (party) { label(g, x, dogTop - 30, burstT < 0.55 ? "깜짝!" : "우와~!", "#fff", "#c0392b", 36); return; }
    const by = R.STAGE_Y - h * sy - lift - 34;
    if (d.state === "chew" && hop < 0.3) label(g, x, by, "냠냠", "#fff", "#c0392b", 34);
    else if (d.state === "nap") label(g, x, by, "배불러~", "rgba(255,255,255,.92)", "#2a7a3b", 30);
    else if (d.state === "rest") label(g, x, by, "딴 데 보는 중", "rgba(255,255,255,.92)", "#2a7a3b", 28);
    else if (d.state === "alert" || d.state === "crouch") label(g, x, by, "!", "#ff3b3b", "#fff", 42);
    else if (d.full && hop < 0.3) label(g, x, by, "배불러", "rgba(255,255,255,.92)", "#2a7a3b", 30);
  }

  /* ---------- 조준: 점선 길(막히면 빨강) + 고리 ---------- */
  function drawAim(g, s, mood) {
    const rb = s.phase === "rainbow", block = !rb && !s.power && R.guarded(s), ready = rb || (R.canThrow(s) && !block && R.onTarget(s, "tap"));
    for (let i = 1; i < 13; i++) {
      const u = i / 13; const p = R.pathAt(u);
      if (block && u > R.GATE + 0.02) break;
      g.globalAlpha = 0.85; g.fillStyle = rb ? `hsl(${(i * 30 + st.t * 300) % 360},95%,60%)` : s.power ? "#ffd23f" : block ? "#ff4d4d" : "#fff";
      g.strokeStyle = "rgba(20,40,90,.45)"; g.lineWidth = 2; g.beginPath(); g.arc(p.x, p.y, 7, 0, TAU); g.fill(); g.stroke();
    }
    g.globalAlpha = 1;
    const lit = ready && mood.hint, r = 62 + (lit ? Math.sin(st.t * 18) * 6 : 0);
    g.lineWidth = lit ? 16 : 9; g.strokeStyle = lit ? "#ffd23f" : "rgba(255,255,255,.95)";
    g.beginPath(); g.arc(R.AIM.x, R.AIM.y, r, 0, TAU); g.stroke();
    g.lineWidth = 3; g.strokeStyle = "rgba(20,40,90,.55)"; g.beginPath(); g.arc(R.AIM.x, R.AIM.y, r + (lit ? 9 : 5.5), 0, TAU); g.stroke();
  }

  function drawBag(g, s, b) {
    const p = R.pathAt(Math.min(1, b.u)), w = BAG[b.kind], name = b.kind === "gold" ? "bag-gold" : b.kind === "rainbow" ? "bag-rainbow" : b.color ? "bag-red" : "bag-blue";
    const sure = b.kind === "gold" || b.kind === "rainbow", x = p.x + (sure ? (R.bakX(s) - R.AIM.x) * b.u * b.u : 0);
    for (let i = 3; i >= 1; i--) { const q = R.pathAt(Math.max(0, b.u - i * 0.06)); g.globalAlpha = 0.16; pic(g, name, q.x + (x - p.x), q.y, w * (1 - i * 0.1), b.u * 9 - i * 0.4); }
    g.globalAlpha = 1; pic(g, name, x, p.y, w, b.u * 9);
    if (sure && Math.random() < 0.8) st.sparkle(x + (Math.random() - 0.5) * 60, p.y + (Math.random() - 0.5) * 60, b.kind === "gold" ? "#ffe14a" : null);
  }

  /* ---------- 아이: 농구 던지기 그림을 다시 쓴다(공 자리에 콩주머니를 덮는다) ---------- */
  function kidPose(s, mood) {
    const sh = actor.atlas("shoot"), idle = actor.atlas("idle"), ch = actor.atlas("cheer");
    const loop = (at, t) => { const n = at.frames.length, f = Math.floor(t * (at.fps || 24)); if (!at.pingpong || n < 3) return f % n; const p = f % (2 * n - 2); return p < n ? p : 2 * n - 2 - p; };
    if (!sh) return ["idle", 0];
    const ev = sh.events || {}, rel = ev.release != null ? ev.release : Math.round(sh.frames.length * 0.5), cr = ev.crouch != null ? ev.crouch : Math.round(rel * 0.6), fps = (sh.fps || 30) * 2;
    if (burstT >= 0 && ch) return ["cheer", loop(ch, st.t)];
    if (s.hold >= 0) return ["shoot", Math.round(cr * Math.min(1, 0.35 + s.hold / R.BIG_HOLD * 0.65))];
    const f = rel + Math.floor(mood.throwT * fps);
    if (f < sh.frames.length - 1 && mood.throwT < 0.32) return ["shoot", f];
    if (mood.cheer > 0 && ch) return ["cheer", loop(ch, st.t)];
    return idle ? ["idle", loop(idle, st.t)] : ["shoot", 0];
  }
  function drawKid(g, s, mood) {
    const [act, idx] = kidPose(s, mood); actor.scrubFrame(act, idx);
    const k = s.hold >= 0 ? Math.min(1, s.hold / R.BIG_HOLD) : 0;
    actor.draw(g, R.KID_X, 0, KH, { ground: 0, squash: { x: 1 + k * 0.05, y: 1 - k * 0.05 }, tilt: mood.sad > 0 ? -0.05 : 0 });
    const at = actor.atlas(act), b = at && at.ball && at.ball[idx];
    if (!b || act === "cheer") return;
    const sc = KH / (at.height || 400), ax = at.anchor ? at.anchor.x : at.frames[idx].w / 2, ay = at.anchor ? at.anchor.y : at.frames[idx].h;
    const x = R.KID_X + (b[0] - ax) * sc + k * 30, y = (b[1] - ay) * sc * (1 - k * 0.05), min = (at.ballR || 40) * sc * 2.5;
    const kind = s.phase === "rainbow" ? "rainbow" : s.power || (k >= 1 ? "big" : "tap"), w = Math.max(min, BAG[kind] * (kind === "tap" ? 1 + k * 0.2 : kind === "big" ? 0.82 : 1));          // 큰 것도 얼굴을 덜 가리게
    if (k > 0.3 && !s.power && s.phase === "play") {          // 모으는 고리
      g.lineWidth = 12; g.lineCap = "round"; g.strokeStyle = "rgba(20,30,70,.35)"; g.beginPath(); g.arc(x, y, w * 0.75, 0, TAU); g.stroke();
      g.strokeStyle = k >= 1 ? "#ffd23f" : "#fff"; g.beginPath(); g.arc(x, y, w * 0.75, -Math.PI / 2, -Math.PI / 2 + TAU * k); g.stroke();
    }
    pic(g, kind === "gold" ? "bag-gold" : kind === "rainbow" ? "bag-rainbow" : s.nextId % 2 ? "bag-blue" : "bag-red", x, y, w, Math.sin(st.t * 3) * 0.06 + (k >= 1 ? Math.sin(st.t * 40) * 0.05 : 0));
  }
  function drawHand(g, s) {          // 남은 콩주머니 3칸(아이 발치)
    if (s.phase === "rainbow" || burstT >= 0) return;
    for (let i = 0; i < 3; i++) { const x = R.KID_X - 62 + i * 62 + (emptyT > 0 ? Math.sin(st.t * 50) * 5 : 0), y = 8; g.globalAlpha = i < s.hand ? 1 : 0.28; pic(g, (i + s.nextId) % 2 ? "bag-red" : "bag-blue", x, y, 54); }
    g.globalAlpha = 1;
  }

  /* ---------- 받은 깃발(황금 별): 박에서 튀어나와 가운데에서 크게 ---------- */
  function drawPrize(g) {
    const u = Math.min(1, prizeT / 0.45), e = 1 - Math.pow(1 - u, 3), v = st.view(), i = im[prize];
    const x = R.AIM.x + (st.cam.x - 40 - R.AIM.x) * e, y = R.AIM.y + (st.cam.y + v.h * 0.06 - R.AIM.y) * e, w = 300 * (0.3 + 0.7 * e) * (1 + 0.12 * Math.sin(Math.min(1, prizeT / 0.8) * Math.PI));
    const gr = g.createRadialGradient(x, y, 20, x, y, w * 1.05); gr.addColorStop(0, "rgba(255,250,200,.95)"); gr.addColorStop(1, "rgba(255,240,150,0)"); g.fillStyle = gr; g.beginPath(); g.arc(x, y, w * 1.05, 0, TAU); g.fill();
    if (i) pic(g, prize, x, y, w, calm ? 0 : Math.sin(prizeT * 5) * 0.06); else label(g, x, y, "깃발 1장!", "#2f6bff", "#fff", 60);
    if (!calm && Math.random() < 0.5) st.sparkle(x + (Math.random() - 0.5) * w, y + (Math.random() - 0.5) * w, "#ffe14a");
  }

  return {
    stage: st,
    render(s, dt, mood) {
      run = s; eatT += dt; hitT += dt; emptyT = Math.max(0, emptyT - dt); if (burstT >= 0) burstT += dt; if (prize) prizeT += dt;
      frameCam(s); st.begin(dt);
      st.add({ z: -1000, draw: backdrop });
      st.add({ z: -30, draw: g => drawBak(g, s) });
      st.add({ z: -20, draw: drawStand });
      if (burstT < 0) st.add({ z: -15, draw: g => drawAim(g, s, mood) });
      st.add({ z: -10, draw: g => drawDog(g, s) });
      if (actor) st.add({ z: 0, draw: g => drawKid(g, s, mood) });
      st.add({ z: 5, draw: g => drawHand(g, s) });
      for (const b of s.bags) st.add({ z: 12, draw: g => drawBag(g, s, b) });
      if (prize) st.add({ z: 60, draw: drawPrize });
      if (s.phase === "play" && s.stats.hits === 0 && s.t < 9 && s.dog.hop <= 0) st.add({ z: 40, draw: g => label(g, R.AIM.x, R.AIM.y + 175, "박이 고리에 오면 톡!", "#ffe14a", "#5a2b00", 36) });
      if (burstT >= 0 && burstT < 2.4 && !prize && st.parts.length < (calm ? 30 : 110)) {          // 박 속에서 쏟아지는 사탕·색종이
        const x = R.bakX(s); for (let i = 0; i < (calm ? 1 : 3); i++) st.parts.push({ x: x + (Math.random() - 0.5) * 200, y: R.AIM.y + 30, vx: (Math.random() - 0.5) * 420, vy: -160 * Math.random(), g: 700, life: 1.3, max: 1.3, r: 9 + Math.random() * 9, c: CANDY[(Math.random() * CANDY.length) | 0], kind: Math.random() < 0.5 ? "puff" : "star" });
      }
      st.flush(dt);
    },
    cue(ev) {
      const x = run ? R.bakX(run) : R.AIM.x, y = R.AIM.y;
      if (ev.type === "hit") {
        hitT = 0; const big = ev.cells > 1;
        if (!calm) { st.punch(big ? 0.05 : 0.02); st.shake(big ? 0.7 : 0.3); }
        st.burst(x, y, { n: calm ? 8 : big ? 34 : 18, speed: big ? 760 : 520, colors: CANDY });
      } else if (ev.type === "eat") { st.burst(R.GX, R.pathAt(R.GATE).y, { n: 8, speed: 260, colors: ["#fff", "#ffd9a0"] }); if (!calm) st.shake(0.25); }
      else if (ev.type === "crack" || ev.type === "open") { if (!calm) { st.punch(0.08); st.shake(1); } st.burst(x, y, { n: calm ? 12 : 46, speed: 800, colors: CANDY }); }
      else if (ev.type === "burst") { burstT = 0; if (!calm) { st.punch(0.1); st.shake(1.4); } st.burst(x, y, { n: calm ? 16 : 70, speed: 1000, life: 0.9, colors: CANDY }); }
      else if (ev.type === "empty") emptyT = 0.3;
      else if (ev.type === "prize") { const n = ev.art; loadImage(ART + `bak/${n}.webp?v=${V}`).then(i => { im[n] = i; prize = n; prizeT = 0; st.parts.length = 0; }); }
    },
    toScreen: (x, y) => st.toScreen(x, y),
    dogAt() { const p = st.toScreen(dogX, dogTop + (dog === "dough" ? 230 : -70)); return { x: Math.max(0.14, Math.min(0.86, p.x)), y: Math.max(0.2, Math.min(0.8, p.y)) }; },
    kidRect: () => st.rectPx(R.KID_X - KH * 0.28, -KH, R.KID_X + KH * 0.28, 0),
    // 배너·안내 글이 비켜 갈 자리 = 박이 흔들리는 칸(셸은 이 상자의 위쪽 45%를 피한다 → 높이를 두 배로 준다)
    actorRect() { const w = (run ? run.amp : 150) + BAK * 0.5; return st.rectPx(R.AIM.x - w, R.AIM.y - BAK * 0.6, R.AIM.x + w, R.AIM.y + BAK * 1.8); },
    destroy() { st.destroy(); },
  };
}
