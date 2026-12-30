<template>
  <view :style="pageStyle" class="wheel-page">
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

    <view class="result-display" aria-live="polite">
      <text class="result-label">{{ spinning ? '正在为你决定…' : result ? '本次结果' : '转一转，把选择交给运气' }}</text>
      <text v-if="result" class="result-value">{{ result }}</text>
    </view>
    <view class="wheel-actions">
      <button class="btn-spin" :disabled="spinning" @click="spin">
        <text>{{ spinning ? '旋转中...' : '转动' }}</text>
      </button>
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
    <view v-if="history.length" class="history-section">
      <text class="tags-label">最近 5 次结果</text>
      <view v-for="(entry, i) in history" :key="entry.time + '-' + i" class="history-row">
        <text class="history-result">{{ entry.result }}</text>
        <text class="history-time">{{ formatTime(entry.time) }}</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { getPageStyle } from '@/utils/page-layout.js';
const pageStyle = getPageStyle();
import { ref, onMounted, onUnmounted, nextTick } from 'vue';
import { onShow, onHide } from '@dcloudio/uni-app';
import WheelCanvas from '@/components/WheelCanvas.vue';
import { load, save } from '@/utils/storage.js';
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
const result = ref('');
const history = ref([]);
const wheelRotation = ref(0);
let spinTimer = null;
let spinVersion = 0;

function loadData() {
  const savedHistory = load('wheel_history', []);
  history.value = Array.isArray(savedHistory) ? savedHistory.slice(0, 5) : [];
  const current = load('wheel_current', { options: DEFAULT_OPTIONS });
  const raw = current.options || [];
  const fallbackColors = ['#e74c3c', '#f1c40f', '#3498db', '#2ecc71', '#9b59b6'];
  const options = raw.map((o, i) => {
    if (typeof o === 'string') return { text: o, color: fallbackColors[i % fallbackColors.length] };
    return { text: o.text || '', color: o.color || fallbackColors[i % fallbackColors.length] };
  });
  if (JSON.stringify(options) !== JSON.stringify(currentOptions.value)) {
    result.value = '';
    wheelRotation.value = 0;
    currentOptions.value = options;
  }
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

  const version = ++spinVersion;
  const snapshot = currentOptions.value.map(o => ({ ...o }));
  result.value = '';
  spinning.value = true;
  playWheelTick(4000);

  nextTick(() => {
    if (version === spinVersion) wheelRotation.value = newRotation;
  });

  clearTimeout(spinTimer);
  spinTimer = setTimeout(() => {
    if (version !== spinVersion) return;
    spinning.value = false;
    stopWheelTick();
    result.value = snapshot[winnerIdx].text;
    history.value = [{ result: result.value, options: snapshot, time: Date.now() }, ...history.value].slice(0, 5);
    save('wheel_history', history.value);
  }, 4000);
}

function openEdit() { if (spinning.value) return; uni.navigateTo({ url: '/pages/wheel/edit' }); }
function openTemplates() { if (spinning.value) return; uni.navigateTo({ url: '/pages/wheel/templates' }); }

function goBack() { uni.navigateBack(); }

onMounted(loadData);
onShow(() => { loadData(); });
function stopSpin() {
  spinVersion++;
  clearTimeout(spinTimer);
  if (spinning.value) wheelRotation.value = 0;
  spinning.value = false;
  stopWheelTick();
}
function formatTime(time) {
  const date = new Date(time);
  return `${date.getMonth() + 1}/${date.getDate()} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}
onHide(stopSpin);
onUnmounted(stopSpin);
</script>

<style scoped>
.wheel-page {
  height: 100%;
  box-sizing: border-box;
  padding: 16px;
  background: var(--color-bg);
  display: flex;
  flex-direction: column;
  overflow-y: auto;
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

.wheel-container { flex: 1 0 280px; display: flex; justify-content: center; align-items: center; margin: 8px 0; }

.wheel-actions {
  display: flex;
  justify-content: center;
  gap: 12px;
  margin-top: 8px;
}
.btn-spin {
  margin: 0;
  line-height: 1.5;
  border: 0;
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

.result-display { text-align: center; padding: 8px 0 16px; }
.result-label { display: block; font-size: 12px; color: var(--color-text-dim); }
.result-value { display: block; font-size: 28px; font-weight: bold; color: var(--color-accent); margin-top: 8px; word-break: break-all; }
.history-section { padding: 16px 0; }
.history-row { display: flex; justify-content: space-between; gap: 16px; padding: 9px 0; border-bottom: 1px solid var(--color-border); font-size: 13px; }
.history-result { flex: 1; word-break: break-all; }
.history-time { color: var(--color-text-dim); font-size: 11px; flex-shrink: 0; }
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
