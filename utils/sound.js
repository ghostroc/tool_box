// utils/sound.js — 音效管理

let diceAudio = null;
let wheelAudio = null;

/**
 * 播放骰子摇动音效（循环）
 */
export function playDiceShake() {
  if (!diceAudio) {
    diceAudio = uni.createInnerAudioContext();
    diceAudio.src = '/static/sounds/dice-shake.mp3';
    diceAudio.loop = true;
  }
  diceAudio.seek(0);
  diceAudio.play();
}

/**
 * 停止骰子摇动音效
 */
export function stopDiceShake() {
  if (diceAudio) {
    diceAudio.stop();
  }
}

/**
 * 播放转盘刻度音效
 */
export function playWheelTick() {
  if (!wheelAudio) {
    wheelAudio = uni.createInnerAudioContext();
    wheelAudio.src = '/static/sounds/wheel-tick.mp3';
    wheelAudio.loop = true;
  }
  wheelAudio.seek(0);
  wheelAudio.play();
}

/**
 * 停止转盘刻度音效
 */
export function stopWheelTick() {
  if (wheelAudio) {
    wheelAudio.stop();
  }
}

/**
 * 销毁所有音频实例
 */
export function destroyAll() {
  if (diceAudio) { diceAudio.destroy(); diceAudio = null; }
  if (wheelAudio) { wheelAudio.destroy(); wheelAudio = null; }
}

export default { playDiceShake, stopDiceShake, playWheelTick, stopWheelTick, destroyAll };
