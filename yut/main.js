// 윷놀이 화면: 나무판·윷가락·말을 진짜 물건처럼 집고 던지고 놓는다. 규칙은 rules.js.
import * as THREE from "three";
import { RoomEnvironment } from "../slime/vendor/RoomEnvironment.js";
import { throwSticks, newGame, legalMoves, applyThrow, applyMove, chooseMove } from "./rules.js";

const $ = (s) => document.querySelector(s);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const rand = (a, b) => a + Math.random() * (b - a);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* ───────── 소리 ───────── */
const KEY = "yut_v1";
const save = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })();
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* 저장이 막힌 기기 */ } };
const SND = ["tap", "clack", "stack", "catch", "v_1", "v_2", "v_3", "v_4", "v_5", "v_catch", "v_stack", "v_more", "v_win", "v_throw", "v_pick", "v_home"];
let ac, voice;
const buf = {};
function unlock() {
  if (ac) { if (ac.state !== "running") ac.resume(); return; }
  ac = new (window.AudioContext || window.webkitAudioContext)();
  ac.resume();
  SND.forEach(async (n) => {
    try { buf[n] = await ac.decodeAudioData(await (await fetch(`snd/${n}.mp3?v=1`)).arrayBuffer()); } catch { /* 소리 없이도 놀 수 있다 */ }
  });
}
function play(n, vol = 1, rate = 1) {
  if (!ac || save.mute || !buf[n]) return 0;
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = buf[n]; s.playbackRate.value = rate; g.gain.value = vol;
  s.connect(g).connect(ac.destination);
  if (n.startsWith("v_")) { try { voice?.stop(); } catch { /* 이미 끝남 */ } voice = s; }
  s.start();
  return s.buffer.duration * 1000;
}
document.addEventListener("pointerdown", unlock, true);
document.addEventListener("visibilitychange", () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });

/* ───────── 무대 ───────── */
const canvas = $("#c");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x24140b);
const pm = new THREE.PMREMGenerator(renderer);
scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.42;
const camera = new THREE.PerspectiveCamera(28, 1, 1, 120);
const sun = new THREE.DirectionalLight(0xffe3b8, 3.1);
sun.position.set(-9, 17, -7);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5;
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.03;
Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 2, far: 46 });
scene.add(sun, sun.target);

const TL = new THREE.TextureLoader();
const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
async function tex(url, rx = 1, ry = 1, data = false) {
  const t = await TL.loadAsync(url);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = aniso;
  if (!data) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function canvasTex(c) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  return t;
}

/* ───────── 칸 자리 (규칙 번호 → 판 위 좌표) ───────── */
const S = 4.1, TOP = 0.62, HOLLOW = 0.17;
const C = { a: [S, S], b: [S, -S], c: [-S, -S], d: [-S, S], o: [0, 0] };
const mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
const CELL = {};
for (let i = 0; i < 5; i++) {
  CELL[i] = mix(C.a, C.b, i / 5); CELL[5 + i] = mix(C.b, C.c, i / 5);
  CELL[10 + i] = mix(C.c, C.d, i / 5); CELL[15 + i] = mix(C.d, C.a, i / 5);
}
CELL[20] = mix(C.b, C.o, 1 / 3); CELL[21] = mix(C.b, C.o, 2 / 3); CELL[22] = [0, 0];
CELL[23] = mix(C.o, C.d, 1 / 3); CELL[24] = mix(C.o, C.d, 2 / 3);
CELL[25] = mix(C.c, C.o, 1 / 3); CELL[26] = mix(C.c, C.o, 2 / 3);
CELL[27] = mix(C.o, C.a, 1 / 3); CELL[28] = mix(C.o, C.a, 2 / 3);
const BIG = new Set([0, 5, 10, 15, 22]);
const rOf = (i) => (BIG.has(i) ? 0.68 : 0.5);
const at = (i, y = TOP - HOLLOW) => V(CELL[i][0], y, CELL[i][1]);

let mat;                     // 윷 던지는 방석
const sticks = [], tokens = [[], []], glows = [], dots = [];
let portrait = false;
const layout = { mat: V(0, 0, 0), w: 6, h: 7 };

function roundRect(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}

