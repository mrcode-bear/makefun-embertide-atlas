// Embertide Atlas — tiny synthesized soundscape. No audio files:
// every blip is an oscillator, every wave is filtered noise.

let ctx = null;
let muted = false;
let ambience = null;

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(value) {
  muted = value;
  if (ambience) ambience.gain.gain.value = muted ? 0 : 0.035;
}
export function isMuted() { return muted; }

function tone(freq, dur, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
  if (muted || !ensure()) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(dur, vol = 0.12, freq = 900, delay = 0) {
  if (muted || !ensure()) return;
  const t = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const gain = ctx.createGain();
  gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start(t);
}

export const sfx = {
  click:  () => tone(660, 0.07, 'triangle', 0.08),
  draw:   () => noise(0.12, 0.05, 2400),
  play:   () => { noise(0.14, 0.09, 1700); tone(440, 0.12, 'triangle', 0.07, 620); },
  hit:    () => { noise(0.16, 0.16, 500); tone(150, 0.2, 'sawtooth', 0.1, 70); },
  hurt:   () => { tone(220, 0.24, 'sawtooth', 0.11, 110); noise(0.18, 0.1, 420); },
  block:  () => { tone(320, 0.16, 'square', 0.05, 240); noise(0.1, 0.06, 1100); },
  poison: () => tone(880, 0.3, 'sine', 0.08, 330),
  coin:   () => { tone(1180, 0.09, 'square', 0.05); tone(1560, 0.14, 'square', 0.05, null, 0.07); },
  heal:   () => [523, 659, 784].forEach((f, i) => tone(f, 0.22, 'sine', 0.08, null, i * 0.09)),
  power:  () => [392, 523, 659, 784].forEach((f, i) => tone(f, 0.26, 'triangle', 0.09, null, i * 0.08)),
  win:    () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.4, 'triangle', 0.12, null, i * 0.14)),
  lose:   () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.45, 'sine', 0.12, null, i * 0.18)),
  death:  () => { noise(0.5, 0.14, 300); tone(180, 0.6, 'sine', 0.12, 45); },
};

// A slow tide under everything: looped noise through a wandering filter.
export function startAmbience() {
  if (ambience || !ensure()) return;
  const len = ctx.sampleRate * 4;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    last = last * 0.98 + (Math.random() * 2 - 1) * 0.02;
    data[i] = last * 6;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const gain = ctx.createGain();
  gain.gain.value = muted ? 0 : 0.035;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 190;
  lfo.connect(lfoGain).connect(filter.frequency);
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start();
  lfo.start();
  ambience = { gain };
}
