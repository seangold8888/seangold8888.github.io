// 꼬리표·배너 글 속 그림글자 → 그림(art/ic). 글은 글자로 넣고 그림글자 자리만 <img>. 못 받으면 그 글자 그대로(한 번 실패한 그림은 다시 요청하지 않는다).
const IC = { "🔥": "fire", "🌈": "rainbow", "✨": "spark", "🌟": "star", "🐌": "snail", "📐": "math", "🧲": "magnet", "⚾": "bat" };
const RE = new RegExp(`(${Object.keys(IC).join("|")})`, "u"), bad = new Set();
const url = ch => new URL(`../art/ic/${IC[ch]}.webp?v=1`, import.meta.url).href;
function icon(ch) {
  if (bad.has(ch)) return ch;
  const im = new Image(); im.className = "txt-ic"; im.alt = ch; im.draggable = false;
  im.onerror = () => { bad.add(ch); im.replaceWith(ch); };
  im.src = url(ch); return im;
}
// 같은 글이면 다시 만들지 않는다(점수판은 매 프레임 부른다)
export function setRich(el, text) {
  if (el._rich === text) return;
  el._rich = text;
  el.replaceChildren(...String(text).split(RE).filter(Boolean).map(p => (IC[p] ? icon(p) : p)));
}
// 캔버스 꼬리표용: 다 받은 그림만 돌려준다(아니면 null → 글자로)
const keep = typeof Image === "undefined" ? {} : Object.fromEntries(Object.keys(IC).map(ch => { const im = new Image(); im.onerror = () => bad.add(ch); im.src = url(ch); return [ch, im]; }));
export const iconImage = ch => { const im = keep[ch]; return im && im.complete && im.naturalWidth ? im : null; };
