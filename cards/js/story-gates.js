(function () {
  "use strict";

  // 카드 → 필살기 관문(에피소드 id). 문제는 이 관문의 내용만 묻는다.
  // 2026-12-11: 이야기 극장(story/)을 없애고 그리스 신화 카드는 궁금해요 카드(wonder/)로 관문을 옮겼다.
  //   "wonder:<궁금해요 카드 id>" — 그 궁금해요 카드를 읽고 OX 퀴즈를 맞혀야 관문이 열리고, 대결 중 같은 OX 문제를 푼다.
  //   OPEN_GATE_CARDS — 옛 이야기 극장 동화가 관문이던 카드. 이제 관문 없이 필살기가 처음부터 열려 있다.
  // legend:/family:/game: 관문은 그대로다.
  const WONDER_GATES = Object.freeze({
    zeus: "zeus",
    poseidon: "poseidon",
    hermes: "hermes",
    apollo: "apollo",
    hades: "hades",
    athena: "athena",
    artemis: "artemis",
    prometheus: "prometheus",
    orpheus: "orpheus",
    heracles: "heracles",
    hydra: "heracles",
    cerberus: "heracles",
    perseus: "perseus",
    medusa: "perseus",
    odysseus: "odysseus",
    polyphemus: "odysseus",
    theseus: "theseus",
    minotaur: "theseus",
    achilles: "achilles",
    atalanta: "atalanta",
    midas: "midas",
    sphinx: "sphinx"
  });
  const OPEN_GATE_CARDS = Object.freeze([
    "honggildong", "jack", "threepigs", "cinderella", "tortoisehare", "redhood", "pinocchio",
    "fairygodmother", "genie", "snowqueen", "mermaid", "wolf", "tiger", "arthur", "bremen",
    "witch", "beanstalkgiant", "sunwukong"
  ]);

  const cardStories = {
    jaewing: "legend:jaewing",
    taeppul: "legend:taeppul",
    chanppul: "legend:chanppul",
    geonppul: "legend:geonppul",
    sejong: "legend:sejong",
    jangyeongsil: "legend:jangyeongsil",
    heojun: "legend:heojun",
    shinsaimdang: "legend:shinsaimdang",
    jeongyakyong: "legend:jeongyakyong",
    kimhongdo: "legend:kimhongdo",
    yugwansun: "legend:yugwansun",
    kimgu: "legend:kimgu",
    sseugumi: "legend:sseugumi",
    guanyu: "game:sanguo/hulao",
    zhangfei: "game:sanguo/changban",
    zhaoyun: "game:sanguo/changban",
    zhugeliang: "game:sanguo/chushi",
    caocao: "game:sanguo/guandu",
    simayi: "game:sanguo/chushi",
    nezha: "game:sanguo/heavenpalace",
    erlangshen: "game:sanguo/heavenpalace",
    wumawang: "game:sanguo/flamemountain",
    honghaier: "game:sanguo/huoyundong",
    baigujing: "game:sanguo/baihuling",
    jaei: "family:jaei",
    taeo: "family:taeo",
    appa: "family:appa",
    eomma: "family:eomma",
    yunchan: "family:yunchan",
    yungeon: "family:yungeon",
    yisunshin: "legend:yisunshin",
    euljimundeok: "legend:euljimundeok",
    ganggamchan: "legend:ganggamchan",
    kwonyul: "legend:kwonyul",
    sherlockholmes: "legend:sherlockholmes",
    doctorwatson: "legend:doctorwatson",
    arsenelupin: "legend:arsenelupin",
    moriarty: "legend:moriarty",
    gearwing: "legend:gearwing",
    starshield: "legend:starshield",
    thunderguard: "legend:thunderguard",
    redknot: "legend:redknot",
    walllizard: "legend:walllizard",
    neonjumper: "legend:neonjumper",
    moonmoth: "legend:moonmoth",
    ppungdetective: "legend:ppungdetective",
    circe: "game:odyssey/circe",
    siren: "game:odyssey/sirens",
    scylla: "game:odyssey/scylla",
    helios: "game:odyssey/helios"
  };
  Object.keys(WONDER_GATES).forEach(function (cardId) {
    cardStories[cardId] = "wonder:" + WONDER_GATES[cardId];
  });
  Object.freeze(cardStories);

  function question(id, cardId, prompt, choices, correctChoiceId, refs) {
    return {
      id: id,
      cardId: cardId,
      storyId: cardStories[cardId],
      prompt: prompt,
      choices: choices.map(function (choice) {
        return { id: choice[0], text: choice[1] };
      }),
      correctChoiceId: correctChoiceId,
      source: { kind: "local_metadata", refs: refs }
    };
  }

  // 이야기 극장(story/) 오디오 문항 은행은 2026-12-11에 궁금해요 카드(wonder/)로 바뀌며 빠졌다(git 기록에 남아 있음).
  const all = [];

  // 동양 확장: 게임 전장 문항 55개(손오공은 옛 이야기 극장 관문이라 2026-12-11부터 관문 없음).
  // 실제 전장의 mission/lesson/scene_intro/real/fiction만 묻고, 새 오디오가 있는 것처럼 꾸미지 않는다.
  const eastQuestionSets = {
    guanyu: [
      ["flags", "호로관 전투에서 되찾아야 하는 것은 무엇인가요?", [["flags", "연합군 깃발"], ["fans", "부채"], ["peaches", "복숭아"]], "flags", "sanguo/data/gamedata.json#ACTION_STAGES.hulao.mission"],
      ["count", "호로관에서 되찾아야 하는 깃발은 모두 몇 개인가요?", [["two", "두 개"], ["four", "네 개"], ["eight", "여덟 개"]], "four", "sanguo/data/gamedata.json#ACTION_STAGES.hulao.required"],
      ["boss", "호로관을 지키는 동탁군의 선봉은 누구인가요?", [["huaxiong", "화웅"], ["simayi", "사마의"], ["wumawang", "우마왕"]], "huaxiong", "sanguo/data/gamedata.json#ACTION_STAGES.hulao.bossName"],
      ["alliance", "반동탁연합이 힘을 합치기 어려웠던 까닭은 무엇인가요?", [["different", "서로 생각이 달랐기 때문에"], ["sleep", "모두 잠들었기 때문에"], ["rain", "비가 왔기 때문에"]], "different", "sanguo/data/gamedata.json#ACTION_STAGES.hulao.lesson"],
      ["trust", "여러 사람이 힘을 합칠 때 필요한 것은 무엇인가요?", [["trust", "공동 목표와 신뢰"], ["gold", "많은 황금"], ["magic", "마법 지팡이"]], "trust", "sanguo/data/gamedata.json#ACTION_STAGES.hulao.lesson"]
    ],
    zhangfei: [
      ["people", "장판 전투에서 먼저 도와야 하는 사람은 몇 명인가요?", [["two", "두 명"], ["four", "네 명"], ["ten", "열 명"]], "four", "sanguo/data/gamedata.json#ACTION_STAGES.changban.required"],
      ["goal", "도움이 필요한 사람들을 어디까지 지켜야 하나요?", [["bridge", "안전한 다리"], ["palace", "하늘 궁전"], ["cave", "동굴"]], "bridge", "sanguo/data/gamedata.json#ACTION_STAGES.changban.goalName"],
      ["courage", "장판 이야기에서 진짜 용기는 무엇을 위해 쓰는 힘인가요?", [["protect", "누군가를 안전하게 지키기 위해"], ["boast", "강함을 자랑하기 위해"], ["treasure", "보물을 모으기 위해"]], "protect", "sanguo/data/gamedata.json#ACTION_STAGES.changban.midTip"],
      ["boss", "장판의 길을 막는 호표기 대장은 누구인가요?", [["caochun", "조순"], ["huaxiong", "화웅"], ["aoguang", "오광"]], "caochun", "sanguo/data/gamedata.json#ACTION_STAGES.changban.bossName"],
      ["lesson", "장판의 구출 이야기가 가르쳐 주는 것은 무엇인가요?", [["responsibility", "보호할 사람을 위한 책임"], ["speed", "혼자 빨리 달리기"], ["shouting", "큰 소리만 내기"]], "responsibility", "sanguo/data/gamedata.json#ACTION_STAGES.changban.lesson"]
    ],
    zhaoyun: [
      ["mission", "조운의 장판 임무는 무엇인가요?", [["rescue", "도움이 필요한 사람을 구하기"], ["fan", "부채 찾기"], ["music", "악기 연주하기"]], "rescue", "sanguo/data/gamedata.json#ACTION_STAGES.changban.mission"],
      ["item", "장판 전장에서 모으는 표시는 무엇을 뜻하나요?", [["protected", "보호한 사람"], ["grain", "군량"], ["rings", "건곤권"]], "protected", "sanguo/data/gamedata.json#ACTION_STAGES.changban.itemName"],
      ["bridge", "구출한 사람들과 향하는 곳은 어디인가요?", [["safe", "안전한 다리"], ["fire", "화염산"], ["sea", "바다 밑 용궁"]], "safe", "sanguo/data/gamedata.json#ACTION_STAGES.changban.goalName"],
      ["meaning", "조운의 강함이 빛난 까닭은 무엇인가요?", [["protect", "사람을 보호하는 데 썼기 때문에"], ["crown", "왕관이 있었기 때문에"], ["alone", "혼자 자랑했기 때문에"]], "protect", "sanguo/data/gamedata.json#ACTION_STAGES.changban.lesson"],
      ["enemy", "장판에서 조운을 쫓는 부대는 무엇인가요?", [["tiger", "호표기"], ["navy", "수군"], ["monkeys", "원숭이 군대"]], "tiger", "sanguo/data/gamedata.json#ACTION_STAGES.changban.bossName"]
    ],
    zhugeliang: [
      ["carts", "출사표 전장에서 지켜야 하는 보급 수레는 몇 개인가요?", [["three", "세 개"], ["five", "다섯 개"], ["nine", "아홉 개"]], "five", "sanguo/data/gamedata.json#ACTION_STAGES.chushi.required"],
      ["supplies", "북벌을 오래 이어 가려면 무엇을 꾸준히 준비해야 하나요?", [["roads", "길과 식량과 사람"], ["magic", "마법 주문"], ["gold", "황금 왕관"]], "roads", "sanguo/data/gamedata.json#ACTION_STAGES.chushi.lesson"],
      ["goal", "보급 수레를 어디까지 옮겨야 하나요?", [["camp", "북벌군의 진지"], ["bridge", "장판의 다리"], ["palace", "용궁"]], "camp", "sanguo/data/gamedata.json#ACTION_STAGES.chushi.goalName"],
      ["year", "출사표 전장의 시대 표시는 몇 년인가요?", [["190", "190년"], ["208", "208년"], ["227", "227년"]], "227", "sanguo/data/gamedata.json#ACTION_STAGES.chushi.year"],
      ["skill", "출사표 이야기가 말하는 진짜 실력은 무엇인가요?", [["prepare", "준비를 오래 이어 가는 힘"], ["rush", "무조건 서두르는 힘"], ["luck", "동전 운만 믿는 힘"]], "prepare", "sanguo/data/gamedata.json#ACTION_STAGES.chushi.midTip"]
    ],
    caocao: [
      ["scrolls", "관도대전에서 모아야 하는 정보 죽간은 몇 개인가요?", [["two", "두 개"], ["four", "네 개"], ["seven", "일곱 개"]], "four", "sanguo/data/gamedata.json#ACTION_STAGES.guandu.required"],
      ["target", "정보 죽간으로 찾아내는 곳은 어디인가요?", [["wuchao", "오소 군량창"], ["hulao", "호로관"], ["heaven", "천궁"]], "wuchao", "sanguo/data/gamedata.json#ACTION_STAGES.guandu.mission"],
      ["important", "관도대전에서 병사의 수만큼 중요했던 것은 무엇인가요?", [["info", "정보와 보급"], ["songs", "노래와 춤"], ["weather", "눈과 비"]], "info", "sanguo/data/gamedata.json#ACTION_STAGES.guandu.lesson"],
      ["boss", "오소 군량창을 지키는 장수는 누구인가요?", [["chunyuqiong", "순우경"], ["caochun", "조순"], ["erlang", "이랑진군"]], "chunyuqiong", "sanguo/data/gamedata.json#ACTION_STAGES.guandu.bossName"],
      ["use", "좋은 정보가 힘을 잃지 않으려면 어떻게 해야 하나요?", [["quick", "확인하고 빠르게 활용해요"], ["hide", "아무에게도 쓰지 않아요"], ["forget", "곧바로 잊어요"]], "quick", "sanguo/data/gamedata.json#ACTION_STAGES.guandu.midTip"]
    ],
    simayi: [
      ["enemy", "출사표 전장에서 북벌군을 기다리는 위군 도독은 누구인가요?", [["simayi", "사마의"], ["guanyu", "관우"], ["nezha", "나타"]], "simayi", "sanguo/data/gamedata.json#ACTION_STAGES.chushi.bossName"],
      ["line", "사마의가 전장에서 강조하는 태도는 무엇인가요?", [["wait", "서두르지 않기"], ["shout", "계속 소리치기"], ["sleep", "아무것도 하지 않기"]], "wait", "sanguo/data/gamedata.json#ACTION_STAGES.chushi.bossLine"],
      ["wagons", "사마의에게 막히지 않도록 지켜야 하는 것은 무엇인가요?", [["wagons", "보급 수레"], ["apples", "황금 사과"], ["slipper", "유리 구두"]], "wagons", "sanguo/data/gamedata.json#ACTION_STAGES.chushi.mission"],
      ["count", "출사표 전장의 보급 수레는 모두 몇 개인가요?", [["one", "한 개"], ["five", "다섯 개"], ["twelve", "열두 개"]], "five", "sanguo/data/gamedata.json#ACTION_STAGES.chushi.required"],
      ["preparation", "오래 준비하는 힘이 필요한 까닭은 무엇인가요?", [["campaign", "긴 북벌을 이어 가기 위해"], ["race", "달리기 경주를 위해"], ["concert", "연주회를 위해"]], "campaign", "sanguo/data/gamedata.json#ACTION_STAGES.chushi.lesson"]
    ],
    nezha: [
      ["place", "천궁대소동이 벌어진 곳은 어디인가요?", [["heaven", "하늘 궁전"], ["forest", "밤 숲"], ["sea", "바닷가"]], "heaven", "sanguo/src/data/works.js#WORK_STAGES.heavenpalace.title"],
      ["name", "손오공이 스스로 지은 높은 이름은 무엇인가요?", [["greatsage", "제천대성"], ["dragonking", "용왕"], ["bullking", "우마왕"]], "greatsage", "sanguo/src/data/works.js#WORK_STAGES.heavenpalace.scene_intro"],
      ["army", "손오공의 소동을 막으려고 몰려온 것은 누구인가요?", [["heavenly", "십만 천병"], ["musicians", "음악대"], ["knights", "원탁의 기사"]], "heavenly", "sanguo/src/data/works.js#WORK_STAGES.heavenpalace.scene_intro"],
      ["punishment", "천궁대소동 뒤 손오공은 얼마나 산 아래 갇혔나요?", [["five", "오 년"], ["fifty", "오십 년"], ["fivehundred", "오백 년"]], "fivehundred", "sanguo/src/data/works.js#WORK_STAGES.heavenpalace.lesson"],
      ["lesson", "천궁대소동이 알려 주는 것은 무엇인가요?", [["rules", "힘이 세도 마음대로 하면 안 돼요"], ["strong", "힘이 세면 무엇이든 해도 돼요"], ["alone", "친구는 필요 없어요"]], "rules", "sanguo/src/data/works.js#WORK_STAGES.heavenpalace.lesson"]
    ],
    erlangshen: [
      ["boss", "천궁에서 손오공과 맞서는 신장은 누구인가요?", [["erlang", "이랑진군"], ["midas", "미다스 왕"], ["zhangfei", "장비"]], "erlang", "sanguo/src/data/works.js#WORK_STAGES.heavenpalace.bossName"],
      ["mission", "천궁대소동 전장의 임무는 무엇인가요?", [["cross", "하늘 병사를 물리치고 천궁을 가로질러요"], ["build", "벽돌집을 지어요"], ["sing", "노래로 문을 열어요"]], "cross", "sanguo/src/data/works.js#WORK_STAGES.heavenpalace.mission"],
      ["origin", "손오공 이야기에는 어느 나라의 원숭이 신 이야기도 섞였나요?", [["india", "인도"], ["greece", "그리스"], ["egypt", "이집트"]], "india", "sanguo/src/data/works.js#WORK_STAGES.heavenpalace.real"],
      ["history", "손오공은 실제 역사에 있었던 인물인가요?", [["no", "아니요, 여러 신화와 민담이 섞인 인물이에요"], ["yes", "네, 황제가 남긴 기록이 있어요"], ["diary", "네, 손오공의 일기가 있어요"]], "no", "sanguo/src/data/works.js#WORK_STAGES.heavenpalace.real"],
      ["feeling", "서유기는 손오공을 하늘에 맞서는 인물로 그려 어떤 느낌을 주나요?", [["thrill", "통쾌함"], ["bored", "지루함"], ["sleepy", "졸림"]], "thrill", "sanguo/src/data/works.js#WORK_STAGES.heavenpalace.fiction"]
    ],
    wumawang: [
      ["fan", "화염산의 불을 끄려면 무엇이 필요한가요?", [["fan", "파초선"], ["sword", "은빛 검"], ["slipper", "유리 구두"]], "fan", "sanguo/src/data/works.js#WORK_STAGES.flamemountain.scene_intro"],
      ["wife", "파초선을 가진 나찰녀는 누구의 아내인가요?", [["bull", "우마왕"], ["dragon", "용왕"], ["midas", "미다스 왕"]], "bull", "sanguo/src/data/works.js#WORK_STAGES.flamemountain.scene_intro"],
      ["distance", "이야기 속 화염산의 불바다는 얼마나 이어지나요?", [["eight", "팔 리"], ["eighty", "팔십 리"], ["eighthundred", "팔백 리"]], "eighthundred", "sanguo/src/data/works.js#WORK_STAGES.flamemountain.scene_intro"],
      ["real", "실제 현장 스님이 넘은 곳은 어디인가요?", [["desert", "사막과 산맥"], ["firesea", "진짜 불바다"], ["cloud", "구름 궁전"]], "desert", "sanguo/src/data/works.js#WORK_STAGES.flamemountain.real"],
      ["help", "손오공이 파초선을 얻으며 배운 것은 무엇인가요?", [["help", "혼자 못 넘는 벽에는 여러 사람의 도움이 필요해요"], ["alone", "항상 혼자 해결해야 해요"], ["giveup", "어려우면 바로 포기해요"]], "help", "sanguo/src/data/works.js#WORK_STAGES.flamemountain.lesson"]
    ],
    honghaier: [
      ["parents", "홍해아의 부모는 누구인가요?", [["bull-raksha", "우마왕과 나찰녀"], ["midas-queen", "미다스 왕과 왕비"], ["zeus-athena", "제우스와 아테나"]], "bull-raksha", "sanguo/src/data/works.js#WORK_STAGES.huoyundong.scene_intro"],
      ["fire", "홍해아가 뿜는 특별한 불의 이름은 무엇인가요?", [["samadhi", "삼매진화"], ["campfire", "모닥불"], ["starlight", "번쩍 불꽃"]], "samadhi", "sanguo/src/data/works.js#WORK_STAGES.huoyundong.scene_intro"],
      ["water", "삼매진화에 물을 뿌리면 어떻게 되나요?", [["notout", "꺼지지 않아요"], ["out", "바로 꺼져요"], ["ice", "얼음이 돼요"]], "notout", "sanguo/src/data/works.js#WORK_STAGES.huoyundong.scene_intro"],
      ["helper", "홍해아를 막을 때 손오공을 도운 분은 누구인가요?", [["guanyin", "관음보살"], ["witch", "과자집 마녀"], ["hermes", "헤르메스"]], "guanyin", "sanguo/src/data/works.js#WORK_STAGES.huoyundong.scene_intro"],
      ["courage", "혼자 이기기 어려울 때 필요한 용기는 무엇인가요?", [["ask", "도움을 청하는 용기"], ["hide", "계속 숨는 용기"], ["pretend", "모르는 척하는 용기"]], "ask", "sanguo/src/data/works.js#WORK_STAGES.huoyundong.lesson"]
    ],
    baigujing: [
      ["count", "백골정은 모두 몇 번 모습을 바꿔 다가왔나요?", [["one", "한 번"], ["three", "세 번"], ["ten", "열 번"]], "three", "sanguo/src/data/works.js#WORK_STAGES.baihuling.scene_intro"],
      ["forms", "백골정이 바꾼 세 모습은 무엇인가요?", [["people", "처녀, 할머니, 할아버지"], ["animals", "토끼, 거북, 호랑이"], ["gods", "제우스, 하데스, 포세이돈"]], "people", "sanguo/src/data/works.js#WORK_STAGES.baihuling.scene_intro"],
      ["recognize", "백골정의 진짜 모습을 알아본 사람은 누구인가요?", [["wukong", "손오공"], ["bajie", "저팔계"], ["tangsanzang", "삼장"]], "wukong", "sanguo/src/data/works.js#WORK_STAGES.baihuling.scene_intro"],
      ["misunderstood", "삼장은 백골정을 알아본 손오공에게 어떻게 했나요?", [["scold", "오히려 나무라고 쫓아냈어요"], ["praise", "바로 칭찬했어요"], ["crown", "왕관을 주었어요"]], "scold", "sanguo/src/data/works.js#WORK_STAGES.baihuling.scene_intro"],
      ["return", "쫓겨난 손오공은 나중에 어떻게 했나요?", [["return", "다시 돌아와 스승을 구했어요"], ["leave", "영원히 돌아오지 않았어요"], ["sleep", "동굴에서 잠만 잤어요"]], "return", "sanguo/src/data/works.js#WORK_STAGES.baihuling.lesson"]
    ]
  };
  Object.keys(eastQuestionSets).forEach(function (cardId) {
    eastQuestionSets[cardId].forEach(function (entry) {
      all.push(question(cardId + "-" + entry[0], cardId, entry[1], entry[2], entry[3], [entry[4]]));
    });
  });

  [
    question("jaei-favorite-game", "jaei",
      "재이가 제일 좋아하는 게임은 무엇인가요?",
      [["vr", "VR 게임"], ["board", "보드 게임"], ["puzzle", "퍼즐 게임"]], "vr",
      ["가족 확인 2026-09-09"]),
    question("jaei-biggest-move", "jaei",
      "재이 카드에서 별사탕 3개가 드는 제일 센 기술은 무엇인가요?",
      [["fart", "참았던 방귀"], ["burp", "트림 폭탄"], ["booger", "코딱지 날리기"]], "fart",
      ["카드: 재이"]),
    question("jaei-pajama", "jaei",
      "재이 카드에서 재이가 입고 있는 옷은 무엇인가요?",
      [["pajama", "분홍 잠옷"], ["dobok", "태권도복"], ["dress", "치타무늬 원피스"]], "pajama",
      ["가족 확인 2026-09-09"]),
    question("jaei-passive-name", "jaei",
      "재이 카드의 특성 이름은 무엇인가요?",
      [["knows", "누나는 다 알아"], ["hide", "누나 뒤에 숨기"], ["eye", "엄마 눈썰미"]], "knows",
      ["카드: 재이"]),
    question("jaei-burp-effect", "jaei",
      "재이의 「트림 폭탄」을 맞으면 상대는 어떻게 되나요?",
      [["weak", "다음 기술의 피해가 줄어요"], ["skip", "다음 턴을 쉬어요"], ["star", "별사탕을 빼앗겨요"]], "weak",
      ["카드: 재이"]),

    question("yunchan-age", "yunchan",
      "윤찬이는 몇 살인가요?",
      [["ten", "열 살"], ["seven", "일곱 살"], ["five", "다섯 살"]], "ten",
      ["가족 확인 2026-09-24"]),
    question("yunchan-hobby", "yunchan",
      "윤찬이가 제일 좋아하는 놀이는?",
      [["bugs", "벌레 채집"], ["soccer", "축구"], ["piano", "피아노"]], "bugs",
      ["가족 확인 2026-09-24"]),
    question("yunchan-light", "yunchan",
      "윤찬이의 「반딧불이 불빛」을 쓰면 무엇을 돌려받나요?",
      [["star", "별사탕 1개"], ["hp", "체력 20"], ["turn", "한 턴 더"]], "star",
      ["카드: 윤찬"]),
    question("yunchan-book", "yunchan",
      "윤찬이의 특성 「곤충 도감」은 무엇을 하나요?",
      [["noweak", "약점 추가 피해를 받지 않아요"], ["heal", "매턴 체력을 채워요"], ["double", "피해가 두 배가 돼요"]], "noweak",
      ["카드: 윤찬"]),
    question("yunchan-big-move", "yunchan",
      "윤찬이가 별사탕 3개로 쓰는 큰 기술은?",
      [["beetle", "장수풍뎅이 돌진"], ["net", "잠자리채 휙"], ["firefly", "반딧불이 불빛"]], "beetle",
      ["카드: 윤찬"]),
    question("yungeon-age", "yungeon",
      "윤건이는 몇 살인가요?",
      [["seven", "일곱 살"], ["ten", "열 살"], ["five", "다섯 살"]], "seven",
      ["가족 확인 2026-09-24"]),
    question("yungeon-sport", "yungeon",
      "윤건 카드에서 윤건이가 하는 운동은?",
      [["soccer", "축구"], ["swim", "수영"], ["bugs", "벌레 채집"]], "soccer",
      ["가족 확인 2026-09-24"]),
    question("yungeon-dribble", "yungeon",
      "윤건이의 「헛다리 드리블」에 속은 상대는 어떻게 되나요?",
      [["weak", "다음 공격 피해가 20 줄어요"], ["sleep", "잠이 들어요"], ["star", "별사탕을 잃어요"]], "weak",
      ["카드: 윤건"]),
    question("yungeon-gloves", "yungeon",
      "윤건이의 특성 「골키퍼 장갑」은 무엇을 막나요?",
      [["first", "처음 받는 공격 한 번"], ["all", "모든 공격"], ["none", "아무것도 못 막아요"]], "first",
      ["카드: 윤건"]),
    question("yungeon-fire-shot", "yungeon",
      "윤건이의 「불꽃 슛」을 맞은 상대는 어떻게 되나요?",
      [["skip", "다음 턴에 기술을 못 써요"], ["heal", "체력이 늘어요"], ["fast", "더 빨라져요"]], "skip",
      ["카드: 윤건"]),

    question("taeo-favorite-heroes", "taeo",
      "태오가 제일 좋아하는 영웅들은 누구인가요?",
      [["heroes", "힘을 합치는 슈퍼 영웅들"], ["sanguo", "삼국지 장수들"], ["princess", "공주님들"]], "heroes",
      ["가족 확인 2026-09-09"]),
    question("taeo-stack-move", "taeo",
      "태오의 「연속 방귀」는 쓸 때마다 어떻게 되나요?",
      [["stronger", "피해가 10씩 늘어요"], ["cheaper", "별사탕이 덜 들어요"], ["same", "언제나 똑같아요"]], "stronger",
      ["카드: 태오"]),
    question("taeo-uniform", "taeo",
      "태오 카드에서 태오가 입고 있는 옷은 무엇인가요?",
      [["dobok", "태권도복"], ["pajama", "잠옷"], ["uniform", "학교 교복"]], "dobok",
      ["가족 확인 2026-09-09"]),
    question("taeo-belt", "taeo",
      "태오가 태권도복에 두른 띠는 무슨 색인가요?",
      [["blue-green", "파란 바탕에 초록 줄이 있는 띠"], ["red-white", "빨간 바탕에 하얀 줄이 있는 띠"], ["yellow-blue", "노란 바탕에 파란 줄이 있는 띠"]], "blue-green",
      ["가족 확인 2026-09-13: 도복은 흰색, 띠는 파란 바탕에 초록 줄"]),
    question("taeo-first-move", "taeo",
      "태오가 별사탕 1개로 쓰는 기술은 무엇인가요?",
      [["feet", "발냄새 공격"], ["big", "대왕 방귀"], ["row", "연속 방귀"]], "feet",
      ["카드: 태오"]),

    question("appa-tickle-effect", "appa",
      "아빠의 「간지럽히기」를 맞으면 상대는 어떻게 되나요?",
      [["skip", "다음 턴에 기술을 못 써요"], ["weak", "피해가 줄어요"], ["heal", "체력이 회복돼요"]], "skip",
      ["카드: 아빠"]),
    question("appa-shirt-color", "appa",
      "아빠가 입은 셔츠는 무슨 색인가요?",
      [["yellow", "노란색"], ["grey", "회색"], ["blue", "파란색"]], "yellow",
      ["가족 확인 2026-09-09"]),
    question("appa-passive-when", "appa",
      "아빠의 특성은 언제 힘을 내나요?",
      [["half", "체력이 절반 아래일 때"], ["first", "판이 시작할 때"], ["always", "언제나"]], "half",
      ["카드: 아빠"]),
    question("appa-first-move", "appa",
      "아빠가 별사탕 1개로 쓰는 기술은 무엇인가요?",
      [["shoulder", "목말 태우기"], ["tickle", "간지럽히기"], ["clean", "정리정돈"]], "shoulder",
      ["카드: 아빠"]),
    question("appa-type", "appa",
      "아빠 카드는 무슨 타입인가요?",
      [["brave", "용기"], ["wise", "지혜"], ["magic", "마법"]], "brave",
      ["카드: 아빠"]),

    question("eomma-word-effect", "eomma",
      "「엄마의 한마디」를 들으면 상대는 어떻게 되나요?",
      [["skip", "다음 턴에 기술을 못 써요"], ["star", "별사탕을 빼앗겨요"], ["nothing", "아무 일도 없어요"]], "skip",
      ["카드: 엄마"]),
    question("eomma-dress-pattern", "eomma",
      "엄마가 입은 원피스는 어떤 무늬인가요?",
      [["cheetah", "치타무늬"], ["dot", "물방울무늬"], ["stripe", "줄무늬"]], "cheetah",
      ["가족 확인 2026-09-09"]),
    question("eomma-passive-name", "eomma",
      "엄마 카드의 특성 이름은 무엇인가요?",
      [["eye", "엄마 눈썰미"], ["knows", "누나는 다 알아"], ["work", "퇴근 후 힘내기"]], "eye",
      ["카드: 엄마"]),
    question("eomma-second-move", "eomma",
      "엄마가 별사탕 2개로 쓰는 기술은 무엇인가요?",
      [["clean", "정리정돈"], ["stop", "이제 그만!"], ["word", "엄마의 한마디"]], "clean",
      ["카드: 엄마"]),
    question("eomma-type", "eomma",
      "엄마 카드는 무슨 타입인가요?",
      [["magic", "마법"], ["monster", "괴물"], ["brave", "용기"]], "magic",
      ["카드: 엄마"])
  ].forEach(function (item) { all.push(item); });

  // 오디세이 확장 문항은 각 스테이지 시작 그림책의 문장만 사용한다.
  [
    question("circe-friends", "circe", "키르케의 장난으로 친구들은 무엇이 되었나요?",
      [["pig", "귀여운 돼지"], ["bird", "작은 새"], ["stone", "돌 조각"]], "pig", ["odyssey:circe/pigFriends"]),
    question("circe-helper", "circe", "오디세우스에게 몰리 약초를 준 이는 누구인가요?",
      [["hermes", "헤르메스"], ["zeus", "제우스"], ["midas", "미다스"]], "hermes", ["odyssey:circe/moly"]),
    question("circe-solution", "circe", "키르케의 마법은 무엇으로 풀었나요?",
      [["wisdom", "지혜와 좋은 생각"], ["strength", "힘센 주먹"], ["race", "달리기"]], "wisdom", ["odyssey:circe/moly"]),
    question("circe-game", "circe", "키르케의 정원에서 무엇을 뿌려 친구를 찾나요?",
      [["moly", "몰리 약초"], ["sand", "모래"], ["snow", "눈가루"]], "moly", ["odyssey:circe/game"]),
    question("circe-place", "circe", "친구들이 맛있는 냄새를 따라 들어간 곳은 어디인가요?",
      [["palace", "섬의 궁전"], ["cave", "바닷속 동굴"], ["school", "마법 학교"]], "palace", ["odyssey:circe/circeIsland"]),

    question("siren-ears", "siren", "친구들은 세이렌의 노래를 피하려고 귀를 무엇으로 막았나요?",
      [["wax", "부드러운 밀랍"], ["leaves", "나뭇잎"], ["shell", "조개껍데기"]], "wax", ["odyssey:sirens/waxAndRope"]),
    question("siren-odysseus", "siren", "오디세우스는 노래를 들을 때 어디에 안전히 기대었나요?",
      [["mast", "배의 돛대"], ["rock", "섬의 바위"], ["cloud", "구름"]], "mast", ["odyssey:sirens/waxAndRope"]),
    question("siren-danger", "siren", "세이렌의 노래를 따라가면 배는 어떻게 될 수 있나요?",
      [["lost", "길을 잃을 수 있어요"], ["gold", "황금으로 변해요"], ["tiny", "아주 작아져요"]], "lost", ["odyssey:sirens/sirenIsland"]),
    question("siren-shield", "siren", "노래의 둥근 음파가 반짝일 때 무엇을 펴나요?",
      [["shield", "지혜 방패"], ["sail", "새 돛"], ["umbrella", "우산"]], "shield", ["odyssey:sirens/songWave"]),
    question("siren-way", "siren", "오디세우스 일행은 세이렌을 무엇으로 이겨 냈나요?",
      [["prepare", "미리 준비해서"], ["shout", "더 크게 소리쳐서"], ["fight", "싸워서"]], "prepare", ["odyssey:sirens/waxAndRope"]),

    question("scylla-road", "scylla", "스킬라가 있던 물길은 어디에 있었나요?",
      [["cliffs", "두 절벽 사이"], ["forest", "깊은 숲속"], ["sky", "구름 위"]], "cliffs", ["odyssey:scylla/narrowStrait"]),
    question("scylla-place", "scylla", "스킬라는 어디에서 빼꼼 보았나요?",
      [["above", "절벽 위"], ["below", "배 밑"], ["mast", "돛대 위"]], "above", ["odyssey:scylla/scyllaPeek"]),
    question("scylla-other", "scylla", "좁은 해협 아래에서 빙글빙글 돈 것은 무엇인가요?",
      [["whirlpool", "카립디스의 소용돌이"], ["wheel", "태양 마차 바퀴"], ["beans", "콩나무"]], "whirlpool", ["odyssey:scylla/whirlpoolChoice"]),
    question("scylla-warning", "scylla", "스킬라가 팔을 뻗기 전에 무엇이 알려 주나요?",
      [["starlight", "번쩍 빛"], ["bell", "종소리"], ["pig", "돼지"]], "starlight", ["odyssey:scylla/scyllaPeek"]),
    question("scylla-safe", "scylla", "소용돌이를 지날 때 찾아야 하는 길은 어디인가요?",
      [["middle", "가운데의 잔잔한 길"], ["edge", "절벽 바로 옆"], ["under", "바닷속"]], "middle", ["odyssey:scylla/whirlpoolChoice"]),

    question("helios-cattle", "helios", "태양신의 섬에서 풀을 뜯던 것은 무엇인가요?",
      [["cattle", "황금빛 소들"], ["sheep", "하얀 양들"], ["horses", "날개 달린 말들"]], "cattle", ["odyssey:helios/sunPasture"]),
    question("helios-rule", "helios", "헬리오스의 소들은 어떻게 해야 하나요?",
      [["leave", "건드리지 않아야 해요"], ["ride", "타고 달려야 해요"], ["paint", "색칠해야 해요"]], "leave", ["odyssey:helios/sunPasture"]),
    question("helios-hungry", "helios", "친구들이 소 쪽으로 간 까닭은 무엇인가요?",
      [["hungry", "너무 배가 고파서"], ["cold", "너무 추워서"], ["lost", "길을 잃어서"]], "hungry", ["odyssey:helios/hungryCrew"]),
    question("helios-call", "helios", "오디세우스는 무엇을 나눠 먹자며 친구를 불렀나요?",
      [["bread", "빵"], ["apple", "황금 사과"], ["ricecake", "떡"]], "bread", ["odyssey:helios/campfire"]),
    question("helios-goal", "helios", "친구들을 어디까지 데려가면 안전한가요?",
      [["fire", "모닥불"], ["cave", "동굴"], ["palace", "궁전"]], "fire", ["odyssey:helios/campfire"])
  ].forEach(function (item) { all.push(item); });

  // 전설 확장 문항은 음원이 없는 카드 자체의 공개 정보만 묻는다.
  // 실제 카드 데이터와 동일한 다섯 항목을 고정해, 보지 않은 역사 사실을 추측하게 하지 않는다.
  const legendFacts = {
    yisunshin: ["이순신", "용기", "물", "오행 상성 추가 피해를 받지 않아요", "학익진", "거북선 돌진"],
    euljimundeok: ["을지문덕", "지혜", "물", "처음 받는 공격을 피해요", "살수의 물길", "유인 작전"],
    ganggamchan: ["강감찬", "지혜", "땅", "오행 상성 추가 피해를 받지 않아요", "별을 읽는 눈", "귀주대첩"],
    kwonyul: ["권율", "용기", "불", "체력이 절반 아래면 공격 피해가 늘어요", "행주 돌팔매", "화차 일제사격"],
    sherlockholmes: ["셜록 홈즈", "지혜", "금속", "상대의 특성을 무효로 만들어요", "단서 찾기", "완벽한 추리"],
    doctorwatson: ["왓슨 박사", "용기", "땅", "오행 상성 추가 피해를 받지 않아요", "의사의 진단", "믿음직한 동행"],
    arsenelupin: ["아르센 뤼팽", "마법", "나무", "처음 받는 공격을 막아요", "변장술", "달빛 탈출"],
    moriarty: ["모리어티", "괴물", "불", "체력이 절반 아래면 공격 피해가 늘어요", "함정 설계", "최후의 수"],
    gearwing: ["기어윙", "마법", "금속", "처음 받는 공격을 막아요", "톱니깃 발사", "기어 폭풍"],
    starshield: ["별방패 대장", "용기", "땅", "받는 피해가 10 줄어요", "빛방패 밀기", "모두를 지켜"],
    thunderguard: ["천둥북 수호자", "마법", "불", "체력이 절반 아래면 공격 피해가 늘어요", "구름북 울림", "천둥 장단"],
    redknot: ["붉은매듭 첩보원", "지혜", "금속", "동전 앞면이면 공격을 피해요", "매듭 표창", "그림자 포획"],
    walllizard: ["벽달림 도마뱀", "괴물", "나무", "받는 피해가 10 줄어요", "붙착 손바닥", "꼬리 회전"],
    neonjumper: ["네온도약자", "마법", "금속", "처음 받는 공격을 막아요", "네온 도약", "차원 발차기"],
    moonmoth: ["달빛 나방수호자", "괴물", "물", "오행 상성 추가 피해를 받지 않아요", "은빛 가루", "초승 날개"],
    ppungdetective: ["뿡경감", "괴물", "나무", "오행 상성 추가 피해를 받지 않아요", "냄새 단서", "범인은 너야"]
  };
  Object.keys(legendFacts).forEach(function (cardId) {
    const fact = legendFacts[cardId].slice();
    if (window.CardView) fact[0] = window.CardView.displayName({id: cardId, name: fact[0]});
    const ref = ["카드: " + fact[0]];
    [
      question(cardId + "-type", cardId, fact[0] + " 카드는 무슨 타입인가요?",
        [["correct", fact[1]], ["other1", fact[1] === "마법" ? "용기" : "마법"], ["other2", fact[1] === "지혜" ? "괴물" : "지혜"]], "correct", ref),
      question(cardId + "-element", cardId, fact[0] + " 카드의 오행 속성은 무엇인가요?",
        [["correct", fact[2]], ["other1", fact[2] === "물" ? "불" : "물"], ["other2", fact[2] === "금속" ? "나무" : "금속"]], "correct", ref),
      question(cardId + "-passive", cardId, fact[0] + " 카드의 특성은 무엇을 하나요?",
        [["correct", fact[3]], ["other1", "매턴 체력을 모두 회복해요"], ["other2", "언제나 공격이 두 배가 돼요"]], "correct", ref),
      question(cardId + "-first", cardId, fact[0] + " 카드가 별사탕 1개로 쓰는 기술은 무엇인가요?",
        [["correct", fact[4]], ["other1", fact[5]], ["other2", "방어하기"]], "correct", ref),
      question(cardId + "-strong", cardId, fact[0] + " 카드의 대표 기술은 무엇인가요?",
        [["correct", fact[5]], ["other1", fact[4]], ["other2", "별사탕 모으기"]], "correct", ref)
    ].forEach(function (item) { all.push(item); });
  });

  [
    question("sseugumi-cushion", "sseugumi", "쓰구미가 별사탕 1개로 쓰는 기술은?", [["yes","방귀 쿠션"],["no","대왕 장난"],["other","간지럼 깃털"]], "yes", ["카드: 쓰구미 대마왕"]),
    question("sseugumi-steal", "sseugumi", "사탕 훔치기는 무엇을 가져오나요?", [["yes","상대 별사탕 1개"],["no","상대 카드"],["other","내 체력"]], "yes", ["카드: 쓰구미 대마왕"]),
    question("sseugumi-feather", "sseugumi", "간지럼 깃털을 맞은 상대는?", [["yes","다음 턴에 기술을 못 써요"],["no","체력을 모두 회복해요"],["other","별사탕이 두 배가 돼요"]], "yes", ["카드: 쓰구미 대마왕"]),
    question("sseugumi-passive", "sseugumi", "쿠션 엉덩이 특성은 무엇을 하나요?", [["yes","받는 피해를 10 줄여요"],["no","항상 공격을 피해요"],["other","공격 피해를 두 배로 해요"]], "yes", ["카드: 쓰구미 대마왕"]),
    question("sseugumi-prank", "sseugumi", "별사탕 4개로 쓰는 큰 기술은?", [["yes","대왕 장난"],["no","사탕 훔치기"],["other","방귀 쿠션"]], "yes", ["카드: 쓰구미 대마왕"])
  ].forEach(item => all.push(item));

  [
    question("jaewing-villain", "jaewing", "재윙은 어떤 카드인가요?", [["yes","재이의 귀여운 악마 모드"],["no","태오의 괴물 친구"],["other","쓰구미의 애완 새"]], "yes", ["카드: 재윙 소개"]),
    question("jaewing-batwings", "jaewing", "박쥐 날개 망토는 무엇을 하나요?", [["yes","받는 피해를 10 줄여요"],["no","매턴 체력을 채워요"],["other","별사탕을 훔쳐요"]], "yes", ["카드: 재윙"]),
    question("jaewing-tap", "jaewing", "별사탕 1개로 쓸 수 있는 기술은?", [["yes","코딱지 튕기기"],["no","구름사다리 매달리기"],["other","바이킹 그네 밀기"]], "yes", ["카드: 재윙"]),
    question("jaewing-monkeybars", "jaewing", "구름사다리 매달리기를 맞으면 상대의 다음 공격은?", [["yes","피해가 20 줄어요"],["no","피해가 20 늘어요"],["other","아무것도 달라지지 않아요"]], "yes", ["카드: 재윙"]),
    question("jaewing-twirl", "jaewing", "바이킹 그네 밀기를 쓰려면 별사탕 몇 개가 필요할까요?", [["yes","4개"],["no","1개"],["other","2개"]], "yes", ["카드: 재윙"])
  ].forEach(item => all.push(item));

  // 쓰구미의 장난 부하들(재윙과 같은 악마 모드). 원정 장면과 카드 내용만 묻는다.
  [
    question("taeppul-who", "taeppul", "태뿔은 누구의 악마 모드인가요?", [["yes","태오"],["no","윤찬"],["other","윤건"]], "yes", ["카드: 태뿔 소개"]),
    question("taeppul-prank", "taeppul", "태뿔이 신데렐라 구두에 넣은 것은?", [["yes","방귀 쿠션"],["no","개구리"],["other","얼음"]], "yes", ["원정 1장"]),
    question("taeppul-trap", "taeppul", "「방귀 쿠션 함정」에 걸린 상대는 어떻게 되나요?", [["yes","다음 턴에 기술을 못 써요"],["no","체력이 늘어요"],["other","별사탕을 받아요"]], "yes", ["카드: 태뿔"]),
    question("taeppul-stubborn", "taeppul", "태뿔의 특성 「꼴통 고집」은 무엇을 하나요?", [["yes","받는 피해가 10 줄어요"],["no","매턴 체력을 채워요"],["other","피해가 두 배가 돼요"]], "yes", ["카드: 태뿔"]),
    question("taeppul-sock", "taeppul", "태뿔이 별사탕 1개로 던지는 것은?", [["yes","구린 양말"],["no","축구공"],["other","잠자리채"]], "yes", ["카드: 태뿔"]),
    question("chanppul-who", "chanppul", "찬뿔은 누구의 악마 모드인가요?", [["yes","윤찬"],["no","태오"],["other","재이"]], "yes", ["카드: 찬뿔 소개"]),
    question("chanppul-power", "chanppul", "찬뿔의 별명은?", [["yes","번개맨 차니"],["no","괴력 거니"],["other","꼴통 태오"]], "yes", ["카드: 찬뿔 소개"]),
    question("chanppul-zap", "chanppul", "「찌릿 손가락」은 상대에게서 무엇을 빼앗나요?", [["yes","별사탕 1개"],["no","체력 20"],["other","카드 한 장"]], "yes", ["카드: 찬뿔"]),
    question("chanppul-cape", "chanppul", "찬뿔의 「번개 망토」는 무엇을 막나요?", [["yes","처음 받는 공격 한 번"],["no","모든 공격"],["other","아무것도 못 막아요"]], "yes", ["카드: 찬뿔"]),
    question("chanppul-where", "chanppul", "찬뿔이 번개 장난을 친 곳은?", [["yes","신들의 산"],["no","동화 나라"],["other","세 나라 전장"]], "yes", ["원정 3장"]),
    question("geonppul-who", "geonppul", "건뿔은 누구의 악마 모드인가요?", [["yes","윤건"],["no","윤찬"],["other","태오"]], "yes", ["카드: 건뿔 소개"]),
    question("geonppul-name", "geonppul", "건뿔의 별명은?", [["yes","괴력 거니"],["no","번개맨 차니"],["other","꼴통 태오"]], "yes", ["카드: 건뿔 소개"]),
    question("geonppul-rage", "geonppul", "건뿔의 「괴력 변신」은 언제 더 세지나요?", [["yes","체력이 절반 아래일 때"],["no","처음 시작할 때"],["other","별사탕이 없을 때"]], "yes", ["카드: 건뿔"]),
    question("geonppul-cart", "geonppul", "건뿔이 세 나라 전장에서 번쩍 들어 던진 것은?", [["yes","수레"],["no","성문"],["other","배"]], "yes", ["원정 5장"]),
    question("geonppul-big", "geonppul", "건뿔이 별사탕 4개로 쓰는 큰 기술은?", [["yes","괴력 박치기"],["no","쿵쿵 발구르기"],["other","수레 번쩍 던지기"]], "yes", ["카드: 건뿔"])
  ].forEach(item => all.push(item));

  function deepFreeze(value) {
    if (!value || typeof value !== "object" || Object.isFrozen(value)) {
      return value;
    }
    Object.freeze(value);
    Object.keys(value).forEach(function (key) {
      deepFreeze(value[key]);
    });
    return value;
  }

  // Biography facts, not fictional battle powers. Source links remain available offline as text.
  const historyProfiles = {
    "sejong": {
      "name": "세종대왕",
      "era": "조선",
      "source": "https://encykorea.aks.ac.kr/Article/E0061508",
      "paragraphs": [
        "세종대왕은 백성이 말을 글로 쉽게 적을 수 있도록 새 글자 훈민정음을 만들었어요. 당시에는 한자를 익히기 어려워 자신의 생각을 글로 전하지 못하는 사람이 많았어요.",
        "새 글자는 1443년에 만들어졌고, 글자의 원리를 설명한 훈민정음 해례본은 1446년에 나왔어요. 오늘 우리가 쓰는 한글의 시작이에요. 글을 더 많은 사람이 읽고 쓸 수 있게 하려는 마음이 담겼지요."
      ],
      "qa": [
        [
          "세종대왕이 만든 새 글자는?",
          "훈민정음",
          "동의보감",
          "자격루"
        ],
        [
          "새 글자를 만든 까닭은?",
          "백성이 쉽게 읽고 쓰도록",
          "글을 못 쓰게 하려고",
          "배를 빨리 만들려고"
        ],
        [
          "훈민정음이 만들어진 해는?",
          "1443년",
          "1919년",
          "2026년"
        ],
        [
          "글자의 원리를 설명한 책은?",
          "훈민정음 해례본",
          "백범일지",
          "풍속화첩"
        ],
        [
          "훈민정음은 오늘날 무엇으로 이어졌나요?",
          "한글",
          "물시계",
          "도르래"
        ]
      ]
    },
    "jangyeongsil": {
      "name": "장영실",
      "era": "조선",
      "source": "https://encykorea.aks.ac.kr/Article/E0048697",
      "paragraphs": [
        "장영실은 조선의 궁궐에서 여러 기구를 만든 기술자예요. 물과 바퀴, 금속을 어떻게 움직여야 하는지 궁리했어요. 세종 때 과학 기구를 만드는 일에 힘을 보탰지요.",
        "1434년에 완성한 자격루는 물을 이용해 시간을 재고 자동으로 시각을 알려 주는 물시계였어요. 혼천의처럼 하늘의 움직임을 살펴보는 기구도 만들었어요. 사람들이 시간과 하늘을 더 잘 알도록 도운 사람이에요."
      ],
      "qa": [
        [
          "장영실은 어떤 일을 했나요?",
          "과학 기구를 만들었어요",
          "풍속화만 그렸어요",
          "의학책을 썼어요"
        ],
        [
          "자격루는 무엇인가요?",
          "물시계",
          "그림책",
          "돛단배"
        ],
        [
          "자격루는 무엇을 이용하나요?",
          "물",
          "모래주머니",
          "나뭇잎"
        ],
        [
          "혼천의는 무엇을 살피는 기구인가요?",
          "하늘의 움직임",
          "약초의 향기",
          "옷감의 색깔"
        ],
        [
          "자격루가 완성된 해는?",
          "1434년",
          "1919년",
          "2026년"
        ]
      ]
    },
    "heojun": {
      "name": "허준",
      "era": "조선",
      "source": "https://encykorea.aks.ac.kr/Article/E0016731",
      "paragraphs": [
        "허준은 조선의 의사예요. 많은 의학 지식을 모으고 정리해 동의보감이라는 책을 엮었어요. 앞선 의학책들을 살펴보고, 몸과 병을 이해하는 데 도움이 되는 내용을 정돈했지요.",
        "동의보감은 1610년에 완성되고 1613년에 처음 인쇄됐어요. 병이 난 뒤 치료하는 것뿐 아니라 평소 몸을 잘 돌보는 일도 중요하게 여겼어요. 옛 의학을 배우는 자료지만, 오늘 아플 때는 어른과 함께 의사에게 도움을 받아요."
      ],
      "qa": [
        [
          "허준의 직업은?",
          "의사",
          "화가",
          "궁궐의 기술자"
        ],
        [
          "허준이 엮은 의학책은?",
          "동의보감",
          "훈민정음 해례본",
          "백범일지"
        ],
        [
          "동의보감에 모은 것은?",
          "의학 지식",
          "별자리 카드",
          "씨름 규칙"
        ],
        [
          "동의보감은 치료 말고 무엇도 중요하게 여겼나요?",
          "평소 몸을 잘 돌보기",
          "잠을 전혀 안 자기",
          "혼자 아무 약이나 먹기"
        ],
        [
          "동의보감이 완성된 해는?",
          "1610년",
          "1443년",
          "1919년"
        ]
      ]
    },
    "shinsaimdang": {
      "name": "신사임당",
      "era": "조선",
      "source": "https://encykorea.aks.ac.kr/Article/E0033037",
      "paragraphs": [
        "신사임당은 조선의 예술가예요. 그림을 그리고 글씨와 시에도 재능을 보였어요. 작은 풀잎과 벌레처럼 가까이에 있는 자연을 눈여겨보는 그림으로 알려져 있어요.",
        "신사임당의 그림으로 전하는 초충도에서 ‘초’는 풀, ‘충’은 벌레를 뜻해요. 풀과 곤충을 살피며 자연의 모습을 배울 수 있지요. 옛 그림 중에는 작가를 확실히 알기 어려운 것도 있어, 모두 직접 그렸다고 단정하지는 않아요."
      ],
      "qa": [
        [
          "신사임당은 어떤 사람으로 소개됐나요?",
          "예술가",
          "독립운동가",
          "의사"
        ],
        [
          "그림 말고도 재능을 보인 것은?",
          "글씨와 시",
          "물시계 설계",
          "의학책 정리"
        ],
        [
          "초충도의 ‘초’는 무엇일까요?",
          "풀",
          "불",
          "쇠"
        ],
        [
          "초충도의 ‘충’은 무엇일까요?",
          "벌레",
          "구름",
          "바다"
        ],
        [
          "초충도를 보며 무엇을 살펴볼 수 있나요?",
          "풀과 곤충의 모습",
          "자동차 엔진",
          "로켓 부품"
        ]
      ]
    },
    "jeongyakyong": {
      "name": "정약용",
      "era": "조선",
      "source": "https://contents.history.go.kr/data/pdf/eh/eh_n0610_0010.pdf",
      "paragraphs": [
        "정약용은 조선의 학자예요. 책 속 지식이 실제 사람들의 생활에 어떻게 도움이 될지 생각했어요. 백성의 어려움을 줄이는 일에 관심을 가졌지요.",
        "수원 화성을 짓는 일을 도우며 거중기를 설계했어요. 거중기는 여러 도르래를 이용해 무거운 물건을 들어 올리는 장치예요. 혼자 힘껏 드는 것보다 적은 힘으로 일하도록 궁리한 것이지요. 어려운 일을 만나면 방법을 차근차근 바꿔 생각해 봐요."
      ],
      "qa": [
        [
          "정약용은 어떤 사람이었나요?",
          "학자",
          "독립운동가",
          "풍속화가"
        ],
        [
          "정약용이 설계한 장치는?",
          "거중기",
          "자격루",
          "훈민정음"
        ],
        [
          "거중기에 쓰이는 것은?",
          "도르래",
          "나비 날개",
          "책갈피"
        ],
        [
          "거중기는 어떤 일을 돕나요?",
          "무거운 물건 들어 올리기",
          "약초 향기 맡기",
          "편지 배달하기"
        ],
        [
          "정약용은 어느 성을 짓는 일을 도왔나요?",
          "수원 화성",
          "우주 정거장",
          "얼음 궁전"
        ]
      ]
    },
    "kimhongdo": {
      "name": "김홍도",
      "era": "조선",
      "source": "https://www.museum.go.kr/MUSEUM/contents/M0202010000.do?act=current&exhiSpThemId=3515965&menuId=current&schM=view",
      "paragraphs": [
        "김홍도는 조선의 화가예요. 궁중에서 그림을 그리는 화원으로도 일했어요. 그의 별호는 단원이에요. 사람들의 몸짓과 표정을 잘 살펴 그림에 담았지요.",
        "김홍도의 풍속화에는 서당에서 배우는 아이들과 씨름하는 사람들처럼 일상의 모습이 나와요. 풍속화는 사람들이 살아가는 모습을 그린 그림이에요. 그림을 찬찬히 보면 옛날 사람들의 공부와 놀이를 상상할 수 있어요."
      ],
      "qa": [
        [
          "김홍도의 직업은?",
          "화가",
          "의사",
          "임금"
        ],
        [
          "김홍도의 별호는?",
          "단원",
          "백범",
          "세종"
        ],
        [
          "풍속화는 무엇을 그린 그림인가요?",
          "사람들이 살아가는 모습",
          "숫자만 적은 표",
          "별자리 지도만"
        ],
        [
          "서당 그림에서 볼 수 있는 것은?",
          "배우는 아이들",
          "우주 비행사",
          "물시계 부품"
        ],
        [
          "김홍도의 그림에 나오는 놀이 하나는?",
          "씨름",
          "자동차 경주",
          "컴퓨터 게임"
        ]
      ]
    },
    "yugwansun": {
      "name": "유관순",
      "era": "일제강점기",
      "source": "https://encykorea.aks.ac.kr/Article/E0041268",
      "paragraphs": [
        "유관순은 우리나라의 독립을 위해 힘쓴 사람이에요. 학생이던 1919년, 나라의 독립을 바라는 만세 운동에 참여했어요. 어린 나이에도 자신의 뜻을 용기 있게 밝혔지요.",
        "고향인 천안으로 돌아온 뒤에는 사람들과 함께 아우내 장터의 만세 운동을 준비했어요. 1919년 4월 1일 많은 사람이 모여 독립을 외쳤어요. 유관순의 이야기는 혼자가 아니라 이웃과 함께 뜻을 모으는 용기도 알려 줘요."
      ],
      "qa": [
        [
          "유관순이 바랐던 것은?",
          "우리나라의 독립",
          "새 왕관",
          "큰 궁전"
        ],
        [
          "만세 운동에 참여한 해는?",
          "1919년",
          "1443년",
          "1610년"
        ],
        [
          "유관순의 고향은 어디인가요?",
          "천안",
          "달나라",
          "수원 화성"
        ],
        [
          "고향에서 만세 운동을 준비한 곳은?",
          "아우내 장터",
          "궁궐 도서관",
          "물시계 공방"
        ],
        [
          "유관순은 누구와 뜻을 모았나요?",
          "이웃 사람들",
          "로봇 군대",
          "바닷속 물고기"
        ]
      ]
    },
    "kimgu": {
      "name": "김구",
      "era": "일제강점기와 광복 무렵",
      "source": "https://contents.history.go.kr/front/hm/view.do?levelId=hm_126_0055",
      "paragraphs": [
        "김구는 우리나라의 독립을 위해 힘쓴 사람이에요. 대한민국 임시정부에서 활동하며 독립운동을 이어 갔어요. 그의 별호는 백범이에요.",
        "김구는 자신의 삶과 생각을 백범일지에 남겼어요. 자신의 이야기를 기록한 책을 자서전이라고 해요. 지나온 일을 적어 두면 다음 세대가 그 시대의 선택과 마음을 살펴볼 수 있어요. 백범일지를 읽는 것은 옛사람의 목소리에 귀 기울이는 일이에요."
      ],
      "qa": [
        [
          "김구가 힘쓴 일은?",
          "우리나라의 독립",
          "물시계 만들기",
          "동의보감 엮기"
        ],
        [
          "김구가 활동한 곳은?",
          "대한민국 임시정부",
          "조선의 화원",
          "궁궐 과학 공방"
        ],
        [
          "김구의 별호는?",
          "백범",
          "단원",
          "세종"
        ],
        [
          "김구가 삶과 생각을 남긴 책은?",
          "백범일지",
          "동의보감",
          "훈민정음 해례본"
        ],
        [
          "자신의 삶을 기록한 책은?",
          "자서전",
          "날씨표",
          "그림 퍼즐"
        ]
      ]
    }
  };
  Object.keys(historyProfiles).forEach(cardId => {
    const profile = historyProfiles[cardId];
    profile.qa.forEach(([prompt, answer, wrong1, wrong2], index) => {
      all.push(question(cardId + "-history-" + (index + 1), cardId, prompt,
        [["correct", answer], ["other1", wrong1], ["other2", wrong2]], "correct", [profile.source]));
    });
  });
  deepFreeze(historyProfiles);


  // 궁금해요 관문 문제: 그 궁금해요 카드의 OX 퀴즈(wonder/data.js, 카드 화면에서 먼저 불러온다).
  const wonderData = typeof window !== "undefined" && window.WonderData ? window.WonderData : null;
  const WONDER_CHOICES = [["o", "⭕ 맞아요"], ["x", "❌ 아니에요"]];
  Object.keys(WONDER_GATES).forEach(function (cardId) {
    const wonderId = WONDER_GATES[cardId];
    const wonder = wonderData && typeof wonderData.byId === "function" ? wonderData.byId(wonderId) : null;
    if (!wonder || !wonder.quiz || typeof wonder.quiz.ko !== "string") return;
    all.push(question(cardId + "-wonder-" + wonderId, cardId, wonder.quiz.ko, WONDER_CHOICES,
      wonder.quiz.answer ? "o" : "x", ["wonder/data.js#" + wonderId]));
  });

  deepFreeze(all);

  const questionsByCard = all.reduce(function (index, item) {
    if (!index[item.cardId]) {
      index[item.cardId] = [];
    }
    index[item.cardId].push(item);
    return index;
  }, Object.create(null));

  function cardIdFrom(cardOrId) {
    if (typeof cardOrId === "string") {
      return cardOrId;
    }
    return cardOrId && typeof cardOrId.id === "string" ? cardOrId.id : null;
  }

  function storyIdForCard(cardOrId) {
    const cardId = cardIdFrom(cardOrId);
    return cardId && Object.prototype.hasOwnProperty.call(cardStories, cardId)
      ? cardStories[cardId]
      : null;
  }

  function cloneQuestion(item) {
    return {
      id: item.id,
      cardId: item.cardId,
      storyId: item.storyId,
      prompt: item.prompt,
      choices: item.choices.map(function (choice) {
        return { id: choice.id, text: choice.text };
      }),
      correctChoiceId: item.correctChoiceId,
      source: {
        kind: item.source.kind,
        refs: item.source.refs.slice()
      }
    };
  }

  // options.avoidIds: 최근에 낸 문항 id 목록. 다른 문항이 남아 있으면 그중에서만 고른다.
  // rng는 정확히 한 번만 호출한다(재현 가능한 테스트 계약).
  function getForCard(cardOrId, rng = Math.random, options) {
    const cardId = cardIdFrom(cardOrId);
    const bank = cardId ? questionsByCard[cardId] : null;
    if (!bank || bank.length === 0 || typeof rng !== "function") {
      return null;
    }

    const avoid = options && Array.isArray(options.avoidIds) ? options.avoidIds : [];
    let candidates = bank.filter(function (item) {
      return avoid.indexOf(item.id) < 0;
    });
    if (candidates.length === 0) {
      candidates = bank;
    }

    const rawRoll = Number(rng());
    const roll = Number.isFinite(rawRoll)
      ? Math.max(0, Math.min(rawRoll, 0.999999999999))
      : 0;
    return cloneQuestion(candidates[Math.floor(roll * candidates.length)]);
  }

  function countForCard(cardOrId) {
    const cardId = cardIdFrom(cardOrId);
    const bank = cardId ? questionsByCard[cardId] : null;
    return bank ? bank.length : 0;
  }

  // Shuffle only the display copy. Answer IDs and the frozen question bank stay intact.
  function shuffleChoices(choices, rng = Math.random) {
    const result = choices.map(choice => ({ ...choice }));
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  window.CardStoryGates = Object.freeze({
    historyForCard: cardOrId => historyProfiles[cardIdFrom(cardOrId)] || null,
    getForCard: getForCard,
    shuffleChoices: shuffleChoices,
    countForCard: countForCard,
    storyIdForCard: storyIdForCard,
    wonderIdForCard: cardOrId => WONDER_GATES[cardIdFrom(cardOrId)] || null,
    isOpenGate: cardOrId => OPEN_GATE_CARDS.indexOf(cardIdFrom(cardOrId)) >= 0,
    all: all,
    cardStories: cardStories,
    WONDER_GATES: WONDER_GATES,
    OPEN_GATE_CARDS: OPEN_GATE_CARDS
  });
})();
