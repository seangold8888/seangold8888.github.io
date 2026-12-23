// Spell Towers — 화려한 효과용 부품: 입자 풀(그림)과 겹소리(Web Audio 합성). 게임 규칙과는 무관하다(보이는 것·들리는 것만).
// 입자는 화면 논리 좌표(main.js 의 SX/SY 결과, 회전 화면도 이미 반영된 좌표)에 산다. 그릴 때 main 이 (k, ox, oy) 를 넘긴다.
// 성능: 입자는 미리 잡아 둔 Float32Array 에 담고(프레임마다 새 객체 없음), 죽은 것은 맨 끝 것과 바꿔 지운다.
//       상한(cap)을 넘는 새 입자는 버린다. shadowBlur·filter 는 쓰지 않는다.
const TAU = Math.PI * 2;

// 입자 종류
export const P_GLOW = 0, P_STREAK = 1, P_SPIN = 2, P_RING = 3, P_GEM = 4;

export function createParticles(cap) {
  const N = cap;
  const x = new Float32Array(N), y = new Float32Array(N), vx = new Float32Array(N), vy = new Float32Array(N);
  const g = new Float32Array(N), drag = new Float32Array(N), t = new Float32Array(N), life = new Float32Array(N);
  const s0 = new Float32Array(N), s1 = new Float32Array(N), rot = new Float32Array(N), vr = new Float32Array(N);
  const tx = new Float32Array(N), ty = new Float32Array(N), a0 = new Float32Array(N);
  const type = new Uint8Array(N), tex = new Uint8Array(N), add = new Uint8Array(N);
  const texList = [];               // 캔버스(그림) 또는 색 문자열(선·고리)
  let n = 0;
  const api = {
    cap: N, get count() { return n; },
    arrived: 0,                     // 수정 입자가 HUD 에 닿은 수(main 이 읽고 0 으로)
    reg(item) { texList.push(item); return texList.length - 1; },
    clear() { n = 0; },
    // 하나 만들기. 자리가 없으면 -1
    add(ty_, tex_, px, py, pvx, pvy, plife, ps0, ps1, pg = 0, pdrag = 0, padd = 0, prot = 0, pvr = 0, palpha = 1) {
      if (n >= N) return -1;
      const i = n++;
      type[i] = ty_; tex[i] = tex_; x[i] = px; y[i] = py; vx[i] = pvx; vy[i] = pvy; life[i] = plife; t[i] = 0;
      s0[i] = ps0; s1[i] = ps1; g[i] = pg; drag[i] = pdrag; add[i] = padd; rot[i] = prot; vr[i] = pvr; a0[i] = palpha;
      return i;
    },
    target(i, px, py) { if (i >= 0) { tx[i] = px; ty[i] = py; } },
    update(dt) {
      let i = 0;
      while (i < n) {
        t[i] += dt;
        if (t[i] >= life[i]) {
          if (type[i] === P_GEM) api.arrived++;
          n--; if (i !== n) copy(n, i); continue;
        }
        if (type[i] === P_GEM) {
          // 처음 0.28초는 튀어 나가고(속도·감속), 그다음 HUD 로 빨려 간다
          const k = t[i] / life[i];
          if (k < 0.3) { const d = Math.max(0, 1 - drag[i] * dt); vx[i] *= d; vy[i] *= d; x[i] += vx[i] * dt; y[i] += vy[i] * dt; }
          else { const q = (k - 0.3) / 0.7, e = q * q * 0.35 + 0.08; x[i] += (tx[i] - x[i]) * Math.min(1, e * 60 * dt * (1 + q * 3)); y[i] += (ty[i] - y[i]) * Math.min(1, e * 60 * dt * (1 + q * 3)); }
          rot[i] += vr[i] * dt;
        } else {
          if (drag[i]) { const d = Math.max(0, 1 - drag[i] * dt); vx[i] *= d; vy[i] *= d; }
          vy[i] += g[i] * dt; x[i] += vx[i] * dt; y[i] += vy[i] * dt; rot[i] += vr[i] * dt;
        }
        i++;
      }
    },
    // lite: 품질이 낮을 때 lighter 겹칠을 빼고 한 번에(빛 입자도 보통으로) 그린다
    draw(ctx, k, ox, oy, lite = false) {
      if (!n) return;
      if (lite) { pass(ctx, k, ox, oy, -1); ctx.globalAlpha = 1; ctx.setTransform(k, 0, 0, k, ox, oy); return; }
      pass(ctx, k, ox, oy, 0);
      ctx.globalCompositeOperation = "lighter";
      pass(ctx, k, ox, oy, 1);
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1; ctx.setTransform(k, 0, 0, k, ox, oy);
    },
  };
  // 빛줄 그림: 색 문자열마다 한 번(꼬리는 투명 → 색 → 머리는 흰빛, 위아래 가장자리는 부드럽게)
  const streaks = new Map();
  function streakOf(ti) {
    let c = streaks.get(ti);
    if (!c) {
      const col = texList[ti]; c = document.createElement("canvas"); c.width = 64; c.height = 16;
      const x2 = c.getContext("2d"), gr = x2.createLinearGradient(0, 0, 64, 0);
      gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.55, col); gr.addColorStop(0.9, "#ffffff"); gr.addColorStop(1, "rgba(255,255,255,0.6)");
      x2.fillStyle = gr; x2.beginPath(); x2.ellipse(32, 8, 31, 6.5, 0, 0, TAU); x2.fill();
      x2.globalCompositeOperation = "destination-in"; const vg = x2.createLinearGradient(0, 0, 0, 16);
      vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(0.5, "rgba(0,0,0,1)"); vg.addColorStop(1, "rgba(0,0,0,0)"); x2.fillStyle = vg; x2.fillRect(0, 0, 64, 16);
      streaks.set(ti, c);
    }
    return c;
  }
  function copy(a, b) {
    x[b] = x[a]; y[b] = y[a]; vx[b] = vx[a]; vy[b] = vy[a]; g[b] = g[a]; drag[b] = drag[a]; t[b] = t[a]; life[b] = life[a];
    s0[b] = s0[a]; s1[b] = s1[a]; rot[b] = rot[a]; vr[b] = vr[a]; tx[b] = tx[a]; ty[b] = ty[a]; a0[b] = a0[a];
    type[b] = type[a]; tex[b] = tex[a]; add[b] = add[a];
  }
  function pass(ctx, k, ox, oy, addPass) {
    ctx.setTransform(k, 0, 0, k, ox, oy);
    ctx.lineCap = "round";
    let rotTf = false;            // 도는 그림이 변환을 바꿨으면 다음 보통 입자 앞에서만 되돌린다
    for (let i = 0; i < n; i++) {
      if (addPass >= 0 && add[i] !== addPass) continue;
      const q = t[i] / life[i], tp = type[i];
      // 나타날 때 아주 짧게 커지고, 끝으로 갈수록 흐려진다
      const alpha = a0[i] * (q < 0.08 ? q / 0.08 : 1 - (q - 0.08) / 0.92);
      if (alpha <= 0.01) continue;
      ctx.globalAlpha = alpha > 1 ? 1 : alpha;
      if (rotTf && (tp === P_GLOW || tp === P_RING)) { ctx.setTransform(k, 0, 0, k, ox, oy); rotTf = false; }
      if (tp === P_GLOW) {
        const e = 1 - (1 - q) * (1 - q), s = s0[i] + (s1[i] - s0[i]) * e, im = texList[tex[i]];
        ctx.drawImage(im, x[i] - s / 2, y[i] - s / 2, s, s);
      } else if (tp === P_STREAK) {
        // 속도 방향의 빛줄: 미리 그린 캡슐 그림을 늘려 붙인다(선 그리기보다 싸다). s0 = 굵기, s1 = 길이 배수
        const len = s1[i] * (1 - q * 0.6), sp = Math.hypot(vx[i], vy[i]) || 1, L = Math.max(4, sp * len), w = Math.max(1.5, s0[i] * (1 - q * 0.6) * 1.8);
        const c = vx[i] / sp * k, sn = vy[i] / sp * k;
        ctx.setTransform(c, sn, -sn, c, ox + x[i] * k, oy + y[i] * k);
        ctx.drawImage(streakOf(tex[i]), -L, -w / 2, L + w * 0.5, w);
        rotTf = true;
      } else if (tp === P_RING) {
        const e = 1 - (1 - q) * (1 - q) * (1 - q), r = s0[i] + (s1[i] - s0[i]) * e;
        ctx.strokeStyle = texList[tex[i]]; ctx.lineWidth = Math.max(1, vr[i] * (1 - q));
        ctx.beginPath(); ctx.arc(x[i], y[i], r, 0, TAU); ctx.stroke();
      } else {
        // 도는 그림(별·색종이·얼음 조각·수정)
        const s = s0[i] + (s1[i] - s0[i]) * q, c = Math.cos(rot[i]) * k, sn = Math.sin(rot[i]) * k;
        ctx.setTransform(c, sn, -sn, c, ox + x[i] * k, oy + y[i] * k);
        ctx.drawImage(texList[tex[i]], -s / 2, -s / 2, s, s);
        rotTf = true;
      }
    }
  }
  return api;
}

