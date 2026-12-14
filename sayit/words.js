/* 말해 봐! 영단어 — 그림 카드 목록 (2026-12-06)
 *
 * 규칙
 * - word: 정답 단어. assets/study/words/<clip>.mp3 원어민 녹음이 꼭 있어야 한다(테스트가 확인).
 * - clip: 녹음 파일 이름이 단어와 다를 때만(예: 우는 얼굴 → crying).
 * - pic: 사진이 없을 때·끝 화면 작은 그림에 쓰는 이모지(기기 글꼴, 무료).
 * - ask: 그림 위 질문 종류. thing / action / feel / sky / color / shape / body (아래 ASK)
 * - ko: 맞힌 뒤에 보여 주는 한글 뜻(맞히기 전에는 안 보인다).
 * - rev: 사진을 다시 만든 카드만 올리는 번호(sw.js 목록의 ?v= 와 같이). 없으면 game.js ART_REV.
 * - near: 그림 속 사물 이름(fly 그림의 "bird" 등). 말하면 틀림으로 세지 않고 한 번 첫 글자로 이끈다.
 * - accept: 같이 맞다고 볼 말(복수형·-ing형·흔히 붙여 말하는 꼴). 인식기 오타 허용은 english-reading.js 의 sameWord 가 한다.
 *
 * - src: 미국 교과과정 근거(어느 학년·어느 단원). photo: 사진 그림을 만들 때 쓴 장면 설명. img: 사진 그림(art/<word>.webp) 사용 여부(기본 true, 사진이 안 뜨면 이모지 pic으로 대신 보인다).
 *
 * 단계(tier)와 기준 학년(12-06 대표님 "미국 어린이 교과과정에 맞춰서"):
 *   1 태오(5살)=Pre-K · 2 윤건(7살)=Kindergarten · 3 재이(8살, 초1)=1st grade · 4 윤찬(10살)=2nd~3rd grade.
 * 근거: Dolch 그림 명사 95개, Head Start ELOF 유아 주제 단원, Common Core ELA 어휘 기준
 *   (L.K.5a/L.1.5a 사물 분류, L.K.5c/L.1.5c/L.2.5a 생활 속 단어, L.1.5d 동작 동사, L.2.5b 감정 형용사),
 *   NGSS 단원(K-ESS2-1 날씨, K-LS1·1-LS1 동식물, 1-LS3 생명 주기, K-PS2 밀고 당기기), 수학 K.G.2·1.G.1 도형, SEL 감정 어휘.
 * 사진으로 보여 줄 수 있는 말만 골랐고(명사 중심 + 4단계 동작·기분), 원어민 녹음이 이미 있는 단어만 쓴다(새 녹음 없이).
 * 단계마다 50개. 시장 조사(12-06 뮤즈): 나이별로 단계가 나뉘고 초급·중급·고급으로 단어 수를 늘린다 →
 * 아이마다 자기 단계 + 가끔 한 단계 위(도전) + 한 단계 아래(복습).
 */
