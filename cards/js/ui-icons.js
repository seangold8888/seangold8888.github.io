// 화면 틀의 그림글자(별·속성·방패·책·왕관·자물쇠·하트)를 우리 그림 아이콘으로 바꾼다.
// 그림글자는 글자로 그대로 남는다. art/ui/icons.webp 를 받은 뒤에만(html.has-icons) 그림이 글자를 덮으므로,
// 그림을 못 받으면 전처럼 그림글자가 보인다. 이야기 조각·기술 이름의 그림글자는 바꾸지 않는다.
(function (root) {
  "use strict";
  const doc = root.document;
  if (!doc || !doc.documentElement || !doc.createTreeWalker) return;
  const ICONS = {
    "⭐": ["star", "별사탕"], "🌟": ["star", "별"], "💫": ["star", "별"],
    "💧": ["water", "물"], "🔥": ["fire", "불"], "💢": ["fire", "화남"], "🌳": ["wood", "나무"],
    "⚙": ["metal", "금속"], "🪨": ["earth", "땅"], "🛡": ["shield", "방패"],
    "⚔": ["sword", "공격"], "💥": ["sword", "센 공격"], "🚨": ["sword", "위험한 공격"],
    "📖": ["book", "이야기책"], "🔮": ["book", "살펴보는 중"],
    "👑": ["crown", "왕관"], "♛": ["crown", "왕관"], "🔒": ["lock", "잠김"], "♥": ["heart", "체력"]
  };
  const PATTERN = new RegExp("(" + Object.keys(ICONS).join("|") + ")\\uFE0F?", "u");

  // node 안의 글자에서 그림글자만 <em class="ic ic-이름">그림글자</em> 로 감싼다.
  function scan(node) {
    if (!node || !PATTERN.test(node.textContent)) return node;
    const walker = doc.createTreeWalker(node, 4);   // 4 = 글자 마디만
    const texts = [];
    while (walker.nextNode()) {
      const parent = walker.currentNode.parentElement;
      if (!parent.classList.contains("ic") && parent.tagName !== "OPTION") texts.push(walker.currentNode);
    }
    texts.forEach(function (text) {
      let rest = text;
      let found;
      while ((found = PATTERN.exec(rest.data))) {
        const hit = rest.splitText(found.index);
        rest = hit.splitText(found[0].length);
        const icon = doc.createElement("em");
        icon.className = "ic ic-" + ICONS[found[1]][0];
        icon.setAttribute("role", "img");
        icon.setAttribute("aria-label", ICONS[found[1]][1]);
        hit.replaceWith(icon);
        icon.append(hit);
      }
    });
    return node;
  }

  const sheet = new root.Image();
  sheet.onload = function () { doc.documentElement.classList.add("has-icons"); };
  sheet.src = "art/ui/icons.webp";
  ["battleScreen", "storyQuizDialog", "collectionAvailability"].forEach(function (id) { scan(doc.getElementById(id)); });
  root.CardIcons = Object.freeze({scan: scan});
})(globalThis);