const B = 10.6;              // 판 한 변
function boardTexture(img) {
  const N = 2048, c = document.createElement("canvas"); c.width = c.height = N;
  const g = c.getContext("2d"), k = N / B, px = (i) => [(CELL[i][0] + B / 2) * k, (CELL[i][1] + B / 2) * k];
  g.drawImage(img, 0, 0, N, N);
  g.fillStyle = "rgba(186,116,46,.27)"; g.fillRect(0, 0, N, N);
  const line = (list) => { g.beginPath(); list.forEach((i, n) => g[n ? "lineTo" : "moveTo"](...px(i))); g.stroke(); };
  const burn = (w, col) => {
    g.lineWidth = w; g.strokeStyle = col; g.lineJoin = "round";
    line([0, 5, 10, 15, 0]); line([5, 22, 15]); line([10, 22, 0]);
  };
  burn(24, "rgba(84,40,10,.13)"); burn(10, "rgba(70,31,8,.82)"); burn(3, "rgba(30,11,2,.5)");
  // 가장자리 두 줄 인두 무늬
  for (const [o, w] of [[0.24, 7], [0.38, 3]]) {
    g.lineWidth = w; g.strokeStyle = "rgba(80,37,10,.72)";
    g.beginPath(); g.roundRect(o * k, o * k, N - 2 * o * k, N - 2 * o * k, 0.36 * k); g.stroke();
  }
  // 칸 둘레를 그을린 자국
  for (const i in CELL) {
    const [x, y] = px(i), r = rOf(+i) * k;
    const gr = g.createRadialGradient(x, y, r * 0.9, x, y, r * 1.3);
    gr.addColorStop(0, "rgba(74,36,10,.7)"); gr.addColorStop(0.42, "rgba(92,46,14,.55)"); gr.addColorStop(1, "rgba(92,46,14,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 1.3, 0, 7); g.fill();
  }
  return canvasTex(c);
}

async function buildBoard() {
  const img = await new THREE.ImageLoader().loadAsync("art/board.webp");
  const t = boardTexture(img);
  // ExtrudeGeometry 의 윗면 UV 는 모양 좌표 그대로라 판 크기에 맞춰 옮긴다
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / B, 1 / B); t.offset.set(0.5, 0.5);
  const top = new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.5, clearcoat: 0.32, clearcoatRoughness: 0.42 });
  const side = new THREE.MeshStandardMaterial({ map: await tex("art/birch.webp", 0.1, 0.1), color: 0xb98a5c, roughness: 0.62 });
  const sh = roundRect(B - 0.16, B - 0.16, 0.5);
  for (const i in CELL) {
    const q = rOf(+i) + 0.045, N = 56;                  // 첫 점과 끝 점이 겹치면 모서리에 흠이 생긴다
    sh.holes.push(new THREE.Path(Array.from({ length: N }, (_, k) => new THREE.Vector2(CELL[i][0] + Math.cos(-k / N * 6.28319) * q, -CELL[i][1] + Math.sin(-k / N * 6.28319) * q))));
  }
  const g = new THREE.ExtrudeGeometry(sh, { depth: HOLLOW, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 3, curveSegments: 30 });
  g.rotateX(-Math.PI / 2);
  const upper = new THREE.Mesh(g, [top, side]); upper.position.y = TOP - HOLLOW - 0.05;
  const g2 = new THREE.ExtrudeGeometry(roundRect(B - 0.16, B - 0.16, 0.5), { depth: TOP - HOLLOW - 0.1, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.08, bevelSegments: 3 });
  g2.rotateX(-Math.PI / 2);
  const ft = await tex("art/birch.webp", 0.09, 0.09); ft.offset.set(0.5, 0.5);
  const floor = new THREE.MeshStandardMaterial({ map: ft, color: 0xb4895f, roughness: 0.78 });
  const lower = new THREE.Mesh(g2, [floor, side]); lower.position.y = 0.05;
  for (const m of [upper, lower]) { m.castShadow = m.receiveShadow = true; scene.add(m); }

  const table = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.MeshStandardMaterial({ map: await tex("art/table.webp", 6, 6), color: 0xd9c3b2, roughness: 0.56 }));
  table.rotation.x = -Math.PI / 2; table.receiveShadow = true; scene.add(table);

  // 홈 안쪽 그늘: 빛이 드는 왼쪽 위 벽 밑이 가장 어둡다
  const sc = document.createElement("canvas"); sc.width = sc.height = 128; const sg = sc.getContext("2d");
  const gr = sg.createRadialGradient(74, 74, 26, 64, 64, 64); gr.addColorStop(0, "rgba(48,22,6,0)"); gr.addColorStop(0.55, "rgba(48,22,6,.2)"); gr.addColorStop(1, "rgba(38,16,4,.8)");
  sg.fillStyle = gr; sg.beginPath(); sg.arc(64, 64, 64, 0, 7); sg.fill();
  const shade = new THREE.MeshBasicMaterial({ map: canvasTex(sc), transparent: true, depthWrite: false });
  for (const i in CELL) { const m = new THREE.Mesh(new THREE.CircleGeometry(rOf(+i) + 0.04, 40), shade); m.rotation.x = -Math.PI / 2; m.position.copy(at(i, TOP - HOLLOW + 0.006)); scene.add(m); }

  // 출발 칸 바닥에 인두로 새긴 글씨와 가는 방향
  await document.fonts.load("64px " + getComputedStyle(document.body).fontFamily, "출발").catch(() => {});
  const oc = document.createElement("canvas"); oc.width = oc.height = 256; const og = oc.getContext("2d");
  og.fillStyle = og.strokeStyle = "rgba(58,26,6,.88)"; og.textAlign = "center"; og.font = "bold 74px " + getComputedStyle(document.body).fontFamily; og.fillText("출발", 128, 196);
  og.lineWidth = 17; og.lineCap = og.lineJoin = "round"; og.beginPath(); og.moveTo(128, 116); og.lineTo(128, 42); og.moveTo(96, 72); og.lineTo(128, 40); og.lineTo(160, 72); og.stroke();
  const mark = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 1.16), new THREE.MeshStandardMaterial({ map: canvasTex(oc), transparent: true, depthWrite: false, roughness: 0.9 }));
  mark.rotation.x = -Math.PI / 2; mark.position.copy(at(0, TOP - HOLLOW + 0.012)); mark.receiveShadow = true; scene.add(mark);

  // 갈 수 있는 칸을 알려 주는 빛 고리, 지나가는 칸은 작은 점
  for (let i = 0; i < 29; i++) {
    const m = new THREE.Mesh(new THREE.TorusGeometry(rOf(i) + 0.05, 0.07, 10, 44), new THREE.MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity: 0, toneMapped: false }));
    m.rotation.x = -Math.PI / 2; m.position.copy(at(i, TOP + 0.03)); m.visible = false; scene.add(m); glows[i] = m;
    const d = new THREE.Mesh(new THREE.CircleGeometry(0.15, 24), m.material.clone()); d.rotation.x = -Math.PI / 2; d.position.copy(at(i, TOP - HOLLOW + 0.02)); d.visible = false; scene.add(d); dots[i] = d;
  }
}

