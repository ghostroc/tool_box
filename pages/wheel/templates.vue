<template>
  <view :style="pageStyle" class="templates-page">
    <view class="top-bar">
      <text class="back-btn" @click="goBack">← 转盘</text>
      <text class="page-title">模板库</text>
      <view></view>
    </view>

    <view class="template-list">
      <view v-if="templates.length === 0" class="empty-hint">
        <text>暂无模板，去编辑页保存吧</text>
      </view>
      <view
        v-for="(tpl, i) in templates"
        :key="tpl.id"
        class="template-card"
        @click="applyTemplate(tpl)"
      >
        <view class="tpl-header">
          <text class="tpl-icon">{{ tpl.icon }}</text>
          <view style="flex:1">
            <text class="tpl-name">{{ tpl.name }}</text>
            <text class="tpl-count">{{ tpl.options.length }} 个选项</text>
          </view>
          <text class="tpl-del" @click.stop="deleteTemplate(i)">✕</text>
        </view>
        <view class="tpl-options">
          <text
            v-for="(opt, j) in tpl.options.slice(0, 5)"
            :key="j"
            class="tpl-opt"
          >{{ typeof opt === 'string' ? opt : opt.text }}</text>
          <text v-if="tpl.options.length > 5" class="tpl-more">+{{ tpl.options.length - 5 }}</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { getPageStyle } from '@/utils/page-layout.js';
const pageStyle = getPageStyle();
import { ref } from 'vue';
import { load, save } from '@/utils/storage.js';

const BUILTIN_TEMPLATES = [
  {
    id: 'restaurant', icon: '🍽️', name: '今晚吃什么',
    options: withColors(['火锅', '烧烤', '日料', '川菜', '意面', '泰国菜', '韩料', '粤菜'], ['#e74c3c', '#f1c40f', '#3498db']),
  },
  {
    id: 'punishment', icon: '😈', name: '惩罚游戏',
    options: withColors(['俯卧撑10个', '深蹲20个', '唱歌一首', '模仿动物', '讲笑话', '憋笑30秒', '免罚！', '再来一次'], ['#e74c3c', '#f1c40f', '#9b59b6']),
  },
  {
    id: 'quick-decision', icon: '🎯', name: '快速决定',
    options: withColors(['做', '不做', '再想想'], ['#2ecc71', '#e74c3c', '#f1c40f']),
  },
];

function withColors(texts, colors) {
  return texts.map((t, i) => ({ text: t, color: colors[i % colors.length] }));
}

const templates = ref([]);

function loadTemplates() {
  const saved = load('wheel_templates', null);
  if (saved) {
    templates.value = saved;
  } else {
    templates.value = BUILTIN_TEMPLATES.map(t => ({ ...t, options: t.options.map(o => ({ ...o })) }));
    save('wheel_templates', templates.value);
  }
}

function deleteTemplate(i) {
  templates.value.splice(i, 1);
  save('wheel_templates', templates.value);
}

function applyTemplate(tpl) {
  save('wheel_current', {
    options: tpl.options.map(o => ({ text: o.text, color: o.color })),
  });
  uni.showToast({ title: '模板已套用', icon: 'success', duration: 1000 });
  setTimeout(() => uni.navigateBack(), 1000);
}

function goBack() { uni.navigateBack(); }

loadTemplates();
</script>

<style scoped>
.templates-page {
  height: 100%;
  box-sizing: border-box;
  padding: 16px;
  background: var(--color-bg);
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

.empty-hint { text-align: center; padding: 40px 0; color: var(--color-text-muted); font-size: 13px; }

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
.tpl-del { color: #e74c3c; font-size: 14px; padding: 6px; flex-shrink: 0; }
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
