// Products: what your company makes. Three or four at a time, each with one odd rule, a mix of skills it needs, and Demand.
// Demand (0 to 100) is what it earns with. How well its people cover its needs moves it: see step() in engine.js.
//   line   what kind of thing it is; people have one of these as their specialty
//   needs  [Tech, Sales, Ops] on day one. The biggest one grows while it's on the market.
//   joke   the memo line, deadpan (docs/voice.md)
//   desc   the odd rule, plain and exact
//   scene  what its picture shows. How it's drawn lives in art/<style>/.
//   size   what it earns in $M a quarter before anything helps it; cost: $M to launch it
//   feeds  it sends customers to every other product: they gain Demand each quarter (PIPELINE in engine.js)
//   mult   the odd rule as a multiplier; end: what happens when a quarter ends
// Numbers are in $M. No DOM, no randomness except through `g`.
import { r2 } from './util.js';

export const MAX_PRODUCTS = 4;
export const RELAUNCH = 0.2; // each relaunch makes it this much bigger (of its first size)
export const START = 40;     // Demand after a launch or a relaunch
export const BOOM = 65;      // from here on it's in Boom...
export const ROCK = 55;      // the Demand of something nobody can change their mind about
export const FADING = 35;    // ...and under this it's Fading
export const SKILL_IDS = ['tech', 'sales', 'ops'];
export const LINES = { gadgets: 'Gadgets', office: 'Office', home: 'Home', novelty: 'Novelty' };
export const STAGES = {
  launch: { name: 'Launch' }, boom: { name: 'Boom' }, steady: { name: 'Steady' }, fading: { name: 'Fading' },
};

