<template>
  <view class="dice-stage" :style="stageStyle" role="img" :aria-label="'D' + faces.length + ' · ' + displayFace">
    <view class="dice-bounce" :class="{ rolling }">
      <canvas :id="canvasId" :canvas-id="canvasId" type="2d" class="die-art" :style="stageStyle"></canvas>
    </view>
  </view>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted, nextTick, getCurrentInstance } from 'vue';
import { projectDie } from '@/utils/dice-shape.js';

const props = defineProps({
  canvasId: { type: String, required: true },
  faces: { type: Array, default: () => [1, 2, 3, 4, 5, 6] },
  size: { type: Number, default: 60 },
  rolling: { type: Boolean, default: false },
  result: { type: Number, default: 0 },
  material: { type: Object, default: () => ({ id: 'wood', color1: '#f5e6d3', color2: '#d4a574' }) },
});
const displayFace = ref(props.result || props.faces[0]);
const stageStyle = computed(() => ({ width: props.size + 'px', height: props.size + 'px' }));
const instance = getCurrentInstance();
let cycleTimer = null;
let context = null;
let disposed = false;

let progress = 1;
let previous = displayFace.value;
let canvasNode = null;

function outline(ctx, points) {
  ctx.beginPath();
  points.forEach(([x,y], i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
  ctx.closePath();
}

function engrave(ctx, face, gem) {
  if (!face.value || face.facing < .09 || face.radius < 3) return;
  const text = String(face.value);
  const front = face.value === displayFace.value && !props.rolling;
  const widthFactor = text.length === 1 ? 1.8 : text.length === 2 ? 1.28 : .92;
  const size = face.radius * widthFactor * (front ? 1 : .77);
  ctx.save();
  outline(ctx, face.points);
  ctx.clip();
  ctx.transform(...face.transform);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold ' + size + 'px Arial, sans-serif';
  // #ifdef APP-PLUS
  ctx.setFontSize(Math.round(size));
  // #endif
  const opacity = front ? 1 : .3 + .3 * face.facing;
  // A fine lip under the dark cut catches the same light as the bevel.
  ctx.fillStyle = gem ? 'rgba(55,0,6,.8)' : 'rgba(255,255,240,.65)';
  ctx.fillText(text, .5, size * .055 + .9);
  ctx.fillStyle = gem ? 'rgba(255,237,195,' + opacity + ')' : 'rgba(46,29,19,' + opacity + ')';
  ctx.fillText(text, 0, size * .055);
  if (face.value === 6 || face.value === 9) {
    ctx.fillRect(-size * .16, size * .48, size * .32, size * .055);
  }
  ctx.restore();
}

function paint() {
  const ctx = context;
  if (!ctx) return;
  const m = props.material;
  // #ifdef APP-PLUS
  ctx.save();
  ctx.scale(props.size / 100, props.size / 100);
  // #endif
  ctx.clearRect(0, 0, 100, 100);
  const shape = projectDie(props.faces.length, props.result || props.faces[0], progress, previous);
  for (const face of shape) {
    const { points, light, transform } = face;
    const [, , , , x, y] = transform;
    const gradient = ctx.createLinearGradient(x - 24, y - 30, x + 30, y + 34);
    gradient.addColorStop(0, m.color1);
    if (m.id === 'metal') {
      gradient.addColorStop(.28, '#edf0f6');
      gradient.addColorStop(.68, '#a9b4c2');
    }
    if (m.id === 'gem') gradient.addColorStop(.52, '#b12032');
    gradient.addColorStop(1, m.color2);
    outline(ctx, points);
    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.fillStyle = 'rgba(26,13,9,' + Math.max(0, .41 - light * .57) + ')';
    ctx.fill();
    ctx.strokeStyle = m.id === 'gem' ? '#681421' : '#80674e';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 1.15;
    ctx.stroke();
    if (m.id === 'wood') {
      ctx.save();
      ctx.clip();
      ctx.transform(...transform);
      ctx.strokeStyle = 'rgba(123,68,27,.12)';
      ctx.lineWidth = .55;
      for (let i = -45; i <= 45; i += 5) {
        ctx.beginPath();
        ctx.moveTo(-50, i);
        ctx.bezierCurveTo(-22, i - 2, 12, i + 7 * Math.sin(i), 50, i + 2);
        ctx.stroke();
      }
      ctx.restore();
    }
    const inset = points.map(([px,py]) => [x+(px-x)*.94, y+(py-y)*.94]);
    outline(ctx, inset);
    ctx.strokeStyle = 'rgba(255,239,209,' + (.22 + .24 * Math.max(0, light)) + ')';
    ctx.lineWidth = .9;
    ctx.stroke();
    engrave(ctx, face, m.id === 'gem');
  }
  // #ifdef APP-PLUS
  ctx.restore();
  ctx.draw();
  // #endif
}
function prepare(canvas) {
  if (disposed || !canvas) return;
  canvasNode = canvas;
  const ratio = Math.min(uni.getSystemInfoSync().pixelRatio || 1, 3);
  canvas.width = canvas.height = Math.round(props.size * ratio);
  context = canvas.getContext('2d');
  context.scale(canvas.width / 100, canvas.height / 100);
  paint();
}
function initCanvas() {
  // #ifdef MP-WEIXIN
  uni.createSelectorQuery().in(instance.proxy).select('#' + props.canvasId)
    .fields({ node: true, size: true }).exec(items => prepare(items[0]?.node));
  // #endif
  // #ifdef H5
  const element = document.getElementById(props.canvasId);
  prepare(element?.getContext ? element : element?.querySelector('canvas'));
  // #endif
  // #ifdef APP-PLUS
  context = uni.createCanvasContext(props.canvasId, instance.proxy);
  paint();
  // #endif
}
onMounted(() => nextTick(initCanvas));
watch(() => props.size, () => canvasNode ? prepare(canvasNode) : paint());
watch(() => [props.faces.length, props.material.id], () => paint());
watch(() => props.rolling, rolling => {
  clearInterval(cycleTimer);
  if (rolling) {
    progress = 0;
    previous = displayFace.value;
    const start = Date.now();
    cycleTimer = setInterval(() => {
      progress = Math.min(1, (Date.now() - start) / 800);
      paint();
    }, 33);
  } else {
    progress = 1;
    displayFace.value = props.result || props.faces[0];
    paint();
  }
}, { immediate: true });
watch(() => props.result, () => {
  if (!props.rolling) {
    displayFace.value = props.result || props.faces[0];
    paint();
  }
});
onUnmounted(() => { disposed = true; context = canvasNode = null; clearInterval(cycleTimer); });
</script>

<style scoped>
.dice-stage { display: block; flex-shrink: 0; }
.dice-bounce, .die-art { display: block; width: 100%; height: 100%; pointer-events: none; }
.dice-bounce { filter: drop-shadow(2px 5px 4px rgba(0,0,0,.55)); }
.dice-bounce.rolling { animation: bounce .8s ease-out both; }
@keyframes bounce {
  0%,100% { transform: translateY(0); }
  25% { transform: translateY(-29px); }
  50% { transform: translateY(0); }
  70% { transform: translateY(-10px); }
  86% { transform: translateY(0); }
  93% { transform: translateY(-3px); }
}
</style>
