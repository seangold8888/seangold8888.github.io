// 산타모니카 비치: 모래성 지키기. 모래성을 콕콕 쌓고, 밀려오는 파도는 콕 쳐서 막는다.
// 12-23: 성을 다 쌓은 뒤가 본게임 — 파도가 잦아지고, 연속으로 막으면 음이 올라가고, 58초부터 노을 + 마지막 큰 파도 하나.
import { text, emoji, sprite, Particles, Floaters, clamp, lerp, rng, rr, cover } from "../engine.js";
import { sky, palm, sandDots, smPier } from "./beachart.js";

const DURATION = 70;
const LAST = 58, BIG_AT = 61, BIG_END = 67;      // 노을 시작, 늦어도 큰 파도가 나오는 때, 늦어도 결판나는 때(초) — 다시 쌓을 3초를 남긴다
const DANGER = 0.75;                              // 파도가 여기를 넘으면 성이 떨리고 두근두근
const SCALE = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84]; // 연속으로 막을 때 올라가는 음
// 조개 장식 자리(성 가운데에서 떨어진 거리, 순수 장식 — 별 계산과 무관)
const SHELLS = [[-62, 14], [66, 15], [-112, 2], [114, 3], [-22, 22], [26, 23], [-148, -16], [150, -15]];

export function create(env) {
  const { sfx } = env;
  const easy = env.easy;
  const per = easy ? 4 : 6;
  const fx = new Particles(), fl = new Floaters();
  const r = rng(5);
  let t = 0, level = 0, build = 0, blocked = 0, crashes = 0, done = false, nextWave = 5, botT = 0, shake = 0, buildPop = 0;
  let dots = null, dotsKey = "";
  let full = false, side = r() < 0.5, streak = 0, misses = 0, spawned = 0, heartT = 0, flash = 0, hop = 0;
  let big = null, bigDone = 0, drum = false, dusk = false;
  let slow = true;   // 성을 늦게 다 쌓은(또는 아직 못 쌓은) 느린 손: 파도를 덜 몰아치고 큰 파도도 작게
  const shells = [];
  const waves = [];

  function geo() {
    const W = env.W, H = env.H, portrait = H > W;
    const u = clamp(Math.min(H / 820, W / 700), 0.7, 1.3);
    const horizon = H * (portrait ? 0.33 : 0.36);
    const shoreY = H * (portrait ? 0.47 : 0.52) + (t / DURATION) * H * 0.03;
    const castle = { x: W * 0.5, y: H * (portrait ? 0.84 : 0.86) };
    return { W, H, u, horizon, shoreY, castle, portrait };
  }
  const travelT = () => (easy ? lerp(7, 5, t / DURATION) : lerp(5.6, 3.7, t / DURATION));
  function foam(g, w, n) {
    const p = wavePos(w, g);
    fx.burst(p.x, p.y + p.h * 0.4, n, { color: ["#ffffff", "#dff5ff", "#bfe9ff"], speed: 150 * g.u, size: 6, gravity: 260, angle: -Math.PI / 2, spread: 2.6, life: 0.7 });
  }
  function spawn(g) {
    const k = t / DURATION;
    const hp = easy ? (k > 0.55 ? 2 : 1) : (k > 0.5 && r() < 0.5 ? 3 : 2);
    side = !side;
    // 두 번 연속 맞았으면 다음 파도는 30% 느리고 넓게 눌린다
    const kind = misses >= 2;
    if (kind) misses = 0;
    const w = { x0: g.W * (side ? 0.16 + r() * 0.26 : 0.58 + r() * 0.26), p: 0, T: travelT() * (kind ? 1.3 : 1), hp, max: hp, hitAge: 9, age: 0, wide: kind ? 1.3 : 1 };
    waves.push(w);
    sfx.waveRise(); foam(g, w, 9);
    if (spawned++ < 2) env.toast("파도가 와요! 콕 쳐서 막아요 🌊", 1400);
  }
  function spawnBig(g) {
    const hp = slow ? (easy ? 2 : 3) : easy ? 4 : level >= 5 && streak >= 4 ? 8 : 5;   // 힘들어하면 조금 작은 큰 파도
    big = { x0: g.W * 0.5, p: 0, T: BIG_END - t, hp, max: hp, hitAge: 9, age: 0, wide: 1.15, big: true };
    waves.push(big);
    sfx.waveRise(); sfx.splash(true); foam(g, big, 24);
    env.toast("마지막 큰 파도! 다다다 콕콕! 🌊", 2200);
  }
  // 성을 다 쌓은 뒤 파도 사이(초). 성이 무너져 있으면 다시 쌓을 틈을 더 준다.
  function gap() {
    const k = t / DURATION;
    if (slow) return easy ? lerp(8, 4.6, k) : lerp(6.4, 3.1, k);
    const q = clamp((t - 10) / 45, 0, 1);
    return (easy ? lerp(4.2, 3, q) : lerp(3, 1.7, q)) * (level < 5 ? 1.7 : streak < 4 ? 1.25 : 1);
  }
  function wavePos(w, g) {
    const x = lerp(w.x0, g.castle.x, w.p), y = lerp(g.shoreY + 6, g.castle.y - 60 * g.u, w.p);
    const up = Math.min(1, 0.35 + w.age / 0.4);
    if (w.big) {
      const bw = Math.min(g.W * 0.92, Math.max(g.W * 0.6, 430 * g.u)) * (0.62 + 0.38 * w.p) * (0.5 + 0.5 * w.hp / w.max) * up;
      return { x, y: y + 24 * g.u, w: bw, h: bw * 0.24 };
    }
    const s = (0.5 + 0.75 * w.p) * (0.55 + 0.45 * w.hp / w.max) * up;
    return { x, y, w: 300 * g.u * s, h: 70 * g.u * s };
  }
  function win(w, p, g) {
    w.dead = true; blocked++; streak++; misses = 0; hop = 0.5;
    const close = w.p >= DANGER;
    sfx.chime(SCALE[Math.min(SCALE.length - 1, streak - 1)] + 12, 0.26);
    if (shells.length < SHELLS.length) shells.push({ at: t, k: 1 + shells.length % 3 });
    if (w.big) {
      bigDone = t; flash = 0.35; shake = env.calm ? 0 : 0.5;
      sfx.bigBoom(); sfx.cheer(0.5);
      fx.burst(p.x, p.y, 40, { color: ["#ffffff", "#bfe9ff", "#7fd0f5"], speed: 560 * g.u, size: 9, gravity: 620, angle: -Math.PI / 2, spread: 3, life: 1.3 });
      fx.burst(p.x, p.y - 60 * g.u, 14, { color: ["#ffd23f", "#fff36b"], kind: "star", speed: 420 * g.u, gravity: 260, life: 1.2 });
      fl.add("큰 파도를 이겼다! 🎉", g.W / 2, g.H * 0.36, "#fff36b", Math.min(54, g.W * 0.085));
    } else if (close) {
      sfx.splash(true);
      fx.burst(p.x, p.y, 26, { color: ["#ffffff", "#bfe9ff", "#7fd0f5"], speed: 420 * g.u, size: 8, gravity: 640, angle: -Math.PI / 2, spread: 2.8 });
      fl.add("휴! 아슬아슬!", p.x, p.y - 60 * g.u, "#ffe14d", 40);
    } else {
      sfx.pop();
      fx.burst(p.x, p.y, 10, { color: ["#ffffff", "#bfe9ff"], speed: 300 * g.u, size: 7, gravity: 600, angle: -Math.PI / 2, spread: 2.6 });
      fl.add(streak >= 2 ? `${streak}연속!` : ["막았다!", "철썩 퐁!", "파도 안녕!"][blocked % 3], p.x, p.y - 40 * g.u, streak >= 3 ? "#ffe14d" : "#ffffff", Math.min(46, 30 + streak * 2));
    }
    // 화면이 비면 다음 파도를 당긴다(기다리는 시간이 없게)
    if (!slow && !waves.some(v => !v.dead)) nextWave = Math.min(nextWave, t + (easy ? 1.6 : 0.9));
  }
  function tapCastle(g, x, y) {
    if (level >= 5) { fx.burst(x, y, 6, { color: ["#fff36b", "#fff"], kind: "star", speed: 160, gravity: 100 }); sfx.star(); return; }
    build++; buildPop = 0.15;
    fx.burst(x, y, 6, { color: ["#e8c27a", "#d9a85c", "#f6dfa8"], speed: 200, size: 5, gravity: 700, angle: -Math.PI / 2, spread: 2 });
    if (build >= per) {
      build = 0; level++;
      if (level >= 5 && !full) {
        // 처음 완성한 순간: 이제부터 본게임
        full = true; slow = t > (easy ? 24 : 28); flash = 0.35; hop = 1.6;
        if (!slow) nextWave = Math.min(nextWave, t + 1.6);
        sfx.fanfare(); env.toast("이제 지켜라! 파도를 막아요 🛡️", 2200);
        fx.burst(g.castle.x, g.castle.y - 210 * g.u, 26, { color: ["#ffd23f", "#fff", "#ff8fb0"], kind: "star", speed: 380 * g.u, gravity: 260, life: 1.2 });
      } else sfx.level();
      fl.add(level >= 5 ? "모래성 완성! 🏰" : "뚝딱!", g.castle.x, g.castle.y - 230 * g.u, "#fff36b", level >= 5 ? 40 : 32);
      fx.burst(g.castle.x, g.castle.y - 80 * g.u, 18, { color: ["#ffd23f", "#fff"], kind: "star", speed: 260, gravity: 200 });
    } else sfx.build();
  }

  return {
    id: "santamonica",
    update(dt) {
      t += dt;
      const g = geo();
      if (t > 0.3 && t - dt <= 0.3) env.toast("모래성을 콕콕! 눌러서 쌓아요 🏰", 2600);
      const maxLive = full ? (easy ? 1 : streak >= 6 && level >= 5 ? 3 : 2) : 9;   // 세 개는 잘 막고 있을 때만
      if (t >= nextWave && t < LAST && t + travelT() < BIG_AT + (easy ? 0.5 : 2) && waves.length < maxLive) { spawn(g); nextWave = t + gap(); }
      if (t >= LAST && !dusk) { dusk = true; if (!waves.length) env.toast("해가 져요… 큰 게 온다! 👀", 2200); }
      if (t >= LAST && !drum) { drum = true; sfx.drumroll(); }
      if (!big && (t >= BIG_AT || (t >= LAST + 1.4 && !waves.length))) spawnBig(g);
      let danger = false;
      for (const w of waves) {
        // 큰 파도는 밀어내도 정해진 때에는 닿는다(끝나기 3초 전)
        w.p += w.big ? Math.max(dt / w.T, (1 - w.p) * dt / Math.max(dt, BIG_END - t)) : dt / w.T;
        w.hitAge += dt; w.age += dt;
        if (w.p >= DANGER) danger = true;
        if (w.p >= 1 && !w.dead) {
          w.dead = true; crashes++; streak = 0; misses++;
          if (w.big) bigDone = t;
          const lost = level > 0;
          level = Math.max(0, level - 1); build = 0; shake = 0.4;
          sfx.splash(true);
          fx.burst(g.castle.x, g.castle.y - 40 * g.u, 30, { color: ["#ffffff", "#bfe9ff", "#7fd0f5"], speed: 380, size: 7, gravity: 700, angle: -Math.PI / 2, spread: 2.6 });
          env.toast(lost ? "앗! 파도가 모래성을 쳤어요 🌊 다시 쌓아요!" : "철썩! 차가워요 💦", 1800);
        }
      }
      for (let i = waves.length - 1; i >= 0; i--) if (waves[i].dead) waves.splice(i, 1);
      // 아슬아슬: 심장 소리 두근두근(큰 파도는 오는 내내)
      heartT -= dt;
      if ((danger || (big && !bigDone)) && heartT <= 0) { heartT = danger ? 0.45 : 0.6; sfx.heart(danger ? 0.75 : 0.5); }
      if (danger && !env.calm) shake = Math.max(shake, 0.12);
      flash = Math.max(0, flash - dt); hop = Math.max(0, hop - dt);
      shake = Math.max(0, shake - dt); buildPop = Math.max(0, buildPop - dt);
      fx.update(dt); fl.update(dt);
      env.setProgress(t / DURATION);
      env.setScore(`🏰 ${level}/5 · 🌊 ${blocked}`);
      // 큰 파도까지 이기고 성이 온전하면 기다리지 않고 그 기분 그대로 끝낸다
      if ((t >= DURATION || (bigDone && level >= 5 && t > bigDone + 2.2)) && !done) {
        done = true;
        const stars = level >= 5 ? 3 : level >= 3 ? 2 : 1;
        env.finish({ stars, text: `모래성 ${level}층! 파도를 ${blocked}번 막았어요 🏖️` });
      }
    },
    down(x, y) {
      const g = geo();
      // 파도가 먼저(가까운 것부터)
      const order = waves.slice().sort((a, b) => b.p - a.p);
      for (const w of order) {
        const p = wavePos(w, g);
        const dx = (x - p.x) / (p.w * 0.6 * w.wide), dy = (y - p.y) / ((p.h * 1.3 + 30 * g.u) * w.wide);
        if (dx * dx + dy * dy <= 1) {
          w.hp--; w.hitAge = 0;
          sfx.splash(false);
          fx.burst(x, y, 12, { color: ["#ffffff", "#bfe9ff"], speed: 260, size: 6, gravity: 600, angle: -Math.PI / 2, spread: 2.4 });
          if (w.hp <= 0) win(w, p, g);
          else w.p = Math.max(0, w.p - (w.big ? 0.05 : 0.06));
          return;
        }
      }
      const c = g.castle, U = g.u;
      if (Math.abs(x - c.x) < 150 * U && y > c.y - 250 * U && y < c.y + 50 * U) tapCastle(g, x, y);
    },
    bot(dt) {
      botT += dt;
      if (botT < 0.13) return;
      botT = 0;
      const g = geo();
      const w = waves.filter(v => v.p > 0.2).sort((a, b) => b.p - a.p)[0];
      if (w) { const p = wavePos(w, g); this.down(p.x, p.y); }
      else if (level < 5) this.down(g.castle.x, g.castle.y - 60 * g.u);
    },
    draw(ctx) {
      const g = geo(), { W, H, u: U, horizon, shoreY } = g;
      const near = waves.reduce((m, w) => Math.max(m, w.p), 0);
      const sx = shake > 0 ? Math.sin(t * 60) * 6 * shake : 0;
      ctx.save(); ctx.translate(sx, 0);
      const bgi = env.img && env.img("bg-santamonica");
      if (bgi) cover(ctx, bgi, 0, 0, W, H, 0.5, 0.5);   // 11-21 드리미나 그림 배경(수평선 35%·물가 52% — 게임 좌표와 같은 자리)
      else {
      sky(ctx, W, H, horizon, t, 0.12);
      // 먼 바다
      const sea = ctx.createLinearGradient(0, horizon, 0, shoreY);
      sea.addColorStop(0, "#2a78c8"); sea.addColorStop(1, "#46c1e6");
      ctx.fillStyle = sea; ctx.fillRect(-10, horizon, W + 20, shoreY - horizon + 2);
      ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = 2;
      for (let i = 0; i < 9; i++) {
        const y = horizon + (shoreY - horizon) * (i + 0.5) / 9, off = (t * 20 * (1 + i * 0.2) + i * 77) % 140;
        for (let x = -140 + off; x < W; x += 140) { ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 15, y - 4, x + 30, y); ctx.stroke(); }
      }
      smPier(ctx, W, H, horizon, t);
      // 모래사장
      const sand = ctx.createLinearGradient(0, shoreY, 0, H);
      sand.addColorStop(0, "#d9b77a"); sand.addColorStop(0.12, "#f2d9a0"); sand.addColorStop(1, "#ecc77f");
      ctx.fillStyle = sand; ctx.fillRect(-10, shoreY, W + 20, H - shoreY);
      const key = W + "x" + H;
      if (key !== dotsKey) { dots = sandDots(W, H, shoreY + 20, 8); dotsKey = key; }
      ctx.fillStyle = "rgba(170,120,60,.25)";
      for (const [x, y, rr2] of dots) { ctx.beginPath(); ctx.arc(x, y, rr2, 0, 7); ctx.fill(); }
      // 물가 거품
      ctx.fillStyle = "rgba(255,255,255,.85)";
      ctx.beginPath(); ctx.moveTo(-10, shoreY - 4);
      for (let x = -10; x <= W + 10; x += 20) ctx.lineTo(x, shoreY + 4 + Math.sin(x * 0.04 + t * 2) * 4);
      ctx.lineTo(W + 10, shoreY - 6); ctx.closePath(); ctx.fill();
      }
      if (!bgi) palm(ctx, W * 0.05, shoreY + 10, H * 0.3, 0.12, t);
      if (!bgi) palm(ctx, W * 0.13, shoreY + 6, H * 0.24, -0.1, t + 1);
      if (t > LAST - 1.5) {   // 막판 노을
        const a = clamp((t - LAST + 1.5) / 3, 0, 1), dk = ctx.createLinearGradient(0, 0, 0, H);
        dk.addColorStop(0, `rgba(214,70,96,${0.46 * a})`); dk.addColorStop(0.4, `rgba(255,140,60,${0.4 * a})`); dk.addColorStop(1, `rgba(255,150,70,${0.16 * a})`);
        ctx.fillStyle = dk; ctx.fillRect(-10, 0, W + 20, H);
      }
      // 모래성(파도가 코앞이면 덜덜 떨린다)
      const quake = near >= DANGER && !env.calm ? Math.sin(t * 70) * 3 * U : 0;
      ctx.save(); ctx.translate(quake, 0);
      const cim = env.img && env.img("castle" + Math.max(1, level));
      if (cim) {   // 12-22 쌓는 단계마다 그림 한 장(맨 처음은 낮은 모래 더미를 작게)
        const k = U * (1 + buildPop * 0.4), cw = (level ? 290 : 190) * k, ch = cw * cim.height / cim.width;
        ctx.fillStyle = "rgba(120,80,30,.22)"; ctx.beginPath(); ctx.ellipse(g.castle.x, g.castle.y + 12 * U, cw * 0.52, 18 * U, 0, 0, 7); ctx.fill();
        ctx.drawImage(cim, g.castle.x - cw / 2, g.castle.y + 24 * U - ch, cw, ch);
      } else castle(ctx, g.castle.x, g.castle.y, U * (1 + buildPop * 0.4), level, t);
      // 막을 때마다 하나씩 붙는 조개
      shells.forEach((s, i) => {
        const im = env.img && env.img("shell" + s.k), a = t - s.at, k = a < 0.3 ? (a < 0.18 ? a / 0.18 * 1.4 : 1.4 - (a - 0.18) / 0.12 * 0.4) : 1;
        if (!im) return;
        const h = 34 * U * k, w = h * im.width / im.height;
        ctx.drawImage(im, g.castle.x + SHELLS[i][0] * U - w / 2, g.castle.y + SHELLS[i][1] * U - h * 0.6, w, h);
      });
      ctx.restore();
      if (flash > 0) {   // 완성·승리 순간 깃발 쪽이 번쩍
        const fy = g.castle.y - 180 * U, gl = ctx.createRadialGradient(g.castle.x, fy, 10, g.castle.x, fy, 260 * U);
        gl.addColorStop(0, `rgba(255,250,200,${flash * 2.4})`); gl.addColorStop(1, "rgba(255,250,200,0)");
        ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(g.castle.x, fy, 260 * U, 0, 7); ctx.fill();
      }
      // 쌓기 진행 칸
      if (level < 5) {
        const bw = 26 * U, gap = 6 * U, total = per * bw + (per - 1) * gap, bx = g.castle.x - total / 2, by = g.castle.y + 34 * U;
        for (let i = 0; i < per; i++) { ctx.fillStyle = i < build ? "#ff9a3c" : "rgba(255,255,255,.75)"; rr(ctx, bx + i * (bw + gap), by, bw, 12 * U, 6 * U); ctx.fill(); }
        if (!waves.some(w => w.p > 0.45)) emoji(ctx, "👆", g.castle.x + 110 * U, g.castle.y - 40 * U + Math.sin(t * 7) * 8, 46 * U);
      }
      // 아이들
      const kh = H * (g.portrait ? 0.2 : 0.27);
      const kx = g.portrait ? W * 0.13 : W * 0.24;
      const jy = hop > 0 && !env.calm ? Math.abs(Math.sin(hop * 9)) * 26 * U : 0;   // 신나서 폴짝
      sprite(ctx, env.kid("beach", "player"), g.castle.x - (g.castle.x - kx), g.castle.y + 40 * U - jy, kh);
      sprite(ctx, env.kid("beach", "buddy"), W - kx, g.castle.y + 40 * U - jy * 0.8, kh * 0.92, true);
      // 파도
      for (const w of waves.slice().sort((a, b) => a.p - b.p)) drawWave(ctx, wavePos(w, g), w, t, env.img && env.img("wave"));
      fx.draw(ctx); fl.draw(ctx);
      ctx.restore();
    },
    summary() { return { level, blocked, crashes, streak, shells: shells.length, waves: waves.length, big: !!big, bigDone: Math.round(bigDone * 10) / 10 }; },
  };
}

