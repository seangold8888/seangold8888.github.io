/* Document language belongs to this page. A game link must still go back to the same game. */
(function () {
  var back = document.getElementById("back");
  function show(ko) {
    var lang = ko ? "ko" : "en";
    document.body.classList.toggle("ko", ko);
    document.body.classList.toggle("en", !ko);
    document.documentElement.lang = lang;
    var heading = document.querySelector("main [data-l='" + lang + "'] h1");
    if (heading) document.title = heading.textContent + " · ZIZZAN";
    if (back) back.textContent = ko ? "‹ 돌아가기" : "‹ Back";
  }
  show(new URLSearchParams(location.search).get("lang") === "ko");
  document.querySelectorAll(".bar .sw").forEach(function (link) {
    link.lang = link.dataset.l === "ko" ? "en" : "ko";
    link.addEventListener("click", function (e) {
      if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      // Avoid a second navigation, which would replace the referrer and break game return.
      try { history.replaceState(history.state, "", link.href); } catch (err) {}
      show(link.lang === "ko");
      document.querySelector(".bar .sw[data-l='" + link.lang + "']")?.focus({preventScroll:true});
      window.scrollTo(0, 0);
    });
  });
  var license = document.getElementById("ofl");
  if (license) { license.lang = "en"; license.tabIndex = 0; }
  if (back && document.referrer) {
    var from = new URL(document.referrer);
    if (from.origin === location.origin && /\/(parade|pups|time-defenders)\//.test(from.pathname)) {
      back.addEventListener("click", function (e) { e.preventDefault(); history.back(); });
    }
  }
})();
