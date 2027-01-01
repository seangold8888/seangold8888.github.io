/* 1년 지도: 계절마다 주차 징검돌. 열린 주만 누를 수 있다. 맨 위에는 오늘 다시 만날 주(하루에 둘까지) */
(function () {
  "use strict";
  const WW = window.WhyWeeks, MEM = window.WhyMemory, list = document.getElementById("mapList"), again = document.getElementById("mapAgain"), kidsBar = document.getElementById("mapKids");
  function el(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function tileOf(w, isDone, note) {
    const ready = !!w.file, tile = el(ready ? "a" : "div", "map-week" + (ready ? " ready" : "") + (isDone ? " done" : ""));
    if (ready) tile.href = w.file; else tile.setAttribute("aria-disabled", "true");
    const stone = el("span", "map-stone"), c = el("img"); c.src = isDone ? "art/cookie-heart.webp" : "art/cookie-bone.webp"; c.alt = ""; stone.appendChild(c); stone.appendChild(el("b", "", String(w.n))); tile.appendChild(stone);
    const txt = el("span", "map-text"); txt.appendChild(el("strong", "", w.title)); txt.appendChild(el("small", "", note)); tile.appendChild(txt); return tile;
  }
  function render() {
    const done = WW.done(); let finished = 0, open = 0; list.textContent = "";
    WW.terms.forEach(function (t) {
      const sec = el("section", "map-term"), head = el("h2", "", t.name); head.appendChild(el("small", "", t.when)); sec.appendChild(head);
      const grid = el("div", "map-grid");
      WW.weeks.filter(function (w) { return w.term === t.id; }).forEach(function (w) {
        const isDone = !!done[w.n]; if (w.file) open++; if (isDone) finished++;
        grid.appendChild(tileOf(w, isDone, w.file ? (isDone ? "다 했어요 · 또 하기" : w.hint) : "준비 중"));
      });
      sec.appendChild(grid); list.appendChild(sec);
    });
    document.getElementById("mapCount").textContent = "끝낸 주 " + finished + " / " + WW.weeks.length + " · 열린 주 " + open;
    // 다시 만나기: 배운 지 1일, 3일, 7일이 된 주
    const due = MEM.today().map(function (n) { return WW.weeks[n - 1]; }).filter(function (w) { return w && w.file; }); again.textContent = ""; again.hidden = !due.length;
    if (due.length) { const h = el("h2", "", "다시 만나자!"); h.appendChild(el("small", "", "왜 그런지 기억나?")); again.appendChild(h); const g = el("div", "map-grid"); due.forEach(function (w) { g.appendChild(tileOf(w, true, "한 번 더 만나기")); }); again.appendChild(g); }
    // 아이가 둘 이상일 때만 이름을 골라 바꾼다
    const s = MEM.snapshot(), alive = MEM.live(s); kidsBar.textContent = ""; kidsBar.hidden = alive.length < 2;
    if (alive.length > 1) alive.forEach(function (k) { const b = el("button", "map-kid" + (k.id === s.cur ? " on" : ""), k.name || "이름 없음"); b.type = "button"; b.setAttribute("aria-pressed", k.id === s.cur); b.addEventListener("click", function () { MEM.pick(k.id); render(); }); kidsBar.appendChild(b); });
  }
  render();
  window.addEventListener("pageshow", function (e) { if (e.persisted) render(); });
  // 로그인해 둔 기기에서만 구글과 기록을 맞춘다. 인터넷이 없으면 조용히 넘어간다
  import("./sync.js?v=1").then(function (S) { if (S.ready && S.wasOn()) return S.sync().then(function (changed) { if (changed) render(); }); }).catch(function () {});
})();
