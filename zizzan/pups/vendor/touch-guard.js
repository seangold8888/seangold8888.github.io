(function () {
  "use strict";
  if (window.__touchGuard) return;
  window.__touchGuard = true;
  var active = new Map();
  var fingers = 0;
  document.addEventListener("pointerdown", function (e) {
    if (e.pointerType === "touch") active.set(e.pointerId, e.target);
  }, true);
  ["pointerup", "pointercancel"].forEach(function (type) {
    document.addEventListener(type, function (e) {
      if (e.pointerType === "touch") active.delete(e.pointerId);
    }, true);
  });
  function releaseLost() {
    if (fingers !== 0 || active.size === 0) return;
    var lost = Array.from(active.entries());
    active.clear();
    lost.forEach(function (pair) {
      var target = pair[1];
      if (!target || !target.isConnected) return;
      try {
        target.dispatchEvent(new PointerEvent("pointercancel", {
          pointerId: pair[0], pointerType: "touch", isPrimary: true, bubbles: true, cancelable: false
        }));
      } catch (error) {   }
    });
  }
  document.addEventListener("touchstart", function (e) { fingers = e.touches.length; }, { capture: true, passive: true });
  ["touchend", "touchcancel"].forEach(function (type) {
    document.addEventListener(type, function (e) {
      fingers = e.touches.length;
      if (fingers === 0) setTimeout(releaseLost, 80);
    }, { capture: true, passive: true });
  });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) { fingers = 0; releaseLost(); }
  });
  window.__touchGuardState = function () { return { active: active.size, fingers: fingers }; };
})();