/* ───────── 윷가락 ───────── */
const SL = 3.5, SR = 0.37;
function stickGeometry() {
  // 길이 방향으로 배가 부르고 끝이 둥근 반달 기둥. 앞 절반은 둥근 등, 뒤는 납작한 배.
  const prof = [[0, 0], [0, 0.76], [0, 0.76], [0.012, 0.83], [0.2, 0.93], [0.5, 1], [0.8, 0.93], [0.988, 0.83], [1, 0.76], [1, 0.76], [1, 0]], N = prof.length - 1;
  const A = 18, pos = [], uv = [], idx = [], g = new THREE.BufferGeometry();
  const ring = (fn, n) => {
    const base = pos.length / 3;
    prof.forEach(([t, r]) => { for (let j = 0; j <= n; j++) { const [y, z, u] = fn(j / n, r * SR); pos.push((t - 0.5) * SL, y, z); uv.push(u, t); } });
    return base;
  };
  const faces = (base, n, flip, from, to) => {
    const start = idx.length;
    for (let i = from; i < to; i++) for (let j = 0; j < n; j++) {
      const a = base + i * (n + 1) + j, b = a + n + 1;
      flip ? idx.push(a, b, a + 1, b, b + 1, a + 1) : idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
    return [start, idx.length - start];
  };
  const bark = ring((u, r) => { const q = Math.PI * u; return [-Math.sin(q) * r, Math.cos(q) * r, u]; }, A);
  const back = faces(bark, A, true, 2, N - 2), ends = [faces(bark, A, true, 0, 1), faces(bark, A, true, N - 1, N)];
  const flat = faces(ring((u, r) => [0.045 * Math.sin(Math.PI * u) * (r / SR), (1 - 2 * u) * r, u], 6), 6, false, 2, N - 2);
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.addGroup(...back, 0); g.addGroup(...flat, 1); ends.forEach((e) => g.addGroup(...e, 1)); g.computeVertexNormals();
  return g;
}
async function buildSticks() {
  const img = await new THREE.ImageLoader().loadAsync("art/bark.webp");
  const c = document.createElement("canvas"); c.width = 256; c.height = 1024;
  const x = c.getContext("2d");
  x.filter = "saturate(.62) contrast(1.35) brightness(.72)"; x.drawImage(img, 120, 0, 620, 1024, 0, 0, 256, 1024); x.filter = "none";
  x.lineCap = "round";                                  // 등에 인두로 새긴 X 세 개
  for (const y of [300, 512, 724]) for (const [w, col] of [[30, "rgba(20,8,2,.5)"], [17, "#f0cf96"]]) {
    x.lineWidth = w; x.strokeStyle = col; x.beginPath();
    x.moveTo(82, y - 52); x.lineTo(174, y + 52); x.moveTo(174, y - 52); x.lineTo(82, y + 52); x.stroke();
  }
  const back = new THREE.MeshPhysicalMaterial({ map: canvasTex(c), roughness: 0.78, side: THREE.DoubleSide });
  const g = stickGeometry();
  for (let i = 0; i < 4; i++) {
    const t = await tex("art/birch.webp", 0.22, 0.9); t.offset.set(0.1 + i * 0.21, 0.05);
    const m = new THREE.Mesh(g, [back, new THREE.MeshPhysicalMaterial({ map: t, color: 0xfff0d2, roughness: 0.46, clearcoat: 0.3, clearcoatRoughness: 0.35, side: THREE.DoubleSide })]);
    m.castShadow = m.receiveShadow = true;
    const o = new THREE.Group(); o.add(m); o.rotation.order = "YXZ"; o.userData = { m, rest: V(0, 0, 0), yaw: 0 };
    scene.add(o); sticks.push(o);
  }
}
// 납작한 면이 위면 등이 바닥에 닿아 중심이 SR 만큼 뜬다
const poseStick = (o, p, yaw, roll, tilt = 0) => { o.position.copy(p); o.rotation.set(0, yaw, tilt); o.userData.m.rotation.x = roll; };

/* ───────── 말: 두꺼운 나무에 강아지 그림을 붙인 세움말 ───────── */
async function cutout(url, edge) {
  const img = await new THREE.ImageLoader().loadAsync(url);
  const N = 512, pad = 26, c = document.createElement("canvas"); c.width = c.height = N;
  const m = document.createElement("canvas"); m.width = m.height = N;
  const a = c.getContext("2d"), b = m.getContext("2d");
  // 그림 둘레를 넓혀 나무 테두리를 만든다
  for (let i = 0; i < 40; i++) b.drawImage(img, pad + Math.cos(i / 40 * 6.2832) * 14, pad + Math.sin(i / 40 * 6.2832) * 14, N - 2 * pad, N - 2 * pad);
  b.globalCompositeOperation = "source-in"; b.fillStyle = "#e9bd80"; b.fillRect(0, 0, N, N);
  a.drawImage(m, 0, 0); a.globalCompositeOperation = "source-atop"; a.fillStyle = edge; a.fillRect(0, 0, N, N);
  a.globalCompositeOperation = "source-over"; a.drawImage(img, pad, pad, N - 2 * pad, N - 2 * pad);
  const d = b.getImageData(0, 0, N, N).data; let low = 0, lo = N, hi = 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (d[(y * N + x) * 4 + 3] > 128) { low = y; if (x < lo) lo = x; if (x > hi) hi = x; }
  return { face: canvasTex(c), wood: canvasTex(m), foot: 1 - (low + 1) / N, mid: (lo + hi) / 2 / N - 0.5 };
}
const DOG = [
  { name: "도우", color: 0x2c6fb8, url: "../math/assets/friends/dough-v1.webp", size: 2.25, wow: "../math/why/art/dough-cheer.webp" },
  { name: "로니", color: 0xc23a31, url: "../math/assets/friends/ronnie-v1.webp", size: 1.8, wow: "../math/why/art/ronnie-cheer.webp" },
];
const BASE_H = 0.17;
async function buildTokens() {
  const ring = new THREE.Shape(); ring.absarc(0, 0, 0.42, 0, Math.PI * 2);
  const baseG = new THREE.ExtrudeGeometry(ring, { depth: BASE_H - 0.07, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.04, bevelSegments: 3, curveSegments: 28 });
  baseG.rotateX(-Math.PI / 2); baseG.translate(0, 0.035, 0);
  for (let s = 0; s < 2; s++) {
    const d = DOG[s], cut = await cutout(d.url, "#" + new THREE.Color(d.color).getHexString()), pl = new THREE.PlaneGeometry(d.size, d.size);
    const paint = new THREE.MeshPhysicalMaterial({ color: d.color, roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.4 });
    const face = new THREE.MeshStandardMaterial({ map: cut.face, alphaTest: 0.4, alphaToCoverage: true, roughness: 0.5 });
    const wood = new THREE.MeshStandardMaterial({ map: cut.wood, alphaTest: 0.4, alphaToCoverage: true, roughness: 0.7 });
    for (let i = 0; i < 2; i++) {
      const o = new THREE.Group(), body = new THREE.Group(), base = new THREE.Mesh(baseG, paint);
      base.castShadow = base.receiveShadow = true;
      const L = 11, T = 0.17;                            // 얇은 판을 겹쳐 나무 두께를 만든다
      for (let k = 0; k < L; k++) {
        const p = new THREE.Mesh(pl, k === L - 1 ? face : wood);
        p.position.set(-cut.mid * d.size, d.size / 2 - cut.foot * d.size + BASE_H - 0.03, (k / (L - 1) - 0.5) * T);
        p.castShadow = k % 5 === 0; p.receiveShadow = k === L - 1; body.add(p);
      }
      body.rotation.x = -0.16;                           // 위에서 보는 눈에 얼굴이 잘 들어오게 살짝 눕힌다
      o.add(base, body); o.userData = { side: s, i, body }; scene.add(o); tokens[s].push(o);
    }
  }
}

/* ───────── 자리 배치와 카메라 ───────── */
const home = [[], []];
function arrange() {
  const w = innerWidth, h = innerHeight;
  portrait = w / h < 1.05;
  if (portrait) { layout.mat.set(0, 0.06, 9.55); layout.w = 9.6; layout.h = 4.8; }
  else { layout.mat.set(8.7, 0.06, 0); layout.w = 5.6; layout.h = 6.4; }
  if (mat) { scene.remove(mat); mat.geometry.dispose(); }
  const g = new THREE.ExtrudeGeometry(roundRect(layout.w, layout.h, 0.55), { depth: 0.06, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.12, bevelSegments: 4 });
  g.rotateX(-Math.PI / 2);
  mat = new THREE.Mesh(g, buildBoard.cloth); mat.position.set(layout.mat.x, 0.05, layout.mat.z); mat.receiveShadow = mat.castShadow = true; scene.add(mat);
  for (let i = 0; i < 2; i++) {
    home[0][i] = portrait ? V(-4.3 + i * 1.9, 0, 6.5) : V(7.2 + i * 2.1, 0, 4.9);
    home[1][i] = portrait ? V(2.5 + i * 1.7, 0, 6.5) : V(7.4 + i * 1.8, 0, -4.2);
  }
  // 모든 물건이 화면에 꽉 차도록 거리를 찾는다
  const pts = [];
  const box = portrait ? [-5.3, 5.3, -5.3, 12.1] : [-5.3, 11.7, -5.3, 5.5];
  for (const x of box.slice(0, 2)) for (const z of box.slice(2)) pts.push(V(x, 0, z));
  pts.push(V(box[0], 2, box[2]), V(box[1], 2, box[2]));
  const el = (portrait ? 64 : 58) * Math.PI / 180, ctr = V((box[0] + box[1]) / 2, 0, (box[2] + box[3]) / 2), dir = V(0, Math.sin(el), Math.cos(el));
  camera.aspect = w / h; camera.updateProjectionMatrix();
  const low = h < 480, mTop = (low ? 46 : 74) / h * 2, mBot = (low ? 10 : 66) / h * 2;
  const p = V(0, 0, 0);
  for (let d = 16; d < 90; d += 0.4) {
    let up = -9, lo = 9, wide = 0;
    camera.position.copy(ctr).addScaledVector(dir, d); camera.lookAt(ctr); camera.updateMatrixWorld();
    for (const q of pts) { p.copy(q).project(camera); up = Math.max(up, p.y); lo = Math.min(lo, p.y); wide = Math.max(wide, Math.abs(p.x)); }
    if (wide < 0.97 && up - lo < 2 - mTop - mBot) {
      camera.setViewOffset(w, h, 0, ((1 - mTop + (-1 + mBot)) / 2 - (up + lo) / 2) * h / 2, w, h);
      break;
    }
  }
  sun.target.position.copy(ctr); sun.position.set(ctr.x - 9, 17, ctr.z - 7);
  renderer.setPixelRatio(ratio); renderer.setSize(w, h, false);
}

/* ───────── 움직임 ───────── */
const anims = new Set();
function anim(ms, fn) {
  return new Promise((done) => { anims.add({ t: 0, ms, fn, done }); });
}
const ease = (t) => t * t * (3 - 2 * t);
const outCubic = (t) => 1 - (1 - t) ** 3;
let last = 0, clock = 0, slow = 0, seen = 0, ratio = Math.min(devicePixelRatio, 2);
function frame(now) {
  requestAnimationFrame(frame);
  const raw = now - last, dt = Math.min(50, raw); last = now;
  if (raw < 250) { seen++; if (raw > 26) slow++; }
  if (seen >= 90) { if (slow > 50 && ratio > 1) { ratio = Math.max(1, ratio - 0.35); renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); } seen = slow = 0; }
  clock += dt / 1000;
  for (const a of [...anims]) { a.t += dt; const t = Math.min(1, a.t / a.ms); a.fn(t); if (t >= 1) { anims.delete(a); a.done(); } }
  for (const g of glows) if (g?.visible) { g.material.opacity = 0.75 + 0.25 * Math.sin(clock * 6); g.scale.setScalar(1 + 0.05 * Math.sin(clock * 6)); }
  if (phase === "pick") for (const o of movable) if (!o.userData.held) o.userData.body.rotation.z = Math.sin(clock * 7 + o.userData.i) * 0.07;
  if (phase === "throw" && human() && !grab) sticks.forEach((o, i) => { o.position.y = o.userData.rest.y + Math.max(0, Math.sin(clock * 3.2 - i * 0.45)) * 0.13; });
  renderer.render(scene, camera);
}

