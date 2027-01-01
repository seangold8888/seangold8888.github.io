import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, throwSticks, pathOf, legalMoves, applyThrow, applyMove, chooseMove } from './rules.js';

// 같은 시드로 실패한 판과 통계를 재현한다.
function seeded(seed) {
  return () => {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return (seed >>> 0) / 2 ** 32;
  };
}

function board(mine, theirs = [-1, -1]) {
  return { ...newGame(), pieces: [mine, theirs] };
}

function play(state, steps, index = 0) {
  return applyMove(applyThrow(state, { steps }), index);
}

test('2~4편은 각각 두 말로 시작하고 선공은 참가한 편만 가능하다', () => {
  assert.deepEqual(newGame(), newGame({ players: 2, first: 0 }));
  for (const players of [2, 3, 4]) {
    const state = newGame({ players, first: players - 1 });
    assert.equal(state.turn, players - 1);
    assert.deepEqual(state.pieces, Array(players).fill([-1, -1]));
    assert.equal(new Set(state.pieces).size, players);
    for (const first of [-1, players, 0.5, '0', null, NaN]) {
      assert.throws(() => newGame({ players, first }), RangeError);
    }
  }
  for (const players of [1, 5, 2.5, '3', null, NaN]) {
    assert.throws(() => newGame({ players }), RangeError);
  }
});

test('3편과 4편 모두 마지막 편 다음은 0번으로 돌아간다', () => {
  for (const players of [3, 4]) {
    let state = newGame({ players });
    // 잡기나 덤 없이 두 바퀴 돌도록 말을 띄워 놓는다.
    state.pieces = state.pieces.map((_, i) => [1 + 5 * i, -1]);
    for (let i = 1; i <= 2 * players; i++) {
      state = play(state, 1);
      assert.equal(state.turn, i % players);
    }
  }
});

test('모든 출발 칸에서 1~5칸 이동과 도착선 통과', () => {
  const outer = Array.from({ length: 20 }, (_, i) => i).concat(0);
  const via5 = [5, 20, 21, 22, 23, 24, 15, 16, 17, 18, 19, 0];
  const via10 = [10, 25, 26, 22, 27, 28, 0];
  for (let pos = -1; pos <= 28; pos++) {
    const road = via10.includes(pos) && pos !== 0 ? via10
      : [5, 20, 21, 23, 24].includes(pos) ? via5 : outer;
    const start = road.indexOf(Math.max(0, pos));
    for (let steps = 1; steps <= 5; steps++) {
      const expected = road.slice(start + 1, start + 1 + steps);
      if (expected.at(-1) === 0) expected.push(99);
      assert.deepEqual(pathOf(pos, steps), expected, `출발 ${pos}, ${steps}칸`);
    }
  }
  assert.deepEqual(pathOf(99, 1), []);
});

test('모서리와 중앙에서 멈췄을 때만 다음 길이 바뀐다', () => {
  assert.deepEqual(pathOf(4, 2), [5, 6]);
  assert.deepEqual(pathOf(9, 2), [10, 11]);
  assert.deepEqual(pathOf(5, 5), [20, 21, 22, 23, 24]);
  assert.deepEqual(pathOf(10, 5), [25, 26, 22, 27, 28]);
  const stopped = play(board([5, -1]), 3);
  assert.equal(stopped.pieces[0][0], 22);
  assert.deepEqual(pathOf(stopped.pieces[0][0], 4), [27, 28, 0, 99]);
  const copy = pathOf(5, 2);
  copy[0] = 99;
  assert.deepEqual(pathOf(5, 2), [20, 21]);
});

