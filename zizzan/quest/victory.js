/* 12-23 Pizza Defenders result card: the pup who guarded the pizza cheers on top, then the stars, what the answers
   won and the next goal. The game still decides everything; this only arranges what it wrote. */
(() => {
  "use strict";
  const ko = document.documentElement.lang === "ko", $ = id => document.getElementById(id);
  window.ZVictory = function (o) {
    const over = $("over"), text = $("overText");
    over.querySelector(".wonHero")?.remove();
    over.classList.toggle("won", o.win);
    if (!o.win) return;
    const hero = document.createElement("div");
    hero.className = "wonHero"; hero.setAttribute("aria-hidden", "true");
    for (const n of [o.hero, "cake"]) { const i = new Image(); i.src = "art/" + n + ".webp"; i.alt = ""; i.draggable = false; hero.append(i); }
    over.prepend(hero);
    if (!o.finale) $("overTitle").textContent = ko ? "피자를 지켰어요!" : "You saved the pizza!";
    if (!o.solved) text.querySelector(".quizwin")?.remove();
    // Only what was really won: "0 towers" is not a prize.
    for (const cell of text.querySelectorAll(".qw-row span")) if (cell.querySelector("b")?.textContent.trim() === "0") cell.remove();
    const news = text.querySelector(".news"), found = ko ? "새로 찾았어요! " : "New find! ";
    if (news) {
      const lines = [...news.childNodes].filter(n => n.nodeType === 3).map(n => n.data), finds = lines.filter(l => l.startsWith(found));
      if (finds.length > 1) {   // several finds share one line
        for (const n of [...news.childNodes]) if (n.nodeType === 3 && n.data.startsWith(found)) { n.nextSibling?.nodeName === "BR" && n.nextSibling.remove(); n.remove(); }
        while (news.lastChild?.nodeName === "BR") news.lastChild.remove();
        if (news.childNodes.length) news.append(document.createElement("br"));
        news.append(found + finds.map(l => l.slice(found.length)).join(" · "));
      }
    }
    const stars = text.querySelector(".stars");
    if (stars) {
      const n = (stars.textContent.match(/★/g) || []).length;
      stars.setAttribute("role", "img"); stars.setAttribute("aria-label", ko ? "별 3개 중 " + n + "개" : n + " of 3 stars");
      stars.replaceChildren(...[0, 1, 2].map(i => { const s = document.createElement("span"); s.textContent = "★"; if (i >= n) s.className = "off"; s.style.setProperty("--i", i); return s; }));
    }
    if (ko) {
      const goal = text.querySelector(".nextgoal .ng-en"), m = /^(\d+) ?번 더 이기기 → (.+)$/.exec(goal?.textContent || "");
      if (m) goal.textContent = m[1] + "번 더 이기면 " + m[2] + "!";
      if (o.next) $("againBtn").textContent = o.next + "로 가기 ▶";
    }
  };
})();