/* ───────── 놀이 ───────── */
let game, mode, phase = "title", run = 0, movable = [], moves = [], grab = null, thrown = 0;
const human = () => mode === "two" || game?.turn === me();
const me = () => (mode === "dough" ? 1 : 0);           // 도우와 겨룰 때는 내가 로니 말을 쓴다
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

function word(big, small = "") {
  const w = $("#word"); w.classList.remove("show"); void w.offsetWidth;
  w.children[0].textContent = big; w.children[1].textContent = small; w.classList.add("show");
}
const hint = (t) => { $("#hint").hidden = !t; $("#hint").textContent = t || ""; };
function showTurn() {
  const t = $("#turn"), d = DOG[game.turn]; t.hidden = false; t.classList.toggle("red", game.turn === 1);
  t.children[0].src = d.url; t.children[1].textContent = mode === "two" ? `${d.name} 차례` : human() ? "내 차례" : `${d.name} 차례`;
}
// 같은 칸에 업힌 말은 받침 위에 포갠다
function spot(s, i) {
  const pos = game.pieces[s][i];
  if (pos === -1) return home[s][i].clone();
  if (pos === 99) { const p = home[s][i].clone(); p.y = 0; return p; }
  const p = at(pos);
  if (i === 1 && game.pieces[s][0] === pos) p.add(V(0.34, BASE_H, 0.3));
  return p;
}
function settle() { tokens.forEach((l, s) => l.forEach((o, i) => { o.position.copy(spot(s, i)); o.rotation.set(0, 0, 0); o.userData.body.rotation.z = 0; o.visible = true; })); }