(function (root) {
  "use strict";

  function card(tier, word, pic, ko, extra) {
    // 12-06: 200장 모두 사진(art/<word>.webp, 뮤즈 생성)이 있어서 기본값이 사진. 사진을 빼려면 카드에 img:false.
    var c = { tier: tier, word: word, pic: pic, ko: ko, ask: "thing", accept: [], img: true };
    if (extra) for (var k in extra) c[k] = extra[k];
    return Object.freeze(c);
  }

  var CARDS = Object.freeze([
    // 1단계 · 태오(5살) = Pre-K: 동물·음식·탈것·색깔·모양·몸 — 매일 보는 것
    card(1, "cat", "🐱", "고양이", {"accept": ["cats", "kitty"], "src": "PreK animals·Dolch(kitty)", "photo": "a fluffy orange tabby cat sitting"}),
    card(1, "dog", "🐶", "강아지", {"accept": ["dogs", "puppy", "doggy"], "src": "PreK animals·Dolch", "photo": "a friendly golden retriever dog sitting"}),
    card(1, "fish", "🐟", "물고기", {"accept": ["fishes"], "src": "PreK animals·Dolch", "photo": "a bright orange goldfish swimming"}),
    card(1, "duck", "🦆", "오리", {"accept": ["ducks", "ducky"], "src": "PreK farm·Dolch", "photo": "a white duck standing"}),
    card(1, "cow", "🐮", "소", {"accept": ["cows"], "src": "PreK farm·Dolch", "photo": "a black and white dairy cow standing in profile"}),
    card(1, "pig", "🐷", "돼지", {"accept": ["pigs", "piggy"], "src": "PreK farm·Dolch", "photo": "a pink piglet standing"}),
    card(1, "bird", "🐦", "새", {"accept": ["birds"], "src": "PreK animals·Dolch", "photo": "a small blue bird perched on a twig"}),
    card(1, "bear", "🐻", "곰", {"accept": ["bears"], "src": "PreK animals·Dolch", "photo": "a brown bear standing on all fours"}),
    card(1, "frog", "🐸", "개구리", {"accept": ["frogs"], "src": "PreK pond animals", "photo": "a green frog sitting"}),
    card(1, "lion", "🦁", "사자", {"accept": ["lions"], "src": "PreK zoo animals", "photo": "a male lion with a big mane lying down"}),
    card(1, "sheep", "🐑", "양", {"accept": ["lamb"], "src": "PreK farm·Dolch", "photo": "a fluffy white sheep standing in profile"}),
    card(1, "monkey", "🐵", "원숭이", {"accept": ["monkeys"], "src": "PreK zoo animals", "photo": "a cute monkey sitting"}),
    card(1, "rabbit", "🐰", "토끼", {"accept": ["rabbits", "bunny"], "src": "PreK animals·Dolch", "photo": "a white rabbit sitting"}),
    card(1, "apple", "🍎", "사과", {"accept": ["apples"], "src": "PreK food·Dolch", "photo": "one shiny red apple"}),
    card(1, "banana", "🍌", "바나나", {"accept": ["bananas"], "src": "PreK food", "photo": "one yellow banana"}),
    card(1, "egg", "🥚", "달걀", {"accept": ["eggs"], "src": "PreK food·Dolch", "photo": "one white egg"}),
    card(1, "cake", "🍰", "케이크", {"accept": ["cakes"], "src": "PreK food·Dolch", "photo": "a round strawberry cake with white cream"}),
    card(1, "milk", "🥛", "우유", {"src": "PreK food·Dolch", "photo": "a glass of milk"}),
    card(1, "cookie", "🍪", "쿠키", {"accept": ["cookies"], "src": "PreK food", "photo": "one round chocolate chip cookie"}),
    card(1, "juice", "🧃", "주스", {"src": "PreK food", "photo": "a glass of orange juice with a straw and an orange slice", "rev": 2}),
    card(1, "bread", "🍞", "빵", {"src": "PreK food·Dolch", "photo": "a loaf of bread"}),
    card(1, "car", "🚗", "자동차", {"accept": ["cars"], "src": "PreK transportation·Dolch", "photo": "a small red toy car"}),
    card(1, "bus", "🚌", "버스", {"accept": ["buses"], "src": "PreK transportation", "photo": "a yellow school bus seen from the side"}),
    card(1, "boat", "⛵", "배", {"accept": ["boats", "sailboat"], "src": "PreK transportation·Dolch", "photo": "a small sailboat"}),
    card(1, "ball", "⚽", "공", {"accept": ["balls", "soccer"], "src": "PreK toys·Dolch", "photo": "a red rubber ball"}),
    card(1, "sun", "☀️", "해", {"accept": ["sunshine"], "src": "PreK sky·Dolch", "photo": "a bright yellow sun in a blue sky"}),
    card(1, "moon", "🌙", "달", {"accept": ["moons"], "src": "PreK sky", "photo": "a bright crescent moon in a dark night sky"}),
    card(1, "star", "⭐", "별", {"accept": ["stars"], "src": "PreK sky", "photo": "a yellow star shaped cookie"}),
    card(1, "tree", "🌳", "나무", {"accept": ["trees"], "src": "PreK nature·Dolch", "photo": "a green leafy tree"}),
    card(1, "flower", "🌸", "꽃", {"accept": ["flowers"], "src": "PreK nature·Dolch", "photo": "a pink flower with green stem"}),
    card(1, "hat", "👒", "모자", {"accept": ["hats", "cap"], "src": "PreK clothes", "photo": "a straw sun hat"}),
    card(1, "shoe", "👟", "신발", {"accept": ["shoes", "sneaker", "sneakers"], "src": "PreK clothes·Dolch", "photo": "one child's sneaker"}),
    card(1, "book", "📕", "책", {"accept": ["books"], "src": "PreK school", "photo": "a closed red picture book"}),
    card(1, "cup", "☕", "컵", {"accept": ["cups", "mug"], "src": "PreK home", "photo": "a plain white cup"}),
    card(1, "bed", "🛏️", "침대", {"accept": ["beds"], "src": "PreK home·Dolch", "photo": "a child's bed with a blue blanket"}),
    card(1, "door", "🚪", "문", {"accept": ["doors"], "src": "PreK home·Dolch", "photo": "a wooden front door"}),
    card(1, "house", "🏠", "집", {"accept": ["houses", "home"], "src": "PreK home·Dolch", "photo": "a small house with a red roof"}),
    card(1, "red", "🟥", "빨간색", {"ask": "color", "src": "PreK colors (CCSS L.K.5a)", "photo": "a splash of bright red paint"}),
    card(1, "blue", "🟦", "파란색", {"rev": 2, "ask": "color", "src": "PreK colors", "photo": "a big splash of bright blue paint"}),
    card(1, "green", "🟩", "초록색", {"ask": "color", "src": "PreK colors", "photo": "a splash of bright green paint"}),
    card(1, "yellow", "🟨", "노란색", {"ask": "color", "src": "PreK colors", "photo": "a splash of bright yellow paint"}),
    card(1, "pink", "🌷", "분홍색", {"ask": "color", "src": "PreK colors", "photo": "a splash of bright pink paint"}),
    card(1, "purple", "🟪", "보라색", {"ask": "color", "src": "PreK colors", "photo": "a splash of bright purple paint"}),
    card(1, "circle", "⭕", "동그라미", {"ask": "shape", "accept": ["circles", "round"], "src": "PreK shapes (CCSS K.G.2)", "photo": "a flat red circle shape cut from paper"}),
    card(1, "square", "🟧", "네모", {"ask": "shape", "accept": ["squares"], "src": "PreK shapes (CCSS K.G.2)", "photo": "a flat blue square shape cut from paper"}),
    card(1, "triangle", "🔺", "세모", {"ask": "shape", "accept": ["triangles"], "src": "PreK shapes (CCSS K.G.2)", "photo": "a flat green triangle shape cut from paper"}),
    card(1, "heart", "❤️", "하트", {"ask": "shape", "accept": ["hearts"], "src": "PreK shapes", "photo": "a red heart shape cut from paper"}),
    card(1, "hands", "🙌", "손", {"ask": "body", "accept": ["hand"], "src": "PreK body·Dolch(hand)", "photo": "a child's two open hands, palms facing the camera"}),
    card(1, "feet", "🦶", "발", {"ask": "body", "accept": ["foot", "toes"], "src": "PreK body·Dolch", "photo": "a child's two bare feet"}),
    card(1, "mouth", "👄", "입", {"ask": "body", "accept": ["mouths"], "src": "PreK body", "photo": "illustration of a smiling closed mouth with pink lips", "near": ["lips", "lip"], "rev": 2}),

    // 2단계 · 윤건(7살) = Kindergarten: 동물·음식·옷·날씨·학교 물건·장난감·동네 사람
    card(2, "mouse", "🐭", "생쥐", {"accept": ["mice"], "src": "K animals (CCSS L.K.5a)", "photo": "a small grey mouse"}),
    card(2, "turtle", "🐢", "거북", {"accept": ["turtles"], "src": "K animals", "photo": "a green sea turtle swimming"}),
    card(2, "shark", "🦈", "상어", {"accept": ["sharks"], "src": "K ocean animals", "photo": "a shark swimming"}),
    card(2, "spider", "🕷️", "거미", {"accept": ["spiders"], "src": "K bugs", "photo": "a spider on its web"}),
    card(2, "ant", "🐜", "개미", {"accept": ["ants"], "src": "K bugs", "photo": "close-up of one ant"}),
    card(2, "butterfly", "🦋", "나비", {"accept": ["butterflies"], "src": "K bugs·NGSS K-LS1", "photo": "a colorful butterfly with open wings"}),
    card(2, "wolf", "🐺", "늑대", {"accept": ["wolves"], "src": "K animals (fairy tales)", "photo": "a grey wolf sitting and howling", "rev": 2}),
    card(2, "lamb", "🐑", "어린 양", {"accept": ["lambs", "sheep"], "src": "K farm", "photo": "a baby lamb"}),
    card(2, "puppy", "🐶", "강아지", {"accept": ["puppies", "dog", "dogs"], "src": "K animals", "photo": "a small fluffy puppy"}),
    card(2, "dinosaur", "🦕", "공룡", {"rev": 2, "accept": ["dinosaurs", "dino"], "src": "K favorite topic", "photo": "a realistic green long-necked dinosaur model"}),
    card(2, "carrot", "🥕", "당근", {"accept": ["carrots"], "src": "K food·NGSS K-LS1 plants", "photo": "one orange carrot with green leaves"}),
    card(2, "cheese", "🧀", "치즈", {"src": "K food", "photo": "a wedge of yellow cheese"}),
    card(2, "pizza", "🍕", "피자", {"src": "K food", "photo": "a slice of pizza"}),
    card(2, "rice", "🍚", "밥", {"src": "K food", "photo": "a bowl of white rice"}),
    card(2, "orange", "🍊", "오렌지", {"accept": ["oranges"], "src": "K food", "photo": "one orange fruit"}),
    card(2, "noodles", "🍜", "국수", {"accept": ["noodle", "ramen"], "src": "K food", "photo": "a bowl of noodles"}),
    card(2, "honey", "🍯", "꿀", {"src": "K food", "photo": "a honey dipper dripping honey into a jar", "near": ["jar"], "rev": 2}),
    card(2, "beans", "🫘", "콩", {"accept": ["bean"], "src": "K food·NGSS plants", "photo": "a pile of green bean pods", "near": ["green"], "rev": 2}),
    card(2, "coat", "🧥", "외투", {"accept": ["coats", "jacket"], "src": "K clothes·Dolch", "photo": "a warm winter coat"}),
    card(2, "boots", "👢", "장화", {"accept": ["boot"], "src": "K clothes (weather)", "photo": "a pair of yellow rain boots"}),
    card(2, "jacket", "🧥", "재킷", {"accept": ["jackets", "coat"], "src": "K clothes", "photo": "a child's denim jacket"}),
    card(2, "mitten", "🧤", "벙어리장갑", {"accept": ["mittens", "glove", "gloves"], "src": "K clothes (winter)", "photo": "a pair of red knitted mittens"}),
    card(2, "rain", "🌧️", "비", {"accept": ["raining", "rainy"], "src": "K weather·NGSS K-ESS2-1·Dolch", "photo": "heavy rain splashing into puddles", "near": ["water", "cloud"], "rev": 2}),
    card(2, "snow", "❄️", "눈", {"accept": ["snowing", "snowy"], "src": "K weather·NGSS K-ESS2-1·Dolch", "photo": "snowflakes falling on snowy ground"}),
    card(2, "rainbow", "🌈", "무지개", {"accept": ["rainbows"], "src": "K weather", "photo": "a rainbow in a blue sky"}),
    card(2, "snowman", "⛄", "눈사람", {"accept": ["snowmen"], "src": "K winter", "photo": "a snowman with a carrot nose"}),
    card(2, "umbrella", "☂️", "우산", {"accept": ["umbrellas"], "src": "K weather", "photo": "an open red umbrella"}),
    card(2, "leaf", "🍁", "나뭇잎", {"accept": ["leaves"], "src": "K seasons·NGSS K-LS1", "photo": "one red maple leaf"}),
    card(2, "grass", "🌱", "풀", {"src": "K nature·Dolch", "photo": "a patch of green grass"}),
    card(2, "sand", "🏖️", "모래", {"src": "K nature (earth materials)", "photo": "a pile of sand with a toy shovel"}),
    card(2, "shell", "🐚", "조개껍데기", {"accept": ["shells", "seashell"], "src": "K ocean", "photo": "one seashell"}),
    card(2, "sky", "🌤️", "하늘", {"src": "K sky·NGSS K-ESS2", "photo": "a clear blue sky above treetops", "near": ["cloud", "clouds", "blue"], "rev": 2}),
    card(2, "pencil", "✏️", "연필", {"accept": ["pencils"], "src": "K school", "photo": "one yellow pencil"}),
    card(2, "crayon", "🖍️", "크레용", {"accept": ["crayons"], "src": "K school", "photo": "a few colorful crayons"}),
    card(2, "scissors", "✂️", "가위", {"src": "K school", "photo": "a pair of child safety scissors"}),
    card(2, "paper", "📄", "종이", {"accept": ["papers"], "src": "K school·Dolch", "photo": "a sheet of white paper"}),
    card(2, "glue", "🧴", "풀(접착제)", {"src": "K school", "photo": "a glue stick"}),
    card(2, "backpack", "🎒", "책가방", {"accept": ["backpacks", "bag"], "src": "K school", "photo": "a child's school backpack"}),
    card(2, "box", "📦", "상자", {"accept": ["boxes"], "src": "K home·Dolch", "photo": "a cardboard box"}),
    card(2, "table", "🪑", "탁자", {"rev": 2, "accept": ["tables"], "src": "K home·Dolch", "photo": "a small wooden kitchen table with all four legs clearly visible"}),
    card(2, "pillow", "🛏️", "베개", {"accept": ["pillows"], "src": "K home", "photo": "a white pillow"}),
    card(2, "soap", "🧼", "비누", {"src": "K health (CCSS L.K.5c)", "photo": "a bar of soap with bubbles"}),
    card(2, "kite", "🪁", "연", {"accept": ["kites"], "src": "K toys", "photo": "a colorful kite flying in the sky"}),
    card(2, "robot", "🤖", "로봇", {"accept": ["robots"], "src": "K toys", "photo": "a toy robot"}),
    card(2, "teddy", "🧸", "곰 인형", {"accept": ["teddy bear"], "src": "K toys", "photo": "a teddy bear"}),
    card(2, "blocks", "🧱", "블록", {"accept": ["block"], "src": "K toys", "photo": "colorful wooden toy blocks"}),
    card(2, "bike", "🚲", "자전거", {"accept": ["bikes", "bicycle"], "src": "K transportation", "photo": "a child's bicycle"}),
    card(2, "doctor", "🧑‍⚕️", "의사", {"accept": ["doctors"], "src": "K community helpers", "photo": "a smiling doctor with a stethoscope"}),
    card(2, "teacher", "🧑‍🏫", "선생님", {"accept": ["teachers"], "src": "K community helpers", "photo": "a smiling teacher in front of a chalkboard"}),
    card(2, "teeth", "🦷", "이", {"ask": "body", "accept": ["tooth"], "src": "K body (health)", "photo": "close-up of a child's white teeth in a big smile", "near": ["mouth", "smile"], "rev": 2}),

    // 3단계 · 재이(8살, 초1) = 1st grade: 생명 주기·식물·장소·집·놀이터·날씨 형용사
    card(3, "caterpillar", "🐛", "애벌레", {"accept": ["caterpillars"], "src": "G1 life cycle·NGSS 1-LS3", "photo": "a green caterpillar on a leaf"}),
    card(3, "cocoon", "🫘", "고치", {"accept": ["cocoons", "chrysalis"], "src": "G1 life cycle·NGSS 1-LS3", "photo": "a butterfly cocoon hanging from a twig"}),
    card(3, "grasshopper", "🦗", "메뚜기", {"accept": ["grasshoppers", "cricket"], "src": "G1 bugs", "photo": "a green grasshopper"}),
    card(3, "tortoise", "🐢", "육지 거북", {"accept": ["tortoises", "turtle", "turtles"], "src": "G1 animals (fables)", "photo": "a tortoise walking"}),
    card(3, "bees", "🐝", "벌", {"rev": 2, "accept": ["bee"], "src": "G1 bugs·NGSS 1-LS1", "photo": "three honey bees flying around one yellow flower"}),
    card(3, "sunflower", "🌻", "해바라기", {"accept": ["sunflowers"], "src": "G1 plants·NGSS 1-LS1", "photo": "a tall sunflower"}),
    card(3, "sprout", "🌱", "새싹", {"accept": ["sprouts"], "src": "G1 plants·NGSS 1-LS1", "photo": "a tiny green sprout in soil"}),
    card(3, "seed", "🌰", "씨앗", {"accept": ["seeds"], "src": "G1 plants·Dolch", "photo": "a pile of sunflower seeds", "rev": 2}),
    card(3, "plant", "🪴", "화분 식물", {"accept": ["plants"], "src": "G1 plants·NGSS 1-LS1", "photo": "a small potted plant"}),
    card(3, "garden", "🏡", "정원", {"accept": ["gardens"], "src": "G1 plants·Dolch", "photo": "a vegetable garden"}),
    card(3, "pond", "🦆", "연못", {"accept": ["ponds"], "src": "G1 habitats", "photo": "a small pond with lily pads"}),
    card(3, "stream", "🏞️", "시냇물", {"accept": ["creek", "river"], "src": "G1 habitats", "photo": "a small stream flowing over rocks"}),
    card(3, "hill", "⛰️", "언덕", {"accept": ["hills"], "src": "G1 land·Dolch", "photo": "a green grassy hill"}),
    card(3, "beach", "🏖️", "해변", {"accept": ["beaches", "sea", "ocean"], "src": "G1 places", "photo": "a sandy beach with blue sea"}),
    card(3, "sandcastle", "🏰", "모래성", {"accept": ["sand castle"], "src": "G1 summer", "photo": "a sandcastle on the beach"}),
    card(3, "bridge", "🌉", "다리", {"accept": ["bridges"], "src": "G1 community", "photo": "a small wooden bridge over a stream"}),
    card(3, "tower", "🗼", "탑", {"accept": ["towers"], "src": "G1 community", "photo": "a tall stone tower"}),
    card(3, "tent", "⛺", "텐트", {"accept": ["tents"], "src": "G1 camping", "photo": "a camping tent"}),
    card(3, "library", "📚", "도서관", {"accept": ["libraries"], "src": "G1 community places", "photo": "a children's library with bookshelves", "near": ["book", "books", "bookshelf"]}),
    card(3, "kitchen", "🍳", "부엌", {"accept": ["kitchens"], "src": "G1 home", "photo": "a bright home kitchen"}),
    card(3, "bathroom", "🛁", "화장실", {"accept": ["bathrooms"], "src": "G1 home", "photo": "a clean bathroom with a sink", "near": ["sink", "toilet"]}),
    card(3, "nurse", "🧑‍⚕️", "간호사", {"accept": ["nurses"], "src": "G1 community helpers", "photo": "a smiling nurse in scrubs", "near": ["doctor"]}),
    card(3, "crackers", "🍘", "크래커", {"accept": ["cracker"], "src": "G1 food", "photo": "a few square crackers"}),
    card(3, "pancakes", "🥞", "팬케이크", {"accept": ["pancake"], "src": "G1 food", "photo": "a stack of pancakes with syrup"}),
    card(3, "tomatoes", "🍅", "토마토", {"accept": ["tomato"], "src": "G1 food·NGSS plants", "photo": "three red tomatoes"}),
    card(3, "flour", "🌾", "밀가루", {"src": "G1 cooking", "photo": "a tipped paper bag of flour with wheat stalks", "rev": 2}),
    card(3, "tissue", "🧻", "휴지", {"accept": ["tissues"], "src": "G1 health", "photo": "a box of tissues"}),
    card(3, "blankets", "🛌", "담요", {"accept": ["blanket"], "src": "G1 home", "photo": "a folded fluffy blanket"}),
    card(3, "dishes", "🍽️", "접시", {"accept": ["dish", "plates", "plate", "bowls"], "src": "G1 home chores", "photo": "a stack of clean dishes"}),
    card(3, "shelf", "📚", "선반", {"accept": ["shelves", "bookshelf"], "src": "G1 home", "photo": "a wooden shelf"}),
    card(3, "glass", "🥛", "유리컵", {"accept": ["glasses"], "src": "G1 home", "photo": "an empty drinking glass", "near": ["cup", "water"]}),
    card(3, "wall", "🧱", "벽", {"accept": ["walls"], "src": "G1 home", "photo": "a red brick wall"}),
    card(3, "net", "🥅", "그물", {"accept": ["nets"], "src": "G1 sports", "photo": "a butterfly net"}),
    card(3, "swing", "🛝", "그네", {"accept": ["swings"], "src": "G1 playground", "photo": "a playground swing"}),
    card(3, "slide", "🛝", "미끄럼틀", {"accept": ["slides"], "src": "G1 playground", "photo": "a playground slide"}),
    card(3, "birthday", "🎂", "생일", {"accept": ["birthday cake"], "src": "G1 celebrations·Dolch", "photo": "a birthday cake with candles", "near": ["cake", "candles", "candle"]}),
    card(3, "picnic", "🧺", "소풍", {"accept": ["picnics"], "src": "G1 seasons", "photo": "a picnic blanket with a basket on grass", "near": ["basket"]}),
    card(3, "diamond", "💎", "다이아몬드", {"ask": "shape", "accept": ["diamonds"], "src": "G1 shapes (CCSS 1.G.1)", "photo": "a sparkling diamond gem"}),
    card(3, "knee", "🦵", "무릎", {"ask": "body", "accept": ["knees"], "src": "G1 body", "photo": "a child's knee with a bandage"}),
    card(3, "tummy", "🤰", "배", {"ask": "body", "accept": ["belly", "stomach"], "src": "G1 body", "photo": "a child patting their tummy"}),
    card(3, "tie", "👔", "넥타이", {"accept": ["ties", "necktie"], "src": "G1 clothes", "photo": "a striped necktie"}),
    card(3, "hood", "🧥", "모자(후드)", {"accept": ["hoodie"], "src": "G1 clothes", "photo": "a child wearing a raincoat hood"}),
    card(3, "sunny", "🌞", "맑아요", {"ask": "sky", "accept": ["sun", "sunshine"], "src": "G1 weather·NGSS K-ESS2-1", "photo": "a sunny day with bright sun"}),
    card(3, "windy", "🌬️", "바람이 불어요", {"ask": "sky", "accept": ["wind"], "src": "G1 weather·NGSS K-ESS2-1", "photo": "trees bending in the wind"}),
    card(3, "cloudy", "☁️", "흐려요", {"ask": "sky", "accept": ["cloud", "clouds"], "src": "G1 weather·NGSS K-ESS2-1", "photo": "a grey cloudy sky"}),
    card(3, "rainy", "☔", "비가 와요", {"ask": "sky", "accept": ["raining", "rain"], "src": "G1 weather·NGSS K-ESS2-1", "photo": "a rainy street with puddles"}),
    card(3, "snowing", "🌨️", "눈이 와요", {"ask": "sky", "accept": ["snowy", "snow"], "src": "G1 weather·NGSS K-ESS2-1", "photo": "big snowflakes falling over a snowy field", "rev": 2}),
    card(3, "bath", "🛁", "목욕", {"accept": ["bathtub", "bubble bath"], "src": "G1 health", "photo": "a bathtub with bubbles"}),
    card(3, "park", "🏞️", "공원", {"accept": ["parks"], "src": "G1 community places", "photo": "a green park with trees and a path"}),
    card(3, "fort", "🏰", "요새(놀이 집)", {"accept": ["forts"], "src": "G1 play", "photo": "a blanket fort made by kids", "near": ["tent", "blanket"]}),

    // 4단계 · 윤찬(10살) = 2nd~3rd grade: 동작(동사)·감정·생활 — 이름이 아니라 "무엇을 하는지·어떤 기분인지"
    card(4, "swim", "🏊", "수영해요", {"ask": "action", "accept": ["swimming", "swims", "swimmer"], "src": "G2 verbs (CCSS L.1.5d·L.2.5a)", "photo": "a child swimming in a pool"}),
    card(4, "run", "🏃", "달려요", {"ask": "action", "accept": ["running", "runs", "runner"], "src": "G2 verbs (CCSS L.1.5d)", "photo": "a child running in a park"}),
    card(4, "jump", "🤸", "뛰어요", {"ask": "action", "accept": ["jumping", "jumps"], "src": "G2 verbs (CCSS L.1.5d)", "photo": "a child jumping in the air"}),
    card(4, "climb", "🧗", "기어올라요", {"ask": "action", "accept": ["climbing", "climbs"], "src": "G2 verbs", "photo": "a child climbing a climbing wall"}),
    card(4, "sleep", "😴", "자요", {"ask": "action", "accept": ["sleeping", "sleeps", "asleep"], "src": "G2 verbs", "photo": "a child sleeping in bed"}),
    card(4, "eat", "🍽️", "먹어요", {"ask": "action", "accept": ["eating", "eats"], "src": "G2 verbs", "photo": "a child eating a sandwich", "near": ["sandwich"]}),
    card(4, "drink", "🥤", "마셔요", {"ask": "action", "accept": ["drinking", "drinks"], "src": "G2 verbs", "photo": "a child drinking water from a glass", "near": ["water", "milk"]}),
    card(4, "read", "📖", "읽어요", {"ask": "action", "accept": ["reading", "reads"], "src": "G2 verbs", "photo": "a child reading a book"}),
    card(4, "draw", "✏️", "그려요", {"ask": "action", "accept": ["drawing", "draws"], "src": "G2 verbs", "photo": "a child drawing with a pencil"}),
    card(4, "paint", "🎨", "색칠해요", {"ask": "action", "accept": ["painting", "paints"], "src": "G2 verbs", "photo": "a child painting with a brush"}),
    card(4, "sing", "🎤", "노래해요", {"ask": "action", "accept": ["singing", "sings"], "src": "G2 verbs", "photo": "a child singing into a toy microphone"}),
    card(4, "clap", "👏", "손뼉 쳐요", {"ask": "action", "accept": ["clapping", "claps"], "src": "G2 verbs", "photo": "a child clapping hands"}),
    card(4, "hop", "🐇", "깡충 뛰어요", {"ask": "action", "accept": ["hopping", "hops"], "src": "G2 verbs (CCSS L.1.5d)", "photo": "a child hopping on one leg on hopscotch", "near": ["jump", "jumping"], "rev": 2}),
    card(4, "crying", "😭", "울어요", {"ask": "action", "accept": ["cry", "cries", "cried"], "src": "G2 verbs", "photo": "a child crying"}),
    card(4, "laugh", "😂", "웃어요", {"ask": "action", "accept": ["laughing", "laughs"], "src": "G2 verbs", "photo": "a child laughing out loud"}),
    card(4, "wash", "🧼", "씻어요", {"ask": "action", "accept": ["washing", "washes"], "src": "G2 verbs (health)", "photo": "a child washing hands at a sink"}),
    card(4, "brush", "🪥", "닦아요(양치)", {"ask": "action", "accept": ["brushing", "brushes"], "src": "G2 verbs (health)", "photo": "a child brushing teeth"}),
    card(4, "cooking", "🍳", "요리해요", {"ask": "action", "accept": ["cook", "cooks"], "src": "G2 verbs", "photo": "a child cooking with a pan"}),
    card(4, "ride", "🚲", "타요", {"ask": "action", "accept": ["riding", "rides"], "src": "G2 verbs", "photo": "a child riding a bicycle"}),
    card(4, "walk", "🚶", "걸어요", {"ask": "action", "accept": ["walking", "walks"], "src": "G2 verbs (CCSS L.1.5d)", "photo": "a child walking on a path"}),
    card(4, "sit", "🪑", "앉아요", {"ask": "action", "accept": ["sitting", "sits"], "src": "G2 verbs", "photo": "a child sitting on a chair", "near": ["chair"]}),
    card(4, "throw", "🤾", "던져요", {"ask": "action", "accept": ["throwing", "throws"], "src": "G2 verbs", "photo": "a child throwing a ball"}),
    card(4, "catch", "🧤", "잡아요", {"ask": "action", "accept": ["catching", "catches"], "src": "G2 verbs", "photo": "a child catching a red ball with both hands", "near": ["ball"], "rev": 2}),
    card(4, "push", "🛒", "밀어요", {"ask": "action", "accept": ["pushing", "pushes"], "src": "G2 verbs·NGSS K-PS2 push/pull", "photo": "a child pushing a toy cart"}),
    card(4, "carry", "📦", "들고 가요", {"ask": "action", "accept": ["carrying", "carries"], "src": "G2 verbs", "photo": "a child carrying a box", "near": ["box"]}),
    card(4, "build", "🧱", "만들어요(쌓아요)", {"ask": "action", "accept": ["building", "builds"], "src": "G2 verbs", "photo": "a child building a tower of blocks", "near": ["blocks", "block"]}),
    card(4, "feed", "🐔", "먹이를 줘요", {"ask": "action", "accept": ["feeding", "feeds"], "src": "G2 verbs", "photo": "a child feeding chickens", "near": ["chicken", "chickens"]}),
    card(4, "hug", "🤗", "안아요", {"rev": 2, "ask": "action", "accept": ["hugging", "hugs"], "near": ["mom", "mommy", "mother", "love"], "src": "G2 verbs (SEL)", "photo": "a mother and a young child hugging"}),
    card(4, "cut", "✂️", "잘라요", {"ask": "action", "accept": ["cutting", "cuts"], "src": "G2 verbs", "photo": "a child cutting paper with scissors", "near": ["scissors"]}),
    card(4, "fly", "🕊️", "날아요", {"rev": 2, "ask": "action", "accept": ["flying", "flies"], "near": ["bird", "birds", "seagull"], "src": "G2 verbs", "photo": "a seagull flying with wings spread"}),
    card(4, "smell", "🌷", "냄새 맡아요", {"ask": "action", "accept": ["smelling", "smells"], "src": "G2 five senses (K/G1)", "photo": "a child smelling a flower", "near": ["flower"]}),
    card(4, "happy", "😄", "행복해요", {"ask": "feel", "accept": ["glad"], "src": "G2 feelings (SEL·CCSS L.2.5b)", "photo": "a happy smiling child"}),
    card(4, "sad", "😢", "슬퍼요", {"ask": "feel", "src": "G2 feelings (SEL)", "photo": "a sad child with a frown"}),
    card(4, "mad", "😠", "화나요", {"ask": "feel", "accept": ["angry"], "src": "G2 feelings (SEL)", "photo": "an angry child with crossed arms"}),
    card(4, "scared", "😱", "무서워요", {"ask": "feel", "accept": ["afraid", "scary"], "src": "G2 feelings (SEL)", "photo": "a scared child covering their mouth"}),
    card(4, "tired", "😫", "피곤해요", {"ask": "feel", "accept": ["sleepy"], "src": "G2 feelings (SEL)", "photo": "a tired yawning child"}),
    card(4, "sick", "🤒", "아파요", {"ask": "feel", "accept": ["ill"], "src": "G2 feelings (health)", "photo": "a sick child in bed with a thermometer"}),
    card(4, "hungry", "🤤", "배고파요", {"ask": "feel", "src": "G2 feelings", "photo": "a hungry child looking at food holding a fork", "near": ["eat", "eating", "food"]}),
    card(4, "proud", "🏅", "뿌듯해요", {"ask": "feel", "src": "G3 feelings (SEL)", "photo": "a proud child holding a medal", "near": ["medal"]}),
    card(4, "excited", "🤩", "신나요", {"ask": "feel", "src": "G3 feelings (SEL)", "photo": "an excited child with arms raised", "near": ["happy"]}),
    card(4, "lonely", "🥺", "외로워요", {"ask": "feel", "accept": ["alone"], "src": "G3 feelings (SEL)", "photo": "a lonely child sitting alone on a bench", "near": ["sad"]}),
    card(4, "cold", "🥶", "추워요", {"ask": "feel", "accept": ["freezing"], "src": "G2 feelings/weather", "photo": "a child shivering in a winter scarf"}),
    card(4, "hot", "🥵", "더워요", {"ask": "feel", "src": "G2 feelings/weather", "photo": "a hot sweaty child fanning themselves"}),
    card(4, "soccer", "⚽", "축구", {"accept": ["football"], "src": "G2 sports", "photo": "a child kicking a soccer ball"}),
    card(4, "homework", "📝", "숙제", {"src": "G2 school", "photo": "a child doing homework at a desk", "near": ["write", "writing", "draw", "drawing"]}),
    card(4, "breakfast", "🥞", "아침밥", {"src": "G2 meals", "photo": "a breakfast plate with eggs and toast", "near": ["egg", "eggs", "toast"]}),
    card(4, "world", "🌍", "세계(지구)", {"accept": ["globe", "earth"], "src": "G2 social studies (maps & globes)", "photo": "a world globe"}),
    card(4, "camping", "🏕️", "캠핑", {"accept": ["camp"], "src": "G2 seasons/outdoors", "photo": "a family campsite with a tent and campfire", "near": ["tent", "fire"]}),
    card(4, "sneeze", "🤧", "재채기해요", {"ask": "action", "accept": ["sneezing", "sneezes"], "src": "G2 health", "photo": "a child sneezing into a tissue", "near": ["tissue"]}),
    card(4, "cough", "😷", "기침해요", {"ask": "action", "accept": ["coughing", "coughs"], "src": "G2 health", "photo": "a child coughing into their elbow"})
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
    sky: "날씨가 어때요? 영어로!",
    color: "무슨 색이에요? 영어로!",
    shape: "무슨 모양이에요? 영어로!",
    body: "몸의 어디예요? 영어로!"
  });

  var api = { cards: CARDS, kids: KIDS, ask: ASK };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.SayItWords = api;
})(typeof window !== "undefined" ? window : globalThis);
