/* 〈내일 또 던져 줘!〉 7일 시험판(2026-12-23)
   오늘의 공부 한 문제 = 공 하나(하루 3개). 갈림길을 바꿔 천 덮인 장치를 벗기고, 마지막 공을 받은 개가 내일 던진다.
   기록은 얼굴별로 이 기기에만 남는다. 며칠 빠져도 잃는 것이 없고 날짜·연속 기록은 아이에게 보이지 않는다. */
(function (root) {
  'use strict';
  const KEY = 'hub_ball_v1', BALLS = 3, BASE = 'assets/ball/', V = '?v=1';
  const DOGS = ['dough', 'roni', 'olive', 'cheddar'];
  const DOG_NAME = { dough: 'Dough', roni: 'Roni', olive: 'Olive', cheddar: 'Cheddar' };
  const FACES = { taeo: 'easy', yungeon: 'mid', jaei: 'mid', yunchan: 'hard' };
  // 천 밑에 숨은 오늘의 장치 일곱 가지와 그 소리
  const DEVICES = [['bell', 'bell'], ['owl', 'owl'], ['bubbles', 'bubble'], ['drum', 'drumroll'], ['whale', 'whale'], ['cannon', 'firework'], ['trumpet', 'fanfare']];
  // [난이도][출발 줄][날] = "갈림길 줄쌍|종 자리(칸·줄), 첫째가 천 덮인 장치|처음 스위치|둘째 묘기에서 받을 줄"
  const BOARDS = {
    easy: [
      ['01|20|11|0', '10|21|10|1', '01|11|01|2', '01|22|00|2', '01|21|00|0', '10|20|01|1', '01|10|11|2'],
      ['01|22|10|0', '10|12|00|1', '10|11|10|2', '01|20|01|2', '01|10|01|2', '01|21|01|0', '01|11|11|2'],
      ['10|12|11|2', '01|21|10|1', '10|22|10|1', '10|21|01|1', '10|11|00|1', '01|22|01|2', '10|20|01|1']],
    mid: [
      ['010|10|101|0', '100|20|111|0', '011|11|000|1', '010|21|110|0', '001|11|001|1', '001|10|110|1', '100|21|001|0'],
      ['100|20|101|0', '100|11|111|0', '011|21|011|1', '001|11|110|1', '100|21|110|0', '101|12|010|1', '011|22|111|1'],
      ['110|21|000|0', '110|12|111|0', '101|21|010|1', '100|11|000|0', '101|12|110|1', '011|22|111|1', '100|20|010|0']],
    hard: [
      ['0110|21,11|0000|0', '1011|31,21|0110|1', '0010|10,21|0001|0', '0110|31,22|0100|0', '0110|11,31|0000|0', '0001|10,21|0010|1', '0010|20,11|1001|0'],
      ['0010|10,31|1010|0', '0001|21,10|1001|1', '0001|31,11|1000|1', '0011|11,32|1100|1', '1100|31,21|1001|0', '1110|11,21|1010|0', '0011|32,21|1000|1'],
      ['1001|31,21|0010|1', '1010|21,31|0100|0', '1011|32,11|0010|1', '1100|31,12|0000|0', '1110|11,31|0010|0', '1100|31,21|1110|0', '1010|21,11|0111|0']]
  };

  function parse(text) {
    const p = text.split('|');
    return { sw: p[0].split('').map(Number), bells: p[1].split(',').map(b => [Number(b[0]), Number(b[1])]), init: p[2].split('').map(Number), target: Number(p[3]) };
  }
  // 일곱 판이 끝나면 처음 판부터 다시 돈다
  function board(level, lane, n) { const b = parse(BOARDS[level][lane][n % 7]); b.device = DEVICES[n % 7]; return b; }
  // 공이 지나가는 줄 번호들. path[c] = c번째 갈림길을 지난 뒤의 줄
  function run(sw, on, lane) {
    const path = [lane];
    sw.forEach((pair, i) => { if (on[i] && (lane === pair || lane === pair + 1)) lane = 2 * pair + 1 - lane; path.push(lane); });
    return path;
  }
  function rung(b, path) { return b.bells.filter(([c, l]) => path[c] === l).length; }
  // 묘기: 0 = 종 모두 울리기, 1 = 정해진 개에게(쉬움은 종 없이), 2 = 마음대로
  function goalMet(level, b, step, path) {
    const all = rung(b, path) === b.bells.length, home = path[path.length - 1] === b.target;
    return step === 0 ? all : step === 1 ? home && (level === 'easy' || all) : true;
  }

  function freshKid() { return { n: 0, lane: 1, thrower: 'dough', slots: ['roni', 'olive', 'cheddar'], basket: {}, day: '', earned: 0, used: 0, step: 0, open: false, last: '', on: null, log: [] }; }
  function fresh() { return { v: 1, face: '', seen: { day: '', solved: 0 }, kids: {} }; }
  function read(storage) {
    try {
      const s = JSON.parse(storage.getItem(KEY) || 'null');
      if (!s || s.v !== 1 || !s.kids || !s.seen) return fresh();
      if (!FACES[s.face]) s.face = '';
      Object.keys(s.kids).forEach(id => {
        const k = s.kids[id] = Object.assign(freshKid(), s.kids[id]);
        if (!FACES[id] || DOGS.concat().sort().join() !== [k.thrower].concat(k.slots).sort().join() || ![0, 1, 2].includes(k.lane)) s.kids[id] = freshKid();
      });
      return s;
    } catch (_) { return fresh(); }
  }
  function write(storage, s) { try { storage.setItem(KEY, JSON.stringify(s)); return true; } catch (_) { return false; } }

  // 새날: 어제 한 번이라도 던졌으면 다음 판으로, 받은 개가 던지는 개가 된다. 안 던졌으면 그대로. 남은 공은 가져온다.
  function rollover(kid, level, day) {
    if (kid.day === day) return kid;
    const left = Math.max(0, kid.earned - kid.used);
    if (kid.used > 0 && kid.last) {
      const i = kid.slots.indexOf(kid.last);
      if (i >= 0) { kid.slots[i] = kid.thrower; kid.thrower = kid.last; kid.lane = i; }
      kid.n++; kid.step = 0; kid.open = false; kid.on = null;
    }
    kid.day = day; kid.earned = Math.min(BALLS, left); kid.used = 0; kid.last = '';
    if (!kid.on) kid.on = board(level, kid.lane, kid.n).init.slice();
    return kid;
  }
  // 오늘 푼 문제 수가 늘어난 만큼 지금 얼굴에게 공을 준다. 얼굴을 고르기 전이면 고른 뒤에 준다.
  function sync(storage, day, solved) {
    const s = read(storage);
    if (!s.face) return s;
    const kid = s.kids[s.face] = rollover(s.kids[s.face] || freshKid(), FACES[s.face], day);
    const before = s.seen.day === day ? s.seen.solved : 0;
    if (solved > before) kid.earned = Math.min(BALLS, kid.earned + solved - before);
    s.seen = { day: day, solved: solved };
    write(storage, s);
    return s;
  }
  function choose(storage, face, day, solved) {
    if (!FACES[face]) return read(storage);
    const s = read(storage); s.face = face; write(storage, s);
    return sync(storage, day, solved);
  }
  function toggle(storage, i) {
    const s = read(storage), kid = s.kids[s.face];
    if (!kid || !kid.on || i < 0 || i >= kid.on.length) return s;
    kid.on[i] = kid.on[i] ? 0 : 1; write(storage, s); return s;
  }
  function launch(storage) {
    const s = read(storage), kid = s.kids[s.face], level = FACES[s.face];
    if (!kid || kid.used >= kid.earned || kid.used >= BALLS) return null;
    const b = board(level, kid.lane, kid.n), path = run(b.sw, kid.on, kid.lane), step = kid.step;
    const met = goalMet(level, b, step, path), dog = kid.slots[path[path.length - 1]];
    if (path[b.bells[0][0]] === b.bells[0][1]) kid.open = true;
    if (met && step < 2) kid.step++;
    kid.used++; kid.last = dog; kid.basket[dog] = (kid.basket[dog] || 0) + 1;
    const today = kid.log[kid.log.length - 1];
    if (today && today[0] === kid.day) today[1] = kid.used; else kid.log = kid.log.concat([[kid.day, kid.used]]).slice(-60);
    write(storage, s);
    return { path: path, met: met, step: step, dog: dog, board: b, done: kid.used >= BALLS };
  }
  // 내일 판(마지막으로 공을 받은 줄에서 출발)
  function tomorrow(kid, level) { const i = kid.slots.indexOf(kid.last); return board(level, i < 0 ? kid.lane : i, kid.n + 1); }

  const api = { KEY, BALLS, FACES, DOGS, DEVICES, BOARDS, parse, board, run, rung, goalMet, read, sync, choose, toggle, launch, tomorrow };

  /* ---------- 화면 ---------- */
  function mount(opt) {
    const doc = root.document, storage = root.localStorage, strip = opt.strip;
    let view = null, geo = null, busy = false, ac = null, kit = null, timers = [], roll = null, rollAsk = 0, rollWant = 0;
    const now = () => ({ day: opt.day(), solved: opt.solved() });
    const load = () => { const t = now(); return sync(storage, t.day, t.solved); };
    const el = (tag, cls, parent) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (parent) parent.appendChild(e); return e; };
    const pic = (name, cls, parent, alt) => { const e = el('img', cls, parent); e.src = BASE + name + '.webp' + V; e.alt = alt || ''; e.draggable = false; return e; };
    const later = (fn, ms) => { timers.push(setTimeout(fn, ms)); };
    const play = (name, o) => { if (kit && !opt.muted()) kit.play(name, o); };
    const again = (e, cls) => { e.classList.remove(cls); void e.offsetWidth; e.classList.add(cls); };
    // 구르는 소리는 판이 열려 있는 동안 소리 없이 돌고, 공이 구를 때만 올린다. 조용 모드·가려진 화면에서는 올리지 않는다(돌아오면 바라던 음량으로).
    const rollTo = v => { rollAsk = v; rollWant = opt.muted() || doc.hidden ? 0 : v; if (roll) roll.volume(rollWant, .08); };
    // 빛살·별·색종이: 한 점에서 퍼졌다 사라지는 조각들(움직임은 CSS)
    const burst = (stage, cls, x, y, r, n, ms, each) => {
      const f = el('span', 'bfx ' + cls, stage); f.style.left = x + 'px'; f.style.top = y + 'px'; f.style.setProperty('--r', r + 'px');
      for (let i = 0; i < n; i++) { const p = el('i', '', f); p.style.setProperty('--a', 360 / n * i + 'deg'); if (each) each(p, i); }
      later(() => f.remove(), ms);
    };

    let stripSeen = true;
    const float = el('button', 'ball-float', doc.body); float.type = 'button'; float.hidden = true; float.setAttribute('aria-label', 'A ball is ready! Throw it.'); pic('ball', '', float);
    float.addEventListener('click', open);
    function paintFloat() { float.hidden = stripSeen || !strip.classList.contains('is-ready'); }
    if (root.IntersectionObserver) new root.IntersectionObserver(e => { stripSeen = e[e.length - 1].isIntersecting; paintFloat(); }, { threshold: .35 }).observe(strip);

    /* 첫 화면 띠: 개가 기다리고 천이 들썩인다 */
    function paintStrip() {
      const s = load(), kid = s.kids[s.face], ready = kid ? kid.earned - kid.used : 0, done = !!kid && kid.used >= BALLS;
      strip.textContent = ''; strip.classList.toggle('is-ready', ready > 0); strip.classList.toggle('is-done', done);
      const thrower = done ? kid.last : kid ? kid.thrower : 'dough';
      pic(thrower + (done ? '-catch' : '-wait'), 'bs-dog' + (thrower === 'dough' ? ' is-big' : ''), strip).classList.toggle('flip', done);
      const mid = el('span', 'bs-mid', strip);
      el('strong', '', mid).textContent = 'Throw It Again Tomorrow!';
      const slots = el('span', 'bs-balls', mid);
      for (let i = 0; i < BALLS; i++) pic('ball', !kid || i >= kid.earned ? 'empty' : i < kid.used ? 'used' : 'full', slots);
      el('small', '', mid).textContent = done ? DOG_NAME[kid.last] + ' throws tomorrow!' : ready > 0 ? 'A ball is ready! Tap to throw.' : '1 problem = 1 ball';
      pic(kid && kid.open ? board(FACES[s.face], kid.lane, kid.n).device[0] : 'cloth', 'bs-lump' + (kid && kid.open ? '' : ' wiggle'), strip);
      const crew = el('span', 'bs-crew', strip);
      (kid ? kid.slots : ['roni', 'olive', 'cheddar']).forEach(d => { const back = done && d === kid.last ? kid.thrower : d; pic(back + '-wait', 'flip' + (back === 'dough' ? ' is-big' : ''), crew); });
      strip.setAttribute('aria-label', 'Dog ball play. ' + (ready > 0 ? ready + ' to throw.' : done ? 'Done for today.' : 'Solve a problem to get a ball.'));
      paintFloat();
    }

    function openSound() {
      const AC = root.AudioContext || root.webkitAudioContext;
      if (!AC || !root.GameSfx || ac) return;
      try { ac = new AC(); } catch (_) { return; }
      const mine = ac;
      if (ac.resume) { const p = ac.resume(); if (p && p.catch) p.catch(() => {}); }
      kit = root.GameSfx.create({ ctx: () => mine, out: () => mine.destination, names: DEVICES.map(d => d[1]).concat(['tap', 'throwit', 'pop', 'correct', 'golden', 'note_bell', 'whoosh', 'count', 'tick', 'm_wood', 'dribble', 'glove', 'land', 'stamp', 'turn', 'levelup'], DOGS.map(d => 'bark_' + d)) });
      kit.load(); opt.onSound('start', ac, null);
      if (root.GameSfx.loop && root.fetch) {
        const h = roll = root.GameSfx.loop(mine, mine.destination, BASE + 'roll.mp3' + V, 1.97, 0.0001, .08); rollAsk = rollWant = 0;
        h.ready.then(ok => { if (ok && roll === h) h.volume(rollWant, .08); }).catch(() => {});
      }
    }
    function closeSound() {
      if (!ac) return;
      if (roll) { roll.stop(); roll = null; rollAsk = 0; }
      let closing = null; const old = ac;
      try { closing = old.close(); } catch (_) {}
      opt.onSound('end', old, closing); ac = null; kit = null;
    }

    function open() {
      if (view) return;
      opt.onOpen(); openSound();
      view = el('div', 'ball-view', doc.body);
      view.setAttribute('role', 'dialog'); view.setAttribute('aria-modal', 'true'); view.setAttribute('aria-label', 'Dog ball play');
      doc.documentElement.classList.add('ball-open');
      busy = false; load().face ? paintBoard() : paintFaces();
    }
    function close(soft) {
      if (!view) return;
      timers.forEach(clearTimeout); timers = []; view.remove(); view = null; geo = null; busy = false;
      doc.documentElement.classList.remove('ball-open');
      const old = ac;
      if (soft === true && old) { rollTo(0); root.setTimeout(() => { if (ac === old && !view) closeSound(); }, 140); } else closeSound();
      paintStrip(); strip.focus({ preventScroll: true });
      if (soft === true) { const d = strip.querySelector('.bs-dog'); if (d) d.classList.add('hop'); }   // 내일 던질 개가 한 번 깡충(소리 없음)
    }
    function closeButton(parent) {
      const x = el('button', 'bv-close', parent); x.type = 'button'; x.textContent = '✕'; x.setAttribute('aria-label', 'Close'); x.addEventListener('click', () => close()); return x;
    }

    function paintFaces() {
      view.textContent = ''; const top = el('div', 'bv-top', view); el('span', 'bv-gap', top); closeButton(top);
      const box = el('div', 'bv-faces', view); el('h2', '', box).textContent = 'Who is throwing?';
      const row = el('div', 'bv-face-row', box);
      Object.keys(FACES).forEach((id, i) => {
        const b = el('button', 'bv-face', row); b.type = 'button'; b.dataset.face = id; b.setAttribute('aria-label', 'Player ' + (i + 1));
        pic('face-' + id, '', b);
        b.addEventListener('click', () => { play('tap', { vol: .6 }); const t = now(); choose(storage, id, t.day, t.solved); paintBoard(); });
      });
    }

    function paintGoal(box, kid, level, b) {
      box.textContent = '';
      const lead = (kid.open ? b.device[0] : 'cloth'), last = kid.used === BALLS - 1, step = kid.step;
      const icon = (n, c) => { const w = el('span', 'goal-icon ' + (c || ''), box); pic(n, '', w); return w; };
      const arrow = () => { el('span', 'goal-arrow', box).textContent = '→'; };
      let say = '';
      if (step === 0) { icon(lead); if (b.bells.length > 1) icon('jingle'); say = b.bells.length > 1 ? 'Ring both with one ball!' : 'What is under the cloth?'; }
      else if (step === 1) {
        const dog = kid.slots[b.target];
        if (level !== 'easy') { icon(lead); if (b.bells.length > 1) icon('jingle'); arrow(); } else { icon('ball'); arrow(); }
        icon(dog + '-wait', 'dog'); say = (level === 'easy' ? 'Send it to ' : 'Ring, then send it to ') + DOG_NAME[dog] + '!';
      } else { icon('ball'); arrow(); kid.slots.forEach(d => icon(d + '-wait', 'dog')); say = 'Send it to any dog you like!'; }
      const t = el('span', 'goal-text', box); el('b', '', t).textContent = say;
      if (last) el('small', '', t).textContent = 'Last ball! This dog throws tomorrow.';
    }

    function paintBoard() {
      const s = load(), kid = s.kids[s.face], level = FACES[s.face], b = board(level, kid.lane, kid.n), n = b.sw.length;
      view.textContent = ''; view.dataset.level = level;
      const top = el('div', 'bv-top', view);
      const face = el('button', 'bv-me', top); face.type = 'button'; face.setAttribute('aria-label', 'Change player'); pic('face-' + s.face, '', face);
      face.addEventListener('click', () => { if (!busy) { play('tap', { vol: .6 }); paintFaces(); } });
      const goal = el('div', 'bv-goal', top); goal.setAttribute('aria-live', 'polite');
      closeButton(top);
      const stage = el('div', 'bv-stage', view), foot = el('div', 'bv-foot', view);
      const planks = [], joints = [], paws = [], bells = [], dogs = {}, baskets = {};
      for (let c = -1; c <= n; c++) for (let l = 0; l < 3; l++) { if (c === -1 && l !== kid.lane) continue; planks.push({ c, l, e: pic('plank', 'plank', stage) }); }
      for (let c = 0; c <= n; c++) for (let l = 0; l < 3; l++) joints.push({ c, l, e: pic('joint', 'joint', stage) });
      b.bells.forEach((p, i) => {
        const w = el('span', 'bell', stage), dev = pic(i ? 'jingle' : b.device[0], 'dev', w);
        if (!i) { const cloth = pic('cloth', 'cloth', w); if (kid.open) cloth.hidden = true; else dev.style.visibility = 'hidden'; }
        bells.push({ c: p[0], l: p[1], e: w });
      });
      DOGS.forEach(d => { baskets[d] = el('span', 'basket', stage); dogs[d] = pic(d + '-wait', 'dog' + (d === kid.thrower ? '' : ' flip'), stage, DOG_NAME[d]); });
      b.sw.forEach((pair, i) => {
        const p = el('button', 'paw', stage); p.type = 'button'; pic('paw', '', p); p.setAttribute('aria-label', 'Path switch ' + (i + 1));
        p.addEventListener('click', () => { if (busy) return; const s2 = toggle(storage, i), k2 = s2.kids[s2.face]; play('count', { vol: .7, rate: k2 && k2.on && k2.on[i] ? 1 : .84 }); p.classList.remove('zap'); again(p, 'hit'); layout(); });
        paws.push({ i, pair, e: p });
      });
      const ball = pic('ball', 'ball', stage);
      geo = { stage, foot, goal, b, n, level, planks, joints, paws, bells, dogs, baskets, ball };
      layout(); paintFoot();
    }

    // 가로 화면은 왼→오른쪽, 세로 화면은 위→아래로 같은 판을 눕히거나 세운다
    function layout() {
      const g = geo; if (!g) return;
      const s = read(storage), kid = s.kids[s.face], W = g.stage.clientWidth, H = g.stage.clientHeight, wide = W >= H * 1.05;
      const small = wide ? Math.min(H * .23, W * .15) : Math.min(W * .24, H * .15), dough = small * 1.9;
      const A0 = wide ? .25 : .27, A1 = wide ? .765 : .79, lanes = wide ? [.27, .56, .85] : [.17, .5, .83];
      const at = (c, l) => { const a = A0 + (A1 - A0) * c / g.n; return wide ? [a * W, lanes[l] * H] : [lanes[l] * W, a * H]; };
      const step = Math.hypot(at(1, 0)[0] - at(0, 0)[0], at(1, 0)[1] - at(0, 0)[1]);
      const thick = Math.max(16, Math.min(small * .34, step * .42)), bellSize = Math.min(small * .95, step * .98), pawSize = Math.max(46, Math.min(small * .62, step * .66));
      const put = (e, x, y, w, h) => { e.style.left = x + 'px'; e.style.top = y + 'px'; e.style.width = w + 'px'; if (h) e.style.height = h + 'px'; };
      const path = run(g.b.sw, kid.on, kid.lane);
      const dogAt = d => {                                            // 발 자리를 줄에 맞춘다
        const size = d === 'dough' ? dough : small;
        if (d === kid.thrower) return wide ? [Math.max(size * .5, W * .1), Math.max(size / 2, lanes[kid.lane] * H + small * .45 - size / 2), size] : [lanes[kid.lane] * W, H * .015 + size * .5, size];
        const l = kid.slots.indexOf(d);
        return wide ? [Math.min(W - size * .5, W * .885), Math.max(size / 2, lanes[l] * H + small * .45 - size / 2), size] : [lanes[l] * W, H * .985 - size * .5, size];
      };
      g.planks.forEach(p => {
        let from, to, lane = p.l;
        if (p.c === -1) { const d = dogAt(kid.thrower); from = wide ? [d[0], at(0, p.l)[1]] : [at(0, p.l)[0], d[1]]; to = at(0, p.l); }
        else if (p.c === g.n) { from = at(g.n, p.l); to = wide ? [W * .87, from[1]] : [from[0], H * .9]; }
        else { const pair = g.b.sw[p.c], turn = kid.on[p.c] && (lane === pair || lane === pair + 1); from = at(p.c, lane); to = at(p.c + 1, turn ? 2 * pair + 1 - lane : lane); }
        const len = Math.hypot(to[0] - from[0], to[1] - from[1]);
        put(p.e, (from[0] + to[0]) / 2, (from[1] + to[1]) / 2, len + 2, thick);
        p.e.style.transform = 'translate(-50%,-50%) rotate(' + Math.atan2(to[1] - from[1], to[0] - from[0]) + 'rad)';
        // 쉬움에서만 공이 갈 길을 밝혀 준다
        p.e.classList.toggle('lit', g.level === 'easy' && (p.c === -1 || path[p.c] === p.l));
      });
      g.joints.forEach(j => { const p = at(j.c, j.l); put(j.e, p[0], p[1], thick * 1.3, thick * 1.3); });
      g.bells.forEach(x => { const p = at(x.c, x.l); put(x.e, p[0], p[1] - bellSize * .3, bellSize, bellSize); });
      g.paws.forEach(x => {
        const a = at(x.i, x.pair), z = at(x.i + 1, x.pair + 1);
        put(x.e, (a[0] + z[0]) / 2, (a[1] + z[1]) / 2, pawSize, pawSize); x.e.setAttribute('aria-pressed', kid.on[x.i] ? 'true' : 'false');
      });
      DOGS.forEach(d => {
        const p = dogAt(d), bs = small * .5; put(g.dogs[d], p[0], p[1], p[2], p[2]);
        const side = d === kid.thrower && wide ? -1 : 1;
        put(g.baskets[d], Math.max(bs * .5, Math.min(W - bs * .5, p[0] + side * p[2] * .42)), Math.min(H - bs * .5, p[1] + p[2] / 2 - bs * .35), bs, bs);
        const count = Math.min(6, kid.basket[d] || 0);
        if (Number(g.baskets[d].dataset.count) !== count) {
          g.baskets[d].textContent = ''; g.baskets[d].dataset.count = count;
          for (let i = 0; i < count; i++) { const e = pic('ball', 'pile', g.baskets[d]); e.style.left = [28, 52, 40, 20, 60, 40][i] + '%'; e.style.top = [30, 30, 12, 12, 12, -6][i] + '%'; }
          pic('basket', 'weave', g.baskets[d]);
        }
        g.baskets[d].hidden = !count;
      });
      const t = dogAt(kid.thrower), mouth = wide ? [t[0] + t[2] * .36, at(0, kid.lane)[1]] : [t[0], t[1] + t[2] * .5];
      g.points = [mouth].concat(path.map((l, c) => at(c, l))); g.ballSize = thick * 1.25; g.end = dogAt(kid.slots[path[path.length - 1]]);
      if (!busy) { put(g.ball, mouth[0], mouth[1], g.ballSize, g.ballSize); g.ball.hidden = kid.earned <= kid.used || kid.used >= BALLS; }
    }

    function paintFoot() {
      const g = geo, s = read(storage), kid = s.kids[s.face], ready = kid.earned - kid.used, done = kid.used >= BALLS;
      paintGoal(g.goal, kid, g.level, g.b); g.foot.textContent = '';
      const row = el('span', 'bv-balls', g.foot);
      for (let i = 0; i < BALLS; i++) pic('ball', i >= kid.earned ? 'empty' : i < kid.used ? 'used' : 'full', row);
      if (done) { showTomorrow(kid); return; }
      const b = el('button', 'bv-go' + (ready > 0 ? '' : ' need'), g.foot); b.type = 'button';
      if (ready > 0) { b.textContent = 'Throw!'; b.addEventListener('click', throwBall); g.ball.onclick = throwBall; }
      else { b.textContent = opt.canStudy() ? 'Solve 1 problem → 1 ball' : 'Play first, then study for a ball'; b.addEventListener('click', () => { close(); if (opt.canStudy()) opt.goStudy(); }); }
    }

    /* 던지기: 준비 동작 180ms → 가속 → 이음매 톡·스위치 딱 → 장치 앞에서 0.3초 멈춤 → 감속하며 개에게.
       결과는 launch()가 먼저 정하고 여기서는 보여 주기만 한다. 멈춤도 화면 틀(frame) 시간으로 세어서, 화면이 가려졌다 돌아오면 멈춘 자리에서 이어 간다. */
    function throwBall() {
      if (busy || !geo) return;
      const g = geo; layout();
      const r = launch(storage); if (!r) return;
      busy = true; view.classList.add('is-rolling');
      const kid = read(storage).kids[read(storage).face], pts = g.points.concat([[g.end[0], g.end[1] + g.end[2] * .2]]);
      const calm = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
      g.dogs[kid.thrower].classList.add('toss'); play('tap', { vol: .5 });
      const seg = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])), total = seg.reduce((a, b) => a + b, 0), end = seg.length - 1;
      const cum = seg.map((_, i) => seg.slice(0, i).reduce((a, b) => a + b, 0));          // cum[i] = pts[i]까지 굴러온 길이
      const speed = total / (270 + 420 * g.n), slow = Math.max(1, Math.min(seg[end], speed * 240)), near = Math.max(1, Math.min(seg[end] * .6, g.ballSize * 1.6));
      // 길 위의 표시: 이음매(칸 c)와, 켜진 스위치로 꺾이는 길 한가운데의 발바닥
      const marks = [];
      for (let i = 1; i <= g.n + 1; i++) { marks.push({ at: cum[i], c: i - 1 }); if (i <= g.n && r.path[i] !== r.path[i - 1]) marks.push({ at: cum[i] + seg[i] / 2, paw: i - 1 }); }
      let s = 0, m = 0, last = 0, hold = 180, go = 0, moving = false, began = false, flat = 0, beat = -1e9;
      const beep = (name, vol, t) => { if (t - beat < 100) return; beat = t; play(name, { vol: vol }); };
      const pass = (k, t) => {                                        // true = 장치에 닿아 잠깐 멈춘다
        if (k.paw != null) { const p = g.paws[k.paw].e; p.classList.remove('hit'); again(p, 'zap'); beep('m_wood', .55, t); return false; }
        const c = k.c, lane = r.path[c], joint = g.joints.find(j => j.c === c && j.l === lane); let rang = false;
        if (joint) again(joint.e, 'tok');
        if (c === g.n) g.dogs[r.dog].classList.add('ready');
        g.bells.forEach((x, i) => {
          if (x.c !== c || x.l !== lane) return;
          rang = true; again(x.e, 'ring');
          const cloth = x.e.querySelector('.cloth');
          if (cloth && !cloth.hidden) { x.e.querySelector('.dev').style.visibility = ''; cloth.classList.add('fly'); play('whoosh', { vol: .7 }); later(() => { cloth.hidden = true; }, 700); }
          play(i ? 'note_bell' : g.b.device[1], { vol: .9, dur: 1.8 }); beat = t;
          burst(g.stage, 'rays', parseFloat(x.e.style.left), parseFloat(x.e.style.top), parseFloat(x.e.style.width) * .6, 8, 480);
        });
        if (rang) return true;
        if (c > 0) beep('tick', .35, t); else { play('dribble', { vol: .5, at: Math.max(0, .1 - (t - beat) / 1000) }); beat = t; flat = t + 90; }   // 길에 통 내려앉는다(던지는 소리와 0.1초는 띄운다)
        return false;
      };
      const frame = t => {
        if (geo !== g) return;
        const dt = last ? Math.min(50, t - last) : 0; last = t;
        if (hold > 0) hold -= dt;
        if (hold <= 0) {
          if (!moving) { moving = true; go = 0; rollTo(.16); if (!began) { began = true; play('throwit', { vol: .8 }); beat = t; } }
          go += dt;
          s = Math.min(total, s + speed * Math.min(1, .3 + .7 * go / 150) * Math.max(.45, Math.min(1, (total - s) / slow)) * dt);
          while (m < marks.length && s >= marks[m].at) { const k = marks[m++]; if (pass(k, t)) { s = k.at; hold = 300; moving = false; flat = t + 90; rollTo(.08); break; } }
        }
        let i = 0; while (i < end && s > cum[i + 1]) i++;
        const f = seg[i] ? Math.min(1, (s - cum[i]) / seg[i]) : 1, a = pts[i], z = pts[i + 1];
        const size = calm ? 1 : Math.max(.55, Math.min(1, .55 + .45 * (total - s) / near)), sq = !calm && t < flat;
        g.ball.style.left = a[0] + (z[0] - a[0]) * f + 'px'; g.ball.style.top = a[1] + (z[1] - a[1]) * f + 'px';
        g.ball.style.transform = 'translate(-50%,-50%) scale(' + size * (sq ? 1.1 : 1) + ',' + size * (sq ? .85 : 1) + ') rotate(' + s / (g.ballSize / 2) + 'rad)';
        if (s < total) root.requestAnimationFrame(frame); else { rollTo(0); caught(g, r, kid); }
      };
      root.requestAnimationFrame(frame);
    }
    /* 받기: 받은 개는 언제나 기뻐한다. 묘기를 해냈으면 별·도장, 못 했으면 놓친 것(천·방울·목표 개)만 노랗게 두근거린다. */
    function caught(g, r, kid) {
      const dog = g.dogs[r.dog], b = r.board, x = parseFloat(dog.style.left), y = parseFloat(dog.style.top), size = parseFloat(dog.style.width);
      const trick = r.step < 2, small = r.dog !== 'dough';
      g.ball.hidden = true; play('glove', { vol: .8 });
      dog.src = BASE + r.dog + '-catch.webp' + V; dog.classList.remove('flip', 'ready'); dog.classList.add('got');
      later(() => play('bark_' + r.dog, { vol: .9, rate: small ? 1 : .85 }), 150);
      if (small) later(() => play('bark_' + r.dog, { vol: .7, rate: 1.12 }), 330);
      later(() => play('land', { vol: .5 }), 400);
      later(() => {
        if (geo !== g) return;
        if (r.done) play('levelup', { vol: .8 }); else if (r.met) play('correct', { vol: .8, rate: r.step === 1 ? 1.12 : 1 });   // 둘째 묘기는 조금 높게. 자유 공은 언제나 마지막 공이다
        if (r.met) burst(g.stage, 'stars', x, y - size * .08, size * .66, 6, 480);
        if (r.met && trick) { g.goal.classList.add('win'); pic('paw', 'stamp', g.goal).setAttribute('aria-hidden', 'true'); later(() => play('stamp', { vol: .6 }), 230); }
        // 마지막 공: 받은 개 위로 색종이(내일 카드가 뜨기 전에 끝나고, 카드보다 아래층이다)
        if (r.done) burst(g.stage, 'confetti', x, y - size * .05, size, 12, 680, (p, i) => {
          const a = (-75 + 150 * i / 11) * Math.PI / 180, d = size * (.55 + .35 * (i * 7 % 5) / 4);
          p.style.setProperty('--dx', Math.sin(a) * d + 'px'); p.style.setProperty('--dy', -Math.cos(a) * d + 'px');
        });
      }, 250);
      if (!r.met) later(() => {
        if (geo !== g) return;
        const all = rung(b, r.path) === b.bells.length, target = kid.slots[b.target];
        if (!(r.step === 1 && g.level === 'easy') && !all) g.bells.forEach(x => { if (r.path[x.c] !== x.l) again(x.e, 'miss'); });
        if (r.step === 1 && r.dog !== target) { again(g.dogs[target], 'miss'); if (!r.done) play('bark_' + target, { vol: .5 }); }
        again(g.goal, 'nod'); if (!r.done) play('turn', { vol: .4 });
      }, 500);   // 착지 소리(400ms)와 겹치지 않게 0.1초 띄운다
      later(() => {
        if (geo !== g) return;
        busy = false; view.classList.remove('is-rolling'); g.dogs[kid.thrower].classList.remove('toss');
        g.goal.classList.remove('win', 'nod'); g.stage.querySelectorAll('.miss').forEach(e => e.classList.remove('miss'));
        if (!r.done) { dog.classList.remove('got'); dog.src = BASE + r.dog + '-wait.webp' + V; dog.classList.add('flip'); }
        g.ball.style.transform = ''; layout(); paintFoot();
      }, r.done && r.met ? 1100 : r.done ? 1400 : 1500);   // 마지막 공이 빗나가면 노란 표시(500~1300ms)를 다 본 뒤 카드가 뜬다
    }

    // 끝: 마지막 공을 받은 개 + 내일 길에 놓일 것들의 그림자. 길은 보여 주지 않는다. 그림자는 덜컹거리며 내일 장치 소리를 살짝 들려준다.
    function showTomorrow(kid) {
      const g = geo, b = tomorrow(kid, g.level), box = el('div', 'bv-tomorrow', view);
      const card = el('div', 'tm-card', box);
      el('h2', '', card).textContent = DOG_NAME[kid.last] + ' throws tomorrow!';
      const row = el('div', 'tm-row', card);
      const dog = pic(kid.last + '-catch', 'tm-dog flip' + (kid.last === 'dough' ? ' is-big' : ''), row);
      el('span', 'goal-arrow', row).textContent = '→';
      const w = el('button', 'tm-shadow', row); w.type = 'button'; w.setAttribute('aria-label', 'What is it? Tap to listen.'); pic(b.device[0], 'tm-dev', w); el('b', '', w).textContent = '?';
      const ok = el('button', 'bv-go', card); ok.type = 'button'; ok.textContent = 'See you tomorrow!';
      let armed = false, peeked = -1e9;
      const peek = () => { const t = root.performance.now(); if (t - peeked < 600 || box.classList.contains('out')) return; peeked = t; again(w, 'peek'); play(b.device[1], { vol: .35, dur: .45 }); };
      w.addEventListener('click', peek);
      // 카드가 뜨자마자 넘어온 연타는 받지 않는다. 닫을 때는 카드만 0.15초 줄어들며 사라지고, 그 껍데기가 0.4초 동안 연타를 대신 받는다.
      ok.addEventListener('click', () => {
        if (!armed) return;
        armed = false; play('tap', { vol: .6 }); box.classList.add('out'); doc.body.appendChild(box); root.setTimeout(() => box.remove(), 400); close(true);
      });
      play('golden', { vol: .6 }); ok.focus({ preventScroll: true });
      later(() => { armed = true; again(dog, 'hop'); play('bark_' + kid.last, { vol: .8, rate: kid.last === 'dough' ? .85 : 1 }); }, 400);
      later(peek, 900);
    }

    strip.addEventListener('click', open);
    root.addEventListener('resize', layout);
    doc.addEventListener('keydown', e => { if (view && e.key === 'Escape') close(); });
    doc.addEventListener('visibilitychange', () => rollTo(rollAsk));
    paintStrip();
    return { refresh: paintStrip, open, close };
  }

  // 부모 리포트: 얼굴마다 공놀이를 한 날 수와 공 3개를 다 쓴 날 수
  function report(storage) {
    const s = read(storage);
    return Object.keys(FACES).map(id => { const log = (s.kids[id] || freshKid()).log; return { face: id, days: log.length, full: log.filter(x => x[1] >= BALLS).length }; });
  }
  api.mount = mount; api.report = report; api.picture = name => BASE + name + '.webp' + V;
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.HubBall = api;
})(typeof window !== 'undefined' ? window : globalThis);
