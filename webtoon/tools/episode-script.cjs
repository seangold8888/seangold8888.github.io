// 공개판으로 각색할 화를 글 대본으로 뽑고, 제미나이에게 붙여 넣을 부탁 글을 붙인다.
// 사용법(저장소 루트에서): node webtoon/tools/episode-script.cjs 1        → 화면에 출력
//                          node webtoon/tools/episode-script.cjs 1-5 출력폴더 → 폴더에 001.txt …
// 친구 이름은 공개판 가명으로 나온다. 말풍선의 말한 사람은 가장 가까운 인물로 추정한 것이다.
const fs = require("fs"), path = require("path");
const dir = path.resolve(__dirname, "..");
global.window = globalThis;
require(path.join(dir, "words.js"));
require(path.join(dir, "episodes.js"));
require(path.join(dir, "public/adapted.js"));
require(path.join(dir, "public/edition.js"));
const { CHARACTERS, EPISODES } = window.WebtoonData;
const NAME = Object.fromEntries(CHARACTERS.map((c) => [c.id, c.name]));

const BG = { kitchen: "부엌", living: "거실", "living-night": "밤 거실", halmae: "할머니 댁", bedroom: "방", "bedroom-night": "밤 방", bath: "욕실", entrance: "현관", street: "길", memory: "회상", gloom: "(충격·속마음 연출)", rain: "비 오는 길", pool: "수영장", tabletop: "식탁 위", floortop: "바닥" };
const bgName = (bg) => { if (!bg) return ""; const k = String(bg).split(":")[0]; return BG[bg] || BG[k] || (k === "split" ? "(두 사람 나눔 화면)" : k === "burst" || k === "speed" || k === "sparkle" ? "(강조 연출)" : k === "plain" ? "" : k); };

function speaker(panel, bub) {
  const cs = panel.chars || [];
  if (!cs.length) return "?";
  let best = cs[0], d = 1e9;
  for (const c of cs) { const dd = Math.abs((c.x || 0) - bub.x); if (dd < d) { d = dd; best = c; } }
  return NAME[best.c] || best.c;
}

function script(ep) {
  const L = [];
  L.push(`${ep.id}화 「${ep.title}」 (${ep.panels.length}컷)`);
  L.push(`줄거리: ${ep.summary}`);
  ep.panels.forEach((p, i) => {
    const who = (p.chars || []).map((c) => NAME[c.c] || c.c);
    const place = bgName(p.bg);
    L.push("");
    L.push(`${i + 1}컷${place ? " · " + place : ""}${who.length ? " · 등장: " + [...new Set(who)].join(", ") : ""}`);
    if (p.n) L.push(`  (내레이션) ${p.n}`);
    (p.b || []).forEach((b) => {
      const kind = b.k === "think" ? " (속마음)" : b.k === "whisper" ? " (작게)" : b.k === "shout" ? " (크게)" : "";
      L.push(`  ${speaker(p, b)}${kind}: ${b.t}`);
    });
    if (p.n2) L.push(`  (내레이션) ${p.n2}`);
    const fx = (p.sfx || []).map((f) => f.t).join(", ");
    if (fx) L.push(`  효과음: ${fx}`);
  });
  L.push("");
  L.push(`오늘의 한 줄: ${ep.lesson}`);
  return L.join("\n");
}

