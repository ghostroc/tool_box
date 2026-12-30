const { test } = require('node:test');
const assert = require('node:assert/strict');
const { harness } = require('./harness.cjs');

const SOLUTION = '534678912672195348198342567859761423426853791713924856961537284287419635345286179'.split('').map(Number);
const PUZZLE = '530070000600195000098000060800060003400803001700020006060000280000419005000080079'.split('').map(Number);
const flat = value => Array.from(value);

test('solver finds the expected unique answer, rejects conflicts, and stops after two answers', async () => {
  const h = harness();
  const { solveSudoku, countSolutions } = h.load('utils/sudoku.js');
  assert.deepEqual(flat(solveSudoku(PUZZLE)), SOLUTION);
  assert.equal(countSolutions(PUZZLE), 1);
  assert.equal(countSolutions(Array(81).fill(0)), 2);
  const invalid = PUZZLE.slice();
  invalid[2] = 5;
  assert.equal(countSolutions(invalid), 0);
  assert.equal(solveSudoku(invalid), null);
  assert.deepEqual(PUZZLE.slice(0, 9), [5, 3, 0, 0, 7, 0, 0, 0, 0]);
  await h.close();
});

test('conflicts detect repeated digits in each row, column and box; zero is never a conflict', async () => {
  const h = harness();
  const { findConflicts } = h.load('utils/sudoku.js');
  for (const index of [8, 72, 10]) {
    const board = Array(81).fill(0);
    board[0] = board[index] = 5;
    assert.deepEqual(flat(findConflicts(board)).sort((a, b) => a - b), [0, index]);
  }
  assert.equal(findConflicts(SOLUTION).size, 0);
  await h.close();
});

test('all difficulty banks and transformed draws remain unique and match their technique rating', async () => {
  const h = harness();
  const { createPuzzle, countSolutions, ratePuzzle } = h.load('utils/sudoku.js');
  const { PUZZLE_BANK } = h.load('utils/sudoku-puzzles.js');
  for (const difficulty of ['easy', 'medium', 'hard']) {
    assert.ok(PUZZLE_BANK[difficulty].length >= 5);
    for (const text of PUZZLE_BANK[difficulty]) {
      const puzzle = text.split('').map(Number);
      assert.equal(countSolutions(puzzle), 1);
      assert.equal(ratePuzzle(puzzle).difficulty, difficulty);
    }
    for (let i = 0; i < 5; i++) {
      const game = createPuzzle(difficulty);
      assert.equal(game.difficulty, difficulty);
      assert.equal(game.puzzle.length, 81);
      assert.equal(countSolutions(game.puzzle), 1);
      assert.equal(ratePuzzle(game.puzzle).difficulty, difficulty);
      assert.ok(game.puzzle.every((value, index) => value === 0 || value === game.solution[index]));
    }
  }
  await h.close();
});

test('fixed clues cannot be changed; notes toggle, peers lose filled candidates, and undo restores both', async () => {
  const h = harness();
  const { state: s } = h.component('pages/sudoku/index.vue');
  s.beginGame('easy');
  const fixed = s.game.value.puzzle.findIndex(n => n !== 0);
  const fixedValue = s.game.value.values[fixed];
  s.selectCell(fixed);
  s.inputDigit(9);
  s.erase();
  assert.equal(s.game.value.values[fixed], fixedValue);
  const empty = s.game.value.puzzle.map((n, i) => !n ? i : -1).filter(i => i >= 0);
  const index = empty[0];
  const peer = empty.find(i => i !== index && s.isRelated(i, index));
  assert.ok(peer !== undefined);
  const answer = s.game.value.solution[index];
  s.selectCell(peer);
  s.toggleNotes();
  s.inputDigit(answer);
  assert.ok(s.game.value.notes[peer].includes(answer));
  s.selectCell(index);
  s.toggleNotes();
  s.inputDigit(answer);
  assert.equal(s.game.value.values[index], answer);
  assert.equal(s.game.value.notes[peer].includes(answer), false);
  s.undo();
  assert.equal(s.game.value.values[index], 0);
  assert.ok(s.game.value.notes[peer].includes(answer));
  s.inputDigit(answer);
  s.erase();
  assert.equal(s.game.value.values[index], 0);
  await h.close();
});

test('hint corrects an editable cell, is undoable, and completion requires the full correct board', async () => {
  const h = harness();
  const { state: s } = h.component('pages/sudoku/index.vue');
  s.beginGame('easy');
  const index = s.game.value.puzzle.findIndex(n => n === 0);
  const answer = s.game.value.solution[index];
  s.selectCell(index);
  s.inputDigit(answer === 9 ? 1 : answer + 1);
  s.hint();
  assert.equal(s.game.value.values[index], answer);
  s.undo();
  assert.notEqual(s.game.value.values[index], answer);
  assert.equal(s.completed.value, false);
  for (let i = 0; i < 81; i++) {
    if (!s.game.value.puzzle[i]) {
      s.selectCell(i);
      s.inputDigit(s.game.value.solution[i]);
    }
  }
  assert.equal(s.completed.value, true);
  assert.equal(s.filledCount.value, 81);
  s.undo();
  assert.equal(s.completed.value, false);
  await h.close();
});

