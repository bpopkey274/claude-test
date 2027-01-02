// Small number helpers shared by the rules. No DOM, no randomness.
export const r1 = (v) => Math.round(v * 10) / 10;
export const r2 = (v) => Math.round(v * 100) / 100;
export const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
export const sum = (list, f = (x) => x) => list.reduce((a, x) => a + f(x), 0);

/** $M as people read it: $14.2M, -$0.8M, $1.2B. */
export function fmt(m) {
  const sign = m < 0 ? '-' : '';
  const a = Math.abs(m);
  if (a >= 1000) return `${sign}$${(a / 1000).toFixed(1)}B`;
  return `${sign}$${a.toFixed(1)}M`;
}
/** Revenue is counted in thousands, before Hype: $480K, $1.2M. */
export function fmtK(k) { const a = Math.abs(k); return `${k < 0 ? '−' : ''}${a >= 1000 ? `$${(a / 1000).toFixed(1)}M` : `$${Math.round(a)}K`}`; }
export const signedK = (k) => `${k < 0 ? '' : '+'}${fmtK(k)}`;
/** As an effect: +$120K Revenue. */
export const revenue = (k) => `${signedK(k)} Revenue`;
/** As an effect: +2.5 Hype. */
export const hype = (n) => `${n < 0 ? '−' : '+'}${Math.abs(r1(n))} Hype`;
/** With a sign in front, for effects: +$2.0M, −$1.5M. */
export const signed = (m) => `${m < 0 ? '−' : '+'}$${Math.abs(m).toFixed(1)}M`;
/** A change in points: +5, −8. */
export const plus = (n) => `${n < 0 ? '−' : '+'}${Math.abs(n)}`;
