const { test } = require('node:test');
const assert = require('node:assert/strict');
const { harness } = require('./harness.cjs');
const flat = value => Array.from(value);

// A hand-placed board: nine mines across the top row, and one at bottom-right.
function fixture(api) {
  const game = api.createMineGame('easy');
  game.mines = Array.from({ length: 81 }, (_, i) => i < 9 || i === 80);
  game.planted = true; game.first = 40; game.status = 'playing';
  return game;
}

test('each difficulty opens its own board with a safe first neighborhood and the configured mine count', async () => {
  const h = harness();
  const api = h.load('utils/minesweeper.js');
  for (const [level, size, count, center] of [['easy', 9, 10, 40], ['medium', 12, 24, 78], ['hard', 16, 50, 136]]) {
    for (const index of [0, center, size * size - 1]) {
      const game = api.createMineGame(level);
      assert.equal(game.rows, size);
      assert.equal(game.cols, size);
      assert.equal(game.mines.length, size * size);
      assert.equal(game.planted, false);
      assert.equal(game.mines.some(Boolean), false);
      api.revealCell(game, index, () => .25);
      assert.equal(game.mines.filter(Boolean).length, count);
      const row = Math.floor(index / size), col = index % size;
      for (let r = Math.max(0, row - 1); r <= Math.min(size - 1, row + 1); r++) {
        for (let c = Math.max(0, col - 1); c <= Math.min(size - 1, col + 1); c++) assert.equal(game.mines[r * size + c], false);
      }
      assert.equal(game.revealed[index], true);
      assert.notEqual(game.status, 'lost');
      const restored = api.restoreMineGame(JSON.parse(JSON.stringify(game)));
      assert.equal(restored.rows, size);
      assert.equal(restored.cols, size);
      assert.deepEqual(flat(restored.revealed), flat(game.revealed));
    }
  }
  await h.close();
});

test('neighbor counts do not wrap rows and reveal a zero region without opening flags', async () => {
  const h = harness();
  const api = h.load('utils/minesweeper.js');
  assert.deepEqual(flat(api.getNeighbors(0)), [1, 9, 10]);
  assert.deepEqual(flat(api.getNeighbors(8)), [7, 16, 17]);
  assert.deepEqual(flat(api.getNeighbors(80)), [70, 71, 79]);
  const game = fixture(api);
  assert.equal(api.countAdjacent(game, 9), 2);
  assert.equal(api.countAdjacent(game, 10), 3);
  assert.equal(api.countAdjacent(game, 71), 1);
  api.toggleFlag(game, 40);
  api.revealCell(game, 39);
  assert.equal(game.revealed[40], false);
  assert.equal(game.revealed[10], true);
  assert.equal(game.revealed[79], true);
  assert.equal(game.revealed[80], false);
  assert.equal(game.status, 'playing');
  api.toggleFlag(game, 40);
  api.revealCell(game, 40);
  assert.equal(game.status, 'won');
  await h.close();
});

test('flags block reveals, can be removed before planting, and cannot exceed the available count', async () => {
  const h = harness();
  const api = h.load('utils/minesweeper.js');
  const game = api.createMineGame('easy');
  for (let i = 0; i < 10; i++) assert.equal(api.toggleFlag(game, i), true);
  assert.equal(api.toggleFlag(game, 10), false);
  assert.equal(api.revealCell(game, 0), false);
  assert.equal(game.planted, false);
  assert.equal(api.toggleFlag(game, 0), true);
  assert.equal(api.revealCell(game, 0, () => .75), true);
  assert.equal(api.toggleFlag(game, 0), false);
  assert.equal(game.flags[0], false);
  for (const index of [-1, 81, NaN, 1.5]) {
    assert.equal(api.toggleFlag(game, index), false);
    assert.equal(api.revealCell(game, index), false);
  }
  await h.close();
});