test('출발 전에는 한 말만 나오고 같은 칸에 도착하면 함께 움직인다', () => {
  const state = newGame({ first: 1 });
  assert.equal(state.turn, 1);
  assert.deepEqual(legalMoves(state, 2), [
    { pieces: [0], from: -1, path: [1, 2], to: 2, captures: [], stacks: [] },
  ]);
  const out = play(state, 2);
  assert.deepEqual(out.pieces, [[-1, -1], [2, -1]]);
  const back = play(out, 3);
  assert.deepEqual(legalMoves(back, 2)[1],
    { pieces: [1], from: -1, path: [1, 2], to: 2, captures: [], stacks: [0] });
  const stacked = play(back, 2, 1);
  assert.deepEqual(stacked.pieces[1], [2, 2]);
  const next = play(stacked, 3);
  assert.deepEqual(legalMoves(next, 2), [
    { pieces: [0, 1], from: 2, path: [3, 4], to: 4, captures: [], stacks: [] },
  ]);
  assert.deepEqual(play(next, 2).pieces[1], [4, 4]);
});

test('지나간 말은 남고 도착 칸의 상대 말은 전부 잡힌다', () => {
  const state = board([5, 5], [22, 22]);
  assert.deepEqual(play(state, 4).pieces, [[23, 23], [22, 22]]);
  assert.deepEqual(legalMoves(state, 3)[0].captures, [
    { player: 1, piece: 0 }, { player: 1, piece: 1 },
  ]);
  const caught = play(state, 3);
  assert.deepEqual(caught.pieces, [[22, 22], [-1, -1]]);
  assert.equal(caught.turn, 0);
  assert.equal(caught.bonusUsed, 1);
  assert.equal(caught.pending, null);
  assert.deepEqual(state.pieces, [[5, 5], [22, 22]]);
});

test('여러 상대가 도착 칸에 함께 있는 상태에서도 모두 잡고 덤은 한 번만 받는다', () => {
  const state = { ...newGame({ players: 4, first: 2 }), pieces: [[8, 8], [7, 8], [6, -1], [8, 12]] };
  const before = structuredClone(state);
  const captures = [
    { player: 0, piece: 0 }, { player: 0, piece: 1 },
    { player: 1, piece: 1 }, { player: 3, piece: 0 },
  ];
  assert.deepEqual(legalMoves(state, 2)[0].captures, captures);
  const caught = play(state, 2);
  assert.deepEqual(caught.lastEvent.captures, captures);
  assert.deepEqual(caught.pieces, [[-1, -1], [7, -1], [8, -1], [-1, 12]]);
  assert.equal(caught.turn, 2);
  assert.equal(caught.bonusUsed, 1);
  assert.deepEqual(state, before);
});

test('윷과 잡기가 겹쳐도 덤은 한 번, 세 번째 던진 뒤에는 교대', () => {
  const yut = play(board([1, -1], [5, 15]), 4);
  assert.deepEqual(yut.pieces, [[5, -1], [-1, 15]]);
  assert.equal(yut.turn, 0);
  assert.equal(yut.bonusUsed, 1);
  const mo = play(yut, 5);
  assert.equal(mo.turn, 0);
  assert.equal(mo.bonusUsed, 2);
  for (const steps of [1, 4, 5]) {
    const end = play(mo, steps);
    assert.equal(end.turn, 1);
    assert.equal(end.bonusUsed, 0);
    if (steps === 1) assert.deepEqual(end.pieces[1], [-1, -1]);
  }
});

test('완주한 말은 업거나 잡지 않고 두 말 모두 완주하면 즉시 종료', () => {
  const one = play(board([19, -1], [99, 12]), 1);
  assert.equal(one.winner, null);
  assert.deepEqual(one.pieces, [[99, -1], [99, 12]]);
  assert.deepEqual(legalMoves(one, 2)[0].pieces, [1]);
  const last = board([99, 28], [99, 12]);
  assert.deepEqual(legalMoves(last, 5), [
    { pieces: [1], from: 28, path: [0, 99], to: 99, captures: [], stacks: [] },
  ]);
  assert.equal(play(last, 5).winner, 0);
  const won = play({ ...board([8, 9], [22, 22]), turn: 1 }, 4);
  assert.equal(won.winner, 1);
  assert.equal(won.turn, 1);
  assert.equal(won.pending, null);
  assert.deepEqual(won.pieces[1], [99, 99]);
  assert.deepEqual(legalMoves(won, 1), []);
  assert.throws(() => applyThrow(won, { steps: 1 }));
  assert.throws(() => applyMove(won, 0));
});

