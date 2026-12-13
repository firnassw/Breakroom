// Procedural Web Audio API synthesizer — zero external audio files.
let ctx = null;
let muted = false;

try {
  muted = localStorage.getItem('dsa_muted') === '1';
} catch {
  muted = false;
}

function getCtx() {
  if (muted) return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

export function isMuted() {
  return muted;
}

export function setMuted(val) {
  muted = !!val;
  try {
    localStorage.setItem('dsa_muted', muted ? '1' : '0');
  } catch {
    // ignore storage restriction
  }
  return muted;
}

export function toggleMute() {
  return setMuted(!muted);
}

function tone({ freq = 440, endFreq = null, type = 'sine', dur = 0.14, vol = 0.12, delay = 0 } = {}) {
  const c = getCtx();
  if (!c) return;
  const t0 = c.currentTime + delay;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (endFreq !== null) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur);
  }
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export function playClick() {
  tone({ freq: 520, endFreq: 340, type: 'triangle', dur: 0.055, vol: 0.06 });
}

export function playFound(combo = 1) {
  const semitone = Math.min(combo - 1, 6);
  const root = 523.25 * Math.pow(2, semitone / 12); // C5 upward
  tone({ freq: root, type: 'triangle', dur: 0.16, vol: 0.12, delay: 0 });
  tone({ freq: root * 1.25, type: 'sine', dur: 0.2, vol: 0.11, delay: 0.05 });
  tone({ freq: root * 1.5, type: 'sine', dur: 0.26, vol: 0.09, delay: 0.1 });
}

export function playMiss() {
  tone({ freq: 155, endFreq: 85, type: 'triangle', dur: 0.14, vol: 0.11 });
}

export function playHint() {
  tone({ freq: 784, type: 'sine', dur: 0.18, vol: 0.08, delay: 0 });
  tone({ freq: 1046.5, type: 'sine', dur: 0.28, vol: 0.08, delay: 0.08 });
}

export function playLens() {
  tone({ freq: 420, endFreq: 660, type: 'sine', dur: 0.09, vol: 0.08 });
}

export function playStamp() {
  tone({ freq: 140, endFreq: 55, type: 'square', dur: 0.12, vol: 0.1 });
  tone({ freq: 220, endFreq: 95, type: 'triangle', dur: 0.14, vol: 0.12, delay: 0.01 });
}

export function playSuccess() {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((n, i) => {
    tone({ freq: n, type: 'triangle', dur: 0.34, vol: 0.11, delay: i * 0.075 });
  });
}
