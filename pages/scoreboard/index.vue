<template>
  <view :style="pageStyle" class="scoreboard-page">
    <view class="top-bar">
      <text class="back-btn" @click="goBack">← 百宝箱</text>
      <text class="page-title">记分板</text>
      <text class="board-count">{{ scores.length }} 个板</text>
    </view>

    <scroll-view scroll-y class="boards" :scroll-into-view="lastAddedBoard" scroll-with-animation>
      <view class="board-list">
        <view v-for="(score, index) in scores" :id="'board-' + index" :key="index" class="score-card">
          <text class="board-name">记分板 {{ index + 1 }}</text>
          <text class="score" :class="{ negative: score < 0 }" aria-live="polite">{{ score }}</text>
          <view class="score-actions">
            <button class="score-btn subtract" :aria-label="'记分板' + (index + 1) + '减10分'" @click="changeScore(index, -10)">−10</button>
            <button class="score-btn subtract" :aria-label="'记分板' + (index + 1) + '减1分'" @click="changeScore(index, -1)">−1</button>
            <button class="score-btn add" :aria-label="'记分板' + (index + 1) + '加1分'" @click="changeScore(index, 1)">+1</button>
            <button class="score-btn add" :aria-label="'记分板' + (index + 1) + '加10分'" @click="changeScore(index, 10)">+10</button>
          </view>
        </view>
      </view>
    </scroll-view>

    <view class="page-footer">
      <button class="add-board" @click="addBoard">+ 添加记分板</button>
      <text class="save-hint">分数自动保存，下次打开继续记分</text>
    </view>
  </view>
</template>

<script setup>
import { ref, nextTick } from 'vue';
import { load, save } from '@/utils/storage.js';
import { getPageStyle } from '@/utils/page-layout.js';

const pageStyle = getPageStyle();
const savedScores = load('scoreboards', null);
const scores = ref(Array.isArray(savedScores) && savedScores.length
  ? savedScores.map(score => Number.isSafeInteger(score) ? score : 0)
  : [0]);
const lastAddedBoard = ref('');

function changeScore(index, amount) {
  const score = scores.value[index] + amount;
  if (!Number.isSafeInteger(score)) return;
  scores.value[index] = score;
  save('scoreboards', scores.value);
}

function addBoard() {
  scores.value.push(0);
  save('scoreboards', scores.value);
  nextTick(() => {
    lastAddedBoard.value = 'board-' + (scores.value.length - 1);
    // The raw-Vite H5 entry renders scroll-view as a custom HTML element.
    // #ifdef H5
    document.getElementById(lastAddedBoard.value)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    // #endif
  });
}

function goBack() { uni.navigateBack(); }
</script>

<style scoped>
.scoreboard-page { height: 100%; box-sizing: border-box; padding: 16px; background: var(--color-bg); display: flex; flex-direction: column; overflow: hidden; }
.top-bar { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 20px; flex-shrink: 0; }
.back-btn { font-size: 12px; color: var(--color-text-dim); padding: 8px 0; }
.page-title { font-size: 13px; color: var(--color-accent); letter-spacing: 1px; }
.board-count { font-size: 11px; color: var(--color-text-dim); }
.boards { display: block; flex: 1; height: 0; min-height: 0; overflow-y: auto; }
.board-list { display: flex; flex-direction: column; gap: 16px; max-width: 560px; margin: 0 auto; padding-bottom: 4px; }
.score-card { flex-shrink: 0; padding: 20px; background: var(--color-surface); border: 1px solid var(--color-border); border-radius: 18px; }
.board-name { display: block; font-size: 13px; color: var(--color-text-dim); }
.score { display: block; padding: 24px 0 30px; font-size: 72px; line-height: 1.2; font-weight: 600; font-variant-numeric: tabular-nums; text-align: center; color: var(--color-accent-light); overflow-wrap: anywhere; word-break: break-all; }
.score.negative { color: var(--color-accent); }
.score-actions { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
.score-btn { box-sizing: border-box; margin: 0; padding: 0; min-width: 0; width: 100%; height: 52px; line-height: 50px; border-radius: 12px; font-size: 20px; font-weight: 600; border: 1px solid var(--color-border); touch-action: manipulation; }
.score-btn::after, .add-board::after { border: 0; }
.subtract { background: rgba(255,255,255,.04); color: var(--color-text); }
.add { background: var(--color-accent); color: #2d1f0a; border-color: var(--color-accent); }
.score-btn:active, .add-board:active { opacity: .7; }
.page-footer { flex-shrink: 0; padding-top: 16px; width: 100%; max-width: 560px; align-self: center; }
.add-board { box-sizing: border-box; margin: 0; width: 100%; min-height: 48px; padding: 0 16px; line-height: 46px; border-radius: 12px; border: 1px dashed var(--color-accent-dark); background: transparent; color: var(--color-accent); font-size: 15px; }
.save-hint { display: block; margin-top: 12px; text-align: center; font-size: 11px; color: var(--color-text-dim); }
</style>
