/* 왜 그럴까? 수업 공통 도구. 수업 파일(wNN.js)은 WhyKit.start({week, voice}) 로 받아 쓴다.
   화면 뼈대는 wNN.html 의 #whyMsg #whyEq #whyStage #whyActions #whyScene #whyDots #whyHear.
   기록은 weeks.js 의 why_progress_v1 에만 남긴다. */
(function () {
  "use strict";
  window.WhyKit = { start: function (cfg) {
    const $ = function (id) { return document.getElementById(id); };
    const eq = $("whyEq"), msg = $("whyMsg"), stage = $("whyStage"), actions = $("whyActions"), scene = $("whyScene"), dots = $("whyDots").children;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const DOG = { sit: "../assets/friends/dough-v1.webp", point: "art/dough-point.webp", think: "art/dough-think.webp", cheer: "art/dough-cheer.webp" };
    const RON = { sit: "../assets/friends/ronnie-v1.webp", run: "art/ronnie-run.webp", cheer: "art/ronnie-cheer.webp" };
    /* 소리: 내레이션은 한 번에 하나, 효과음은 겹쳐도 된다. 효과음 이름은 assets/sfx 의 파일 이름 */
    const sfxCache = {};
    function sfx(name, vol) {
      try {
        const a = (sfxCache[name] || (sfxCache[name] = new Audio("../../assets/sfx/" + name + ".mp3"))).cloneNode();
        a.volume = vol == null ? 0.7 : vol; const p = a.play(); if (p && p.catch) p.catch(function () {});
      } catch (e) {}
    }
    let voice = null, lastVoice = "";
    function speak(name) {
      lastVoice = name;
      try {
        if (voice) { voice.pause(); }
        voice = new Audio((cfg.voice || "voice/") + name + ".mp3"); const p = voice.play(); if (p && p.catch) p.catch(function () {});
        document.dispatchEvent(new CustomEvent("why-voice", { detail: voice }));   // 배경 음악 줄이기(game.js)
      } catch (e) {}
    }
    $("whyHear").addEventListener("click", function () { if (lastVoice) speak(lastVoice); });
    function wait(ms) { return new Promise(function (r) { setTimeout(r, calm ? Math.min(ms, 60) : ms); }); }
    function el(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
    function img(src, cls, alt) { const i = el("img", cls); i.src = src; i.alt = alt || ""; i.draggable = false; return i; }
    // 화면 글 한 줄 + (있으면) 그 줄의 내레이션
    function say(text, voiceName) { msg.textContent = text; if (voiceName) speak(voiceName); }
    // 숫자 뒤 조사: 받침 있는 수(0·1·3·6·7·8)와 없는 수(2·4·5·9)
    function josa(n, withFinal, without) { return n + ([0, 1, 3, 6, 7, 8].indexOf(n % 10) >= 0 ? withFinal : without); }
    // 식 한 줄. 조각은 "글" 또는 ["글", "moved"|"ten"|"big"]
    function setEq(parts) {
      eq.textContent = "";
      parts.forEach(function (p) { eq.appendChild(typeof p === "string" ? el("span", "", p) : el("span", p[1], p[0])); });
    }
    // 새 단추는 생긴 뒤 0.6초 동안 누름을 받지 않는다(움직임 줄임 화면은 예외. 앞 단추를 여러 번 톡톡 누를 때 다음 단추가 딸려 눌리는 것을 막는다).
    // 그 사이에 또 누르면 아직 앞 단추를 누르던 손이므로 0.6초를 다시 센다. 아무리 눌러도 1.8초 뒤에는 받는다
    function button(label, cls, fn) {
      const b = el("button", "why-btn" + (cls ? " " + cls : ""), label), born = Date.now(); let until = born + 600; b.type = "button";
      b.addEventListener("click", function () { const now = Date.now(); if (!calm && now < until) { until = Math.min(now + 600, born + 1800); return; } sfx("g_btn", 0.6); fn(); if (b.disabled && b.isConnected && (at === 1 || at === 2)) miss[at - 1]++; });   // 누른 뒤 꺼진 단추 = 다시 고른 것
      actions.appendChild(b); return b;
    }
    // 무대를 비우고 수업 순서 표시를 step(0~3, 시작 화면은 -1)으로 맞춘다
    let at = -1; const miss = [0, 0];   // 눈으로·견주기에서 다시 고른 횟수(다시 만날 날을 정할 때만 쓴다)
    function clear(step) {
      at = step;
      stage.textContent = ""; stage.className = "why-stage"; actions.textContent = ""; eq.textContent = "";
      for (let i = 0; i < dots.length; i++) dots[i].className = i < step ? "done" : (i === step ? "on" : "");
    }
    // 그림 조각이 사방으로 튄다(깨닫는 순간·정답). srcs 를 안 주면 쿠키 두 가지
    function burst(target, count, srcs) {
      if (calm) return;
      srcs = srcs || ["art/cookie-bone.webp", "art/cookie-heart.webp"];
      const s = scene.getBoundingClientRect(), t = target.getBoundingClientRect();
      for (let i = 0; i < count; i++) {
        const b = img(srcs[i % srcs.length], "why-bit"), ang = Math.PI * 2 * i / count + Math.random() * 0.5, far = 110 + Math.random() * 120;
        b.style.left = (t.left - s.left - scene.clientLeft + t.width / 2 - 17) + "px"; b.style.top = (t.top - s.top - scene.clientTop + t.height / 2 - 17) + "px";
        b.style.setProperty("--dx", Math.cos(ang) * far + "px"); b.style.setProperty("--dy", (Math.sin(ang) * far - 60) + "px"); b.style.setProperty("--rot", (Math.random() * 540 - 270) + "deg");
        scene.appendChild(b); setTimeout(function () { b.remove(); }, 1050);
      }
    }
    function finish() { document.dispatchEvent(new CustomEvent("why-clear")); if (/[?&]demo=1/.test(location.search)) return;   /* 소개 페이지 맛보기는 기록하지 않는다 */ try { if (window.WhyWeeks) window.WhyWeeks.finish(cfg.week, miss.slice()); } catch (e) {} miss[0] = miss[1] = 0; }
    return { eq: eq, msg: msg, stage: stage, actions: actions, scene: scene, calm: calm, DOG: DOG, RON: RON, sfx: sfx, speak: speak, wait: wait, el: el, img: img, say: say, josa: josa, setEq: setEq, button: button, clear: clear, burst: burst, finish: finish };
  } };
})();
