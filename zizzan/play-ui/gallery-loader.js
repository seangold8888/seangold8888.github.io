// Mirror quest/depth.js before loading the previews. Keep the desktop path if device hints fail.
(() => {
  "use strict";
  const bundle = document.getElementById("galleryScripts");
  if (!bundle) return;
  bundle.remove();
  let compact;
  try {
    const q = new URLSearchParams(location.search);
    if (!q.has("hq")) {
      if (q.has("lite")) return;
      if (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const coarse = typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
      const cores = navigator.hardwareConcurrency || 8, memory = navigator.deviceMemory || 8;
      if (coarse || cores <= 4 || memory <= 4) return;
      // Desktop WebKit can report a fine pointer even in a phone-sized window.
      if (typeof matchMedia === "function") compact = matchMedia("(max-width: 520px), (max-height: 500px)");
    }
  } catch {}

  const anchor = document.currentScript;
  function load() {
    if (compact?.matches) {
      compact.addEventListener("change", load, {once:true});
      return;
    }
    const village = document.getElementById("village");
    if (village?.open) {
      village.addEventListener("close", load, {once:true});
      return;
    }
    window.VillageScene?.sharedGL?.();
    // Keep the build's versioned URLs. Fetch in parallel and execute in template order.
    for (const source of bundle.content.querySelectorAll("script[src]")) {
      const script = document.createElement("script");
      script.async = false;
      script.src = source.getAttribute("src");
      anchor.before(script);
    }
  }
  // village.js queues the auto-open at DOMContentLoaded. Check the dialog after that timer.
  function schedule() {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => setTimeout(load, 0), {once:true});
    } else setTimeout(load, 0);
  }
  if (document.body.classList.contains("noage")) {
    // Keep the three illustrated covers while the child chooses an age. The class
    // changes only after a successful save, including keyboard selection.
    const chosen = new MutationObserver(() => {
      if (document.body.classList.contains("noage")) return;
      chosen.disconnect();
      requestAnimationFrame(schedule);
    });
    chosen.observe(document.body, {attributes:true, attributeFilter:["class"]});
  } else {
    schedule();
  }
})();
