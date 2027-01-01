// A Spanish bridge lesson. It shares progress, but never changes the app language or the selected course.
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const profile = window.ZMyPup, bridge = window.ZBridge;
  const ageKey = "zizzan:age", soundKey = "zizzan:sound";
  const warning = $("warning"), play = $("play");
  const saveError = "No pudimos guardar tu avance. Pide ayuda para revisar el almacenamiento del dispositivo.";
  function warn(message) { warning.textContent = message; warning.hidden = !message; }
  if (!bridge || !profile) {
    warn("No se pudo abrir el juego. Vuelve a cargar la página.");
    return;
  }
  function read(key) {
    try { return localStorage.getItem(key); }
    catch {
      try { return localStorage.getItem(key); } catch { return undefined; }
    }
  }
  function write(key, value) {
    try { localStorage.setItem(key, value); return read(key) === value; }
    catch { return false; }
  }
  const validAge = s => /^(?:[5-9]|1[0-3])$/.test(s);
  let chosen = null, pupil = null, solved = 0, corrected = 0, unsaved = false;
  const names = ["olive", "dough", "roni", "cheddar"];
  function showFriend() {
    const active = profile.current();
    pupil = active >= 0 ? active : null;
    const name = pupil === null ? "Olive" : profile.label(pupil);
    const stage = pupil === null ? 0 : profile.stage(pupil);
    $("friend").src = "village/mypup/" + names[pupil ?? 0] + "_" + ["baby", "junior", "grown"][stage] + "_happy.webp";
    $("first").hidden = pupil !== null;
    $("intro").textContent = "Arma tres puentes para que " + name + " pueda cruzar.";
    play.textContent = pupil === null ? "Adoptar a Olive y jugar" : "Jugar con " + name;
    play.disabled = !$("ages").hidden && !chosen;
  }
  function showAge() {
    const age = read(ageKey);
    $("ages").hidden = age !== null;
    if (age !== null && !validAge(age)) {
      warn("No pudimos leer tu edad. Pide ayuda para revisar tus datos en ZIZZAN.");
      play.disabled = true;
      return;
    }
    showFriend();
  }
  for (let n = 6; n <= 12; n++) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = String(n);
    button.setAttribute("aria-label", n + " años");
    button.setAttribute("aria-pressed", "false");
    button.onclick = () => {
      chosen = String(n);
      for (const b of $("choices").children) b.setAttribute("aria-pressed", String(b === button));
      play.disabled = false;
    };
    $("choices").appendChild(button);
  }
  function sound() {
    const on = read(soundKey) !== "0";
    $("audio").setAttribute("aria-pressed", String(on));
    $("audio").textContent = on ? "Sonido" : "Sin sonido";
  }
  $("audio").onclick = () => {
    const old = read(soundKey);
    if (old === undefined || !write(soundKey, old === "0" ? "1" : "0")) return warn(saveError);
    sound();
  };
  function report() {
    const now = new Date(), day = [now.getFullYear(), now.getMonth()+1, now.getDate()].join("-");
    const progress = read("zizzan:bridge:v1"), history = read("zizzan:log");
    try {
      const count = progress === null ? 0 : JSON.parse(progress).n;
      const log = history === null ? [] : JSON.parse(history);
      if (!Number.isSafeInteger(count) || count < 0 || !Array.isArray(log)) throw Error();
      const rows = log.filter(x => x?.g === "bridge" && x.d === day && (x.ok === 1 || x.ok === 0));
      const right = rows.filter(x => x.ok === 1).length;
      $("built").textContent = String(count);
      $("correct").textContent = rows.length ? right + " / " + rows.length : "—";
      $("advice").textContent = log.length >= 800 && log[0]?.d === day ? "Solo se incluyen los intentos recientes de hoy." :
        rows.length === 0 ? "El primer intento de cada puente cuenta una sola vez." :
        right < rows.length ? "Antes de elegir otra tabla, mira si el puente queda corto o largo." :
        "¿Puedes armar un puente de la misma longitud con otras tablas?";
    } catch {
      $("built").textContent = $("correct").textContent = "—";
      $("advice").textContent = "No pudimos leer tu avance.";
    }
  }
  play.onclick = () => {
    warn("");
    const age = read(ageKey);
    if (!validAge(age === null ? chosen : age)) return warn(saveError);
    // Do not open a different child's round after another tab changes the selected pup.
    if (profile.current() !== (pupil ?? -1)) { showAge(); return; }
    // A failed first adoption must leave the child free to choose their age again.
    if (pupil === null) {
      if (!profile.adopt(0, "", true, age === null ? chosen : undefined)) return warn(saveError);
    } else if (age === null && !write(ageKey, chosen)) return warn(saveError);
    showAge();
    solved = corrected = 0; unsaved = false;
    $("response").textContent = "";
    bridge.open();
  };
  document.addEventListener("bridgebuilt", event => {
    solved++;
    if (!event.detail.first) corrected++;
    if (!event.detail.saved) unsaved = true;
  });
  $("bridge").addEventListener("close", () => {
    if ($("bridge").open) return;
    showAge();
    report();
    if ($("bridge").returnValue === "profile") { warn("Los datos cambiaron en otra ventana. Vuelve a empezar."); return; }
    if (!solved) return;
    $("response").textContent = unsaved ? "¡Cruzaste! No se guardó todo el avance. Pide ayuda para revisar el almacenamiento." : corrected ? "¡Lo lograste! Cambiaste las tablas hasta que el puente encajó." :
      solved === 1 ? "¡Un puente a la primera!" : "¡Construiste " + solved + " puentes!";
    $("progressTitle").focus();
  });
  window.addEventListener("pageshow", () => { showAge(); report(); sound(); });
  window.addEventListener("storage", () => { if (!$("bridge").open) { showAge(); report(); sound(); } });
})();
