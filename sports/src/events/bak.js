// 종목: 박 터뜨리기. 규칙은 bak-rules.js, 그림은 views/bak-stage.js. 여기는 입력(톡·꾹)·문제 2개·소리·점수판.
// 톡 = 콩주머니 1칸 · 꾹(0.4초) = 큰 콩주머니 2칸. 문제① → 황금 콩주머니, 문제②(열쇠) → 무지개 콩주머니 = 박을 터뜨리는 유일한 한 발.
import * as R from "./bak-rules.js?v=1";
import { play, loadSounds, context, output, isOn } from "../sfx.js?v=2";
import { FLAGS, dogOf, kidBak, planFor, award } from "../bak-save.js?v=1";

const VIEWS = { stage: () => import("../views/bak-stage.js?v=2") };
export const DOGS = {
  cheddar: { name: "체다", bark: "bark_cheddar", intro: "느리지만 덩치가 커요", tip: "체다가 비킨 사이에 톡!" },
  olive: { name: "올리브", bark: "bark_olive", intro: "먹는 걸 제일 좋아해요", tip: "하나 먹는 동안 얼른 또 톡!" },
  roni: { name: "로니", bark: "bark_roni", intro: "번개처럼 뛰어다녀요", tip: "로니가 지나간 바로 뒤에 톡!" },
  dough: { name: "도우", bark: "bark_dough", intro: "대장! 셋을 다 흉내 내요", tip: "지금 누구 흉내인지 보고 톡!" },
};
const josa = (w, a, b) => ((w.charCodeAt(w.length - 1) - 0xac00) % 28 ? a : b);
const ART = new URL("../../art/bak/", import.meta.url).href;
export const pic = (name, cls, alt = "") => `<img class="${cls}" src="${ART}${name}.webp?v=1" alt="${alt}" draggable="false" onerror="this.style.visibility='hidden'">`;
// 깃발 8칸(받은 것은 그림, 아직인 것은 연파랑 동그란 칸에 그 개의 그림자 · 다음 것은 금색 테로 두근)
export function flagRow(k) {
  return `<span class="bak-flags${k.stars ? " wstars" : ""}" role="img" aria-label="응원 깃발 ${k.flags.length}장 / 8장">${FLAGS.map((f, i) => (i < k.flags.length ? pic("flag-" + f, "fl") : `<i class="fl none${i === k.flags.length ? " next" : ""}">${pic(dogOf(f), "sil")}</i>`)).join("")}${k.stars ? `<em class="bak-stars">${pic("star", "st")}×${k.stars}</em>` : ""}</span>`;
}

export default {
  id: "bak", name: "박 터뜨리기", icon: "🎊",
  howTo: "박이 고리에 오면 톡! 꾹 누르면 큰 콩주머니",
  cameraMode: false, demo: false,
  medals: (level, quizOn = true) => R.medalTable(level, quizOn),
  views: VIEWS,
  tile, card,
  start,
};

