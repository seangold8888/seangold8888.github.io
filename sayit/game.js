/* 말해 봐! 영단어 — 그림 한 장 → 아이가 영어로 말함 → 알아들으면 바로 칭찬하고 다음 그림 (2026-12-06)
 *
 * 허브 영어 읽기 관문(assets/study/english-reading.js)의 장치를 그대로 쓴다.
 * - 단어 비교: EnglishReading.normalize / sameWord (별칭·같은 소리·비슷한 소리·복수형 허용)
 * - 인식기: 누를 때마다 새로 만든다. maxAlternatives 5, interimResults 로 맞는 순간 바로 끝낸다.
 * - 소리: speechSynthesis 는 절대 쓰지 않는다(iPad 마이크가 죽는다). 원어민 단어 녹음(assets/study/words)과
 *   칭찬 녹음(assets/study/praise)만 Web Audio 로 튼다. 마이크가 켜져 있는 동안에는 어떤 소리도 내지 않는다.
 *   AudioContext 는 터치할 때 미리 깨워 두고(iPad), 한 번 쓰면 닫아 오디오 장치를 돌려준다.
 * - 배경음악: 그림 맞히기 화면에서는 멈춘다(HubBgm.setHeld). 처음 화면·끝 화면에서만 나온다.
 * - 갤럭시 탭: 삼성 인터넷에는 음성 인식이 없을 수 있다 → "Chrome으로 열어 주세요" + 글자 고르기로 계속.
 * 화면에 '틀렸어요'는 절대 쓰지 않는다. 못 알아들으면 힌트가 한 칸씩 늘고, 언제든 다음 그림으로 갈 수 있다.
 */
