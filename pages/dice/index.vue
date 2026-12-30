<template>
  <view :style="pageStyle" class="dice-page">
    <view class="top-bar">
      <text class="back-btn" @click="goBack">← 百宝箱</text>
      <text class="page-title">骰子</text>
      <view></view>
    </view>

    <view class="dice-area" @click="roll" @touchstart="onTouchStart" @touchend="onTouchEnd" @touchcancel="cancelTouch">
      <view v-for="d in activeDice" :key="d.uid" class="dice-slot" :style="{ width: dieSize + 'px', height: (dieSize + 25) + 'px' }">
        <DiceCube
          :faces="getFaces(d.faces)"
          :size="dieSize"
          :canvas-id="'die-' + d.uid"
          :rolling="rolling"
          :result="d.result || 0"
          :material="getMaterial(d.material)"
        />
        <text class="die-label">{{ d.name }}</text>
      </view>
      <view v-if="activeDice.length === 0" class="empty-state">
        <text class="empty-icon">🎲</text>
        <text class="empty-text">请先在骰子库配置骰子</text>
      </view>
    </view>

    <view class="sum-display" v-if="lastResult !== null">
      <text class="sum-label">总点数</text>
      <text class="sum-value">{{ lastResult }}</text>
      <text class="sum-detail">{{ detailText }}</text>
    </view>

    <text class="roll-hint">点击、滑动或摇一摇掷骰</text>
    <view class="config-entry" @click="openLibrary">
      <text>⚙️ 配置骰子</text>
    </view>
  </view>
</template>

<script setup>
import { getPageStyle } from '@/utils/page-layout.js';
const pageStyle = getPageStyle();
import { computed, ref, onUnmounted } from 'vue';
import { onShow, onHide } from '@dcloudio/uni-app';
import DiceCube from '@/components/DiceCube.vue';
import { load } from '@/utils/storage.js';
import { MATERIALS, mergeDiceLibrary, DEFAULT_DICE_COMBO } from '@/utils/dice-presets.js';
import { playDiceShake, stopDiceShake } from '@/utils/sound.js';

const activeDice = ref([]);
const dieSize = computed(() => {
  const count = activeDice.value.length;
  if (count === 1) return 156;
  if (count <= 4) return 122;
  return count <= 6 ? 96 : 76;
});
const rolling = ref(false);
const lastResult = ref(null);
const detailText = ref('');
let accelCallback = null;
let rollTimer = null;
let touchStart = null;
let lastRollAt = -Infinity;
let pageVisible = false;
// #ifdef H5
let motionGranted = false;
let motionRequested = false;
// #endif

function loadCombo() {
  lastResult.value = null;
  detailText.value = '';
  const combo = load('dice_current', { dice: DEFAULT_DICE_COMBO });
  const library = mergeDiceLibrary(load('dice_library', []));
  // Expand: each die with count>1 becomes multiple individual dice
  activeDice.value = combo.dice.flatMap(dc => {
    const def = library.find(d => d.id === dc.id);
    if (!def) return [];
    return Array.from({ length: dc.count }, (_, i) => ({
      ...def,
      uid: `${dc.id}_${i}`,
    }));
  });
}

function getFaces(facesCount) {
  return Array.from({ length: facesCount }, (_, i) => i + 1);
}

function getMaterial(materialId) {
  return MATERIALS.find(m => m.id === materialId) || MATERIALS[0];
}

