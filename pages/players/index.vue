<template>
  <view class="players-page">
    <view class="top-bar">
      <text class="back-btn" @click="goBack">← 百宝箱</text>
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
  min-height: 100vh;
  padding: 16px;
  padding-bottom: 24px;
  background: var(--color-bg);
  display: flex;
  flex-direction: column;
}
.top-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}
.back-btn { font-size: 12px; color: var(--color-text-dim); }
.page-title { font-size: 13px; color: var(--color-wood); letter-spacing: 1px; }

.mode-tabs {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 10px;
  margin-bottom: 12px;
}
.mode-tab {
  padding: 8px 6px;
  background: rgba(255,255,255,0.06);
  border-radius: 10px;
  text-align: center;
  color: var(--color-text-dim);
  font-size: 12px;
  border: 1px solid transparent;
}
.mode-tab.active {
  background: linear-gradient(135deg, var(--color-wood), var(--color-wood-dark));
  color: #2d1f0a;
  font-weight: bold;
}

</style>
