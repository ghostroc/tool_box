<template>
  <view :style="pageStyle" class="other-page">
    <view class="top-bar">
      <text class="back-btn" @click="goBack">← 百宝箱</text>
      <text class="page-title">其他</text>
    </view>
    <view class="intro">
      <text class="eyebrow">桌游工具与小游戏</text>
      <text class="intro-title">一起玩，也可以独自玩。</text>
    </view>
    <view class="game-card" role="button" tabindex="0" @click="openDecrypto" @keydown.enter="openDecrypto">
      <view class="game-icon"><text>3</text><text>1</text><text>4</text></view>
      <view class="game-copy">
        <text class="game-name">谍报风云</text>
        <text class="game-description">密码卡 · 四词词卡</text>
      </view>
      <text class="game-arrow">→</text>
    </view>
    <view class="game-card" role="button" tabindex="0" @click="openSudoku" @keydown.enter="openSudoku">
      <view class="sudoku-icon" aria-hidden="true"><text v-for="(n, index) in [1, 0, 3, 0, 5, 0, 7, 0, 9]" :key="index">{{ n || '·' }}</text></view>
      <view class="game-copy">
        <text class="game-name">数独</text>
        <text class="game-description">三种难度 · 随时接着玩</text>
      </view>
      <text class="game-arrow">→</text>
    </view>
    <view class="game-card" role="button" tabindex="0" @click="openMinesweeper" @keydown.enter="openMinesweeper">
      <view class="mines-icon" aria-hidden="true"><view></view></view>
      <view class="game-copy"><text class="game-name">扫雷</text><text class="game-description">找出安全格 · 三种难度</text></view>
      <text class="game-arrow">→</text>
    </view>
    <view class="game-card" role="button" tabindex="0" @click="openBreakout" @keydown.enter="openBreakout">
      <view class="breakout-icon" aria-hidden="true"><text>▰ ▰ ▰</text><text>•</text><text>━</text></view>
      <view class="game-copy"><text class="game-name">打砖块</text><text class="game-description">滑动接球 · 随机地图</text></view>
      <text class="game-arrow">→</text>
    </view>
  </view>
</template>

<script setup>
import { getPageStyle } from '@/utils/page-layout.js';
const pageStyle = getPageStyle();
function goBack() { uni.navigateBack(); }
function openDecrypto() { uni.navigateTo({ url: '/pages/decrypto/index' }); }
function openSudoku() { uni.navigateTo({ url: '/pages/sudoku/index' }); }
function openMinesweeper() { uni.navigateTo({ url: '/pages/minesweeper/index' }); }
function openBreakout() { uni.navigateTo({ url: '/pages/breakout/index' }); }
</script>

<style scoped>
.other-page { height: 100%; box-sizing: border-box; padding: 16px; overflow-y: auto; background: var(--color-bg); }
.top-bar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 36px; }
.back-btn { font-size: 12px; color: var(--color-text-dim); padding: 8px 0; }
.page-title { font-size: 13px; color: var(--color-accent); letter-spacing: 1px; }
.intro, .game-card { max-width: 560px; margin-left: auto; margin-right: auto; }
.eyebrow { display: block; font-size: 12px; letter-spacing: 2px; color: var(--color-accent); }
.intro-title { display: block; font-size: 24px; line-height: 1.5; margin: 10px 0 28px; color: var(--color-accent-light); }
.game-card { display: flex; gap: 18px; align-items: center; padding: 24px 18px; margin-bottom: 16px; box-sizing: border-box; border: 1px solid var(--color-border); border-radius: 16px; background: var(--color-surface); cursor: pointer; }
.game-card:active { border-color: var(--color-accent); }
.game-icon { display: flex; gap: 3px; transform: rotate(-6deg); }
.game-icon text { display: block; background: var(--color-accent); color: #2d1f0a; width: 20px; line-height: 32px; border-radius: 3px; font-size: 22px; font-weight: 600; text-align: center; }
.game-copy { flex: 1; }
.game-name { display: block; font-size: 19px; font-weight: 600; }
.game-description { display: block; font-size: 12px; margin-top: 8px; color: var(--color-text-dim); }
.game-arrow { color: var(--color-accent); font-size: 24px; }
.sudoku-icon { flex-shrink: 0; display: grid; grid-template-columns: repeat(3, 1fr); width: 66px; height: 54px; transform: rotate(-6deg); border: 1px solid var(--color-accent-dark); border-radius: 4px; overflow: hidden; }
.sudoku-icon text { display: flex; align-items: center; justify-content: center; color: var(--color-accent); font-size: 12px; border: 1px solid #493626; }
.mines-icon { display: flex; flex-shrink: 0; justify-content: center; align-items: center; width: 66px; height: 54px; transform: rotate(-6deg); border: 1px solid var(--color-accent-dark); border-radius: 5px; background: #332b21; }
.mines-icon view { position: relative; width: 18px; height: 18px; border-radius: 50%; background: var(--color-accent); }
.mines-icon view::before, .mines-icon view::after { content: ''; position: absolute; background: var(--color-accent); }
.mines-icon view::before { width: 28px; height: 2px; left: -5px; top: 8px; }
.mines-icon view::after { width: 2px; height: 28px; left: 8px; top: -5px; }
.breakout-icon { flex-shrink: 0; width: 66px; height: 54px; border: 1px solid var(--color-accent-dark); border-radius: 5px; transform: rotate(-6deg); background: #242820; color: var(--color-accent); text-align: center; }
.breakout-icon text { display: block; height: 17px; line-height: 17px; font-size: 15px; }
</style>