function bundle(ms = 420) {                             // 네 가락을 가지런히 모은다
  const c = layout.mat;
  return Promise.all(sticks.map((o, i) => {
    const from = o.position.clone(), y0 = o.rotation.y, t0 = o.rotation.z, r0 = o.userData.m.rotation.x;
    const to = V(c.x, 0.2 + SR, c.z + (i - 1.5) * 0.86); o.userData.rest.copy(to);
    const r1 = Math.round(r0 / (2 * Math.PI)) * 2 * Math.PI, yy = Math.round(y0 / Math.PI) * Math.PI;
    return anim(ms, (t) => { const e = ease(t); o.position.lerpVectors(from, to, e); o.position.y += Math.sin(Math.PI * t) * 0.7; o.rotation.y = y0 + (yy - y0) * e; o.rotation.z = t0 * (1 - e); o.userData.m.rotation.x = r0 + (r1 - r0) * e; });
  })).then(() => sticks.forEach((o) => { o.rotation.y = 0; o.userData.m.rotation.x = 0; play("tap", 0.25, rand(1.1, 1.4)); }));
}

// 결과는 규칙의 난수가 먼저 정하고, 가락마다 따로 튀고 굴러 그 면으로 눕는다.
function toss(flats, power, aim) {
  const c = layout.mat, slots = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
  const gap = layout.h / 4.5;
  return Promise.all(sticks.map((o, i) => {
    const from = o.position.clone(), r0 = o.userData.m.rotation.x, y0 = o.rotation.y, z0 = o.rotation.z;
    const flat = flats[i], yaw = rand(-0.2, 0.2), room = (layout.w - SL) / 2 - 0.15;
    const to = V(c.x + clamp(rand(-room, room) + aim.x * 0.3, -room, room), 0.19 + (flat ? SR : 0.02), c.z + (slots[i] - 1.5) * gap + rand(-0.08, 0.08));
    const spins = Math.round(2 + power * 2 + rand(0, 1)) * (Math.random() < 0.5 ? -1 : 1);
    const roll = spins * 2 * Math.PI + (flat ? 0 : Math.PI), high = (2.6 + power * 3) * rand(0.85, 1.15);
    const hops = [0, 0.5, 0.74, 0.89, 1].map((v, n) => (n && n < 4 ? v + rand(-0.025, 0.025) : v)), lift = [high, high * 0.2, high * 0.055, high * 0.012];
    const reach = [0, 0.74, 0.91, 0.975, 1], ms = (1150 + power * 380) * rand(0.94, 1.06), tip = rand(-0.5, 0.5);
    let n0 = 0;
    return anim(reduced ? 300 : ms, (t) => {
      let n = 0; while (n < 3 && t >= hops[n + 1]) n++;
      if (n > n0) { n0 = n; play(n === 1 ? "clack" : "tap", [0, 0.75, 0.5, 0.25][n] * (0.7 + power * 0.3), rand(0.82, 1.22)); }
      const q = clamp((t - hops[n]) / (hops[n + 1] - hops[n]), 0, 1), k = reach[n] + (reach[n + 1] - reach[n]) * q;
      o.position.lerpVectors(from, to, k); o.position.y += 4 * q * (1 - q) * lift[n];
      o.rotation.y = y0 + (yaw + tip * 2 * (1 - k) - y0) * Math.min(1, k * 1.3);
      o.rotation.z = (n < 3 ? tip * Math.sin(Math.PI * q) * [1, 0.34, 0.1][n] : 0) + z0 * (1 - Math.min(1, t * 4));
      o.userData.m.rotation.x = r0 + (roll - r0) * outCubic(Math.min(1, t / hops[3]));
    });
  })).then(() => sticks.forEach((o) => { o.userData.yaw = o.rotation.y; }));
}

