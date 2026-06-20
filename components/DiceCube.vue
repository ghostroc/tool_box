<template>
  <view class="dice-cube-container" :style="containerStyle">
    <view class="dice-cube" :class="{ rolling: rolling }" :style="cubeStyle">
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

const halfSize = computed(() => props.size / 2);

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
/* translateZ must match half of the cube size */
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
