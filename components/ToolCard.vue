<template>
  <view class="tool-card" :class="{ active: active }" @click="handleClick">
    <view class="tool-card__icon">
      <!-- 骰子：CSS 堆叠骰子 -->
      <view v-if="icon === 'dice'" class="icon-dice-stack">
        <view class="dice-back">
          <text class="dice-num">3</text>
        </view>
        <view class="dice-front">
          <text class="dice-num">6</text>
        </view>
      </view>
      <!-- 转盘：CSS 三色转盘 -->
      <view v-else-if="icon === 'wheel'" class="icon-wheel">
        <view class="wheel-body"></view>
        <view class="wheel-center"></view>
        <view class="wheel-pointer"></view>
      </view>
      <!-- 玩家：emoji -->
      <text v-else-if="icon === 'players'" class="icon-emoji">👥</text>
      <view v-else-if="icon === 'scoreboard'" class="icon-scoreboard">
        <text>0</text><text>0</text>
      </view>
      <view v-else-if="icon === 'other'" class="icon-other"><view></view><view></view><view></view><view></view></view>
      <!-- 自定义 -->
      <text v-else class="icon-emoji">{{ icon }}</text>
    </view>
    <view class="tool-card__body">
      <text class="tool-card__title">{{ title }}</text>
    </view>
  </view>
</template>

<script setup>
const props = defineProps({
  icon: { type: String, required: true },
  title: { type: String, required: true },
  active: { type: Boolean, default: false },
});

const emit = defineEmits(['click']);

function handleClick() {
  emit('click');
}
</script>

<style scoped>
.tool-card {
  background: linear-gradient(135deg, rgba(255,255,255,0.08), rgba(255,255,255,0.02));
  border-radius: 14px;
  padding: 18px 16px;
  border: 1.5px solid var(--color-border);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
  transition: transform 0.15s, border-color 0.15s;
}
.tool-card.active {
  border-color: var(--color-gold);
}
.tool-card:active {
  transform: scale(0.96);
}
.tool-card__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 56px;
  margin-bottom: 12px;
}
.icon-emoji {
  font-size: 44px;
  line-height: 1;
}
.icon-scoreboard { display: flex; gap: 3px; border: 2px solid var(--color-accent); padding: 4px; border-radius: 6px; }
.icon-scoreboard text { display: block; width: 20px; line-height: 28px; text-align: center; background: var(--color-accent); color: #2d1f0a; font-size: 23px; font-weight: bold; border-radius: 2px; }
.icon-other { display: grid; grid-template-columns: 18px 18px; gap: 6px; transform: rotate(-8deg); }
.icon-other view { width: 18px; height: 18px; border: 2px solid var(--color-accent); border-radius: 4px; box-sizing: border-box; }
.icon-other view:first-child { background: var(--color-accent); }
/* CSS 骰子堆叠 */
.icon-dice-stack {
  position: relative;
  width: 48px;
  height: 48px;
  margin: 0 auto;
}
.dice-back {
  position: absolute;
  bottom: 0;
  left: 2px;
  width: 30px;
  height: 30px;
  background: linear-gradient(135deg, #b8956a, #8b6914);
  border-radius: 6px;
  box-shadow: inset 0 1px 3px rgba(255,255,255,0.2), 0 2px 4px rgba(0,0,0,0.3);
  display: flex;
  align-items: center;
  justify-content: center;
}
.dice-front {
  position: absolute;
  top: 0;
  right: 2px;
  width: 30px;
  height: 30px;
  background: linear-gradient(135deg, #f5e6d3, #d4a574);
  border-radius: 6px;
  box-shadow: inset 0 1px 3px rgba(255,255,255,0.3), 0 2px 6px rgba(0,0,0,0.4);
  display: flex;
  align-items: center;
  justify-content: center;
}
.dice-num {
  font-size: 12px;
  font-weight: bold;
  color: #3a2a10;
}
.dice-front .dice-num {
  color: #3a2a10;
}
.dice-back .dice-num {
  color: #f5e6d3;
}
/* CSS 转盘 */
.icon-wheel {
  position: relative;
  width: 48px;
  height: 48px;
  margin: 0 auto;
}
.wheel-body {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  border: 3px solid var(--color-gold);
  background: conic-gradient(#e74c3c 0deg 120deg, #f1c40f 120deg 240deg, #3498db 240deg 360deg);
}
.wheel-center {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 10px;
  height: 10px;
  background: var(--color-wood-light);
  border-radius: 50%;
  border: 2px solid var(--color-gold);
}
.wheel-pointer {
  position: absolute;
  top: -8px;
  left: 50%;
  transform: translateX(-50%);
  width: 0;
  height: 0;
  border-left: 6px solid transparent;
  border-right: 6px solid transparent;
  border-top: 10px solid var(--color-wood-light);
  filter: drop-shadow(0 1px 2px rgba(0,0,0,0.4));
}
.tool-card__body {
  text-align: center;
}
.tool-card__title {
  font-size: 15px;
  font-weight: bold;
  color: var(--color-text);
  display: block;
  margin-bottom: 4px;
}
</style>