function roll() {
  if (rolling.value || activeDice.value.length === 0) return;
  // iOS browsers require the sensor permission request to follow a user gesture.
  // #ifdef H5
  const motion = window.DeviceMotionEvent;
  if (motion?.requestPermission && !motionRequested) {
    motionRequested = true;
    motion.requestPermission().then(permission => {
      motionGranted = permission === 'granted';
      if (motionGranted && pageVisible) startAccel();
    }).catch(() => {});
  }
  // #endif
  if (Date.now() - lastRollAt < 850) return;
  lastRollAt = Date.now();
  rolling.value = true;
  lastResult.value = null;
  playDiceShake();

  let total = 0;
  const details = [];

  // Roll each die and store individual results
  activeDice.value.forEach(d => {
    d.result = Math.floor(Math.random() * d.faces) + 1;
    total += d.result;
    details.push(`${d.name}: ${d.result}`);
  });

  clearTimeout(rollTimer);
  rollTimer = setTimeout(() => {
    rolling.value = false;
    stopDiceShake();
    lastResult.value = total;
    detailText.value = details.join(' · ');
  }, 800);
}

function onTouchStart(e) {
  const point = e.touches?.[0];
  touchStart = point ? { x: point.clientX ?? point.pageX, y: point.clientY ?? point.pageY } : null;
}

function onTouchEnd(e) {
  const point = e.changedTouches?.[0];
  if (touchStart && point && Math.hypot((point.clientX ?? point.pageX) - touchStart.x, (point.clientY ?? point.pageY) - touchStart.y) >= 30) roll();
  touchStart = null;
}

function cancelTouch() { touchStart = null; }

function startAccel() {
  if (accelCallback) return;
  // #ifdef H5
  if (!window.DeviceMotionEvent || (window.DeviceMotionEvent.requestPermission && !motionGranted)) return;
  // #endif
  accelCallback = data => {
    let threshold = 1.8; // WeChat reports acceleration in g.
    // #ifdef H5
    threshold = 15; // The H5 runtime forwards DeviceMotion values in m/s².
    // #endif
    if (Math.hypot(data.x, data.y, data.z) > threshold) roll();
  };
  uni.onAccelerometerChange(accelCallback);
  uni.startAccelerometer({ interval: 'game', fail() {} });
}

function stopActivity() {
  pageVisible = false;
  if (accelCallback) {
    uni.offAccelerometerChange(accelCallback);
    accelCallback = null;
    uni.stopAccelerometer({ fail() {} });
  }
  clearTimeout(rollTimer);
  rolling.value = false;
  cancelTouch();
  stopDiceShake();
}

function goBack() { uni.navigateBack(); }

function openLibrary() { uni.navigateTo({ url: '/pages/dice/library' }); }

onShow(() => {
  pageVisible = true;
  loadCombo();
  startAccel();
});
onHide(stopActivity);
onUnmounted(stopActivity);
</script>

<style scoped>
.dice-page {
  height: 100%;
  box-sizing: border-box;
  padding: 16px;
  background: var(--color-bg);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.top-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}
.back-btn { font-size: 12px; color: var(--color-text-dim); }
.page-title { font-size: 13px; color: var(--color-wood); letter-spacing: 1px; }

.dice-area {
  flex: 1;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-content: center;
  gap: 20px 10px;
  min-height: 160px;
  overflow-y: auto;
  padding: 36px 0;
  touch-action: pan-y;
}
.dice-slot {
  flex-direction: column;
  gap: 7px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.die-label { font-size: 11px; color: var(--color-text-dim); }
.roll-hint { text-align: center; font-size: 12px; color: var(--color-text-dim); margin: 12px 0; }
.empty-state { text-align: center; }
.empty-icon { font-size: 48px; display: block; margin-bottom: 8px; }
.empty-text { font-size: 12px; color: var(--color-text-dim); }

.sum-display {
  text-align: center;
  margin-bottom: 12px;
}
.sum-label { font-size: 11px; color: var(--color-text-dim); display: block; }
.sum-value {
  font-size: 42px;
  font-weight: bold;
  color: var(--color-text);
  text-shadow: 2px 2px 6px rgba(0,0,0,0.5);
  display: block;
}
.sum-detail { font-size: 10px; color: var(--color-text-muted); display: block; margin-top: 4px; }

.config-entry {
  text-align: center;
  padding: 14px;
  opacity: 1;
  font-size: 11px;
  color: var(--color-text-dim);
}
</style>
