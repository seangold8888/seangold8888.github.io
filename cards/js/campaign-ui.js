(function () {
  "use strict";
  const C = window.CardCampaign;
  const LAST_PLAYABLE_CHAPTER = 7;
  const PORTRAIT_CROPS = {jaei: "50% 12%", taeo: "50% 12%", cinderella: "54% 14%", redhood: "47% 14%"};
  const WORLDS = [
    ["jaei", "책 속으로", "#ec8cc5"], ["cinderella", "동화를 되돌려요", "#93bcff"],
    ["honggildong", "산 너머 이야기", "#76c6a8"], ["heracles", "구름 위의 모험", "#e7bd70"],
    ["odysseus", "파도 너머로", "#79bedc"], ["guanyu", "펄럭이는 깃발", "#de9c83"],
    ["sunwukong", "화염산을 지나", "#dbaaff"], ["sseugumi", "장난꾸러기를 찾아", "#f4cf71"]
  ];
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    if (text !== undefined && window.CardIcons) window.CardIcons.scan(node);
    return node;
  };
  const button = (text, className, handler) => {
    const node = el("button", className, text);
    node.type = "button";
    node.addEventListener("click", handler);
    return node;
  };
  function create(options) {
    const root = document.getElementById("campaignScreen");
    const entry = document.getElementById("campaignButton");
    const notice = document.getElementById("campaignSaveNotice");
    C.setOwned(typeof options.ownedIds === "function" ? options.ownedIds() : []);
    let progress = C.load();
    let sceneKey = "";
    let sceneLine = 0;
    let sceneDone = null;
    let selected = [];
    let partyFilter = "";
    let restoredNow = null;
    // 오늘의 보스 도전실. challengeView는 지금 보고 있는 보스, challengeBattle은 진행 중인 도전 대결.
    const B = window.CardBossStage || null;
    let challengeView = null;
    let challengeBattle = null;
    let challengeSerial = 0;
    const seen = new Set();
    const cardById = id => options.cards.find(card => card.id === id);
    // 모아 둔 카드도 원정에 데려간다. 앱이 획득 여부를 알려 준다.
    function syncOwned() {
      C.setOwned(typeof options.ownedIds === "function" ? options.ownedIds() : []);
    }
    function expeditionFriends(chapter) {
      return ["jaei", "taeo"].concat(chapter > 0 ? C.COUSINS : [], C.CHAPTERS.slice(0, chapter).map(row => row.recruit));
    }
    function persist() {
      syncOwned();
      notice.hidden = C.save(progress);
      updateEntry();
    }
    function runName(run) { return run > 1 ? run + "번째 원정" : "원정"; }
    function medals() { return progress.ending > 0 ? " " + "🏅".repeat(Math.min(progress.ending, 5)) + (progress.ending > 5 ? "×" + progress.ending : "") : ""; }
    function updateEntry() {
      entry.textContent = progress.phase === "complete"
        ? "원정 완료" + medals() + " · 다시 떠나기"
        : progress.battleSerial || progress.phase !== "intro" || progress.chapter > 0
          ? runName(progress.run) + " 이어서 · " + progress.chapter + "장"
          : progress.run > 1 ? runName(progress.run) + " 떠나기" + medals() : "원정 떠나기";
    }
    // 새 원정 전에, 이번 원정에서 합류한 카드를 컬렉션 장부에 확실히 남긴다.
    function newRun() {
      if (typeof options.keepRecruits === "function") options.keepRecruits(progress.recruited.slice());
      progress = C.startNewRun(progress);
      selected = [];
      persist();
      resume();
    }
    function art(card, className) {
      const img = el("img", className);
      img.src = (card.art || "art/" + card.id + ".png").replace(/\.png$/i, ".webp");
      img.alt = card.name;
      img.style.objectPosition = (/world|card-art|scene-art/.test(className) && PORTRAIT_CROPS[card.id]) || window.CardView.artPosition[card.id] || "50% 30%";
      return img;
    }
    function elementInfo(card) {
      const meta = window.CardEngine.ELEMENT_CHART[card.element];
      return meta ? meta.icon + " " + meta.label : "속성 없음";
    }
    let shownPage = "";
    function shell(title, subtitle) {
      // 다른 화면으로 넘어갈 때만 부드럽게 나타난다(친구 고르기·이야기 쪽 넘기기는 그대로).
      const page = title + "|" + subtitle;
      root.dataset.entering = root.hidden || page !== shownPage ? "yes" : "";
      shownPage = page;
      options.showScreen("campaign");
      root.replaceChildren();
      const head = el("header", "expedition-header");
      head.append(button("← 원정 지도", "ghost-button", showMap));
      const copy = el("div");
      copy.append(el("p", "eyebrow", subtitle), el("h1", "", title));
      head.append(copy);
      root.append(head);
    }
    function showMap() {
      challengeView = null;
      shell("쓰구미 대마왕을 잡아라", progress.run > 1 ? "재이와 태오의 " + runName(progress.run) + " · 상대가 더 튼튼해요" + medals() : "재이와 태오의 이야기 원정" + medals());
      root.querySelector(".expedition-header button").replaceWith(button("← 모험 홈", "ghost-button", options.onExit));
      const intro = el("div", "expedition-map-intro");
      intro.append(el("p", "", "장난에 걸린 세계를 되돌리고, 친구를 모아요."),
        el("span", "expedition-progress", progress.cleared.length + " / 8 세계"));
      const map = el("div", "expedition-map");
      map.setAttribute("aria-label", "이야기 세계 지도");
      C.CHAPTERS.forEach(chapter => {
        const cleared = progress.cleared.includes(chapter.id);
        const current = chapter.id === progress.chapter;
        const available = current && chapter.id <= LAST_PLAYABLE_CHAPTER && progress.phase !== "complete";
        const node = button("", "expedition-world" + (cleared ? " is-restored" : "") + (available ? " is-current" : ""), resume);
        node.disabled = !available;
        node.dataset.chapter = chapter.id;
        node.style.setProperty("--world-accent", WORLDS[chapter.id][2]);
        if (current) node.setAttribute("aria-current", "step");
        const portrait = cardById(WORLDS[chapter.id][0]);
        if (portrait) node.append(art(portrait, "expedition-world-art"));
        else node.append(el("span", "expedition-palace", "♛"));
        node.append(el("span", "expedition-world-number", String(chapter.id).padStart(2, "0")),
          el("span", "expedition-sticker", cleared ? "✓" : available ? "♛" : "🔒"));
        if (chapter.id === restoredNow) {
          const sticker = el("span", "expedition-sticker expedition-peeled-sticker", "♛");
          sticker.setAttribute("aria-hidden", "true");
          node.append(sticker);
        }
        const text = el("span", "expedition-world-copy");
        text.append(el("strong", "", chapter.name), el("small", "", cleared ? "장난을 풀었어요" : available ? "이어서 모험하기 →" : "다음 이야기"));
        node.append(text);
        map.append(node);
      });
      root.append(intro, map);
      const foot = el("div", "expedition-map-footer");
      if (progress.phase === "complete") {
        const again = button("🔁 " + runName(progress.run + 1) + " 떠나기", "primary-button expedition-new-run", newRun);
        again.disabled = progress.run >= C.MAX_RUN;
        foot.append(el("strong", "", "쓰구미 대마왕도 우리 친구!" + medals()),
          el("p", "", "여덟 세계를 모두 되돌렸어요. 쓰구미가 또 장난을 칠지 몰라요. 다시 떠나면 상대가 더 튼튼해지고, 모은 카드를 모두 데려갈 수 있어요."),
          again);
        const daily = dailyButton();
        if (daily) foot.append(daily);
        foot.append(button("친구가 된 카드 보러 가기", "ghost-button", options.onExit));
      } else {
        const chapter = C.CHAPTERS[progress.chapter];
        foot.append(el("span", "", chapter.name + " · " + Math.min(progress.stage + 1, C.encounterIds(chapter.id).length) + "/" + C.encounterIds(chapter.id).length));
        const daily = dailyButton();
        if (daily) foot.append(daily);
        foot.append(button(progress.phase === "intro" && !progress.battleSerial ? "책 속으로 출발 →" : "이어서 하기 →", "primary-button", resume));
      }
      root.append(foot);
      restoredNow = null;
    }
    function portraitButton(card, onClick, extra) {
      const node = button("", "expedition-card" + (extra || ""), onClick);
      node.dataset.cardId = card.id;
      node.append(art(card, "expedition-card-art"));
      const copy = el("span", "expedition-card-copy");
      copy.append(el("strong", "", card.name), el("span", "", elementInfo(card) + " · ♥ " + card.hp));
      node.append(copy);
      return node;
    }
    function opponents() {
      const list = el("div", "expedition-opponents");
      list.setAttribute("aria-label", "이번 장의 상대와 보스");
      C.encounterIds(progress.chapter).forEach((id, stage) => {
        const opponent = C.encounter(progress.chapter, stage, options.cards, {run: progress.run});
        const item = el("div", "expedition-opponent-chip");
        item.append(el("small", "", opponent.boss ? "보스" : "상대 " + (stage + 1)),
          el("strong", "", opponent.card.name), el("span", "", elementInfo(opponent.card) + " · ♥ " + opponent.card.hp));
        list.append(item);
      });
      return list;
    }
    function chapterOpponents() {
      return C.encounterIds(progress.chapter).map((id, stage) => C.encounter(progress.chapter, stage, options.cards, {run: progress.run}).card);
    }
    function tierRank(card) {
      const tier = window.CardView.battleTier ? window.CardView.battleTier(card) : "";
      const rank = ["S", "A", "B", "C", "D"].indexOf(tier);
      return rank < 0 ? 9 : rank;
    }
    // 이번 장 상대에게 얼마나 잘 맞는 카드인지. 유리한 상대가 많을수록, 등급이 높을수록 앞에 온다.
    function chapterFit(card, opponents) {
      let good = 0;
      let bad = 0;
      opponents.forEach(enemy => {
        const enemyChart = window.CardEngine.ELEMENT_CHART[enemy.element];
        const myChart = window.CardEngine.ELEMENT_CHART[card.element];
        if (enemyChart && enemyChart.weakTo === card.element) good += 1;
        if (myChart && myChart.weakTo === enemy.element) bad += 1;
      });
      return {good, bad, score: good * 3 - bad + (5 - tierRank(card)) + card.hp / 100};
    }
    // 다섯 살이 셋을 고르기 힘들 때 쓴다. 상성이 좋은 카드를 속성이 겹치지 않게 고른다.
    function recommendParty(ids) {
      const chapterFoes = chapterOpponents();
      const pool = ids.map(cardById).filter(Boolean)
        .map(card => ({card, fit: chapterFit(card, chapterFoes)}))
        .sort((a, b) => b.fit.score - a.fit.score || a.card.name.localeCompare(b.card.name, "ko"));
      const picked = [];
      const elements = [];
      [true, false].forEach(fresh => pool.forEach(entry => {
        if (picked.length === 3 || picked.includes(entry.card.id)) return;
        if (fresh && entry.card.element && elements.includes(entry.card.element)) return;
        picked.push(entry.card.id);
        if (entry.card.element) elements.push(entry.card.element);
      }));
      return picked;
    }
    function showParty() {
      shell("함께 갈 친구 셋을 골라요", progress.chapter + "장 · " + C.CHAPTERS[progress.chapter].name);
      root.append(opponents());
      const slots = el("div", "expedition-slots");
      for (let i = 0; i < 3; i++) {
        const card = cardById(selected[i]);
        slots.append(card ? portraitButton(card, () => {selected = selected.filter(id => id !== card.id); showParty();}, " is-picked") : el("div", "expedition-empty-slot", "+ 친구 " + (i + 1)));
      }
      root.append(slots, el("p", "expedition-help", "상대 색을 보고 골라요. 진 친구는 이번 장에서 쉬어요. 모은 카드도 데려갈 수 있어요."));
      const choices = el("div", "expedition-candidates");
      syncOwned();
      const friends = expeditionFriends(progress.chapter);
      const ids = C.candidatesForChapter(progress.chapter);
      const chapterFoes = chapterOpponents();
      // 모은 카드는 센 카드부터 보여 준다. 줄이 길어도 앞쪽에서 고를 수 있게.
      const extras = ids.filter(id => !friends.includes(id) && cardById(id)).map(cardById)
        .sort((a, b) => tierRank(a) - tierRank(b) || b.hp - a.hp || a.name.localeCompare(b.name, "ko"))
        .map(card => card.id);
      const all = friends.filter(id => ids.includes(id)).concat(extras);
      // 카드가 많아지면 줄이 길어진다. 속성으로 줄이고, 고른 카드는 늘 남겨 둔다.
      const elements = Object.keys(window.CardEngine.ELEMENT_CHART)
        .filter(key => all.some(id => cardById(id).element === key));
      if (partyFilter && !elements.includes(partyFilter)) partyFilter = "";
      if (elements.length > 1 && all.length > 8) {
        const tools = el("div", "expedition-tools");
        const filters = el("div", "expedition-filters");
        filters.setAttribute("aria-label", "속성으로 카드 고르기");
        [""].concat(elements).forEach(key => {
          const meta = window.CardEngine.ELEMENT_CHART[key];
          const count = all.filter(id => !key || cardById(id).element === key).length;
          const chip = button((meta ? meta.icon + " " + meta.label : "전체") + " " + count,
            "expedition-filter" + (partyFilter === key ? " is-on" : ""),
            () => {partyFilter = key; showParty();});
          chip.setAttribute("aria-pressed", String(partyFilter === key));
          filters.append(chip);
        });
        tools.append(button("✨ 추천 3장", "ghost-button expedition-recommend", () => {
          selected = recommendParty(all);
          showParty();
        }), filters);
        root.append(tools);
      }
      const ordered = all.filter(id => !partyFilter || selected.includes(id) || cardById(id).element === partyFilter);
      ordered.forEach(id => {
        const chosen = selected.includes(id);
        const node = portraitButton(cardById(id), () => {
          if (chosen) selected = selected.filter(item => item !== id);
          else if (selected.length < 3) selected.push(id);
          showParty();
        }, chosen ? " is-picked" : "");
        if (!friends.includes(id)) node.append(el("span", "expedition-card-badge", "모은 카드"));
        const fit = chapterFit(cardById(id), chapterFoes);
        if (fit.good) node.append(el("span", "expedition-card-hint", "이번 장 유리 " + fit.good));
        node.setAttribute("aria-pressed", String(chosen));
        node.disabled = !chosen && selected.length === 3;
        choices.append(node);
      });
      const go = button("이 친구들과 출발 · " + selected.length + "/3", "primary-button expedition-go", () => {
        progress = C.selectParty(progress, selected); persist(); resume();
      });
      go.disabled = selected.length !== 3;
      root.append(choices, go);
    }
    function showScene(kind, done) {
      const key = progress.chapter + ":" + progress.stage + ":" + kind + ":" + progress.endingScene;
      if (sceneKey !== key) {sceneKey = key; sceneLine = 0;}
      sceneDone = done;
      const lines = kind === "ending" ? C.ENDING[progress.endingScene] : C.SCENES[progress.chapter][kind];
      const pageSize = C.SCENE_PAGE_SIZE;
      const pageIndex = Math.floor(sceneLine / pageSize);
      const pageCount = Math.ceil(lines.length / pageSize);
      const lastPage = sceneLine + pageSize >= lines.length;
      const title = kind === "ending" ? ["굴러간 왕관", "우리랑 놀자", "우리 집 아침", "우리가 지킨 이야기"][progress.endingScene] : C.CHAPTERS[progress.chapter].name;
      shell(title, kind === "ending" ? "결말 · " + (progress.endingScene + 1) + "/4" : kind === "restore" ? "이야기를 되돌렸어요" : "책장을 넘겨요");
      const row = C.CHAPTERS[progress.chapter];
      const id = kind === "ending" ? (progress.endingScene === 1 ? "taeo" : "sseugumi") : kind === "restore" ? row.recruit : kind === "beforeBoss" ? row.boss : kind === "beforeBattle" ? row.enemies[0] : progress.chapter === 0 ? "jaei" : WORLDS[progress.chapter][0];
      const scene = el("div", "expedition-scene");
      scene.dataset.sceneKey = key;
      scene.dataset.page = String(pageIndex);
      scene.dataset.pageCount = String(pageCount);
      if (window.CardBgm) window.CardBgm.setTrack(kind === "ending" ? "cards-ending" : "cards-menu");
      const familyEnding = kind === "ending" && progress.endingScene === 2;
      if (familyEnding) scene.className += " is-family-ending";
      if (familyEnding) {
        const family = el("div", "expedition-family-art");
        family.setAttribute("aria-label", "카드 속 모습 그대로 함께하는 우리 가족");
        ["appa", "eomma", "jaei", "taeo"].forEach(familyId => {
          const card = cardById(familyId);
          const portrait = el("figure", "expedition-family-portrait");
          portrait.append(art(card, "expedition-family-image"), el("figcaption", "", card.name));
          family.append(portrait);
        });
        scene.append(family);
      } else scene.append(art(cardById(id), "expedition-scene-art"));
      const sheet = el("div", "expedition-scene-sheet");
      sheet.append(el("span", "eyebrow", "이야기 " + (pageIndex + 1) + " / " + pageCount + "쪽"));
      const text = el("div", "expedition-scene-lines");
      text.setAttribute("aria-live", "polite");
      lines.slice(sceneLine, sceneLine + pageSize).forEach(line => text.append(el("p", "", line)));
      sheet.append(text);
      if (kind === "beforeBoss" && progress.chapter === 1 && lastPage) {
        sheet.append(el("p", "expedition-rule-note", "상대의 물 속성은 땅에 약해요. 땅 → 물, 피해 +10."));
      }
      const advance = () => {
        if (!lastPage) {sceneLine += pageSize; showScene(kind, done);}
      };
      scene.querySelectorAll("img").forEach(img => img.addEventListener("click", advance));
      text.addEventListener("click", advance);
      const controls = el("div", "expedition-page-controls");
      // 다시 하는 원정에서는 이미 들은 이야기를 건너뛸 수 있다. 결말은 건너뛰지 않는다.
      if (progress.run > 1 && kind !== "ending") {
        controls.append(button("이야기 건너뛰기 ⏭", "ghost-button expedition-skip", () => {
          const callback = sceneDone; sceneKey = ""; sceneDone = null; callback();
        }));
      }
      const previous = button("← 이전 쪽", "ghost-button expedition-previous", () => {
        if (sceneLine > 0) {sceneLine -= pageSize; showScene(kind, done);}
      });
      previous.disabled = pageIndex === 0;
      controls.append(previous, button(lastPage ? "다음 장면 →" : "다음 쪽 →", "primary-button", () => {
        if (!lastPage) advance();
        else {const callback = sceneDone; sceneKey = ""; sceneDone = null; callback();}
      }));
      sheet.append(controls);
      scene.append(sheet);
      root.append(scene);
    }
    // 상대를 고르는 동안 이 장의 무대 그림을 미리 받는다(styles.css .bg-ch0~7).
    const STAGE_ART = ["home", "castle", "village", "temple", "ship", "field", "west", "castle"];
    function showEncounter() {
      if (window.Image) new window.Image().src = "art/bg/arena-" + STAGE_ART[progress.chapter] + ".webp" + (STAGE_ART[progress.chapter] === "castle" ? "?v=2" : "");
      const opponent = C.encounter(progress.chapter, progress.stage, options.cards, {run: progress.run});
      shell("누가 나설까요?", progress.chapter + "장 · " + C.CHAPTERS[progress.chapter].name + " · " + (progress.stage + 1) + "/" + C.encounterIds(progress.chapter).length);
      const target = el("div", "expedition-target");
      target.append(art(opponent.card, "expedition-target-art"));
      const info = el("div");
      info.append(el("p", "eyebrow", opponent.boss ? "장난에 걸린 보스" : "장난에 걸린 상대"), el("h2", "", opponent.card.name),
        el("strong", "", elementInfo(opponent.card) + " · ♥ " + opponent.card.hp));
      const weak = window.CardEngine.ELEMENT_CHART[opponent.card.element];
      if (weak) info.append(el("p", "", "약점: " + elementInfo({element: weak.weakTo}) + "에게 피해 +10"));
      if (opponent.card.passive) info.append(el("p", "expedition-passive", opponent.card.passive.name + " · " + opponent.card.passive.desc));
      target.append(info);
      root.append(target, el("p", "expedition-help", progress.chapter === 0 ? "재이가 먼저 나서요. 물은 불을 이겨요. 상대 색을 보고 골라요." : "이기면 다음 상대! 진 친구는 이번 장에서 쉬어요."));
      const party = el("div", "expedition-slots expedition-deploy");
      progress.party.forEach(id => {
        const card = cardById(id);
        const resting = progress.resting.includes(id);
        const node = portraitButton(card, () => {
          const next = C.beginBattle(progress, id);
          if (next.phase !== "battle") return;
          progress = next; persist();
          options.onBattle({campaign: true, player: card, enemy: opponent.card, options: opponent.options,
            boss: opponent.boss, final: opponent.boss && progress.chapter === 7, chapter: progress.chapter,
            serial: progress.battleSerial, label: progress.chapter + "장 · " + C.CHAPTERS[progress.chapter].name + " · " + (progress.stage + 1) + "/" + C.encounterIds(progress.chapter).length});
        }, resting ? " is-resting" : "");
        node.disabled = resting;
        const advantage = weak && weak.weakTo === card.element;
        node.append(el("span", "expedition-card-badge", resting ? "이번 장에서 쉬는 중" : advantage ? "상성 유리 · 피해 +10" : "출전하기 →"));
        party.append(node);
      });
      root.append(party);
    }
    // ---- 오늘의 보스 (원정을 한 번 끝낸 뒤) ----
    function today() { return B.localDay(new Date()); }
    function dailyButton() {
      if (!B || progress.ending < 1) return null;
      const boss = cardById(B.dailyBoss(today()).id);
      if (!boss) return null;
      const done = B.loadCrowns().wonDay === today();
      const node = button("👑 오늘의 보스 · " + boss.name + (done ? " ✓" : ""), "ghost-button expedition-daily-boss", () => showChallenge(boss.id));
      node.dataset.bossId = boss.id;
      return node;
    }
    // 보스 사본: 그 장의 보스 보정 + 두 번째 원정만큼 튼튼하게, 실수 없음. cards.json은 그대로다.
    function challengeOpponent(bossId) {
      const row = B.BOSSES.find(item => item.id === bossId);
      return C.encounter(row.chapter, 3, options.cards, {run: 2});
    }
    // 재이·태오는 늘 나오고, 나머지 두 자리는 이 보스에게 잘 맞는 카드가 채운다.
    function challengeCards(boss) {
      syncOwned();
      const pool = C.candidatesForChapter(7).concat(progress.ending > 0 ? ["sseugumi"] : [])
        .filter((id, index, list) => list.indexOf(id) === index && id !== boss.id && cardById(id));
      const ranked = pool.filter(id => !["jaei", "taeo"].includes(id)).map(cardById)
        .map(card => {
          // 보스 한 명과 붙으니 상성만큼 카드 세기도 본다. 약한 카드만 상성으로 끼지 않게.
          const fit = chapterFit(card, [boss]);
          return {card, score: fit.good * 2 - fit.bad * 2 + (5 - tierRank(card)) + card.hp / 100};
        })
        .sort((a, b) => b.score - a.score || a.card.name.localeCompare(b.card.name, "ko"))
        .slice(0, 2).map(entry => entry.card.id);
      return ["jaei", "taeo"].filter(id => pool.includes(id)).concat(ranked).map(cardById);
    }
    function showChallenge(bossId) {
      if (!B) return showMap();
      const day = today();
      const daily = B.dailyBoss(day).id;
      const crowns = B.loadCrowns();
      const id = B.BOSSES.some(item => item.id === bossId) ? bossId : daily;
      challengeView = id;
      const opponent = challengeOpponent(id);
      const boss = opponent.card;
      const isDaily = id === daily;
      const wonToday = crowns.wonDay === day;
      shell("오늘의 보스", "왕관을 모아요 · 👑 " + B.totalCrowns(crowns) + "개" + (B.crownSetComplete(crowns) ? " · 보스 왕관 7종 완성!" : ""));
      const target = el("div", "expedition-target boss-challenge-target");
      target.append(art(boss, "expedition-target-art"));
      const info = el("div");
      info.append(el("p", "eyebrow", isDaily ? "👑 오늘의 보스" : "연습 대결 · 오늘의 보스는 " + cardById(daily).name),
        el("h2", "", boss.name), el("strong", "", elementInfo(boss) + " · ♥ " + boss.hp));
      const weak = window.CardEngine.ELEMENT_CHART[boss.element];
      if (weak) info.append(el("p", "", "약점: " + elementInfo({element: weak.weakTo}) + "에게 피해 +10"));
      info.append(el("p", "boss-challenge-reward", isDaily
        ? (wonToday ? "오늘 왕관을 받았어요! 내일은 다른 보스가 기다려요. 연습은 몇 번이든 좋아요." : "이기면 왕관 +1! 져도 친구들은 쉬지 않아요.")
        : "연습 대결은 왕관이 없어요. 마음껏 붙어 봐요."));
      target.append(info);
      const shelf = el("div", "boss-shelf");
      shelf.setAttribute("aria-label", "보스 왕관 모음");
      B.BOSSES.forEach(item => {
        const card = cardById(item.id);
        if (!card) return;
        const count = crowns.crowns[item.id] || 0;
        const node = button("", "boss-shelf-item" + (item.id === id ? " is-on" : "") + (item.id === daily ? " is-daily" : "") + (count ? " has-crown" : ""), () => showChallenge(item.id));
        node.dataset.bossId = item.id;
        node.setAttribute("aria-pressed", String(item.id === id));
        node.append(art(card, "boss-shelf-art"), el("span", "boss-shelf-name", card.name),
          el("b", "boss-shelf-crowns", count ? "👑×" + count : item.id === daily ? "오늘!" : "—"));
        shelf.append(node);
      });
      root.append(target, shelf, el("p", "expedition-help", "누가 나설까요? 상대 색을 보고 골라요."));
      const party = el("div", "expedition-slots expedition-deploy boss-challenge-party");
      challengeCards(boss).forEach(card => {
        const node = portraitButton(card, () => {
          challengeSerial += 1;
          challengeBattle = {serial: "boss:" + challengeSerial, bossId: id, day};
          options.onBattle({campaign: true, challenge: true, boss: true, final: id === "sseugumi",
            player: card, enemy: boss, options: opponent.options, serial: challengeBattle.serial,
            label: (isDaily ? "👑 오늘의 보스 · " : "연습 대결 · ") + boss.name});
        });
        const advantage = weak && weak.weakTo === card.element;
        node.append(el("span", "expedition-card-badge", advantage ? "상성 유리 · 피해 +10" : "출전하기 →"));
        party.append(node);
      });
      root.append(party);
    }
    function settleChallenge(serial, winner) {
      const battle = challengeBattle;
      challengeBattle = null;
      if (!battle || battle.serial !== serial) return "이미 기록한 대결이에요.";
      const bossName = cardById(battle.bossId).name;
      if (winner !== "player") return "아깝다! " + B.withSubject(bossName) + " 튼튼해요. 다른 친구로 다시 붙어 봐요.";
      const result = B.awardCrown(B.loadCrowns(), battle.bossId, battle.day);
      if (result.awarded) {
        const saved = B.saveCrowns(result.state);
        return saved
          ? "왕관 +1! 👑 " + bossName + " 왕관이 " + result.state.crowns[battle.bossId] + "개가 됐어요. 내일은 다른 보스가 기다려요."
          : "이겼어요! 그런데 왕관을 저장하지 못했어요.";
      }
      return "연습 승리! " + bossName + "의 장난을 또 풀었어요.";
    }
    function resume() {
      if (challengeView) return showChallenge(challengeView);
      if (progress.phase === "complete") return showMap();
      if (progress.chapter > LAST_PLAYABLE_CHAPTER) return showMap();
      if (progress.phase === "intro") return showScene("intro", () => {progress = C.finishIntro(progress); persist(); resume();});
      if (progress.phase === "party") {selected = progress.party.slice(); return showParty();}
      if (progress.phase === "restore") {
        if (progress.chapter === 7) return showScene("ending", () => {
          if (progress.endingScene < 3) {progress = C.advanceEnding(progress); persist(); resume();}
          else {restoredNow = 7; progress = C.finishChapter(progress); persist(); showMap();}
        });
        return showScene("restore", () => {restoredNow = progress.chapter; progress = C.finishChapter(progress); persist(); showMap();});
      }
      if (progress.phase === "battle") {progress = C.normaliseProgress(progress, true); persist();}
      const scene = progress.chapter === 0 ? "beforeBattle" : progress.stage === 3 ? "beforeBoss" : null;
      const key = progress.chapter + ":" + progress.stage + ":" + scene;
      if (scene && !seen.has(key)) return showScene(scene, () => {seen.add(key); showEncounter();});
      showEncounter();
    }
    function settle(serial, winner) {
      if (challengeBattle && challengeBattle.serial === serial) return settleChallenge(serial, winner);
      if (progress.phase !== "battle" || progress.battleSerial !== serial || !["player", "enemy"].includes(winner)) return "이미 기록한 대결이에요.";
      const current = progress;
      progress = C.finishBattle(progress, serial, winner);
      persist();
      if (winner === "player") return progress.phase === "restore" ? "장난을 풀었어요! 다음 장면에서 새 친구를 만나요." : "장난을 풀었어요! 다음 상대를 만나러 가요.";
      return progress.phase === "intro" ? "친구들이 모두 쉬었어요. 전원 돌아와 이 장의 처음부터 다시 출발해요." : cardById(current.activeCard).name + "는 이번 장에서 쉬어요. 남은 친구로 다시 도전해요.";
    }
    function pause() {
      if (progress.phase === "battle") {progress = C.normaliseProgress(progress, true); persist();}
    }
    entry.addEventListener("click", () => {window.CardAudio.prime(); showMap();});
    updateEntry();
    return {showMap, resume, settle, pause, hasRecruited: id => progress.recruited.includes(id)};
  }
  window.CardCampaignUI = Object.freeze({create, LAST_PLAYABLE_CHAPTER});
})();
