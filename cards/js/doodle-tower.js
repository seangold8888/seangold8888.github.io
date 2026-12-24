// 낙서 탑 — 문제 대결 (하루 한 층, 일곱 층).
// 수학 문제(공용 GameQuiz)를 맞히면 내 카드가 낙서 괴물을 지운다. 기존 카드 엔진·카드 수치·저장 기록은 쓰지 않는다.
(function (root, factory) {
  "use strict";
  const api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.CardDoodleTower = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function (root) {
  "use strict";

  const HEARTS = 3;            // 화면의 하트 수. 속으로는 반쪽(6)으로 센다: 처음에 못 맞힌 문제 하나가 하트 반 개
  const LIFE = HEARTS * 2;
  // 일곱 층. trick = 그 층 괴물만의 꾀(숫자 하나씩만 다르다)
  const FLOORS = Object.freeze([
    { id: "squiggle", floor: 1, name: "꼬불이", hp: 175, element: "fire", intro: "헤헤! 지울 수 있으면 지워 봐!", low: "으앗, 거의 다 지워졌잖아!" },
    { id: "blot", floor: 2, name: "얼룩이", hp: 175, element: "wood", heal: 10, trick: "틀리면 물감이 다시 번져요!", intro: "틀리면 다시 번질 거야!", low: "안 돼, 물감이 말라 간다!" },
    { id: "stub", floor: 3, name: "뭉툭이", hp: 200, element: "water", bonus: 30, trick: "콤보 3마다 껍질이 확 벗겨져요!", intro: "내 껍질은 콤보로만 벗겨져!", low: "으으, 더 뭉툭해졌어!" },
    { id: "wonky", floor: 4, name: "삐뚤이", hp: 175, element: "earth", every: 3, trick: "세 문제마다 한꺼번에 던져요!", intro: "모았다가 한꺼번에 던질 거야!", low: "어어, 쓰러진다~!" },
    { id: "splash", floor: 5, name: "철퍽이", hp: 175, element: "water", every: 1, trick: "한 문제마다 바로 던져요!", intro: "철퍽! 쉴 틈 없이 던진다!", low: "먹물이 바닥났어!" },
    { id: "curl", floor: 6, name: "돌돌이", hp: 190, element: "wood", bigAfter: 1, trick: "큰 공격이 한 문제 만에 켜져요!", intro: "큰 공격 아니면 간지럽지도 않아!", low: "돌돌 풀린다아!" },
    { id: "boss", floor: 7, name: "끄적 대장", hp: 180, element: "metal", redraw: 40, boss: true, trick: "반쯤 지우면 자기를 다시 그려요!", intro: "내가 이 탑의 대장, 끄적이다!", low: "내… 내 왕관이!" }
  ].map(foe => Object.freeze(Object.assign({ heal: 0, bonus: 20, every: 2, bigAfter: 2, redraw: 0, trick: "", art: "art/doodle/" + foe.id + ".webp" }, foe))));
  const TOP = FLOORS.length;
  const FRIEND = { art: "art/doodle/friend.webp" };   // 친구가 된 끄적 대장(끝 장면과 스티커)
  // 콤보가 오를 때마다 별 소리가 한 음씩 높아진다(도레미파솔라시도).
  const COMBO_RATES = Object.freeze([1, 1.122, 1.26, 1.335, 1.498, 1.682, 1.888, 2]);

  /* ---------- 규칙(화면 없음) ---------- */
  function newDuel(foe, hp) {
    return { foe: foe, max: foe.hp, hp: hp == null ? foe.hp : hp, life: LIFE, combo: 0, best: 0, solved: 0, firsts: 0, pair: [], over: "", lastBig: false, redrawn: false };
  }
  function bigOpen(duel) { return duel.solved >= duel.foe.bigAfter; }
  function power(big, strong) { return (big ? 35 : 20) + (strong ? 5 : 0); }
  // 틀린 뒤 이만큼은 생각하고, 다음 한 번에 맞는 답을 골라야 "잘 고쳤다". 보기를 연달아 누르면 아니다.
  const THINK = 1200;
  // 문제 하나를 푼 결과. 처음에 맞히면 크게 지운다. 고쳐 맞히면 톡은 조금(5), 잘 고치면(careful) 15. 큰 공격은 하나도 못 지운다.
  function solve(duel, big, firstTry, strong, careful) {
    const before = duel.combo, old = duel.hp, foe = duel.foe;
    const hit = firstTry ? power(big, strong) : big ? 0 : careful ? 15 : 5;
    duel.combo = firstTry ? before + (big ? 2 : 1) : 0;
    const bonus = firstTry && Math.floor(duel.combo / 3) > Math.floor(before / 3) ? foe.bonus : 0;
    duel.best = Math.max(duel.best, duel.combo);
    duel.solved += 1;
    if (firstTry) duel.firsts += 1;
    duel.hp = Math.max(0, old - hit - bonus);
    duel.lastBig = Boolean(big && firstTry);
    const heal = !firstTry && duel.hp ? Math.min(careful ? foe.heal / 2 : foe.heal, duel.max - duel.hp) : 0;
    duel.hp += heal;
    // 예고 칸: 0 = 방패, 1 = 낙서 하나(하트 반 개), 2 = 큰 공격을 놓침(하트 한 개)
    duel.pair.push(firstTry ? 0 : big ? 2 : 1);
    if (!duel.hp) duel.over = "win";
    return { hit: hit, bonus: bonus, heal: heal, combo: duel.combo, firstTry: Boolean(firstTry), big: Boolean(big), won: !duel.hp };
  }
  // 칸이 다 찼으면 괴물 차례: "shield"(다 처음에 맞힘) | "hurt"(방패가 안 찬 칸만큼 맞는다) | ""(아직)
  function foeTurn(duel) {
    if (duel.over || duel.pair.length < duel.foe.every) return "";
    const cost = duel.pair.reduce((sum, miss) => sum + miss, 0);
    duel.pair = [];
    if (!cost) return "shield";
    duel.life = Math.max(0, duel.life - cost);
    if (!duel.life) duel.over = "lose";
    return "hurt";
  }
  // 대장: 처음 반쯤 지워졌을 때 한 번, 자기를 다시 그린다.
  function redraw(duel) {
    if (duel.over || duel.redrawn || !duel.foe.redraw || duel.hp > duel.max / 2) return 0;
    duel.redrawn = true;
    duel.hp += duel.foe.redraw;
    return duel.foe.redraw;
  }
  // 두 바퀴째(금빛 탑)부터 층마다 있는 임무. 해내면 금별.
  const MISSIONS = Object.freeze({ combo: "🔥 콤보 5 만들기", hearts: "❤️ 하트 안 잃기", big: "💥 큰 공격으로 끝내기" });
  const missionOf = foe => ["combo", "hearts", "big"][(foe.floor - 1) % 3];
  function missionDone(duel) {
    const kind = missionOf(duel.foe);
    return duel.over === "win" && (kind === "combo" ? duel.best >= 5 : kind === "hearts" ? duel.life === LIFE : duel.lastBig);
  }

  /* ---------- 며칠 기록: 새 키 하나만 쓴다 ---------- */
  const KEY = "cards_doodle_tower_v1";
  const two = n => String(n).padStart(2, "0");
  function today() { const d = new Date(); return d.getFullYear() + "-" + two(d.getMonth() + 1) + "-" + two(d.getDate()); }
  function cleanKid(raw) {
    const r = raw && typeof raw === "object" ? raw : {};
    const int = (v, low, high) => Math.min(high, Math.max(low, Math.floor(Number(v)) || 0));
    const ids = list => FLOORS.map(foe => foe.id).filter(id => Array.isArray(list) && list.includes(id));
    return { lap: int(r.lap, 1, 9999), floor: int(r.floor, 0, TOP), climbDay: /^\d{4}-\d\d-\d\d$/.test(r.climbDay) ? r.climbDay : "",
      stickers: ids(r.stickers), gold: ids(r.gold), bestCombo: int(r.bestCombo, 0, 999), seen: r.seen === true };
  }
  let memory = {};   // 저장이 막힌 기기에서는 화면이 열려 있는 동안만 기억한다
  function readKids() {
    try {
      const raw = root.localStorage.getItem(KEY);
      const book = raw ? JSON.parse(raw) : null;
      if (book && book.kids && typeof book.kids === "object" && !Array.isArray(book.kids)) return book.kids;
      if (raw === null) return memory;
    } catch (error) { return memory; }
    return {};
  }
  // 7층까지 오른 다음 날에는 새 바퀴가 1층부터 열린다. 스티커와 금별은 그대로.
  function towerOf(kidId, day) {
    const t = cleanKid(readKids()[kidId]);
    if (t.floor >= TOP && t.climbDay !== day) { t.lap += 1; t.floor = 0; }
    return t;
  }
  function saveTower(kidId, tower) {
    const kids = Object.assign({}, readKids(), { [kidId]: tower });
    memory = kids;
    try { root.localStorage.setItem(KEY, JSON.stringify({ version: 1, kids: kids })); } catch (error) {}
  }
  const climbed = (tower, day) => tower.climbDay === day;
  // 이긴 판을 적는다: 오늘의 층이면 한 층 오르고(하루 한 번), 아니면 연습(콤보 기록과 금별만).
  function recordWin(tower, duel, day) {
    const foe = duel.foe, up = foe.floor === tower.floor + 1 && !climbed(tower, day);
    const oldBest = tower.bestCombo;
    if (up) {
      tower.floor = foe.floor;
      tower.climbDay = day;
      if (!tower.stickers.includes(foe.id)) tower.stickers.push(foe.id);
    }
    const gold = tower.lap > 1 && foe.floor <= tower.floor && !tower.gold.includes(foe.id) && missionDone(duel);
    if (gold) tower.gold.push(foe.id);
    tower.bestCombo = Math.max(oldBest, duel.best);
    return { up: up, gold: gold, newBest: duel.best > oldBest };
  }
  function isStrong(card, foe) {
    const chart = root && root.CardEngine && root.CardEngine.ELEMENT_CHART;
    return Boolean(chart && chart[foe.element] && card && chart[foe.element].weakTo === card.element);
  }

  /* ---------- 화면 ---------- */
  let host = null, screen = null, ui = null, duel = null, card = null, foe = null, kid = "", run = 0, busy = false, shownAt = 0;
  let kit = null, kitOf = null, bus = null, busOf = null, foeImage = null, erased = 0, eraseFrame = 0;
  const images = {};                 // 층별 괴물 그림(못 받은 그림도 다시 청하지 않는다)
  const TRACK = "../../cards/audio/doodle-tower";   // 공용 재생기는 assets/bgm/ 에서 시작한다
  const reduced = () => Boolean(root.matchMedia && root.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  // 새 화면이 실제로 그려진 때부터 잰다(느린 기기에서는 그리는 데만 0.3초가 넘기도 한다)
  function shown(extra) {
    shownAt = performance.now() + (extra || 0);
    requestAnimationFrame(() => requestAnimationFrame(() => { shownAt = Math.max(shownAt, performance.now()); }));
  }
  function button(className, onTap) {
    const node = el("button", className);
    node.type = "button";
    // 화면이 막 바뀐 순간, 앞 화면을 누르던 손가락이 새 단추를 잘못 누르지 않게 한다
    node.addEventListener("click", event => { if (event.timeStamp - shownAt > 380) onTap(event); });
    return node;
  }

  /* 소리: 카드게임의 소리 장치(CardAudio)와 소리 끄기 설정을 그대로 따른다 */
  function audio() { return root.CardAudio.isMuted() ? null : root.CardAudio.prime(); }
  function output() {
    const ac = audio();
    if (!ac) return null;
    if (busOf !== ac) {
      const gain = ac.createGain();
      gain.gain.value = 1.3;
      if (!root.CardAudio.connectVoice(gain)) return null;
      bus = gain; busOf = ac;
    }
    return bus;
  }
  // 화면을 껐다 켜면 CardAudio 가 소리 장치를 새로 만든다. 닫힌 장치의 소리는 끝났다는 알림이 안 와서
  // 재생기의 동시 소리 칸을 계속 차지하므로, 장치가 바뀌면 재생기도 새로 만든다.
  function loadSounds() {
    if (!root.GameSfx || !output() || kitOf === busOf) return;
    kitOf = busOf;
    kit = root.GameSfx.create({ ctx: audio, out: output, max: 20,
      names: ["star", "m_paper", "poke", "combo", "hitbig", "firework", "unlock", "block", "throwit", "hurt", "bossin", "winbig", "cheer", "lose", "tap", "pop", "stamp", "golden", "splash", "roar", "page"] });
    kit.load();
  }
  function sound(name, vol, rate, at) {
    if (!output()) return;
    loadSounds();
    if (kit) kit.play(name, { vol: vol, rate: rate || 1, at: at || 0 });
  }

  function music() {
    if (!root.CardBgm) return;
    const boss = foe && foe.boss && !ui.duel.hidden;
    root.CardBgm.setTrack(boss ? "cards-boss" : root.CardBgm.hasFailed() ? "cards-battle" : TRACK);
  }

  /* 지우개 연출: 괴물 그림을 캔버스에 그려 두고, 아래에서 위로 지그재그로 문질러 지운다. 얼굴이 맨 나중에 지워진다. */
  function strokePoint(t) {
    const w = ui.canvas.width, h = ui.canvas.height, rows = 9, y = t * rows, row = Math.min(rows - 1, Math.floor(y)), f = y - row;
    return { x: (row % 2 ? 1 - f : f) * w, y: h - (row + f) * (h / rows) * 1.02 + Math.sin(t * 90) * 7 };
  }
  function resetFoe() {
    cancelAnimationFrame(eraseFrame);
    erased = 0;
    const g = ui.canvas.getContext("2d");
    g.globalCompositeOperation = "source-over";
    g.clearRect(0, 0, ui.canvas.width, ui.canvas.height);
    if (foeImage && foeImage.naturalWidth) g.drawImage(foeImage, 0, 0, ui.canvas.width, ui.canvas.height);
    else { g.font = Math.round(ui.canvas.width * .7) + "px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("🖍️", ui.canvas.width / 2, ui.canvas.height / 2); }
  }
  function rub(from, to) {
    const g = ui.canvas.getContext("2d");
    g.globalCompositeOperation = "destination-out";
    g.lineCap = g.lineJoin = "round";
    g.lineWidth = ui.canvas.height / 9 * 1.45;
    g.beginPath();
    for (let t = from, first = true; ; t = Math.min(to, t + .004)) {
      const p = strokePoint(t);
      if (first) g.moveTo(p.x, p.y); else g.lineTo(p.x, p.y);
      first = false;
      if (t >= to) break;
    }
    g.stroke();
  }
  // 누른 그 순간 첫 자국이 나고, 나머지는 0.4초 동안 문지른다.
  function eraseTo(target) {
    cancelAnimationFrame(eraseFrame);
    const from = erased, start = performance.now(), span = reduced() ? 0 : 420;
    const step = now => {
      const k = span ? Math.min(1, .12 + (now - start) / span) : 1, next = from + (target - from) * k;
      rub(erased, next);
      erased = next;
      const p = strokePoint(next);
      ui.sponge.style.left = p.x / ui.canvas.width * 100 + "%";
      ui.sponge.style.top = p.y / ui.canvas.height * 100 + "%";
      ui.sponge.classList.toggle("on", k < 1);
      if (k < 1) eraseFrame = requestAnimationFrame(step);
      else if (target >= 1) ui.canvas.getContext("2d").clearRect(0, 0, ui.canvas.width, ui.canvas.height);
    };
    step(start);
  }

  // 남은 체력만큼 지워진 그림으로 맞춘다(다시 그려지는 꾀, 이어서 도전)
  function repaint() {
    resetFoe();
    const mark = 1 - duel.hp / duel.max;
    if (mark > 0) rub(0, mark);
    erased = mark;
  }

  function replay(node, name) {
    node.classList.remove(name);
    void node.offsetWidth;
    node.classList.add(name);
  }
  function float(text, className) {
    const node = el("b", "dt-float " + (className || ""), text);
    ui.foeBox.appendChild(node);
    setTimeout(() => node.remove(), 1100);
  }
  function crumbs(count) {
    if (reduced()) return;
    for (let i = 0; i < count; i += 1) {
      const bit = el("i", "dt-crumb");
      bit.style.cssText = "--x:" + Math.round(Math.random() * 220 - 110) + "px;--y:" + Math.round(40 + Math.random() * 90) + "px;left:" + (25 + Math.random() * 50) + "%;top:" + (25 + Math.random() * 50) + "%;background:" + ["#ff9d2e", "#ffd34d", "#2fc6b4", "#fff3d6"][i % 4];
      ui.foeBox.appendChild(bit);
      setTimeout(() => bit.remove(), 800);
    }
  }
  function say(text) { ui.say.textContent = text; ui.say.hidden = !text; if (text) replay(ui.say, "pop"); }

  function build() {
    screen = document.getElementById("doodleScreen");
    ui = {};
    screen.replaceChildren();
    ui.tower = el("div", "dt-tower");
    ui.pick = el("div", "dt-pick");
    ui.duel = el("div", "dt-duel");
    ui.end = el("div", "dt-end");

    const hud = el("div", "dt-hud");
    hud.append(button("ghost-button dt-back", showTower));
    hud.firstChild.textContent = "← 탑";
    ui.hearts = el("div", "dt-hearts");
    ui.combo = el("div", "dt-combo");
    hud.append(ui.hearts, ui.combo);

    const stage = el("div", "dt-stage");
    ui.hero = el("figure", "dt-hero");
    ui.heroImage = el("img");
    ui.heroImage.alt = "";
    ui.heroName = el("figcaption");
    ui.hero.append(ui.heroImage, ui.heroName);
    ui.shield = el("span", "dt-shield", "🛡️");
    ui.hero.append(ui.shield);
    ui.foe = el("div", "dt-foe");
    const plate = el("div", "dt-plate");
    ui.foeName = el("strong");
    ui.bar = el("span", "dt-bar");
    ui.fill = el("i");
    ui.bar.append(ui.fill);
    ui.warn = el("span", "dt-warn");
    plate.append(ui.foeName, ui.bar, ui.warn);
    ui.foeBox = el("div", "dt-foe-box");
    ui.ghost = el("img", "dt-ghost");
    ui.ghost.alt = "";
    ui.canvas = el("canvas");
    ui.sponge = el("span", "dt-sponge", "🧽");
    ui.say = el("p", "dt-say");
    ui.foeBox.append(ui.ghost, ui.canvas, ui.sponge, ui.say);
    ui.foe.append(plate, ui.foeBox);
    ui.shot = el("span", "dt-shot", "🖍️");
    stage.append(ui.hero, ui.foe, ui.shot);
    ui.stage = stage;

    ui.actions = el("div", "dt-actions");
    ui.tok = button("dt-act dt-tok", () => attack(false));
    ui.big = button("dt-act dt-big", () => attack(true));
    ui.actions.append(ui.tok, ui.big);
    ui.duel.append(hud, stage, ui.actions);
    ui.how = el("div", "dt-end dt-how");
    ui.how.hidden = true;
    screen.append(ui.tower, ui.pick, ui.duel, ui.end, ui.how);
  }

  function show(part) {
    ["tower", "pick", "duel", "end"].forEach(name => { ui[name].hidden = name !== part && !(part === "end" && name === "duel"); });
    shown();
  }

  const kidName = () => { const who = root.GameQuiz.kidById(kid); return who ? who.name : ""; };
  const fill = (image, item) => {
    image.src = host.artUrl(item);
    image.alt = "";
    const position = root.CardView.artPosition && root.CardView.artPosition[item.id];
    image.style.objectPosition = position || "";
    return image;
  };
  const foePicture = (item, className) => {
    const image = el("img", className || "");
    image.src = item.art;
    image.alt = "";
    return image;
  };
  // 지금 진행 중이던 판·문제 창·목소리를 모두 정리한다
  function settle() {
    run += 1;
    busy = false;
    cancelAnimationFrame(eraseFrame);
    if (root.GameQuiz.isOpen()) root.GameQuiz.close();
    if (root.CardFamilyVoice) root.CardFamilyVoice.stop();
    duel = null;
    ui.how.hidden = true;
  }

  // 첫 화면 띠: 오늘 몇 층인지, 누가 기다리는지
  function refreshEntry() {
    const entry = document.getElementById("doodleEntry"), line = entry.querySelector(".dt-entry-floor"), image = entry.querySelector("img");
    const id = root.GameQuiz.currentKid(), day = today(), t = id ? towerOf(id, day) : cleanKid(null);
    const done = climbed(t, day), next = FLOORS[Math.min(TOP - 1, t.floor)], top = t.floor >= TOP;
    line.textContent = top ? "끄적 대장을 이겼어요! 내일은 금빛 탑" : done ? "오늘 " + t.floor + "층 성공! 내일은 " + (t.floor + 1) + "층" : "오늘은 " + next.floor + "층 · " + next.name + (t.lap > 1 ? " ⭐" : "");
    entry.querySelector("b").textContent = done ? "탑 구경하기 →" : "탑 오르기 →";
    entry.classList.toggle("gold", t.lap > 1);
    entry.querySelector("em").hidden = t.stickers.length > 0;   // 한 층이라도 오른 아이에게는 새것이 아니다
    image.src = (top ? FRIEND : next).art;
    image.classList.toggle("shade", done && !top && !t.stickers.includes(next.id));
  }

  async function enter() {
    const mine = ++run;
    root.CardAudio.prime();
    root.CardAudio.select();
    loadSounds();
    const picked = root.GameQuiz.currentKid() || await root.GameQuiz.pickKid({ title: "누가 탑에 올라가요?" });
    if (mine !== run || !picked) return;
    host.showScreen("doodle");
    screen.hidden = false;
    showTower();
  }
  function leave() {
    settle();
    screen.hidden = true;
    refreshEntry();
    host.showScreen("collection");
  }

  /* 탑: 오늘의 층 + 스티커판 일곱 칸 */
  function showTower() {
    settle();
    foe = null;
    kid = root.GameQuiz.currentKid();
    const day = today(), t = towerOf(kid, day), done = climbed(t, day), top = t.floor >= TOP, golden = t.lap > 1;
    const next = FLOORS[Math.min(TOP - 1, t.floor)], met = t.stickers.includes(next.id);
    const bar = el("div", "dt-pick-top");
    const back = button("ghost-button dt-back", leave);
    back.textContent = "← 모험 홈";
    const who = button("dt-who", async () => {
      const mine = run;
      await root.GameQuiz.pickKid({ title: "누가 탑에 올라가요?" });
      if (mine === run) showTower();
    });
    who.textContent = kidName() + " 차례 ⇄";
    const ask = button("dt-who dt-ask", () => showHow());
    ask.textContent = "?";
    ask.setAttribute("aria-label", "놀이 방법");
    const right = el("span", "dt-bar-right");
    right.append(ask, who);
    bar.append(back, right);

    const now = el("div", "dt-today" + (done ? " done" : ""));
    const copy = el("div");
    copy.append(el("small", "", (golden ? "금빛 탑 " + t.lap + "바퀴째" : "낙서 탑") + (done ? " · 오늘은 여기까지!" : " · 오늘의 층")));
    if (top) copy.append(el("h2", "", "탑 꼭대기까지 다 올랐어요!"), el("p", "", "내일은 ⭐ 금별을 모으는 금빛 탑이 열려요."));
    else if (done) copy.append(el("h2", "", t.floor + "층 성공! 내일은 " + next.floor + "층"), el("p", "", met ? "내일은 " + next.name + "를 다시 만나요." : "누가 기다릴까요? 내일 만나요!"));
    else {
      copy.append(el("h2", "", next.floor + "층 " + next.name), el("p", "", next.trick || "문제를 맞히면 낙서가 지워져요!"));
      if (golden) copy.append(el("p", "dt-mission", t.gold.includes(next.id) ? "⭐ 금별을 이미 모았어요" : "⭐ 금별 임무: " + MISSIONS[missionOf(next)]));
      const go = button("primary-button dt-go", () => showPick(next));
      go.textContent = next.floor + "층 도전!";
      copy.append(go);
    }
    now.append(foePicture(top ? FRIEND : next, done && !top && !met ? "shade" : ""), copy);

    const board = el("div", "dt-board");
    FLOORS.forEach(item => {
      const got = t.stickers.includes(item.id), here = !done && item === next;
      const cell = button("dt-cell" + (got ? " got" : "") + (here ? " here" : "") + (item.boss ? " boss" : "") + (t.gold.includes(item.id) ? " gold" : ""), () => showPick(item));
      cell.dataset.floor = item.floor;
      // 스티커가 있으면 언제든 다시 만나 연습할 수 있다. 아직 못 간 층은 까만 그림자.
      cell.disabled = !got && !here;
      cell.append(foePicture(item.boss && got && !here ? FRIEND : item), el("span", "", item.floor + "층"));
      cell.setAttribute("aria-label", item.floor + "층 " + (got ? item.name + " 스티커, 다시 만나기" : here ? "오늘의 층" : "아직 못 가요"));
      if (t.gold.includes(item.id)) cell.append(el("em", "", "⭐"));
      board.append(cell);
    });
    const count = el("p", "dt-count", "낙서 스티커 " + t.stickers.length + " / " + TOP + (golden ? "  ·  ⭐ " + t.gold.length + " / " + TOP : "") + (t.bestCombo ? "  ·  🔥 최고 콤보 " + t.bestCombo : ""));
    const tip = el("p", "dt-tip", t.stickers.length ? "스티커를 누르면 다시 만나서 연습해요." : "하루에 한 층씩! 이긴 낙서는 스티커가 돼요.");
    ui.tower.classList.toggle("gold", golden);
    ui.tower.replaceChildren(bar, now, count, board, tip);
    show("tower");
    music();
    scrollTo(0, 0);
  }

  /* 놀이 방법: 처음 온 아이에게 대결 직전에 한 번, 그 뒤에는 ? 단추로 */
  function showHow(then) {
    const box = el("div", "dt-result dt-how-box");
    box.append(el("h2", "", "이렇게 해요"));
    [["🧽", "문제를 맞히면", "낙서가 싹싹 지워져요"], ["🛡️", "한 번에 맞히면 방패!", "틀리면 낙서가 날아와 하트가 반 개 깨져요"], ["💥", "큰 공격은 많이 지워요", "하지만 틀리면 못 지우고 하트 한 개!"]].forEach(row => {
      const line = el("div", "dt-how-row"), text = el("p");
      text.append(el("strong", "", row[1]), el("span", "", row[2]));
      line.append(el("i", "", row[0]), text);
      box.append(line);
    });
    const ok = button("primary-button", () => { ui.how.hidden = true; shown(); if (then) then(); });
    ok.textContent = then ? "알았어요, 시작!" : "알았어요!";
    box.append(ok);
    ui.how.replaceChildren(box);
    ui.how.hidden = false;
    shown();
  }

  function showPick(item) {
    settle();
    foe = item;
    show("pick");
    music();
    const chart = root.CardEngine.ELEMENT_CHART[foe.element], weak = root.CardEngine.ELEMENT_CHART[chart.weakTo];
    const top = el("div", "dt-pick-top");
    const back = button("ghost-button dt-back", showTower);
    back.textContent = "← 탑";
    top.append(back);
    const title = el("div", "dt-pick-title");
    const copy = el("div");
    copy.append(el("small", "", "낙서 탑 " + foe.floor + "층" + (foe.trick ? " · " + foe.trick : "")), el("h2", "", "누구랑 " + foe.name + (foe.boss ? "을" : "를") + " 지울까요?"),
      el("p", "", weak.icon + " " + weak.label + " 카드는 더 많이 지워요! +5"));
    title.append(foePicture(foe), copy);
    const grid = el("div", "dt-cards");
    // 유리한 카드 먼저, 그 안에서는 우리 아이들 먼저
    const family = item => ["jaei", "taeo", "yunchan", "yungeon"].includes(item.id);
    host.ownedCards().slice().sort((a, b) => isStrong(b, foe) - isStrong(a, foe) || family(b) - family(a)).forEach(item => {
      const pick = button("dt-card" + (isStrong(item, foe) ? " strong" : ""), () => {
        if (busy) return;
        if (towerOf(kid, today()).seen) return startDuel(item);
        showHow(() => { const t = towerOf(kid, today()); t.seen = true; saveTower(kid, t); startDuel(item); });
      });
      pick.dataset.cardId = item.id;
      const image = el("img");
      image.loading = "lazy";
      pick.append(fill(image, item), el("span", "", root.CardEngine.ELEMENT_CHART[item.element].icon + " " + item.name));
      if (isStrong(item, foe)) pick.append(el("em", "", "+5"));
      grid.append(pick);
    });
    ui.pick.replaceChildren(top, title, grid);
    scrollTo(0, 0);
  }

  async function startDuel(chosen, hp) {
    const mine = ++run;
    busy = true;
    card = chosen;
    duel = newDuel(foe, hp);
    loadSounds();
    if (root.CardFamilyVoice) root.CardFamilyVoice.warm(card.id);
    show("duel");
    music();
    ui.end.replaceChildren();
    scrollTo(0, 0);
    fill(ui.heroImage, card);
    ui.heroName.textContent = card.name;
    ui.hero.classList.toggle("strong", isStrong(card, foe));
    ui.foe.classList.toggle("boss", Boolean(foe.boss));
    ui.ghost.src = foe.art;
    ui.actions.classList.add("off");
    say("");
    const picture = images[foe.id] = images[foe.id] || foePicture(foe);
    foeImage = picture;
    if (!picture.complete) await Promise.race([picture.decode().catch(() => {}), wait(4000)]);
    if (mine !== run) return;
    ui.canvas.width = Math.round((picture.naturalWidth || 480) * .8);
    ui.canvas.height = Math.round((picture.naturalHeight || 600) * .8);
    ui.foeBox.style.aspectRatio = ui.canvas.width + "/" + ui.canvas.height;
    ui.ghost.hidden = !picture.naturalWidth;
    repaint();
    ui.foeBox.classList.remove("gone");
    render();
    replay(ui.foeBox, "enter");
    sound("bossin", .55);
    say(hp ? "지운 자국이 그대로잖아!" : foe.intro);
    await wait(1300);
    if (mine !== run) return;
    openTurn();
  }

  function render() {
    const full = Math.floor(duel.life / 2), half = duel.life % 2;
    ui.hearts.textContent = "❤️".repeat(full) + "💔".repeat(half) + "🤍".repeat(HEARTS - full - half);
    ui.hearts.setAttribute("aria-label", "하트 " + full + (half ? "개 반" : "개"));
    ui.combo.textContent = duel.combo > 1 ? "🔥 콤보 " + duel.combo : "";
    ui.combo.classList.toggle("hot", duel.combo > 1);
    ui.foeName.textContent = root.CardEngine.ELEMENT_CHART[foe.element].icon + " " + foe.name;
    ui.fill.style.width = duel.hp / duel.max * 100 + "%";
    ui.foeBox.classList.toggle("low", duel.hp > 0 && duel.hp <= 60);
    // 예고: 칸이 다 차면 괴물이 던진다. 처음에 맞힌 칸은 방패, 못 맞힌 칸은 날아올 낙서(큰 공격은 두 개).
    ui.warn.replaceChildren(el("span", "", "🖍️"));
    for (let i = 0; i < foe.every; i += 1) {
      const miss = duel.pair[i];
      ui.warn.append(el("i", miss === 0 ? "ok" : miss ? "miss" : "", miss === 0 ? "🛡️" : miss ? "💔".repeat(miss) : ""));
    }
    ui.warn.setAttribute("aria-label", (foe.every - duel.pair.length) + "문제 뒤 낙서 공격");

    const strong = isStrong(card, foe), open = bigOpen(duel);
    ui.tok.replaceChildren(el("span", "dt-icon", "🧽"), el("strong", "", "톡 공격"), el("span", "dt-dmg", "⭐ " + power(false, strong)));
    ui.big.replaceChildren(el("span", "dt-icon", open ? "🧽💥" : "🔒"), el("strong", "", "큰 공격"),
      el("span", "dt-dmg", open ? "⭐⭐ " + power(true, strong) : "●".repeat(duel.solved) + "○".repeat(foe.bigAfter - duel.solved)));
    if (open) ui.big.append(el("span", "dt-risk", "틀리면 💔💔"));
    ui.big.setAttribute("aria-label", open ? "큰 공격, 어려운 문제, 틀리면 하트 하나" : "큰 공격, " + (foe.bigAfter - duel.solved) + "문제 뒤에 열려요");
    ui.big.disabled = !open;
  }

  function openTurn() {
    const justOpened = duel.solved === foe.bigAfter;
    render();
    busy = false;
    ui.actions.classList.remove("off");
    if (justOpened) { replay(ui.big, "opened"); sound("unlock", .5); }
  }

  // 문제 창을 화면 아래에 붙인다. 괴물이 지워지는 모습이 창에 가리지 않게.
  // 옆으로 눕힌 휴대폰은 위아래가 좁아 창을 왼쪽에 붙인다.
  const lying = () => root.innerHeight < 560 && root.innerWidth > root.innerHeight;
  const lyingWidth = () => Math.min(440, Math.round(root.innerWidth * .54));   // 작은 휴대폰에서도 괴물을 안 가리게
  function dockQuiz() {
    const panel = root.GameQuiz.panel(), h = panel.getBoundingClientRect().height;
    const top = Math.max(70, root.innerHeight - h - 12);
    panel.style.setProperty("--gq-top", top + "px");
    panel.style.setProperty("--gq-top-num", top + "px");
    panel.style.left = lying() ? 12 + lyingWidth() / 2 + "px" : "";
  }

  async function attack(big) {
    if (busy || !duel || duel.over || (big && !bigOpen(duel))) return;
    const mine = run;
    busy = true;
    ui.actions.classList.add("off");
    say("");
    sound("tap", .45);
    const line = big ? card.attacks[card.attacks.length - 1] : card.attacks[0];
    let misses = 0, missedAt = 0;
    const asked = root.GameQuiz.ask({
      pace: big ? "challenge" : "quick",
      title: (big ? "💥 " : "🧽 ") + line.name + "!",
      theme: { bg: big ? "rgba(74,24,58,.97)" : "rgba(33,27,72,.97)", accent: big ? "#ffb14d" : "#ffd95a", width: lying() ? lyingWidth() + "px" : "560px" },
      // 큰 공격은 카드의 기술 외침이 나오므로 아이 외침과 겹치지 않게 한다.
      // 소리 끔은 문제 창이 뜬 뒤에도 누를 수 있으니, 외치는 그 순간의 값을 읽게 한다.
      get voice() { return !big && !root.CardAudio.isMuted(); },
      get voiceCtx() { return audio() || undefined; },
      get voiceOut() { return output() || undefined; },
      closeDelay: big ? 900 : 700,
      retryText: big ? "아깝다! 맞는 답을 찾아봐요." : "괜찮아! 잘 생각해서 한 번에 고치면 쓱싹 지워져요.",
      onWrong: () => { misses += 1; missedAt = performance.now(); },
      onCorrect: result => land(big, line, result.firstTry, misses === 1 && performance.now() - missedAt >= THINK)
    });
    dockQuiz();
    const result = await asked;
    root.GameQuiz.panel().style.left = "";
    if (mine !== run || !result) return;
    if (duel.over) return finish(mine);
    const turn = foeTurn(duel);
    if (turn) {
      await foeAttack(turn);
      if (mine !== run) return;
      if (duel.over) return finish(mine);
    }
    const back = redraw(duel);
    if (back) {
      repaint();
      render();
      replay(ui.foeBox, "enter");
      sound("roar", .4);
      sound("m_paper", .7, .7);
      float("+" + back, "heal");
      say("아직이야! 나를 다시 그린다!");
      await wait(1100);
      if (mine !== run) return;
    }
    openTurn();
  }

  // 정답을 누른 바로 그 순간(손가락 처리 안)에 지워지고 소리가 난다.
  function land(big, line, firstTry, careful) {
    const hit = solve(duel, big, firstTry, isStrong(card, foe), careful);
    if (hit.won) prize = keep();   // 끝나는 순간 먼저 적는다(끝 장면에서 나가도 남게)
    const note = COMBO_RATES[Math.min(COMBO_RATES.length, hit.combo) - 1] || 1;
    if (hit.heal) { repaint(); sound("splash", .5); setTimeout(() => { if (duel) float("+" + hit.heal + " 번졌다!", "heal"); }, 260); }
    else eraseTo(hit.won ? 1 : 1 - duel.hp / duel.max);
    sound("m_paper", .7, big ? .85 : 1.1);
    if (firstTry) {
      sound("star", .6, note);
      sound(big ? "hitbig" : "poke", big ? .6 : .4);
      if (big) {
        sound("firework", .45, 1, .12);
        if (root.CardFamilyVoice) root.CardFamilyVoice.play({ cardId: card.id, attack: line.name, big: true });
      }
    }
    if (hit.bonus) sound("combo", .6, note, .22);
    replay(ui.hero, big && firstTry ? "lunge-big" : "lunge");
    replay(ui.foeBox, big && firstTry ? "hit-big" : "hit");
    if (big && firstTry) replay(ui.stage, "quake");
    float(hit.hit ? "-" + hit.hit : "빗나감!", big && firstTry ? "big" : firstTry ? "" : "small");
    if (hit.bonus) setTimeout(() => { if (duel) float("싹싹! -" + hit.bonus, "bonus"); }, 230);
    if (hit.hit) crumbs(big ? 14 : 7);
    render();
    if (duel.combo > 1) replay(ui.combo, "bump");
    if (!hit.won && duel.hp <= 60) say(foe.low);
    return hit.won ? "다 지웠다!" : !firstTry ? big ? "맞았어요! 다음엔 한 번에!" : careful ? "잘 고쳤어요! 쓱싹!" : "맞았어요! 조금 지웠어요." : hit.combo > 1 ? "콤보 " + hit.combo + "! 싹싹!" : "싹싹!";
  }

  let prize = null;
  function keep() {
    const day = today(), t = towerOf(kid, day), result = recordWin(t, duel, day);
    saveTower(kid, t);
    return result;
  }

  async function foeAttack(turn) {
    replay(ui.foeBox, "throw");
    replay(ui.shot, turn === "shield" ? "blocked" : "fly");
    sound("throwit", .5);
    await wait(330);
    if (!duel) return;
    if (turn === "shield") { sound("block", .65); replay(ui.shield, "on"); }
    else { sound("hurt", .5); replay(ui.hero, "scribbled"); replay(ui.hearts, "bump"); }
    render();
    await wait(560);
  }

  function confetti() {
    if (reduced()) return;
    for (let i = 0; i < 22; i += 1) {
      const bit = el("i", "dt-confetti");
      bit.style.cssText = "left:" + (i * 4.6 + 1) + "%;animation-delay:" + (i % 7) * .09 + "s;background:" + ["#ffd34d", "#ff8a5c", "#5fe0c8", "#9db7ff"][i % 4];
      ui.end.appendChild(bit);
    }
  }
  const labelled = (className, text, act) => { const node = button(className, act); node.textContent = text; return node; };

  async function finish(mine) {
    const won = duel.over === "win", left = duel.hp, best = duel.best, got = prize;
    prize = null;
    ui.actions.classList.add("off");
    if (won) {
      ui.foeBox.classList.add("gone");
      say("");
      sound("winbig", .75);
      sound("cheer", .55, 1, .2);
    } else sound("lose", .6);
    await wait(won ? 650 : 350);
    if (mine !== run) return;
    busy = false;
    show("end");
    shown(250);   // 정답을 연달아 누르던 손가락 막기
    if (!won) {
      const box = el("div", "dt-result lost");
      box.append(el("div", "dt-lost-icon", "🧽"), el("h2", "", "낙서투성이가 됐어요!"), el("p", "", "지운 자국은 그대로예요. 이어서 지워요!"),
        labelled("primary-button", "이어서 도전", () => startDuel(card, left)), labelled("ghost-button", "카드 바꾸기", () => showPick(foe)));
      ui.end.replaceChildren(box);
    } else if (foe.boss && got.up) bossEnding(got, best);
    else winBox(got, best);
  }

  function winBox(got, best) {
    const day = today(), t = towerOf(kid, day), box = el("div", "dt-result won");
    const pair = el("div", "dt-stickers"), mine = el("figure", "got" + (t.gold.includes(foe.id) || foe.boss ? " gold" : ""));
    mine.append(foePicture(foe.boss ? FRIEND : foe), el("figcaption", "", got.up ? "스티커!" : foe.name));
    // 금빛 탑에서는 스티커가 이미 있다: 새로 붙일 것은 금별뿐
    if (got.up && t.lap > 1) mine.lastChild.textContent = got.gold ? "⭐ 금별!" : foe.floor + "층 성공!";
    const fresh = got.gold ? "금별 붙이기" : got.up && t.lap === 1 ? "스티커판에 붙이기" : "", at = foe.floor;
    pair.append(mine);
    if (got.up && !foe.boss) {
      const ahead = FLOORS[foe.floor], next = el("figure", "next" + (t.stickers.includes(ahead.id) ? " met" : ""));
      next.append(foePicture(ahead), el("figcaption", "", "내일은 " + ahead.floor + "층"));
      pair.append(next);
    }
    box.append(el("h2", "", foe.boss && got.up ? "끄적 대장이 친구가 됐어요!" : foe.name + (foe.boss ? "을" : "를") + " 싹 지웠다!"), pair);
    if (got.gold) { box.append(el("p", "dt-gold-line", "⭐ 금별을 땄어요!")); sound("golden", .7, 1, .3); }
    else if (t.lap > 1 && foe.floor <= t.floor && !t.gold.includes(foe.id)) box.append(el("p", "", "⭐ 금별 임무: " + MISSIONS[missionOf(foe)]));
    box.append(el("p", "dt-score", got.newBest ? "🔥 콤보 " + best + " · 새 기록!" : "🔥 이번 콤보 " + best + " · 내 기록 " + t.bestCombo));
    box.append(labelled("primary-button", fresh || "탑으로", () => { showTower(); if (fresh) stampSticker(at); }),
      labelled("ghost-button", "한 판 더 연습", () => showPick(foe)));
    ui.end.replaceChildren(box);
    if (fresh) sound("stamp", .6, 1, .35);
    confetti();
  }
  // 새 스티커(금빛 탑에서는 금별)가 자기 칸에 쾅 찍힌다
  function stampSticker(floor) {
    const cell = ui.tower.querySelector('[data-floor="' + floor + '"]');
    if (!cell) return;
    cell.classList.add("stamped");
    if (cell.getBoundingClientRect().bottom > root.innerHeight) cell.scrollIntoView({ block: "center" });
    sound("stamp", .7, 1, .3);
  }
  // 끄적 대장을 이긴 날의 끝 장면(두 바퀴째부터는 한 줄)
  function bossEnding(got, best) {
    const again = towerOf(kid, today()).lap > 1;
    const lines = again ? [["또 졌네! 그래도 다시 만나서 신난다. 오늘도 같이 그리자!", "foe"]]
      : [["으앙… 사실은 같이 그릴 사람이 없었어. 그래서 혼자 탑에 낙서한 거야.", "foe"], ["그럼 이제 우리랑 같이 그리자!", "hero"], ["정말? 우와, 신난다! 내 크레파스 다 빌려줄게!", "both"]];
    const step = index => {
      if (index >= lines.length) { sound("golden", .7); return winBox(got, best); }
      const box = el("div", "dt-result dt-scene " + lines[index][1]), cast = el("div", "dt-cast"), hero = el("img", "hero");
      cast.append(fill(hero, card), foePicture(FRIEND, "foe"));
      box.append(cast, el("p", "dt-line", lines[index][0]), labelled("primary-button", "다음 →", () => { shown(); sound("page", .5); step(index + 1); }));
      ui.end.replaceChildren(box);
    };
    step(0);
  }

  // app.js 가 카드 목록을 다 읽은 뒤 한 번 부른다. options: showScreen, ownedCards(), artUrl(card)
  function mount(options) {
    const entry = document.getElementById("doodleEntry");
    if (!entry || !root.GameQuiz || host) return;
    host = options;
    build();
    // 새 곡을 못 받으면 조용히 두지 않고 원래 대결 곡으로
    if (root.CardBgm) root.CardBgm.onChange(state => { if (state.failed && state.track === TRACK) setTimeout(() => root.CardBgm.setTrack("cards-battle"), 0); });
    entry.addEventListener("click", enter);
    // 아이 고르기 창을 띄운 채 원정 같은 다른 화면으로 가면, 창을 닫고 탑으로 데려가지 않는다
    const home = document.getElementById("collectionScreen");
    new MutationObserver(() => {
      if (home.hidden && screen.hidden && root.GameQuiz.isOpen()) { run += 1; root.GameQuiz.close(); }
    }).observe(home, { attributes: true, attributeFilter: ["hidden"] });
    // 밤새 켜 둔 화면으로 돌아오면 띠를 오늘 것으로
    document.addEventListener("visibilitychange", () => { if (!document.hidden) refreshEntry(); });
    refreshEntry();
    entry.hidden = false;
  }
  // 점검용: 지금 판 상태(읽기만)
  function peek() {
    return duel ? { hp: duel.hp, max: duel.max, life: duel.life, foe: duel.foe.id, floor: duel.foe.floor, combo: duel.combo, best: duel.best, solved: duel.solved, over: duel.over, busy: busy, erased: erased, card: card.id } : null;
  }

  return { KEY, FLOORS, HEARTS, LIFE, COMBO_RATES, newDuel, solve, foeTurn, redraw, bigOpen, missionOf, missionDone, cleanKid, towerOf, saveTower, recordWin, mount, peek };
});
