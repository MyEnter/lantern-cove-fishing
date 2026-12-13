// All sound is synthesized in the browser: water, wood, line and coin,
// with no audio files and no network requests.

let ctx = null;
let master = null;

function ensureContext() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  return ctx;
}

function tone(freq, dur, { type = 'sine', gain = 0.18, slideTo = null, delay = 0 } = {}) {
  const ac = ensureContext();
  if (!ac) return;
  if (ac.state === 'suspended') ac.resume();
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const env = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  env.gain.setValueAtTime(0, t0);
  env.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(env).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, { gain = 0.12, freq = 900, delay = 0 } = {}) {
  const ac = ensureContext();
  if (!ac) return;
  if (ac.state === 'suspended') ac.resume();
  const t0 = ac.currentTime + delay;
  const buffer = ac.createBuffer(1, Math.max(1, ac.sampleRate * dur), ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const env = ac.createGain();
  env.gain.value = gain;
  src.connect(filter).connect(env).connect(master);
  src.start(t0);
}

export const sfx = {
  cast() { noiseBurst(0.28, { gain: 0.07, freq: 1600 }); },
  splash() { noiseBurst(0.32, { gain: 0.16, freq: 700 }); tone(220, 0.18, { slideTo: 90, gain: 0.06 }); },
  nibble() { tone(880, 0.07, { type: 'triangle', gain: 0.08 }); },
  bite() { tone(1320, 0.12, { type: 'triangle', gain: 0.16 }); tone(1760, 0.16, { type: 'triangle', gain: 0.14, delay: 0.09 }); },
  hook() { noiseBurst(0.12, { gain: 0.12, freq: 2400 }); tone(520, 0.14, { slideTo: 980, gain: 0.1 }); },
  reelTick() { tone(2100, 0.03, { type: 'square', gain: 0.025 }); },
  strain() { tone(140, 0.2, { type: 'sawtooth', gain: 0.035, slideTo: 190 }); },
  snap() { noiseBurst(0.1, { gain: 0.2, freq: 3200 }); tone(900, 0.3, { slideTo: 140, gain: 0.1 }); },
  caught(rare) {
    const notes = rare ? [659, 880, 1175, 1568] : [523, 659, 784];
    notes.forEach((f, i) => tone(f, 0.34, { type: 'triangle', gain: 0.14, delay: i * 0.11 }));
    noiseBurst(0.4, { gain: 0.1, freq: 600, delay: 0.05 });
  },
  coin() { tone(1568, 0.1, { type: 'square', gain: 0.05 }); tone(2093, 0.22, { type: 'square', gain: 0.05, delay: 0.07 }); },
  buy() { tone(784, 0.12, { type: 'triangle', gain: 0.12 }); tone(1047, 0.2, { type: 'triangle', gain: 0.12, delay: 0.09 }); },
  denied() { tone(196, 0.22, { type: 'square', gain: 0.06 }); },
  gull() { tone(1180, 0.28, { slideTo: 760, gain: 0.035 }); },
};