/* ---------- 입구: 첫 화면 타일·경기장 깃발 줄·종목 카드(셸이 부른다) ---------- */
let practice = false;          // "내일의 수비수와 연습"을 골랐나(종목 카드를 열 때마다 꺼진다)
// 첫 화면 금색 타일 속: 오늘의 수비수 얼굴 + 깃발 줄. ids = 뛰는 아이들(컴퓨터 빼고)
export function tile(ids, names) {
  const one = ids[0], k = kidBak(one), p = planFor(k), t = p.done ? p.next : p;
  return { dog: DOGS[t.dog].name, face: pic(t.dog, "bak-dog"), icon: pic(p.gold ? "bakgold" : "icon", "bak-ic"),
    line: ids.length > 1 ? ids.map(id => { const q = planFor(kidBak(id)); return `${names[id]} ${q.done ? "성공!" : DOGS[q.dog].name}`; }).join(" · ") : p.done ? (t.gold ? "오늘은 성공! 내일은 황금 박" : `오늘은 성공! 내일은 ${DOGS[t.dog].name}`) : p.gold ? `황금 박 · 오늘의 수비수 ${DOGS[t.dog].name}` : `오늘의 수비수 ${DOGS[t.dog].name}`,
    rows: ids.map(id => (ids.length > 1 ? `<b class="bak-who">${names[id]}</b>` : "") + flagRow(kidBak(id))) };
}
function card(box, ids, names) {
  practice = false;
  const plans = ids.map(id => planFor(kidBak(id))), p = plans[0], one = ids.length === 1, D = DOGS[p.dog];
  const how = `<ol class="bak-how"><li>${pic("bak0", "hw")}<b>톡!</b><small>박이 고리에 오면</small></li><li>${pic(p.dog, "hw")}<b>개를 봐요</b><small>비킨 틈에 던져요</small></li><li>${pic("bag-rainbow", "hw")}<b>문제를 맞혀요</b><small>그래야 박이 터져요</small></li></ol>`;
  const head = one ? `<div class="bak-today">${pic(p.dog, "bak-face")}<span><b>오늘의 수비수 ${D.name}</b><small>${D.intro}</small></span></div>` : "";
  const left = ids.filter((_, i) => !plans[i].done), all = !left.length, golds = plans.filter(q => q.gold).length, got = golds === ids.length ? "별" : golds ? "깃발과 별" : "깃발";          // left = 오늘 것을 아직 못 받은 아이
  const nextGolds = plans.filter(q => q.next.gold).length, none = nextGolds === ids.length ? "별" : nextGolds ? "깃발·별" : "깃발";          // 연습 판에서 안 주는 것(내일 상대 기준)
  const goal = all ? `오늘 ${got}은 ${one ? "" : "모두 "}받았어요! 점수에 도전해요` : (left.length < ids.length ? `${left.map(id => names[id]).join("·")}만 남았어요! ` : "")
    + (plans.every(q => q.done || q.gold) ? "황금 박을 터뜨리면 황금 별 1개" : golds ? "박을 터뜨리면 깃발 1장이나 황금 별 1개" : "박을 터뜨리면 응원 깃발 1장 (하루 1장)");
  box.innerHTML = head + ids.map(id => `<div class="bak-row">${one ? "" : `<b>${names[id]} · ${DOGS[planFor(kidBak(id)).dog].name}</b>`}${flagRow(kidBak(id))}</div>`).join("") + `<p class="bak-goal">${goal}</p>` + how
    + (all ? `<button class="small-btn bak-prac" type="button" aria-pressed="false">내일의 수비수${one ? ` ${DOGS[p.next.dog].name}${josa(DOGS[p.next.dog].name, "과", "와")}` : "와"} 연습하기 (${none} 없음)</button>` : "");
  const b = box.querySelector(".bak-prac");
  if (b) b.addEventListener("click", () => { practice = !practice; b.setAttribute("aria-pressed", String(practice)); play("tap", 0.35); });
}

// 오늘의 수비수(검증 주소 ?qa=1&bakdog=dough&baklap=2 로 고정: 그때는 깃발을 주지 않는다)
function planNow(kidId) {
  try { const q = new URLSearchParams(location.search), d = q.get("bakdog"); if (q.get("qa") === "1" && DOGS[d]) return { dog: d, lap: q.get("baklap") === "2" ? 2 : 1, gold: q.get("bakgold") === "1", practice: true, qa: true }; } catch (_) {}
  const p = planFor(kidBak(kidId));
  return practice && p.done ? { ...p.next, day: p.day, practice: true } : p;
}
// 운동회 행진곡(이 종목 안에서만). 소리 끔이면 아예 안 받고, 못 받아도 놀이는 그대로.
const MARCH = new URL("../../audio/bak-march.mp3?v=1", import.meta.url).href, MARCH_LEN = 29.1038, MARCH_VOL = 0.3;
function startMarch() {
  const ac = context(); if (!ac || !isOn() || !window.GameSfx || !window.GameSfx.loop) return null;
  try { return window.GameSfx.loop(ac, output(), MARCH, MARCH_LEN, MARCH_VOL, 0.6); } catch (_) { return null; }
}

