/* 12-23 대표님 "디펜더스 필살기는 옛날버젼이야": Pizza Defenders' big spell gets the painted super moves the plane
   already has (app/pups/zz_ult_*.webp). A slanted picture of the pup slams in, then that pup's own move crosses the map
   and a small copy of it lands on every goblin the spell sends away.
   tools/build-app.mjs calls this from the game's spell code. Until all five pictures have decoded, `ready` is false and
   the game keeps its old spell, so a slow or failed download never leaves an empty super move. */
(() => {
  "use strict";
  const NAMES = ["cut", "bolt", "wind", "bird", "foot"], ART = {};
  let loaded = 0;
  for (const n of NAMES) { const im = new Image(); im.onload = () => { ART[n] = im; loaded++; }; im.src = "art/zz_ult_" + n + ".webp"; }
  // The game's own order of pups: Dough, Olive, Roni, Cheddar.
  const MOVE = ["bird", "wind", "bolt", "foot"], PANEL = [3, 1, 0, 2], COLOR = ["#ff7a1a", "#ff5fb0", "#4fb8ff", "#2ec4a0"];
  const A = 0.75, B = 1.85, TAU = Math.PI * 2;
  const ease = x => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3);
  let pops = [], stomps = [], stamped = 0;

  function sprite(ctx, n, x, y, size, rot, alpha, flip, rich) {
    const im = ART[n]; if (!im || alpha <= 0 || size <= 0) return;
    ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); if (flip) ctx.scale(-1, 1);
    ctx.globalAlpha = Math.min(1, alpha); ctx.drawImage(im, -size / 2, -size / 2, size, size);
    if (rich) { ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = Math.min(1, alpha) * 0.4; ctx.drawImage(im, -size / 2, -size / 2, size, size); }
    ctx.restore();
  }
  function jag(x1, y1, x2, y2, d, out) {
    if (d < 6) { out.push([x2, y2]); return; }
    const mx = (x1 + x2) / 2 + (Math.random() - 0.5) * d, my = (y1 + y2) / 2 + (Math.random() - 0.5) * d * 0.5;
    jag(x1, y1, mx, my, d / 2, out); jag(mx, my, x2, y2, d / 2, out);
  }
  function words(ctx, text, x, y, px, fill, font) {
    ctx.font = "900 " + Math.round(px) + "px " + font; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
    ctx.lineWidth = Math.max(4, px * 0.24); ctx.strokeStyle = "#1a1030"; ctx.strokeText(text, x, y);
    ctx.fillStyle = fill; ctx.fillText(text, x, y);
  }

  window.ZSuper = {
    get ready() { return loaded === NAMES.length; },
    color: kid => COLOR[kid] || COLOR[0],
    /* A new spell begins. */
    reset() { pops = []; stomps = []; stamped = 0; },
    /* A goblin is sent away at this place on the screen: the pup's move lands on it. */
    pop(kid, x, y, boss) {
      if (pops.length > 40) pops.shift();
      const p = { kid, x, y, t: 0, r: boss ? 110 : 58, rot: Math.random() * TAU };
      if (MOVE[kid] === "bolt") { const x0 = x + (Math.random() - 0.5) * 140; p.path = [[x0, -20]]; jag(x0, -20, x, y, 90, p.path); }
      pops.push(p);
    },
    step(dt) {
      for (const p of pops) p.t += dt;
      for (const s of stomps) s.t += dt;
      if (pops.length) pops = pops.filter(p => p.t < 0.7);
    },
    /* The picture of the pup. o: t, W, H, kid, name, label, calm, font */
    cutIn(ctx, o) {
      const t = o.t; if (t > 0.95) return;
      const im = ART.cut, W = o.W, H = Math.min(W * 0.66, o.H * (W > o.H ? 0.58 : 0.4), 420), cy = o.H * (W > o.H ? 0.46 : 0.4), tilt = H * 0.09, col = COLOR[o.kid] || COLOR[0];   // a wide screen gets a taller band
      const inn = ease(t / 0.18), out = t > 0.7 ? Math.min(1, (t - 0.7) / 0.22) : 0, open = o.calm ? 1 - out : inn * (1 - out * out);
      if (open <= 0.01) return;
      const h = H * open, y0 = cy - h / 2, y1 = cy + h / 2;
      const edge = y => { ctx.beginPath(); ctx.moveTo(-10, y + tilt); ctx.lineTo(W + 10, y - tilt); };
      ctx.save();
      ctx.beginPath(); ctx.moveTo(-10, y0 + tilt); ctx.lineTo(W + 10, y0 - tilt); ctx.lineTo(W + 10, y1 - tilt); ctx.lineTo(-10, y1 + tilt); ctx.closePath();
      ctx.save(); ctx.clip();
      ctx.fillStyle = col; ctx.fillRect(-10, y0 - tilt, W + 20, h + tilt * 2);
      if (im) {
        const n = PANEL[o.kid] || 0, sw = im.width / 2, sh = im.height / 2, z = o.calm ? 1.04 : 1.16 - 0.1 * Math.min(1, t / 0.8);
        const dh = Math.max(H + tilt * 2, (W + 20) * sh / sw) * z, dw = dh * sw / sh;
        // the pup sits right of centre in every panel, so a narrow phone crops the energy side, never the face
        const x = W / 2 - Math.max(W / 2 / dw, Math.min(1 - W / 2 / dw, 0.64)) * dw + (o.calm ? 0 : (1 - inn) * W * 0.6);
        // where the picture is taller than the band, the band shows the face (about four tenths down each panel), not the cape
        const top = Math.min(cy - H / 2 - tilt, Math.max(cy + H / 2 + tilt - dh, cy - dh * 0.42));
        ctx.drawImage(im, (n % 2) * sw + 2, (n >> 1) * sh + 2, sw - 4, sh - 4, x, top, dw, dh);
      }
      if (!o.calm) {
        ctx.globalCompositeOperation = "lighter"; ctx.strokeStyle = "#ffffff"; ctx.lineCap = "round";
        for (let i = 0; i < 9; i++) {
          const y = cy - H / 2 + H * ((i * 0.37) % 1), x = W * 1.3 - ((t * 1900 + i * 173) % (W * 1.7));
          ctx.globalAlpha = 0.16 + (i % 3) * 0.08; ctx.lineWidth = 1.5 + (i % 3); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 130, y - 22 * tilt / 30); ctx.stroke();
        }
      }
      ctx.restore();
      for (const y of [y0, y1]) { ctx.strokeStyle = col; ctx.lineWidth = 13; edge(y); ctx.stroke(); ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 4; edge(y); ctx.stroke(); }
      ctx.restore();
      if (t > 0.12 && out < 1) {
        const k = Math.min(1, (t - 0.12) / 0.12), slam = 1 + (o.calm ? 0 : (1 - k) * (1 - k) * 0.8), lean = -Math.atan2(tilt * 2, W + 20);
        let big = W < 420 ? (o.name.length > 14 ? 24 : o.name.length > 6 ? 28 : 32) : 38;
        ctx.save(); ctx.globalAlpha = (1 - out) * k; ctx.translate(W / 2, cy + H / 2 - big * 0.2); ctx.rotate(lean); ctx.scale(slam, slam);
        ctx.font = "900 " + big + "px " + o.font; const room = W - 28, wide = ctx.measureText(o.name).width; if (wide > room) big = Math.max(16, big * room / wide);
        words(ctx, o.name, 0, 0, big, "#fff6a8", o.font); ctx.restore();
        ctx.save(); ctx.globalAlpha = (1 - out) * k; ctx.translate(Math.max(W * 0.24, 70), cy - H / 2 + tilt * 0.6); ctx.rotate(lean);
        words(ctx, o.label, 0, 0, Math.round(Math.min(big, 34) * 0.8), "#ffffff", o.font); ctx.restore();
      }
      ctx.globalAlpha = 1;
    },
    /* The move itself, over the map (big spell only); the small copies on the goblins come with every spell. o: t, W, H, kid, big, calm, rich, shake */
    move(ctx, o) {
      const t = o.t, kid = o.kid, m = MOVE[kid] || "bolt", W = o.W, H = o.H, spin = o.calm ? 0 : t;
      if (o.big && t >= A) {
        const k = Math.min(1, (t - A) / (B - A)), end = Math.max(0, 1 - Math.max(0, t - B) / 0.35);
        if (m === "bolt") sprite(ctx, "bolt", W / 2, H * 0.16, Math.max(W, H * 0.7) * 1.2, spin * 1.2, end * Math.min(1, k * 6) * 0.9, false, o.rich);
        else if (m === "wind") {
          const a = (k * 2 - 1) * 1.15, size = Math.min(Math.max(W, H) * 0.8, 520), x = W / 2 + Math.sin(a) * W * 0.46, y = H * 0.36 + (1 - Math.cos(a)) * H * 0.3;
          if (o.rich) for (let i = 3; i >= 1; i--) { const b = a - i * 0.2; sprite(ctx, "wind", W / 2 + Math.sin(b) * W * 0.46, H * 0.36 + (1 - Math.cos(b)) * H * 0.3, size * (1 - i * 0.14), -spin * 9 + i, end * 0.34 / i); }
          sprite(ctx, "wind", x, y, size, -spin * 9, end, false, o.rich);
        } else if (m === "bird") {
          const w = Math.min(Math.max(W, H * 0.8) * 1.05, 620) * (o.calm ? 1 : 1 + Math.sin(t * 26) * 0.03), y = H + w * 0.55 - k * (H + w * 1.1), x = W / 2 + (o.calm ? 0 : Math.sin(t * 5) * W * 0.04);
          if (o.rich) { sprite(ctx, "bird", x, y + w * 0.3, w * 0.8, 0, 0.22); sprite(ctx, "bird", x, y + w * 0.15, w * 0.92, 0, 0.35); }
          sprite(ctx, "bird", x, y, w, 0, 1, false, o.rich);
        } else {
          // four stomps walk up the screen, left foot and right foot
          const due = Math.min(4, 1 + Math.floor(k * 4.2));
          while (stamped < due) { const i = stamped++; stomps.push({ x: W * (i % 2 ? 0.66 : 0.34), y: H * (0.78 - i * 0.17), t: 0, flip: i % 2 === 1 }); if (o.shake) o.shake(0.4); }
          const size = Math.min(Math.max(W, H) * 0.5, 340);
          for (const s of stomps) { const hit = Math.min(1, s.t / 0.1), a = s.t < 0.8 ? 1 : Math.max(0, 1 - (s.t - 0.8) / 0.5); sprite(ctx, "foot", s.x, s.y, (o.calm ? 1 : 1.7 - 0.7 * hit) * size, s.flip ? 0.12 : -0.12, a * hit, s.flip, o.rich); }
        }
      }
      // on each goblin: a bolt from the sky for Roni, a small copy of the move for the others
      for (const p of pops) {
        const k = Math.min(1, p.t / 0.7), mine = MOVE[p.kid] || "bolt";
        if (p.path && p.t < 0.36) {
          const a = 1 - (p.t / 0.36) ** 2, line = () => { ctx.beginPath(); p.path.forEach((s, i) => (i ? ctx.lineTo(s[0], s[1]) : ctx.moveTo(s[0], s[1]))); ctx.stroke(); };
          ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.lineJoin = ctx.lineCap = "round";
          ctx.globalAlpha = a * 0.3; ctx.strokeStyle = "#3d8bff"; ctx.lineWidth = 22; line();
          ctx.globalAlpha = a * 0.7; ctx.strokeStyle = "#86dcff"; ctx.lineWidth = 8; line();
          ctx.globalAlpha = a; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3; line();
          ctx.restore();
        }
        sprite(ctx, mine, p.x, p.y - (mine === "bird" ? k * p.r * 0.6 : 0), p.r * 2.3 * (0.45 + 0.55 * ease(k)), mine === "bolt" || mine === "wind" ? (o.calm ? p.rot : p.rot + p.t * 5) : 0, k < 0.6 ? 1 : (1 - k) / 0.4, false, o.rich);
      }
      ctx.globalAlpha = 1;
    },
  };
})();
