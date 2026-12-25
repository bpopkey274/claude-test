// When things happen while a stretch of the quarter plays out: from one stop to the next. It takes s.seg (engine.js) and
// spreads the money over the weeks; the total always ends where the rules say. No DOM in here, so the evals can check
// that. js/results.js draws it.
import { WEEKS } from './engine.js';

export { WEEKS };
export const WEEK_MS = 780;
export const INTRO_MS = 500;
export const VERDICT_MS = 2200;
const BILLS_AT = 0.62; // the bills arrive in one envelope per stretch
const MAX_MOMENTS = 4;

/** `pay`: what headcount and people cost in this stretch, `seg.moments`: one-offs, which land right at the start. */
export function playout(seg, pay = 0) {
  const change = seg.end - seg.start;
  const moments = seg.moments.slice(0, MAX_MOMENTS).map((m, i) => ({ ...m, at: 0.05 + 0.1 * i }));
  const extra = moments.reduce((a, m) => a + m.amount, 0);
  const steady = change - extra + pay; // everything else comes in day by day
  const total = (k) => seg.start + steady * k + moments.reduce((a, m) => a + (m.at <= k ? m.amount : 0), 0) - (k >= BILLS_AT ? pay : 0);
  return { moments, bills: pay > 0 ? [{ at: BILLS_AT, amount: -pay }] : [], total, run: Math.max(1200, (seg.to - seg.from) * WEEK_MS) };
}
