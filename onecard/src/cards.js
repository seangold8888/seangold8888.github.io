// 카드 한 장을 HTML로 그린다. 크기는 부모의 CSS 변수 --cw(카드 너비)를 따른다.
// 모양마다 요정·히어로 친구가 있다(모두 이 게임만의 새 캐릭터). 손에 20장이 있어도 가볍게: 카드 한 장 = 요소 10개 남짓, 그림은 모양마다 4장을 같이 쓴다.
import { SUIT_SYM, isRed, rankLabel } from "./rules.js";

// 모양 친구: ♥ 하트 요정, ♦ 보석 요정, ♠ 번개 히어로, ♣ 방패 히어로
export const MASCOT = {
  H: { name: "하트미", img: "heart", kind: "하트 요정" },
  D: { name: "보라미", img: "gem", kind: "보석 요정" },
  S: { name: "번개돌이", img: "bolt", kind: "번개 히어로" },
  C: { name: "튼튼이", img: "clover", kind: "방패 히어로" },
};
// 1 손 흔들기 · 2 껑충 · 3 마법/힘 · 4 엄지척
export const poseSrc = (s, n) => `art/${MASCOT[s].img}-${n}.webp`;
// 아이콘 그림(별·선물·소리 …): 글자 크기를 따라간다. 못 받으면 조용히 빠진다
export const ico = n => `<img class="ico" src="art/ico/${n}.webp" alt="" onerror="this.remove()">`;

// 그림 카드: J=아이들(히어로 배지), Q=장난꾸러기(반짝 티아라), K=아빠(♠♣)·엄마(♥♦)(왕관)
export const FACE = {
  S11: "taeo", H11: "jaei", C11: "yunchan", D11: "yungeon",
  S12: "taeppul", H12: "jaewing", C12: "chanppul", D12: "geonppul2",
  S13: "appa", C13: "appa", H13: "eomma", D13: "eomma",
};
export const FACE_NAME = {
  taeo: "태오", jaei: "재이", yunchan: "윤찬", yungeon: "윤건",
  taeppul: "태뿔", jaewing: "재윙", chanppul: "찬뿔", geonppul2: "건뿔", appa: "아빠", eomma: "엄마",
};

// 숫자 카드(A~6, 8~10): 카드배틀(J&T Adventure)의 대표 카드 그림 — 모양마다 한 팀
// ♥ 동화 나라 · ♦ 그리스 신화 · ♠ 동양 영웅 · ♣ 우리 역사. 순서 = A,2,3,4,5,6,8,9,10
const JT_TEAM = {
  H: [["cinderella", "신데렐라"], ["mermaid", "인어공주"], ["fairygodmother", "요정대모"], ["redhood", "빨간모자"], ["pinocchio", "피노키오"], ["jack", "잭"], ["threepigs", "아기돼지"], ["bremen", "브레멘"], ["genie", "지니"]],
  D: [["zeus", "제우스"], ["athena", "아테나"], ["poseidon", "포세이돈"], ["apollo", "아폴론"], ["artemis", "아르테미스"], ["hermes", "헤르메스"], ["heracles", "헤라클레스"], ["perseus", "페르세우스"], ["achilles", "아킬레우스"]],
  S: [["sunwukong", "손오공"], ["guanyu", "관우"], ["zhaoyun", "조운"], ["zhugeliang", "제갈량"], ["zhangfei", "장비"], ["nezha", "나타"], ["erlangshen", "이랑진군"], ["honggildong", "홍길동"], ["tiger", "호랑이"]],
  C: [["sejong", "세종대왕"], ["yisunshin", "이순신"], ["jangyeongsil", "장영실"], ["heojun", "허준"], ["shinsaimdang", "신사임당"], ["ganggamchan", "강감찬"], ["euljimundeok", "을지문덕"], ["yugwansun", "유관순"], ["kimhongdo", "김홍도"]],
};
export const TEAM_NAME = { H: "동화 나라", D: "그리스 신화", S: "동양 영웅", C: "우리 역사" };
export function jtOf(card) {
  if (card.r === 7 || card.r > 10) return null;
  const t = JT_TEAM[card.s][card.r < 7 ? card.r - 1 : card.r - 2];
  return t ? { id: t[0], name: t[1] } : null;
}

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

// 셀 수 있는 보석 줄: 5개까지 한 줄, 6개부터 두 줄(3+3, 4+3 …) — 요소 하나에 글자로 담아 가볍게
function gemText(sym, n) {
  if (n <= 5) return sym.repeat(n);
  const top = Math.ceil(n / 2);
  return sym.repeat(top) + "\n" + sym.repeat(n - top);
}

export function cardEl(card) {
  const sym = SUIT_SYM[card.s];
  const c = el("div", `pc face-up s-${card.s} ${isRed(card.s) ? "red" : "black"} r${card.r}`);
  c.dataset.id = card.id;
  const face = FACE[card.id];
  if (face) {
    c.classList.add("pic", ["", "", "jack", "queen", "king"][card.r - 9]);
    const frame = el("div", "frame");
    const art = el("div", "art");
    art.style.backgroundImage = `url("art/${face}.webp")`;
    frame.appendChild(art);
    c.append(frame, el("div", "deco"), el("div", "name", FACE_NAME[face]));
  } else if (card.r === 7) {
    c.classList.add("wild");
    const rb = el("div", "ribbon", "모양 바꾸기 ");
    rb.insertAdjacentHTML("beforeend", ico("sparkle"));
    c.append(el("div", "crew"), rb);
  } else {
    c.classList.add("num", "jt");
    if (card.r > 5) c.classList.add("two"); // 보석 두 줄(6·8·9·10): 이름표·그림 아래 끝을 한 줄 높이만큼 올린다
    const jt = jtOf(card);
    const art = el("div", "art");
    art.style.backgroundImage = `url("art/jt2/${jt.id}.webp")`;
    c.append(art, el("div", "jtname" + (jt.name.length >= 5 ? " long" : jt.name.length >= 4 ? " mid" : ""), jt.name), el("div", "gems" + (card.r > 5 ? " two" : card.r === 1 ? " one" : ""), gemText(sym, card.r)));
  }
  for (const corner of ["tl", "br"]) {
    const idx = el("div", "idx " + corner);
    idx.append(el("b", "", rankLabel(card.r)), el("i", "", sym));
    c.appendChild(idx);
  }
  c.setAttribute("aria-label", `${rankLabel(card.r)} ${sym}`);
  return c;
}

export function backEl() {
  const c = el("div", "pc back");
  c.appendChild(el("span", "back-logo", "원카드"));
  return c;
}
