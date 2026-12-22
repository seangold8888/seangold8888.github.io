// ZField: what a grown pup has earned, shown inside the three games (Canvas2D, drawn by the game's own loop).
// Reads window.ZGrowth.view(id) only (cached there). Nothing is stored here, nothing changes scores or sizes.
// Shows only for a Grown pup (stage 2) of rank 1+ (Scout, Ranger, Captain, Champion, Legend), except the guard dog:
// 12-22 any adopted pup stands by the pizza at its own growth stage; the pennant still needs a rank.
(() => {
"use strict";
const PI = Math.PI, TAU = PI * 2;
const RM = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
const SRC = document.currentScript && document.currentScript.src || location.href;
const FILE = ["olive", "dough", "roni", "cheddar"];
const RC = ["", "#3fae5a", "#2f7fe0", "#e0453a", "#f2b632", "#8b5cf6"];   // rank colour 1..5
const DC = ["#a9b84a", "#f6e7c8", "#d8402f", "#f59a23"];                 // pup trim
const INK = "#3b2a1a", GOLD = "#ffd65a";
// breed posture: [step speed, bob, sway, wag, guard height (Dough biggest, Roni smallest), danger lean]
const G = [[9, .035, .05, .02, .85, .05], [6, .02, .02, .01, 1, .1], [13, .02, .04, .03, .7, .07], [8, .03, .07, .06, .9, .04]];
const Z = { wind: [0, 1] };   // where a scarf streams from the plane (unit vector). [0,1] = down the screen.

function view(id) {
  const zg = window.ZGrowth; if (!zg || !G[id]) return null;
  let v; try { v = zg.view(id); } catch (e) { return null; }
  return v && v.stage >= 2 && v.rank >= 1 ? v : null;
}
const rk = v => Math.min(5, v.rank | 0);
const sk = (v, game) => Math.max(0, Math.min(3, (v.skills && v.skills[game]) | 0));
const pics = {};
// 12-22 Olive = the slim picture from the pup room; the old round one stays out.
const picSrc = (id, st) => new URL(st === 0 || st === 1 ? "../village/mypup/" + FILE[id] + (st ? "_junior" : "_baby") + ".webp" :
  id === 0 ? "../village/olive_sit.webp" : "../parade/art/g/dog_" + FILE[id] + "_1.webp", SRC).href;
function pic(id, st = 2) {
  const k = id * 3 + st;
  if (!pics[k]) { pics[k] = new Image(); pics[k].src = picSrc(id, st); }
  const im = pics[k]; return im.complete && im.naturalWidth ? im : null;
}
function star(ctx, x, y, R, col, a) {   // four-point sparkle
  ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = col; ctx.beginPath();
  for (let i = 0; i < 8; i++) { const q = i * PI / 4, d = i % 2 ? R * .35 : R; ctx.lineTo(x + Math.cos(q) * d, y + Math.sin(q) * d); }
  ctx.closePath(); ctx.fill(); ctx.restore();
}
const twinkle = (t, k) => RM ? .8 : .45 + .55 * Math.abs(Math.sin(t * 3 + k * 1.7));

// A pole from (0,0) up to (0,-L) with the rank pennant flying to +x. Shape, size and trim tell the rank.
function flag(ctx, r, id, t, L) {
  const m = RM ? 0 : 1, len = L * (r > 4 ? 1.15 : r > 2 ? .7 : r > 1 ? .6 : .42), hh = L * (r > 4 ? .11 : r > 1 ? .17 : .13), N = 6, mid = [];
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.strokeStyle = "#6b4a2b"; ctx.lineWidth = L * .06; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -L - hh * .3); ctx.stroke();
  if (r >= 4) { ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(0, -L - hh * .3, L * .05, 0, TAU); ctx.fill(); }
  ctx.beginPath();
  for (let pass = 0; pass < 2; pass++) for (let j = 0; j <= N; j++) {
    const i = pass ? N - j : j, q = i / N, o = Math.sin(t * 6 - q * 5) * L * .07 * q * m, k = r >= 3 ? 1 : 1 - q, cy = -L + hh + o;
    if (!pass) mid.push([q * len, cy]);
    ctx.lineTo(q * len, cy + (pass ? hh : -hh) * k);
    if (!pass && i === N && r >= 3) ctx.lineTo(len * .8, cy);   // swallowtail notch
  }
  ctx.closePath(); ctx.fillStyle = RC[r]; ctx.fill();
  ctx.strokeStyle = r >= 5 ? GOLD : INK; ctx.lineWidth = L * (r >= 5 ? .035 : .02); ctx.stroke();
  if (r >= 2) {
    ctx.strokeStyle = DC[id]; ctx.lineWidth = hh * .4; ctx.beginPath();
    for (let j = 0; j <= 4; j++) ctx.lineTo(mid[j][0], mid[j][1]); ctx.stroke();
  }
  if (r >= 3) star(ctx, mid[1][0] + len * .06, mid[1][1], hh * .75, r >= 4 ? "#fff" : GOLD, 1);
  if (r >= 4) star(ctx, mid[N][0] + L * .08, mid[N][1], L * .09, GOLD, twinkle(t, 1));
  if (r >= 5) star(ctx, mid[3][0], mid[3][1] - hh * 2, L * .07, "#fff", twinkle(t, 2));
}

// ---------- Pizza Parade: field pack and pennant on the lead dog's back ----------
function parade(ctx, id, x, y, h, t, leading, won) {
  const v = view(id); if (!v || !(h > 0)) return;
  const r = rk(v), s = sk(v, "parade"), g = G[id], m = RM ? 0 : 1, u = h / 100;
  ctx.save();
  // ground cues first, so they sit under everything: formation marks and a scout sweep, both faint
  if (leading && s >= 1) {
    const sp = h * (.72 + .05 * Math.sin(t * 3) * m);
    ctx.globalAlpha = .32; ctx.strokeStyle = RC[r]; ctx.lineWidth = Math.max(1, h * .03); ctx.lineCap = "round"; ctx.beginPath();
    for (const d of [-1, 1]) { ctx.moveTo(x + d * sp, y - h * .05); ctx.lineTo(x + d * (sp + h * .13), y + h * .03); }
    ctx.stroke();
  }
  if (s >= 2 || (id === 2 && s >= 1)) {   // Roni the scout reads the path one skill early
    const a = RM ? -PI * .75 : t * 1.6;
    ctx.globalAlpha = .22; ctx.strokeStyle = DC[id]; ctx.lineWidth = Math.max(1, h * .025); ctx.setLineDash([h * .05, h * .06]);
    ctx.beginPath(); ctx.ellipse(x, y, h * .62, h * .16, 0, a, a + PI * (.45 + .15 * s)); ctx.stroke(); ctx.setLineDash([]);
  }
  ctx.globalAlpha = 1;
  ctx.translate(x, y - h * .6 + Math.sin(t * g[0]) * h * g[1] * m); ctx.rotate(Math.sin(t * g[0] / 2) * g[2] * m); ctx.scale(u, u);
  const cheer = won && r >= 4;
  if (r >= 2) {   // pennant, planted at the back of the pack
    ctx.save(); ctx.translate(-7, -6); ctx.rotate(cheer ? Math.sin(t * 8) * .35 * m : -.08); flag(ctx, r, id, t, 34);
    if (leading && s >= 1) {   // signal pulses from the tip of the pole
      ctx.strokeStyle = GOLD; ctx.lineWidth = 1.6;
      for (let i = 0; i < s; i++) {
        const p = RM ? .35 + i * .25 : (t * 1.3 + i / s) % 1;
        ctx.globalAlpha = .7 * (1 - p); ctx.beginPath(); ctx.arc(0, -37, 4 + p * 12, -PI * .85, -PI * .15); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }
  // pack: rank colour, pup trim strap, a bedroll on top for Scouts
  ctx.lineJoin = "round"; ctx.fillStyle = RC[r]; ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(-13, -4); ctx.quadraticCurveTo(-13, -9, -8, -9); ctx.lineTo(8, -9); ctx.quadraticCurveTo(13, -9, 13, -4);
  ctx.lineTo(12, 6); ctx.lineTo(-12, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = DC[id]; ctx.fillRect(-2.5, -8.2, 5, 13.4);
  ctx.fillStyle = r >= 4 ? GOLD : "#fff"; ctx.beginPath(); ctx.arc(0, -1, 2.2, 0, TAU); ctx.fill();
  if (r === 1) { ctx.fillStyle = DC[id]; ctx.beginPath(); ctx.ellipse(0, -11.5, 9, 3.6, 0, 0, TAU); ctx.fill(); ctx.stroke(); }
  if (cheer) {   // Champion: sparks rise from the pennant. Legend: a ribbon loops round the dog too.
    for (let i = 0; i < 4; i++) {
      const p = RM ? .2 + i * .2 : (t * .9 + i * .25) % 1;
      star(ctx, -22 + i * 15 + Math.sin(t * 2 + i) * 3 * m, -30 - p * 34, 4.5, i % 2 ? GOLD : "#fff", 1 - p);
    }
    if (r >= 5) {
      const a = RM ? .4 : t * 5;
      ctx.strokeStyle = RC[5]; ctx.lineWidth = 3; ctx.lineCap = "round"; ctx.globalAlpha = .8;
      ctx.beginPath(); ctx.ellipse(0, 12, 62, 20, 0, a, a + PI * 1.1); ctx.stroke();
      star(ctx, Math.cos(a + PI * 1.1) * 62, 12 + Math.sin(a + PI * 1.1) * 20, 6, GOLD, 1);
    }
  }
  ctx.restore();
}

// ---------- Pizza Top Pups: rank scarf, bank trail, victory loop ----------
const FS = {};
function flight(ctx, id, x, y, w, t, boss, won) {
  const v = view(id); if (!v || !(w > 0)) return;
  const r = rk(v), s = sk(v, "pups"), m = RM ? 0 : 1, W = Z.wind, n = 5 + r, seg = w * .11;
  const ax = x + W[0] * w * .28, ay = y + W[1] * w * .28;
  let st = FS[id];
  if (!st || st.p.length !== n || t < st.t || t - st.t > .5 || Math.abs(x - st.x) > w * 3) {
    st = FS[id] = { t: t, x: x, vx: 0, p: [] };
    for (let i = 0; i < n; i++) st.p.push([ax + W[0] * seg * i, ay + W[1] * seg * i]);
  }
  const dt = t - st.t, P = st.p;
  if (dt > 0) { st.vx += ((x - st.x) / dt - st.vx) * Math.min(1, dt * 8); st.x = x; st.t = t; }
  P[0][0] = ax; P[0][1] = ay;
  for (let i = 1; i < n; i++) {   // each link trails the one before it, so the scarf lags when the plane banks
    const wv = Math.sin(t * 7 - i * .9) * seg * .4 * m * (i / n), k = dt > 0 ? 1 - Math.exp(-dt * (16 - i)) : 0;
    const tx = P[i - 1][0] + W[0] * seg - W[1] * wv, ty = P[i - 1][1] + W[1] * seg + W[0] * wv;
    P[i][0] += (tx - P[i][0]) * k; P[i][1] += (ty - P[i][1]) * k;
  }
  const tip = P[n - 1];
  const path = to => { ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]); for (let i = 1; i < to; i++) ctx.lineTo(P[i][0], P[i][1]); ctx.stroke(); };
  ctx.save(); ctx.lineCap = "round"; ctx.lineJoin = "round";
  if (s >= 1 && Math.abs(st.vx) > w * .6) {   // signature bank trail off the wingtips
    const len = Math.min(w * .9, Math.abs(st.vx) * .12) * (.6 + .2 * s), lag = -Math.max(-w * .3, Math.min(w * .3, st.vx * .05));
    ctx.globalAlpha = .5; ctx.strokeStyle = DC[id]; ctx.lineWidth = w * [.02, .05, .025, .035][id];
    ctx.setLineDash(id === 2 ? [w * .06, w * .05] : []);
    for (const d of [-1, 1]) for (let k = 0; k < (id === 0 ? 2 : 1); k++) {   // Olive: twin lines, Dough: broad, Roni: dashes, Cheddar: warm curl
      const sx = x + d * w * (.45 - k * .07), cv = id === 3 ? d * w * .12 : 0;
      ctx.beginPath(); ctx.moveTo(sx, y); ctx.quadraticCurveTo(sx + W[0] * len * .5 + cv, y + W[1] * len * .5, sx + W[0] * len + lag, y + W[1] * len + Math.abs(W[0]) * lag); ctx.stroke();
    }
    ctx.setLineDash([]); ctx.globalAlpha = 1;
  }
  if (r >= 5) { ctx.strokeStyle = GOLD; ctx.lineWidth = w * .14; path(n); }
  ctx.strokeStyle = RC[r]; ctx.lineWidth = w * .1; path(n);
  ctx.strokeStyle = DC[id]; ctx.lineWidth = w * .03; path(Math.max(2, n - 2));
  if (r >= 3) star(ctx, ax, ay, w * .07, r >= 4 ? GOLD : "#fff", 1);   // Captain's knot
  if (r >= 4) star(ctx, tip[0], tip[1], w * .08, GOLD, twinkle(t, 3));
  if (boss && !won) {   // the scarf tip beats while a boss is up
    const p = RM ? .5 : (t * 1.8) % 1;
    ctx.globalAlpha = .6 * (1 - p); ctx.strokeStyle = RC[r]; ctx.lineWidth = w * .025;
    ctx.beginPath(); ctx.arc(tip[0], tip[1], w * (.06 + p * .14), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1;
  }
  if (won) {   // victory flight: ribbons loop the plane, two for Champion and Legend
    for (let k = 0; k < (r >= 4 ? 2 : 1); k++) {
      const a = (RM ? .6 : t * 4) * (k ? -1 : 1) + k * PI, R = w * (.72 + k * .2), e = a + PI * 1.2;
      ctx.globalAlpha = .75; ctx.strokeStyle = k ? DC[id] : RC[r]; ctx.lineWidth = w * .04;
      ctx.beginPath(); ctx.ellipse(x, y, R, R * .55, 0, a, e); ctx.stroke();
      star(ctx, x + Math.cos(e) * R, y + Math.sin(e) * R * .55, w * .07, GOLD, 1);
    }
  }
  ctx.restore();
}

// ---------- Pizza Defenders: a living guard dog by the castle ----------
// face (optional 9th argument): 1 = looks right (default), -1 = looks left.
function guard(ctx, id, x, y, size, t, danger, won, face) {
  let v = null; try { v = G[id] && window.ZGrowth.view(id); } catch (e) {}
  if (!v || !(v.stage >= 0) || !(size > 0)) return;
  const r = v.stage < 2 ? 0 : rk(v), s = sk(v, "time-defenders"), g = G[id], f = face < 0 ? -1 : 1, m = RM ? 0 : 1, im = pic(id, v.stage), h = size * g[4] * [.72, .88, 1][v.stage];
  const beat = (t * 2.4) % 1;
  let hop = 0, rot = Math.sin(t * g[0] * .15) * g[2] * .5 * m, sy = 1 + Math.sin(t * 2.2) * .015 * m;
  if (won) { hop = Math.abs(Math.sin(t * 6)) * h * .12 * m; rot = Math.sin(t * 12) * (.03 + g[3]) * m; }
  else if (danger) { hop = beat < .25 ? Math.sin(beat * 4 * PI) * h * .05 * m : 0; rot = f * (.03 + g[5]); sy = 1; }
  ctx.save();
  ctx.globalAlpha = .22; ctx.fillStyle = "#000"; ctx.beginPath(); ctx.ellipse(x, y, h * .36, h * .07, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
  if (danger && !won && s >= 2) {   // trained guards mark their ground
    const p = RM ? .5 : beat;
    ctx.globalAlpha = .45 * (1 - p); ctx.strokeStyle = RC[r] || DC[id]; ctx.lineWidth = Math.max(1, h * .03);
    ctx.beginPath(); ctx.ellipse(x, y, h * (.4 + p * .25), h * (.08 + p * .05), 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1;
  }
  if (r >= 1) { ctx.save(); ctx.translate(x - f * h * .4, y); ctx.scale(f, 1); ctx.rotate(-.05); flag(ctx, r, id, t, h * 1.05); ctx.restore(); }   // post pennant behind the dog
  if (im) {
    const wd = h * im.naturalWidth / im.naturalHeight;
    ctx.save(); ctx.translate(x, y - hop); ctx.rotate(rot); ctx.scale(f, sy); ctx.drawImage(im, -wd / 2, -h, wd, h); ctx.restore();
    if (danger && !won) {   // warning barks from the muzzle: more rings with more skill
      const mx = x + f * h * .42, my = y - hop - h * .66, c = f > 0 ? 0 : PI;
      ctx.strokeStyle = "#ff7a2f"; ctx.lineWidth = Math.max(1.5, h * .035); ctx.lineCap = "round";
      for (let i = 0; i < Math.max(1, s); i++) {
        const p = RM ? .3 + i * .25 : (t * 2.4 + 1 - i * .2) % 1;
        ctx.globalAlpha = 1 - p; ctx.beginPath(); ctx.arc(mx, my, h * (.1 + p * .3), c - .6, c + .6); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    if (won && r >= 4) for (let i = 0; i < (r >= 5 ? 4 : 2); i++) {
      const q = (RM ? 0 : t * 2) + i * TAU / (r >= 5 ? 4 : 2);
      star(ctx, x + Math.cos(q) * h * .55, y - h * .55 + Math.sin(q) * h * .4, h * .07, i % 2 ? "#fff" : GOLD, twinkle(t, i));
    }
  }
  ctx.restore();
}

// ---------- stage win: one short trick in a corner. No input is taken, everything is removed after. ----------
const TRICK = [
  [[["translateY(0) rotate(0deg)"], ["translateY(-28%) rotate(180deg)"], ["translateY(0) rotate(360deg)"]], 700],          // Olive: pirouette
  [[["translateY(0) rotate(0deg) scale(1)"], ["translateY(-10%) rotate(-12deg) scale(1.08)"], ["translateY(0) rotate(-15deg) scale(1.08)"], ["translateY(0) rotate(0deg) scale(1)"]], 900],   // Dough: proud howl
  [[["translateX(0) scaleX(-1)"], ["translateX(-170%) scaleX(-1)", .47], ["translateX(-170%) scaleX(1)", .53], ["translateX(0) scaleX(1)"]], 800],   // Roni: zoomies
  [[["translateY(0) rotate(0deg)"], ["translateY(-18%) rotate(-14deg)"], ["translateY(0) rotate(0deg)"], ["translateY(-18%) rotate(14deg)"], ["translateY(0) rotate(0deg)"]], 800]   // Cheddar: happy wiggle
];
let stop = null;
function celebrate(game, id) {
  const v = view(id); if (!v || !document.body) return;
  if (stop) stop();
  const r = rk(v), s = sk(v, game), d = document.createElement("div"), im = new Image();
  const sz = Math.round(Math.min(innerWidth, innerHeight) * .2 * G[id][4]), reps = s >= 2 ? 2 : 1, tr = TRICK[id], dur = RM ? 1200 : tr[1] * reps + 700;
  d.setAttribute("aria-hidden", "true");
  d.style.cssText = "position:fixed;right:4%;bottom:5%;width:" + sz + "px;height:" + sz + "px;pointer-events:none;z-index:2147483000;opacity:0;border-radius:50%;" +
    "background:radial-gradient(closest-side," + RC[r] + (r >= 4 ? "99" : "55") + ",transparent)";
  im.alt = ""; im.style.cssText = "width:100%;height:100%;object-fit:contain;display:block"; im.src = picSrc(id, 2);
  d.appendChild(im); document.body.appendChild(d);
  let done = false;
  const to = setTimeout(() => end(), dur + 400);
  function end() { if (done) return; done = true; clearTimeout(to); d.remove(); if (stop === end) stop = null; }
  stop = end;
  if (!d.animate) { d.style.opacity = "1"; return; }
  d.animate([{ opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: 1, offset: .8 }, { opacity: 0 }], { duration: dur, fill: "both" }).onfinish = end;
  if (!RM) im.animate(tr[0].map(k => k[1] == null ? { transform: k[0] } : { transform: k[0], offset: k[1] }), { duration: tr[1], iterations: reps, delay: 250, easing: "ease-in-out" });
}

Z.parade = parade; Z.flight = flight; Z.guard = guard; Z.celebrate = celebrate;
window.ZField = Z;
})();
