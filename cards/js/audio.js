(function () {
  "use strict";

  // 카드 게임 소리. 전부 assets/sfx 녹음 파일(kit.js)이고 코드로 파형을 만들지 않는다.
  // 배경음악은 공용 재생기(CardBgm)가 맡고, 여기서는 켜고 끈 설정만 기억한다.
  let context = null;
  let master = null;
  let sfxBus = null;
  let lastSelectAt = -Infinity;
  let muted = false;
  let musicMuted = false;
  let pageHidden = typeof document !== "undefined" && document.hidden;
  let needsAudioRecovery = false;
  let resumePending = false;
  let resumeWatchdog = 0;
  let resumeGeneration = 0;
  const techniquePlanCache = new WeakMap();
  const lastTechniqueVariation = Object.create(null);
  const activeOneShots = [];
  const MAX_ACTIVE_ONE_SHOTS = 24;

  try {
    muted = localStorage.getItem("cards_muted") === "1";
  } catch (error) {
    muted = false;
  }
  try {
    musicMuted = localStorage.getItem("cards_bgm_muted") === "1";
  } catch (error) {
    musicMuted = false;
  }

  // 재질마다 부딪히는 소리: file 녹음 이름, vol 크기, tail 울림 길이(초)
  const MATERIAL_PROFILES = Object.freeze({
    stone: { file: "rock", vol: 0.6, tail: 0.27 },
    metal: { file: "m_metal", vol: 0.55, tail: 0.39 },
    wood: { file: "m_wood", vol: 0.6, tail: 0.2 },
    glass: { file: "m_glass", vol: 0.5, tail: 0.44 },
    body: { file: "hit", vol: 0.6, tail: 0.17 },
    paper: { file: "m_paper", vol: 0.6, tail: 0.16 },
    crystal: { file: "gem", vol: 0.5, tail: 0.47 },
    air: { file: "whoosh", vol: 0.55, tail: 0.2 },
    fire: { file: "fire", vol: 0.6, tail: 0.24 },
    earth: { file: "m_earth", vol: 0.65, tail: 0.25 },
    hollow: { file: "m_hollow", vol: 0.6, tail: 0.28 },
    gas: { file: "m_gas", vol: 0.6, tail: 0.34 },
    belch: { file: "m_belch", vol: 0.6, tail: 0.26 },
    flick: { file: "cardflick", vol: 0.6, tail: 0.15 },
    stink: { file: "m_stink", vol: 0.55, tail: 0.46 }
  });
  const NAMES = Object.keys(MATERIAL_PROFILES).map(function (key) { return MATERIAL_PROFILES[key].file; }).concat([
    "throwit", "cast", "whiff", "whooshbig", "sparkle", "magnet", "hitbig", "thud", "zap", "thunder", "clang", "freeze", "ice",
    "combo", "heal", "revive", "shield", "block", "correct", "no", "unlock", "golden", "tap", "page", "star", "coinspin", "coin",
    "winbig", "lose", "charge", "boombig", "firework", "cheer", "bossin"
  ]);
  const kit = window.GameSfx ? window.GameSfx.create({
    ctx: function () { return context; },
    out: function () { return sfxBus; },
    names: NAMES,
    max: MAX_ACTIVE_ONE_SHOTS
  }) : null;

  function setupGraph(audio) {
    const compressor = audio.createDynamicsCompressor();
    master = audio.createGain();
    sfxBus = audio.createGain();
    master.gain.value = 0.54;
    sfxBus.gain.value = muted ? 0.0001 : 1.3;
    compressor.threshold.value = -8;
    compressor.knee.value = 4;
    compressor.ratio.value = 12;
    compressor.attack.value = 0.002;
    compressor.release.value = 0.11;
    sfxBus.connect(master);
    master.connect(compressor);
    compressor.connect(audio.destination);
    if (kit) kit.load();
  }

  function stopActiveOneShots() {
    activeOneShots.splice(0).forEach(function (voice) { voice.stop(0.01); });
  }

  function releaseAudioGraph(force) {
    if (!context || (!force && context.state !== "closed")) return false;
    const staleContext = context;
    stopActiveOneShots();
    clearTimeout(resumeWatchdog);
    resumeWatchdog = 0;
    resumePending = false;
    resumeGeneration += 1;
    lastSelectAt = -Infinity;
    context = null;
    master = null;
    sfxBus = null;
    if (
      force &&
      staleContext.state !== "closed" &&
      typeof staleContext.close === "function"
    ) {
      try {
        const closing = staleContext.close();
        if (closing && typeof closing.catch === "function") {
          closing.catch(function () {});
        }
      } catch (error) {}
    }
    return true;
  }

  function requestAudioRecovery() {
    needsAudioRecovery = true;
    if (context) stopActiveOneShots();
  }

  function attemptContextResume(audio) {
    if (
      !audio ||
      audio.state === "running" ||
      audio.state === "closed" ||
      resumePending ||
      typeof audio.resume !== "function"
    ) return;
    const generation = ++resumeGeneration;
    resumePending = true;
    clearTimeout(resumeWatchdog);
    resumeWatchdog = setTimeout(function () {
      if (context !== audio || generation !== resumeGeneration) return;
      resumePending = false;
      needsAudioRecovery = true;
    }, 480);
    try {
      const resumed = audio.resume();
      if (resumed && typeof resumed.then === "function") {
        resumed.then(function () {
          if (context !== audio || generation !== resumeGeneration) return;
          clearTimeout(resumeWatchdog);
          resumeWatchdog = 0;
          resumePending = false;
          if (audio.state !== "running") needsAudioRecovery = true;
        }).catch(function () {
          if (context !== audio || generation !== resumeGeneration) return;
          clearTimeout(resumeWatchdog);
          resumeWatchdog = 0;
          resumePending = false;
          needsAudioRecovery = true;
        });
      } else {
        clearTimeout(resumeWatchdog);
        resumeWatchdog = 0;
        resumePending = false;
        if (audio.state !== "running") needsAudioRecovery = true;
      }
    } catch (error) {
      clearTimeout(resumeWatchdog);
      resumeWatchdog = 0;
      resumePending = false;
      needsAudioRecovery = true;
    }
  }

  function ctx(allowRecovery) {
    if (pageHidden) return null;
    if (needsAudioRecovery) {
      if (!allowRecovery) return null;
      releaseAudioGraph(true);
      needsAudioRecovery = false;
    } else {
      releaseAudioGraph(false);
    }
    if (!context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        try {
          context = new AudioContext({ latencyHint: "interactive" });
        } catch (error) {
          context = new AudioContext();
        }
        setupGraph(context);
      }
    }
    attemptContextResume(context);
    return context;
  }

  // 녹음 하나를 튼다. options: rate 빠르기, at 몇 초 뒤, dur 길이, pan 좌우
  function sound(name, volume, options) {
    if (muted || !kit || !ctx()) return null;
    const voice = kit.play(name, Object.assign({ vol: volume }, options));
    if (voice) {
      activeOneShots.push(voice);
      if (activeOneShots.length > MAX_ACTIVE_ONE_SHOTS) activeOneShots.shift();
    }
    return true;
  }

  const MATERIAL_BY_EMOJI = Object.freeze({
    "🪅": "gas", "🍬": "body", "🪶": "body", "🤪": "gas",
    "🦢": "air", "🍃": "air", "🌪️": "air",
    "🪨": "stone", "🗿": "stone",
    "⚔️": "metal", "🗡️": "metal", "🪓": "metal", "👑": "metal",
    "🔱": "metal", "🛡️": "metal", "⭕": "metal", "🛞": "metal",
    "🪙": "metal", "🥚": "metal",
    "🏹": "wood", "🌱": "wood", "📏": "wood", "🏏": "wood",
    "👠": "glass", "🍭": "glass",
    "👊": "body", "🐷": "body", "🐢": "body", "🐒": "body", "🐕": "body", "🐂": "body",
    "🐑": "body", "🐍": "body", "🐯": "body", "🍡": "body",
    "🌾": "paper", "🏁": "paper", "🧵": "paper", "🪭": "paper",
    "✨": "crystal", "🌟": "crystal", "❄️": "crystal", "🌙": "crystal", "⚡": "crystal",
    "🧊": "crystal", "🪄": "crystal", "👁️": "crystal", "🤍": "crystal",
    "💨": "air", "🌊": "air", "🎵": "air", "🎺": "air", "📣": "air", "🌬️": "air",
    "🌨️": "air", "🐦": "air", "👀": "air", "🦉": "air",
    "🪽": "air", "🦅": "air", "☁️": "air", "🐉": "air", "🌫️": "air",
    "🔥": "fire", "💥": "fire", "🪔": "fire",
    "🦶": "earth",
    "🐴": "hollow", "🎃": "hollow", "🎼": "hollow", "🚪": "hollow", "🏯": "hollow",
    "🤲": "body", "♟️": "stone",
    "🫧": "gas", "🌋": "gas", "😤": "belch", "🤧": "flick", "🧦": "stink",
    "🦖": "body", "🎈": "air", "🤣": "body", "🧹": "wood", "💬": "air", "🖐️": "body", "🪜": "metal", "🎢": "air"
  });
  const DEFAULT_MATERIAL_BY_TYPE = Object.freeze({
    brave: "body",
    wise: "paper",
    magic: "crystal",
    monster: "earth"
  });
  const VALID_TECHNIQUE_KINDS = Object.freeze([
    "projectile",
    "summon",
    "strike",
    "burst",
    "aura",
    "debuff"
  ]);

  function chooseTechniqueVariation(key) {
    const previous = lastTechniqueVariation[key];
    const first = Math.floor(Math.random() * 3);
    const next = first === previous ? (first + 1 + Math.floor(Math.random() * 2)) % 3 : first;
    lastTechniqueVariation[key] = next;
    return next;
  }

  function stableTechniqueSignature(plan) {
    const text = [
      plan && plan.attack ? plan.attack : "",
      plan && plan.emoji ? plan.emoji : "✦",
      plan && plan.kind ? plan.kind : "burst"
    ].join("|");
    let hash = 2166136261;
    for (let index = 0; index < text.length; index += 1) {
      hash ^= text.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }

  function soundPlanForTechnique(plan) {
    plan = plan || {};
    const type = ["brave", "wise", "magic", "monster"].includes(plan.type)
      ? plan.type
      : "magic";
    const kind = VALID_TECHNIQUE_KINDS.includes(plan.kind)
      ? plan.kind
      : "burst";
    const outcome = ["hit", "blocked", "miss", "evade", "support"].includes(plan.outcome)
      ? plan.outcome
      : "support";
    const material = MATERIAL_BY_EMOJI[plan.emoji] ||
      DEFAULT_MATERIAL_BY_TYPE[type];
    const materialProfile = MATERIAL_PROFILES[material];
    const strong = Boolean(plan.big || plan.weakness);
    const signature = stableTechniqueSignature(plan);
    const key = [kind, type, material, signature].join(":");
    const hasContact = outcome === "hit";
    const blocked = outcome === "blocked";
    return {
      kind: kind,
      type: type,
      material: material,
      materialProfile: material,
      cinemaProfile: ["lightning", "blade", "frost"].includes(plan.cinemaProfile) ? plan.cinemaProfile : "",
      tailMs: Math.round(materialProfile.tail * 1000),
      voicePriority: strong ? 3 : 2,
      signature: signature,
      signatureCents: (signature % 73) - 36,
      brightness: 0.9 + ((signature >>> 8) % 21) / 100,
      outcome: outcome,
      variation: chooseTechniqueVariation(key),
      strong: strong,
      weakness: Boolean(plan.weakness),
      knockout: Boolean(plan.knockout),
      revive: Boolean(plan.revive),
      intent: plan.sound || null,
      support: outcome === "support",
      hasTransient: hasContact || blocked,
      hasBody: hasContact && type !== "magic",
      hasImpact: hasContact,
      impactAtMs: Math.max(0, Number(plan.impactAtMs) || 0),
      totalMs: Math.max(0, Number(plan.totalMs) || 0),
      direction: plan.actor === "enemy" || plan.direction < 0 ? -1 : 1
    };
  }

  function resolvedTechniqueSoundPlan(plan) {
    if (!plan || typeof plan !== "object") return soundPlanForTechnique(plan);
    if (!techniquePlanCache.has(plan)) {
      techniquePlanCache.set(plan, soundPlanForTechnique(plan));
    }
    const cached = techniquePlanCache.get(plan);
    cached.knockout = Boolean(plan.knockout);
    cached.revive = Boolean(plan.revive);
    cached.weakness = Boolean(plan.weakness);
    cached.strong = Boolean(plan.big || plan.weakness);
    cached.voicePriority = cached.strong ? 3 : 2;
    return cached;
  }

  // 발동: 날아가는·모으는 소리. 명중 직전(gap 초 전)에 끝나야 부딪히는 소리가 또렷하다.
  const LAUNCH = Object.freeze({
    projectile: { name: "throwit", vol: 0.5, gap: 0.03 },
    summon: { name: "cast", vol: 0.45, gap: 0.05 },
    strike: { name: "whiff", vol: 0.5, gap: 0.03 },
    burst: { name: "whooshbig", vol: 0.42, gap: 0.05 },
    aura: { name: "sparkle", vol: 0.42, gap: 0 },
    debuff: { name: "magnet", vol: 0.42, gap: 0.05, rate: 0.85 }
  });

  function techniqueLaunch(plan) {
    if (muted || !plan) return null;
    if (!ctx()) return null;
    const soundPlan = resolvedTechniqueSoundPlan(plan);
    const impactSeconds = Math.max(0.14, soundPlan.impactAtMs / 1000);
    const launch = LAUNCH[soundPlan.kind];
    const pan = soundPlan.direction * 0.16;
    sound(launch.name, launch.vol, { rate: (launch.rate || 1) * soundPlan.brightness, dur: Math.max(0.12, impactSeconds - launch.gap), pan: pan });
    if (soundPlan.outcome === "miss" || soundPlan.outcome === "evade") {
      sound("whiff", 0.4, { rate: 1.2, at: Math.max(0.04, impactSeconds - 0.1), pan: -pan });
    }
    return soundPlan;
  }

  // 같은 재질도 기술마다 높이가 조금 다르고(brightness), 연달아 써도 똑같이 들리지 않는다(variation).
  function materialImpact(soundPlan) {
    const profile = MATERIAL_PROFILES[soundPlan.material];
    const pan = soundPlan.direction * 0.08;
    const power = soundPlan.strong ? 1.15 : 0.9;
    if (soundPlan.cinemaProfile) {
      const pair = { lightning: ["zap", "thunder"], blade: ["clang", "hitbig"], frost: ["freeze", "ice"] }[soundPlan.cinemaProfile];
      sound(pair[0], 0.5 * power, { pan: pan });
      sound(pair[1], 0.5 * power, { pan: -pan, at: 0.02 });
      return;
    }
    sound(profile.file, profile.vol * power, { rate: soundPlan.brightness * (0.96 + soundPlan.variation * 0.04), pan: pan });
    if (soundPlan.strong) sound("hitbig", 0.5, { pan: -pan });
    else if (soundPlan.hasBody && soundPlan.material !== "body") sound("hit", 0.28, { pan: -pan });
  }

  function techniqueImpact(plan) {
    if (muted || !plan) return null;
    if (!ctx()) return null;
    const soundPlan = resolvedTechniqueSoundPlan(plan);
    if (soundPlan.outcome === "miss" || soundPlan.outcome === "evade") return soundPlan;
    if (soundPlan.intent === "guard") {
      sound("shield", 0.55);
      return soundPlan;
    }
    if (soundPlan.support) {
      if (soundPlan.revive) sound("revive", 0.6);
      else if (soundPlan.kind === "aura" || soundPlan.intent === "heal") sound("heal", 0.55);
      else sound("magnet", 0.45, { rate: soundPlan.kind === "debuff" ? 0.8 : 1.1 });
      return soundPlan;
    }
    if (soundPlan.outcome === "blocked") {
      sound("block", 0.6);
      return soundPlan;
    }
    materialImpact(soundPlan);
    if (soundPlan.weakness) sound("combo", 0.4, { at: 0.05 });
    if (soundPlan.revive) sound("revive", 0.5, { at: 0.09 });
    if (soundPlan.knockout) sound("thud", 0.55, { at: 0.12 });
    return soundPlan;
  }

  function attackSound(type, strong) {
    return techniqueImpact({
      type: type,
      kind: "strike",
      emoji: type === "magic" ? "✨" : "⚔️",
      big: Boolean(strong),
      weakness: Boolean(strong),
      outcome: "hit",
      impactAtMs: 0,
      totalMs: 420
    });
  }

  const api = {
    prime: function () { return ctx(true); },
    isMuted: function () { return muted; },
    // Recorded voices share the master mix.
    connectVoice: function (node) {
      if (!master || muted || pageHidden) return false;
      node.connect(master);
      return true;
    },
    setMuted: function (value) {
      muted = Boolean(value);
      if (muted && window.CardFamilyVoice) window.CardFamilyVoice.stop();
      try {
        localStorage.setItem("cards_muted", muted ? "1" : "0");
      } catch (error) {}
      if (muted) stopActiveOneShots();
      if (sfxBus) sfxBus.gain.value = muted ? 0.0001 : 1.3;
      if (!muted) sound("tap", 0.5);
      return muted;
    },
    isBgmMuted: function () { return musicMuted; },
    setBgmMuted: function (value) {
      musicMuted = Boolean(value);
      try {
        localStorage.setItem("cards_bgm_muted", musicMuted ? "1" : "0");
      } catch (error) {}
      return musicMuted;
    },
    setPageHidden: function (hidden) {
      pageHidden = Boolean(hidden);
      if (pageHidden && window.CardFamilyVoice) window.CardFamilyVoice.stop();
      if (pageHidden) requestAudioRecovery();
      return pageHidden;
    },
    requestRecovery: function () {
      if (window.CardFamilyVoice) window.CardFamilyVoice.stop();
      requestAudioRecovery();
    },
    soundConfig: Object.freeze({
      version: 21,
      maxActiveOneShots: MAX_ACTIVE_ONE_SHOTS,
      materialProfiles: Object.freeze(Object.keys(MATERIAL_PROFILES))
    }),
    select: function () {
      if (muted) return;
      const audio = ctx();
      if (!audio || audio.currentTime - lastSelectAt < 0.09) return;
      lastSelectAt = audio.currentTime;
      sound("tap", 0.45);
    },
    turn: function () { sound("page", 0.5); },
    star: function () { sound("star", 0.45); },
    guard: function () { return sound("shield", 0.55); },
    quizCorrect: function () { return sound("correct", 0.6); },
    quizWrong: function () { return sound("no", 0.5); },
    ultimateUnlock: function () { sound("golden", 0.45, { at: 0.1 }); return sound("unlock", 0.6); },
    // 큰 순간: 필살기 기 모으기·명중, 보스 등장, 결과 창 별 셋(한 음씩 올라간다)
    ultimateCharge: function () { return sound("charge", 0.6, { dur: 0.8 }); },
    ultimateImpact: function () { sound("firework", 0.5, { at: 0.15 }); return sound("boombig", 0.7); },
    bossEnter: function () { return sound("bossin", 0.7); },
    victoryStars: function () {
      [1, 1.12, 1.26].forEach(function (rate, index) { sound("star", 0.5, { rate: rate, at: 0.15 * (index + 1) }); });
    },
    soundPlanForTechnique: soundPlanForTechnique,
    techniqueLaunch: techniqueLaunch,
    techniqueImpact: techniqueImpact,
    attack: attackSound,
    hit: function () { attackSound("brave", false); },
    strongHit: function () { attackSound("brave", true); },
    cast: function () { sound("cast", 0.55); },
    magic: function () { sound("cast", 0.55); },
    heal: function () { sound("heal", 0.55); },
    revive: function () { sound("revive", 0.6); },
    coinSpin: function () { sound("coinspin", 0.55); },
    coinLand: function () { sound("coin", 0.6); },
    coin: function () { api.coinLand(); },
    win: function () { sound("winbig", 0.75); sound("cheer", 0.6, { at: 0.2 }); },
    lose: function () { sound("lose", 0.6); }
  };

  window.CardAudio = api;
}());
