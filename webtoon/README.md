# 오늘도 우리 집 — 가족 에피소드 웹툰

재이네 여섯 식구(재이 · 할머니 · 엄마 · 아빠 · 할아버지 · 태오)의 소소한 하루를 담은 세로 스크롤 웹툰이다.
한 화마다 웃음 포인트, 감동 포인트, "오늘의 한 줄"(교훈), 가족이 함께 나눌 질문이 하나씩 있다.

## 제1원칙: 얼음짐방의 기둥은 아이들의 진짜 흔적이다

1. **재이의 그림일기**: 일기에 담긴 감정과 그림. 실제 일기 문장은 고치지 않고 글자 그대로 싣고, 그림은 미술관과 화 속에 그대로 쓴다.
2. **태오어**: 다섯 살 태오가 귀엽게 틀리는 말(얼음, 가래병, 맛있는 거 죠 …). 바로잡지 않고 그대로 살린다.
3. **재이의 글씨**: 일기·공책에서 모은 진짜 손글씨(`hand/jaei.webp`). 화 속 재이가 쓴 글은 되도록 재이 글씨로.
4. **재이와 태오의 목소리**: 실제 녹음(`voices/`)을 말풍선에 붙여 그 목소리 그대로 들려준다.

아이들의 순수함을 지키고 보완해서, 모든 가족에게 웃음과 감동을 주고 우리 가족에게는 추억이 되는 웹툰·애니메이션을 만든다.
새 화를 만들 때(제미나이 부탁 글 포함)도 이 기둥에서 출발한다. 작업 원칙 전문은 `CLAUDE.md`.

이야기는 사건 사이를 ‘그리고’가 아니라 ‘그래서’·‘하지만’으로 잇는다(사우스파크 제작진의 원칙). 자세한 건 `CLAUDE.md`.

주소: `/webtoon/` (목록), `/webtoon/#ep=3` (3화 바로 읽기). 모험 상자 허브의 "티켓 없이 바로!"에 입구가 있다.

## 목록 화면

위에서부터 가족 그림 → 바로 가기 버튼(에피소드 · 등장인물 · 태오어 사전 · 말 모음, 스크롤해도 위에 붙어 있다) → 에피소드 → 등장인물 → 태오어 사전 → 우리 집 말 모음 순서다.
에피소드는 최신화부터 보여 주고 “순서” 버튼으로 1화부터로 바꿀 수 있다(고른 순서는 이 기기에 기억). “이어 보기” 버튼은 아직 안 읽은 화 중 가장 앞의 화로 간다.

## 파일

| 파일 | 내용 |
|---|---|
| `art.js` | 그림 엔진. 아이 그림 얼굴에 SVG 몸·몸짓·표정 기호를 붙이고, 소품과 배경을 그린다. |
| `faces/*.webp` | 아이가 그린 얼굴 여섯 장(오려 낸 원본 그대로). |
| `words.js` | 우리 집 말 모음. 태오어 사전(`TAEO_WORDS`), 태오가 매일 하는 말(`TAEO_SAYINGS`), 재이가 요즘 하는 말(`JAEI_SAYINGS`), 재이가 아기 때 한 말(`JAEI_WORDS`). 목록 화면과 매 화 끝 ‘오늘의 태오어’에 나온다. |
| `episodes.js` | 등장인물 소개와 에피소드 대본(컷별 배경·인물·말풍선·효과음·내레이션). |
| `app.js` | 목록 ↔ 읽기 화면, 읽음·좋아요 기록(이 기기에만), 말풍선이 컷 밖으로 나가지 않게 맞추기. |
| `style.css` | 화면 모양. 말풍선 종류(보통·외침·생각·속삭임)와 효과음 글자. |
| `cover.webp` | 허브 입구 그림. 목록 맨 위 가족 그림을 캡처한 것. |
| `tools/` | 로컬에서 이어 만들 때 쓰는 도구. `preview.cjs`(한 화를 휴대폰 폭으로 캡처), `export-data.cjs` + `make-planning-xlsx.py`(엑셀 기획표 다시 만들기). |
| `planning/오늘도우리집_기획표.xlsx` | 엑셀 기획표. 등장인물, 에피소드, 컷 대본, 다음 화 아이디어 시트. |

## 캐릭터 디자인

**얼굴은 아이가 연필로 그린 가족 얼굴 그림을 고치지 않고 그대로 쓴다.** (예외 하나: 재이는 머리 위 연한 동그라미를 재이의 상징인 얇은 베이지 머리띠로 바꿨다. 눈·코·입·앞머리·묶은 머리는 원본 그대로이고, 원본은 `faces/jaei-drawing.webp`, 만드는 도구는 `tools/jaei-headband.py`.) 그게 이 웹툰의 매력이다.
사진에서 얼굴만 오려 종이와 배경을 투명하게 한 그림이 `faces/*.webp`이다(연필선 명암은 그대로).
원본 사진(방·손 등이 찍힌 것)은 저장소에 넣지 않았다.

