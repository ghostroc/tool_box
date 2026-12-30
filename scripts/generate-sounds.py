"""Generate original, deterministic PCM effects; no downloaded audio or runtime dependency."""
import math
import random
import struct
import wave
from pathlib import Path

RATE = 22050
DEST = Path(__file__).resolve().parents[1] / 'static' / 'sounds'

def write(name, duration, impacts):
    rng = random.Random(42)
    samples = []
    for i in range(round(duration * RATE)):
        time = i / RATE
        value = 0
        for start, frequency, amplitude, decay in impacts:
            age = time - start
            if 0 <= age < .12:
                envelope = math.exp(-age * decay) * min(1, age * 3000)
                value += amplitude * envelope * (.6 * math.sin(2 * math.pi * frequency * age) + .4 * rng.uniform(-1, 1))
        samples.append(round(max(-1, min(1, value)) * 24000))
    with wave.open(str(DEST / name), 'wb') as audio:
        audio.setnchannels(1)
        audio.setsampwidth(2)
        audio.setframerate(RATE)
        audio.writeframes(struct.pack('<' + 'h' * len(samples), *samples))

write('dice-shake.wav', .8, [(t, 450 + i * 87, .65 - i * .035, 55) for i, t in enumerate([.01, .065, .15, .22, .34, .48, .62, .72])])
write('wheel-tick.wav', .045, [(0, 1800, .8, 180)])
