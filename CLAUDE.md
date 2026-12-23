# 모험 상자 (game-hub) 작업 안내

GitHub Pages로 배포되는 정적 사이트. 빌드 단계는 없고 `main`에 올라가면 그대로 공개된다.
공개 저장소이므로 비밀 키, 원본 녹음, 개인 사진은 넣지 않는다.

## 폴더

- `index.html`, `sw.js`, `assets/`: 허브. 나머지 폴더는 게임·학습 앱 하나씩이다.
- `zizzan/`: 별도 저장소(zizzan)에서 복사해 온 배포본. 여기서 고치면 다음 복사 때 덮어써지니 원본에서 고친다.
- `nosetown/`: 별도 저장소(astra-world)에서 만든 배포본. 마찬가지로 원본에서 고친다.
- `webtoon/`, `math/`: 폴더 안의 안내(`CLAUDE.md`)를 따른다.

## 배포할 때

- 허브나 게임의 JS·HTML을 바꾸면 같은 커밋에서 `sw.js`의 `CACHE_VERSION`을 올리고 `cards/tests/pwa.test.js`·`cards/tests/hub-english-feedback.test.js`의 버전도 맞춘다. 안 올리면 설치된 아이패드가 옛 화면을 계속 쓴다. (`zizzan/`만 바뀐 복사 커밋은 예외)
- `MEDIA_REVISION`은 같은 이름의 그림·소리를 새 내용으로 덮어썼을 때만 올린다. 올리면 기기가 큰 파일을 전부 다시 받는다.

## 테스트

- 파일 하나: `node <경로>.test.js`. 바꾼 폴더의 테스트와 위 두 파일을 돌린다.
- `towers/tests/logic.test.mjs`는 시뮬레이션이라 2분 가까이 걸린다. 멈춘 것이 아니다.
- `*-smoke.cjs`, `*-browser.cjs`는 Playwright가 필요한 브라우저 검사다.

## 문서 읽기

`DESIGN-*`, `UPDATE-*`, `*-NOTES`, `*-REVIEW`, `VERIFY-*`, `*PROMPTS*`는 그때그때의 기록이다. 처음부터 다 읽지 말고 해당 기능을 고칠 때만 찾아 읽는다. 내용이 코드와 다르면 코드가 맞다.
