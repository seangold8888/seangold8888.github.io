// 재이와 태오의 멀티버스 2 — 게임 데이터.
// 한 판은 90초 미션. 별을 모아 캡슐을 열면 영웅 꾸미기 조각이 나온다.
(function () {
  "use strict";

  var MISSION_SECONDS = 90;
  var CAPSULE_COST = 3;

  // 세계마다 미션 세 개: 구출 → 보물 → 보스. 보스를 이기면 다음 세계가 열린다.
  var WORLDS = [
    { id: "city", name: "노을 옥상", icon: "🏙️", bg: "art/bg-city.webp", tint: "#ffb36b",
      enemies: ["tin", "tin", "shield"], boss: "spider" },
    { id: "web", name: "거미줄 도시", icon: "🕸️", bg: "art/bg-web.webp", tint: "#8fb8ff",
      enemies: ["tin", "drone", "shield"], boss: "jaewing" },
    { id: "sky", name: "번개 하늘섬", icon: "⚡", bg: "art/bg-sky.webp", tint: "#ffe07a",
      enemies: ["drone", "shield", "tin"], boss: "golem" },
    { id: "core", name: "멀티버스 코어", icon: "🌀", bg: "art/bg-core.webp", tint: "#c69bff",
      enemies: ["drone", "shield", "tin"], boss: "mecha" },
    // 다섯째 세계: 쓰구미 메카를 이기면 열린다. 바닥에서 용암 분수가 솟는다(영웅도 적도 보스도 맞는다).
    { id: "volcano", name: "공룡 화산섬", icon: "🌋", bg: "art/bg-volcano.webp", tint: "#ff7a2f",
      enemies: ["raptor", "raptor", "shield", "drone"], boss: "trex", gimmick: "lava",
      animals: ["🦕", "🐣", "🦖"], cage: { bar: "#8a5a3a", top: "#5a3622" },
      missionText: {
        rescue: { name: "아기 공룡 구출", goal: "바위 우리 3개를 부수고 아기 공룡을 구해요" },
        treasure: { name: "화산 보석", goal: "보석 50개! 용암 분수가 보석을 뿜어요" }
      },
      tip: "바닥이 부글부글 끓으면 얼른 피해요! 로봇을 그 위로 꾀면 펑!" }
  ];

  var MISSIONS = [
    { id: "rescue", name: "친구 구출", icon: "🔓", goal: "철창 3개를 부수고 친구들을 구해요" },
    { id: "treasure", name: "보물 모으기", icon: "⭐", goal: "반짝이 50개를 모아요" },
    { id: "boss", name: "보스 대결", icon: "👑", goal: "보스를 물리쳐요" }
  ];

  // 영웅 그림의 기준점(그림 크기에 대한 비율). 발바닥 가운데가 서 있는 자리다.
  // head: 마스크(눈 높이), chest: 가슴 마크, back: 망토 붙는 어깨, hand: 무기 잡는 손.
  // 사촌 넷: 윤찬 10세, 재이 8세, 윤건 7세, 태오 5세. scale은 화면 속 키(나이 차이).
  var HERO_ORDER = ["yunchan", "jaei", "yungeon", "taeo"];
  // 동료를 따로 고르지 않으면 짝꿍이 따라온다.
  var BUDDY = { jaei: "taeo", taeo: "jaei", yunchan: "yungeon", yungeon: "yunchan" };
  var HEROES = {
    yunchan: { name: "윤찬", age: 10, color: "#58c8ff", hp: 125, speed: 330, power: 13, scale: 1.06,
      poses: {
        idle:    { src: "art/yunchan-idle.webp",    head: [0.550, 0.250], chest: [0.500, 0.430], back: [0.200, 0.370], hand: [0.890, 0.330] },
        run:     { src: "art/yunchan-run.webp",     head: [0.640, 0.250], chest: [0.500, 0.430], back: [0.130, 0.360], hand: [0.920, 0.375] },
        attack:  { src: "art/yunchan-attack.webp?v=2",  head: [0.460, 0.250], chest: [0.450, 0.440], back: [0.290, 0.370], hand: [0.680, 0.400] },
        special: { src: "art/yunchan-special.webp", head: [0.500, 0.240], chest: [0.500, 0.460], back: [0.320, 0.370], hand: [0.890, 0.140] },
        hurt:    { src: "art/yunchan-hurt.webp",    head: [0.420, 0.230], chest: [0.480, 0.430], back: [0.220, 0.360], hand: [0.690, 0.150] }
      } },
    jaei: { name: "재이", age: 8, color: "#c79bff", hp: 120, speed: 330, power: 12, scale: 1,
      poses: {
        idle:    { src: "art/jaei-idle.webp",    head: [0.560, 0.165], chest: [0.510, 0.400], back: [0.320, 0.320], hand: [0.880, 0.280] },
        run:     { src: "art/jaei-run.webp",     head: [0.610, 0.175], chest: [0.520, 0.400], back: [0.250, 0.320], hand: [0.930, 0.330] },
        attack:  { src: "art/jaei-attack.webp",  head: [0.445, 0.165], chest: [0.360, 0.400], back: [0.200, 0.320], hand: [0.830, 0.330] },
        special: { src: "art/jaei-special.webp", head: [0.530, 0.195], chest: [0.500, 0.470], back: [0.380, 0.350], hand: [0.900, 0.100] },
        hurt:    { src: "art/jaei-hurt.webp",    head: [0.420, 0.175], chest: [0.500, 0.420], back: [0.260, 0.330], hand: [0.720, 0.120] }
      } },
    yungeon: { name: "윤건", age: 7, color: "#ffb13b", hp: 115, speed: 355, power: 11, scale: 0.96,
      poses: {
        idle:    { src: "art/yungeon-idle.webp",    head: [0.540, 0.240], chest: [0.500, 0.460], back: [0.260, 0.380], hand: [0.890, 0.360] },
        run:     { src: "art/yungeon-run.webp",     head: [0.570, 0.230], chest: [0.500, 0.460], back: [0.210, 0.380], hand: [0.910, 0.420] },
        attack:  { src: "art/yungeon-attack.webp?v=2",  head: [0.480, 0.310], chest: [0.340, 0.500], back: [0.160, 0.470], hand: [0.470, 0.460] },
        special: { src: "art/yungeon-special.webp", head: [0.500, 0.240], chest: [0.500, 0.480], back: [0.380, 0.400], hand: [0.870, 0.160] },
        hurt:    { src: "art/yungeon-hurt.webp",    head: [0.440, 0.240], chest: [0.490, 0.460], back: [0.220, 0.390], hand: [0.770, 0.200] }
      } },
    taeo: { name: "태오", age: 5, color: "#ff6b5b", hp: 110, speed: 350, power: 11, scale: 0.92,
      chants: ["안킬로해머!", "스밀로클로 발싸!", "퀀텀해로우 발싸!", "마임마임 발싸!", "래터킥 냅터킥 쓰구미~"],
      poses: {
        idle:    { src: "art/taeo-idle.webp",    head: [0.550, 0.270], chest: [0.490, 0.480], back: [0.230, 0.420], hand: [0.890, 0.380] },
        run:     { src: "art/taeo-run.webp",     head: [0.550, 0.270], chest: [0.500, 0.480], back: [0.190, 0.420], hand: [0.900, 0.450] },
        attack:  { src: "art/taeo-attack.webp",  head: [0.410, 0.270], chest: [0.320, 0.480], back: [0.150, 0.420], hand: [0.740, 0.390] },
        special: { src: "art/taeo-special.webp", head: [0.470, 0.260], chest: [0.510, 0.500], back: [0.380, 0.390], hand: [0.890, 0.200] },
        hurt:    { src: "art/taeo-hurt.webp",    head: [0.450, 0.280], chest: [0.490, 0.450], back: [0.200, 0.400], hand: [0.810, 0.210] }
      } }
  };

  // 적: 깡통(가까이 와서 박치기), 방패(앞에서 때리면 막음), 드론(떠서 비눗방울을 쏨).
  var ENEMIES = {
    tin:    { name: "깡통 로봇", src: "art/enemy-tin.webp", hp: 30, speed: 120, damage: 8, size: 150, reach: 70 },
    shield: { name: "방패 로봇", src: "art/enemy-shield.webp", hp: 46, speed: 90, damage: 10, size: 170, reach: 80, guard: true },
    drone:  { name: "뿅뿅 드론", src: "art/enemy-drone.webp", hp: 24, speed: 140, damage: 7, size: 140, reach: 420, ranged: true, fly: 120 },
    // 아기 랩터: 작고 빠르고 통통 뛰어다닌다. 맷집은 약하다.
    raptor: { name: "아기 랩터", src: "art/enemy-raptor.webp", hp: 22, speed: 185, damage: 7, size: 130, reach: 60, hop: true }
  };

  var BOSSES = {
    spider: { name: "거미 로봇", src: "art/boss-spider.webp", hp: 2000, size: 330, speed: 110, damage: 14,
      moves: ["stomp", "charge", "summon"], minion: "tin" },
    jaewing: { name: "재윙", src: "art/boss-jaewing.webp", hp: 2550, size: 300, speed: 160, damage: 13, fly: 150,
      moves: ["dive", "rain", "summon"], minion: "drone" },
    golem: { name: "번개 골렘", src: "art/boss-golem.webp", hp: 2700, size: 360, speed: 90, damage: 16,
      moves: ["stomp", "rain", "charge"], minion: "shield" },
    mecha: { name: "쓰구미 메카", src: "art/boss-mecha.webp", hp: 3300, size: 380, speed: 110, damage: 17,
      moves: ["stomp", "charge", "rain", "summon"], minion: "drone" },
    // 쿵쾅 티라노: 체력 줄마다 세 단계. 단계가 바뀌면 크게 울부짖고 기술이 늘어난다.
    // tail=꼬리 휘두르기(빨간 띠 → 위아래로 피함), meteor=화산 돌 비, erupt=발밑 용암 분수 여러 개.
    trex: { name: "쿵쾅 티라노", src: "art/boss-trex.webp", hp: 3600, size: 410, speed: 120, damage: 15,
      moves: ["stomp", "tail", "charge", "meteor"], minion: "raptor", summonLine: "아기 공룡들아 나와라!",
      phases: [
        { at: 1, moves: ["stomp", "tail", "charge", "meteor"] },
        { at: 0.6, moves: ["tail", "summon", "charge", "meteor", "stomp"], roar: "티라노가 화났다! 🔥", fast: 1.15 },
        { at: 0.3, moves: ["erupt", "charge", "tail", "meteor", "summon"], roar: "화산이 깨어났다! 🌋", fast: 1.3 }
      ],
      drops: ["cape-lava", "mask-dino", "emblem-volcano"] }
  };

  // 둥지 지키기(내 용과 함께 하는 90초 방어전). 세계 지도·별·캡슐과 따로 논다.
  // dragon: 용 단계(1~5)별 키(px)·불꽃 간격(초)·세기·번지는 반지름. 그림은 art/dragon/<영웅>-<단계>.webp(0 = 알).
  // levels: 판 단계(1~5)별 난이도. foe 적 단단함(세계 번호처럼), bite 졸개가 둥지에 주는 피해 배수, cap 졸개 수,
  //         hp·peck·tele·dash 까악의 체력·부리 피해·돌진 예고(초)·돌진 속도.
  var NEST = {
    world: { id: "nest", name: "용의 둥지", icon: "🥚", bg: "art/bg-sky.webp", tint: "#8f6bff", enemies: ["raptor", "drone", "tin"] },
    mission: { id: "nest", name: "둥지 지키기", icon: "🥚", goal: "90초 동안 알을 지켜요! 내 용이 불꽃으로 도와줘요" },
    hp: 420,
    crow: { name: "까마귀 대장 까악", src: "art/boss-crow.webp?v=1", hp: 2300, size: 300, speed: 255, damage: 12 },
    dragon: [
      { h: 100, cd: 4.6, dmg: 14, splash: 0 },
      { h: 134, cd: 4, dmg: 22, splash: 0 },
      { h: 165, cd: 3.3, dmg: 34, splash: 140 },
      { h: 222, cd: 2.6, dmg: 46, splash: 190 },
      { h: 236, cd: 1.9, dmg: 62, splash: 260 }
    ],
    levels: [
      { foe: 0, bite: 1.6, cap: 5, hp: 2300, peck: 85, tele: 1.4, dash: 640 },
      { foe: 0.8, bite: 1.8, cap: 5, hp: 2700, peck: 92, tele: 1.3, dash: 680 },
      { foe: 1.3, bite: 1.8, cap: 5, hp: 3000, peck: 95, tele: 1.25, dash: 720 },
      { foe: 2.4, bite: 2, cap: 6, hp: 3600, peck: 104, tele: 1.15, dash: 760 },
      { foe: 4.5, bite: 2.5, cap: 7, hp: 4600, peck: 116, tele: 1, dash: 800 }
    ]
  };

  // 꾸미기 조각. 캡슐은 아직 없는 것만 준다(같은 게 두 번 나오지 않는다).
  // 무기는 공격 방식이 달라진다: 방패=밀어내기, 망치=충격파, 빛검=긴 베기, 거미줄=멀리 쏘기,
  // 잠자리채=넓게 휘둘러 느리게 만들기, 불꽃 축구공=세게 차서 멀리 날리기.
  var ITEMS = [
    { id: "cape-red", slot: "cape", name: "빨강 망토", color: "#ff4d5e" },
    { id: "cape-blue", slot: "cape", name: "파랑 망토", color: "#3f8cff" },
    { id: "cape-gold", slot: "cape", name: "황금 망토", color: "#ffc93c" },
    { id: "cape-purple", slot: "cape", name: "보라 망토", color: "#9b5cff" },
    { id: "cape-rainbow", slot: "cape", name: "무지개 망토", color: "rainbow" },
    { id: "cape-star", slot: "cape", name: "별밤 망토", color: "#26306b", stars: true },
    { id: "cape-green", slot: "cape", name: "숲 망토", color: "#3fbf6b" },
    { id: "cape-pink", slot: "cape", name: "분홍 망토", color: "#ff7ec8" },
    { id: "cape-silver", slot: "cape", name: "은빛 망토", color: "#c9d3e6", stars: true },
    // drop이 있는 조각은 캡슐에서 안 나오고, 그 보스를 이길 때마다 하나씩 받는다.
    { id: "cape-lava", slot: "cape", name: "용암 망토", color: "lava", drop: "trex" },
    { id: "mask-hero", slot: "mask", name: "영웅 마스크", color: "#1d2440" },
    { id: "mask-red", slot: "mask", name: "빨강 마스크", color: "#e2344a" },
    { id: "mask-gold", slot: "mask", name: "황금 마스크", color: "#f0b429" },
    { id: "mask-cat", slot: "mask", name: "고양이 마스크", color: "#ff8fc7", ears: true },
    { id: "mask-star", slot: "mask", name: "별 고글", color: "#58d6ff", goggle: true },
    { id: "mask-bug", slot: "mask", name: "곤충 더듬이", color: "#2a2a3a", antenna: true },
    { id: "mask-green", slot: "mask", name: "초록 마스크", color: "#2fae5a" },
    { id: "mask-dino", slot: "mask", name: "공룡 볏", color: "#ff7a2f", crest: true, drop: "trex" },
    { id: "emblem-star", slot: "emblem", name: "별 마크", icon: "⭐" },
    { id: "emblem-heart", slot: "emblem", name: "하트 마크", icon: "💖" },
    { id: "emblem-bolt", slot: "emblem", name: "번개 마크", icon: "⚡" },
    { id: "emblem-spider", slot: "emblem", name: "거미 마크", icon: "🕷️" },
    { id: "emblem-crown", slot: "emblem", name: "왕관 마크", icon: "👑" },
    { id: "emblem-moon", slot: "emblem", name: "달 마크", icon: "🌙" },
    { id: "emblem-bug", slot: "emblem", name: "장수풍뎅이 마크", icon: "🪲" },
    { id: "emblem-ball", slot: "emblem", name: "축구공 마크", icon: "⚽" },
    { id: "emblem-dino", slot: "emblem", name: "공룡 마크", icon: "🦖" },
    { id: "emblem-butterfly", slot: "emblem", name: "나비 마크", icon: "🦋" },
    { id: "emblem-fire", slot: "emblem", name: "불꽃 마크", icon: "🔥" },
    { id: "emblem-rainbow", slot: "emblem", name: "무지개 마크", icon: "🌈" },
    { id: "emblem-volcano", slot: "emblem", name: "화산 마크", icon: "🌋", drop: "trex" },
    { id: "weapon-shield", slot: "weapon", name: "별 방패", icon: "🛡️", kind: "shield" },
    { id: "weapon-hammer", slot: "weapon", name: "번개 망치", icon: "🔨", kind: "hammer" },
    { id: "weapon-blade", slot: "weapon", name: "빛검", icon: "⚔️", kind: "blade" },
    { id: "weapon-web", slot: "weapon", name: "거미줄 발사기", icon: "🕸️", kind: "web" },
    { id: "weapon-net", slot: "weapon", name: "잠자리채", icon: "🦋", kind: "net" },
    { id: "weapon-ball", slot: "weapon", name: "불꽃 축구공", icon: "⚽", kind: "ball" },
    { id: "fx-fire", slot: "fx", name: "불꽃 필살기", icon: "🔥", color: "#ff7a2f" },
    { id: "fx-ice", slot: "fx", name: "얼음 필살기", icon: "❄️", color: "#7fe3ff" },
    { id: "fx-thunder", slot: "fx", name: "번개 필살기", icon: "⚡", color: "#ffe45c" },
    { id: "fx-heart", slot: "fx", name: "하트 필살기", icon: "💗", color: "#ff7ec8" },
    { id: "fx-galaxy", slot: "fx", name: "은하 필살기", icon: "🌌", color: "#b18cff" },
    { id: "fx-leaf", slot: "fx", name: "나뭇잎 필살기", icon: "🍃", color: "#5ee07a" },
    { id: "fx-sun", slot: "fx", name: "햇살 필살기", icon: "☀️", color: "#ffb347" },
    { id: "fx-candy", slot: "fx", name: "사탕 필살기", icon: "🍭", color: "#ff9be0" }
  ];

  var SLOTS = [
    { id: "cape", name: "망토", icon: "🦸" },
    { id: "mask", name: "마스크", icon: "🎭" },
    { id: "emblem", name: "가슴 마크", icon: "⭐" },
    { id: "weapon", name: "무기", icon: "🔨" },
    { id: "fx", name: "필살기", icon: "💥" }
  ];

  // 처음에는 하나씩 주고 시작한다. 빈손이면 꾸미는 재미를 모른다.
  var STARTER = {
    yunchan: { cape: "cape-blue", mask: null, emblem: "emblem-bolt", weapon: null, fx: "fx-ice" },
    jaei: { cape: "cape-purple", mask: null, emblem: "emblem-star", weapon: null, fx: "fx-heart" },
    yungeon: { cape: "cape-gold", mask: null, emblem: "emblem-crown", weapon: null, fx: "fx-thunder" },
    taeo: { cape: "cape-red", mask: null, emblem: "emblem-bolt", weapon: null, fx: "fx-fire" }
  };

  window.MV_DATA = {
    MISSION_SECONDS: MISSION_SECONDS, CAPSULE_COST: CAPSULE_COST,
    WORLDS: WORLDS, MISSIONS: MISSIONS, HEROES: HEROES, HERO_ORDER: HERO_ORDER, BUDDY: BUDDY, ENEMIES: ENEMIES, BOSSES: BOSSES, NEST: NEST,
    ITEMS: ITEMS, SLOTS: SLOTS, STARTER: STARTER
  };
})();