// 파도 그림과 똑같은 모양의 빨간 판(한 번만 만든다)
let redC = null;
function redWave(im) {
  if (redC) return redC;
  redC = document.createElement("canvas"); redC.width = im.width; redC.height = im.height;
  const c = redC.getContext("2d");
  c.drawImage(im, 0, 0); c.globalCompositeOperation = "source-in"; c.fillStyle = "#ff3b30"; c.fillRect(0, 0, im.width, im.height);
  return redC;
}

function drawWave(ctx, p, w, t, im) {
  const { x, y } = p, hw = p.w / 2, h = p.h;
  const wob = w.hitAge < 0.2 ? Math.sin(w.hitAge * 60) * 6 : 0;
  ctx.save(); ctx.translate(x + wob, y);
  if (im) {
    const iw = p.w * 1.12, ih = iw * im.height / im.width;
    ctx.save(); ctx.rotate(Math.sin(t * 5 + w.hp) * 0.025);
    if (w.p >= DANGER) {   // 코앞: 빨간 테두리가 깜빡
      const k = 1.09, red = redWave(im);
      ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 16);
      ctx.drawImage(red, -iw * k / 2, h * 0.6 - ih * (k + 1) / 2, iw * k, ih * k);
      ctx.globalAlpha = 1;
    }
    ctx.drawImage(im, -iw / 2, h * 0.6 - ih, iw, ih); ctx.restore();
    for (let i = 0; i < w.hp; i++) { const dx = (i - (w.hp - 1) / 2) * 20; ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(dx, h * 0.18, 8, 0, 7); ctx.fill(); ctx.fillStyle = "#1f6fb2"; ctx.beginPath(); ctx.arc(dx, h * 0.18, 5.5, 0, 7); ctx.fill(); }
    ctx.restore(); return;
  }
  const g = ctx.createLinearGradient(0, -h, 0, h * 0.5);
  g.addColorStop(0, "#9be3ff"); g.addColorStop(0.5, "#3fb2e8"); g.addColorStop(1, "rgba(63,178,232,.35)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-hw, h * 0.4);
  ctx.bezierCurveTo(-hw * 0.8, -h * 0.6, -hw * 0.2, -h * 1.15, hw * 0.25, -h);
  ctx.bezierCurveTo(hw * 0.65, -h * 0.9, hw * 0.55, -h * 0.35, hw * 0.35, -h * 0.4);
  ctx.bezierCurveTo(hw * 0.6, -h * 0.2, hw * 0.9, 0, hw, h * 0.4);
  ctx.closePath(); ctx.fill();
  // 하얀 거품 볏
  ctx.fillStyle = "#ffffff";
  for (let i = 0; i < 7; i++) {
    const k = i / 6, bx = lerp(-hw * 0.75, hw * 0.45, k), by = -h * (0.55 + 0.45 * Math.sin(k * Math.PI)) + Math.sin(t * 6 + i) * 2;
    ctx.beginPath(); ctx.arc(bx, by, h * (0.16 + 0.06 * Math.sin(k * 3)), 0, 7); ctx.fill();
  }
  ctx.fillStyle = "rgba(255,255,255,.7)";
  ctx.beginPath(); ctx.ellipse(0, h * 0.38, hw, h * 0.12, 0, 0, 7); ctx.fill();
  // 남은 힘(물방울 점)
  for (let i = 0; i < w.hp; i++) { ctx.fillStyle = "#1f6fb2"; ctx.beginPath(); ctx.arc((i - (w.hp - 1) / 2) * 16, -h * 0.25, 5, 0, 7); ctx.fill(); }
  ctx.restore();
}

