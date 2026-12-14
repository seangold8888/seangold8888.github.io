/* 궁금해요 · Wonder Cards — 카드 내용(한국어·영어).
 *
 * 글은 모두 이 프로젝트를 위해 새로 쓴 것이에요(어떤 책의 문장도 옮기지 않음).
 * 카드 하나 = 쉬운 부분(easy, 5~7세, 2문장) + 더 알아보기(more, 8~10세, 2~3문장) + OX 퀴즈 1개.
 *
 * 그림: art/<id>.webp — image 칸의 프롬프트로 제미나이에서 만든 800x600 webp(12-11). 그림을 바꾸면 ART_REV 와 sw.js 의 ?v= 를 같이 올린다.
 *        그림을 못 불러오면 화면은 큰 이모지를 보여 준다.
 * 소리: audio/<id>-ko.mp3, audio/<id>-en.mp3 — tools/wonder-audio.py 가 edge-tts(무료)로 만든다.
 *        글을 고치면 그 카드의 mp3를 다시 만들고 sw.js 의 ?v= 와 CACHE_VERSION 을 올린다.
 *
 * cards: 이 궁금해요 카드를 읽고 퀴즈를 맞히면 필살기 관문이 열리는 카드 대결(cards/)의 카드들.
 *        cards/js/story-gates.js 의 WONDER_GATES 와 같아야 한다(테스트가 확인).
 */
