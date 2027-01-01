(function () {
  "use strict";
  const W = window.WhyWeeks, $ = function (id) { return document.getElementById(id); }, q = new URLSearchParams(location.search).get("card");
  $("open").textContent = "지금 " + W.weeks.filter(function (w) { return w.file; }).length + "주까지 열려 있습니다. 나머지도 차례로 열립니다.";
  [[1, "겨울 · 1학년 다지기"], [9, "1학기"], [25, "여름 다지기"], [29, "2학기"], [46, "마무리"]].forEach(function (t, i, a) {
    const end = (a[i + 1] || [49])[0], ws = W.weeks.slice(t[0] - 1, end - 1), li = document.createElement("li"), b = document.createElement("b"), s = document.createElement("span");
    b.textContent = t[1]; s.textContent = [ws[0], ws[Math.floor(ws.length / 2)], ws[ws.length - 1]].map(function (w) { return w.title; }).join(", "); const c = document.createElement("i"); c.textContent = t[0] + "~" + (end - 1) + "주"; li.append(c, b, s); $("year").appendChild(li);
  });
  // 맛보기는 진짜 3주 수업. 기록에는 남기지 않는다(demo)
  $("playBtn").addEventListener("click", function () {
    const f = document.createElement("iframe"); f.src = "w03.html?demo=1"; f.title = "받아올림 덧셈 맛보기"; f.allow = "autoplay";
    f.addEventListener("load", function () { try { if (!/w03\.html/.test(f.contentWindow.location.pathname)) location.href = "./"; } catch (e) {} });
    $("play").textContent = ""; $("play").classList.add("on"); $("play").appendChild(f); $("play").scrollIntoView({ block: "center" });
  });
  // 첫 화면과 마지막 화면이 아닐 때만 아래에 단추를 붙인다
  const secs = document.querySelectorAll(".s"), bar = $("bar");
  if ("IntersectionObserver" in window) { const seen = new Set(), ob = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target); }); bar.classList.toggle("show", !seen.has(secs[1]) && !seen.has(secs[6])); }, { threshold: .35 }); ob.observe(secs[1]); ob.observe(secs[6]); }
  // 인스타 그림 뽑기용: ?card=1~7 이면 그 장면만 보인다
  if (q) { document.documentElement.classList.add("card"); secs.forEach(function (s, i) { s.hidden = i !== q - 1; }); }
})();