test('4편에서 마지막 편도 덤 두 번 뒤에는 교대하고 완주하면 즉시 끝난다', () => {
  const state = { ...newGame({ players: 4, first: 3 }), pieces: [[99, 3], [12, 99], [1, 99], [28, 28]] };
  const won = play(state, 5);
  assert.equal(won.winner, 3);
  assert.equal(won.turn, 3);
  assert.equal(won.lastEvent.bonus, false);
  assert.deepEqual(won.lastEvent.captures, []);
  assert.deepEqual(won.pieces, [[99, 3], [12, 99], [1, 99], [99, 99]]);
  const end = play({ ...newGame({ players: 4, first: 3 }), bonusUsed: 2 }, 5);
  assert.equal(end.turn, 0);
  assert.equal(end.bonusUsed, 0);
});

test('던진 뒤 한 번만 이동하고 원본과 직렬화한 상태를 보존한다', () => {
  const state = board([3, 7], [4, 4]);
  const before = structuredClone(state);
  assert.throws(() => applyMove(state, 0));
  for (const steps of [0, 6, 1.5]) assert.throws(() => applyThrow(state, { steps }));
  const roll = throwSticks(seeded(77));
  const pending = applyThrow(state, roll);
  assert.equal(pending.pending, roll.steps);
  assert.equal(pending.lastEvent.type, 'throw');
  assert.throws(() => applyThrow(pending, roll));
  assert.throws(() => applyMove(pending, 2));
  const saved = JSON.parse(JSON.stringify(pending));
  roll.flats[0] = !roll.flats[0];
  const index = chooseMove(pending, 3, seeded(42));
  const moved = applyMove(pending, index);
  assert.equal(moved.pending, null);
  assert.equal(moved.lastEvent.type, 'move');
  assert.deepEqual(state, before);
  assert.deepEqual(pending, saved);
  assert.deepEqual(moved, applyMove(saved, index));
  assert.notEqual(pending, state);
  assert.notEqual(moved, pending);
});

test('윷가락 16가지 조합과 10만 번 던진 결과의 확률', () => {
  for (let mask = 0; mask < 16; mask++) {
    const flats = [1, 2, 4, 8].map(bit => Boolean(mask & bit));
    let i = 0;
    const roll = throwSticks(() => flats[i++] ? 0.549 : 0.55);
    const steps = flats.filter(Boolean).length || 5;
    assert.equal(i, 4);
    assert.deepEqual(roll, { flats, steps, name: ' 도개걸윷모'[steps] });
  }
  const rng = seeded(20270101);
  const counts = [0, 0, 0, 0, 0, 0];
  const expected = [0, 0.200475, 0.3675375, 0.299475, 0.09150625, 0.04100625];
  for (let i = 0; i < 100_000; i++) counts[throwSticks(rng).steps]++;
  for (let n = 1; n <= 5; n++) assert.ok(Math.abs(counts[n] / 100_000 - expected[n]) < 0.005);
  console.log('10만 번 던진 도·개·걸·윷·모 횟수', counts.slice(1));
});

test('1단계의 무작위 선택과 2단계의 잡기·완주·업기·지름길 우선', () => {
  const pending = applyThrow(board([2, 7], [8, 99]), { steps: 1 });
  const random = [0.499, 0.1];
  const tactical = [0.5, 0.1];
  assert.equal(chooseMove(pending, 1, () => random.shift()), 0);
  assert.equal(chooseMove(pending, 1, () => tactical.shift()), 1);
  assert.equal(chooseMove(pending, 2, () => 0), 1);
  for (const mine of [[2, 19], [7, 6], [2, 4], [2, 9], [2, 21]]) {
    assert.equal(chooseMove(applyThrow(board(mine), { steps: 1 }), 2, () => 0), 1);
  }
});

