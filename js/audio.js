// Tiny lo-fi chiptune engine built on WebAudio: no audio files, everything is synthesized.
// A 4-bar loop in A minor (Am - F - C - G) at a lazy tempo, run through a low-pass filter
// with a little pitch wobble and vinyl crackle so it sounds like a worn-out cartridge.

const BPM = 78;
const STEP = 60 / BPM / 2; // eighth notes
const CHORDS = [
  { bass: 45, tones: [57, 60, 64] }, // Am
  { bass: 41, tones: [57, 60, 65] }, // F
  { bass: 48, tones: [55, 60, 64] }, // C
  { bass: 43, tones: [55, 59, 62] }, // G
];
const ARP = [0, 1, 2, 1, 0, 1, 2, 1];
const MELODY = [
  [76, null, 74, 72, null, 69, null, null],
  [72, null, 69, 67, null, 65, null, null],
  [67, null, 72, null, 76, null, 74, 72],
  [74, null, null, 71, null, 67, null, null],
];
// Second pass of the loop answers the first one an octave-ish lower, for variety.
const MELODY_B = [
  [69, null, 72, null, 76, null, 79, null],
  [77, null, 76, 72, null, 69, null, null],
  [72, null, 76, null, 79, null, 76, 74],
  [74, null, 71, null, 67, null, null, null],
];

const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

let ctx = null;
let master, musicBus, sfxBus, wobble, noiseBuf;
let playing = false;
let step = 0;
let nextTime = 0;
let timer = null;
let rush = 1; // how much faster than usual the music plays

function init() {
  if (ctx) return;
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createGain();
  master.gain.value = 0.8;
  master.connect(ctx.destination);

  // lo-fi chain: low-pass + gentle saturation
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 1900;
  lp.Q.value = 0.7;
  const shaper = ctx.createWaveShaper();
  const curve = new Float32Array(256);
  for (let i = 0; i < 256; i++) {
    const x = (i / 128) - 1;
    curve[i] = Math.round(Math.tanh(x * 1.6) * 24) / 24; // soft clip + crunchy quantize
  }
  shaper.curve = curve;
  musicBus = ctx.createGain();
  musicBus.gain.value = 0.22;
  musicBus.connect(shaper).connect(lp).connect(master);

  sfxBus = ctx.createGain();
  sfxBus.gain.value = 0.25;
  sfxBus.connect(master);

  // tape wobble LFO (shared detune in cents)
  wobble = ctx.createOscillator();
  wobble.frequency.value = 0.35;
  const wobbleDepth = ctx.createGain();
  wobbleDepth.gain.value = 9;
  wobble.connect(wobbleDepth);
  wobble.start();
  wobble.depth = wobbleDepth;

  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}

function tone(type, freq, t, dur, vol, bus = musicBus) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.value = freq;
  if (bus === musicBus) wobble.depth.connect(o.detune);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.01);
  g.gain.setValueAtTime(vol, t + dur * 0.6);
  g.gain.linearRampToValueAtTime(0, t + dur);
  o.connect(g).connect(bus);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise(t, dur, vol, freq = 7000, bus = musicBus) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const f = ctx.createBiquadFilter();
  f.type = 'highpass';
  f.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(bus);
  src.start(t, Math.random() * 0.5);
  src.stop(t + dur + 0.02);
}

function kick(t) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(140, t);
  o.frequency.exponentialRampToValueAtTime(40, t + 0.18);
  g.gain.setValueAtTime(0.9, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
  o.connect(g).connect(musicBus);
  o.start(t);
  o.stop(t + 0.25);
}

function scheduleStep(s, t) {
  const bar = Math.floor(s / 8) % 4;
  const pass = Math.floor(s / 32) % 2;
  const i = s % 8;
  const chord = CHORDS[bar];
  // swing the off-beats a touch for that lazy feel
  const tt = t + (i % 2 ? STEP * 0.12 : 0);

  if (i % 2 === 0) tone('triangle', midi(chord.bass), tt, STEP * 1.8, 0.55);
  tone('square', midi(chord.tones[ARP[i]] + 12), tt, STEP * 0.5, 0.06);
  const mel = (pass ? MELODY_B : MELODY)[bar][i];
  if (mel) tone('square', midi(mel), tt, STEP * 1.4, 0.11);
  if (i === 0 || i === 4) kick(tt);
  if (i % 2 === 1) noise(tt, 0.05, 0.12);
  if (i === 4) noise(tt, 0.12, 0.2, 1800); // snare-ish
  if (Math.random() < 0.18) noise(t + Math.random() * STEP, 0.008, 0.25, 3000); // vinyl crackle
}

function scheduler() {
  while (nextTime < ctx.currentTime + 0.25) {
    scheduleStep(step, nextTime);
    step = (step + 1) % 64;
    nextTime += STEP / rush;
  }
}

export function startMusic() {
  init();
  if (ctx.state === 'suspended') ctx.resume();
  if (playing) return;
  playing = true;
  nextTime = ctx.currentTime + 0.1;
  timer = setInterval(scheduler, 60);
}

export function stopMusic() {
  playing = false;
  clearInterval(timer);
}

/** Speeds the music up (1.5) for the end of a quarter, and back down (1). */
export function setRush(x) {
  rush = x;
}

export function isPlaying() {
  return playing;
}

/** Short 8-bit sound effects: 'click' | 'good' | 'bad' | 'perk' | 'step' | 'lit' | 'tap'. `n` moves the pitch of the last three. */
export function sfx(kind, n = 0) {
  if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime + 0.01;
  if (kind === 'click') tone('square', 880, t, 0.05, 0.25, sfxBus);
  else if (kind === 'tap') tone('square', midi([69, 72, 76, 72][n % 4]), t, 0.04, 0.14, sfxBus);
  else if (kind === 'step') tone('square', midi(57 + Math.min(n, 12) * 2), t, 0.09, 0.2, sfxBus);
  else if (kind === 'lit') [0, 7, 12].forEach((d, i) => tone('triangle', midi(69 + Math.min(n, 12) + d), t + i * 0.04, 0.08, 0.4, sfxBus));
  else if (kind === 'good') [72, 76, 79, 84].forEach((n, i) => tone('square', midi(n), t + i * 0.07, 0.09, 0.25, sfxBus));
  else if (kind === 'bad') [64, 60, 55].forEach((n, i) => tone('square', midi(n), t + i * 0.11, 0.14, 0.25, sfxBus));
  else if (kind === 'perk') [79, 84, 88, 91].forEach((n, i) => tone('triangle', midi(n), t + i * 0.06, 0.1, 0.4, sfxBus));
}
