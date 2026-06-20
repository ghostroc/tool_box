# 多端工具箱 · 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 构建一个 uni-app 三端（iOS/安卓/微信小程序）工具箱应用，包含骰子、转盘、玩家工具三个功能模块。

**Architecture:** 页面级架构，每工具独立页面闭环。纯本地 uni.storage 持久化。CSS 3D + Canvas 实现骰子物理动画。暖色桌游风视觉主题（毛毡绿底、木纹质感、暖金配色）。

**Tech Stack:** uni-app (Vue 3 Composition API) + uni-ui 组件库 + uni.storage 本地存储 + Canvas 2D API

**Source spec:** `docs/superpowers/specs/2026-06-20-toolbox-design.md`

---

## 文件清单

| 文件 | 职责 |
|------|------|
| `pages/index/index.vue` | 首页：工具卡片网格，动态排序 |
| `pages/dice/index.vue` | 骰子主页：掷骰区 + 使用提示 |
| `pages/dice/library.vue` | 骰子库：预设 + 自定义骰子管理 |
| `pages/wheel/index.vue` | 转盘主页：旋转 + 结果展示 + 历史 |
| `pages/wheel/edit.vue` | 转盘编辑：选项增删改、配色 |
| `pages/wheel/templates.vue` | 模板库：预置模板一键套用 |
| `pages/players/index.vue` | 玩家工具：抽人/分组/排序 Tab |
| `components/ToolCard.vue` | 首页工具卡片组件 |
| `components/DiceCube.vue` | CSS 3D 骰子立方体组件 |
| `components/WheelCanvas.vue` | Canvas 转盘绘制组件 |
| `components/PlayerTouchZone.vue` | 多人触控区组件 |
| `utils/storage.js` | 本地存储读写封装 |
| `utils/sound.js` | 音效管理（摇骰声、转盘 tick） |
| `utils/dice-presets.js` | 内置骰子库数据 |
| `pages.json` | uni-app 路由 & 全局样式配置 |
| `manifest.json` | uni-app 应用配置 |

---

## Phase 1: Scaffold & Foundation

### Task 1: 创建 uni-app 项目

**Files:**
- Create: 项目根目录 via `npx @dcloudio/uvm`

- [ ] **Step 1: 初始化 uni-app 项目**

```bash
cd /Users/ghost/code/tool_box
npx @dcloudio/uvm@latest
```

选择 Vue 3 + JavaScript 模板。生成后目录应包含 `pages/`、`manifest.json`、`pages.json`、`App.vue`、`main.js`。

- [ ] **Step 2: 清理默认页面**

删除 `pages/index/index.vue` 的默认内容（保留文件，后续重写）。
删除默认生成的 `pages/my/` 等不需要的页面。

- [ ] **Step 3: 安装 uni-ui**

```bash
npm install @dcloudio/uni-ui
```

- [ ] **Step 4: 创建必需目录**

```bash
mkdir -p pages/dice pages/wheel pages/players
mkdir -p components utils
mkdir -p static/sounds
```

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "chore: scaffold uni-app project with Vue 3 + uni-ui"
```

---

### Task 2: 配置路由与全局样式

**Files:**
- Create: `pages.json`
- Create: `manifest.json`
- Create: `App.vue`

- [ ] **Step 1: 配置 pages.json 路由和全局样式**

```json
{
  "pages": [
    {
      "path": "pages/index/index",
      "style": {
        "navigationBarTitleText": "工具箱",
        "navigationBarBackgroundColor": "#2d4a2d",
        "navigationBarTextStyle": "white"
      }
    },
    {
      "path": "pages/dice/index",
      "style": {
        "navigationBarTitleText": "骰子",
        "navigationBarBackgroundColor": "#2d4a2d",
        "navigationBarTextStyle": "white"
      }
    },
    {
      "path": "pages/dice/library",
      "style": {
        "navigationBarTitleText": "骰子库",
        "navigationBarBackgroundColor": "#2d4a2d",
        "navigationBarTextStyle": "white"
      }
    },
    {
      "path": "pages/wheel/index",
      "style": {
        "navigationBarTitleText": "转盘",
        "navigationBarBackgroundColor": "#2d4a2d",
        "navigationBarTextStyle": "white"
      }
    },
    {
      "path": "pages/wheel/edit",
      "style": {
        "navigationBarTitleText": "编辑转盘",
        "navigationBarBackgroundColor": "#2d4a2d",
        "navigationBarTextStyle": "white"
      }
    },
    {
      "path": "pages/wheel/templates",
      "style": {
        "navigationBarTitleText": "模板库",
        "navigationBarBackgroundColor": "#2d4a2d",
        "navigationBarTextStyle": "white"
      }
    },
    {
      "path": "pages/players/index",
      "style": {
        "navigationBarTitleText": "玩家工具",
        "navigationBarBackgroundColor": "#2d4a2d",
        "navigationBarTextStyle": "white"
      }
    }
  ],
  "globalStyle": {
    "navigationBarBackgroundColor": "#2d4a2d",
    "navigationBarTextStyle": "white",
    "backgroundColor": "#3e5c3e",
    "backgroundTextStyle": "light"
  },
  "easycom": {
    "autoscan": true,
    "custom": {
      "^uni-(.*)": "@dcloudio/uni-ui/lib/uni-$1/uni-$1.vue"
    }
  }
}
```

- [ ] **Step 2: 配置 manifest.json**

设置应用名称、appid（测试用 `__UNI__TEST`）、权限（不需要用户授权项）。

- [ ] **Step 3: 编写 App.vue 全局样式**

```vue
<script>
export default {
  onLaunch() {},
};
</script>

<style>
/* 全局暖色桌游风主题变量 */
page {
  --color-felt: #3e5c3e;
  --color-felt-dark: #2d4a2d;
  --color-wood: #c4a97d;
  --color-wood-dark: #a08060;
  --color-wood-light: #f5e6d3;
  --color-text: #f5e6d3;
  --color-text-dim: #b89b7b;
  --color-text-muted: #8b7b6b;
  --color-card-bg: rgba(255, 255, 255, 0.06);
  --color-border: #5c4332;
  --color-gold: #c4a97d;

  background-color: var(--color-felt);
  color: var(--color-text);
  font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', sans-serif;
  margin: 0;
  padding: 0;
}
</style>
```

- [ ] **Step 4: Commit**

```bash
git add pages.json manifest.json App.vue
git commit -m "feat: configure routes, manifest, and global theme"
```

---

### Task 3: 创建工具函数

**Files:**
- Create: `utils/storage.js`
- Create: `utils/sound.js`
- Create: `utils/dice-presets.js`

- [ ] **Step 1: 编写 storage.js**

```javascript
// utils/storage.js — 本地存储封装

