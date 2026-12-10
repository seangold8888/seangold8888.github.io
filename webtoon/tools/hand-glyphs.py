# 아이 손글씨 글자 모음(webtoon/hand/jaei.webp + webtoon/hand.js 의 글자 표)을 만든다.
# 일기 원고지 사진에서 글자 칸을 손으로 정해 두고(PAGES), 원고지 선을 지운 뒤 잉크만 오려 낸다.
# 사용법(저장소 루트에서):
#   python3 webtoon/tools/hand-glyphs.py xmas=크리스마스일기.jpg music=음악회일기.jpg diary2=수학일기.jpg g1=1급.jpg g1b=마음이반짝.jpg g2=2급.jpg g3=할아버지.jpg g4=새하얀우유.jpg card1=할아버지카드.jpg diary3=할머니깁스일기(바로세움).jpg diary4=1호팬일기(바로세움).jpg sheet1=영준형활동지.jpg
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

# ───── 칸이 기울었거나 색 칸선이 있는 공책(받아쓰기·일기): 칸마다 상자로 오린다 ─────
# boxrow(왼쪽 끝 y0, y1, '글자:x0-x1 ...', slope=x 100px 마다 y 가 변하는 양)
def boxrow(y0, y1, spec, slope=0.0):
    out = []
    for item in spec.split():
        lab, rng = item.split(':')
        a, b = rng.split('-')
        if lab.endswith('!'):
            continue
        out.append((lab, int(a), int(b)))
    return (y0, y1, slope, out)


