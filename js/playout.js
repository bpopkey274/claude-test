// When things happen while a quarter plays out. It takes s.results and spreads it over 13 weeks; the total always ends
// on the profit. No DOM in here, so the evals can check that. js/results.js draws it.
export const WEEKS = 13;
export const INTRO_MS = 700;
export const VERDICT_MS = 2300;
const BILLS_AT = [0.08, 0.38, 0.68]; // payroll and overhead arrive in three envelopes
const MAX_MOMENTS = 3;

/** Several people can trigger the same Perk in one department: show it once. */
export const mergePerks = (parts = []) => Object.values(parts.reduce((a, p) => ({ ...a, [p.id]: { id: p.id, add: (a[p.id]?.add || 0) + p.add } }), {})).filter((p) => p.add > 0);
const spread = (list, from, to) => list.map((x, i) => ({ ...x, at: from + ((to - from) * (i + 0.5)) / list.length }));

/** `big`: a quarter that deserves the long version (the first one, a close finish, your job on the line). */
export function playout(r, { big = false } = {}) {
  const moments = spread((r.moments || []).slice(0, MAX_MOMENTS), 0.14, 0.92);
  const billSum = r.steps.filter((x) => x.kind === 'bills').reduce((a, x) => a + x.amount, 0);
  const bills = BILLS_AT.map((at) => ({ at, amount: billSum / BILLS_AT.length }));
  const perkMoney = spread(r.steps.filter((x) => x.kind === 'perk'), 0.2, 0.95);
  const perkScores = spread(r.steps.filter((x) => x.kind === 'dept').flatMap((d) => mergePerks(d.perks).map((p) => ({ ...p, unit: d.id }))), 0.1, 0.9);
  const jumps = [...moments, ...bills, ...perkMoney].filter((x) => x.amount);
  const steady = r.profit - jumps.reduce((a, x) => a + x.amount, 0); // everything else comes in day by day
  const total = (k) => steady * k + jumps.reduce((a, x) => a + (x.at <= k ? x.amount : 0), 0);
  let min = 0; let max = Math.max(r.target, r.profit);
  for (let i = 0; i <= 100; i++) { min = Math.min(min, total(i / 100)); max = Math.max(max, total(i / 100)); }
  return { moments, bills, perkMoney, perkScores, total, min, max, run: 5300 + 800 * moments.length + (big ? 2400 : 0) };
}
export const playoutMs = (p) => INTRO_MS + p.run + VERDICT_MS;
export const isBig = (s, r) => s.quarter === 1 || Math.abs(r.profit - r.target) < r.target * 0.12 || s.strikes >= s.maxStrikes - 1;
