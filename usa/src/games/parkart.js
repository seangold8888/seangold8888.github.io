// 놀이기구 그림(그림책풍 배경·탈것) 그리기 도구. 그림이 없으면 각 놀이기구가 예전 도형으로 그린다.

// 배경 한 장을 좌우 반전으로 이어 붙여 옆으로 흘린다. (y, h) = 그림이 놓일 세로 자리, off = 흐른 거리
export function scrollBg(ctx, im, W, y, h, off) {
  const w = h * im.width / im.height, o = ((off % (w * 2)) + w * 2) % (w * 2);
  for (let k = 0, x = -o; x < W; k++, x += w) {
    if (x + w < 0) continue;
    if (k % 2) { ctx.save(); ctx.translate(x + w, 0); ctx.scale(-1, 1); ctx.drawImage(im, 0, y, w + 1, h); ctx.restore(); }
    else ctx.drawImage(im, x, y, w + 1, h);
  }
}

// 가운데 아래(x, bottom)를 기준으로 너비 w 로 그린다.
export function put(ctx, im, x, bottom, w) {
  const h = w * im.height / im.width;
  ctx.drawImage(im, x - w / 2, bottom - h, w, h);
  return h;
}