/* ---------- 소리: 전부 녹음 파일 ----------
   getAc() 가 null 이면(소리 끔·오디오 없음) 아무것도 안 한다. 모든 소리는 압축기 하나를 거쳐 너무 커지지 않게.
   무기 소리(samples)는 종류마다 여러 개 중 무작위, 나머지는 공용 소리(assets/sfx, kit.js). */
const KIT_NAMES = ["boombig", "thud", "combo", "levelup", "winbig", "storm", "blast", "charge", "golden", "sparkle", "carddraw", "tap", "gem",
  "owl", "stamp", "unlock", "no", "whiff", "warn", "bossin", "win", "note_box",
  "cheer", "medal", "fanfare", "lose", "tick", "poke"];
export function createSynth(getAc, samples = null) {
  let bus = null, busAc = null;
  const kit = typeof window !== "undefined" && window.GameSfx ? window.GameSfx.create({ ctx: () => busAc, out: () => bus, names: KIT_NAMES }) : null;
  // 12-08 대표님 "무기 사운드가 1차원적": 녹음된 효과음(CC0, sfx/). 쏠 때마다 무작위 한 개, 높낮이 ±6%.
  // samples = { base: "sfx/", map: { fire: ["fire1.mp3", ...] } } — 소리 켜질 때 한 번 읽는다.
  const SMP = {};
  function loadSamples(a) {
    if (kit) kit.load();
    if (!samples) return;
    for (const [k, files] of Object.entries(samples.map)) { SMP[k] = []; files.forEach(f => fetch(samples.base + f).then(r => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
      .then(buf => new Promise((ok, no) => { const pr = a.decodeAudioData(buf, ok, no); if (pr && pr.catch) pr.catch(no); })).then(b => SMP[k].push(b)).catch(() => {})); }
  }
  function smp(k, vol = 1, rate = 1, delay = 0) {
    const a = out(), L = SMP[k]; if (!a || !L || !L.length) return false;
    const s = a.createBufferSource(), g = a.createGain(); s.buffer = L[Math.floor(Math.random() * L.length)];
    s.playbackRate.value = rate * (0.94 + Math.random() * 0.12); g.gain.value = vol; s.connect(g); g.connect(bus); s.start(a.currentTime + delay);
    return true;
  }
  function out() {
    const a = getAc(); if (!a) return null;
    if (busAc !== a) {
      busAc = a;
      const comp = a.createDynamicsCompressor();
      comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 5; comp.attack.value = 0.003; comp.release.value = 0.2;
      const master = a.createGain(); master.gain.value = 0.9;
      master.connect(comp); comp.connect(a.destination); bus = master;
      loadSamples(a);
    }
    return a;
  }
  function play(name, vol = 0.4, o = {}) { if (out() && kit) kit.play(name, { vol, ...o }); }
  const L = lv => 0.6 + lv * 0.14;       // 단계가 오르면 커진다
  const S = {
    play,
    fire(lv, br) { smp("fire", 0.45 * L(lv), br === "b" ? 0.86 : 1); },
    fireHit(lv, big) { smp("fhit", (big ? 0.5 : 0.25) * L(lv), big ? 1 : 1.2); },
    ice(lv) { smp("ice", 0.44 * L(lv)); },
    freeze() { smp("freeze", 0.5); },
    bolt(lv, br) { smp("bolt", 0.43 * L(lv), br === "b" ? 0.82 : 1); },
    wind(lv) { smp("wind", 0.47 * L(lv)); },
    light(lv, br) { smp("light", 0.47 * L(lv), br === "b" ? 0.85 : 1); },
    // 비눗방울 퐁 — 연속일수록 음이 올라간다
    pop(step) { smp("pop", 0.4, Math.pow(1.04, Math.min(14, step))); },
    multi(n) { play("combo", 0.42, { rate: 1 + Math.min(5, n) * 0.04 }); play("thud", 0.3); },
    levelUp(lv, evo) { play(evo ? "winbig" : "levelup", evo ? 0.4 : 0.45); play("thud", 0.25); },
    bossPhase() { play("boombig", 0.5); play("storm", 0.35, { dur: 0.8 }); },
    bossDown() { [0, 0.25, 0.5, 0.8].forEach((d, i) => play("boombig", 0.5, { at: d, rate: 1.1 - i * 0.08 })); play("winbig", 0.45, { at: 0.9 }); },
    // 대마법: 끌어올림(0~0.5초) → 쾅 → 반짝 꼬리
    stinger(big = true, hit = 0.5) {
      play("charge", 0.28, { dur: hit + 0.1 });
      if (!smp("blast", big ? 0.75 : 0.45, big ? 0.9 : 1.1, hit)) play("blast", big ? 0.6 : 0.4, { at: hit });
      play("boombig", big ? 0.4 : 0.25, { at: hit });
      play(big ? "golden" : "sparkle", 0.35, { at: hit + 0.12 });
    },
    comet(i) { play("sparkle", 0.12, { rate: 1.1 + (i % 8) * 0.06, dur: 0.25 }); },
    cardFly() { play("carddraw", 0.4); },
    gemTing(rate = 1) { play("gem", 0.16, { rate: 1.1 * rate, dur: 0.2 }); },
    tap() { play("tap", 0.25); },
  };
  return S;
}

/* ---------- 배경음악 ----------
   songs = { 이름: { url, len, vol } }. 파일 앞뒤 0.15초는 이음매용 여분이라 0.15초부터 len 초만 되풀이한다.
   main 이 매 프레임 set() 으로 "지금은 이 곡·이 크기·이 속도"만 알려 준다(바뀐 것이 없으면 아무 일도 안 함). 아직 못 받은 곡은 받는 대로 시작. */
export function createMusic(songs) {
  const buf = {}, ask = {};
  let cur = null, key = "";
  const load = (a, n) => { if (ask[n]) return; ask[n] = fetch(songs[n].url).then(r => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
    .then(b => new Promise((ok, no) => a.decodeAudioData(b, ok, no))).then(b => { buf[n] = b; }).catch(() => { setTimeout(() => { ask[n] = null; }, 5000); }); };
  const to = (p, v, a, sec) => { const t = a.currentTime; p.cancelScheduledValues(t); p.setTargetAtTime(v, t, sec / 3); };
  return {
    set(a, name, vol = 0, rate = 1, sec = 0.4) {
      const k = name + "/" + vol + "/" + rate; if (k === key) return;
      if (name) for (const n in songs) load(a, n);
      if (cur && cur.name !== name) { to(cur.g.gain, 0, a, sec); cur.src.stop(a.currentTime + sec * 2); cur = null; }
      if (name && !cur) {
        if (!buf[name]) return;                 // 받는 중: 다음 프레임에 다시
        const src = a.createBufferSource(), g = a.createGain();
        src.buffer = buf[name]; src.loop = true; src.loopStart = 0.15; src.loopEnd = 0.15 + songs[name].len; src.playbackRate.value = rate;
        g.gain.value = 0; src.connect(g); g.connect(a.destination); src.start(0, 0.15); cur = { name, src, g };
      }
      if (cur) { to(cur.g.gain, vol * songs[name].vol, a, sec); to(cur.src.playbackRate, rate, a, 0.4); }
      key = k;
    },
    hush(a) { if (cur) { to(cur.g.gain, 0, a, 0.1); key = ""; } },     // 화면이 가려졌을 때. 돌아오면 set() 이 되살린다
    state: () => (cur ? { name: cur.name, gain: +cur.g.gain.value.toFixed(3), rate: +cur.src.playbackRate.value.toFixed(3), key } : null),
  };
}
