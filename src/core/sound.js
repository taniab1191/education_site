/**
 * Синтезовані 8-бітні звуки на Web Audio API — без жодних аудіофайлів.
 * AudioContext створюється лише після першої дії користувача.
 */
import { load, save } from './storage.js';

let ctx = null;
let master = null;
let muted = load('muted', false);
const listeners = new Set();

function audio() {
  if (muted) return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone({ freq, to = freq, type = 'square', dur = 0.1, vol = 0.12, delay = 0 }) {
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (to !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

let noiseBuffer = null;
function noise({ dur = 0.3, vol = 0.15, from = 1200, to = 300, type = 'lowpass', delay = 0, q = 1 }) {
  const ac = audio();
  if (!ac) return;
  if (!noiseBuffer) {
    noiseBuffer = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    // «Піксельний» шум: значення тримаються кілька семплів — звучить як 8-біт.
    let v = 0;
    for (let i = 0; i < data.length; i += 1) {
      if (i % 6 === 0) v = Math.random() * 2 - 1;
      data[i] = v;
    }
  }
  const t0 = ac.currentTime + delay;
  const src = ac.createBufferSource();
  src.buffer = noiseBuffer;
  const filter = ac.createBiquadFilter();
  filter.type = type;
  filter.Q.value = q;
  filter.frequency.setValueAtTime(from, t0);
  filter.frequency.exponentialRampToValueAtTime(Math.max(40, to), t0 + dur);
  const gain = ac.createGain();
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(gain).connect(master);
  src.start(t0);
  src.stop(t0 + dur + 0.05);
}

export const sound = {
  click() {
    tone({ freq: 880, to: 660, dur: 0.05, vol: 0.08 });
  },
  tick() {
    tone({ freq: 520, dur: 0.03, vol: 0.05 });
  },
  /** Дзюркотіння рідини: шум, що «підіймається», та булькання. */
  pour(duration = 0.8) {
    noise({ dur: duration, vol: 0.08, from: 400, to: 1800, type: 'bandpass', q: 3 });
    const bubbles = Math.max(2, Math.round(duration * 7));
    for (let i = 0; i < bubbles; i += 1) {
      const f = 300 + Math.random() * 500 + i * 40;
      tone({ freq: f, to: f * 1.6, type: 'sine', dur: 0.05, vol: 0.05, delay: (i / bubbles) * duration });
    }
  },
  splash() {
    noise({ dur: 0.55, vol: 0.22, from: 3000, to: 200 });
    tone({ freq: 300, to: 90, type: 'triangle', dur: 0.3, vol: 0.1, delay: 0.05 });
  },
  step() {
    tone({ freq: 660, dur: 0.07, vol: 0.09 });
    tone({ freq: 990, dur: 0.1, vol: 0.09, delay: 0.07 });
  },
  success() {
    [523, 659, 784, 1047].forEach((f, i) => tone({ freq: f, dur: 0.14, vol: 0.1, delay: i * 0.1 }));
    tone({ freq: 1568, dur: 0.35, vol: 0.06, type: 'triangle', delay: 0.42 });
  },
  buzz() {
    tone({ freq: 196, dur: 0.14, vol: 0.12, type: 'sawtooth' });
    tone({ freq: 147, dur: 0.22, vol: 0.12, type: 'sawtooth', delay: 0.15 });
  },
  isMuted: () => muted,
  setMuted(value) {
    muted = Boolean(value);
    save('muted', muted);
    if (muted && ctx && ctx.state === 'running') ctx.suspend();
    listeners.forEach((fn) => fn(muted));
  },
  toggle() {
    sound.setMuted(!muted);
    if (!muted) sound.click();
  },
  onChange(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
};
