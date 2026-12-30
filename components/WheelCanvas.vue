<template>
  <view class="wheel-canvas-wrapper">
    <view
      class="wheel-spin-layer"
      :class="{ spinning }"
      :style="{ transform: `rotate(${rotation}deg)` }"
    >
        <canvas
          :id="canvasId"
          type="2d"
          :canvas-id="canvasId"
          class="wheel-canvas"
          :width="size"
          :height="size"
          :style="{ width: size + 'px', height: size + 'px' }"
        ></canvas>
    </view>
    <view class="wheel-pointer">
      <view class="pointer-arrow"></view>
    </view>
  </view>
</template>

<script setup>
import { watch, onMounted, onUnmounted, nextTick, getCurrentInstance } from 'vue';

const props = defineProps({
  canvasId: { type: String, default: 'wheel-canvas' },
  size: { type: Number, default: 260 },
  options: { type: Array, default: () => [] },
  colors: { type: Array, default: () => ['#e74c3c', '#f1c40f', '#3498db'] },
  spinning: { type: Boolean, default: false },
  rotation: { type: Number, default: 0 },
});
const instance = getCurrentInstance();
let ctx = null;
let disposed = false;

function prepareCanvas(canvas) {
  if (!canvas || disposed) return;
  const ratio = uni.getSystemInfoSync().pixelRatio || 1;
  canvas.width = props.size * ratio;
  canvas.height = props.size * ratio;
  ctx = canvas.getContext('2d');
  ctx.scale(ratio, ratio);
  drawWheel();
}

function initCanvas() {
  // #ifdef MP-WEIXIN
  uni.createSelectorQuery().in(instance.proxy).select('#' + props.canvasId)
    .fields({ node: true, size: true }).exec(items => prepareCanvas(items[0]?.node));
  // #endif
  // #ifdef H5
  const element = document.getElementById(props.canvasId);
  prepareCanvas(element?.getContext ? element : element?.querySelector('canvas'));
  // #endif
}

function drawWheel() {
  if (!ctx) return;

  const size = props.size;
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 10;
  const segments = props.options.length;

  ctx.clearRect(0, 0, size, size);

  if (segments === 0) return;

  const anglePer = (2 * Math.PI) / segments;

  // Wood outer ring
  ctx.beginPath();
  ctx.arc(cx, cy, r + 10, 0, 2 * Math.PI);
  ctx.fillStyle = '#5c3a1e';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy, r + 6, 0, 2 * Math.PI);
  ctx.fillStyle = '#c4a97d';
  ctx.fill();

  // Segments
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

    // Divider lines
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + r * Math.cos(startAngle), cy + r * Math.sin(startAngle));
    ctx.strokeStyle = '#5c3a1e';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Text along segment bisector
    const midAngle = startAngle + anglePer / 2;
    const textR = r * 0.55;
    const text = typeof opt === 'string' ? opt : (opt.text || opt.label || '');
    const label = text.length > 8 ? text.slice(0, 7) + '…' : text;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(midAngle);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (Math.cos(midAngle) < 0) {
      ctx.rotate(Math.PI);
      ctx.fillText(label, -textR, 0);
    } else {
      ctx.fillText(label, textR, 0);
    }
    ctx.restore();
  });

  // Center circle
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

watch(() => props.options, () => nextTick(drawWheel), { deep: true });
watch(() => props.size, () => nextTick(initCanvas));
onMounted(() => nextTick(initCanvas));
onUnmounted(() => { disposed = true; ctx = null; });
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
