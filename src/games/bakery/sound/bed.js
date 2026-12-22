// The ambient bed (DESIGN 7): snow hush, a room tone per scene and a quiet felt-piano lullaby.
import { withMix } from '../../../sound.js';
import { noise } from './score.js';

const C4 = 261.63;
const SEMI = { C: 0, D: 2, E: 4, F: 5, 'F#': 6, G: 7, A: 9, B: 11 };
const note = (name, oct = 0) => C4 * 2 ** ((SEMI[name] + oct * 12) / 12);
const SCALES = {
  title: ['C', 'D', 'E', 'G', 'A'], window: ['C', 'D', 'E', 'G', 'A'], studio: ['C', 'D', 'E', 'G', 'A'], book: ['C', 'D', 'E', 'G', 'A'],
  c1: ['C', 'D', 'E', 'G', 'A'], c2: ['A', 'C', 'D', 'E', 'G'], c3: ['G', 'A', 'B', 'D', 'E'], c4: ['D', 'E', 'F#', 'A', 'B'], c5: ['F', 'G', 'A', 'C', 'D'],
};
const BEAT = 60 / 56;

export function createBed(audio, enabled = () => true) {
  let timer = null;
  let scene = null;
  let walk = 2;
  let beat = 0;
  let duck = 1;
  let hushNodes = null;
  let crackle = null;

  const tone = (freq, dur, type, gain, delay = 0) => audio?.tone?.({ freq, dur, type, gain: gain * duck, delay });

  function startHush() {
    if (hushNodes) return;
    withMix(audio, (ctx, dest, time) => {
      const len = Math.floor((ctx.sampleRate || 44100) * 2);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate || 44100);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 500;
      f.Q.value = 0.5;
      const amp = ctx.createGain();
      amp.gain.value = 0.0001;
      amp.gain.linearRampToValueAtTime(0.008, time + 2);
      const lfo = ctx.createOscillator();
      const lg = ctx.createGain();
      lfo.frequency.value = 0.07;
      lg.gain.value = 0.0032;
      lfo.connect(lg);
      lg.connect(amp.gain);
      src.connect(f); f.connect(amp); amp.connect(dest);
      src.start(time); lfo.start(time);
      hushNodes = { src, lfo, amp, ctx };
    });
  }
  function stopHush() {
    const h = hushNodes;
    hushNodes = null;
    if (!h) return;
    try {
      const t = h.ctx.currentTime;
      h.amp.gain.cancelScheduledValues(t);
      h.amp.gain.setValueAtTime(h.amp.gain.value, t);
      h.amp.gain.linearRampToValueAtTime(0.0001, t + 1);
      h.src.stop(t + 1.1);
      h.lfo.stop(t + 1.1);
    } catch { /* already gone */ }
  }

  function tick() {
    timer = setTimeout(tick, BEAT * 1000);
    if (!enabled() || document.hidden) return;
    beat += 1;
    const sc = SCALES[scene] || SCALES.title;
    if (beat % 8 === 1) {
      const root = note(sc[0]);
      [root, root * 1.5, root * 2].forEach((f) => tone(f, 4.5, 'sine', 0.012));
    }
    if (Math.random() < 0.65 && (beat % 2 === 0 || Math.random() < 0.4)) {
      walk = Math.max(0, Math.min(sc.length - 1, walk + (Math.random() < 0.5 ? -1 : 1) * (Math.random() < 0.3 ? 2 : 1)));
      const f = note(sc[walk], 0);
      tone(f, 1.8, 'sine', 0.02);
      tone(f * 1.0017, 1.8, 'sine', 0.012);
      tone(f / 2, 1.8, 'triangle', 0.006);
    }
    if (scene === 'c3' || scene === 'c4' || scene === 'c5') noise(audio, 1200, 'bandpass', 2.5, 0.006 * duck);
  }

  function startCrackle() {
    if (crackle) return;
    const go = () => {
      crackle = setTimeout(go, 60 + Math.random() * 340);
      if (enabled() && !document.hidden) noise(audio, 2000, 'bandpass', 0.015, 0.012 * duck);
    };
    go();
  }
  function stopCrackle() { clearTimeout(crackle); crackle = null; }

  return {
    play(next) {
      if (scene === next) return;
      scene = next;
      if (!timer) { beat = 0; timer = setTimeout(tick, 400); }
      if (enabled()) startHush();
      stopCrackle();
      if (next === 'c2' && enabled()) startCrackle();
    },
    refresh() {
      if (!enabled()) { stopHush(); stopCrackle(); return; }
      if (scene) { startHush(); if (scene === 'c2') startCrackle(); }
    },
    duck(on) { duck = on ? 0.4 : 1; },
    stop() { clearTimeout(timer); timer = null; stopHush(); stopCrackle(); scene = null; },
  };
}
