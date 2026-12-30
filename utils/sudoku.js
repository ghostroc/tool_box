import { PUZZLE_BANK } from './sudoku-puzzles.js';

export const DIFFICULTIES = [
  { key: 'easy', label: '简单', description: '从唯一候选数与行列宫中的唯一位置入手。' },
  { key: 'medium', label: '普通', description: '结合区块排除与候选数对，逐步缩小范围。' },
  { key: 'hard', label: '困难', description: '需要比基础排除更深入的推理。' },
];
const ALL = 0x3fe;
const digits = mask => Array.from({ length: 9 }, (_, i) => i + 1).filter(n => mask & (1 << n));
export const UNITS = [];
for (let r = 0; r < 9; r++) UNITS.push(Array.from({ length: 9 }, (_, c) => r * 9 + c));
for (let c = 0; c < 9; c++) UNITS.push(Array.from({ length: 9 }, (_, r) => r * 9 + c));
for (let b = 0; b < 9; b++) UNITS.push(Array.from({ length: 9 }, (_, i) =>
  (Math.floor(b / 3) * 3 + Math.floor(i / 3)) * 9 + (b % 3) * 3 + i % 3));
export const PEERS = Array.from({ length: 81 }, (_, i) =>
  [...new Set(UNITS.filter(unit => unit.includes(i)).flat())].filter(j => j !== i));
const validBoard = board => Array.isArray(board) && board.length === 81 &&
  board.every(n => Number.isInteger(n) && n >= 0 && n <= 9);

export function findConflicts(board) {
  const conflicts = new Set();
  for (const unit of UNITS) {
    const seen = new Map();
    for (const i of unit) {
      const n = board[i];
      if (!n) continue;
      if (seen.has(n)) { conflicts.add(seen.get(n)); conflicts.add(i); }
      else seen.set(n, i);
    }
  }
  return conflicts;
}

function search(input, limit) {
  if (!validBoard(input) || findConflicts(input).size) return { count: 0, answer: null };
  const board = input.slice();
  let count = 0;
  let answer = null;
  function visit() {
    let target = -1;
    let options = [];
    for (let i = 0; i < 81; i++) {
      if (board[i]) continue;
      let mask = ALL;
      for (const peer of PEERS[i]) mask &= ~(1 << board[peer]);
      const available = digits(mask);
      if (!available.length) return;
      if (target < 0 || available.length < options.length) { target = i; options = available; }
      if (options.length === 1) break;
    }
    if (target < 0) { count++; if (!answer) answer = board.slice(); return; }
    for (const n of options) {
      board[target] = n;
      visit();
      if (count >= limit) break;
    }
    board[target] = 0;
  }
  visit();
  return { count, answer };
}
export function solveSudoku(board) { return search(board, 1).answer; }
export function countSolutions(board) { return search(board, 2).count; }