test('saved values and notes reopen without a clock, and changing difficulty needs confirmation', async () => {
  const h = harness();
  h.uni.showModal = () => { throw new Error('page confirmation must not depend on the native modal'); };
  const { state: s } = h.component('pages/sudoku/index.vue');
  assert.equal(s.game.value, null);
  s.requestGame('medium');
  assert.equal(s.game.value.difficulty, 'medium');
  const index = s.game.value.puzzle.findIndex(n => n === 0);
  s.selectCell(index);
  s.toggleNotes();
  s.inputDigit(4);
  const puzzle = flat(s.game.value.puzzle);
  s.requestGame('hard');
  assert.equal(s.pendingDifficulty?.value, 'hard');
  assert.equal(s.chosenDifficulty.value, 'medium');
  s.cancelNewGame();
  assert.equal(s.pendingDifficulty.value, null);
  assert.deepEqual(flat(s.game.value.puzzle), puzzle);
  const saved = h.read('sudoku');
  assert.equal(h.timers.size, 0);
  await h.close();
  const reopened = harness({ sudoku: saved });
  const { state: restored } = reopened.component('pages/sudoku/index.vue');
  assert.deepEqual(flat(restored.game.value.puzzle), puzzle);
  assert.ok(restored.game.value.notes[index].includes(4));
  assert.equal(restored.game.value.difficulty, 'medium');
  assert.equal(reopened.timers.size, 0);
  restored.selectDifficulty('hard');
  assert.equal(restored.pendingDifficulty.value, 'hard');
  assert.equal(restored.game.value.difficulty, 'medium');
  restored.confirmNewGame();
  assert.equal(restored.game.value.difficulty, 'hard');
  assert.equal(restored.game.value.history.length, 0);
  await reopened.close();
});

test('invalid local data cannot change fixed clues or inject an invalid solution', async () => {
  for (const sudoku of [null, 'broken', { puzzle: PUZZLE, solution: Array(81).fill(1), values: SOLUTION }]) {
    const h = harness({ sudoku });
    const { state: s } = h.component('pages/sudoku/index.vue');
    assert.equal(s.game.value, null);
    s.requestGame('easy');
    assert.equal(s.game.value.solution.length, 81);
    await h.close();
  }
  const h = harness({ sudoku: { difficulty: 'easy', puzzle: PUZZLE, solution: SOLUTION,
    values: Array(81).fill(9), notes: Array.from({ length: 81 }, () => ['x', 1, 1, 12]), history: [] } });
  const { state: s } = h.component('pages/sudoku/index.vue');
  assert.ok(s.game.value);
  assert.equal(s.game.value.values[0], 5);
  assert.deepEqual(flat(s.game.value.notes[0]), []);
  assert.ok(s.game.value.notes.every(notes => notes.every(n => n >= 1 && n <= 9)));
  await h.close();
});


test('replacing a sudoku is explicit, cancellation preserves all progress and background cancels pending requests', async () => {
  const h = harness(), {state:s} = h.component('pages/sudoku/index.vue');
  h.uni.showModal = () => { throw new Error('invisible native modal'); };
  s.requestGame('easy');
  s.toggleNotes(); s.inputDigit(3);
  const before = JSON.stringify(s.game.value), original = s.game.value;
  s.requestGame('easy');
  assert.equal(s.pendingDifficulty?.value,'easy');
  assert.equal(JSON.stringify(s.game.value),before);
  s.cancelNewGame();
  assert.equal(JSON.stringify(s.game.value),before);
  assert.equal(JSON.stringify(h.read('sudoku')),before);
  s.selectDifficulty('hard');
  await h.lifecycle('hide');
  assert.equal(s.pendingDifficulty.value,null);
  s.confirmNewGame();
  assert.equal(JSON.stringify(s.game.value),before);
  s.requestGame('easy'); s.confirmNewGame();
  assert.notStrictEqual(s.game.value,original);
  assert.equal(s.game.value.difficulty,'easy');
  assert.equal(s.notesMode.value,false);
  assert.equal(s.game.value.history.length,0);
  assert.ok(s.game.value.notes.every(n=>n.length===0));
  assert.equal(s.pendingDifficulty.value,null);
  s.selectDifficulty('not-a-level');
  assert.equal(s.chosenDifficulty.value,'easy');
  assert.equal(s.pendingDifficulty.value,null);
  await h.close();
});
