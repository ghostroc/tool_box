<template>
  <view :style="pageStyle" class="edit-page">
    <view class="top-bar">
      <text class="back-btn" @click="goBack">← 转盘</text>
      <text class="page-title">编辑转盘</text>
      <text class="save-btn" @click="saveAndBack">完成</text>
    </view>

    <view class="section">
      <view class="section-head">
        <text class="section-title">选项</text>
        <text class="clear-btn" @click="clearAll">清空</text>
      </view>
      <view v-for="(opt, i) in options" :key="opt.uid || i" class="option-row">
        <view
          class="color-dot"
          :style="{ backgroundColor: opt.color }"
          @click="openColorPicker(i)"
        ></view>
        <input
          v-model="opt.text"
          class="option-input"
          :placeholder="'选项 ' + (i + 1)"
        />
        <text class="option-del" @click="removeOption(i)">✕</text>
      </view>
      <view class="add-option" @click="addOption">
        <text>+</text>
      </view>
    </view>

    <view class="section">
      <view class="btn-save-tpl" @click="saveAsTemplate">
        <text>📋 保存到模板库</text>
      </view>
    </view>

    <!-- 颜色选择弹窗 -->
    <view v-if="pickerOpen" class="color-overlay" @click="closeColorPicker">
      <view class="color-popup" @click.stop>
        <text class="popup-title">选择颜色</text>
        <view class="popup-grid">
          <view
            v-for="pc in PRESET_COLORS"
            :key="pc"
            class="popup-swatch"
            :class="{ selected: pc === options[pickerIndex]?.color }"
            :style="{ backgroundColor: pc }"
            @click="selectColor(pc)"
          ></view>
        </view>
        <text class="popup-close" @click="closeColorPicker">取消</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { getPageStyle } from '@/utils/page-layout.js';
const pageStyle = getPageStyle();
import { ref } from 'vue';
import { load, save } from '@/utils/storage.js';

const PRESET_COLORS = [
  '#e74c3c', '#f1c40f', '#3498db', '#2ecc71', '#9b59b6',
  '#e67e22', '#1abc9c', '#e91e63', '#00bcd4', '#ff9800',
];

const options = ref([]);
const pickerOpen = ref(false);
const pickerIndex = ref(-1);

function loadData() {
  const current = load('wheel_current', {
    options: ['火锅', '烧烤', '日料', '川菜', '意面'],
    colors: ['#e74c3c', '#f1c40f', '#3498db'],
  });
  const raw = current.options || [];
  const oldColors = current.colors || PRESET_COLORS;
  options.value = raw.map((o, i) => {
    if (typeof o === 'string') {
      return { uid: i + 1, text: o, color: oldColors[i % oldColors.length] };
    }
    return { uid: o.uid || i + 1, text: o.text || '', color: o.color || oldColors[i % oldColors.length] };
  });
  nextOptId = options.value.length + 1;
}

let nextOptId = 1;

function usedColors() {
  return new Set(options.value.map(o => o.color));
}

function pickUnusedColor() {
  const used = usedColors();
  const available = PRESET_COLORS.filter(c => !used.has(c));
  return available.length > 0 ? available[0] : PRESET_COLORS[options.value.length % PRESET_COLORS.length];
}

function addOption() {
  options.value.push({ uid: nextOptId++, text: '', color: pickUnusedColor() });
}

function removeOption(i) { options.value.splice(i, 1); }

function clearAll() {
  if (options.value.length === 0) return;
  options.value.splice(0);
  uni.showToast({ title: '已清空', icon: 'none', duration: 1000 });
}

function openColorPicker(i) {
  pickerIndex.value = i;
  pickerOpen.value = true;
}

function closeColorPicker() {
  pickerOpen.value = false;
  pickerIndex.value = -1;
}

function selectColor(color) {
  options.value[pickerIndex.value].color = color;
  closeColorPicker();
}

function saveAndBack() {
  const valid = options.value
    .map(o => ({ text: o.text.trim(), color: o.color }))
    .filter(o => o.text);
  save('wheel_current', {
    options: valid.length > 0 ? valid : [
      { text: '选项1', color: '#e74c3c' },
      { text: '选项2', color: '#f1c40f' },
    ],
  });
  uni.navigateBack();
}

function saveAsTemplate() {
  const valid = options.value.filter(o => o.text.trim());
  if (valid.length < 2) {
    uni.showToast({ title: '至少需要 2 个选项', icon: 'none', duration: 1500 });
    return;
  }
  const name = valid.slice(0, 3).map(o => o.text.trim()).join('·');
  const tpl = {
    id: 'tpl_' + Date.now(),
    icon: '🎲',
    name: name.length > 12 ? name.slice(0, 12) + '…' : name,
    options: valid.map(o => ({ text: o.text.trim(), color: o.color })),
  };
  const templates = load('wheel_templates', []);
  templates.push(tpl);
  save('wheel_templates', templates);
  uni.showToast({ title: '已保存到模板库', icon: 'success', duration: 1500 });
}

function goBack() { uni.navigateBack(); }

loadData();
</script>

<style scoped>
.edit-page {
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
.save-btn { font-size: 12px; color: var(--color-wood); font-weight: bold; }

.section { margin-bottom: 24px; }
.section-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}
.section-title {
  font-size: 11px;
  color: var(--color-text-dim);
  letter-spacing: 1px;
}
.clear-btn { font-size: 11px; color: #e74c3c; }
.option-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
}
.color-dot {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  flex-shrink: 0;
  border: 2px solid rgba(255,255,255,0.3);
}
.option-input {
  flex: 1;
  background: rgba(255,255,255,0.08);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  padding: 10px 12px;
  color: var(--color-text);
  font-size: 14px;
}
.option-del { color: #e74c3c; font-size: 12px; padding: 6px; }
.add-option {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 36px;
  border-radius: 8px;
  color: var(--color-text-dim);
  font-size: 18px;
  margin-top: 8px;
  margin-bottom: 8px;
}

/* 颜色弹窗 */
.color-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
}
.color-popup {
  background: #1e1e1e;
  border-radius: 14px;
  padding: 20px;
  width: 280px;
  border: 2px solid var(--color-wood);
}
.popup-title {
  font-size: 14px;
  color: var(--color-wood);
  display: block;
  text-align: center;
  margin-bottom: 14px;
}
.popup-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 10px;
  justify-items: center;
}
.popup-swatch {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  border: 3px solid transparent;
}
.popup-swatch.selected {
  border-color: #fff;
  box-shadow: 0 0 8px rgba(255,255,255,0.4);
}
.popup-close {
  display: block;
  text-align: center;
  margin-top: 14px;
  color: var(--color-text-dim);
  font-size: 13px;
}

.btn-save-tpl {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 40px;
  background: rgba(255,255,255,0.06);
  border-radius: 10px;
  border: 1px solid var(--color-border);
  color: var(--color-wood);
  font-size: 13px;
}
</style>
