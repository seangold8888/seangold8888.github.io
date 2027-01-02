// 「오늘도 우리 집」 그림 엔진.
// 캐릭터 얼굴은 아이가 연필로 그린 가족 얼굴 그림(재이·할머니·엄마·아빠·할아버지·태오)을 오려 낸 그림(faces/*.webp)을
// 고치지 않고 그대로 쓴다(재이만 머리 위 동그라미를 상징인 얇은 베이지 머리띠로 바꿨다: tools/jaei-headband.py, 원본은 faces/jaei-drawing.webp). 표정은 그림 위를 덧칠하지 않고 얼굴 둘레의 만화 기호(눈물·땀·볼터치·하트 등)로만 보탠다.
// 몸·소품·배경은 SVG 로 그리고, 몸에는 연필 느낌으로 선을 살짝 흔드는 필터를 건다.
// 옷 색은 모험 상자의 가족 봉제인형(math/assets/jaei-family-v4.webp)과 맞췄다.
(function (root) {
  "use strict";

  const INK = "#3d3a38";
  const SKIN = "#f8dcc6";
  const EYE = "#2a1e1a";

  const r1 = (v) => Math.round(v * 10) / 10;

  // ───────────────────────── 얼굴 (아이 그림) ─────────────────────────
  // w·h: 그림 크기(px). ax·ay: 목이 붙는 점(턱 아래). eyes·mouth: 눈물·볼터치를 둘 자리(그림 좌표).
  // H: 화면에서의 얼굴 높이(몸 좌표). 그림마다 기울기와 모양이 달라서 목 위치를 따로 적었다.
  const FACE_DIR = "faces/";
  const FACES = {
    jaei: { v: 2, w: 370, h: 420, ax: 140, ay: 404, H: 118, eyes: [[103, 225], [208, 228]], mouth: [130, 332] },
    halmeoni: { w: 385, h: 420, ax: 170, ay: 406, H: 110, eyes: [[106, 211], [284, 211]], mouth: [154, 340] },
    eomma: { w: 306, h: 420, ax: 130, ay: 403, H: 112, eyes: [[106, 235], [223, 247]], mouth: [137, 330] },
    appa: { w: 420, h: 365, ax: 192, ay: 354, H: 104, eyes: [[129, 222], [314, 211]], mouth: [211, 313] },
    harabeoji: { w: 420, h: 406, ax: 172, ay: 396, H: 106, eyes: [[174, 218], [313, 211]], mouth: [234, 323] },
    taeo: { w: 420, h: 352, ax: 184, ay: 342, H: 104, eyes: [[131, 209], [296, 201]], mouth: [190, 310] },
  };

  // 얼굴 그림을 바꾸면 v 를 올린다(기기에 남은 옛 그림 대신 새 그림을 받게). style.css 와 sw.js 의 ?v= 도 같이.
  const faceSrc = (id) => `${FACE_DIR}${id}.webp${FACES[id].v ? `?v=${FACES[id].v}` : ""}`;

  function miniFace(id, x, y, h) {
    const F = FACES[id];
    const w = (F.w / F.h) * h;
    return `<image href="${faceSrc(id)}" x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}"/>`;
  }

  function sweat(x, y, u = 1) {
    return `<path d="M${x} ${y} q${-6 * u} ${10 * u} 0 ${13 * u} q${6 * u} ${-3 * u} 0 ${-13 * u}Z" fill="#9fdcff" stroke="#3a6f99" stroke-width="${1.3 * u}"/>`;
  }

  // 엄마의 트레이드마크: 재택근무 화상회의용으로 늘 끼고 있는 은색 오버이어 헤드폰(노이즈 캔슬링, 소리에 예민한 엄마에게 딱). 얼굴 그림 좌표(px)로 그린다.
  function headphones() {
    const cup = (x, y, rot) => `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-30" y="-50" width="60" height="100" rx="24" fill="#e4e6ea" stroke="#2b211d" stroke-width="5"/><rect x="-19" y="-38" width="38" height="76" rx="16" fill="#c9ccd2" stroke="#2b211d" stroke-width="3"/><path d="M-12 -46 v-14" stroke="#2b211d" stroke-width="5" stroke-linecap="round"/></g>`;
    return `<g class="headphones"><path d="M30 208 Q22 120 92 70 Q170 18 250 52 Q312 82 300 166" fill="none" stroke="#2b211d" stroke-width="22" stroke-linecap="round"/><path d="M30 208 Q22 120 92 70 Q170 18 250 52 Q312 82 300 166" fill="none" stroke="#d6dae0" stroke-width="13" stroke-linecap="round"/><path d="M44 196 Q40 128 100 86 Q170 42 244 70 Q292 94 286 160" fill="none" stroke="#2b211d" stroke-width="3" stroke-dasharray="7 6" opacity=".55"/>${cup(26, 258, 8)}${cup(300, 214, -12)}</g>`;
  }

  // 표정 기호. 그림 좌표(px)로 그린다. u = 그림 폭의 1/100.
  function faceFx(expr, F) {
    const u = F.w / 100;
    const [e1, e2] = F.eyes;
    const L = Math.min(e1[0], e2[0]);
    const R = Math.max(e1[0], e2[0]);
    const cheeks = [[L - 6 * u, (e1[1] + e2[1]) / 2 + 17 * u], [R + 4 * u, (e1[1] + e2[1]) / 2 + 17 * u]];
    const sw = 1.1 * u;
    const blush = (strong) =>
      cheeks.map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="${9 * u}" ry="${4.6 * u}" fill="#ff8fa3" opacity="${strong ? 0.55 : 0.38}"/><path d="M${x - 5 * u} ${y + 2 * u} l${3 * u} ${-4 * u} M${x - 1 * u} ${y + 2 * u} l${3 * u} ${-4 * u} M${x + 3 * u} ${y + 2 * u} l${3 * u} ${-4 * u}" stroke="#e0607a" stroke-width="${0.8 * u}" stroke-linecap="round"/>`).join("");
    const tears = (big) =>
      F.eyes.map(([x, y]) => big
        ? `<path d="M${x - 3 * u} ${y + 5 * u} q${-4 * u} ${14 * u} ${-1 * u} ${30 * u} q${6 * u} ${-2 * u} ${6 * u} ${-8 * u} q${-1 * u} ${-12 * u} ${-2 * u} ${-22 * u}Z" fill="#8fd0f5" opacity=".85" stroke="#3b8fd0" stroke-width="${0.6 * u}"/>`
        : `<path d="M${x + 5 * u} ${y + 4 * u} q${-3 * u} ${6 * u} 0 ${8 * u} q${3 * u} ${-2 * u} 0 ${-8 * u}Z" fill="#8fd0f5" stroke="#3b8fd0" stroke-width="${0.6 * u}"/>`).join("");
    const around = (n, r) => {
      let t = "";
      for (let i = 0; i < n; i++) {
        const a = Math.PI * (1.05 + (i / (n - 1)) * 0.9);
        const cx = F.w / 2 + Math.cos(a) * F.w * r;
        const cy = F.h * 0.45 + Math.sin(a) * F.h * r;
        t += `<path d="M${cx} ${cy} l${Math.cos(a) * 9 * u} ${Math.sin(a) * 9 * u}" stroke="#3b3b3b" stroke-width="${1.3 * u}" stroke-linecap="round"/>`;
      }
      return t;
    };
    const star = (x, y, r) => `<path d="M${x} ${y - r} Q${x + r * 0.15} ${y - r * 0.15} ${x + r} ${y} Q${x + r * 0.15} ${y + r * 0.15} ${x} ${y + r} Q${x - r * 0.15} ${y + r * 0.15} ${x - r} ${y} Q${x - r * 0.15} ${y - r * 0.15} ${x} ${y - r}Z" fill="#fff6a8" stroke="#e3b100" stroke-width="${0.6 * u}"/>`;
    const heart = (x, y, r) => `<path d="M${x} ${y + r} C${x - r * 1.6} ${y} ${x - r} ${y - r * 1.2} ${x} ${y - r * 0.4} C${x + r} ${y - r * 1.2} ${x + r * 1.6} ${y} ${x} ${y + r}Z" fill="#ff5c7c" stroke="#b8324f" stroke-width="${0.6 * u}"/>`;
    const text = (t, x, y, size, color, rot = 0) => `<text x="${x}" y="${y}" font-size="${size * u}" font-family="Jua, sans-serif" fill="${color}" stroke="#fff" stroke-width="${1.2 * u}" paint-order="stroke" transform="rotate(${rot} ${x} ${y})">${t}</text>`;
    const gloom = `<g stroke="#6c8fd6" stroke-width="${1.6 * u}" stroke-linecap="round" opacity=".8">${[0.3, 0.42, 0.54, 0.66].map((p) => `<path d="M${F.w * p} ${F.h * 0.06} v${14 * u}"/>`).join("")}</g>`;
    const side = F.w * 0.97;
    switch (expr) {
      case "happy": return around(5, 0.62);
      case "laugh": return around(7, 0.64) + star(side, F.h * 0.12, 7 * u);
      case "proud": return star(F.w * 0.05, F.h * 0.1, 8 * u) + star(side, F.h * 0.2, 6 * u);
      case "eating": return blush(false) + text("♪", side - 6 * u, F.h * 0.12, 18, "#f0609d");
      case "sad": return tears(false) + gloom;
      case "cry": return tears(true) + tears(false);
      case "teary": return tears(false) + blush(false);
      case "surprised": return text("!", side - 8 * u, F.h * 0.1, 34, "#e0443e", 10);
      case "shock": return gloom + sweat(side, F.h * 0.25, u) + text("!!", side - 16 * u, F.h * 0.02, 30, "#3b6fd6", 10);
      case "angry": return `<path d="M${side - 12 * u} ${F.h * 0.05} l${7 * u} ${7 * u} M${side - 5 * u} ${F.h * 0.05} l${-7 * u} ${7 * u} M${side + 2 * u} ${F.h * 0.1} v${8 * u} M${side - 2 * u} ${F.h * 0.14} h${8 * u}" stroke="#e0443e" stroke-width="${2.2 * u}" stroke-linecap="round"/>`;
      case "sly": return star(F.w * 0.08, F.h * 0.2, 6 * u) + text("흐흐", side - 10 * u, F.h * 0.08, 14, "#8a6d52", 8);
      case "love": return heart(F.w * 0.05, F.h * 0.12, 7 * u) + heart(side, F.h * 0.05, 9 * u) + heart(side + 4 * u, F.h * 0.4, 5 * u) + blush(true);
      case "worried": return sweat(side, F.h * 0.25, u) + text("~", side + 2 * u, F.h * 0.5, 18, "#6c8fd6");
      case "guilty": return sweat(side, F.h * 0.2, u) + sweat(F.w * 0.02, F.h * 0.32, u * 0.8) + sweat(side + 4 * u, F.h * 0.45, u * 0.7);
      case "sleepy": return text("Z", side - 4 * u, F.h * 0.2, 20, "#6c8fd6", -10) + text("z", side + 8 * u, F.h * 0.02, 14, "#6c8fd6", -10);
      case "sick": return blush(true) + gloom + sweat(side, F.h * 0.3, u);
      case "determined": return around(6, 0.66) + text("!", side - 4 * u, F.h * 0.1, 26, "#e0443e", 8);
      case "blank": return text("…", side - 18 * u, F.h * 0.06, 26, "#3b3b3b");
      case "shy": return blush(true);
      case "wink": return star(side, F.h * 0.25, 7 * u);
      default: return "";
    }
  }

  // ───────────────────────── 캐릭터 설정 ─────────────────────────

  const CHARS = {
    jaei: {
      name: "재이", faceH: 118, headY: -157, armScale: 1.1, armW: 11,
      outfits: {
        base: { top: ["#f0609d", -104, -76, 19, 21, "peter"], skirt: ["#f0609d", -80, -36, 22, 40], sash: ["#d93f82", -80], legsSkin: [-38, -10, 8], socks: ["#fff", -20], shoes: ["#f36ea8", 8], sleeve: "short" },
        pajama: { top: ["#ffd4e6", -104, -60, 21, 24, "round", "dots"], pants: ["#ffd4e6", -64, -8, 11], shoes: ["#fff", 11], sleeve: "long" },
      },
    },
    taeo: {
      name: "태오", faceH: 104, headY: -126, lemon: true, armScale: 1, armW: 12,
      outfits: {
        base: { top: ["#4c7fd0", -80, -34, 22, 25, "round", "pocket"], pants: ["#3c68b4", -38, -8, 9.5], shoes: ["#3f73d6", 9.5], sleeve: "long" },
        dobok: { top: ["#fbfbf7", -80, -32, 23, 26, "dobok"], belt: ["#2f6fe0", -40, "#2fbf5b"], pants: ["#fbfbf7", -38, -8, 10], shoes: [SKIN, 9], sleeve: "long", sleeveColor: "#fbfbf7" },
        pajama: { top: ["#bfe3ff", -80, -34, 22, 25, "round", "dino"], pants: ["#bfe3ff", -38, -8, 9.5], shoes: ["#fff", 9.5], sleeve: "long" },
      },
    },
    eomma: {
      name: "엄마", faceH: 112, headY: -216, armScale: 1.42, armW: 13,
      outfits: {
        base: { top: ["#f7b9ca", -166, -120, 22, 23, "shirt", "buttons"], skirt: ["#f7b9ca", -124, -32, 24, 42], sash: ["#ee9ab2", -122], legsSkin: [-34, -8, 9], shoes: ["#f7b9ca", 10], sleeve: "long" },
        sick: { top: ["#e8e2ff", -166, -110, 23, 25, "round", "dots"], pants: ["#e8e2ff", -114, -8, 11], shoes: ["#fff", 11], sleeve: "long" },
      },
    },
    appa: {
      name: "아빠", faceH: 104, headY: -224, armScale: 1.55, armW: 14,
      outfits: {
        base: { top: ["#9aa0a8", -178, -102, 30, 30, "shirt", "pocket"], belt: ["#6b4630", -106], pants: ["#737982", -104, -8, 13], shoes: ["#7a4a2c", 13], sleeve: "long" },
        work: { top: ["#9aa0a8", -178, -102, 30, 30, "shirt", "tie"], belt: ["#6b4630", -106], pants: ["#4b5563", -104, -8, 13], shoes: ["#3b2a22", 13], sleeve: "long" },
        apron: { top: ["#9aa0a8", -178, -102, 30, 30, "shirt"], belt: ["#6b4630", -106], pants: ["#737982", -104, -8, 13], shoes: ["#7a4a2c", 13], sleeve: "long", apron: "#ffe07a" },
        pink: { top: ["#f7a3c0", -178, -102, 30, 30, "shirt", "tie"], belt: ["#6b4630", -106], pants: ["#4b5563", -104, -8, 13], shoes: ["#3b2a22", 13], sleeve: "long" },
      },
    },
    halmeoni: {
      name: "할머니", faceH: 110, headY: -209, armScale: 1.38, armW: 14,
      outfits: {
        base: { top: ["#b99ad9", -160, -96, 27, 33, "round", "flowers"], skirt: ["#7c5a8e", -100, -32, 32, 38], legsSkin: [-34, -8, 9], shoes: ["#5b4a52", 10], sleeve: "long" },
        apron: { top: ["#b99ad9", -160, -96, 27, 33, "round", "flowers"], skirt: ["#7c5a8e", -100, -32, 32, 38], legsSkin: [-34, -8, 9], shoes: ["#5b4a52", 10], sleeve: "long", apron: "#ffffff" },
      },
    },
    harabeoji: {
      name: "할아버지", faceH: 106, headY: -219, armScale: 1.5, armW: 14,
      outfits: {
        base: { top: ["#8a6d52", -172, -100, 30, 31, "cardigan"], pants: ["#d2c29c", -104, -8, 13], shoes: ["#4a352a", 13], sleeve: "long" },
      },
    },
  };

  // ───────────────────────── 몸 ─────────────────────────

  function torsoPath(from, to, wT, wB) {
    return `M${-wT + 8} ${from} L${wT - 8} ${from} Q${wT} ${from} ${wT + 1} ${from + 9} L${wB} ${to - 3} Q${wB} ${to} ${wB - 4} ${to} L${-wB + 4} ${to} Q${-wB} ${to} ${-wB} ${to - 3} L${-wT - 1} ${from + 9} Q${-wT} ${from} ${-wT + 8} ${from}Z`;
  }

  function body(o) {
    let s = "";
    // 다리
    if (o.legsSkin) {
      const [a, b, w] = o.legsSkin;
      for (const x of [-w - 1.5, 1.5]) s += `<rect x="${x}" y="${a}" width="${w}" height="${b - a}" rx="4" fill="${SKIN}" stroke="${INK}" stroke-width="2"/>`;
      if (o.socks) for (const x of [-w - 1.5, 1.5]) s += `<rect x="${x}" y="${o.socks[1]}" width="${w}" height="${b - o.socks[1]}" rx="3" fill="${o.socks[0]}" stroke="${INK}" stroke-width="2"/>`;
    }
    if (o.pants) {
      const [c, a, b, w] = o.pants;
      for (const x of [-w * 2 - 1.5, 1.5]) s += `<rect x="${x}" y="${a}" width="${w * 2}" height="${b - a}" rx="5" fill="${c}" stroke="${INK}" stroke-width="2.2"/>`;
    }
    // 신발
    if (o.shoes) {
      const [c, w] = o.shoes;
      const lw = o.pants ? o.pants[3] : o.legsSkin[2] / 2;
      for (const side of [-1, 1]) {
        const cx = side * (lw + 1.5) + side * 1;
        s += `<ellipse cx="${cx + side * 2}" cy="-5" rx="${w + 3}" ry="6.5" fill="${c}" stroke="${INK}" stroke-width="2"/>`;
        if (c !== SKIN) s += `<path d="M${cx + side * 2 - w - 2} -1.5 Q${cx + side * 2} 2 ${cx + side * 2 + w + 2} -1.5" stroke="#fff" stroke-width="2.4" fill="none"/>`;
      }
    }
    // 치마
    if (o.skirt) {
      const [c, a, b, wT, wB] = o.skirt;
      s += `<path d="M${-wT} ${a} L${wT} ${a} L${wB} ${b - 2} Q${wB * 0.5} ${b + 3} 0 ${b} Q${-wB * 0.5} ${b + 3} ${-wB} ${b - 2}Z" fill="${c}" stroke="${INK}" stroke-width="2.3" stroke-linejoin="round"/>`;
      s += `<path d="M${-wB * 0.45} ${a + 14} L${-wB * 0.6} ${b - 4} M${wB * 0.45} ${a + 14} L${wB * 0.6} ${b - 4}" stroke="${INK}" stroke-width="1.2" opacity=".25"/>`;
    }
    // 윗옷
    const [tc, from, to, wT, wB, collar, deco] = o.top;
    s += `<path d="${torsoPath(from, to, wT, wB)}" fill="${tc}" stroke="${INK}" stroke-width="2.3" stroke-linejoin="round"/>`;
    if (deco === "pocket") s += `<rect x="${wT * 0.2}" y="${from + 16}" width="${wT * 0.5}" height="${wT * 0.45}" rx="2" fill="none" stroke="${INK}" stroke-width="1.5" opacity=".55"/>`;
    if (deco === "buttons" || collar === "shirt" || collar === "cardigan") {
      for (let y = from + 14; y < to - 6; y += 13) s += `<circle cx="0" cy="${y}" r="2" fill="${collar === "cardigan" ? "#e8d6a8" : "#fff"}" stroke="${INK}" stroke-width=".9"/>`;
    }
    if (deco === "dots") for (let i = 0; i < 7; i++) s += `<circle cx="${((i * 37) % (wT * 2 - 10)) - wT + 7}" cy="${from + 12 + ((i * 23) % (to - from - 16))}" r="2.6" fill="#fff" opacity=".8"/>`;
    if (deco === "flowers") {
      for (let i = 0; i < 6; i++) {
        const fx = ((i * 29) % (wT * 2 - 12)) - wT + 8;
        const fy = from + 14 + ((i * 19) % (to - from - 20));
        s += `<g transform="translate(${fx} ${fy})"><circle r="2.2" cx="-2.4" fill="#fff"/><circle r="2.2" cx="2.4" fill="#fff"/><circle r="2.2" cy="-2.4" fill="#fff"/><circle r="2.2" cy="2.4" fill="#fff"/><circle r="1.6" fill="#ffd34d"/></g>`;
      }
    }
    if (deco === "dino") s += `<path d="M-8 ${from + 26} q4 -10 12 -6 q6 -6 8 2 l-2 8 h-16z" fill="#6cc27a" stroke="${INK}" stroke-width="1.2"/>`;
    if (collar === "shirt" || collar === "cardigan") {
      const cc = collar === "cardigan" ? "#dbe8f5" : shade(tc, 1.12);
      s += `<path d="M-12 ${from - 1} L0 ${from + 12} L-4 ${from + 2}Z M12 ${from - 1} L0 ${from + 12} L4 ${from + 2}Z" fill="${cc}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>`;
      if (collar === "cardigan") {
        s += `<path d="M-13 ${from} L0 ${from + 26} L13 ${from}" fill="#dbe8f5" stroke="${INK}" stroke-width="1.6"/>`;
        s += `<path d="M-13 ${from} L0 ${from + 26} L13 ${from}" fill="none" stroke="${tc}" stroke-width="0"/>`;
        s += `<rect x="${-wB + 6}" y="${to - 22}" width="12" height="10" rx="2" fill="none" stroke="${INK}" stroke-width="1.3" opacity=".5"/><rect x="${wB - 18}" y="${to - 22}" width="12" height="10" rx="2" fill="none" stroke="${INK}" stroke-width="1.3" opacity=".5"/>`;
      }
    }
    if (deco === "tie") s += `<path d="M-4 ${from + 10} L4 ${from + 10} L6 ${from + 44} L0 ${from + 52} L-6 ${from + 44}Z" fill="${tc === "#f7a3c0" ? "#3d4a8a" : "#33407a"}" stroke="${INK}" stroke-width="1.5"/>`;
    if (collar === "peter") s += `<path d="M-14 ${from} Q-14 ${from + 10} -2 ${from + 7} L-1 ${from}Z M14 ${from} Q14 ${from + 10} 2 ${from + 7} L1 ${from}Z" fill="#fff" stroke="${INK}" stroke-width="1.6"/>` + `<circle cx="0" cy="${from + 14}" r="1.8" fill="#fff"/><circle cx="0" cy="${from + 21}" r="1.8" fill="#fff"/>`;
    if (collar === "round") s += `<path d="M-11 ${from} Q0 ${from + 9} 11 ${from}" stroke="${INK}" stroke-width="1.6" fill="none"/>`;
    if (collar === "dobok") s += `<path d="M-13 ${from} L6 ${from + 28} M13 ${from} L-2 ${from + 16}" stroke="#222" stroke-width="4" stroke-linecap="round"/>`;
    if (o.sash) {
      const [c, y] = o.sash;
      s += `<rect x="${-wB - 1}" y="${y - 3}" width="${wB * 2 + 2}" height="7" rx="3" fill="${c}" stroke="${INK}" stroke-width="1.5"/>`;
      s += `<path d="M0 ${y} l-9 -6 v12z M0 ${y} l9 -6 v12z" fill="${c}" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>`;
    }
    if (o.belt) {
      const [c, y, stripe] = o.belt;
      s += `<rect x="${-wB - 1}" y="${y - 3.5}" width="${wB * 2 + 2}" height="8" rx="2" fill="${c}" stroke="${INK}" stroke-width="1.5"/>`;
      if (stripe) {
        s += `<rect x="${-wB}" y="${y - 0.6}" width="${wB * 2}" height="2.4" fill="${stripe}"/>`;
        s += `<path d="M-2 ${y} l-6 14 l5 1z M2 ${y} l7 13 l-5 2z" fill="${c}" stroke="${INK}" stroke-width="1.3"/><circle cx="0" cy="${y}" r="4" fill="${c}" stroke="${INK}" stroke-width="1.3"/>`;
      } else {
        s += `<rect x="-5" y="${y - 3}" width="10" height="7" rx="1" fill="#e6c36a" stroke="${INK}" stroke-width="1.2"/>`;
      }
    }
    if (o.apron) {
      const ay = from + 10;
      s += `<path d="M${-wT * 0.6} ${ay} L${wT * 0.6} ${ay} L${wB * 0.8} ${to + 36} Q0 ${to + 42} ${-wB * 0.8} ${to + 36}Z" fill="${o.apron}" stroke="${INK}" stroke-width="2"/>`;
      s += `<rect x="-10" y="${to + 4}" width="20" height="14" rx="3" fill="none" stroke="${INK}" stroke-width="1.4" opacity=".6"/>`;
      s += `<path d="M${-wT * 0.6} ${ay} L${-wT * 0.35} ${from - 2} M${wT * 0.6} ${ay} L${wT * 0.35} ${from - 2}" stroke="${INK}" stroke-width="1.6"/>`;
      if (o.apron === "#ffe07a") s += `<text x="0" y="${to - 6}" text-anchor="middle" font-size="11" font-weight="700" fill="#b0582a" font-family="Jua, sans-serif">셰프</text>`;
    }
    return s;
  }

  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    const ch = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
    const r = ch((n >> 16) & 255), g = ch((n >> 8) & 255), b = ch(n & 255);
    return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
  }

  // ───────────────────────── 팔 ─────────────────────────
  // 보는 사람 기준 오른팔(side = 1) 끝점. 왼팔은 x 를 뒤집는다. [팔꿈치, 손]
  const ARM = {
    down: [[5, 22], [8, 42]],
    up: [[20, -14], [24, -42]],
    wave: [[24, -8], [32, -34]],
    out: [[26, 4], [48, -4]],
    point: [[24, 2], [50, -2]],
    front: [[14, 22], [-2, 30]],
    hip: [[24, 14], [7, 34]],
    cheer: [[20, -12], [15, -40]],
    swing: [[22, 18], [40, 30]],
    hold: [[16, 20], [12, 36]],
    give: [[18, 14], [36, 18]],
  };
  // 머리 기준 손 위치 (머리 좌표계)
  const HEAD_ARM = { mouth: [9, 22], eyes: [14, 6], chin: [8, 36], head: [30, -30], cheek: [30, 14], nose: [4, 14], lick: [36, 30] };

  function armPos(pose, side, c, sh, headPos) {
    if (HEAD_ARM[pose]) {
      const [hx, hy] = HEAD_ARM[pose];
      const hs = FACES_H(c);
      const tx = side * hx * hs;
      const ty = headPos + hy * hs;
      const dx = tx - sh[0];
      const dy = ty - sh[1];
      const ex = sh[0] + dx / 2 + side * 20;
      const ey = sh[1] + dy / 2 + 14;
      return [[ex, ey], [tx, ty]];
    }
    const a = ARM[pose] || ARM.down;
    const k = c.armScale;
    return [
      [sh[0] + side * a[0][0] * k, sh[1] + a[0][1] * k],
      [sh[0] + side * a[1][0] * k, sh[1] + a[1][1] * k],
    ];
  }

  function arm(c, o, pose, side, headPos) {
    if (!pose || pose === "none") return "";
    const [, from, , wT] = o.top;
    const sh = [side * (wT - 3), from + 9];
    const [e, h] = armPos(pose, side, c, sh, headPos);
    const d = `M${r1(sh[0])} ${r1(sh[1])} L${r1(e[0])} ${r1(e[1])} L${r1(h[0])} ${r1(h[1])}`;
    const w = c.armW;
    const sleeve = o.sleeveColor || o.top[0];
    let s = `<path d="${d}" stroke="${INK}" stroke-width="${w + 4.5}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
    if (o.sleeve === "short") {
      s += `<path d="${d}" stroke="${SKIN}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
      s += `<circle cx="${sh[0] + side * 2}" cy="${sh[1] + 2}" r="${w * 0.85}" fill="${sleeve}" stroke="${INK}" stroke-width="2"/>`;
    } else {
      s += `<path d="${d}" stroke="${sleeve}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
    }
    s += `<circle cx="${r1(h[0])}" cy="${r1(h[1])}" r="${w * 0.6}" fill="${SKIN}" stroke="${INK}" stroke-width="2"/>`;
    return s;
  }

  const POSES = {
    stand: ["down", "down"],
    wave: ["down", "wave"],
    up: ["up", "up"],
    cheer: ["cheer", "cheer"],
    point: ["down", "point"],
    hold: ["front", "front"],
    hip: ["hip", "hip"],
    shrug: ["out", "out"],
    hug: ["out", "out"],
    mouth: ["down", "mouth"],
    lick: ["down", "lick"],
    cover: ["mouth", "mouth"],
    eyes: ["eyes", "eyes"],
    think: ["down", "chin"],
    scratch: ["down", "head"],
    cheeks: ["cheek", "cheek"],
    nose: ["down", "nose"],
    give: ["down", "give"],
    carry: ["hold", "hold"],
    kick: ["cheer", "out"],
    fist: ["down", "cheer"],
    run: ["swing", "up"],
    hands: ["none", "none"],
  };

  // 손에 든 반쪽 레몬. 핥는 몸짓(lick)이면 입가의 오른손에, 아니면 왼손에 든다(손이 얼굴에 가 있으면 그리지 않는다).
  function heldLemon(c, o, pose) {
    let side = -1;
    let p = pose[0];
    if (pose[1] === "lick") {
      side = 1;
      p = "lick";
    } else if (HEAD_ARM[p] || p === "none") return "";
    const [, from, , wT] = o.top;
    const sh = [side * (wT - 3), from + 9];
    const [, h] = armPos(p, side, c, sh, c.headY);
    const x = h[0] + side * 6;
    const y = h[1] - 4;
    let wedges = "";
    for (let d = 0; d < 360; d += 60) wedges += `<path d="M0 0 L${(Math.cos((d * Math.PI) / 180) * 7).toFixed(1)} ${(Math.sin((d * Math.PI) / 180) * 7).toFixed(1)}" stroke="#ffe14d" stroke-width="1.2"/>`;
    return `<g transform="translate(${r1(x)} ${r1(y)}) rotate(${side * 20})"><circle r="10" fill="#ffe14d" stroke="${INK}" stroke-width="1.8"/><circle r="7.6" fill="#fff6a8"/>${wedges}<circle r="1.4" fill="#fff"/></g>`;
  }

  // 캐릭터 한 명을 그린다. 발 가운데가 (x, y). f = -1 이면 좌우를 뒤집는다(팔 방향만 바뀐다).
  const FACES_H = (c) => c.faceH / 90;

  // 캐릭터 한 명을 그린다. 발 가운데가 (x, y). f = -1 이면 몸을 좌우로 뒤집는다(얼굴 그림은 뒤집지 않는다).
  function drawChar(spec) {
    const c = CHARS[spec.c];
    const F = FACES[spec.c];
    if (!c || !F) return "";
    const o = c.outfits[spec.o || "base"] || c.outfits.base;
    const pose = POSES[spec.p || "stand"] || spec.p || POSES.stand;
    const s = spec.s || 1;
    const f = spec.f || 1;
    const neckY = o.top[1] + 6 + (spec.bob || 0);
    const k = F.H / F.h;
    let g = `<g filter="url(#wt-pencil)">${body(o)}</g>`;
    const tilt = spec.tilt || 0;
    g += `<g transform="translate(0 ${neckY}) rotate(${tilt * f}) scale(${k * f} ${k}) translate(${-F.ax} ${-F.ay})"><image href="${faceSrc(spec.c)}" width="${F.w}" height="${F.h}"/>${spec.c === "eomma" && !spec.nohp ? headphones() : ""}${faceFx(spec.e, F)}</g>`;
    g += `<g filter="url(#wt-pencil)">${arm(c, o, pose[0], -1, c.headY) + arm(c, o, pose[1], 1, c.headY)}</g>`;
    // 태오의 트레이드마크: 늘 들고 다니며 핥아 먹는 반쪽 레몬. nl: true 면 뺀다.
    if (c.lemon && !spec.nl && !spec.rot) g += heldLemon(c, o, pose);
    // 두 손으로 펼쳐 든 책(재이는 책 읽기를 좋아한다). book: true 또는 표지 색.
    if (spec.book) {
      const bc = typeof spec.book === "string" ? spec.book : "#4c9fe0", by = o.top[1] + 30;
      g += `<g transform="translate(0 ${by})"><path d="M0 -14 L-30 -18 L-30 12 L0 16 L30 12 L30 -18Z" fill="${bc}" stroke="${INK}" stroke-width="2"/><path d="M0 -12 Q-14 -18 -27 -15 L-27 9 Q-14 6 0 13Z" fill="#fffdf5" stroke="${INK}" stroke-width="1.4"/><path d="M0 -12 Q14 -18 27 -15 L27 9 Q14 6 0 13Z" fill="#fffdf5" stroke="${INK}" stroke-width="1.4"/><path d="M-22 -8 h16 M-22 -2 h16 M-22 4 h12 M6 -8 h16 M6 -2 h16 M6 4 h12" stroke="#b8c4d0" stroke-width="1.4"/></g>`;
    }
    const rot = spec.rot ? ` rotate(${spec.rot})` : "";
    return `<g transform="translate(${spec.x} ${spec.y})${rot} scale(${s * f} ${s})">${g}</g>`;
  }

  // 연필 느낌 필터. 그림이 들어가는 SVG 마다 한 번 넣는다.
  function defs() {
    return `<defs><filter id="wt-pencil" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="4" xChannelSelector="R" yChannelSelector="G"/></filter></defs>`;
  }

  // ───────────────────────── 소품 ─────────────────────────

  function strawberry(x, y, s = 1, rot = 0) {
    let seeds = "";
    for (const [sx, sy] of [[-5, -2], [3, -4], [-1, 3], [5, 3], [-5, 7], [1, 9]]) seeds += `<ellipse cx="${sx}" cy="${sy}" rx="1" ry="1.5" fill="#ffe27a"/>`;
    return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><path d="M-11 -6 Q-12 10 0 16 Q12 10 11 -6 Q0 -12 -11 -6Z" fill="#ef3b4f" stroke="${INK}" stroke-width="1.8"/>${seeds}<path d="M-8 -8 L-2 -6 L0 -12 L2 -6 L8 -8 L4 -3 L-4 -3Z" fill="#48b04e" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/></g>`;
  }

  const PROPS = {
    table(x, y, o) {
      const w = o.w || 360;
      return `<g><rect x="${x - w / 2}" y="${y}" width="${w}" height="16" rx="5" fill="#c98f5c" stroke="${INK}" stroke-width="2.4"/><rect x="${x - w / 2 + 6}" y="${y + 16}" width="${w - 12}" height="${o.h || 120}" fill="#b27a4b" stroke="${INK}" stroke-width="2.2"/><path d="M${x - w / 2 + 6} ${y + 30} H${x + w / 2 - 6}" stroke="${INK}" stroke-width="1.2" opacity=".3"/></g>`;
    },
    plate(x, y, o) {
      let s = `<ellipse cx="${x}" cy="${y}" rx="${o.r || 44}" ry="${(o.r || 44) * 0.32}" fill="#fff" stroke="${INK}" stroke-width="2.2"/><ellipse cx="${x}" cy="${y - 1}" rx="${(o.r || 44) * 0.7}" ry="${(o.r || 44) * 0.2}" fill="none" stroke="#cfd8e3" stroke-width="1.5"/>`;
      const n = o.n || 0;
      const spots = [[0, -8], [-18, -6], [18, -6], [-8, -16], [10, -16], [-26, -2], [26, -2], [0, -24]];
      for (let i = 0; i < n; i++) s += strawberry(x + spots[i][0], y + spots[i][1], o.bs || 0.9, (i * 23) % 40 - 20);
      if (o.cut) {
        // 크기가 제각각인 네 조각
        s += `<g transform="translate(${x} ${y - 10})"><path d="M-30 4 Q-32 -18 -8 -20 Q-4 0 -10 8Z" fill="#ef3b4f" stroke="${INK}" stroke-width="1.8"/><path d="M-26 -6 l-1 -1 M-18 -12 l0 -1 M-16 0 l1 1" stroke="#ffe27a" stroke-width="2"/><path d="M4 6 l6 -9 l5 9z" fill="#ef3b4f" stroke="${INK}" stroke-width="1.6"/><path d="M20 6 l4 -6 l4 6z" fill="#ef3b4f" stroke="${INK}" stroke-width="1.6"/><path d="M33 6 l2.5 -4 l2.5 4z" fill="#ef3b4f" stroke="${INK}" stroke-width="1.4"/></g>`;
      }
      return s;
    },
    berry(x, y, o) {
      return strawberry(x, y, o.s || 1, o.rot || 0);
    },
    sofa(x, y, o) {
      const w = o.w || 300;
      const c = o.c || "#7fb3a8";
      const d = shade(c, 0.85);
      return `<g><rect x="${x - w / 2}" y="${y - 150}" width="${w}" height="90" rx="26" fill="${d}" stroke="${INK}" stroke-width="2.4"/><rect x="${x - w / 2 - 14}" y="${y - 100}" width="40" height="92" rx="16" fill="${c}" stroke="${INK}" stroke-width="2.4"/><rect x="${x + w / 2 - 26}" y="${y - 100}" width="40" height="92" rx="16" fill="${c}" stroke="${INK}" stroke-width="2.4"/><rect x="${x - w / 2 + 20}" y="${y - 72}" width="${w - 40}" height="50" rx="14" fill="${c}" stroke="${INK}" stroke-width="2.4"/><path d="M${x} ${y - 70} V${y - 24}" stroke="${INK}" stroke-width="1.6" opacity=".4"/><rect x="${x - w / 2 + 10}" y="${y - 22}" width="10" height="16" fill="#6b4a33"/><rect x="${x + w / 2 - 20}" y="${y - 22}" width="10" height="16" fill="#6b4a33"/></g>`;
    },
    sofafront(x, y, o) {
      // 누운 사람 앞을 가리는 소파 앞면
      const w = o.w || 300;
      const c = o.c || "#7fb3a8";
      return `<g><rect x="${x - w / 2 + 20}" y="${y - 58}" width="${w - 40}" height="36" rx="12" fill="${c}" stroke="${INK}" stroke-width="2.4"/><rect x="${x - w / 2 - 14}" y="${y - 100}" width="40" height="92" rx="16" fill="${c}" stroke="${INK}" stroke-width="2.4"/><rect x="${x + w / 2 - 26}" y="${y - 100}" width="40" height="92" rx="16" fill="${c}" stroke="${INK}" stroke-width="2.4"/></g>`;
    },
    blanket(x, y, o) {
      const w = o.w || 200;
      const h = o.h || 60;
      const c = o.c || "#ffcf6e";
      let dots = "";
      for (let i = 0; i < w / 26; i++) dots += `<circle cx="${x - w / 2 + 14 + i * 26}" cy="${y - h / 2 + ((i % 2) * 14) - 4}" r="4" fill="#fff" opacity=".6"/>`;
      return `<g><path d="M${x - w / 2} ${y} Q${x - w / 2 - 6} ${y - h * 0.6} ${x - w / 2 + 10} ${y - h} Q${x} ${y - h - 10} ${x + w / 2 - 6} ${y - h + 2} Q${x + w / 2 + 6} ${y - h * 0.5} ${x + w / 2} ${y}Z" fill="${c}" stroke="${INK}" stroke-width="2.4"/>${dots}</g>`;
    },
    bed(x, y, o) {
      const w = o.w || 320;
      return `<g><rect x="${x - w / 2}" y="${y - 150}" width="26" height="150" rx="8" fill="#c99a6a" stroke="${INK}" stroke-width="2.4"/><rect x="${x - w / 2 + 10}" y="${y - 70}" width="${w - 10}" height="50" rx="10" fill="#fff" stroke="${INK}" stroke-width="2.4"/><rect x="${x - w / 2 + 10}" y="${y - 24}" width="${w - 10}" height="18" fill="#c99a6a" stroke="${INK}" stroke-width="2.2"/><rect x="${x + w / 2 - 12}" y="${y - 100}" width="22" height="100" rx="8" fill="#c99a6a" stroke="${INK}" stroke-width="2.4"/></g>`;
    },
    pillow(x, y, o) {
      return `<rect x="${x - 36}" y="${y - 22}" width="72" height="36" rx="16" fill="#fff5fb" stroke="${INK}" stroke-width="2.2"/>`;
    },
    drawing(x, y, o) {
      const s = o.s || 1;
      const ids = ["jaei", "halmeoni", "eomma", "appa", "harabeoji", "taeo"];
      const cols = ["#f0609d", "#b99ad9", "#f7b9ca", "#9aa0a8", "#8a6d52", "#4c7fd0"];
      let art = ids.map((id, i) => {
        const cx = -37 + i * 14.8;
        return `<path d="M${cx} 2 v10 M${cx - 4} 6 h8 M${cx} 12 l-3 6 M${cx} 12 l3 6" stroke="${cols[i]}" stroke-width="2.2" stroke-linecap="round"/>` + miniFace(id, cx, -6, 15);
      }).join("");
      art += `<circle cx="34" cy="-24" r="5" fill="#ffd34d"/><path d="M-42 20 H42" stroke="#6cc27a" stroke-width="3"/>`;
      if (o.v === "new") art += `<path d="M-44 16 q4 -12 10 -8 q5 -6 8 2 l-2 6z" fill="#6cc27a" stroke="#2b6b35" stroke-width="1.2"/><path d="M-6 -30 l2 4 4 1 -3 3 1 4 -4 -2 -4 2 1 -4 -3 -3 4 -1z" fill="#ff8fb3"/>`;
      if (o.v === "scribble") art += `<path d="M-40 -24 l14 10 -12 8 16 6 -14 10 18 4 M8 -28 l10 14 8 -14 8 14 8 -14 M-20 10 q10 -20 20 0 t20 0 t18 0" stroke="#3b3b3b" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
      let stain = "";
      if (o.v === "stain") stain = `<path d="M-30 -20 Q-10 -30 6 -18 Q26 -24 30 -4 Q40 10 20 18 Q0 26 -18 16 Q-38 12 -30 -20Z" fill="#fffdf2" opacity=".85" stroke="#e8dcc0" stroke-width="2"/><path d="M-12 -6 q6 4 14 -2" stroke="#e8dcc0" stroke-width="2" fill="none"/><path d="M-44 -30 l4 60" stroke="#c8b98f" stroke-width="3" opacity=".5"/>`;
      return `<g transform="translate(${x} ${y}) rotate(${o.rot || 0}) scale(${s})"><rect x="-48" y="-36" width="96" height="66" rx="3" fill="#fff" stroke="${INK}" stroke-width="2"/>${art}${stain}</g>`;
    },
    cup(x, y, o) {
      const tip = o.tip ? ` rotate(${o.tip} ${x} ${y})` : "";
      return `<g transform="${tip}"><path d="M${x - 12} ${y - 30} L${x + 12} ${y - 30} L${x + 9} ${y} L${x - 9} ${y}Z" fill="#dff1ff" stroke="${INK}" stroke-width="2"/><path d="M${x - 11} ${y - 22} L${x + 11} ${y - 22} L${x + 9} ${y} L${x - 9} ${y}Z" fill="#fff" stroke="none"/></g>`;
    },
    splash(x, y, o) {
      const s = o.s || 1;
      return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-40 10 Q-44 -10 -24 -12 Q-30 -30 -10 -26 Q0 -44 12 -26 Q34 -34 30 -12 Q48 -6 38 10 Q20 22 0 16 Q-20 24 -40 10Z" fill="#fffef6" stroke="${INK}" stroke-width="2"/><circle cx="-44" cy="-26" r="5" fill="#fffef6" stroke="${INK}" stroke-width="1.6"/><circle cx="44" cy="-30" r="6" fill="#fffef6" stroke="${INK}" stroke-width="1.6"/><circle cx="20" cy="-46" r="4" fill="#fffef6" stroke="${INK}" stroke-width="1.6"/></g>`;
    },
    door(x, y, o) {
      return `<g><rect x="${x - 55}" y="${y - 230}" width="110" height="230" rx="4" fill="#a8744c" stroke="${INK}" stroke-width="2.6"/><rect x="${x - 42}" y="${y - 214}" width="84" height="90" rx="3" fill="none" stroke="${INK}" stroke-width="1.6" opacity=".5"/><rect x="${x - 42}" y="${y - 112}" width="84" height="96" rx="3" fill="none" stroke="${INK}" stroke-width="1.6" opacity=".5"/><circle cx="${x + 38}" cy="${y - 118}" r="6" fill="#f2c94c" stroke="${INK}" stroke-width="1.8"/></g>`;
    },
    opendoor(x, y, o) {
      return `<g><rect x="${x - 55}" y="${y - 230}" width="110" height="230" fill="#ffe9b0" stroke="${INK}" stroke-width="2.6"/><path d="M${x - 55} ${y - 230} L${x - 85} ${y - 240} L${x - 85} ${y + 8} L${x - 55} ${y}Z" fill="#a8744c" stroke="${INK}" stroke-width="2.4"/></g>`;
    },
    briefcase(x, y, o) {
      return `<g transform="translate(${x} ${y}) rotate(${o.rot || 0})"><rect x="-24" y="-30" width="48" height="34" rx="5" fill="#4a3a33" stroke="${INK}" stroke-width="2"/><path d="M-9 -30 v-7 h18 v7" stroke="${INK}" stroke-width="3" fill="none"/><rect x="-4" y="-18" width="8" height="6" fill="#e6c36a"/></g>`;
    },
    battery(x, y, o) {
      const lv = o.lv == null ? 1 : o.lv;
      const col = lv <= 1 ? "#ff4d4d" : lv <= 2 ? "#ffb13b" : "#3fc36b";
      let bars = "";
      for (let i = 0; i < lv; i++) bars += `<rect x="${-30 + i * 15}" y="-12" width="12" height="24" rx="2" fill="${col}"/>`;
      return `<g transform="translate(${x} ${y}) scale(${o.s || 1})"><rect x="-36" y="-18" width="70" height="36" rx="7" fill="#fff" stroke="${INK}" stroke-width="3"/><rect x="34" y="-8" width="7" height="16" rx="2" fill="${INK}"/>${bars}</g>`;
    },
    sign(x, y, o) {
      const w = o.w || 200;
      return `<g transform="rotate(${o.rot || 0} ${x} ${y})"><rect x="${x - w / 2}" y="${y - 28}" width="${w}" height="56" rx="10" fill="${o.c || "#fff4c2"}" stroke="${INK}" stroke-width="3"/><text x="${x}" y="${y + 9}" text-anchor="middle" font-size="${o.fs || 24}" font-family="Jua, sans-serif" fill="${o.tc || "#d2462f"}">${o.t}</text></g>`;
    },
    coupon(x, y, o) {
      return `<g transform="translate(${x} ${y}) rotate(${o.rot || -6}) scale(${o.s || 1})"><rect x="-70" y="-34" width="140" height="68" rx="6" fill="#fffaf0" stroke="${INK}" stroke-width="2.4"/><rect x="-62" y="-26" width="124" height="52" rx="4" fill="none" stroke="#ff8fb3" stroke-width="2" stroke-dasharray="5 4"/><text x="0" y="-4" text-anchor="middle" font-size="15" font-family="Jua, sans-serif" fill="#d2462f">${o.t || "아빠 쉬는 쿠폰"}</text><text x="0" y="16" text-anchor="middle" font-size="10" font-family="Jua, sans-serif" fill="#8a6d52">${o.t2 || "언제든 사용 가능 ♥"}</text></g>`;
    },
    dino(x, y, o) {
      return `<g transform="translate(${x} ${y}) scale(${(o.f || 1) * (o.s || 1)} ${o.s || 1})"><path d="M-26 0 Q-30 -26 -8 -30 Q0 -52 18 -48 Q32 -46 30 -34 Q26 -28 16 -30 Q14 -20 18 -10 Q26 -8 30 0Z" fill="#6cc27a" stroke="${INK}" stroke-width="2"/><circle cx="18" cy="-40" r="2.4" fill="${INK}"/><path d="M-20 -28 l4 -8 4 7 M-10 -32 l4 -8 4 7" fill="#ffd34d" stroke="${INK}" stroke-width="1.4"/><path d="M-26 -8 Q-44 -10 -46 -22 Q-36 -14 -26 -18" fill="#6cc27a" stroke="${INK}" stroke-width="2"/></g>`;
    },
    pan(x, y, o) {
      const egg = o.burnt
        ? `<path d="M-26 -4 Q-30 -16 -12 -18 Q4 -24 18 -16 Q30 -10 24 -2 Q0 4 -26 -4Z" fill="#2d2522" stroke="#111" stroke-width="1.6"/><circle cx="-2" cy="-10" r="6" fill="#4a3a33"/>`
        : `<path d="M-26 -4 Q-30 -16 -12 -18 Q4 -24 18 -16 Q30 -10 24 -2 Q0 4 -26 -4Z" fill="#fff" stroke="${INK}" stroke-width="1.6"/><circle cx="-2" cy="-10" r="7" fill="#ffc933" stroke="${INK}" stroke-width="1.4"/>`;
      return `<g transform="translate(${x} ${y}) scale(${o.s || 1})"><ellipse cx="0" cy="-6" rx="40" ry="14" fill="#3b3f47" stroke="${INK}" stroke-width="2"/>${egg}<rect x="38" y="-10" width="46" height="8" rx="4" fill="#3b3f47" stroke="${INK}" stroke-width="1.8" transform="rotate(-8 38 -6)"/></g>`;
    },
    smoke(x, y, o) {
      const c = o.c || "#9a9a9a";
      return `<g opacity=".85" transform="translate(${x} ${y}) scale(${o.s || 1})"><circle cx="0" cy="0" r="16" fill="${c}"/><circle cx="16" cy="-18" r="20" fill="${c}"/><circle cx="-12" cy="-34" r="18" fill="${c}"/><circle cx="10" cy="-54" r="16" fill="${c}"/><circle cx="-6" cy="-70" r="12" fill="${c}"/></g>`;
    },
    basket(x, y, o) {
      return `<g transform="translate(${x} ${y})"><path d="M-40 -44 L40 -44 L34 0 L-34 0Z" fill="#f0d19a" stroke="${INK}" stroke-width="2.4"/><path d="M-36 -30 H36 M-35 -16 H35" stroke="#c9a468" stroke-width="2"/><path d="M-30 -44 Q-24 -60 -8 -52 Q4 -64 16 -50 Q30 -58 32 -44Z" fill="#fff" stroke="${INK}" stroke-width="2"/></g>`;
    },
    shirt(x, y, o) {
      const c = o.c || "#fff";
      return `<g transform="translate(${x} ${y}) scale(${o.s || 1}) rotate(${o.rot || 0})"><path d="M-18 -40 L-40 -30 L-32 -12 L-24 -16 L-24 20 L24 20 L24 -16 L32 -12 L40 -30 L18 -40 Q0 -30 -18 -40Z" fill="${c}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/><path d="M-10 -38 L0 -26 L10 -38" fill="none" stroke="${INK}" stroke-width="1.8"/><circle cx="0" cy="-12" r="1.8" fill="${INK}"/><circle cx="0" cy="0" r="1.8" fill="${INK}"/><circle cx="0" cy="12" r="1.8" fill="${INK}"/></g>`;
    },
    sock(x, y, o) {
      return `<g transform="translate(${x} ${y}) rotate(${o.rot || 0}) scale(${o.s || 1})"><path d="M-6 -24 L8 -24 L8 2 Q8 10 -2 10 L-16 10 Q-22 4 -16 -2 L-6 -2Z" fill="#e8344a" stroke="${INK}" stroke-width="2"/><rect x="-7" y="-24" width="16" height="6" fill="#fff" stroke="${INK}" stroke-width="1.6"/></g>`;
    },
    // 공책. t = 제목, lines = 적힌 줄들.
    notebook(x, y, o) {
      const lines = o.lines || [];
      let body = "";
      lines.forEach((l, i) => {
        body += `<text x="-54" y="${-10 + i * 15}" font-size="11" font-family="Jua, sans-serif" fill="#3d3a38">${l}</text>`;
      });
      for (let i = 0; i < 4; i++) body += `<path d="M-58 ${-6 + i * 15} H60" stroke="#bcd7f2" stroke-width="1"/>`;
      return `<g transform="translate(${x} ${y}) rotate(${o.rot || 0}) scale(${o.s || 1})"><rect x="-66" y="-50" width="132" height="100" rx="6" fill="${o.c || "#ffd66b"}" stroke="${INK}" stroke-width="2.4"/><rect x="-62" y="-46" width="124" height="92" rx="3" fill="#fffdf5" stroke="${INK}" stroke-width="1.4"/><text x="0" y="-28" text-anchor="middle" font-size="15" font-family="Jua, sans-serif" fill="#d2462f">${o.t || ""}</text>${body}</g>`;
    },
    // 장난감 영웅 인형 세 개(특정 캐릭터가 아닌 둥근 로봇 인형).
    figures(x, y, o) {
      const one = (dx, c, visor) => `<g transform="translate(${dx} 0)"><rect x="-9" y="-30" width="18" height="22" rx="5" fill="${c}" stroke="${INK}" stroke-width="1.8"/><rect x="-8" y="-9" width="6" height="9" rx="2" fill="${c}" stroke="${INK}" stroke-width="1.5"/><rect x="2" y="-9" width="6" height="9" rx="2" fill="${c}" stroke="${INK}" stroke-width="1.5"/><circle cx="0" cy="-40" r="10" fill="${c}" stroke="${INK}" stroke-width="1.8"/><rect x="-7" y="-43" width="14" height="5" rx="2" fill="${visor}"/><path d="M-9 -26 l-8 10 M9 -26 l8 10" stroke="${INK}" stroke-width="3" stroke-linecap="round"/></g>`;
      return `<g transform="translate(${x} ${y}) scale(${o.s || 1})">${one(-34, "#3a3550", "#b99ad9")}${one(0, "#e0443e", "#ffd34d")}${one(34, "#6cc27a", "#fff")}</g>`;
    },
    // 다리 하나가 부러진 장난감 인형. band = 반창고를 감았는지, fallen = 옆으로 쓰러졌는지.
    brokentoy(x, y, o) {
      const c = o.c || "#6cc27a";
      const band = o.band ? `<rect x="-9" y="-12" width="10" height="7" rx="2" fill="#f7d7b5" stroke="${INK}" stroke-width="1.2" transform="rotate(-8 -4 -8)"/><path d="M-7 -9 h6" stroke="#c9a47a" stroke-width="1"/>` : "";
      const leg = o.band ? `<rect x="-8" y="-9" width="6" height="9" rx="2" fill="${c}" stroke="${INK}" stroke-width="1.5"/>` : `<rect x="-8" y="-9" width="6" height="4" rx="1" fill="${c}" stroke="${INK}" stroke-width="1.5"/>`;
      const g = `<rect x="-9" y="-30" width="18" height="22" rx="5" fill="${c}" stroke="${INK}" stroke-width="1.8"/>${leg}<rect x="2" y="-9" width="6" height="9" rx="2" fill="${c}" stroke="${INK}" stroke-width="1.5"/>${band}<circle cx="0" cy="-40" r="10" fill="${c}" stroke="${INK}" stroke-width="1.8"/><rect x="-7" y="-43" width="14" height="5" rx="2" fill="#fff"/><path d="M-9 -26 l-8 10 M9 -26 l8 10" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
      const lost = o.band ? "" : `<rect x="${o.fallen ? 26 : 16}" y="-6" width="6" height="6" rx="1" fill="${c}" stroke="${INK}" stroke-width="1.4" transform="rotate(30 20 -3)"/>`;
      return `<g transform="translate(${x} ${y}) scale(${o.s || 1})"><g transform="rotate(${o.fallen ? -80 : 0})">${g}</g>${lost}</g>`;
    },
    // 발목 붕대
    bandage(x, y, o) {
      return `<g transform="translate(${x} ${y}) scale(${o.s || 1})"><rect x="-12" y="-10" width="24" height="16" rx="4" fill="#fff" stroke="${INK}" stroke-width="1.8"/><path d="M-12 -4 h24 M-12 1 h24" stroke="#d8d8d8" stroke-width="1.4"/></g>`;
    },
    // 장난감 상자
    toybox(x, y, o) {
      return `<g transform="translate(${x} ${y}) scale(${o.s || 1})"><rect x="-50" y="-44" width="100" height="44" rx="4" fill="#ffcf6e" stroke="${INK}" stroke-width="2.2"/><text x="0" y="-16" text-anchor="middle" font-size="13" font-family="Jua, sans-serif" fill="#b0582a">장난감</text></g>`;
    },
    // 영웅 보드게임 상자 (특정 상표 없이)
    boardgame(x, y, o) {
      return `<g transform="translate(${x} ${y}) rotate(${o.rot || 0}) scale(${o.s || 1})"><rect x="-34" y="-26" width="68" height="46" rx="4" fill="#e0443e" stroke="${INK}" stroke-width="2.2"/><rect x="-30" y="-22" width="60" height="16" rx="2" fill="#ffd34d" stroke="${INK}" stroke-width="1.4"/><text x="0" y="-10" text-anchor="middle" font-size="10" font-family="Jua, sans-serif" fill="#3d3a38">영웅 게임</text><circle cx="-16" cy="6" r="7" fill="#3b6fd6" stroke="${INK}" stroke-width="1.4"/><path d="M-16 1 l1.6 3.4 3.6.4 -2.7 2.4.8 3.6 -3.3-1.9 -3.3 1.9.8-3.6 -2.7-2.4 3.6-.4z" fill="#fff"/><rect x="0" y="0" width="10" height="13" rx="2" fill="#fff" stroke="${INK}" stroke-width="1.2"/><rect x="14" y="0" width="10" height="13" rx="2" fill="#fff" stroke="${INK}" stroke-width="1.2"/></g>`;
    },
    // 태블릿
    tablet(x, y, o) {
      return `<g transform="translate(${x} ${y}) rotate(${o.rot || 0}) scale(${o.s || 1})"><rect x="-30" y="-22" width="60" height="44" rx="6" fill="#2f3440" stroke="${INK}" stroke-width="2"/><rect x="-25" y="-17" width="50" height="34" rx="2" fill="#9fd8ff"/></g>`;
    },
    // 레몬. cut = 반으로 자른 것
    lemon(x, y, o) {
      const body = o.cut
        ? `<circle r="16" fill="#ffe14d" stroke="${INK}" stroke-width="2"/><circle r="12" fill="#fff6a8"/>${[0, 60, 120, 180, 240, 300].map((d) => `<path d="M0 0 L${(Math.cos((d * Math.PI) / 180) * 11).toFixed(1)} ${(Math.sin((d * Math.PI) / 180) * 11).toFixed(1)}" stroke="#ffe14d" stroke-width="1.6"/>`).join("")}`
        : `<ellipse rx="20" ry="14" fill="#ffe14d" stroke="${INK}" stroke-width="2"/><path d="M-20 0 l-5 -2 M20 0 l5 2" stroke="${INK}" stroke-width="2" stroke-linecap="round"/><ellipse cx="-6" cy="-5" rx="6" ry="2.5" fill="#fff" opacity=".6"/><path d="M4 -13 q6 -8 14 -6 q-6 6 -14 6z" fill="#6cc27a" stroke="${INK}" stroke-width="1.2"/>`;
      return `<g transform="translate(${x} ${y}) rotate(${o.rot || 0}) scale(${o.s || 1})">${body}</g>`;
    },
    // 우리 가족 나무: 할머니·할아버지 → 엄마(+아빠) → 재이·태오. 아이 그림 얼굴을 작게 쓴다.
    familytree(x, y, o) {
      const k = o.s || 1;
      const node = (id, cx, cy, label) => `<circle cx="${cx}" cy="${cy}" r="17" fill="#fff" stroke="${INK}" stroke-width="1.6"/>${miniFace(id, cx, cy, 28)}<text x="${cx < 0 ? cx - 22 : cx + 22}" y="${cy + 4}" text-anchor="${cx < 0 ? "end" : "start"}" font-size="10" font-family="Jua, sans-serif" fill="#3d3a38" stroke="#fffdf5" stroke-width="3" paint-order="stroke">${label}</text>`;
      const line = (x1, y1, x2, y2) => `<path d="M${x1} ${y1} V${(y1 + y2) / 2} H${x2} V${y2}" stroke="#b27a4b" stroke-width="2.4" fill="none"/>`;
      let g = `<rect x="-120" y="-110" width="240" height="220" rx="14" fill="#fffdf5" stroke="${INK}" stroke-width="2.4"/>`;
      g += `<path d="M-30 -78 H30" stroke="#ff8fb3" stroke-width="2.4"/><path d="M-30 -8 H30" stroke="#ff8fb3" stroke-width="2.4"/>`;
      g += `<path d="M0 -78 V-52 H-45 V-25" stroke="#b27a4b" stroke-width="2.4" fill="none"/><path d="M0 -8 V18 M-45 18 H45 M-45 18 V45 M45 18 V45" stroke="#b27a4b" stroke-width="2.4" fill="none"/>`;
      g += node("halmeoni", -45, -78, "할머니") + node("harabeoji", 45, -78, "할아버지");
      g += node("eomma", -45, -8, "엄마") + node("appa", 45, -8, "아빠");
      g += node("jaei", -45, 62, "재이") + node("taeo", 45, 62, "태오");
      return `<g transform="translate(${x} ${y}) scale(${k})">${g}</g>`;
    },
    // 피자. half = true 면 오른쪽 반은 치즈 없이(토마토와 채소만).
    pizza(x, y, o) {
      const k = o.s || 1;
      let g = `<ellipse cx="0" cy="0" rx="46" ry="16" fill="#d9954a" stroke="${INK}" stroke-width="2.2"/><ellipse cx="0" cy="-1" rx="40" ry="12.5" fill="#e0533d"/>`;
      const cheese = `<path d="M-40 -1 A40 12.5 0 0 1 ${o.half ? "0 -13.5 L0 11.5" : "40 -1 A40 12.5 0 0 1 -40 -1"} A40 12.5 0 0 1 -40 -1Z" fill="#ffd84d"/>` + `<path d="M-30 6 q2 8 5 0 M-12 10 q2 9 5 0" stroke="#ffd84d" stroke-width="4" stroke-linecap="round" fill="none"/>`;
      g += cheese;
      g += `<circle cx="-20" cy="-3" r="3.4" fill="#b8325a"/><circle cx="-6" cy="4" r="3.4" fill="#b8325a"/>`;
      if (o.half) g += `<circle cx="14" cy="-4" r="3.4" fill="#b8325a"/><circle cx="26" cy="3" r="3.4" fill="#b8325a"/><path d="M18 5 l6 -3 M10 2 l4 4" stroke="#4caf50" stroke-width="2.6" stroke-linecap="round"/><path d="M0 -13.5 V11.5" stroke="${INK}" stroke-width="1.2" stroke-dasharray="2 2"/>`;
      else g += `<circle cx="14" cy="-4" r="3.4" fill="#b8325a"/><circle cx="26" cy="3" r="3.4" fill="#b8325a"/>`;
      return `<g transform="translate(${x} ${y}) scale(${k})">${g}</g>`;
    },
    // 냄새 물결 (치즈 냄새 등)
    stink(x, y, o) {
      const c = o.c || "#d9b63c";
      let g = "";
      for (let i = 0; i < 3; i++) g += `<path d="M${i * 14 - 14} 0 q-8 -10 0 -20 q8 -10 0 -20 q-8 -10 0 -20" stroke="${c}" stroke-width="3.2" fill="none" stroke-linecap="round" opacity=".85"/>`;
      return `<g transform="translate(${x} ${y}) rotate(${o.rot || 0}) scale(${o.s || 1})">${g}</g>`;
    },
    // 책상 (숙제 끝!)
    desk(x, y, o) {
      return `<g transform="translate(${x} ${y}) scale(${o.s || 1})"><rect x="-60" y="-70" width="120" height="12" rx="3" fill="#c98f5c" stroke="${INK}" stroke-width="2.2"/><rect x="-54" y="-58" width="10" height="58" fill="#b27a4b" stroke="${INK}" stroke-width="1.8"/><rect x="44" y="-58" width="10" height="58" fill="#b27a4b" stroke="${INK}" stroke-width="1.8"/><rect x="-40" y="-82" width="44" height="12" rx="2" fill="#bfe3ff" stroke="${INK}" stroke-width="1.6"/><rect x="-36" y="-92" width="40" height="10" rx="2" fill="#ffb8d0" stroke="${INK}" stroke-width="1.6"/><rect x="12" y="-80" width="30" height="10" rx="2" fill="#fff" stroke="${INK}" stroke-width="1.4"/><text x="27" y="-72" text-anchor="middle" font-size="8" font-family="Jua, sans-serif" fill="#2fbf5b">숙제 ✔</text></g>`;
    },
    // 말 화살: 뾰족한 말이 화살이 되어 날아간다. t = 글자, rot = 방향(도). soft = 둥근 말(하트 끝).
    wordarrow(x, y, o) {
      const w = o.w || 120;
      const col = o.soft ? "#ff8fb3" : "#6b6f7a";
      const tip = o.soft
        ? `<path d="M${w / 2 + 14} 0 C${w / 2 + 2} -12 ${w / 2 - 4} -2 ${w / 2 + 4} 4 C${w / 2 - 4} -2 ${w / 2 + 2} 12 ${w / 2 + 14} 0Z" fill="#ff5c7c" stroke="${INK}" stroke-width="1.4"/>`
        : `<path d="M${w / 2 + 16} 0 L${w / 2} -9 L${w / 2 + 3} 0 L${w / 2} 9Z" fill="#9aa0a8" stroke="${INK}" stroke-width="1.6"/>`;
      const shape = `<rect x="${-w / 2}" y="-12" width="${w}" height="24" rx="12" fill="#fff" stroke="${col}" stroke-width="2.4"/><path d="M${-w / 2 - 12} -8 l12 8 l-12 8" stroke="${col}" stroke-width="2.4" fill="none"/>${tip}`;
      // left: 왼쪽으로 날아가는 화살. 모양만 뒤집고 글자는 바로 둔다.
      return `<g transform="translate(${x} ${y}) rotate(${o.rot || 0}) scale(${o.s || 1})">${o.left ? `<g transform="scale(-1 1)">${shape}</g>` : shape}<text x="0" y="6" text-anchor="middle" font-size="15" font-family="Jua, sans-serif" fill="${o.soft ? "#d23f78" : "#3d3a38"}">${o.t || ""}</text></g>`;
    },
    // 이불 속에 나란히 누운 얼굴들 (위에서 비스듬히 본 침대). ids = 얼굴 순서, z = 잠든 표시.
    sleepers(x, y, o) {
      const ids = o.ids || ["taeo"];
      const w = o.w || 300;
      const gap = w / (ids.length + 1);
      let g = `<rect x="${-w / 2 - 14}" y="-150" width="${w + 28}" height="46" rx="12" fill="#c99a6a" stroke="${INK}" stroke-width="2.4"/>`;
      g += `<rect x="${-w / 2}" y="-112" width="${w}" height="112" rx="14" fill="#fffaf2" stroke="${INK}" stroke-width="2.4"/>`;
      ids.forEach((id, i) => {
        const cx = -w / 2 + gap * (i + 1);
        g += `<rect x="${cx - 44}" y="-104" width="88" height="40" rx="18" fill="#fff" stroke="${INK}" stroke-width="1.8"/>`;
        g += miniFace(id, cx, -84, o.fh || 74);
        if (o.z && o.z.includes(id)) g += `<text x="${cx + 34}" y="-104" font-size="18" font-family="Jua, sans-serif" fill="#6c8fd6" stroke="#fff" stroke-width="3" paint-order="stroke">Z</text><text x="${cx + 48}" y="-118" font-size="13" font-family="Jua, sans-serif" fill="#6c8fd6" stroke="#fff" stroke-width="3" paint-order="stroke">z</text>`;
      });
      let dots = "";
      for (let i = 0; i < 9; i++) dots += `<circle cx="${-w / 2 + 20 + i * ((w - 40) / 8)}" cy="${-18 + (i % 2) * 14}" r="4" fill="#fff" opacity=".6"/>`;
      g += `<path d="M${-w / 2 - 6} -44 Q0 -58 ${w / 2 + 6} -44 L${w / 2 + 6} 0 L${-w / 2 - 6} 0Z" fill="${o.c || "#bfe3ff"}" stroke="${INK}" stroke-width="2.4"/>${dots}`;
      return `<g transform="translate(${x} ${y}) scale(${o.s || 1})">${g}</g>`;
    },
    // 신 과일 바구니: 레몬, 자두, 파인애플
    sourfruits(x, y, o) {
      const plum = (dx, dy) => `<g transform="translate(${dx} ${dy})"><circle r="11" fill="#b8325a" stroke="${INK}" stroke-width="1.8"/><path d="M0 -10 q2 -6 6 -7" stroke="#6b4a33" stroke-width="2" fill="none"/><ellipse cx="-4" cy="-4" rx="3" ry="2" fill="#fff" opacity=".5"/></g>`;
      const pine = `<g transform="translate(26 -14)"><ellipse rx="12" ry="16" fill="#f5b83d" stroke="${INK}" stroke-width="1.8"/><path d="M-9 -8 l18 12 M-10 2 l16 10 M9 -8 l-18 12 M10 2 l-16 10" stroke="#c98a1f" stroke-width="1.2"/><path d="M-6 -16 l-4 -12 l7 7 l3 -12 l3 12 l7 -7 l-4 12z" fill="#4caf50" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/></g>`;
      const lemon = `<g transform="translate(-24 -10) rotate(-15)"><ellipse rx="16" ry="11" fill="#ffe14d" stroke="${INK}" stroke-width="1.8"/><path d="M-16 0 l-4 -1 M16 0 l4 1" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/></g>`;
      return `<g transform="translate(${x} ${y}) scale(${o.s || 1})">${pine}${lemon}${plum(2, -8)}<path d="M-44 -4 L44 -4 L36 14 L-36 14Z" fill="#f0d19a" stroke="${INK}" stroke-width="2"/><path d="M-40 4 H40" stroke="#c9a468" stroke-width="1.6"/></g>`;
    },
    // 브로콜리 접시
    broccoli(x, y, o) {
      const tree = (dx, dy, k) => `<g transform="translate(${dx} ${dy}) scale(${k})"><rect x="-3" y="-4" width="6" height="12" rx="2" fill="#a6d98a" stroke="${INK}" stroke-width="1.2"/><circle cx="-6" cy="-8" r="6" fill="#3f9a4a" stroke="${INK}" stroke-width="1.2"/><circle cx="6" cy="-8" r="6" fill="#3f9a4a" stroke="${INK}" stroke-width="1.2"/><circle cx="0" cy="-13" r="7" fill="#4caf50" stroke="${INK}" stroke-width="1.2"/></g>`;
      return `<g transform="translate(${x} ${y}) scale(${o.s || 1})"><ellipse cx="0" cy="0" rx="34" ry="10" fill="#fff" stroke="${INK}" stroke-width="2"/>${tree(-12, -6, 1)}${tree(12, -5, 0.9)}${o.one ? "" : tree(0, -10, 1.1)}</g>`;
    },
    // 반짝이는 돌 (태오가 상상하는 레스테스통). glow = 빛나는지
    stone(x, y, o) {
      const c = o.c || "#8fd0f5";
      const glow = o.glow ? `<circle r="30" fill="#fff6a8" opacity=".55"/><circle r="22" fill="#fff" opacity=".5"/>` : "";
      return `<g transform="translate(${x} ${y}) scale(${o.s || 1})">${glow}<path d="M0 -16 L14 -6 L10 12 L-10 12 L-14 -6Z" fill="${c}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M0 -16 L0 12 M-14 -6 L14 -6" stroke="#fff" stroke-width="1.4" opacity=".7"/></g>`;
    },
    // 김밥 접시
    kimbap(x, y, o) {
      let rolls = "";
      const spots = [[-20, -8], [0, -10], [20, -8], [-10, -18], [10, -18]].slice(0, o.n || 5);
      for (const [dx, dy] of spots) rolls += `<g transform="translate(${dx} ${dy})"><circle r="8" fill="#2d3a2b" stroke="${INK}" stroke-width="1.2"/><circle r="6" fill="#fff"/><circle cx="-2" cy="-1" r="1.6" fill="#ffcf33"/><circle cx="2" cy="-1" r="1.6" fill="#ff8a3d"/><circle cx="0" cy="2" r="1.6" fill="#4caf50"/></g>`;
      return `<g transform="translate(${x} ${y}) scale(${o.s || 1})"><ellipse cx="0" cy="0" rx="36" ry="10" fill="#fff" stroke="${INK}" stroke-width="2"/>${rolls}</g>`;
    },
    // 텔레비전. show = 화면 내용("news" 뉴스 / "kids" 만화 / 없으면 꺼짐)
    tv(x, y, o) {
      let screen = `<rect x="-44" y="-30" width="88" height="56" rx="3" fill="#2a2d36"/>`;
      if (o.show === "news") screen = `<rect x="-44" y="-30" width="88" height="56" rx="3" fill="#cfe3f7"/><rect x="-44" y="12" width="88" height="14" fill="#1f4f99"/><text x="0" y="23" text-anchor="middle" font-size="10" font-family="Jua, sans-serif" fill="#fff">뉴스</text><rect x="-10" y="-20" width="20" height="26" rx="8" fill="#9aa0a8"/>`;
      if (o.show === "kids") screen = `<rect x="-44" y="-30" width="88" height="56" rx="3" fill="#ffe27a"/><circle cx="-18" cy="0" r="10" fill="#6cc27a"/><circle cx="16" cy="-4" r="12" fill="#ff8fb3"/><path d="M-40 20 q20 -10 40 0 t40 0" stroke="#fff" stroke-width="3" fill="none"/>`;
      if (o.show === "movie") screen = `<rect x="-44" y="-30" width="88" height="56" rx="3" fill="#1d2748"/><path d="M-44 14 H44 V26 H-44Z" fill="#101626"/><path d="M-26 14 V-6 L-18 -14 L-10 -6 V14 M-4 14 V-16 L4 -24 L12 -16 V14 M18 14 V-2 L26 -10 L34 -2 V14" fill="#2c3a66" stroke="#0c1020" stroke-width="1.5"/><circle cx="30" cy="-18" r="5" fill="#ffe27a"/>`;
      if (o.show === "monster") screen = `<rect x="-44" y="-30" width="88" height="56" rx="3" fill="#0b0d16"/><path d="M0 -26 Q-22 -22 -22 4 L-30 26 H30 L22 4 Q22 -22 0 -26Z" fill="#171a2b" stroke="#313756" stroke-width="1.6"/><ellipse cx="0" cy="-8" rx="9" ry="11" fill="#06070d"/><path d="M-14 24 Q-8 12 -3 24 M3 24 Q8 12 14 24" stroke="#313756" stroke-width="1.6" fill="none"/>`;
      return `<g transform="translate(${x} ${y}) scale(${o.s || 1})"><rect x="-50" y="-36" width="100" height="68" rx="6" fill="#3b3f47" stroke="${INK}" stroke-width="2.4"/>${screen}<rect x="-20" y="32" width="40" height="8" rx="2" fill="#3b3f47" stroke="${INK}" stroke-width="1.6"/></g>`;
    },
    // 아빠가 끼는 장난감 인피니티 건틀렛(금색 장갑에 색깔 보석 여섯 개).
    // 보라 괴수 장갑(보석 없는 보라색 장갑)
    glove(x, y, o) {
      return `<g transform="translate(${x} ${y}) rotate(${o.rot || 0}) scale(${o.s || 1})"><path d="M-14 16 L-14 -6 L-16 -22 Q-16 -26 -12 -26 Q-9 -26 -9 -22 L-8 -12 L-7 -28 Q-7 -32 -3 -32 Q1 -32 1 -28 L1 -12 L3 -28 Q3 -32 7 -32 Q11 -32 11 -28 L10 -10 L13 -20 Q14 -24 18 -22 Q20 -20 19 -16 L14 6 L14 16Z" fill="#a77be0" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M-12 -4 Q0 -8 12 -4" stroke="#7d52b8" stroke-width="1.6" fill="none"/><rect x="-16" y="14" width="32" height="10" rx="3" fill="#8a5fc9" stroke="${INK}" stroke-width="2"/></g>`;
    },
    // 수영장 물결(인물 앞에 덮어 물에 잠긴 것처럼). y = 수면 높이.
    water(x, y, o, W, H) {
      let s = `<path d="M0 ${y} ${Array.from({ length: 14 }, (_, i) => `Q${i * 30 + 15} ${y - 7} ${i * 30 + 30} ${y}`).join(" ")} V${H} H0Z" fill="#5fb7e0" opacity=".88"/>`;
      for (let i = 0; i < 6; i++) s += `<path d="M${(i * 71) % W} ${y + 16 + (i % 3) * 14} q15 -6 30 0 t30 0" stroke="#bfe8f7" stroke-width="2.4" fill="none"/>`;
      return s;
    },
    // 튜브(허리에 끼운 동그란 튜브).
    tube(x, y, o) {
      const s = o.s || 1;
      let stripes = "";
      for (let i = 0; i < 6; i++) stripes += `<path d="M${-40 + i * 16} -12 v24" stroke="#fff" stroke-width="7" opacity=".9"/>`;
      return `<g transform="translate(${x} ${y}) scale(${s})"><ellipse rx="52" ry="20" fill="${o.c || "#ff6b6b"}" stroke="${INK}" stroke-width="2.6"/><g clip-path="none">${stripes}</g><ellipse rx="28" ry="8" fill="none" stroke="${INK}" stroke-width="1.6" opacity=".6"/></g>`;
    },
    // 모기(배가 통통한).
    mosquito(x, y, o) {
      const s = o.s || 1;
      return `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="-10" cy="-8" rx="9" ry="5" fill="#eaf6ff" stroke="${INK}" stroke-width="1.2" transform="rotate(-25 -10 -8)"/><ellipse cx="6" cy="-9" rx="9" ry="5" fill="#eaf6ff" stroke="${INK}" stroke-width="1.2" transform="rotate(25 6 -9)"/><ellipse cx="0" cy="0" rx="7" ry="5" fill="#c0392b" stroke="${INK}" stroke-width="1.4"/><circle cx="-8" cy="-1" r="3" fill="${INK}"/><path d="M-11 0 l-10 2 M-3 4 l-6 9 M2 4 l4 9 M6 3 l10 6" stroke="${INK}" stroke-width="1.2"/></g>`;
    },
    // 우산 (손잡이 끝이 x,y).
    umbrella(x, y, o) {
      const c = o.c || "#ffd34d", r = 70 * (o.s || 1);
      return `<g transform="translate(${x} ${y}) rotate(${o.rot || 0})"><path d="M0 0 V${-r * 1.15}" stroke="${INK}" stroke-width="3"/><path d="M0 0 q0 10 -9 10" stroke="${INK}" stroke-width="3" fill="none"/><path d="M${-r} ${-r * 1.1} Q0 ${-r * 2.1} ${r} ${-r * 1.1} Q${r * 0.5} ${-r * 1.28} 0 ${-r * 1.1} Q${-r * 0.5} ${-r * 1.28} ${-r} ${-r * 1.1}Z" fill="${c}" stroke="${INK}" stroke-width="2.6"/></g>`;
    },
    // 인형 상자: 투명 창 너머로 복슬복슬한 뒷모습만 보이고, 이름표(t)가 삐죽 나온다. 캐릭터 얼굴은 그리지 않는다.
    dollbox(x, y, o) {
      const c = o.c || "#ffd6e7";
      let fuzz = "";
      for (let i = 0; i < 10; i++) fuzz += `<circle cx="${-14 + (i % 4) * 9}" cy="${-44 + Math.floor(i / 4) * 10}" r="7" fill="${o.fur || "#fff5e6"}" stroke="#d8c3a8" stroke-width="1"/>`;
      return `<g transform="translate(${x} ${y}) rotate(${o.rot || 0}) scale(${o.s || 1})"><rect x="-34" y="-86" width="68" height="86" rx="6" fill="${c}" stroke="${INK}" stroke-width="2.4"/><rect x="-24" y="-74" width="48" height="56" rx="4" fill="#eaf6ff" stroke="${INK}" stroke-width="1.6"/>${fuzz}<circle cx="-12" cy="-58" r="6" fill="${o.fur || "#fff5e6"}" stroke="#d8c3a8"/><circle cx="12" cy="-58" r="6" fill="${o.fur || "#fff5e6"}" stroke="#d8c3a8"/><path d="M30 -10 L52 4" stroke="${INK}" stroke-width="1.4"/><rect x="44" y="0" width="${(o.t || "").length * 13 + 14}" height="22" rx="4" fill="#fff" stroke="${INK}" stroke-width="1.8"/><text x="${51 + (o.t || "").length * 6.5}" y="16" text-anchor="middle" font-size="13" font-family="Jua, sans-serif" fill="${INK}">${o.t || ""}</text></g>`;
    },
    // 이름표 하나만.
    tag(x, y, o) {
      const t = o.t || "";
      const w = t.length * 14 + 16;
      return `<g transform="translate(${x} ${y}) rotate(${o.rot || -8}) scale(${o.s || 1})"><circle cx="${-w / 2 + 7}" cy="0" r="3" fill="none" stroke="${INK}" stroke-width="1.4"/><rect x="${-w / 2}" y="-12" width="${w}" height="24" rx="5" fill="#fff" stroke="${INK}" stroke-width="2"/><text x="4" y="5" text-anchor="middle" font-size="14" font-family="Jua, sans-serif" fill="${INK}">${t}</text></g>`;
    },
    // 놀이터 철봉: 기둥 두 개와 손잡이 달린 가로대. y = 가로대 높이, w = 너비.
    bar(x, y, o) {
      const w = o.w || 200, gy = o.gy || y + 230;
      return `<g><rect x="${x - w / 2 - 8}" y="${y - 6}" width="12" height="${gy - y + 6}" rx="4" fill="#e0443e" stroke="${INK}" stroke-width="2.2"/><rect x="${x + w / 2 - 4}" y="${y - 6}" width="12" height="${gy - y + 6}" rx="4" fill="#e0443e" stroke="${INK}" stroke-width="2.2"/><rect x="${x - w / 2}" y="${y - 5}" width="${w}" height="10" rx="5" fill="#ffd34d" stroke="${INK}" stroke-width="2.2"/><rect x="${x - 26}" y="${y + 3}" width="12" height="16" rx="4" fill="#4c9fe0" stroke="${INK}" stroke-width="1.8"/><rect x="${x + 14}" y="${y + 3}" width="12" height="16" rx="4" fill="#4c9fe0" stroke="${INK}" stroke-width="1.8"/></g>`;
    },
    // VR 고글(얼굴 위에 씌운다).
    vr(x, y, o) {
      return `<g transform="translate(${x} ${y}) scale(${o.s || 1})"><path d="M-46 -6 Q-58 0 -46 6 M46 -6 Q58 0 46 6" stroke="${INK}" stroke-width="5" fill="none"/><rect x="-44" y="-20" width="88" height="40" rx="14" fill="#2e2a28" stroke="${INK}" stroke-width="2.4"/><rect x="-36" y="-12" width="72" height="16" rx="6" fill="#4c9fe0" opacity=".85"/><circle cx="30" cy="12" r="3" fill="#6cc27a"/></g>`;
    },
    // 위에서 본 간식 그릇: 검은콩·옥수수·구운 밤·오트밀.
    snackbowls(x, y, o) {
      const bowl = (dx, fill, dots) => `<g transform="translate(${dx} 0)"><ellipse rx="34" ry="13" fill="#fff" stroke="${INK}" stroke-width="2.2"/><ellipse cy="-2" rx="27" ry="8" fill="${fill}"/>${dots}</g>`;
      const pts = (c, r) => [[-14, -3], [-4, -6], [8, -4], [16, -1], [-8, 0], [4, 0]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="${r}" fill="${c}" stroke="${INK}" stroke-width=".8"/>`).join("");
      const g = bowl(-114, "#3a302c", pts("#1f1a18", 3)) + bowl(-38, "#ffd34d", pts("#ffe27a", 2.6)) + bowl(38, "#8b5a2b", pts("#a5703a", 4)) + bowl(114, "#efe2c4", "");
      return `<g transform="translate(${x} ${y}) scale(${o.s || 1})">${g}</g>`;
    },
    // 어깨 너머 구도: 앞사람의 뒷머리와 어깨를 컷 앞쪽에 크게 그린다(얼굴은 그리지 않는다). who = 누구의 뒷모습인지.
    shoulder(x, y, o) {
      const who = {
        taeo: { hair: "#2e2a28", top: "#4c7fd0", ears: true },
        jaei: { hair: "#3a302c", top: "#ee5fa0", band: true },
        eomma: { hair: "#3a302c", top: "#f7b6cc", bun: "top" },
        appa: { hair: "#3d3a38", top: "#9aa0a8" },
        halmeoni: { hair: "#8d8985", top: "#b99ad9", curly: true },
        harabeoji: { hair: "#8d8985", top: "#8a6d52", bald: true },
      }[o.who || "appa"];
      const skin = "#fbe9dc";
      let g = `<path d="M-95 150 Q-95 60 -40 48 L40 48 Q95 60 95 150Z" fill="${who.top}" stroke="${INK}" stroke-width="3"/><rect x="-16" y="26" width="32" height="30" fill="${skin}" stroke="${INK}" stroke-width="2.4"/>`;
      if (who.ears) g += `<ellipse cx="-56" cy="-10" rx="11" ry="15" fill="${skin}" stroke="${INK}" stroke-width="2.4"/><ellipse cx="56" cy="-10" rx="11" ry="15" fill="${skin}" stroke="${INK}" stroke-width="2.4"/>`;
      if (who.bald) g += `<ellipse cx="0" cy="-14" rx="50" ry="56" fill="${skin}" stroke="${INK}" stroke-width="3"/><path d="M-50 -6 Q-52 36 -22 40 L22 40 Q52 36 50 -6 Q30 14 0 14 Q-30 14 -50 -6Z" fill="${who.hair}" stroke="${INK}" stroke-width="2.4"/>`;
      else g += `<ellipse cx="0" cy="-14" rx="50" ry="56" fill="${who.hair}" stroke="${INK}" stroke-width="3"/>`;
      if (who.curly) for (let i = 0; i < 9; i++) g += `<circle cx="${Math.cos(i * 0.7) * 44}" cy="${-14 + Math.sin(i * 0.7) * 50}" r="13" fill="${who.hair}" stroke="${INK}" stroke-width="2"/>`;
      if (who.bun === "top") g += `<circle cx="0" cy="-76" r="20" fill="${who.hair}" stroke="${INK}" stroke-width="3"/>`;
      // 재이: 상징인 얇은 베이지 머리띠와 옆으로 묶은 머리
      if (who.band) g += `<path d="M-46 -36 Q0 -84 46 -36" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round"/><path d="M-46 -36 Q0 -84 46 -36" fill="none" stroke="#e2c8a0" stroke-width="6" stroke-linecap="round"/><path d="M44 -20 Q78 -10 70 26 Q58 12 46 8Z" fill="${who.hair}" stroke="${INK}" stroke-width="2.4"/>`;
      return `<g filter="url(#wt-pencil)" transform="translate(${x} ${y}) scale(${(o.s || 1) * (o.f || 1)} ${o.s || 1})">${g}</g>`;
    },
    // 손만 크게 잡는 컷: 소매(c)와 손. rot 로 뻗는 방향을 정한다(0 = 왼쪽에서 오른쪽으로).
    hand(x, y, o) {
      const skin = "#fbe9dc";
      return `<g filter="url(#wt-pencil)" transform="translate(${x} ${y}) rotate(${o.rot || 0}) scale(${o.s || 1})"><rect x="-150" y="-22" width="124" height="44" rx="14" fill="${o.c || "#4c7fd0"}" stroke="${INK}" stroke-width="3"/><path d="M-30 -18 Q-4 -24 14 -14 Q30 -6 30 6 Q30 20 10 22 L-30 20Z" fill="${skin}" stroke="${INK}" stroke-width="2.6"/><path d="M-8 -20 Q4 -34 14 -26 Q16 -18 6 -14" fill="${skin}" stroke="${INK}" stroke-width="2.4"/></g>`;
    },
    // 위에서 내려다본 접시.
    dish(x, y, o) {
      const r = o.r || 50;
      return `<g><circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="${INK}" stroke-width="2.6"/><circle cx="${x}" cy="${y}" r="${r * 0.72}" fill="none" stroke="#d9dfe6" stroke-width="2"/></g>`;
    },
    // 알록달록 동그란 초콜릿 알(에메넴). n = 알 개수.
    candies(x, y, o) {
      const cols = ["#e0443e", "#ffd34d", "#3b9cff", "#4caf50", "#ff9f1c", "#8b5a2b"];
      const spots = [[0, 0], [-16, -4], [16, -3], [-8, -14], [9, -13], [-24, 6], [24, 7], [0, -24], [-15, 12], [15, 12]];
      let g = "";
      spots.slice(0, o.n || 7).forEach(([dx, dy], i) => {
        g += `<g transform="translate(${dx} ${dy})"><ellipse rx="8" ry="6.5" fill="${cols[i % cols.length]}" stroke="${INK}" stroke-width="1.5"/><text y="2.6" text-anchor="middle" font-size="7" font-weight="700" fill="#fff">m</text></g>`;
      });
      return `<g transform="translate(${x} ${y}) scale(${o.s || 1})">${g}</g>`;
    },
    // 알록달록 동그란 주먹밥 접시(밥 + 계란·당근·김·완두콩 옷).
    riceballs(x, y, o) {
      const cols = ["#ffd34d", "#ff9f1c", "#2e3b2e", "#7cc26b", "#fff"];
      let g = `<ellipse cx="0" cy="8" rx="58" ry="16" fill="#fff" stroke="${INK}" stroke-width="2.2"/>`;
      [[-30, -4], [0, -8], [30, -4], [-15, -22], [15, -22]].forEach(([dx, dy], i) => {
        g += `<circle cx="${dx}" cy="${dy}" r="13" fill="#fffdf6" stroke="${INK}" stroke-width="1.8"/><path d="M${dx - 12} ${dy + 3} Q${dx} ${dy + 15} ${dx + 12} ${dy + 3}Z" fill="${cols[i]}" stroke="${INK}" stroke-width="1.2"/>`;
      });
      return `<g transform="translate(${x} ${y}) scale(${o.s || 1})">${g}</g>`;
    },
    // 원카드 카드. 기본은 바닥에 놓인 더미(뒷면)와 펼친 카드 한 장, fan: true 면 손에 든 부채꼴 카드.
    cards(x, y, o) {
      const s = o.s || 1;
      const face = (cx, cy, rot, mark, col) => `<g transform="translate(${cx} ${cy}) rotate(${rot})"><rect x="-14" y="-20" width="28" height="40" rx="4" fill="#fff" stroke="${INK}" stroke-width="2"/><text x="0" y="6" text-anchor="middle" font-size="17" font-weight="700" fill="${col}">${mark}</text></g>`;
      const back = (cx, cy, rot) => `<g transform="translate(${cx} ${cy}) rotate(${rot})"><rect x="-14" y="-20" width="28" height="40" rx="4" fill="#e0443e" stroke="${INK}" stroke-width="2"/><rect x="-9" y="-15" width="18" height="30" rx="2" fill="none" stroke="#fff" stroke-width="1.4"/></g>`;
      let g = "";
      if (o.fan) {
        [["♥", "#e0443e"], ["7", INK], ["♠", INK], ["A", "#e0443e"], ["♦", "#e0443e"]].slice(0, o.n || 5).forEach(([m, c], i, a) => {
          g += face((i - (a.length - 1) / 2) * 12, Math.abs(i - (a.length - 1) / 2) * 3, (i - (a.length - 1) / 2) * 14, m, c);
        });
      } else {
        g += back(-22, 2, -6) + back(-20, 0, 4) + back(-18, -2, -2) + face(22, 0, 8, o.mark || "7", o.col || "#e0443e");
      }
      return `<g transform="translate(${x} ${y}) rotate(${o.rot || 0}) scale(${s})">${g}</g>`;
    },
    // 눈사람 (나뭇가지 팔, 당근 코, 숯 단추). 키가 큰 편이라 서 있는 인물 옆에 둔다.
    snowman(x, y, o) {
      const s = o.s || 1;
      return `<g transform="translate(${x} ${y}) scale(${s})"><circle cx="0" cy="-34" r="34" fill="#fff" stroke="${INK}" stroke-width="2.4"/><circle cx="0" cy="-92" r="26" fill="#fff" stroke="${INK}" stroke-width="2.4"/><path d="M-30 -60 L-62 -78 M-52 -72 L-60 -90 M30 -60 L62 -76 M52 -70 L62 -88" stroke="#7a5230" stroke-width="3.2" stroke-linecap="round" fill="none"/><circle cx="-8" cy="-98" r="3.4" fill="${INK}"/><circle cx="8" cy="-98" r="3.4" fill="${INK}"/><path d="M0 -92 L22 -88 L0 -85Z" fill="#ff9f1c" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/><path d="M-10 -80 Q0 -73 10 -80" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="0" cy="-48" r="3.6" fill="${INK}"/><circle cx="0" cy="-34" r="3.6" fill="${INK}"/><circle cx="0" cy="-20" r="3.6" fill="${INK}"/><path d="M-4 -118 L-7 -132 M2 -118 L2 -134 M7 -117 L12 -130" stroke="#7a5230" stroke-width="2.4" stroke-linecap="round" fill="none"/></g>`;
    },
    // 무지개빛 망토 (목 위치가 x,y. 아래로 펼쳐진다). 인물 뒤(bp)에 두면 망토를 두른 모습이 된다.
    cape(x, y, o) {
      const w = o.w || 120, h = o.h || 150;
      const cols = ["#ff5c5c", "#ff9f1c", "#ffd34d", "#6cc27a", "#4c9fe0", "#8e5cc7"];
      const sw = w / cols.length;
      let g = "";
      cols.forEach((c, i) => {
        const x0 = -w / 2 + i * sw, x1 = x0 + sw;
        g += `<path d="M${x0 * 0.45} 0 L${x1 * 0.45} 0 L${x1} ${h} Q${(x0 + x1) / 2} ${h + 12} ${x0} ${h}Z" fill="${c}" stroke="${INK}" stroke-width="1.2"/>`;
      });
      return `<g transform="translate(${x} ${y}) rotate(${o.rot || 0}) scale(${o.s || 1})">${g}<path d="M${-w * 0.23} 0 L${w * 0.23} 0" stroke="${INK}" stroke-width="3"/></g>`;
    },
    // 거미줄 (x,y에서 dx,dy 쪽으로 뻗는다)
    web(x, y, o) {
      const dx = o.dx || 100, dy = o.dy || 0;
      let g = "";
      for (const k of [-10, 0, 10]) g += `<path d="M${x} ${y} Q${x + dx / 2} ${y + dy / 2 + k} ${x + dx} ${y + dy}" stroke="${INK}" stroke-width="4.2" fill="none" stroke-linecap="round"/>`;
      for (const k of [-10, 0, 10]) g += `<path d="M${x} ${y} Q${x + dx / 2} ${y + dy / 2 + k} ${x + dx} ${y + dy}" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>`;
      return `<g>${g}</g>`;
    },
    // 어드벤트 캘린더(24칸). open: 열린 칸 수, w: 폭
    advent(x, y, o) {
      const w = o.w || 170, h = w * 1.15, cols = 4, rows = 6, cw = (w - 20) / cols, ch = (h - 34) / rows;
      let g = `<rect x="${-w / 2}" y="${-h}" width="${w}" height="${h}" rx="8" fill="#c8342f" stroke="${INK}" stroke-width="2.6"/><path d="M${-w / 2 + 6} ${-h + 6} H${w / 2 - 6}" stroke="#ffd34d" stroke-width="3" stroke-dasharray="6 5"/><text x="0" y="${-h + 22}" text-anchor="middle" font-size="13" font-family="Jua, sans-serif" fill="#fff">메리 크리스마스</text>`;
      const open = o.open == null ? 0 : o.open;
      for (let i = 0; i < 24; i++) {
        const r = Math.floor(i / cols), c = i % cols, bx = -w / 2 + 10 + c * cw, by = -h + 28 + r * ch;
        const isOpen = i < open, fill = (r + c) % 2 ? "#2f8f5b" : "#e8564f";
        g += isOpen
          ? `<rect x="${bx + 2}" y="${by + 2}" width="${cw - 4}" height="${ch - 4}" rx="3" fill="#7a2a24" stroke="${INK}" stroke-width="1.2"/><path d="M${bx + 2} ${by + 2} L${bx - 5} ${by + 6} L${bx - 5} ${by + ch - 6} L${bx + 2} ${by + ch - 2}Z" fill="${fill}" stroke="${INK}" stroke-width="1"/>`
          : `<rect x="${bx + 2}" y="${by + 2}" width="${cw - 4}" height="${ch - 4}" rx="3" fill="${fill}" stroke="${INK}" stroke-width="1.2"/><text x="${bx + cw / 2}" y="${by + ch / 2 + 4}" text-anchor="middle" font-size="10" font-family="Jua, sans-serif" fill="#fff">${i + 1}</text>`;
      }
      return `<g transform="translate(${x} ${y}) rotate(${o.rot || 0})">${g}</g>`;
    },
    // 작은 장난감들. kind: penguin | dino | truck | bear | robot(허술한 직구) | duck(허술한 직구)
    minitoy(x, y, o) {
      const s = o.s || 1;
      const T = {
        penguin: `<ellipse cx="0" cy="-18" rx="13" ry="17" fill="#2d3340" stroke="${INK}" stroke-width="2"/><ellipse cx="0" cy="-14" rx="8" ry="11" fill="#fff"/><circle cx="-4" cy="-26" r="2" fill="#fff"/><circle cx="4" cy="-26" r="2" fill="#fff"/><path d="M-3 -21 L3 -21 L0 -17Z" fill="#ff9f1c"/><path d="M-6 0 h5 M1 0 h5" stroke="#ff9f1c" stroke-width="3" stroke-linecap="round"/><path d="M13 -18 h8 M21 -22 v8" stroke="#b9c2ca" stroke-width="2.4"/>`,
        dino: `<path d="M-18 0 Q-20 -18 -4 -20 Q4 -34 14 -30 Q20 -26 14 -22 Q10 -20 10 -14 Q16 -8 14 0Z" fill="#7cc8f2" stroke="${INK}" stroke-width="2"/><circle cx="11" cy="-26" r="1.6" fill="${INK}"/><path d="M-10 -20 l3 -6 l3 6 M-2 -21 l3 -6 l3 6" fill="#ffd34d" stroke="${INK}" stroke-width="1.2"/><path d="M-12 -12 l2 -2 M2 -10 l2 -2" stroke="#fff" stroke-width="2"/>`,
        truck: `<rect x="-20" y="-20" width="26" height="14" rx="2" fill="#e8564f" stroke="${INK}" stroke-width="2"/><rect x="6" y="-16" width="14" height="10" rx="2" fill="#e8564f" stroke="${INK}" stroke-width="2"/><rect x="9" y="-14" width="8" height="5" fill="#bfe7ff"/><path d="M-18 -24 L4 -28" stroke="#c9d3dc" stroke-width="3"/><circle cx="-12" cy="-4" r="4.5" fill="${INK}"/><circle cx="12" cy="-4" r="4.5" fill="${INK}"/>`,
        bear: `<circle cx="-9" cy="-30" r="5" fill="#f2c48a" stroke="${INK}" stroke-width="1.6"/><circle cx="9" cy="-30" r="5" fill="#f2c48a" stroke="${INK}" stroke-width="1.6"/><circle cx="0" cy="-22" r="12" fill="#f2c48a" stroke="${INK}" stroke-width="2"/><ellipse cx="0" cy="-4" rx="11" ry="9" fill="#f2c48a" stroke="${INK}" stroke-width="2"/><circle cx="-4" cy="-24" r="1.6" fill="${INK}"/><circle cx="4" cy="-24" r="1.6" fill="${INK}"/><ellipse cx="0" cy="-19" rx="3" ry="2" fill="${INK}"/>`,
        robot: `<rect x="-10" y="-34" width="20" height="14" rx="2" fill="#b9c2ca" stroke="${INK}" stroke-width="2"/><circle cx="-4" cy="-27" r="2" fill="${INK}"/><circle cx="5" cy="-28" r="3" fill="${INK}"/><rect x="-12" y="-20" width="24" height="18" rx="2" fill="#9aa7b2" stroke="${INK}" stroke-width="2"/><path d="M-12 -14 L-22 -6" stroke="#9aa7b2" stroke-width="5" stroke-linecap="round"/><path d="M20 4 L28 -2" stroke="#9aa7b2" stroke-width="5" stroke-linecap="round"/><path d="M14 -14 L18 -10" stroke="${INK}" stroke-width="1.2" stroke-dasharray="2 2"/>`,
        duck: `<ellipse cx="0" cy="-10" rx="14" ry="10" fill="#ffd34d" stroke="${INK}" stroke-width="2"/><circle cx="8" cy="-24" r="8" fill="#ffd34d" stroke="${INK}" stroke-width="2"/><circle cx="6" cy="-27" r="1.6" fill="${INK}"/><circle cx="12" cy="-22" r="1.6" fill="${INK}"/><path d="M14 -22 l7 1 l-7 3Z" fill="#ff9f1c" stroke="${INK}" stroke-width="1"/>`,
      };
      return `<g transform="translate(${x} ${y}) rotate(${o.rot || 0}) scale(${s})">${T[o.kind || "penguin"] || T.penguin}</g>`;
    },
    // 인형 더미(곰·토끼·공룡·펭귄). n: 개수, w: 퍼지는 폭
    plushies(x, y, o) {
      const kinds = ["bear", "dino", "penguin", "bear", "duck", "dino", "bear", "penguin"];
      const n = o.n || 6, w = o.w || 160;
      let g = "";
      for (let i = 0; i < n; i++) {
        const dx = -w / 2 + (w / Math.max(1, n - 1)) * i, dy = -((i * 37) % 3) * 10, rot = ((i * 53) % 40) - 20;
        g += PROPS.minitoy(dx, dy, { kind: kinds[i % kinds.length], s: (o.s || 1.4) * (0.85 + ((i * 29) % 4) * 0.08), rot });
      }
      return `<g transform="translate(${x} ${y})">${g}</g>`;
    },
    // 교육용 나무 블록 더미
    blocks(x, y, o) {
      const cols = ["#e8564f", "#ffd34d", "#4c9fe0", "#6cc27a", "#b57be0"];
      let g = "";
      [[-26, 0, 20, 20], [-4, 0, 20, 20], [18, 0, 20, 20], [-15, -20, 20, 20], [7, -20, 20, 20]].forEach(([bx, by, w, h], i) => { g += `<rect x="${bx}" y="${by - h}" width="${w}" height="${h}" rx="2" fill="${cols[i]}" stroke="${INK}" stroke-width="1.8"/><text x="${bx + w / 2}" y="${by - 5}" text-anchor="middle" font-size="11" font-family="Jua, sans-serif" fill="#fff">${["A", "1", "△", "B", "2"][i]}</text>`; });
      g += `<path d="M-4 -40 L6 -58 L16 -40Z" fill="#ff9f1c" stroke="${INK}" stroke-width="1.8"/>`;
      return `<g transform="translate(${x} ${y}) scale(${o.s || 1})">${g}</g>`;
    },
    // 아이가 직접 그린 그림(사진에서 오려 낸 webtoon/art/이름.webp). src: 파일 이름, w: 폭, frame: 액자/테이프
    kidpic(x, y, o) {
      const w = o.w || 120, h = w * (o.r || 1.48);
      const tape = `<rect x="${-w / 2 - 14}" y="${-h - 12}" width="${w * 0.3}" height="14" fill="#f2d48a" opacity=".8" transform="rotate(-28 ${-w / 2} ${-h})"/><rect x="${w / 2 - w * 0.3 + 14}" y="${-h - 12}" width="${w * 0.3}" height="14" fill="#f2d48a" opacity=".8" transform="rotate(28 ${w / 2} ${-h})"/>`;
      const paper = o.frame === false ? "" : `<rect x="${-w / 2 - 8}" y="${-h - 8}" width="${w + 16}" height="${h + 16}" fill="#fffaf0" stroke="#b8a898" stroke-width="2"/>`;
      return `<g transform="translate(${x} ${y}) rotate(${o.rot || 0})">${paper}<image href="art/${o.src || "taeo-tree"}.webp" x="${-w / 2}" y="${-h}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet"/>${o.frame === false ? "" : tape}</g>`;
    },
    // 해외 직구 회색 택배 봉투. t: 송장 글씨
    parcel(x, y, o) {
      return `<g transform="translate(${x} ${y}) rotate(${o.rot || 0}) scale(${o.s || 1})"><path d="M-44 0 L-48 -54 Q-46 -62 -36 -62 L36 -62 Q46 -62 48 -54 L44 0Z" fill="#a9b0b8" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/><path d="M-46 -50 H46" stroke="${INK}" stroke-width="1.2" opacity=".35"/><rect x="-30" y="-42" width="44" height="28" rx="2" fill="#fff" stroke="${INK}" stroke-width="1.4"/><path d="M-26 -34 h30 M-26 -27 h22 M-26 -20 h26" stroke="#8a929a" stroke-width="1.6"/><rect x="18" y="-40" width="18" height="10" fill="#e8564f" opacity=".85"/><text x="0" y="-4" text-anchor="middle" font-size="9" font-family="monospace" fill="#3d3a38">${o.t || "INTL"}</text></g>`;
    },
    // 노래하고 춤추는 LED 오리(허술한 직구). lights: 불빛 번쩍, cover: 위장 표지 글씨(대충 쓴 낙서), dice: 주사위 올리기
    ledduck(x, y, o) {
      let g = `<ellipse cx="0" cy="-4" rx="46" ry="8" fill="#000" opacity=".12"/><rect x="-34" y="-22" width="68" height="20" rx="6" fill="#4c9fe0" stroke="${INK}" stroke-width="2.2"/><circle cx="-18" cy="-12" r="5" fill="#e0443e" stroke="${INK}" stroke-width="1.6"/><circle cx="0" cy="-12" r="3" fill="#fff" stroke="${INK}" stroke-width="1.2"/><circle cx="12" cy="-12" r="3" fill="#fff" stroke="${INK}" stroke-width="1.2"/><circle cx="24" cy="-12" r="3" fill="#fff" stroke="${INK}" stroke-width="1.2"/>`;
      g += `<ellipse cx="-2" cy="-48" rx="34" ry="26" fill="#ffd34d" stroke="${INK}" stroke-width="2.6"/><path d="M-30 -56 q-14 -6 -12 8 q6 0 12 -2" fill="#ffd34d" stroke="${INK}" stroke-width="2"/><path d="M-8 -50 q10 10 22 -2" stroke="#e3a600" stroke-width="2.2" fill="none"/><circle cx="18" cy="-86" r="20" fill="#ffd34d" stroke="${INK}" stroke-width="2.6"/><path d="M34 -86 l18 2 l-18 8Z" fill="#ff9f1c" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><circle cx="16" cy="-92" r="3.4" fill="${INK}"/><circle cx="27" cy="-89" r="2.2" fill="${INK}"/><path d="M8 -106 l-3 -9 M16 -107 l1 -10 M23 -105 l5 -8" stroke="${INK}" stroke-width="2" stroke-linecap="round"/><path d="M-4 -70 h40" stroke="#ff5c7c" stroke-width="5" stroke-linecap="round"/>`;
      if (o.lights) {
        const cs = ["#ff5c7c", "#4cd2ff", "#7dff9a", "#ffe066", "#c77dff", "#ff9f1c"];
        let rays = "";
        for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, r1 = 78, r2 = 104; rays += `<path d="M${Math.cos(a) * r1} ${-56 + Math.sin(a) * r1 * 0.8} L${Math.cos(a) * r2} ${-56 + Math.sin(a) * r2 * 0.8}" stroke="${cs[i % 6]}" stroke-width="5" stroke-linecap="round"/>`; }
        g = rays + g;
        [-26, -10, 6, 22].forEach((dx, i) => { g += `<circle cx="${dx}" cy="-30" r="4" fill="${cs[i]}" stroke="${INK}" stroke-width="1"/>`; });
      }
      if (o.cover) {
        g += `<g transform="rotate(-6)"><rect x="-48" y="-78" width="70" height="54" rx="2" fill="#fffdf5" stroke="${INK}" stroke-width="2"/><path d="M-48 -78 v54" stroke="#e8564f" stroke-width="4"/>`;
        String(o.cover).split("|").forEach((l, i) => { g += `<text x="-12" y="${-60 + i * 13}" text-anchor="middle" font-size="11" font-family="Jua, sans-serif" fill="${["#e0443e", "#4c9fe0", "#2f8f5b", "#b57be0"][i % 4]}" transform="rotate(${(i % 2 ? 4 : -5)} -12 ${-60 + i * 13})">${l}</text>`; });
        g += `<path d="M-40 -30 q8 -6 14 0 t14 0" stroke="#ff9f1c" stroke-width="2" fill="none"/></g>`;
      }
      if (o.dice) g += PROPS.dice(-26, -2, { s: 0.7, n: 5 }) + PROPS.dice(30, -2, { s: 0.7, n: 3, rot: 14 });
      return `<g transform="translate(${x} ${y}) rotate(${o.rot || 0}) scale(${o.s || 1})">${g}</g>`;
    },
    // 주사위. n: 윗면 눈(1~6)
    dice(x, y, o) {
      const P = { 1: [[0, 0]], 2: [[-6, -6], [6, 6]], 3: [[-6, -6], [0, 0], [6, 6]], 4: [[-6, -6], [6, -6], [-6, 6], [6, 6]], 5: [[-6, -6], [6, -6], [0, 0], [-6, 6], [6, 6]], 6: [[-6, -7], [6, -7], [-6, 0], [6, 0], [-6, 7], [6, 7]] }[o.n || 5];
      return `<g transform="translate(${x} ${y}) rotate(${o.rot || 0}) scale(${o.s || 1})"><rect x="-13" y="-26" width="26" height="26" rx="5" fill="#fff" stroke="${INK}" stroke-width="2.2"/>${P.map(([a, b]) => `<circle cx="${a}" cy="${b - 13}" r="2.6" fill="${(o.n || 5) === 1 ? "#e0443e" : INK}"/>`).join("")}</g>`;
    },
    // 담요로 꽁꽁 싸맨 꾸러미(속에서 뭔가 들썩). c: 담요 색
    wrapped(x, y, o) {
      const c = o.c || "#8fc7ff";
      return `<g transform="translate(${x} ${y}) rotate(${o.rot || 0}) scale(${o.s || 1})"><path d="M-50 0 Q-60 -40 -34 -70 Q-6 -92 26 -78 Q58 -60 52 -20 Q50 0 40 0Z" fill="${c}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/><path d="M-30 -60 q20 12 50 -4 M-40 -30 q30 14 80 0" stroke="${INK}" stroke-width="1.6" fill="none" opacity=".45"/><path d="M0 -82 q-10 -16 4 -24 q10 8 4 22" fill="${c}" stroke="${INK}" stroke-width="2.2"/><path d="M-6 -78 q8 -6 16 0" stroke="#e8564f" stroke-width="5" stroke-linecap="round" fill="none"/>${[[-30, -46], [6, -50], [30, -34], [-12, -20], [18, -14]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="4" fill="#fff" opacity=".6"/>`).join("")}</g>`;
    },
    // 학교 교문 (벽돌 기둥 두 개와 현판). w: 기둥 사이 폭
    schoolgate(x, y, o) {
      const w = o.w || 220, pill = (px) => `<rect x="${px - 18}" y="-170" width="36" height="170" fill="#c9714f" stroke="${INK}" stroke-width="2.4"/><path d="M${px - 18} -130 h36 M${px - 18} -90 h36 M${px - 18} -50 h36 M${px} -170 v40 M${px - 9} -130 v40 M${px + 9} -90 v40 M${px} -50 v50" stroke="#8e4a32" stroke-width="1.2"/><rect x="${px - 22}" y="-180" width="44" height="12" rx="3" fill="#9aa3ad" stroke="${INK}" stroke-width="2"/>`;
      return `<g transform="translate(${x} ${y}) scale(${o.s || 1})">${pill(-w / 2)}${pill(w / 2)}<rect x="${-w / 2 - 6}" y="-158" width="${w + 12}" height="26" rx="4" fill="#2f6b4f" stroke="${INK}" stroke-width="2.2"/><text x="0" y="-139" text-anchor="middle" font-size="15" font-family="Jua, sans-serif" fill="#fff">${o.t || "햇살초등학교"}</text></g>`;
    },
    // 아이 손글씨(hand.js). t: 글, (x, y) = 첫 글자 왼쪽 위, size: 글자 크기, who: "jaei", align: "center" 이면 x 가 가운데
    hand(x, y, o) {
      const H = (typeof window !== "undefined" ? window : globalThis).Handwriting;
      if (!H) return `<text x="${x}" y="${y + (o.size || 30) * 0.8}" font-size="${(o.size || 30) * 0.8}" font-family="Jua, sans-serif" fill="#3a383e">${o.t || ""}</text>`;
      return `<g transform="rotate(${o.rot || 0} ${x} ${y})">${H.svg(o.t || "", x, y, o)}</g>`;
    },
    // 에메넴이 가득 든 유리병. t: 병에 붙은 쪽지 글("상금")
    jar(x, y, o) {
      const s = o.s || 1, cols = ["#e0443e", "#ffd34d", "#3b9cff", "#4caf50", "#ff9f1c", "#8b5a2b"];
      let g = "";
      const rows = o.n == null ? 6 : o.n;
      for (let r = 0; r < rows; r++) for (let i = 0; i < 6; i++) g += `<ellipse cx="${-32 + i * 12.6 + (r % 2) * 3}" cy="${-9 - r * 11}" rx="7" ry="5.6" fill="${cols[(i * 5 + r * 3) % 6]}" stroke="${INK}" stroke-width="1.2"/>`;
      const tag = o.t ? `<g transform="rotate(-4)"><rect x="-27" y="-50" width="54" height="26" rx="4" fill="#fffdf5" stroke="${INK}" stroke-width="2"/><text y="-31" text-anchor="middle" font-size="17" font-family="Jua, sans-serif" fill="#d2462f">${o.t}</text></g>` : "";
      const lid = o.open ? "" : `<rect x="-36" y="-104" width="72" height="16" rx="5" fill="#e2557f" stroke="${INK}" stroke-width="2.4"/>`;
      return `<g transform="translate(${x} ${y}) rotate(${o.rot || 0}) scale(${s})"><path d="M-34 -88 H34 Q44 -84 44 -70 V-10 Q44 0 34 0 H-34 Q-44 0 -44 -10 V-70 Q-44 -84 -34 -88Z" fill="#eaf7ff" stroke="${INK}" stroke-width="2.6"/>${g}<path d="M-36 -74 V-16" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>${lid}${tag}</g>`;
    },
    // 벽의 전등 스위치. off: true 면 꺼진 쪽.
    lightswitch(x, y, o) {
      return `<g transform="translate(${x} ${y}) scale(${o.s || 1})"><rect x="-17" y="-25" width="34" height="50" rx="6" fill="#fff" stroke="${INK}" stroke-width="2.4"/><rect x="-9" y="-15" width="18" height="30" rx="3" fill="#f1ede6" stroke="${INK}" stroke-width="1.8"/><rect x="-9" y="${o.off ? 0 : -15}" width="18" height="15" rx="3" fill="${o.off ? "#c9c3b8" : "#ffe27a"}" stroke="${INK}" stroke-width="1.8"/></g>`;
    },
    // 불 꺼진 깜깜한 데서 반짝이는 눈 한 쌍. look: -1 왼쪽, 1 오른쪽
    darkeyes(x, y, o) {
      const l = (o.look || 0) * 4;
      return `<g transform="translate(${x} ${y}) scale(${o.s || 1})">${[-16, 16].map((d) => `<ellipse cx="${d}" rx="13" ry="10" fill="#fffdf5"/><ellipse cx="${d + l}" rx="4.5" ry="8" fill="${EYE}"/>`).join("")}</g>`;
    },
    // 벽시계 + 경과 시간 띠. h: 시침 위치(시), t: 띠 글자("1시간 경과")
    wallclock(x, y, o) {
      const h = o.h == null ? 3 : o.h, m = o.m || 0, s = o.s || 1;
      const ha = ((h % 12) + m / 60) * 30 - 90, ma = m * 6 - 90, rad = (d) => (d * Math.PI) / 180;
      let ticks = "";
      for (let i = 0; i < 12; i++) { const a = rad(i * 30); ticks += `<path d="M${Math.cos(a) * 22} ${Math.sin(a) * 22} L${Math.cos(a) * 26} ${Math.sin(a) * 26}" stroke="${INK}" stroke-width="2"/>`; }
      const tag = o.t ? `<rect x="-40" y="36" width="80" height="22" rx="11" fill="${o.c || "#ff8fa3"}" stroke="${INK}" stroke-width="2"/><text x="0" y="52" text-anchor="middle" font-size="13" font-family="Jua, sans-serif" fill="#fff">${o.t}</text>` : "";
      return `<g transform="translate(${x} ${y}) scale(${s})"><circle r="31" fill="#fffdf5" stroke="${INK}" stroke-width="3"/>${ticks}<path d="M0 0 L${Math.cos(rad(ha)) * 14} ${Math.sin(rad(ha)) * 14}" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/><path d="M0 0 L${Math.cos(rad(ma)) * 21} ${Math.sin(rad(ma)) * 21}" stroke="#e0443e" stroke-width="2.2" stroke-linecap="round"/><circle r="2.6" fill="${INK}"/>${tag}</g>`;
    },
    // 블록 오르골 (생일 선물). lights: 불빛, done: false 면 반쯤 조립(받침과 꽃밭만), cats: 작은 흰 고양이 인형 두 개
    orgel(x, y, o) {
      const s = o.s || 1, done = o.done !== false;
      const fl = (fx, fy, c, r = 6) => `<g transform="translate(${fx} ${fy})">${[0, 72, 144, 216, 288].map((d) => `<circle cx="${(Math.cos((d * Math.PI) / 180) * r * 0.7).toFixed(1)}" cy="${(Math.sin((d * Math.PI) / 180) * r * 0.7).toFixed(1)}" r="${r * 0.55}" fill="${c}" stroke="${INK}" stroke-width="1"/>`).join("")}<circle r="${r * 0.35}" fill="#fff3a8"/></g>`;
      const cols = ["#ffb3c7", "#ffd6e0", "#bfeee0", "#fff1a8", "#f7a1c4", "#cfe9ff"];
      let g = `<path d="M-62 0 L-70 -30 L70 -30 L62 0Z" fill="#bfeee0" stroke="${INK}" stroke-width="2.6"/><path d="M-70 -30 L-64 -42 L64 -42 L70 -30Z" fill="#f7c6d4" stroke="${INK}" stroke-width="2.2"/>`;
      [-40, 0, 40].forEach((hx) => { g += `<path d="M${hx - 6} -16 q6 -6 12 0 q-6 6 -12 0Z" fill="#f78fb3"/>`; });
      // 꽃밭
      for (let i = 0; i < 14; i++) g += fl(-56 + i * 8.6, -48 - ((i * 37) % 3) * 6, cols[i % 6], 6);
      if (done) {
        g += `<rect x="-14" y="-118" width="34" height="66" fill="#ffd1df" stroke="${INK}" stroke-width="2.2"/><path d="M-14 -118 h34 M-14 -100 h34 M-14 -82 h34" stroke="${INK}" stroke-width="1" opacity=".4"/>`;
        g += `<rect x="-6" y="-158" width="18" height="44" fill="#ff8fb3" stroke="${INK}" stroke-width="2.2"/><path d="M-10 -158 L3 -186 L16 -158Z" fill="#ffe3ee" stroke="${INK}" stroke-width="2"/><path d="M3 -186 V-204" stroke="#d4a017" stroke-width="2.6"/><path d="M3 -204 l14 4 l-14 4Z" fill="#ffd34d" stroke="${INK}" stroke-width="1.2"/>`;
        g += `<path d="M24 -110 L32 -150 L40 -110Z" fill="#ffe3ee" stroke="${INK}" stroke-width="2"/><path d="M32 -150 V-162" stroke="#d4a017" stroke-width="2.2"/>`;
        g += `<path d="M-40 -150 A32 32 0 1 0 -40 -86 A44 44 0 0 1 -40 -150Z" fill="#fff3a0" stroke="${INK}" stroke-width="2.4"/>`;
        for (let i = 0; i < 12; i++) g += fl(-30 + ((i * 23) % 70), -60 - ((i * 31) % 70), cols[(i + 2) % 6], 5.5);
        if (o.cats !== false) {
          const cat = (cx, cy, c) => `<g transform="translate(${cx} ${cy})"><rect x="-8" y="-6" width="16" height="16" rx="4" fill="${c}" stroke="${INK}" stroke-width="1.6"/><ellipse cx="0" cy="-14" rx="12" ry="10" fill="#fff" stroke="${INK}" stroke-width="1.8"/><path d="M-10 -20 l2 -9 l6 6Z M10 -20 l-2 -9 l-6 6Z" fill="#fff" stroke="${INK}" stroke-width="1.6"/><circle cx="-4" cy="-14" r="1.4" fill="${INK}"/><circle cx="4" cy="-14" r="1.4" fill="${INK}"/><ellipse cx="0" cy="-11" rx="1.6" ry="1.1" fill="#ffd34d"/></g>`;
          g += cat(44, -96, "#ff9fc0") + cat(-26, -58, "#9fd8e8");
        }
      }
      if (o.lights) {
        let glow = `<ellipse cx="0" cy="-90" rx="${done ? 110 : 80}" ry="${done ? 120 : 50}" fill="#fff3b0" opacity=".35"/>`;
        let bulbs = "";
        for (let i = 0; i < 16; i++) { const bx = -60 + ((i * 41) % 120), by = -30 - ((i * 53) % (done ? 170 : 40)); bulbs += `<circle cx="${bx}" cy="${by}" r="3" fill="${i % 3 ? "#ffd34d" : "#ff9fc0"}"/><circle cx="${bx}" cy="${by}" r="7" fill="#fff6a8" opacity=".45"/>`; }
        g = glow + g + bulbs;
      }
      return `<g transform="translate(${x} ${y}) scale(${s})">${g}</g>`;
    },
    // 오르골 블록 상자. side: true 면 옆면 문구(두뇌 발달·집중력 향상)를 크게
    orgelbox(x, y, o) {
      const s = o.s || 1;
      let g = `<rect x="-62" y="-80" width="124" height="80" rx="4" fill="#ffd6e4" stroke="${INK}" stroke-width="2.6"/><rect x="-54" y="-72" width="74" height="64" rx="3" fill="#eef7ff" stroke="${INK}" stroke-width="1.6"/>`;
      g += `<g transform="translate(-17 -8) scale(0.32)">${PROPS.orgel(0, 0, { done: true })}</g>`;
      g += `<text x="42" y="-50" text-anchor="middle" font-size="11" font-family="Jua, sans-serif" fill="#d2462f">블록</text><text x="42" y="-36" text-anchor="middle" font-size="11" font-family="Jua, sans-serif" fill="#d2462f">오르골</text><text x="42" y="-18" text-anchor="middle" font-size="9" font-family="Jua, sans-serif" fill="#7a5c3b">1,288pcs</text>`;
      if (o.side) g += `<rect x="-60" y="4" width="120" height="22" rx="5" fill="#fff4c2" stroke="${INK}" stroke-width="2"/><text x="0" y="20" text-anchor="middle" font-size="12" font-family="Jua, sans-serif" fill="#3a383e">두뇌 발달·집중력 향상</text>`;
      return `<g transform="translate(${x} ${y}) rotate(${o.rot || 0}) scale(${s})">${g}</g>`;
    },
    // 바닥에 쏟아진 초소형 파스텔 블록 더미. w: 퍼지는 폭, n: 개수, bags: 색깔별 봉지 줄 세우기
    tinybricks(x, y, o) {
      const w = o.w || 300, n = o.n || 60;
      const cols = ["#ffb3c7", "#ffd6e0", "#bfeee0", "#fff1a8", "#f7a1c4", "#cfe9ff", "#e6d4ff"];
      let g = "";
      for (let i = 0; i < n; i++) {
        const bx = -w / 2 + ((i * 61) % 100) / 100 * w, by = -((i * 37) % 23) - (Math.abs((i * 61) % 100 - 50) < 20 ? ((i * 13) % 14) : 0), c = cols[i % 7];
        g += i % 3 === 0
          ? `<g transform="translate(${bx.toFixed(1)} ${by})">${[0, 72, 144, 216, 288].map((d) => `<circle cx="${(Math.cos((d * Math.PI) / 180) * 3).toFixed(1)}" cy="${(Math.sin((d * Math.PI) / 180) * 3).toFixed(1)}" r="2.6" fill="${c}" stroke="${INK}" stroke-width=".8"/>`).join("")}</g>`
          : `<rect x="${(bx - 4).toFixed(1)}" y="${by - 4}" width="8" height="6" rx="1" fill="${c}" stroke="${INK}" stroke-width=".9" transform="rotate(${((i * 29) % 60) - 30} ${bx.toFixed(1)} ${by})"/>`;
      }
      if (o.bags) cols.slice(0, 5).forEach((c, i) => { g += `<rect x="${w / 2 - 40 - i * 22}" y="-56" width="18" height="26" rx="3" fill="${c}" stroke="${INK}" stroke-width="1.6" opacity=".95"/><text x="${w / 2 - 31 - i * 22}" y="-38" text-anchor="middle" font-size="9" font-family="Jua, sans-serif" fill="#3a383e">${i + 1}</text>`; });
      return `<g transform="translate(${x} ${y})">${g}</g>`;
    },
    // 줄넘기. (x, y) = 뛰는 사람 발 가운데. w: 손잡이 사이 폭, h: 사람 키, up: 줄이 머리 위(기본은 발밑), blur: 휙휙 잔상, c: 줄 색
    jumprope(x, y, o) {
      const w = o.w || 70, h = o.h || 120, c = o.c || "#e2557f", hy = y - h * 0.45;
      const arc = (k, op) => o.up
        ? `<path d="M${x - w / 2} ${hy} Q${x} ${y - h - 50 - k} ${x + w / 2} ${hy}" fill="none" stroke="${c}" stroke-width="${3.2 - k / 12}" opacity="${op}"/>`
        : `<path d="M${x - w / 2} ${hy} Q${x} ${y + 30 + k} ${x + w / 2} ${hy}" fill="none" stroke="${c}" stroke-width="${3.2 - k / 12}" opacity="${op}"/>`;
      let g = arc(0, 1);
      if (o.blur) g += arc(14, 0.45) + arc(26, 0.25) + (o.up ? "" : `<path d="M${x - w / 2} ${hy} Q${x} ${y - h - 50} ${x + w / 2} ${hy}" fill="none" stroke="${c}" stroke-width="2" opacity=".35"/>`);
      const hd = (hx) => `<rect x="${hx - 4}" y="${hy - 13}" width="8" height="20" rx="4" fill="#ffd34d" stroke="${INK}" stroke-width="1.8"/>`;
      return `<g>${g}${hd(x - w / 2)}${hd(x + w / 2)}</g>`;
    },
    // 몸에 칭칭 감긴 줄넘기 줄(번데기). (x, y) = 감긴 몸 가운데
    ropewrap(x, y, o) {
      const c = o.c || "#4c9fe0", w = o.w || 50;
      let g = "";
      for (let i = 0; i < 5; i++) g += `<ellipse cx="${x}" cy="${y - 30 + i * 13}" rx="${w / 2}" ry="7" fill="none" stroke="${c}" stroke-width="4" transform="rotate(${i % 2 ? 8 : -8} ${x} ${y - 30 + i * 13})"/>`;
      g += `<path d="M${x + w / 2} ${y + 20} q20 10 34 0" fill="none" stroke="${c}" stroke-width="4"/><rect x="${x + w / 2 + 30}" y="${y + 10}" width="8" height="18" rx="4" fill="#ffd34d" stroke="${INK}" stroke-width="1.6"/>`;
      return `<g>${g}</g>`;
    },
    // 체크 목록 판(하교 루틴 등). t: 제목, items: [["알림장 확인", true], ...], w: 폭
    checklist(x, y, o) {
      const items = o.items || [], w = o.w || 170, lh = 22, h = 34 + items.length * lh;
      let g = `<rect x="${x - w / 2}" y="${y}" width="${w}" height="${h}" rx="10" fill="#fffdf5" stroke="${INK}" stroke-width="2.4"/><text x="${x}" y="${y + 22}" text-anchor="middle" font-size="14" font-family="Jua, sans-serif" fill="#d2462f">${o.t || ""}</text>`;
      items.forEach(([t, ok], i) => {
        const yy = y + 34 + i * lh;
        g += `<rect x="${x - w / 2 + 12}" y="${yy}" width="14" height="14" rx="3" fill="#fff" stroke="${INK}" stroke-width="1.6"/>${ok ? `<path d="M${x - w / 2 + 14} ${yy + 7} l4 4 l9 -10" stroke="#2f8f5b" stroke-width="2.6" fill="none" stroke-linecap="round"/>` : ""}<text x="${x - w / 2 + 34}" y="${yy + 12}" font-size="13" font-family="Jua, sans-serif" fill="#3a383e">${t}</text>`;
      });
      return `<g transform="rotate(${o.rot || 0} ${x} ${y})">${g}</g>`;
    },
    // 벽 달력. t: 달 이름, mark: 동그라미 칠 칸 번호(1~35), note: 칸 위 작은 글씨
    calendar(x, y, o) {
      const s = o.s || 1;
      let g = `<rect x="-46" y="-56" width="92" height="96" rx="5" fill="#fff" stroke="${INK}" stroke-width="2.4"/><rect x="-46" y="-56" width="92" height="20" rx="5" fill="#e8564f" stroke="${INK}" stroke-width="2.4"/><text x="0" y="-41" text-anchor="middle" font-size="12" font-family="Jua, sans-serif" fill="#fff">${o.t || "12월"}</text>`;
      for (let i = 0; i < 35; i++) { const cx = -38 + (i % 7) * 12.6, cy = -26 + Math.floor(i / 7) * 13; g += `<rect x="${cx - 4}" y="${cy - 4}" width="8" height="8" fill="${i % 7 === 0 ? "#ffe0e0" : "#f2f4f7"}"/>`; if (o.mark === i + 1) g += `<circle cx="${cx}" cy="${cy}" r="7" fill="none" stroke="#e0443e" stroke-width="2"/>`; }
      if (o.note) g += `<text x="0" y="52" text-anchor="middle" font-size="11" font-family="Jua, sans-serif" fill="#d2462f">${o.note}</text>`;
      return `<g transform="translate(${x} ${y}) scale(${s})">${g}</g>`;
    },
    // 노트북(화상회의 화면). on: 화면에 작은 얼굴 칸들
    laptop(x, y, o) {
      const s = o.s || 1;
      let scr = `<rect x="-46" y="-64" width="92" height="58" rx="4" fill="#2f3440" stroke="${INK}" stroke-width="2.4"/><rect x="-41" y="-59" width="82" height="48" fill="#cfe6ff"/>`;
      if (o.on) [[-30, -48], [-2, -48], [26, -48], [-16, -26], [12, -26]].forEach(([fx, fy], i) => { scr += `<rect x="${fx - 11}" y="${fy - 9}" width="22" height="18" fill="${["#ffe0b8", "#d8f0d8", "#e8dcff", "#fff1a8", "#ffd6e0"][i]}" stroke="#7a8796" stroke-width="1"/><circle cx="${fx}" cy="${fy - 1}" r="4" fill="#fff" stroke="#7a8796" stroke-width="1"/>`; });
      return `<g transform="translate(${x} ${y}) scale(${s})">${scr}<path d="M-56 -6 H56 L48 4 H-48Z" fill="#c9ced6" stroke="${INK}" stroke-width="2.2"/></g>`;
    },
    // 놀이터 미끄럼틀
    slide(x, y, o) {
      const s = o.s || 1;
      return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-40 0 V-110 M-10 0 V-110" stroke="#4c9fe0" stroke-width="7"/><path d="M-44 -110 H-6" stroke="#4c9fe0" stroke-width="7"/>${[0, 1, 2, 3].map((i) => `<path d="M-40 ${-22 - i * 24} H-10" stroke="#4c9fe0" stroke-width="4"/>`).join("")}<path d="M-10 -110 Q30 -100 50 -30 Q60 0 90 0" fill="none" stroke="#ffd34d" stroke-width="16" stroke-linecap="round"/><path d="M-10 -110 Q30 -100 50 -30 Q60 0 90 0" fill="none" stroke="${INK}" stroke-width="2" opacity=".3"/><path d="M-50 -110 L-25 -140 L0 -110Z" fill="#e8564f" stroke="${INK}" stroke-width="2"/></g>`;
    },
    // 주방 타이머 (숫자 창). t: 표시 글자
    timer(x, y, o) {
      return `<g transform="translate(${x} ${y}) rotate(${o.rot || 0}) scale(${o.s || 1})"><rect x="-38" y="-62" width="76" height="62" rx="14" fill="${o.c || "#ffcf5c"}" stroke="${INK}" stroke-width="2.6"/><rect x="-28" y="-52" width="56" height="24" rx="5" fill="#24323a" stroke="${INK}" stroke-width="1.6"/><text x="0" y="-34" text-anchor="middle" font-size="17" font-family="monospace" font-weight="700" fill="#7dff9a">${o.t || "03:00"}</text><circle cx="-14" cy="-14" r="6" fill="#fff" stroke="${INK}" stroke-width="1.6"/><circle cx="0" cy="-14" r="6" fill="#fff" stroke="${INK}" stroke-width="1.6"/><circle cx="14" cy="-14" r="6" fill="#ff6b6b" stroke="${INK}" stroke-width="1.6"/></g>`;
    },
    // 점핑 곰돌이 (스프링 달린 아기 놀이기구). 인물은 따로 그려서 등(y - 92 쯤)에 앉힌다.
    springbear(x, y, o) {
      let coil = "";
      for (let i = 0; i < 5; i++) coil += `<ellipse cx="0" cy="${-12 - i * 9}" rx="16" ry="4" fill="none" stroke="#9aa3ad" stroke-width="3.4"/>`;
      const c = o.c || "#d9a066", d = "#f3d3a8";
      return `<g transform="translate(${x} ${y}) scale(${o.s || 1})"><ellipse cx="0" cy="-4" rx="46" ry="9" fill="#8fd0ff" stroke="${INK}" stroke-width="2.4"/>${coil}<ellipse cx="-4" cy="-82" rx="50" ry="26" fill="${c}" stroke="${INK}" stroke-width="2.6"/><ellipse cx="-34" cy="-62" rx="10" ry="8" fill="${c}" stroke="${INK}" stroke-width="2.2"/><ellipse cx="24" cy="-62" rx="10" ry="8" fill="${c}" stroke="${INK}" stroke-width="2.2"/><circle cx="-54" cy="-92" r="7" fill="${c}" stroke="${INK}" stroke-width="2"/><circle cx="46" cy="-116" r="26" fill="${c}" stroke="${INK}" stroke-width="2.6"/><circle cx="30" cy="-138" r="9" fill="${c}" stroke="${INK}" stroke-width="2.2"/><circle cx="30" cy="-138" r="4.5" fill="${d}"/><circle cx="64" cy="-136" r="9" fill="${c}" stroke="${INK}" stroke-width="2.2"/><circle cx="64" cy="-136" r="4.5" fill="${d}"/><ellipse cx="54" cy="-106" rx="12" ry="9" fill="${d}" stroke="${INK}" stroke-width="1.6"/><ellipse cx="56" cy="-109" rx="4" ry="3" fill="${INK}"/><path d="M52 -101 q4 4 8 0" stroke="${INK}" stroke-width="1.6" fill="none"/><circle cx="38" cy="-120" r="3" fill="${INK}"/><circle cx="58" cy="-122" r="3" fill="${INK}"/><circle cx="32" cy="-108" r="4" fill="#ff9fb8" opacity=".7"/><path d="M28 -96 h36" stroke="#e2557f" stroke-width="5" stroke-linecap="round"/><rect x="-22" y="-112" width="34" height="10" rx="5" fill="#ff8fb8" stroke="${INK}" stroke-width="1.8"/></g>`;
    },
    // 호텔 금고 (번호 키패드)
    safe(x, y, o) {
      let keys = "";
      for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) keys += `<rect x="${8 + c * 14}" y="${-78 + r * 13}" width="11" height="10" rx="2" fill="${r === 3 && c !== 1 ? "#ffd34d" : "#fff"}" stroke="${INK}" stroke-width="1.1"/>`;
      return `<g transform="translate(${x} ${y}) scale(${o.s || 1})"><rect x="-60" y="-100" width="120" height="100" rx="8" fill="#9aa3ad" stroke="${INK}" stroke-width="2.6"/><rect x="-50" y="-90" width="100" height="80" rx="5" fill="#b8c0c8" stroke="${INK}" stroke-width="1.6"/><rect x="-42" y="-82" width="40" height="18" rx="3" fill="#24323a" stroke="${INK}" stroke-width="1.4"/><text x="-22" y="-68" text-anchor="middle" font-size="12" font-family="monospace" fill="#7dff9a">${o.t || "****"}</text>${keys}<circle cx="-22" cy="-38" r="12" fill="#dfe3e8" stroke="${INK}" stroke-width="2"/><path d="M-22 -38 L-14 -44" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/></g>`;
    },
    // 젤리 봉지. kind: "grape"(포도) | "worm"(지렁이), empty: 빈 봉지(납작), t: 글씨
    jellybag(x, y, o) {
      const worm = o.kind === "worm";
      const fill = o.c || (worm ? "#ffe066" : "#b57be0");
      const sy = o.empty ? 0.62 : 1;
      let inside = "";
      if (!o.empty) {
        if (worm) {
          const wc = ["#ff5c7c", "#4caf50", "#3b9cff", "#ff9f1c"];
          wc.forEach((c, i) => { inside += `<path d="M-20 ${-46 + i * 9} q6 -7 12 0 t12 0 t12 0" stroke="${c}" stroke-width="4.5" fill="none" stroke-linecap="round"/>`; });
        } else {
          [[-9, -44], [7, -44], [-1, -32], [-14, -31], [13, -31], [-6, -20], [8, -20]].forEach(([dx, dy]) => { inside += `<circle cx="${dx}" cy="${dy}" r="6.5" fill="#6a2c91" stroke="${INK}" stroke-width="1.3"/><circle cx="${dx - 2}" cy="${dy - 2}" r="1.6" fill="#fff" opacity=".7"/>`; });
          inside += `<path d="M-1 -51 q3 -7 9 -8" stroke="#4caf50" stroke-width="3" fill="none" stroke-linecap="round"/>`;
        }
      }
      const label = o.t ? `<text x="0" y="-4" text-anchor="middle" font-size="9" font-family="Jua, sans-serif" fill="${INK}">${o.t}</text>` : "";
      return `<g transform="translate(${x} ${y}) rotate(${o.rot || (o.empty ? -14 : 0)}) scale(${o.s || 1} ${(o.s || 1) * sy})"><path d="M-28 -62 L28 -62 L26 -56 L30 -50 L28 0 Q0 6 -28 0 L-30 -50 L-26 -56 Z" fill="${fill}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/><path d="M-28 -56 H28" stroke="${INK}" stroke-width="1.4" stroke-dasharray="3 3"/><rect x="-22" y="-52" width="44" height="40" rx="8" fill="#fff" opacity=".55"/>${inside}${label}</g>`;
    },
    // 또봇 Y (작은 로봇 장난감)
    tobot(x, y, o) {
      const s = o.s || 1;
      return `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-22" y="-92" width="44" height="34" rx="9" fill="#ffd34d" stroke="${INK}" stroke-width="2.4"/><circle cx="-9" cy="-77" r="5" fill="#fff" stroke="${INK}" stroke-width="1.8"/><circle cx="9" cy="-77" r="5" fill="#fff" stroke="${INK}" stroke-width="1.8"/><circle cx="-8" cy="-77" r="2" fill="${INK}"/><circle cx="10" cy="-77" r="2" fill="${INK}"/><rect x="-27" y="-58" width="54" height="46" rx="8" fill="#f2f2f2" stroke="${INK}" stroke-width="2.4"/><path d="M-9 -50 L0 -36 L9 -50 M0 -36 L0 -24" stroke="#e0443e" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="-40" y="-56" width="14" height="34" rx="6" fill="#ffd34d" stroke="${INK}" stroke-width="2.2"/><rect x="26" y="-56" width="14" height="34" rx="6" fill="#ffd34d" stroke="${INK}" stroke-width="2.2"/><rect x="-22" y="-12" width="16" height="28" rx="5" fill="#4c7fd0" stroke="${INK}" stroke-width="2.2"/><rect x="6" y="-12" width="16" height="28" rx="5" fill="#4c7fd0" stroke="${INK}" stroke-width="2.2"/></g>`;
    },
    // 바닥을 기어가는 태오 (오른쪽을 본다). 도망 다닐 때 쓴다.
    crawl(x, y, o) {
      let g = `<ellipse cx="-70" cy="-10" rx="10" ry="6" fill="#3f73d6" stroke="${INK}" stroke-width="1.8"/><ellipse cx="-52" cy="-6" rx="10" ry="6" fill="#3f73d6" stroke="${INK}" stroke-width="1.8"/>`;
      g += `<rect x="-66" y="-46" width="76" height="34" rx="16" fill="#4c7fd0" stroke="${INK}" stroke-width="2.2"/><path d="M-30 -46 q4 -10 10 -4" stroke="${INK}" stroke-width="1.6" fill="none"/>`;
      g += `<path d="M2 -20 L24 -2" stroke="${INK}" stroke-width="15" stroke-linecap="round"/><path d="M2 -20 L24 -2" stroke="#4c7fd0" stroke-width="11" stroke-linecap="round"/><circle cx="26" cy="0" r="7" fill="#f8dcc6" stroke="${INK}" stroke-width="1.8"/>`;
      g += miniFace("taeo", 30, -64, 74);
      return `<g transform="translate(${x} ${y}) scale(${(o.f || 1) * (o.s || 1)} ${o.s || 1})">${g}</g>`;
    },
    // 칫솔 (치약 묻힘)
    toothbrush(x, y, o) {
      return `<g transform="translate(${x} ${y}) rotate(${o.rot || -20}) scale(${o.s || 1})"><rect x="-4" y="-6" width="52" height="12" rx="6" fill="#8fd0f5" stroke="${INK}" stroke-width="1.8"/><rect x="44" y="-9" width="22" height="18" rx="4" fill="#fff" stroke="${INK}" stroke-width="1.8"/><path d="M48 -9 v-8 M54 -9 v-9 M60 -9 v-8" stroke="#4c7fd0" stroke-width="3" stroke-linecap="round"/><ellipse cx="54" cy="-20" rx="9" ry="4" fill="#fff" stroke="#b9dff0" stroke-width="1.2"/></g>`;
    },
    // 샴푸 통
    shampoo(x, y, o) {
      return `<g transform="translate(${x} ${y}) scale(${o.s || 1})"><rect x="-11" y="-36" width="22" height="36" rx="6" fill="#ff8fb3" stroke="${INK}" stroke-width="1.8"/><rect x="-5" y="-45" width="10" height="10" rx="2" fill="#fff" stroke="${INK}" stroke-width="1.5"/><text x="0" y="-14" text-anchor="middle" font-size="9" font-family="Jua, sans-serif" fill="#fff">샴푸</text></g>`;
    },
    // 거품 (머리 위에 얹거나 흩날리게)
    foam(x, y, o) {
      const k = o.s || 1;
      let g = "";
      for (const [dx, dy, r] of [[-22, 0, 15], [0, -8, 19], [22, 0, 15], [-10, 12, 12], [12, 12, 12], [34, -10, 9], [-36, -10, 8]]) g += `<circle cx="${dx}" cy="${dy}" r="${r}" fill="#fff" stroke="#b9dff0" stroke-width="1.6"/>`;
      return `<g transform="translate(${x} ${y}) scale(${k})">${g}</g>`;
    },
    // 누나 머리끈(분홍 곱창 끈)
    scrunchie(x, y, o) {
      let bumps = "";
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        bumps += `<circle cx="${(Math.cos(a) * 9).toFixed(1)}" cy="${(Math.sin(a) * 9).toFixed(1)}" r="5" fill="#ff6fa8" stroke="${INK}" stroke-width="1.2"/>`;
      }
      return `<g transform="translate(${x} ${y}) scale(${o.s || 1})">${bumps}<circle r="4.5" fill="#fff"/></g>`;
    },
    // 반찬 접시 (우엉조림)
    banchan(x, y, o) {
      let sticks = "";
      for (let i = 0; i < 9; i++) sticks += `<path d="M${-22 + i * 5} ${-6 - (i % 3) * 3} l${10 - (i % 4) * 5} ${-6}" stroke="#7a4a2c" stroke-width="3" stroke-linecap="round"/>`;
      return `<g transform="translate(${x} ${y}) scale(${o.s || 1})"><ellipse cx="0" cy="0" rx="30" ry="9" fill="#fff" stroke="${INK}" stroke-width="2"/>${sticks}<circle cx="-6" cy="-12" r="1.2" fill="#fff6c7"/><circle cx="6" cy="-10" r="1.2" fill="#fff6c7"/></g>`;
    },
    toys(x, y, o) {
      return `<g transform="translate(${x} ${y})"><rect x="-120" y="-18" width="20" height="18" fill="#ff6b6b" stroke="${INK}" stroke-width="2"/><rect x="-96" y="-14" width="16" height="14" fill="#4c7fd0" stroke="${INK}" stroke-width="2"/><circle cx="-50" cy="-12" r="12" fill="#ffd34d" stroke="${INK}" stroke-width="2"/><rect x="40" y="-16" width="22" height="16" fill="#6cc27a" stroke="${INK}" stroke-width="2" transform="rotate(12 50 -8)"/><path d="M90 0 l10 -22 l10 22z" fill="#b99ad9" stroke="${INK}" stroke-width="2"/><rect x="-10" y="-8" width="30" height="8" rx="2" fill="#f0609d" stroke="${INK}" stroke-width="2"/><circle cx="120" cy="-8" r="8" fill="#ff8fb3" stroke="${INK}" stroke-width="2"/></g>`;
    },
    bowl(x, y, o) {
      const steam = o.steam === false ? "" : `<path d="M-10 -34 q-6 -10 0 -18 q6 -8 0 -16 M6 -34 q-6 -10 0 -18 q6 -8 0 -16" stroke="#c9c9c9" stroke-width="3" fill="none" stroke-linecap="round"/>`;
      return `<g transform="translate(${x} ${y}) scale(${o.s || 1})">${steam}<ellipse cx="0" cy="-24" rx="32" ry="8" fill="#fff6e0" stroke="${INK}" stroke-width="2"/><path d="M-32 -24 Q-30 2 0 4 Q30 2 32 -24" fill="#fff" stroke="${INK}" stroke-width="2.2"/><path d="M-22 -10 H22" stroke="#8fc7ff" stroke-width="3"/></g>`;
    },
    spoon(x, y, o) {
      return `<g transform="translate(${x} ${y}) rotate(${o.rot || -30})"><ellipse cx="0" cy="-30" rx="7" ry="10" fill="#dfe3e8" stroke="${INK}" stroke-width="1.8"/><rect x="-2.5" y="-20" width="5" height="34" rx="2" fill="#dfe3e8" stroke="${INK}" stroke-width="1.6"/></g>`;
    },
    towel(x, y, o) {
      return `<g transform="translate(${x} ${y}) rotate(${o.rot || 0})"><rect x="-26" y="-9" width="52" height="18" rx="5" fill="#bfe3ff" stroke="${INK}" stroke-width="2"/><path d="M-18 -9 v18 M18 -9 v18" stroke="#fff" stroke-width="2"/></g>`;
    },
    thermo(x, y, o) {
      return `<g transform="translate(${x} ${y}) rotate(${o.rot || 30})"><rect x="-4" y="-34" width="8" height="34" rx="4" fill="#fff" stroke="${INK}" stroke-width="1.8"/><rect x="-1.5" y="-24" width="3" height="22" fill="#ff4d4d"/><circle cx="0" cy="2" r="6" fill="#ff4d4d" stroke="${INK}" stroke-width="1.8"/></g>`;
    },
    phone(x, y, o) {
      const s = o.s || 1;
      return `<g transform="translate(${x} ${y}) rotate(${o.rot || 0}) scale(${s})"><rect x="-16" y="-28" width="32" height="56" rx="6" fill="#2f3440" stroke="${INK}" stroke-width="2"/><rect x="-12" y="-22" width="24" height="42" rx="2" fill="${o.screen || "#9fd8ff"}"/>${o.face ? miniFace(o.face, 0, -2, 22) : ""}</g>`;
    },
    // 휴대폰 화면 테두리. 패널 전체를 영상통화 화면처럼 보이게 한다.
    phoneframe(x, y, o, W, H) {
      const m = 34;
      return `<path fill-rule="evenodd" d="M0 0 H${W} V${H} H0Z M${m + 22} ${m} H${W - m - 22} Q${W - m} ${m} ${W - m} ${m + 22} V${H - m - 22} Q${W - m} ${H - m} ${W - m - 22} ${H - m} H${m + 22} Q${m} ${H - m} ${m} ${H - m - 22} V${m + 22} Q${m} ${m} ${m + 22} ${m}Z" fill="#2f3440"/><rect x="${m}" y="${m}" width="${W - m * 2}" height="${H - m * 2}" rx="22" fill="none" stroke="#111" stroke-width="3"/><rect x="${W / 2 - 30}" y="${m + 10}" width="60" height="8" rx="4" fill="#111" opacity=".8"/>`;
    },
    heart(x, y, o) {
      const s = o.s || 1;
      return `<path transform="translate(${x} ${y}) scale(${s}) rotate(${o.rot || 0})" d="M0 12 C-18 0 -14 -16 0 -8 C14 -16 18 0 0 12Z" fill="${o.c || "#ff5c7c"}" stroke="${INK}" stroke-width="${1.8 / s}"/>`;
    },
    sparkle(x, y, o) {
      const s = o.s || 1;
      return `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -14 Q2 -2 14 0 Q2 2 0 14 Q-2 2 -14 0 Q-2 -2 0 -14Z" fill="${o.c || "#fff6a8"}" stroke="${o.stroke || "#e3b100"}" stroke-width="${1.4 / s}"/>`;
    },
    note(x, y, o) {
      return `<g transform="translate(${x} ${y}) scale(${o.s || 1})" fill="${o.c || INK}"><ellipse cx="-4" cy="6" rx="6" ry="4.5"/><rect x="0.5" y="-16" width="2.6" height="22"/><path d="M3 -16 q8 4 8 12 q-2 -6 -8 -6z"/></g>`;
    },
    frame(x, y, o) {
      const row = ["jaei", "halmeoni", "eomma", "appa", "harabeoji", "taeo"].map((id, i) => miniFace(id, -26 + i * 10.4, (i % 2) * 4 - 2, 15)).join("");
      return `<g transform="translate(${x} ${y}) scale(${o.s || 1})"><rect x="-34" y="-26" width="68" height="52" fill="#fff" stroke="#b27a4b" stroke-width="6"/>${row}<path d="M-26 16 h52" stroke="#6cc27a" stroke-width="3"/></g>`;
    },
    shoes(x, y, o) {
      return `<g transform="translate(${x} ${y})"><ellipse cx="-30" cy="-5" rx="14" ry="6" fill="#7a4a2c" stroke="${INK}" stroke-width="1.8"/><ellipse cx="-8" cy="-5" rx="14" ry="6" fill="#7a4a2c" stroke="${INK}" stroke-width="1.8"/><ellipse cx="18" cy="-4" rx="9" ry="5" fill="#3f73d6" stroke="${INK}" stroke-width="1.6"/><ellipse cx="36" cy="-4" rx="9" ry="5" fill="#f36ea8" stroke="${INK}" stroke-width="1.6"/></g>`;
    },
    cake(x, y, o) {
      return `<g transform="translate(${x} ${y}) scale(${o.s || 1})"><rect x="-40" y="-40" width="80" height="40" rx="6" fill="#fff4e0" stroke="${INK}" stroke-width="2.2"/><path d="M-40 -30 Q-30 -20 -20 -30 Q-10 -20 0 -30 Q10 -20 20 -30 Q30 -20 40 -30" fill="none" stroke="#ff8fb3" stroke-width="5"/>${strawberry(-18, -46, 0.7)}${strawberry(0, -48, 0.7)}${strawberry(18, -46, 0.7)}</g>`;
    },
    glasses(x, y, o) {
      return `<g transform="translate(${x} ${y}) scale(${o.s || 1})" fill="rgba(255,255,255,.25)" stroke="${INK}" stroke-width="2.4"><circle cx="-14" cy="0" r="10"/><circle cx="14" cy="0" r="10"/><path d="M-4 0 H4" fill="none"/></g>`;
    },
    spoonful(x, y, o) {
      return `<g transform="translate(${x} ${y}) rotate(${o.rot || 0})"><ellipse cx="0" cy="0" rx="12" ry="7" fill="#fff6e0" stroke="${INK}" stroke-width="1.8"/><rect x="10" y="-2.5" width="40" height="5" rx="2" fill="#dfe3e8" stroke="${INK}" stroke-width="1.4"/></g>`;
    },
    salt(x, y, o) {
      return `<g transform="translate(${x} ${y}) rotate(${o.rot || 150})"><rect x="-10" y="-22" width="20" height="30" rx="5" fill="#fff" stroke="${INK}" stroke-width="2"/><rect x="-10" y="-30" width="20" height="9" rx="3" fill="#8fc7ff" stroke="${INK}" stroke-width="2"/><text x="0" y="0" text-anchor="middle" font-size="10" font-family="Jua, sans-serif" fill="${INK}" transform="rotate(180 0 -5)">소금</text></g>`;
    },
    grains(x, y, o) {
      let s = "";
      for (let i = 0; i < 26; i++) s += `<circle cx="${x + ((i * 17) % 40) - 20}" cy="${y + ((i * 29) % 60)}" r="1.8" fill="#fff" stroke="${INK}" stroke-width=".6"/>`;
      return s;
    },
    clock(x, y, o) {
      return `<g transform="translate(${x} ${y})"><circle r="22" fill="#fff" stroke="${INK}" stroke-width="3"/><path d="M0 0 V-14 M0 0 L10 4" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/></g>`;
    },
    moon(x, y, o) {
      return `<path transform="translate(${x} ${y})" d="M8 -16 A16 16 0 1 0 8 16 A12 12 0 1 1 8 -16Z" fill="#ffe27a"/>`;
    },
    // 벽에 붙은 키 재는 자(80~120cm). y는 자의 윗부분(120cm). o.marks = [{ v: 95, c: "#e0443e" }]
    heightchart(x, y, o) {
      const k = 6, top = 120, bot = 80, hh = (top - bot) * k, w = 58;
      let s = `<g transform="translate(${x} ${y}) scale(${o.s || 1})"><rect x="${-w / 2}" y="-8" width="${w}" height="${hh + 16}" rx="6" fill="#fff3c9" stroke="${INK}" stroke-width="2.6"/>`;
      for (let v = bot; v <= top; v += 5) {
        const yy = (top - v) * k, big = v % 10 === 0;
        s += `<path d="M${-w / 2} ${yy} H${-w / 2 + (big ? 20 : 11)}" stroke="${INK}" stroke-width="${big ? 2.4 : 1.6}"/>`;
        if (big) s += `<text x="${-w / 2 + 24}" y="${yy + 5}" font-size="15" font-weight="800" fill="${INK}" font-family="inherit">${v}</text>`;
      }
      for (const m of o.marks || []) {
        const yy = (top - m.v) * k;
        const x0 = -w / 2 - 14 - (m.reach || 0);
        s += `<path d="M${x0} ${yy} H${w / 2 + 14}" stroke="${m.c || "#e0443e"}" stroke-width="4" stroke-linecap="round"/><circle cx="${x0}" cy="${yy}" r="5" fill="${m.c || "#e0443e"}"/>`;
      }
      return s + `</g>`;
    },
    // 동그라미 네 개가 이어진 자동차 로고(아우디). 태오 눈에는 똥그리차.
    rings(x, y, o) {
      const r = 22, dx = 26;
      let s = `<g transform="translate(${x} ${y}) scale(${o.s || 1})" fill="none" stroke="#c9ced6" stroke-width="7">`;
      for (let i = 0; i < 4; i++) s += `<circle cx="${(i - 1.5) * dx}" cy="0" r="${r}"/>`;
      return s + `</g>`;
    },
    // 옆에서 본 자동차. 색은 o.c, 앞(오른쪽)에 동그라미 로고.
    car(x, y, o) {
      const c = o.c || "#c9ced6";
      return `<g transform="translate(${x} ${y}) scale(${o.s || 1})"><path d="M-110 0 V-26 Q-110 -38 -96 -40 L-60 -46 Q-44 -74 -10 -74 H30 Q56 -74 72 -46 L102 -40 Q114 -36 114 -22 V0Z" fill="${c}" stroke="${INK}" stroke-width="3"/><path d="M-50 -48 Q-38 -66 -10 -66 H0 V-48Z M10 -66 H28 Q46 -66 58 -48 H10Z" fill="#bfe3f5" stroke="${INK}" stroke-width="2.2"/><circle cx="-62" cy="2" r="20" fill="#3d3a38"/><circle cx="-62" cy="2" r="9" fill="#e6e6e6"/><circle cx="66" cy="2" r="20" fill="#3d3a38"/><circle cx="66" cy="2" r="9" fill="#e6e6e6"/><g fill="none" stroke="#6b717c" stroke-width="2.4"><circle cx="80" cy="-22" r="5"/><circle cx="88" cy="-22" r="5"/><circle cx="96" cy="-22" r="5"/><circle cx="104" cy="-22" r="5"/></g></g>`;
    },
  };

  function drawProp(p, W, H) {
    const [type, x, y, o = {}] = p;
    const fn = PROPS[type];
    return fn ? fn(x, y, o, W, H) : "";
  }

  // ───────────────────────── 배경 ─────────────────────────

  function floor(W, H, gy, c, line) {
    let s = `<rect x="0" y="${gy}" width="${W}" height="${H - gy}" fill="${c}"/>`;
    for (let x = -40; x < W + 40; x += 64) s += `<path d="M${x} ${gy} L${x - 30} ${H}" stroke="${line}" stroke-width="1.5" opacity=".5"/>`;
    s += `<rect x="0" y="${gy - 6}" width="${W}" height="8" fill="${shade(c, 0.85)}"/>`;
    return s;
  }

  function windowRect(x, y, w, h, sky, extra = "") {
    return `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${sky}" stroke="${INK}" stroke-width="2.4"/>${extra}<path d="M${x + w / 2} ${y} V${y + h} M${x} ${y + h / 2} H${x + w}" stroke="#fff" stroke-width="5"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="none" stroke="${INK}" stroke-width="2.4"/></g>`;
  }

  function fxBurst(W, H, c, ink) {
    let s = `<rect width="${W}" height="${H}" fill="${c}"/>`;
    const cx = W / 2, cy = H / 2, R = Math.hypot(W, H);
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const a2 = a + 0.045;
      s += `<path d="M${cx + Math.cos(a) * 60} ${cy + Math.sin(a) * 60} L${cx + Math.cos(a) * R} ${cy + Math.sin(a) * R} L${cx + Math.cos(a2) * R} ${cy + Math.sin(a2) * R}Z" fill="${ink || "#fff"}" opacity=".55"/>`;
    }
    return s;
  }

  // 배경을 풍성하게: 기본 배경 위에 방마다 가구·소품·빛을 한 겹 더 얹는다(인물보다 연하게).
  function background(bg, W, H) {
    const [kind, arg] = String(bg || "plain").split(":");
    return baseBackground(bg, W, H) + roomExtras(kind, arg, W, H, H - 60);
  }

  function books(x, y, n, h) {
    const cols = ["#e8a0a0", "#9cc3e6", "#f2d48a", "#a8d5b0", "#c9b2e0", "#f0b98a"];
    let g = "", bx = x;
    for (let i = 0; i < n; i++) { const w = 7 + (i * 5) % 6, hh = h - (i * 7) % 9; g += `<rect x="${bx}" y="${y - hh}" width="${w}" height="${hh}" rx="1.5" fill="${cols[i % cols.length]}" stroke="#8a7464" stroke-width="1"/>`; bx += w + 1.5; }
    return g;
  }
  function plant(x, y, s) {
    return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -40 Q-22 -60 -26 -86 Q-6 -70 0 -46 Q4 -78 20 -96 Q16 -66 4 -44 Q20 -58 34 -62 Q22 -44 2 -38Z" fill="#7cbf86" stroke="#4f8a5a" stroke-width="2" stroke-linejoin="round"/><path d="M-16 -40 H16 L12 0 H-12Z" fill="#e7a77a" stroke="#9a6a4a" stroke-width="2"/><path d="M-16 -40 H16" stroke="#9a6a4a" stroke-width="3"/></g>`;
  }
  function kidArt(x, y, rot, c) {
    // 벽에 붙인 아이 그림: 해와 집
    return `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-18" y="-14" width="36" height="28" fill="#fffdf5" stroke="#b8a898" stroke-width="1.2"/><circle cx="9" cy="-6" r="4" fill="#ffd34d"/><path d="M9 -13 v2 M9 1 v2 M2 -6 h2 M14 -6 h2" stroke="#ffb13b" stroke-width="1.2"/><path d="M-13 9 V0 L-6 -7 L1 0 V9Z" fill="none" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/><rect x="-8" y="3" width="4" height="6" fill="${c}"/><path d="M-18 11 H18" stroke="#7cbf86" stroke-width="2"/><path d="M-4 -14 h8" stroke="#f2c14e" stroke-width="4" opacity=".8"/></g>`;
  }
  function wallLight(W, gy, night) {
    // 벽 위쪽은 밝고 아래로 갈수록 살짝 어두운 빛 + 걸레받이
    return `<defs><linearGradient id="wl${night ? "n" : "d"}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="${night ? 0 : 0.28}"/><stop offset="1" stop-color="#7a5a40" stop-opacity="${night ? 0.18 : 0.1}"/></linearGradient></defs><rect width="${W}" height="${gy}" fill="url(#wl${night ? "n" : "d"})"/><rect x="0" y="${gy - 14}" width="${W}" height="10" fill="#fff" opacity=".55"/><path d="M0 ${gy - 14} H${W}" stroke="#c9b29a" stroke-width="1.4"/>`;
  }
  function roomExtras(kind, arg, W, H, gy) {
    if (H < 200) return "";
    switch (kind) {
      case "living":
      case "living-night": {
        const night = kind === "living-night";
        let s = wallLight(W, gy, night);
        // 아이 그림들(벽에 테이프), 낮은 책장, 화분, 러그
        s += kidArt(30, Math.max(gy - 235, 26), -6, "#e2557f") + kidArt(205, Math.max(gy - 250, 20), 5, "#3b6fd6");
        s += `<g opacity="${night ? 0.8 : 0.95}"><rect x="150" y="${gy - 64}" width="96" height="58" rx="3" fill="#e9d2b4" stroke="#a88a6c" stroke-width="2"/><path d="M150 ${gy - 34} H246" stroke="#a88a6c" stroke-width="2"/>${books(156, gy - 36, 7, 24)}${books(160, gy - 6, 4, 22)}<rect x="210" y="${gy - 30}" width="28" height="22" rx="4" fill="#f7c873" stroke="#a88a6c" stroke-width="1.4"/></g>`;
        s += plant(W - 18, gy + 2, 0.85);
        s += `<ellipse cx="${W / 2}" cy="${gy + (H - gy) * 0.55}" rx="${W * 0.36}" ry="${(H - gy) * 0.32}" fill="${night ? "#8f86b8" : "#f4c6c0"}" opacity=".55"/><ellipse cx="${W / 2}" cy="${gy + (H - gy) * 0.55}" rx="${W * 0.3}" ry="${(H - gy) * 0.22}" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="6 6" opacity=".6"/>`;
        if (night) s += `<radialGradient id="lampG"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".55"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient><circle cx="40" cy="${gy - 120}" r="120" fill="url(#lampG)"/>`;
        return s;
      }
      case "halmae": {
        let s = wallLight(W, gy, false);
        s += plant(W - 22, gy + 2, 0.8);
        s += `<ellipse cx="${W / 2}" cy="${gy + (H - gy) * 0.55}" rx="${W * 0.36}" ry="${(H - gy) * 0.3}" fill="#e6c79a" opacity=".6"/>`;
        return s;
      }
      case "kitchen": {
        let s = wallLight(W, gy, false);
        // 냉장고(자석·아이 그림), 걸린 조리도구, 창가 화분, 펜던트 조명
        const fh = Math.min(200, gy - 20);
        s += `<g><rect x="-6" y="${gy - fh}" width="62" height="${fh}" rx="8" fill="#f4f7fa" stroke="#9aa7b2" stroke-width="2.4"/><path d="M-6 ${gy - fh * 0.62} H56" stroke="#9aa7b2" stroke-width="2"/><rect x="46" y="${gy - fh + 16}" width="4" height="${fh * 0.25}" rx="2" fill="#9aa7b2"/><rect x="46" y="${gy - fh * 0.55}" width="4" height="${fh * 0.3}" rx="2" fill="#9aa7b2"/>${kidArt(22, gy - fh * 0.45, -4, "#e2557f")}<circle cx="10" cy="${gy - fh + 30}" r="5" fill="#ff8fb8"/><circle cx="30" cy="${gy - fh + 46}" r="5" fill="#7cc8f2"/><circle cx="16" cy="${gy - fh * 0.2}" r="5" fill="#ffd34d"/></g>`;
        const uy = Math.max(gy - 160, 46);
        s += `<path d="M110 ${uy} H200" stroke="#a88a6c" stroke-width="3"/>`;
        [[122, 34, "spoon"], [146, 40, "ladle"], [172, 30, "whisk"]].forEach(([x, l, t]) => {
          s += `<path d="M${x} ${uy} V${uy + l}" stroke="#b9c2ca" stroke-width="3"/>` + (t === "ladle" ? `<path d="M${x - 7} ${uy + l} a7 6 0 0 0 14 0Z" fill="#b9c2ca"/>` : t === "whisk" ? `<ellipse cx="${x}" cy="${uy + l + 6}" rx="5" ry="9" fill="none" stroke="#b9c2ca" stroke-width="2"/>` : `<ellipse cx="${x}" cy="${uy + l + 4}" rx="4" ry="6" fill="#b9c2ca"/>`);
        });
        s += plant(W - 50, Math.max(gy - 86, 140), 0.45);
        s += `<path d="M${W / 2} 0 V22" stroke="#8a7464" stroke-width="2"/><path d="M${W / 2 - 18} 34 Q${W / 2} 14 ${W / 2 + 18} 34Z" fill="#f2b84b" stroke="#a87a2a" stroke-width="2"/><radialGradient id="pendG"><stop offset="0" stop-color="#fff3c4" stop-opacity=".5"/><stop offset="1" stop-color="#fff3c4" stop-opacity="0"/></radialGradient><ellipse cx="${W / 2}" cy="70" rx="120" ry="70" fill="url(#pendG)"/>`;
        return s;
      }
      case "bedroom":
      case "bedroom-night": {
        const night = kind === "bedroom-night";
        let s = wallLight(W, gy, night);
        // 별 가랜드, 책장, 러그
        let garland = `<path d="M150 20 Q${W / 2 + 60} 60 ${W - 10} 22" stroke="#c9a98a" stroke-width="1.6" fill="none"/>`;
        for (let i = 0; i < 6; i++) { const t = i / 5, x = 150 + (W - 160) * t, y = 20 + Math.sin(t * Math.PI) * 34; garland += `<path transform="translate(${x} ${y + 8}) scale(.55)" d="M0 -14 L4 -4 L14 -4 L6 3 L9 13 L0 7 L-9 13 L-6 3 L-14 -4 L-4 -4Z" fill="${["#ffd34d", "#ff8fb8", "#7cc8f2"][i % 3]}" stroke="#8a7464" stroke-width="1.4"/>`; }
        s += garland;
        s += `<g opacity="${night ? 0.75 : 0.95}"><rect x="${W - 92}" y="${gy - 120}" width="80" height="114" rx="3" fill="#e9d2b4" stroke="#a88a6c" stroke-width="2"/><path d="M${W - 92} ${gy - 82} H${W - 12} M${W - 92} ${gy - 44} H${W - 12}" stroke="#a88a6c" stroke-width="2"/>${books(W - 86, gy - 84, 6, 26)}${books(W - 84, gy - 46, 5, 24)}<circle cx="${W - 40}" cy="${gy - 22}" r="12" fill="#f7a8c8" stroke="#a88a6c" stroke-width="1.4"/></g>`;
        s += `<ellipse cx="${W / 2}" cy="${gy + (H - gy) * 0.55}" rx="${W * 0.34}" ry="${(H - gy) * 0.3}" fill="${night ? "#7b7aa8" : "#cfe3f7"}" opacity=".6"/>`;
        return s;
      }
      case "entrance": {
        let s = wallLight(W, gy, false);
        // 옷걸이와 겉옷, 우산꽂이, 현관 매트, 신발
        s += `<path d="M140 ${Math.max(gy - 200, 30)} H240" stroke="#a88a6c" stroke-width="5" stroke-linecap="round"/>`;
        [[158, "#7cc8f2"], [192, "#ff8fb8"], [226, "#f2d48a"]].forEach(([x, c]) => { const y = Math.max(gy - 200, 30); s += `<circle cx="${x}" cy="${y + 6}" r="3" fill="#8a7464"/><path d="M${x - 14} ${y + 12} Q${x} ${y + 4} ${x + 14} ${y + 12} L${x + 12} ${y + 70} H${x - 12}Z" fill="${c}" stroke="#8a7464" stroke-width="1.6" opacity=".9"/>`; });
        s += `<rect x="${W - 118}" y="${gy - 46}" width="22" height="46" rx="3" fill="#c9d3dc" stroke="#7f8a93" stroke-width="1.6"/><path d="M${W - 112} ${gy - 46} L${W - 116} ${gy - 80} M${W - 102} ${gy - 46} L${W - 98} ${gy - 74}" stroke="#4c9fe0" stroke-width="4" stroke-linecap="round"/>`;
        s += `<rect x="${W / 2 - 70}" y="${gy + 8}" width="140" height="${Math.min(30, H - gy - 12)}" rx="6" fill="#d9a77a" opacity=".7"/>`;
        return s;
      }
      case "street": {
        const am = arg === "morning";
        let s = "";
        // 가로수와 가로등(양 끝), 인도 블록
        const tree = (x) => `<g><rect x="${x - 5}" y="${gy - 70}" width="10" height="70" fill="#8a6a4a"/><circle cx="${x}" cy="${gy - 96}" r="34" fill="${am ? "#7cbf86" : "#4d6b70"}" stroke="${am ? "#4f8a5a" : "#33484c"}" stroke-width="2"/><circle cx="${x - 20}" cy="${gy - 80}" r="22" fill="${am ? "#8fd09a" : "#57787d"}"/></g>`;
        s += tree(28) + tree(W - 34);
        s += `<path d="M${W - 80} ${gy} V${gy - 150} Q${W - 80} ${gy - 166} ${W - 64} ${gy - 166} H${W - 54}" stroke="#5a5f6a" stroke-width="5" fill="none"/><ellipse cx="${W - 52}" cy="${gy - 160}" rx="10" ry="6" fill="${am ? "#eef2f5" : "#ffe27a"}" stroke="#5a5f6a" stroke-width="2"/>`;
        if (!am) s += `<radialGradient id="slG"><stop offset="0" stop-color="#ffe27a" stop-opacity=".45"/><stop offset="1" stop-color="#ffe27a" stop-opacity="0"/></radialGradient><circle cx="${W - 52}" cy="${gy - 150}" r="70" fill="url(#slG)"/>`;
        for (let x = 0; x < W; x += 40) s += `<path d="M${x} ${gy} V${H}" stroke="#ffffff" stroke-width="1" opacity=".18"/>`;
        return s;
      }
      default:
        return "";
    }
  }

  function baseBackground(bg, W, H) {
    const [kind, arg, arg2] = String(bg || "plain").split(":");
    const gy = H - 60;
    switch (kind) {
      // 그림 파일 배경: "img:이름" → webtoon/bg/이름.webp 를 컷에 꽉 채운다(인물·소품은 그 위에 그린다).
      case "img":
        return `<rect width="${W}" height="${H}" fill="#f3ead8"/><image href="bg/${arg}.webp" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice"/>`;
      // 실내 수영장: 타일 벽, 출렁이는 물(인물은 물에 잠긴 듯 아래쪽이 가려진다 — 물결은 fp 의 "water" 로 덮는다).
      case "pool": {
        let s = `<rect width="${W}" height="${H}" fill="#e8f4f8"/>`;
        for (let y = 0; y < gy - 40; y += 22) for (let x = (y / 22) % 2 ? -11 : 0; x < W; x += 22) s += `<rect x="${x + 1}" y="${y + 1}" width="20" height="20" fill="#d8edf3" stroke="#c4e0e8" stroke-width="1"/>`;
        s += `<rect y="${gy - 40}" width="${W}" height="${H}" fill="#5fb7e0"/>`;
        for (let i = 0; i < 9; i++) s += `<path d="M${(i * 61) % W} ${gy - 20 + (i % 3) * 18} q15 -6 30 0 t30 0" stroke="#bfe8f7" stroke-width="2.4" fill="none"/>`;
        return s;
      }
      // 비 오는 길: 흐린 하늘, 인도와 횡단보도, 빗줄기.
      case "rain": {
        let s = `<rect width="${W}" height="${H}" fill="#c9d3dc"/><rect y="${gy - 70}" width="${W}" height="${H}" fill="#9aa5ae"/><rect y="${gy + 10}" width="${W}" height="${H}" fill="#7f8a93"/>`;
        for (let x = 10; x < W; x += 46) s += `<rect x="${x}" y="${gy + 16}" width="28" height="30" fill="#e8ecef" opacity=".85"/>`;
        for (let i = 0; i < 70; i++) s += `<path d="M${(i * 53) % W} ${(i * 37) % H} l-6 16" stroke="#ffffff" stroke-width="1.6" opacity=".7" stroke-linecap="round"/>`;
        return s;
      }
      // 위에서 내려다본 마룻바닥. "tabletop" 은 그 위에 둥근 식탁까지.
      case "floortop":
      case "tabletop": {
        let s = `<rect width="${W}" height="${H}" fill="${arg ? `#${arg}` : "#e2bd8c"}"/>`;
        for (let x = 0; x < W; x += 50) s += `<path d="M${x} 0 V${H}" stroke="#c79c68" stroke-width="2"/>`;
        for (let i = 0; i < 14; i++) s += `<path d="M${(i % 8) * 50} ${(i * 67) % H} h50" stroke="#c79c68" stroke-width="1.6"/>`;
        if (kind === "tabletop") s += `<circle cx="${W / 2}" cy="${H / 2}" r="${Math.min(W, H) * 0.46}" fill="#b98352" stroke="${INK}" stroke-width="3"/><circle cx="${W / 2}" cy="${H / 2}" r="${Math.min(W, H) * 0.41}" fill="#cf9a66" stroke="#a8743f" stroke-width="2"/>`;
        return s;
      }
      // 사선으로 둘로 나눈 컷: "split:왼쪽색:오른쪽색". 두 사람의 반응을 한 컷에 나란히.
      case "split": {
        const a = `#${arg || "dfeaf5"}`, b = `#${arg2 || "ffd1e1"}`;
        return `<rect width="${W}" height="${H}" fill="${a}"/><path d="M${W * 0.58} 0 H${W} V${H} H${W * 0.42}Z" fill="${b}"/><path d="M${W * 0.58} 0 L${W * 0.42} ${H}" stroke="${INK}" stroke-width="5"/><path d="M${W * 0.58} 0 L${W * 0.42} ${H}" stroke="#fff" stroke-width="2"/>`;
      }
      case "kitchen": {
        let s = `<rect width="${W}" height="${H}" fill="#fff4dc"/>`;
        for (let y = gy - 110; y < gy - 20; y += 18) for (let x = 0; x < W; x += 18) s += `<rect x="${x + 1}" y="${y + 1}" width="16" height="16" fill="#e5f3f1" stroke="#cfe5e2" stroke-width="1"/>`;
        s += `<rect x="0" y="0" width="${W}" height="${Math.max(gy - 170, 40)}" fill="#f1d7a8" stroke="${INK}" stroke-width="2"/>`;
        for (let x = 20; x < W; x += 95) s += `<rect x="${x}" y="8" width="80" height="${Math.max(gy - 186, 24)}" rx="4" fill="#f7e2bd" stroke="${INK}" stroke-width="1.6"/><circle cx="${x + 70}" cy="${Math.max(gy - 186, 24) - 6}" r="3" fill="${INK}"/>`;
        s += windowRect(W - 130, Math.max(gy - 160, 50), 100, 70, "#bfe7ff", `<circle cx="${W - 60}" cy="${Math.max(gy - 140, 70)}" r="10" fill="#fff6a8"/>`);
        s += floor(W, H, gy, "#e9c9a0", "#c9a47a");
        return s;
      }
      case "living":
      case "living-night":
      case "halmae": {
        const night = kind === "living-night";
        const wall = night ? "#c9c3e8" : kind === "halmae" ? "#f3e6cf" : "#fdeee6";
        let s = `<rect width="${W}" height="${H}" fill="${wall}"/>`;
        if (kind === "halmae") {
          for (let x = 0; x < W; x += 40) s += `<path d="M${x} 0 V${gy}" stroke="#e6d4b4" stroke-width="10"/>`;
          s += `<g transform="translate(40 ${gy - 150})"><rect width="90" height="150" fill="#5a3b2a" stroke="${INK}" stroke-width="2.4"/><rect x="8" y="10" width="34" height="60" fill="#6d4a35" stroke="#caa36d" stroke-width="2"/><rect x="48" y="10" width="34" height="60" fill="#6d4a35" stroke="#caa36d" stroke-width="2"/><path d="M14 40 q10 -14 22 0 M54 40 q10 -14 22 0" stroke="#e7f0ff" stroke-width="3" fill="none"/></g>`;
          s += PROPS.clock(W - 60, 50, {});
        } else {
          for (let x = 0; x < W; x += 34) s += `<path d="M${x} 0 V${gy}" stroke="${night ? "#bdb6df" : "#f8e2d8"}" stroke-width="12"/>`;
          const wx = W - 150, wy = Math.max(gy - 200, 30);
          s += windowRect(wx, wy, 110, 90, night ? "#2b3470" : "#bfe7ff", night ? `<path d="M${wx + 80} ${wy + 20} a12 12 0 1 0 8 22 a9 9 0 1 1 -8 -22z" fill="#ffe27a"/><circle cx="${wx + 20}" cy="${wy + 22}" r="2" fill="#fff"/><circle cx="${wx + 40}" cy="${wy + 60}" r="1.6" fill="#fff"/>` : `<circle cx="${wx + 25}" cy="${wy + 22}" r="12" fill="#fff" opacity=".8"/><circle cx="${wx + 38}" cy="${wy + 24}" r="10" fill="#fff" opacity=".8"/>`);
          s += `<path d="M${wx - 16} ${wy - 10} Q${wx - 4} ${wy + 50} ${wx - 18} ${wy + 110} L${wx - 30} ${wy + 110} L${wx - 30} ${wy - 10}Z M${wx + 126} ${wy - 10} Q${wx + 114} ${wy + 50} ${wx + 128} ${wy + 110} L${wx + 140} ${wy + 110} L${wx + 140} ${wy - 10}Z" fill="#ffb8b8" stroke="${INK}" stroke-width="1.6"/>`;
          s += PROPS.frame(80, Math.max(gy - 170, 40), { s: 0.9 });
        }
        s += floor(W, H, gy, night ? "#a68b74" : "#dcb48a", "#b58e66");
        if (night) s += `<rect width="${W}" height="${H}" fill="#1b1f4a" opacity=".12"/>`;
        return s;
      }
      case "bedroom":
      case "bedroom-night": {
        const night = kind === "bedroom-night";
        let s = `<rect width="${W}" height="${H}" fill="${night ? "#8f94c9" : "#e8f1ff"}"/>`;
        for (let i = 0; i < 14; i++) s += `<path transform="translate(${(i * 67) % W} ${(i * 41) % Math.max(gy - 40, 60) + 10}) scale(.5)" d="M0 -14 Q2 -2 14 0 Q2 2 0 14 Q-2 2 -14 0 Q-2 -2 0 -14Z" fill="${night ? "#fff6a8" : "#cfe0ff"}" opacity=".8"/>`;
        s += windowRect(40, Math.max(gy - 190, 20), 90, 80, night ? "#232a5e" : "#bfe7ff", night ? `<path d="M100 ${Math.max(gy - 170, 40)} a10 10 0 1 0 7 18 a8 8 0 1 1 -7 -18z" fill="#ffe27a"/>` : "");
        s += floor(W, H, gy, night ? "#7d6f8f" : "#e6cfb0", night ? "#6a5c7a" : "#caa983");
        if (night) s += `<rect width="${W}" height="${H}" fill="#12163d" opacity=".18"/>`;
        return s;
      }
      case "bath": {
        let s = `<rect width="${W}" height="${H}" fill="#e8f6fb"/>`;
        for (let y = 0; y < gy; y += 26) for (let x = 0; x < W; x += 26) s += `<rect x="${x + 1}" y="${y + 1}" width="24" height="24" fill="#f5fcff" stroke="#cfe8f0" stroke-width="1"/>`;
        s += `<rect x="${W - 170}" y="${gy - 84}" width="160" height="84" rx="14" fill="#fff" stroke="${INK}" stroke-width="2.4"/><rect x="${W - 162}" y="${gy - 74}" width="144" height="26" rx="10" fill="#bfe3ff"/>`;
        s += floor(W, H, gy, "#cfd8de", "#b6c2c9");
        return s;
      }
      case "entrance": {
        const eve = arg === "evening";
        let s = `<rect width="${W}" height="${H}" fill="${eve ? "#f6dcc0" : "#fff1dc"}"/>`;
        s += `<rect x="${W - 90}" y="${gy - 190}" width="70" height="190" fill="#e8d2b0" stroke="${INK}" stroke-width="2"/>`;
        for (let y = gy - 170; y < gy; y += 44) s += `<path d="M${W - 90} ${y} H${W - 20}" stroke="${INK}" stroke-width="1.6"/>`;
        s += floor(W, H, gy, "#bfb3a8", "#a59a90");
        return s;
      }
      case "street": {
        const am = arg === "morning";
        const sky = am ? ["#8fd0ff", "#d6efff", "#fff3d6"] : ["#6b5ca5", "#f28c7c", "#ffd08a"];
        let s = `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset=".55" stop-color="${sky[1]}"/><stop offset="1" stop-color="${sky[2]}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#sky)"/>`;
        const bs = [[0, 120, 90], [80, 180, 70], [150, 140, 80], [230, 200, 60], [290, 160, 110]];
        for (const [x, h, w] of bs) {
          s += `<rect x="${x}" y="${gy - h}" width="${w}" height="${h}" fill="${am ? "#b4c2d8" : "#3e3a6b"}"/>`;
          for (let wy = gy - h + 14; wy < gy - 14; wy += 22) for (let wx = x + 10; wx < x + w - 12; wx += 20) s += `<rect x="${wx}" y="${wy}" width="9" height="11" fill="${(wx + wy) % 3 ? (am ? "#ffffff" : "#ffe27a") : (am ? "#8fa3c2" : "#5a5590")}"/>`;
        }
        s += `<rect x="0" y="${gy}" width="${W}" height="${H - gy}" fill="${am ? "#a9afba" : "#8a8198"}"/><path d="M0 ${gy + 22} H${W}" stroke="#fff" stroke-width="3" stroke-dasharray="20 16" opacity=".6"/>`;
        return s;
      }
      case "burst":
        return fxBurst(W, H, arg ? `#${arg}` : "#ffe27a");
      case "gloom": {
        let s = `<rect width="${W}" height="${H}" fill="#5c6aa8"/>`;
        for (let x = 6; x < W; x += 14) s += `<path d="M${x} 0 V${H * (0.3 + ((x * 7) % 10) / 20)}" stroke="#39447a" stroke-width="5" opacity=".7"/>`;
        return s;
      }
      case "sparkle": {
        const c = arg ? `#${arg}` : "#ffe3ee";
        let s = `<defs><radialGradient id="spk${c.slice(1)}"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="${c}"/></radialGradient></defs><rect width="${W}" height="${H}" fill="url(#spk${c.slice(1)})"/>`;
        for (let i = 0; i < 18; i++) {
          const x = (i * 97) % W, y = (i * 61) % H, rr = 6 + (i % 4) * 5;
          s += `<circle cx="${x}" cy="${y}" r="${rr}" fill="#fff" opacity=".55"/>`;
        }
        for (let i = 0; i < 8; i++) s += PROPS.sparkle((i * 131 + 30) % W, (i * 83 + 20) % H, { s: 0.6 + (i % 3) * 0.3 });
        return s;
      }
      case "speed": {
        let s = `<rect width="${W}" height="${H}" fill="${arg ? `#${arg}` : "#e9f6ff"}"/>`;
        for (let i = 0; i < 26; i++) s += `<path d="M${(i * 71) % W} ${(i * 37) % H} h${60 + (i % 5) * 30}" stroke="#9fb8d6" stroke-width="${2 + (i % 3)}" stroke-linecap="round"/>`;
        return s;
      }
      case "memory": {
        return `<rect width="${W}" height="${H}" fill="#f4e6c8"/><rect width="${W}" height="${H}" fill="none" stroke="#e0c99a" stroke-width="30" opacity=".7"/>`;
      }
      default:
        return `<rect width="${W}" height="${H}" fill="${arg ? `#${arg}` : "#fff"}"/>`;
    }
  }

  // 컷 하나를 SVG 로. 말풍선은 SVG 위에 HTML 로 얹는다(글자가 알아서 줄바꿈된다).
  function panelSVG(panel, uid) {
    const W = 400;
    const H = panel.h || 320;
    const gy = H - 24;
    let s = defs() + background(panel.bg, W, H);
    // 움직이는 화(motion)에서 CSS 가 인물·소품을 따로 움직일 수 있게 한 겹씩 감싼다. m = 움직임 이름, 기준점은 발(소품은 놓인 자리).
    const wrap = (cls, m, x, y, inner) => `<g class="${cls}"${m ? ` data-m="${m}"` : ""} style="--ox:${x}px;--oy:${y}px">${inner}</g>`;
    const prop = (p) => wrap("wt-p", (p[3] || {}).m, p[1], p[2], drawProp(p, W, H));
    for (const p of panel.bp || []) s += prop(p);
    (panel.chars || []).forEach((c, i) => {
      const y = c.y == null ? gy : c.y;
      s += wrap("wt-c", c.m, c.x, y, drawChar({ ...c, y })).replace('class="wt-c"', `class="wt-c" data-i="${i}"`);
    });
    for (const p of panel.fp || []) s += prop(p);
    return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true" preserveAspectRatio="xMidYMid slice" id="${uid || ""}">${s}</svg>`;
  }

  root.WebtoonArt = { panelSVG, drawChar, defs, CHARS, FACES, faceSrc, background, PROPS };
})(typeof window !== "undefined" ? window : globalThis);