function lightMoves(list) {
  [...glows, ...dots].forEach((g) => { g.visible = false; });
  for (const m of list) {
    for (const i of m.path) if (i < 29 && i !== m.to) { dots[i].visible = true; dots[i].material.opacity = 0.9; }
  }
  for (const m of list) { const i = m.to === 99 ? 0 : m.to; dots[i].visible = false; glows[i].visible = true; glows[i].material.color.set(m.captures.length ? 0xff5a3c : 0x6dff9a); }
}
const piecesOf = (m) => m.pieces.map((i) => tokens[game.turn][i]);

async function beginTurn() {
  const id = run;
  showTurn(); phase = "busy"; lightMoves([]);
  await bundle(); if (id !== run) return;
  phase = "throw";
  if (human()) {
    hint(thrown < 2 ? "윷을 밀어서 던져요" : "");
    if (thrown === 0) play("v_throw");
  } else {
    hint(""); await wait(520); if (id !== run) return;
    await lift(); if (id !== run) return;
    doThrow(rand(0.35, 0.8), V(rand(-1, 1), 0, 0));
  }
}
function lift() {
  return anim(360, (t) => sticks.forEach((o, i) => { o.position.y = o.userData.rest.y + ease(t) * 1.5; o.rotation.z = Math.sin(t * 16 + i) * 0.08; }));
}

async function doThrow(power, aim) {
  const id = run; if (phase !== "throw") return;
  phase = "busy"; hint(""); if (human()) thrown++;
  const r = (window.__yutNext && window.__yutNext()) || throwSticks(Math.random);
  await toss(r.flats, clamp(power, 0, 1), aim); if (id !== run) return;
  game = applyThrow(game, r);
  word(r.steps === 4 ? "윷!" : r.steps === 5 ? "모!" : `${r.name}!`, `${["", "한", "두", "세", "네", "다섯"][r.steps]} 칸`);
  play(`v_${r.steps}`);
  await wait(reduced ? 500 : 950); if (id !== run) return;
  moves = legalMoves(game); phase = "pick";
  if (human()) {
    movable = moves.flatMap(piecesOf); lightMoves(moves);
    hint(thrown < 3 ? "말을 집어 빛나는 칸에 놓아요" : ""); if (thrown === 1) play("v_pick");
  } else {
    const n = chooseMove(game, mode === "roni" ? 1 : 3, Math.random); lightMoves([moves[n]]);
    await wait(420); if (id === run) doMove(n, false);
  }
}

// 말이 한 칸씩 딱딱 짚으며 간다. 손으로 끌어 놓았으면 놓은 자리에서 바로 앉는다.
async function doMove(n, dropped) {
  const id = run, m = moves[n], s = game.turn, list = piecesOf(m);
  phase = "busy"; movable = []; hint(""); lightMoves([m]);
  list.forEach((o) => { o.userData.body.rotation.z = 0; o.userData.held = false; });
  if (!dropped) for (const c of m.path) {
    if (c === 99) continue;
    const from = list.map((o) => o.position.clone()), end = c === m.to, to = list.map((_, k) => at(c).add(V(k * 0.34, k * BASE_H, k * 0.3)));
    await anim(reduced ? 90 : 235, (t) => list.forEach((o, k) => { o.position.lerpVectors(from[k], to[k], ease(t)); o.position.y += Math.sin(Math.PI * t) * 0.95; o.rotation.z = Math.sin(Math.PI * t) * -0.1; }));
    if (id !== run) return;
    play("tap", end ? 1 : 0.55, end ? 0.92 : rand(1.02, 1.16));
  }
  const hit = m.captures.map((i) => tokens[1 - s][i]), joined = m.stacks.length > 0;
  const before = game; game = applyMove(game, n); lightMoves([]);
  if (hit.length) {
    play("catch", 1); word("잡았다!"); play("v_catch");
    await Promise.all(hit.map((o, k) => {
      const from = o.position.clone(), to = home[1 - s][before.pieces[1 - s].length === 2 ? m.captures[k] : k], sp = k ? -1 : 1;
      return anim(780, (t) => { o.position.lerpVectors(from, to, outCubic(t)); o.position.y = from.y * (1 - t) + Math.sin(Math.PI * t) * 3.6; o.rotation.set(0, sp * t * 12.566, Math.sin(Math.PI * t) * 1.3); });
    }));
    if (id !== run) return; play("stack", 0.7, 0.85);
  }
  if (m.to === 99) {
    play("v_home"); word("들어왔다!");
    await Promise.all(list.map((o) => { const i = o.userData.i, from = o.position.clone(), to = home[s][i]; return anim(720, (t) => { o.position.lerpVectors(from, to, ease(t)); o.position.y += Math.sin(Math.PI * t) * 2.4; o.rotation.y = t * 6.283; }); }));
  } else if (joined) { play("stack", 1); play("v_stack"); word("업었다!"); }
  // 제자리로 딱 앉힌다
  const all = tokens.flatMap((l, a) => l.map((o, i) => [o, o.position.clone(), spot(a, i)]));
  await anim(150, (t) => all.forEach(([o, a, b]) => o.position.lerpVectors(a, b, outCubic(t))));
  if (id !== run) return;
  settle(); crowns();
  if (game.winner !== null) return finish();
  if (hit.length || joined || m.to === 99) { await wait(560); if (id !== run) return; }
  if (game.turn === s) { word("한 번 더!"); play("v_more"); await wait(760); if (id !== run) return; }
  beginTurn();
}

