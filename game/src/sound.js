// Tiny WebAudio chimes, synthesized on the fly — no audio files.
// Everything is guarded so headless screenshot rendering (where there
// is no AudioContext at all) simply stays silent.

let audioCtx = null;

const NOTES = {
  select: [660, 0.06, 'sine'],
  card: [520, 0.09, 'triangle'],
  hit: [180, 0.14, 'sawtooth'],
  deny: [140, 0.12, 'square'],
  turn: [440, 0.1, 'sine'],
  step: [392, 0.09, 'triangle'],
  battle: [220, 0.2, 'sawtooth'],
  reward: [880, 0.18, 'sine'],
  heal: [587, 0.22, 'sine'],
  coin: [990, 0.1, 'square'],
  start: [523, 0.2, 'triangle'],
};

export function playTone(name) {
  try {
    if (typeof window === 'undefined' || !window.AudioContext) return;
    if (!audioCtx) audioCtx = new window.AudioContext();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const [freq, seconds, type] = NOTES[name] || NOTES.select;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + seconds);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + seconds);
  } catch {
    // Sound is decoration; never let it break the game.
  }
}