BOXES = {
    'diary2': [  # 수학 심화 100점 맞은 날
        boxrow(285, 355, '오:122-203 늘:203-285 학:368-445 교:445-525 에:525-600 서:600-680 수:755-830'),
        boxrow(355, 440, '학:55-122 단:203-285 원:285-368 평:368-445 가:445-525 심:600-680 화:680-755 를:755-830'),
        boxrow(440, 515, '점:122-203 맞:285-368 았:368-445 다:445-525 그:600-680 때:680-755 는:755-830'),
        boxrow(515, 600, '내:55-122 가:122-203 요:285-368 리:368-445 사:445-525 가:525-600 되!:680-755 서:755-830'),
        boxrow(600, 680, '세:55-122 계:122-203 최:285-368 고:368-445 요:445-525 리:525-600 를:600-680 했:755-830'),
        boxrow(680, 760, '을:55-122 때!:122-203 처:285-368 럼:368-445 정:525-600 말:600-680 !:680-755 좋:755-830'),
        boxrow(760, 840, '았:55-122 다!:122-203 내:285-368 가:368-445 반:525-600 에:600-680 서:680-755'),
        boxrow(840, 920, '등:122-203 을:203-285 하:368-445 고:445-525 싶:600-680 었:680-755 다:755-830'),
        boxrow(920, 1000, '그:122-203 래:203-285 서:285-368 디:445-525 딤:525-600 돌:600-680 수:755-830'),
        boxrow(1000, 1062, '학!:55-122 을:122-203 했:285-368 다!:368-445 엄!:525-600 청:600-680 많:755-830'),
        boxrow(1268, 1335, '뿌!:200-252 듯:254-312 했!:314-372'),
        boxrow(1105, 1172, '마:568-622 침:622-672 내:672-732'),
    ],
    'g1': [  # 1급 기분을 말해요
        boxrow(458, 528, '신:130-205 나:205-280 요:280-355'),
        boxrow(603, 678, '뿌:130-205 듯:205-280 해:280-355 요:355-430'),
        boxrow(753, 830, '둥:130-205 실!:205-280 동!:280-355 실:355-430'),
        boxrow(903, 978, '활:130-205 짝:205-280 피:355-430 었:430-505 습:505-580 니!:580-655 다:655-730'),
        boxrow(1053, 1132, '얼:130-205 음:205-280 처:280-355 럼:355-430 꽁:505-580 꽁!:580-655'),
    ],
    'g1b': [  # 마음이 반짝반짝
        boxrow(468, 548, '내:40-112 마:185-260 음:260-335 이:335-408 반:488-560 짝:562-632 반!:632-702 짝!:702-772', 2.5),
        boxrow(622, 702, '곰:40-112 이:112-186 그:268-336 림:336-410 책:410-486 을:486-560 봅!:628-702 니!:702-772 다!:772-842', 0.6),
        boxrow(770, 848, '계:40-112 곡!:112-186 에:186-260 서:260-336 첨:410-486 벙:486-560 첨:560-632 벙:632-702', 0.3),
        boxrow(922, 1002, '보:40-112 고:112-186 싶!:262-336 어:336-410 요:410-486', -0.6),
        boxrow(1080, 1162, '친:0-75 구:110-186 에:186-262 게:262-336 미!:410-486 안:486-560 했!:560-632 어:632-702 요:702-772', -2.2),
    ],
    'g2': [  # 팔꿈치 가위바위보
        boxrow(540, 612, '팔:100-170 꿈:170-245 치:245-315'),
        boxrow(680, 748, '가:100-170 위!:170-245 바!:245-315 위:315-390 보:390-460'),
        boxrow(826, 902, '들:100-170 판:170-245 이:245-315 넓:390-460 다:460-530'),
        boxrow(966, 1042, '연:100-170 필!:170-245 심:245-315 이:315-390 닳:460-530 았:530-600 다:600-670', -0.5),
        boxrow(1120, 1198, '탈:100-170 출!:170-245 을:245-315 했!:390-460 네:460-530 요:530-600', -1.8),
    ],
    'g3': [  # 할아버지는 누구세요
        boxrow(598, 662, '할:110-180 아!:180-245 버!:245-310 지!:310-360 는:360-412 누:455-515 군:515-560 세!:560-630 요:630-690'),
        boxrow(718, 788, '그!:108-168 렇!:168-245 다!:245-292 면!:292-348 알:398-452 려:452-512 주:572-642 지:642-702'),
        boxrow(838, 908, '제:108-170 자:170-230 리:230-290 에!:290-348 둡:388-442 시:442-500 다:500-560'),
        boxrow(958, 1032, '바!:100-160 람:160-230 이!:230-292 씽:318-382 씽!:382-442'),
        boxrow(1080, 1162, '꼭:95-160 안:208-266 아:266-322 주:388-450 는:450-502 날:568-642', 3.0),
    ],
    'diary3': [  # 할머니 깁스 한 날 (사진을 바로 세운 diary3-rot.jpg)
        boxrow(90, 123, '깁!:532-568'),
        boxrow(120, 154, '셨!:477-504'),
        boxrow(150, 186, '슬!:565-598'),
        boxrow(150, 186, '펐!:600-633'),
        boxrow(183, 216, '4:630-654'),
        boxrow(183, 219, '동!:690-718'),
        boxrow(215, 251, '움!:535-561'),
        boxrow(215, 251, '직!:568-598'),
        boxrow(215, 251, '못!:692-718'),
        boxrow(280, 316, '줘:500-536'),
        boxrow(280, 316, '겠:605-636'),
        boxrow(313, 349, '각!:447-472'),
        boxrow(350, 383, '접!:695-721'),
        boxrow(350, 386, '줬:567-603'),
        boxrow(402, 434, '갖:578-608'),
        boxrow(465, 501, '빨:558-591'),
    ],
    'diary4': [  # 내 그림일기 1호 팬은 아빠 (바로 세운 diary4-rot.jpg)
        boxrow(58, 83, '호:682-705'),
        boxrow(95, 120, '팬!:424-450'),
        boxrow(87, 115, '은:458-481'),
        boxrow(87, 108, '빠:549-575'),
        boxrow(114, 141, '별:479-505'),
        boxrow(107, 139, '명!:514-538'),
        boxrow(122, 143, '라!:667-688'),
        boxrow(177, 208, '칭!:672-695'),
        boxrow(179, 208, '찬!:694-719'),
        boxrow(212, 241, '걸:517-540'),
        boxrow(240, 263, '의:644-668'),
        boxrow(282, 315, '응!:432-453'),
        boxrow(305, 333, '쓰!:527-550'),
        boxrow(305, 326, '거:619-640'),
        boxrow(392, 423, '칭!:478-500'),
        boxrow(395, 420, '찬!:509-545'),
    ],
    'sheet1': [  # 질문 상상하기 활동지 (영준 형, 왜 편의점에서 아르바이트를 해?)
        boxrow(322, 378, '영:408-462'),
        boxrow(318, 378, '준:463-500'),
        boxrow(322, 378, '형:496-542'),
        boxrow(322, 378, '왜:598-647'),
        boxrow(402, 447, '르:633-667'),
        boxrow(398, 447, '바:663-712'),
        boxrow(857, 908, '먹!:493-547'),
        boxrow(937, 992, '먹!:833-882'),
        boxrow(857, 917, '못:613-667'),
        boxrow(862, 917, '든:783-837'),
        boxrow(937, 992, '편!:353-402'),
        boxrow(937, 1002, '끔:708-760'),
        boxrow(937, 997, '씩:753-802'),
    ],
    'card1': [  # 할아버지 생신 카드 (원고지 없이 쓴 글씨)
        boxrow(9, 51, '생:199-231'),
        boxrow(64, 101, '또:216-252'),
        boxrow(124, 156, '데!:104-137'),
        boxrow(124, 156, '러:176-214'),
        boxrow(178, 212, '언!:264-292'),
        boxrow(283, 314, '도:236-266'),
        boxrow(281, 311, '와:258-294'),
        boxrow(281, 322, '줄:306-337'),
        boxrow(283, 311, '게!:329-364'),
        boxrow(361, 392, '사:169-206'),
        boxrow(361, 401, '랑:198-234'),
        boxrow(431, 474, '축:204-234'),
        boxrow(436, 466, '하:226-254'),
        boxrow(469, 501, '재:226-257'),
        boxrow(471, 497, '드:273-297'),
        boxrow(469, 504, '림:289-324'),
    ],
    'g4': [  # 새하얀 우유 넣고
        boxrow(512, 578, '새:108-162 하!:162-226 얀:226-292 우:358-416 유:416-482 넣!:558-622 고!:622-682'),
        boxrow(642, 708, '보:100-160 글:160-220 보:220-282 글:282-346 끓!:418-476 여:476-542 주:606-672 면:672-742'),
        boxrow(768, 834, '항:100-160 아:160-220 리!:220-282 를:282-346 빼:418-482 앗:482-546 으:546-610 려:610-676 고:676-742'),
        boxrow(898, 968, '팔:100-160 지!:160-220 않!:292-352 았:352-416 다!:416-482 말:544-610 일:610-676 세:676-742'),
    ],
}


