<template>
  <view :style="pageStyle" class="breakout-page">
    <view class="top-bar">
      <button class="icon-btn" aria-label="返回其他" @click="goBack">←</button>
      <view class="difficulty-picker" role="group" aria-label="游戏难度">
        <button v-for="(option, index) in BREAKOUT_DIFFICULTIES" :key="option.key" class="difficulty-btn"
          :class="{ active: difficulty === option.key }" :aria-label="option.label" :aria-pressed="difficulty === option.key"
          @click="selectDifficulty(option.key)">{{ '▮'.repeat(index + 1) }}</button>
      </view>
      <button v-if="game" class="icon-btn" :aria-label="hud.status === 'playing' ? '暂停' : primaryLabel" :disabled="!canvasReady"
        @click="hud.status === 'playing' ? pauseGame() : primaryAction()">{{ hud.status === 'playing' ? 'Ⅱ' : ['cleared', 'over'].includes(hud.status) ? '↻' : '▶' }}</button>
      <view v-else class="header-space"></view>
    </view>
    <view v-if="!game" class="start-panel">
      <view class="start-art" aria-hidden="true"><view v-for="tile in 12" :key="tile" class="art-brick"></view><view class="art-ball"></view><view class="art-paddle"></view></view>
      <button class="play-btn" aria-label="开始游戏" @click="startNew(difficulty)">▶</button>
    </view>
    <template v-else>
      <view class="hud">
        <text class="lives" :aria-label="'剩余 ' + hud.lives + ' 条生命'">{{ '●'.repeat(hud.lives) }}{{ '○'.repeat(3 - hud.lives) }}</text>
        <view class="effects"><text v-if="hud.wide" class="effect-wide" :aria-label="'宽板剩余 ' + hud.wide + ' 秒'">↔ {{ hud.wide }}</text><text v-if="hud.slow" class="effect-slow" :aria-label="'慢球剩余 ' + hud.slow + ' 秒'">◷ {{ hud.slow }}</text></view>
        <text class="score" :aria-label="'得分 ' + hud.score">✧ {{ hud.score }}</text>
      </view>
      <view class="board-surface">
        <!-- #ifdef H5 -->
        <view id="breakout-canvas" class="game-canvas"></view>
        <!-- #endif -->
        <!-- #ifndef H5 -->
        <canvas id="breakout-canvas" canvas-id="breakout-canvas" type="2d" class="game-canvas" aria-label="打砖块游戏区"></canvas>
        <!-- #endif -->
        <view v-if="hud.status !== 'playing'" class="board-overlay" :class="{ docked: hud.status === 'ready' }">
          <text v-if="hud.status === 'cleared' || hud.status === 'over'" class="result-symbol" :class="{ won: hud.status === 'cleared' }" :aria-label="hud.status === 'cleared' ? '已清空' : '本局结束'">{{ hud.status === 'cleared' ? '✓' : '×' }}</text>
          <button class="play-btn" :aria-label="primaryLabel" :disabled="!canvasReady" @click="primaryAction">{{ canvasReady ? (['cleared', 'over'].includes(hud.status) ? '↻' : '▶') : '⋯' }}</button>
          <button v-if="hud.status === 'paused' || hud.status === 'ready'" class="shuffle-btn" aria-label="随机新局" @click="restart">↻</button>
          <text v-if="canvasError" class="canvas-error" role="alert" :aria-label="canvasError">!</text>
        </view>
      </view>
      <view class="control-pad" role="slider" tabindex="0" aria-label="左右滑动控制挡板" :aria-valuemin="0" :aria-valuemax="100" :aria-valuenow="paddlePercent"
        @touchstart="controlStart" @touchmove.stop.prevent="controlMove" @touchend="controlEnd" @touchcancel="controlEnd"
        @pointerdown="controlStart" @pointermove="pointerMove" @pointerup="controlEnd" @pointerleave="controlEnd" @keydown="controlKey">
        <view class="control-rail"><view class="control-thumb" :style="{ left: paddlePercent + '%' }"></view></view>
      </view>
    </template>
  </view>
</template>

<script setup>
import { computed, ref, shallowRef, nextTick, getCurrentInstance, onMounted, onUnmounted } from 'vue';
import { onHide, onUnload, onShow } from '@dcloudio/uni-app';
import { getPageStyle } from '@/utils/page-layout.js';
import { load, save } from '@/utils/storage.js';
import { WIDTH, BREAKOUT_DIFFICULTIES, createBreakout, restoreBreakout, movePaddle, launch, step, resizeField, snapshot } from '@/utils/breakout.js';
import { drawBreakout } from '@/utils/breakout-renderer.js';

