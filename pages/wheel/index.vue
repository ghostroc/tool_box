<template>
  <view class="wheel-page">
    <view class="top-bar">
      <text class="back-btn" @click="goBack">← 百宝箱</text>
      <text class="page-title">转盘</text>
      <view class="top-actions">
        <text class="action-btn" @click="openTemplates">📋 模板</text>
      </view>
    </view>

    <view class="wheel-container">
      <WheelCanvas
        :canvasId="'main-wheel'"
        :size="260"
        :options="currentOptions"
        :spinning="spinning"
        :rotation="wheelRotation"
      />
    </view>

    <view class="wheel-actions">
      <view class="btn-spin" @click="spin">
        <text>{{ spinning ? '旋转中...' : '转动' }}</text>
      </view>
      <view class="btn-edit" @click="openEdit">
        <text>✏️ 编辑</text>
      </view>
    </view>

    <view class="option-tags" v-if="currentOptions.length > 0">
      <text class="tags-label">选项（{{ currentOptions.length }}项）</text>
      <view class="tags-row">
        <view
          v-for="(opt, i) in currentOptions"
          :key="i"
          class="opt-tag"
          :style="{ backgroundColor: (opt && typeof opt === 'object' ? opt.color : '#999') }"
        >
          <text>{{ typeof opt === 'string' ? opt : opt.text }}</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import WheelCanvas from '@/components/WheelCanvas.vue';
import { load } from '@/utils/storage.js';
import { playWheelTick, stopWheelTick } from '@/utils/sound.js';

const DEFAULT_OPTIONS = [
  { text: '火锅', color: '#e74c3c' },
  { text: '烧烤', color: '#f1c40f' },
  { text: '日料', color: '#3498db' },
  { text: '川菜', color: '#2ecc71' },
  { text: '意面', color: '#9b59b6' },
];

const currentOptions = ref([]);
const spinning = ref(false);
const wheelRotation = ref(0);
let spinTimer = null;

function loadData() {
  const current = load('wheel_current', { options: DEFAULT_OPTIONS });
  const raw = current.options || [];
  const fallbackColors = ['#e74c3c', '#f1c40f', '#3498db', '#2ecc71', '#9b59b6'];
  currentOptions.value = raw.map((o, i) => {
    if (typeof o === 'string') return { text: o, color: fallbackColors[i % fallbackColors.length] };
    return { text: o.text || '', color: o.color || fallbackColors[i % fallbackColors.length] };
  });
}

function spin() {
  if (spinning.value || currentOptions.value.length === 0) return;

  const N = currentOptions.value.length;
  const winnerIdx = Math.floor(Math.random() * N);

  // Segment i's center is at (i * 360/N + 180/N) degrees clockwise from top
  const anglePer = 360 / N;
  const segCenter = winnerIdx * anglePer + anglePer / 2;

  // CSS rotate(Xdeg) rotates clockwise. To bring segment at angle θ to the top,
  // we need to rotate by (360 - θ) degrees clockwise.
  const currentOffset = wheelRotation.value % 360;
  let targetOffset = (360 - segCenter) % 360;
  if (targetOffset <= currentOffset) targetOffset += 360;
  const spinAngle = (targetOffset - currentOffset) + (5 + Math.floor(Math.random() * 4)) * 360;
  const newRotation = wheelRotation.value + spinAngle;

  spinning.value = true;
  playWheelTick();

  nextTick(() => {
    wheelRotation.value = newRotation;
  });

  clearTimeout(spinTimer);
  spinTimer = setTimeout(() => {
    spinning.value = false;
    stopWheelTick();
  }, 4000);
}

function openEdit() { uni.navigateTo({ url: '/pages/wheel/edit' }); }
function openTemplates() { uni.navigateTo({ url: '/pages/wheel/templates' }); }

function goBack() { uni.navigateTo({ url: '/pages/index/index' }); }

onMounted(loadData);
onShow(() => { loadData(); });
onUnmounted(() => {
  clearTimeout(spinTimer);
  stopWheelTick();
});
</script>

<style scoped>
.wheel-page {
  min-height: 100vh;
  padding: 16px;
  background: var(--color-bg);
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
.top-actions { display: flex; gap: 12px; }
.action-btn { font-size: 10px; color: var(--color-text-dim); }

.wheel-container { flex: 1; display: flex; justify-content: center; align-items: center; margin: 8px 0; }

.wheel-actions {
  display: flex;
  justify-content: center;
  gap: 12px;
  margin-top: 8px;
}
.btn-spin {
  padding: 10px 32px;
  background: linear-gradient(135deg, var(--color-wood), var(--color-wood-dark));
  border-radius: 24px;
  font-size: 15px;
  font-weight: bold;
  color: #2d1f0a;
  box-shadow: 0 4px 12px rgba(0,0,0,0.3);
}
.btn-edit {
  padding: 10px 20px;
  background: rgba(255,255,255,0.08);
  border-radius: 24px;
  font-size: 15px;
  color: var(--color-wood);
}

.option-tags {
  margin-top: 20px;
  padding: 12px;
  background: rgba(0,0,0,0.15);
  border-radius: 10px;
}
.tags-label { font-size: 11px; color: var(--color-text-dim); display: block; margin-bottom: 8px; }
.tags-row { display: flex; flex-wrap: wrap; gap: 6px; }
.opt-tag {
  padding: 3px 10px;
  border-radius: 10px;
  font-size: 11px;
  color: #fff;
}
</style>