test('quick opening requires the matching flag count, and wrong flags can detonate a mine', async () => {
  const h = harness();
  const api = h.load('utils/minesweeper.js');
  const game = fixture(api);
  api.revealCell(game, 10);
  assert.equal(api.revealCell(game, 10), false);
  for (const index of [0, 1, 2]) api.toggleFlag(game, index);
  assert.equal(api.revealCell(game, 10), true);
  assert.equal(game.revealed[9], true);
  assert.equal(game.revealed[11], true);
  assert.equal(game.status, 'won');
  const wrong = fixture(api);
  api.revealCell(wrong, 10);
  for (const index of [0, 1, 9]) api.toggleFlag(wrong, index);
  api.revealCell(wrong, 10);
  assert.equal(wrong.status, 'lost');
  assert.equal(wrong.exploded, 2);
  assert.equal(wrong.revealed[2], true);
  await h.close();
});

test('a direct mine ends the game, while victory needs all safe cells rather than all flags', async () => {
  const h = harness();
  const api = h.load('utils/minesweeper.js');
  const game = fixture(api);
  for (const index of [0, 1, 2, 3, 4, 5, 6, 7, 8, 80]) api.toggleFlag(game, index);
  assert.equal(game.status, 'playing');
  api.toggleFlag(game, 0);
  api.revealCell(game, 0);
  assert.equal(game.status, 'lost');
  const before = JSON.stringify(game);
  assert.equal(api.revealCell(game, 40), false);
  assert.equal(api.toggleFlag(game, 40), false);
  assert.equal(JSON.stringify(game), before);
  await h.close();
});

test('restoring validates mines and first-click safety, and derives terminal status from the board', async () => {
  const h = harness();
  const api = h.load('utils/minesweeper.js');
  const game = fixture(api);
  api.toggleFlag(game, 0);
  api.revealCell(game, 10);
  const saved = JSON.parse(JSON.stringify(game));
  saved.status = 'won';
  const restored = api.restoreMineGame(saved);
  assert.equal(restored.status, 'playing');
  assert.equal(restored.flags[0], true);
  assert.equal(restored.revealed[10], true);
  for (const bad of [null, 'broken', { ...saved, mines: [] }, { ...saved, first: 0 },
    { ...saved, mines: Array(81).fill(false) }, { ...saved, revealed: Array(81).fill(true) }]) {
    assert.equal(api.restoreMineGame(bad), null);
  }
  const lost = fixture(api);
  api.revealCell(lost, 80);
  assert.equal(api.restoreMineGame(lost).status, 'lost');
  const won = fixture(api);
  api.revealCell(won, 40);
  assert.equal(api.restoreMineGame(won).status, 'won');
  assert.equal(api.restoreMineGame(api.createMineGame('hard')).status, 'ready');
  await h.close();
});

test('page supports tap modes, and a long press flags once without an accidental trailing reveal', async () => {
  const h = harness();
  const { state: s } = h.component('pages/minesweeper/index.vue');
  s.beginGame('easy');
  s.setMode('flag'); s.onCellTap(40);
  assert.equal(s.game.value.flags[40], true);
  assert.equal(s.game.value.planted, false);
  s.setMode('reveal'); s.onCellTap(40);
  assert.equal(s.game.value.planted, false);
  s.onCellTouchStart(40); s.onCellLongPress(40); s.onCellTap(40);
  assert.equal(s.game.value.flags[40], false);
  assert.equal(s.game.value.planted, false);
  s.onCellTouchStart(40); s.onCellTap(40);
  assert.equal(s.game.value.planted, true);
  assert.equal(s.game.value.revealed[40], true);
  // Use a hand-placed hidden mine: a random center flood can already open corner 0.
  s.game.value = fixture(h.load('utils/minesweeper.js'));
  s.onCellLongPress(0); s.onCellTap(0);
  assert.equal(s.game.value.flags[0], true);
  assert.equal(s.game.value.revealed[0], false);
  assert.equal(h.timers.size, 0);
  await h.close();
});