// 들어온 말에는 금 받침을 준다
const gold = new THREE.MeshPhysicalMaterial({ color: 0xffc23a, metalness: 0.55, roughness: 0.25, clearcoat: 0.6 });
function crowns() {
  tokens.forEach((l, s) => l.forEach((o, i) => { const b = o.children[0]; b.userData.own ??= b.material; b.material = game.pieces[s][i] === 99 ? gold : b.userData.own; }));
}

async function finish() {
  const id = run, w = game.winner, d = DOG[w], won = mode === "two" || w === me();
  phase = "end"; $("#turn").hidden = true;
  if (won) { save.wins = (save.wins || 0) + 1; play("v_win"); }
  save.games = (save.games || 0) + 1; store();
  confetti();
  for (let k = 0; k < 3; k++) { await anim(330, (t) => tokens[w].forEach((o, i) => { o.position.y = home[w][i].y + Math.sin(Math.PI * t) * 1.2; })); if (id !== run) return; play("tap", 0.6, 1.1); }
  $("#end img").src = d.wow;
  $("#end h2").textContent = mode === "two" ? `${d.name} 편 승리!` : won ? "이겼다!" : `${d.name}가 이겼어!`;
  $("#end").hidden = false;
}
const bits = [];
function confetti() {
  if (reduced) return;
  const g = new THREE.BoxGeometry(0.3, 0.05, 0.2), cols = [0xf2b632, 0x2c6fb8, 0xc23a31, 0xfff3da, 0x4c9a5b];
  for (let i = 0; i < 70; i++) { const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: cols[i % 5], roughness: 0.6 })); m.castShadow = true; scene.add(m); bits.push(m); }
  const st = bits.map(() => [rand(-5, 9), rand(9, 17), rand(-5, 6), rand(0, 6), rand(4, 11)]);
  anim(3200, (t) => bits.forEach((m, i) => { const [x, y, z, r, v] = st[i], h = Math.max(0.05, y - t * 3.2 * v); m.position.set(x + Math.sin(r + t * 7) * (h > 0.06 ? 0.5 : 0.5 * Math.sin(r)), h, z); if (h > 0.06) m.rotation.set(r + t * 14, r + t * 9, t * 11); else { m.rotation.x = 0; m.rotation.z = 0; } }));
}
const sweep = () => { bits.splice(0).forEach((m) => { scene.remove(m); m.material.dispose(); }); };

function start(next) {
  run++; anims.clear(); sweep(); mode = next; thrown = Math.min(thrown, 1) * 2; grab = null; movable = [];
  game = newGame({ first: mode === "two" ? Math.floor(Math.random() * 2) : me() });
  $("#start").hidden = $("#end").hidden = true;
  settle(); crowns(); beginTurn();
}

/* ───────── 손가락: 윷 집어 던지기, 말 집어 놓기 ───────── */
const ray = new THREE.Raycaster(), plane = new THREE.Plane(V(0, 1, 0), 0), v2 = new THREE.Vector2(), hitP = V(0, 0, 0);
function aimRay(e) { v2.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(v2, camera); }
function ground(e, y) { aimRay(e); plane.constant = -y; return ray.ray.intersectPlane(plane, hitP)?.clone() || V(0, y, 0); }
function screenDist(e, p) { const q = p.clone().project(camera); return Math.hypot((q.x + 1) / 2 * innerWidth - e.clientX, (1 - q.y) / 2 * innerHeight - e.clientY); }

