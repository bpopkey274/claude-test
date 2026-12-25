// What the CEO adds while the quarter plays out: a real but tiny amount per tap, and a very high opinion of it.
// The numbers and the words live here. No DOM, no randomness: the lines rotate with the quarter.
export const TAP_VALUE = 0.001; // $M a tap: $1,000
export const TAP_MAX = 100;     // taps that count in one quarter, so an auto-clicker isn't a strategy
export const TAPS_PER_LINE = 7; // how many taps one item on your schedule takes

/** Taps that count, whatever the UI sends. */
export const countTaps = (taps) => Math.max(0, Math.min(TAP_MAX, Math.floor(Number(taps)) || 0));
export const tapMoney = (taps) => countTaps(taps) * TAP_VALUE;
/** Exact dollars. The rest of the game rounds to $0.1M, which would round you away. */
export const dollars = (m) => `$${Math.round(m * 1e6).toLocaleString('en-US')}`;

/** What you did, and how you describe it. */
export const WORK = [
  { did: 'Nodded at a chart.', says: 'You can feel the room shift when I do that.' },
  { did: 'Replied "thoughts?" to an email.', says: 'I like to get my hands dirty.' },
  { did: 'Walked past Ops.', says: 'They work better when they can see me.' },
  { did: 'Moved a meeting by ten minutes.', says: 'This is the part nobody sees.' },
  { did: 'Approved a font.', says: 'Some decisions can only be made at the top.' },
  { did: 'Said "let\'s take this offline."', says: 'And that is how you close.' },
  { did: 'Read half of a summary.', says: 'I am very hands-on.' },
  { did: 'Put a thumbs up on the launch.', says: 'We shipped. I am exhausted.' },
  { did: 'Asked who owns this. It was you.', says: 'Accountability starts with asking.' },
  { did: 'Unmuted, then muted again.', says: 'I let the silence do the work.' },
  { did: 'Signed something.', says: 'Keep the pen. Someone will want the pen.' },
  { did: 'Took the stairs, for the newsletter.', says: 'I lead from the landing.' },
];
export const IDLE = { did: 'Has not touched anything yet.', says: 'I am giving them room to grow.' };
export const ABSENT = { did: 'You are not in the building.', says: 'They must be lost without me.' };
export const workLine = (quarter, taps) => (taps ? WORK[(quarter * 5 + Math.floor((taps - 1) / TAPS_PER_LINE)) % WORK.length] : IDLE);

export const REVIEWS = {
  none: ['You contributed nothing this quarter. Nobody has reported a problem.'],
  hit: [
    'You called it a team effort on stage, then listed the team. It was you.',
    'You have asked for the numbers to be shown in a different order.',
    'You have commissioned a plaque. It cost more than the contribution.',
    'You have accepted your own nomination.',
  ],
  miss: [
    'You did your part. An email has gone out asking who did not.',
    'You would like it noted that this was the good part of the quarter.',
    'You have offered to mentor the people who made the rest of the money.',
  ],
};
/** Your taps were the difference between a miss and a hit. */
export const savedIt = (r) => r.hit && r.profit - (r.earned || 0) < r.target;
export function review(r, quarter) {
  if (!r.earned) return REVIEWS.none[0];
  if (savedIt(r)) return `The Target was beaten by ${dollars(r.profit - r.target)}. Without you it was a miss. You will be bringing this up until you retire.`;
  const list = r.hit ? REVIEWS.hit : REVIEWS.miss;
  return list[quarter % list.length];
}