const PROMPT = `아래는 가족 웹툰의 한 화 대본이야. 네이버 웹툰 도전만화에 올리는 공개판 《얼음짐방》으로 각색해 줘.
(작품 소개: ${window.PublicEdition.INTRO})
(제1원칙, 작품의 기둥은 아이들의 진짜 흔적: ① 재이의 그림일기에 담긴 감정과 그림 ② 태오어(태오가 귀엽게 틀리는 말) ③ 재이의 진짜 손글씨 ④ 재이와 태오의 실제 목소리. 아이들의 순수함을 지키면서 모든 가족에게 웃음과 감동을, 우리 가족에게는 추억을 남기는 웹툰이야. 일기 문장과 태오어, 아이들이 실제로 한 말은 고치지 말고 그대로 살려 줘.)
세로 스크롤 웹툰, 10~13컷, 컷마다 장면 설명과 대사.
등장인물: 태오(만 5세 남자, 반쪽 레몬을 늘 들고 다님, 발음이 귀엽게 틀림, 궁금하면 “이게 무오야? 근데 이건 또 무오야?”, 하고 싶은 건 일단 저지르는 겁 없는 막무가내 꼴통, 혼나도 씩 웃음, 누나 괴롭히기 선수, “맛있는 거 죠!” 입버릇, 화나면 “그럼 아빠 집에 못 들어와!” “엄마 바보상자!” “밤에 잠 못 자게 한다!” “못 먹게 한다!” “엄마 바보! 불 끌 거야! 못 자게 할 거야!” 하고 귀여운 협박, 요즘 플래시에 꽂혀서 자동차·자전거랑 달리기 시합에 푹 빠짐, 아침마다 누나 학교에 같이 가는데 다리가 짧아 걸음 맞추기 힘들어서 징징대며 감, 눈에 물 들어가는 걸 엄청 싫어함),
재이(초등학생 누나, 얇은 베이지 머리띠가 재이의 상징, “아니야!”·“어쩌라고!!” 입버릇, 말을 꺼낼 때 “엄마 근데, 아니 근데, 아빠 근데…”, 할 말은 다 하는 수다쟁이, 계획은 꼼꼼한 J 정리왕인데 정작 기다리는 건 잘 못 함, 기억력과 디테일은 소름 끼치게 꼼꼼함, 새로운 건 스스로 정한 때가 오면 고민 없이 뛰어듦, 아침엔 “아빠, 내 이불 정리해 줘!”, 그림일기 그림·색칠·글씨는 대충대충 쓱쓱(그림 욕심은 별로 없음), 하교 후 루틴(알림장 확인·물통 바꾸기·숙제·독서통장)이 착착 짜여 있고 그중 매일 그림일기 쓰기를 제일 좋아해서 다 그리면 꼭 “그림일기 1호 팬” 아빠에게 보여 줌(아빠는 칭찬할 때 재이를 별명 “줴에윙!”이라고 부름), 책 읽기를 정말 좋아함, 화요일마다 ‘뛰어노는 논술’ 학원에 감(길이 막히면 차로 30분), 확실한 맛집 순위: 1위 댓짱돈까스·2위 푸주옥 설렁탕·빵은 모카소금빵, 고정 메뉴는 바르다 김선생 어린이 소고기김밥·갈비만두, 갓잇, 낙천정 한식, 서경한우 소불고기전골·차돌박이된장, 사랑 표현을 잘함: 하교하면 뛰어와 아빠를 안아 주고 등교할 땐 교문 안으로 안 보일 때까지 머리 위로 하트 날리기), 엄마(집에서 재택근무를 해서 화상회의용 은색 노이즈 캔슬링 헤드폰을 늘 끼고 있음, 소리에 예민한 엄마에겐 딱), 아빠(놀 때는 늘 타노스 역),
할머니(외할머니, 늘 아이들과 놀아 주고 아빠를 “김서방”이라 부름), 할아버지.
조건:
- 실제로 아이들이 한 말(따옴표 대사)은 글자 그대로 살리고, 나머지 장면은 더 재미있게 바꿔도 돼.
- 처음 보는 독자도 1컷만 보고 상황을 알 수 있게 해 줘.
- 컷과 컷 사이가 ‘그리고(그다음에)’로만 이어지지 않게, ‘그래서’나 ‘하지만’으로 이어지게 짜 줘(앞 사건 때문에 다음 사건이 일어나거나, 앞 사건을 뒤집는 일이 생기게). 실제 있었던 일이 그냥 나열돼 있으면 아이들의 말은 그대로 두고 그 사이의 이유·방해·결과 장면을 만들어 이어 줘.
- 마지막 컷은 교훈이 아니라 웃음(반전이나 되받아치기)으로 끝내 줘. 교훈은 ‘오늘의 한 줄’에만.
- 재이는 착해서 화나도 “바보야” 같은 나쁜 말이나 협박을 하지 않고(“아니야!”, “어쩌라고!!”, “김태오!” 정도), 할머니·할아버지는 표준말.
- 대사 속 실제 캐릭터·상품 이름은 그대로 써도 돼(아이들이 실제로 한 말). 다만 회차 제목에는 넣지 말고, 그림 설명에서 캐릭터 모습을 그대로 그리라고 하지는 마.
- 친구 이름은 대본에 나온 이름 그대로 써.

[원래 대본]
`;

const which = process.argv[2] || "1";
const outDir = process.argv[3];
let list;
if (which === "all") list = EPISODES;
else if (which.includes("-")) { const [a, z] = which.split("-").map(Number); list = EPISODES.filter((e) => e.id >= a && e.id <= z); }
else list = which.split(",").map(Number).map((i) => EPISODES.find((e) => e.id === i)).filter(Boolean);
if (!list.length) { console.error("그런 화가 없어요: " + which); process.exit(1); }
for (const ep of list) {
  const text = PROMPT + script(ep) + "\n";
  if (outDir) { fs.mkdirSync(outDir, { recursive: true }); fs.writeFileSync(path.join(outDir, String(ep.id).padStart(3, "0") + ".txt"), text); }
  else console.log(text + "\n" + "=".repeat(40) + "\n");
}
if (outDir) console.log(`저장: ${outDir} (${list.length}개)`);
