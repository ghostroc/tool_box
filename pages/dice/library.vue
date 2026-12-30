<template>
  <view :style="pageStyle" class="library-page">
    <view class="top-bar">
      <text class="back-btn" @click="goBack">← 骰子</text>
      <text class="page-title">骰子库</text>
      <text class="add-btn" @click="addCustom">+ 自定义</text>
    </view>

    <view v-for="section in sections" :key="section.title" class="section">
      <text class="section-title">{{ section.title }}</text>
      <view class="dice-list">
        <view v-for="d in section.items" :key="d.id" class="dice-item" :class="{ selected: isSelected(d.id) }">
          <view class="dice-row">
            <button class="dice-tag" @click="toggleDice(d)">{{ d.name }}</button>
            <button class="finish-btn" :aria-label="d.name + ' 材质 ' + getMaterialName(d.material)"
              :aria-expanded="editingId === d.id" @click="editingId = editingId === d.id ? '' : d.id">
              <view class="material-swatch" :style="{ background: swatch(d.material) }"></view>
              <text>{{ getMaterialName(d.material) }} {{ editingId === d.id ? '⌃' : '⌄' }}</text>
            </button>
            <view class="dice-count-controls">
              <button v-if="countOf(d.id)" class="count-btn" :aria-label="'减少 ' + d.name" @click="decreaseDice(d)">−</button>
              <text v-if="countOf(d.id)" class="count-num">{{ countOf(d.id) }}</text>
              <button class="count-btn" :aria-label="'增加 ' + d.name" @click="toggleDice(d)">+</button>
            </view>
            <button v-if="!d.isPreset" class="delete-icon" :aria-label="'删除 ' + d.name" @click="removeCustom(d.id)">×</button>
          </view>
          <view v-if="editingId === d.id" class="finish-options">
            <button v-for="m in MATERIALS" :key="m.id" class="finish-choice"
              :class="{ active: d.material === m.id }" :aria-pressed="d.material === m.id" @click="setMaterial(d.id, m.id)">
              <view class="material-swatch" :style="{ background: swatch(m.id) }"></view>{{ m.name }}
            </button>
          </view>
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
import { getPageStyle } from '@/utils/page-layout.js';
const pageStyle = { ...getPageStyle(), paddingBottom: 'calc(100px + env(safe-area-inset-bottom))' };
import { ref, computed, onMounted } from 'vue';
import { load, save } from '@/utils/storage.js';
import { MATERIALS, mergeDiceLibrary, DEFAULT_DICE_COMBO } from '@/utils/dice-presets.js';

const presets = ref([]);
const editingId = ref('');
const customs = ref([]);
const selectedIds = ref([]);
const showAddForm = ref(false);
const newDice = ref({ name: '', faces: 6, material: 'wood' });

const allDice = computed(() => [...presets.value, ...customs.value]);

const sections = computed(() => [
  { title: '预设骰子', items: presets.value },
  { title: '自定义骰子', items: customs.value },
].filter(section => section.items.length));

function setMaterial(id, material) {
  const die = allDice.value.find(item => item.id === id);
  if (!die || !MATERIALS.some(m => m.id === material)) return;
  die.material = material;
  save('dice_library', allDice.value);
  editingId.value = '';
}

function swatch(id) {
  const m = MATERIALS.find(item => item.id === id) || MATERIALS[0];
  return `linear-gradient(135deg, ${m.color1}, ${m.color2})`;
}

function readCombo() {
  return load('dice_current', { dice: DEFAULT_DICE_COMBO.map(item => ({ ...item })) });
}

function loadData() {
  const library = mergeDiceLibrary(load('dice_library', []));
  presets.value = library.filter(d => d.isPreset);
  customs.value = library.filter(d => !d.isPreset);
  const combo = readCombo();
  selectedIds.value = (combo.dice || []).map(d => d.id);
}

function isSelected(id) { return selectedIds.value.includes(id); }

function countOf(id) {
  const d = (comboData.value.dice || []).find(dc => dc.id === id);
  return d ? d.count : 0;
}

function toggleDice(dice) {
  const combo = readCombo();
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
  const combo = readCombo();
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
  const library = mergeDiceLibrary(load('dice_library', []));
  library.push(dice);
  save('dice_library', library);
  customs.value.push(dice);
  showAddForm.value = false;
  newDice.value = { name: '', faces: 6, material: 'wood' };
}

function removeCustom(id) {
  let library = mergeDiceLibrary(load('dice_library', []));
  library = library.filter(d => d.id !== id);
  save('dice_library', library);
  customs.value = customs.value.filter(d => d.id !== id);
  const combo = readCombo();
  combo.dice = combo.dice.filter(dc => dc.id !== id);
  save('dice_current', combo);
  refreshCombo();
  selectedIds.value = combo.dice.map(d => d.id);
}

function getMaterialName(id) {
  return (MATERIALS.find(m => m.id === id) || {}).name || '木质';
}

const comboData = ref(readCombo());

function refreshCombo() {
  comboData.value = readCombo();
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
button { margin: 0; padding: 0; font: inherit; color: inherit; line-height: 1.3; background: transparent; border: 0; }
button::after { border: 0; }
.library-page {
  height: 100vh;
  box-sizing: border-box;
  padding: 16px 16px 100px;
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
  display: block;
  padding: 7px 10px;
  background: rgba(255,255,255,0.06);
  border-radius: 10px;
  border: 1px solid var(--color-border);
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

.dice-count-controls {
  display: flex;
  align-items: center;
  gap: 6px;
}
.count-btn {
  width: 34px;
  height: 38px;
  background: rgba(196,169,125,0.2);
  border-radius: 10px;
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
  bottom: calc(12px + env(safe-area-inset-bottom));
  left: 16px;
  right: 16px;
  padding: 12px;
  background: #201b16;
  border-radius: 10px;
  border: 1px solid var(--color-wood);
}
.combo-label { font-size: 12px; color: var(--color-wood); }

.dice-row, .finish-btn, .finish-choice { display: flex; align-items: center; }
.dice-row { gap: 8px; }
.dice-tag { max-width: 28%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-height: 34px; }
.finish-btn { flex: 1; min-height: 44px; gap: 6px; font-size: 12px; color: var(--color-text); justify-content: flex-start; }
.finish-options { display: grid; grid-template-columns: repeat(4,minmax(0,1fr)); gap: 4px; padding: 6px 0; border-top: 1px solid var(--color-border); }
.finish-choice { padding: 0; gap: 4px; justify-content: center; min-height: 40px; border-radius: 7px; font-size: 12px; color: var(--color-text-dim); }
.finish-choice.active { background: #453627; color: var(--color-accent-light); }

.delete-icon { width: 28px; font-size: 20px; color: var(--color-text-dim); }

</style>
