/* One family activity for three study days. Adults choose it and mark it shared.
   No streak, game, purchase, free text or growing list of dates. */
(function () {
  "use strict";
  const KEY = "zizzan:welcome:v1";
  const activities = {
    walk: ["Take a walk", "산책하기"],
    draw: ["Draw a pup", "강아지 그리기"],
    read: ["Read a book", "책 읽기"]
  };
  const t = (en, ko) => document.documentElement.lang === "ko" ? ko : en;
  const day = d => [d.getFullYear(), d.getMonth() + 1, d.getDate()].join("-");
  function stamp(s) {
    if (typeof s !== "string" || !/^\d{4}-\d{1,2}-\d{1,2}$/.test(s)) return NaN;
    const [y,m,d] = s.split("-").map(Number), date = new Date(Date.UTC(y,m-1,d));
    return date.getUTCFullYear() === y && date.getUTCMonth() === m-1 && date.getUTCDate() === d ? +date : NaN;
  }
  function dates(list, limit) {
    return Array.isArray(list) && list.length > 0 && list.length <= limit &&
      list.every(d => Number.isFinite(stamp(d))) && new Set(list.map(stamp)).size === list.length;
  }
  function valid(s) {
    if (!s || typeof s !== "object" || Array.isArray(s)) return false;
    const extra = "prints" in s, open = "open" in s, closed = "closed" in s;
    return Object.keys(s).length === 4 + Number(extra) + Number(open) + Number(closed) &&
      (!open || s.open === true && s.count < 3) &&
      (!extra || s.count < 3 && dates(s.prints, s.count)) &&
      (!closed || dates(s.closed, s.count === 1 || s.count === 2 ? 4 : 3)) &&
      typeof s.pick === "string" && Object.prototype.hasOwnProperty.call(activities, s.pick) && Number.isFinite(stamp(s.through)) &&
      Number.isInteger(s.count) && s.count >= 0 && s.count <= 3 &&
      ["active","paused","kept"].includes(s.state) && (s.state !== "kept" || s.count === 3);
  }
  // One local record for the outing and its prints. A new print commits in
  // the same write as today's study. The parent only replaces an unchanged record.
  function read() {
    const raw = localStorage.getItem(KEY);
    const story = raw === null ? {} : JSON.parse(raw);
    if (!story || typeof story !== "object" || Array.isArray(story) ||
        "familyPromise" in story && !valid(story.familyPromise)) throw new Error("story");
    return { raw, story, s: story.familyPromise };
  }
  function save(raw, story, next) {
    if (!valid(next) || localStorage.getItem(KEY) !== raw) throw new Error("changed");
    const value = JSON.stringify({ ...story, familyPromise: next });
    localStorage.setItem(KEY, value);
    if (localStorage.getItem(KEY) !== value) throw new Error("save");
  }
  // A day already finished before starting or resuming cannot earn another print.
  // Map activities can replay an earlier study day without an entry in the log.
  // Keep this set and the last completed one. Legacy records only identify the last print.
  const printed = s => s.prints || (s.count ? [s.through] : []);
  function begin(story, previous, pick) {
    const through = day(new Date()), today = stamp(through);
    const resuming = previous?.state === "paused";
    if (resuming && previous.count === 3) return { ...previous, state: "active" };
    const trip = story.trip, awards = story.awards;
    if ("awards" in story && (!awards || typeof awards !== "object" || Array.isArray(awards))) throw new Error("awards");
    if ("trip" in story && (!trip || !Number.isFinite(stamp(trip.day)) ||
        ("balls" in trip && (!Number.isInteger(trip.balls) || trip.balls < 0 || trip.balls > 3)) ||
        ("goal" in trip && ![1,2,3].includes(trip.goal)))) throw new Error("trip");
    const done = (trip && stamp(trip.day) === today && trip.balls >= (trip.goal ?? 3)) ||
      Object.keys(awards || {}).some(key => stamp(key) === today) || window.ZToday?.studied?.(story);
    const next = { pick, through, count: resuming ? previous.count : 0, state: "active" };
    if (next.count) next.prints = printed(previous);
    if (previous?.closed) next.closed = previous.closed;
    else if (previous?.count === 3) next.closed = [previous.through];
    // Use the actual start date. Subtracting one day confuses a one-day clock correction
    // with a day already completed before the promise started.
    if (!done && !(previous && !previous.open && stamp(previous.through) === today)) next.open = true;
    return next;
  }

  function credit(s, days) {
    if (!valid(s) || s.state !== "active" || s.count === 3) return s;
    const now = stamp(day(new Date()));
    for (const d of days) {
      const n = stamp(d), last = stamp(s.through);
      // A corrected date must be today's actual goal, never an arbitrary older log row.
      if (!(n <= now) || n < last && n !== now || n === last && !s.open) continue;
      const prints = printed(s), closed = s.closed || [];
      const used = time => prints.some(date => stamp(date) === time) || closed.some(date => stamp(date) === time);
      if (used(n)) continue;
      // Before replacing the cutoff, remember a goal already complete at start or resume.
      // It can be a map-only day with no log or game receipt. Keep the last set of three.
      const past = !s.open && !used(last) ? [...closed.slice(0, 3), s.through] : closed;
      s = { pick: s.pick, state: s.state, count: s.count + 1, through: d };
      if (s.count === 3) {
        s.closed = [...prints, d];
        break;
      }
      if (past.length) s.closed = past;
      if (s.count === 2) s.prints = [...prints, d];
    }
    return s;
  }
  function room(s) {
    if (!valid(s) || s.state !== "active" || !s.count) return "";
    const what = t(...activities[s.pick]);
    return s.count === 3 ? t("Family time! " + what + " (3/3)", "발도장 3/3! 이제 가족과 " + what + "!") :
      t("Family promise (" + s.count + "/3) · " + what, "발도장 " + s.count + "/3 · 가족과 " + what);
  }
  function child(s, paws) {
    if (!valid(s) || s.state !== "active") return "";
    const title = s.count === 3 ? t("Family time!", "같이 할 시간!") : t("Family promise", "가족 약속");
    const label = t(s.count + " of 3 study days", "공부한 날 3일 중 " + s.count + "일");
    return '<div id="promiseProgress" data-noko role="status"' + (s.count === 3 ? ' class="ready"' : "") + '><span>' + title + " · " + t(...activities[s.pick]) +
      '</span><span class="zw-paws" role="img" aria-label="' + label + '">' + paws(s.count, 3) +
      '<b>' + s.count + t('/3 days', '/3일') + '</b></span></div>';
  }

  function parent(el) {
    if (!el) return;
    let raw, story, s;
    const button = (action, text) => '<button type="button" data-promise="' + action + '">' + text + '</button>';
    const back = () => button("cancel", t("Back", "돌아가기"));
    const error = t("Couldn’t check the promise. Reopen Parents and check storage.",
      "약속을 확인하지 못했어요. 저장 공간을 확인하고 보호자 화면을 다시 열어 주세요.");
    function draw(mode, message) {
      const current = s && s.state !== "kept", paused = s?.state === "paused";
      let controls = "", detail = "";
      if (mode !== "error") {
        detail = current ? t(...activities[s.pick]) + " · " + t(s.count + "/3 study days", "공부한 날 " + s.count + "/3일") :
          s ? t("Promise kept! ", "함께한 약속 · ") + t(...activities[s.pick]) : "";
        if (paused) detail += t(" · Paused", " · 쉬는 중");
        else if (current && !s.count && !s.open && stamp(s.through) === stamp(day(new Date())))
          detail += t(" · Start collecting tomorrow", " · 내일부터 모아요");
        if (mode === "keep") {
          detail += t(" — Did you do this together?", " · 함께 하셨나요?");
          controls = button("confirm", t("Yes, we did", "네, 함께 했어요")) + back();
        } else if (!current || mode === "edit") {
          controls = '<select id="promisePick" aria-label="' + t("Activity to share", "함께할 활동") + '">' +
            Object.keys(activities).map(k => '<option value="' + k + '"' + (k === s?.pick ? " selected" : "") + '>' +
              t(...activities[k]) + '</option>').join("") + '</select>' +
            (current ? button("save", t("Keep prints and change", "도장 그대로 바꾸기")) + back() :
              button("start", s ? t("New promise", "새 약속 시작") : t("Start a promise", "약속 시작")));
        } else {
          if (s.count === 3 && !paused) controls += button("keep", t("We did it together", "함께 했어요"));
          controls += button("edit", t("Change activity", "활동 바꾸기")) +
            (paused ? button("resume", t("Resume", "이어가기")) : button("pause", t("Pause", "잠시 쉬기")));
        }
      }
      let note = t("Choose an activity together. Earn one paw print for each day of study. Collect three at your own pace. Games are optional.",
        "함께할 활동을 골라 보세요. ‘오늘의 공부’를 마친 날마다 발도장을 하나씩 모아요. 연속으로 하지 않아도 세 개면 돼요.");
      if (current && paused) note = t("Your prints are safe. Resume whenever you like.", "모은 발도장은 그대로예요. 언제든 다시 시작하세요.");
      else if (current && s.count === 3) note = t("All three prints are here! Make time for your activity, then mark it as shared.", "발도장을 다 모았어요! 약속한 활동을 아이와 함께한 뒤 확인해 주세요.");
      else if (current) note = t("One print per day of study. Breaks are fine and games are optional.", "‘오늘의 공부’를 마치면 하루에 발도장 하나예요. 게임은 선택이고 중간에 쉬어도 돼요.");
      el.innerHTML = '<h3 id="promiseTitle">' + t("Our family promise", "우리 가족 약속") +
        "</h3>" + (mode === "error" ? "" : "<p>" + note + "</p>") +
        '<p role="status">' + (message || detail) + '</p><div>' + controls + '</div>';
    }
    function settle() {
      if (s?.state === "active" && s.count < 3 && window.ZToday?.settlePromise &&
          !window.ZToday.settlePromise()) throw new Error("pending study");
    }
    function refresh(opening) {
      try {
        ({ raw, story, s } = read());
        if (opening && s?.state === "active" && s.count < 3) {
          // A previously blocked study save may now succeed, before a parent pauses.
          settle();
          ({ raw, story, s } = read());
        }
        draw();
      } catch { draw("error", error); }
    }
    el.hidden = false;
    el.setAttribute("aria-labelledby", "promiseTitle");
    refresh(true);
    el.onclick = e => {
      const b = e.target.closest("button[data-promise]");
      if (!b || !el.contains(b) || document.getElementById("parent")?.hidden !== false) return;
      const action = b.dataset.promise;
      if (["edit","keep","cancel"].includes(action)) draw(action);
      else {
        try {
          let next;
          if (action === "start" && (!s || s.state === "kept"))
            next = begin(story, s, el.querySelector("select").value);
          else if (action === "save" && s && s.state !== "kept") next = { ...s, pick: el.querySelector("select").value };
          else if (action === "pause" && s?.state === "active") {
            // Practice in another tab may have caught up since opening. Keep the original save check.
            settle();
            next = { ...s, state: "paused" };
          }
          else if (action === "resume" && s?.state === "paused") next = begin(story, s, s.pick);
          else if (action === "confirm" && s?.state === "active" && s.count === 3) next = { ...s, state: "kept" };
          else return;
          save(raw, story, next);
          document.dispatchEvent(new Event("promisechange"));
          refresh();
        } catch { draw("error", error); }
      }
      el.tabIndex = -1;
      (el.querySelector("select, button:enabled") || el).focus({ preventScroll: true });
    };
  }
  window.ZPromise = { valid, credit, child, room, parent };
})();
