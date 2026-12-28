// Small office noises, made on the spot. Off until you touch something, because phones insist.
let ctx = null; export let on = true;
try { on = localStorage.getItem('ceo-year-one-sound') !== 'off'; } catch { /* no storage: sound stays on */ }
export function toggle() { on = !on; try { localStorage.setItem('ceo-year-one-sound', on ? 'on' : 'off'); } catch { /* fine */ } }
const beep = (f, at, len, type = 'triangle', vol = 0.09, to = f) => { const o = ctx.createOscillator(); const g = ctx.createGain(); const t = ctx.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len); };
const SOUNDS = {
  tap: () => beep(420, 0, 0.05, 'square', 0.025),
  card: () => beep(260, 0, 0.08, 'triangle', 0.09, 520),
  earn: (n = 5) => { const k = Math.min(5, 1 + Math.floor(n / 7)); for (let i = 0; i < k; i++) beep(620 * 1.19 ** i, i * 0.06, 0.12, 'triangle', 0.08); },
  cover: () => beep(190, 0, 0.12, 'sine', 0.16, 300),
  hurt: () => { beep(150, 0, 0.28, 'sawtooth', 0.09, 55); },
  close: () => [523, 659, 784, 1047].forEach((f, i) => beep(f, i * 0.09, 0.22, 'triangle', 0.1)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => beep(f, i * 0.16, 0.3, 'triangle', 0.1)),
};
export function play(name, n) { if (!on) return; try { ctx ??= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); SOUNDS[name]?.(n); } catch { /* a silent office is also fine */ } }