def load_rgb(name):
    im = ImageOps.exif_transpose(Image.open(PHOTOS[name])).convert('RGB')
    sc = im.width / 900
    g = im.convert('L')
    bg = g.filter(ImageFilter.MaxFilter(31)).filter(ImageFilter.GaussianBlur(25))
    r = np.clip(np.asarray(g, np.float32) / (np.asarray(bg, np.float32) + 1), 0, 1.2)
    a = np.asarray(im, np.int16)
    bluish = (a[..., 2] - a[..., 0]) > 14  # 파란 칸선·남색 줄은 연필이 아니다
    return r, bluish, sc


def components(mask):
    H, W = mask.shape
    seen = np.zeros_like(mask)
    comps = []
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
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    ny, nx = cy + dy, cx + dx
                    if 0 <= ny < H and 0 <= nx < W and mask[ny, nx] and not seen[ny, nx]:
                        seen[ny, nx] = True
                        stack.append((ny, nx))
        comps.append(np.array(pts))
    return comps


def extract_boxes(thr):
    out = []
    for name, rows in BOXES.items():
        r, bluish, sc = load_rgb(name)
        for (y0, y1, slope, items) in rows:
            for lab, a, b in items:
                cxm = (a + b) / 2
                dy = slope * (cxm - a) / 100 + slope * (a / 100)
                Y0, Y1 = int((y0 + dy) * sc), int((y1 + dy) * sc)
                A, B = int(a * sc), int(b * sc)
                crop = r[Y0:Y1, A:B]
                ink = (crop < thr) & ~bluish[Y0:Y1, A:B]
                ink = hlines(ink)
                h, w = ink.shape
                # 칸 가장자리의 세로줄(칸선) 지우기
                colfill = ink.sum(0) / max(1, h)
                for x in np.where(colfill > 0.5)[0]:
                    ink[:, max(0, x - 3):x + 4] = False
                keep = np.zeros_like(ink)
                iy0, iy1, ix0, ix1 = h * 0.12, h * 0.88, w * 0.12, w * 0.88
                for c in components(ink):
                    if len(c) < 25:
                        continue
                    my, mx = c[:, 0].mean(), c[:, 1].mean()
                    if iy0 <= my <= iy1 and ix0 <= mx <= ix1:
                        keep[c[:, 0], c[:, 1]] = True
                keep = thin_off(keep)
                if keep.sum() < 60:
                    print('빈칸', name, lab, a, file=sys.stderr)
                    continue
                k = keep.copy()
                k[1:] |= keep[:-1]; k[:-1] |= keep[1:]; k[:, 1:] |= keep[:, :-1]; k[:, :-1] |= keep[:, 1:]
                c2 = crop.copy()
                c2[~k] = 1.0
                out.append((lab, c2, name, (b - a) * sc))
    return out


if __name__ == '__main__':
    for a in sys.argv[1:]:
        k, v = a.split('=', 1)
        PHOTOS[k] = v
    for k in list(PAGES) + list(BOXES):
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
    for lab, crop, src, cellw in extract_boxes(thr):
        im = to_rgba(crop, thr)
        bb = im.getbbox()
        if not bb:
            continue
        im = im.crop(bb)
        s = 92 / cellw  # 칸 하나 → 약 92px (원고지 글자와 크기를 맞춘다)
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
