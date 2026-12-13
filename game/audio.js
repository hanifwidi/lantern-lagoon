// Synthesized fishing sounds: cast whoosh, float plop, quiet nibble
// ticks, the plunge bell, reel clicks, splashes and catch chimes.
// No audio files — oscillators and filtered noise only.

let ctx = null;
let master = null;
let ambienceOn = false;

export function initFishingAudio() {
  if (ctx) return;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  } catch {
    ctx = null;
  }
}

function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, vol, filterFreq, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  src.connect(filter).connect(gain).connect(master);
  src.start(t0);
}

const SOUNDS = {
  cast() { noiseBurst(0.22, 0.12, 2400); },
  plop() { tone(420, 0.14, 'sine', 0.22, 120); noiseBurst(0.1, 0.08, 900, 0.02); },
  nibble() { tone(660, 0.06, 'sine', 0.08, 520); },
  bite() {
    tone(880, 0.1, 'triangle', 0.25);
    tone(1320, 0.16, 'triangle', 0.22, null, 0.07);
    noiseBurst(0.16, 0.16, 1600);
  },
  hook() { tone(300, 0.12, 'square', 0.12, 520); },
  reel() { tone(1900, 0.03, 'square', 0.045); },
  splash() { noiseBurst(0.3, 0.24, 1200); tone(200, 0.2, 'sine', 0.12, 80); },
  breach() { noiseBurst(0.4, 0.3, 1400); tone(160, 0.25, 'sine', 0.14, 70); },
  snap() { tone(1400, 0.08, 'sawtooth', 0.2, 200); noiseBurst(0.12, 0.2, 3000); },
  slip() { tone(500, 0.18, 'sine', 0.14, 220); },
  spook() { noiseBurst(0.18, 0.14, 1000); tone(340, 0.12, 'sine', 0.1, 180); },
  coin() { tone(990, 0.08, 'square', 0.1); tone(1320, 0.14, 'square', 0.09, null, 0.06); },
  denied() { tone(160, 0.16, 'square', 0.12, 120); },
  catch1() { tone(523, 0.18, 'triangle', 0.22); tone(659, 0.18, 'triangle', 0.2, null, 0.09); tone(784, 0.3, 'triangle', 0.22, null, 0.18); },
  catchBig() {
    tone(523, 0.18, 'triangle', 0.22); tone(659, 0.18, 'triangle', 0.2, null, 0.09);
    tone(784, 0.3, 'triangle', 0.22, null, 0.18); tone(1046, 0.42, 'sine', 0.18, null, 0.3);
  },
};

export function playFishingSound(name) {
  if (SOUNDS[name]) SOUNDS[name]();
}

export function startLagoonAmbience() {
  if (!ctx || ambienceOn) return;
  ambienceOn = true;
  const len = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const gain = ctx.createGain();
  gain.gain.value = 0.05;
  src.connect(filter).connect(gain).connect(master);
  src.start();
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.13;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.02;
  lfo.connect(lfoGain).connect(gain.gain);
  lfo.start();
}
