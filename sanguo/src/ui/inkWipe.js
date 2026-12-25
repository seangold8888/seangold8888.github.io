/** 화면이 바뀔 때 먹물 붓질이 가로로 덮고 걷힌다(덮기 0.15초 + 걷기 0.15초). 덮개가 있는 동안 아래 단추는 눌리지 않는다. */
let busy = false;
// swap 이 약속(Promise)을 돌려주면 끝날 때까지 덮은 채로 기다린다. must: 전투 끝처럼 놓치면 안 되는 전환.
export function inkWipe(swap, must = false) {
  if (busy) { if (must) swap(); return; }
  if (globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) { swap(); return; }
  busy = true;
  const el = document.createElement('div'); el.className = 'ink-wipe'; document.body.appendChild(el);
  setTimeout(async () => {
    try { await Promise.race([swap(), new Promise((resolve) => setTimeout(resolve, 8000))]); }
    catch (error) { console.error(error); }
    el.classList.add('off'); busy = false;
    setTimeout(() => el.remove(), 160);
  }, 160);
}
