<template>
  <view :style="pageStyle" class="sudoku-page">
    <view class="top-bar">
      <button class="back-btn" @click="goBack">← 其他</button>
      <text class="page-title">数独</text>
      <text class="local-label">离线可玩</text>
    </view>
    <scroll-view scroll-y class="content">
      <view class="main-content">
        <view class="difficulty-picker" aria-label="游戏难度">
          <button v-for="level in DIFFICULTIES" :key="level.key" class="difficulty-btn"
            :class="{ active: chosenDifficulty === level.key }" :aria-pressed="chosenDifficulty === level.key"
            @click="selectDifficulty(level.key)">{{ level.label }}</button>
        </view>

        <view v-if="!game" class="start-panel">
          <view class="start-mark" aria-hidden="true"><text v-for="(n, index) in [1, 0, 3, 0, 5, 0, 7, 0, 9]" :key="index">{{ n || '·' }}</text></view>
          <text class="start-title">从一个数字开始。</text>
          <view class="rules"><text>每一行、每一列、每个九宫格，</text><text>都填入 1–9，且不重复。</text></view>
          <text class="level-description">{{ difficultyDescription }}</text>
          <button class="primary-btn" @click="requestGame(chosenDifficulty)">开始游戏</button>
          <text class="save-caption">进度自动保存在这部设备</text>
        </view>

        <template v-else>
          <view class="board-heading">
            <text class="progress">{{ filledCount }}<text class="progress-total"> / 81</text></text>
            <button class="new-game-btn" @click="requestGame(game.difficulty)">换一题 ↗</button>
          </view>
          <view class="sudoku-grid" role="grid" aria-label="数独棋盘">
            <button v-for="(value, index) in game.values" :key="index" class="cell" role="gridcell"
              :class="cellClasses(index)" :aria-label="cellLabel(index)" :aria-selected="selectedCell === index"
              :aria-readonly="!!game.puzzle[index]" @click="selectCell(index)" @keydown="onCellKey($event, index)">
              <text v-if="value" class="cell-value">{{ value }}</text>
              <view v-else-if="game.notes[index].length" class="cell-notes">
                <text v-for="n in 9" :key="n">{{ game.notes[index].includes(n) ? n : '' }}</text>
              </view>
            </button>
          </view>
          <view class="board-status" aria-live="polite">
            <text v-if="completed" class="success-text">解答完成，漂亮！</text>
            <text v-else-if="conflicts.size" class="conflict-text">有重复数字，检查标红的格子</text>
            <text v-else>{{ notesMode ? '笔记模式 · 点数字记录候选数' : '选中空格，再填入数字' }}</text>
          </view>

          <view class="number-pad" aria-label="数字输入">
            <button v-for="digit in 9" :key="digit" class="number-btn" :class="{ depleted: remaining(digit) === 0 }"
              :disabled="!editable || completed" :aria-label="'填入 ' + digit + '，还剩 ' + remaining(digit) + ' 个'" @click="inputDigit(digit)">
              <text class="number-value">{{ digit }}</text><text class="number-remaining">{{ remaining(digit) }}</text>
            </button>
          </view>
          <view class="actions">
            <button class="action-btn" :disabled="!game.history.length" @click="undo">撤销</button>
            <button class="action-btn" :disabled="!editable || completed" @click="erase">擦除</button>
            <button class="action-btn" :class="{ active: notesMode }" :aria-pressed="notesMode" :disabled="completed" @click="toggleNotes">笔记{{ notesMode ? ' · 开' : '' }}</button>
            <button class="action-btn" :disabled="completed" @click="hint">提示</button>
          </view>
          <view v-if="completed" class="completion-panel">
            <text class="completion-title">九宫格，全部归位。</text>
            <button class="primary-btn" @click="requestGame(game.difficulty)">再来一局</button>
          </view>
          <text v-else class="play-help">数字下方为剩余数量。笔记可再次点按取消；提示会填好一格，也可以撤销。</text>
          <text class="save-caption">进度已自动保存 · {{ difficultyDescription }}</text>
        </template>
      </view>
    </scroll-view>
    <view v-if="pendingDifficulty" class="confirm-backdrop" @click="cancelNewGame">
      <view class="confirm-panel" role="dialog" aria-modal="true" aria-label="更换数独题目" @click.stop @keydown.esc="cancelNewGame">
        <text class="confirm-title">{{ pendingDifficulty === game?.difficulty ? '换一题？' : '切换到' + pendingLabel + '？' }}</text>
        <text class="confirm-copy">将开始一题{{ pendingLabel }}数独，替换当前题目与已保存的填写、笔记和撤销记录。</text>
        <button class="primary-btn" @click="confirmNewGame">确认 · 开始新题</button>
        <button class="cancel-btn" @click="cancelNewGame">取消 · 继续这题</button>
      </view>
    </view>
  </view>