(function (root, factory) {
  var data = factory();
  if (typeof module === "object" && module.exports) module.exports = data;
  else root.WonderData = data;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var sets = [
    { id: "sky", emoji: "🌤️", title: { ko: "하늘과 날씨", en: "Sky & Weather" } },
    { id: "body", emoji: "🫀", title: { ko: "우리 몸", en: "Our Body" } },
    { id: "animals", emoji: "🐾", title: { ko: "동물", en: "Animals" } },
    { id: "plants", emoji: "🌱", title: { ko: "식물", en: "Plants" } },
    { id: "space", emoji: "🪐", title: { ko: "우주와 지구", en: "Space & Earth" } },
    { id: "history", emoji: "🔥", title: { ko: "사람의 역사", en: "Human History" } },
    { id: "math", emoji: "🔢", title: { ko: "수학 이야기", en: "Math Stories" } },
    { id: "myth", emoji: "🏛️", title: { ko: "그리스 신화", en: "Greek Myths" } }
  ];

  // 쓰기 편하게 언어별로 적고, 아래 normalize()가 { title:{ko,en}, body:{ko:{easy,more},en:{easy,more}}, quiz } 모양으로 바꾼다.
  var raw = [
    // ── 하늘과 날씨 ──
    {
      id: "wind", set: "sky", emoji: "🌬️", answer: false,
      ko: {
        title: "바람은 왜 생겨요?",
        easy: "햇볕에 데워진 공기는 가벼워져서 위로 올라가요. 그 빈자리로 옆의 차가운 공기가 밀려들면서 바람이 불어요.",
        more: "땅과 바다는 데워지는 빠르기가 달라요. 그래서 낮에는 바다에서 땅 쪽으로, 밤에는 땅에서 바다 쪽으로 바람이 불어요. 공기가 많이 몰린 곳에서 적은 곳으로 옮겨 가는 것, 그게 바로 바람이에요.",
        quiz: "따뜻한 공기는 아래로 가라앉아요.",
        why: "따뜻한 공기는 가벼워서 위로 올라가요. 그 빈자리를 차가운 공기가 채우면서 바람이 생겨요."
      },
      en: {
        title: "Why Does the Wind Blow?",
        easy: "Warm air is light, so it goes up. Cool air moves in to fill the space, and that is wind.",
        more: "Land gets warm faster than the sea. So in the day, the wind blows from the sea to the land. At night, it blows the other way.",
        quiz: "Warm air sinks down.",
        why: "Warm air is light, so it goes up. Cool air moves in, and that makes wind."
      },
      image: "A bright red kite flying high above a green grassy hill on a breezy day, grass bending in the wind, soft pastel blue sky, gentle children's picture-book illustration, no text"
    },
    {
      id: "cloud", set: "sky", emoji: "☁️", answer: true,
      ko: {
        title: "구름은 어떻게 만들어져요?",
        easy: "물이 햇볕을 받으면 눈에 보이지 않는 수증기가 되어 하늘로 올라가요. 높은 하늘은 추워서 수증기가 아주 작은 물방울로 바뀌고, 그 물방울이 잔뜩 모인 것이 구름이에요.",
        more: "구름 속 물방울은 너무 작고 가벼워서 공기에 둥둥 떠 있어요. 물방울은 먼지처럼 아주 작은 알갱이에 달라붙으면서 생겨요. 아주 높고 추운 곳의 구름은 얼음 알갱이로 되어 있기도 해요.",
        quiz: "구름은 아주 작은 물방울이나 얼음 알갱이로 되어 있어요.",
        why: "작은 물방울이나 얼음 알갱이가 셀 수 없이 많이 모여서 하얀 구름이 돼요."
      },
      en: {
        title: "How Are Clouds Made?",
        easy: "The sun warms water, and it goes up into the sky as invisible vapor. High up it is cold, so the vapor turns into tiny drops, and many tiny drops make a cloud.",
        more: "The drops in a cloud are so small and light that they float in the air. Each drop starts on a tiny bit of dust. Very high, cold clouds are made of tiny bits of ice.",
        quiz: "Clouds are made of tiny drops of water or bits of ice.",
        why: "Lots and lots of tiny drops or bits of ice come together and make a white cloud."
      },
      image: "One big fluffy white cumulus cloud floating in a clear soft blue sky, small water droplets sparkling at its edge, gentle children's picture-book illustration, no text"
    },
    {
      id: "thunder", set: "sky", emoji: "⚡", answer: false,
      ko: {
        title: "천둥·번개는 왜 쳐요?",
        easy: "커다란 먹구름 속에서 얼음 알갱이들이 부딪히면 전기가 생겨요. 그 전기가 한꺼번에 번쩍 흐르는 것이 번개이고, 그때 공기가 '우르릉 쾅' 울리는 소리가 천둥이에요.",
        more: "번개는 지나가는 길의 공기를 태양 표면보다도 더 뜨겁게 달궈요. 뜨거워진 공기가 순식간에 부풀면서 큰 소리가 나요. 빛은 소리보다 훨씬 빨라서 번개가 먼저 보이고 천둥은 나중에 들려요.",
        quiz: "천둥소리가 번개보다 먼저 들려요.",
        why: "빛이 소리보다 훨씬 빨라요. 그래서 번쩍하는 번개가 먼저 보이고, 우르릉 천둥은 나중에 들려요."
      },
      en: {
        title: "Why Do Thunder and Lightning Happen?",
        easy: "Inside a big dark cloud, bits of ice bump together and make electricity. A big flash of that electricity is lightning, and the loud boom it makes is thunder.",
        more: "Lightning makes the air hotter than the outside of the sun. The hot air grows very fast and makes a loud boom. Light is much faster than sound, so we see the flash first and hear the boom later.",
        quiz: "We hear thunder before we see lightning.",
        why: "Light is much faster than sound. So we see the lightning first and hear the thunder later."
      },
      image: "A single bright lightning bolt from a dark rain cloud over a quiet field at dusk, soft purple and blue background, gentle children's picture-book illustration, no text"
    },
    {
      id: "rain", set: "sky", emoji: "🌧️", answer: true,
      ko: {
        title: "비는 왜 내려요?",
        easy: "구름 속 작은 물방울들이 서로 부딪히고 합쳐지면 점점 커져요. 너무 무거워져서 공기에 떠 있을 수 없게 되면 땅으로 떨어지는데, 그게 비예요.",
        more: "빗방울 하나가 되려면 구름 속 물방울이 백만 개쯤 모여야 해요. 땅에 내린 비는 강과 바다로 흘러가고, 다시 햇볕에 데워져 하늘로 올라가요. 물은 이렇게 하늘과 땅 사이를 빙글빙글 돌아요.",
        quiz: "땅에 내린 비는 다시 하늘로 올라가 구름이 될 수 있어요.",
        why: "물은 바다와 하늘 사이를 계속 돌아요. 이것을 '물의 순환'이라고 해요."
      },
      en: {
        title: "Why Does It Rain?",
        easy: "Tiny drops in a cloud bump into each other and join together. When they get too heavy to float, they fall down as rain.",
        more: "About one million cloud drops make just one raindrop. Rain flows into rivers and the sea, and the sun warms it up into the sky again. Water goes around and around like this.",
        quiz: "Rain on the ground can go back up into the sky and become a cloud.",
        why: "Water keeps moving between the sea and the sky. This is called the water cycle."
      },
      image: "A small grey rain cloud with gentle raindrops falling onto a puddle with ripples, a yellow rain boot beside it, soft pale background, gentle children's picture-book illustration, no text"
    },
    {
      id: "snow", set: "sky", emoji: "❄️", answer: true,
      ko: {
        title: "눈은 왜 내려요?",
        easy: "하늘이 아주 추우면 구름 속 수증기가 물방울 대신 작은 얼음 결정이 돼요. 얼음 결정이 자라고 서로 붙어서 무거워지면 눈송이가 되어 내려와요.",
        more: "눈 결정은 대부분 뾰족한 가지가 여섯 개예요. 온도와 습기에 따라 모양이 달라져서 똑같은 눈송이를 찾기는 아주 어려워요. 땅 가까이가 따뜻하면 눈이 녹아서 비가 되어 내리기도 해요.",
        quiz: "눈 결정은 보통 가지가 여섯 개예요.",
        why: "물이 얼 때 육각형 모양으로 모이기 때문에 눈 결정은 대부분 여섯 갈래예요."
      },
      en: {
        title: "Why Does It Snow?",
        easy: "When the sky is very cold, the vapor in a cloud turns into tiny ice crystals instead of drops. The crystals grow, stick together and fall down as snowflakes.",
        more: "Most snowflakes have six points. Their shape changes with the cold and the wet air, so it is very hard to find two the same. If the air near the ground is warm, snow melts and falls as rain.",
        quiz: "Snowflakes usually have six points.",
        why: "When water freezes, it lines up in a six-sided shape. So most snowflakes have six points."
      },
      image: "One large detailed six-pointed snowflake glowing softly against a pale winter blue background with a few small snowflakes around it, gentle children's picture-book illustration, no text"
    },
    {
      id: "rainbow", set: "sky", emoji: "🌈", answer: false,
      ko: {
        title: "무지개는 왜 생겨요?",
        easy: "햇빛은 하얗게 보이지만 사실 여러 가지 색이 섞여 있어요. 비가 그친 뒤 공기 속 물방울을 햇빛이 지나가면 색이 하나하나 나뉘어서 무지개가 보여요.",
        more: "물방울은 작은 프리즘처럼 빛을 꺾고 되돌려 보내요. 그래서 무지개를 보려면 해를 등지고 서야 해요. 흔히 빨주노초파남보 일곱 색이라고 하지만, 실제로는 색이 부드럽게 이어져 있어요.",
        quiz: "무지개를 보려면 해를 바라보고 서야 해요.",
        why: "해를 등지고 서야 해요. 내 뒤에서 오는 햇빛이 앞쪽 물방울에 비쳐야 무지개가 보여요."
      },
      en: {
        title: "Why Do Rainbows Appear?",
        easy: "Sunlight looks white, but it has many colors mixed together. After rain, sunlight goes through drops in the air, and the colors split into a rainbow.",
        more: "Each drop bends the light and sends it back, like a tiny prism. So to see a rainbow, the sun must be behind you. We often say it has seven colors, but the colors really blend into each other.",
        quiz: "To see a rainbow, you must look toward the sun.",
        why: "The sun must be behind you. Sunlight from behind you shines on the drops in front of you."
      },
      image: "A bright rainbow arching over a small green meadow after rain, a few soft clouds, gentle pastel background, gentle children's picture-book illustration, no text"
    },

    // ── 우리 몸 ──
    {
      id: "sweat", set: "body", emoji: "💦", answer: false,
      ko: {
        title: "왜 땀이 나요?",
        easy: "몸이 너무 뜨거워지면 피부에서 땀이 나와요. 땀이 마르면서 몸의 열을 가져가서 몸이 시원해져요.",
        more: "우리 몸은 늘 체온을 36~37도쯤으로 맞추려고 해요. 피부에는 땀이 나오는 아주 작은 구멍이 수백만 개나 있어요. 땀을 많이 흘린 뒤에는 물을 꼭 마셔야 해요.",
        quiz: "땀은 몸을 따뜻하게 데워 줘요.",
        why: "땀은 몸을 시원하게 식혀 줘요. 땀이 마를 때 몸의 열을 함께 가져가거든요."
      },
      en: {
        title: "Why Do We Sweat?",
        easy: "When your body gets too hot, sweat comes out of your skin. When the sweat dries, it takes the heat away and you feel cool.",
        more: "Your body tries to stay at about 36 to 37 degrees. Your skin has millions of tiny holes for sweat. After you sweat a lot, drink some water.",
        quiz: "Sweat makes your body warmer.",
        why: "Sweat cools your body down. When it dries, it takes the heat away."
      },
      image: "A happy child resting after running on a sunny playground, small sweat drops on the forehead, holding a water bottle, soft warm plain background, gentle children's picture-book illustration, no text"
    },
    {
      id: "goosebumps", set: "body", emoji: "🥶", answer: true,
      ko: {
        title: "왜 소름이 돋아요?",
        easy: "춥거나 깜짝 놀라면 털 밑의 아주 작은 근육이 오므라들어요. 그러면 털이 쭈뼛 서고 피부가 오톨도톨해지는데, 그게 소름이에요.",
        more: "털이 많은 동물은 털을 세우면 털 사이에 공기가 갇혀서 따뜻해져요. 고양이는 무서울 때 털을 세워 몸을 더 커 보이게 하지요. 사람은 털이 적어서 소름이 돋아도 별로 따뜻해지지 않지만, 이 버릇은 아직 남아 있어요.",
        quiz: "소름은 털 밑의 작은 근육이 오므라들어서 생겨요.",
        why: "작은 근육이 털을 잡아당겨 세우면서 피부가 오톨도톨해져요."
      },
      en: {
        title: "Why Do We Get Goosebumps?",
        easy: "When you are cold or surprised, tiny muscles under your hairs squeeze. Your hairs stand up and your skin gets little bumps, called goosebumps.",
        more: "Furry animals stay warm this way, because air gets trapped in their fur. A scared cat puffs up its fur to look bigger. People do not have much hair, but we still get goosebumps.",
        quiz: "Goosebumps happen when tiny muscles under your hairs squeeze.",
        why: "The tiny muscles pull the hairs up, and the skin gets little bumps."
      },
      image: "A fluffy cat puffing up its fur in surprise, sitting on a plain soft beige background, gentle children's picture-book illustration, no text"
    },
    {
      id: "cold", set: "body", emoji: "🧣", answer: true,
      ko: {
        title: "왜 추위를 느껴요?",
        easy: "피부에는 차가움을 알아채는 작은 감지기가 있어요. 감지기가 뇌에 '추워!' 하고 알리면, 우리는 옷을 더 입거나 몸을 움츠려요.",
        more: "추우면 몸이 저절로 덜덜 떨리기도 해요. 근육이 빠르게 움직이면 열이 나서 몸이 따뜻해지거든요. 또 피부 가까이 있는 핏줄이 좁아져서 몸속의 열이 빠져나가지 않게 지켜요.",
        quiz: "몸이 덜덜 떨리면 열이 나서 몸이 따뜻해져요.",
        why: "근육이 빠르게 움직이면 열이 생겨요. 몸이 스스로 작은 난로를 켜는 셈이에요."
      },
      en: {
        title: "Why Do We Feel Cold?",
        easy: "Your skin has tiny sensors that feel cold. They tell your brain, \"I'm cold!\" so you put on a coat or curl up.",
        more: "When you are cold, your body may shiver. Muscles that move fast make heat and warm you up. Blood tubes near your skin also get narrow to keep the heat inside.",
        quiz: "When you shiver, your body makes heat and gets warmer.",
        why: "Muscles that move fast make heat. Your body turns on its own little heater."
      },
      image: "A smiling child wrapped in a cozy knitted scarf and hat on a snowy day, cheeks a little pink, soft pale blue plain background, gentle children's picture-book illustration, no text"
    },
    {
      id: "sleepy", set: "body", emoji: "😪", answer: true,
      ko: {
        title: "왜 몸이 노곤해져요?",
        easy: "많이 놀거나 공부하면 몸과 뇌가 에너지를 써서 지쳐요. 그러면 몸이 '이제 쉬자!' 하고 노곤해지고 졸음이 와요.",
        more: "깨어 있는 동안 뇌에는 졸음을 부르는 물질이 조금씩 쌓여요. 잠을 자면 이 물질이 줄어들고, 낮에 배운 것도 뇌에 차곡차곡 정리돼요. 그래서 푹 자고 나면 몸도 머리도 개운해져요.",
        quiz: "잠을 자는 동안 뇌는 낮에 배운 것을 정리해요.",
        why: "잠자는 동안 뇌는 낮에 배운 것을 차곡차곡 정리해요. 그래서 잠을 잘 자야 잘 기억해요."
      },
      en: {
        title: "Why Do We Get Sleepy?",
        easy: "When you play or study a lot, your body and brain get tired. Your body says, \"Time to rest!\" and you feel sleepy.",
        more: "While you are awake, a sleepy feeling slowly builds up in your brain. When you sleep, it goes away, and your brain puts away what you learned that day. After a good sleep, you feel fresh again.",
        quiz: "While you sleep, your brain puts away what you learned.",
        why: "Your brain sorts out what you learned while you sleep. Good sleep helps you remember."
      },
      image: "A child yawning and hugging a soft teddy bear on a cozy bed with a warm night lamp, soft plain background, gentle children's picture-book illustration, no text"
    },

    // ── 동물 ──
    {
      id: "beedance", set: "animals", emoji: "🐝", answer: false,
      ko: {
        title: "꿀벌은 춤으로 말해요",
        easy: "꿀이 많은 꽃을 찾은 꿀벌은 벌집에 돌아와 엉덩이를 흔들며 춤을 춰요. 친구 벌들은 그 춤을 보고 꽃이 어디 있는지 알아내요.",
        more: "이 춤을 '8자 춤'이라고 해요. 춤추는 방향은 해를 기준으로 꽃이 있는 쪽을, 엉덩이를 흔드는 시간은 꽃까지의 거리를 알려 줘요. 꽃이 아주 가까우면 빙글빙글 도는 '원형 춤'을 춰요.",
        quiz: "꿀벌은 노래를 불러서 꽃의 위치를 알려 줘요.",
        why: "꿀벌은 엉덩이를 흔드는 8자 춤으로 꽃의 방향과 거리를 알려 줘요."
      },
      en: {
        title: "Honeybees Talk by Dancing",
        easy: "When a honeybee finds lots of flowers, it goes home and does a wiggle dance. The other bees watch the dance and learn where the flowers are.",
        more: "This is called the waggle dance. The direction of the dance shows where the flowers are, using the sun. The longer the bee wiggles, the farther away the flowers are.",
        quiz: "Honeybees sing songs to show where the flowers are.",
        why: "Honeybees do a wiggle dance to show the way and how far the flowers are."
      },
      image: "A cute honeybee doing a little wiggle dance on a golden honeycomb, a few flowers nearby, soft warm yellow plain background, gentle children's picture-book illustration, no text"
    },
    {
      id: "antsmell", set: "animals", emoji: "🐜", answer: true,
      ko: {
        title: "개미는 냄새로 말해요",
        easy: "개미는 몸에서 '페로몬'이라는 냄새를 내서 친구들과 이야기해요. 먹이를 찾은 개미가 냄새 길을 남기면, 다른 개미들이 그 길을 따라 줄지어 걸어가요.",
        more: "개미는 머리에 달린 더듬이로 냄새를 맡아요. '위험해!' 하는 냄새, '우리 식구야' 하는 냄새처럼 뜻이 다른 냄새가 여러 가지 있어요. 먹이가 다 떨어지면 냄새 길이 점점 옅어져서 개미들도 그 길로 가지 않아요.",
        quiz: "개미는 더듬이로 냄새를 맡아요.",
        why: "개미는 머리에 달린 더듬이로 냄새를 맡고, 그 냄새로 친구들과 이야기해요."
      },
      en: {
        title: "Ants Talk with Smells",
        easy: "Ants talk to each other with a special smell called a pheromone. When an ant finds food, it leaves a smell trail, and the other ants follow it in a line.",
        more: "Ants smell with their antennae. Some smells mean \"Danger!\" and some mean \"You are family.\" When the food is gone, the trail fades and the ants stop using it.",
        quiz: "Ants smell with their antennae.",
        why: "Ants use their antennae to smell, and they talk with smells."
      },
      image: "A neat line of small friendly ants carrying crumbs along a path toward an anthill, soft light green plain background, gentle children's picture-book illustration, no text"
    },
    {
      id: "whalesong", set: "animals", emoji: "🐋", answer: true,
      ko: {
        title: "고래는 노래로 말해요",
        easy: "혹등고래는 길고 아름다운 소리로 노래를 불러요. 물속에서는 소리가 멀리까지 퍼져서 아주 먼 곳의 친구에게도 들려요.",
        more: "혹등고래의 노래는 한 곡이 몇십 분이나 이어지기도 해요. 같은 바다에 사는 수컷들은 비슷한 노래를 부르고, 그 노래는 해마다 조금씩 바뀌어요. 소리는 공기 속보다 물속에서 네 배쯤 빨리 퍼져요.",
        quiz: "물속에서는 소리가 공기 속보다 더 빨리 퍼져요.",
        why: "소리는 물속에서 공기 속보다 네 배쯤 빨라요. 그래서 고래 노래가 아주 멀리까지 가요."
      },
      en: {
        title: "Whales Talk with Songs",
        easy: "Humpback whales sing long, beautiful songs. Sound goes far in water, so friends far away can hear them.",
        more: "One whale song can go on for many minutes. Whales in the same sea sing similar songs, and the songs change a little every year. Sound moves about four times faster in water than in air.",
        quiz: "Sound moves faster in water than in air.",
        why: "Sound is about four times faster in water. That is why whale songs travel so far."
      },
      image: "A gentle humpback whale swimming in clear blue water with soft light rays from above, small bubbles, plain soft ocean background, gentle children's picture-book illustration, no text"
    },
    {
      id: "horse", set: "animals", emoji: "🐎", answer: true,
      ko: {
        title: "말은 얼마나 빨리 달릴까요?",
        easy: "말은 길고 튼튼한 다리로 아주 빨리 달려요. 가장 빠르게 달릴 때는 네 발이 모두 땅에서 떨어져서 잠깐 하늘을 나는 것 같아요.",
        more: "빠른 경주마는 한 시간에 60~70킬로미터쯤 달릴 수 있어요. 말은 다리를 단단히 고정할 수 있어서 서 있는 채로 꾸벅꾸벅 졸기도 해요. 옛날 사람들은 달리는 말의 사진을 여러 장 찍어 보고서야 네 발이 다 떠오르는 순간이 있다는 걸 확실히 알았어요.",
        quiz: "말이 빨리 달릴 때는 네 발이 모두 땅에서 떨어지는 순간이 있어요.",
        why: "달리는 말을 사진으로 찍어 보니 네 발이 모두 공중에 뜨는 순간이 있었어요."
      },
      en: {
        title: "How Fast Can a Horse Run?",
        easy: "Horses run very fast on their long, strong legs. At top speed, all four feet leave the ground, like flying for a moment.",
        more: "A fast racehorse can run 60 to 70 kilometers an hour. Horses can lock their legs, so they can doze while standing up. Long ago, people took many photos of a running horse to see all four feet in the air.",
        quiz: "When a horse runs fast, there is a moment when all four feet are off the ground.",
        why: "Photos of a running horse show a moment with all four feet in the air."
      },
      image: "A brown horse galloping across a grassy field with all four hooves off the ground, mane flowing, soft plain sky background, gentle children's picture-book illustration, no text"
    },
    {
      id: "kangaroo", set: "animals", emoji: "🦘", answer: false,
      ko: {
        title: "아기 캥거루는 어떻게 자랄까요?",
        easy: "아기 캥거루는 태어날 때 강낭콩만큼 아주 작아요. 엄마 배에 있는 주머니로 기어 들어가서 젖을 먹으며 쑥쑥 자라요.",
        more: "아기 캥거루는 '조이'라고 불러요. 주머니 속에서 몇 달을 지내고 나면 고개를 쏙 내밀고 바깥 구경을 해요. 조금 더 자라서도 무섭거나 피곤하면 주머니로 쏙 뛰어 들어가요.",
        quiz: "아기 캥거루는 태어날 때부터 엄마만큼 커요.",
        why: "갓 태어난 아기 캥거루는 강낭콩만큼 작아요. 엄마 주머니 속에서 오래오래 자라요."
      },
      en: {
        title: "How Does a Baby Kangaroo Grow?",
        easy: "A baby kangaroo is as small as a bean when it is born. It climbs into the pouch on its mom's tummy, drinks milk and grows big.",
        more: "A baby kangaroo is called a joey. After a few months in the pouch, it peeks out to look around. Even when it is bigger, it jumps back in when it is scared or tired.",
        quiz: "A baby kangaroo is as big as its mom when it is born.",
        why: "A newborn joey is as small as a bean. It grows for a long time in the pouch."
      },
      image: "A mother kangaroo with a curious baby joey peeking out of her pouch, standing on soft golden grass, plain warm background, gentle children's picture-book illustration, no text"
    },
    {
      id: "fastest", set: "animals", emoji: "🐆", answer: false,
      ko: {
        title: "세상에서 가장 빠른 동물",
        easy: "땅에서는 치타가 가장 빨리 달려요. 하늘에서는 송골매가 먹이를 향해 내리꽂힐 때 그 어떤 동물보다 빨라요.",
        more: "치타는 한 시간에 100킬로미터 넘게 달릴 수 있지만, 그 빠르기로는 잠깐밖에 못 달려요. 송골매는 높은 곳에서 날개를 접고 내리꽂히면 한 시간에 300킬로미터도 넘게 날아요. 빠른 고속 열차만큼이나 빠른 거예요.",
        quiz: "치타는 가장 빠른 속도로 하루 종일 달릴 수 있어요.",
        why: "치타는 아주 빠르지만 그렇게는 잠깐밖에 못 달려요. 금방 지쳐서 쉬어야 해요."
      },
      en: {
        title: "The Fastest Animals in the World",
        easy: "On land, the cheetah is the fastest runner. In the sky, the peregrine falcon is faster than any animal when it dives down.",
        more: "A cheetah can run over 100 kilometers an hour, but only for a short time. A falcon folds its wings and dives at over 300 kilometers an hour. That is as fast as a very fast train!",
        quiz: "A cheetah can run at top speed all day long.",
        why: "A cheetah is very fast, but only for a short time. Then it gets tired and must rest."
      },
      image: "A cheetah sprinting across golden savanna grass, body stretched in motion, soft plain warm background, gentle children's picture-book illustration, no text"
    },
    {
      id: "tadpole", set: "animals", emoji: "🐸", answer: false,
      ko: {
        title: "올챙이는 어떻게 개구리가 될까요?",
        easy: "개구리 알에서 깨어난 올챙이는 꼬리로 헤엄치며 물속에서 살아요. 시간이 지나면 뒷다리, 앞다리가 차례로 나오고 꼬리가 점점 짧아져서 개구리가 돼요.",
        more: "올챙이는 물고기처럼 아가미로 숨을 쉬어요. 개구리가 되면 허파가 생겨서 물 밖에서도 숨을 쉴 수 있어요. 이렇게 모습이 크게 바뀌는 것을 '탈바꿈'이라고 해요.",
        quiz: "올챙이는 앞다리가 먼저 나오고 뒷다리가 나중에 나와요.",
        why: "뒷다리가 먼저 나오고 앞다리가 나중에 나와요. 그다음 꼬리가 점점 짧아져요."
      },
      en: {
        title: "How Does a Tadpole Become a Frog?",
        easy: "A tadpole hatches from a frog egg and swims in the water with its tail. Then it grows back legs, then front legs, and its tail gets shorter until it is a frog.",
        more: "A tadpole breathes with gills, like a fish. A frog has lungs, so it can breathe out of the water too. A big change like this is called metamorphosis.",
        quiz: "A tadpole grows its front legs first and its back legs later.",
        why: "The back legs come first, then the front legs. Then the tail gets shorter."
      },
      image: "A small green frog sitting on a lily pad next to a tiny tadpole swimming in a calm pond, soft plain green background, gentle children's picture-book illustration, no text"
    },
    {
      id: "meerkat", set: "animals", emoji: "👀", answer: true,
      ko: {
        title: "미어캣의 보초",
        easy: "미어캣 무리가 먹이를 찾는 동안 한 마리는 높은 곳에 올라가 두 발로 서서 망을 봐요. 독수리 같은 적이 보이면 큰 소리로 알려서 모두 굴로 숨게 해요.",
        more: "보초는 돌아가면서 서요. 미어캣은 적이 하늘에서 오는지 땅에서 오는지에 따라 서로 다른 소리를 내요. 친구들은 그 소리를 듣고 어디로 피할지 정해요.",
        quiz: "미어캣 보초는 위험하면 소리를 내서 친구들에게 알려요.",
        why: "보초 미어캣은 적을 보면 크게 소리를 내요. 친구들은 그 소리를 듣고 재빨리 숨어요."
      },
      en: {
        title: "The Meerkat on Guard",
        easy: "While the meerkat family looks for food, one meerkat stands up high on two legs and watches. If it sees an enemy like an eagle, it calls out loudly so everyone hides.",
        more: "The meerkats take turns being the guard. They make different calls for danger from the sky and danger on the ground. The others listen and know where to run.",
        quiz: "A meerkat guard makes a call to warn its friends about danger.",
        why: "The guard calls out when it sees an enemy. Its friends hear it and hide fast."
      },
      image: "A meerkat standing upright on a small sandy mound, looking out alertly, soft plain desert-beige background, gentle children's picture-book illustration, no text"
    },

    // ── 식물 ──
    {
      id: "roots", set: "plants", emoji: "🥕", answer: true,
      ko: {
        title: "뿌리는 무슨 일을 해요?",
        easy: "뿌리는 땅속으로 뻗어서 물과 양분을 빨아들여요. 또 식물을 꽉 붙잡아 줘서 바람이 불어도 쓰러지지 않게 해요.",
        more: "뿌리 끝에는 '뿌리털'이라는 아주 가는 털이 잔뜩 나 있어서 물을 더 많이 빨아들여요. 당근이나 고구마처럼 뿌리에 양분을 모아 두는 식물도 있어요. 우리가 먹는 당근은 바로 그 뿌리예요.",
        quiz: "우리가 먹는 당근은 식물의 뿌리예요.",
        why: "당근은 양분을 모아 둔 뿌리예요. 그래서 땅속에서 뽑아요."
      },
      en: {
        title: "What Do Roots Do?",
        easy: "Roots grow into the ground and drink up water and food for the plant. They also hold the plant tight, so it does not fall over in the wind.",
        more: "Roots have tiny root hairs that help them take in more water. Some plants, like carrots and sweet potatoes, keep food in their roots. The carrot we eat is a root!",
        quiz: "The carrot we eat is a root.",
        why: "A carrot is a root that stores food. That is why we pull it out of the ground."
      },
      image: "A young green plant shown above and below the soil, its roots spreading into brown earth, a carrot root visible, cut-away view, soft plain background, gentle children's picture-book illustration, no text"
    },
    {
      id: "flowers", set: "plants", emoji: "🌸", answer: true,
      ko: {
        title: "꽃은 왜 예쁠까요?",
        easy: "꽃이 알록달록하고 좋은 냄새가 나는 건 벌과 나비를 부르기 위해서예요. 벌과 나비가 꿀을 먹으면서 꽃가루를 옮겨 주면 꽃은 씨를 만들 수 있어요.",
        more: "꽃가루가 다른 꽃의 암술에 닿아야 열매와 씨가 생겨요. 벌은 사람 눈에 보이지 않는 자외선 무늬도 볼 수 있어서, 꽃잎 무늬를 보고 꿀이 있는 곳을 찾아가요. 바람이 꽃가루를 옮기는 벼나 소나무의 꽃은 눈에 잘 띄지 않아요.",
        quiz: "꽃이 화려한 것은 벌과 나비를 부르기 위해서예요.",
        why: "예쁜 색과 좋은 냄새로 벌과 나비를 불러서 꽃가루를 옮기게 해요."
      },
      en: {
        title: "Why Are Flowers Pretty?",
        easy: "Flowers have bright colors and nice smells to call bees and butterflies. When they drink nectar, they carry pollen, and the flower can make seeds.",
        more: "Pollen must reach another flower to make fruit and seeds. Bees can see special patterns on petals that people cannot see. Flowers that use the wind, like rice and pine, are not very colorful.",
        quiz: "Flowers are colorful to call bees and butterflies.",
        why: "Pretty colors and nice smells bring bees and butterflies, and they carry the pollen."
      },
      image: "A colorful pink flower in full bloom with a small butterfly landing on it, soft plain pastel background, gentle children's picture-book illustration, no text"
    },
    {
      id: "sunlight", set: "plants", emoji: "☀️", answer: true,
      ko: {
        title: "식물은 왜 햇빛이 필요해요?",
        easy: "식물은 햇빛을 받아서 스스로 먹이를 만들어요. 잎에서 햇빛과 물, 공기로 양분을 만드는 것을 '광합성'이라고 해요.",
        more: "잎이 초록색인 건 햇빛을 모으는 '엽록소'라는 초록 물질 때문이에요. 광합성을 할 때 식물은 이산화탄소를 들이마시고 산소를 내보내요. 우리가 숨 쉬는 산소의 많은 부분이 식물과 바닷속 작은 생물이 만든 거예요.",
        quiz: "식물은 광합성을 하면서 산소를 내보내요.",
        why: "식물은 햇빛으로 양분을 만들면서 산소를 내보내요. 그 산소로 우리가 숨을 쉬어요."
      },
      en: {
        title: "Why Do Plants Need Sunlight?",
        easy: "Plants use sunlight to make their own food. Making food from sunlight, water and air in the leaves is called photosynthesis.",
        more: "Leaves are green because of chlorophyll, a green stuff that catches sunlight. During photosynthesis, plants take in carbon dioxide and give out oxygen. Much of the oxygen we breathe comes from plants and tiny sea living things.",
        quiz: "Plants give out oxygen during photosynthesis.",
        why: "Plants make food from sunlight and give out oxygen. We breathe that oxygen."
      },
      image: "A small potted plant on a windowsill with green leaves reaching toward warm sunbeams, soft plain cream background, gentle children's picture-book illustration, no text"
    },
    {
      id: "seeds", set: "plants", emoji: "🌼", answer: true,
      ko: {
        title: "씨는 어떻게 멀리 퍼질까요?",
        easy: "식물은 걸어갈 수 없어서 씨를 멀리 보내는 꾀가 있어요. 민들레 씨는 솜털 낙하산을 달고 바람을 타고 날아가요.",
        more: "도깨비바늘 씨는 작은 갈고리가 있어서 동물 털이나 옷에 붙어 여행해요. 새가 맛있는 열매를 먹으면 씨는 새의 똥과 함께 먼 곳에 떨어져요. 코코넛은 바닷물에 둥둥 떠서 다른 섬까지 가기도 해요.",
        quiz: "민들레 씨는 바람을 타고 날아가요.",
        why: "민들레 씨에는 솜털 낙하산이 달려 있어서 바람을 타고 멀리 날아가요."
      },
      en: {
        title: "How Do Seeds Travel?",
        easy: "Plants cannot walk, so they have clever ways to send their seeds far away. Dandelion seeds have fluffy parachutes and fly on the wind.",
        more: "Some seeds have tiny hooks that stick to animal fur or your clothes. When a bird eats a tasty fruit, the seeds come out in its poop far away. A coconut can float on the sea to another island.",
        quiz: "Dandelion seeds fly on the wind.",
        why: "Dandelion seeds have fluffy parachutes, so the wind carries them far."
      },
      image: "A white fluffy dandelion seed head with a few seeds floating away on the breeze, soft plain light blue background, gentle children's picture-book illustration, no text"
    },
    {
      id: "greenfruit", set: "plants", emoji: "🍏", answer: false,
      ko: {
        title: "덜 익은 열매는 왜 초록색일까요?",
        easy: "덜 익은 열매는 씨가 아직 자라는 중이라서, 나뭇잎처럼 초록색으로 숨어 있어요. 맛도 시고 떫어서 동물들이 잘 먹지 않아요.",
        more: "씨가 다 여물면 열매는 빨갛거나 노랗게 바뀌고 달콤해져요. '이제 먹어도 돼!' 하는 신호예요. 동물이 열매를 먹고 씨를 멀리 옮겨 주니까 식물에게도 좋은 일이에요.",
        quiz: "덜 익은 열매는 보통 달콤해요.",
        why: "덜 익은 열매는 시고 떫어요. 씨가 다 자라면 그때 달콤하게 바뀌어요."
      },
      en: {
        title: "Why Is Unripe Fruit Green?",
        easy: "When a fruit is not ripe, its seeds are still growing, so it hides in green like the leaves. It tastes sour, so animals do not want to eat it.",
        more: "When the seeds are ready, the fruit turns red or yellow and gets sweet. It is a sign that says, \"Eat me now!\" Animals eat the fruit and carry the seeds far away, which helps the plant.",
        quiz: "Unripe fruit is usually sweet.",
        why: "Unripe fruit is sour. It gets sweet when the seeds are ready."
      },
      image: "A branch with one small green unripe apple next to one red ripe apple, a few leaves, soft plain background, gentle children's picture-book illustration, no text"
    },

    // ── 우주와 지구 ──
    {
      id: "universe", set: "space", emoji: "🌌", answer: true,
      ko: {
        title: "우주는 어떻게 생겼을까요?",
        easy: "아주아주 오래전, 우주는 작고 뜨거운 한 점에서 시작되었다고 해요. 그 뒤로 우주는 풍선처럼 점점 커지고 있어요.",
        more: "과학자들은 이 시작을 '빅뱅'이라고 불러요. 지금으로부터 약 138억 년 전의 일이에요. 우주가 식으면서 별과 은하가 생겨났고, 우주는 지금도 계속 넓어지고 있어요.",
        quiz: "우주는 지금도 계속 넓어지고 있어요.",
        why: "우주는 지금도 풍선처럼 조금씩 커지고 있어요. 은하들이 서로 멀어지고 있거든요."
      },
      en: {
        title: "How Did the Universe Begin?",
        easy: "A very, very long time ago, the universe started as one tiny, hot point. Since then, it has been getting bigger, like a balloon.",
        more: "Scientists call this beginning the Big Bang. It happened about 13.8 billion years ago. As the universe cooled, stars and galaxies formed, and it is still growing today.",
        quiz: "The universe is still getting bigger today.",
        why: "The universe is still growing like a balloon. Galaxies are moving away from each other."
      },
      image: "A swirling colorful galaxy with many twinkling points of light in deep space, soft purple and blue glow, gentle children's picture-book illustration, no text"
    },
    {
      id: "moon", set: "space", emoji: "🌙", answer: false,
      ko: {
        title: "달은 어떻게 생겼을까요?",
        easy: "아주 먼 옛날, 아기 지구에 화성만 한 커다란 돌덩어리가 쾅 부딪혔어요. 그때 튀어 나간 조각들이 뭉쳐서 달이 되었다고 과학자들은 생각해요.",
        more: "달은 스스로 빛을 내지 못해요. 햇빛을 받아 되비추기 때문에 밝게 보이는 거예요. 그리고 달은 늘 같은 쪽 얼굴만 지구에 보여 줘요.",
        quiz: "달은 스스로 빛을 내요.",
        why: "달은 스스로 빛을 내지 못해요. 햇빛을 받아 되비추어서 반짝여 보여요."
      },
      en: {
        title: "How Was the Moon Made?",
        easy: "Long, long ago, a huge rock as big as Mars crashed into the young Earth. Scientists think the pieces that flew off came together and made the Moon.",
        more: "The Moon does not make its own light. It shines because sunlight bounces off it. The Moon always shows the same face to the Earth.",
        quiz: "The Moon makes its own light.",
        why: "The Moon has no light of its own. Sunlight bounces off it, so it looks bright."
      },
      image: "A big round full moon with soft grey craters glowing in a calm dark blue night sky, a few small twinkles, gentle children's picture-book illustration, no text"
    },
    {
      id: "earthcore", set: "space", emoji: "🌍", answer: false,
      ko: {
        title: "지구 속에는 무엇이 있을까요?",
        easy: "지구는 삶은 달걀처럼 여러 겹으로 되어 있어요. 우리가 사는 얇은 껍질 아래에는 뜨거운 돌이 천천히 움직이고, 한가운데에는 아주 뜨거운 쇠공이 있어요.",
        more: "겉껍질을 '지각', 그 아래 두꺼운 층을 '맨틀', 한가운데를 '핵'이라고 해요. 핵은 태양 표면만큼이나 뜨거워요. 화산에서 흘러나오는 용암은 땅속 깊은 곳에서 녹은 돌이에요.",
        quiz: "지구 한가운데는 차가운 얼음으로 되어 있어요.",
        why: "지구 한가운데는 태양 표면만큼 뜨거운 쇠로 되어 있어요."
      },
      en: {
        title: "What Is Inside the Earth?",
        easy: "The Earth has layers, like a boiled egg. Under the thin shell we live on, hot rock moves slowly, and in the middle there is a very hot ball of metal.",
        more: "The outside layer is the crust, the thick middle layer is the mantle, and the center is the core. The core is about as hot as the outside of the sun. Lava from a volcano is rock that melted deep underground.",
        quiz: "The center of the Earth is made of cold ice.",
        why: "The center of the Earth is very hot metal, about as hot as the outside of the sun."
      },
      image: "A cut-away view of planet Earth showing colorful layers: thin crust, orange mantle and a glowing yellow core, soft plain dark blue background, gentle children's picture-book illustration, no text"
    },
    {
      id: "dinosaurs", set: "space", emoji: "🦖", answer: false,
      ko: {
        title: "공룡은 왜 사라졌을까요?",
        easy: "약 6600만 년 전, 커다란 돌덩어리인 소행성이 우주에서 날아와 지구에 부딪혔어요. 하늘이 먼지로 가려져 춥고 어두워지자 많은 공룡이 살아남지 못했어요.",
        more: "소행성이 떨어진 자리는 지금의 멕시코 바닷가에 커다란 구덩이로 남아 있고, 그 무렵 큰 화산 폭발도 있었어요. 하지만 공룡이 모두 사라진 건 아니에요. 오늘날의 새들이 바로 공룡의 후손이거든요.",
        quiz: "공룡은 모두 사라져서 후손이 하나도 없어요.",
        why: "새들이 공룡의 후손이에요! 참새도 닭도 공룡의 먼 자손이에요."
      },
      en: {
        title: "Why Did the Dinosaurs Disappear?",
        easy: "About 66 million years ago, a huge space rock called an asteroid hit the Earth. Dust covered the sky, it got cold and dark, and many dinosaurs could not survive.",
        more: "The asteroid left a giant crater by the sea in what is now Mexico. Big volcanoes erupted at that time too. But not all dinosaurs are gone, because today's birds come from dinosaurs!",
        quiz: "All dinosaurs are gone, and they have no living relatives.",
        why: "Birds come from dinosaurs! Even sparrows and chickens are far-off dinosaur relatives."
      },
      image: "A friendly green long-necked dinosaur looking up at a bright streak of a falling asteroid in an orange evening sky, simple soft background, gentle children's picture-book illustration, no text"
    },

    // ── 사람의 역사 ──
    {
      id: "fire", set: "history", emoji: "🔥", answer: true,
      ko: {
        title: "사람은 언제부터 불을 썼을까요?",
        easy: "아주 먼 옛날 사람들은 번개 때문에 난 불을 조심조심 가져와 썼어요. 불이 있으니 따뜻하게 지내고, 사나운 동물도 쫓고, 음식도 익혀 먹을 수 있었어요.",
        more: "사람이 불을 다룬 흔적은 100만 년쯤 전의 동굴에서도 발견돼요. 음식을 익혀 먹으면 씹기 쉽고 소화도 잘돼요. 나중에는 돌을 부딪치거나 나무를 비벼서 불을 직접 피우는 방법도 알아냈어요.",
        quiz: "옛날 사람들은 불로 음식을 익혀 먹었어요.",
        why: "불로 익힌 음식은 씹기 쉽고 소화도 잘돼요. 그래서 사람들은 불을 아주 소중히 여겼어요."
      },
      en: {
        title: "When Did People Start Using Fire?",
        easy: "Long, long ago, people carefully took fire from places where lightning had started it. With fire, they could stay warm, scare away wild animals and cook food.",
        more: "Signs of people using fire are found in a cave from about one million years ago. Cooked food is easier to chew and easier for the body to use. Later, people learned to make fire by hitting stones or rubbing sticks.",
        quiz: "Long ago, people cooked food with fire.",
        why: "Cooked food is easier to chew and to digest, so fire was very important."
      },
      image: "A small cozy campfire with warm orange flames inside a simple stone circle, a few sticks beside it, soft dark plain background, gentle children's picture-book illustration, no text"
    },
    {
      id: "walking", set: "history", emoji: "🚶", answer: true,
      ko: {
        title: "왜 두 발로 걷게 되었을까요?",
        easy: "아주 먼 옛날 사람의 조상은 두 발로 서서 걷기 시작했어요. 두 발로 걸으니 두 손이 자유로워져서 물건을 나르고 도구를 만들 수 있었어요.",
        more: "두 발로 서면 키 큰 풀 너머 멀리까지 내다볼 수 있고, 먼 길을 걸을 때 힘도 덜 들어요. 과학자들은 이런 좋은 점 때문에 두 발로 걷게 되었다고 생각해요. 아프리카 탄자니아에서는 약 370만 년 전에 두 발로 걸은 발자국이 발견되었어요.",
        quiz: "두 발로 걸으면서 두 손을 자유롭게 쓸 수 있게 되었어요.",
        why: "두 발로 걸으면 손이 자유로워져요. 그 손으로 물건을 나르고 도구를 만들었어요."
      },
      en: {
        title: "Why Did People Start Walking on Two Feet?",
        easy: "Long, long ago, our early relatives began to stand up and walk on two feet. With their hands free, they could carry things and make tools.",
        more: "Standing tall, you can see far over tall grass, and walking long ways takes less energy. Scientists think these good points made walking on two feet useful. In Tanzania, Africa, people found footprints of two-footed walkers from about 3.7 million years ago.",
        quiz: "Walking on two feet left the hands free to use.",
        why: "When you walk on two feet, your hands are free to carry things and make tools."
      },
      image: "A trail of ancient footprints pressed into soft volcanic ash leading across a plain, warm earthy colors, soft plain background, gentle children's picture-book illustration, no text"
    },
    {
      id: "farming", set: "history", emoji: "🌾", answer: true,
      ko: {
        title: "농사는 어떻게 시작됐을까요?",
        easy: "옛날 사람들은 먹을 것을 찾아 이곳저곳 옮겨 다녔어요. 그러다 씨를 심으면 그 자리에서 다시 자란다는 걸 알고 농사를 짓기 시작했어요.",
        more: "약 1만 년 전부터 사람들은 밀과 보리 같은 곡식을 기르기 시작했어요. 농사를 지으면서 한곳에 머물러 살게 되었고, 마을이 생겼어요. 양이나 염소 같은 동물도 기르게 되었지요.",
        quiz: "농사를 짓기 시작하면서 사람들은 한곳에 모여 마을을 이루었어요.",
        why: "밭을 돌봐야 하니까 한곳에 머물러 살게 되었고, 그렇게 마을이 생겼어요."
      },
      en: {
        title: "How Did Farming Begin?",
        easy: "Long ago, people moved from place to place to find food. Then they learned that seeds grow where you plant them, and they began farming.",
        more: "About 10,000 years ago, people started growing grains like wheat and barley. Because of farming, they stayed in one place and built villages. They also began to keep animals like sheep and goats.",
        quiz: "When people started farming, they began to live together in villages.",
        why: "Farmers had to care for their fields, so they stayed in one place, and villages grew."
      },
      image: "A small field of golden wheat with a simple woven basket of grain at the front, soft plain sky background, gentle children's picture-book illustration, no text"
    },
    {
      id: "ricewheat", set: "history", emoji: "🍚", answer: true,
      ko: {
        title: "쌀과 밀",
        easy: "우리가 먹는 밥은 벼의 씨인 쌀로 지어요. 빵과 국수는 밀이라는 곡식을 가루로 빻아서 만들어요.",
        more: "벼는 물이 많은 논에서 잘 자라서 비가 많이 오는 아시아에서 많이 길러요. 밀은 비가 적고 서늘한 곳에서도 잘 자라요. 지금도 세계의 아주 많은 사람이 쌀이나 밀을 주식으로 먹어요.",
        quiz: "벼는 물이 많은 논에서 잘 자라요.",
        why: "벼는 물을 좋아해서 물을 가득 댄 논에서 잘 자라요."
      },
      en: {
        title: "Rice and Wheat",
        easy: "The rice we eat comes from the seeds of the rice plant. Bread and noodles are made by grinding a grain called wheat into flour.",
        more: "Rice grows well in wet fields, so many people grow it in rainy parts of Asia. Wheat can grow in drier, cooler places. Today, many people around the world eat rice or wheat every day.",
        quiz: "Rice grows well in wet fields.",
        why: "Rice likes water, so it grows well in fields filled with water."
      },
      image: "A bowl of white rice next to a small loaf of bread with a few stalks of rice and wheat, soft plain warm background, gentle children's picture-book illustration, no text"
    },

    // ── 수학 이야기 ──
    {
      id: "ishango", set: "math", emoji: "🦴", answer: true,
      ko: {
        title: "이상고 뼈 — 아주 오래된 셈",
        easy: "아프리카에서 아주 오래된 뼈가 발견되었는데, 거기에 눈금이 줄줄이 새겨져 있었어요. 옛날 사람들이 수를 세거나 기록하려고 새긴 것으로 보여요.",
        more: "이 뼈는 콩고의 이상고라는 곳에서 발견되어서 '이상고 뼈'라고 불러요. 약 2만 년 전의 것이에요. 눈금이 묶음으로 나뉘어 있어서, 아주 먼 옛날에도 사람들이 수를 세고 기록했다는 걸 보여 줘요.",
        quiz: "이상고 뼈에는 수를 센 것 같은 눈금이 새겨져 있어요.",
        why: "뼈에 새긴 눈금이 묶음으로 나뉘어 있어요. 옛날 사람들도 수를 세고 기록했어요."
      },
      en: {
        title: "The Ishango Bone",
        easy: "A very old bone was found in Africa, with rows of little lines cut into it. People long ago probably cut them to count or to keep a record.",
        more: "It was found at a place called Ishango in the Congo, so it is called the Ishango bone. It is about 20,000 years old. The lines are in groups, which shows that people counted and kept records long, long ago.",
        quiz: "The Ishango bone has little lines that look like counting marks.",
        why: "The lines on the bone are in groups. People long ago counted and kept records too."
      },
      image: "An ancient brown bone tool with neat rows of small carved tally marks, resting on a plain soft sand-colored background, gentle children's picture-book illustration, no text"
    },
    {
      id: "thales", set: "math", emoji: "📐", answer: false,
      ko: {
        title: "탈레스는 그림자로 피라미드를 쟀어요",
        easy: "옛날 그리스의 탈레스는 막대기 하나로 커다란 피라미드의 높이를 쟀다고 전해져요. 막대기 그림자 길이가 막대기 길이와 같아지는 순간, 피라미드 그림자 길이를 재면 그게 바로 피라미드의 높이예요.",
        more: "해가 비추는 각도가 같으면 물건의 높이와 그림자 길이의 비율도 모두 같아요. 그래서 작은 막대기로 거대한 피라미드를 잴 수 있었어요. 꼭대기에 올라가지 않고도 생각의 힘으로 잰 거예요.",
        quiz: "탈레스는 피라미드 꼭대기까지 올라가서 높이를 쟀어요.",
        why: "탈레스는 올라가지 않았어요. 막대기와 그림자를 비교해서 생각으로 높이를 알아냈어요."
      },
      en: {
        title: "Thales Measured a Pyramid with Shadows",
        easy: "Long ago in Greece, Thales measured a huge pyramid with just a stick. When the stick's shadow was as long as the stick, the pyramid's shadow was as long as the pyramid was tall.",
        more: "When the sun shines at the same angle, every object's height and shadow match in the same way. So a small stick could measure a giant pyramid. He did not climb it; he used his thinking!",
        quiz: "Thales climbed to the top of the pyramid to measure it.",
        why: "He did not climb. He compared a stick and its shadow and worked it out."
      },
      image: "A wooden stick standing upright in the desert sand beside a large pyramid, both casting long shadows in warm afternoon sunlight, soft plain sky, gentle children's picture-book illustration, no text"
    },
    {
      id: "pythagoras", set: "math", emoji: "🔺", answer: true,
      ko: {
        title: "피타고라스",
        easy: "피타고라스는 옛날 그리스의 수학자예요. 그는 세상 모든 것에 수의 규칙이 숨어 있다고 생각했어요.",
        more: "피타고라스의 이름이 붙은 유명한 규칙이 있어요. 직각삼각형의 짧은 두 변으로 각각 정사각형을 그려서 넓이를 더하면, 가장 긴 변으로 그린 정사각형의 넓이와 같아요. 변이 3, 4, 5인 삼각형으로 확인해 보면 9 더하기 16은 25예요.",
        quiz: "변의 길이가 3, 4, 5인 삼각형은 직각삼각형이에요.",
        why: "3×3=9, 4×4=16, 더하면 25예요. 5×5도 25라서 피타고라스의 규칙에 딱 맞아요."
      },
      en: {
        title: "Pythagoras",
        easy: "Pythagoras was a math thinker in Greece long ago. He believed that number rules are hidden in everything.",
        more: "A famous rule has his name. In a right triangle, draw a square on each short side and add their areas, and you get the area of the square on the longest side. Try sides 3, 4 and 5: 9 plus 16 is 25!",
        quiz: "A triangle with sides 3, 4 and 5 is a right triangle.",
        why: "3×3 is 9 and 4×4 is 16. Together that is 25, and 5×5 is 25 too!"
      },
      image: "A right triangle with three colorful squares built on its sides, made of small tiles, lying on a plain soft background, gentle children's picture-book illustration, no text, no numbers"
    },
    {
      id: "eratosthenes", set: "math", emoji: "🌐", answer: true,
      ko: {
        title: "에라토스테네스는 지구 둘레를 쟀어요",
        easy: "에라토스테네스는 같은 날 같은 시각에 두 도시의 그림자 길이가 다르다는 걸 알았어요. 그 차이를 이용해서 지구 한 바퀴의 길이를 계산했어요.",
        more: "약 2200년 전, 이집트의 시에네라는 도시에서는 한낮에 해가 머리 꼭대기에 있어서 그림자가 생기지 않았어요. 같은 때 북쪽의 알렉산드리아에서는 막대기에 짧은 그림자가 생겼지요. 그 각도와 두 도시 사이의 거리로 계산한 지구 둘레는 오늘날 잰 값과 꽤 비슷했어요.",
        quiz: "에라토스테네스는 그림자를 이용해서 지구 둘레를 계산했어요.",
        why: "두 도시의 그림자 각도 차이와 거리를 이용해서 지구 둘레를 계산했어요."
      },
      en: {
        title: "Eratosthenes Measured the Earth",
        easy: "Eratosthenes noticed that on the same day and time, shadows in two cities were different. He used that difference to work out how big around the Earth is.",
        more: "About 2,200 years ago, at noon in the city of Syene in Egypt, the sun was straight overhead, so there was no shadow. At the same time, a stick in Alexandria to the north had a short shadow. Using that angle and the distance between the cities, his answer was quite close to today's number.",
        quiz: "Eratosthenes used shadows to work out the size of the Earth.",
        why: "He used the different shadow angles in two cities and the distance between them."
      },
      image: "A curved section of the round Earth with two small upright sticks, one with no shadow under the sun and one with a short shadow, warm sunbeams, soft plain background, gentle children's picture-book illustration, no text"
    },
    {
      id: "binary", set: "math", emoji: "💡", answer: false,
      ko: {
        title: "이진법은 0과 1",
        easy: "우리는 0부터 9까지 열 개의 숫자로 수를 써요. 그런데 0과 1, 딱 두 개의 숫자만으로도 모든 수를 쓸 수 있는데, 이것을 이진법이라고 해요.",
        more: "이진법에서는 1 다음이 10이에요. 그래서 이진법의 10은 우리 수로 2, 11은 3, 100은 4예요. 컴퓨터는 전기가 켜지면 1, 꺼지면 0으로 생각해서 모든 것을 이진법으로 계산해요.",
        quiz: "이진법에서는 0부터 9까지 열 개의 숫자를 써요.",
        why: "이진법은 0과 1, 딱 두 숫자만 써요. 컴퓨터는 켜짐을 1, 꺼짐을 0으로 생각해요."
      },
      en: {
        title: "Binary Numbers: 0 and 1",
        easy: "We write numbers with ten digits, from 0 to 9. But you can write every number with only two digits, 0 and 1, and this is called binary.",
        more: "In binary, the number after 1 is 10. So binary 10 means two, 11 means three, and 100 means four. Computers think of electricity on as 1 and off as 0, and do all their work in binary.",
        quiz: "Binary uses ten digits, from 0 to 9.",
        why: "Binary uses only two digits, 0 and 1. Computers think of on as 1 and off as 0."
      },
      image: "A row of eight small round light bulbs, some glowing yellow and some turned off, on a plain soft dark blue background, gentle children's picture-book illustration, no text, no numbers"
    },

    // ── 그리스 신화 (카드 대결 필살기 관문) ──
    {
      id: "zeus", set: "myth", emoji: "⚡", answer: false, cards: ["zeus"],
      ko: {
        title: "제우스",
        easy: "제우스는 그리스 신화에서 신들의 왕이에요. 높은 올림포스산에 살면서 번개를 무기로 썼대요.",
        more: "제우스는 하늘과 날씨를 다스리는 신이에요. 화가 나면 번개를 던지고 천둥을 울렸다고 해요. 제우스를 상징하는 새는 하늘 높이 나는 독수리예요.",
        quiz: "제우스는 바다를 다스리는 신이에요.",
        why: "제우스는 하늘과 번개의 신이에요. 바다의 신은 제우스의 형제 포세이돈이에요."
      },
      en: {
        title: "Zeus",
        easy: "Zeus is the king of the gods in Greek myths. He lives on Mount Olympus and uses lightning bolts.",
        more: "Zeus rules the sky and the weather. When he is angry, he throws lightning and thunder booms. His special bird is the eagle.",
        quiz: "Zeus is the god of the sea.",
        why: "Zeus is the god of the sky and lightning. His brother Poseidon is the god of the sea."
      },
      image: "Painterly classical illustration of Zeus from Greek myth, a tall bearded god in white robes holding a glowing lightning bolt, standing on clouds with an eagle beside him, soft golden sky background, no text"
    },
    {
      id: "poseidon", set: "myth", emoji: "🔱", answer: true, cards: ["poseidon"],
      ko: {
        title: "포세이돈",
        easy: "포세이돈은 바다의 신이에요. 끝이 세 갈래로 갈라진 창, 삼지창을 들고 다녀요.",
        more: "포세이돈이 삼지창으로 땅을 내리치면 땅이 흔들리고 파도가 높이 일었대요. 포세이돈이 처음으로 말을 만들었다는 이야기도 있어요. 그래서 바다의 신이면서 말의 신이기도 해요.",
        quiz: "포세이돈의 창은 끝이 세 갈래예요.",
        why: "그 창을 '삼지창'이라고 해요. 세 갈래 끝으로 파도와 땅을 흔들었대요."
      },
      en: {
        title: "Poseidon",
        easy: "Poseidon is the god of the sea. He carries a trident, a spear with three points.",
        more: "When he hits the ground with his trident, the earth shakes and big waves rise. Some stories say he made the first horse. So he is the god of the sea and of horses.",
        quiz: "Poseidon's spear has three points.",
        why: "It is called a trident. With its three points, he shakes the waves and the land."
      },
      image: "Painterly classical illustration of Poseidon from Greek myth, a strong bearded sea god holding a golden trident, rising from gentle blue ocean waves, soft blue-green background, no text"
    },
    {
      id: "hermes", set: "myth", emoji: "👟", answer: true, cards: ["hermes"],
      ko: {
        title: "헤르메스",
        easy: "헤르메스는 신들의 소식을 전하는 심부름꾼 신이에요. 날개 달린 신발을 신고 바람보다 빠르게 날아다녀요.",
        more: "헤르메스는 아기 때부터 꾀가 아주 많았어요. 거북 등딱지에 줄을 매어 '리라'라는 악기를 처음 만들었대요. 그 리라를 형 아폴론에게 선물해서 아폴론은 멋진 음악가가 되었어요.",
        quiz: "헤르메스의 신발에는 날개가 달려 있어요.",
        why: "헤르메스는 날개 달린 신발로 하늘을 날아 신들의 소식을 전했어요."
      },
      en: {
        title: "Hermes",
        easy: "Hermes is the messenger of the gods. He wears shoes with wings and flies faster than the wind.",
        more: "Even as a baby, Hermes was very clever. He made the first lyre from a turtle shell. He gave it to his brother Apollo, and Apollo became a great musician.",
        quiz: "Hermes has wings on his shoes.",
        why: "Hermes flies with his winged shoes to carry messages for the gods."
      },
      image: "Painterly classical illustration of Hermes from Greek myth, a young smiling messenger god with a winged cap and winged sandals flying through a pale blue sky, soft clouds, no text"
    },
    {
      id: "apollo", set: "myth", emoji: "🎶", answer: true, cards: ["apollo"],
      ko: {
        title: "아폴론",
        easy: "아폴론은 빛과 음악의 신이에요. 아폴론이 리라를 연주하면 그 소리가 세상에서 가장 아름다웠대요.",
        more: "아폴론은 활을 아주 잘 쏘았고, 아픈 사람을 낫게 하는 신이기도 했어요. 사냥의 여신 아르테미스와는 쌍둥이 남매예요. 나중에는 태양의 신으로도 불리게 되었어요.",
        quiz: "아폴론과 아르테미스는 쌍둥이예요.",
        why: "아폴론과 아르테미스는 쌍둥이 남매예요. 둘 다 활을 아주 잘 쏘았어요."
      },
      en: {
        title: "Apollo",
        easy: "Apollo is the god of light and music. When he plays his lyre, it is the most beautiful sound in the world.",
        more: "Apollo is great with a bow and arrow, and he helps sick people get well. His twin sister is Artemis, the goddess of hunting. Later, people also called him the god of the sun.",
        quiz: "Apollo and Artemis are twins.",
        why: "Apollo and Artemis are twin brother and sister. Both are great with a bow."
      },
      image: "Painterly classical illustration of Apollo from Greek myth, a young god with golden curly hair and a laurel wreath playing a golden lyre, warm sunlight rays behind him, soft cream background, no text"
    },
    {
      id: "hades", set: "myth", emoji: "🗝️", answer: true, cards: ["hades"],
      ko: {
        title: "하데스",
        easy: "하데스는 땅속 세상을 다스리는 신이에요. 땅속 나라의 문은 머리가 셋 달린 개 케르베로스가 지켰대요.",
        more: "하데스에게는 쓰면 몸이 보이지 않게 되는 투구가 있었어요. 땅속에 묻힌 금과 보석도 모두 하데스의 것이라서 '부자 신'이라고도 불렸어요. 무섭게 보이지만 규칙을 아주 잘 지키는 공정한 신이었대요.",
        quiz: "하데스의 투구를 쓰면 몸이 보이지 않아요.",
        why: "하데스의 투구는 쓰는 사람을 투명하게 만들어 줬대요."
      },
      en: {
        title: "Hades",
        easy: "Hades rules the world under the ground. A dog with three heads, called Cerberus, guards his door.",
        more: "Hades has a helmet that makes him invisible. All the gold and gems under the ground belong to him, so people call him the rich god. He looks scary, but he is fair and keeps the rules.",
        quiz: "When Hades wears his helmet, no one can see him.",
        why: "The helmet of Hades makes the person wearing it invisible."
      },
      image: "Painterly classical illustration of Hades from Greek myth, a calm dark-haired god in deep purple robes holding an old key, glowing gems on a cave floor, soft dusky background, no text"
    },
    {
      id: "athena", set: "myth", emoji: "🦉", answer: true, cards: ["athena"],
      ko: {
        title: "아테나",
        easy: "아테나는 지혜의 여신이에요. 아테나 곁에는 늘 똑똑한 부엉이가 함께했대요.",
        more: "아테나는 포세이돈과 한 도시를 지키는 신 자리를 놓고 겨뤘어요. 포세이돈은 짠 바닷물 샘을, 아테나는 올리브 나무를 선물했지요. 사람들은 올리브 나무를 더 좋아했고, 그 도시의 이름은 '아테네'가 되었어요.",
        quiz: "아테나는 사람들에게 올리브 나무를 선물했어요.",
        why: "올리브 나무는 열매도 기름도 주어서 사람들이 아주 좋아했어요. 그래서 아테나가 이겼어요."
      },
      en: {
        title: "Athena",
        easy: "Athena is the goddess of wisdom. A clever owl is always with her.",
        more: "Athena and Poseidon both wanted to protect one city. Poseidon gave a spring of salty water, and Athena gave an olive tree. The people liked the olive tree more, so the city was named Athens.",
        quiz: "Athena gave people an olive tree.",
        why: "The olive tree gave fruit and oil, so people loved it, and Athena won."
      },
      image: "Painterly classical illustration of Athena from Greek myth, a wise goddess with a crested helmet and a round shield, an owl on her shoulder, standing beside a young olive tree, soft light background, no text"
    },
    {
      id: "artemis", set: "myth", emoji: "🏹", answer: false, cards: ["artemis"],
      ko: {
        title: "아르테미스",
        easy: "아르테미스는 사냥과 숲의 여신이에요. 은빛 활을 들고 숲속 동물들과 함께 지냈대요.",
        more: "아르테미스는 동물과 어린아이들을 지켜 주는 여신이기도 했어요. 밤하늘의 달과도 관계가 깊어요. 빛과 음악의 신 아폴론과는 쌍둥이 남매예요.",
        quiz: "아르테미스는 바다의 여신이에요.",
        why: "아르테미스는 숲과 사냥의 여신이에요. 숲속 동물들을 지켜 줬어요."
      },
      en: {
        title: "Artemis",
        easy: "Artemis is the goddess of hunting and forests. She has a silver bow and lives with the forest animals.",
        more: "Artemis also takes care of animals and young children. She is close to the moon at night. Her twin brother is Apollo.",
        quiz: "Artemis is the goddess of the sea.",
        why: "Artemis is the goddess of forests and hunting. She protects the forest animals."
      },
      image: "Painterly classical illustration of Artemis from Greek myth, a young huntress goddess with a silver bow, a deer standing calmly beside her in a moonlit forest clearing, soft silver-blue background, no text"
    },
    {
      id: "prometheus", set: "myth", emoji: "🕯️", answer: true, cards: ["prometheus"],
      ko: {
        title: "프로메테우스",
        easy: "프로메테우스는 사람들을 무척 아낀 거인 신이에요. 신들만 쓰던 불을 몰래 가져다 사람들에게 주었대요.",
        more: "불이 생기자 사람들은 추위를 이기고, 음식을 익히고, 도구도 만들 수 있게 되었어요. 하지만 제우스는 허락 없이 불을 준 프로메테우스에게 크게 화를 내며 벌을 주었어요. 오랜 시간이 지나 영웅 헤라클레스가 그를 풀어 주었대요.",
        quiz: "프로메테우스는 사람들에게 불을 가져다주었어요.",
        why: "프로메테우스는 사람들을 아껴서 신들의 불을 몰래 가져다주었어요."
      },
      en: {
        title: "Prometheus",
        easy: "Prometheus is a giant, called a Titan, who loves people very much. He takes fire from the gods and gives it to people.",
        more: "With fire, people can stay warm, cook food and make tools. But Zeus is very angry and punishes him. Many years later, the hero Heracles sets him free.",
        quiz: "Prometheus brought fire to people.",
        why: "Prometheus loved people, so he secretly brought them fire from the gods."
      },
      image: "Painterly classical illustration of Prometheus from Greek myth, a kind giant Titan carefully carrying a small glowing flame in his hands down a rocky mountain path, warm orange glow, soft dusk background, no text"
    },
    {
      id: "orpheus", set: "myth", emoji: "🎼", answer: false, cards: ["orpheus"],
      ko: {
        title: "오르페우스",
        easy: "오르페우스는 세상에서 노래를 가장 잘하는 음악가였어요. 그가 리라를 켜면 동물이 모여들고 나무와 돌까지 귀를 기울였대요.",
        more: "오르페우스는 영웅들과 함께 아르고호라는 배를 타고 모험을 떠났어요. 바다에서 노래로 뱃사람을 홀리는 세이렌을 만났을 때, 오르페우스는 더 아름다운 음악을 연주했어요. 덕분에 친구들은 세이렌에게 홀리지 않고 무사히 지나갈 수 있었어요.",
        quiz: "오르페우스는 힘이 가장 센 영웅이에요.",
        why: "오르페우스는 음악으로 친구들을 지킨 영웅이에요. 가장 힘센 영웅은 헤라클레스예요."
      },
      en: {
        title: "Orpheus",
        easy: "Orpheus is the best singer in the world. When he plays his lyre, animals come close, and even trees and rocks listen.",
        more: "Orpheus sails on a ship called the Argo with other heroes. The Sirens sing to trick sailors. Orpheus plays even more beautiful music, so his friends sail past safely.",
        quiz: "Orpheus is the strongest hero.",
        why: "Orpheus protects his friends with music. The strongest hero is Heracles."
      },
      image: "Painterly classical illustration of Orpheus from Greek myth, a gentle young musician playing a lyre on a rock, a fox and a rabbit sitting nearby listening, soft green background, no text"
    },
    {
      id: "heracles", set: "myth", emoji: "💪", answer: true, cards: ["heracles", "hydra", "cerberus"],
      ko: {
        title: "헤라클레스",
        easy: "헤라클레스는 그리스 신화에서 가장 힘이 센 영웅이에요. 아주 어려운 일 열두 가지를 모두 해냈대요.",
        more: "헤라클레스는 무서운 사자를 맨손으로 이기고, 머리가 여러 개인 괴물 히드라도 물리쳤어요. 땅속 나라의 문지기 개 케르베로스를 데려오기도 했지요. 사람들은 이 이야기를 '헤라클레스의 열두 과업'이라고 불러요.",
        quiz: "헤라클레스는 어려운 일 열두 가지를 해냈어요.",
        why: "헤라클레스는 사자, 히드라, 케르베로스까지, 열두 가지 과업을 모두 해냈어요."
      },
      en: {
        title: "Heracles",
        easy: "Heracles is the strongest hero in Greek myths. He does twelve very hard jobs.",
        more: "He beats a fierce lion with his bare hands and defeats the many-headed monster Hydra. He even brings back Cerberus, the three-headed dog. These are called the Twelve Labors of Heracles.",
        quiz: "Heracles did twelve hard jobs.",
        why: "Heracles finished all twelve labors, from the lion to the Hydra and Cerberus."
      },
      image: "Painterly classical illustration of Heracles from Greek myth, a strong friendly hero wearing a lion-skin cloak and holding a wooden club, standing proudly on a hill, soft warm background, no text"
    },
    {
      id: "perseus", set: "myth", emoji: "🛡️", answer: false, cards: ["perseus", "medusa"],
      ko: {
        title: "페르세우스",
        easy: "페르세우스는 무서운 괴물 메두사를 물리친 영웅이에요. 메두사의 눈을 보면 돌이 되기 때문에, 반짝이는 방패에 비친 모습만 보며 다가갔대요.",
        more: "신들은 페르세우스를 도와주었어요. 헤르메스는 날개 달린 신발을, 아테나는 거울처럼 반짝이는 방패를 빌려주었지요. 페르세우스는 돌아오는 길에 바다 괴물에게서 공주를 구해 내기도 했어요.",
        quiz: "페르세우스는 메두사를 똑바로 쳐다보며 싸웠어요.",
        why: "메두사를 똑바로 보면 돌이 돼요. 그래서 방패에 비친 모습만 보았어요."
      },
      en: {
        title: "Perseus",
        easy: "Perseus is the hero who beats the monster Medusa. Anyone who looks at Medusa turns to stone, so he looks only at her reflection in his shiny shield.",
        more: "The gods help Perseus. Hermes gives him winged shoes, and Athena gives him a shield that shines like a mirror. On his way home, he also saves a princess from a sea monster.",
        quiz: "Perseus looked straight at Medusa while he fought.",
        why: "Looking at Medusa turns you to stone, so he only looked at her in his shield."
      },
      image: "Painterly classical illustration of Perseus from Greek myth, a young hero with winged sandals holding a polished mirror-like bronze shield, flying over a calm sea, soft sky background, no text"
    },
    {
      id: "odysseus", set: "myth", emoji: "⛵", answer: true, cards: ["odysseus", "polyphemus"],
      ko: {
        title: "오디세우스",
        easy: "오디세우스는 꾀가 가장 많은 영웅이에요. 커다란 나무 말 속에 군인들을 숨기는 꾀를 내서 오랜 전쟁을 끝냈대요.",
        more: "집으로 돌아가는 길에는 외눈박이 거인 폴리페모스에게 붙잡혔어요. 오디세우스는 자기 이름이 '아무도 아니'라고 말해 두었지요. 거인이 '아무도 아니가 나를 속였어!' 하고 외치자 아무도 도우러 오지 않았고, 오디세우스와 친구들은 양의 배에 매달려 동굴을 빠져나왔어요.",
        quiz: "오디세우스는 거인에게 자기 이름을 '아무도 아니'라고 말했어요.",
        why: "거인이 '아무도 아니가 나를 속였어!' 하고 외쳐도 아무도 오지 않았어요. 오디세우스의 꾀였어요."
      },
      en: {
        title: "Odysseus",
        easy: "Odysseus is the cleverest hero. He hides soldiers inside a big wooden horse and ends a long war.",
        more: "On the way home, the one-eyed giant Polyphemus catches him. Odysseus says his name is \"Nobody.\" The giant shouts, \"Nobody tricked me!\" so no one comes to help, and Odysseus and his friends escape by holding on under the sheep.",
        quiz: "Odysseus told the giant his name was \"Nobody.\"",
        why: "The giant shouted, \"Nobody tricked me!\" so no one came. It was Odysseus's clever trick."
      },
      image: "Painterly classical illustration of Odysseus from Greek myth, a clever bearded sailor hero standing at the bow of a small Greek sailing ship with a white sail on a blue sea, soft background, no text"
    },
    {
      id: "theseus", set: "myth", emoji: "🧶", answer: true, cards: ["theseus", "minotaur"],
      ko: {
        title: "테세우스",
        easy: "테세우스는 미로 속 괴물 미노타우로스를 물리친 영웅이에요. 길을 잃지 않으려고 실타래를 풀면서 미로 안으로 들어갔대요.",
        more: "미노타우로스는 머리는 황소, 몸은 사람인 괴물이에요. 한번 들어가면 아무도 나오지 못한다는 미로 '라비린토스'에 살았지요. 테세우스는 공주 아리아드네가 준 실을 따라 무사히 미로를 빠져나왔어요.",
        quiz: "테세우스는 실을 따라 미로를 빠져나왔어요.",
        why: "들어갈 때 풀어 둔 실을 따라가면 들어온 길로 그대로 나올 수 있어요."
      },
      en: {
        title: "Theseus",
        easy: "Theseus is the hero who beats the Minotaur in a maze. He unrolls a ball of string as he goes in, so he will not get lost.",
        more: "The Minotaur has the head of a bull and the body of a man. It lives in the Labyrinth, a maze that nobody can get out of. Theseus follows the string from Princess Ariadne and gets out safely.",
        quiz: "Theseus followed the string to get out of the maze.",
        why: "If you follow the string you unrolled, you can go back out the same way you came in."
      },
      image: "Painterly classical illustration of Theseus from Greek myth, a young hero holding a glowing ball of red string at the entrance of a stone maze, soft warm light, simple background, no text"
    },
    {
      id: "achilles", set: "myth", emoji: "🦶", answer: false, cards: ["achilles"],
      ko: {
        title: "아킬레우스",
        easy: "아킬레우스는 트로이 전쟁에서 가장 용감하고 빠른 영웅이었어요. 그런데 딱 한 군데, 발뒤꿈치가 약점이었대요.",
        more: "아킬레우스의 엄마는 아기 아킬레우스를 신비한 강물에 담가서 어떤 무기에도 다치지 않게 했어요. 그때 손으로 잡고 있던 발뒤꿈치만 강물에 젖지 않았지요. 그래서 지금도 발뒤꿈치 위의 힘줄을 '아킬레스건'이라고 불러요.",
        quiz: "아킬레우스의 약점은 머리카락이었어요.",
        why: "아킬레우스의 약점은 발뒤꿈치예요. 엄마가 잡고 있던 곳만 강물에 젖지 않았거든요."
      },
      en: {
        title: "Achilles",
        easy: "Achilles is the bravest and fastest hero in the Trojan War. But he has one weak spot: his heel.",
        more: "His mother dips baby Achilles into a magic river so no weapon can hurt him. But she holds him by the heel, so that spot stays dry. Today, the strong cord above your heel is called the Achilles tendon.",
        quiz: "Achilles' weak spot was his hair.",
        why: "His weak spot was his heel. That was the only part that did not touch the river."
      },
      image: "Painterly classical illustration of Achilles from Greek myth, a brave young warrior in bronze armor with a crested helmet and a round shield, standing ready, soft golden background, no text"
    },
    {
      id: "atalanta", set: "myth", emoji: "🏃‍♀️", answer: false, cards: ["atalanta"],
      ko: {
        title: "아탈란테",
        easy: "아탈란테는 누구보다 빨리 달리는 여자 영웅이에요. 아기 때 숲에서 엄마 곰이 돌봐 주며 키웠대요.",
        more: "아탈란테는 활 솜씨도 뛰어났어요. 커다란 멧돼지가 마을을 망가뜨리자 여러 영웅이 사냥에 나섰는데, 가장 먼저 멧돼지를 맞힌 사람이 바로 아탈란테였어요. 영웅들은 모두 아탈란테의 용기를 칭찬했어요.",
        quiz: "아탈란테는 달리기가 아주 느렸어요.",
        why: "아탈란테는 누구보다 빨리 달리는 영웅이에요. 활 솜씨도 최고였어요."
      },
      en: {
        title: "Atalanta",
        easy: "Atalanta is a hero who runs faster than anyone. When she was a baby, a mother bear took care of her in the forest.",
        more: "Atalanta is also great with a bow. When a huge wild boar hurts a town, many heroes go to hunt it. Atalanta is the first to hit it, and all the heroes praise her courage.",
        quiz: "Atalanta was a very slow runner.",
        why: "Atalanta runs faster than anyone, and she is great with a bow too."
      },
      image: "Painterly classical illustration of Atalanta from Greek myth, a young heroine running swiftly along a forest path with a bow on her back, soft green background, no text"
    },
    {
      id: "midas", set: "myth", emoji: "👑", answer: false, cards: ["midas"],
      ko: {
        title: "미다스 왕",
        easy: "미다스 왕은 만지는 것마다 금으로 변하게 해 달라는 소원을 빌었어요. 소원은 이루어졌지만, 빵도 물도 금이 되어 아무것도 먹을 수 없었대요.",
        more: "미다스 왕은 금보다 소중한 것이 많다는 걸 깨닫고 소원을 거두어 달라고 빌었어요. 신의 말대로 강물에 손을 씻자 황금 손의 힘이 사라졌지요. 그 뒤로 그 강의 모래가 금빛으로 반짝였다는 이야기가 전해져요.",
        quiz: "미다스 왕은 황금 손 덕분에 맛있게 밥을 먹었어요.",
        why: "음식까지 금으로 변해서 먹을 수 없었어요. 그래서 금보다 소중한 것이 있다는 걸 알았어요."
      },
      en: {
        title: "King Midas",
        easy: "King Midas wishes that everything he touches turns to gold. His wish comes true, but his bread and water turn to gold too, so he cannot eat.",
        more: "Midas learns that many things are better than gold, and he asks to take back his wish. He washes his hands in a river, and the golden touch goes away. People say the sand in that river shines like gold.",
        quiz: "King Midas enjoyed tasty meals with his golden touch.",
        why: "His food turned to gold, so he could not eat. He learned some things are better than gold."
      },
      image: "Painterly classical illustration of King Midas from Greek myth, a surprised king with a crown holding a loaf of bread that is turning to shiny gold, soft warm background, no text"
    },
    {
      id: "sphinx", set: "myth", emoji: "🦁", answer: true, cards: ["sphinx"],
      ko: {
        title: "스핑크스의 수수께끼",
        easy: "스핑크스는 사자의 몸에 사람의 얼굴, 독수리 날개를 가진 신화 속 동물이에요. 길목에 앉아 지나가는 사람에게 수수께끼를 냈대요.",
        more: "수수께끼는 이랬어요. '아침에는 네 발, 낮에는 두 발, 저녁에는 세 발로 걷는 것은 무엇일까?' 정답은 사람이에요. 아기 때는 기어 다니고, 자라서는 두 발로 걷고, 할머니 할아버지가 되면 지팡이를 짚으니까요.",
        quiz: "스핑크스 수수께끼의 정답은 '사람'이에요.",
        why: "아기는 네 발로 기고, 어른은 두 발로 걷고, 할머니 할아버지는 지팡이까지 세 발로 걸어요."
      },
      en: {
        title: "The Riddle of the Sphinx",
        easy: "The Sphinx has the body of a lion, the face of a person and the wings of an eagle. It sits by the road and asks travelers a riddle.",
        more: "The riddle is: \"What walks on four legs in the morning, two legs at noon and three legs in the evening?\" The answer is a person! A baby crawls, a grown-up walks, and an older person uses a walking stick.",
        quiz: "The answer to the Sphinx's riddle is \"a person.\"",
        why: "A baby crawls on four, a grown-up walks on two, and an older person walks with a stick, like three."
      },
      image: "Painterly classical illustration of a friendly Sphinx from Greek myth, a lion body with feathered eagle wings and a calm face, sitting on a rock beside a quiet road, soft sandy background, no text"
    }
  ];

  function normalize(item) {
    return {
      id: item.id,
      set: item.set,
      emoji: item.emoji,
      title: { ko: item.ko.title, en: item.en.title },
      body: {
        ko: { easy: item.ko.easy, more: item.ko.more },
        en: { easy: item.en.easy, more: item.en.more }
      },
      quiz: {
        ko: item.ko.quiz,
        en: item.en.quiz,
        answer: item.answer,
        why: { ko: item.ko.why, en: item.en.why }
      },
      image: item.image,
      cards: item.cards ? item.cards.slice() : []
    };
  }

  var cards = raw.map(normalize);

  function byId(id) {
    for (var i = 0; i < cards.length; i++) if (cards[i].id === id) return cards[i];
    return null;
  }

  // 소리 파일(wonder/ 기준). 테스트와 화면, 소리 만들기 스크립트가 같은 규칙을 쓴다.
  // 같은 이름의 mp3 를 새 소리로 덮어쓰면 AUDIO_REV 를 올리고 sw.js 목록의 ?v= 도 같이 올린다(MEDIA_REVISION 은 그대로).
  var AUDIO_REV = 1;
  function audioFile(id, lang) { return "audio/" + id + "-" + (lang === "en" ? "en" : "ko") + ".mp3"; }
  function audioPath(id, lang) { return audioFile(id, lang) + "?v=" + AUDIO_REV; }
  var ART_REV = 1;
  function artFile(id) { return "art/" + id + ".webp"; }
  function artPath(id) { return artFile(id) + "?v=" + ART_REV; }
  // 소리로 읽는 글: 제목 + 쉬운 부분 + 더 알아보기.
  function narration(card, lang) {
    var l = lang === "en" ? "en" : "ko";
    return [card.title[l], card.body[l].easy, card.body[l].more].join("\n");
  }

  return { version: 1, sets: sets, cards: cards, byId: byId, AUDIO_REV: AUDIO_REV, ART_REV: ART_REV, artFile: artFile, audioFile: audioFile, audioPath: audioPath, artPath: artPath, narration: narration };
});
