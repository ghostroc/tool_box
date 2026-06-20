<template>
  <view class="library-page">
    <view class="top-bar">
      <text class="back-btn" @click="goBack">← 骰子</text>
      <text class="page-title">骰子库</text>
      <text class="add-btn" @click="addCustom">+ 自定义</text>
    </view>

    <view class="section">
      <text class="section-title">预设骰子</text>
      <view class="dice-list">
        <view
          v-for="d in presets"
          :key="d.id"
          class="dice-item"
          :class="{ selected: isSelected(d.id) }"
        >
          <view class="dice-tag" @click="toggleDice(d)">{{ d.name }}</view>
          <text class="dice-info" @click="toggleDice(d)">{{ d.faces }}面 · {{ getMaterialName(d.material) }}</text>
          <view v-if="countOf(d.id) > 0" class="dice-count-controls">
            <view class="count-btn" @click.stop="decreaseDice(d)">−</view>
            <text class="count-num">{{ countOf(d.id) }}</text>
            <view class="count-btn" @click.stop="toggleDice(d)">+</view>
          </view>
          <view v-else class="dice-add-btn" @click.stop="toggleDice(d)">
            <text>+</text>
          </view>
        </view>
      </view>
    </view>

    <view class="section" v-if="customs.length > 0">
      <text class="section-title">自定义骰子</text>
      <view class="dice-list">
        <view
          v-for="d in customs"
          :key="d.id"
          class="dice-item"
          :class="{ selected: isSelected(d.id) }"
        >
          <view class="dice-tag" @click="toggleDice(d)">{{ d.name }}</view>
          <text class="dice-info" @click="toggleDice(d)">{{ d.faces }}面 · {{ getMaterialName(d.material) }}</text>
          <view v-if="countOf(d.id) > 0" class="dice-count-controls">
            <view class="count-btn" @click.stop="decreaseDice(d)">−</view>
            <text class="count-num">{{ countOf(d.id) }}</text>
            <view class="count-btn" @click.stop="toggleDice(d)">+</view>
          </view>
          <view v-else class="dice-add-btn" @click.stop="toggleDice(d)">
            <text>+</text>
          </view>
          <text class="delete-icon" @click.stop="removeCustom(d.id)">🗑️</text>
        </view>
      </view>
    </view>

    <view v-if="showAddForm" class="add-form">
      <text class="form-title">新建骰子</text>
      <input v-model="newDice.name" placeholder="名称" class="form-input" />
      <input v-model.number="newDice.faces" type="number" placeholder="面数" class="form-input" />
      <view class="material-picker">
        <text class="form-label">材质：</text>
        <view
          v-for="m in MATERIALS"
          :key="m.id"
          class="material-option"
          :class="{ active: newDice.material === m.id }"
          @click="newDice.material = m.id"
        >
          <view class="material-swatch" :style="{ background: m.color1 }"></view>
          <text>{{ m.name }}</text>
        </view>
      </view>
      <view class="form-actions">
        <text class="form-cancel" @click="showAddForm = false">取消</text>
        <text class="form-save" @click="saveCustom">保存</text>
      </view>
    </view>

    <view class="current-combo" v-if="selectedIds.length > 0">
      <text class="combo-label">当前组合：{{ selectedSummary }}</text>
    </view>
  </view>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { load, save } from '@/utils/storage.js';
import { MATERIALS, PRESET_DICE } from '@/utils/dice-presets.js';

const presets = ref(PRESET_DICE);
const customs = ref([]);
const selectedIds = ref([]);
const showAddForm = ref(false);
const newDice = ref({ name: '', faces: 6, material: 'wood' });

const allDice = computed(() => [...presets.value, ...customs.value]);

function loadData() {
  customs.value = load('dice_library', []).filter(d => !d.isPreset);
  const combo = load('dice_current', { dice: [] });
  selectedIds.value = (combo.dice || []).map(d => d.id);
}

function isSelected(id) { return selectedIds.value.includes(id); }

function countOf(id) {
  const combo = load('dice_current', { dice: [] });
  const d = (combo.dice || []).find(dc => dc.id === id);
  return d ? d.count : 0;
}

function toggleDice(dice) {
  const combo = load('dice_current', { dice: [] }) || { dice: [] };
  const idx = combo.dice.findIndex(dc => dc.id === dice.id);
  if (idx >= 0) {
    combo.dice[idx].count++;
  } else {
    combo.dice.push({ id: dice.id, count: 1 });
  }
  save('dice_current', combo);
  selectedIds.value = combo.dice.map(d => d.id);
  refreshCombo();
}

function decreaseDice(dice) {
  const combo = load('dice_current', { dice: [] }) || { dice: [] };
  const idx = combo.dice.findIndex(dc => dc.id === dice.id);
  if (idx >= 0) {
    combo.dice[idx].count--;
    if (combo.dice[idx].count <= 0) {
      combo.dice.splice(idx, 1);
    }
  }
  save('dice_current', combo);
  selectedIds.value = combo.dice.map(d => d.id);
  refreshCombo();
}

