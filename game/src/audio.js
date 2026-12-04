// Tiny original WebAudio cues: scan ping, survey chime, discovery chord, alarm.

let ctx = null;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.05, when = 0) {
  const ac = ensureContext();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  const t = ac.currentTime + when;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur);
}

export function playScan() {
  tone(880, 0.18, 'sine', 0.04);
  tone(1320, 0.24, 'sine', 0.03, 0.07);
}

export function playSurvey() {
  tone(520, 0.12, 'triangle', 0.045);
  tone(780, 0.16, 'triangle', 0.04, 0.1);
}

export function playDiscovery() {
  tone(523, 0.22, 'triangle', 0.05);
  tone(659, 0.22, 'triangle', 0.05, 0.09);
  tone(784, 0.34, 'triangle', 0.055, 0.18);
}

export function playAlarm() {
  tone(196, 0.16, 'square', 0.03);
  tone(196, 0.16, 'square', 0.03, 0.2);
}

export function playDock() {
  tone(392, 0.2, 'sine', 0.05);
  tone(587, 0.3, 'sine', 0.05, 0.12);
}
