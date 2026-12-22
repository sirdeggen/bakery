// Quiet bakery music. Notes go through the shared mixer, and a pour or a
// knock is a soft noise plus a wooden interval. Nothing here is a fanfare.

import { withMix } from '../../sound.js';

const SCALE = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25, 783.99];

const buffers = new WeakMap();

function noiseBuffer(ctx) {
  let buffer = buffers.get(ctx);
  if (buffer) return buffer;
  const length = Math.max(1, Math.floor((ctx.sampleRate || 44100) * 0.2));
  buffer = ctx.createBuffer(1, length, ctx.sampleRate || 44100);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    const env = 1 - i / length;
    data[i] = (Math.random() * 2 - 1) * env * env;
  }
  buffers.set(ctx, buffer);
  return buffer;
}

function bed(audio, { dur = 0.16, gain = 0.03, freq = 700, type = 'lowpass' } = {}) {
  withMix(audio, (ctx, dest, time) => {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(Math.max(80, freq), time);
    const amp = ctx.createGain();
    const peak = Math.max(0.0001, gain);
    amp.gain.setValueAtTime(0.0001, time);
    amp.gain.exponentialRampToValueAtTime(peak, time + 0.018);
    amp.gain.exponentialRampToValueAtTime(0.0001, time + Math.max(0.04, dur));
    src.connect(filter);
    filter.connect(amp);
    amp.connect(dest);
    src.start(time);
    src.stop(time + dur + 0.02);
  });
}

/**
 * The shop's sounds. Every method is safe when `audio` is missing.
 * Knocks and pours are throttled so a tumble cannot stack.
 */
export function createScore(audio) {
  let last = 0;
  const now = () => globalThis.performance?.now?.() ?? Date.now();
  function allow(ms) {
    const time = now();
    if (time - last < ms) return false;
    last = time;
    return true;
  }
  function tone(freq, opts = {}) {
    audio?.tone?.({
      freq,
      dur: 0.12,
      type: 'sine',
      gain: 0.04,
      ...opts,
    });
  }

  return {
    pour(kind) {
      if (!allow(70)) return;
      const freq = kind === 'milk' ? 494 : kind === 'cinnamon' ? 349 : 415;
      bed(audio, {
        dur: 0.18,
        gain: 0.028,
        freq: kind === 'milk' ? 480 : kind === 'cinnamon' ? 1400 : 860,
        type: kind === 'cinnamon' ? 'bandpass' : 'lowpass',
      });
      tone(freq, { dur: 0.14, type: 'triangle', gain: 0.034 });
      tone(freq * 1.5, { dur: 0.1, type: 'sine', gain: 0.016, delay: 0.045 });
    },
    squish() {
      if (!allow(160)) return;
      tone(156, { dur: 0.16, type: 'sine', gain: 0.038, slideTo: 98 });
      bed(audio, { dur: 0.12, gain: 0.02, freq: 220, type: 'lowpass' });
    },
    roll() {
      tone(330, { dur: 0.12, type: 'triangle', gain: 0.04 });
      tone(392, { dur: 0.18, type: 'triangle', gain: 0.032, delay: 0.08 });
    },
    oven() {
      tone(196, { dur: 0.2, type: 'sine', gain: 0.036 });
      tone(294, { dur: 0.22, type: 'triangle', gain: 0.026, delay: 0.07 });
    },
    warm(stage) {
      if (!allow(500)) return;
      tone(185 + (Number(stage) || 1) * 22, { dur: 0.22, type: 'sine', gain: 0.022 });
    },
    out(golden) {
      if (golden) {
        audio?.golden?.();
        return;
      }
      tone(349, { dur: 0.14, type: 'triangle', gain: 0.04 });
      tone(440, { dur: 0.16, type: 'sine', gain: 0.02, delay: 0.06 });
    },
    bag() {
      bed(audio, { dur: 0.12, gain: 0.026, freq: 1400, type: 'highpass' });
      tone(311, { dur: 0.1, type: 'triangle', gain: 0.034 });
    },
    knock() {
      if (!allow(90)) return;
      tone(174, { dur: 0.07, type: 'sine', gain: 0.028, slideTo: 96 });
    },
    coin(n) {
      const freq = SCALE[(Math.max(1, n) - 1) % SCALE.length];
      tone(freq, { dur: 0.14, type: 'triangle', gain: 0.042 });
      tone(freq * 2, { dur: 0.11, type: 'sine', gain: 0.015, delay: 0.04 });
    },
    paid() {
      audio?.chime?.();
    },
    open() {
      audio?.ready?.();
    },
    close() {
      audio?.chime?.();
    },
    grew() {
      audio?.golden?.();
    },
  };
}
