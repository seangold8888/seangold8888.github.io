"""재이의 상징, 얇은 베이지 머리띠.
faces/jaei-drawing.webp(아이가 그린 원본, 고치지 않음)에서 머리 위 연한 큰 동그라미만 걷어 내고,
그 자리에 연필로 칠한 머리카락과 얇은 베이지 머리띠를 그려 faces/jaei.webp 로 저장한다.
눈·코·입·앞머리·묶은 머리는 원본 그대로다.
사용법(저장소 루트에서): python3 webtoon/tools/jaei-headband.py
바꾼 뒤에는 art.js 의 FACES.jaei.v 와 style.css, sw.js 의 faces/jaei.webp?v= 를 함께 올린다."""
import math, os, random
from PIL import Image, ImageChops, ImageDraw, ImageFilter

FACES = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "faces")
K = 4                     # 크게 그린 뒤 줄여서 선을 부드럽게
BAND = 10                 # 머리띠 두께(그림 px)
BEIGE, BEIGE_SHADE, INK = (226, 200, 160), (203, 172, 128), (34, 30, 28)
random.seed(7)

# 원본 앞머리의 윗선(왼쪽 귀 쪽 → 오른쪽 귀 쪽)
TOP = [(38, 157), (45, 138), (56, 117), (74, 97), (98, 83), (130, 79), (165, 82), (200, 91), (226, 98), (243, 103), (256, 116), (267, 135), (273, 157)]
# 새로 그리는 뒷머리의 바깥선
DOME = [(38, 157), (43, 130), (53, 101), (74, 71), (106, 51), (146, 43), (188, 47), (225, 61), (253, 87), (268, 120), (273, 157)]


def smooth(pts, n=24):
    """점들을 지나는 부드러운 선(Catmull-Rom)."""
    p = [pts[0]] + pts + [pts[-1]]
    out = []
    for i in range(1, len(p) - 2):
        for j in range(n):
            t = j / n
            out.append(tuple(0.5 * (2 * p[i][a] + (p[i + 1][a] - p[i - 1][a]) * t
                       + (2 * p[i - 1][a] - 5 * p[i][a] + 4 * p[i + 1][a] - p[i + 2][a]) * t * t
                       + (3 * p[i][a] - p[i - 1][a] - 3 * p[i + 1][a] + p[i + 2][a]) * t ** 3) for a in (0, 1)))
    return out + [pts[-1]]


def at(line, t):
    return line[min(len(line) - 1, max(0, round(t * (len(line) - 1))))]


def big(pts):
    return [(x * K, y * K) for x, y in pts]


def brush(d, pts, w, color):
    """둥근 붓: 점을 촘촘히 찍어 꺾이는 데 없이 잇는다."""
    r, p = w * K / 2, big(pts)
    for (x0, y0), (x1, y1) in zip(p, p[1:]):
        n = max(1, math.ceil(math.hypot(x1 - x0, y1 - y0) / max(1, r / 3)))
        for i in range(n + 1):
            x, y = x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n
            d.ellipse((x - r, y - r, x + r, y + r), fill=color)


src = Image.open(os.path.join(FACES, "jaei-drawing.webp")).convert("RGBA")
W, H = src.size
top, dome = smooth(TOP), smooth(DOME)

# 1) 앞머리 윗선보다 위(연한 동그라미)를 걷어 낸다. 옆으로 묶은 머리는 윗선 아래라 그대로 남는다.
keep = Image.new("L", (W * K, H * K), 255)
ImageDraw.Draw(keep).polygon(big([(0, 0), (0, 157)] + top + [(W, 157), (W, 0)]), fill=0)
front = src.copy()
front.putalpha(ImageChops.multiply(src.getchannel("A"), keep.resize((W, H), Image.LANCZOS)))

# 2) 뒷머리: 종이색 바탕 위에 연필을 여러 번 겹쳐 칠한다.
hair = Image.new("RGBA", (W * K, H * K), (0, 0, 0, 0))
shape = Image.new("L", hair.size, 0)
ImageDraw.Draw(shape).polygon(big(dome + top[::-1]), fill=255)
hair.paste((238, 234, 230, 255), (0, 0), shape)
ink = Image.new("RGBA", hair.size, (0, 0, 0, 0))
def scribble(pts, w, alpha):
    layer = Image.new("RGBA", hair.size, (0, 0, 0, 0))
    brush(ImageDraw.Draw(layer), pts, w, INK + (alpha,))
    ink.alpha_composite(layer)


def between(t, s):
    (ax, ay), (bx, by) = at(dome, t), at(top, t)
    return ax + (bx - ax) * s, ay + (by - ay) * s


# 아이가 앞머리를 칠한 것처럼, 머리 모양을 따라 옆으로 길게 왔다 갔다 칠한다.
for i in range(95):
    t0, span = random.uniform(-.12, .9), random.uniform(.15, .42)
    s0, s1, wob = random.uniform(-.05, 1), random.uniform(-.05, 1), random.uniform(-.16, .16)
    pts = [between(min(1, max(0, t0 + span * q / 16)), s0 + (s1 - s0) * q / 16 + wob * math.sin(math.pi * q / 8)) for q in range(17)]
    scribble(pts, random.uniform(.9, 2.1), random.randint(120, 215))
ink.putalpha(ImageChops.multiply(ink.getchannel("A"), shape))
hair.alpha_composite(ink)
brush(ImageDraw.Draw(hair), dome, 2.2, INK + (255,))

# 3) 얇은 베이지 머리띠: 앞머리와 뒷머리 사이
band = Image.new("RGBA", hair.size, (0, 0, 0, 0))
d = ImageDraw.Draw(band)
mid = [(x, y - BAND * .35) for x, y in top[int(len(top) * .06):int(len(top) * .95)]]
brush(d, mid, BAND + 3.4, INK + (255,))
brush(d, mid, BAND, BEIGE + (255,))
brush(d, [(x, y + BAND * .3) for x, y in mid[6:-6]], 2, BEIGE_SHADE + (255,))

out = Image.new("RGBA", (W, H), (0, 0, 0, 0))
out.alpha_composite(hair.resize((W, H), Image.LANCZOS))
out.alpha_composite(front)
out.alpha_composite(band.resize((W, H), Image.LANCZOS))
out.save(os.path.join(FACES, "jaei.webp"), quality=92, method=6)
print("저장: webtoon/faces/jaei.webp", out.size)