test('3단계는 상대가 잡으러 올 경로와 각 걸음의 확률을 비교한다', () => {
  // 7을 8로 옮기면 도보다 흔한 개에 잡힌다.
  const outer = applyThrow(board([7, 13], [6, 99]), { steps: 1 });
  assert.equal(chooseMove(outer, 3, () => 0), 1);
  // 5의 상대는 개로 21, 윷으로 23에 온다.
  const diagonal = applyThrow(board([21, 14], [5, 99]), { steps: 2 });
  assert.equal(chooseMove(diagonal, 3, () => 0.9), 0);
});

test('4편에서 지름길보다 잡기를 우선하고 차례가 먼 상대의 위협도 살핀다', () => {
  const state = newGame({ players: 4, first: 2 });
  const attack = applyThrow({ ...state, pieces: [[25, 99], [26, 99], [9, 7], [8, 99]] }, { steps: 1 });
  for (const level of [1, 2, 3]) assert.equal(chooseMove(attack, level, () => 0.5), 1);
  // 1편만 27에서 6으로 바꾸면 2편의 7번 칸을 노릴 수 있다.
  for (const [pos, expected] of [[27, 0], [6, 1]]) {
    const guard = applyThrow({ ...state, pieces: [[25, 99], [pos, 99], [7, 13], [26, 99]] }, { steps: 1 });
    assert.equal(chooseMove(guard, 3, () => assert.fail('동점이 아닌데 난수를 사용함')), expected);
  }
});

function checkOwnership(pieces) {
  const owners = [];
  for (let player = 0; player < pieces.length; player++) {
    for (const pos of pieces[player]) {
      if (pos === -1 || pos === 99) continue;
      assert.ok(owners[pos] === undefined || owners[pos] === player);
      owners[pos] = player;
    }
  }
}

function simulate(players, games, ai = false) {
  const dice = seeded(123456);
  const choices = seeded(789012);
  let throws = 0;
  const wins = Array(players).fill(0);
  for (let game = 0; game < games; game++) {
    let state = newGame({ players, first: game % players });
    for (let n = 0; state.winner === null && n < 1000; n++) {
      state = applyThrow(state, throwSticks(dice));
      const index = ai ? chooseMove(state, state.turn === 0 ? 3 : 1, choices)
        : Math.floor(choices() * legalMoves(state).length);
      state = applyMove(state, index);
      checkOwnership(state.pieces);
      throws++;
    }
    assert.notEqual(state.winner, null, `${game + 1}번째 판이 끝나지 않음`);
    assert.deepEqual(state.pieces[state.winner], [99, 99]);
    wins[state.winner]++;
  }
  return { throws, wins };
}

test('무작위 2만 판 모두 완주', () => {
  const { throws } = simulate(2, 20_000);
  console.log(`무작위 20,000판 평균 던지기 ${(throws / 20_000).toFixed(4)}회`);
});

test('4편 무작위 5,000판 모두 완주하고 매 수 한 칸에는 한 편만 있다', () => {
  const { throws, wins } = simulate(4, 5_000);
  const rates = wins.map((count, i) => `${i}편 ${(count / 50).toFixed(2)}%`);
  console.log(`4편 무작위 5,000판 평균 던지기 ${(throws / 5_000).toFixed(4)}회, 승률 ${rates.join(', ')}`);
});

test('3단계 대 1단계 각 1만 판씩 선공 시 3단계 승률 62% 이상', () => {
  const { wins } = simulate(2, 20_000, true);
  const rate = wins[0] / 20_000;
  console.log(`3단계 대 1단계 승률 ${(rate * 100).toFixed(3)}% (${wins[0]}/20000)`);
  assert.ok(rate >= 0.62);
});