test('a saved board resumes with its mode, and only confirming replacement changes its progress and dimensions', async () => {
  const h = harness();
  const { state: s } = h.component('pages/minesweeper/index.vue');
  assert.equal(s.game.value, null);
  s.requestGame('medium');
  s.setMode('flag'); s.onCellTap(0);
  const saved = h.read('minesweeper');
  s.selectDifficulty('hard');
  assert.equal(s.pendingDifficulty.value, 'hard');
  assert.equal(s.chosenDifficulty.value, 'medium');
  s.cancelNewGame();
  assert.equal(s.pendingDifficulty.value, null);
  assert.equal(s.game.value.difficulty, 'medium');
  assert.equal(s.game.value.cols, 12);
  assert.deepEqual(h.read('minesweeper'), saved);
  s.requestGame('medium');
  assert.equal(s.pendingDifficulty.value, 'medium');
  s.cancelNewGame();
  assert.equal(s.game.value.flags[0], true);
  await h.close();
  const reopened = harness({ minesweeper: saved });
  const { state: restored } = reopened.component('pages/minesweeper/index.vue');
  assert.equal(restored.mode.value, 'flag');
  assert.deepEqual(flat(restored.game.value.flags), flat(saved.game.flags));
  restored.requestGame('hard');
  assert.equal(restored.game.value.cols, 12);
  restored.confirmNewGame();
  assert.equal(restored.pendingDifficulty.value, null);
  assert.equal(restored.game.value.difficulty, 'hard');
  assert.equal(restored.game.value.cols, 16);
  assert.equal(restored.game.value.mineCount, 50);
  assert.equal(restored.game.value.planted, false);
  assert.equal(restored.mode.value, 'reveal');
  assert.equal(reopened.read('minesweeper').game.cols, 16);
  await reopened.close();
});

test('an already opened number can quickly open neighbors in flag mode too', async () => {
  const h = harness();
  const api = h.load('utils/minesweeper.js');
  const { state: s } = h.component('pages/minesweeper/index.vue');
  s.game.value = fixture(api);
  api.revealCell(s.game.value, 10);
  for (const index of [0, 1, 2]) api.toggleFlag(s.game.value, index);
  s.setMode('flag');
  s.onCellTap(10);
  assert.equal(s.game.value.revealed[9], true);
  assert.equal(s.game.value.revealed[11], true);
  assert.equal(s.game.value.status, 'won');
  assert.equal(h.read('minesweeper').game.status, 'won');
  await h.close();
});


test('large boards use their own edges for flags, number counts and quick opening', async () => {
  const h = harness();
  const api = h.load('utils/minesweeper.js');
  assert.deepEqual(flat(api.getNeighbors(15, 16, 16)), [14, 30, 31]);
  assert.deepEqual(flat(api.getNeighbors(255, 16, 16)), [238, 239, 254]);
  const game = api.createMineGame('hard');
  assert.equal(api.toggleFlag(game, 255), true);
  assert.equal(api.revealCell(game, 255), false);
  assert.equal(api.toggleFlag(game, 255), true);
  game.mines = Array.from({ length: 256 }, (_, i) => i < 48 || i === 254 || i === 255);
  game.planted = true; game.first = 136; game.status = 'playing';
  assert.equal(api.countAdjacent(game, 49), 3);
  assert.equal(api.countAdjacent(game, 239), 2);
  api.revealCell(game, 49);
  for (const index of [32, 33, 34]) api.toggleFlag(game, index);
  assert.equal(api.revealCell(game, 49), true);
  assert.equal(game.revealed[48], true);
  assert.equal(game.revealed[50], true);
  assert.equal(game.revealed[253], true);
  assert.equal(game.status, 'won');
  for (const index of [-1, 256, NaN, 2.5]) assert.equal(api.toggleFlag(api.createMineGame('hard'), index), false);
  await h.close();
});

