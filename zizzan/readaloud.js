/* 12-14 cycle 7 (Gemini pick): read word problems aloud for 5-6 year olds who cannot read English yet.
   window.ZZRead.say(text)  - reads a word problem once (plain sums like "3 + 4" are skipped) and shows a 🔊 button
   window.ZZRead.say(text, true) - always reads (the 🔊 button)
   window.ZZRead.hush()     - stops speaking and hides the button (new problem, answer, leaving)
   Muted app (zizzan:sound "0"): no auto reading, the 🔊 button still reads. No speech engine: does nothing. */
(function () {
  "use strict";
  var synth = window.speechSynthesis, last = "", btn = null, voice = null;
  function muted() { try { return localStorage.getItem("zizzan:sound") === "0"; } catch (e) { return false; } }
  const ko = document.documentElement.lang === "ko";
  function wordy(t) { return ko ? /[가-힣]{2}/.test(t) : (String(t).match(/[A-Za-z]{2,}/g) || []).length >= 2; }   // Gemini: "Add 5 and 3" must count
  // On-device voices only (localService): a network voice would send the question text off the phone.
  // No matching local voice = no reading and no button.
  function local() { try { return (synth.getVoices ? synth.getVoices() : []).filter(function (x) { return x.localService && (ko ? /^ko\b/i : /^en\b/i).test(x.lang.replace("_","-")); }); } catch (e) { return []; } }
  function voices() { return local().length; }
  function pickVoice() {
    if (voice || !synth || !synth.getVoices) return voice;
    var all = local(), v = all.filter(function (x) { return /^en[-_]US/i.test(x.lang); });
    if (!v.length) v = all;
    voice = v.filter(function (x) { return /female|samantha|aria|jenny|zira|google us/i.test(x.name); })[0] || v[0] || null;
    return voice;
  }
  function spoken(t) {
    if (ko) return String(t).replace(/\s*=\s*\?/g,"은 얼마일까요?").replace(/×/g," 곱하기 ").replace(/÷/g," 나누기 ").replace(/[−–-]/g," 빼기 ").replace(/\+/g," 더하기 ").replace(/_+/g," 빈칸 ");
    return String(t).replace(/\s*=\s*\?/g, " equals what?").replace(/×/g, " times ").replace(/÷/g, " divided by ")
      .replace(/[−–]/g, " minus ").replace(/\+/g, " plus ").replace(/_+/g, " blank ").replace(/\s+/g, " ").trim();
  }
  function button() {
    if (btn) return btn;
    btn = document.createElement("button");
    btn.type = "button"; btn.id = "zzRead"; btn.textContent = "🔊"; btn.setAttribute("aria-label", ko ? "문제 다시 듣기" : "Read the question again");
    // top right under the home row: the left middle was where the left thumb steers in Top Pups (Gemini review)
    btn.style.cssText = "position:fixed;right:8px;top:calc(118px + env(safe-area-inset-top));z-index:2147483000;width:52px;height:52px;border-radius:50%;border:3px solid #ffd66b;" +
      "background:#122b2fe6;color:#fff;font-size:26px;line-height:1;padding:0;box-shadow:0 4px 12px #0007;touch-action:manipulation;display:none";
    btn.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
    btn.addEventListener("click", function (e) { e.stopPropagation(); say(last, true); });
    (document.body || document.documentElement).appendChild(btn);
    return btn;
  }
  function say(text, force) {
    if (!synth || !text) return false;
    last = text;
    if (!force && !wordy(text)) { if (btn) btn.style.display = "none"; return false; }
    if (voices()) button().style.display = "block";   // some phones have the engine but no voice installed: no dead button
    if (!force && muted()) return false;
    try {
      synth.cancel();
      var u = new SpeechSynthesisUtterance(spoken(text)), mine = text;
      var v = pickVoice(); if (!v) return false;   // never fall back to the default voice (may be a network voice)
      u.lang = v.lang || (ko ? "ko-KR" : "en-US"); u.rate = 0.9; u.voice = v;
      // Android WebView can drop a speak() made in the same tick as cancel()
      setTimeout(function () { if (last === mine) try { synth.speak(u); } catch (e) {} }, 60);
      return true;
    } catch (e) { return false; }
  }
  function hush() {
    last = "";
    if (btn) btn.style.display = "none";
    try { if (synth) synth.cancel(); } catch (e) {}
  }
  if (synth && synth.addEventListener) try { synth.addEventListener("voiceschanged", function () { voice = null; pickVoice(); if (last && wordy(last) && voices()) button().style.display = "block"; }); } catch (e) {}
  window.addEventListener("pagehide", hush);
  document.addEventListener("visibilitychange", function () { if (document.hidden) hush(); });
  window.ZZRead = { say: say, hush: hush, ok: !!synth };
})();