</template>

<script setup>
// #ifdef H5
import { ScrollView } from '@dcloudio/uni-h5';
// #endif
import { computed, ref, onUnmounted } from 'vue';
import { onHide, onUnload } from '@dcloudio/uni-app';
import { getPageStyle } from '@/utils/page-layout.js';
import { load, save } from '@/utils/storage.js';
import { DIFFICULTIES, PEERS, createPuzzle, findConflicts, restoreGame } from '@/utils/sudoku.js';

const pageStyle = getPageStyle();
const game = ref(restoreGame(load('sudoku')));
const chosenDifficulty = ref(game.value?.difficulty || 'easy');
const selectedCell = ref(game.value ? game.value.puzzle.findIndex(n => !n) : -1);
const notesMode = ref(false);
const pendingDifficulty = ref(null);
const pendingLabel = computed(() => DIFFICULTIES.find(level => level.key === pendingDifficulty.value)?.label || '');
const difficultyDescription = computed(() => DIFFICULTIES.find(level => level.key === chosenDifficulty.value)?.description);
const conflicts = computed(() => game.value ? findConflicts(game.value.values) : new Set());
const filledCount = computed(() => game.value?.values.filter(Boolean).length || 0);
const completed = computed(() => !!game.value && game.value.values.every((n, i) => n === game.value.solution[i]));
const editable = computed(() => !!game.value && selectedCell.value >= 0 && !game.value.puzzle[selectedCell.value]);
function persist() { if (game.value) save('sudoku', game.value); }
function goBack() { cancelNewGame(); uni.navigateBack(); }
function beginGame(difficulty) {
  cancelNewGame();
  game.value = createPuzzle(difficulty);
  chosenDifficulty.value = game.value.difficulty;
  selectedCell.value = game.value.puzzle.findIndex(n => !n);
  notesMode.value = false;
  persist();
}
function requestGame(difficulty) {
  if (!DIFFICULTIES.some(level => level.key === difficulty)) return;
  if (!game.value || completed.value) { beginGame(difficulty); return; }
  pendingDifficulty.value = difficulty;
}
function cancelNewGame() { pendingDifficulty.value = null; }
function confirmNewGame() {
  const difficulty = pendingDifficulty.value;
  cancelNewGame();
  if (DIFFICULTIES.some(level => level.key === difficulty)) beginGame(difficulty);
}
function selectDifficulty(difficulty) {
  if (!DIFFICULTIES.some(level => level.key === difficulty)) return;
  if (!game.value) chosenDifficulty.value = difficulty;
  else if (difficulty !== game.value.difficulty) requestGame(difficulty);
}
function selectCell(index) { if (game.value && index >= 0 && index < 81) selectedCell.value = index; }
function isRelated(index, selected = selectedCell.value) { return selected >= 0 && (index === selected || PEERS[selected].includes(index)); }
function remember() {
  game.value.history.push({ values: game.value.values.slice(), notes: game.value.notes.map(notes => notes.slice()) });
  if (game.value.history.length > 100) game.value.history.shift();
}
function fillCell(index, digit) {
  game.value.values[index] = digit;
  game.value.notes[index] = [];
  for (const peer of PEERS[index]) game.value.notes[peer] = game.value.notes[peer].filter(n => n !== digit);
}
function inputDigit(digit) {
  if (!editable.value || completed.value || !Number.isInteger(digit) || digit < 1 || digit > 9) return;
  const index = selectedCell.value;
  if (notesMode.value) {
    if (game.value.values[index]) return;
    remember();
    const notes = game.value.notes[index];
    game.value.notes[index] = notes.includes(digit) ? notes.filter(n => n !== digit) : [...notes, digit].sort((a, b) => a - b);
  } else {
    if (game.value.values[index] === digit) return;
    remember(); fillCell(index, digit);
  }
  persist();
}
function toggleNotes() { if (!completed.value) notesMode.value = !notesMode.value; }
function erase() {
  if (!editable.value || completed.value) return;
  const index = selectedCell.value;
  if (!game.value.values[index] && !game.value.notes[index].length) return;
  remember();
  game.value.values[index] = 0; game.value.notes[index] = [];
  persist();
}
function undo() {
  const previous = game.value?.history.pop();
  if (!previous) return;
  game.value.values = previous.values; game.value.notes = previous.notes;
  persist();
}
function hint() {
  if (!game.value || completed.value) return;
  let index = editable.value && game.value.values[selectedCell.value] !== game.value.solution[selectedCell.value] ? selectedCell.value : -1;
  if (index < 0) index = game.value.values.findIndex((n, i) => !game.value.puzzle[i] && n && n !== game.value.solution[i]);
  if (index < 0) index = game.value.values.findIndex(n => !n);
  if (index < 0) return;
  remember(); fillCell(index, game.value.solution[index]); selectCell(index); persist();
}
function remaining(digit) { return Math.max(0, 9 - game.value.values.filter(n => n === digit).length); }
function cellClasses(index) {
  const selectedValue = game.value.values[selectedCell.value];
  return { fixed: !!game.value.puzzle[index], selected: index === selectedCell.value,
    related: isRelated(index), matching: !!selectedValue && game.value.values[index] === selectedValue,
    conflict: conflicts.value.has(index), 'box-right': index % 9 === 2 || index % 9 === 5,
    'box-bottom': Math.floor(index / 9) === 2 || Math.floor(index / 9) === 5 };
}
function cellLabel(index) {
  const value = game.value.values[index];
  return `第 ${Math.floor(index / 9) + 1} 行，第 ${index % 9 + 1} 列，` +
    (value ? `${game.value.puzzle[index] ? '已知' : '填入'}数字 ${value}` : '空格' + (game.value.notes[index].length ? `，候选数 ${game.value.notes[index].join('、')}` : '')) +
    (conflicts.value.has(index) ? '，重复数字' : '');
}
function onCellKey(event, index) {
  if (/^[1-9]$/.test(event.key)) { selectCell(index); inputDigit(Number(event.key)); event.preventDefault(); }
  else if (event.key === 'Backspace' || event.key === 'Delete') { selectCell(index); erase(); event.preventDefault(); }
}
onHide(cancelNewGame);
onUnload(cancelNewGame);
onUnmounted(cancelNewGame);
</script>