test('legacy 9 by 9 saves retain progress and mine counts, while the next game adopts current dimensions', async () => {
  for (const [difficulty, count] of [['medium', 15], ['hard', 20]]) {
    const legacy = { difficulty, mineCount: count, planted: true, first: 40, exploded: -1, status: 'playing',
      mines: Array.from({ length: 81 }, (_, i) => i < count),
      revealed: Array.from({ length: 81 }, (_, i) => i === 40), flags: Array.from({ length: 81 }, (_, i) => i === 0) };
    const h = harness({ minesweeper: { version: 1, game: legacy, mode: 'flag' } });
    const api = h.load('utils/minesweeper.js');
    const { state: s } = h.component('pages/minesweeper/index.vue');
    assert.equal(s.game.value.rows, 9);
    assert.equal(s.game.value.cols, 9);
    assert.equal(s.game.value.mineCount, count);
    assert.deepEqual(flat(s.game.value.mines), legacy.mines);
    assert.equal(s.game.value.revealed[40], true);
    assert.equal(s.mode.value, 'flag');
    s.onCellTap(1);
    const persisted = h.read('minesweeper');
    assert.equal(api.restoreMineGame(persisted.game).flags[1], true);
    s.requestGame(difficulty); s.cancelNewGame();
    assert.equal(s.game.value.cols, 9);
    s.requestGame(difficulty); s.confirmNewGame();
    assert.equal(s.game.value.cols, difficulty === 'medium' ? 12 : 16);
    await h.close();
  }
});

test('restoring rejects partial, oversized, fractional, mismatched or unknown board dimensions', async () => {
  const h = harness();
  const api = h.load('utils/minesweeper.js');
  const game = api.createMineGame('medium');
  for (const patch of [{ rows: 9 }, { cols: 9 }, { rows: undefined }, { rows: 12.5 }, { cols: '12' },
    { rows: 0 }, { cols: 1000000 }, { rows: 13, cols: 13 }, { mineCount: 15 },
    { rows: 9, cols: 9 }, { difficulty: 'unknown' }]) {
    assert.equal(api.restoreMineGame({ ...game, ...patch }), null);
  }
  await h.close();
});

test('page labels and board layout follow the restored dimensions', async () => {
  const h = harness();
  const { state: s } = h.component('pages/minesweeper/index.vue');
  s.beginGame('hard');
  assert.equal(s.cells.value.length, 256);
  assert.match(s.cells.value[255].label, /第 16 行，第 16 列/);
  assert.match(s.gridStyle.value.gridTemplateColumns, /16/);
  assert.equal(s.gridStyle.value.minWidth, '537px');
  await h.close();
});

test('leaving or backgrounding cancels a pending replacement before a stale confirmation can change progress', async () => {
  // The harness runs uni-app's onUnload together with Vue's unmount callbacks.
  for (const lifecycle of ['hide', 'unmounted', 'back']) {
    const h = harness();
    const { state: s } = h.component('pages/minesweeper/index.vue');
    s.beginGame('medium');
    s.setMode('flag'); s.onCellTap(0);
    const saved = h.read('minesweeper');
    s.selectDifficulty('hard');
    assert.equal(s.pendingDifficulty.value, 'hard');
    if (lifecycle === 'back') s.goBack();
    else await h.lifecycle(lifecycle);
    assert.equal(s.pendingDifficulty.value, null, lifecycle);
    s.confirmNewGame();
    assert.equal(s.game.value.difficulty, 'medium');
    assert.equal(s.game.value.flags[0], true);
    assert.deepEqual(h.read('minesweeper'), saved);
    await h.close();
  }
});

test('unknown difficulty selections leave the chosen difficulty and game intact', async () => {
  const h = harness();
  const { state: s } = h.component('pages/minesweeper/index.vue');
  s.selectDifficulty('unknown');
  assert.equal(s.chosenDifficulty.value, 'easy');
  assert.equal(s.game.value, null);
  s.beginGame('medium');
  s.selectDifficulty('unknown');
  assert.equal(s.chosenDifficulty.value, 'medium');
  assert.equal(s.pendingDifficulty.value, null);
  assert.equal(s.game.value.difficulty, 'medium');
  await h.close();
});
