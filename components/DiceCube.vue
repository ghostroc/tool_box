<template>
  <view class="dice-cube-container" :style="containerStyle">
    <view class="dice-face" :class="{ rolling: rolling }" :style="faceStyle">
      <text class="dice-num">{{ displayFace }}</text>
    </view>
  </view>
</template>

<script setup>
import { ref, watch } from 'vue';

const props = defineProps({
  faces: {
    type: Array,
    default: () => [1, 2, 3, 4, 5, 6],
  },
  size: { type: Number, default: 64 },
  rolling: { type: Boolean, default: false },
  result: { type: Number, default: 0 },
  material: { type: Object, default: () => ({ color1: '#f5e6d3', color2: '#d4a574' }) },
});

const displayFace = ref(props.faces[0]);
let cycleTimer = null;

watch(() => props.rolling, (val) => {
  if (val) {
    // Cycle through random faces during roll
    clearInterval(cycleTimer);
    cycleTimer = setInterval(() => {
      displayFace.value = props.faces[Math.floor(Math.random() * props.faces.length)];
    }, 80);
  } else {
    clearInterval(cycleTimer);
    // Show result if provided, otherwise random
    if (props.result > 0) {
      displayFace.value = props.result;
    }
  }
});

const containerStyle = {
  width: `${props.size}px`,
  height: `${props.size}px`,
};

const faceStyle = {
  width: `${props.size}px`,
  height: `${props.size}px`,
  backgroundColor: props.material.color1,
  backgroundImage: `linear-gradient(135deg, ${props.material.color1}, ${props.material.color2})`,
  color: '#3a2a10',
};
</script>

<style scoped>
.dice-face {
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: inset 0 2px 4px rgba(255,255,255,0.3), 0 3px 8px rgba(0,0,0,0.35);
}
.dice-face.rolling {
  animation: shake 0.15s ease-in-out infinite;
}
.dice-num {
  font-size: 28px;
  font-weight: bold;
}
@keyframes shake {
  0%, 100% { transform: rotate(0deg) scale(1); }
  25% { transform: rotate(-8deg) scale(1.05); }
  75% { transform: rotate(8deg) scale(0.95); }
}
</style>
