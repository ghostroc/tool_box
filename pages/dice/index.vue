<template>
  <view class="dice-page">
    <view class="top-bar">
      <text class="back-btn" @click="goBack">← 工具箱</text>
      <text class="page-title">骰子</text>
      <view class="library-btn" @click="openLibrary">
        <view class="dice-stack-icon">
          <view class="ds-back"><text>3</text></view>
          <view class="ds-front"><text>6</text></view>
        </view>
      </view>
    </view>

    <view class="dice-area" @touchmove="onSwipe">
      <view v-for="(d, idx) in activeDice" :key="idx" class="dice-slot">
        <DiceCube
          :faces="getFaces(d.faces)"
          :size="60"
          :rolling="rolling"
          :material="getMaterial(d.material)"
        />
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

    <view class="roll-hint">
      <text class="hint-icon">📳</text>
      <text class="hint-text">摇晃手机</text>
      <text class="hint-divider">·</text>
      <text class="hint-icon">👆</text>
      <text class="hint-text">滑动屏幕</text>
    </view>

    <view class="config-entry" @click="openLibrary">
      <text>⚙️ 配置骰子</text>
    </view>
  </view>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import DiceCube from '@/components/DiceCube.vue';
import { load, save } from '@/utils/storage.js';
import { MATERIALS, PRESET_DICE, DEFAULT_DICE_COMBO } from '@/utils/dice-presets.js';
import { playDiceShake, stopDiceShake } from '@/utils/sound.js';

const activeDice = ref([]);
const rolling = ref(false);
const lastResult = ref(null);
const detailText = ref('');
let accelCallback = null;
let rollTimer = null;

function loadCombo() {
  const combo = load('dice_current', { dice: DEFAULT_DICE_COMBO });
  const library = load('dice_library', PRESET_DICE);
  activeDice.value = combo.dice.map(dc => {
    const def = library.find(d => d.id === dc.id);
    return def ? { ...def, count: dc.count } : null;
  }).filter(Boolean);
}

function getFaces(facesCount) {
  return Array.from({ length: facesCount }, (_, i) => i + 1);
}

function getMaterial(materialId) {
  return MATERIALS.find(m => m.id === materialId) || MATERIALS[0];
}

function roll() {
  if (rolling.value || activeDice.value.length === 0) return;
  rolling.value = true;
  playDiceShake();

  let total = 0;
  const details = [];

  activeDice.value.forEach(d => {
    for (let i = 0; i < d.count; i++) {
      const result = Math.floor(Math.random() * d.faces) + 1;
      total += result;
      details.push(`${d.name}: ${result}`);
    }
  });

  clearTimeout(rollTimer);
  rollTimer = setTimeout(() => {
    rolling.value = false;
    stopDiceShake();
    lastResult.value = total;
    detailText.value = details.join(' · ');
  }, 800);
}

function onSwipe(e) {
  roll();
}

function startAccel() {
  accelCallback = (res) => {
    // Use accelerationIncludingGravity if available, fallback to acceleration
    const data = res.acceleration || res;
    const mag = Math.sqrt(data.x * data.x + data.y * data.y + data.z * data.z);
    // m/s²: gravity ~9.8, shake typically 15+
    if (mag > 15) {
      roll();
    }
  };
  uni.onAccelerometerChange(accelCallback);
}

function stopAccel() {
  if (accelCallback) {
    uni.offAccelerometerChange(accelCallback);
    accelCallback = null;
  }
  clearTimeout(rollTimer);
}

function goBack() { uni.navigateTo({ url: '/pages/index/index' }); }

function openLibrary() { uni.navigateTo({ url: '/pages/dice/library' }); }

onMounted(() => {
  loadCombo();
  startAccel();
});

// Fix #10: reload data when returning from sub-pages
onShow(() => {
  loadCombo();
});

onUnmounted(() => {
  stopAccel();
  stopDiceShake();
  clearTimeout(rollTimer);
});
</script>

<style scoped>
.dice-page {
  min-height: 100%;
  padding: 16px;
  background: linear-gradient(180deg, #3e5c3e 0%, #2d4a2d 100%);
  display: flex;
  flex-direction: column;
}
.top-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}
.back-btn { font-size: 12px; color: var(--color-text-dim); }
.page-title { font-size: 13px; color: var(--color-wood); letter-spacing: 1px; }

.dice-stack-icon {
  position: relative;
  width: 32px;
  height: 36px;
}
.ds-back {
  position: absolute;
  bottom: 0; left: 2px;
  width: 24px; height: 24px;
  background: linear-gradient(135deg, #b8956a, #8b6914);
  border-radius: 5px;
  display: flex; align-items: center; justify-content: center;
  font-size: 10px; font-weight: bold; color: #f5e6d3;
}
.ds-front {
  position: absolute;
  top: 0; right: 2px;
  width: 24px; height: 24px;
  background: linear-gradient(135deg, #f5e6d3, #d4a574);
  border-radius: 5px;
  display: flex; align-items: center; justify-content: center;
  font-size: 10px; font-weight: bold; color: #2d1f0a;
}

.dice-area {
  flex: 1;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  gap: 16px;
  min-height: 200px;
}
.dice-slot {
  width: 70px;
  height: 70px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.empty-state { text-align: center; }
.empty-icon { font-size: 48px; display: block; margin-bottom: 8px; }
.empty-text { font-size: 12px; color: var(--color-text-dim); }

.sum-display {
  text-align: center;
  margin: 16px 0;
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

.roll-hint {
  text-align: center;
  padding: 14px;
  background: rgba(0,0,0,0.12);
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-bottom: 12px;
}
.hint-icon { font-size: 18px; }
.hint-text { font-size: 12px; color: var(--color-text-dim); }
.hint-divider { color: var(--color-text-muted); }

.config-entry {
  text-align: center;
  padding: 8px;
  opacity: 0.5;
  font-size: 11px;
  color: var(--color-text-dim);
}
</style>
