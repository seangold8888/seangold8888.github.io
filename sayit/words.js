/* 말해 봐! 영단어 — 그림 카드 목록 (2026-12-06)
 *
 * 규칙
 * - word: 정답 단어. assets/study/words/<clip>.mp3 원어민 녹음이 꼭 있어야 한다(테스트가 확인).
 * - clip: 녹음 파일 이름이 단어와 다를 때만(예: 우는 얼굴 → crying).
 * - pic: 그림(이모지). 기기 글꼴로 그려지므로 유료 그림·저작권 캐릭터가 없다.
 * - ask: 그림 위 질문 종류. thing(이게 뭐예요?) / action(뭐 하고 있어요?) / feel(기분이 어때요?) / sky(날씨가 어때요?)
 * - ko: 맞힌 뒤에 보여 주는 한글 뜻(맞히기 전에는 안 보인다).
 * - accept: 같이 맞다고 볼 말(복수형·-ing형·흔히 붙여 말하는 꼴). 인식기 오타 허용은 english-reading.js 의 sameWord 가 한다.
 *
 * 단계(tier): 1 태오(5살) · 2 윤건(7살) · 3 재이(8살) · 4 윤찬(10살).
 * 시장 조사(12-06 뮤즈): 3~4세 소리 → 4~6세 글자 → 6~8세 파닉스처럼 나이별로 단계가 나뉘고,
 * 초급·중급·고급으로 단어 수를 늘린다. 그래서 아이마다 자기 단계 + 가끔 한 단계 위(도전) + 한 단계 아래(복습).
 */
