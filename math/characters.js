/* 매일 수학 10분 — 수학놀이터 친구들 (이름 + 그림 배지)
   이름·그림 모두 우리 것이다(우리 집 강아지 넷과 직접 지은 친구들).
   id 는 아이들이 이미 모은 기록과 이어져 있어 예전 값을 그대로 쓴다. */
(function (root) {
  "use strict";
  const CHARACTERS = [
    { id: "cinnamoroll", name: "구름이", from: "하늘 마을", color: "#7db9e8", bg: "#eaf4fc", art: "cloud", say: ["구름처럼 폭신하게 맞았어!", "구름이가 박수 쳐요!"] },
    { id: "mymelody", name: "살구토끼", from: "하늘 마을", color: "#f28cb1", bg: "#fdeff4", art: "rabbit", say: ["살구토끼가 좋아해요!", "리본처럼 예쁘게 풀었어!"] },
    { id: "kuromi", name: "로니", from: "우리 집 강아지", color: "#7c5cbf", bg: "#f1ecfa", art: "ronnie", say: ["로니가 신나서 뱅글뱅글 달려요!", "멍! 빠르게 맞혔어!"] },
    { id: "kitty", name: "도우", from: "우리 집 강아지", color: "#e53e3e", bg: "#fdeaea", art: "dough", say: ["도우가 꼬리를 흔들어요!", "정확해요, 대단해!"] },
    { id: "pompompurin", name: "체다", from: "우리 집 강아지", color: "#d69e2e", bg: "#fdf6e3", art: "cheddar", say: ["체다가 폭 안겨요!", "폭신폭신 부드럽게 정답!"] },
    { id: "heartsping", name: "하트콩", from: "콩콩 요정", color: "#f56565", bg: "#fdecec", art: "heartbean", say: ["두근두근! 사랑스러운 정답!", "하트콩이 하트를 보내요!"] },
    { id: "laraping", name: "노래콩", from: "콩콩 요정", color: "#805ad5", bg: "#f0eafb", art: "songbean", say: ["랄라~ 노래처럼 맞았어!", "노래콩이 춤춰요!"] },
    { id: "baroping", name: "번개콩", from: "콩콩 요정", color: "#3182ce", bg: "#e8f1fb", art: "boltbean", say: ["번쩍 맞혔다!", "번쩍! 정확해요!"] },
    { id: "azaping", name: "으쌰콩", from: "콩콩 요정", color: "#dd6b20", bg: "#fdeee3", art: "mightybean", say: ["으쌰으쌰! 해냈어!", "힘이 넘치는 정답!"] },
    { id: "haping", name: "방글콩", from: "콩콩 요정", color: "#f6ad55", bg: "#fff3e0", art: "smilebean", say: ["방글방글 환하게 정답!", "웃음이 번져요!"] },
    { id: "kikiping", name: "반짝콩", from: "콩콩 요정", color: "#ed64a6", bg: "#fde8f2", art: "sparkbean", say: ["반짝이는 정답!", "반짝콩이 깜짝 놀랐어요!"] },
    { id: "keroppi", name: "폴짝이", from: "연못 마을", color: "#48bb78", bg: "#e8f7ee", art: "frog", say: ["개굴! 딱 맞았어!", "폴짝이가 폴짝 뛰어요!"] },
    { id: "pochacco", name: "올리브", from: "우리 집 강아지", color: "#4a5568", bg: "#edf2f7", art: "olive", say: ["올리브가 살며시 다가와요!", "발자국처럼 또렷한 정답!"] },
    { id: "gudetama", name: "톡톡달걀", from: "연못 마을", color: "#ecc94b", bg: "#fdf8e1", art: "egg", say: ["톡톡! 껍데기를 깨고 정답!", "톡톡달걀이 신나게 달려요!"] },
    { id: "badtzmaru", name: "펭글이", from: "연못 마을", color: "#2d3748", bg: "#e9ecf2", art: "penguin", say: ["뒤뚱뒤뚱, 정답까지 왔어!", "펭글이가 날개로 박수 쳐요!"] },
    { id: "cinderella", name: "구두냥이", from: "숲과 바다", color: "#4299e1", bg: "#e9f2fc", art: "cat", say: ["새 구두처럼 딱 맞았어!", "구두냥이가 또각또각 춤춰요!"] },
    { id: "rapunzel", name: "햇살사자", from: "숲과 바다", color: "#d69e2e", bg: "#fdf6e3", art: "lion", say: ["햇살처럼 반짝이는 정답!", "햇살사자가 손뼉 쳐요!"] },
    { id: "elsa", name: "눈꽃여우", from: "숲과 바다", color: "#63b3ed", bg: "#eaf3fb", art: "fox", say: ["눈꽃처럼 완벽해!", "눈꽃여우가 감탄해요!"] },
    { id: "ariel", name: "진주거북", from: "숲과 바다", color: "#38b2ac", bg: "#e6f6f5", art: "turtle", say: ["바다처럼 시원한 정답!", "진주거북이 노래해요!"] },
    { id: "belle", name: "장미도치", from: "숲과 바다", color: "#ecc94b", bg: "#fdf8e1", art: "hedgehog", say: ["책 읽던 장미도치도 감탄!", "장미처럼 근사한 정답!"] },
    { id: "snowwhite", name: "사과곰", from: "숲과 바다", color: "#e53e3e", bg: "#fdeaea", art: "bear", say: ["사과처럼 새빨간 정답!", "사과곰이 기뻐해요!"] },
    { id: "moana", name: "수달선장", from: "숲과 바다", color: "#2b6cb0", bg: "#e8f0fa", art: "otter", say: ["파도를 넘었어!", "수달선장이 응원해요!"] }
  ];
  // 단계별 길잡이 친구 (지도 정거장)
  const LEVEL_GUIDE = { 1: "cinnamoroll", 2: "mymelody", 3: "heartsping", 4: "laraping", 5: "kitty", 6: "pompompurin", 7: "cinderella", 8: "rapunzel", 9: "elsa", 10: "baroping", 11: "ariel", 12: "moana",
    13: "kuromi", 14: "keroppi", 15: "pochacco", 16: "belle", 17: "azaping", 18: "snowwhite", 19: "kikiping" };

  function byId(id) { return CHARACTERS.find(function (c) { return c.id === id; }) || CHARACTERS[0]; }
  function guideFor(level) { return byId(LEVEL_GUIDE[level] || "cinnamoroll"); }
  // 날짜별 스티커: 날짜를 섞어 22명이 골고루 나오게
  function stickerFor(dateStr) {
    let h = 7; for (let i = 0; i < dateStr.length; i++) h = (h * 31 + dateStr.charCodeAt(i)) % 1000003;
    return CHARACTERS[h % CHARACTERS.length];
  }

  // 배지 = 친구 바탕색 동그라미 위에 친구 그림(assets/friends/<art>-v1.webp)
  function badge(c, size) {
    const s = size || 56;
    return '<span class="b3d" style="width:' + s + 'px;height:' + s + 'px;background-color:' + c.bg + ';background-image:url(assets/friends/' + c.art + '-v1.webp)" role="img" aria-label="' + c.name + '"></span>';
  }
  function praise(c, rng) { const r = (rng || Math.random)(); return c.say[Math.floor(r * c.say.length)]; }

  // 단계를 마치면 열리는 길잡이 이야기 (우리가 쓴 짧은 글)
  const STORIES = {
    cinnamoroll: "구름 위에서 점을 세던 구름이가 말했어요. \"5까지는 이제 눈 감고도 알겠지? 다음 친구가 기다려!\"",
    mymelody: "살구토끼가 리본을 고쳐 매며 말했어요. \"9까지 모으고 가르기, 정말 예쁘게 해냈어. 하트콩에게 가 보자!\"",
    heartsping: "하트콩이 하트를 뿅 날렸어요. \"더하기 빼기가 이렇게 재밌을 줄이야! 이제 10을 만들러 가자!\"",
    laraping: "노래콩이 노래했어요. \"10을 만드는 친구는 계산의 마법사~ 도우가 100까지의 수 나라에서 기다려!\"",
    kitty: "도우가 앞발을 흔들며 말했어요. \"100까지의 수를 모두 알았구나! 체다가 다음 계단에서 기다려.\"",
    pompompurin: "체다가 아끼던 공을 내밀며 말했어요. \"십몇도 세 수 계산도 척척! 이제 진짜 두 자리 수 성으로 가는 거야.\"",
    cinderella: "구두냥이가 새 구두를 신고 말했어요. \"두 자리 수도 이제 친구네! 햇살사자의 언덕이 보여!\"",
    rapunzel: "햇살사자가 갈기를 반짝이며 말했어요. \"몇십끼리, 두 자리끼리도 거뜬! 다음은 눈꽃여우의 겨울 나라야.\"",
    elsa: "눈꽃여우가 눈꽃을 뿌리며 말했어요. \"10을 만들어 더하기, 받아올림의 마법을 배웠구나. 번개콩이 번쩍이며 기다려!\"",
    baroping: "번개콩이 번쩍 나타나 말했어요. \"받아내림까지 번쩍번쩍! 1학년 수학은 완전히 네 거야. 진주거북의 바다로 가자!\"",
    ariel: "진주거북이 파도 위에서 노래했어요. \"두 자리 받아올림도 해냈구나. 수달선장이 마지막 섬에서 기다려!\"",
    moana: "수달선장이 바다 너머를 가리키며 말했어요. \"2학년 수학까지 다 왔어. 너는 이제 어디든 갈 수 있는 항해사야!\"",
    kuromi: "로니가 뱅글뱅글 달리며 말했어요. \"2단부터 5단까지 척척이네! 폴짝이가 6단 연못에서 기다려.\"",
    keroppi: "폴짝이가 연잎 위에서 폴짝 뛰었어요. \"9단까지 다 외웠구나, 개굴! 올리브가 세 자리 수 운동장으로 부르고 있어.\"",
    pochacco: "올리브가 간식을 먹다 말고 말했어요. \"세 자리 수 더하기 빼기도 거뜬! 장미도치가 똑같이 나누는 법을 알려 줄 거야.\"",
    belle: "장미도치가 책을 덮으며 말했어요. \"나눗셈은 곱셈을 거꾸로 생각하는 거였지. 으쌰콩이 더 큰 곱셈을 들고 기다려!\"",
    azaping: "으쌰콩이 주먹을 불끈 쥐었어요. \"두 자리 곱하기 한 자리, 으쌰으쌰 해냈어! 사과곰에게 나머지 이야기를 들으러 가자.\"",
    snowwhite: "사과곰이 사과 바구니를 나누며 말했어요. \"몫과 나머지, 자릿값까지 알았구나. 반짝콩이 분수와 큰 수를 준비했대.\"",
    kikiping: "반짝콩이 깜짝 놀라 말했어요. \"분수도 큰 수도 다 알다니! 3학년 수학 산을 넘었어. 정말 멋진 탐험가야!\""
  };
  function storyFor(level) { const g = guideFor(level); return STORIES[g.id] || ""; }

  // 오늘의 뽑기: 캡슐 3개에 서로 다른 친구. 아직 못 만난 친구가 3배 자주 들어간다.
  function pickCapsules(collectedIds, rng) {
    rng = rng || Math.random;
    const have = {}; (collectedIds || []).forEach(function (id) { have[id] = true; });
    const pool = CHARACTERS.slice(), out = [];
    while (out.length < 3 && pool.length) {
      const weights = pool.map(function (c) { return have[c.id] ? 1 : 3; });
      const total = weights.reduce(function (s, w) { return s + w; }, 0);
      let draw = rng() * total, idx = 0;
      for (let i = 0; i < pool.length; i++) { draw -= weights[i]; if (draw < 0) { idx = i; break; } }
      out.push(pool.splice(idx, 1)[0]);
    }
    return out;
  }
  // 희귀도: 0 보통 70% · 1 반짝 25% · 2 금빛 5%. min 으로 하한(보물상자용)
  const RARITY = ["보통", "반짝", "금빛"];
  function rollRarity(rng, min) {
    const r = (rng || Math.random)();
    const rolled = r < 0.05 ? 2 : r < 0.30 ? 1 : 0;
    return Math.max(rolled, min || 0);
  }

  const api = { CHARACTERS: CHARACTERS, LEVEL_GUIDE: LEVEL_GUIDE, RARITY: RARITY, byId: byId, guideFor: guideFor, stickerFor: stickerFor, badge: badge, praise: praise, storyFor: storyFor, pickCapsules: pickCapsules, rollRarity: rollRarity };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.MathFriends = api;
})(typeof window !== "undefined" ? window : globalThis);
