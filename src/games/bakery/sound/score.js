// The shop's sounds (DESIGN 7): felt-soft tones, wooden taps, glass tinks and a flour hush.
// Everything goes through the shared mixer; every cue is safe when `audio` is missing.
import { withMix } from '../../../sound.js';

const buffers = new WeakMap();
function noiseBuffer(ctx) {
  let b = buffers.get(ctx);
  if (b) return b;
  const rate = ctx.sampleRate || 44100;
  const len = Math.max(1, Math.floor(rate * 0.6));
  b = ctx.createBuffer(1, len, rate);
  const d = b.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  buffers.set(ctx, b);
  return b;
}

/** A filtered noise burst: noise(f, type, dur, gain), optionally sweeping to `to` Hz. */
export function noise(audio, f, type, dur, gain, { to = null, delay = 0 } = {}) {
  withMix(audio, (ctx, dest, time) => {
    const t0 = time + delay;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(ctx);
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(Math.max(60, f), t0);
    if (to) filter.frequency.linearRampToValueAtTime(Math.max(60, to), t0 + dur);
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + Math.min(0.02, dur / 3));
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(amp);
    amp.connect(dest);
    src.start(t0);
    src.stop(t0 + dur + 0.05);
  });
}

export function createScore(audio, enabled = () => true) {
  const lastByFamily = new Map();
  const now = () => globalThis.performance?.now?.() ?? Date.now();
  const allow = (family, ms = 70) => {
    if (!enabled()) return false;
    const t = now();
    if (t - (lastByFamily.get(family) || -1e9) < ms) return false;
    lastByFamily.set(family, t);
    return true;
  };
  const tone = (freq, dur, type, gain, delay = 0, slideTo) => audio?.tone?.({ freq, dur, type, gain, delay, slideTo });
  const n = (f, type, dur, gain, o) => noise(audio, f, type, dur, gain, o);

  const cues = {
    press: () => tone(784, 0.04, 'sine', 0.02),
    pick: () => tone(880, 0.05, 'sine', 0.018),
    drop: () => { n(600, 'lowpass', 0.08, 0.02); tone(330, 0.1, 'sine', 0.03); },
    dip: () => { n(1200, 'bandpass', 0.2, 0.025); tone(196, 0.12, 'triangle', 0.025); },
    level: () => n(2400, 'highpass', 0.12, 0.018),
    pour: () => { n(900, 'lowpass', 0.5, 0.03, { to: 500 }); tone(415, 0.14, 'triangle', 0.02); },
    tipout: () => { n(500, 'lowpass', 0.35, 0.03); n(3000, 'highpass', 0.2, 0.012, { delay: 0.1 }); },
    accept: () => tone(392, 0.08, 'triangle', 0.04),
    hm: () => tone(330, 0.18, 'sine', 0.03, 0, 294),
    oven: () => { tone(90, 0.25, 'sine', 0.05, 0, 60); n(400, 'lowpass', 0.3, 0.02); },
    rod: () => { tone(520, 0.05, 'triangle', 0.04); n(3000, 'highpass', 0.03, 0.02); },
    bell: () => { tone(880, 1.6, 'sine', 0.05); tone(1318, 1.6, 'sine', 0.03); tone(2217, 1.6, 'sine', 0.015); },
    cut: () => { n(2600, 'highpass', 0.15, 0.02); tone(240, 0.06, 'triangle', 0.03); },
    groove: () => n(1800, 'bandpass', 0.05, 0.015),
    plate: () => { tone(1568, 0.06, 'sine', 0.025); tone(2093, 0.04, 'sine', 0.015); },
    level_all: () => { tone(523.25, 0.6, 'sine', 0.03); tone(659.25, 0.6, 'sine', 0.03); },
    press_cutter: () => { tone(150, 0.1, 'sine', 0.04); n(500, 'lowpass', 0.1, 0.02); },
    coin: (v = 1) => { const f = v >= 5 ? 1175 : v === 2 ? 1568 : 1760; tone(f, 0.12, 'sine', 0.03); tone(f * 1.5, 0.1, 'sine', 0.015); },
    solve: () => {
      [523.25, 659.25, 783.99].forEach((f, i) => { tone(f, 0.7, 'sine', 0.05, i * 0.14); tone(f, 0.7, 'triangle', 0.02, i * 0.14); });
      n(6000, 'highpass', 0.25, 0.01, { delay: 0.3 });
    },
    window: () => { tone(261.63, 1.2, 'sine', 0.03); tone(329.63, 1.2, 'sine', 0.03); tone(1046.5, 0.1, 'triangle', 0.015, 0.5); },
    chapter: () => { tone(130.81, 1.5, 'sine', 0.035); tone(196, 1.5, 'sine', 0.035); },
    wipe: () => n(1800, 'bandpass', 0.7, 0.02, { to: 3000 }),
    mrrp: () => { tone(392, 0.09, 'sine', 0.025, 0, 466); tone(440, 0.1, 'sine', 0.025, 0.1, 523); },
    purr: () => { for (let i = 0; i < 6; i++) n(180, 'lowpass', 0.07, 0.015, { delay: i * 0.13 }); },
    glaze: () => n(700, 'lowpass', 0.9, 0.02),
    bead: () => tone(1200, 0.02, 'sine', 0.01),
    sprinkle: () => n(5000, 'highpass', 0.04, 0.008),
    bubble: () => tone(600 + Math.random() * 800, 0.03, 'sine', 0.012),
    page: () => n(2200, 'bandpass', 0.18, 0.015, { to: 1200 }),
  };
  const family = { press: 'ui', pick: 'ui', drop: 'drop', bead: 'bead', sprinkle: 'sprinkle', groove: 'groove', bubble: 'bubble', coin: 'coin' };
  const api = {};
  Object.keys(cues).forEach((k) => {
    api[k] = (...a) => {
      if (!allow(family[k] || k)) return;
      try { cues[k](...a); } catch { /* sound never breaks a tap */ }
    };
  });
  return api;
}