(function (root) {
  "use strict";

  function card(tier, word, pic, ko, extra) {
    var c = { tier: tier, word: word, pic: pic, ko: ko, ask: "thing", accept: [] };
    if (extra) for (var k in extra) c[k] = extra[k];
    return Object.freeze(c);
  }

  var CARDS = Object.freeze([
    // 1단계 · 태오: 한 음절 위주, 집과 그림책에서 매일 보는 것
    card(1, "cat", "🐱", "고양이", { accept: ["cats", "kitty"] }),
    card(1, "dog", "🐶", "강아지", { accept: ["dogs", "puppy", "doggy"] }),
    card(1, "fish", "🐟", "물고기", { accept: ["fishes"] }),
    card(1, "duck", "🦆", "오리", { accept: ["ducks", "ducky"] }),
    card(1, "cow", "🐮", "소", { accept: ["cows"] }),
    card(1, "pig", "🐷", "돼지", { accept: ["pigs", "piggy"] }),
    card(1, "bird", "🐦", "새", { accept: ["birds"] }),
    card(1, "bear", "🐻", "곰", { accept: ["bears", "teddy"] }),
    card(1, "frog", "🐸", "개구리", { accept: ["frogs"] }),
    card(1, "lion", "🦁", "사자", { accept: ["lions"] }),
    card(1, "apple", "🍎", "사과", { accept: ["apples"] }),
    card(1, "banana", "🍌", "바나나", { accept: ["bananas"] }),
    card(1, "egg", "🥚", "달걀", { accept: ["eggs"] }),
    card(1, "cake", "🍰", "케이크", { accept: ["cakes", "cupcake"] }),
    card(1, "milk", "🥛", "우유"),
    card(1, "car", "🚗", "자동차", { accept: ["cars"] }),
    card(1, "bus", "🚌", "버스", { accept: ["buses"] }),
    card(1, "ball", "⚽", "공", { accept: ["balls", "soccer"] }),
    card(1, "sun", "☀️", "해", { accept: ["sunny", "sunshine"] }),
    card(1, "moon", "🌙", "달", { accept: ["moons"] }),
    card(1, "star", "⭐", "별", { accept: ["stars"] }),
    card(1, "hat", "👒", "모자", { accept: ["hats"] }),
    card(1, "tree", "🌳", "나무", { accept: ["trees"] }),
    card(1, "book", "📕", "책", { accept: ["books"] }),

    // 2단계 · 윤건: 두 음절, 동물·간식·탈것
    card(2, "sheep", "🐑", "양", { accept: ["lamb"] }),
    card(2, "monkey", "🐵", "원숭이", { accept: ["monkeys"] }),
    card(2, "rabbit", "🐰", "토끼", { accept: ["rabbits", "bunny"] }),
    card(2, "mouse", "🐭", "생쥐", { accept: ["mice"] }),
    card(2, "turtle", "🐢", "거북", { accept: ["turtles", "tortoise"] }),
    card(2, "shark", "🦈", "상어", { accept: ["sharks"] }),
    card(2, "spider", "🕷️", "거미", { accept: ["spiders"] }),
    card(2, "ant", "🐜", "개미", { accept: ["ants"] }),
    card(2, "dragon", "🐉", "용", { accept: ["dragons"] }),
    card(2, "carrot", "🥕", "당근", { accept: ["carrots"] }),
    card(2, "cheese", "🧀", "치즈"),
    card(2, "cookie", "🍪", "쿠키", { accept: ["cookies"] }),
    card(2, "pizza", "🍕", "피자"),
    card(2, "bread", "🍞", "빵"),
    card(2, "juice", "🧃", "주스"),
    card(2, "orange", "🍊", "오렌지", { accept: ["oranges"] }),
    card(2, "boat", "⛵", "배", { accept: ["boats", "sailboat"] }),
    card(2, "bike", "🚲", "자전거", { accept: ["bikes", "bicycle"] }),
    card(2, "kite", "🪁", "연", { accept: ["kites"] }),
    card(2, "flower", "🌸", "꽃", { accept: ["flowers"] }),
    card(2, "rainbow", "🌈", "무지개", { accept: ["rainbows"] }),
    card(2, "house", "🏠", "집", { accept: ["houses", "home"] }),
    card(2, "shoe", "👟", "신발", { accept: ["shoes", "sneaker", "sneakers"] }),
    card(2, "robot", "🤖", "로봇", { accept: ["robots"] }),
    card(2, "door", "🚪", "문", { accept: ["doors"] }),
    card(2, "bed", "🛏️", "침대", { accept: ["beds"] }),

    // 3단계 · 재이: 세 음절·합성어, 학교 물건과 모양
    card(3, "dinosaur", "🦕", "공룡", { accept: ["dinosaurs", "dino"] }),
    card(3, "butterfly", "🦋", "나비", { accept: ["butterflies"] }),
    card(3, "caterpillar", "🐛", "애벌레", { accept: ["caterpillars"] }),
    card(3, "umbrella", "☂️", "우산", { accept: ["umbrellas"] }),
    card(3, "snowman", "⛄", "눈사람", { accept: ["snowmen"] }),
    card(3, "sunflower", "🌻", "해바라기", { accept: ["sunflowers"] }),
    card(3, "backpack", "🎒", "책가방", { accept: ["backpacks", "bag"] }),
    card(3, "scissors", "✂️", "가위"),
    card(3, "pencil", "✏️", "연필", { accept: ["pencils"] }),
    card(3, "crayon", "🖍️", "크레용", { accept: ["crayons"] }),
    card(3, "pancakes", "🥞", "팬케이크", { accept: ["pancake"] }),
    card(3, "noodles", "🍜", "국수", { accept: ["noodle", "ramen"] }),
    card(3, "honey", "🍯", "꿀"),
    card(3, "tomatoes", "🍅", "토마토", { accept: ["tomato"] }),
    card(3, "shell", "🐚", "조개껍데기", { accept: ["shells", "seashell"] }),
    card(3, "leaf", "🍁", "나뭇잎", { accept: ["leaves"] }),
    card(3, "tent", "⛺", "텐트", { accept: ["tents"] }),
    card(3, "bridge", "🌉", "다리", { accept: ["bridges"] }),
    card(3, "tooth", "🦷", "이", { accept: ["teeth"] }),
    card(3, "heart", "❤️", "하트", { accept: ["hearts"] }),
    card(3, "diamond", "💎", "다이아몬드", { accept: ["diamonds"] }),
    card(3, "triangle", "🔺", "세모", { accept: ["triangles"] }),
    card(3, "circle", "⭕", "동그라미", { accept: ["circles"] }),
    card(3, "jacket", "🧥", "재킷", { accept: ["jackets", "coat"] }),
    card(3, "boots", "👢", "장화", { accept: ["boot"] }),
    card(3, "mitten", "🧤", "벙어리장갑", { accept: ["mittens", "glove", "gloves"] }),

    // 4단계 · 윤찬: 이름이 아니라 '무엇을 하는지·어떤 기분인지·날씨가 어떤지'를 말한다
    card(4, "swim", "🏊", "수영해요", { ask: "action", accept: ["swimming", "swims", "swimmer"] }),
    card(4, "run", "🏃", "달려요", { ask: "action", accept: ["running", "runs", "runner"] }),
    card(4, "sleep", "😴", "자요", { ask: "action", accept: ["sleeping", "sleeps", "sleepy", "asleep"] }),
    card(4, "paint", "🎨", "그림 그려요", { ask: "action", accept: ["painting", "paints", "draw", "drawing"] }),
    card(4, "crying", "😭", "울어요", { ask: "action", accept: ["cry", "cries", "cried"] }),
    card(4, "laugh", "😂", "웃어요", { ask: "action", accept: ["laughing", "laughs"] }),
    card(4, "climb", "🧗", "기어올라요", { ask: "action", accept: ["climbing", "climbs"] }),
    card(4, "happy", "😄", "행복해요", { ask: "feel" }),
    card(4, "sad", "😢", "슬퍼요", { ask: "feel" }),
    card(4, "mad", "😠", "화나요", { ask: "feel", accept: ["angry"] }),
    card(4, "scared", "😱", "무서워요", { ask: "feel", accept: ["afraid", "scary"] }),
    card(4, "tired", "😫", "피곤해요", { ask: "feel" }),
    card(4, "sick", "🤒", "아파요", { ask: "feel", accept: ["ill"] }),
    card(4, "cold", "🥶", "추워요", { ask: "feel", accept: ["freezing"] }),
    card(4, "hot", "🥵", "더워요", { ask: "feel" }),
    card(4, "rainy", "🌧️", "비가 와요", { ask: "sky", accept: ["rain", "raining"] }),
    card(4, "snowing", "🌨️", "눈이 와요", { ask: "sky", accept: ["snow", "snowy"] }),
    card(4, "windy", "🌬️", "바람이 불어요", { ask: "sky", accept: ["wind"] }),
    card(4, "cloudy", "☁️", "흐려요", { ask: "sky", accept: ["cloud", "clouds"] }),
    card(4, "birthday", "🎂", "생일", { accept: ["birthday cake"] }),
    card(4, "doctor", "🧑‍⚕️", "의사", { accept: ["doctors"] }),
    card(4, "teacher", "🧑‍🏫", "선생님", { accept: ["teachers"] }),
    card(4, "grasshopper", "🦗", "메뚜기", { accept: ["grasshoppers", "cricket"] }),
    card(4, "camping", "🏕️", "캠핑", { accept: ["camp", "campsite"] })
  ]);

  // 아이별 기본 단계. 순서 = 허브 아이 순서(윤찬·재이·윤건·태오).
  var KIDS = Object.freeze([
    Object.freeze({ id: "yunchan", name: "윤찬", age: 10, tier: 4 }),
    Object.freeze({ id: "jaei", name: "재이", age: 8, tier: 3 }),
    Object.freeze({ id: "yungeon", name: "윤건", age: 7, tier: 2 }),
    Object.freeze({ id: "taeo", name: "태오", age: 5, tier: 1 })
  ]);

  var ASK = Object.freeze({
    thing: "영어로 뭐라고 할까요?",
    action: "뭐 하고 있어요? 영어로!",
    feel: "기분이 어때요? 영어로!",
    sky: "날씨가 어때요? 영어로!"
  });

  var api = { cards: CARDS, kids: KIDS, ask: ASK };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.SayItWords = api;
})(typeof window !== "undefined" ? window : globalThis);
