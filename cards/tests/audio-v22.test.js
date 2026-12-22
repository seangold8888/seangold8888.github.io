"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { fakeAudio } = require("./fake-audio.js");

const audioPath = path.join(__dirname, "..", "js", "audio.js");
const audioSource = fs.readFileSync(audioPath, "utf8");

function loadMutedAudioRuntime() {
  const sandbox = {
    window: {},
    document: { hidden: false },
    localStorage: {
      getItem(key) { return key === "cards_muted" ? "1" : null; },
      setItem() {}
    },
    setTimeout,
    clearTimeout
  };
  vm.runInNewContext(audioSource, sandbox, { filename: "cards/js/audio.js" });
  return sandbox.window.CardAudio;
}

async function loadActiveAudioRuntime() {
  const fake = fakeAudio();
  vm.runInNewContext(audioSource, fake.sandbox, { filename: "cards/js/audio.js" });
  const Audio = fake.window.CardAudio;
  Audio.prime();
  await fake.settle();
  return { Audio, started: fake.started, names: fake.names };
}

test("cinema impacts are bounded opt-ins and never create a hit on miss or evade", async () => {
  for (const [cinemaProfile, files] of [["lightning", ["zap", "thunder"]], ["blade", ["clang", "hitbig"]], ["frost", ["freeze", "ice"]]]) {
    const {Audio,started,names}=await loadActiveAudioRuntime();
    Audio.techniqueImpact({cinemaProfile,emoji:"⚡",kind:"burst",type:"magic",outcome:"hit",impactAtMs:350,totalMs:800});
    assert.deepEqual(names(),files,cinemaProfile);
    assert.ok(started.every(v=>v.startAt<=.03),"contact sound is immediate");
    Audio.techniqueImpact({cinemaProfile,kind:"burst",type:"magic",outcome:"miss"});
    Audio.techniqueImpact({cinemaProfile,kind:"burst",type:"magic",outcome:"evade"});
    assert.equal(started.length,2,"no contact sounds");
    assert.equal(Audio.soundPlanForTechnique({emoji:"⚡"}).cinemaProfile,"","legacy opt-out");
    assert.equal(Audio.soundPlanForTechnique({cinemaProfile,emoji:"⚡"}).material,
      Audio.soundPlanForTechnique({emoji:"⚡"}).material,"material mapping unchanged");
  }
});

test("story-gate audio cues are public and remain silent while muted", () => {
  const Audio = loadMutedAudioRuntime();
  ["guard", "quizCorrect", "quizWrong", "ultimateUnlock"].forEach((name) => {
    assert.equal(typeof Audio[name], "function", name);
    assert.equal(Audio[name](), null, name + " mute guard");
  });
});

test("story-gate cues play their recordings", async () => {
  const { Audio, names } = await loadActiveAudioRuntime();
  ["guard", "quizCorrect", "quizWrong", "ultimateUnlock"].forEach((name) => assert.equal(Audio[name](), true, name));
  assert.deepEqual(names(), ["shield", "correct", "no", "golden", "unlock"]);
});

test("launch sounds end before their matching impact frame", async () => {
  for (const [kind, impactAtMs] of [["projectile", 640], ["summon", 635], ["strike", 275], ["burst", 350], ["aura", 350], ["debuff", 350]]) {
    const { Audio, started } = await loadActiveAudioRuntime();
    Audio.techniqueLaunch({ kind, type: "wise", emoji: "🪨", outcome: "hit", impactAtMs });
    assert.equal(started.length, 1, kind);
    assert.ok(started[0].stopAt <= impactAtMs / 1000 + 0.031, kind + " ends at " + started[0].stopAt);
  }
});

test("every card sound is a recording: no oscillators or generated noise, and every file exists", () => {
  assert.doesNotMatch(audioSource, /createOscillator|createBuffer\(|createPeriodicWave|Math\.random\(\) \* 2 - 1/);
  const names = new Set([...audioSource.matchAll(/(?:sound\(|file: |name: )"([a-z_0-9]+)"/g)].map((m) => m[1]));
  assert.ok(names.size > 30);
  const list = audioSource.match(/const NAMES = [\s\S]*?\]\);/)[0];
  names.forEach((name) => {
    assert.ok(fs.existsSync(path.join(__dirname, "../../assets/sfx", name + ".mp3")), name + ".mp3");
    assert.ok(list.includes('"' + name + '"') || audioSource.includes('file: "' + name + '"'), name + " is preloaded");
  });
});

test("가족 전용 네 재질은 각자 자기 녹음으로 난다", async () => {
  for (const [emoji, material, kind, file] of [
    ["🤧", "flick", "projectile", "cardflick"],
    ["😤", "belch", "burst", "m_belch"],
    ["🫧", "gas", "burst", "m_gas"],
    ["🧦", "stink", "aura", "m_stink"]
  ]) {
    const { Audio, names } = await loadActiveAudioRuntime();
    const plan = { type: "magic", attack: "가족 소리", kind, emoji, outcome: "hit" };
    assert.equal(Audio.soundPlanForTechnique(plan).material, material);
    assert.equal(Audio.techniqueImpact(plan).material, material);
    assert.deepEqual(names(), [file]);
  }
});
