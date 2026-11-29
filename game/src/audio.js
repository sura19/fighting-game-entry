// Tidebreak Clash — all sound is synthesized with WebAudio. No audio files,
// no network: every effect is an oscillator or a filtered noise burst built
// here at run time. Calls are safe before any user gesture: the context is
// created lazily and every play is wrapped so a blocked context never throws.

let audioContext = null;
let masterGain = null;

export function ensureAudio() {
  if (audioContext) {
    if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
    return audioContext;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioContext = new AC();
    masterGain = audioContext.createGain();
    masterGain.gain.value = 0.32;
    masterGain.connect(audioContext.destination);
  } catch {
    audioContext = null;
  }
  return audioContext;
}

function tone(freqStart, freqEnd, seconds, type, volume) {
  const ctx = ensureAudio();
  if (!ctx || !masterGain) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + seconds);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    osc.connect(gain).connect(masterGain);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  } catch { /* sound is decoration; a failure must never break the game */ }
}

function noiseBurst(seconds, volume, lowpassHz) {
  const ctx = ensureAudio();
  if (!ctx || !masterGain) return;
  try {
    const now = ctx.currentTime;
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpassHz;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    source.connect(filter).connect(gain).connect(masterGain);
    source.start(now);
  } catch { /* sound is decoration */ }
}

/** A light jab landing: short thump. */
export function playHit(strength) {
  noiseBurst(0.09, 0.5 + strength * 0.15, 900);
  tone(160, 70, 0.1, 'sine', 0.5 + strength * 0.2);
}

/** A blocked hit: metallic clink, no thump. */
export function playBlock() {
  tone(880, 620, 0.07, 'square', 0.14);
  tone(1320, 1180, 0.05, 'triangle', 0.1);
}

/** A whiffed swing: quick air whoosh. */
export function playSwing() {
  noiseBurst(0.12, 0.16, 2400);
}

/** A jump: rising sweep. */
export function playJump() {
  tone(240, 520, 0.14, 'sine', 0.12);
}

/** Round start bell: two clear chimes. */
export function playBell() {
  tone(660, 660, 0.5, 'triangle', 0.22);
  tone(990, 990, 0.4, 'sine', 0.14);
}

/** A knock-out: deep boom with a falling tone. */
export function playKnockout() {
  noiseBurst(0.5, 0.7, 420);
  tone(120, 32, 0.55, 'sine', 0.7);
}

/** A round win jingle: three rising notes. */
export function playWinJingle() {
  tone(523, 523, 0.14, 'triangle', 0.2);
  setTimeout(() => tone(659, 659, 0.14, 'triangle', 0.2), 130);
  setTimeout(() => tone(784, 784, 0.3, 'triangle', 0.22), 260);
}
