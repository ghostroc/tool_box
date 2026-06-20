<template>
  <view class="players-page">
    <view class="top-bar">
      <text class="back-btn" @click="goBack">← 工具箱</text>
      <text class="page-title">玩家工具</text>
      <view></view>
    </view>

    <view class="mode-tabs">
      <view
        v-for="m in modes"
        :key="m.id"
        class="mode-tab"
        :class="{ active: currentMode === m.id }"
        @click="switchMode(m.id)"
      >
        <text>{{ m.icon }} {{ m.label }}</text>
      </view>
    </view>

    <PlayerTouchZone
      :key="zoneKey"
      :mode="currentMode"
      @touchCountChange="count = $event"
    />

    <view class="mode-hint">
      <text class="hint-title">{{ currentModeDef.icon }} {{ currentModeDef.label }}</text>
      <text class="hint-desc">{{ currentModeDef.revealHint }}</text>
    </view>

    <view class="reset-btn" @click="resetZone">
      <text>↻ 重新开始</text>
    </view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue';
import PlayerTouchZone from '@/components/PlayerTouchZone.vue';

const modes = [
  { id: 'draw', icon: '🎯', label: '抽人', revealHint: '随机保留 1 个光点' },
  { id: 'group', icon: '👥', label: '分组', revealHint: '随机分红/蓝两色' },
  { id: 'sort', icon: '🔢', label: '排序', revealHint: '显示带圈数字' },
];

const currentMode = ref('draw');
const count = ref(0);
const zoneKey = ref(0);

const currentModeDef = computed(() => modes.find(m => m.id === currentMode.value));

function switchMode(id) {
  currentMode.value = id;
  resetZone();
}

function resetZone() {
  zoneKey.value++;
}

function goBack() { uni.navigateTo({ url: '/pages/index/index' }); }
</script>

<style scoped>
.players-page {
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

.mode-tabs {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 10px;
  margin-bottom: 16px;
}
.mode-tab {
  padding: 10px;
  background: rgba(255,255,255,0.06);
  border-radius: 10px;
  text-align: center;
  color: var(--color-text-dim);
  font-size: 13px;
  border: 1px solid transparent;
}
.mode-tab.active {
  background: linear-gradient(135deg, var(--color-wood), var(--color-wood-dark));
  color: #2d1f0a;
  font-weight: bold;
}

.mode-hint {
  text-align: center;
  margin-top: 12px;
}
.hint-title { font-size: 14px; color: var(--color-wood); display: block; }
.hint-desc { font-size: 10px; color: var(--color-text-muted); display: block; margin-top: 4px; }

.reset-btn {
  text-align: center;
  margin-top: 16px;
  padding: 10px;
  color: var(--color-text-dim);
  font-size: 13px;
}
</style>
