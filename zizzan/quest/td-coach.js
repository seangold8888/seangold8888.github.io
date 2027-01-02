/* 12-23 대표님 "처음 시작할 때 게임 설명을 해줘야… (아이가) 타워 하나 만들고 가만히 있어":
   Pizza Defenders shows how to play once, before the first run: three pictures, one short line each, one button.
   The game calls ZTDCoach.intro(start) from its Go! button (tools/build-app.mjs). It returns false when the card was
   seen before, and then the game starts as it always did. Inside the run the game's own arrow goes on from the first
   tower to "one more here" and comes back when gems are waiting (patched in the same build step). */
(() => {
  "use strict";
  const ko = document.documentElement.lang === "ko", KEY = "zizzan:td:how";
  const t = (en, kr) => (ko ? kr : en);
  let shown = false;   // remembered for this page even when storage is blocked
  const seen = () => { if (shown) return true; try { return localStorage.getItem(KEY) === "1"; } catch (e) { return false; } };
  const pic = (...names) => names.map(n => '<img src="art/' + n + '.webp" alt="" draggable="false">').join("");

  window.ZTDCoach = {
    seen,
    /* Show the card, then call `start`. False = nothing shown, the caller starts by itself. */
    intro(start) {
      // Start may be reactivated while help is still on top. Keep the same guide.
      const open = document.getElementById("zHow");
      if (open) { open.querySelector(".zhow-go")?.focus({ preventScroll: true }); return true; }
      if (seen()) return false;
      // A touch on Start does not necessarily move keyboard focus there.
      const box = document.createElement("div"), back = document.getElementById("startBtn") || document.activeElement;
      box.id = "zHow"; box.className = "zhow"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-labelledby", "zHowT");
      box.innerHTML = '<div class="zhow-card"><h2 id="zHowT">' + pic("cake") + "<span>" + t("Guard the pizza!", "피자를 지켜요!") + "</span></h2><ol>" +
        '<li><span class="zhow-pic">' + pic("pad") + '<i aria-hidden="true">👆</i></span><b>' + t("Tap an empty stone", "빈 돌을 눌러요") + "</b></li>" +
        '<li><span class="zhow-pic"><em aria-hidden="true">3 + 4 = ?</em>' + pic("tower_light") + "</span><b>" + t("Answer right and a tower goes up", "문제를 맞히면 탑이 서요") + "</b></li>" +
        '<li><span class="zhow-pic">' + pic("imp", "crystal") + "</span><b>" + t("Goblins drop gems. Build more towers!", "도깨비를 잡으면 보석! 탑을 더 세워요") + "</b></li>" +
        '</ol><button type="button" class="zhow-go">' + t("Let’s go!", "시작!") + " ▶</button></div>";
      const go = box.querySelector(".zhow-go");
      const close = run => {
        document.removeEventListener("keydown", keys, true);
        box.remove();
        if (run) { shown = true; try { localStorage.setItem(KEY, "1"); } catch (e) {} start(); }
        else if (back && back.focus) try { back.focus({ preventScroll: true }); } catch (e) {}
      };
      // The card is the only thing to use while it is open: Tab stays on its button, Escape goes back to the start screen.
      const keys = e => {
        if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(false); }
        else if (e.key === "Tab") { e.preventDefault(); go.focus(); }
        else if (e.repeat && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); e.stopPropagation(); }
        else if (e.target !== go) e.stopPropagation();
      };
      document.addEventListener("keydown", keys, true);
      go.addEventListener("click", () => close(true));
      document.body.appendChild(box);
      try { go.focus({ preventScroll: true }); } catch (e) {}
      return true;
    },
  };
})();
