/* 12-23 Pizza Defenders: the sum the child just solved becomes the spell. Its numbers appear as glowing orbs
   (rows for times, tens and ones for adding, orbs that fade for taking away), then rush into the pup's wand. */
(() => {
  "use strict";
  const T = 1.9;   // seconds before the spell itself starts
  const BLUE = ["#eafcff", "#4fc3ff", "#0b5fae"], SUN = ["#fffbe2", "#ffb52e", "#c25a00"], MAX = 40;
  function of(problem) {
    if (!problem) return null;
    const v = Number(problem.answer), text = String(problem.text || problem.q || "").replace(/-/g, "−");
    if (!Number.isFinite(v)) return null;
    const plain = /^\s*(\d+) ?([+−×÷]) ?(\d+)(?: ?= ?[?□])?\s*$/.exec(text), h = plain ? {} : window.ZMathHint?.(problem) || {}, f = h.frame;
    const hole = /^\s*(\d+) ?([+−×]) ?[?□] ?= ?(\d+)\s*$/.exec(text);   // 5 × ? = 30
    const [a, op, b, total] = hole ? [+hole[1], hole[2], v, +hole[3]] : plain ? [+plain[1], plain[2], +plain[3]] : h.base ? [h.base.a, h.base.op, h.base.b] : h.array ? [h.array.a, "×", h.array.b]
      : f?.mode === "add" ? [f.a, "+", f.b] : f?.mode === "sub" ? [f.a + f.b, "−", f.b] : [];
    const made = op === "+" ? a + b : op === "−" ? a - b : op === "×" ? a * b : op === "÷" && b ? a / b : NaN;
    const value = total ?? v;
    if (made !== value) return null;   // never show a picture that does not make the answer
    const cells = [];
    if (op === "×" && value && value <= 81) for (let r = 0; r < b; r++) for (let i = 0; i < a; i++) cells.push([i, r, r % 2]);
    if (op === "÷" && a <= MAX) for (let i = 0; i < a; i++) cells.push([i % v, Math.floor(i / v), Math.floor(i / v) % 2]);
    const n = Math.max(a, value);
    if ((op === "+" || op === "−") && n > 20 && n <= 100) {
      // Sticks of ten and single ones, already put together: the same blocks as in the hints.
      const tens = Math.floor(value / 10), ones = value % 10;
      for (let i = 0; i < tens; i++) cells.push([i * .8, 0, op === "+" && i >= Math.floor(a / 10) ? 1 : 0, 0, 5]);
      for (let i = 0; i < ones; i++) cells.push([tens * .8 + .3 + Math.floor(i / 5), i % 5, op === "+" && i >= (a % 10 <= ones ? a % 10 : 0) ? 1 : 0]);
    } else if ((op === "+" || op === "−") && n <= 20) {
      for (let i = 0; i < n; i++) cells.push([i % 10 + (i % 10 > 4 ? .4 : 0), Math.floor(i / 10), op === "+" && i >= a ? 1 : 0, op === "−" && i >= value ? 1 : 0]);
    }
    return { line: a + " " + op + " " + b + " = " + value, cells, cols: Math.max(1, ...cells.map(c => c[0] + 1)), rows: Math.max(1, ...cells.map(c => c[1] + (c[4] || 1))) };
  }
  const orbs = {};
  function orb(colour) {
    if (orbs[colour[1]]) return orbs[colour[1]];
    const c = document.createElement("canvas"); c.width = c.height = 96;
    const x = c.getContext("2d");
    let g = x.createRadialGradient(48, 48, 20, 48, 48, 48);
    g.addColorStop(0, colour[1] + "cc"); g.addColorStop(1, colour[1] + "00"); x.fillStyle = g; x.fillRect(0, 0, 96, 96);
    g = x.createRadialGradient(40, 36, 3, 48, 48, 29);
    g.addColorStop(0, "#fff"); g.addColorStop(.3, colour[0]); g.addColorStop(.7, colour[1]); g.addColorStop(1, colour[2]);
    x.fillStyle = g; x.beginPath(); x.arc(48, 48, 28, 0, 7); x.fill();
    return orbs[colour[1]] = c;
  }
  const clamp = v => Math.max(0, Math.min(1, v));
  // t runs from 0 to T. (tx, ty) is the wand. Everything is in CSS pixels.
  function draw(ctx, sum, t, W, H, tx, ty) {
    const out = clamp((t - (T - .42)) / .4), shade = clamp(t * 5) * (1 - out);
    ctx.save();
    ctx.globalAlpha = .62 * shade; ctx.fillStyle = "#120a34"; ctx.fillRect(0, 0, W, H);
    const step = Math.min(46, W * .84 / sum.cols, H * .36 / sum.rows), cx = W / 2, cy = H * .5, n = sum.cells.length;
    const big = Math.min(64, W * .13, H * .15), top = cy - (n ? sum.rows * step / 2 + big * .75 : 0);
    sum.cells.forEach(([x, y, tone, gone, long], i) => {
      const inn = clamp((t - .08 - .5 * i / n) / .2); if (!inn) return;
      const pop = inn < 1 ? 1.35 * inn * (2 - inn) - .35 * inn * inn : 1, pull = clamp((out * 1.5 - .5 * i / n)), e = pull * pull;
      const px = cx + (x - (sum.cols - 1) / 2) * step, py = cy + (y - (sum.rows - 1) / 2) * step;
      const s = step * 1.35 * pop * (1 - .6 * e);
      ctx.globalAlpha = (gone ? 1 - .82 * clamp((t - .75) / .3) : 1) * (1 - clamp(pull * 4 - 3));
      if (long) {   // ten orbs melted into one stick
        const w = s * .42, h = step * long * (1 - .75 * e) * pop, yy = py + (step * (long - 1) / 2) * (1 - e), g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0), c = tone ? SUN : BLUE;
        g.addColorStop(0, c[2]); g.addColorStop(.35, c[0]); g.addColorStop(.6, c[1]); g.addColorStop(1, c[2]);
        const mx = px + (tx - px) * e, my = yy + (ty - yy) * e;
        ctx.save(); ctx.translate(mx, my); ctx.shadowColor = c[1]; ctx.shadowBlur = 14; ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, w * .4); ctx.fill(); ctx.shadowBlur = 0;
        ctx.strokeStyle = "#ffffffa0"; ctx.lineWidth = 1; ctx.beginPath(); for (let k = 1; k < 10; k++) { ctx.moveTo(-w / 2, -h / 2 + h * k / 10); ctx.lineTo(w / 2, -h / 2 + h * k / 10); } ctx.stroke(); ctx.restore();
        return;
      }
      ctx.drawImage(orb(tone ? SUN : BLUE), px + (tx - px) * e - s / 2, py + (ty - py) * e - s / 2, s, s);
    });
    const say = clamp((t - .55) / .18), grow = 1 + .25 * Math.sin(Math.PI * clamp((t - .55) / .35));
    if (say) {
      ctx.globalAlpha = say * (1 - out); ctx.translate(cx, top); ctx.scale(grow, grow);
      ctx.font = "900 " + big + "px PlayNunito, PlayRound, Fredoka, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
      ctx.lineWidth = big * .2; ctx.strokeStyle = "#2b1360"; ctx.strokeText(sum.line, 0, 0, W * .92);
      ctx.fillStyle = "#ffe27a"; ctx.fillText(sum.line, 0, 0, W * .92);
    }
    ctx.restore();
  }
  window.ZSumSpell = { T, of, draw };
})();
