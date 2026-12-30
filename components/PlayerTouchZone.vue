<template>
  <view
    class="touch-zone"
    @touchstart.prevent="onTouchStart"
    @touchmove.stop.prevent="onTouchMove"
    @touchend.prevent="onTouchEnd"
    @touchcancel.prevent="onTouchCancel"
    @mousedown.prevent="onMouseDown"
    @mousemove.prevent="onMouseMove"
    @mouseup.prevent="onMouseUp"
    @mouseleave="onMouseUp"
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
    <view v-if="touches.length === 0" class="zone-hint">
      <text>将手指按在这里</text>
      <text class="hint-detail">{{ mode === 'draw' ? '随机选出一人' : mode === 'group' ? '至少两人，随机均分红蓝两组' : '至少两人，随机决定先后顺序' }}</text>
    </view>
    <view v-if="touches.length > 0" class="timer-bar">
      <text class="timer-text">{{ touches.length }} 人 · {{ revealed ? '已揭晓' : touches.length < minimumPlayers ? '等待其他人' : countdown + ' 秒后揭晓，请按住' }}</text>
    </view>
    <button v-if="revealed" class="reset-btn" @touchstart.stop @touchend.stop @mousedown.stop @click.stop="resetAll">再来一次</button>
  </view>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, getCurrentInstance, nextTick } from 'vue';

const props = defineProps({ mode: { type: String, required: true } });
const emit = defineEmits(['touchCountChange']);
const touches = ref([]);
const countdown = ref(3);
const revealed = ref(false);
const minimumPlayers = computed(() => props.mode === 'draw' ? 1 : 2);
const instance = getCurrentInstance();
let bounds = null;
let timerId = null;
let nextId = 0;
let mouseDown = false;
let lastTouchAt = -Infinity;

function measureZone() {
  uni.createSelectorQuery().in(instance.proxy).select('.touch-zone')
    .boundingClientRect(rect => { bounds = rect; }).exec();
}

function position(point) {
  // clientX/Y are viewport coordinates; x/y are the mini-program local fallback.
  const x = Number.isFinite(point.clientX) && bounds ? point.clientX - bounds.left : point.x ?? point.offsetX ?? 18;
  const y = Number.isFinite(point.clientY) && bounds ? point.clientY - bounds.top : point.y ?? point.offsetY ?? 18;
  const fit = (value, size) => Number.isFinite(size)
    ? Math.max(0, Math.min(value - 18, size - 40)) : value - 18;
  return { x: fit(x, bounds?.width), y: fit(y, bounds?.height) };
}

function onTouchStart(e) {
  lastTouchAt = Date.now();
  if (revealed.value) return;
  for (const t of e.touches) {
    if (!touches.value.some(dot => dot.id === 't' + t.identifier)) {
      touches.value.push({ id: 't' + t.identifier, ...position(t), state: 'active' });
    }
  }
  emit('touchCountChange', touches.value.length);
  resetTimer();
}

function onTouchMove(e) {
  if (revealed.value) return;
  for (const t of e.touches) {
    const dot = touches.value.find(item => item.id === 't' + t.identifier);
    if (dot) Object.assign(dot, position(t));
  }
}

function onTouchEnd(e) {
  lastTouchAt = Date.now();
  if (revealed.value) return;
  const ids = new Set(Array.from(e.touches || [], t => 't' + t.identifier));
  touches.value = touches.value.filter(dot => ids.has(dot.id));
  emit('touchCountChange', touches.value.length);
  resetTimer();
}

function onTouchCancel(e) { onTouchEnd(e); }

// Desktop clicks place participants so all three modes can be tried without multitouch.
function onMouseDown(e) {
  if (revealed.value || Date.now() - lastTouchAt < 800) return;
  touches.value.push({ id: 'm' + nextId++, ...position(e), state: 'active' });
  mouseDown = true;
  emit('touchCountChange', touches.value.length);
  resetTimer();
}

function onMouseMove(e) {
  if (!mouseDown || revealed.value) return;
  const dot = touches.value[touches.value.length - 1];
  if (dot?.id.startsWith('m')) Object.assign(dot, position(e));
}

function onMouseUp() { mouseDown = false; }

function resetAll() {
  clearInterval(timerId);
  touches.value = [];
  revealed.value = false;
  countdown.value = 3;
  mouseDown = false;
  emit('touchCountChange', 0);
  nextTick(measureZone);
}

function resetTimer() {
  clearInterval(timerId);
  countdown.value = 3;
  if (touches.value.length < minimumPlayers.value || revealed.value) return;
  const deadline = Date.now() + 3000;
  timerId = setInterval(() => {
    countdown.value = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    if (countdown.value === 0) reveal();
  }, 100);
}

function dotStyle(touch) {
  const style = { left: touch.x + 'px', top: touch.y + 'px' };
  if (props.mode === 'group' && touch.state === 'revealed') {
    style.background = touch.color;
    style.boxShadow = `0 0 14px ${touch.color}88`;
  }
  return style;
}

function reveal() {
  clearInterval(timerId);
  if (revealed.value || touches.value.length < minimumPlayers.value) return;
  revealed.value = true;
  mouseDown = false;
  const indices = touches.value.map((_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  touches.value.forEach((dot, i) => {
    dot.state = props.mode === 'draw' && indices[i] !== 0 ? 'fading' : 'revealed';
    if (props.mode === 'group') dot.color = indices[i] < Math.floor(indices.length / 2) ? '#e74c3c' : '#3498db';
    if (props.mode === 'sort') dot.order = indices[i] + 1;
  });
}

onMounted(() => {
  nextTick(measureZone);
  uni.onWindowResize?.(measureZone);
  // #ifdef H5
  window.addEventListener('resize', measureZone);
  // #endif
});
onUnmounted(() => {
  clearInterval(timerId);
  uni.offWindowResize?.(measureZone);
  // #ifdef H5
  window.removeEventListener('resize', measureZone);
  // #endif
});
</script>

<style scoped>
.touch-zone {
  position: absolute;
  top: 0; right: 0; bottom: 0; left: 0;
  touch-action: none;
  -webkit-touch-callout: none;
  box-sizing: border-box;
  min-height: 0;
  background: rgba(255, 255, 255, 0.04);
  border-radius: 14px 14px 0 0;
  border: 2px dashed rgba(255, 255, 255, 0.1);
  overflow: hidden;
  user-select: none;
  -webkit-user-select: none;
}
.touch-dot {
  pointer-events: none;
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

.zone-hint { position: absolute; top: 40%; width: 100%; text-align: center; color: var(--color-text-dim); pointer-events: none; font-size: 16px; }
.hint-detail { display: block; margin-top: 12px; font-size: 12px; }
.reset-btn { min-height: 44px; line-height: 44px; border: 0; position: absolute; bottom: calc(48px + env(safe-area-inset-bottom)); left: 50%; transform: translateX(-50%); background: var(--color-accent); color: #2d1f0a; font-size: 14px; border-radius: 24px; padding: 0 24px; }
.timer-bar {
  pointer-events: none;
  position: absolute;
  bottom: calc(10px + env(safe-area-inset-bottom));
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
