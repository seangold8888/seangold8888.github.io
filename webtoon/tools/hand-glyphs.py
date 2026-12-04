# 아이 손글씨 글자 모음(webtoon/hand/jaei.webp + webtoon/hand.js 의 글자 표)을 만든다.
# 일기 원고지 사진에서 글자 칸을 손으로 정해 두고(PAGES), 원고지 선을 지운 뒤 잉크만 오려 낸다.
# 사용법(저장소 루트에서):
#   python3 webtoon/tools/hand-glyphs.py xmas=크리스마스일기.jpg music=음악회일기.jpg
#   → webtoon/hand/jaei.webp 를 새로 쓰고, webtoon/hand.js 의 glyphs 표를 바꾼다.
# 새 일기를 더할 때: 사진을 900px 폭으로 줄여 줄(y0, y1)과 글자 칸(글자:x0-x1)을 재서 PAGES 에 한 덩어리 더한다.
#   글자 뒤에 ! 를 붙이면 그 칸은 버린다(선이 걸렸거나 흐린 글자).
# 필요한 것: python3, pillow, numpy
import json, os, re, sys
import numpy as np
from PIL import Image, ImageOps, ImageFilter

PHOTOS = {}



S = 2.5



def load(name):
    im = ImageOps.exif_transpose(Image.open(PHOTOS[name])).convert('L')
    global S
    S = im.width / 900
    bg = im.filter(ImageFilter.MaxFilter(31)).filter(ImageFilter.GaussianBlur(25))
    g = np.asarray(im, dtype=np.float32)
    b = np.asarray(bg, dtype=np.float32) + 1
    return np.clip(g / b, 0, 1.2)


def clean(ink):
    """원고지 선 지우기: 줄 띠 높이를 거의 다 채우는 세로줄, 200px 조각을 거의 다 채우는 가로줄."""
    H, W = ink.shape
    d = ink.copy()
    d[:, 1:] |= ink[:, :-1]
    d[:, :-1] |= ink[:, 1:]
    d[:, 2:] |= ink[:, :-2]
    d[:, :-2] |= ink[:, 2:]
    prof = d.sum(0)
    kill = np.zeros_like(ink)
    cols = np.where(prof >= 0.72 * H)[0]
    for c in cols:
        kill[:, max(0, c - 4):c + 5] = True
    for x in range(0, W, 120):
        chunk = ink[:, x:x + 240]
        dd = chunk.copy()
        dd[1:] |= chunk[:-1]
        dd[:-1] |= chunk[1:]
        dd[2:] |= chunk[:-2]
        dd[:-2] |= chunk[2:]
        rows = np.where(dd.sum(1) >= 0.8 * chunk.shape[1])[0]
        for r in rows:
            kill[max(0, r - 4):r + 5, x:x + 240] = True
    out = ink & ~kill
    return out


def to_rgba(crop, thr):
    # 잉크 진하기 → 투명도. 연필 회색으로 칠한다.
    a = np.clip((thr + 0.1 - crop) / 0.26, 0, 1) ** 0.8
    a[crop > thr + 0.05] = 0
    h, w = crop.shape
    rgba = np.zeros((h, w, 4), np.uint8)
    rgba[..., 0] = 58
    rgba[..., 1] = 56
    rgba[..., 2] = 62
    rgba[..., 3] = (a * 255).astype(np.uint8)
    return Image.fromarray(rgba, 'RGBA')



def row(y0, y1, spec):
    out = []
    for item in spec.split():
        lab, rng = item.split(':')
        a, b = rng.split('-')
        if lab.endswith('!'):
            continue
        out.append((lab, int(a), int(b)))
    return (y0, y1, out)


