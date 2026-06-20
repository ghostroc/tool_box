<template>
  <view class="templates-page">
    <view class="top-bar">
      <text class="back-btn" @click="goBack">← 转盘</text>
      <text class="page-title">模板库</text>
      <view></view>
    </view>

    <view class="template-list">
      <view
        v-for="tpl in templates"
        :key="tpl.id"
        class="template-card"
        @click="applyTemplate(tpl)"
      >
        <view class="tpl-header">
          <text class="tpl-icon">{{ tpl.icon }}</text>
          <view>
            <text class="tpl-name">{{ tpl.name }}</text>
            <text class="tpl-count">{{ tpl.options.length }} 个选项</text>
          </view>
        </view>
        <view class="tpl-options">
          <text
            v-for="(opt, i) in tpl.options.slice(0, 4)"
            :key="i"
            class="tpl-opt"
          >{{ opt }}</text>
          <text v-if="tpl.options.length > 4" class="tpl-more">+{{ tpl.options.length - 4 }}</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { save } from '@/utils/storage.js';

const templates = [
  {
    id: 'restaurant', icon: '🍽️', name: '今晚吃什么',
    options: ['火锅', '烧烤', '日料', '川菜', '意面', '泰国菜', '韩料', '粤菜'],
    colors: ['#e74c3c', '#f1c40f', '#3498db'],
  },
  {
    id: 'truth-dare', icon: '🎭', name: '真心话大冒险',
    options: ['真心话', '大冒险', '真心话', '大冒险', '真心话', '大冒险', '安全', '再来一次'],
    colors: ['#e74c3c', '#3498db'],
  },
  {
    id: 'punishment', icon: '😈', name: '惩罚游戏',
    options: ['俯卧撑10个', '深蹲20个', '唱歌一首', '模仿动物', '讲笑话', '憋笑30秒', '免罚！', '再来一次'],
    colors: ['#e74c3c', '#f1c40f', '#9b59b6'],
  },
  {
    id: 'drinks', icon: '🍻', name: '酒桌游戏',
    options: ['喝一杯', '指定人喝', '大家一起喝', '安全跳过', '喝半杯', '自罚两杯'],
    colors: ['#e74c3c', '#f1c40f', '#2ecc71'],
  },
  {
    id: 'quick-decision', icon: '🎯', name: '快速决定',
    options: ['做', '不做', '再想想'],
    colors: ['#2ecc71', '#e74c3c', '#f1c40f'],
  },
];

function applyTemplate(tpl) {
  save('wheel_current', {
    options: [...tpl.options],
    colors: [...tpl.colors],
  });
  uni.showToast({ title: '模板已套用', icon: 'success', duration: 1000 });
  setTimeout(() => uni.navigateBack(), 1000);
}

function goBack() { uni.navigateBack(); }
</script>

<style scoped>
.templates-page {
  min-height: 100%;
  padding: 16px;
  background: linear-gradient(180deg, #3e5c3e 0%, #2d4a2d 100%);
}
.top-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}
.back-btn { font-size: 12px; color: var(--color-text-dim); }
.page-title { font-size: 13px; color: var(--color-wood); letter-spacing: 1px; }

.template-list { display: flex; flex-direction: column; gap: 12px; }
.template-card {
  padding: 14px;
  background: rgba(255,255,255,0.05);
  border-radius: 12px;
  border: 1px solid var(--color-border);
}
.tpl-header { display: flex; align-items: center; gap: 12px; margin-bottom: 10px; }
.tpl-icon { font-size: 28px; }
.tpl-name { font-size: 14px; color: var(--color-text); font-weight: bold; display: block; }
.tpl-count { font-size: 11px; color: var(--color-text-muted); }
.tpl-options { display: flex; flex-wrap: wrap; gap: 6px; }
.tpl-opt {
  padding: 3px 8px;
  background: rgba(255,255,255,0.08);
  border-radius: 6px;
  font-size: 11px;
  color: var(--color-text-dim);
}
.tpl-more { font-size: 11px; color: var(--color-text-muted); align-self: center; }
</style>
