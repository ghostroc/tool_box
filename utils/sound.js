// Short, locally generated sounds. Audio failure must never interrupt a game.
let diceAudio = null;
let wheelAudio = null;
let wheelTimer = null;

function createAudio(src, loop = false) {
  try {
    const audio = uni.createInnerAudioContext();
    audio.src = src;
    audio.loop = loop;
    audio.volume = 0.45;
    audio.onError(() => {});
    return audio;
  } catch { return null; }
}

function play(audio) {
  if (!audio) return;
  try { audio.seek(0); audio.play(); } catch { /* Sound is optional. */ }
}

function stop(audio) {
  if (!audio) return;
  try { audio.stop(); } catch { /* Device may already have released it. */ }
}

export function playDiceShake() {
  if (!diceAudio) diceAudio = createAudio('/static/sounds/dice-shake.wav', true);
  play(diceAudio);
}

export function stopDiceShake() { stop(diceAudio); }

export function playWheelTick(duration = 4000) {
  stopWheelTick();
  if (!wheelAudio) wheelAudio = createAudio('/static/sounds/wheel-tick.wav');
  const start = Date.now();
  function tick() {
    const elapsed = Date.now() - start;
    if (elapsed >= duration) return;
    play(wheelAudio);
    const delay = 55 + 400 * (elapsed / duration) ** 2;
    wheelTimer = setTimeout(tick, Math.min(delay, duration - elapsed));
  }
  tick();
}

export function stopWheelTick() {
  clearTimeout(wheelTimer);
  wheelTimer = null;
  stop(wheelAudio);
}

export function destroyAll() {
  stopWheelTick();
  stopDiceShake();
  for (const audio of [diceAudio, wheelAudio]) {
    try { audio?.destroy(); } catch { /* Already released. */ }
  }
  diceAudio = null;
  wheelAudio = null;
}
