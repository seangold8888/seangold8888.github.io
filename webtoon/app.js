// 「오늘도 우리 집」 화면: 목록(#) ↔ 회차 읽기(#ep=1).
(function () {
  "use strict";

  const { panelSVG, drawChar, defs, background } = window.WebtoonArt;
  const { CHARACTERS, EPISODES } = window.WebtoonData;
  const SERIES = window.SeriesTitle || "오늘도 우리 집"; // 공개판은 public/edition.js 에서 바꾼다
  const TAEO_WORDS = window.TaeoWords || [];
  const TAEO_SAYINGS = window.TaeoSayings || [];
  const JAEI_WORDS = window.JaeiWords || [];
  const JAEI_SAYINGS = window.JaeiSayings || [];
  const JAEI_BABY_LIKES = window.JaeiBabyLikes || [];
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

  // 읽음·좋아요는 이 기기에만 남는 편의 기록이다. 저장이 막혀도 화면은 그대로 동작한다.
  const STORE = "family-webtoon-v1";
  function load() {
    try {
      return JSON.parse(localStorage.getItem(STORE)) || {};
    } catch (e) {
      return {};
    }
  }
  function save(state) {
    try {
      localStorage.setItem(STORE, JSON.stringify(state));
    } catch (e) {
      /* 저장 불가: 무시 */
    }
  }
  let state = load();
  state.read = state.read || {};
  state.like = state.like || {};

  // ── 말풍선·효과음·내레이션 ──
  function overlay(panel) {
    const H = panel.h || 320;
    const px = (x) => `${(x / 400) * 100}%`;
    const py = (y) => `${(y / H) * 100}%`;
    // --d: 움직이는 화에서 나오는 순서(초). 내레이션 → 말풍선 차례로 → 효과음 → 아래 내레이션.
    const bubbles = panel.b || [];
    const bubD = (i) => 0.3 + i * 0.5;
    const afterBub = bubD(bubbles.length);
    let s = "";
    if (panel.n) s += `<div class="narr top" style="--d:0s">${esc(panel.n)}</div>`;
    if (panel.n2) s += `<div class="narr bottom" style="--d:${afterBub + 0.2}s">${esc(panel.n2)}</div>`;
    (panel.sfx || []).forEach((f, i) => {
      const style = `left:${px(f.x)};top:${py(f.y)};color:${f.c || "#ff6b6b"};transform:translate(-50%,-50%) rotate(${f.rot || 0}deg);font-size:${9 * (f.size || 1)}cqw;--d:${(panel.sh ? 0.58 : 0.45) + i * 0.25}s`;
      s += `<div class="sfx" style="${style}">${esc(f.t)}</div>`;
    });
    bubbles.forEach((b, i) => {
      const cls = ["bubble", b.k || "", b.tail ? `tail-${b.tail}` : ""].join(" ").trim();
      const w = b.w ? `max-width:${(b.w / 400) * 100}%;` : "";
      const v = b.v ? ` data-voice="${esc(b.v)}"` : "";
      s += `<div class="${cls}"${v} style="left:${px(b.x)};top:${py(b.y)};${w}--d:${bubD(i)}s">${esc(b.t)}</div>`;
    });
    return s;
  }

  function renderPanel(panel, i) {
    const alt = [panel.n, ...(panel.b || []).map((b) => b.t), panel.n2].filter(Boolean).join(" / ");
    return `<figure class="panel${panel.sh ? " sh" : ""}" data-i="${i}" aria-label="${esc(alt || "그림 컷")}" style="margin:0">${panelSVG(panel)}${overlay(panel)}</figure>`;
  }

  // ── 목록 ──
  // 등장인물 카드에는 아이가 그린 얼굴을 크게 그대로 보여 준다.
  function portrait(c) {
    const F = window.WebtoonArt.FACES[c.id];
    const h = 112;
    const w = (F.w / F.h) * h;
    return `<svg viewBox="0 0 120 150" aria-hidden="true"><circle cx="60" cy="78" r="56" fill="#fff4e4"/><image href="${window.WebtoonArt.faceSrc(c.id)}" x="${60 - w / 2}" y="${78 - h / 2}" width="${w}" height="${h}"/>${c.id === "taeo" ? `<g transform="translate(100 124) rotate(-15)"><circle r="13" fill="#ffe14d" stroke="#3d3a38" stroke-width="2"/><circle r="10" fill="#fff6a8"/><path d="M0 0 L9 0 M0 0 L4.5 7.8 M0 0 L-4.5 7.8 M0 0 L-9 0 M0 0 L-4.5 -7.8 M0 0 L4.5 -7.8" stroke="#ffe14d" stroke-width="1.4"/></g>` : ""}</svg>`;
  }

  function heroSVG() {
    const W = 400, H = 230;
    let s = defs() + background("sparkle:ffe3ee", W, H);
    s += `<rect x="0" y="${H - 40}" width="${W}" height="40" fill="#f5d8b4"/>`;
    // 재이 · 할머니 · 엄마 · 아빠 · 할아버지 · 태오 순서
    const row = [["jaei", 36, "happy", "wave"], ["halmeoni", 98, "smile", "stand"], ["eomma", 163, "happy", "stand"], ["appa", 232, "happy", "wave"], ["harabeoji", 300, "proud", "stand"], ["taeo", 362, "laugh", "cheer"]];
    for (const [c, x, e, p] of row) s += drawChar({ c, x, y: H - 16, e, p, s: c === "jaei" || c === "taeo" ? 0.82 : 0.72 });
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="재이, 할머니, 엄마, 아빠, 할아버지, 태오">${s}</svg>`;
  }

  function renderHome() {
    $("heroArt").innerHTML = heroSVG();
    $("cast").innerHTML = CHARACTERS.map(
      (c) => `<div class="cast-card">${portrait(c)}<div><div class="cast-name">${esc(c.name)}</div><div class="cast-tag">${esc(c.tag)}</div><p class="cast-line">${esc(c.line)}</p></div></div>`
    ).join("");
    $("wordCount").textContent = `지금까지 ${TAEO_WORDS.length}개`;
    $("taeoWords").innerHTML = TAEO_WORDS.map(wordCard).join("");
    $("taeoSayings").innerHTML = TAEO_SAYINGS.map((w) => `<li class="word saying"><span class="word-say">“${esc(w.say)}”</span><span class="word-what">${esc(w.when)}</span></li>`).join("");
    $("jaeiSayings").innerHTML = JAEI_SAYINGS.map((w) => `<li class="word saying jaei"><span class="word-say">“${esc(w.say)}”</span><span class="word-what">${esc(w.when)}</span></li>`).join("");
    $("jaeiWords").innerHTML = JAEI_WORDS.map((w) => wordCard(w, "jaei")).join("");
    const art = (window.KidArt || []).filter((a) => !(a.family && window.PublicEdition));
    $("artCount").textContent = `${art.length}장`;
    $("kidArt").innerHTML = art.map((a) => `<li class="kid-art ${a.who}"><div class="kid-frame"><img src="art/${esc(a.src)}.webp" alt="${esc(a.title)}" loading="lazy"></div><div class="kid-cap"><b>${a.who === "jaei" ? "재이" : "태오"} · ${esc(a.title)}</b><span>${esc(a.when)}</span></div></li>`).join("");
    $("jaeiBabyLikes").innerHTML = JAEI_BABY_LIKES.map((w) => `<li class="word saying jaei"><span class="word-say">${esc(w.say)}</span><span class="word-what">${esc(w.when)}</span></li>`).join("");
    // 에피소드 목록: 기본은 최신화부터. 버튼으로 1화부터 보기로 바꿀 수 있고, 고른 순서는 이 기기에 기억한다.
    const newestFirst = state.sort !== "old";
    const list = newestFirst ? EPISODES.slice().reverse() : EPISODES;
    $("epCount").textContent = `모두 ${EPISODES.length}화`;
    $("sortBtn").textContent = newestFirst ? "↕ 순서: 최신화부터" : "↕ 순서: 1화부터";
    // 이어 보기: 아직 안 읽은 화 중 가장 앞의 화. 다 읽었으면 최신화.
    const unread = EPISODES.find((ep) => !state.read[ep.id]);
    const readAny = EPISODES.some((ep) => state.read[ep.id]);
    const target = unread || EPISODES[EPISODES.length - 1];
    $("continueBtn").setAttribute("href", `#ep=${target.id}`);
    $("continueBtn").textContent = !readAny ? "▶ 첫 화 보기" : unread ? `▶ ${target.id}화 이어 보기` : `▶ 최신 ${target.id}화 다시 보기`;
    $("episodeList").innerHTML = list.map((ep) => {
      const cover = ep.panels[ep.cover || 0];
      const chips = (ep.motion ? `<span class="chip motion">🎬 움직여요</span>` : "") + (state.read[ep.id] ? `<span class="chip">✔ 읽음</span>` : "") + (state.like[ep.id] ? `<span class="chip like">♥</span>` : "");
      return `<li><a class="ep-card" href="#ep=${ep.id}"><div class="ep-thumb">${panelSVG({ ...cover })}</div><div class="ep-info"><div class="ep-no">${ep.id}화 ${chips}</div><div class="ep-title">${esc(ep.title)}</div><p class="ep-sum">${esc(ep.summary)}</p></div></a></li>`;
    }).join("");
    document.querySelectorAll(".ep-thumb svg").forEach((svg) => svg.setAttribute("preserveAspectRatio", "xMidYMid slice"));
  }

  function wordCard(w, who) {
    return `<li class="word${who ? ` ${who}` : ""}"><span class="word-say">${esc(w.say)}</span><span class="word-real">= ${esc(w.real)}</span><span class="word-what">${esc(w.what)}</span></li>`;
  }

  // ── 읽기 ──
  let observer = null;
  function renderEpisode(ep) {
    const idx = EPISODES.indexOf(ep);
    const prev = EPISODES[idx - 1];
    const next = EPISODES[idx + 1];
    const motionBar = ep.motion
      ? `<div class="motion-bar"><span class="chip motion">🎬 움직이는 화 · 컷을 누르면 다시 움직여요</span><button class="btn" id="soundBtn" type="button" aria-pressed="${!!state.sound}">${state.sound ? "🔊 소리 켜짐" : "🔈 소리 켜기"}</button></div>`
      : "";
    $("epHead").innerHTML = `<div class="ep-num">${ep.id}화</div><h1>${esc(ep.title)}</h1><p>${esc(ep.summary)}</p>${motionBar}<div class="hint">▼ 아래로 내려 읽어요</div>`;
    $("strip").innerHTML = ep.panels.map(renderPanel).join("");
    $("strip").classList.toggle("motion", !!ep.motion);
    if (ep.motion) setupMotion();
    const liked = !!state.like[ep.id];
    $("epEnd").innerHTML =
      `<div class="lesson"><div class="label">오늘의 한 줄</div><div class="text">${esc(ep.lesson)}</div></div>` +
      `<div class="talk"><div class="label">💬 가족과 이야기해 봐요</div><div class="text">${esc(ep.talk)}</div></div>` +
      (TAEO_WORDS.length ? `<div class="today-word"><div class="label">📖 오늘의 태오어</div><ul class="words">${wordCard(TAEO_WORDS[(ep.id * 7) % TAEO_WORDS.length])}</ul></div>` : "") +
      `<div class="actions"><button class="btn like" id="likeBtn" type="button" aria-pressed="${liked}">${liked ? "♥ 좋아요" : "♡ 좋아요"}</button></div>` +
      `<div class="actions">` +
      (prev ? `<a class="btn" href="#ep=${prev.id}">◀ ${prev.id}화</a>` : "") +
      `<a class="btn" href="#">목록</a>` +
      (next ? `<a class="btn primary" href="#ep=${next.id}">${next.id}화 보기 ▶</a>` : `<span class="btn" aria-disabled="true">다음 화는 곧 찾아와요!</span>`) +
      `</div>`;
    $("likeBtn").addEventListener("click", (e) => {
      state.like[ep.id] = !state.like[ep.id];
      save(state);
      e.currentTarget.setAttribute("aria-pressed", String(!!state.like[ep.id]));
      e.currentTarget.textContent = state.like[ep.id] ? "♥ 좋아요" : "♡ 좋아요";
    });

    fitBubbles();
    if (observer) observer.disconnect();
    const panels = document.querySelectorAll(".panel");
    if ("IntersectionObserver" in window) {
      observer = new IntersectionObserver(
        (entries) => {
          for (const en of entries) {
            if (en.isIntersecting) {
              en.target.classList.add("in");
              observer.unobserve(en.target);
            }
          }
        },
        { rootMargin: "0px 0px -8% 0px" }
      );
      panels.forEach((p) => observer.observe(p));
    } else {
      panels.forEach((p) => p.classList.add("in"));
    }
  }

  // ── 움직이는 화 ──
  // 컷이 화면에 들어올 때마다(.play) 움직이고, 컷을 누르면 처음부터 다시 움직인다.
  let motionObserver = null;
  function play(panel) {
    panel.classList.remove("play");
    void panel.offsetWidth; // 애니메이션을 처음부터 다시 시작하게 한다
    panel.classList.add("play");
    if (state.sound) playSounds(panel);
  }
  function setupMotion() {
    const btn = $("soundBtn");
    btn.addEventListener("click", () => {
      state.sound = !state.sound;
      save(state);
      btn.setAttribute("aria-pressed", String(state.sound));
      btn.textContent = state.sound ? "🔊 소리 켜짐" : "🔈 소리 켜기";
      if (state.sound) sfx.unlock();
    });
    const panels = document.querySelectorAll(".strip.motion .panel");
    panels.forEach((p) => p.addEventListener("click", () => play(p)));
    if (motionObserver) motionObserver.disconnect();
    if (!("IntersectionObserver" in window)) return;
    motionObserver = new IntersectionObserver(
      (entries) => {
        for (const en of entries) {
          if (en.isIntersecting) play(en.target);
          else en.target.classList.remove("play");
        }
      },
      { threshold: 0.45 }
    );
    panels.forEach((p) => motionObserver.observe(p));
  }

  // 소리: 파일 없이 브라우저에서 바로 만드는 짧은 효과음. 기본은 꺼짐, 버튼을 눌러야 켜진다.
  const sfx = (() => {
    let ctx = null;
    const ac = () => {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
      }
      if (ctx.state === "suspended") ctx.resume();
      return ctx;
    };
    function tone(type, f0, f1, dur, vol, at) {
      const c = ac();
      if (!c) return;
      const t = c.currentTime + (at || 0);
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f0, t);
      o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(c.destination);
      o.start(t);
      o.stop(t + dur + 0.02);
    }
    return {
      unlock: () => ac(),
      pop: (at) => tone("sine", 520, 1250, 0.12, 0.18, at),
      thud: (at) => { tone("sine", 150, 42, 0.32, 0.5, at); tone("triangle", 90, 40, 0.2, 0.25, at); },
      boing: (at) => tone("triangle", 260, 520, 0.16, 0.12, at),
      whoosh: (at) => tone("sawtooth", 900, 200, 0.22, 0.05, at),
    };
  })();
  const voices = [];
  function stopVoices() {
    while (voices.length) {
      const a = voices.pop();
      a.pause();
    }
  }
  function playSounds(panel) {
    stopVoices();
    const d = (el) => parseFloat(getComputedStyle(el).getPropertyValue("--d")) || 0;
    // 말풍선에 v(녹음 파일 이름)가 있으면 뿅 소리 대신 그 목소리를 말풍선이 나올 때 틀어 준다. 파일은 voices/ 에 둔다.
    panel.querySelectorAll(".bubble").forEach((b) => {
      if (!b.dataset.voice) return sfx.pop(d(b));
      const a = new Audio(`voices/${b.dataset.voice}`);
      voices.push(a);
      setTimeout(() => a.play().catch(() => {}), d(b) * 1000);
    });
    panel.querySelectorAll("[data-m]").forEach((g) => {
      const m = g.dataset.m;
      if (m === "stomp") { sfx.thud(0.58); sfx.thud(1.38); }
      else if (m === "stompdance") { sfx.thud(0.58); for (let i = 0; i < 6; i++) sfx.boing(0.9 + i * 0.4); }
      else if (m === "wiggle" || m === "dance" || m === "dance2") { for (let i = 0; i < 6; i++) sfx.boing(0.3 + i * 0.4); }
      else if (m === "drop") sfx.whoosh(0.15);
    });
  }

  // 말풍선이 컷 밖으로 삐져나가면 안쪽으로 밀어 넣는다(글꼴·화면 폭에 따라 크기가 달라진다).
  function fitBubbles() {
    document.querySelectorAll(".panel").forEach((panel) => {
      const box = panel.getBoundingClientRect();
      const pad = Math.max(4, box.width * 0.015);
      panel.querySelectorAll(".bubble").forEach((el) => {
        el.style.marginLeft = "0px";
        el.style.marginTop = "0px";
        const r = el.getBoundingClientRect();
        let dx = 0;
        let dy = 0;
        if (r.left < box.left + pad) dx = box.left + pad - r.left;
        else if (r.right > box.right - pad) dx = box.right - pad - r.right;
        if (r.top < box.top + pad) dy = box.top + pad - r.top;
        else if (r.bottom > box.bottom - pad) dy = box.bottom - pad - r.bottom;
        el.style.marginLeft = `${dx}px`;
        el.style.marginTop = `${dy}px`;
      });
    });
  }

  function markReadIfDone(ep) {
    if (!ep || state.read[ep.id]) return;
    const end = $("epEnd").getBoundingClientRect();
    if (end.top < window.innerHeight) {
      state.read[ep.id] = true;
      save(state);
    }
  }

  // ── 라우팅 ──
  let current = null;
  function route() {
    const m = /ep=(\d+)/.exec(location.hash);
    const ep = m && EPISODES.find((e) => e.id === Number(m[1]));
    current = ep || null;
    $("home").hidden = !!ep;
    $("reader").hidden = !ep;
    if (ep) {
      renderEpisode(ep);
      $("topTitle").textContent = `${ep.id}화 · ${ep.title}`;
      $("backLink").textContent = "◀ 목록";
      $("backLink").setAttribute("href", "#");
      document.title = `${ep.id}화 ${ep.title} — ${SERIES}`;
    } else {
      renderHome();
      $("topTitle").textContent = SERIES;
      $("backLink").textContent = "◀ PLAYGROUND";
      $("backLink").setAttribute("href", "../game/");
      document.title = SERIES;
    }
    window.scrollTo(0, 0);
    onScroll();
  }

  function onScroll() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? window.scrollY / max : 0;
    $("progressBar").style.width = current ? `${Math.round(ratio * 100)}%` : "0";
    $("toTop").hidden = window.scrollY < 600;
    markReadIfDone(current);
  }

  $("sortBtn").addEventListener("click", () => {
    state.sort = state.sort === "old" ? "new" : "old";
    save(state);
    renderHome();
  });
  // 바로 가기: 주소의 # 은 회차 이동에 쓰므로 링크 대신 버튼으로 해당 구역까지 스크롤한다.
  document.querySelectorAll(".jump [data-jump]").forEach((b) =>
    b.addEventListener("click", () => document.getElementById(b.dataset.jump).scrollIntoView({ behavior: "smooth", block: "start" }))
  );
  $("toTop").addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("hashchange", route);
  let fitTimer = 0;
  window.addEventListener("resize", () => {
    clearTimeout(fitTimer);
    fitTimer = setTimeout(() => current && fitBubbles(), 120);
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => current && fitBubbles());
  route();

  // 모험 상자의 오프라인 저장(sw.js)을 같이 쓴다.
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    const scope = new URL("../", location.href).href;
    navigator.serviceWorker
      .getRegistration(scope)
      .then((r) => r || navigator.serviceWorker.register(new URL("../sw.js", location.href), { scope }))
      .catch(() => {});
  }
})();