const PREFIX = 'toolbox_';

/**
 * 读取存储值
 * @param {string} key - 不带前缀的 key
 * @param {*} fallback - 默认值
 */
export function load(key, fallback = null) {
  try {
    const raw = uni.getStorageSync(PREFIX + key);
    return raw !== '' ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

/**
 * 写入存储值
 */
export function save(key, value) {
  try {
    uni.setStorageSync(PREFIX + key, JSON.stringify(value));
  } catch (e) {
    console.warn('storage save failed', key, e);
  }
}

/**
 * 删除存储值
 */
export function remove(key) {
  try {
    uni.removeStorageSync(PREFIX + key);
  } catch (e) {
    console.warn('storage remove failed', key, e);
  }
}

export default { load, save, remove };
```

- [ ] **Step 2: 编写 sound.js**

```javascript
// utils/sound.js — 音效管理

let diceAudio = null;
let wheelAudio = null;

/**
 * 播放骰子摇动音效（循环）
 */
export function playDiceShake() {
  if (!diceAudio) {
    diceAudio = uni.createInnerAudioContext();
    diceAudio.src = '/static/sounds/dice-shake.mp3';
    diceAudio.loop = true;
  }
  diceAudio.seek(0);
  diceAudio.play();
}

/**
 * 停止骰子摇动音效
 */
export function stopDiceShake() {
  if (diceAudio) {
    diceAudio.stop();
  }
}

/**
 * 播放转盘刻度音效
 */
export function playWheelTick() {
  if (!wheelAudio) {
    wheelAudio = uni.createInnerAudioContext();
    wheelAudio.src = '/static/sounds/wheel-tick.mp3';
    wheelAudio.loop = true;
  }
  wheelAudio.seek(0);
  wheelAudio.play();
}

/**
 * 停止转盘刻度音效
 */
export function stopWheelTick() {
  if (wheelAudio) {
    wheelAudio.stop();
  }
}

/**
 * 销毁所有音频实例
 */
export function destroyAll() {
  if (diceAudio) { diceAudio.destroy(); diceAudio = null; }
  if (wheelAudio) { wheelAudio.destroy(); wheelAudio = null; }
}

export default { playDiceShake, stopDiceShake, playWheelTick, stopWheelTick, destroyAll };
```

- [ ] **Step 3: 编写 dice-presets.js**

```javascript
// utils/dice-presets.js — 内置骰子库

/**
 * 骰子材质类型
 */
export const MATERIALS = [
  { id: 'wood', name: '木质', color1: '#f5e6d3', color2: '#d4a574' },
  { id: 'bone', name: '骨制', color1: '#faf5eb', color2: '#d9c9a5' },
  { id: 'metal', name: '金属', color1: '#c0c0c0', color2: '#808080' },
  { id: 'gem', name: '宝石', color1: '#e74c3c', color2: '#8b0000' },
];

/**
 * 预设骰子（不可删除）
 */
export const PRESET_DICE = [
  { id: 'preset-d4', name: 'D4', faces: 4, material: 'bone', isPreset: true },
  { id: 'preset-d6', name: 'D6', faces: 6, material: 'wood', isPreset: true },
  { id: 'preset-d8', name: 'D8', faces: 8, material: 'bone', isPreset: true },
  { id: 'preset-d10', name: 'D10', faces: 10, material: 'metal', isPreset: true },
  { id: 'preset-d12', name: 'D12', faces: 12, material: 'gem', isPreset: true },
  { id: 'preset-d20', name: 'D20', faces: 20, material: 'gem', isPreset: true },
];

/**
 * 默认骰子组合（1 个 D6）
 */
export const DEFAULT_DICE_COMBO = [
  { id: 'preset-d6', count: 1 },
];

export default { MATERIALS, PRESET_DICE, DEFAULT_DICE_COMBO };
```

- [ ] **Step 4: Commit**

```bash
git add utils/
git commit -m "feat: add storage, sound, and dice presets utilities"
```

---

### Task 4: 准备音效占位文件

**Files:**
- Create: `static/sounds/dice-shake.mp3` (占位)
- Create: `static/sounds/wheel-tick.mp3` (占位)

- [ ] **Step 1: 创建占位音效文件**

使用最小的有效 MP3 文件作为占位符（后续替换为真实音效）：

```bash
# 创建极小的占位音频（实际项目需替换为真实音效）
touch static/sounds/dice-shake.mp3
touch static/sounds/wheel-tick.mp3
```

> **注意：** 这两个占位文件在真实播放时不会发出声音。需在后续用真实骰子和转盘音效 MP3 文件替换。

- [ ] **Step 2: Commit**

```bash
git add static/sounds/
git commit -m "chore: add placeholder sound files"
```

---

## Phase 2: Shared Components

### Task 5: ToolCard 组件

**Files:**
- Create: `components/ToolCard.vue`

- [ ] **Step 1: 编写 ToolCard.vue**

```vue
<template>
  <view class="tool-card" :class="{ active: isActive }" @click="handleClick">
    <view class="tool-card__icon">
      <!-- 骰子：CSS 堆叠骰子 -->
      <view v-if="icon === 'dice'" class="icon-dice-stack">
        <view class="dice-back">
          <text class="dice-num">3</text>
        </view>
        <view class="dice-front">
          <text class="dice-num">6</text>
        </view>
      </view>
      <!-- 转盘：CSS 三色转盘 -->
      <view v-else-if="icon === 'wheel'" class="icon-wheel">
        <view class="wheel-body"></view>
        <view class="wheel-center"></view>
        <view class="wheel-pointer"></view>
      </view>
      <!-- 玩家：emoji -->
      <text v-else-if="icon === 'players'" class="icon-emoji">👥</text>
      <!-- 自定义 -->
      <text v-else class="icon-emoji">{{ icon }}</text>
    </view>
    <view class="tool-card__body">
      <text class="tool-card__title">{{ title }}</text>
      <text class="tool-card__desc">{{ description }}</text>
    </view>
  </view>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  icon: { type: String, required: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  active: { type: Boolean, default: false },
});

const emit = defineEmits(['click']);

const isActive = computed(() => props.active);

function handleClick() {
  emit('click');
}
</script>

<style scoped>
.tool-card {
  background: linear-gradient(135deg, rgba(255,255,255,0.08), rgba(255,255,255,0.02));
  border-radius: 14px;
  padding: 18px 16px;
  border: 1.5px solid var(--color-border);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
  transition: transform 0.15s, border-color 0.15s;
}
.tool-card.active {
  border-color: var(--color-gold);
}
.tool-card:active {
  transform: scale(0.96);
}
.tool-card__icon {
  text-align: center;
  margin-bottom: 12px;
}
.icon-emoji {
  font-size: 48px;
}
/* CSS 骰子堆叠 */
.icon-dice-stack {
  position: relative;
  width: 52px;
  height: 42px;
  margin: 0 auto;
}
.dice-back {
  position: absolute;
  bottom: 0;
  left: 2px;
  width: 30px;
  height: 30px;
  background: linear-gradient(135deg, #b8956a, #8b6914);
  border-radius: 6px;
  box-shadow: inset 0 1px 3px rgba(255,255,255,0.2), 0 2px 4px rgba(0,0,0,0.3);
  display: flex;
  align-items: center;
  justify-content: center;
}
.dice-front {
  position: absolute;
  top: 0;
  right: 2px;
  width: 30px;
  height: 30px;
  background: linear-gradient(135deg, #f5e6d3, #d4a574);
  border-radius: 6px;
  box-shadow: inset 0 1px 3px rgba(255,255,255,0.3), 0 2px 6px rgba(0,0,0,0.4);
  display: flex;
  align-items: center;
  justify-content: center;
}
.dice-num {
  font-size: 12px;
  font-weight: bold;
  color: #2d1f0a;
}
.dice-front .dice-num {
  color: #2d1f0a;
}
.dice-back .dice-num {
  color: #f5e6d3;
}
/* CSS 转盘 */
.icon-wheel {
  position: relative;
  width: 52px;
  height: 52px;
  margin: 0 auto;
}
.wheel-body {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  border: 3px solid var(--color-gold);
  background: conic-gradient(#e74c3c 0deg 120deg, #f1c40f 120deg 240deg, #3498db 240deg 360deg);
}
.wheel-center {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 10px;
  height: 10px;
  background: var(--color-wood-light);
  border-radius: 50%;
  border: 2px solid var(--color-gold);
}
.wheel-pointer {
  position: absolute;
  top: -8px;
  left: 50%;
  transform: translateX(-50%);
  width: 0;
  height: 0;
  border-left: 6px solid transparent;
  border-right: 6px solid transparent;
  border-top: 10px solid var(--color-wood-light);
  filter: drop-shadow(0 1px 2px rgba(0,0,0,0.4));
}
.tool-card__body {
  text-align: center;
}
.tool-card__title {
  font-size: 15px;
  font-weight: bold;
  color: var(--color-text);
  display: block;
  margin-bottom: 4px;
}
.tool-card__desc {
  font-size: 11px;
  color: var(--color-text-dim);
  display: block;
}
</style>
```

- [ ] **Step 2: Commit**

```bash
git add components/ToolCard.vue
git commit -m "feat: add ToolCard component with CSS dice/wheel icons"
```

---

### Task 6: DiceCube 组件

**Files:**
- Create: `components/DiceCube.vue`

- [ ] **Step 1: 编写 DiceCube.vue (CSS 3D 骰子立方体)**

```vue
<template>
  <view class="dice-cube-container" :style="containerStyle">
    <view class="dice-cube" :class="{ rolling: rolling }" :style="cubeStyle">
      <!-- 6 个面 -->
      <view class="face front"  :style="faceStyle">  <text>{{ faces[0] }}</text></view>
      <view class="face back"   :style="faceStyle">  <text>{{ faces[1] }}</text></view>
      <view class="face right"  :style="faceStyle">  <text>{{ faces[2] }}</text></view>
      <view class="face left"   :style="faceStyle">  <text>{{ faces[3] }}</text></view>
      <view class="face top"    :style="faceStyle">  <text>{{ faces[4] }}</text></view>
      <view class="face bottom" :style="faceStyle">  <text>{{ faces[5] }}</text></view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue';

const props = defineProps({
  faces: {
    type: Array,
    default: () => [1, 2, 3, 4, 5, 6],
    validator: (v) => v.length === 6,
  },
  size: { type: Number, default: 64 },
  rolling: { type: Boolean, default: false },
  material: { type: Object, default: () => ({ color1: '#f5e6d3', color2: '#d4a574' }) },
});

const containerStyle = computed(() => ({
  width: `${props.size}px`,
  height: `${props.size}px`,
}));

const faceStyle = computed(() => ({
  width: `${props.size}px`,
  height: `${props.size}px`,
  backgroundColor: props.material.color1,
  backgroundImage: `linear-gradient(135deg, ${props.material.color1}, ${props.material.color2})`,
  color: '#2d1f0a',
}));

const cubeStyle = computed(() => ({
  width: `${props.size}px`,
  height: `${props.size}px`,
}));
</script>

<style scoped>
.dice-cube-container {
  perspective: 200px;
}
.dice-cube {
  position: relative;
  transform-style: preserve-3d;
  transition: transform 0.1s linear;
}
.dice-cube.rolling {
  animation: roll 0.6s ease-out;
}
.face {
  position: absolute;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  font-weight: bold;
  box-shadow: inset 0 2px 4px rgba(255,255,255,0.3);
  backface-visibility: hidden;
}
.front  { transform: translateZ(32px); }
.back   { transform: rotateY(180deg) translateZ(32px); }
.right  { transform: rotateY(90deg) translateZ(32px); }
.left   { transform: rotateY(-90deg) translateZ(32px); }
.top    { transform: rotateX(90deg) translateZ(32px); }
.bottom { transform: rotateX(-90deg) translateZ(32px); }

@keyframes roll {
  0%   { transform: rotateX(0deg) rotateY(0deg) rotateZ(0deg); }
  25%  { transform: rotateX(180deg) rotateY(90deg) rotateZ(45deg); }
  50%  { transform: rotateX(360deg) rotateY(180deg) rotateZ(90deg); }
  75%  { transform: rotateX(540deg) rotateY(270deg) rotateZ(135deg); }
  100% { transform: rotateX(720deg) rotateY(360deg) rotateZ(0deg); }
}
</style>
```

- [ ] **Step 2: Commit**

```bash
git add components/DiceCube.vue
git commit -m "feat: add CSS 3D DiceCube component"
```

---

### Task 7: WheelCanvas 组件

**Files:**
- Create: `components/WheelCanvas.vue`

- [ ] **Step 1: 编写 WheelCanvas.vue (Canvas 转盘)**

```vue
<template>
  <view class="wheel-canvas-wrapper">
    <canvas
      :canvas-id="canvasId"
      :id="canvasId"
      class="wheel-canvas"
      :style="{ width: size + 'px', height: size + 'px' }"
      @click="handleSpin"
    ></canvas>
    <!-- 顶部指针 -->
    <view class="wheel-pointer" :style="{ top: pointerTop + 'px' }">
      <view class="pointer-arrow"></view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue';

const props = defineProps({
  canvasId: { type: String, default: 'wheel-canvas' },
  size: { type: Number, default: 260 },
  options: { type: Array, default: () => [] },
  colors: { type: Array, default: () => ['#e74c3c', '#f1c40f', '#3498db'] },
  spinning: { type: Boolean, default: false },
});

const emit = defineEmits(['spinEnd']);

const pointerTop = computed(() => -16);

function drawWheel() {
  const ctx = uni.createCanvasContext(props.canvasId);
  const cx = props.size / 2;
  const cy = props.size / 2;
  const r = props.size / 2 - 10;
  const segments = props.options.length;

  if (segments === 0) return;

  const anglePer = (2 * Math.PI) / segments;

  // 绘制木纹外框
  ctx.beginPath();
  ctx.arc(cx, cy, r + 10, 0, 2 * Math.PI);
  ctx.setFillStyle('#5c3a1e');
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy, r + 6, 0, 2 * Math.PI);
  ctx.setFillStyle('#c4a97d');
  ctx.fill();

  // 绘制分区
  props.options.forEach((opt, i) => {
    const startAngle = i * anglePer - Math.PI / 2;
    const endAngle = (i + 1) * anglePer - Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, startAngle, endAngle);
    ctx.closePath();
    ctx.setFillStyle(props.colors[i % props.colors.length]);
    ctx.fill();

    // 绘制分割线
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(
      cx + r * Math.cos(startAngle),
      cy + r * Math.sin(startAngle)
    );
    ctx.setStrokeStyle('#5c3a1e');
    ctx.setLineWidth(2);
    ctx.stroke();

    // 绘制文字
    const midAngle = startAngle + anglePer / 2;
    const textR = r * 0.6;
    ctx.setFillStyle('#ffffff');
    ctx.setFontSize(14);
    ctx.setTextAlign('center');
    ctx.setTextBaseline('middle');
    ctx.fillText(
      opt.label || opt,
      cx + textR * Math.cos(midAngle),
      cy + textR * Math.sin(midAngle)
    );
  });

  // 中心圆
  ctx.beginPath();
  ctx.arc(cx, cy, 16, 0, 2 * Math.PI);
  ctx.setFillStyle('#f5e6d3');
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, 10, 0, 2 * Math.PI);
  ctx.setFillStyle('#c4a97d');
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, 2 * Math.PI);
  ctx.setFillStyle('#5c3a1e');
  ctx.fill();

  ctx.draw();
}

