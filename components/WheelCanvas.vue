<template>
  <view class="wheel-canvas-wrapper">
    <canvas
      :canvas-id="canvasId"
      :id="canvasId"
      class="wheel-canvas"
      :style="{ width: size + 'px', height: size + 'px' }"
      @click="handleSpin"
    ></canvas>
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

    // 分割线
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + r * Math.cos(startAngle), cy + r * Math.sin(startAngle));
    ctx.setStrokeStyle('#5c3a1e');
    ctx.setLineWidth(2);
    ctx.stroke();

    // 文字
    const midAngle = startAngle + anglePer / 2;
    const textR = r * 0.6;
    ctx.setFillStyle('#ffffff');
    ctx.setFontSize(14);
    ctx.setTextAlign('center');
    ctx.setTextBaseline('middle');
    const label = typeof opt === 'string' ? opt : (opt.label || '');
    ctx.fillText(label, cx + textR * Math.cos(midAngle), cy + textR * Math.sin(midAngle));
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
  // parent handles spin logic via spinning prop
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