export const PRODUCTS = {
  toaster: {
    name: 'Smart Toaster', line: 'gadgets', needs: [4, 2, 2], size: 2, cost: 2, scene: 'A toaster with a tired face, waiting for its update',
    joke: 'It needs an update before it can be hot. The update is also a toaster.',
    desc: 'Each relaunch makes it 45% bigger, instead of 20%.', relaunch: 0.45,
  },
  candle: {
    name: 'Meeting Candle', line: 'home', needs: [3, 3, 2], size: 1.9, cost: 2, scene: 'A candle at a meeting, burned most of the way down',
    joke: 'Smells like the last ten minutes. Burns for as long as they do.',
    desc: 'Any skill covers any of its needs.', anySkill: true,
  },
  rock: {
    name: 'Pet Rock Pro', line: 'novelty', needs: [0, 4, 2], size: 2.1, cost: 1.5, scene: 'A calm grey rock with a small gold tag that says PRO',
    joke: 'It is still a rock. The Pro is forty grams heavier.',
    desc: 'Its Demand never moves. Its needs never grow.', forever: true,
  },
  chair: {
    name: 'The Standing Chair', line: 'office', needs: [1, 4, 3], size: 1.7, cost: 3, scene: 'A handsome red chair with spikes on the seat',
    joke: "You can't sit on it. That's the health benefit.",
    desc: 'Earns double in the quarter you launch or relaunch it.',
    mult: (g, p) => (p.age === 0 ? 2 : 1),
  },
  umbrella: {
    name: 'Ad Umbrella', line: 'home', needs: [2, 4, 2], size: 1.6, cost: 2, scene: 'A red umbrella in the rain with an advertisement across it',
    joke: 'Keeps you dry for thirty seconds, then a short message.',
    desc: 'The worse your reputation, the more it earns. Double at 0 rep.',
    mult: (g) => 2 - g.s.rep / 100,
  },
  lamp: {
    name: 'Mood Lamp', line: 'home', needs: [4, 2, 2], size: 2, cost: 2, scene: 'A yellow lamp with a sulking face on the shade',
    joke: "It has one mood. We're looking into it.",
    desc: 'Earns double while morale is under 40.',
    mult: (g) => (g.s.morale < 40 ? 2 : 1),
  },
  tomb: {
    name: 'Tiny Tombstone', line: 'novelty', needs: [2, 2, 4], size: 1.4, cost: 2, scene: 'A small grey tombstone that says RIP BETA, next to a houseplant',
    joke: 'For houseplants, phones and five-year plans.',
    desc: 'Earns 40% more for every product in your graveyard.',
    mult: (g) => 1 + 0.4 * g.s.graveyard.length,
  },
  fridge: {
    name: 'Judgmental Fridge', line: 'gadgets', needs: [4, 1, 3], size: 1.8, cost: 2.5, scene: 'A fridge with one raised eyebrow and its light on at 2am',
    joke: 'It has seen you at 2am. It has kept the photos.',
    desc: 'Earns 2% more for every 1% of Skeleton risk.',
    mult: (g) => 1 + g.s.skeletons / 50,
  },
  hammock: {
    name: 'Desk Hammock', line: 'office', needs: [2, 2, 4], size: 1.8, cost: 2, scene: 'A hammock slung between two monitors, with one foot sticking out',
    joke: 'Sleeps one. Reports to two.',
    desc: 'Nobody working on it ever burns out. +2 morale a quarter.',
    end: (g) => g.morale(2),
  },
  drone: {
    name: 'Apology Drone', line: 'gadgets', needs: [3, 1, 4], size: 1.7, cost: 2, scene: 'A small drone carrying flowers and hovering at a front door',
    joke: 'Flies to the customer and hovers until it is forgiven.',
    desc: '+4 rep every quarter.',
    end: (g) => g.rep(4),
  },
  mug: {
    name: 'Bottomless Mug', line: 'home', needs: [2, 2, 4], size: 1.7, cost: 2, scene: 'A cheerful blue mug with no bottom and a puddle under it',
    joke: 'It has no bottom. We have stopped shipping it full.',
    desc: 'Costs nothing to relaunch.', freeRelaunch: true,
  },
  ladder: {
    name: 'Corporate Ladder', line: 'office', needs: [2, 1, 5], size: 1.8, cost: 2.5, scene: 'A ladder that goes up, then sideways, then into a wall',
    joke: 'Every rung is a lateral move.',
    desc: 'People working on it learn twice as fast.', learn: 2,
  },
  box: {
    name: 'Mystery Box', line: 'novelty', needs: [4, 1, 3], size: 1.9, cost: 2, scene: 'A plain cardboard box with a question mark, shaking slightly',
    joke: "We don't know either.",
    desc: 'Every quarter it earns anything between half and double as much.',
    start: (g, p) => { p.roll = r2(0.5 + g.rand() * 1.5); },
    mult: (g, p) => p.roll ?? 1,
  },
  robot: {
    name: 'Robot Manager', line: 'gadgets', needs: [5, 1, 2], size: 1.7, cost: 3, scene: 'A round robot vacuum with a tie and a clipboard, rolling past a mess',
    joke: 'Rolls from room to room all day. Nothing gets cleaner.',
    desc: 'With none of your people on it, it earns 2.2 times as much and keeps its Demand.', alone: 2.2,
  },
  plant: {
    name: 'Plastic Plant', line: 'home', needs: [2, 2, 4], size: 1.9, cost: 1.5, scene: 'A plastic plant that has wilted anyway',
    joke: 'It is plastic. It died anyway.',
    desc: 'Earns double while Fading.',
    mult: (g, p) => (stageOf(p) === 'fading' ? 2 : 1),
  },
  megaphone: {
    name: 'Quiet Megaphone', line: 'office', needs: [3, 4, 1], size: 1.7, cost: 2.5, scene: 'A megaphone with a small cork in it and one tiny sound wave',
    joke: 'For when everyone needs to not hear you.',
    desc: 'Its needs grow half as fast.', slow: 0.5,
  },
  scale: {
    name: 'Flattering Scale', line: 'gadgets', needs: [2, 4, 2], size: 2.6, cost: 2, scene: 'A bathroom scale giving a thumbs up',
    joke: 'It rounds in your favor. So do we.',
    desc: '+5% Skeleton risk every quarter.',
    end: (g) => g.skeletons(5),
  },
  pen: {
    name: 'The Executive Pen', line: 'office', needs: [0, 6, 0], size: 1.9, cost: 2, scene: 'A very large gold pen with a much smaller pen next to it',
    joke: 'Comes with a smaller pen, for smaller decisions.',
    desc: 'Only needs Sales. A lot of it.',
  },
  water: {
    name: 'Dehydrated Water', line: 'novelty', needs: [1, 5, 1], size: 1.35, cost: 0, feeds: true, scene: 'An empty glass jar with a label that says JUST ADD WATER',
    joke: 'Just add water.',
    desc: 'Costs nothing to launch. Every other product gains 5 Demand a quarter.',
  },
  trophy: {
    name: 'Participation Trophy', line: 'novelty', needs: [3, 3, 2], size: 1.35, cost: 2, scene: 'A crowded shelf of identical trophies, all for taking part',
    joke: 'Everybody gets one. The gold one costs extra.',
    desc: 'Earns 10% more for each of your people, wherever they work.',
    mult: (g) => 1 + g.s.people.length * 0.1,
  },
};

export const def = (p) => PRODUCTS[p.id];
/** "Smart Toaster 2" after its first relaunch. */
export const productName = (p) => (p.version > 1 ? `${def(p).name} ${p.version}` : def(p).name);

/** What it needs now, per skill. Its main skill grows with p.extra. */
export function needsOf(p) {
  const { needs } = def(p);
  const main = needs.indexOf(Math.max(...needs));
  return Object.fromEntries(SKILL_IDS.map((id, i) => [id, needs[i] + (i === main ? Math.floor(p.extra) : 0)]));
}
/** Launch is its first quarter. After that, the stage is just what its Demand looks like. */
export function stageOf(p) {
  if (p.age < 1 && !def(p).forever) return 'launch';
  return p.demand >= BOOM ? 'boom' : p.demand < FADING ? 'fading' : 'steady';
}
/** What Demand does to earnings: 0.83 at the start, 1.13 where Boom begins, 1.55 at the top. */
export const demandMult = (p) => 0.35 + 0.012 * p.demand;
