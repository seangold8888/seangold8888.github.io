// Mirror quest/depth.js before loading the previews. Keep the desktop path if device hints fail.
(() => {
  "use strict";
  const bundle = document.getElementById("galleryScripts");
  if (!bundle) return;
  bundle.remove();
  try {
    const q = new URLSearchParams(location.search);
    if (!q.has("hq")) {
      if (q.has("lite")) return;
      if (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const coarse = typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
      const cores = navigator.hardwareConcurrency || 8, memory = navigator.deviceMemory || 8;
      if (coarse || cores <= 4 || memory <= 4) return;
    }
  } catch {}

  const anchor = document.currentScript;
  function load() {
    const village = document.getElementById("village");
    if (village?.open) {
      village.addEventListener("close", load, {once:true});
      return;
    }
    // Keep the build's versioned URLs. Fetch in parallel and execute in template order.
    for (const source of bundle.content.querySelectorAll("script[src]")) {
      const script = document.createElement("script");
      script.async = false;
      script.src = source.getAttribute("src");
      anchor.before(script);
    }
  }
  // On a return visit, let the village's already queued auto-open run first.
  if (document.body.classList.contains("noage")) load();
  else setTimeout(load, 0);
})();
