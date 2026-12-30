export const MINE_DIFFICULTIES = [
  { key: 'easy', label: '简单', rows: 9, cols: 9, mines: 10 },
  { key: 'medium', label: '普通', rows: 12, cols: 12, mines: 24 },
  { key: 'hard', label: '困难', rows: 16, cols: 16, mines: 50 },
];
const validIndex = (index, rows, cols) => Number.isInteger(index) && index >= 0 && index < rows * cols;
const finished = game => game.status === 'won' || game.status === 'lost';

export function getNeighbors(index, rows = 9, cols = 9) {
  if (!validIndex(index, rows, cols)) return [];
  const row = Math.floor(index / cols), col = index % cols;
  const result = [];
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    const r = row + dr, c = col + dc;
    if ((dr || dc) && r >= 0 && r < rows && c >= 0 && c < cols) result.push(r * cols + c);
  }
  return result;
}
export function countAdjacent(game, index) {
  return getNeighbors(index, game.rows, game.cols).filter(i => game.mines[i]).length;
}
export function createMineGame(difficulty = 'easy') {
  const level = MINE_DIFFICULTIES.find(item => item.key === difficulty) || MINE_DIFFICULTIES[0];
  const cells = level.rows * level.cols;
  return { difficulty: level.key, rows: level.rows, cols: level.cols, mineCount: level.mines, planted: false, first: -1, exploded: -1,
    status: 'ready', mines: Array(cells).fill(false), revealed: Array(cells).fill(false), flags: Array(cells).fill(false) };
}
function plant(game, first, random) {
  const safe = new Set([first, ...getNeighbors(first, game.rows, game.cols)]);
  const candidates = Array.from({ length: game.rows * game.cols }, (_, i) => i).filter(i => !safe.has(i));
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }
  for (const index of candidates.slice(0, game.mineCount)) game.mines[index] = true;
  game.first = first; game.planted = true; game.status = 'playing';
}
function expand(game, index) {
  const pending = [index];
  let changed = false;
  while (pending.length) {
    const next = pending.pop();
    if (game.revealed[next] || game.flags[next]) continue;
    game.revealed[next] = true; changed = true;
    if (game.mines[next]) { game.exploded = next; game.status = 'lost'; break; }
    if (countAdjacent(game, next) === 0) pending.push(...getNeighbors(next, game.rows, game.cols));
  }
  return changed;
}
export function revealCell(game, index, random = Math.random) {
  if (!game || !validIndex(index, game.rows, game.cols) || finished(game) || game.flags[index]) return false;
  if (!game.planted) plant(game, index, random);
  let changed = false;
  if (game.revealed[index]) {
    const neighbors = getNeighbors(index, game.rows, game.cols);
    const count = countAdjacent(game, index);
    if (!count || neighbors.filter(i => game.flags[i]).length !== count) return false;
    for (const neighbor of neighbors) {
      if (expand(game, neighbor)) changed = true;
      if (game.status === 'lost') break;
    }
  } else changed = expand(game, index);
  if (game.status !== 'lost' && game.revealed.every((open, i) => open || game.mines[i])) game.status = 'won';
  return changed;
}
export function toggleFlag(game, index) {
  if (!game || !validIndex(index, game.rows, game.cols) || finished(game) || game.revealed[index]) return false;
  if (!game.flags[index] && game.flags.filter(Boolean).length >= game.mineCount) return false;
  game.flags[index] = !game.flags[index];
  return true;
}

// 存档只恢复结构完整、雷数和首点安全区合法的棋盘；状态由棋盘推导。
export function restoreMineGame(saved) {
  if (!saved || typeof saved !== 'object' || !MINE_DIFFICULTIES.some(level => level.key === saved.difficulty)) return null;
  const game = createMineGame(saved.difficulty);
  // 旧版三个难度均为 9×9；保留本局规格，新建时再使用新版尺寸。
  const hasRows = Object.prototype.hasOwnProperty.call(saved, 'rows');
  const hasCols = Object.prototype.hasOwnProperty.call(saved, 'cols');
  if (hasRows !== hasCols) return null;
  const rows = hasRows ? saved.rows : 9, cols = hasCols ? saved.cols : 9;
  if (!Number.isInteger(rows) || !Number.isInteger(cols)) return null;
  const legacyMines = { easy: 10, medium: 15, hard: 20 }[saved.difficulty];
  const current = rows === game.rows && cols === game.cols && saved.mineCount === game.mineCount;
  const legacy = rows === 9 && cols === 9 && saved.mineCount === legacyMines;
  if (!current && !legacy) return null;
  game.rows = rows; game.cols = cols; game.mineCount = saved.mineCount;
  const validArray = value => Array.isArray(value) && value.length === rows * cols && value.every(n => typeof n === 'boolean');
  if (![saved.mines, saved.revealed, saved.flags].every(validArray) || typeof saved.planted !== 'boolean') return null;
  game.mines = saved.mines.slice(); game.revealed = saved.revealed.slice(); game.flags = saved.flags.slice();
  if (game.flags.filter(Boolean).length > game.mineCount || game.flags.some((flag, i) => flag && game.revealed[i])) return null;
  if (!saved.planted) {
    if (game.mines.some(Boolean) || game.revealed.some(Boolean)) return null;
    return game;
  }
  if (!validIndex(saved.first, rows, cols) || game.mines.filter(Boolean).length !== game.mineCount ||
    [saved.first, ...getNeighbors(saved.first, rows, cols)].some(i => game.mines[i])) return null;
  game.planted = true; game.first = saved.first;
  const hit = game.mines.map((mine, i) => mine && game.revealed[i] ? i : -1).filter(i => i >= 0);
  if (hit.length) {
    if (hit.length !== 1 || saved.exploded !== hit[0]) return null;
    game.status = 'lost'; game.exploded = hit[0];
  } else game.status = game.revealed.every((open, i) => open || game.mines[i]) ? 'won' : 'playing';
  return game;
}
