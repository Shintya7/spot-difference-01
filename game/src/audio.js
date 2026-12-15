// Twin Lanterns — tiny synthesized sound kit (WebAudio, no assets).
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, when = 0, slide = 0) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t0 + dur);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

export const sfx = {
  unlock() { ensure(); },
  click() { tone(660, 0.07, 'triangle', 0.06); },
  found(combo = 0) {
    const base = 523 * Math.pow(2, Math.min(combo, 8) / 12);
    tone(base, 0.16, 'sine', 0.14);
    tone(base * 1.5, 0.22, 'sine', 0.12, 0.07);
    tone(base * 2, 0.3, 'triangle', 0.08, 0.14);
  },
  wrong() { tone(180, 0.22, 'sawtooth', 0.05, 0, -70); },
  hint() { tone(880, 0.35, 'sine', 0.08, 0, 440); tone(1320, 0.3, 'sine', 0.05, 0.12); },
  tick() { tone(1046, 0.05, 'square', 0.03); },
  win() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.42, 'triangle', 0.12, i * 0.11)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.1, i * 0.16)); },
};
