const FLAT = 0.55;
const ROUND = 1 - FLAT;
const NAMES = ['', '도', '개', '걸', '윷', '모'];
const SHORTCUT = { 5: 20, 10: 25, 22: 27 };
const NEXT = { 19: 0, 24: 15, 26: 22, 28: 0 };

export function throwSticks(rng) {
  const flats = [0, 1, 2, 3].map(() => rng() < FLAT);
  const steps = flats.filter(Boolean).length || 5;
  return { flats, steps, name: NAMES[steps] };
}

export function newGame({ first = 0, players = 2 } = {}) {
  if (!Number.isInteger(players) || players < 2 || players > 4) throw new RangeError('편 수는 2~4여야 합니다.');
  if (!Number.isInteger(first) || first < 0 || first >= players) throw new RangeError('잘못된 선공 번호입니다.');
  return {
    turn: first, pieces: Array.from({ length: players }, () => [-1, -1]), pending: null,
    bonusUsed: 0, winner: null, lastEvent: null,
  };
}

// 출발 칸마다 도착선까지의 길을 한 번만 구해 이동과 위험 계산에 함께 쓴다.
const ROUTES = Array.from({ length: 29 }, (_, pos) => {
  const route = [];
  let prev = null;
  do {
    let next = NEXT[pos] ?? pos + 1;
    if (prev === null) next = SHORTCUT[pos] ?? next;
    // 중앙을 통과할 때는 들어온 대각선을 유지한다.
    if (pos === 22 && prev === 26) next = 27;
    prev = pos;
    pos = next;
    route.push(pos);
  } while (pos !== 0);
  return route;
});

export function pathOf(pos, steps) {
  if (pos === 99) return [];
  const path = ROUTES[Math.max(0, pos)].slice(0, steps);
  if (path.at(-1) === 0) path.push(99);
  return path;
}

export function legalMoves(state, steps = state.pending) {
  if (state.winner != null || !Number.isInteger(steps) || steps < 1 || steps > 5) return [];
  const mine = state.pieces[state.turn];
  const moves = [];
  for (let i = 0; i < 2; i++) {
    const from = mine[i];
    if (from === 99 || (i === 1 && from === mine[0])) continue;
    const pieces = from !== -1 && from === mine[1 - i] ? [0, 1] : [i];
    const path = pathOf(from, steps);
    const to = path.at(-1);
    const captures = [];
    if (to !== 99) {
      for (let player = 0; player < state.pieces.length; player++) {
        if (player === state.turn) continue;
        for (let piece = 0; piece < 2; piece++) {
          if (state.pieces[player][piece] === to) captures.push({ player, piece });
        }
      }
    }
    const stacks = to !== 99 && mine[1 - i] === to ? [1 - i] : [];
    moves.push({ pieces, from, path, to, captures, stacks });
  }
  return moves;
}

export function applyThrow(state, { steps, flats }) {
  if (state.winner !== null || state.pending !== null) throw new Error('던질 차례가 아닙니다.');
  if (!Number.isInteger(steps) || steps < 1 || steps > 5) throw new RangeError('잘못된 걸음 수');
  const lastEvent = {
    type: 'throw', player: state.turn, steps, name: NAMES[steps], flats: flats?.slice() ?? null,
  };
  return { ...state, pending: steps, lastEvent };
}

function movedPieces({ pieces, turn }, move) {
  const next = pieces.map(side => side.slice());
  for (const i of move.pieces) next[turn][i] = move.to;
  for (const { player, piece } of move.captures) next[player][piece] = -1;
  return next;
}

function earnsBonus({ pending, bonusUsed }, move) {
  return bonusUsed < 2 && (pending >= 4 || move.captures.length > 0);
}

