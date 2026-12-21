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
    if (!active() || !wordy(last) || !pickVoice()) {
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
    try { if (synth) synth.cancel(); } catch (e) {}
  }
  // Only automatic reading waits for voiceschanged. A tap expires with this delivery.
  function schedule(replay = false) {
    if ((!pendingAuto && !replay) || timer !== null || !active() || !pickVoice()) return false;
    // Some WebViews drop speak() in the same tick as cancel(). Check the
    // local voices again at delivery because the list can change meanwhile.
    timer = setTimeout(function () {
      timer = null;
      const voice = pickVoice();
      if (!voice) { updateButton(); return; }
      const read = replay || (pendingAuto && !muted());
      pendingAuto = false;
      if (!read || !active()) return;
      speakLocal(spoken(last), voice);
    }, 60);
    return true;
  }
  function replayOnly(text) {
    if (!synth || !text) return false;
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
    if (!button || !synth) return;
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
  window.ZZRead = { say: say, replayOnly, hush: hush, ok: !!synth, available: () => !!pickVoice(), narrate };
})();
