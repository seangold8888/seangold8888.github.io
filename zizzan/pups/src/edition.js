// ZIZZAN 공개판 "Zap Aces" 판 설정. 빌드할 때 원본 plane/src/edition.js(가족판) 자리에 이 파일이 들어간다.
// 값 이름·모양은 원본 edition.js 와 같아야 한다(main.js·sfx.js 가 같은 이름으로 읽는다).
// 가칭: 제목 "ZIZZAN: Zap Aces" 는 임시. 조종사 = 토핑 3총사(2026-11-16 대표님 "3총사로 가자").
export const EDITION = {
  id: "zap-aces",
  lang: "en",                             // 11-29: 영어 기본(시작 화면 🌐 로 한국어)
  parentGate: true,
  voiceGuide: { base: "vo/" },             // 음성 안내 녹음(vo/<lang>_<key>.mp3, 12-21 영어 Jessica · 한국어 Eunji, multilingual_v2 무반향)                       // 부모 확인(개인정보 요약·언어·기록 지우기)
  title: "ZIZZAN: Pizza Top Pups",        // 11-30 대표님 "Pizza Top Pups"
  brand: "ZIZZAN",                        // 11-30 첫 화면 제목 위 작은 브랜드 글씨
  heading: "Pizza Top Pups",               // 11-30 대표님 결정(옛 가칭 Zap Aces)
  // 조종사 셋. 그림은 editions/zap-aces/art/*.webp (172x260, 위를 보는 비행기).
  // tune: logic.js PILOT_TUNING 칸(0 어려움·1 보통·3 쉬움, 하트 4개). ult: fx.js ULTS 칸(필살기 모양).
  pilots: [
    { name: "로니", nameEn: "Roni", art: "ronihero", kid: "player", tune: 0, ult: 0 },      // 장난꾸러기 — 어려움, 번개 소나기
    { name: "올리브", nameEn: "Olive", art: "olivehero", kid: "player", tune: 1, ult: 1 },   // 다정함 — 보통, 하트 바람
    { name: "체다", nameEn: "Cheddar", art: "cheddarhero", kid: "player", tune: 3, ult: 3 },   // 덤벙 아기 — 쉬움, 쿵쿵 발자국
    { name: "도우", nameEn: "Dough", art: "doughhero", kid: "player", tune: 1, ult: 2, unlock: "squirrel" },   // 11-30 숨겨진 넷째: 듬직한 형 진돗개, 보통, 불꽃 로켓 돌진. 다람쥐 두목을 처음 이기면 열림
  ],
  defaultPilot: 1,
  pilotArtV: 6,
  keyArt: "keyart", keyArtV: 1,
  // 11-30 이야기(B+A): 끝 화면·미션 글. {name}=강아지 이름, {m}=남은 거리, {n}=횟수. finalBoss 를 잡으면 win 줄.
  story: {
    finalBoss: "squirrel",
    overTitleKo: "{name}, 용감했어요!", overTitleEn: "So brave, {name}!",
    chaseKo: "🍕 피자는 아직 다람쥐 소굴에! {m}m 남았어요", chaseEn: "🍕 The pizza is still in the Squirrel Hideout! {m}m to go",
    foundKo: "🐿️ 다람쥐 소굴을 찾았어요! 이제 두목만 잡으면 돼요", foundEn: "🐿️ You found the Squirrel Hideout! Now catch Boss Squirrel",
    winKo: "🍕 다람쥐 두목을 잡고 피자를 되찾았어요! 다음: 2회전, 더 센 소굴!", winEn: "🍕 You beat Boss Squirrel and saved the pizza! Next: Round 2, tougher squirrels!",
    missionTitleKo: "🍕 피자 구출 미션 · 하나에 ⭐+3", missionTitleEn: "🍕 Pizza Rescue Missions · ⭐+3 each",
    nextMissionsKo: "🍕 다음 피자 구출 미션", nextMissionsEn: "🍕 Next rescue missions",
    bookKo: "👑 무서운 것 도감 ", bookEn: "👑 Scary Things Book ",
    changeKo: "다른 강아지로 날기", changeEn: "Pick another pup",
    bossKo: "무서운 대장 모두 {n}번 이기기", bossEn: "Beat {n} scary bosses", bossOneEn: "Beat 1 scary boss",
  },   // 11-30 첫 화면 대표 그림(뮤즈 4번째, art/keyart.webp 1280x720)
  pilotScale: 1.5,                         // 11-30 망토 영웅 강아지(232x320 칸) — 폭 기준 1.5배 = 높이 약 116px(대표님: 더 크게)
  pilotDark: false,
  pilotGuns: false,                        // 11-30 망토 영웅: 양옆 기관총 그림 없음(탄은 나감)                        // 11-30 날 때 짙은 남색 테 빼기(크림 테만)
  home: null,                             // 돌아가기 링크 없음(머리띠 ←·끝 화면 버튼을 뺀다)
  playTimer: false,                       // 놀이 시간 표 없음
  // 수학: 시작 화면에서 나이(5~10+)를 고른다(11-30). 나이마다 기록을 따로, 처음은 7세(1학년 9까지 덧셈·뺄셈).
  // 그 뒤는 GameQuiz 의 자리 찾기·승급·강등 규칙이 맞춘다. quizProfiles 는 나이 고르기를 못 쓸 때의 예비.
  agePick: true,
  tiers: true,                            // 11-30 나이 버튼 대신 Rookie/Ace/Turbo 등급(제미나이 ④)
  quizGates: true,                        // 11-30 별 문제 = 멈추는 창 대신 정답 문 통과(제미나이 ①). 필살기 문제는 그대로 창
  calmFx: true,                           // 11-30 광선을 가늘고 덜 밝게(광과민·화면 가림 지적). 부모 화면에 "효과 줄이기"도 있음
  slowGrowthFrom: 4,                      // 11-30 무기 4단계부터는 맞힌 문제 2개마다 한 단계(사이는 보호막 +1)
  padField: { h: 540, maxW: 800 },        // 11-30 패드 가로: 놀이판 높이 540칸(크게)·폭 최대 660칸(양옆은 어둡게 이어지는 하늘)
  padArt: "art/squirrelboss.webp",          // 11-30 패드 첫 화면 오른쪽 큰 그림(왼쪽은 조종사 셋)
  ranks: true,                            // 12-01 끝 화면 조종사 등급(Cadet → Legend)
  skyFill: { snacks: ["pizza1", "pizza2", "pizza3"] },   // 12-01 13차 '빈 하늘': 한 방 꼬마 줄(닿아도 안전)·둥실 피자 조각(먹으면 필살기 게이지)
  extraEnemies: true,                     // 11-30 새 적 둘: 헤어드라이어(4파도부터)·경쟁 고양이 조종사(7파도부터, 맞히면 별). 그림 art/enemies/dryer·cat
  // 11-30 세계관(대표님 B+A), 12-01 훔친 간식 = 피자 파티: 다람쥐 도둑단이 간식을 훔치고, 개가 무서워하는 것들(천둥·목욕·청소기·드라이어·폭죽)을 보내 길을 막는다. 마지막에 범인 공개.
  tagEn: "Squirrels stole the <b>pizza party!</b> 🍕",   // 12-08 store blind "menu too wordy": one line   // 12-01 13차 "제목에 피자가 없음" → 훔친 간식 = 피자
  tagKo: "다람쥐가 <b>피자 파티</b>를 훔쳐 갔어요! 🍕<br>무서운 것들을 물리치고 ⭐ 먹고 세져요!",
  zones: [
    { at: 0, ko: "천둥 마을", en: "Thunder Town", tint: null },
    { at: 400, ko: "거품 목욕탕", en: "Bubble Bath Bay", tint: "rgba(140,220,255,.18)" },
    { at: 1000, ko: "먼지 사막", en: "Dust Bunny Desert", tint: "rgba(255,190,120,.24)" },
    { at: 1800, ko: "드라이어 협곡", en: "Hair Dryer Canyon", tint: "rgba(255,120,80,.24)" },
    { at: 2800, ko: "폭죽 축제", en: "Firework Fair", tint: "rgba(200,120,255,.26)" },
    { at: 4000, ko: "폭풍 밤하늘", en: "Stormy Night", tint: "rgba(20,30,90,.42)" },
    { at: 5500, ko: "다람쥐 소굴", en: "Squirrel Hideout", tint: "rgba(120,70,20,.40)" },
  ],
  defaultAge: 7,
  quizProfiles: [{ id: "player", name: "플레이어", age: 8 }],
  shouts: false,                          // 녹음 외침 없음. Web Audio 합성 효과음만.
  voices: null,
  // 대장 목록(main.js 가 EDITION.bosses 를 읽는다. 가족판은 이 값이 없어 logic.js 의 셋을 쓴다). 6·12·18·24파도 순서로 나오고 30파도부터 다시 처음.
  // 이야기: 다람쥐 도둑단이 개들의 간식 창고를 털었다 — 개가 싫어하는 것들이 길을 막는다.
  // id: 움직임·그림 이름(boss 비 두 줄기 / snowking 흔들리며 떨어지는 탄 세 줄 / typhoon 부하를 내보냄 / squirrel 도토리 — act 로만). art·act·size·shot(탄 그림)·spill(이기면 쏟아지는 간식 그림들) 은 고를 때만.
  // 그림: editions/zap-aces/art/enemies/<id 또는 art>.webp 가 빌드 때 plane/art 의 같은 이름 그림 위에 덮인다(tools/make-enemy-sprites.py).
  bosses: [
    { id: "boss", name: "천둥구름 대왕", nameEn: "King Thundercloud", size: 160, line: "강아지는 천둥이 제일 무서워!", lineEn: "Dogs hate thunder!" },   // 11-30 새 그림(왕관·북 후광)이 키가 커서 조금 좁게.                                      // 비 두 줄기
    { id: "snowking", name: "거품 욕조 대장", nameEn: "Bubble Tub Boss", line: "목욕? 절대 싫어!", lineEn: "Bath time? NO WAY!" },                                  // 거품(flake 자리) 세 줄, 흔들리며
    { id: "typhoon", name: "청소기 대마왕", nameEn: "Vacuum Overlord", size: 140, line: "부우웅! 청소기가 왔다!", lineEn: "VROOOM! The vacuum is back!" },                          // 막대 청소기(tornado 자리) 부하. 그림이 길쭉해 조금 좁게
    { id: "squirrel", name: "다람쥐 두목", nameEn: "Boss Squirrel", art: "squirrelboss", act: "squirrel", shot: "acorn", spill: ["pizza1", "pizza2", "pizza3", "pizza4"], size: 176, line: "범인은 다람쥐였어!", lineEn: "It was the squirrels all along!" },   // 마지막 대장: 도토리 비행선. 도토리 부채(3개, 두 바퀴째 5개)·큰 도토리(가운데서 셋으로 갈라짐), 이기면 간식이 쏟아진다
  ],
};
