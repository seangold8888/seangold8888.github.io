/* One save per answer for the six 12-step activities. Keep unreadable and malformed saves distinct. */
(function () {
  "use strict";
  function whole(n) { return Number.isSafeInteger(n) && n > 0 ? n : 0; }
  function today() { var d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  function steps(s) {
    return (Array.isArray(s.done) ? s.done : []).filter(function (n, i, a) {
      return Number.isInteger(n) && n >= 1 && n <= 12 && a.indexOf(n) === i;
    }).sort(function (a, b) { return a - b; });
  }
  function read(key) {
    var raw;
    try { raw = localStorage.getItem(key); }
    catch (e) {
      try { raw = localStorage.getItem(key); } catch (retry) { return null; }
    }
    if (raw === null) return {};
    try {
      var s = JSON.parse(raw);
      if (s && typeof s === "object" && !Array.isArray(s)) return s;
    } catch (e) {}
    return raw;   // An invalid string can be preserved. A failed read above cannot.
  }
  function preserve(key, raw) {
    var base = key + ":corrupt", copy = base, saved = localStorage.getItem(copy);
    // A failed main write can leave an identical copy. Keep earlier, different damage too.
    for (var i = 2; saved !== null && saved !== raw; i++) {
      copy = base + ":" + i;
      saved = localStorage.getItem(copy);
    }
    if (saved === null) localStorage.setItem(copy, raw);
    return localStorage.getItem(copy) === raw && localStorage.getItem(key) === raw;
  }
  function warn(box) {
    if (!box || !box.open || box.querySelector(".br-save-error")) return;
    var notice = document.createElement("div");
    notice.className = "br-save-error";
    notice.setAttribute("role", "alert");
    notice.textContent = document.documentElement.lang === "es-419" ? "No se guardó todo el avance." :
      document.documentElement.lang === "ko" ? "진도를 저장하지 못했어요." : "Couldn’t save progress.";
    var top = box.querySelector(".br-top");
    top.classList.add("br-unsaved"); top.appendChild(notice);
    box.addEventListener("close", function () { notice.remove(); top.classList.remove("br-unsaved"); }, { once: true });
  }

  window.ZActivityProgress = function (key, total) {
    var street = total === "doors";
    function normalize(s) {
      (street ? ["n", "r", total, "walk", "shown", "seen"] : ["n", "r", total]).forEach(function (k) { s[k] = whole(s[k]); });
      (street ? ["d", "pd", "last"] : ["d", "pd"]).forEach(function (k) {
        var m = /^(\d{4})-0?(\d{1,2})-0?(\d{1,2})$/.exec(typeof s[k] === "string" ? s[k] : "");
        if (m && (!street || m[2] < 13 && new Date(Date.UTC(+m[1], m[2] - 1, +m[3])).getUTCDate() === +m[3]))
          s[k] = m[1] + "-" + m[2] + "-" + m[3];
        else delete s[k];
      });
      return s;
    }
    function load() {
      var s = read(key);
      return normalize(s && typeof s === "object" ? s : {});
    }
    function byDay(last, previous) {
      var s = load(), by = {};
      if (s.pd && s.pd !== s.d && whole(s[previous])) by[s.pd] = s[previous];
      if (s.d && s[last]) by[s.d] = s[last];
      return by;
    }
    function update(change) {
      var value = read(key);
      if (value === null) return false;
      var damaged = typeof value === "string", s = damaged ? {} : value;
      if (change(normalize(s)) === false) return false;
      try {
        if (damaged && !preserve(key, value)) return false;
        localStorage.setItem(key, JSON.stringify(s));
        return true;
      } catch (e) { return false; }
    }
    function record(box, first, ok, step, walk) {
      if (!first && !ok) return;
      var saved = update(function (s) {
        var d = today();
        if (first) {
          if (s.d !== d) {   // Keep yesterday for the care shelf, even when the clock moves back.
            var back = s.pd === d, n = back ? whole(s.pn) : 0, r = back ? whole(s.pr) : 0;
            if (s.d) { s.pd = s.d; s.pn = s.n; s.pr = s.r; }
            s.d = d; s.n = n; s.r = r;
          }
          s.n++; if (ok) s.r++;
        }
        if (ok) {
          s[total]++; s.done = steps({ done: steps(s).concat(step) });
          if (street && walk === s.walk) { s.walk++; s.last = d; }
        }
      });
      if (!saved) warn(box);
      return saved;
    }
    return {
      load: load, update: update, record: record,
      unwrapped: function (walk) {
        return update(function (s) {
          // Do not mark an unsaved walk’s gift as seen, even if storage recovers during the animation.
          if (!street || s.walk <= walk || s.shown > walk) return false;
          s.shown = walk + 1;
        });
      },
      done: function () { return steps(load()); },
      right: function () { return byDay("r", "pr"); },
      attempts: function () { return byDay("n", "pn"); },
      count: function (day) { var s = load(); return s.d === day ? s.n : s.pd === day ? whole(s.pn) : 0; }
    };
  };
  window.ZActivityProgress.warn = warn;
  window.ZActivityProgress.preserve = preserve;   // The teacher's notebook has its own shape, but the same recovery rules.
})();