- 얼굴 그림 위에 눈·입을 새로 그리거나 덧칠하지 않는다. 몸을 좌우로 뒤집어도 얼굴 그림은 뒤집지 않는다.
- 표정(`e`)은 얼굴 둘레의 만화 기호로만 보탠다: 눈물, 땀방울, 볼터치, 하트, 화난 표시, 느낌표, Z 등.
- 몸·팔·옷은 SVG로 그리고 연필 느낌으로 선을 살짝 흔드는 필터(`wt-pencil`)를 건다.
  옷 색은 모험 상자의 가족 봉제인형(`math/assets/jaei-family-v4.webp`)과 맞췄다.
- 목이 붙는 점, 얼굴 높이, 눈·입 위치(표정 기호 자리)는 `art.js`의 `FACES`에 있다.

| 인물 | 그림 속 특징 | 옷 |
|---|---|---|
| 재이 | **얇은 베이지 머리띠(재이의 상징)**, 머리띠 앞뒤로 보이는 까만 머리, 옆으로 묶은 머리 | 분홍 원피스 |
| 할머니 | 뽀글뽀글 파마, 눈가 주름 | 연보라 꽃무늬 블라우스 |
| 엄마 | 정수리 똥머리, 뾰족한 코 | 연분홍 원피스 |
| 아빠 | 납작하게 칠한 짧은 머리, 귀 | 회색 셔츠 |
| 할아버지 | 훤한 정수리와 옆머리, 짙은 눈썹, 눈가 주름 | 갈색 카디건 |
| 태오 | 까맣게 칠한 짧은 머리, 큰 귀 | 파란 옷, 태권도복은 파란띠에 초록 줄 |

**태오의 트레이드마크는 반쪽 레몬이다.** 늘 손에 들고 다니며 핥아 먹는다. `art.js`가 태오의 왼손(핥는 몸짓 `lick`이면 입가의 오른손)에 자동으로 그린다. 손이 얼굴에 가 있거나 누워 있으면 그리지 않고, 특정 컷에서 빼려면 인물에 `nl: true`를 준다.

## 가족 말 추가하기

`words.js`의 알맞은 목록 맨 아래에 한 줄을 더한다. 태오어 사전과 재이 말은 `say`(한 말), `real`(원래 말), `what`(설명), 입버릇(`TAEO_SAYINGS`, `JAEI_SAYINGS`)은 `say`, `when`.

```js
{ say: "쓰구미", real: "익스큐즈미", what: "실례합니다 (영어)" },
```

더한 뒤 `index.html`과 `sw.js`의 `words.js?v=` 숫자를 함께 올린다.

## 새 화 추가하기

`episodes.js`의 `EPISODES` 끝에 한 화를 더한다.

```js
{
  id: 6,
  title: "태권도 승급 심사",
  summary: "목록에 보일 두세 줄 소개",
  lesson: "오늘의 한 줄",
  talk: "가족과 이야기해 볼 질문",
  cover: 0,            // 목록 썸네일로 쓸 컷 번호(0부터)
  panels: [
    {
      h: 330, bg: "living",                         // 컷 높이(폭 400 기준), 배경
      chars: [C("taeo", 120, "determined", "kick", { o: "dobok" })],
      fp: [["sparkle", 300, 80, {}]],               // 인물 앞에 그릴 소품 (뒤는 bp)
      n: "위쪽 내레이션", n2: "아래쪽 내레이션",
      b: [B("얍!", 120, 60, "b", { k: "shout" })],  // 말풍선: 글, x, y, 꼬리 방향
      sfx: [FX("쿵!", 300, 200, { rot: 8, c: "#3b6fd6" })],
    },
  ],
},
```

- 인물 `C(이름, x, 표정, 몸짓, 추가)`: 이름은 `jaei halmeoni eomma appa harabeoji taeo`.
  추가 옵션은 `o`(옷: `dobok pajama work apron pink sick`), `s`(크기), `y`(발 위치), `f: -1`(좌우 반전), `rot: -90`(눕기).
- 가슴 위 클로즈업은 `bust(이름, x, 얼굴 y, 크기, 표정, 몸짓)`.
- 표정: `smile happy laugh proud eating sad cry teary surprised shock angry sly love worried guilty sleepy sick determined blank shy wink blow`.
- 몸짓: `lick stand wave up cheer point hold hip hug cover eyes think scratch cheeks nose give carry kick fist run hands`.
- 배경: `kitchen living living-night halmae bedroom bedroom-night entrance entrance:evening street memory`,
  효과 배경 `burst:색 sparkle:색 speed:색 gloom plain:색`.
