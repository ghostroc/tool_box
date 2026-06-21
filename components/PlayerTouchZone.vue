<template>
  <view
    class="touch-zone"
    @touchstart.prevent="onTouchStart"
    @touchmove.prevent="onTouchMove"
    @touchend.prevent="onTouchEnd"
    @mousedown.prevent="onMouseDown"
    @mousemove.prevent="onMouseMove"
    @mouseup.prevent="onMouseUp"
  >
    <view
      v-for="touch in touches"
      :key="touch.id"
      class="touch-dot"
      :class="[touch.state]"
      :style="dotStyle(touch)"
    >
      <view v-if="mode === 'sort' && touch.state === 'revealed'" class="sort-badge">
        <text class="sort-num">{{ touch.order }}</text>
      </view>
    </view>
    <view v-if="touches.length > 0" class="timer-bar">
      <text class="timer-text">{{ touches.length }} 人</text>
    </view>
  </view>
</template>

<script setup>
import { ref, onUnmounted } from 'vue';

const props = defineProps({
  mode: { type: String, required: true },
});

const emit = defineEmits(['touchCountChange']);

const touches = ref([]);
let timerId = null;
const countdown = ref(2);
let revealed = false;
let nextId = 0;

// ---- Touch events (mobile) ----

function onTouchStart(e) {
  if (revealed) { resetAll(); return; }
  const newTouches = [];
  for (const t of e.touches) {
    const exists = touches.value.find(ti => ti.id === 't' + t.identifier);
    if (!exists) {
      newTouches.push({
        id: 't' + t.identifier,
        x: t.x - 18,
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
  for (const t of e.touches) {
    const dot = touches.value.find(ti => ti.id === 't' + t.identifier);
    if (dot) {
      dot.x = t.x - 18;
      dot.y = t.y - 18;
    }
  }
}

function onTouchEnd(e) {
  const ids = new Set();
  for (const t of e.touches) ids.add('t' + t.identifier);
  touches.value = touches.value.filter(ti => {
    if (ids.has(ti.id)) return true;
    return ti.state === 'revealed' || ti.state === 'fading';
  });
  emit('touchCountChange', touches.value.length);
  if (touches.value.length === 0) {
    clearInterval(timerId);
    countdown.value = 2;
    return;
  }
  resetTimer();
}

// ---- Mouse events (desktop dev) ----

let mouseDown = false;

function onMouseDown(e) {
  if (revealed) { resetAll(); return; }
  const id = 'm' + nextId++;
  // Offset to center the dot on cursor
  touches.value.push({
    id,
    x: e.offsetX - 18,
    y: e.offsetY - 18,
    state: 'active',
  });
  emit('touchCountChange', touches.value.length);
  mouseDown = true;
  resetTimer();
}

function onMouseMove(e) {
  if (!mouseDown) return;
  // Move the last mouse dot
  const last = touches.value[touches.value.length - 1];
  if (last && last.id.startsWith('m')) {
    last.x = e.offsetX - 18;
    last.y = e.offsetY - 18;
  }
}

function onMouseUp() {
  mouseDown = false;
  // Remove the last mouse dot that was being dragged
  const last = touches.value[touches.value.length - 1];
  if (last && last.id.startsWith('m') && last.state === 'active') {
    // Keep it — let the countdown proceed. Only remove if revealed.
  }
  // Don't remove on mouseup — let countdown handle it
  if (touches.value.length === 0) {
    clearInterval(timerId);
    countdown.value = 2;
  }
}

function resetAll() {
  clearInterval(timerId);
  touches.value = [];
  revealed = false;
  countdown.value = 2;
  emit('touchCountChange', 0);
}

// ---- Timer & reveal ----

function resetTimer() {
  clearInterval(timerId);
  countdown.value = 2;
    timerId = setInterval(() => {
    countdown.value -= 0.1;
    if (countdown.value <= 0) {
      clearInterval(timerId);
      reveal();
    }
  }, 100);
}

function dotStyle(touch) {
  const base = { left: touch.x + 'px', top: touch.y + 'px' };
  if (props.mode === 'group' && touch.state === 'revealed' && touch.color) {
    base.background = `radial-gradient(circle, ${touch.color}, ${touch.color}dd)`;
    base.boxShadow = `0 0 14px ${touch.color}88`;
  }
  return base;
}

function reveal() {
  clearInterval(timerId);
  
  if (touches.value.length === 0) {
    revealed = false;
    countdown.value = 2;
    return;
  }

  revealed = true;

  if (props.mode === 'draw') {
    const winner = Math.floor(Math.random() * touches.value.length);
    touches.value.forEach((t, i) => {
      t.state = i === winner ? 'revealed' : 'fading';
    });
  } else if (props.mode === 'group') {
    const n = touches.value.length;
    const half = Math.floor(n / 2);
    // Randomly assign half to red, rest to blue
    const indices = Array.from({ length: n }, (_, i) => i);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    touches.value.forEach((t, i) => {
      t.color = indices[i] < half ? '#e74c3c' : '#3498db';
      t.state = 'revealed';
    });
  } else if (props.mode === 'sort') {
    const nums = touches.value.map((_, i) => i + 1);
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
  flex: 1;
  min-height: 200px;
  background: rgba(255, 255, 255, 0.04);
  border-radius: 14px;
  border: 2px dashed rgba(255, 255, 255, 0.1);
  overflow: hidden;
  user-select: none;
  -webkit-user-select: none;
}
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
  display: flex;
  align-items: center;
  justify-content: center;
}
.sort-num {
  font-size: 18px;
  font-weight: bold;
  color: #fff;
  text-shadow: 0 0 8px rgba(0,0,0,0.8), 0 1px 3px rgba(0,0,0,0.6);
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
