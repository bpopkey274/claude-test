// How long the count takes: when each step goes off, in milliseconds. It starts slow enough to read and gets faster.
// No DOM, no randomness.
const FIRST = 420;  // the first step
const LAST = 130;   // what a step speeds up to
const MOST = 9000;  // a company with everything in it doesn't take longer than this
export const TOTAL_MS = 1300;   // Revenue and Hype become profit, up to the Target or not
export const VERDICT_MS = 1500;

/** When each of `n` steps goes off, and when they're all done. */
export function playout(n) {
  const gaps = Array.from({ length: n }, (_, i) => Math.max(LAST, FIRST * 0.93 ** i));
  const sum = gaps.reduce((a, b) => a + b, 0);
  const squeeze = Math.min(1, MOST / Math.max(1, sum));
  let at = 0;
  const times = gaps.map((g) => { at += g * squeeze; return Math.round(at); });
  return { times, end: Math.round(at + 350) };
}
