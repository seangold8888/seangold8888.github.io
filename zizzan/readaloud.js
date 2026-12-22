/* 12-14 cycle 7 (Gemini pick): read word problems aloud for 5-6 year olds who cannot read English yet.
   window.ZZRead.say(text)  - reads a word problem once (plain sums like "3 + 4" are skipped) and shows a 🔊 button
   window.ZZRead.say(text, true) - always reads (the 🔊 button)
   window.ZZRead.replayOnly(text) - restore the current puzzle's button without starting or queuing speech
   window.ZZRead.hush()     - stops speaking and hides the button (new problem, answer, leaving)
   Muted app (zizzan:sound "0"): no auto reading, the 🔊 button still reads. No speech engine: does nothing. */
(function () {
  "use strict";
  var synth = window.speechSynthesis, last = "", btn = null, prompt = null, label = "";
  function muted() {
    if (document.querySelector('#sound[aria-pressed="false"], #soundBtn[aria-pressed="false"]')) return true;
    try { return localStorage.getItem("zizzan:sound") === "0"; } catch (e) { return false; }
  }
  // Some WebViews can ignore the voice assignment. Never speak with a default
  // or substituted voice, even when the original candidate was on the device.
  function speakLocal(text, v, story) {
    if (!v) return false;
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = v.lang; u.rate = 0.9; u.voice = v;
      const applied = u.voice;
      if (applied?.localService !== true || voiceKey(applied) !== voiceKey(v)) {
        // Do not play the replacement. Try another on-device voice on the next request.
        markFailed(voiceKey(v));
        return false;
      }
      trackVoice(u, applied, story);
      synth.speak(u);
      return true;
    } catch (e) { return false; }
  }
  const ko = document.documentElement.lang === "ko";
  // 12-21 대표님 "기계음이잖아": Korean questions play recorded ElevenLabs clips (one voice, bundled at
  // pups/vo/read/ko/). A question is cut into phrase clips (KO_CLIPS) and number clips: s0-s99, h1-h9 (백),
  // t1-t9 (천), m1-m9 (만) and k1-k20 (한, 두 ... 스무 before a counter like 개). If any piece has no clip,
  // the question keeps the on-device voice below.
  const CLIP_BASE = (function () { try { return new URL("pups/vo/read/ko/", document.currentScript.src).href; } catch (e) { return ""; } })();
  const KO_CLIPS = {"개는 빈칸":"c000","개를":"c001","개를 땄어요. 모두 빈칸 개":"c002","개를 한 상자에":"c003","개씩":"c004","개씩 담으면 가득 찬 상자는 빈칸 개":"c005","개씩 담으면 남는 것은 빈칸 개":"c006","개씩 묶으면 빈칸 묶음":"c007","개씩 묶음":"c008","개와 낱개":"c009","개와 배":"c010","개이면":"c011","공책":"c012","과":"c013","과 얼마를 모으면":"c014","구슬":"c015","구슬을 하루에":"c016","구십구를 수로 쓰면 빈칸":"c017","구십사를 수로 쓰면 빈칸":"c018","구십삼을 수로 쓰면 빈칸":"c019","구십오를 수로 쓰면 빈칸":"c020","구십육을 수로 쓰면 빈칸":"c021","구십을 수로 쓰면 빈칸":"c022","구십이를 수로 쓰면 빈칸":"c023","구십일을 수로 쓰면 빈칸":"c024","구십칠을 수로 쓰면 빈칸":"c025","구십팔을 수로 쓰면 빈칸":"c026","권과 위인전":"c027","권씩":"c028","권씩 묶으면 빈칸 묶음":"c029","권을":"c030","권이 있어요. 모두 빈칸 권":"c031","나누기":"c032","는":"c033","는 빈칸":"c034","대":"c035","동화책":"c036","딸기":"c037","똑같이":"c038","로 나누면 작은 쪽은 빈칸":"c039","로 나누면 큰 쪽은 빈칸":"c040","를":"c041","를 모으면 빈칸":"c042","만큼 더 작은 수는 빈칸":"c043","만큼 더 큰 수는 빈칸":"c044","명씩":"c045","명에게 똑같이 나누면 한 명에게 빈칸 개씩":"c046","명에게 똑같이 나누면 한 명에게 빈칸 권씩":"c047","명에게 똑같이 나누면 한 명에게 빈칸 자루씩":"c048","명에게 똑같이 나누면 한 명에게 빈칸 장씩":"c049","명이 있었는데":"c050","명이 집에 갔어요. 남은 사람은 빈칸 명":"c051","묶음은 모두 빈칸 개":"c052","묶음은 모두 빈칸 권":"c053","묶음은 모두 빈칸 자루":"c054","묶음은 모두 빈칸 장":"c055","배는 빈칸":"c056","번 했어요. 모두 빈칸 번":"c057","번, 오늘":"c058","보다":"c059","분모가":"c060","분의":"c061","분의 빈칸":"c062","빈칸":"c063","빈칸. 빈칸에 들어갈 수는 무엇일까요?":"c064","빈칸에 들어갈 수는 무엇일까요?":"c065","사과":"c066","사탕":"c067","상자 있어요. 모두 빈칸 개":"c068","색종이":"c069","숫자 카드":"c070","쉰넷을 수로 쓰면 빈칸":"c071","쉰다섯을 수로 쓰면 빈칸":"c072","쉰둘을 수로 쓰면 빈칸":"c073","쉰셋을 수로 쓰면 빈칸":"c074","쉰아홉을 수로 쓰면 빈칸":"c075","쉰여덟을 수로 쓰면 빈칸":"c076","쉰여섯을 수로 쓰면 빈칸":"c077","쉰일곱을 수로 쓰면 빈칸":"c078","쉰하나를 수로 쓰면 빈칸":"c079","아흔넷을 수로 쓰면 빈칸":"c080","아흔다섯을 수로 쓰면 빈칸":"c081","아흔둘을 수로 쓰면 빈칸":"c082","아흔셋을 수로 쓰면 빈칸":"c083","아흔아홉을 수로 쓰면 빈칸":"c084","아흔여덟을 수로 쓰면 빈칸":"c085","아흔여섯을 수로 쓰면 빈칸":"c086","아흔을 수로 쓰면 빈칸":"c087","아흔일곱을 수로 쓰면 빈칸":"c088","아흔하나를 수로 쓰면 빈칸":"c089","에서 만의 자리 숫자는 빈칸":"c090","에서 백의 자리 숫자는 빈칸":"c091","에서 십의 자리 숫자는 빈칸":"c092","에서 일의 자리 숫자는 빈칸":"c093","에서 천의 자리 숫자는 빈칸":"c094","여든넷을 수로 쓰면 빈칸":"c095","여든다섯을 수로 쓰면 빈칸":"c096","여든둘을 수로 쓰면 빈칸":"c097","여든셋을 수로 쓰면 빈칸":"c098","여든아홉을 수로 쓰면 빈칸":"c099","여든여덟을 수로 쓰면 빈칸":"c100","여든여섯을 수로 쓰면 빈칸":"c101","여든을 수로 쓰면 빈칸":"c102","여든일곱을 수로 쓰면 빈칸":"c103","여든하나를 수로 쓰면 빈칸":"c104","연필":"c105","예순넷을 수로 쓰면 빈칸":"c106","예순다섯을 수로 쓰면 빈칸":"c107","예순둘을 수로 쓰면 빈칸":"c108","예순셋을 수로 쓰면 빈칸":"c109","예순아홉을 수로 쓰면 빈칸":"c110","예순여덟을 수로 쓰면 빈칸":"c111","예순여섯을 수로 쓰면 빈칸":"c112","예순을 수로 쓰면 빈칸":"c113","예순일곱을 수로 쓰면 빈칸":"c114","예순하나를 수로 쓰면 빈칸":"c115","오십구를 수로 쓰면 빈칸":"c116","오십사를 수로 쓰면 빈칸":"c117","오십삼을 수로 쓰면 빈칸":"c118","오십오를 수로 쓰면 빈칸":"c119","오십육을 수로 쓰면 빈칸":"c120","오십이를 수로 쓰면 빈칸":"c121","오십일을 수로 쓰면 빈칸":"c122","오십칠을 수로 쓰면 빈칸":"c123","오십팔을 수로 쓰면 빈칸":"c124","와":"c125","와 얼마를 모으면":"c126","운동장에":"c127","육십구를 수로 쓰면 빈칸":"c128","육십사를 수로 쓰면 빈칸":"c129","육십삼을 수로 쓰면 빈칸":"c130","육십오를 수로 쓰면 빈칸":"c131","육십육을 수로 쓰면 빈칸":"c132","육십을 수로 쓰면 빈칸":"c133","육십이를 수로 쓰면 빈칸":"c134","육십일을 수로 쓰면 빈칸":"c135","육십칠을 수로 쓰면 빈칸":"c136","육십팔을 수로 쓰면 빈칸":"c137","으로 나누면 작은 쪽은 빈칸":"c138","으로 나누면 큰 쪽은 빈칸":"c139","은":"c140","은 빈칸":"c141","을":"c142","을 모으면 빈칸":"c143","의":"c144","의 나머지는 빈칸":"c145","의 몫은 빈칸":"c146","의 빈칸 퍼센트는":"c147","의 약수는 모두 빈칸 개":"c148","의 최대공약수는 빈칸":"c149","의 최소공배수는 빈칸":"c150","의 평균은 빈칸":"c151","이":"c152","이 빈칸 개":"c153","인 단위분수는 빈칸 분의":"c154","일 동안 모았어요. 모두 빈칸 개":"c155","일까요?":"c156","일흔넷을 수로 쓰면 빈칸":"c157","일흔다섯을 수로 쓰면 빈칸":"c158","일흔둘을 수로 쓰면 빈칸":"c159","일흔셋을 수로 쓰면 빈칸":"c160","일흔아홉을 수로 쓰면 빈칸":"c161","일흔여덟을 수로 쓰면 빈칸":"c162","일흔여섯을 수로 쓰면 빈칸":"c163","일흔을 수로 쓰면 빈칸":"c164","일흔일곱을 수로 쓰면 빈칸":"c165","일흔하나를 수로 쓰면 빈칸":"c166","자루를":"c167","자루씩":"c168","자루씩 묶으면 빈칸 묶음":"c169","장 중에서":"c170","장씩":"c171","장씩 묶으면 빈칸 묶음":"c172","장으로 만든 가장 작은 두 자리 수는 빈칸":"c173","장으로 만든 가장 큰 두 자리 수는 빈칸":"c174","장을":"c175","장을 썼어요. 남은 것은 빈칸 장":"c176","조각으로 나눈 것 중의":"c177","조각은 빈칸 분의":"c178","줄넘기를 어제":"c179","줄로 섰어요. 모두 빈칸 명":"c180","중":"c181","중 가장 작은 수는 빈칸":"c182","중 가장 작은 수는?":"c183","중 가장 큰 수는 빈칸":"c184","중 가장 큰 수는?":"c185","중에서 짝수는 빈칸":"c186","중에서 짝수는?":"c187","중에서 홀수는 빈칸":"c188","중에서 홀수는?":"c189","쪽 읽었어요. 남은 쪽수는 빈칸 쪽":"c190","쪽짜리 책을":"c191","칠십구를 수로 쓰면 빈칸":"c192","칠십사를 수로 쓰면 빈칸":"c193","칠십삼을 수로 쓰면 빈칸":"c194","칠십오를 수로 쓰면 빈칸":"c195","칠십육을 수로 쓰면 빈칸":"c196","칠십을 수로 쓰면 빈칸":"c197","칠십이를 수로 쓰면 빈칸":"c198","칠십일을 수로 쓰면 빈칸":"c199","칠십칠을 수로 쓰면 빈칸":"c200","칠십팔을 수로 쓰면 빈칸":"c201","팔십구를 수로 쓰면 빈칸":"c202","팔십사를 수로 쓰면 빈칸":"c203","팔십삼을 수로 쓰면 빈칸":"c204","팔십오를 수로 쓰면 빈칸":"c205","팔십육을 수로 쓰면 빈칸":"c206","팔십을 수로 쓰면 빈칸":"c207","팔십이를 수로 쓰면 빈칸":"c208","팔십일을 수로 쓰면 빈칸":"c209","팔십칠을 수로 쓰면 빈칸":"c210","팔십팔을 수로 쓰면 빈칸":"c211","퍼센트는 빈칸":"c212","한 상자에 귤이":"c213","한 줄에":"c214"};
  const COUNTER = /^ ?(?:개|권|자루|장|명|묶음|상자|줄|번|조각|배|마리|송이|살)/;
  function clipsFor(s) {
    if (!ko || !CLIP_BASE || typeof Audio !== "function") return null;
    const out = [], parts = String(s).split(/(\d+)/);
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (i % 2) {
        const n = +p;
        if (n > 99999 || (/^\./.test(parts[i + 1] || "") && /^\d/.test(parts[i + 2] || ""))) return null;
        if (n >= 1 && n <= 20 && COUNTER.test(parts[i + 1] || "")) { out.push("k" + n); continue; }
        // 21-99 before a counter are native too: 61개 = 예순(n6) + 한(k1) 개, not 육십일 개
        if (n > 20 && n < 100 && COUNTER.test(parts[i + 1] || "")) { out.push("n" + Math.floor(n / 10)); if (n % 10) out.push("k" + n % 10); continue; }
        if (n === 0) { out.push("s0"); continue; }
        const m = Math.floor(n / 10000), t = Math.floor(n / 1000) % 10, h = Math.floor(n / 100) % 10, o = n % 100;
        if (m) out.push("m" + m); if (t) out.push("t" + t); if (h) out.push("h" + h); if (o) out.push("s" + o);
        continue;
      }
      if (/^\s*[,.]/.test(p) && out.length) out.push(",");
      const c = p.replace(/^[\s,.]+/, "").replace(/[\s,]+$/, "");
      if (c) { if (!Object.prototype.hasOwnProperty.call(KO_CLIPS, c)) return null; out.push(KO_CLIPS[c]); }
      if (/,\s*$/.test(p) && c) out.push(",");
    }
    return out.length ? out : null;
  }
  let playing = null;
  function playClips(list, text) {
    const run = playing = { at: 0, cur: null, dead: false, heard: false, audios: list.map(f => {
      if (f === ",") return null;
      const a = new Audio(CLIP_BASE + f + ".mp3"); a.preload = "auto"; return a;
    }) };
    function end() { run.dead = true; if (playing === run) playing = null; }
    (function next() {
      if (run.dead || playing !== run) return;
      if (run.at >= run.audios.length) return end();
      const a = run.audios[run.at++];
      if (!a) { setTimeout(next, 220); return; }   // comma between numbers
      run.cur = a;
      a.onended = () => { run.heard = true; setTimeout(next, 30); };
      // A blocked or missing first clip must not leave the question silent: hand it to the device voice.
      const fail = () => { if (run.dead || playing !== run) return; end(); const v = !run.heard && pickVoice(); if (v) speakLocal(text, v); };
      a.onerror = fail;
      try { const p = a.play(); if (p && p.catch) p.catch(fail); } catch (e) { fail(); }
    })();
    return true;
  }
  function stopClips() {
    if (!playing) return;
    playing.dead = true;
    try { playing.cur?.pause(); } catch (e) {}
    playing = null;
  }
  function canRead() { return !!clipsFor(spoken(last)) || !!pickVoice(); }
  function wordy(t) { return ko ? /[가-힣]/.test(t) : (String(t).match(/[A-Za-z]{2,}/g) || []).length >= 2; }
  // On-device voices only (localService): a network voice would send the question text off the phone.
  // No matching local voice = no reading and no button.
  // Prefer an alternative on the next request only. Never retry speech automatically.
  const failed = new Set(), voiceKey = v => JSON.stringify([v.lang,v.name,v.voiceURI]);
  function markFailed(key) {
    failed.delete(key);
    failed.add(key);
  }
  function trackVoice(u, voice, story) {
    const key = voiceKey(voice), request = generation;
    let finished = false;
    function finish(error) {
      if (finished || request !== generation || (story && story !== narration)) return;
      finished = true;
      if (error === null) failed.delete(key);
      else if (error === "voice-unavailable" || error === "language-unavailable") {
        markFailed(key);
      }
      story?.finish();
    }
    u.onend = () => finish(null);
    u.onerror = e => finish(e?.error);
  }
  function pickVoice() {
    if(typeof SpeechSynthesisUtterance!=="function" || typeof synth?.speak!=="function")return null;
    try {
      const lang = ko ? /^ko(?:[-_]|$)/i : /^en(?:[-_]|$)/i;
      const local = synth.getVoices().filter(x => x && x.localService === true && lang.test(x.lang));
      const other = local.filter(v => !failed.has(voiceKey(v)));
      // When all have failed, offer the least recently failed local voice.
      if (!other.length) for (const key of failed) {
        const retry = local.find(v => voiceKey(v) === key);
        if (retry) return retry;
      }
      const preferred = other.filter(v => /^en[-_]US/i.test(v.lang));
      const voices = preferred.length ? preferred : other;
      return voices.find(v => /female|samantha|aria|jenny|zira|google us/i.test(v.name)) || voices[0];
    } catch (e) { return null; }
  }
  function spoken(t) {
    // A separate ? or one after a math symbol is a missing number. Leave
    // sentence punctuation alone, including "What number is ...? Pick ...".
    const s = String(t).trim().replace(/_+/g,"□").replace(/(^|[\s/+=×÷−–,:-])\?/g,"$1□")
      .replace(/(\d+|□)\/(\d+|□)/g, ko ? "$2분의 $1" : "$1 over $2");
    const split = ko && /^(\d+)[은는]\s*(\d+[과와])\s*□$/.exec(s);
    if (split) return split[2] + " 얼마를 모으면 " + split[1] + "일까요?";
    if (ko) return s.replace(/□/g," 빈칸 ").replace(/×/g," 곱하기 ").replace(/÷/g," 나누기 ")
      .replace(/%/g," 퍼센트").replace(/(\d+)\s*:\s*(\d+)/g,"$1 대 $2")
      .replace(/[−–-]/g," 빼기 ").replace(/\+/g," 더하기 ").replace(/=/g," 는 ").replace(/\s+/g," ").trim();
    return s.replace(/\s*=\s*□$/," equals what?").replace(/□/g," blank ").replace(/%/g," percent")
      .replace(/(\d+)\s*:\s*(\d+)/g,"$1 to $2")
      .replace(/×/g," times ").replace(/÷/g," divided by ").replace(/[−–]/g," minus ")
      .replace(/\+/g," plus ").replace(/\s+/g," ").trim();
  }
  function question() {
    return document.querySelector("#village[open].solving #vSum, .gq-layer:not([hidden]) .gq-formula");
  }
  function active() {
    return last && !document.hidden && question() === prompt && (!prompt || prompt.textContent === label);
  }
  function updateButton() {
    if (!active() || !wordy(last) || !canRead()) {
      if (btn) btn.hidden = true;
      return;
    }
    if (!btn) {
      btn = document.createElement("button");
      btn.type = "button"; btn.id = "zzRead";
      btn.setAttribute("aria-label", ko ? "문제 다시 듣기" : "Read the question again");
      btn.innerHTML = '<svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor"/><path d="M16 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
      btn.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        if (!active()) { if (last) hush(); return; }
        say(last, true);
      });
    }
    // Body controls are inert behind a native dialog. Keep replay next to the live question.
    var anchor = document.querySelector("#village[open].solving #vMode, .gq-layer:not([hidden]) .gq-formula");
    if (anchor) {
      if (btn.nextElementSibling !== anchor) anchor.before(btn);
    } else if (btn.parentNode !== document.body) document.body.appendChild(btn);
    btn.hidden = false;
  }
  var pendingAuto = false, timer = null, narration = null, generation = 0;
  function stop() {
    generation++;
    clearTimeout(timer); timer = null; pendingAuto = false;
    if (narration) narration.finish();
    stopClips();
    try { if (synth) synth.cancel(); } catch (e) {}
  }
  // Only automatic reading waits for voiceschanged. A tap expires with this delivery.
  function schedule(replay = false) {
    if ((!pendingAuto && !replay) || timer !== null || !active() || !canRead()) return false;
    // Some WebViews drop speak() in the same tick as cancel(). Check the
    // local voices again at delivery because the list can change meanwhile.
    timer = setTimeout(function () {
      timer = null;
      const clips = clipsFor(spoken(last)), voice = clips ? null : pickVoice();
      if (!clips && !voice) { updateButton(); return; }
      const read = replay || (pendingAuto && !muted());
      pendingAuto = false;
      if (!read || !active()) return;
      if (clips) playClips(clips, spoken(last)); else speakLocal(spoken(last), voice);
    }, 60);
    return true;
  }
  function replayOnly(text) {
    // Recorded clips work without a speech engine.
    if ((!synth && !CLIP_BASE) || !text) return false;
    stop();
    last = window.ZMathHint?.display?.(text) || text;
    // Step 5 has four slots and one missing number. Change the spoken line only.
    if (ko && /^\d{1,2}(?: (?:\d{1,2}|[?□])){3}$/.test(last) && (last.match(/[?□]/g)||[]).length===1) {
      last=last.replace(/[?□]/,"빈칸").split(" ").join(", ")+". 빈칸에 들어갈 수는 무엇일까요?";
    }
    prompt = question();
    label = prompt?.textContent;
    updateButton();
    return true;
  }
  function say(text, force) {
    if (!replayOnly(text) || document.hidden || (!force && (!wordy(last) || muted()))) return false;
    pendingAuto = !force;
    return schedule(force);
  }
  // A story is played only on request. Do not expose it as a quiz replay.
  function narrate(text, done) {
    if (!text || document.hidden || !pickVoice()) return false;
    hush();
    const current = narration = {finish() {
      if (narration !== current) return;
      narration = null;
      done();
    }};
    timer = setTimeout(function () {
      timer = null;
      if (document.hidden || !speakLocal(text, pickVoice(), current)) current.finish();
    }, 60);
    return true;
  }
  function hush() {
    last = ""; prompt = null; label = "";
    stop();
    if (btn) btn.hidden = true;
  }
  if (synth && synth.addEventListener) try {
    synth.addEventListener("voiceschanged", function () {
      updateButton(); schedule();
      document.dispatchEvent(new Event("zzvoiceschanged"));
    });
  } catch (e) {}
  // The games can mute independently of the meadow. Keep manual replay available.
  function watchSound() {
    var button = document.getElementById("sound") || document.getElementById("soundBtn");
    if (!button || (!synth && !CLIP_BASE)) return;
    new MutationObserver(function () {
      if (last && button.getAttribute("aria-pressed") === "false") stop();
    }).observe(button, { attributes: true, attributeFilter: ["aria-pressed"] });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", watchSound, { once: true });
  else watchSound();
  window.addEventListener("storage", function (e) { if (last && e.key === "zizzan:sound" && muted()) stop(); });
  window.addEventListener("pagehide", hush);
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stop();
    updateButton();
  });
  window.ZZRead = { say: say, replayOnly, hush: hush, ok: !!synth, available: () => !!pickVoice(), narrate, clips: () => clipsFor(spoken(last)) };
})();
