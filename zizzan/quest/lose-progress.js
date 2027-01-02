// A loss records only the distance travelled or the waves already finished.
(() => {
  "use strict";

  function previousBest(key, stage, value, total) {
    let raw;
    try { raw = localStorage.getItem(key); } catch (_) { return null; }
    let saved = {};
    try {
      const data = JSON.parse(raw);
      if (data && typeof data === "object" && !Array.isArray(data)) saved = data;
    } catch (_) {}
    const old = saved[stage];
    const previous = Number.isInteger(old) && old >= 0 && old < total ? old : null;
    if (previous === null || value > previous) {
      saved[stage] = value;
      try { localStorage.setItem(key, JSON.stringify(saved)); } catch (_) {}
    }
    return previous;
  }

  window.ZLoseProgress = function ({ key, stage, distance, end, held, waves, young, ko }) {
    const total = waves ?? 100;
    const raw = waves ? held : distance * 100 / end;
    const value = Number.isFinite(raw) ? Math.max(0, Math.min(total - 1, Math.floor(raw))) : 0;
    const previous = previousBest(key, stage, value, total);
    const improved = previous !== null && value > previous;
    const best = improved ? value : previous;
    const count = n => waves ? n + " / " + total : n + "%";
    const happy = improved ? (ko ? " · 최고 기록!" : " · New best!") : "";
    const label = waves ? (ko ? "막아 낸 공격" : "Waves held") : (ko ? "달린 거리" : "Distance run");
    const bar = document.createElement("div");
    bar.id = "loseProgress";
    bar.setAttribute("role", "progressbar");
    bar.setAttribute("aria-label", label);
    bar.setAttribute("aria-valuemin", 0);
    bar.setAttribute("aria-valuemax", total);
    bar.setAttribute("aria-valuenow", value);
    const line = count(value) + happy;
    bar.setAttribute("aria-valuetext", best === null || improved ? line : line + (ko ? " · 최고 기록 " : " · Best ") + count(best));
    bar.innerHTML = (young ? "" : line) +
      `<div class="loss-track" aria-hidden="true">
        <div class="loss-fill" style="width:${value * 100 / total}%"></div>
        ${best === null ? "" : `<i class="loss-best" style="left:${best * 100 / total}%"></i>`}
        ${waves ? '<img class="loss-goal" src="art/cake.webp" alt="">' : '<i class="loss-goal flag"></i>'}
      </div>`;
    return bar;
  };
})();
