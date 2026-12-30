<template>
  <view :style="pageStyle" class="mines-page">
    <view class="top-bar">
      <button class="back-btn" @click="goBack">← 其他</button>
      <text class="page-title">扫雷</text><text class="local-label">离线可玩</text>
    </view>
    <scroll-view scroll-y class="content">
      <view class="main-content">
        <view class="difficulty-picker" aria-label="游戏难度">
          <button v-for="level in MINE_DIFFICULTIES" :key="level.key" class="difficulty-btn"
            :class="{ active: chosenDifficulty === level.key }" :aria-pressed="chosenDifficulty === level.key"
            @click="selectDifficulty(level.key)">{{ level.label }}<text class="level-mines">{{ level.rows }}×{{ level.cols }} · {{ level.mines }} 雷</text></button>
        </view>

        <view v-if="!game" class="start-panel">
          <view class="start-mark" aria-hidden="true"><view class="mine-symbol"></view></view>
          <text class="start-title">每一步，都有线索。</text>
          <view class="rules"><text>数字告诉你周围有几颗雷。</text><text>找出安全格，把危险留给旗子。</text></view>
          <button class="primary-btn" @click="requestGame(chosenDifficulty)">开始游戏</button>
          <text class="save-caption">首次点击及周围格子安全 · 进度自动保存</text>
        </view>

        <template v-else>
          <view class="board-heading">
            <view class="flag-counter"><view class="flag-symbol" aria-hidden="true"></view><text class="counter-value">{{ availableFlags }}</text><text class="counter-label">可用旗子</text></view>
            <button class="new-game-btn" @click="requestGame(game.difficulty)">重新开始</button>
          </view>
          <text class="board-spec">本局 {{ game.rows }}×{{ game.cols }} · {{ game.mineCount }} 雷<text v-if="game.cols > 9"> · 可左右滑动棋盘</text></text>
          <scroll-view scroll-x class="board-scroll" :show-scrollbar="true">
          <view class="mine-grid" :style="gridStyle" role="group" :aria-label="`${game.rows} 行 ${game.cols} 列扫雷棋盘`">
            <button v-for="cell in cells" :key="cell.index" class="mine-cell" :class="cell.classes" :aria-label="cell.label"
              :disabled="finished" @touchstart="onCellTouchStart(cell.index)" @pointerdown="onCellTouchStart(cell.index)"
              @click="onCellTap(cell.index)" @longpress="onCellLongPress(cell.index)" @contextmenu.prevent="onCellLongPress(cell.index)">
              <view v-if="cell.mineVisible" class="mine-symbol" aria-hidden="true"></view>
              <view v-else-if="cell.flagVisible" class="flag-symbol" aria-hidden="true"></view>
              <text v-else-if="cell.number" class="cell-number" :class="'number-' + cell.number">{{ cell.number }}</text>
              <text v-if="cell.wrongFlag" class="wrong-mark" aria-hidden="true">×</text>
            </button>
          </view>
          </scroll-view>
          <view class="board-status" aria-live="polite"><text :class="{ 'success-text': game.status === 'won', 'danger-text': game.status === 'lost' }">{{ statusText }}</text></view>
          <view v-if="!finished" class="mode-picker" aria-label="棋盘操作模式">
            <button class="mode-btn" :class="{ active: mode === 'reveal' }" :aria-pressed="mode === 'reveal'" @click="setMode('reveal')">挖开</button>
            <button class="mode-btn" :class="{ active: mode === 'flag' }" :aria-pressed="mode === 'flag'" @click="setMode('flag')">插旗</button>
          </view>
          <view v-else class="result-panel" :class="game.status">
            <text class="result-title">{{ game.status === 'won' ? '全部排除，漂亮！' : '这一步，踩到雷了。' }}</text>
            <text class="result-copy">{{ game.status === 'won' ? '所有安全格都已打开。' : '红色是踩中的雷，叉号是插错的旗子。' }}</text>
            <button class="primary-btn" @click="requestGame(game.difficulty)">再来一局</button>
          </view>
          <text v-if="!finished" class="play-help">长按也能插旗。周围旗子数与数字相同，再点数字可快速展开；标错旗仍可能踩雷。</text>
          <text class="save-caption">{{ finished ? '本局结果已保存' : '进度自动保存，随时回来继续' }}</text>
        </template>
      </view>
    </scroll-view>
    <view v-if="pendingDifficulty" class="confirm-backdrop" @click="cancelNewGame">
      <view class="confirm-panel" role="dialog" aria-modal="true" aria-label="开始新局确认" @click.stop @keydown.esc="cancelNewGame">
        <text class="confirm-title">开始新的一局？</text>
        <text class="confirm-copy">当前这局还没结束。开始新局会替换已保存的进度。</text>
        <button class="primary-btn" @click="confirmNewGame">开始新局</button>
        <button class="cancel-btn" @click="cancelNewGame">继续这局</button>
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
import { MINE_DIFFICULTIES, createMineGame, restoreMineGame, countAdjacent, revealCell, toggleFlag } from '@/utils/minesweeper.js';

