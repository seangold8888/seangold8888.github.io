/* 12-19 Treasure Dig (bone gacha). 대표님 "추천안대로" after the Codex x Gemini x Muse meeting (review/econ_1219/MEETING_RESULT.md).
   - Opens only after the shop is done (8 outfits, 4 recipes, a second pup): kids who play a little keep their bones for the shop.
   - 150 bones a dig, 2 digs a day, 80 math treasures, every treasure the same chance (1 in 80), shown on the screen.
   - Bones only: bones come from right answers and are never sold. No timers, no "last chance", no ads.
   - Every 3 repeats = pick any treasure you do not have yet, so a collection always finishes.
   - Parents can turn it off (For Parents > Treasure Dig): the button is hidden and nothing is spent.
   State: zizzan:dig = {day, n (digs today), own [ids], rep (repeats toward the next pick), picks}. zizzan:digOff = "1". */
(function () {
  "use strict";
  var KEY = "zizzan:dig", OFF = "zizzan:digOff", BANK = "tp_coin_app", PRICE = 150, DAILY = 2, REP = 3;
  /* [emoji, name, 이름, fact, 설명]: 20 themes x 4 */
  var T = [
    ["🔺", "Triangle Cushion", "세모 쿠션", "3 sides, 3 corners", "변 3개, 꼭짓점 3개"],
    ["🟧", "Square Rug", "네모 러그", "4 equal sides, 4 right angles", "네 변의 길이가 같고 직각이 4개"],
    ["🛑", "Octagon Sign", "팔각형 표지판", "8 sides, 8 corners", "변 8개, 꼭짓점 8개"],
    ["⚪", "Circle Mat", "동그라미 매트", "No corners at all", "꼭짓점이 하나도 없어요"],
    ["🧊", "Ice Cube Stool", "얼음 큐브 의자", "A cube has 6 faces", "정육면체는 면이 6개"],
    ["📦", "Box Toy Chest", "상자 장난감함", "A box has 12 edges", "직육면체는 모서리가 12개"],
    ["🥫", "Can Drum", "깡통 북", "A cylinder has 2 circle faces", "원기둥은 원 모양 면이 2개"],
    ["🏐", "Ball Chair", "공 의자", "A sphere rolls every way", "공 모양은 어느 쪽으로도 굴러요"],
    ["🕒", "Three O'Clock Clock", "세 시 시계", "Short hand on 3, long hand on 12", "짧은바늘은 3, 긴바늘은 12"],
    ["⏰", "Alarm Clock", "자명종", "60 minutes = 1 hour", "60분 = 1시간"],
    ["⏳", "Sand Timer", "모래시계", "60 seconds = 1 minute", "60초 = 1분"],
    ["☀️", "Sun Lamp", "해님 램프", "24 hours = 1 day", "24시간 = 하루"],
    ["📅", "Calendar", "달력", "7 days = 1 week", "7일 = 1주일"],
    ["🎂", "Birthday Cake", "생일 케이크", "12 months = 1 year", "12달 = 1년"],
    ["🌙", "Moon Night-light", "달 무드등", "About 30 days from full moon to full moon", "보름달에서 다음 보름달까지 약 30일"],
    ["🗓️", "Week Planner", "주간 계획표", "About 52 weeks in a year", "1년은 약 52주"],
    ["🪙", "Coin Jar", "동전 저금통", "10 tens make 100", "10이 10개면 100"],
    ["🐷", "Piggy Bank", "돼지 저금통", "Save 5 a day: 35 in a week", "하루 5씩 모으면 1주일에 35"],
    ["💰", "Treasure Bag", "보물 주머니", "10 hundreds make 1,000", "100이 10개면 1,000"],
    ["🧾", "Shop Receipt", "가게 영수증", "Add the prices to find the total", "값을 모두 더하면 합계"],
    ["📏", "Ruler Shelf", "자 선반", "100 cm = 1 m", "100cm = 1m"],
    ["📐", "Set Square", "삼각자", "A right angle is 90°", "직각은 90°"],
    ["🧵", "Measuring Tape", "줄자", "10 mm = 1 cm", "10mm = 1cm"],
    ["🦒", "Giraffe Height Chart", "기린 키재기판", "Measure from the floor up", "키는 바닥부터 재요"],
    ["⚖️", "Balance Scale", "양팔 저울", "The heavier side goes down", "무거운 쪽이 내려가요"],
    ["🪨", "Rock Doorstop", "돌 문받침", "1,000 g = 1 kg", "1,000g = 1kg"],
    ["🧪", "Measuring Jug", "계량컵", "1,000 mL = 1 L", "1,000mL = 1L"],
    ["🥛", "Milk Bottle", "우유병", "Two 500 mL bottles = 1 L", "500mL 두 병 = 1L"],
    ["🍕", "Pizza Slice Lamp", "피자 조각 램프", "8 slices: each one is 1/8", "8조각 중 한 조각은 1/8"],
    ["🥧", "Pie Table", "파이 탁자", "4 quarters make 1 whole", "1/4이 4개면 1"],
    ["🍫", "Chocolate Shelf", "초콜릿 선반", "3/6 is the same as 1/2", "3/6은 1/2과 같아요"],
    ["🍉", "Watermelon Seat", "수박 의자", "2 halves make 1 whole", "1/2이 2개면 1"],
    ["🧮", "Abacus", "주판", "Each row is a place: ones, tens, hundreds", "줄마다 일, 십, 백의 자리"],
    ["💯", "Hundred Poster", "100 포스터", "10 rows of 10 = 100", "10개씩 10줄 = 100"],
    ["🔢", "Number Blocks", "숫자 블록", "1 + 2 + 3 + 4 = 10", "1 + 2 + 3 + 4 = 10"],
    ["🎲", "Dice Table", "주사위 탁자", "Opposite faces add up to 7", "마주 보는 면을 더하면 7"],
    ["🐝", "Honeycomb Wall", "벌집 벽지", "Hexagons fit with no gaps", "육각형은 틈 없이 맞물려요"],
    ["🌈", "Rainbow Shelf", "무지개 선반", "7 colours, always in the same order", "일곱 색이 늘 같은 순서"],
    ["🪜", "Skip-Count Ladder", "뛰어 세기 사다리", "2, 4, 6, 8, 10", "2, 4, 6, 8, 10"],
    ["🧩", "Puzzle Rug", "퍼즐 러그", "Shapes that fill the floor with no gaps", "바닥을 빈틈없이 채우는 모양"],
    ["🐾", "Paw Print Mat", "발자국 매트", "3 pups × 4 paws = 12", "강아지 3마리 × 발 4개 = 12"],
    ["🥚", "Egg Carton", "달걀판", "2 rows of 6 = 12", "6개씩 2줄 = 12"],
    ["🐙", "Octopus Toy", "문어 인형", "2 octopuses × 8 arms = 16", "문어 2마리 × 다리 8개 = 16"],
    ["🍩", "Donut Box", "도넛 상자", "3 boxes of 4 = 12", "4개씩 3상자 = 12"],
    ["🍪", "Cookie Jar", "쿠키 통", "12 cookies for 4 pups = 3 each", "쿠키 12개를 4마리에게 = 3개씩"],
    ["🦴", "Bone Bowl", "뼈다귀 그릇", "10 bones for 2 pups = 5 each", "뼈 10개를 2마리에게 = 5개씩"],
    ["🎈", "Balloon Bunch", "풍선 다발", "9 balloons in 3s = 3 groups", "풍선 9개를 3개씩 = 3묶음"],
    ["🍬", "Candy Dish", "사탕 접시", "7 for 2 = 3 each, 1 left", "7개를 2명에게 = 3개씩, 1개 남음"],
    ["🥁", "Drum", "북", "4 beats in each bar", "한 마디에 4박"],
    ["🎸", "Guitar", "기타", "6 strings = 2 groups of 3", "줄 6개 = 3개씩 2묶음"],
    ["🎹", "Piano", "피아노", "Every 7 white keys the pattern repeats", "흰 건반 7개마다 규칙이 반복돼요"],
    ["🎵", "Music Notes", "음표", "2 half notes = 1 whole note", "2분음표 2개 = 온음표 1개"],
    ["🌻", "Sunflower Pot", "해바라기 화분", "Its seeds grow in spirals", "씨앗이 나선 모양으로 자라요"],
    ["🍀", "Clover Pot", "클로버 화분", "4 leaves = 2 pairs", "잎 4장 = 2쌍"],
    ["🌷", "Tulip Bed", "튤립 화단", "3 rows of 5 = 15", "5송이씩 3줄 = 15"],
    ["🪴", "Growing Plant", "자라는 화분", "2 cm a week: 8 cm in 4 weeks", "한 주에 2cm, 4주면 8cm"],
    ["🏀", "Hoop", "농구 골대", "3 baskets of 2 points = 6", "2점 골 3개 = 6점"],
    ["🎳", "Bowling Pins", "볼링 핀", "1 + 2 + 3 + 4 = 10 pins", "1 + 2 + 3 + 4 = 핀 10개"],
    ["🎯", "Dart Board", "다트판", "Circles that share one centre", "한 중심을 함께 쓰는 동그라미들"],
    ["⚽", "Soccer Ball", "축구공", "Covered in pentagons and hexagons", "오각형과 육각형으로 덮여 있어요"],
    ["🌡️", "Thermometer", "온도계", "Water freezes at 0 °C", "물은 0°C에서 얼어요"],
    ["❄️", "Snowflake Light", "눈송이 조명", "Snowflakes have 6 points", "눈송이는 뾰족한 끝이 6개"],
    ["🌧️", "Rain Gauge", "빗물 측정컵", "Rain is measured in mm", "비의 양은 mm로 재요"],
    ["⛅", "Cloud Cushion", "구름 쿠션", "Half sun, half cloud: 1/2 + 1/2 = 1", "반은 해, 반은 구름: 1/2 + 1/2 = 1"],
    ["🥄", "Spoon Set", "숟가락 세트", "3 teaspoons = 1 tablespoon", "작은술 3번 = 큰술 1번"],
    ["🍳", "Frying Pan", "프라이팬", "2 eggs each for 3 friends = 6 eggs", "3명에게 2개씩 = 달걀 6개"],
    ["🧁", "Cupcake Tray", "컵케이크 틀", "3 rows of 4 = 12", "4개씩 3줄 = 12"],
    ["🍞", "Bread Board", "빵 도마", "Cut in half, then half again: 4 pieces", "반으로, 또 반으로 자르면 4조각"],
    ["🧭", "Compass", "나침반", "4 directions: N, E, S, W", "방향 4가지: 동서남북"],
    ["🗺️", "Treasure Map", "보물 지도", "3 steps right, 2 steps up", "오른쪽 3칸, 위로 2칸"],
    ["🚂", "Toy Train", "장난감 기차", "4 cars × 5 seats = 20", "5자리씩 4칸 = 20"],
    ["🚀", "Rocket Lamp", "로켓 램프", "Count down: 10, 9, 8 … 1", "거꾸로 세기: 10, 9, 8 … 1"],
    ["🪐", "Planet Mobile", "행성 모빌", "8 planets go around the Sun", "태양 둘레를 도는 행성 8개"],
    ["🌍", "Globe", "지구본", "Earth turns once a day", "지구는 하루에 한 바퀴 돌아요"],
    ["⭐", "Star Pillow", "별 베개", "A star shape has 5 points", "별 모양은 뾰족한 끝이 5개"],
    ["🔭", "Telescope", "망원경", "Things look 10 times closer", "10배 가까이 보여요"],
    ["🐕", "Dog Bed", "강아지 침대", "4 pups × 4 legs = 16", "강아지 4마리 × 다리 4개 = 16"],
    ["🎾", "Tennis Ball Basket", "테니스공 바구니", "10 balls, 3 taken out: 7 left", "공 10개 중 3개 꺼내면 7개"],
    ["🧸", "Teddy Shelf", "곰인형 선반", "Line them up from smallest to biggest", "작은 것부터 큰 것 순서로"],
    ["🏆", "Trophy", "트로피", "1st, 2nd, 3rd: numbers for order", "1등, 2등, 3등: 순서를 나타내는 수"]
  ];
  var N = T.length;
  var SHOP_ACC = ["cap", "headphones", "ninja", "viking", "cape", "helmet", "wings", "crown"], SHOP_REC = ["pepperoni", "mushroom", "pineapple", "golden"];
  var PUPS = ["olive", "dough", "roni", "cheddar"];

  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); return localStorage.getItem(k) === v; } catch (e) { return false; } }
  function arr(k) { try { var a = JSON.parse(get(k) || "[]"); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function today() { var d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  function bones() { return Math.max(0, parseInt(get(BANK), 10) || 0); }
  function ko() { return document.documentElement.lang === "ko"; }
  function L(en, k) { return ko() ? k : en; }
  function load() {
    var r = null; try { r = JSON.parse(get(KEY)); } catch (e) {}
    if (!r || typeof r !== "object") r = {};
    var own = []; (Array.isArray(r.own) ? r.own : []).forEach(function (i) { if (i === (i | 0) && i >= 0 && i < N && own.indexOf(i) < 0) own.push(i); });
    var s = { day: typeof r.day === "string" ? r.day : "", n: Math.max(0, Math.min(DAILY, r.n | 0)), own: own,
      rep: Math.max(0, Math.min(REP - 1, r.rep | 0)), picks: Math.max(0, Math.min(N, r.picks | 0)) };
    if (s.day !== today()) { s.day = today(); s.n = 0; }
    return s;
  }
  function save(s) { return set(KEY, JSON.stringify(s)); }
  function off() { return get(OFF) === "1"; }
  /* what is still left in the shop: [outfits, recipes, second pup (0/1)] */
  function shopLeft() {
    var acc = arr("tp_accs_app"), rec = arr("zizzan:recipes"), pups = 0;
    try { var m = JSON.parse(get("zizzan:mypup:v1")); pups = m && m.pups && typeof m.pups === "object" ? Object.keys(m.pups).filter(function (k) { return m.pups[k]; }).length : 0; } catch (e) {}
    return [SHOP_ACC.filter(function (x) { return acc.indexOf(x) < 0; }).length, SHOP_REC.filter(function (x) { return rec.indexOf(x) < 0; }).length, pups >= 2 ? 0 : 1];
  }
  function open() { var l = shopLeft(); return !l[0] && !l[1] && !l[2]; }
  function needsDig(s) { return s.own.length + s.picks < N; }
  function bankChanged() { try { window.dispatchEvent(new Event("zz-bank")); } catch (e) {} }

  /* one dig: pays first, then saves the treasure; a failed save gives the bones back */
  function dig() {
    var s = load(), b = bones();
    if (off() || !open() || !needsDig(s) || s.n >= DAILY || b < PRICE) return null;
    if (!set(BANK, String(b - PRICE))) { set(BANK, String(b)); return null; }
    var id = Math.floor(Math.random() * N), fresh = s.own.indexOf(id) < 0;
    s.n++;
    if (fresh) s.own.push(id);
    else if (++s.rep >= REP) { s.rep = 0; s.picks++; }
    if (!save(s)) { set(BANK, String(b)); return null; }
    bankChanged();
    return { id: id, fresh: fresh, s: s };
  }
  function pick(id) {
    var s = load();
    if (off() || !open() || !s.picks || !Number.isInteger(id) || id < 0 || id >= N || s.own.indexOf(id) >= 0) return false;
    s.picks--; s.own.push(id);
    return save(s);
  }

  /* ---------- screen ---------- */
  var css = "#dig .sheet{max-width:720px;background:#102b32;border-color:#cdbd91}#dig h2{color:#fff4d8}" +
    "#dig .dg-top{display:flex;gap:14px;align-items:center;justify-content:center;flex-wrap:wrap}#dig .dg-hole{position:relative;width:132px;height:120px;flex:none}" +
    "#dig .dg-hole img{position:absolute;left:8px;bottom:22px;width:116px;height:96px;object-fit:contain}" +
    "#dig .dg-hole:after{content:'';position:absolute;left:14px;right:14px;bottom:6px;height:28px;border-radius:50%;background:radial-gradient(#5b3a1e,#8a5a2b)}" +
    "#dig .dg-hole.go img{animation:dgDig .22s ease-in-out 6 alternate}#dig .dg-hole.go:before{content:'🟫 🟫';position:absolute;left:30px;bottom:30px;font-size:16px;z-index:2;animation:dgDirt .5s ease-out 3}" +
    "@keyframes dgDig{from{transform:rotate(-8deg) translateY(0)}to{transform:rotate(8deg) translateY(6px)}}@keyframes dgDirt{from{transform:translate(0,0);opacity:1}to{transform:translate(-30px,-50px);opacity:0}}" +
    "#dig .dg-info{flex:1;min-width:220px;color:#fff4d8;font-weight:700}#dig .dg-info p{margin:4px 0}#dig .dg-go{font:inherit;font-weight:900;font-size:20px;padding:12px 22px;border-radius:999px;border:0;background:linear-gradient(#ffd34d,#f59e0b);color:#3b2105;cursor:pointer;margin-top:6px}" +
    "#dig .dg-go:disabled{opacity:.45;cursor:default}#dig .dg-go img{height:1.1em;vertical-align:-.2em}#dig .dg-odds{font-size:13px;color:#cfe3d6;font-weight:600}" +
    "#dig .dg-got{margin:10px 0;padding:12px;border-radius:16px;background:#1b4244;color:#fff4d8;text-align:center}#dig .dg-got i{display:block;font-style:normal;font-size:64px;line-height:1.1;animation:dgPop .5s cubic-bezier(.2,1.6,.4,1)}" +
    "#dig .dg-got b{display:block;font-size:20px}#dig .dg-got small{display:block;font-size:16px;color:#fde68a;margin-top:2px}@keyframes dgPop{from{transform:scale(.2) translateY(30px);opacity:0}to{transform:none;opacity:1}}" +
    "#dig .dg-finish{color:#ffd978;font-size:20px}#dig .dg-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(52px,1fr));gap:6px;margin-top:10px}" +
    "@media(prefers-reduced-motion:reduce){#dig .dg-got i{animation:none}}" +
    "#dig .dg-grid button{font:inherit;aspect-ratio:1;border-radius:12px;border:1px solid #b8d3bd55;background:#1b4244;font-size:28px;color:#fff4d8;cursor:pointer;padding:0}" +
    "#dig .dg-grid button.no{font-size:18px;color:#ffffff55;font-weight:900}#dig .dg-grid button.pk{border:2px dashed #ffd34d;color:#ffd34d}#dig .dg-grid button.sel{outline:3px solid #ffd34d}" +
    "#dig .dg-lock{color:#fff4d8;font-weight:700}#dig .dg-lock ul{list-style:none;padding:0}#dig .dg-lock li{margin:4px 0}#dig .dg-lock li:before{content:'\\2022  ';color:#ffd34d}";
  var modal = null, sel = -1, last = null, busy = false;
  function closeDig() {
    if (!modal || !modal.open) return;
    modal.close();
    modal.hidden = true;
    var button = document.getElementById("digBtn");
    (button.hidden ? document.getElementById("parentBtn") : button).focus({preventScroll:true});
  }
  function build() {
    if (modal) return;
    var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    modal = document.createElement("dialog"); modal.className = "modal"; modal.id = "dig"; modal.hidden = true; modal.setAttribute("data-noko", "");
    modal.setAttribute("aria-labelledby", "digTitle");
    modal.innerHTML = '<div class="sheet"><button type="button" class="x" id="digClose" aria-label="' + L("Close", "닫기") + '">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg></button>' +
      '<h2 id="digTitle"></h2><div id="digBody"></div></div>';
    document.body.appendChild(modal);
    modal.querySelector("#digClose").addEventListener("click", closeDig);
    modal.addEventListener("cancel", function (e) { e.preventDefault(); closeDig(); });
    modal.addEventListener("keydown", function (e) {
      if (e.key !== "Tab" || e.defaultPrevented) return;
      var stops = modal.querySelectorAll("button:enabled");
      if (document.activeElement === stops[e.shiftKey ? 0 : stops.length - 1]) {
        e.preventDefault();
        stops[e.shiftKey ? stops.length - 1 : 0].focus();
      }
    });
    modal.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      if (b.id === "digGo") return go();
      if (b.dataset.t != null) {
        var id = +b.dataset.t, s = load();
        if (s.picks && s.own.indexOf(id) < 0) { if (pick(id)) { last = { id: id, fresh: true, picked: true }; sel = id; } }
        else if (s.own.indexOf(id) >= 0) { sel = id; last = null; }
        draw();
        modal.querySelector('[data-t="' + id + '"]')?.focus({preventScroll:true});
        modal.querySelector(".dg-got")?.scrollIntoView({block:"nearest"});
      }
    });
  }
  function pupPic() { var v = parseInt(get("zizzan:pack:v1:active"), 10); return "parade/art/g/dog_" + PUPS[v >= 0 && v < 4 ? v : 0] + "_1.webp"; }
  function card(id, head) {
    var t = T[id];
    return '<div class="dg-got" role="status">' + (head ? "<small>" + head + "</small>" : "") + '<i aria-hidden="true">' + t[0] + "</i><b>" + L(t[1], t[2]) + "</b><small>" + L(t[3], t[4]) + "</small></div>";
  }
  function draw() {
    if (!modal) return;
    modal.querySelector("#digTitle").textContent = L("Treasure Dig", "보물 파기");
    var body = modal.querySelector("#digBody"), s = load(), b = bones();
    if (!open()) {
      var l = shopLeft();
      body.innerHTML = '<div class="dg-lock"><p>' + L("Your pup can dig for treasure once the shop is done:", "상점을 다 채우면 강아지가 보물을 파 줘요:") + "</p><ul>" +
        (l[0] ? "<li>" + L("Outfits left: ", "남은 옷: ") + l[0] + "</li>" : "") + (l[1] ? "<li>" + L("Pizza recipes left: ", "남은 피자 레시피: ") + l[1] + "</li>" : "") +
        (l[2] ? "<li>" + L("Adopt a second pup in the village", "마을에서 두 번째 강아지 입양하기") + "</li>" : "") + "</ul><p>" +
        L("80 math treasures are waiting. Keep solving sums for bones!", "수학 보물 80개가 기다려요. 문제를 풀어 뼈다귀를 모아요!") + "</p></div>";
      return;
    }
    var left = DAILY - s.n, can = left > 0 && b >= PRICE;
    var h = '<div class="dg-top"><div class="dg-hole" id="digHole"><img alt="" src="' + pupPic() + '"></div><div class="dg-info">' +
      "<p>" + L("Treasures ", "모은 보물 ") + s.own.length + " / " + N + "</p>";
    if (s.own.length === N) {
      h += '<p class="dg-finish" role="status">' + L("Collection complete!", "보물 도감을 완성했어요!") + "</p><p>" +
        L("Pick a treasure to explore its math fact.", "보물을 눌러 숨은 수학 이야기를 읽어 봐요.") + "</p>";
    } else if (!needsDig(s)) {
      h += '<p class="dg-finish" role="status">' + L("Choose the last treasures for free!", "남은 보물은 무료로 골라요!") +
        "</p><p>" + L("Tap a ★ to fill your collection.", "★ 칸을 눌러 도감을 완성해요.") + "</p>";
    } else h +=
      "<p>" + L("Digs left today: ", "오늘 남은 파기: ") + left + " / " + DAILY + "</p>" +
      "<p>" + L("Repeats ", "겹친 보물 ") + s.rep + " / " + REP + L(" = choose one you don't have", " = 없는 보물 하나 고르기") + "</p>" +
      '<button type="button" class="dg-go" id="digGo"' + (can && !busy ? "" : " disabled") + '>' + L("Dig!", "파기!") + ' <img src="village/bone.webp" alt="' + L("bones", "뼈다귀") + '"> ' + PRICE + "</button>" +
      (left <= 0 ? "<p>" + L("Your pup is resting. More digs tomorrow!", "강아지가 쉬는 중이에요. 내일 또 파요!") + "</p>" : b < PRICE ? "<p>" + L("Solve sums to earn ", "문제를 풀어 뼈다귀 ") + (PRICE - b) + L(" more bones.", "개를 더 모아요.") + "</p>" : "") +
      '<p class="dg-odds">' + L("Every treasure has the same chance: 1 in 80 (1.25%). Bones only, never money.", "모든 보물이 나올 확률은 똑같이 80분의 1(1.25%)이에요. 뼈다귀로만 파요, 돈은 쓰지 않아요.") + "</p>";
    h += "</div></div>";
    if (s.picks && needsDig(s)) h += '<p class="dg-lock">' + L("You can choose a treasure! Tap one with a ★.", "보물을 하나 고를 수 있어요! ★ 칸을 눌러요.") + " (" + s.picks + ")</p>";
    if (last) h += card(last.id, last.picked ? L("You chose it!", "골랐어요!") : last.fresh ? L("New treasure!", "새 보물!") : L("Repeat! It counts toward a choice.", "겹쳤어요! 고르기 칸이 채워져요."));
    else if (sel >= 0 && s.own.indexOf(sel) >= 0) h += card(sel, "");
    h += '<div class="dg-grid">' + T.map(function (t, i) {
      var has = s.own.indexOf(i) >= 0;
      return '<button type="button" data-t="' + i + '" class="' + (has ? "" : s.picks ? "no pk" : "no") + (i === sel ? " sel" : "") + '"' + (has || s.picks ? "" : " disabled") +
        ' aria-label="' + (has ? L(t[1], t[2]) : s.picks ? L("Choose " + t[1], t[2] + " 고르기") : L("Not found yet", "아직 못 찾음")) + '">' + (has ? t[0] : s.picks ? "★" : "?") + "</button>";
    }).join("") + "</div>";
    var focused = body.contains(document.activeElement) && document.activeElement;
    body.innerHTML = h;
    if (focused) {
      // The paid action is disabled during its animation. Keep focus on a safe control.
      var tile = focused.dataset.t != null && body.querySelector('[data-t="' + focused.dataset.t + '"]:enabled');
      (tile || modal.querySelector("#digClose")).focus();
    }
  }
  function go() {
    if (busy) return;
    var r = dig(); if (!r) { draw(); return; }
    busy = true; last = null; sel = -1; draw();
    var hole = modal.querySelector("#digHole");
    var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (hole && !still) hole.classList.add("go");
    setTimeout(function () { busy = false; last = r; sel = r.id; draw(); }, still ? 200 : 1400);
  }
  function show() {
    if (off()) return;
    build(); last = null; sel = -1; draw(); modal.hidden = false;
    if (!modal.open) modal.showModal();
    modal.querySelector(".sheet").scrollTop = 0;
    modal.querySelector("#digClose").focus({preventScroll:true});
  }

  /* home button + parent switch */
  function boot() {
    var btn = document.getElementById("digBtn");
    if (btn) btn.addEventListener("click", show);
    var ps = document.getElementById("digParent");
    function drawParent() {
      if (!ps) return;
      var focused = document.activeElement && document.activeElement.id === "digParentBtn";
      var on = !off();
      ps.innerHTML = "<h3>" + L("Treasure Dig", "보물 파기") + "</h3><p>" +
        L("After the shop is done, your child can spend game bones on 80 math treasures: 150 bones a dig, 2 a day, every treasure 1 in 80 (1.25%). Every 3 repeats lets your child choose a missing one. Bones are earned by right answers and are never sold.",
          "상점을 다 채운 뒤에는 게임에서 모은 뼈다귀로 수학 보물 80개를 파낼 수 있어요. 한 번에 150개, 하루 2번, 보물마다 확률은 80분의 1(1.25%)이에요. 겹친 보물 3개마다 없는 보물을 하나 고를 수 있어요. 뼈다귀는 정답으로만 모이고 판매하지 않아요.") +
        '</p><button class="pbtn" id="digParentBtn" type="button" aria-pressed="' + on + '">' + (on ? L("Treasure Dig: on", "보물 파기: 켜짐") : L("Treasure Dig: off", "보물 파기: 꺼짐")) + "</button>";
      if (focused) ps.querySelector("#digParentBtn").focus({ preventScroll: true });
      ps.querySelector("#digParentBtn").addEventListener("click", function () {
        if (off()) { try { localStorage.removeItem(OFF); } catch (e) {} } else set(OFF, "1");
        sync();
      });
    }
    /* 12-23 a new player saw a locked button for weeks: it comes when the shop is nearly done (3 things left) or a treasure is owned. */
    function near() { var s = load(), l = shopLeft(); return s.own.length + s.picks > 0 || l[0] + l[1] + l[2] <= 3; }
    function place(now) {
      if (!btn || now !== true && modal && modal.open) return;
      btn.hidden = off() || !near();
      btn.style.display = btn.hidden ? "none" : "";  // .pill sets display:flex even when hidden
    }
    ["zz-bank", "pageshow", "focusin"].forEach(function (e) { window.addEventListener?.(e, place); });
    function sync() {
      place(true); closeDig();
      drawParent();
    }
    sync();
    window.addEventListener?.("progressreset", sync);
    window.addEventListener?.("storage", function (e) { if (!e.key || e.key === OFF) sync(); });
    var parent = document.getElementById("parent");
    if (parent && window.MutationObserver) new MutationObserver(function () { if (!parent.hidden) drawParent(); }).observe(parent, { attributes: true, attributeFilter: ["hidden"] });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
  window.ZDig = { N: N, PRICE: PRICE, DAILY: DAILY, REP: REP, items: T, state: load, open: open, shopLeft: shopLeft, dig: dig, pick: pick, show: show };
})();