export function applyMove(state, moveIndex) {
  const move = legalMoves(state)[moveIndex];
  if (!move) throw new RangeError('옮길 수 없는 수입니다.');
  const { turn, pending, bonusUsed } = state;
  const pieces = movedPieces(state, move);
  const won = pieces[turn].every(pos => pos === 99);
  const bonus = !won && earnsBonus(state, move);
  return {
    turn: won || bonus ? turn : (turn + 1) % pieces.length, pieces, pending: null,
    bonusUsed: bonus ? bonusUsed + 1 : 0, winner: won ? turn : null,
    lastEvent: { type: 'move', player: turn, steps: pending, ...move, bonus },
  };
}

// 도부터 모까지의 확률. 모는 납작한 면이 하나도 없는 경우다.
const PROB = [0, 4 * FLAT * ROUND ** 3, 6 * FLAT ** 2 * ROUND ** 2,
  4 * FLAT ** 3 * ROUND, FLAT ** 4, ROUND ** 4];

// 상대가 없을 때 두 말을 모두 들이기까지 필요한 평균 던지기 수.
// 모든 수가 전진하므로 업기와 지름길을 포함해 각 위치 쌍을 한 번씩만 계산한다.
function buildRemaining() {
  const table = { 99: { 99: 0 } };
  function count(side) {
    const [a, b] = side;
    if (table[a]?.[b] != null) return table[a][b];
    const solo = { pieces: [side], turn: 0 };
    let total = 1;
    for (let steps = 1; steps <= 5; steps++) {
      const costs = legalMoves(solo, steps).map(move => count(movedPieces(solo, move)[0]));
      total += PROB[steps] * Math.min(...costs);
    }
    (table[a] ??= {})[b] = total;
    (table[b] ??= {})[a] = total;
    return total;
  }
  count([-1, -1]);
  return table;
}
const REMAINING = buildRemaining();

function captureValue(attackers, [a, b], canBonus = true) {
  let value = 0;
  for (let steps = 1; steps <= 5; steps++) {
    // 한 번에 한 수만 두므로 같은 결과로 잡을 수 있는 말 중 최대 손실만 센다.
    let best = 0;
    for (const pos of attackers) {
      if (pos === 99) continue;
      const to = ROUTES[Math.max(0, pos)][steps - 1];
      if (to !== a && to !== b) continue;
      const loss = REMAINING[to === a ? -1 : a][to === b ? -1 : b] - REMAINING[a][b];
      // 윷·모는 잡지 않아도 덤을 받는다.
      best = Math.max(best, loss + (canBonus && steps < 4 ? 1 : 0));
    }
    value += PROB[steps] * best;
  }
  return value;
}

function strategicScore(state, move) {
  const after = movedPieces(state, move);
  const mine = after[state.turn];
  const bonus = earnsBonus(state, move);
  let score = (bonus ? 1 : 0) - REMAINING[mine[0]][mine[1]];
  for (let player = 0; player < after.length; player++) {
    if (player === state.turn) continue;
    const other = after[player];
    // 덤 없이 차례를 넘기면 상대가 먼저 움직이므로 내 잡기 기회는 절반만 반영한다.
    const attack = captureValue(mine, other, !bonus || state.bonusUsed === 0);
    score += (REMAINING[other[0]][other[1]] + (bonus ? attack : attack / 2)) / (after.length - 1);
    if (!bonus) score -= captureValue(other, mine);
  }
  return score;
}

export function chooseMove(state, level, rng) {
  const moves = legalMoves(state);
  if (moves.length < 2) return moves.length - 1;
  if (level === 1 && rng() < 0.5) return Math.floor(rng() * moves.length);
  const scores = moves.map(move => {
    if (level === 3) return strategicScore(state, move);
    return 20 * move.captures.length + (move.to === 99 ? 12 : 0)
      + 6 * move.stacks.length + (SHORTCUT[move.to] ? 5 : 0);
  });
  if (scores[0] === scores[1]) return Math.floor(rng() * 2);
  return scores[0] > scores[1] ? 0 : 1;
}