canvas.addEventListener("pointerdown", (e) => {
  if (grab || !e.isPrimary || !game || !human()) return;
  if (phase === "throw") {
    const p = ground(e, 0.4), c = layout.mat;
    if (Math.abs(p.x - c.x) > layout.w / 2 + 1 || Math.abs(p.z - c.z) > layout.h / 2 + 1) return;
    grab = { kind: "sticks", id: e.pointerId, p, from: p.clone(), vel: V(0, 0, 0), t: e.timeStamp, t0: e.timeStamp, x: e.clientX, y: e.clientY, go: 0 };
    play("clack", 0.35, 1.3);
  } else if (phase === "pick") {
    // 작은 손가락도 잡기 쉽게 가장 가까운 말을 넉넉히 잡는다
    let best = null, bd = 78;
    for (const o of movable) { const d = screenDist(e, o.position.clone().add(V(0, 0.7, 0))); if (d < bd) { bd = d; best = o; } }
    if (!best) { // 빛나는 도착 칸을 바로 눌러도 간다
      const k = moves.findIndex((m) => screenDist(e, at(m.to === 99 ? 0 : m.to)) < 40); if (k >= 0) doMove(k, false); return;
    }
    const n = moves.findIndex((m) => piecesOf(m).includes(best));
    grab = { kind: "piece", id: e.pointerId, n, list: piecesOf(moves[n]), start: piecesOf(moves[n]).map((o) => o.position.clone()), x: e.clientX, y: e.clientY, moved: false };
    grab.list.forEach((o) => { o.userData.held = true; o.userData.body.rotation.z = 0; });
    lightMoves([moves[n]]); play("tap", 0.35, 1.45);
  }
  if (grab) canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener("pointermove", (e) => {
  if (!grab || e.pointerId !== grab.id) return;
  if (grab.kind === "sticks") {
    const p = ground(e, 0.4), dt = Math.max(1, e.timeStamp - grab.t), d = p.clone().sub(grab.p);
    grab.vel.lerp(d.clone().multiplyScalar(1000 / dt), 0.45); grab.go += d.length(); grab.t = e.timeStamp; grab.p = p;
    const c = layout.mat;
    sticks.forEach((o, i) => {
      o.position.set(clamp(p.x, c.x - 2, c.x + 2), 1.75 + Math.sin(grab.go * 2 + i) * 0.12, clamp(p.z, c.z - layout.h / 2, c.z + layout.h / 2) + (i - 1.5) * 0.62);
      o.rotation.z = clamp(grab.vel.x * 0.012, -0.35, 0.35) + Math.sin(grab.go * 3 + i * 2) * 0.05; o.userData.m.rotation.x = Math.sin(grab.go * 1.6 + i) * 0.35;
    });
    if (grab.go - (grab.beat || 0) > 2.4) { grab.beat = grab.go; play("tap", 0.28, rand(1.15, 1.5)); }   // 손안에서 달그락
  } else {
    if (Math.hypot(e.clientX - grab.x, e.clientY - grab.y) > 9) grab.moved = true;
    if (!grab.moved) return;
    const p = ground({ clientX: e.clientX, clientY: e.clientY + 26 }, 1.5), m = moves[grab.n], goal = at(m.to === 99 ? 0 : m.to);
    const near = Math.hypot(p.x - goal.x, p.z - goal.z) < 1.05;
    if (near && !grab.near) play("tap", 0.2, 1.6);
    grab.near = near;
    grab.list.forEach((o, k) => {
      const to = near ? goal.clone().setY(TOP + 0.35) : p.clone(); to.add(V(k * 0.34, k * BASE_H, k * 0.3));
      o.rotation.z = clamp((o.position.x - to.x) * 0.16, -0.3, 0.3); o.position.copy(to);
    });
  }
});
async function release(e) {
  if (!grab || e.pointerId !== grab.id) return;
  const g = grab; grab = null;
  if (g.kind === "sticks") {
    if (e.timeStamp - g.t > 90) g.vel.multiplyScalar(0.3);
    const sp = g.vel.length();
    if (e.type === "pointercancel") { sticks.forEach((o) => poseStick(o, o.userData.rest, 0, 0)); return; }
    if (g.go < 0.25) await lift();                        // 톡 누르기만 해도 던져진다
    doThrow(g.go < 0.25 ? 0.45 : clamp(sp / 32, 0.12, 1), V(clamp(g.vel.x / 14, -2, 2), 0, 0));
    return;
  }
  g.list.forEach((o) => { o.userData.held = false; o.rotation.z = 0; });
  if (e.type !== "pointercancel" && (!g.moved || g.near)) {
    if (!g.moved) { doMove(g.n, false); return; }
    const m = moves[g.n], c = m.to === 99 ? 0 : m.to, from = g.list.map((o) => o.position.clone()); phase = "busy";
    await anim(95, (t) => g.list.forEach((o, k) => o.position.lerpVectors(from[k], at(c).add(V(k * 0.34, k * BASE_H, k * 0.3)), t * t)));
    play("tap", 1, 0.9); doMove(g.n, true); return;
  }
  const from = g.list.map((o) => o.position.clone());    // 엉뚱한 데 놓으면 제자리로
  await anim(260, (t) => g.list.forEach((o, k) => { o.position.lerpVectors(from[k], g.start[k], ease(t)); o.position.y += Math.sin(Math.PI * t) * 0.5; }));
  play("tap", 0.4); if (phase === "pick") { lightMoves(moves); hint("빛나는 칸에 놓아요"); }
}
canvas.addEventListener("pointerup", release);
canvas.addEventListener("pointercancel", release);

document.querySelectorAll("[data-mode]").forEach((b) => b.addEventListener("click", () => { play("tap"); start(b.dataset.mode); }));
$("#again").addEventListener("click", () => { play("tap"); start(mode); });
$("#other").addEventListener("click", () => { play("tap"); run++; anims.clear(); sweep(); game = newGame(); settle(); crowns(); phase = "title"; $("#end").hidden = true; $("#start").hidden = false; });
const muteUI = () => { $("#sound").classList.toggle("mute", !!save.mute); $("#sound").setAttribute("aria-label", save.mute ? "소리 켜기" : "소리 끄기"); };
$("#sound").addEventListener("click", () => { save.mute = !save.mute; store(); muteUI(); });
muteUI();

buildBoard.cloth = new THREE.MeshStandardMaterial({ map: await tex("art/cloth.webp", 0.17, 0.17), color: 0xd5f0f0, roughness: 0.95 });
await Promise.all([buildBoard(), buildSticks(), buildTokens()]);
game = newGame(); arrange(); settle();
sticks.forEach((o, i) => { const p = V(layout.mat.x, 0.19 + (i === 2 ? 0.02 : SR), layout.mat.z + (i - 1.5) * layout.h / 4.5); o.userData.rest.copy(p); poseStick(o, p, [0.14, -0.1, 0.18, -0.06][i], i === 2 ? Math.PI : 0); });
addEventListener("resize", () => {
  const old = layout.mat.clone(); arrange(); if (phase !== "busy") settle();
  const d = layout.mat.clone().sub(old); sticks.forEach((o) => { o.position.add(d); o.userData.rest.add(d); });
});
requestAnimationFrame(frame);
document.documentElement.dataset.ready = "1";
window.__yut = { get game() { return game; }, get phase() { return phase; }, get moves() { return moves; }, human, doMove, start,
  screen: (p) => { const q = p.clone().project(camera); return [(q.x + 1) / 2 * innerWidth, (1 - q.y) / 2 * innerHeight]; }, tokens, sticks, at, layout, renderer };