const pageStyle = getPageStyle(), instance = getCurrentInstance();
const game = shallowRef(restoreBreakout(load('breakout')));
const difficulty = ref(game.value?.difficulty || 'easy');
const hud = ref({ lives: 3, score: 0, status: 'ready', wide: 0, slow: 0 });
const paddlePercent = ref(50), canvasReady = ref(false), canvasError = ref('');
let canvas = null, context = null, frame = null, previousAt = 0, lastSave = 0;
let rect = { left: 0, width: 360, height: 600 }, mounted = false, disposed = false, dragging = false;
let particles = [];
let pendingNewField = false;
const primaryLabel = computed(() => ({ ready: '发球', paused: '继续游戏', cleared: '随机新局', over: '随机新局' }[hud.value.status] || '发球'));
function syncHud() {
  if (!game.value) return;
  const g = game.value;
  const next = { lives: g.lives, score: g.score, status: g.status, wide: Math.ceil(g.effects.wide), slow: Math.ceil(g.effects.slow) };
  if (Object.keys(next).some(key => hud.value[key] !== next[key])) hud.value = next;
  paddlePercent.value = Math.round(g.paddle.x / WIDTH * 100);
}
syncHud();
function persist() { if (game.value) { save('breakout', snapshot(game.value)); lastSave = Date.now(); } }
function draw() { if (context && game.value) drawBreakout(context, game.value, particles); }
function stopLoop() {
  if (!frame) return;
  if (frame.kind === 'canvas') canvas?.cancelAnimationFrame(frame.id);
  // #ifdef H5
  else if (frame.kind === 'window') window.cancelAnimationFrame(frame.id);
  // #endif
  else clearTimeout(frame.id);
  frame = null;
}
function schedule() {
  if (canvas?.requestAnimationFrame) frame = { kind: 'canvas', id: canvas.requestAnimationFrame(tick) };
  // #ifdef H5
  else if (typeof window !== 'undefined' && window.requestAnimationFrame) frame = { kind: 'window', id: window.requestAnimationFrame(tick) };
  // #endif
  else frame = { kind: 'timer', id: setTimeout(tick, 1000 / 60) };
}
function tick() {
  frame = null;
  if (disposed || game.value?.status !== 'playing') return;
  const now = Date.now(), dt = Math.min(.05, Math.max(0, (now - previousAt) / 1000)); previousAt = now;
  const oldStatus = game.value.status;
  const hits = step(game.value, dt);
  for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
  particles = particles.filter(p => p.life > 0);
  for (const hit of hits) {
    const directions = hit.kind === 'blast' ? [-2, -1, 1, 2] : [-1, 1];
    for (const direction of directions) particles.push({ ...hit, vx: direction * 38, vy: Math.abs(direction) === 2 ? 24 : -42, life: .22 });
  }
  particles = particles.slice(-48);
  syncHud(); draw();
  if (now - lastSave > 2000 || game.value.status !== oldStatus) persist();
  if (game.value.status === 'playing') schedule();
}
function startLoop() { stopLoop(); previousAt = Date.now(); schedule(); }
function startNew(option = difficulty.value, seed) {
  stopLoop(); particles = [];
  if (seed === undefined) {
    seed = Math.floor(Math.random() * 4294967296);
    if (seed === game.value?.seed) seed = (seed + 1) >>> 0;
  }
  game.value = createBreakout(seed, option, canvasReady.value ? rect.height / rect.width * WIDTH : 600);
  pendingNewField = true;
  difficulty.value = game.value.difficulty; syncHud(); persist(); draw();
  if (mounted) nextTick(initCanvas);
}
function primaryAction() {
  if (!game.value) return;
  pendingNewField = false;
  if (game.value.status === 'ready') launch(game.value);
  else if (game.value.status === 'paused') game.value.status = 'playing';
  else if (['cleared', 'over'].includes(game.value.status)) { restart(); return; }
  syncHud(); persist(); draw();
  if (game.value.status === 'playing') startLoop();
}
function pauseGame() {
  if (game.value?.status === 'playing') game.value.status = 'paused';
  dragging = false; stopLoop(); syncHud(); persist(); draw();
}
function restart() { startNew(difficulty.value); }
function selectDifficulty(value) {
  if (!BREAKOUT_DIFFICULTIES.some(option => option.key === value) || difficulty.value === value) return;
  if (game.value) startNew(value); else difficulty.value = value;
}
function goBack() { pauseGame(); uni.navigateBack(); }
function inputX(event) {
  const touch = event.touches?.[0];
  const x = touch ? touch.clientX ?? touch.pageX ?? touch.x : event.clientX;
  return Number.isFinite(x) ? (x - rect.left) / rect.width * WIDTH : null;
}
function controlStart(event) { dragging = true; controlMove(event); }
function controlMove(event) {
  if (!game.value || !dragging) return;
  const x = inputX(event);
  if (x !== null) { movePaddle(game.value, x); syncHud(); draw(); }
}
function pointerMove(event) { if (event.pointerType !== 'touch') controlMove(event); }
function controlEnd() { dragging = false; }
function controlKey(event) {
  if (!game.value) return;
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault(); movePaddle(game.value, game.value.paddle.x + (event.key === 'ArrowLeft' ? -24 : 24)); syncHud(); draw();
  } else if (event.code === 'Space') { event.preventDefault(); if (game.value.status === 'playing') pauseGame(); else primaryAction(); }
}
function prepare(node, bounds) {
  if (disposed || !game.value || !node || !bounds?.width || !bounds?.height) { canvasError.value = '游戏区加载失败，请返回后重试。'; return; }
  if (game.value.status === 'playing') pauseGame();
  stopLoop(); canvas = node; rect = bounds;
  const ratio = Math.min(uni.getSystemInfoSync().pixelRatio || 1, 3);
  canvas.width = bounds.width * ratio; canvas.height = bounds.height * ratio;
  context = canvas.getContext('2d');
  if (!context) { canvasError.value = '当前设备暂时无法绘制游戏。'; return; }
  const height = bounds.height / bounds.width * WIDTH;
  if (pendingNewField) {
    game.value = createBreakout(game.value.seed, game.value.difficulty, height);
    pendingNewField = false;
  } else resizeField(game.value, height);
  context.scale(canvas.width / WIDTH, canvas.height / game.value.height);
  canvasReady.value = true; canvasError.value = ''; syncHud(); persist(); draw();
}
function initCanvas() {
  if (!game.value || disposed) return;
  // #ifdef MP-WEIXIN
  const query = uni.createSelectorQuery().in(instance.proxy);
  query.select('#breakout-canvas').fields({ node: true, size: true, rect: true }).exec(items => prepare(items[0]?.node, items[0]));
  // #endif
  // #ifdef H5
  const element = document.getElementById('breakout-canvas');
  if (!element) return;
  // 使用原生画布，避免框架的 DPR 代理和 ResizeSensor 重置手动绘制尺寸。
  let node = element.querySelector('canvas');
  if (!node) {
    node = document.createElement('canvas');
    node.style.cssText = 'display:block;width:100%;height:100%';
    node.setAttribute('aria-label', '打砖块游戏区');
    element.appendChild(node);
  }
  prepare(node, element.getBoundingClientRect());
  // #endif
}
function resize() { pauseGame(); nextTick(initCanvas); }
// #ifdef H5
function visibility() { if (document.hidden) pauseGame(); }
// #endif
function dispose() { if (disposed) return; pauseGame(); disposed = true; context = null; canvas = null; }
onMounted(() => {
  mounted = true; nextTick(initCanvas);
  // #ifdef H5
  document.addEventListener('visibilitychange', visibility); window.addEventListener('pagehide', pauseGame); window.addEventListener('resize', resize);
  // #endif
  // #ifdef MP-WEIXIN
  uni.onWindowResize?.(resize);
  // #endif
});
onHide(pauseGame); onUnload(dispose);
onShow(() => { if (mounted) nextTick(initCanvas); });
onUnmounted(() => {
  dispose();
  // #ifdef H5
  document.removeEventListener('visibilitychange', visibility); window.removeEventListener('pagehide', pauseGame); window.removeEventListener('resize', resize);
  // #endif
  // #ifdef MP-WEIXIN
  uni.offWindowResize?.(resize);
  // #endif
});
</script>