- 소품: `art.js`의 `PROPS` 목록(딸기 접시, 소파, 이불, 침대, 그림, 쿠폰, 공룡, 프라이팬, 죽 그릇, 휴대폰, 영상통화 화면 등).

### 대본 만들기: 두 대본 합치기

39화부터는 같은 실제 이야기로 대본을 두 개 받아(Claude, 제미나이) 좋은 장면을 골라 합친다.
제미나이에게는 등장인물·말버릇과 실제 있었던 일을 주고 “8컷 이내, 마지막은 교훈 말고 웃음(반전·되받아치기)”을 부탁한다.
합칠 때는 실제 말을 그대로 살리고(예: “애니멀” → 실제로 들은 “애미멀”), 캐릭터 말투가 어긋나는 부분(재이의 “바보야”, 사투리)은 고친다.
교훈은 “오늘의 한 줄” 칸에만 두고, 마지막 컷은 웃음으로 끝낸다.

### 구도 바꾸기

정면으로 서 있는 컷만 이어지면 단조롭다. 얼굴 그림은 정면 한 장뿐이지만 아래 방법으로 구도를 바꿀 수 있다(시범: 39화).

- **어깨 너머**: 소품 `["shoulder", x, y, { who: "appa", s: 1.25 }]`. 앞사람의 뒷머리와 어깨를 컷 앞쪽에 크게 그린다(얼굴은 그리지 않는다).
- **둘로 나눈 컷**: 배경 `"split:왼쪽색:오른쪽색"` + `bust` 두 개.
- **손 클로즈업**: 소품 `["hand", x, y, { c: "소매색", rot, s }]` 과 크게 키운 소품.
- **위에서 내려다본 컷**: 배경 `"tabletop"`(식탁) 또는 `"floortop"`(바닥), 접시는 `["dish", x, y, { r }]`.
- **멀리서 본 컷**: 인물에 `s: 0.55`. **눈만 크게**: 높이 130쯤의 좁은 컷에 `bust(..., 2.5, ...)`.
- **앞에 크게, 뒤에 작게**: 앞 소품은 `s: 2.3`, 뒤 인물은 `s: 0.75` 와 `y`.
- **그림 파일 배경**: 배경 `"img:이름"` → `webtoon/bg/이름.webp` 를 컷에 채운다. 새 파일은 `sw.js` 에도 넣는다.

### 움직이는 화 (motion)

화에 `motion: true`를 주면 컷이 화면에 들어올 때마다 움직인다(시범: 32화). 컷을 누르면 다시 움직이고, 화 머리의 버튼으로 효과음(파일 없이 브라우저에서 만든 소리)을 켤 수 있다. 기본은 꺼짐.

- 인물·소품에 `m`을 주면 그 움직임을 한다: `pop`(뿅 등장) `hop`(깡충) `bob`(끄덕) `stomp`(번쩍 들었다 쾅) `shake`(부들부들) `wiggle`(엉덩이 씰룩) `dance`/`dance2`(엇박자 춤) `stompdance`(쾅 하다가 춤) `float`(둥실) `wave`(흔들) `drop`(위에서 툭).
- 컷에 `sh: true`를 주면 쾅 할 때 컷이 흔들린다.
- 말풍선은 순서대로 뿅 나오고, 효과음 글자와 내레이션도 차례로 나온다. 아이 그림 얼굴은 움직이기만 하고 고치지 않는다.
- 움직임 줄이기 설정(prefers-reduced-motion)을 켠 기기에서는 움직이지 않는다.
- 말풍선에 `v: "파일이름.m4a"`를 주면 소리를 켰을 때 그 말풍선이 나오는 순간 `webtoon/voices/`의 녹음을 틀어 준다(뿅 소리 대신). 예: `B("흥!!", 300, 110, "b", { k: "shout", v: "taeo-heung.m4a" })`

```js
C("taeo", 300, "angry", "kick", { o: "pajama", m: "stomp" })
```

새 화를 넣으면 `sw.js`의 `episodes.js?v=` 숫자와 `index.html`의 같은 숫자를 함께 올린다(허브 입구 설명에는 이제 화 수가 없다).

## 컴퓨터의 Claude Code로 이어 만들기 (두 대본 합치기)

컴퓨터에서는 gcloud 로그인(Vertex)이 되어 있어서, Claude가 제미나이 대본까지 직접 받아 올 수 있다.