const pageStyle = getPageStyle();
const saved = load('minesweeper');
const game = ref(restoreMineGame(saved?.game));
const chosenDifficulty = ref(game.value?.difficulty || 'easy');
const pendingDifficulty = ref(null);
const mode = ref(game.value && saved?.mode === 'flag' ? 'flag' : 'reveal');
const finished = computed(() => game.value?.status === 'won' || game.value?.status === 'lost');
const availableFlags = computed(() => game.value ? game.value.mineCount - game.value.flags.filter(Boolean).length : 0);
const gridStyle = computed(() => game.value ? {
  gridTemplateColumns: `repeat(${game.value.cols}, minmax(30px, 1fr))`,
  minWidth: `${game.value.cols * 30 + (game.value.cols - 1) * 3 + 12}px`,
} : {});
let suppressedTap = -1;
const statusText = computed(() => {
  if (game.value?.status === 'won') return '所有安全格都已打开';
  if (game.value?.status === 'lost') return '地雷已揭晓，可以开始新的一局';
  if (!game.value?.planted) return mode.value === 'flag' ? '点击格子插旗，再次点击取消' : '选一格开始，首次点击周围安全';
  return mode.value === 'flag' ? '点击格子插旗，再次点击取消' : '点击挖开，已插旗的格子不会被打开';
});
const cells = computed(() => {
  if (!game.value) return [];
  const current = game.value;
  return current.revealed.map((open, index) => {
    const mineVisible = finished.value && current.mines[index];
    const wrongFlag = current.status === 'lost' && current.flags[index] && !current.mines[index];
    const flagVisible = !mineVisible && current.flags[index];
    const number = open && !current.mines[index] ? countAdjacent(current, index) : 0;
    const description = mineVisible ? (current.exploded === index ? '踩中的地雷' : '地雷') : wrongFlag ? '插错的旗子' :
      flagVisible ? '已插旗' : open ? (number ? `周围 ${number} 颗雷` : '安全空白格') : '未打开';
    return { index, mineVisible, flagVisible, number, wrongFlag,
      label: `第 ${Math.floor(index / current.cols) + 1} 行，第 ${index % current.cols + 1} 列，${description}`,
      classes: { opened: open || mineVisible, flagged: flagVisible, exploded: current.exploded === index,
        'wrong-flag': wrongFlag, 'won-mine': current.status === 'won' && current.mines[index] } };
  });
});
function persist() { if (game.value) save('minesweeper', { version: 2, game: game.value, mode: mode.value }); }
function goBack() { cancelNewGame(); uni.navigateBack(); }
function beginGame(difficulty) {
  pendingDifficulty.value = null;
  game.value = createMineGame(difficulty); chosenDifficulty.value = game.value.difficulty;
  mode.value = 'reveal'; suppressedTap = -1; persist();
}
function requestGame(difficulty) {
  if (!MINE_DIFFICULTIES.some(level => level.key === difficulty)) return;
  if (!game.value || finished.value) { beginGame(difficulty); return; }
  pendingDifficulty.value = difficulty;
}
function cancelNewGame() { pendingDifficulty.value = null; }
function confirmNewGame() {
  const difficulty = pendingDifficulty.value;
  cancelNewGame();
  if (difficulty) beginGame(difficulty);
}
function selectDifficulty(difficulty) {
  if (!MINE_DIFFICULTIES.some(level => level.key === difficulty)) return;
  if (!game.value) chosenDifficulty.value = difficulty;
  else if (difficulty !== game.value.difficulty) requestGame(difficulty);
}
function setMode(value) {
  if (finished.value || !['reveal', 'flag'].includes(value)) return;
  mode.value = value; suppressedTap = -1; persist();
}
function onCellTouchStart() { suppressedTap = -1; }
function onCellLongPress(index) {
  if (!game.value || finished.value) return;
  suppressedTap = index;
  if (toggleFlag(game.value, index)) persist();
}
function onCellTap(index) {
  if (suppressedTap === index) { suppressedTap = -1; return; }
  suppressedTap = -1;
  if (!game.value || finished.value) return;
  const changed = mode.value === 'flag' && !game.value.revealed[index] ? toggleFlag(game.value, index) : revealCell(game.value, index);
  if (changed) persist();
  else if (mode.value === 'flag' && !game.value.revealed[index] && !game.value.flags[index] && availableFlags.value === 0) {
    uni.showToast({ title: '旗子已用完，先取消一个标记', icon: 'none' });
  }
}
onHide(cancelNewGame);
onUnload(cancelNewGame);
onUnmounted(cancelNewGame);
</script>

