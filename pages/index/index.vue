<template>
  <view class="home">
    <view class="home-header">
      <view class="header-info">
        <text class="header-title">工具箱</text>
        <text class="header-sub">{{ tools.length }} 个工具</text>
      </view>
      <view class="header-settings">⚙️</view>
    </view>

    <view class="tool-grid">
      <ToolCard
        v-for="tool in sortedTools"
        :key="tool.id"
        :icon="tool.icon"
        :title="tool.name"
        :description="tool.desc"
        @click="openTool(tool)"
      />
      <view class="placeholder-card">
        <text class="placeholder-plus">+</text>
        <text class="placeholder-text">更多工具</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import ToolCard from '@/components/ToolCard.vue';
import { load, save } from '@/utils/storage.js';
import { PRESET_DICE, DEFAULT_DICE_COMBO } from '@/utils/dice-presets.js';

const tools = ref([
  { id: 'dice', name: '骰子', desc: 'D6 · 可自定义', icon: 'dice' },
  { id: 'players', name: '玩家工具', desc: '抽人 · 分组 · 排序', icon: 'players' },
  { id: 'wheel', name: '转盘', desc: '随机决定 · 模板库', icon: 'wheel' },
]);

const sortedTools = computed(() => {
  const orderData = load('tool_order', []);
  const now = Date.now();
  return tools.value.slice().sort((a, b) => {
    const oa = orderData.find(o => o.id === a.id) || { useCount: 0, lastUsed: 0 };
    const ob = orderData.find(o => o.id === b.id) || { useCount: 0, lastUsed: 0 };
    // Normalize: hours since last use, capped. Recent + frequent = higher score.
    const hoursA = oa.lastUsed ? (now - oa.lastUsed) / 3600000 : Infinity;
    const hoursB = ob.lastUsed ? (now - ob.lastUsed) / 3600000 : Infinity;
    const sa = oa.useCount * 0.7 + Math.max(0, 100 - hoursA) * 0.3;
    const sb = ob.useCount * 0.7 + Math.max(0, 100 - hoursB) * 0.3;
    return sb - sa;
  });
});

function openTool(tool) {
  const orderData = load('tool_order', []);
  const entry = orderData.find(o => o.id === tool.id);
  if (entry) {
    entry.useCount++;
    entry.lastUsed = Date.now();
  } else {
    orderData.push({ id: tool.id, useCount: 1, lastUsed: Date.now() });
  }
  save('tool_order', orderData);

  const routes = {
    dice: '/pages/dice/index',
    wheel: '/pages/wheel/index',
    players: '/pages/players/index',
  };
  uni.navigateTo({ url: routes[tool.id] });
}

onMounted(() => {
  // Initialize all default data on first launch
  if (!load('tool_order')) {
    save('tool_order', tools.value.map(t => ({ id: t.id, useCount: 0, lastUsed: 0 })));
  }
  if (!load('dice_library')) save('dice_library', PRESET_DICE);
  if (!load('dice_current')) save('dice_current', { dice: DEFAULT_DICE_COMBO });
  // wheel_templates initialised by templates page on first visit
  if (!load('wheel_current')) {
    save('wheel_current', {
      options: [
        { text: '火锅', color: '#e74c3c' },
        { text: '烧烤', color: '#f1c40f' },
        { text: '日料', color: '#3498db' },
        { text: '川菜', color: '#2ecc71' },
        { text: '意面', color: '#9b59b6' },
      ],
    });
  }
  if (!load('wheel_history')) save('wheel_history', []);
});
</script>

<style scoped>
.home {
  min-height: 100%;
  padding: 16px;
  background: linear-gradient(180deg, var(--color-felt) 0%, var(--color-felt-dark) 100%);
}
.home-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}
.header-title {
  font-size: 14px;
  color: var(--color-wood);
  letter-spacing: 2px;
  display: block;
}
.header-sub {
  font-size: 11px;
  color: var(--color-text-muted);
}
.header-settings {
  width: 32px;
  height: 32px;
  background: rgba(255,255,255,0.08);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
}
.tool-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}
.placeholder-card {
  background: rgba(255,255,255,0.03);
  border-radius: 14px;
  padding: 16px;
  border: 2px dashed rgba(255,255,255,0.1);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 140px;
}
.placeholder-plus {
  font-size: 24px;
  color: rgba(255,255,255,0.2);
  margin-bottom: 4px;
}
.placeholder-text {
  font-size: 11px;
  color: rgba(255,255,255,0.25);
}
</style>
