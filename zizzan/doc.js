/* Privacy / credits pages: language switch (?lang=ko) and Back. */
(function () {
  var ko = /[?&]lang=ko/.test(location.search);
  document.body.classList.toggle("ko", ko); document.body.classList.toggle("en", !ko);
  document.documentElement.lang = ko ? "ko" : "en";
  var back = document.getElementById("back");
  if (back) back.addEventListener("click", function (e) {
    /* Came from a game (Pizza Parade's parent menu) or from the home: go back there */
    var r = document.referrer || "";
    if (r.indexOf(location.origin) === 0 && /\/(parade|pups|time-defenders)\//.test(r)) { e.preventDefault(); history.back(); }
  });
})();
