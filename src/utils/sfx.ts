// Zero-dependency Web Audio API sci-fi synthesizer (safe no-op in non-browser/test environments)

let audioCtx: AudioContext | null = null;
let muted = false;

const getCtx = (): AudioContext | null => {
  if (muted || typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) audioCtx = new Ctor();
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
};

const tone = (
  freq: number,
  endFreq: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.08,
  delay = 0
) => {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
};

export const sfx = {
  setMuted(value: boolean) {
    muted = value;
  },
  isMuted() {
    return muted;
  },
  draw() {
    tone(320, 620, 0.09, 'triangle', 0.06);
  },
  place() {
    tone(190, 95, 0.08, 'sine', 0.09);
  },
  rest() {
    tone(420, 260, 0.07, 'square', 0.04);
  },
  trigger() {
    tone(523.25, 659.25, 0.14, 'triangle', 0.08, 0);
    tone(659.25, 783.99, 0.16, 'triangle', 0.08, 0.06);
    tone(1046.5, 1318.5, 0.22, 'sine', 0.07, 0.12);
  },
  attack() {
    tone(240, 880, 0.14, 'sawtooth', 0.06, 0);
    tone(160, 48, 0.22, 'triangle', 0.1, 0.08);
  },
  energy() {
    tone(680, 920, 0.09, 'sine', 0.05);
  },
  phase() {
    tone(440, 660, 0.08, 'triangle', 0.05);
  },
};
