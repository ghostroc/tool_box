<template>
  <view class="edit-page">
    <view class="top-bar">
      <text class="back-btn" @click="goBack">← 转盘</text>
      <text class="page-title">编辑转盘</text>
      <text class="save-btn" @click="saveAndBack">完成</text>
    </view>

    <view class="section">
      <text class="section-title">选项</text>
      <view v-for="(opt, i) in options" :key="opt.uid || i" class="option-row">
        <view class="color-dot" :style="{ backgroundColor: colors[i % colors.length] }"></view>
        <input
          v-model="opt.text"
          class="option-input"
          :placeholder="'选项 ' + (i + 1)"
        />
        <text class="option-del" @click="removeOption(i)">✕</text>
      </view>
      <view class="add-option" @click="addOption">
        <text>+ 添加选项</text>
      </view>
    </view>

    <view class="section">
      <text class="section-title">配色</text>
      <view class="color-picker">
        <view
          v-for="(c, i) in colors"
          :key="i"
          class="color-swatch"
          :style="{ backgroundColor: c }"
          :class="{ active: i === activeColor }"
          @click="activeColor = i"
        ></view>
        <view class="color-add" @click="addColor">+</view>
      </view>
      <text class="color-hint">点击色块后，从下方选择新颜色</text>
      <view class="preset-colors">
        <view
          v-for="pc in PRESET_COLORS"
          :key="pc"
          class="preset-color"
          :style="{ backgroundColor: pc }"
          @click="applyColor(pc)"
        ></view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { load, save } from '@/utils/storage.js';

const PRESET_COLORS = [
  '#e74c3c', '#f1c40f', '#3498db', '#2ecc71', '#9b59b6',
  '#e67e22', '#1abc9c', '#e91e63', '#00bcd4', '#ff9800',
];

const options = ref([]);
const colors = ref([]);
const activeColor = ref(0);

function loadData() {
  const current = load('wheel_current', {
    options: ['火锅', '烧烤', '日料', '川菜', '意面'],
    colors: ['#e74c3c', '#f1c40f', '#3498db'],
  });
  // Normalize options to { uid, text } objects
  const raw = current.options || [];
  options.value = raw.map((o, i) => typeof o === 'string' ? { uid: i + 1, text: o } : o);
  nextOptId = options.value.length + 1;
  colors.value = [...current.colors];
}

let nextOptId = 1;
function addOption() { options.value.push({ uid: nextOptId++, text: '' }); }
function removeOption(i) { options.value.splice(i, 1); }
function addColor() { colors.value.push('#95a5a6'); }

function applyColor(color) {
  colors.value[activeColor.value] = color;
}

function saveAndBack() {
  const texts = options.value.map(o => (typeof o === 'string' ? o : o.text).trim()).filter(Boolean);
  save('wheel_current', {
    options: texts.length > 0 ? texts : ['选项1', '选项2'],
    colors: colors.value,
  });
  uni.navigateBack();
}

function goBack() { uni.navigateBack(); }

loadData();
</script>

<style scoped>
.edit-page {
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
.save-btn { font-size: 12px; color: var(--color-wood); font-weight: bold; }

.section { margin-bottom: 24px; }
.section-title {
  font-size: 11px;
  color: var(--color-text-dim);
  letter-spacing: 1px;
  display: block;
  margin-bottom: 10px;
}
.option-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}
.color-dot { width: 16px; height: 16px; border-radius: 50%; flex-shrink: 0; }
.option-input {
  flex: 1;
  background: rgba(255,255,255,0.08);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  padding: 8px 12px;
  color: var(--color-text);
  font-size: 13px;
}
.option-del { color: #e74c3c; font-size: 16px; padding: 4px; }
.add-option {
  padding: 10px;
  text-align: center;
  background: rgba(255,255,255,0.04);
  border-radius: 8px;
  border: 1px dashed rgba(255,255,255,0.15);
  color: var(--color-text-dim);
  font-size: 12px;
}

.color-picker { display: flex; gap: 8px; flex-wrap: wrap; }
.color-swatch {
  width: 28px;
  height: 28px;
  border-radius: 8px;
  border: 2px solid transparent;
}
.color-swatch.active { border-color: #fff; }
.color-add {
  width: 28px;
  height: 28px;
  border-radius: 8px;
  border: 1px dashed rgba(255,255,255,0.2);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--color-text-dim);
  font-size: 16px;
}
.color-hint { font-size: 10px; color: var(--color-text-muted); display: block; margin: 8px 0; }
.preset-colors { display: flex; gap: 6px; flex-wrap: wrap; }
.preset-color {
  width: 26px;
  height: 26px;
  border-radius: 6px;
}
</style>
