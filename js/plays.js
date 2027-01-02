// Plays: what the Actions you played this quarter add up to. The best one counts, and only that one.
//   desc   what it takes, plain and exact
//   hype   what it adds at level 1. Every level adds half of that again. A Playbook from the shop (expenses.js) raises it.
// An Action counts for the kind it is (KINDS in actions.js) and for every topic it's about (TOPICS in people.js), also when it's
// played on a Curveball. No DOM, no randomness.
import { ACTIONS } from './actions.js';
import { r1 } from './util.js';

export const PLAYS = { // the better ones come later
  double: { name: 'Double Down', desc: 'Two Actions about the same thing.', hype: 2 },
  orgchart: { name: 'Full Org Chart', desc: 'One Action for a product, one for people and one for the company.', hype: 3 },
  onetrack: { name: 'One-Track Mind', desc: 'Three Actions of the same kind.', hype: 4 },
  campaign: { name: 'Campaign', desc: 'Three Actions about the same thing.', hype: 6 },
  masterplan: { name: 'The Master Plan', desc: 'Three Actions about the same thing: one for a product, one for people, one for the company.', hype: 10 },
};
export const PLAY_IDS = Object.keys(PLAYS);
/** A Campaign goes by what it was about. */
export const CAMPAIGNS = {
  gadgets: 'Innovation Week', rest: 'Wellness Retreat', cuts: 'Spring Cleaning', money: 'Spending Spree', stunts: 'Media Blitz', rules: 'Paper Trail', shady: 'Creative Accounting',
};

/** The best Play in a list of Action ids: { id, topic }, or null. */
export function playOf(ids) {
  const list = ids.map((id) => ACTIONS[id]);
  const topics = [...new Set(list.flatMap((a) => a.tags || []))].map((topic) => ({ topic, of: list.filter((a) => (a.tags || []).includes(topic)) })).sort((a, b) => b.of.length - a.of.length);
  const kinds = (of) => new Set(of.map((a) => a.kind)).size;
  const grand = topics.find((x) => x.of.length >= 3 && kinds(x.of) === 3);
  if (grand) return { id: 'masterplan', topic: grand.topic };
  if (topics[0]?.of.length >= 3) return { id: 'campaign', topic: topics[0].topic };
  if (['product', 'people', 'company'].some((k) => list.filter((a) => a.kind === k).length >= 3)) return { id: 'onetrack', topic: null };
  if (kinds(list) === 3) return { id: 'orgchart', topic: null };
  return topics[0]?.of.length === 2 ? { id: 'double', topic: topics[0].topic } : null;
}
export const playName = (play) => (play.id === 'campaign' ? CAMPAIGNS[play.topic] : PLAYS[play.id].name);
export const playHype = (id, level = 1) => r1(PLAYS[id].hype * (1 + 0.5 * (level - 1)));