function handleSpin() {
  if (props.spinning) return;
  // spin 逻辑由父组件通过 spinning prop 控制
}

watch(() => props.options, drawWheel, { deep: true });

onMounted(() => {
  drawWheel();
});
</script>

<style scoped>
.wheel-canvas-wrapper {
  position: relative;
  display: flex;
  justify-content: center;
}
.wheel-canvas {
  border-radius: 50%;
}
.wheel-pointer {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  z-index: 3;
}
.pointer-arrow {
  width: 0;
  height: 0;
  border-left: 12px solid transparent;
  border-right: 12px solid transparent;
  border-top: 24px solid #e74c3c;
  filter: drop-shadow(0 2px 3px rgba(0,0,0,0.5));
}
</style>
```

- [ ] **Step 2: Commit**

```bash
git add components/WheelCanvas.vue
git commit -m "feat: add Canvas WheelCanvas component"
```

---

### Task 8: PlayerTouchZone 组件

**Files:**
- Create: `components/PlayerTouchZone.vue`

- [ ] **Step 1: 编写 PlayerTouchZone.vue (多人触控区)**

```vue
<template>
  <view
    class="touch-zone"
    @touchstart="onTouchStart"
    @touchmove="onTouchMove"
    @touchend="onTouchEnd"
  >
    <view v-if="touches.length === 0" class="touch-hint">
      <text class="hint-icon">👆</text>
      <text class="hint-text">多人按住屏幕任意位置</text>
    </view>
    <view
      v-for="(touch, idx) in touches"
      :key="idx"
      class="touch-dot"
      :class="[touch.state]"
      :style="{ left: touch.x + 'px', top: touch.y + 'px' }"
    >
      <!-- 排序模式的带圈数字 -->
      <view v-if="mode === 'sort' && touch.state === 'revealed'" class="sort-badge">
        <text class="sort-num">{{ touch.order }}</text>
      </view>
    </view>
    <view v-if="touches.length > 0" class="timer-bar">
      <text class="timer-text">{{ touches.length }} 人 · {{ timerText }}</text>
    </view>
  </view>