<style scoped>
.sudoku-page { height: 100%; display: flex; flex-direction: column; box-sizing: border-box; padding: 12px 16px 16px; background: var(--color-bg); }
button { margin: 0; padding: 0; border: 0; border-radius: 0; background: transparent; color: inherit; font: inherit; line-height: inherit; cursor: pointer; }
button::after { border: 0; }
button:focus-visible { outline: 2px solid var(--color-accent); outline-offset: 2px; }
button[disabled] { opacity: .35; }
.top-bar { display: flex; align-items: center; justify-content: space-between; min-height: 44px; margin-bottom: 18px; }
.back-btn { font-size: 12px; color: var(--color-text-dim); min-height: 44px; }
.page-title { color: var(--color-accent); font-size: 15px; letter-spacing: 2px; }
.local-label { font-size: 11px; color: var(--color-text-dim); }
.content { flex: 1; height: 0; min-height: 0; overflow-y: auto; }
.main-content { max-width: 450px; margin: 0 auto; padding-bottom: 12px; }
.difficulty-picker { display: flex; padding: 4px; border: 1px solid var(--color-border); border-radius: 12px; background: var(--color-bg-dark); }
.difficulty-btn { flex: 1; min-height: 44px; border-radius: 8px; font-size: 13px; color: var(--color-text-dim); }
.difficulty-btn.active { background: var(--color-accent); color: #251b12; font-weight: 600; }
.start-panel { text-align: center; padding: 48px 16px 24px; }
.start-mark { display: grid; grid-template-columns: repeat(3, 1fr); width: 112px; height: 112px; margin: 0 auto 32px; border: 1px solid var(--color-accent-dark); border-radius: 12px; overflow: hidden; transform: rotate(-5deg); }
.start-mark text { display: flex; justify-content: center; align-items: center; font-size: 22px; color: var(--color-accent); border: 1px solid #493626; }
.start-title { display: block; color: var(--color-accent-light); font-size: 26px; font-weight: 600; }
.rules { display: block; font-size: 13px; line-height: 1.9; color: var(--color-text-dim); margin: 20px 0 32px; }
.rules text { display: block; }
.level-description { display: block; font-size: 12px; color: var(--color-text-dim); line-height: 1.7; margin-bottom: 16px; min-height: 40px; }
.primary-btn { width: 100%; min-height: 48px; padding: 12px; box-sizing: border-box; border-radius: 10px; background: var(--color-accent); color: #251b12; font-size: 14px; font-weight: 600; }
.board-heading { display: flex; align-items: center; justify-content: space-between; margin: 14px 0 8px; }
.progress { font-size: 22px; color: var(--color-accent-light); font-variant-numeric: tabular-nums; }
.progress-total { color: var(--color-text-dim); font-size: 12px; }
.new-game-btn { color: var(--color-text-dim); font-size: 12px; min-height: 44px; padding-left: 20px; }
.sudoku-grid { display: grid; grid-template-columns: repeat(9, minmax(0, 1fr)); border: 2px solid #92704e; border-radius: 6px; overflow: hidden; background: #1d1c1b; }
.cell { width: 100%; aspect-ratio: 1; display: flex; align-items: center; justify-content: center; box-sizing: border-box; border-right: 1px solid #39352f; border-bottom: 1px solid #39352f; position: relative; min-width: 0; }
.cell:nth-child(9n) { border-right: 0; }
.cell:nth-child(n+73) { border-bottom: 0; }
.cell.box-right { border-right: 2px solid #92704e; }
.cell.box-bottom { border-bottom: 2px solid #92704e; }
.cell.related { background: #2b2823; }
.cell.matching { background: #443727; }
.cell.selected { background: #d4a574; box-shadow: inset 0 0 0 2px #f0d2ac; }
.cell-value { font-size: clamp(19px, 5.6vw, 28px); line-height: 1; font-weight: 500; color: #e6b67e; }
.cell.fixed .cell-value { color: #ece5dc; font-weight: 600; }
.cell.selected .cell-value { color: #251b12; }
.cell.conflict .cell-value { color: #ff958c; }
.cell.conflict { box-shadow: inset 0 -3px 0 #d46960; }
.cell.conflict.selected .cell-value { color: #852820; }
.cell-notes { display: grid; grid-template-columns: repeat(3, 1fr); grid-template-rows: repeat(3, 1fr); width: 100%; height: 100%; padding: 2px; box-sizing: border-box; }
.cell-notes text { display: flex; align-items: center; justify-content: center; font-size: clamp(8px, 2.3vw, 11px); line-height: 1; color: #bcb0a0; }
.cell.selected .cell-notes text { color: #38291b; }
.board-status { display: flex; align-items: center; justify-content: center; min-height: 42px; color: var(--color-text-dim); font-size: 11px; }
.conflict-text { color: #ff958c; }
.success-text { color: #c5d9a7; }
.number-pad { display: grid; grid-template-columns: repeat(9, minmax(0, 1fr)); gap: 4px; }
.number-btn { min-height: 54px; padding: 7px 0 5px; display: flex; flex-direction: column; justify-content: center; align-items: center; border: 1px solid var(--color-border); border-radius: 7px; background: var(--color-surface); }
.number-btn:active { background: #443727; }
.number-btn.depleted { color: var(--color-text-dim); }
.number-value { font-size: 23px; line-height: 1.2; color: var(--color-accent); }
.number-remaining { font-size: 9px; color: var(--color-text-dim); margin-top: 3px; }
.actions { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; margin: 16px 0; }
.action-btn { min-height: 46px; border: 1px solid var(--color-border); border-radius: 8px; font-size: 12px; color: var(--color-text-dim); }
.action-btn.active { background: #3c3022; border-color: var(--color-accent-dark); color: var(--color-accent-light); }
.play-help { display: block; font-size: 11px; line-height: 1.8; color: var(--color-text-dim); }
.save-caption { display: block; margin-top: 18px; font-size: 10px; line-height: 1.8; color: var(--color-text-dim); text-align: center; }
.completion-panel { padding: 16px; border: 1px solid #526043; border-radius: 12px; background: #20271c; }
.completion-title { display: block; margin-bottom: 16px; color: #d6e4c1; text-align: center; font-size: 18px; }
.confirm-backdrop { position: fixed; inset: 0; z-index: 110; display: flex; align-items: center; justify-content: center; padding: 24px; box-sizing: border-box; background: rgba(0,0,0,.78); }
.confirm-panel { width: 100%; max-width: 360px; box-sizing: border-box; padding: 24px; border: 1px solid var(--color-border); border-radius: 16px; background: #1b1917; }
.confirm-title { display: block; font-size: 21px; font-weight: 600; color: var(--color-accent-light); }
.confirm-copy { display: block; font-size: 13px; line-height: 1.9; margin: 16px 0 24px; color: var(--color-text-dim); }
.cancel-btn { width: 100%; min-height: 46px; margin-top: 10px; border: 1px solid var(--color-border); border-radius: 10px; font-size: 13px; color: var(--color-text-dim); }
@media (max-width: 350px) { .sudoku-page { padding-left: 12px; padding-right: 12px; } .number-pad { gap: 3px; } .number-value { font-size: 21px; } .actions { gap: 5px; } .start-panel { padding-top: 32px; } }
</style>