<style scoped>
.mines-page { height: 100%; min-width: 0; display: flex; flex-direction: column; box-sizing: border-box; padding: 12px 16px 16px; background: var(--color-bg); }
button { margin: 0; padding: 0; border: 0; border-radius: 0; background: transparent; color: inherit; font: inherit; line-height: inherit; cursor: pointer; }
button::after { border: 0; }
button:focus-visible { outline: 2px solid var(--color-accent); outline-offset: 2px; z-index: 1; }
.top-bar { display: flex; flex-shrink: 0; align-items: center; justify-content: space-between; min-height: 44px; margin-bottom: 18px; }
.back-btn { font-size: 12px; color: var(--color-text-dim); min-height: 44px; }
.page-title { color: var(--color-accent); font-size: 15px; letter-spacing: 2px; }
.local-label { font-size: 11px; color: var(--color-text-dim); }
.content { flex: 1; height: 0; min-height: 0; overflow-y: auto; }
.main-content { width: 100%; min-width: 0; max-width: 600px; margin: 0 auto; padding-bottom: 12px; }
.difficulty-picker { display: flex; padding: 4px; border: 1px solid var(--color-border); border-radius: 12px; background: var(--color-bg-dark); }
.difficulty-btn { flex: 1; min-height: 54px; border-radius: 8px; font-size: 13px; color: var(--color-text-dim); }
.level-mines { display: block; font-size: 10px; margin-top: 3px; opacity: .75; }
.difficulty-btn.active { background: var(--color-accent); color: #251b12; font-weight: 600; }
.start-panel { text-align: center; padding: 48px 16px 24px; }
.start-mark { display: flex; justify-content: center; align-items: center; width: 112px; height: 112px; margin: 0 auto 32px; border: 1px solid #756047; border-radius: 16px; background: #30271e; box-shadow: inset 3px 3px 0 #53422d, inset -3px -3px 0 #1c1814; transform: rotate(-5deg); }
.start-mark .mine-symbol { transform: scale(2.2); }
.start-title { display: block; color: var(--color-accent-light); font-size: 26px; font-weight: 600; }
.rules { font-size: 13px; line-height: 1.9; color: var(--color-text-dim); margin: 20px 0 32px; }
.rules text { display: block; }
.primary-btn { width: 100%; min-height: 48px; padding: 12px; box-sizing: border-box; border-radius: 10px; background: var(--color-accent); color: #251b12; font-size: 14px; font-weight: 600; }
.board-heading { display: flex; align-items: center; justify-content: space-between; margin: 14px 0 8px; }
.flag-counter { display: flex; gap: 10px; align-items: center; }
.counter-value { font-size: 25px; color: var(--color-accent-light); font-variant-numeric: tabular-nums; min-width: 28px; }
.counter-label { font-size: 11px; color: var(--color-text-dim); }
.new-game-btn { color: var(--color-text-dim); font-size: 12px; min-height: 44px; padding-left: 20px; }
.board-spec { display: block; margin-bottom: 10px; font-size: 11px; color: var(--color-text-dim); }
.board-scroll { width: 100%; }
.mine-grid { display: grid; width: 100%; box-sizing: border-box; gap: 3px; padding: 5px; border: 1px solid #5c4a36; border-radius: 9px; background: #0c0c0b; }
.mine-cell { width: 100%; aspect-ratio: 1; min-width: 30px; min-height: 30px; position: relative; display: flex; align-items: center; justify-content: center; box-sizing: border-box; border-radius: 3px; border: 1px solid #544734; background: #332e26; box-shadow: inset 2px 2px 0 #514736, inset -2px -2px 0 #201c17; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; touch-action: manipulation; }
.mine-cell:active { background: #4a3a28; }
.mine-cell.opened { background: #20201e; box-shadow: none; border-color: #2c2a26; }
.mine-cell.flagged { background: #3a3024; }
.mine-cell.exploded { background: #783c32; border-color: #ff958c; }
.mine-cell.wrong-flag { border-color: #a95f54; }
.mine-cell.won-mine { background: #2a3321; border-color: #526043; }
.cell-number { font-size: clamp(18px, 4vw, 23px); line-height: 1; font-weight: 600; }
.number-1 { color: #82b7dd; } .number-2 { color: #a9ca89; } .number-3 { color: #f39784; }
.number-4 { color: #b7a3e2; } .number-5 { color: #dfb67e; } .number-6 { color: #80c7c2; }
.number-7 { color: #e0b2c5; } .number-8 { color: #d8d0c5; }
.mine-symbol { width: 12px; height: 12px; border-radius: 50%; background: #c8b399; position: relative; box-shadow: inset 2px 2px 0 #e9dcc7; }
.mine-symbol::before, .mine-symbol::after { content: ''; position: absolute; background: #c8b399; }
.mine-symbol::before { width: 20px; height: 2px; left: -4px; top: 5px; }
.mine-symbol::after { width: 2px; height: 20px; left: 5px; top: -4px; }
.flag-symbol { position: relative; width: 17px; height: 20px; flex-shrink: 0; }
.flag-symbol::before { content: ''; position: absolute; left: 3px; top: 1px; width: 1.5px; height: 18px; background: #d4a574; }
.flag-symbol::after { content: ''; position: absolute; left: 5px; top: 1px; border-top: 5px solid transparent; border-bottom: 5px solid transparent; border-left: 11px solid #d4a574; }
.wrong-mark { position: absolute; font-size: 29px; line-height: 1; color: #ff958c; }
.board-status { display: flex; align-items: center; justify-content: center; min-height: 44px; font-size: 11px; color: var(--color-text-dim); text-align: center; }
.success-text { color: #c5d9a7; } .danger-text { color: #ff958c; }
.mode-picker { display: flex; gap: 12px; margin-bottom: 18px; }
.mode-btn { flex: 1; min-height: 52px; border: 1px solid var(--color-border); border-radius: 9px; color: var(--color-text-dim); font-size: 14px; }
.mode-btn.active { background: var(--color-accent); border-color: var(--color-accent); color: #251b12; font-weight: 600; }
.play-help { display: block; font-size: 11px; line-height: 1.8; color: var(--color-text-dim); }
.save-caption { display: block; margin-top: 18px; font-size: 10px; line-height: 1.8; color: var(--color-text-dim); text-align: center; }
.result-panel { padding: 18px 16px; border: 1px solid #735143; border-radius: 12px; background: #2a201c; text-align: center; }
.result-panel.won { background: #20271c; border-color: #526043; }
.result-title { display: block; font-size: 20px; color: var(--color-accent-light); }
.result-copy { display: block; font-size: 11px; color: var(--color-text-dim); margin: 12px 0 18px; line-height: 1.8; }
.confirm-backdrop { position: fixed; inset: 0; z-index: 110; display: flex; align-items: center; justify-content: center; padding: 24px; box-sizing: border-box; background: rgba(0,0,0,.78); }
.confirm-panel { width: 100%; max-width: 360px; box-sizing: border-box; padding: 24px; border: 1px solid var(--color-border); border-radius: 16px; background: #1b1917; }
.confirm-title { display: block; font-size: 21px; font-weight: 600; color: var(--color-accent-light); }
.confirm-copy { display: block; font-size: 13px; line-height: 1.9; margin: 16px 0 24px; color: var(--color-text-dim); }
.cancel-btn { width: 100%; min-height: 48px; margin-top: 12px; border: 1px solid var(--color-border); border-radius: 10px; font-size: 14px; color: var(--color-text-dim); }
@media (max-width: 350px) { .mines-page { padding-left: 12px; padding-right: 12px; } .start-panel { padding-top: 32px; } .start-title { font-size: 24px; } }
</style>
