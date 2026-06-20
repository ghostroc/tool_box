<template>
  <view class="wheel-page">
    <view class="top-bar">
      <text class="back-btn" @click="goBack">← 工具箱</text>
      <text class="page-title">转盘</text>
      <view class="top-actions">
        <text class="action-btn" @click="openTemplates">📋 模板</text>
        <text class="action-btn" @click="showHistory = true">🕐 历史</text>
      </view>
    </view>

    <view class="wheel-container">
      <WheelCanvas
        :canvasId="'main-wheel'"
        :size="260"
        :options="currentOptions"
        :colors="currentColors"
        :spinning="spinning"
      />
    </view>

    <view class="result-display" v-if="result">
      <text class="result-label">结果</text>
      <text class="result-value">{{ result }}</text>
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
      <text class="tags-label">当前选项（{{ currentOptions.length }}项）</text>
      <view class="tags-row">
        <view
          v-for="(opt, i) in currentOptions"
          :key="i"
          class="opt-tag"
          :style="{ backgroundColor: currentColors[i % currentColors.length] }"
        >
          <text>{{ opt }}</text>
        </view>
      </view>
    </view>

    <view v-if="showHistory" class="history-overlay" @click="showHistory = false">
      <view class="history-panel" @click.stop>
        <text class="history-title">历史记录</text>
        <view v-if="history.length === 0" class="history-empty">
          <text>暂无记录</text>
        </view>
        <view v-for="(h, i) in history" :key="i" class="history-item">
          <text class="hi-result">{{ h.result }}</text>
          <text class="hi-time">{{ formatTime(h.time) }}</text>
        </view>
        <text class="history-close" @click="showHistory = false">关闭</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import WheelCanvas from '@/components/WheelCanvas.vue';
import { load, save } from '@/utils/storage.js';
import { playWheelTick, stopWheelTick } from '@/utils/sound.js';

const DEFAULT_OPTIONS = ['火锅', '烧烤', '日料', '川菜', '意面'];
const DEFAULT_COLORS = ['#e74c3c', '#f1c40f', '#3498db'];

const currentOptions = ref([...DEFAULT_OPTIONS]);
const currentColors = ref([...DEFAULT_COLORS]);
const spinning = ref(false);
const result = ref('');
const history = ref([]);
const showHistory = ref(false);
let spinTimer = null;

function loadData() {
  const current = load('wheel_current', {
    options: DEFAULT_OPTIONS,
    colors: DEFAULT_COLORS,
  });
  currentOptions.value = current.options;
  currentColors.value = current.colors;
  history.value = load('wheel_history', []);
}

function spin() {
  if (spinning.value || currentOptions.value.length === 0) return;
  spinning.value = true;
  playWheelTick();

  const duration = 2000 + Math.random() * 2000;
  clearTimeout(spinTimer);
  spinTimer = setTimeout(() => {
    const idx = Math.floor(Math.random() * currentOptions.value.length);
    result.value = currentOptions.value[idx];
    spinning.value = false;
    stopWheelTick();

    const entry = {
      result: result.value,
      options: [...currentOptions.value],
      time: Date.now(),
    };
    history.value.unshift(entry);
    if (history.value.length > 5) history.value.pop();
    save('wheel_history', history.value);
  }, duration);
}

function openEdit() { uni.navigateTo({ url: '/pages/wheel/edit' }); }
function openTemplates() { uni.navigateTo({ url: '/pages/wheel/templates' }); }

function formatTime(ts) {
  const d = new Date(ts);
  return `${d.getMonth()+1}/${d.getDate()} ${d.getHours()}:${String(d.getMinutes()).padStart(2,'0')}`;
}

function goBack() { uni.navigateBack(); }

onMounted(loadData);

// Fix #10: reload data when returning from sub-pages
onShow(() => {
  loadData();
});

onUnmounted(() => {
  clearTimeout(spinTimer);
  stopWheelTick();
});
</script>

<style scoped>
.wheel-page {
  min-height: 100%;
  padding: 16px;
  background: linear-gradient(180deg, #3e5c3e 0%, #2d4a2d 100%);
}
.top-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}
.back-btn { font-size: 12px; color: var(--color-text-dim); }
.page-title { font-size: 13px; color: var(--color-wood); letter-spacing: 1px; }
.top-actions { display: flex; gap: 12px; }
.action-btn { font-size: 10px; color: var(--color-text-dim); }

.wheel-container { display: flex; justify-content: center; margin: 16px 0; }

.result-display { text-align: center; margin: 12px 0; }
.result-label { font-size: 11px; color: var(--color-text-dim); display: block; }
.result-value {
  font-size: 32px;
  font-weight: bold;
  color: var(--color-text);
  text-shadow: 1px 1px 3px rgba(0,0,0,0.5);
  display: block;
}

.wheel-actions {
  display: flex;
  justify-content: center;
  gap: 12px;
  margin-top: 12px;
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

.history-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
}
.history-panel {
  background: #3e5c3e;
  border-radius: 14px;
  padding: 20px;
  width: 80%;
  max-height: 60%;
  overflow-y: auto;
  border: 2px solid var(--color-wood);
}
.history-title { font-size: 14px; color: var(--color-wood); display: block; margin-bottom: 12px; }
.history-empty { text-align: center; padding: 20px; color: var(--color-text-muted); font-size: 13px; }
.history-item {
  display: flex;
  justify-content: space-between;
  padding: 8px 0;
  border-bottom: 1px solid rgba(255,255,255,0.06);
}
.hi-result { color: var(--color-text); font-size: 13px; }
.hi-time { color: var(--color-text-muted); font-size: 11px; }
.history-close {
  display: block;
  text-align: center;
  margin-top: 12px;
  color: var(--color-wood);
  font-size: 13px;
}
</style>