(function (root) {
  "use strict";

  var isNode = typeof module !== "undefined" && module.exports;
  var W = isNode ? require("./words.js") : root.SayItWords;
  var ER = isNode ? require("../assets/study/english-reading.js") : root.EnglishReading;

  var ROUND = 10;
  var STORE_KEY = "sayit_v1";
  var KID_KEY = "gq_kid_v1";         // 다른 게임과 같은 '지금 하는 아이'
  var RECENT = 12;

  // 한 음절 단어에서 인식기가 실제로 자주 돌려주는 말. english-reading 별칭에 없는 것만 더한다.
  var EXTRA_ALIASES = {
    ant: ["and", "aunt", "aunts", "end"],
    egg: ["eggs", "ag", "ech"],
    cow: ["cal", "cao", "how"],
    duck: ["doc", "dock", "dug"],
    pig: ["peg", "pick", "piggy"],
    frog: ["frogs", "flog", "fog", "frock"],
    bear: ["bare", "bar", "beer", "pair"],
    hat: ["het", "hut", "had"],
    car: ["card", "call", "kar"],
    bus: ["boss", "bass", "bath"],
    moon: ["mon", "noon", "moo"],
    star: ["store", "stall", "start"],
    tree: ["three", "tea", "tray"],
    fish: ["fist", "fis", "fitch", "pish"],
    lion: ["line", "ryan", "lying", "lions"],
    milk: ["mill", "milks", "meal"],
    cake: ["kick", "keg", "kate"],
    sheep: ["ship", "cheap", "chip"],
    shoe: ["shoes", "show", "chew", "chu"],
    bed: ["bad", "bat", "bid"],
    kite: ["kites", "kit", "kight"],
    juice: ["juicy", "deuce", "jews"],
    bread: ["brad", "bred", "breath"],
    boat: ["boot", "both", "vote"],
    door: ["dor", "dough", "doer"],
    leaf: ["leave", "leaves", "reef", "lief"],
    tent: ["tend", "tenth", "ten"],
    shell: ["shall", "sell", "shelf"],
    heart: ["hurt", "hard", "hot"],
    tooth: ["truth", "tooths"],
    honey: ["hunny", "funny", "hani"],
    run: ["ran", "lun", "rum"],
    sad: ["sat", "said", "set"],
    mad: ["mat", "met", "mud"],
    hot: ["hat", "hut", "hop"],
    sick: ["six", "seek", "thick"],
    cold: ["call", "code", "gold"]
  };

  /* ---------- 맞았나? ---------- */
  function wordsOf(text) { var t = ER.normalize(text); return t ? t.split(" ") : []; }
  function targets(card) { return [card.word].concat(card.accept || []); }
  // 다른 그림의 이름(또는 그 그림이 받는 말)을 또렷이 말했다면, 소리가 비슷해도 이 그림의 답이 아니다.
  // 예: 오리 그림에 "dog", 화난 얼굴에 "sad", 더운 얼굴에 "hat".
  var OTHER_NAMES = {};
  W.cards.forEach(function (c) { targets(c).forEach(function (t) { wordsOf(t).forEach(function (w) { (OTHER_NAMES[w] || (OTHER_NAMES[w] = {}))[c.word] = true; }); }); });
  function otherPicture(card, token) {
    var owners = OTHER_NAMES[token];
    if (!owners || owners[card.word]) return false;
    return true;
  }
  // 12-06 대표님 "음성인식 안 되면 짜증 나니 확실하게": 아이 발음·인식기 실수를 넓게 받아 준다.
  // level 1(처음) = 소리가 비슷하면 맞음, level 2(한 번 못 알아들은 뒤) = 첫소리와 길이가 비슷하면 맞음.
  // 다른 그림 이름을 또렷이 말한 경우만 빼고(otherPicture), 틀렸다고 하지 않는 쪽으로 기운다.
  function editDistance(a, b) {
    var prev = [], cur, i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur = [i];
      for (j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[b.length];
  }
  function looseToken(target, token, level) {
    if (!token || token.length < 2 || !/^[a-z]+$/.test(target)) return false;
    var L = target.length, d = editDistance(target, token);
    if (d <= (level >= 2 ? Math.max(1, Math.ceil(L / 2)) : (L <= 3 ? 1 : Math.floor(L / 3)))) return true;
    var kt = ER.phoneticKey(target), kg = ER.phoneticKey(token);
    if (kt.length >= 2 && kt === kg) return true;
    if (L >= 5 && token.length >= 3 && (target.indexOf(token) === 0 || token.indexOf(target.slice(0, 4)) === 0)) return true;   // "dino", "butter"
    if (level >= 2 && kt.charAt(0) === kg.charAt(0) && Math.abs(token.length - L) <= 2) return true;
    return false;
  }
  function tokenMatches(target, token, card, level) {
    if (target === token) return true;
    if (card && otherPicture(card, token)) return false;
    if (ER.sameWord(target, token)) return true;
    var extra = EXTRA_ALIASES[target];
    if (extra && extra.indexOf(token) >= 0) return true;
    if (!level || (CARD_WORDS[token] && token !== target)) return false;   // "sand" 는 sandcastle 이 아니라 sand 그림
    return looseToken(target, token, level);
  }
  var CARD_WORDS = {};
  W.cards.forEach(function (c) { CARD_WORDS[c.word] = true; });
  // 들은 말 하나(대안 하나)가 정답인가: 정답(또는 accept) 이 한 단어든 두 단어든 차례대로 들어 있으면 된다.
  // "it's a cat", "cat cat" 처럼 앞뒤에 다른 말이 붙어도 된다(이름 맞히기는 문장 읽기와 다르다).
  function textMatches(card, text, level) {
    var got = wordsOf(text);
    if (!got.length) return false;
    return targets(card).some(function (answer) {
      var want = wordsOf(answer);
      if (!want.length) return false;
      for (var i = 0; i + want.length <= got.length; i++) {
        var ok = true;
        for (var j = 0; j < want.length; j++) if (!tokenMatches(want[j], got[i + j], card, level)) { ok = false; break; }
        if (ok) return true;
      }
      // 붙여 들림: "sun flower" → sunflower, "back pack" → backpack
      return got.join("") === want.join("") || (want.length === 1 && got.length > 1 && got.some(function (_, k) {
        return k + 1 < got.length && tokenMatches(want[0], got[k] + got[k + 1], card, level);
      }));
    });
  }
  function anyMatches(card, texts, level) {
    return (texts || []).some(function (t) { return textMatches(card, t, level); });
  }
  // 원어민 소리를 듣고 따라 말하는 단계: 무슨 말이든 들렸으면 맞음. 다른 그림 이름만 말한 경우는 뺀다.
  function repeatedAfterClip(card, texts) {
    var first = wordsOf((texts || [])[0] || "");
    if (!first.length) return false;
    if (anyMatches(card, texts, 2)) return true;
    return !first.some(function (w) { return otherPicture(card, w); });
  }
  // 힌트: 첫 글자만 보이고 나머지는 빈칸. "c _ _"
  function hintText(word) {
    return word.split("").map(function (ch, i) { return i === 0 ? ch : "_"; }).join(" ");
  }

  /* ---------- 기록 ---------- */
  function emptyKid() { return { words: {}, recent: [], rounds: 0, stars: 0 }; }
  function loadStore(storage) {
    try {
      var s = JSON.parse((storage && storage.getItem(STORE_KEY)) || "{}");
      if (!s || typeof s !== "object" || !s.kids || typeof s.kids !== "object") return { kids: {} };
      return s;
    } catch (_) { return { kids: {} }; }
  }
  function saveStore(storage, store) { try { if (storage) storage.setItem(STORE_KEY, JSON.stringify(store)); } catch (_) {} }
  function kidRecord(store, kidId) {
    var k = store.kids[kidId];
    if (!k || typeof k !== "object") k = store.kids[kidId] = emptyKid();
    if (!k.words || typeof k.words !== "object") k.words = {};
    if (!Array.isArray(k.recent)) k.recent = [];
    return k;
  }
  // result: "first"(첫 번째에 맞힘) | "retry"(힌트 뒤 맞힘) | "pass"(다음 그림으로 넘어감)
  function recordResult(rec, word, result) {
    var w = rec.words[word] || (rec.words[word] = { seen: 0, first: 0, later: 0, pass: 0 });
    w.seen++;
    if (result === "first") w.first++; else if (result === "retry") w.later++; else w.pass++;
    rec.recent.push(result === "first" ? 1 : 0);
    if (rec.recent.length > RECENT) rec.recent.splice(0, rec.recent.length - RECENT);
    if (result !== "pass") rec.stars = (rec.stars || 0) + 1;
    return rec;
  }
  function firstRate(rec) {
    if (!rec.recent.length) return null;
    return rec.recent.reduce(function (a, b) { return a + b; }, 0) / rec.recent.length;
  }

  /* ---------- 한 판 고르기 ---------- */
  function kidById(id) { return W.kids.filter(function (k) { return k.id === id; })[0] || null; }
  // 자기 단계 + 도전(한 단계 위) + 복습(한 단계 아래). 첫 번째 정답률이 높으면 도전이 늘고, 낮으면 줄인다.
  function roundPlan(kid, rec) {
    var tier = kid.tier, rate = firstRate(rec), enough = rec.recent.length >= 6;
    var maxTier = 4, up = 0, down = 0;
    if (tier < maxTier) up = enough && rate >= 0.85 ? 3 : enough && rate >= 0.7 ? 2 : enough && rate < 0.45 ? 0 : 1;
    if (tier > 1) down = enough && rate < 0.45 ? 4 : 2;
    return { tier: tier, up: up, down: down, own: ROUND - up - down };
  }
  // 덜 본 단어·자주 넘긴 단어가 먼저 나온다. 두 번 연속 첫 번째에 맞힌 단어는 가끔만.
  function weight(rec, card) {
    var w = rec.words[card.word];
    if (!w) return 6;
    var solid = w.first >= 2 && w.pass === 0;
    return solid ? 1 : 3 + Math.min(3, w.pass + w.later);
  }
  function pickWeighted(list, n, rec, random, taken) {
    var pool = list.filter(function (c) { return !taken[c.word]; }), out = [];
    while (out.length < n && pool.length) {
      var total = pool.reduce(function (s, c) { return s + weight(rec, c); }, 0), r = random() * total, i = 0;
      for (; i < pool.length - 1; i++) { r -= weight(rec, pool[i]); if (r < 0) break; }
      var c = pool.splice(i, 1)[0]; taken[c.word] = true; out.push(c);
    }
    return out;
  }
  function shuffle(list, random) {
    for (var i = list.length - 1; i > 0; i--) { var j = Math.floor(random() * (i + 1)), t = list[i]; list[i] = list[j]; list[j] = t; }
    return list;
  }
  function pickRound(kidId, store, random) {
    random = random || Math.random;
    var kid = kidById(kidId) || W.kids[1];
    var rec = kidRecord(store, kid.id), plan = roundPlan(kid, rec), taken = {};
    var byTier = function (t) { return W.cards.filter(function (c) { return c.tier === t; }); };
    var picked = pickWeighted(byTier(plan.tier), plan.own, rec, random, taken)
      .concat(pickWeighted(byTier(plan.tier + 1), plan.up, rec, random, taken))
      .concat(pickWeighted(byTier(plan.tier - 1), plan.down, rec, random, taken));
    if (picked.length < ROUND) picked = picked.concat(pickWeighted(byTier(plan.tier), ROUND - picked.length, rec, random, taken));
    // 앞의 두 장은 자기 단계 이하에서: 첫 그림부터 막히지 않게
    shuffle(picked, random);
    picked.sort(function (a, b) { return (a.tier > plan.tier) - (b.tier > plan.tier); });
    var head = picked.filter(function (c) { return c.tier <= plan.tier; }).slice(0, 2);
    var rest = picked.filter(function (c) { return head.indexOf(c) < 0; });
    return { kid: kid, plan: plan, cards: head.concat(shuffle(rest, random)) };
  }
  // 마이크를 못 쓸 때: 글자 셋 중 고르기. 정답 + 같은 단계에서 첫 글자가 다른 두 개.
  function choicesFor(card, random) {
    random = random || Math.random;
    var others = shuffle(W.cards.filter(function (c) {
      // 이 그림이 같이 받아 주는 말(coat 그림의 jacket 등)은 틀린 보기로 내지 않는다.
      return c.tier === card.tier && c.word !== card.word && c.word[0] !== card.word[0] && (card.accept || []).indexOf(c.word) < 0;
    }).slice(), random).slice(0, 2).map(function (c) { return c.word; });
    return shuffle([card.word].concat(others), random);
  }

  var api = {
    ROUND: ROUND, STORE_KEY: STORE_KEY, KID_KEY: KID_KEY, EXTRA_ALIASES: EXTRA_ALIASES,
    textMatches: textMatches, anyMatches: anyMatches, repeatedAfterClip: repeatedAfterClip, looseToken: looseToken, hintText: hintText,
    loadStore: loadStore, saveStore: saveStore, kidRecord: kidRecord, recordResult: recordResult, firstRate: firstRate,
    roundPlan: roundPlan, pickRound: pickRound, choicesFor: choicesFor, kidById: kidById
  };
  if (isNode) { module.exports = api; return; }
  root.SayIt = api;

  /* ================= 화면 ================= */
  var doc = root.document, nav = root.navigator || {};
  var $ = function (id) { return doc.getElementById(id); };
  var storage = (function () { try { return root.localStorage; } catch (_) { return null; } })();
  var Recognition = root.SpeechRecognition || root.webkitSpeechRecognition;
  var AC = root.AudioContext || root.webkitAudioContext;
  var touchIOS = /iPad|iPhone|iPod/.test(nav.userAgent || "") || (nav.platform === "MacIntel" && nav.maxTouchPoints > 1);
  var samsung = /SamsungBrowser/i.test(nav.userAgent || "");
  var WORD_DIR = "../assets/study/words/";
  var ART_REV = 1;          // 사진을 다시 만들면 올린다(sw.js 캐시 목록의 ?v= 와 같이)
  var RETRY_PRAISE = ["great", "youdidit", "super"];   // 1.2초 안의 짧은 칭찬만(다음 그림을 오래 기다리지 않게)
  var FLY_MS = 550;         // 별이 사진에서 진행 점까지 날아가는 시간(style.css 의 starfly 와 같이)
  var SCALE = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3, 784, 880];   // 도레미솔라: 연속으로 맞힐수록 한 음씩 높게
  var bgm = root.HubBgm ? root.HubBgm.create({ basePath: "../assets/bgm/", storageKey: "hub_bgm_muted", volume: 0.5 }) : null;
  if (bgm) bgm.setTrack("story");

  var state = { kid: null, round: null, index: 0, misses: 0, heardAny: false, clipHeard: false, results: [], busy: false, done: false, typing: false, streak: 0, party: false };
  // 연출 번호표: 다음 그림·다른 사람·앱 전환 때 올라가고, 옛 번호로 예약된 일은 아무것도 하지 않는다
  var turn = 0;
  function later(fn, ms) { var my = turn; root.setTimeout(function () { if (my === turn) fn(); }, ms); }
  var calm = root.matchMedia ? root.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  var store = loadStore(storage);

  /* ----- 소리: 녹음 파일만, 마이크와 겹치지 않게 ----- */
  var bytes = {}, primed = null, live = null, liveSource = null, soundSerial = 0, guard = null;
  function fetchClip(url) {
    if (!bytes[url]) bytes[url] = root.fetch(url).then(function (r) { if (!r.ok) throw new Error("clip " + r.status); return r.arrayBuffer(); })
      .catch(function (e) { delete bytes[url]; throw e; });
    return bytes[url];
  }
  function preload(urls) { if (root.fetch) urls.forEach(function (u) { fetchClip(u).catch(function () {}); }); }
  // 터치 안에서 부른다: iPad 는 사용자 동작 안에서 resume 한 AudioContext 로만 소리를 확실히 낸다.
  function prime() {
    if (primed || !AC) return;
    try { primed = new AC(); if (primed.state === "suspended" && primed.resume) primed.resume().catch(function () {}); } catch (_) { primed = null; }
  }
  function stopSound() {
    soundSerial++; root.clearTimeout(guard);
    if (liveSource) { try { liveSource.onended = null; liveSource.stop(0); } catch (_) {} liveSource = null; }
    var ctx = live; live = null;
    if (ctx && ctx.close) { try { return ctx.close(); } catch (_) {} }
    return null;
  }
  // 효과음(녹음 파일). 지금 차례의 AudioContext 로만 낸다 → 마이크를 켜기 전 stopSound 가 닫으면 잔향까지 끊긴다.
  // 컨텍스트가 닫히면 onended 가 안 와서 kit 의 동시 소리 수가 안 줄기 때문에 상한(max)은 쓰지 않는다.
  var chimeCtx = null, chimeKit = root.GameSfx ? root.GameSfx.create({ ctx: function () { return chimeCtx; }, out: function () { return chimeCtx.destination; }, max: 1e6, names: ["correct", "golden", "star", "combo", "note_marimba", "whoosh", "fanfare", "cheer", "medal"] }) : null;
  function sfx(name, vol, at) { if (chimeKit && live && live.createGain) { chimeCtx = live; chimeKit.play(name, { vol: vol, at: at || 0 }); } }
  function note(step, vol, at) { if (chimeKit && live && live.createGain) { chimeCtx = live; chimeKit.note(SCALE[Math.min(step, SCALE.length - 1)], { kind: "marimba", vol: vol, at: at || 0 }); } }
  // 차례대로 튼다. 하나가 막혀도(파일 없음·재생 막힘) 다음 걸음은 반드시 간다. 중간에 stopSound 로 끊기면 done 은 부르지 않는다.
  // item: { url } 녹음 하나 / { cue: 함수 } 효과음·연출(다음까지 기다릴 ms 를 돌려준다). keep: 끝나도 닫지 않고 다음 playSeq 에 물려준다.
  function playSeq(items, done, keep) {
    stopSound();
    var id = soundSerial, finished = false;
    var finish = function () {
      if (finished || id !== soundSerial) return;
      finished = true;
      if (keep && live) { primed = live; live = null; }
      stopSound(); if (done) done();
    };
    if (!AC || !root.fetch) { root.setTimeout(finish, 600); return; }
    var ctx = primed || (function () { try { return new AC(); } catch (_) { return null; } })();
    primed = null;
    if (!ctx) { root.setTimeout(finish, 600); return; }
    live = ctx;
    guard = root.setTimeout(finish, 9000);
    var i = 0;
    (function next() {
      if (id !== soundSerial) return;
      if (i >= items.length) { finish(); return; }
      var item = items[i++];
      if (item.cue) { root.setTimeout(next, item.cue()); return; }
      fetchClip(item.url).then(function (buf) { return ctx.decodeAudioData(buf.slice(0)); }).then(function (sound) {
        if (id !== soundSerial) return;
        var src = ctx.createBufferSource(); src.buffer = sound;
        var g = ctx.createGain ? ctx.createGain() : null;
        if (g) { g.gain.value = item.gain || 1; src.connect(g); g.connect(ctx.destination); } else src.connect(ctx.destination);
        liveSource = src;
        var stall = root.setTimeout(function () { src.onended = null; next(); }, Math.ceil(sound.duration * 1000) + 1500);
        src.onended = function () { root.clearTimeout(stall); liveSource = null; root.setTimeout(next, item.gap || 120); };
        // 단어를 두 번 읽어 둔 긴 녹음(circle·swing)은 보상 때 한 번만 들려준다
        if (item.once && sound.duration > 2.5) src.start(0, 0, sound.duration * 0.4); else src.start(0);
      }).catch(function () { if (id === soundSerial) next(); });
    })();
  }
  function wordUrl(card) { return WORD_DIR + (card.clip || card.word) + ".mp3"; }
  function praiseUrl(name) { return ER.praiseFile(name); }

  /* ----- 화면 바꾸기 ----- */
  function show(screen) {
    ["pick", "play", "end"].forEach(function (s) { $(s).hidden = s !== screen; });
    if (bgm) bgm.setHeld(screen === "play");     // 그림 맞히기 중엔 음악이 마이크에 섞이지 않게
    doc.body.dataset.screen = screen;
  }
  function setStatus(text, tone) {
    var s = $("status"); s.textContent = text || ""; s.dataset.tone = tone || "";
  }

  /* ----- 아이 고르기 ----- */
  var TIER_NAME = { 1: "그림 단어", 2: "동물·간식", 3: "학교·모양", 4: "행동·기분·날씨" };
  function renderPick() {
    var last = null; try { last = storage && storage.getItem(KID_KEY); } catch (_) {}
    var box = $("kids"); box.textContent = "";
    W.kids.forEach(function (kid) {
      var rec = kidRecord(store, kid.id), plan = roundPlan(kid, rec);
      var b = doc.createElement("button"); b.type = "button"; b.className = "kid" + (kid.id === last ? " last" : ""); b.dataset.kid = kid.id;
      var img = doc.createElement("img"); img.src = "../multiverse/art/" + kid.id + "-idle.webp"; img.alt = ""; img.width = 120; img.height = 220; img.decoding = "async";
      var name = doc.createElement("strong"); name.textContent = kid.name;
      var lv = doc.createElement("small"); lv.textContent = kid.tier + "단계 · " + TIER_NAME[kid.tier] + (plan.up >= 2 ? " ⬆ 도전" : "");
      var st = doc.createElement("span"); st.className = "kid-stars"; st.textContent = (rec.stars || 0) ? "⭐ " + rec.stars : "처음!";
      b.appendChild(img); b.appendChild(name); b.appendChild(lv); b.appendChild(st);
      b.addEventListener("click", function () { prime(); startRound(kid.id); });
      box.appendChild(b);
    });
    clearFx(); stopSound(); setHeat(0);
    show("pick");
  }

  /* ----- 한 판 ----- */
  function startRound(kidId) {
    try { if (storage) storage.setItem(KID_KEY, kidId); } catch (_) {}
    state.round = pickRound(kidId, store);
    // 점검용: ?deck=cat,dog 로 그림 순서를 정한다(기기 시험·자동 시험). 없는 단어는 무시하고 나머지는 원래 고른 것.
    var forced = /(?:\?|&)deck=([a-z,]+)/.exec(root.location.search || "");
    if (forced) {
      var want = forced[1].split(",").map(function (w) { return W.cards.filter(function (c) { return c.word === w; })[0]; }).filter(Boolean);
      state.round.cards = want.concat(state.round.cards.filter(function (c) { return want.indexOf(c) < 0; })).slice(0, ROUND);
    }
    state.kid = state.round.kid; state.index = 0; state.results = []; state.done = false; state.streak = 0; state.party = false; setHeat(0);
    $("who").textContent = state.kid.name;
    preload(state.round.cards.slice(0, 3).map(wordUrl).concat(["awesome"].concat(RETRY_PRAISE).map(praiseUrl)));
    show("play");
    // 아이 단추를 두 번 누르면 두 번째가 그 자리의 마이크에 맞는다 → 처음 들어올 때만 0.3초 눌림을 받지 않는다
    var play = $("play"); play.classList.add("entering"); root.setTimeout(function () { play.classList.remove("entering"); }, 300);
    nextCard();
  }
  function card() { return state.round.cards[state.index]; }
  // 사진 그림이 있으면 사진, 없으면 이모지. 사진을 못 불러오면(오프라인 첫 방문 등) 이모지로 바꾼다.
  function artUrl(c) { return "art/" + c.word + ".webp?v=" + (c.rev || ART_REV); }
  function paintPicture(node, c) {
    node.textContent = ""; node.dataset.word = c.word;
    if (!c.img) { node.textContent = c.pic; node.classList.remove("photo"); return; }
    var img = doc.createElement("img"); img.alt = ""; img.decoding = "async"; img.src = artUrl(c); img.draggable = false;
    img.onerror = function () { if (node.dataset.word === c.word) { node.textContent = c.pic; node.classList.remove("photo"); } };
    node.classList.add("photo"); node.appendChild(img);
  }
  // flying: 별이 날아가는 중인 칸(도착할 때까지 비워 둔다)
  function renderDots(flying) {
    var d = $("dots"), hotFrom = state.streak >= 3 ? state.results.length - state.streak : ROUND; d.textContent = "";
    for (var i = 0; i < ROUND; i++) {
      var r = i === flying ? null : state.results[i], dot = doc.createElement("i");
      dot.className = r ? (r === "pass" ? "pass" : "got") : (i === state.index ? "now" : "");
      dot.textContent = r && r !== "pass" ? "⭐" : "";
      if (r && i >= hotFrom) dot.dataset.hot = i > hotFrom ? "link" : "first";
      if (!r && i === ROUND - 1 && i === state.index) dot.dataset.last = "1";
      d.appendChild(dot);
    }
  }
  function nextCard() {
    stopListening(); stopSound(); clearFx();
    if (state.index >= ROUND) return finishRound();
    var c = card();
    state.misses = 0; state.nearUsed = false; state.revealed = false; state.silent = 0; state.netRetried = false; state.heardAny = false; state.clipHeard = false; state.busy = false;
    var pic = $("pic"); paintPicture(pic, c); pic.classList.remove("win", "pop", "out", "in"); void pic.offsetWidth; pic.classList.add(state.index ? "in" : "pop");
    $("lastTag").hidden = state.index !== ROUND - 1;
    pic.setAttribute("aria-label", "그림 " + (state.index + 1) + "번");
    $("ask").textContent = W.ask[c.ask] || W.ask.thing;
    $("answer").textContent = ""; $("answer").hidden = true; $("meaning").textContent = "";
    $("hint").textContent = ""; $("hint").hidden = true;
    $("skip").hidden = true; $("choices").hidden = true; $("choices").textContent = "";
    setStatus(Recognition ? "🎤 를 누르고 영어로 말해요" : "", "");
    renderDots(); controls();
    var after = state.round.cards[state.index + 1];
    if (after) { preload([wordUrl(after)]); if (after.img) { var im = new Image(); im.src = artUrl(after); } }
    if (!Recognition) offerChoices();
  }
  function controls() {
    var mic = $("mic"), listening = !!rec;
    mic.disabled = !Recognition || state.busy || state.done || nav.onLine === false;
    mic.classList.toggle("listening", listening);
    $("micLabel").textContent = listening ? "듣고 있어요…" : state.misses ? "한 번 더 말하기" : "말하기";
    $("listen").disabled = listening || state.busy;
  }

  /* ----- 마이크 ----- */
  var rec = null, recSerial = 0, recTimer = null, matched = false;
  function startListening() {
    if (rec || state.busy || !Recognition) return;
    var closing = stopSound();             // 소리를 다 끊고 장치를 돌려준 뒤에 마이크를 켠다
    var go = function () { if (!state.busy && !rec) openMic(); };
    if (closing && closing.then) { var once = false, fire = function () { if (!once) { once = true; go(); } }; closing.then(fire, fire); root.setTimeout(fire, 400); }
    else go();
  }
  function openMic() {
    var id = ++recSerial, r;
    try { r = new Recognition(); } catch (_) { setStatus("마이크를 열 수 없어요. 아래 글자 고르기로 해 봐요.", "soft"); offerChoices(); return; }
    rec = r; matched = false;
    r.lang = "en-US"; r.continuous = false; r.interimResults = true; r.maxAlternatives = 5;
    var heard = [], netErr = false;
    r.onresult = function (ev) {
      if (id !== recSerial) return;
      for (var i = ev.resultIndex || 0; i < ev.results.length; i++) {
        var res = ev.results[i];
        for (var j = 0; j < res.length; j++) if (res[j] && res[j].transcript) heard.push(res[j].transcript);
      }
      if (heard.length) state.heardAny = true;
      if (!matched && anyMatches(card(), heard, state.misses ? 2 : 1)) { matched = true; win(); try { r.abort(); } catch (_) {} }
    };
    r.onerror = function (ev) {
      if (id !== recSerial) return;
      var code = ev && ev.error;
      if (code === "not-allowed" || code === "service-not-allowed") { setStatus("마이크를 허락해 주세요. 주소창 옆 🔒 → 마이크 허용. 안 되면 아래 글자 고르기!", "soft"); offerChoices(); }
      else if (code === "network") { if (!state.netRetried) netErr = true; else setStatus("인터넷이 약해서 못 들었어요. 다시 눌러 볼까요?", "soft"); }
      else if (code === "audio-capture") { setStatus("마이크를 찾지 못했어요. 아래 글자 고르기로 해 봐요.", "soft"); offerChoices(); }
    };
    r.onend = function () {
      if (id !== recSerial) return;
      root.clearTimeout(recTimer); rec = null;
      if (matched) { controls(); return; }
      if (netErr && !heard.length) { state.netRetried = true; setStatus("한 번 더 듣고 있어요…", "listen"); root.setTimeout(startListening, 350); return; }
      if (!heard.length) {
        state.silent++;
        if (state.silent >= 2) { setStatus("작게 들렸어요. 🎤 다시 말하거나 아래 글자를 골라도 돼요!", "soft"); offerChoices(); }
        else setStatus("잘 안 들렸어요. 🎤 누르고 또박또박 말해 줘요", "soft");
        controls(); return;
      }
      if (state.revealed && repeatedAfterClip(card(), heard)) { matched = true; win(); return; }
      if (nearMiss(heard)) return;
      miss();
    };
    try { r.start(); } catch (_) { rec = null; setStatus("마이크를 준비하고 있어요. 한 번 더 눌러 주세요.", "soft"); controls(); return; }
    setStatus("듣고 있어요… 그림 이름을 영어로!", "listen");
    recTimer = root.setTimeout(function () { if (id === recSerial && rec) { try { rec.stop(); } catch (_) {} } }, 6500);
    controls();
  }
  function stopListening() {
    recSerial++; root.clearTimeout(recTimer);
    if (rec) { var r = rec; rec = null; r.onresult = r.onerror = r.onend = null; try { r.abort(); } catch (_) {} }
  }

  /* ----- 못 알아들었을 때: 힌트가 한 칸씩 ----- */
  var MISS_LINES = ["거의 다 왔어요! 한 번 더 말해 볼까요?", "좋아요, 이번엔 첫 글자를 보여 줄게요!", "들어 보고 똑같이 따라 말해요 👂"];
  // 그림 속 사물 이름을 말했을 때(새 그림에 "bird"): 틀린 게 아니라 본 걸 말한 것. 한 번은 기회를 쓰지 않고 첫 글자로 이끈다.
  function nearMiss(heard) {
    var c = card();
    if (state.nearUsed || !c.near || !c.near.length) return false;
    var said = null;
    heard.some(function (t) { return wordsOf(t).some(function (w) { return c.near.some(function (n) { if (n === w || ER.sameWord(n, w)) { said = n; return true; } return false; }); }); });
    if (!said) return false;
    state.nearUsed = true;
    $("hint").textContent = hintText(c.word); $("hint").hidden = false;
    setStatus("맞아요, " + said + "! 그런데 " + (c.ask === "action" ? "뭐 하고 있어요?" : "이건 뭐라고 할까요?") + " 첫 글자를 보여 줄게요", "soft");
    controls();
    return true;
  }
  function miss() {
    var c = card();
    state.misses++;
    var young = state.kid.tier === 1, hintWasShown = !$("hint").hidden;
    var reveal = state.misses >= (young ? 2 : 3);       // 원어민 소리 + 글자 전부(태오는 두 번째부터)
    if (state.misses >= 2 || young) { $("hint").textContent = hintText(c.word); $("hint").hidden = false; }
    if (state.misses >= 2) $("skip").hidden = false;
    setStatus(reveal ? MISS_LINES[2] : !hintWasShown && !$("hint").hidden ? MISS_LINES[1] : MISS_LINES[0], "soft");
    if (reveal) { state.revealed = true; $("hint").hidden = true; revealWord(false); listenClip(); }
    if (state.misses >= 3) offerChoices();
    controls();
  }
  function revealWord(withMeaning) {
    var c = card();
    $("answer").textContent = c.word; $("answer").hidden = false;
    if (withMeaning) $("meaning").textContent = c.ko;
  }
  function listenClip() {
    if (rec) return;
    state.clipHeard = true;
    state.busy = true; controls();
    playSeq([{ url: wordUrl(card()) }], function () { state.busy = false; controls(); });
  }
  // 글자 셋 중 고르기(마이크를 못 쓸 때·세 번 못 알아들었을 때). 다른 글자를 눌러도 그 버튼만 흐려진다.
  function offerChoices() {
    var box = $("choices"); if (!box.hidden && box.children.length) return;
    box.textContent = ""; box.hidden = false;
    choicesFor(card()).forEach(function (word) {
      var b = doc.createElement("button"); b.type = "button"; b.textContent = word; b.lang = "en";
      b.addEventListener("click", function () {
        if (state.busy || state.done) return;
        prime();
        if (word === card().word) { state.typing = true; win(); }
        else { b.disabled = true; b.classList.add("dim"); }
      });
      box.appendChild(b);
    });
    if (!Recognition) setStatus(samsung ? "삼성 인터넷은 마이크 말하기가 안 돼요. Chrome으로 열면 말하기도 돼요! 지금은 글자를 골라요." : "이 기기는 말하기를 못 알아들어요. 글자를 골라요!", "soft");
  }

  /* ----- 맞혔다! 바로 보상 ----- */
  function win() {
    if (state.busy && !state.typing) return;
    var c = card(), first = state.misses === 0 && !state.clipHeard && !state.typing;
    state.typing = false;
    state.busy = true; controls();
    var result = first ? "first" : "retry";
    state.results[state.index] = result;
    state.streak = first ? state.streak + 1 : 0;
    recordResult(kidRecord(store, state.kid.id), c.word, result); saveStore(storage, store);
    // 눈으로 보는 보상은 그 자리에서 즉시. 글자 고르기·다음 그림 단추는 자리를 지킨 채 .won 이 안 보이게만 한다(화면이 밀리지 않게)
    var t0 = Date.now(), my = turn, streak = state.streak, combo = first && streak > 0 && streak % 3 === 0;
    var pic = $("pic"); pic.classList.remove("pop", "in"); void pic.offsetWidth; pic.classList.add("win");
    $("play").classList.add("won"); setHeat(streak);
    revealWord(true); $("hint").hidden = true;
    setStatus(first ? (streak >= 3 ? "🔥 " + streak + "연속! 대단해요!" : "딩동댕! 정확해요!") : "맞았어요! 잘했어요!", "win");
    burst(first ? (streak >= 5 ? 28 : streak >= 3 ? 26 : 18) : 10, first);
    if (calm.matches) landStar(combo);
    else { renderDots(state.index); flyStar(); later(function () { landStar(combo); }, FLY_MS); }
    // 소리는 마이크가 완전히 닫힌 다음에: 딩동댕 → 별이 꽂히는 소리 → (3·6·9연속과 다시 해서 맞혔을 때만 칭찬) → 원어민 단어 → 다음 사진
    var chimes = function () {
      var land = Math.max(0, FLY_MS - (Date.now() - t0)) / 1000;
      sfx(first ? "golden" : "correct", 0.55);
      sfx(combo ? "combo" : "star", combo ? 0.5 : 0.35, land);
      note(streak ? streak - 1 : 0, 0.4, land);
      return Math.max(land * 1000 + (combo ? 180 : 330), 520);
    };
    var items = [{ cue: chimes }];
    if (combo) items.push({ url: praiseUrl("awesome"), gain: 0.9, gap: 40 });
    else if (!first) items.push({ url: praiseUrl(RETRY_PRAISE[Math.floor(Math.random() * RETRY_PRAISE.length)]), gain: 0.9, gap: 40 });
    items.push({ url: wordUrl(c), once: true, gap: 60 }, { cue: leaveCard });
    var go = function () { playSeq(items, function () { state.index++; nextCard(); }, state.index === ROUND - 1); };
    // 인식기가 끝나기를 잠깐 기다린다(iPad: 마이크와 스피커가 겹치면 소리가 안 나거나 인식이 죽는다)
    var waitEnd = 0, t = root.setInterval(function () {
      if (my !== turn) { root.clearInterval(t); return; }      // 그사이 나갔거나 다른 판이다
      waitEnd += 50;
      if (!rec || waitEnd >= 700) { root.clearInterval(t); stopListening(); go(); }
    }, 50);
  }
  function skip() {
    if (state.busy) return;
    stopListening();
    var c = card();
    state.results[state.index] = "pass";
    state.streak = 0; setHeat(0);
    recordResult(kidRecord(store, state.kid.id), c.word, "pass"); saveStore(storage, store);
    revealWord(true); setStatus("이건 " + c.word + "! 다음에 또 만나요 👋", "soft");
    state.busy = true; controls(); renderDots();
    playSeq([{ url: wordUrl(c), once: true, gap: 300 }, { cue: leaveCard }], function () { state.index++; nextCard(); }, state.index === ROUND - 1);
  }
  // 옛 사진이 왼쪽으로 빠진다. 휙 소리(0.19초)는 새 사진이 들어오기 전에 끝난다(새 사진부터는 바로 마이크를 쓸 수 있게)
  function leaveCard() {
    sfx("whoosh", 0.3);
    $("pic").classList.add("out"); $("play").classList.add("leaving");
    return 250;
  }
  // 별 하나가 사진 가운데서 진행 점의 자기 칸으로 날아간다
  function flyStar() {
    var star = $("flyStar"), a = $("burst").getBoundingClientRect(), b = $("dots").children[state.index].getBoundingClientRect();
    star.style.setProperty("--dx", Math.round(b.left + b.width / 2 - a.left) + "px");
    star.style.setProperty("--dy", Math.round(b.top + b.height / 2 - a.top) + "px");
    star.classList.add("go");
  }
  function landStar(combo) {
    $("flyStar").classList.remove("go");
    renderDots(); $("dots").children[state.index].dataset.land = "1";
    if (!combo) return;
    var badge = $("combo"); badge.textContent = "🔥 " + state.streak + "연속!"; badge.hidden = false;
    later(function () { badge.hidden = true; }, 900);
  }
  function setHeat(streak) { doc.body.dataset.heat = streak >= 5 ? "5" : streak >= 3 ? "3" : "0"; }
  function clearFx() {
    turn++;
    $("play").classList.remove("won", "leaving"); $("flyStar").classList.remove("go");
    $("combo").hidden = true; $("burst").textContent = ""; $("confetti").textContent = "";
  }
  // 별은 사진 안쪽 가장자리에서 태어나 테두리 밖으로 퍼진다
  function burst(n, big) {
    var layer = $("burst"), marks = big ? ["⭐", "✨", "🌟", "🎉"] : ["⭐", "✨"], half = $("pic").offsetWidth / 2;
    layer.textContent = "";
    for (var i = 0; i < n; i++) {
      var s = doc.createElement("span"); s.textContent = marks[i % marks.length];
      var a = (Math.PI * 2 * i) / n, d = half * (1.3 + Math.random() * 0.4);
      s.style.setProperty("--dx", Math.round(Math.cos(a) * d) + "px");
      s.style.setProperty("--dy", Math.round(Math.sin(a) * d) + "px");
      s.style.animationDelay = Math.round(Math.random() * 80) + "ms";
      layer.appendChild(s);
    }
  }

  /* ----- 끝 ----- */
  function finishRound() {
    state.done = true; stopListening(); setHeat(0);
    var got = state.results.filter(function (r) { return r !== "pass"; }).length;
    var firsts = state.results.filter(function (r) { return r === "first"; }).length;
    var rec0 = kidRecord(store, state.kid.id); rec0.rounds = (rec0.rounds || 0) + 1; saveStore(storage, store);
    state.got = got; state.firsts = firsts;
    $("endTitle").textContent = got >= 8 ? "🏆 " + state.kid.name + " 최고예요!" : got >= 5 ? "🌟 " + state.kid.name + " 잘했어요!" : "👏 " + state.kid.name + " 끝까지 했어요!";
    $("endKid").src = "../multiverse/art/" + state.kid.id + "-special.webp";
    endScore(got, firsts);
    var row = $("endCards"); row.textContent = "";
    state.round.cards.forEach(function (c, i) {
      var r = state.results[i], f = doc.createElement("figure"); f.className = r === "pass" ? "pass" : r === "first" ? "first" : "got";
      f.style.setProperty("--i", i);
      var p = doc.createElement("span"); paintPicture(p, c);
      var w = doc.createElement("figcaption"); w.textContent = c.word; w.lang = "en";
      f.appendChild(p); f.appendChild(w);
      f.addEventListener("click", function () { settleEnd(); prime(); playSeq([{ url: wordUrl(c) }]); });
      row.appendChild(f);
    });
    var plan = roundPlan(state.kid, rec0);
    $("endNext").textContent = plan.up >= 2 ? "다음 판에는 ⬆ 도전 그림이 더 나와요!" : "그림을 눌러 소리를 다시 들어 봐요.";
    $("end").classList.remove("intro");
    show("end");
    state.party = doc.hidden;                      // 앱을 내려 둔 사이에 끝났으면 돌아왔을 때 축하한다
    if (!doc.hidden) celebrate();
  }
  function endScore(n, firsts) { $("endScore").textContent = "별 " + n + "개 · 한 번에 맞힌 그림 " + firsts + "개"; }
  // 사진이 하나씩 나타나며 별·숫자·음이 올라간다 → 1.1초에 아이가 뛰어오르고 색종이와 팡파르
  function celebrate() {
    var got = state.got, starred = [], cheerName = praiseUrl(got >= 8 ? "perfect" : "great");
    state.results.forEach(function (r, i) { if (r !== "pass") starred.push(i); });
    preload([cheerName]);
    if (!calm.matches) {
      $("end").classList.add("intro");
      endScore(0, 0);
      starred.forEach(function (i, k) {
        var firsts = state.results.slice(0, i + 1).filter(function (r) { return r === "first"; }).length;
        later(function () { endScore(k + 1, firsts); }, 250 + i * 100);
      });
      later(function () { confetti(got >= 5 ? 36 : 14); }, 1100);
      later(function () { $("confetti").textContent = ""; }, 3700);
    }
    playSeq([
      { cue: function () { starred.forEach(function (i, k) { note(k, 0.35, 0.25 + i * 0.1); }); return 1100; } },
      { cue: function () { sfx(got >= 5 ? "fanfare" : "medal", 0.55); if (got >= 8) sfx("cheer", 0.3, 0.35); return got >= 5 ? 1250 : 800; } },
      { url: cheerName, gap: got >= 8 ? 700 : 120 }
    ]);
  }
  function confetti(n) {
    var layer = $("confetti"), colors = ["#ff8a65", "#ffc93c", "#3dbb7e", "#5fc8ff", "#c58bff"];
    for (var i = 0; i < n; i++) {
      var p = doc.createElement("i"); p.style.left = Math.round((i + Math.random()) * 100 / n) + "%"; p.style.background = colors[i % colors.length];
      p.style.animationDelay = Math.round(Math.random() * 500) + "ms"; p.style.setProperty("--spin", Math.round(Math.random() * 900 - 450) + "deg");
      layer.appendChild(p);
    }
  }
  // 축하를 멈추고 다 나온 모습으로 둔다(사진 누르기·앱 전환)
  function settleEnd() { clearFx(); stopSound(); state.party = false; $("end").classList.remove("intro"); endScore(state.got, state.firsts); }

  /* ----- 연결 ----- */
  function wire() {
    $("mic").addEventListener("click", function () { prime(); if (rec) { try { rec.stop(); } catch (_) {} return; } startListening(); });
    $("listen").addEventListener("click", function () { prime(); listenClip(); });
    $("skip").addEventListener("click", function () { prime(); skip(); });
    $("again").addEventListener("click", function () { prime(); startRound(state.kid.id); });
    $("change").addEventListener("click", renderPick);
    $("home").addEventListener("click", function () { stopListening(); stopSound(); renderPick(); });
    root.addEventListener("online", controls); root.addEventListener("offline", function () { setStatus("인터넷이 끊겼어요. 말하기는 인터넷이 있어야 해요.", "soft"); controls(); });
    var leave = function () {
      stopListening(); stopSound();
      if (doc.body.dataset.screen === "pick") return;
      if (state.done) settleEnd();
      else if (state.results[state.index]) { state.index++; nextCard(); }     // 이미 맞힌(넘긴) 그림이면 돌아왔을 때 다음 그림부터
      else { state.busy = false; controls(); }
    };
    root.addEventListener("pagehide", leave);
    doc.addEventListener("visibilitychange", function () { if (doc.hidden) leave(); else if (state.party) { state.party = false; celebrate(); } });
    if ("serviceWorker" in nav && root.location.protocol === "https:") {
      var scope = new URL("../", root.location.href).href;
      nav.serviceWorker.getRegistration(scope).then(function (r) { return r || nav.serviceWorker.register(new URL("../sw.js", root.location.href), { scope: scope }); }).catch(function () {});
    }
    if (!Recognition) $("micNote").textContent = samsung ? "갤럭시 탭은 Chrome에서 말하기가 돼요" : "이 기기에선 글자 고르기로 해요";
    else if (touchIOS) $("micNote").textContent = "처음 한 번은 마이크 허용을 눌러 주세요";
  }
  wire();
  renderPick();
})(typeof window !== "undefined" ? window : globalThis);
