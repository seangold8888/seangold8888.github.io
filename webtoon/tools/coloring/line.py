"""컬러 웹툰 컷 → 색칠 도안(검은 선 + 흰 바탕).
선 = 색이 바뀌는 경계 + 가는 진한 선. 진한 색면(밤 창문 등)은 테두리만 남긴다.
(얼굴의 크레용 머리카락은 faces.py 로 미리 테두리만 남긴 얼굴을 써서 찍는다.)
사용법: python3 line.py 컬러.png [...]  → 같은 폴더에 l_이름.png"""
import os, sys
import numpy as np
from PIL import Image, ImageFilter


def line_art(path, edge_thr=34, dark_thr=95):
    im = Image.open(path).convert('RGB')
    a = np.asarray(im.filter(ImageFilter.MedianFilter(5)), np.float32)
    gx = np.abs(np.diff(a, axis=1, append=a[:, -1:, :])).max(2)
    gy = np.abs(np.diff(a, axis=0, append=a[-1:, :, :])).max(2)
    edge = np.maximum(gx, gy) > edge_thr
    lum = a @ np.array([0.299, 0.587, 0.114], np.float32)
    dark = lum < dark_thr
    core = np.asarray(Image.fromarray((dark * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(15))) > 0
    line = edge | (dark & ~core)
    limg = Image.fromarray((line * 255).astype(np.uint8))
    limg = limg.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.2))
    arr = np.clip((255 - np.asarray(limg).astype(np.float32) - 90) * 2.2, 0, 255)
    return Image.fromarray(arr.astype(np.uint8), 'L')


if __name__ == '__main__':
    for p in sys.argv[1:]:
        d, f = os.path.split(p)
        out = os.path.join(d, 'l_' + f)
        line_art(p).save(out)
        print(out)
