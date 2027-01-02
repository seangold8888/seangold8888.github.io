/* 01-02 대표님 "기존 디펜더스도 전략을 쓸 수 있게 바꿔야 돼": the signs on the roads of Pizza Defenders.
   Before a wave, each road has a sign with the goblins that will walk it. Tapping a sign puts the fence there: on
   either road, or on the shortcut. The rules are in tools/td-roads.mjs; the built game calls show() on every frame it draws. */
(() => {
  "use strict";
  const ko = document.documentElement.lang === "ko", t = (en, kr) => (ko ? kr : en);
  const box = document.createElement("div");
  box.id = "zRoads"; box.hidden = true;
  let key = "", where = "", spots = null, map = null, signs = [], game = null;

  const words = {
    look: t("Read the signs! Who comes on which road?", "표지판을 봐요! 어느 길로 누가 올까요?"),
    move: t("Tap a tower to move it. It is free!", "탑을 누르면 자리를 옮겨요. 공짜예요!"),
    fence: t("You have one fence. Tap a sign to put it there!", "울타리는 하나! 표지판을 누르면 그 길을 막아요!"),
    broken: t("The thieves broke the fence here! Close another road.", "여긴 도둑이 울타리를 부쉈어요! 다른 길을 막아요."),
    small: t("The shortcut is narrow. Only small thieves fit!", "지름길은 좁아요. 작은 도둑만 지나가요!"),
    pick: t("Tap a stone to move there", "옮길 돌을 눌러요"),
    moved: t("Moved!", "옮겼어요!"),
    tower: t("Build a tower first!", "먼저 탑을 세워요!"),
    go: t("Go!", "출발!"),
    moveBtn: t("Move", "자리 옮기기"),
  };

  const small = () => innerWidth < 700 || innerHeight < 600;   // the road signs already count the thieves
  function label(s, L, closed, free, broken, cut) {
    const who = (cut ? "<i>" + t("Shortcut", "지름길") + "</i> " : "") + (cut && small() ? "" : Object.keys(s.els).map(id => "<i>" + L.ELEM_ICON[id] + "×" + s.els[id] + "</i>").join(" ") + (s.boss ? " <i>👑</i>" : ""));
    return '<span class="who">' + (closed ? "🚧" : who || t("Nobody", "안 와요")) + '</span><span class="act">' +
      (broken ? t("Broken fence", "부서진 울타리") : closed ? t("Open it", "다시 열기") : free ? "🚧 " + t("Close", "길 막기") : "") + "</span>";
  }

  // The freest place for each sign: on its own road, off the stones, the buttons and the other sign.
  const over = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  function place(w, toScreen) {
    const stones = w.pads.map(p => { const q = toScreen(p.x, p.y); return [q.x - 24, q.y - 32, q.x + 24, q.y + 14]; });
    const bars = ["hud", "ctrl", "cake"].map(id => { const r = document.getElementById(id).getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom + 4]; });
    const road = spots.map(s => s.at.map(p => toScreen(p[0], p[1]))), put = [];
    const away = (i, x, y) => Math.min(...road[i].map(q => Math.hypot(q.x - x, q.y - y)));
    for (const i of [...signs.keys(), ...signs.keys()]) {
      const W = signs[i].offsetWidth / 2 + 3, H = signs[i].offsetHeight / 2 + 3, mid = road[i][road[i].length >> 1];
      let best = null, low = Infinity;
      for (const q of road[i]) for (const a of [0, 1, -1, 1.5, -1.5, 2, -2]) for (const c of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) {
        const x = Math.max(W, Math.min(innerWidth - W, q.x + a * W)), y = Math.max(H, Math.min(innerHeight - H, q.y + c * H)), r = [x - W, y - H, x + W, y + H];
        let cost = Math.hypot(x - mid.x, y - mid.y) * 0.5;
        for (const s of stones) cost += over(r, s) * 2 + (over(r, [s[0], s[1] + 8, s[2], s[3]]) ? 3000 : 0);   // a finger on a stone must not find the sign
        for (const b of bars) cost += over(r, b) * 10;
        for (const j in put) if (+j !== i) cost += over(r, put[j].r) * 10;
        if (cost >= low) continue;
        cost += away(i, x, y) * 2;
        for (const j in road) if (+j !== i && away(j, x, y) < away(i, x, y)) cost += 400;
        if (cost < low) { low = cost; best = { x, y, r }; }
      }
      put[i] = best;
    }
    signs.forEach((b, i) => { b.style.left = put[i].x + "px"; b.style.top = put[i].y + "px"; });
  }

  window.ZTDRoads = {
    words,
    /* w: the world, on: is the plan being made now */
    show(w, E, L, on, toScreen, act) {
      if (!box.isConnected) document.body.appendChild(box);
      game = { act };
      if (!w || !w.hold || w.paths.length < 2 || !on) { if (!box.hidden) { box.hidden = true; key = ""; } return; }
      if (map !== w.map) {
        map = w.map; spots = E.roadSigns(w); key = where = ""; box.innerHTML = "";
        signs = spots.map(s => {
          const b = document.createElement("button");
          b.type = "button"; b.className = "zroad";
          b.addEventListener("click", () => game.act(s.road));
          box.appendChild(b); return b;
        });
      }
      const at = toScreen(0, 0), at2 = toScreen(900, 500), plan = E.roadPlan(w), free = w.wave > 1;
      const now = JSON.stringify([at, at2, plan, plan.cut, free, w.closed, w.broken, innerWidth, innerHeight]);
      if (now === key) return;
      key = now; box.hidden = false;
      signs.forEach((b, i) => {
        const shut = w.closed === i, broken = w.broken === i, cut = i === E.CUT, s = cut ? plan.cut : plan[i];
        b.innerHTML = label(s, L, shut, free, broken, cut);
        b.classList.toggle("shut", shut); b.classList.toggle("broken", broken);
        const who = (cut ? t("Shortcut: ", "지름길: ") : "") + Object.keys(s.els).map(id => s.els[id] + " " + L.ELEM_NAME[id]).join(", ") + (s.boss ? ", " + L.MONSTERS.boss.name : "");
        b.setAttribute("aria-label", shut ? t("This road is closed. Open it.", "막은 길이에요. 다시 열기") : who + (broken ? t(". The fence here is broken. Close another road.", ". 여기 울타리는 부서졌어요. 다른 길을 막아요.") : free ? t(". Close this road.", ". 이 길 막기") : ""));
      });
      // A sign stays where it is when the child closes a road; it finds a place once a wave.
      const here = JSON.stringify([at, at2, w.wave, innerWidth, innerHeight]);
      if (where !== here) { where = here; place(w, toScreen); }
    },
  };
})();
