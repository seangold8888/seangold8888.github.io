// 흰색 바탕 그림에 색을 덧칠해 쓰는 도구(과녁 접시·풍선·병, 탈것 앞판)와 놀이기구 카드용 작은 배경.
import { cover, clamp } from "../engine.js";

const cache = new Map();   // 그림 → { 색: 덧칠한 그림 }. 한 번 만들어 계속 쓴다.
export function tint(im, color) {
  let m = cache.get(im);
  if (!m) cache.set(im, m = {});
  if (m[color]) return m[color];
  const c = document.createElement("canvas"); c.width = im.width; c.height = im.height;
  const x = c.getContext("2d", { willReadFrequently: true });
  x.drawImage(im, 0, 0);
  // 갈색 외곽선은 그대로, 흰 몸통은 색으로, 가장 밝은 윤기는 흰빛으로 남긴다(그냥 곱하면 납작해 보인다)
  const d = x.getImageData(0, 0, c.width, c.height), p = d.data, rgb = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16));
  for (let i = 0; i < p.length; i += 4) {
    if (!p[i + 3]) continue;
    const L = (p[i] + p[i + 1] + p[i + 2]) / 765, k = clamp((L - 0.3) / 0.3, 0, 1), sh = clamp(0.45 + (L - 0.62) * 1.85, 0.4, 1.06), hi = clamp((L - 0.955) / 0.04, 0, 1) * 0.72;
    for (let j = 0; j < 3; j++) p[i + j] = p[i + j] * (1 - k) + (rgb[j] * sh * (1 - hi) + 255 * hi) * k;
  }
  x.putImageData(d, 0, 0);
  return (m[color] = c);
}
// 벽에 지는 그림자용 검은 모양
export function shadowOf(im) {
  let m = cache.get(im);
  if (!m) cache.set(im, m = {});
  if (m.shadow) return m.shadow;
  const c = document.createElement("canvas"); c.width = im.width; c.height = im.height;
  const x = c.getContext("2d");
  x.drawImage(im, 0, 0); x.globalCompositeOperation = "source-in"; x.fillStyle = "#14041c"; x.fillRect(0, 0, c.width, c.height);
  return (m.shadow = c);
}

// 배경 그림을 w×h 카드 크기로 한 번만 줄여 둔다(큰 그림 다섯 장을 매 프레임 줄이지 않게)
const thumbs = {};
export function thumb(key, im, w, h, fx) {
  const W = Math.round(w * 2), H = Math.round(h * 2), old = thumbs[key];
  if (old && old.width === W && old.height === H) return old;
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  cover(c.getContext("2d"), im, 0, 0, W, H, fx, 0.5);
  return (thumbs[key] = c);
}

// 두 아이가 앉는 탈것 앞판. (cx, top) = 윗선 가운데, w = 너비. lit(k) = k번째 전구가 켜졌나
const LAMPS = [0.103, 0.215, 0.325, 0.436, 0.566, 0.677, 0.788, 0.899];
export function cartFront(ctx, im, cx, top, w, color, glow, lit) {
  const h = w * im.height / im.width, x = cx - w / 2;
  ctx.drawImage(tint(im, color), x, top, w, h);
  LAMPS.forEach((f, k) => {
    if (!lit(k)) return;
    const lx = x + w * f, ly = top + h * 0.35, r = w * 0.021;
    ctx.fillStyle = glow; ctx.globalAlpha = 0.28; ctx.beginPath(); ctx.arc(lx, ly, r * 1.9, 0, 7); ctx.fill();
    ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.arc(lx, ly, r, 0, 7); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(lx - r * 0.3, ly - r * 0.3, r * 0.4, 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
  });
  return h;
}
