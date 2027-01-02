"""색칠책용 얼굴: webtoon/faces/*.webp 의 크레용으로 빽빽이 칠한 머리카락을 테두리만 남기고 비운다.
결과: webtoon/tools/coloring/faces/*.webp (render.cjs 가 색칠책을 찍을 때 얼굴 대신 쓴다)"""
import os, glob
import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, '..', '..', 'faces')
OUT = os.path.join(HERE, 'faces')


def mimg(m):
    return Image.fromarray((m * 255).astype(np.uint8))


def components(mask):
    H, W = mask.shape
    seen = np.zeros_like(mask)
    out = []
    for y, x in zip(*np.where(mask)):
        if seen[y, x]:
            continue
        stack, pts = [(y, x)], []
        seen[y, x] = True
        while stack:
            cy, cx = stack.pop()
            pts.append((cy, cx))
            for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                ny, nx = cy + dy, cx + dx
                if 0 <= ny < H and 0 <= nx < W and mask[ny, nx] and not seen[ny, nx]:
                    seen[ny, nx] = True
                    stack.append((ny, nx))
        out.append(np.array(pts))
    return out


def fill_holes(m):
    """바깥에서 닿지 않는 구멍을 채운다."""
    H, W = m.shape
    seen = m.copy()
    stack = [(y, x) for y in (0, H - 1) for x in range(W) if not m[y, x]] + [(y, x) for x in (0, W - 1) for y in range(H) if not m[y, x]]
    for y, x in stack:
        seen[y, x] = True
    while stack:
        y, x = stack.pop()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < H and 0 <= nx < W and not seen[ny, nx]:
                seen[ny, nx] = True
                stack.append((ny, nx))
    return m | ~seen


def face_line(path):
    im = Image.open(path).convert('RGBA')
    rgb = np.asarray(im.convert('RGB'), np.float32)
    alpha = np.asarray(im)[..., 3]
    lum = rgb @ np.array([0.299, 0.587, 0.114], np.float32)
    ink = (lum < 140) & (alpha > 0)
    H, W = ink.shape
    dens = np.asarray(mimg((lum < 170) & (alpha > 0)).filter(ImageFilter.BoxBlur(7)), np.float32) / 255
    blob = np.asarray(mimg(dens > 0.3).filter(ImageFilter.MaxFilter(15)).filter(ImageFilter.MinFilter(15))) > 0
    # 머리카락 = 위쪽에 있는 큰 덩어리만 (눈썹·눈동자·입은 건드리지 않는다)
    big = np.zeros_like(blob)
    for c in components(blob):
        if len(c) > 0.03 * H * W and c[:, 0].mean() < 0.5 * H:
            big[c[:, 0], c[:, 1]] = True
    core = np.asarray(mimg(big).filter(ImageFilter.MinFilter(5))) > 0
    rim = big & ~core
    line = (ink & ~big) | rim
    out = np.zeros_like(np.asarray(im))
    out[..., :3] = 255
    out[..., 3] = alpha
    out[line] = [40, 40, 40, 255]
    # 재이의 베이지 머리띠: 색칠할 수 있게 테두리만 남긴다.
    beige = mimg((rgb[..., 0] - rgb[..., 2] > 25) & (rgb[..., 0] > 120) & (alpha > 128))
    beige = beige.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(5))
    band = np.asarray(beige) > 0
    if band.sum() > 500:
        edge = (np.asarray(beige.filter(ImageFilter.MaxFilter(5))) > 0) & ~band
        out[band] = [255, 255, 255, 255]
        out[edge] = [40, 40, 40, 255]
    return Image.fromarray(out, 'RGBA')


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for p in sorted(glob.glob(os.path.join(SRC, '*.webp'))):
        if p.endswith('-drawing.webp'):  # 머리띠를 그리기 전 원본
            continue
        face_line(p).save(os.path.join(OUT, os.path.basename(p)), lossless=True)
        print(os.path.basename(p))