1. 처음 한 번: `pip install google-genai` 와 `gcloud auth application-default login`.
2. 저장소 폴더에서 `git pull` 후 `claude` 를 켜고, 이야기를 이렇게 알려 준다.
   > 웹툰 새 화 만들어 줘. 실제 있었던 일: (이야기). webtoon/README.md 의 “두 대본 합치기” 순서대로 해 줘.
3. Claude가 할 일: ① 한 방 버전 대본을 쓴다 ② `python webtoon/tools/gemini-script.py "이야기"` 로 제미나이 대본을 받는다
   ③ 두 대본에서 좋은 장면을 골라 합쳐 `episodes.js` 에 넣는다 ④ `preview.cjs` 로 겹침을 확인한다 ⑤ 말 모음·버전 숫자·엑셀을 고친다.

## 로컬에서 이어 만들기

```
git clone https://github.com/seangold8888/seangold8888.github.io.git
cd seangold8888.github.io
python3 -m http.server 8000      # http://localhost:8000/webtoon/ 에서 확인
node webtoon/tools/preview.cjs 21 preview   # 21화를 캡처해서 preview/ 에 저장
```

새 화 하나를 만들 때마다: `episodes.js`에 대본 추가 → `preview.cjs`로 겹침 확인 → `words.js`에 새 말 추가 →
`index.html`과 `sw.js`의 `?v=` 숫자와 `CACHE_VERSION`을 올리고(테스트 `cards/tests/pwa.test.js`, `hub-english-feedback.test.js`의 같은 번호도) →
엑셀 기획표를 다시 만든다.

## 공개판 (네이버 도전만화 등)

가족용 `index.html`은 그대로 두고, 공개용은 `public.html`(공개판)로 따로 본다. 공개판에서는 **친구 실명만 가명으로** 바뀐다. 재이·태오·가족 이름과 얼굴 그림은 그대로다.

- `public/edition.js` — 실명 → 가명 표(`NAMES`). 새 친구 이름이 나오면 한 줄 더한다. 받침이 있는 이름은 받침 있는 가명으로 골라야 “○○이가/○○아”가 맞는다.
- `public/adapted.js` — 제미나이와 다시 쓴 **각색본**. 여기 넣은 화는 공개판에서 원래 화 대신 보인다. `C`, `bust`, `B`, `FX` 쓰는 법은 `episodes.js`와 같고, 이름은 실명으로 써도 가명으로 바뀐다.
- `public.html` — `node webtoon/tools/make-public-page.cjs`로 `index.html`에서 자동으로 만든다. 직접 고치지 말고, `index.html`이나 `public/` 파일을 고친 뒤 다시 만든다.

각색 순서:
1. `node webtoon/tools/episode-script.cjs 1` → 1화 대본과 제미나이 부탁 글이 나온다(친구 이름은 가명, 말한 사람은 가장 가까운 인물로 추정). `… 1-10 폴더`로 여러 화를 파일로 뽑을 수도 있다.
   제미나이에 바로 보내려면 `python3 webtoon/tools/gemini-ask.py 부탁글.txt 답.txt` (Gemini API 키 필요, 무료 등급은 Flash 모델만 된다).
2. 제미나이 각색본을 받아 오면, 원래 화와 합쳐 `public/adapted.js`에 그 화를 넣는다(실제 대사는 그대로, 마지막 컷은 웃음).
3. `node webtoon/tools/make-public-page.cjs` 후 `public.html#ep=1`로 확인한다.
4. `node webtoon/tools/export-naver.cjs 1` → `webtoon-export/001/001_01.jpg …`(가로 690px, 한 장 세로 1600px 이하, 컷 경계에서 자름). 업로드 규격이 다르면 `--width`, `--max`, `--quality`로 맞춘다. 움직임·소리는 빠지고 멈춘 그림으로 나온다.

### 공개판 로고·대표 이미지·썸네일

`webtoon/brand.html`에 그리고, `node webtoon/tools/make-brand.cjs`로 `webtoon/public/brand/`에 PNG를 뽑는다.
- `logo.png`, `logo-tagline.png` — 투명 배경 작품명 로고(얼음 글자 + 고드름 + 레몬 조각, 띠: “어른은 얼음, 김서방은 짐방!”)
- `cover-1000x1000.png`, `cover-860x660.png`, `cover-430x330.png` — 대표 이미지(얼음 속 아빠·엄마, 레몬 든 태오, 손가락질하는 재이). 가로가 넓으면 양옆 배경이 넓어지고 로고는 잘리지 않는다.
- `ep001-202x120.png`, `ep001-404x240.png` — 회차 썸네일(그 화의 표지 컷). 다른 화는 `node webtoon/tools/make-brand.cjs ep 2 3`.
업로드 화면 규격이 다르면 `make-brand.cjs`의 `SIZES`를 고친다.
