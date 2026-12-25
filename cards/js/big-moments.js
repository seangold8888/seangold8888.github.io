// 큰 순간 연출: 필살기 기 모으기와 명중, 이긴 순간, 승리 결과 창.
// 그림(빛·색종이·글자)만 얹는다. 카드 수치·엔진·저장은 건드리지 않고, 소리는 CardAudio 로만 낸다.
(function (root, factory) {
  "use strict";
  const api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.CardBigMoments = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function (root) {
  "use strict";

  const CHARGE_MS = 450;        // 필살기를 누른 뒤 기술이 날아가기까지
  const VICTORY_MS = 1400;      // 이긴 순간부터 결과 창까지
  const CONFETTI = 40;          // 무대 색종이 수(저사양 아이패드 기준 상한)
  const RESULT_CONFETTI = 16;   // 결과 창 색종이 수
  const SHARDS = 12;            // 필살기 명중 별 조각 수
  const COLORS = ["#ffd84a", "#ff6b8b", "#6fd3ff", "#8ef0b2", "#c79bff", "#fff3bd"];

  function el(tag, className, text) {
    const node = root.document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    if (text !== undefined && root.CardIcons) root.CardIcons.scan(node);
    return node;
  }
  function reducedMotion() {
    return Boolean(root.matchMedia && root.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }
  function sound(name) {
    try {
      if (root.CardAudio && typeof root.CardAudio[name] === "function") root.CardAudio[name]();
    } catch (error) { /* 소리가 없어도 연출은 계속된다. */ }
  }
  // 색종이 한 묶음. 자리는 순서로 정해 두어 매번 고르게 퍼진다(난수 없음).
  function confetti(className, count) {
    const box = el("div", className);
    box.setAttribute("aria-hidden", "true");
    for (let i = 0; i < count; i++) {
      const piece = el("i");
      piece.style.left = ((i * 37 + 11) % 100) + "%";
      piece.style.background = COLORS[i % COLORS.length];
      piece.style.setProperty("--fall-delay", ((i * 7) % 12) * 50 + "ms");
      piece.style.setProperty("--fall-time", 1500 + ((i * 5) % 8) * 100 + "ms");
      piece.style.setProperty("--fall-sway", ((i % 5) - 2) * 18 + "px");
      piece.style.setProperty("--fall-turn", (i % 2 ? 1 : -1) * (300 + (i % 4) * 120) + "deg");
      if (i % 3 === 0) piece.className = "is-round";
      box.append(piece);
    }
    return box;
  }

  function createStage(arena) {
    let timers = [];
    function later(fn, ms) {
      const id = root.setTimeout(fn, ms);
      timers.push(id);
      return id;
    }
    function clearCharge() {
      arena.classList.remove("is-ultimate-charge");
      arena.querySelectorAll(".is-ultimate-side").forEach(node => node.classList.remove("is-ultimate-side"));
      arena.querySelectorAll(".ultimate-dim, .ultimate-banner").forEach(node => node.remove());
    }
    function reset() {
      timers.forEach(id => root.clearTimeout(id));
      timers = [];
      clearCharge();
      arena.classList.remove("is-ultimate-hit", "is-victory");
      arena.querySelectorAll(".is-victory-hero").forEach(node => {
        node.classList.remove("is-victory-hero");
        node.style.removeProperty("--win-x");
      });
      arena.querySelectorAll(".ultimate-flash, .ultimate-shards, .victory-banner, .victory-confetti").forEach(node => node.remove());
    }
    // 필살기를 누른 순간: 무대가 어두워지고 내 카드가 금빛으로 커지며 큰 글자가 들어온다. 기다릴 시간을 돌려준다.
    function charge(casterSlot) {
      clearCharge();
      arena.classList.add("is-ultimate-charge");
      if (casterSlot && casterSlot.parentElement) casterSlot.parentElement.classList.add("is-ultimate-side");
      arena.append(el("div", "ultimate-dim"), el("div", "ultimate-banner", "슈퍼 스토리!"));
      sound("ultimateCharge");
      later(clearCharge, CHARGE_MS + 1600);   // 명중 신호가 오지 않아도 어두운 채로 남지 않게
      return CHARGE_MS;
    }
    // 필살기가 닿은 순간. 피해를 준 카드 칸을 넘기면 번쩍·흔들림·별 조각을 터뜨린다. 막혔으면 어둠만 걷는다.
    function impact(targetSlot) {
      clearCharge();
      if (!targetSlot) return;
      sound("ultimateImpact");
      arena.classList.remove("is-ultimate-hit");
      void arena.offsetWidth;
      arena.classList.add("is-ultimate-hit");   // 금색 큰 피해 숫자도 이 표시를 보고 커진다
      later(() => arena.classList.remove("is-ultimate-hit"), 900);
      if (reducedMotion()) return;
      const flash = el("div", "ultimate-flash");
      const shards = el("div", "ultimate-shards");
      const box = arena.getBoundingClientRect();
      const hit = targetSlot.getBoundingClientRect();
      shards.style.left = (hit.left + hit.width / 2 - box.left) + "px";
      shards.style.top = (hit.top + hit.height * 0.46 - box.top) + "px";
      for (let i = 0; i < SHARDS; i++) {
        const shard = el("i", "", i % 2 ? "✦" : "⭐");
        shard.style.setProperty("--shard-angle", (i * 360 / SHARDS) + "deg");
        shard.style.setProperty("--shard-far", (110 + (i % 3) * 34) + "px");
        shards.append(shard);
      }
      arena.append(flash, shards);
      later(() => { flash.remove(); shards.remove(); }, 900);
    }
    // 이긴 순간: 내 카드가 가운데로 튀고 색종이가 떨어진다. 결과 창까지 기다릴 시간을 돌려준다.
    // 보스전은 "보스 격파!" 도장이 가운데를 쓰므로 색종이만 얹는다.
    function victory(heroSlot, options) {
      const boss = Boolean(options && options.boss);
      const calm = reducedMotion();
      arena.classList.add("is-victory");
      if (!boss) arena.append(el("div", "victory-banner", "승리!"));
      if (calm) return boss ? 0 : 900;
      if (!boss && heroSlot) {
        const box = arena.getBoundingClientRect();
        const hero = heroSlot.getBoundingClientRect();
        heroSlot.style.setProperty("--win-x", (box.left + box.width / 2 - (hero.left + hero.width / 2)) + "px");
        heroSlot.classList.add("is-victory-hero");
      }
      arena.append(confetti("victory-confetti", CONFETTI));
      return VICTORY_MS;
    }
    return {charge, impact, victory, reset};
  }

  // 통계 숫자가 0에서 0.45초 동안 올라간다.
  function countUp(dialog) {
    dialog.querySelectorAll("[data-count]").forEach(node => {
      const goal = Number(node.dataset.count) || 0;
      if (!goal) return;
      const started = root.performance.now() + 650;
      node.textContent = "0";
      root.requestAnimationFrame(function step(now) {
        const part = Math.max(0, Math.min(1, (now - started) / 450));
        node.textContent = String(Math.round(goal * part));
        if (part < 1) root.requestAnimationFrame(step);
      });
    });
  }

  // 결과 창 꾸미기. win = {art} 이면 이긴 카드 얼굴 + 별 셋 + 색종이, {art, lost: true} 면 쉬는 카드 얼굴 + 별 하나,
  // 없으면 원래 차분한 모양으로 되돌린다.
  function dressResult(dialog, win) {
    const stars = dialog.querySelector(".result-stars");
    dialog.querySelectorAll(".result-confetti").forEach(node => node.remove());
    dialog.classList.toggle("is-victory", Boolean(win && !win.lost));
    dialog.classList.toggle("is-lost", Boolean(win && win.lost));
    if (!stars) return;
    if (!win) { stars.textContent = "✦ ⭐ ✦"; return; }
    const face = el("span", "result-hero");
    face.style.backgroundImage = 'url("' + win.art + '")';
    const row = el("span", "result-star-row");
    for (let i = 0; i < 3; i++) row.append(el("b", "", win.lost && i !== 1 ? "✦" : "⭐"));
    stars.replaceChildren(face, row);
    if (!reducedMotion()) countUp(dialog);
    if (win.lost) return;
    sound("victoryStars");
    if (!reducedMotion()) dialog.prepend(confetti("result-confetti", RESULT_CONFETTI));
  }

  return Object.freeze({CHARGE_MS, VICTORY_MS, CONFETTI, RESULT_CONFETTI, createStage, dressResult});
});
