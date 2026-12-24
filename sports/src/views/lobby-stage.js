// 셸 뒤 경기장 장면(경기장·종목 카드·차례·결과·시상식 화면 뒤): 청군은 왼쪽, 백군은 오른쪽에 서서 응원한다.
// focus(id) = 그 아이가 앞으로 나와 크게(차례 넘기기), cheer(team) = 그 편이 폴짝(점수·우승).
import { createStage } from "../render/stage.js?v=1";
import { createActor, loadKidSprites, loadImage } from "../render/sprites.js?v=1";
import { loadAtlas } from "../render/pose-card.js?v=1";
import { kidById } from "../kids.js?v=1";

const H = 250;

export function createLobby(root) {
  const st = createStage(root, { eventId: "lobby" });
  let kids = [], focusId = null, cheerTeam = null, cheerT = 0, empty = false, topPx = 0, headY = null, boxes = null;
  const actors = new Map();
  function actorFor(id) {
    // 체육복 그림(운동회 아틀라스): 가만히 = 응원 첫 프레임 + 숨쉬기, 응원 = 축구 응원 되풀이(공·방망이 없는 동작)
    if (!actors.has(id)) {
      actors.set(id, null);
      Promise.all([loadKidSprites(id, []), loadAtlas(id, "cheer"), loadAtlas(id, "shoot-cheer")]).then(([s, ch, sc]) => {
        if (ch) s.atlases.cheer = ch;
        if (sc) s.atlases.calm = sc; else if (ch) s.atlases.calm = ch;
        actors.set(id, createActor(s));
      });
    }
    return actors.get(id);
  }
  const cloth = {};          // 청군·백군 깃발 그림. undefined = 받는 중, null = 못 받음(색 네모로)
  for (const t of ["blue", "white"]) loadImage(new URL(`../../art/flag/${t}.webp?v=1`, import.meta.url).href).then(im => { cloth[t] = im; });
  function flag(g, x, team, color, ink, dir = 1, k = 1, cw = 0) {          // dir -1 = 천이 왼쪽으로 · k = 전체 크기 · cw = 천 너비 한도(world, 0 = 그림 그대로)
    const im = cloth[team];
    if (im) {                // 깃대는 그대로, 천은 깃대 쪽을 붙인 채 끝만 위아래로 살짝
      const s = 392 / im.height, px = 30, tw = Math.min((im.width - px) * s, cw ? cw / k : 1e4), w0 = px * s, top = -392 + 6;
      g.save(); g.translate(x, 0); g.scale(dir * k, k); g.drawImage(im, 0, 0, px, im.height, -16 * s, top, w0, 392);
      g.translate(w0 - 16 * s, top); g.transform(1, Math.sin(st.t * 2.6 + x) * 0.035, 0, 1, 0, 0);
      g.drawImage(im, px, 0, im.width - px, im.height, 0, 0, tw, 392); g.restore(); return;
    }
    if (im === undefined && st.t < 3) return;
    g.fillStyle = "#6b6f80"; g.fillRect(x - 3, -360, 6, 360);
    const w = Math.sin(st.t * 4 + x) * 10;
    g.fillStyle = color; g.strokeStyle = ink; g.lineWidth = 3;
    g.beginPath(); g.moveTo(x + 3, -356); g.quadraticCurveTo(x + 60, -350 + w, x + 120, -340); g.lineTo(x + 120, -268); g.quadraticCurveTo(x + 60, -278 + w, x + 3, -284); g.closePath(); g.fill(); g.stroke();
  }
  return {
    setPlayers(players) { kids = players.map(p => ({ ...p })); kids.forEach(p => actorFor(p.id)); },
    focus(id) { focusId = id; empty = false; },
    empty() { focusId = null; empty = true; },          // 아이 없이 관중만(시상식: 아이는 시상대 위에)
    cheer(team = "all", sec = 2.5) { cheerTeam = team; cheerT = sec; st.cheerUp(1.2); },
    // 위쪽 카드(결과·사촌 차례) 아래 끝(화면 px, 여유 포함). 앞에 나온 아이는 폴짝 뛴 꼭대기도 이 아래에 있게 키를 맞춘다. 0 = 제한 없음
    setTop(px) { topPx = px || 0; },
    boxes: () => boxes,           // 세로 폰 배치: { poles: [x, x], kids: [{ id, x, w, y }] } 화면 px(검증용). 넓은 화면은 null
    headPx: () => headY,          // 앞에 나온 아이 그림 칸의 위 끝(화면 px, 검증용)
    frame(dt) {
      cheerT = Math.max(0, cheerT - dt);
      const v = st.view();
      st.fit(1100); st.setKidHeight(H);
      st.lookAt(0, -(v.h / 2) + 70, 1);     // 땅이 화면 아래쪽에 오게
      st.begin(dt);
      const blue = kids.filter(k => k.team === "blue"), white = kids.filter(k => k.team === "white");
      const edge = Math.min(v.w / 2 - 140, 760);
      // 세로 화면(좁음): 깃대는 화면 양끝에서 천을 안쪽으로, 아이는 작게 그 사이에 떨어져 선다(겹침·깃대가 몸을 뚫는 것 막기).
      // room = 위쪽 카드·단추 아래 ~ 땅(world). 깃발도 이 안에 들어오게 줄인다
      const tight = edge < 120, half = v.w / 2, pole = tight ? half - 26 : edge + 60;
      const room = tight && topPx > 0 ? Math.max(80, (st.toPx(0, 0).y - topPx) / v.s) : 1e4, fk = Math.min(1, room / 392), cw = tight ? v.w * 0.3 : 0;
      boxes = tight && !empty ? { poles: [-pole, pole].map(x => st.toPx(x, 0).x), kids: [] } : null;
      if (!empty) st.add({ z: -3, draw: g => { flag(g, -pole, "blue", "#2f6bff", "#1a3fb0", 1, fk, cw); flag(g, pole, "white", "#ffffff", "#30364f", tight ? -1 : 1, fk, cw); } });
      const place = (list, side) => list.forEach((k, i) => {
        const a = actors.get(k.id); if (!a) return;
        const focused = focusId === k.id;
        const x = focused ? 0 : side * (tight ? half - (focusId ? 60 : 88) : edge - i * 150);
        let h = (focused ? H * 1.5 : tight ? H * (focusId ? 0.52 : 0.66) : H) * ((kidById(k.id) || {}).scale || 1);
        if (focused && topPx > 0) {          // 그림 한 칸의 위 끝(가장 높이 뛴 자세 포함)이 카드 아래로
          const at = a.atlas("cheer") || a.atlas("calm"), tall = at ? (at.anchor ? at.anchor.y : at.frames[0].h) / (at.height || at.frames[0].h) : 1.1;
          h = Math.min(h, Math.max(120, (st.toPx(0, 0).y - topPx) / (v.s * tall)));
          headY = st.toPx(0, -h * tall).y;
        }
        if (tight && focused) {          // 벌린 팔이 깃대를 넘지 않게
          const at = a.atlas("cheer"), ax = at && at.anchor ? at.anchor.x : 0;
          if (ax) h = Math.min(h, (pole - 6) * (at.height || 390) / Math.max(...at.frames.map(f => Math.max(ax, f.w - ax))));
        }
        if (tight && !focused) h = Math.min(h, room / 1.1);          // 가장 높이 뛴 자세도 단추 아래
        if (boxes) { const r = st.rectPx(x - h * 0.24, -h * 1.08, x + h * 0.24, 0); boxes.kids.push({ id: k.id, x: r.x, w: r.w, y: r.y }); }
        const cheering = (cheerT > 0 && (cheerTeam === "all" || cheerTeam === k.team)) || focused;
        let sq = null;
        if (cheering && a.hasAtlas("cheer")) a.play("cheer");
        else if (a.hasAtlas("calm")) { a.scrubFrame("calm", 0); const b = Math.sin(st.t * 2.6 + side); sq = { x: 1 - b * 0.01, y: 1 + b * 0.014 }; }
        else a.play(cheering ? "cheer" : "idle");
        a.update(dt);
        st.add({ z: focused ? 5 : i, draw: g => a.draw(g, x, 0, h, { flip: side > 0, ground: 0, alpha: k.cpu ? 0.92 : 1, squash: sq }) });
      });
      if (!empty) { place(blue, -1); place(white, 1); }
      if (Math.random() < 0.02) st.cheerUp(0.4);
      st.flush(dt);
    },
    destroy() { st.destroy(); },
  };
}
