import { createVoice } from '../../sound.js';

/**
 * The bakery's voice: the shared computer voice, with the shop host as narrator.
 * speak() never rejects and is never awaited by the screens. `muted` switches speech off.
 */
export function createSpeech(audio = null) {
  const voice = createVoice({ audio, game: 'bakery' });
  let muted = false;
  return {
    speak: (text, who = 'narrator') => (muted ? Promise.resolve(null) : voice.speak(text, { who })),
    prepare: (texts) => { try { voice.prepare(texts || []); } catch { /* the voice is a nicety */ } },
    cancel: () => voice.cancel(),
    destroy: () => voice.destroy(),
    setMuted(m) { muted = !!m; if (muted) voice.cancel(); },
    get muted() { return muted; },
  };
}
