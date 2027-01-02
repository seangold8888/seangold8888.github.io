(() => {
  "use strict";
  const R = window.PupBoard, { PIZZA, key } = R;
  let { COLS, ROWS, WAVES } = R, cells, tiles;
  const $ = id => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const Z = window.ZIZZAN;   // Set only inside the ZIZZAN app, which already knows the age, language and sound.
  const lang = Z ? document.documentElement.lang : params.get("lang");
  const ko = lang === "ko" || (lang !== "en" && /^ko/i.test(navigator.language));
  const t = (kr, en) => ko ? kr : en;
  document.documentElement.lang = t("ko", "en");
  document.title = t("피자 지켜 멍!", "Pizza Pup Guard");
  const names = { dough: t("도우", "Dough"), olive: t("올리브", "Olive"), roni: t("로니", "Roni"), cheddar: t("체다", "Cheddar") };
  Object.assign(names, Z?.nicknames);
  // Each pup hits like a chess piece, so the cards name it.
  const ranks = { dough: ["rook", t("룩", "Rook")], olive: ["bishop", t("비숍", "Bishop")],
    roni: ["knight", t("나이트", "Knight")], cheddar: ["king", t("킹", "King")] };
  const rank = k => `<span class="rank">${icon(ranks[k][0])}${ranks[k][1]}</span>`;
  const sprites = { dough: "dough_wag", olive: "olive_sit", roni: "roni_jump", cheddar: "cheddar_sit" };
  const files = JSON.parse($("media").textContent);
  const url = name => files[name] || "art/" + name + ".webp";
  const img = (name, cls = "") => `<img class="${cls}" alt="" draggable="false" src="${url(name)}">`;
  const icon = name => `<svg class="icon ${name}" aria-hidden="true"><use href="#${name}"/></svg>`;
  const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
  const xy = i => [i % COLS, Math.floor(i / COLS)];
  const at = (x, y) => `left:${x * 100 / COLS}%;top:${y * 100 / ROWS}%`;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const grid = $("grid"), dock = $("dock"), cover = $("cover"), action = $("action");
  const btn = (id, label, cls = "", disabled = false) =>
    `<button id="${id}" class="${cls}" ${disabled ? "disabled" : ""}>${label}</button>`;

  function setting(k, v) {
    try {
      if (v === undefined) return localStorage.getItem("pup-board-" + k);
      localStorage.setItem("pup-board-" + k, v);
    } catch {} // An opaque iframe can still play.
  }
  let muted = setting("mute") === "1";
  const audio = new Map();
  function sound(k) {
    if (muted || document.hidden) return;
    if (!audio.has(k)) audio.set(k, new Audio(files[k] || "sfx/" + k + ".mp3"));
    const a = audio.get(k);
    a.volume = k === "bolt1" ? .25 : .65;
    a.currentTime = 0;
    a.play().catch(() => {});
  }
  function quiet() { audio.forEach(a => a.pause()); }
  function speaker() {
    $("mute").innerHTML = icon(muted ? "silent" : "speaker");
    $("mute").setAttribute("aria-label", muted ? t("소리 켜기", "Turn sound on") : t("소리 끄기", "Mute"));
  }
  $("mute").onclick = () => {
    muted = !muted;
    setting("mute", +muted);
    speaker();
    if (muted) quiet(); else sound("tap1");
  };
  speaker();
  $("mute").hidden = Z?.sound === false;   // The home screen's switch already keeps everything silent.
  $("leave").innerHTML = icon("undo");
  $("leave").setAttribute("aria-label", t("첫 화면으로", "Back to the start"));
  $("leave").onclick = () => { if (phase !== "fight") { sound("tap1"); showCover("rest"); } };

  // All scenery sits below the grid. The sand and arrows come from the actual plan.
  if (files.board) {
    $("scenery").style.background = `url("${files.board}") center / cover`;
    $("scenery").replaceChildren();
  } else {
    $("flowers").innerHTML = many(62, i => `<i style="left:${(i * 43) % 100}%;top:${(i * 71) % 100}%;transform:rotate(${i * 17}deg) scale(${.55 + (i % 5) * .16})"></i>`);
  }
  grid.setAttribute("aria-label", t("피자 지키기 게임판", "Pizza defence board"));
  // The board's size depends on the age, so each game lays it out again.
  function layout() {
    ({ COLS, ROWS, WAVES } = R);
    cells = Array.from({ length: ROWS * COLS }, (_, i) => i);
    const field = $("field").style;
    field.setProperty("--cols", COLS);
    field.setProperty("--rows", ROWS);
    field.setProperty("--goal", R.GOAL % COLS);
    $("grass").innerHTML = many(cells.length, i => `<i class="${(xy(i)[0] + xy(i)[1]) % 2 ? "alt" : ""}"></i>`);
    for (const id of ["paths", "trails"]) $(id).setAttribute("viewBox", `0 0 ${COLS * 100} ${ROWS * 100}`);
    grid.innerHTML = many(cells.length, i => `<button class="cell" data-cell="${i}" tabindex="-1"></button>`);
    tiles = [...grid.children];
    $("hedges").innerHTML = Object.keys(g.hedges).map(i => `<div style="${at(...xy(+i))}">${img("hedge")}</div>`).join("");
  }

  let g, phase, age = Z?.age || +setting("age") || 8, right = 0, resume, seen, offer, question, kind, lv, wrong;
  let roads, way, drawn, lit, preview, moving, placed, moved, history, cursor;
  let keyboard = false, speed = 1, fast = false, frame = 0, beat = -1;
  const planning = () => phase === "place" || phase === "ready";
  const movable = () => planning() && R.canMove(g) && !moved;
  const selected = () => moving !== null && moving >= 0 ? g.pups[moving] : placed || moving === -1 ? null : { kind, lv };
  const open = i => R.free(g, ...xy(i), g.pups[moving]);
  const atCell = i => g.pups.findIndex(p => key(p.x, p.y) === i);
  const focus = el => { if (keyboard) el?.focus({ preventScroll: true }); };
  const ageOK = n => Number.isInteger(n) && n >= 6 && n <= 12;

  function showCover(result) {
    const rest = result === "rest", over = result && !rest;
    if (rest) resume = phase;
    phase = result || "age";
    $("game").hidden = $("leave").hidden = true;
    cover.hidden = false;
    const win = result === "win";
    // finish increments wave even on the turn that takes the last slice.
    const held = over ? g.wave - (win ? 0 : 1) : 0;
    const title = !over ? t("<b>피자</b> 지켜 멍!", "<b>Pizza</b> Pup Guard") :
      win ? t("피자를 지켰어요!", "Pizza saved!") : t("다시 해 봐요!", "Try again!");
    const pack = ["olive", "dough", "cheddar", "roni"].map(k =>
      img(win ? k + "_grown_happy" : sprites[k], k)).join("");
    cover.innerHTML = `<div class="scene ${phase}">
      <h1>${title}</h1>
      <div class="pack">${pack}${phase !== "lose" ? img("pizza_pepperoni", "prize") : ""}</div>
      <div class="panel welcome">
        ${over ? `<p id="score">${win ?
          t(`남은 피자 ${g.pizza}조각`, `${g.pizza} ${g.pizza === 1 ? "slice" : "slices"} saved!`) :
          t(`${WAVES}번 중 ${held}번 버텼어요!`, `${held} of ${WAVES} waves held!`)}</p>` :
          Z?.age || rest ? `<p class="tip">${t("고블린은 가장 짧은 길로 와요.<br>강아지로 막으면 돌아가요!", "Goblins take the shortest way.<br>Block it, and they go around!")}</p>` :
          `<h2>${t("몇 살이에요?", "How old are you?")}</h2>
          <div id="ages">${many(7, i => `<button data-age="${6+i}" aria-pressed="${age === i+6}">${i+6}${ko ? "<small>살</small>" : ""}</button>`)}</div>`}
        ${btn("start", icon("play") + (over ? t("한 번 더", "Once more") : rest ? t("이어서 하기", "Keep playing") : t("시작하기", "Play")), "primary")}
        <div class="links">${rest ? btn("again", t("처음부터", "Start over"), "link") : ""}${btn("how", t("놀이 방법", "How to play"), "link")}
        ${Z ? btn("towers", t("피자 디펜더스", "Pizza Defenders"), "link") : over ? btn("change", t("나이 바꾸기", "Change age"), "link") : ""}</div>
      </div></div>`;
    focus(!cover.querySelector("#ages") ? $("start") : cover.querySelector('[aria-pressed="true"]'));
  }
  cover.onclick = e => {
    const b = e.target.closest("button");
    if (!b) return;
    sound("tap1");
    if (b.dataset.age) {
      age = +b.dataset.age;
      for (const a of $("ages").children) a.setAttribute("aria-pressed", a === b);
      setting("age", age);
    } else if (b.id === "change") showCover();
    else if (b.id === "how") howTo();
    else if (b.id === "towers") location.assign(document.querySelector("main").dataset.towers);
    else if (b.id === "again" || b.id === "begin") start(age);
    else if (b.id === "start") {
      if (phase === "rest") {
        phase = resume;
        cover.hidden = true;
        $("game").hidden = $("leave").hidden = false;
        fitQuestion();
      } else if (setting("how")) start(age);
      else howTo(true);
    } else if (b.id === "close") {
      cover.querySelector(".how").remove();
      cover.firstElementChild.inert = false;
      focus($("how"));
    }
  };
  // Three pictures before the very first game, and again whenever they are asked for.
  function howTo(first) {
    const step = (art, text) => `<li><span>${art}</span>${text}</li>`;
    cover.insertAdjacentHTML("beforeend", `<div class="how panel" role="dialog" aria-modal="true" aria-label="${t("놀이 방법", "How to play")}">
      <h2>${t("놀이 방법", "How to play")}</h2><ol>
      ${step(img("dough_wag"), t("문제를 맞히면 강아지가 와요.", "Solve a sum and a pup joins you."))}
      ${step(img("slime"), t("길에 강아지를 놓으면 고블린이 돌아가요.", "Put a pup on the road and the goblins go around."))}
      ${step(mini("dough"), t("강아지는 색칠한 칸을 공격해요.", "Pups hit the coloured squares."))}</ol>
      ${btn(first ? "begin" : "close", first ? icon("play") + t("시작!", "Go!") : t("알겠어요", "Got it"), "primary")}</div>`);
    cover.firstElementChild.inert = true;
    focus(cover.querySelector(".how button"));
  }
  function start(n) {
    age = n;
    setting("age", n);
    g = R.create({ age });
    layout();
    seen = new Set();
    right = 0;
    setting("how", 1);   // Whoever has started a game is not shown the card again unasked.
    cover.hidden = true;
    $("game").hidden = $("leave").hidden = false;
    next();
  }

  function pizza(left) {
    $("slices").textContent = left;
    $("pizza").innerHTML = img("pizza_pepperoni");
    $("pizza").firstChild.style.maskImage = `conic-gradient(black ${left * 360 / PIZZA}deg, transparent 0)`;
  }
  function forecast(list, next) {
    if (!list) return `<span class="last">${icon("flag")}${t("마지막!", "Final!")}</span>`;
    const sides = new Set(list.map(m => m.road));
    const group = [...new Set(list.map(m => m.kind))].map(k =>
      `<span>${img(k)}<b>×${list.filter(m => m.kind === k).length}</b></span>`).join("");
    const side = sides.size > 1 ? "both" : list[0].road;
    const alt = { left: t("왼쪽 문", "Left gate"), right: t("오른쪽 문", "Right gate"), both: t("양쪽 문", "Both gates") };
    return `<div class="party ${next ? "future" : ""}">
      <small>${next ? t("다음", "Next") : t("지금", "Now")}</small>
      ${next ? `<svg class="route ${side}" viewBox="0 0 36 32" role="img" aria-label="${alt[side]}">
        <path d="M2 4H34"/><path d="M9 9V27M3 21L9 27 15 21"/><path d="M27 9V27M21 21L27 27 33 21"/>
      </svg>` : ""}${group}</div>`;
  }
  // While the player plans, one goblin keeps walking each open road so the way to the pizza is plain.
  function scouts() {
    $("scouts").innerHTML = [...roads].map(side =>
      `<div class="mob">${img(g.plan[g.wave].find(m => m.road === side).kind)}</div>`).join("");
    [...roads].forEach((side, n) => {
      const el = $("scouts").children[n], road = way[side], end = road.length - 1;
      el.style.cssText = at(...road[0]);
      if (reduce.matches) return;
      el.animate(road.map(([x, y], i) => ({ left: x * 100 / COLS + "%", top: y * 100 / ROWS + "%", opacity: i === end ? 0 : 1 })),
        { duration: road.length * 430, iterations: Infinity });
      el.firstChild.animate([{ rotate: "-5deg" }, { rotate: "5deg" }],
        { duration: 210, iterations: Infinity, direction: "alternate" });
    });
  }
  function map() {
    $("hud").innerHTML = `<div class="counter">${icon("flag")}<small>${t("라운드", "Wave")}</small>
      <b>${g.wave + 1}</b><span>/ ${WAVES}</span></div>
      <div class="counter">${img("pizza_slice")}<b id="slices"></b><span>/ ${PIZZA}</span></div>`;
    pizza(g.pizza);
    $("forecast").innerHTML = forecast(g.plan[g.wave], false) + forecast(g.plan[g.wave + 1], true);
    roads = new Set(g.plan[g.wave].map(m => m.road));
    drawn = null;
  }
  // The roads follow the pups, and the pup being tried out.
  function drawRoads(pups) {
    way = R.routes(g, pups);
    const now = [...roads].map(side => way[side].join(" ")).join("/");
    if (now === drawn) return;
    drawn = now;
    lit = new Set();
    let paths = "", marks = "";
    for (const side of ["left", "right"]) {
      const road = way[side], x0 = road[0][0] * 100 + 50, active = roads.has(side);
      marks += `<ellipse class="gate ${active ? "" : "shut"}" cx="${x0}" cy="0" rx="40" ry="24"/>`;
      if (!active) continue;
      const d = `M${x0} -5 L${road.map(([x, y]) => `${x*100+50},${y*100+50}`).join(" ")}`;
      paths += `<g>${many(4, () => `<path d="${d}"/>`)}</g>`;
      road.forEach(([x, y], i) => {
        const cell = key(x, y), to = road[i + 1];
        if (to && !lit.has(cell)) {
          const a = Math.atan2(to[1]-y, to[0]-x) * 180 / Math.PI;
          marks += `<path class="chevron" transform="translate(${x*100+50} ${y*100+50}) rotate(${a})" d="M-9 -17 L9 0 -9 17"/>`;
        }
        lit.add(cell);
      });
    }
    $("paths").innerHTML = paths + marks;
    if (phase !== "fight") scouts();
  }
  const roadLength = pups => { const w = R.routes(g, pups); return [...roads].reduce((n, side) => n + w[side].length, 0); };

  function next() {
    moving = null;
    placed = moved = fast = false;
    preview = kind = question = null;
    history = [];
    beat = -1;
    wrong = [];
    lv = 0;
    action.replaceChildren();
    map();
    offer = R.offer(g);
    phase = "choose";
    $("leave").disabled = false;
    paint();
    if (offer.length === 1) choose(0);
    else {
      dock.innerHTML = `<div class="choose rise">
        <h2>${t("누구와 함께할까요?", "Pick a pup!")}</h2>
        <div>${offer.map((k, i) => `<button class="pup-card ${k}" data-pick="${i}">
          ${img(sprites[k])}${mini(k)}<b>${names[k]}</b>${rank(k)}</button>`).join("")}</div></div>`;
      focus(dock.querySelector("button"));
    }
  }
  function mini(k) {
    const aimed = R.reach(k, 2, 2, [], {});
    return `<span class="mini ${k}" aria-hidden="true">${many(25, i =>
      `<i class="${aimed.includes(key(i % 5, Math.floor(i / 5))) ? "target" : ""}">${i === 12 ? icon("paw") : ""}</i>`)}</span>`;
  }
  // Sums told in words ("2의 7배는 □") carry no sign, so their type says it. Same grouping as opOf in game-quiz.js.
  const sign = p => p.type === "story3" ? p.visual.op === "+" ? "add" : "sub" :
    /^mul/.test(p.type) ? "mul" : /^div/.test(p.type) ? "div" : p.type === "join" ? "add" : /^(split|from10)/.test(p.type) ? "sub" :
    /×/.test(p.text) ? "mul" : /÷/.test(p.text) ? "div" : /[−-]/.test(p.text) ? "sub" : /\+/.test(p.text) ? "add" : "other";
  // Only the first pick counts as knowing it, as in the other games.
  function record(ok, pick) {
    if (wrong.length) return;
    Z?.logAnswer?.({ q: question.text, k: sign(question), ok, lv: question.level, filtered: !!Z.ops?.(), en: QuizEN.text(question) || "",
      a: question.answer, c: question.choices, model: window.ZMathHint?.model?.(question), pick });
  }
  function problem() {
    let [lo, hi] = ({ 6:[2,4], 7:[3,9], 8:[9,13], 9:[11,16] })[age] || [14,19];
    // In the app the child's own step and the signs a parent chose decide the sums.
    const step = Math.min(19, Z?.level?.() || 0), signs = Z?.ops?.();
    if (step) [lo, hi] = [Math.max(1, step - 2), step];
    for (let n = 1;; n++) {
      // A step without the chosen sign, or with every sum used, slowly opens the steps around it. Without a choice: only those above.
      const more = Math.floor(n / 80), top = Math.min(19, hi + more), low = signs ? Math.max(1, lo - more) : lo;
      const p = Curriculum.makeProblem(low + Math.floor(g.rng() * (top - low + 1)), g.rng);
      const text = ko ? p.text : QuizEN.text(p);
      if (!text || (seen.has(text) && n < 1600) || (signs && n < 1600 && !signs[sign(p)])) continue;
      const choices = GameQuiz.buildChoices(p, g.rng);
      if (new Set(choices).size !== 3 || !choices.includes(p.answer)) continue;
      seen.add(text);
      return { ...p, text, choices };
    }
  }
  function hint(p) {
    const v = p.visual;
    if (v.kind === "frame" && v.total <= 10) {
      const help = v.cross ? t("남은 점을 세어 봐요", "Count what's left") :
        v.ask === "total" ? t("모두 세어 봐요", "Count all the dots") : t("빈 곳을 세어 봐요", "Count the gaps");
      return `${help}<span class="dots" aria-hidden="true">${many(v.total, i =>
        `<i class="${i < v.a ? "" : v.cross ? "cross" : v.ask === "total" ? "other" : "hole"}"></i>`)}</span>`;
    }
    if (p.type.startsWith("frac")) return t("똑같이 몇 조각으로 나눴나요?", "How many equal parts?");
    if (p.type === "divRem") return t("나누고 남은 수를 찾아요", "What is left over?");
    if (p.type.startsWith("div")) return t("곱셈으로 확인해 봐요", "Check by multiplying");
    if (v.kind === "groups") return t("같은 수를 여러 번 더해요", "Add equal groups");
    if (p.type === "carry") return t("먼저 10을 만들어요", "Make ten first");
    if (p.type === "borrow") return t("10에서 먼저 빼 봐요", "Subtract from ten first");
    if (p.type === "story3") return v.op === "+" ? t("두 수를 더해 봐요", "Add the two numbers") :
      t("큰 수에서 작은 수를 빼요", "Subtract the smaller number");
    if (/evenPick|oddPick/.test(p.type)) return t("둘씩 짝을 지어 봐요", "Make pairs of two");
    if (p.type === "three") return t("왼쪽부터 계산해 봐요", "Start on the left");
    if (v.kind === "digits") return t("오른쪽부터 자리를 세어 봐요", "Count places from the right");
    return v.b ? t("일의 자리부터 풀어 봐요", "Start with the ones") : t("10씩 묶어 봐요", "Make groups of ten");
  }
  function fitQuestion() {
    const el = $("problem");
    if (!el || phase !== "answer") return;
    el.style.fontSize = "";
    let px = parseFloat(getComputedStyle(el).fontSize);
    while (px > 12 && (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1)) {
      el.style.fontSize = --px + "px";
    }
  }
  new ResizeObserver(fitQuestion).observe(dock);
  document.fonts.ready.then(fitQuestion);
  function choose(i) {
    if (phase !== "choose" || !offer[i]) return false;
    phase = "answer";
    kind = offer[i];
    question = problem();
    const { text, choices } = question;
    dock.innerHTML = `<div class="quiz rise ${kind}">
      <div class="quiz-head">${img(sprites[kind])}<b>${names[kind]}</b>${rank(kind)}
      <span id="hint" role="status">${t("답을 골라 봐요", "Pick an answer")}</span>${mini(kind)}</div>
      <div id="problem" class="${/^[\d\s+×÷−=?□]+$/.test(text) ? "sum" : ""}"><span>${text}</span></div>
      <div class="answers ${!g.wave ? "guide" : ""}">${choices.map((n, i) =>
        `<button data-answer="${i}">${n}</button>`).join("")}</div></div>`;
    fitQuestion();
    focus(dock.querySelector("button"));
    return true;
  }
  function answer(i) {
    if (phase !== "answer" || wrong.includes(i) || question.choices[i] === undefined) return false;
    record(question.choices[i] === question.answer, question.choices[i]);
    if (question.choices[i] !== question.answer) {
      wrong.push(i);
      const b = dock.querySelector(`[data-answer="${i}"]`);
      b.disabled = true;
      b.className = "wrong";
      $("hint").innerHTML = hint(question);
      $("hint").parentElement.classList.add("retry");
      focus(dock.querySelector("button:enabled"));
      sound("no1");
      return false;
    }
    lv = wrong.length ? 1 : 2;
    right++;
    sound(lv === 2 ? "lvup1" : "build1");
    phase = "place";
    const score = i => {
      const [x, y] = xy(i), pups = [...g.pups, { kind, x, y }], w = R.routes(g, pups), hit = R.aim(g, kind, x, y, pups);
      return [...roads].reduce((n, side) => n + w[side].length / 4 + w[side].filter(c => hit.includes(key(...c))).length, 0);
    };
    cursor = cells.filter(open).sort((a, b) => score(b) - score(a))[0];
    update();
    focus(tiles[cursor]);
    return true;
  }

  function pup(p, extra = "") {
    return `<div class="piece ${p.kind} ${extra}" style="${at(p.x,p.y)}">
      <div class="base"></div>${img(sprites[p.kind])}${p.lv === 2 ? icon("star") : ""}</div>`;
  }
  function trail(from, dest) {
    const [x,y] = xy(dest), dx = (x - from.x) * 100, dy = (y - from.y) * 100;
    return `<g transform="translate(${from.x*100+50} ${from.y*100+50}) rotate(${Math.atan2(dy,dx)*180/Math.PI})">
      <path d="M38 0 Q100 -35 197 -5"/><use href="#paw" x="98" y="-30" width="24" height="24" transform="rotate(90 110 -18)"/></g>`;
  }
  function paint() {
    const edit = planning(), pet = selected();
    const trying = edit && pet && preview !== null;
    const friends = g.pups.filter((p,i) => i !== moving);
    const ghost = trying ? { ...pet, x: xy(preview)[0], y: xy(preview)[1] } : null;
    const hits = trying ? R.aim(g, pet.kind, ghost.x, ghost.y, friends) : [];
    const board = trying ? [...friends, ghost] : g.pups;
    drawRoads(board);
    const coverBy = new Map();
    if (edit) for (const p of board) {
      for (const i of R.aim(g, p.kind, p.x, p.y, board)) {
        if (!lit.has(i)) continue;
        if (!coverBy.has(i)) coverBy.set(i, new Set());
        coverBy.get(i).add(p.kind);
      }
    }
    for (const [i, tile] of tiles.entries()) {
      const j = atCell(i), p = g.pups[j], free = edit && pet && open(i);
      const aim = hits.includes(i), by = coverBy.get(i);
      const paw = by && (trying ? aim : placed && moving === null);
      const overlap = paw && by.size > 1;
      const classes = ["cell"];
      if (free && !aim && i !== preview) classes.push("legal", ...(lit.has(i) ? ["road"] : []));
      if (aim || paw) classes.push("aim", trying ? pet.kind : [...by][0]);
      if (overlap) classes.push("combo");
      if (trying && preview === i) classes.push("landing", pet.kind);
      if (p && movable()) classes.push("can-move");
      if (p && moving === j) classes.push("origin");
      if (edit && !g.wave && !placed && !trying && i === cursor) classes.push("guide");
      if (p && movable() && (moving === -1 || g.wave === 2 && moving === null && !trying)) classes.push("guide");
      tile.className = classes.join(" ");
      tile.innerHTML = paw ? icon("paw") + (overlap ? icon("star") : "") : "";
      tile.tabIndex = edit && i === cursor ? 0 : -1;
      tile.setAttribute("aria-disabled", !(free || (p && movable())));
      const [x,y] = xy(i);
      const what = p ? names[p.kind] : g.hedges[i] ? t("덤불", "Hedge") : lit.has(i) ? t("고블린 길", "Goblin road") : t("풀밭", "Grass");
      tile.setAttribute("aria-label", t(`${y+1}행 ${x+1}열 `, `Row ${y+1} column ${x+1} `) + what +
        (overlap ? t(" 함께 팡", " Pop") : aim ? t(" 공격", " Hit") : ""));
    }
    $("trails").innerHTML = ghost?.kind === "roni" ? hits.map(i => trail(ghost, i)).join("") : "";
    $("pieces").innerHTML = g.pups.map((p,i) => pup(p, moving === i ? "origin" : "")).join("") + (trying ? pup(ghost, "ghost") : "");
    return { count: hits.filter(i => lit.has(i)).length,
      pops: hits.filter(i => coverBy.get(i)?.size > 1).length,
      longer: trying ? roadLength(board) - roadLength(g.pups) : 0 };
  }

  function update() {
    const { count, pops, longer } = paint(), pet = selected();
    const confirm = preview !== null && pet;
    const which = pet || { kind, lv };
    let message = g.wave ? t("반짝이는 칸을 골라요", "Pick a glowing square") :
      t("고블린 길을 막아 봐요", "Block the goblins' road");
    if (moving === -1) message = t("옮길 친구를 눌러요", "Pick a pup to move");
    else if (moving !== null) message = t("갈 곳을 눌러요", "Tap a free square");
    else if (placed) message = t("피자를 지켜요!", "Guard the pizza!");
    if (confirm) message = `${icon("paw")} ${t(`${count}칸 공격`, `${count} ${count === 1 ? "hit" : "hits"}`)}` +
      (longer > 0 ? t(` · 길 +${longer}칸`, ` · road +${longer}`) : "") +
      (pops ? ` ${icon("star")} ${t("팡!", "Pop!")}` : "");
    const moveText = moved ? t("이동 완료", "Moved") : moving !== null ? t("취소", "Cancel") : t("옮기기", "Move");
    dock.innerHTML = `<div class="plan ${which.kind}">
      <div class="info"><div class="buddy${pet ? " grab" : ""}">${img(sprites[which.kind])}${which.lv === 2 ? icon("star") : ""}</div>
        <div><b>${names[which.kind]}</b>${rank(which.kind)}<p>${message}</p></div>${mini(which.kind)}</div>
      <div class="controls">
        ${btn("undoBtn", icon("undo") + t("무르기", "Undo"), "minor", !history.length)}
        ${R.canMove(g) ? btn("moveBtn", icon(moved ? "check" : "move") + moveText, "minor" + (moving !== null ? " active" : ""), moved) : ""}
        ${placed && moving === null ?
          btn("go", icon("play") + t("출발!", "Go!"), "primary" + (!g.wave ? " guide" : "")) :
          btn("here", icon("check") + t("여기!", "Here!"), "primary" + (confirm && !g.wave ? " guide" : ""), !confirm)}
      </div></div>`;
    $("live").textContent = names[which.kind] + " " + dock.querySelector("p").textContent;
  }
  function remember() {
    history.push({ pups: g.pups.map(p => ({ ...p })), placed, moved });
  }
  function commit(i, j = moving) {
    if (!planning() || !tiles[i] || !R.free(g, ...xy(i), g.pups[j])) return false;
    if (j === null ? placed : !movable() || !g.pups[j]) return false;
    remember();
    if (j === null) {
      R.place(g, kind, lv, ...xy(i));
      placed = true;
      phase = "ready";
    } else {
      R.move(g, g.pups[j], ...xy(i));
      moved = true;
    }
    moving = preview = null;
    cursor = i;
    update();
    sound("build1");
    focus(placed ? $("go") : tiles[i]);
    return true;
  }
  function undo() {
    if (!planning() || !history.length) return;
    const prev = history.pop();
    g.pups = prev.pups;
    placed = prev.placed;
    moved = prev.moved;
    moving = preview = null;
    phase = placed ? "ready" : "place";
    sound("tap1");
    update();
    focus(tiles[cursor]);
  }
  function selectMove(j) {
    if (!movable()) return;
    moving = moving === j || j === null ? null : j;
    preview = null;
    const p = g.pups[moving] || g.pups[0];
    cursor = key(p.x, p.y);
    sound("tap1");
    update();
    focus(tiles[cursor]);
  }

  // A tap previews. A second tap, a drag release, or the confirm button commits.
  let pointer;
  function point(e) {
    const r = grid.getBoundingClientRect();
    const x = Math.floor((e.clientX - r.left) * COLS / r.width);
    const y = Math.floor((e.clientY - r.top) * ROWS / r.height);
    return x < 0 || x >= COLS || y < 0 || y >= ROWS ? -1 : key(x, y);
  }
  function inspect(i) {
    if (!tiles[i] || !selected() || !open(i)) return false;
    if (preview !== i) {
      preview = cursor = i;
      update();
    }
    return true;
  }
  // The one square a child will wonder about: it looks empty, but it would shut the last way through.
  function explain(i) {
    if (!tiles[i] || !selected() || R.bar(g, ...xy(i), g.pups[moving]) !== "seals") return;
    const text = t("길을 다 막으면 안 돼요!", "Leave them a way!");
    dock.querySelector(".info p").textContent = $("live").textContent = text;
    sound("no1");
  }
  grid.onpointerdown = dock.onpointerdown = e => {
    if (!planning() || pointer || !e.isPrimary || e.button) return;
    if (e.currentTarget === dock && !e.target.closest(".grab")) return;
    const i = point(e);
    pointer = { id:e.pointerId, i, x:e.clientX, y:e.clientY, old:preview };
    grid.setPointerCapture(e.pointerId);
    inspect(i);
  };
  grid.onpointermove = e => {
    if (!pointer || pointer.id !== e.pointerId || !planning()) return;
    if (!pointer.drag && Math.hypot(e.clientX-pointer.x, e.clientY-pointer.y) > 9) {
      pointer.drag = true;
      const j = atCell(pointer.i);
      if (j >= 0 && movable() && j !== moving) selectMove(j);
    }
    if (pointer.drag) inspect(point(e));
  };
  grid.onlostpointercapture = grid.onpointercancel = () => { pointer = null; };
  grid.onpointerup = e => {
    if (!pointer || pointer.id !== e.pointerId || !planning()) return;
    const { old, drag, i } = pointer, to = point(e);
    pointer = null;
    if (drag || to !== i) {
      if (inspect(to)) commit(to);
    } else if (atCell(i) >= 0) selectMove(atCell(i));
    else if (inspect(i)) {
      if (old === i || moving !== null) commit(i);
      else sound("tap1");
    } else explain(i);
  };
  grid.onclick = e => {
    const tile = e.target.closest(".cell");
    if (!planning() || e.detail !== 0 || !tile) return;
    const i = +tile.dataset.cell;
    if (atCell(i) >= 0) selectMove(atCell(i));
    else if (preview === i || moving !== null) commit(i);
    else if (!inspect(i)) explain(i);
  };

  let lastTap;
  document.addEventListener("pointerdown", () => { keyboard = false; }, true);
  document.addEventListener("click", e => {
    if (!e.detail || grid.contains(e.target)) return;
    // Do not let a second tap fall through a card that just changed.
    const same = lastTap && e.timeStamp - lastTap.timeStamp < 320 &&
      Math.hypot(e.clientX-lastTap.clientX, e.clientY-lastTap.clientY) < 18;
    lastTap = e;
    if (same && e.target.closest("button") !== $("mute")) e.stopPropagation();
  }, true);
  dock.onclick = e => {
    const b = e.target.closest("button");
    if (!b || b.disabled) return;
    if (b.hasAttribute("data-pick")) { sound("tap1"); choose(+b.dataset.pick); }
    if (b.hasAttribute("data-answer")) answer(+b.dataset.answer);
    if (b.id === "moveBtn") selectMove(moving === null ? -1 : null);
    if (b.id === "undoBtn") undo();
    if (b.id === "here" && preview !== null) commit(preview);
    if (b.id === "go") go();
  };
  document.addEventListener("keydown", e => {
    keyboard = true;
    if (e.key === "Enter" || e.key === " ") {
      if (e.repeat) { e.preventDefault(); return; }
      if (phase === "fight" && e.target !== $("mute")) { e.preventDefault(); boost(); }
      else if (!e.target.closest("button")) {
        e.preventDefault();
        (planning() ? tiles[cursor] : document.querySelector("section:not([hidden]) button:enabled:not(.cell)"))?.click();
      }
      return;
    }
    if (!e.key.startsWith("Arrow")) return;
    e.preventDefault();
    const target = document.activeElement;
    const dx = +(e.key === "ArrowRight") - (e.key === "ArrowLeft");
    const dy = +(e.key === "ArrowDown") - (e.key === "ArrowUp");
    const buttons = [...(cover.hidden ? dock : cover).querySelectorAll("button:enabled")].filter(b => !b.closest("[inert]"));
    if (planning() && (grid.contains(target) || (dy < 0 && buttons.includes(target)) || target === $("mute"))) {
      if (grid.contains(target)) {
        const [x,y] = xy(cursor);
        if (y + dy < 0) return focus($("mute"));
        if (y + dy >= ROWS) return focus(buttons.at(-1) || $("mute"));
        cursor = key(Math.max(0, Math.min(COLS - 1, x + dx)), y + dy);
        for (const [i, tile] of tiles.entries()) tile.tabIndex = i === cursor ? 0 : -1;
        if (moving !== null && moving >= 0) inspect(cursor);
      }
      focus(tiles[cursor]);
      return;
    }
    if (phase === "age" && dy) {
      const a = +target.dataset.age;
      if (a) {
        const nextAge = a + dy * 4;
        return focus(cover.querySelector(`[data-age="${nextAge}"]`) || (dy > 0 ? $("start") : $("mute")));
      }
      if (target === $("start") && dy < 0) return focus(cover.querySelector('[aria-pressed="true"]'));
    }
    const all = [...buttons, $("mute")], i = all.indexOf(target);
    focus(all[i < 0 ? 0 : (i + dx + dy + all.length) % all.length]);
  });

  // The rules own the result. The player only interpolates between recorded beats.
  let lastTime, paused = [];
  function boost() {
    if (phase !== "fight" || fast) return;
    fast = true;
    $("faster").textContent = t("두 배 속도", "Double speed") + " ×2";
    for (const a of $("field").getAnimations({subtree:true})) a.updatePlaybackRate(2 * speed);
  }
  $("game").addEventListener("click", e => { if (!e.target.closest("#go")) boost(); });
  document.addEventListener("visibilitychange", () => {
    lastTime = null;
    if (document.hidden) {
      quiet();
      paused = $("field").getAnimations({subtree:true}).filter(a => a.playState === "running");
      paused.forEach(a => a.pause());
    } else {
      paused.forEach(a => a.play());
      paused = [];
    }
  });
  function animate(el, keys, ms, remove = false) {
    if (reduce.matches) keys = [{opacity:1}, {opacity:1}];
    const a = el.animate(keys, {duration:ms, easing:"ease-out"});
    a.playbackRate = speed * (fast ? 2 : 1);
    if (remove) a.onfinish = () => el.remove();
  }
  function fx(cls, x, y, html = "") {
    const el = document.createElement("div");
    el.className = cls;
    el.style.cssText = at(x, y);
    el.innerHTML = html;
    action.append(el);
    return el;
  }
  function burst(x,y,pop) {
    const spark = fx("burst", x,y);
    spark.style.backgroundImage = `url("${url("fx_burst")}")`;
    const keys = Array.from({length:8}, (_, i) => ({
      backgroundPosition: `${100 * (i % 4) / 3}% ${i < 4 ? 0 : 100}%`, easing:"steps(1,end)"
    }));
    if (reduce.matches) spark.style.backgroundPosition = "100% 0";
    animate(spark, keys, 445, true);
    if (!pop) return;
    const label = fx("pop", x,y, t("팡!", "Pop!"));
    animate(label, [{transform:"scale(.6)"},{transform:"scale(1.2) rotate(-10deg)",offset:.35},
      {transform:"translateY(-45%)",opacity:0}], 555, true);
  }
  function impacts(b, f, figures) {
    const active = new Set();
    for (const { id, by } of b.hits) {
      if (by < 0 || active.has(by)) continue;
      active.add(by);
      const p = g.pups[by], m = b.mobs.find(m => m.id === id);
      const [x,y] = f.roads[f.mobs[id].road][m.at];
      const el = $("pieces").querySelectorAll(".piece")[by].querySelector("img");
      animate(el, [{translate:"0 0"}, {translate:`${Math.sign(x-p.x)*27}% ${Math.sign(y-p.y)*18}%`, scale:"1.12"}, {translate:"0 0"}], 255);
      for (const i of R.aim(g, p.kind, p.x, p.y)) {
        const flash = fx("flash " + p.kind, ...xy(i));
        animate(flash, [{opacity:.9},{opacity:0}], 255, true);
      }
    }
    for (const m of b.mobs) {
      if (m.at < 0) continue;
      const el = figures[m.id], [x,y] = f.roads[f.mobs[m.id].road][m.at];
      el.querySelector("i").style.width = 100 * m.hp / f.mobs[m.id].max + "%";
      const pop = b.pops.includes(m.id);
      if (pop || b.sent.includes(m.id)) burst(x, y, pop);
      if (m.out) {
        el.classList.add("leaving");
        if (b.eat.includes(m.id)) {
          const slice = fx("stolen", x,y,img("pizza_slice"));
          animate(slice, [{}, {translate:"40% -110%",opacity:0}], 450, true);
        }
        const dir = x < COLS / 2 ? -1 : 1;
        el.firstChild.style.transform = `scaleX(${dir})`;
        animate(el, [{},{translate:`${dir * 45}% -25%`,scale:"1.12",offset:.35},
          {translate:`${dir * 145}% 0`,scale:".45",opacity:0}], 390, true);
      }
    }
    if (b.eat.length) sound("steal1");
    if (b.pops.length) sound("blast1");
    else if (b.sent.length) sound("pop" + (1 + beat % 3));
    else if (b.hits.length) sound("bolt1");
  }
  function go() {
    if (phase !== "ready" || moving !== null || !placed) return false;
    phase = "fight";
    $("leave").disabled = true;   // A walk of a few seconds cannot be paused.
    $("scouts").replaceChildren();
    pointer = null;
    paint();
    const f = R.fight(g);
    const figures = f.mobs.map(m => {
      const el = fx("mob " + m.kind, 0,0, img(m.kind) + "<div><i></i></div>");
      el.hidden = true;
      return el;
    });
    dock.innerHTML = `<div class="defend"><div>${g.pups.slice(-4).map(p => img(p.kind + "_grown_happy")).join("")}</div>
      <button id="faster">${t("누르면 두 배로 빨라져요", "Tap for double speed")}</button></div>`;
    focus($("faster"));
    sound("wave1");
    lastTime = null;
    let elapsed = 0, struck = -1, left = g.pizza;
    function tick(now) {
      frame = requestAnimationFrame(tick);
      if (document.hidden) return;
      // Use visible time even if a frame is slow. Never skip a recorded impact.
      elapsed += (now - (lastTime ?? now)) * speed * (fast ? 2 : 1);
      lastTime = now;
      const n = Math.floor(elapsed / 330);
      if (n >= f.beats.length && struck === f.beats.length - 1) {
        if (elapsed < f.beats.length * 330 + 310) return;
        cancelAnimationFrame(frame);
        R.finish(g, f);
        if (g.over) {
          if (g.over === "win") sound("win1");
          showCover(g.over);
          Z?.earn?.(right);
        } else next();
        return;
      }
      beat = Math.min(n, struck + 1, f.beats.length - 1);
      const b = f.beats[beat], prev = f.beats[beat-1];
      const u = Math.min(1, (elapsed/330 - beat) / .65);
      for (const m of b.mobs) {
        if (m.at < 0 || prev?.mobs[m.id].out || (m.out && struck === beat)) continue;
        const el = figures[m.id], mob = f.mobs[m.id], road = f.roads[mob.road];
        const from = prev?.mobs[m.id].at ?? -1;
        const v = reduce.matches ? m.at : from + u * (m.at - from);
        const i = Math.floor(v), a = road[i] || [road[0][0], -.6], z = road[i+1] || a;
        const group = b.mobs.filter(o => o.at >= 0 && !prev?.mobs[o.id].out &&
          f.roads[f.mobs[o.id].road][o.at].join() === road[m.at].join());
        const shift = (group.indexOf(m) - (group.length-1)*.5) * .34;
        el.hidden = false;
        el.style.left = (a[0] + (z[0]-a[0])*(v-i) + shift) * 100 / COLS + "%";
        el.style.top = (a[1] + (z[1]-a[1])*(v-i)) * 100 / ROWS + "%";
        if (!reduce.matches) {
          const step = Math.floor(elapsed/95) % 4;
          if (el.step !== step) {
            el.firstChild.src = url(mob.kind + (step ? "_" + step : ""));
            el.step = step;
          }
        }
      }
      if (u >= 1 && struck < beat) {
        struck = beat;
        impacts(b, f, figures);
        if (b.eat.length) {
          for (const id of b.eat) left = Math.max(0, left - f.mobs[id].eat);
          pizza(left);
          animate($("pizza"), [{scale:"1"},{scale:".72"},{scale:"1"}], 280);
        }
      }
    }
    frame = requestAnimationFrame(tick);
    return true;
  }

  if (params.get("qa") === "1") window.__board = {
    get game() { return g; },
    state: () => ({ phase, offer, kind, question, wrong, lv, preview, placed, moved, moving, beat, fast, undo:history?.length }),
    choose, answer: correct => phase === "answer" && answer(question.choices.findIndex((n,i) => (n === question.answer) === correct && !wrong.includes(i))),
    place: (x,y) => planning() && R.free(g,x,y) && commit(key(x,y), null),
    move: (i,x,y) => movable() && R.free(g,x,y,g.pups[i]) && commit(key(x,y), i),
    go, speed: n => { if (Number.isFinite(n) && n > 0) speed = n; }
  };
  const startAge = +params.get("age");
  if (ageOK(startAge)) start(startAge);
  else { if (!ageOK(age)) age = 8; showCover(); }
})();