PAGES = {
    'xmas': ('xmas', [
        row(205, 300, '크!:85-130 리:180-225 스!:275-315 마:375-420 스!:455-500 로:555-592 부:650-697 터:735-787'),
        row(300, 395, '21!:25-77 일!:95-150 남!:290-342 았!:395-450 다:455-520 어:645-692 드:740-787 벤!:820-877'),
        row(398, 485, '트!:30-80 캘:195-250 린:285-345 더:390-450 를!:460-520 매:650-712 일:740-790 아!:795-842'),
        row(488, 575, '침!:30-80 에:95-155 뜯:295-357 어:395-442 서:490-537 매!:670-727 일:740-792 아:830-882'),
        row(578, 668, '침!:30-77 이:95-142 정:290-347 말:395-452 설:570-627 레:650-722 이:735-777 고:835-882'),
        row(672, 760, '기:40-82 대:100-172 된:190-262 다:295-367 산:480-537 타:575-642 할:750-802 아:830-882'),
        row(762, 850, '버:30-87 지:100-152 가:200-252 내:400-462 가:485-542 좋!:650-712 아:745-792 하:830-882'),
        row(852, 945, '는:45-92 선:195-252 물:300-352 줄:495-557 까:560-632 ?:670-702 혹:760-802 시:840-887'),
        row(948, 1040, '안:45-97 오:205-252 면:285-347 어:485-527 지:660-722 ?:755-792 걱:840-887'),
        row(1043, 1140, '정:40-92 도:105-152 됐:300-362 다:400-472 이:595-642 번:670-732 크:840-887'),
    ]),
    'music': ('music', [
        row(232, 330, '오:85-132 늘:160-217 학:375-425 교:425-477 에:530-592 서:645-702 찾:815-872'),
        row(332, 420, '아:15-57 오:80-127 는:180-237 음:345-397 악:475-527 회:555-612 를:620-672 봤:815-872'),
        row(422, 505, '다!:2-50 가:165-217 야:265-322 금!:355-407 연:555-607 주!:650-702 였:725-782 는!:820-872'),
        row(508, 598, '데:2-50 정:155-202 ~:255-307 말:355-412 멋:555-607 졌:640-702 다:735-797'),
        row(602, 700, '그:2-47 중:60-112 에:155-207 서:265-307 도:360-407 징:560-607 글:640-682 벨:740-797 이:820-862'),
        row(702, 792, '일:70-127 멋:250-307 졌:350-407 다:445-517 나:650-702 도:740-792 지:830-887'),
        row(794, 890, '피:160-222 아:260-307 노:350-402 로:450-502 징:650-702 글:740-792 벨:820-882'),
        row(893, 990, '을:2-47 연:155-217 습:255-307 하:360-412 고:450-502 있:650-702 는:740-792 데:830-892'),
        row(993, 1090, '야:55-97 금:175-227 으:255-302 로:355-407 도:475-532 징:650-702 글:735-792 벨:830-892'),
        row(1093, 1190, '고:55-107 싶:160-217 다:240-302 가:460-517 야:545-602 금:650-702 소:830-882'),
    ]),
}



def cluster_rows(sub, gap):
    ys = np.where(sub.sum(1) >= 2)[0]
    if len(ys) == 0:
        return []
    groups, start, prev = [], ys[0], ys[0]
    for y in ys[1:]:
        if y - prev > gap:
            groups.append((start, prev + 1))
            start = y
        prev = y
    groups.append((start, prev + 1))
    return groups


def hlines(ink):
    """비스듬한 원고지 가로줄 조각: 120px 조각 안에서 한 줄(±3px)이 75% 넘게 차면 지운다."""
    H, W = ink.shape
    kill = np.zeros_like(ink)
    for x in range(0, W, 60):
        chunk = ink[:, x:x + 120]
        if chunk.shape[1] < 60:
            continue
        dd = chunk.copy()
        for k in (1, 2, 3):
            dd[k:] |= chunk[:-k]
            dd[:-k] |= chunk[k:]
        rows = np.where(dd.sum(1) >= 0.75 * chunk.shape[1])[0]
        for r in rows:
            kill[max(0, r - 5):r + 6, x:x + 120] = True
    return ink & ~kill


def thin_off(mask):
    """얇고 긴 덩어리(원고지 선 조각)를 지운다."""
    H, W = mask.shape
    seen = np.zeros_like(mask)
    out = mask.copy()
    ys, xs = np.where(mask)
    for y, x in zip(ys, xs):
        if seen[y, x]:
            continue
        stack = [(y, x)]
        seen[y, x] = True
        pts = []
        while stack:
            cy, cx = stack.pop()
            pts.append((cy, cx))
            for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                ny, nx = cy + dy, cx + dx
                if 0 <= ny < H and 0 <= nx < W and mask[ny, nx] and not seen[ny, nx]:
                    seen[ny, nx] = True
                    stack.append((ny, nx))
        p = np.array(pts)
        h = p[:, 0].max() - p[:, 0].min() + 1
        w = p[:, 1].max() - p[:, 1].min() + 1
        n = len(pts)
        # 두께 = 넓이 / 길이
        thick = n / max(h, w)
        if (h <= 18 and w >= 0.75 * W and thick <= 10) or n < 30:
            out[p[:, 0], p[:, 1]] = False
    return out


