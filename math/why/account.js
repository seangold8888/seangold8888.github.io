import * as S from "./sync.js?v=1";
const MEM = window.WhyMemory, WW = window.WhyWeeks, $ = (id) => document.getElementById(id);
function el(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
function btn(text, cls, fn) { const b = el("button", "btn " + cls, text); b.type = "button"; b.addEventListener("click", fn); return b; }
let me = null, busy = false, loaded = false;

function draw() {
  MEM.today(); const s = MEM.snapshot(), alive = MEM.live(s), cur = alive.find((x) => x.id === s.cur), box = $("kids"); box.textContent = "";
  alive.forEach((k) => {
    const row = el("div", "kid"), i = el("input"); i.value = k.name; i.maxLength = 8; i.placeholder = "별명"; i.setAttribute("aria-label", "별명"); i.autocomplete = "off";
    i.addEventListener("change", () => { MEM.rename(k.id, i.value.trim()); saved(); }); row.appendChild(i);
    if (alive.length > 1) {
      if (k.id !== s.cur) row.appendChild(btn("이 아이 보기", "", () => { MEM.pick(k.id); draw(); }));
      row.appendChild(btn("지우기", "red", () => { if (confirm((k.name || "이 아이") + "의 수업 기록을 지울까요? 되돌릴 수 없습니다.")) { MEM.removeKid(k.id); saved(); } }));
    }
    row.appendChild(el("small", "", "끝낸 수업 " + Object.keys(k.p || {}).length + "개" + (k.id === s.cur && alive.length > 1 ? " · 지금 보는 아이" : ""))); box.appendChild(row);
  });
  // 가장 최근에 한 수업 셋: 물어볼 말과 헷갈린 곳
  const m = cur.m || {}, recent = Object.keys(m).filter((n) => m[n].last).sort((a, b) => m[b].t - m[a].t).slice(0, 3), t = $("talk"); t.textContent = "";
  $("talkTitle").textContent = (cur.name ? cur.name + "에게 " : "") + "이렇게 물어봐 주세요";
  if (!recent.length) t.appendChild(el("p", "", "수업을 하나 끝내면 아이에게 물어볼 말이 여기에 나옵니다."));
  recent.forEach((n) => {
    const w = WW.weeks[n - 1], miss = m[n].w || [0, 0], c = el("div", "talk"); c.appendChild(el("small", "", n + "주 " + w.title)); c.appendChild(el("b", "", "“" + (window.WhyTalk[n - 1] || "이건 왜 그럴까?") + "”"));
    const parts = []; if (miss[0]) parts.push("눈으로 맞히기에서 " + miss[0] + "번"); if (miss[1]) parts.push("견주기에서 " + miss[1] + "번"); if (parts.length) c.appendChild(el("p", "", parts.join(", ") + " 다시 골랐어요. 답을 알려 주기보다 그림으로 보여 달라고 해 보세요.")); t.appendChild(c);
  });
  const today = MEM.day(), plan = $("plan"); plan.textContent = "";
  Object.keys(m).filter((n) => m[n].due).sort((a, b) => (m[a].due < m[b].due ? -1 : m[a].due > m[b].due ? 1 : a - b)).slice(0, 6).forEach((n) => { const li = el("li", "", n + "주 " + WW.weeks[n - 1].title), d = m[n].due.split("-"); li.appendChild(el("span", "", m[n].due <= today ? "오늘" : +d[1] + "월 " + +d[2] + "일")); plan.appendChild(li); });
  if (!plan.children.length) plan.appendChild(el("li", "", "아직 없습니다."));
  $("priv").textContent = S.ready
    ? "로그인하지 않으면 모든 기록은 이 기기에만 있습니다. 로그인하면 별명, 끝낸 수업, 날짜, 다시 고른 횟수가 부모님 구글 계정에 묶여 저장됩니다. 로그인을 위해 구글이 이메일과 이름을 확인합니다. 광고에 쓰거나 다른 사람에게 보여 주지 않으며, 언제든 지울 수 있습니다."
    : "별명, 끝낸 수업, 날짜, 다시 고른 횟수를 이 기기에만 저장합니다.";
}
function say(t) { $("loginMsg").textContent = t || ""; }
function why(e) {
  const c = e && e.code || "";
  if (/popup-closed|cancelled-popup/.test(c)) return "로그인 창이 닫혔습니다. 다시 눌러 주세요.";
  if (/popup-blocked/.test(c)) return "로그인 창이 막혔습니다. 브라우저에서 팝업을 허용한 뒤 다시 눌러 주세요.";
  if (/network|unavailable/.test(c)) return "인터넷 연결을 확인해 주세요. 기록은 이 기기에 그대로 있습니다.";
  if (/permission-denied/.test(c)) return "이 계정은 아직 기록을 저장할 수 없습니다. 기록은 이 기기에 그대로 있습니다.";
  return "잘 되지 않았습니다. 기록은 이 기기에 그대로 있습니다. (" + (c || "알 수 없음") + ")";
}
async function run(fn) { if (busy) return; busy = true; say(""); try { await fn(); } catch (e) { say(why(e)); } busy = false; login(); draw(); }
async function saved() { draw(); if (me) run(() => S.sync()); }
// 이 기기의 기록이 구글의 어느 아이 것인지 하나씩 묻는다
function ask(k, cloud) {
  return new Promise((done) => {
    const act = $("loginAct"); act.textContent = ""; $("loginTitle").textContent = "누구의 기록인가요?";
    $("loginText").textContent = "이 기기에 " + (k.name ? k.name + "의 " : "") + "끝낸 수업 " + Object.keys(k.p).length + "개가 있습니다. 구글에 있는 아이 중 누구 것인지 골라 주세요.";
    cloud.filter((x) => !x.del).forEach((x) => act.appendChild(btn(x.name || "이름 없음", "main", () => { S.join(k.id, x.id, cloud); done(true); })));
    act.appendChild(btn("새 아이로 추가", "", () => done(true))); act.appendChild(btn("올리지 않고 나가기", "", () => done(false)));
  });
}
async function enter(u) {
  me = u; const cloud = await S.peek();
  for (const k of S.strangers(cloud)) if (!await ask(k, cloud)) { me = null; await S.signOut(); return; }
  await S.sync();
}
function login() {
  if (!S.ready) return; $("login").hidden = false; const act = $("loginAct"); act.textContent = "";
  $("loginTitle").textContent = me ? "기록을 이어 쓰고 있어요" : "기록 이어 쓰기";
  $("loginText").textContent = me ? me.email + " 계정에 저장됩니다. 다른 기기에서도 같은 계정으로 로그인하면 이어서 할 수 있습니다." : "부모님 구글 계정으로 로그인하면 아이패드와 휴대폰에서 같은 기록을 이어 씁니다. 로그인하지 않아도 수업은 모두 할 수 있습니다.";
  if (!me) { const b = btn("", "google", () => run(async () => enter(await S.signIn()))); b.innerHTML = '<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg><span>Google로 로그인</span>'; b.disabled = !loaded; act.appendChild(b); return; }
  act.appendChild(btn("지금 맞추기", "main", () => run(async () => { await S.sync(); say(""); })));
  act.appendChild(btn("로그아웃", "", () => run(async () => { await S.signOut(); me = null; })));
  act.appendChild(btn("구글에 저장한 기록 지우기", "red", () => { if (confirm("구글에 저장한 모든 아이의 기록을 지울까요? 되돌릴 수 없습니다. 이 기기의 기록은 남습니다.")) run(async () => { await S.erase(); me = null; }); }));
}
$("addForm").addEventListener("submit", (e) => { e.preventDefault(); const n = $("addName").value.trim(); if (!n) return; $("addName").value = ""; const one = MEM.live(); if (one.length === 1 && !one[0].name) MEM.rename(one[0].id, n); else MEM.addKid(n); saved(); });
draw(); login();
if (S.ready) S.load().then(async () => { loaded = true; login(); const u = await S.user(); if (u) await run(() => enter(u)); }).catch((e) => say(why(e)));