function addCustom() { showAddForm.value = true; }

function saveCustom() {
  const faceCount = Math.max(2, Math.min(100, parseInt(newDice.value.faces) || 6));
  const dice = {
    id: 'custom-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
    name: newDice.value.name || 'D' + faceCount,
    faces: faceCount,
    material: newDice.value.material,
    isPreset: false,
  };
  const library = load('dice_library', []);
  library.push(dice);
  save('dice_library', library);
  customs.value.push(dice);
  showAddForm.value = false;
  newDice.value = { name: '', faces: 6, material: 'wood' };
}

function removeCustom(id) {
  let library = load('dice_library', []);
  library = library.filter(d => d.id !== id);
  save('dice_library', library);
  customs.value = customs.value.filter(d => d.id !== id);
  const combo = load('dice_current', { dice: [] });
  combo.dice = combo.dice.filter(dc => dc.id !== id);
  save('dice_current', combo);
}

function getMaterialName(id) {
  return (MATERIALS.find(m => m.id === id) || {}).name || '木质';
}

const comboData = ref(load('dice_current', { dice: [] }));

function refreshCombo() {
  comboData.value = load('dice_current', { dice: [] });
}

const selectedSummary = computed(() => {
  const combo = comboData.value; // reactive dependency
  return (combo.dice || []).map(dc => {
    const def = allDice.value.find(d => d.id === dc.id);
    return def ? `${def.name} x${dc.count}` : '';
  }).filter(Boolean).join(', ');
});

function goBack() { uni.navigateBack(); }

onMounted(loadData);
</script>

<style scoped>
.library-page {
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
.add-btn { font-size: 12px; color: var(--color-wood); }

.section { margin-bottom: 20px; }
.section-title {
  font-size: 11px;
  color: var(--color-text-dim);
  letter-spacing: 1px;
  display: block;
  margin-bottom: 10px;
}
.dice-list { display: flex; flex-direction: column; gap: 8px; }
.dice-item {
  display: flex;
  align-items: center;
  padding: 12px 14px;
  background: rgba(255,255,255,0.06);
  border-radius: 10px;
  border: 1px solid var(--color-border);
  gap: 10px;
}
.dice-item.selected {
  border-color: var(--color-wood);
  background: rgba(196,169,125,0.1);
}
.dice-tag {
  padding: 4px 10px;
  background: var(--color-wood);
  color: #2d1f0a;
  border-radius: 6px;
  font-size: 12px;
  font-weight: bold;
}
.dice-info { font-size: 11px; color: var(--color-text-dim); flex: 1; }
.dice-count-controls {
  display: flex;
  align-items: center;
  gap: 6px;
}
.count-btn {
  width: 24px;
  height: 24px;
  background: rgba(196,169,125,0.2);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  color: var(--color-wood);
  border: 1px solid var(--color-wood);
}
.count-num {
  font-size: 13px;
  font-weight: bold;
  color: var(--color-wood);
  min-width: 16px;
  text-align: center;
}
.dice-add-btn {
  width: 28px;
  height: 28px;
  background: var(--color-wood);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  color: #2d1f0a;
  font-weight: bold;
}
.delete-icon { font-size: 16px; padding: 4px; }

.add-form {
  margin-top: 16px;
  padding: 16px;
  background: rgba(255,255,255,0.04);
  border-radius: 10px;
  border: 1px solid var(--color-border);
}
.form-title {
  font-size: 13px;
  color: var(--color-wood);
  display: block;
  margin-bottom: 10px;
}
.form-input {
  background: rgba(255,255,255,0.08);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  padding: 8px 12px;
  color: var(--color-text);
  font-size: 13px;
  margin-bottom: 8px;
}
.form-label { font-size: 12px; color: var(--color-text-dim); display: block; margin: 8px 0 4px; }
.material-picker { display: flex; gap: 8px; margin: 8px 0; flex-wrap: wrap; }
.material-option {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  background: rgba(255,255,255,0.06);
  border-radius: 6px;
  font-size: 11px;
  color: var(--color-text-dim);
  border: 1px solid transparent;
}
.material-option.active {
  border-color: var(--color-wood);
  color: var(--color-wood);
}
.material-swatch {
  width: 14px;
  height: 14px;
  border-radius: 4px;
}
.form-actions { display: flex; justify-content: flex-end; gap: 12px; margin-top: 12px; }
.form-cancel { font-size: 12px; color: var(--color-text-dim); }
.form-save { font-size: 12px; color: var(--color-wood); font-weight: bold; }

.current-combo {
  position: fixed;
  bottom: 16px;
  left: 16px;
  right: 16px;
  padding: 12px;
  background: rgba(0,0,0,0.5);
  border-radius: 10px;
  border: 1px solid var(--color-wood);
}
.combo-label { font-size: 12px; color: var(--color-wood); }
</style>