</template>

<script setup>
import { ref, computed, watch, onUnmounted } from 'vue';

const props = defineProps({
  mode: { type: String, required: true }, // 'draw' | 'group' | 'sort'
});

const emit = defineEmits(['touchCountChange']);

const touches = ref([]); // { id, x, y, state: 'active'|'revealed'|'fading', order?, color? }
let timerId = null;
const countdown = ref(3);
const timerText = ref('');

function onTouchStart(e) {
  // 添加新触摸点
  const newTouches = [];
  for (const t of e.touches) {
    const exists = touches.value.find(ti => ti.id === t.identifier);
    if (!exists) {
      newTouches.push({
        id: t.identifier,
        x: t.x - 18, // 偏移使光点居中于触摸点
        y: t.y - 18,
        state: 'active',
      });
    }
  }
  touches.value.push(...newTouches);
  emit('touchCountChange', touches.value.length);
  resetTimer();
}

function onTouchMove(e) {
  // 更新已有触摸点位置
  for (const t of e.touches) {
    const dot = touches.value.find(ti => ti.id === t.identifier);
    if (dot) {
      dot.x = t.x - 18;
      dot.y = t.y - 18;
    }
  }
}

function onTouchEnd(e) {
  // e.touches 是剩余手指，移除已离开的
  const ids = new Set();
  for (const t of e.touches) ids.add(t.identifier);
  touches.value = touches.value.filter(ti => {
    if (ids.has(ti.id)) return true;
    // 被移除的点：在 revealed 状态下保留
    return ti.state === 'revealed' || ti.state === 'fading';
  });
  emit('touchCountChange', touches.value.length);
  resetTimer();
}

function resetTimer() {
  clearInterval(timerId);
  countdown.value = 3;
  timerText.value = '';
  timerId = setInterval(() => {
    countdown.value -= 0.1;
    const s = Math.max(0, countdown.value).toFixed(1);
    timerText.value = `${s}s 后揭晓`;
    if (countdown.value <= 0) {
      clearInterval(timerId);
      reveal();
    }
  }, 100);
}

