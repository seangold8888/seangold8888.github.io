/* 1년 지도: 계절마다 주차 징검돌. 열린 주만 누를 수 있다. */
(function () {
  "use strict";
  const WW = window.WhyWeeks, done = WW.done(), list = document.getElementById("mapList");
  function el(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  let finished = 0, open = 0;
  WW.terms.forEach(function (t) {
    const sec = el("section", "map-term"), head = el("h2", "", t.name); head.appendChild(el("small", "", t.when)); sec.appendChild(head);
    const grid = el("div", "map-grid");
    WW.weeks.filter(function (w) { return w.term === t.id; }).forEach(function (w) {
      const ready = !!w.file, isDone = !!done[w.n];
      const tile = el(ready ? "a" : "div", "map-week" + (ready ? " ready" : "") + (isDone ? " done" : ""));
      if (ready) { tile.href = w.file; open++; } else tile.setAttribute("aria-disabled", "true");
      if (isDone) finished++;
      const stone = el("span", "map-stone"); const c = el("img"); c.src = isDone ? "art/cookie-heart.webp" : "art/cookie-bone.webp"; c.alt = ""; stone.appendChild(c); stone.appendChild(el("b", "", String(w.n)));
      tile.appendChild(stone);
      const txt = el("span", "map-text"); txt.appendChild(el("strong", "", w.title)); txt.appendChild(el("small", "", ready ? (isDone ? "다 했어요 · 또 하기" : w.hint) : "준비 중"));
      tile.appendChild(txt); grid.appendChild(tile);
    });
    sec.appendChild(grid); list.appendChild(sec);
  });
  document.getElementById("mapCount").textContent = "끝낸 주 " + finished + " / " + WW.weeks.length + " · 열린 주 " + open;
})();
