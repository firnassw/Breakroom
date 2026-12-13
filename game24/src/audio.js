// Minimal Web Audio sound effects (zero external files, fails silently if blocked).
let ctx = null;

function ensureCtx() {
  if (!ctx && typeof window !== 'undefined') {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (Ctor) ctx = new Ctor();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tone(freq, dur = 0.08, type = 'triangle', gainVal = 0.12, delay = 0) {
  const c = ensureCtx();
  if (!c) return;
  const t = c.currentTime + delay;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  gain.gain.setValueAtTime(gainVal, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(t);
  osc.stop(t + dur);
}

export const playTap = () => tone(520, 0.04, 'sine', 0.07);
export const playBuzz = () => {
  tone(660, 0.08, 'triangle', 0.16, 0);
  tone(880, 0.12, 'triangle', 0.14, 0.06);
};
export const playRight = () => {
  tone(523.25, 0.1, 'triangle', 0.13, 0);
  tone(659.25, 0.1, 'triangle', 0.13, 0.08);
  tone(783.99, 0.18, 'triangle', 0.14, 0.16);
};
export const playWrong = () => {
  tone(220, 0.12, 'sawtooth', 0.11, 0);
  tone(165, 0.22, 'sawtooth', 0.11, 0.1);
};
export const playWin = () => {
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.16, 'triangle', 0.14, i * 0.09));
};
