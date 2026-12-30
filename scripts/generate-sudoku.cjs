// 离线生成项目自己的题目，并校验唯一解与技巧分级。无网络依赖。
const { buildSync } = require('esbuild');
const { writeFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { Module } = require('node:module');
const root = resolve(__dirname, '..');
const code = buildSync({ entryPoints: [resolve(root, 'utils/sudoku.js')], bundle: true,
  platform: 'node', format: 'cjs', write: false }).outputFiles[0].text;
const compiled = new Module('sudoku-generator');
compiled._compile(code, 'sudoku-generator.cjs');
const { countSolutions, ratePuzzle, transformPuzzle } = compiled.exports;
let seed = 20261001;
function random() { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }
function shuffled(list) {
  const result = list.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
const base = Array.from({ length: 81 }, (_, i) => (Math.floor(i / 9) * 3 +
  Math.floor(Math.floor(i / 9) / 3) + i % 9) % 9 + 1);
const banks = { easy: [], medium: [], hard: [] };
for (let attempt = 0; attempt < 10000 && Object.values(banks).some(bank => bank.length < 10); attempt++) {
  const board = transformPuzzle(base, random);
  const minimum = 24 + Math.floor(random() * 15);
  let clues = 81;
  for (const index of shuffled(Array.from({ length: 81 }, (_, i) => i))) {
    if (clues <= minimum) break;
    const value = board[index];
    board[index] = 0;
    if (countSolutions(board) !== 1) board[index] = value;
    else clues--;
  }
  const level = ratePuzzle(board).difficulty;
  if (level && banks[level].length < 10) banks[level].push(board.join(''));
}
if (Object.values(banks).some(bank => bank.length < 10)) throw new Error('Insufficient classified puzzles');
writeFileSync(resolve(root, 'utils/sudoku-puzzles.js'),
  '// 项目自行生成的离线题库。每题已验证唯一解，并按所需解题技巧分类。\n' +
  '// 可用 node scripts/generate-sudoku.cjs 确定性重建；不使用第三方题库。\n' +
  'export const PUZZLE_BANK = ' + JSON.stringify(banks, null, 2) + ';\n');
console.log('Generated', Object.fromEntries(Object.entries(banks).map(([key, bank]) => [key, bank.length])));