function reveal() {
  if (props.mode === 'draw') {
    // 随机保留一个
    const winner = Math.floor(Math.random() * touches.value.length);
    touches.value.forEach((t, i) => {
      if (i === winner) {
        t.state = 'revealed';
      } else {
        t.state = 'fading';
      }
    });
  } else if (props.mode === 'group') {
    // 随机分红蓝两色
    touches.value.forEach(t => {
      t.color = Math.random() > 0.5 ? '#e74c3c' : '#3498db';
      t.state = 'revealed';
    });
  } else if (props.mode === 'sort') {
    // 随机分配序号
    const nums = touches.value.map((_, i) => i + 1);
    // Fisher-Yates shuffle
    for (let i = nums.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [nums[i], nums[j]] = [nums[j], nums[i]];
    }
    touches.value.forEach((t, i) => {
      t.order = nums[i];
      t.state = 'revealed';
    });
  }
}

onUnmounted(() => {
  clearInterval(timerId);
});
</script>

<style scoped>
.touch-zone {
  position: relative;
  width: 100%;
  height: 280px;
  background: rgba(0, 0, 0, 0.25);
  border-radius: 14px;
  border: 2px dashed rgba(255, 255, 255, 0.1);
  overflow: hidden;
}
.touch-hint {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  text-align: center;
}
.hint-icon { font-size: 32px; display: block; margin-bottom: 8px; }
.hint-text { font-size: 13px; color: var(--color-text-dim); }

.touch-dot {
  position: absolute;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: radial-gradient(circle, var(--color-wood-light), var(--color-gold));
  box-shadow: 0 0 16px rgba(196, 169, 125, 0.4);
}
.touch-dot.active {
  animation: pulse 1s infinite;
}
.touch-dot.fading {
  opacity: 0;
  transition: opacity 0.5s ease-out;
}
.touch-dot.revealed {
  animation: none;
}
.sort-badge {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  border: 3px solid var(--color-gold);
  background: rgba(196, 169, 125, 0.15);
  display: flex;
  align-items: center;
  justify-content: center;
}
.sort-num {
  font-size: 16px;
  font-weight: bold;
  color: var(--color-text);
}

.timer-bar {
  position: absolute;
  bottom: 10px;
  left: 50%;
  transform: translateX(-50%);
  padding: 4px 14px;
  background: rgba(0, 0, 0, 0.35);
  border-radius: 10px;
}
.timer-text {
  font-size: 10px;
  color: var(--color-gold);
}

@keyframes pulse {
  0%, 100% { box-shadow: 0 0 12px rgba(196,169,125,0.4); }
  50% { box-shadow: 0 0 24px rgba(196,169,125,0.7); }
}
</style>
```

- [ ] **Step 2: Commit**

```bash
git add components/PlayerTouchZone.vue
git commit -m "feat: add PlayerTouchZone multi-touch component"
```

---

## Phase 3: Home Page

### Task 9: 首页

**Files:**
- Create: `pages/index/index.vue`

- [ ] **Step 1: 编写首页**

```vue
<template>
  <view class="home">
    <!-- Header -->
    <view class="home-header">
      <view class="header-info">
        <text class="header-title">工具箱</text>
        <text class="header-sub">{{ tools.length }} 个工具</text>
      </view>
      <view class="header-settings" @click="noop">⚙️</view>
    </view>

    <!-- Tool Grid -->
    <view class="tool-grid">
      <ToolCard
        v-for="tool in sortedTools"
        :key="tool.id"
        :icon="tool.icon"
        :title="tool.name"
        :description="tool.desc"
        @click="openTool(tool)"
      />
      <!-- 预留占位 -->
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

const tools = ref([
  { id: 'dice', name: '骰子', desc: 'D6 · 可自定义', icon: 'dice' },
  { id: 'players', name: '玩家工具', desc: '抽人 · 分组 · 排序', icon: 'players' },
  { id: 'wheel', name: '转盘', desc: '随机决定 · 模板库', icon: 'wheel' },
]);

// 读取使用数据并排序
const sortedTools = computed(() => {
  const orderData = load('tool_order', []);
  return tools.value.slice().sort((a, b) => {
    const oa = orderData.find(o => o.id === a.id) || { useCount: 0, lastUsed: 0 };
    const ob = orderData.find(o => o.id === b.id) || { useCount: 0, lastUsed: 0 };
    const sa = oa.useCount * 0.7 + oa.lastUsed * 0.3;
    const sb = ob.useCount * 0.7 + ob.lastUsed * 0.3;
    return sb - sa;
  });
});

function openTool(tool) {
  // 记录使用
  const orderData = load('tool_order', []);
  const entry = orderData.find(o => o.id === tool.id);
  if (entry) {
    entry.useCount++;
    entry.lastUsed = Date.now();
  } else {
    orderData.push({ id: tool.id, useCount: 1, lastUsed: Date.now() });
  }
  save('tool_order', orderData);

  // 导航
  const routes = {
    dice: '/pages/dice/index',
    wheel: '/pages/wheel/index',
    players: '/pages/players/index',
  };
  uni.navigateTo({ url: routes[tool.id] });
}

function noop() {}

onMounted(() => {
  // 初始化 tool_order（如果没有）
  if (!load('tool_order')) {
    save('tool_order', tools.value.map(t => ({ id: t.id, useCount: 0, lastUsed: 0 })));
  }
});
</script>