function castle(ctx, x, y, U, level, t) {
  const sand = "#e9c47e", dark = "#c9974f", light = "#f6dfaa";
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = "rgba(120,80,30,.25)"; ctx.beginPath(); ctx.ellipse(0, 6 * U, 150 * U, 22 * U, 0, 0, 7); ctx.fill();
  ctx.fillStyle = sand; ctx.beginPath(); ctx.ellipse(0, 0, 130 * U, 26 * U, 0, 0, 7); ctx.fill();
  const block = (bx, by, w, h) => {
    ctx.fillStyle = sand; ctx.fillRect(bx, by, w, h);
    ctx.fillStyle = dark; ctx.fillRect(bx + w - 8 * U, by, 8 * U, h);
    ctx.fillStyle = light; ctx.fillRect(bx, by, 6 * U, h);
    const m = Math.max(2, Math.round(w / (22 * U)));
    const mw = w / (m * 2 - 1);
    for (let i = 0; i < m; i++) { ctx.fillStyle = sand; ctx.fillRect(bx + i * 2 * mw, by - 12 * U, mw, 12 * U); }
  };
  if (level >= 1) { ctx.fillStyle = sand; ctx.beginPath(); ctx.ellipse(0, -6 * U, 105 * U, 50 * U, 0, Math.PI, 0); ctx.fill(); ctx.fillStyle = light; ctx.beginPath(); ctx.ellipse(-30 * U, -30 * U, 30 * U, 12 * U, -0.3, 0, 7); ctx.fill(); }
  if (level >= 2) { block(-85 * U, -96 * U, 170 * U, 70 * U); ctx.fillStyle = "#8a5a2b"; ctx.beginPath(); ctx.ellipse(0, -40 * U, 16 * U, 22 * U, 0, Math.PI, 0); ctx.rect(-16 * U, -40 * U, 32 * U, 14 * U); ctx.fill(); }
  if (level >= 3) block(-30 * U, -176 * U, 60 * U, 80 * U);
  if (level >= 4) { block(-98 * U, -150 * U, 42 * U, 56 * U); block(56 * U, -150 * U, 42 * U, 56 * U); }
  if (level >= 5) {
    const flag = (fx2, fy, c) => {
      ctx.strokeStyle = "#7a5230"; ctx.lineWidth = 3 * U; ctx.beginPath(); ctx.moveTo(fx2, fy); ctx.lineTo(fx2, fy - 46 * U); ctx.stroke();
      ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(fx2, fy - 46 * U); ctx.lineTo(fx2 + (26 + Math.sin(t * 6) * 4) * U, fy - 38 * U); ctx.lineTo(fx2, fy - 30 * U); ctx.closePath(); ctx.fill();
    };
    flag(0, -188 * U, "#ff5f6d"); flag(-77 * U, -162 * U, "#4fc3f7"); flag(77 * U, -162 * U, "#ffd23f");
    [[-60, -60], [40, -70], [-20, -120], [70, -30], [-90, -20]].forEach(([sx2, sy2], i) => { ctx.fillStyle = i % 2 ? "#ffb3c6" : "#fff"; ctx.beginPath(); ctx.ellipse(sx2 * U, sy2 * U, 7 * U, 5 * U, 0.4, 0, 7); ctx.fill(); });
  }
  ctx.restore();
}