def extract(thr):
    out = []
    for name, (fid, rows) in PAGES.items():
        r = load(fid)
        for (y0, y1, items) in rows:
            Y0, Y1 = int((y0 - 14) * S), int((y1 + 14) * S)
            band = r[Y0:Y1]
            ink = clean(band < thr)
            ink = hlines(ink)
            cy = (Y1 - Y0) / 2
            for lab, a, b in items:
                A, B = int(a * S), int(b * S)
                sub = ink[:, A:B]
                groups = cluster_rows(sub, int(20 * S))
                if not groups:
                    print('빈칸', name, lab, a, file=sys.stderr)
                    continue
                # 줄 가운데에 가장 가깝고 잉크가 많은 덩어리
                def score(g):
                    mid = (g[0] + g[1]) / 2
                    return sub[g[0]:g[1]].sum() - abs(mid - cy) * 40
                g0, g1 = max(groups, key=score)
                m = np.zeros_like(sub)
                m[g0:g1] = sub[g0:g1]
                xs = np.where(m.sum(0) >= 1)[0]
                if len(xs) == 0:
                    continue
                x0, x1 = xs[0], xs[-1] + 1
                pad = 5
                cx0, cx1 = max(0, x0 - pad), min(sub.shape[1], x1 + pad)
                cy0, cy1 = max(0, g0 - pad), min(sub.shape[0], g1 + pad)
                crop = band[cy0:cy1, A + cx0:A + cx1].copy()
                mm = m[cy0:cy1, cx0:cx1].copy()
                k = mm.copy()
                k[1:] |= mm[:-1]; k[:-1] |= mm[1:]; k[:, 1:] |= mm[:, :-1]; k[:, :-1] |= mm[:, 1:]
                k = thin_off(k)
                crop[~k] = 1.0
                out.append((lab, crop, name))
    return out

if __name__ == '__main__':
    for a in sys.argv[1:]:
        k, v = a.split('=', 1)
        PHOTOS[k] = v
    for k in PAGES:
        if k not in PHOTOS:
            sys.exit(f'사진이 필요해요: {k}=파일.jpg')
    root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
    thr, H = 0.66, 100
    tiles = []
    for lab, crop, src in extract(thr):
        im = to_rgba(crop, thr)
        bb = im.getbbox()
        if not bb:
            continue
        im = im.crop(bb)
        s = H / (225 * S / 2.5022)  # 원고지 한 칸 → 100px
        if max(im.width, im.height) * s > 108:
            s = 108 / max(im.width, im.height)
        im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
        tiles.append((lab, im))
    cols, cw, ch = 16, 112, 112
    sheet = Image.new('RGBA', (cols * cw, ((len(tiles) + cols - 1) // cols) * ch), (0, 0, 0, 0))
    meta = {}
    for i, (lab, im) in enumerate(tiles):
        cx, cy = (i % cols) * cw, (i // cols) * ch
        ox, oy = cx + (cw - im.width) // 2, cy + (ch - im.height) // 2
        sheet.alpha_composite(im, (ox, oy))
        meta.setdefault(lab, []).append([ox, oy, im.width, im.height])
    sheet.save(os.path.join(root, 'hand', 'jaei.webp'), quality=88)
    p = os.path.join(root, 'hand.js')
    js = open(p, encoding='utf-8').read()
    js = re.sub(r'jaei: \{ src: "hand/jaei.webp", w: \d+, h: \d+,', f'jaei: {{ src: "hand/jaei.webp", w: {sheet.width}, h: {sheet.height},', js)
    js = re.sub(r'glyphs: \{.*?\} \},\n', 'glyphs: ' + json.dumps(meta, ensure_ascii=False, separators=(',', ':')) + ' },\n', js, count=1, flags=re.S)
    open(p, 'w', encoding='utf-8').write(js)
    print(len(tiles), '글자,', len(meta), '종류 →', 'webtoon/hand/jaei.webp')