<style scoped>
.home {
  min-height: 100vh;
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
```

- [ ] **Step 2: Commit**

```bash
git add pages/index/index.vue
git commit -m "feat: add home page with tool card grid and dynamic sorting"
```

---

## Phase 4: Dice Tool

### Task 10: 骰子主页

**Files:**
- Create: `pages/dice/index.vue`

- [ ] **Step 1: 编写骰子主页**

```vue
<template>
  <view class="dice-page">
    <!-- Top bar -->
    <view class="top-bar">
      <text class="back-btn" @click="goBack">← 工具箱</text>
      <text class="page-title">骰子</text>
      <view class="library-btn" @click="openLibrary">
        <!-- CSS 堆叠骰子图标 -->
        <view class="dice-stack-icon">
          <view class="ds-back"><text>3</text></view>
          <view class="ds-front"><text>6</text></view>
        </view>
      </view>
    </view>

    <!-- Dice play area -->
    <view class="dice-area" @touchmove="onSwipe">
      <view v-for="(d, idx) in activeDice" :key="idx" class="dice-slot">
        <DiceCube
          :faces="getFaces(d.faces)"
          :size="60"
          :rolling="rolling"
          :material="getMaterial(d.material)"
        />
      </view>
      <view v-if="activeDice.length === 0" class="empty-state">
        <text class="empty-icon">🎲</text>
        <text class="empty-text">请先在骰子库配置骰子</text>
      </view>
    </view>

    <!-- Sum -->
    <view class="sum-display" v-if="lastResult !== null">
      <text class="sum-label">总点数</text>
      <text class="sum-value">{{ lastResult }}</text>
      <text class="sum-detail">{{ detailText }}</text>
    </view>

    <!-- Roll hint -->
    <view class="roll-hint">
      <text class="hint-icon">📳</text>
      <text class="hint-text">摇晃手机</text>
      <text class="hint-divider">·</text>
      <text class="hint-icon">👆</text>
      <text class="hint-text">滑动屏幕</text>
    </view>

    <!-- Config entry -->
    <view class="config-entry" @click="openLibrary">
      <text>⚙️ 配置骰子</text>
    </view>
  </view>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import DiceCube from '@/components/DiceCube.vue';
import { load, save } from '@/utils/storage.js';
import { MATERIALS, PRESET_DICE, DEFAULT_DICE_COMBO } from '@/utils/dice-presets.js';
import { playDiceShake, stopDiceShake } from '@/utils/sound.js';

const activeDice = ref([]);
const rolling = ref(false);
const lastResult = ref(null);
const detailText = ref('');
let accelWatchId = null;

// 加载当前骰子组合
function loadCombo() {
  const combo = load('dice_current', { dice: DEFAULT_DICE_COMBO });
  const library = load('dice_library', PRESET_DICE);
  activeDice.value = combo.dice.map(dc => {
    const def = library.find(d => d.id === dc.id);
    return def ? { ...def, count: dc.count } : null;
  }).filter(Boolean);
}

function getFaces(facesCount) {
  return Array.from({ length: facesCount }, (_, i) => i + 1);
}

function getMaterial(materialId) {
  return MATERIALS.find(m => m.id === materialId) || MATERIALS[0];
}

function roll() {
  if (rolling.value || activeDice.value.length === 0) return;
  rolling.value = true;
  playDiceShake();

  let total = 0;
  const details = [];

  activeDice.value.forEach(d => {
    for (let i = 0; i < d.count; i++) {
      const result = Math.floor(Math.random() * d.faces) + 1;
      total += result;
      details.push(`${d.name}: ${result}`);
    }
  });

  setTimeout(() => {
    rolling.value = false;
    stopDiceShake();
    lastResult.value = total;
    detailText.value = details.join(' · ');
  }, 800);
}

function onSwipe(e) {
  // 滑动触发掷骰
  roll();
}

// 加速计监听
function startAccel() {
  accelWatchId = uni.onAccelerometerChange((res) => {
    const mag = Math.sqrt(res.x * res.x + res.y * res.y + res.z * res.z);
    if (mag > 1.5) {
      roll();
    }
  });
}

function stopAccel() {
  if (accelWatchId) {
    uni.offAccelerometerChange(accelWatchId);
    accelWatchId = null;
  }
}

function goBack() {
  uni.navigateBack();
}

function openLibrary() {
  uni.navigateTo({ url: '/pages/dice/library' });
}

onMounted(() => {
  loadCombo();
  startAccel();
});

onUnmounted(() => {
  stopAccel();
  stopDiceShake();
});
</script>

<style scoped>
.dice-page {
  min-height: 100vh;
  padding: 16px;
  background: linear-gradient(180deg, #3e5c3e 0%, #2d4a2d 100%);
  display: flex;
  flex-direction: column;
}
.top-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}
.back-btn { font-size: 12px; color: var(--color-text-dim); }
.page-title { font-size: 13px; color: var(--color-wood); letter-spacing: 1px; }

/* CSS 堆叠骰子 */
.dice-stack-icon {
  position: relative;
  width: 32px;
  height: 36px;
}
.ds-back {
  position: absolute;
  bottom: 0; left: 2px;
  width: 24px; height: 24px;
  background: linear-gradient(135deg, #b8956a, #8b6914);
  border-radius: 5px;
  display: flex; align-items: center; justify-content: center;
  font-size: 10px; font-weight: bold; color: #f5e6d3;
}
.ds-front {
  position: absolute;
  top: 0; right: 2px;
  width: 24px; height: 24px;
  background: linear-gradient(135deg, #f5e6d3, #d4a574);
  border-radius: 5px;
  display: flex; align-items: center; justify-content: center;
  font-size: 10px; font-weight: bold; color: #2d1f0a;
}

.dice-area {
  flex: 1;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  gap: 16px;
  min-height: 200px;
}
.dice-slot {
  width: 70px;
  height: 70px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.empty-state { text-align: center; }
.empty-icon { font-size: 48px; display: block; margin-bottom: 8px; }
.empty-text { font-size: 12px; color: var(--color-text-dim); }

.sum-display {
  text-align: center;
  margin: 16px 0;
}
.sum-label { font-size: 11px; color: var(--color-text-dim); display: block; }
.sum-value {
  font-size: 42px;
  font-weight: bold;
  color: var(--color-text);
  text-shadow: 2px 2px 6px rgba(0,0,0,0.5);
  display: block;
}
.sum-detail { font-size: 10px; color: var(--color-text-muted); display: block; margin-top: 4px; }

.roll-hint {
  text-align: center;
  padding: 14px;
  background: rgba(0,0,0,0.12);
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-bottom: 12px;
}
.hint-icon { font-size: 18px; }
.hint-text { font-size: 12px; color: var(--color-text-dim); }
.hint-divider { color: var(--color-text-muted); }

.config-entry {
  text-align: center;
  padding: 8px;
  opacity: 0.5;
  font-size: 11px;
  color: var(--color-text-dim);
}
</style>
```

- [ ] **Step 2: Commit**

```bash
git add pages/dice/index.vue
git commit -m "feat: add dice main page with 3D dice and accelerometer"
```

---

### Task 11: 骰子库页面

**Files:**
- Create: `pages/dice/library.vue`

- [ ] **Step 1: 编写骰子库页面**

```vue
<template>
  <view class="library-page">
    <view class="top-bar">
      <text class="back-btn" @click="goBack">← 骰子</text>
      <text class="page-title">骰子库</text>
      <text class="add-btn" @click="addCustom">+ 自定义</text>
    </view>

    <!-- 预设骰子 -->
    <view class="section">
      <text class="section-title">预设骰子</text>
      <view class="dice-list">
        <view
          v-for="d in presets"
          :key="d.id"
          class="dice-item"
          :class="{ selected: isSelected(d.id) }"
          @click="toggleDice(d)"
        >
          <view class="dice-tag">{{ d.name }}</view>
          <text class="dice-info">{{ d.faces }}面 · {{ getMaterialName(d.material) }}</text>
          <view v-if="countOf(d.id) > 0" class="dice-count-badge">
            <text>{{ countOf(d.id) }}</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 自定义骰子 -->
    <view class="section" v-if="customs.length > 0">
      <text class="section-title">自定义骰子</text>
      <view class="dice-list">
        <view
          v-for="d in customs"
          :key="d.id"
          class="dice-item"
          :class="{ selected: isSelected(d.id) }"
          @click="toggleDice(d)"
        >
          <view class="dice-tag">{{ d.name }}</view>
          <text class="dice-info">{{ d.faces }}面 · {{ getMaterialName(d.material) }}</text>
          <text class="delete-icon" @click.stop="removeCustom(d.id)">🗑️</text>
        </view>
      </view>
    </view>

    <!-- 自定义表单 -->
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

    <!-- 当前组合摘要 -->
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
const selectedIds = ref([]); // Dice IDs in current combo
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
    // 存在则增加数量
    combo.dice[idx].count++;
  } else {
    combo.dice.push({ id: dice.id, count: 1 });
  }
  save('dice_current', combo);
  selectedIds.value = combo.dice.map(d => d.id);
}

function addCustom() { showAddForm.value = true; }

function saveCustom() {
  const dice = {
    id: 'custom-' + Date.now(),
    name: newDice.value.name || 'D' + newDice.value.faces,
    faces: newDice.value.faces || 6,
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
  // 从当前组合中移除
  const combo = load('dice_current', { dice: [] });
  combo.dice = combo.dice.filter(dc => dc.id !== id);
  save('dice_current', combo);
}

function getMaterialName(id) {
  return (MATERIALS.find(m => m.id === id) || {}).name || '木质';
}

const selectedSummary = computed(() => {
  const combo = load('dice_current', { dice: [] });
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
  min-height: 100vh;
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
  text-transform: uppercase;
  letter-spacing: 1px;
  display: block;
  margin-bottom: 10px;
  padding-left: 4px;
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
.dice-count-badge {
  width: 24px;
  height: 24px;
  background: var(--color-felt-dark);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  color: var(--color-wood);
  border: 1px solid var(--color-wood);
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
```

- [ ] **Step 2: Commit**

```bash
git add pages/dice/library.vue
git commit -m "feat: add dice library page with presets and custom dice"
```

---

## Phase 5: Wheel Tool

### Task 12: 转盘主页

**Files:**
- Create: `pages/wheel/index.vue`

- [ ] **Step 1: 编写转盘主页**

```vue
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

    <!-- Wheel -->
    <view class="wheel-container">
      <WheelCanvas
        :canvasId="'main-wheel'"
        :size="260"
        :options="currentOptions"
        :colors="currentColors"
        :spinning="spinning"
        ref="wheelRef"
      />
    </view>

    <!-- Result -->
    <view class="result-display" v-if="result">
      <text class="result-label">结果</text>
      <text class="result-value">{{ result }}</text>
    </view>

    <!-- Buttons -->
    <view class="wheel-actions">
      <view class="btn-spin" @click="spin">
        <text>{{ spinning ? '旋转中...' : '转动' }}</text>
      </view>
      <view class="btn-edit" @click="openEdit">
        <text>✏️ 编辑</text>
      </view>
    </view>

    <!-- Current options tags -->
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

    <!-- History popup -->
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
import { ref, onMounted } from 'vue';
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
const wheelRef = ref(null);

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

  // 模拟旋转动画（Canvas 旋转实现由 WheelCanvas 处理）
  const duration = 2000 + Math.random() * 2000;
  setTimeout(() => {
    const idx = Math.floor(Math.random() * currentOptions.value.length);
    result.value = currentOptions.value[idx];
    spinning.value = false;
    stopWheelTick();

    // 保存历史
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

function openEdit() {
  uni.navigateTo({ url: '/pages/wheel/edit' });
}

function openTemplates() {
  uni.navigateTo({ url: '/pages/wheel/templates' });
}

function formatTime(ts) {
  const d = new Date(ts);
  return `${d.getMonth()+1}/${d.getDate()} ${d.getHours()}:${String(d.getMinutes()).padStart(2,'0')}`;
}

function goBack() { uni.navigateBack(); }

onMounted(loadData);
</script>

<style scoped>
.wheel-page {
  min-height: 100vh;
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
```

- [ ] **Step 2: Commit**

```bash
git add pages/wheel/index.vue
git commit -m "feat: add wheel main page with spin, history, and tags"
```

---

### Task 13: 转盘编辑页

**Files:**
- Create: `pages/wheel/edit.vue`

- [ ] **Step 1: 编写转盘编辑页**

```vue
<template>
  <view class="edit-page">
    <view class="top-bar">
      <text class="back-btn" @click="goBack">← 转盘</text>
      <text class="page-title">编辑转盘</text>
      <text class="save-btn" @click="saveAndBack">完成</text>
    </view>

    <!-- 选项列表 -->
    <view class="section">
      <text class="section-title">选项</text>
      <view v-for="(opt, i) in options" :key="i" class="option-row">
        <view class="color-dot" :style="{ backgroundColor: colors[i % colors.length] }"></view>
        <input
          v-model="options[i]"
          class="option-input"
          :placeholder="'选项 ' + (i + 1)"
        />
        <text class="option-del" @click="removeOption(i)">✕</text>
      </view>
      <view class="add-option" @click="addOption">
        <text>+ 添加选项</text>
      </view>
    </view>

    <!-- 配色 -->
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
  options.value = [...current.options];
  colors.value = [...current.colors];
}

function addOption() {
  options.value.push('');
}

function removeOption(i) {
  options.value.splice(i, 1);
}

function addColor() {
  colors.value.push('#95a5a6');
}

function applyColor(color) {
  colors.value[activeColor.value] = color;
}

function saveAndBack() {
  const filtered = options.value.filter(o => o.trim() !== '');
  save('wheel_current', {
    options: filtered.length > 0 ? filtered : ['选项1', '选项2'],
    colors: colors.value,
  });
  uni.navigateBack();
}

function goBack() { uni.navigateBack(); }

loadData();
</script>

<style scoped>
.edit-page {
  min-height: 100vh;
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
```

- [ ] **Step 2: Commit**

```bash
git add pages/wheel/edit.vue
git commit -m "feat: add wheel edit page with options and color customization"
```

---

### Task 14: 转盘模板页

**Files:**
- Create: `pages/wheel/templates.vue`

- [ ] **Step 1: 编写模板库页面**

```vue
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
    id: 'restaurant',
    icon: '🍽️',
    name: '今晚吃什么',
    options: ['火锅', '烧烤', '日料', '川菜', '意面', '泰国菜', '韩料', '粤菜'],
    colors: ['#e74c3c', '#f1c40f', '#3498db'],
  },
  {
    id: 'truth-dare',
    icon: '🎭',
    name: '真心话大冒险',
    options: ['真心话', '大冒险', '真心话', '大冒险', '真心话', '大冒险', '安全', '再来一次'],
    colors: ['#e74c3c', '#3498db'],
  },
  {
    id: 'punishment',
    icon: '😈',
    name: '惩罚游戏',
    options: ['俯卧撑10个', '深蹲20个', '唱歌一首', '模仿动物', '讲笑话', '憋笑30秒', '免罚！', '再来一次'],
    colors: ['#e74c3c', '#f1c40f', '#9b59b6'],
  },
  {
    id: 'drinks',
    icon: '🍻',
    name: '酒桌游戏',
    options: ['喝一杯', '指定人喝', '大家一起喝', '安全跳过', '喝半杯', '自罚两杯'],
    colors: ['#e74c3c', '#f1c40f', '#2ecc71'],
  },
  {
    id: 'quick-decision',
    icon: '🎯',
    name: '快速决定',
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
  min-height: 100vh;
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
```

- [ ] **Step 2: Commit**

```bash
git add pages/wheel/templates.vue
git commit -m "feat: add wheel templates page with 5 preset templates"
```

---

## Phase 6: Player Tools

### Task 15: 玩家工具页

**Files:**
- Create: `pages/players/index.vue`

- [ ] **Step 1: 编写玩家工具页面**

```vue
<template>
  <view class="players-page">
    <view class="top-bar">
      <text class="back-btn" @click="goBack">← 工具箱</text>
      <text class="page-title">玩家工具</text>
      <view></view>
    </view>

    <!-- Mode tabs -->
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

    <!-- Touch zone -->
    <PlayerTouchZone
      :key="zoneKey"
      :mode="currentMode"
      @touchCountChange="count = $event"
    />

    <!-- Mode description -->
    <view class="mode-hint">
      <text class="hint-title">{{ currentModeDef.icon }} {{ currentModeDef.label }}</text>
      <text class="hint-desc">{{ currentModeDef.revealHint }}</text>
    </view>

    <!-- Reset button -->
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
const zoneKey = ref(0); // 强制重新渲染 PlayerTouchZone

const currentModeDef = computed(() => modes.find(m => m.id === currentMode.value));

function switchMode(id) {
  currentMode.value = id;
  resetZone();
}

function resetZone() {
  zoneKey.value++;
}

function goBack() { uni.navigateBack(); }
</script>

<style scoped>
.players-page {
  min-height: 100vh;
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
```

- [ ] **Step 2: Commit**

```bash
git add pages/players/index.vue
git commit -m "feat: add player tools page with draw/group/sort modes"
```

---

## Phase 7: Integration & Polish

### Task 16: 首页数据初始化

**Files:**
- Modify: `pages/index/index.vue` — 确保首次启动时初始化所有存储默认值

- [ ] **Step 1: 在首页 onMounted 中补充全量初始化**

在 `pages/index/index.vue` 的 `<script setup>` 中，`onMounted` 块之后追加全局初始化逻辑。编辑 `pages/index/index.vue`，在 `onMounted` 回调中添加：

```javascript
// 初始化所有默认数据（如果尚未存在）
if (!load('dice_library')) save('dice_library', PRESET_DICE);
if (!load('dice_current')) save('dice_current', { dice: DEFAULT_DICE_COMBO });
if (!load('wheel_templates')) save('wheel_templates', []);
if (!load('wheel_current')) {
  save('wheel_current', {
    options: ['火锅', '烧烤', '日料', '川菜', '意面'],
    colors: ['#e74c3c', '#f1c40f', '#3498db'],
  });
}
if (!load('wheel_history')) save('wheel_history', []);
```

并在 `<script setup>` 顶部添加引入：

```javascript
import { PRESET_DICE, DEFAULT_DICE_COMBO } from '@/utils/dice-presets.js';
```

- [ ] **Step 2: Commit**

```bash
git add pages/index/index.vue
git commit -m "feat: add global data initialization on first launch"
```

---

### Task 17: 跨端适配检查与最终验证

- [ ] **Step 1: 验证小程序兼容性清单**

逐项检查以下跨端 API 使用是否正确：

1. **存储 API**: 全部使用 `uni.storage` 同步 API (`getStorageSync` / `setStorageSync`)，无需额外配置
2. **加速计**: `uni.onAccelerometerChange` — 小程序需要用户授权，已在 manifest.json 中配置
3. **触控事件**: 使用 Vue 事件 `@touchstart` / `@touchmove` / `@touchend`，三端统一
4. **Canvas**: 使用 `uni.createCanvasContext`（老式 API），兼容所有小程序版本
5. **音频**: 使用 `uni.createInnerAudioContext`，小程序限制需用户交互触发
6. **CSS 3D Transform**: 所有端基础库 >= 2.0 支持

- [ ] **Step 2: 确认 pages.json 所有页面已注册**

检查 `pages.json` 中的 `pages` 数组包含了所有 7 个页面路径。

- [ ] **Step 3: 运行构建验证**

```bash
# 微信小程序编译
npx @dcloudio/uvm run dev:mp-weixin

# H5 预览（快速调试）
npx @dcloudio/uvm run dev:h5
```

验证编译无错误，首页正常渲染。

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "chore: cross-platform compatibility verification and final polish"
```

---

## 整体验证清单

实施完成后，逐项确认：

- [ ] 首页 3 个工具卡片正常显示，点击跳转正确
- [ ] 骰子页：默认 1 个 D6，滑动/摇晃可掷骰，结果正确
- [ ] 骰子库：预设 6 种骰子，可自定义新骰子、删除自定义骰子
- [ ] 转盘页：默认选项 + 转盘 Canvas 渲染正确，旋转后出结果
- [ ] 转盘编辑：增删选项、改配色，返回后生效
- [ ] 转盘模板：5 个模板，点击套用
- [ ] 转盘历史：记录 5 条，可查看
- [ ] 玩家工具：三种模式 Tab 切换，多人触控光点 + 3s 揭晓
- [ ] 重启应用后，自定义数据（骰子、转盘选项）仍保留
- [ ] 毛毡绿背景 + 木纹暖金配色在各页面统一

---

*计划由 writing-plans 流程产出，基于 `docs/superpowers/specs/2026-06-20-toolbox-design.md` 设计文档。*
