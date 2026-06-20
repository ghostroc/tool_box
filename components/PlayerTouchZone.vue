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
      <text class="timer-text">{{ touches.length }} 人 · {{ timerText }}</text>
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
const countdown = ref(3);
const timerText = ref('');
let revealed = false;

function onTouchStart(e) {
  if (revealed) return;

  const newTouches = [];
  for (const t of e.touches) {
    const exists = touches.value.find(ti => ti.id === t.identifier);
    if (!exists) {
      newTouches.push({
        id: t.identifier,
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
    const dot = touches.value.find(ti => ti.id === t.identifier);
    if (dot) {
      dot.x = t.x - 18;
      dot.y = t.y - 18;
    }
  }
}

function onTouchEnd(e) {
  const ids = new Set();
  for (const t of e.touches) ids.add(t.identifier);
  touches.value = touches.value.filter(ti => {
    if (ids.has(ti.id)) return true;
    return ti.state === 'revealed' || ti.state === 'fading';
  });
  emit('touchCountChange', touches.value.length);
  if (touches.value.length === 0) {
    // All fingers lifted before reveal — cancel countdown
    clearInterval(timerId);
    timerText.value = '';
    countdown.value = 3;
    return;
  }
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
  timerText.value = '';

  // Edge case: all fingers lifted before countdown ended
  if (touches.value.length === 0) {
    revealed = false;
    countdown.value = 3;
    return;
  }

  revealed = true;

  if (props.mode === 'draw') {
    const winner = Math.floor(Math.random() * touches.value.length);
    touches.value.forEach((t, i) => {
      t.state = i === winner ? 'revealed' : 'fading';
    });
  } else if (props.mode === 'group') {
    touches.value.forEach(t => {
      t.color = Math.random() > 0.5 ? '#e74c3c' : '#3498db';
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
