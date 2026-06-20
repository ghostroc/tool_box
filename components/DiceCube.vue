<template>
  <view class="dice-cube-container" :style="containerStyle">
    <view class="dice-cube" :class="{ rolling: rolling }" :style="cubeStyle">
      <view
        v-for="(face, idx) in faces"
        :key="idx"
        class="face"
        :style="getFaceTransform(idx)"
      >
        <text>{{ face }}</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  faces: {
    type: Array,
    default: () => [1, 2, 3, 4, 5, 6],
  },
  size: { type: Number, default: 64 },
  rolling: { type: Boolean, default: false },
  material: { type: Object, default: () => ({ color1: '#f5e6d3', color2: '#d4a574' }) },
});

const halfSize = computed(() => props.size / 2);
const tz = computed(() => `${halfSize.value}px`);

const containerStyle = computed(() => ({
  width: `${props.size}px`,
  height: `${props.size}px`,
}));

const cubeStyle = computed(() => ({
  width: `${props.size}px`,
  height: `${props.size}px`,
}));

function getFaceTransform(idx) {
  const count = props.faces.length;
  const angle = (360 / count) * idx;
  const style = {
    width: `${props.size}px`,
    height: `${props.size}px`,
    backgroundColor: props.material.color1,
    backgroundImage: `linear-gradient(135deg, ${props.material.color1}, ${props.material.color2})`,
    color: '#2d1f0a',
  };
  if (count === 6) {
    // Standard cube layout
    const transforms = [
      `translateZ(${tz.value})`,
      `rotateY(180deg) translateZ(${tz.value})`,
      `rotateY(90deg) translateZ(${tz.value})`,
      `rotateY(-90deg) translateZ(${tz.value})`,
      `rotateX(90deg) translateZ(${tz.value})`,
      `rotateX(-90deg) translateZ(${tz.value})`,
    ];
    style.transform = transforms[idx] || `rotateY(${angle}deg) translateZ(${tz.value})`;
  } else {
    // Cylindrical prism for non-cube dice
    style.transform = `rotateY(${angle}deg) translateZ(${tz.value})`;
  }
  return style;
}
</script>

<style scoped>
.dice-cube-container {
  perspective: 300px;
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

@keyframes roll {
  0%   { transform: rotateX(0deg) rotateY(0deg) rotateZ(0deg); }
  25%  { transform: rotateX(180deg) rotateY(90deg) rotateZ(45deg); }
  50%  { transform: rotateX(360deg) rotateY(180deg) rotateZ(90deg); }
  75%  { transform: rotateX(540deg) rotateY(270deg) rotateZ(135deg); }
  100% { transform: rotateX(720deg) rotateY(360deg) rotateZ(0deg); }
}
</style>
