export const STREAK_KEY = "ages_streak_v1", NAME_KEY = "ages_kidname_v1", SHIELD_KEY = "ages_shield_v1";
export const ITEM = __k("pizza");
export const HAS_KO = "" !== "";
export const ITEM_KO = "";
export const TITLE = __k("Pizza Defenders");
export const APP_URL = "";
export function dayKey(d = new Date()) {
  const p = n => String(n).padStart(2, "0");
  return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
}
export function dayDiff(a, b) {
  const t = k => { const [y, m, d] = String(k).split("-").map(Number); return Date.UTC(y, m - 1, d); };
  const v = Math.round((t(b) - t(a)) / 86400000);
  return Number.isFinite(v) ? v : NaN;
}
export function normalizeStreak(raw) {
  let s = raw;
  if (typeof s === "string") { try { s = JSON.parse(s); } catch (_) { s = null; } }
  if (!s || typeof s !== "object") s = {};
  const num = v => (Number.isFinite(+v) && +v >= 0 ? Math.floor(+v) : 0);
  return { last: typeof s.last === "string" ? s.last : "", n: num(s.n), best: num(s.best), day: typeof s.day === "string" ? s.day : "",
    solved: num(s.solved), sent: num(s.sent), runs: num(s.runs) };
}
export function logRun(raw, rec, today = dayKey()) {
  const s = normalizeStreak(raw);
  if (s.day !== today) { s.day = today; s.solved = 0; s.sent = 0; s.runs = 0; }
  s.solved += Math.max(0, rec.solved | 0); s.sent += Math.max(0, rec.sent | 0); s.runs++;
  const played = (rec.wave | 0) >= 1 || (rec.solved | 0) > 0 || rec.result === "win";
  if (played && s.last !== today) {
    const gap = s.last ? dayDiff(s.last, today) : NaN;
    s.n = gap === 1 ? s.n + 1 : 1;
    s.last = today;
  }
  s.best = Math.max(s.best, s.n);
  return s;
}
export function liveStreak(raw, today = dayKey()) {
  const s = normalizeStreak(raw);
  if (!s.last) return 0;
  const gap = dayDiff(s.last, today);
  return gap === 0 || gap === 1 ? s.n : 0;
}
export function streakLine(n) {
  if (n >= 2) return { en: __k("Day ") + n + __k(" in a row saving the ") + ITEM + "!", ko: HAS_KO ? n + "" + ITEM_KO + "" : "" };
  return { en: __k("Saved the ") + ITEM + __k(" today!"), ko: HAS_KO ? "" + ITEM_KO + "" : "" };
}
export function makeCode(rng = Math.random) {
  let c = ""; for (let i = 0; i < 8; i++) c += "abcdefghjkmnpqrstuvwxyz23456789"[Math.floor(rng() * 31)];
  return c;
}
const clip = (v, n) => String(v || "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, n);
export function cheerLink(base, kidName) { return base + "#cheer" + (kidName ? "&n=" + encodeURIComponent(clip(kidName, 12)) : ""); }
export function shieldLink(base, code, from, kidName) {
  return base + "#shield=" + code + (from ? "&from=" + encodeURIComponent(clip(from, 12)) : "") + (kidName ? "&n=" + encodeURIComponent(clip(kidName, 12)) : "");
}
export function parseHash(hash) {
  const h = String(hash || "").replace(/^#/, "");
  if (!h) return null;
  const q = {};
  for (const part of h.split("&")) { const i = part.indexOf("="); const k = i < 0 ? part : part.slice(0, i); let v = i < 0 ? "" : part.slice(i + 1); try { v = decodeURIComponent(v); } catch (_) { v = ""; } q[k] = v; }
  if ("shield" in q) { const code = /^[a-z0-9]{4,16}$/.test(q.shield) ? q.shield : ""; return code ? { type: "shield", code, from: clip(q.from, 12), n: clip(q.n, 12) } : null; }
  if ("cheer" in q) return { type: "cheer", n: clip(q.n, 12) };
  return null;
}
export function normalizeShield(raw) {
  let s = raw;
  if (typeof s === "string") { try { s = JSON.parse(s); } catch (_) { s = null; } }
  if (!s || typeof s !== "object") s = {};
  const used = Array.isArray(s.used) ? s.used.filter(c => typeof c === "string").slice(-40) : [];
  const p = s.pending && typeof s.pending.code === "string" ? { code: s.pending.code, from: clip(s.pending.from, 12) } : null;
  return { pending: p, used };
}
export function receiveShield(raw, link) {
  const s = normalizeShield(raw);
  if (!link || link.type !== "shield") return { store: s, status: "none" };
  if (s.used.includes(link.code) || (s.pending && s.pending.code === link.code)) return { store: s, status: "used" };
  if (s.pending) return { store: s, status: "waiting" };
  s.pending = { code: link.code, from: link.from };
  return { store: s, status: "new" };
}
export function takeShield(raw) {
  const s = normalizeShield(raw);
  if (!s.pending) return { store: s, shield: null };
  const got = s.pending; s.used.push(got.code); s.used = s.used.slice(-40); s.pending = null;
  return { store: s, shield: got };
}
export function publicBase(loc) {
  if (!loc) return APP_URL;
  const app = loc.hostname === "localhost" && !loc.port && loc.protocol === "https:";
  if (!/^https?:$/.test(loc.protocol) || app) return APP_URL;
  return loc.origin + loc.pathname;
}
export function drawCard(cv, data, art = {}, font = "system-ui, sans-serif") {
  const W = 1080, H = 1350; cv.width = W; cv.height = H;
  const x = cv.getContext("2d");
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#2b1a6b"); g.addColorStop(1, "#120a33");
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  if (art.bg) { x.save(); x.beginPath(); x.rect(0, 0, W, 640); x.clip(); x.globalAlpha = 0.35; const k = Math.max(W / art.bg.width, 620 / art.bg.height); x.drawImage(art.bg, (W - art.bg.width * k) / 2, 0, art.bg.width * k, art.bg.height * k); x.globalAlpha = 1;
    const f = x.createLinearGradient(0, 300, 0, 640); f.addColorStop(0, "rgba(43,26,107,0)"); f.addColorStop(1, "#24165c"); x.fillStyle = f; x.fillRect(0, 300, W, 340); x.restore(); }
  const text = (s, tx, ty, size, col, wt = 900, al = "center") => { if (!s) return; x.font = wt + " " + size + "px " + font; x.textAlign = al; x.textBaseline = "middle"; x.lineJoin = "round"; x.lineWidth = Math.max(4, size / 7); x.strokeStyle = "rgba(10,4,30,.85)"; x.strokeText(s, tx, ty); x.fillStyle = col; x.fillText(s, tx, ty); };
  const fit = (s, max, size) => { x.font = "900 " + size + "px " + font; while (size > 30 && x.measureText(s).width > max) { size -= 4; x.font = "900 " + size + "px " + font; } return size; };
  text(TITLE, W / 2, 70, 44, "#ffe27a");
  if (art.hero) { const h = 330, w = h * art.hero.width / art.hero.height; x.drawImage(art.hero, W / 2 - w / 2, 110, w, h); }
  const who = data.name || "";
  const head = who ? who : (data.win ? __k("We won!") : __k("Great try!"));
  text(head, W / 2, 500, fit(head, W - 120, 104), "#ffffff");
  const sub = data.win ? __k("Saved the ") + ITEM + "! " + "★".repeat(data.stars) + "☆".repeat(3 - data.stars) : __k("Held back ") + data.wave + " of " + data.waves + " waves";
  text(sub, W / 2, 585, fit(sub, W - 120, 48), "#ffe27a", 800);
  const box = (bx, n, en, ko, col) => {
    x.fillStyle = "rgba(255,255,255,.10)"; x.strokeStyle = "rgba(255,255,255,.25)"; x.lineWidth = 3;
    x.beginPath(); x.roundRect(bx, 650, 300, 280, 36); x.fill(); x.stroke();
    text(String(n), bx + 150, 750, 120, col);
    text(en, bx + 150, 850, fit(en, 270, 36), "#e6dcff", 800);
    text(ko, bx + 150, 895, 30, "#bfaee8", 700);
  };
  box(60, data.sent, __k("Goblins stopped"), "", "#9ff7c0");
  box(390, data.solvedToday, __k("Right today"), "", "#ffd86a");
  box(720, data.streak || 1, data.streak >= 2 ? __k("Days in a row") : __k("Day"), "", "#9fd4ff");
  const sl = streakLine(data.streak || 1);
  if (art.item) { const s = 74; x.drawImage(art.item, 110, 1010 - s / 2, s, s * art.item.height / art.item.width); }
  text(sl.en, W / 2 + 30, 1000, fit(sl.en, W - 260, 50), "#ffffff");
  text(sl.ko, W / 2 + 30, 1060, 40, "#ffd6ea", 800);
  x.fillStyle = "#ffc93c"; x.beginPath(); x.roundRect(90, 1140, W - 180, 130, 40); x.fill();
  if (!data.link) { x.font = "900 " + fit(__k("Play ") + TITLE + __k(" with me!"), W - 260, 50) + "px " + font; x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = "#2a1c00"; x.fillText(__k("Play ") + TITLE + __k(" with me!"), W / 2, 1205); return cv; }
  const tl = __k("Tap the link to send a cheer 🛡"); x.font = "900 " + fit(tl, W - 260, 46) + "px " + font; x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = "#2a1c00"; x.fillText(tl, W / 2, HAS_KO ? 1185 : 1205);
  x.font = "800 30px " + font; x.textAlign = "center"; x.fillStyle = "#5a3d00"; x.fillText("", W / 2, 1238);
  return cv;
}
export function shareText(data) {
  const sl = streakLine(data.streak || 1), who = data.name || "";
  const en = (who ? who + ": " : "") + "stopped " + data.sent + " goblins, " + data.solvedToday + __k(" right answers today. ") + sl.en + (data.link ? __k(" Send a cheer:") : "");
  const ko = (who ? who + " · " : "") + "" + data.sent + "" + data.solvedToday + "" + sl.ko + (data.link ? "" : "");
  return HAS_KO ? ko : en;
}
export async function shareFiles({ blob, text, url, title }) {
  const nav = typeof navigator !== "undefined" ? navigator : null;
  if (blob && nav && nav.canShare && typeof File !== "undefined") {
    const file = new File([blob], "result.png", { type: "image/png" });
    if (nav.canShare({ files: [file] })) { await nav.share({ files: [file], title, text: url ? text + "\n" + url : text }); return "image"; }
  }
  if (nav && nav.share) { await nav.share(url ? { title, text, url } : { title, text }); return "link"; }
  return "none";
}
export async function copyText(s) {
  const wait = ms => new Promise(r => setTimeout(() => r("slow"), ms));
  try { const r = await Promise.race([navigator.clipboard.writeText(s).then(() => true), wait(900)]); if (r === true) return true; } catch (_) {}
  try { const t = document.createElement("textarea"); t.value = s; t.style.position = "fixed"; t.style.opacity = "0"; document.body.appendChild(t); t.select(); const ok = document.execCommand("copy"); t.remove(); return ok; } catch (_) { return false; }
}
