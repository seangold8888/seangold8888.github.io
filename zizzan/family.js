// Purchases belong to the native store account, never to game progress or a backup code.
(() => {
  "use strict";
  const productId = "com.zizzan.kids.family";
  const $ = id => document.getElementById(id);
  const parent = $("parent"), card = $("familyCard"), buy = $("familyBuy"), restore = $("familyRestore");
  const note = $("familyNote"), confirm = $("familyConfirm"), code = $("familyCode"), go = $("familyContinue");
  const cap = window.Capacitor;
  const store = cap?.isNativePlatform?.() && cap.Plugins?.ZFamilyStore;
  const messages = {
    owned: "Family is active. Your weekly guide and both extra adoptions are unlocked.",
    pending: "Waiting for store approval. You will not need to buy again.",
    cancelled: "Purchase cancelled. No changes made.",
    empty: "No purchase found. Check that you are using the original store account.",
    unavailable: "The store is unavailable. Try again when connected.",
    error: "Could not verify the purchase. Please try Restore purchases.",
    ready: "One payment. No subscription. Your store will ask you to confirm."
  };
  let entitled = false, price = "", state = "unavailable", busy = "", seq = 0;
  Object.defineProperty(window, "ZFamily", {value:Object.freeze({ owned: () => entitled })});
  let returnFocus = null;
  function render() {
    card.dataset.active = String(entitled);
    $("familyBadge").textContent = entitled ? "Active" : "Lifetime";
    buy.hidden = entitled || !store || state === "pending";
    restore.hidden = !store;
    buy.disabled = !!busy || !price || state === "unavailable" || state === "error";
    restore.disabled = !!busy;
    buy.textContent = price ? "Unlock · " + price : "Price unavailable";
    restore.textContent = "Restore purchases";
    note.textContent = !store ? "Purchases and restores are only available in the store app." :
      busy ? (busy === "purchase" ? "Waiting for the store…" : "Checking your purchase…") :
      entitled ? messages.owned : messages[state] || messages.error;
    // Disabled store buttons lose keyboard focus. Keep it on the live status
    // while waiting, then return only if the parent hasn't moved elsewhere.
    if ((busy === "purchase" || busy === "restore") && !parent.hidden) {
      returnFocus = busy === "purchase" ? buy : restore;
      note.focus({preventScroll:true});
    } else if (!busy && returnFocus) {
      const trigger = returnFocus;
      returnFocus = null;
      if (parent.hidden || document.activeElement !== note) return;
      (trigger.hidden || trigger.disabled ? restore : trigger).focus({preventScroll:true});
    } else return;
    requestAnimationFrame(() => {
      if (!parent.hidden && [note,buy,restore].includes(document.activeElement)) note.scrollIntoView({block:"nearest"});
    });
  }
  // Ignore stale answers after an approval arrives from the native transaction listener.
  function accept(x) {
    const valid = x?.productId === productId && typeof x.owned === "boolean" && Object.hasOwn(messages,x.state);
    const prev = entitled;
    if (!valid) { state = "error"; price = ""; }
    else {
      state = x.state;
      if (state === "owned" && x.owned) entitled = true;
      else if (["empty","ready","pending"].includes(state) && !x.owned) entitled = false;
      price = typeof x.price === "string" ? x.price.trim() : "";
    }
    if (confirm.open && (entitled || !price || state === "pending" || price !== $("familyAmount").textContent)) confirm.close();
    render();
    if (prev !== entitled) dispatchEvent(new Event("familychange"));
  }
  async function request(method) {
    if (!store || busy || (method !== "status" && parent.hidden)) return;
    const n = ++seq;
    busy = method;
    render();
    let timer, result;
    try {
      result = await Promise.race([store[method]({ productId }),new Promise(resolve => {
        timer = setTimeout(resolve,method === "purchase" ? 120000 : 30000);
      })]);
    } catch {} finally { clearTimeout(timer); }
    if (n !== seq) return;
    busy = "";
    accept(result);
  }
  buy.onclick = () => {
    if (buy.disabled || busy || entitled || !price || parent.hidden || state === "pending") return;
    $("familyAmount").textContent = price;
    go.disabled = true;
    code.value = "";
    confirm.showModal();
    code.focus();
  };
  code.oninput = () => { go.disabled = code.value.trim().toUpperCase() !== "BUY"; };
  $("familyCancel").onclick = () => confirm.close();
  go.onclick = () => {
    if (!confirm.open || code.value.trim().toUpperCase() !== "BUY" || parent.hidden ||
        busy || entitled || !price || price !== $("familyAmount").textContent || state === "pending") return;
    confirm.close();
    request("purchase");
  };
  restore.onclick = () => request("restore");
  new MutationObserver(() => {
    if (parent.hidden) { if (confirm.open) confirm.close(); }
    else request("status");
  }).observe(parent,{attributes:true,attributeFilter:["hidden"]});
  document.addEventListener("visibilitychange",() => {
    if (document.hidden) { if (confirm.open) confirm.close(); }
    else request("status");
  });
  window.addEventListener("pagehide",()=>{if(confirm.open)confirm.close();});
  window.addEventListener("pageshow", e => { if (e.persisted) request("status"); });
  render();
  if (store) {
    Promise.resolve(store.addListener("familyRefresh",() => request("status"))).catch(()=>{});
    Promise.resolve(store.addListener("familyChanged",x => {
      if (x?.productId !== productId) return;
      ++seq; busy = ""; accept(x);
    })).catch(()=>{});
    request("status");
  }
})();
