// 12-22 대표님 "강아지를 키우면 ... 게임에서도 반영이 되어야": in Top Pups and Pizza Defenders the kid's pup plays at its
// real growth stage (baby, junior, grown) and each stage earned by sums brings one more use of its own trick.
// Tricks work by themselves and never skip a sum. A pup that was never adopted looks grown and has no trick.
// Pizza Parade keeps its own copy of these rules in game.js.
(() => {
"use strict";
const ID = ["olive", "dough", "roni", "cheddar"], NAME = { Olive: "올리브", Dough: "도우", Roni: "로니", Cheddar: "체다" };
const TRICK = {
  pups: [["Second chance", "한 번 더 기회"], ["Hit blocker", "대신 막아주기"], ["Boss nip", "대장 앙 물기"], ["Bring friends", "친구 데려오기"]],
  "time-defenders": [["Second chance", "한 번 더 기회"], ["Goblin blocker", "도깨비 막아주기"], ["Boss nip", "대장 앙 물기"], ["Gem gift", "보석 선물"]]
};
const STAGE = [["", ""], ["a Junior", "어린이"], ["all grown up", "다 큰 강아지"]];
const ko = () => document.documentElement.lang === "ko", say = pair => pair[ko() ? 1 : 0];
let run = null;
// Same look as the card in Pizza Parade (quest.css), which Top Pups does not load.
const css = document.createElement("style");
css.textContent = `body #over #overText #grewUp{display:flex;align-items:center;gap:10px;width:max-content;max-width:100%;box-sizing:border-box;margin:0 auto 8px;padding:5px 18px 5px 8px;border-radius:18px;background:#fff3c9;border:2px solid #e0a44c;text-align:left}
body #over #overText #grewUp img{flex:none;width:64px;height:64px;object-fit:contain;margin:0}
body #over #overText #grewUp b{display:block;font:750 20px/1.2 system-ui,sans-serif;color:#2a1c05}
body #over #overText #grewUp small{display:block;font:700 16px/1.3 system-ui,sans-serif;color:#5a3a14}`;
document.head.append(css);
const view = id => { try { return window.ZGrowth.view(id); } catch (e) { return null; } };
const stage = id => run && run.id === id ? run.stage : view(id)?.stage ?? -1;
const name = id => { const n = view(id)?.name || ""; return ko() && NAME[n] || n; };
const trick = () => say(TRICK[run.game][run.id]);

window.ZGrow = {
  stage, name,
  start(game, id) {
    window.ZGrowth?.refresh?.();
    const st = ID[id] ? view(id)?.stage ?? -1 : -1;
    run = { game, id, from: st, stage: st, left: Math.max(0, st) };
    return run;
  },
  has: id => !!run && run.id === id && run.left > 0,
  left: id => run && run.id === id ? run.left : 0,
  use(id) { if (!this.has(id)) return false; run.left--; return true; },
  // true once, when the pup reached the next stage during this run
  grew() {
    if (!run || run.stage < 0 || run.stage > 1) return false;
    window.ZGrowth?.refresh?.();
    const st = view(run.id)?.stage ?? -1; if (st <= run.stage) return false;
    run.left += st - run.stage; run.stage = st; return true;
  },
  line: text => name(run.id) + ": " + text,
  hello() {
    if (!run || run.stage < 0) return "";
    if (!run.stage) return ko() ? this.line("자라면 " + trick() + "!") : name(run.id) + ": " + trick() + " when I grow!";
    return this.line(trick() + " ×" + run.left);
  },
  news: () => ko() ? name(run.id) + ": 나 " + STAGE[run.stage][1] + " 됐어!" : name(run.id) + " is " + STAGE[run.stage][0] + "!",
  // the pup grew during this run: a card at the top of the end screen
  card(box) {
    document.getElementById("grewUp")?.remove();
    if (!box || !run || run.from < 0 || run.stage <= run.from) return;
    const el = document.createElement("div"), im = document.createElement("img"), tx = document.createElement("span"),
      b = document.createElement("b"), sm = document.createElement("small");
    el.id = "grewUp"; im.alt = ""; im.onerror = () => im.remove();
    im.src = run.stage === 1 ? "../village/mypup/" + ID[run.id] + "_junior_happy.webp" : "../village/" + ["olive_sit", "dough_wag", "roni_nip", "cheddar_sit"][run.id] + ".webp";
    b.textContent = this.news(); sm.textContent = trick() + " ×" + run.stage;
    tx.append(b, sm); el.append(im, tx); box.prepend(el);
  }
};
})();
