<template>
  <view class="wheel-canvas-wrapper">
    <view
      class="wheel-spin-layer"
      :class="{ spinning: isSpinning }"
      :style="{ transform: `rotate(${displayRotation}deg)` }"
    >
      <canvas
        :id="canvasId"
        class="wheel-canvas"
        :width="size"
        :height="size"
        :style="{ width: size + 'px', height: size + 'px' }"
        @click="handleSpin"
      ></canvas>
    </view>
    <view class="wheel-pointer">
      <view class="pointer-arrow"></view>
    </view>
  </view>
</template>

<script setup>
import { ref, watch, onMounted, nextTick } from 'vue';

const props = defineProps({
  canvasId: { type: String, default: 'wheel-canvas' },
  size: { type: Number, default: 260 },
  options: { type: Array, default: () => [] },
  colors: { type: Array, default: () => ['#e74c3c', '#f1c40f', '#3498db'] },
  spinning: { type: Boolean, default: false },
  rotation: { type: Number, default: 0 },
});

const emit = defineEmits(['spinEnd']);

const isSpinning = ref(false);
const displayRotation = ref(0);

watch(() => props.spinning, (val) => {
  isSpinning.value = val;
});

watch(() => props.rotation, (val) => {
  displayRotation.value = val;
});

function getNativeCtx() {
  const canvas = document.getElementById(props.canvasId);
  if (!canvas) return null;
  return canvas.getContext('2d');
}

function drawWheel() {
  const ctx = getNativeCtx();
  if (!ctx) return;

  const size = props.size;
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 10;
  const segments = props.options.length;

  ctx.clearRect(0, 0, size, size);

  if (segments === 0) return;

  const anglePer = (2 * Math.PI) / segments;

  // 木纹外框
  ctx.beginPath();
  ctx.arc(cx, cy, r + 10, 0, 2 * Math.PI);
  ctx.fillStyle = '#5c3a1e';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy, r + 6, 0, 2 * Math.PI);
  ctx.fillStyle = '#c4a97d';
  ctx.fill();

  // 分区
  props.options.forEach((opt, i) => {
    const startAngle = i * anglePer - Math.PI / 2;
    const endAngle = (i + 1) * anglePer - Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, startAngle, endAngle);
    ctx.closePath();
    const optColor = opt && typeof opt === 'object' ? opt.color : null;
    ctx.fillStyle = optColor || props.colors[i % props.colors.length];
    ctx.fill();

    // 分割线
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + r * Math.cos(startAngle), cy + r * Math.sin(startAngle));
    ctx.strokeStyle = '#5c3a1e';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 文字 — 沿扇区角平分线（径向）排列
    const midAngle = startAngle + anglePer / 2;
    const textR = r * 0.55;
    const label = typeof opt === 'string' ? opt : (opt.text || opt.label || '');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(midAngle);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // 左半边的文字翻转180°避免倒置
    if (Math.cos(midAngle) < 0) {
      ctx.rotate(Math.PI);
      ctx.fillText(label, -textR, 0);
    } else {
      ctx.fillText(label, textR, 0);
    }
    ctx.restore();
  });

  // 中心圆
  ctx.beginPath();
  ctx.arc(cx, cy, 16, 0, 2 * Math.PI);
  ctx.fillStyle = '#f5e6d3';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, 10, 0, 2 * Math.PI);
  ctx.fillStyle = '#c4a97d';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, 2 * Math.PI);
  ctx.fillStyle = '#5c3a1e';
  ctx.fill();
}

function handleSpin() {
  if (props.spinning) return;
}

watch(() => props.options, () => {
  nextTick(drawWheel);
});

onMounted(() => {
  nextTick(drawWheel);
});
</script>

<style scoped>
.wheel-canvas-wrapper {
  position: relative;
  display: flex;
  justify-content: center;
}
.wheel-spin-layer {
  will-change: transform;
}
.wheel-spin-layer.spinning {
  transition: transform 4s cubic-bezier(0.17, 0.67, 0.12, 0.99);
}
.wheel-canvas {
  border-radius: 50%;
}
.wheel-pointer {
  position: absolute;
  left: 50%;
  top: 2px;
  transform: translateX(-50%);
  z-index: 3;
}
.pointer-arrow {
  width: 0;
  height: 0;
  border-left: 10px solid transparent;
  border-right: 10px solid transparent;
  border-top: 20px solid #e74c3c;
  filter: drop-shadow(0 2px 3px rgba(0,0,0,0.5));
}
</style>
