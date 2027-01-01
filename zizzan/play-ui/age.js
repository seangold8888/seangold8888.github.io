// The age choice and the puppy shortcut are usable before the village scripts arrive.
(function () {
  "use strict";
  var byId = function (id) { return document.getElementById(id); };
  var meadow = document.querySelector(".meadow");
  var agesEl = byId("ages"), status = byId("ageStatus"), village = byId("villageOpen");
  var waiting = byId("ageWait"), saved = null, unverified = null, pending = false, retryTimer;
  // Never treat unreadable storage, a legacy save or a change from another tab as a new child.
  function unchanged(expected = saved) {
    try {
      return localStorage.getItem("zizzan:age") === expected &&
        ["zizzan:mypup:v1", "zizzan:log", "tp_coin_app"].every(function (k) {
          return localStorage.getItem(k) === null;
        });
    } catch (e) { return false; }
  }
  function friends() {
    return ["dough", "olive", "cheddar", "roni"].map(function (name) {
      var file = name + (name === "cheddar" ? "_baby_happy" : "_baby");
      return '<img class="zw-pic ' + name + '" src="village/mypup/' + file +
        '.webp" alt="" width="56" height="56" decoding="async" fetchpriority="high">';
    }).join("");
  }
  function draw(age) {
    if (!agesEl.children.length) {
      for (var a = 6; a <= 12; a++) agesEl.insertAdjacentHTML("beforeend", '<button type="button" role="radio" class="age" data-age="' + a + '" aria-label="Age ' + a + '">' + a + "</button>");
    }
    for (var b of agesEl.children) {
      var selected = +b.dataset.age === age;
      b.classList.toggle("on", selected);
      b.setAttribute("aria-checked", String(selected));
      b.tabIndex = +b.dataset.age === (age || 6) ? 0 : -1;
    }
    document.body.classList.toggle("noage", age === null);
    meadow.classList.add("age-ready");
  }
  // One Tab stop per choice group. Use the normal click path for all the dependent views.
  function choiceKeys(group) {
    group.addEventListener("keydown", function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      var buttons = group.children, n = buttons.length, i = Array.prototype.indexOf.call(buttons, e.target);
      if (i < 0) return;
      if (e.key === "Home") i = 0;
      else if (e.key === "End") i = n - 1;
      else if (e.key === "ArrowLeft" || (group === agesEl && e.key === "ArrowUp")) i = (i + n - 1) % n;
      else if (e.key === "ArrowRight" || (group === agesEl && e.key === "ArrowDown")) i = (i + 1) % n;
      else return;
      e.preventDefault();
      buttons[i].click();
      buttons[i].focus();
    });
  }
  function cancelVisit() {
    if (!pending) return;
    pending = false;
    clearTimeout(retryTimer);
    window.removeEventListener("storage", onRestore);
    village.removeAttribute("aria-busy");
    if (waiting) waiting.textContent = "";
  }
  function onRestore(e) {
    // A reset followed by choosing the same age belongs to a new visit.
    if (e.key === null || (e.key === "zizzan:age" && e.oldValue !== e.newValue)) {
      unverified = null;
      cancelVisit();
    }
  }
  function choose(e) {
    var b = e.target.closest("button[data-age]"); if (!b) return;
    var value = b.dataset.age, ok = false;
    // A failed read after a write leaves its outcome unknown. Confirm the same choice without rewriting it.
    if (waiting && picker.fresh && value === unverified && unchanged(value)) ok = true;
    else if (!waiting || !picker.fresh || unchanged()) {
      try {
        localStorage.setItem("zizzan:age", value);
        unverified = value;
        ok = localStorage.getItem("zizzan:age") === value;
        unverified = null;
      } catch (err) {}
    }
    // Confirming the same saved age must not drop a tap on the pup while the scripts load.
    if (!ok || value !== saved) cancelVisit();
    status.hidden = ok;
    if (!ok) {
      if (waiting) waiting.textContent = "";
      status.textContent = "Could not save. Please check your storage and try again.";
      return;
    }
    unverified = null;
    saved = value;
    draw(+value);
    if (waiting && picker.fresh && !pending && !waiting.firstChild) {
      // The picture can take longer to arrive than the age choice. Give it a keyboard equivalent.
      waiting.innerHTML = '<button type="button" class="zw-go" aria-haspopup="dialog" aria-controls="village">Meet my pup</button>';
      waiting.firstChild.addEventListener("click", queueVillage);
    }
    if (picker.onPick) picker.onPick(+value);
  }
  function queueVillage(e) {
    e.stopImmediatePropagation();
    if (pending) return;
    pending = true;
    window.addEventListener("storage", onRestore);
    village.setAttribute("aria-busy", "true");
    waiting.textContent = "Opening Pup Village…";
    retryTimer = setTimeout(showRetry, 8000);
  }
  // A stalled script can prevent DOMContentLoaded, even on the second visit with the age already saved.
  function showRetry() {
    if (!waiting) return;
    waiting.innerHTML = '<button type="button" class="zw-go">Reload village</button>';
    waiting.firstChild.addEventListener("click", function () {
      if (!waiting || waiting.firstChild !== this) return;
      if (pending) cancelVisit();
      else waiting.textContent = "";
      location.reload();
    });
  }
  var picker = window.ZHomeAge = { draw: draw, keys: choiceKeys, fresh: unchanged(), friends: friends };
  agesEl.addEventListener("click", choose);
  choiceKeys(agesEl);
  if (picker.fresh) {
    meadow.classList.add("first-visit", "brand-new");
    document.documentElement.dataset.zwstep = "1";
    meadow.querySelector(".agelabel").textContent = "How old are you?";
    draw(null);
    var group = meadow.querySelector(".field-pups");
    group.dataset.pose = "friends";
    group.innerHTML = friends();
    village.addEventListener("click", queueVillage);
  } else {
    retryTimer = setTimeout(showRetry, 8000);
  }
  window.addEventListener("DOMContentLoaded", function () {
    clearTimeout(retryTimer);
    var moveFocus = waiting.contains?.(document.activeElement);
    waiting.remove();
    waiting = null;
    if (!picker.fresh) return;
    village.removeEventListener("click", queueVillage);
    if (moveFocus && !document.querySelector("dialog[open],.modal:not([hidden])")) {
      var next = document.querySelector("#zwHero [data-zw=village],#zwHero [data-zw=reload]");
      (next || village).focus({ preventScroll:true });
    }
    if (!pending) return;
    cancelVisit();
    if (picker.onPick && unchanged() && !document.querySelector("dialog[open],.modal:not([hidden])")) village.click();
  }, { once: true });
})();