<style scoped>
.breakout-page { height: 100%; box-sizing: border-box; padding: 10px 16px max(12px, env(safe-area-inset-bottom)); background: var(--color-bg); display: flex; flex-direction: column; overflow: hidden; }
button { margin: 0; padding: 0; border: 0; background: transparent; color: inherit; font: inherit; line-height: inherit; border-radius: 0; cursor: pointer; }
button::after { border: 0; } button:focus-visible, .control-pad:focus-visible { outline: 2px solid var(--color-accent); outline-offset: 2px; } button[disabled] { opacity: .4; }
.top-bar { flex-shrink: 0; display: flex; justify-content: space-between; align-items: center; height: 44px; }
.icon-btn, .header-space { width: 44px; height: 44px; flex-shrink: 0; }
.icon-btn { font-size: 21px; color: var(--color-accent-light); }
.difficulty-picker { display: flex; gap: 5px; padding: 3px; border: 1px solid var(--color-border); border-radius: 22px; }
.difficulty-btn { min-width: 44px; min-height: 34px; padding: 4px 10px; font-size: 12px; letter-spacing: 2px; color: var(--color-text-dim); border-radius: 18px; }
.difficulty-btn.active { background: #443626; color: var(--color-accent-light); }
.hud { width: 100%; max-width: 450px; margin: 0 auto; height: 40px; flex-shrink: 0; display: flex; align-items: center; justify-content: space-between; gap: 12px; color: var(--color-text-dim); font-size: 13px; }
.lives { color: var(--color-accent); letter-spacing: 5px; font-size: 14px; }
.effects { flex: 1; display: flex; justify-content: center; gap: 12px; font-variant-numeric: tabular-nums; }
.effect-wide { color: #a9cda4; } .effect-slow { color: #9bc7df; }
.score { color: var(--color-accent-light); font-variant-numeric: tabular-nums; }
.board-surface { width: 100%; max-width: 450px; margin: 0 auto; flex: 1; height: 0; min-height: 180px; position: relative; border: 1px solid #3b3328; border-radius: 12px; box-sizing: border-box; overflow: hidden; background: #161714; }
.game-canvas { display: block; width: 100%; height: 100%; }
.board-overlay { position: absolute; inset: 0; display: flex; flex-direction: column; gap: 20px; align-items: center; justify-content: center; background: rgba(12,13,11,.48); }
.board-overlay.docked { background: transparent; }
.play-btn { display: flex; align-items: center; justify-content: center; width: 76px; height: 76px; padding-left: 3px; border: 1px solid #b58b5f; border-radius: 50%; background: #3e3022; color: var(--color-accent-light); font-size: 29px; box-shadow: 0 6px 24px #0004; }
.shuffle-btn { width: 48px; height: 48px; border-radius: 50%; color: var(--color-text-dim); font-size: 25px; }
.result-symbol { font-size: 36px; color: #bc806d; } .result-symbol.won { color: #a9cda4; }
.canvas-error { font-size: 24px; color: #bc806d; }
.control-pad { flex-shrink: 0; width: 100%; max-width: 450px; margin: 10px auto 0; height: 54px; box-sizing: border-box; padding: 25px 18px; border-radius: 12px; border: 1px solid var(--color-border); background: #201e19; touch-action: none; user-select: none; -webkit-user-select: none; cursor: ew-resize; }
.control-rail { position: relative; height: 2px; background: #50402e; margin: 0 6px; }
.control-thumb { position: absolute; top: -4px; width: 30px; height: 9px; margin-left: -15px; border-radius: 5px; background: var(--color-accent); }
.start-panel { width: 100%; max-width: 380px; box-sizing: border-box; margin: auto; padding: 20px 16px; display: flex; flex-direction: column; align-items: center; gap: 36px; }
.start-art { width: 150px; height: 135px; position: relative; display: grid; grid-template-columns: repeat(4,1fr); grid-auto-rows: 12px; gap: 5px; }
.art-brick { background: #bd9870; border-radius: 3px; } .art-brick:nth-child(3n) { background: #91a38a; }
.art-ball { position: absolute; left: 58px; top: 78px; width: 12px; height: 12px; border-radius: 50%; background: #f2e6d3; }
.art-paddle { position: absolute; width: 70px; height: 8px; bottom: 4px; left: 40px; border-radius: 5px; background: var(--color-accent); }
@media (max-height: 650px) { .control-pad { height: 46px; padding-top: 21px; } .play-btn { width: 64px; height: 64px; font-size: 26px; } .board-overlay { gap: 12px; } }
</style>