// 以解题所需的技巧分级，而非仅按留空数量分级。
export function ratePuzzle(input) {
  if (!validBoard(input) || findConflicts(input).size) return { difficulty: null };
  const board = input.slice();
  const masks = board.map((n, i) => {
    if (n) return 0;
    let mask = ALL;
    for (const peer of PEERS[i]) mask &= ~(1 << board[peer]);
    return mask;
  });
  let advanced = false;
  function place(i, n) {
    board[i] = n; masks[i] = 0;
    for (const peer of PEERS[i]) masks[peer] &= ~(1 << n);
  }
  while (board.includes(0)) {
    if (masks.some((mask, i) => !board[i] && !mask)) return { difficulty: null };
    let placed = false;
    for (let i = 0; i < 81; i++) {
      if (board[i]) continue;
      const options = digits(masks[i]);
      if (options.length === 1) { place(i, options[0]); placed = true; break; }
    }
    if (placed) continue;
    for (const unit of UNITS) {
      for (let n = 1; n <= 9; n++) {
        const cells = unit.filter(i => !board[i] && (masks[i] & (1 << n)));
        if (cells.length === 1) { place(cells[0], n); placed = true; break; }
      }
      if (placed) break;
    }
    if (placed) continue;
    let reduced = false;
    function remove(i, mask) {
      if (!board[i] && (masks[i] & mask)) { masks[i] &= ~mask; reduced = true; }
    }
    // 两个候选数相同的格子组成裸数对。
    for (const unit of UNITS) {
      const pairs = new Map();
      for (const i of unit) if (!board[i] && digits(masks[i]).length === 2) {
        if (!pairs.has(masks[i])) pairs.set(masks[i], []);
        pairs.get(masks[i]).push(i);
      }
      for (const [mask, cells] of pairs) if (cells.length === 2) {
        for (const i of unit) if (!cells.includes(i)) remove(i, mask);
      }
    }
    // 两个交叠单位之间的区块排除，覆盖指向与占位。
    for (const unit of UNITS) for (let n = 1; n <= 9; n++) {
      const cells = unit.filter(i => !board[i] && (masks[i] & (1 << n)));
      if (cells.length < 2) continue;
      for (const other of UNITS) {
        if (other === unit || !cells.every(i => other.includes(i))) continue;
        for (const i of other) if (!unit.includes(i)) remove(i, 1 << n);
      }
    }
    if (!reduced) return { difficulty: 'hard' };
    advanced = true;
  }
  return { difficulty: advanced ? 'medium' : 'easy' };
}

function shuffled(list, random) {
  const result = list.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
export function transformPuzzle(board, random = Math.random) {
  const numbers = [0, ...shuffled([1, 2, 3, 4, 5, 6, 7, 8, 9], random)];
  const order = () => shuffled([0, 1, 2], random).flatMap(b => shuffled([0, 1, 2], random).map(i => b * 3 + i));
  const rows = order(), columns = order();
  const transpose = random() < 0.5;
  return Array.from({ length: 81 }, (_, i) => {
    const r = rows[Math.floor(i / 9)], c = columns[i % 9];
    return numbers[board[transpose ? c * 9 + r : r * 9 + c]];
  });
}
export function createPuzzle(difficulty = 'easy') {
  const level = DIFFICULTIES.some(item => item.key === difficulty) ? difficulty : 'easy';
  const bank = PUZZLE_BANK[level];
  const puzzle = transformPuzzle(bank[Math.floor(Math.random() * bank.length)].split('').map(Number));
  return { difficulty: level, puzzle, solution: solveSudoku(puzzle), values: puzzle.slice(),
    notes: Array.from({ length: 81 }, () => []), history: [] };
}

function cleanSnapshot(snapshot, puzzle) {
  const values = puzzle.map((n, i) => n || (Number.isInteger(snapshot.values?.[i]) &&
    snapshot.values[i] >= 0 && snapshot.values[i] <= 9 ? snapshot.values[i] : 0));
  const notes = values.map((n, i) => n ? [] : [...new Set(Array.isArray(snapshot.notes?.[i]) ?
    snapshot.notes[i].filter(v => Number.isInteger(v) && v >= 1 && v <= 9) : [])].sort((a, b) => a - b));
  return { values, notes };
}
export function restoreGame(saved) {
  if (!saved || typeof saved !== 'object' || !validBoard(saved.puzzle) ||
    !validBoard(saved.solution) || saved.solution.includes(0) || findConflicts(saved.solution).size ||
    !saved.puzzle.every((n, i) => !n || n === saved.solution[i]) || countSolutions(saved.puzzle) !== 1) return null;
  const puzzle = saved.puzzle.slice();
  const snapshot = cleanSnapshot(saved, puzzle);
  return { difficulty: DIFFICULTIES.some(item => item.key === saved.difficulty) ? saved.difficulty : 'easy',
    puzzle, solution: saved.solution.slice(), ...snapshot,
    history: Array.isArray(saved.history) ? saved.history.slice(-100).filter(item => item && typeof item === 'object')
      .map(item => cleanSnapshot(item, puzzle)) : [] };
}