async function start(ctx) {
  const { kid, sfx, juice, hud } = ctx;
  const quizOn = ctx.quiz.enabled, plan = planNow(kid.id), dogId = plan.dog, D = DOGS[dogId];
  const s = R.createRun({ level: kid.level, dog: dogId, lap: plan.lap, quizOn });
  let stopped = false, busy = false, ended = false, view = null, charge = null, tipped = 0, bigTip = false, cheerT = 0, throwT = 9, sadT = 0, slow = 1, march = null, rush = false, emptyAt = -9, nudged = false;
  loadSounds(["throwit", "thud", "pop2", "gulp", "charge", "golden", "boombig", "firework", "unlock", "m_paper", "hitbig", "whiff", "drumroll", "magnet", "bossin", "medal", D.bark]);
  const mod = await (VIEWS[ctx.viewKind] || VIEWS.stage)();
  view = mod.createView({ root: ctx.root, kid, dog: dogId, juice, safe: ctx.safe, gold: plan.gold });
  hud.show({ kid, score: 0, round: plan.practice && !plan.qa ? `연습 · ${D.name}` : plan.gold ? `황금 박 · ${D.name}` : `수비수 ${D.name}`, line: "톡!" });
  march = startMarch();
  const play1 = () => (rush ? MARCH_VOL * 1.5 : MARCH_VOL);          // 마지막 10초는 조금 크게
  const music = (v, sec = 0.4) => { if (march) march.volume(v, sec); };

  /* ---------- 입력: 누르면 콩주머니를 들고(바로 반응), 떼면 던진다 ---------- */
  const root = ctx.root, tapBtn = document.getElementById("tapBtn");
  let ptr = null;
  const down = id => {
    if (stopped || busy || ptr != null || ctx.paused()) return;
    if (!R.press(s)) { if (s.phase === "play" && s.hand <= 0) { view.cue({ type: "empty" }); if (s.t - emptyAt > 0.8) { emptyAt = s.t; play("whiff", 0.22); } } return; }          // 빈손 소리는 0.8초에 한 번만
    ptr = id; play("m_paper", 0.25);
  };
  const up = id => { if (ptr == null || id !== ptr) return; ptr = null; stopCharge(); if (!stopped && !busy) { R.release(s); drain(); } };
  const cancel = id => { if (ptr == null || (id != null && id !== ptr)) return; ptr = null; stopCharge(); R.cancelHold(s); };
  const stopCharge = () => { if (charge) { charge.stop(0.08); charge = null; } };
  const onDown = e => { if (e.button > 0) return; down(e.pointerId); };
  const onUp = e => up(e.pointerId), onCancel = e => cancel(e.pointerId);
  const isKey = e => e.code === "Space" || e.code === "Enter";
  const onKeyDown = e => { if (isKey(e) && !e.repeat) down("key"); }, onKeyUp = e => { if (isKey(e)) up("key"); };
  root.addEventListener("pointerdown", onDown); if (tapBtn) tapBtn.addEventListener("pointerdown", onDown);
  addEventListener("pointerup", onUp); addEventListener("pointercancel", onCancel);
  addEventListener("keydown", onKeyDown); addEventListener("keyup", onKeyUp);
  ctx.onPause(() => { cancel(); music(0.0001, 0.1); });
  ctx.onResume(() => music(busy ? 0.1 : ended ? 0.12 : play1()));

  const at = (x, y) => { const p = view.toScreen(x, y); return { x: Math.max(0.12, Math.min(0.88, p.x)), y: Math.max(0.16, Math.min(0.8, p.y)) }; };

  /* ---------- 규칙 이벤트 → 소리·효과 ---------- */
  function drain() {
    for (const ev of s.events.splice(0)) {
      view.cue(ev);
      switch (ev.type) {
        case "go": sfx.whistle(); juice.go(`${D.name}를 피해서!`); break;
        case "mode": { const d = view.dogAt(), n = DOGS[ev.mode].name; play(D.bark, 0.4); juice.pop(`${n} 흉내!`, { x: d.x, y: d.y, cls: "small gold", ms: 1100 }); break; }
        case "charged": play("golden", 0.35); break;
        case "throw":
          throwT = 0; play("throwit", ev.kind === "tap" ? 0.5 : 0.7, { rate: ev.kind === "big" ? 0.8 : 1 });
          if (ev.kind === "rainbow") { slow = 0.55; stopCharge(); sfx.drumroll(1.4); }
          break;
        case "close": { const p = at(R.GX, -520); juice.pop("아슬!", { x: p.x, y: p.y, cls: "small gold", ms: 600 }); play("ooh", 0.35); break; }
        case "hit": {
          const p = at(R.AIM.x + 40, R.AIM.y - 90), big = ev.cells > 1;
          cheerT = 0.6; play(big ? "hitbig" : "thud", big ? 0.75 : 0.6); play("pop2", 0.4, { at: 0.03 }); sfx.ok(ev.combo);
          juice.pop(`+${ev.pts}`, { x: p.x, y: p.y, cls: big ? "gold big" : ev.center ? "perfect" : "" });
          if (ev.center) sfx.perfect();
          if (ev.feint) { const d = view.dogAt(); juice.pop("따돌리기!", { x: d.x, y: d.y, cls: "small gold", ms: 800 }); play("star", 0.4, { at: 0.06 }); }
          else if (ev.dodge >= 3) { const d = view.dogAt(); juice.pop(`연속 뚫기 ${ev.dodge}!`, { x: d.x, y: d.y, cls: "small gold", ms: 800 }); }
          if (ev.combo >= 5 && ev.combo % 5 === 0) { sfx.combo(ev.combo); sfx.crowd(1); }
          if (ev.left === 1) { juice.announce("한 방만 더!", { cls: "gold", ms: 900 }); sfx.crowd(0.7); }
          hud.pulse("score");
          if (!bigTip && kid.level >= 2 && s.stats.hits === 4 && !s.stats.big) { bigTip = true; juice.pop("꾹 누르면 큰 콩주머니!", { y: 0.3, cls: "small", hint: true, ms: 2000 }); }
          break;
        }
        case "eat": {
          const p = at(R.GX - 130, -440);          // 개 얼굴을 가리지 않게 왼쪽 아래
          play("gulp", 0.6); play(D.bark, 0.55, { at: 0.12 });
          juice.pop("냠!", { x: p.x, y: p.y, cls: "oops" });
          if (tipped < 2) {          // 가로 화면은 왼쪽 하늘에(뛰어오른 도우 얼굴을 가리지 않게)
            tipped++; juice.pop(D.tip, { ...(innerWidth > innerHeight ? { x: 0.22 } : {}), y: 0.3, cls: "small", hint: true, ms: 1900 }); }
          break;
        }
        case "miss": sadT = 0.5; play("whiff", 0.45); { const p = at(R.AIM.x + 60, R.AIM.y - 60); juice.pop(ev.near ? "아깝다!" : "휙~", { x: p.x, y: p.y, cls: "small oops", ms: 650 }); } break;
        case "crack": breakTime(1); break;
        case "open": breakTime(2); break;
        case "burst": finale(ev); break;
        case "timeup": timeUp(!!ev.open); break;
      }
    }
    hud.set({ score: s.score, combo: s.combo });
  }

  /* ---------- 문제 2개: 박이 갈라진 순간(시간 멈춤) ---------- */
  async function breakTime(n) {
    busy = true; cancel();
    music(0.1); play("hitbig", 0.8); play("m_paper", 0.7, { at: 0.05 }); sfx.crowd(1.1); juice.shake(root, 0.8);
    juice.announce(n === 1 ? "금이 갔다!" : "쩍! 벌어졌다!", { sub: !quizOn ? "" : n === 1 ? "맞히면 황금 콩주머니" : "열쇠 문제를 맞히면 터뜨릴 수 있어요", cls: "gold", pri: 2, ms: 1300 });
    await ctx.wait(1300);
    if (stopped) return;
    let r = null;
    if (quizOn) {
      r = await ctx.quiz.askReward(n === 1 ? "맞히면 황금 콩주머니! 개도 못 막아요" : "열쇠 문제! 맞히면 무지개 콩주머니로 박이 터져요", {
        onCorrect: ({ firstTry }) => {
          const q = R.quizReward(n, firstTry);
          play(n === 1 ? "golden" : "unlock", 0.7); sfx.rainbow(); juice.flash("#fff", 240); juice.confetti(firstTry ? 90 : 50, { y: 0.45 });
          return n === 1 ? `🌟 황금 콩주머니! 한 번에 ${q.cells}칸 · +${q.bonus}점` : `🌈 무지개 콩주머니! 이제 터뜨려요 · +${q.bonus}점`;
        },
      });
      if (stopped) return;
    }
    R.resume(s, r); drain(); music(play1());
    if (r) juice.announce(n === 1 ? "황금 콩주머니!" : "무지개 콩주머니!", { sub: n === 1 ? `톡! 한 번에 ${s.goldCells}칸` : "톡! 박을 터뜨려요", cls: n === 1 ? "gold" : "rainbow", pri: 2, ms: 1500 });
    await ctx.wait(250);          // 답을 누른 손가락이 바로 던지지 않게
    busy = false;
  }
  let prize = "";
  async function finale(ev) {
    ended = true; cancel(); slow = 0.45; music(0.12);
    const got = award(kid.id, plan);          // 연출보다 먼저 저장
    play("boombig", 0.8); play("firework", 0.7, { at: 0.12 }); play("cheer", 0.7, { at: 0.2 }); sfx.fanfare(); play(D.bark, 0.6, { at: 0.7 });
    if (!juice.calm()) { juice.flash("#fff", 300); juice.shake(root, 1.6); }
    juice.clearText(); juice.announce("박 터졌다!", { sub: ev.time ? `남은 시간 +${ev.time}점` : "", cls: "rainbow", pri: 2, ms: 2600 });
    const p = at(R.AIM.x, R.AIM.y); juice.confetti(160, { x: p.x, y: p.y, spread: 3 });
    hud.pulse("score");
    await ctx.wait(450); slow = 1; if (stopped) return;
    juice.confetti(70, { x: 0.15, y: 0.5 }); juice.confetti(70, { x: 0.85, y: 0.5 }); play("firework", 0.5); play("applause", 0.5, { at: 0.3 });
    if (got) {          // 박 속에서 나온 깃발(황금 별)을 크게 보여 준다
      await ctx.wait(900); if (stopped) return;
      view.cue({ type: "prize", art: got.flag ? "flag-" + got.flag : "star" });
      play("medal", 0.7); play("sparkle", 0.6, { at: 0.15 }); play(D.bark, 0.6, { at: 0.35 }); juice.clearText();
      const n = planFor(kidBak(kid.id)).next, nd = DOGS[n.dog].name;
      prize = got.flag ? `${DOGS[dogOf(got.flag)].name} 깃발 ${got.count}/8` : `황금 별 ${got.star}개`;
      juice.announce(got.flag ? `${DOGS[dogOf(got.flag)].name} 깃발!` : "황금 별!", { sub: got.flag ? `${got.count}장째 · ${n.gold ? "내일부터 황금 박!" : `내일은 ${nd}!`}` : `모두 ${got.star}개 · 내일은 ${nd}!`, cls: "gold", pri: 2, ms: 2600 });
      juice.confetti(90, { y: 0.4 });
      await ctx.wait(2700); if (stopped) return;
    } else await ctx.wait(2400);
    if (stopped) return;
    done();
  }
  async function timeUp(open) {
    ended = true; cancel(); juice.clearText(); music(0.12);
    if (!open) sfx.whistle();
    juice.announce(open ? "여기까지!" : "시간 끝!", { sub: open ? "문제를 풀어야 박이 터져요" : s.stage ? "거의 터질 뻔했어요! 다시 해 보자" : s.stats.hits ? D.tip : "다음엔 고리에 딱 맞춰 보자", pri: 2, ms: 1500 });
    await ctx.wait(1600); if (stopped) return;
    done();
  }
  function done() { ctx.finish({ score: s.score, stats: { ...s.stats, dog: dogId, prize } }); }

  const bot = ctx.auto ? R.createPlayer({ mode: "smart", err: 0.08, delay: 0.05 }) : null;
  const stopLoop = ctx.loop(dt => {
    if (stopped) return;
    const d = dt * slow;
    if (bot && !busy) { const w = bot.think(s, d); if (w === "tap") R.throwBag(s); }
    if (s.phase === "ready") juice.ready(s.phaseT, [0, 0.7], `${D.name}: ${D.intro}`, R.READY_LEN);
    const h0 = s.hold;
    if (tapBtn && !busy && s.phase === "play" && s.idle > 5) { if (!nudged) { nudged = true; tapBtn.classList.add("nudge"); } } else if (nudged) { nudged = false; tapBtn.classList.remove("nudge"); }          // 5초 넘게 가만히 있으면 단추가 통통
    if (!busy || s.phase === "crack" || s.phase === "open") R.step(s, d);
    if (h0 < 0.12 && s.hold >= 0.12 && !s.power && s.phase === "play" && !charge) charge = play("charge", 0.3, { dur: 0.6 });
    if (s.hold < 0) { stopCharge(); ptr = null; }
    drain();
    cheerT = Math.max(0, cheerT - d); sadT = Math.max(0, sadT - d); throwT += d;
    hud.set({ time: s.clock / R.TIME, left: s.phase === "play" ? s.clock : 0, last: true, tick: true });
    const last = s.clock <= 10; if (!busy && s.phase === "play" && last !== rush) { rush = last; music(play1(), 1); }          // 마지막 10초: 음악이 커진다
    hud.buff("power", s.phase === "rainbow" ? "🌈 무지개 콩주머니" : s.power ? "🌟 황금 콩주머니" : null);
    view.render(s, d, { cheer: ended && s.stats.burst ? 1 : cheerT, sad: sadT, throwT, hint: s.P.hint || s.stats.hits < 2 });
  });

  return {
    stop() {
      stopped = true; stopLoop(); stopCharge(); if (march) { march.stop(); march = null; } if (tapBtn) tapBtn.classList.remove("nudge");
      root.removeEventListener("pointerdown", onDown); if (tapBtn) tapBtn.removeEventListener("pointerdown", onDown);
      removeEventListener("pointerup", onUp); removeEventListener("pointercancel", onCancel);
      removeEventListener("keydown", onKeyDown); removeEventListener("keyup", onKeyUp);
      if (view) { view.destroy(); view = null; }
    },
    state: () => s,
    actorRect: () => (view ? view.actorRect() : null),
  };
}
