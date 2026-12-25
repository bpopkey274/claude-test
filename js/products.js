// Products: what your company makes. Three or four at a time, each with one odd rule and a life: Launch, Boom, Fading.
//   joke   the memo line, deadpan (docs/voice.md)
//   desc   the odd rule, plain and exact
//   scene  what its picture shows. How it's drawn lives in art/<style>/.
//   size   what it earns in $M a quarter before anything helps it; cost: $M to launch it
//   mult   the odd rule as a multiplier; end: what happens when a quarter ends
// Numbers are in $M. No DOM, no randomness except through `g`.
import { r2 } from './util.js';

export const MAX_PRODUCTS = 4;
export const RELAUNCH = 0.2; // each relaunch makes it this much bigger (of its first size)
export const FADE = 0.72;    // every quarter of Fading leaves this much
/** `job` is the one that's right for the stage. `mult` is what the stage does to earnings. */
export const STAGES = {
  launch: { name: 'Launch', mult: 0.7, job: 'maker' },
  boom: { name: 'Boom', mult: 1.25, job: 'seller' },
  fading: { name: 'Fading', mult: 0.85, job: 'keeper' },
  steady: { name: 'Still a rock', mult: 0.85, job: 'keeper' },
};

export const PRODUCTS = {
  toaster: {
    name: 'Smart Toaster', size: 2, cost: 2, scene: 'A toaster with a tired face, waiting for its update',
    joke: 'It needs an update before it can be hot. The update is also a toaster.',
    desc: 'Each relaunch makes it 45% bigger, instead of 20%.', relaunch: 0.45,
  },
  candle: {
    name: 'Meeting Candle', size: 1.9, cost: 2, scene: 'A candle at a meeting, burned most of the way down',
    joke: 'Smells like the last ten minutes. Burns for as long as they do.',
    desc: 'Every job is the right job for it.', anyJob: true,
  },
  rock: {
    name: 'Pet Rock Pro', size: 2.1, cost: 1.5, scene: 'A calm grey rock with a small gold tag that says PRO',
    joke: 'It is still a rock. The Pro is forty grams heavier.',
    desc: 'Never booms. Never fades.', forever: true,
  },
  chair: {
    name: 'The Standing Chair', size: 1.7, cost: 3, scene: 'A handsome red chair with spikes on the seat',
    joke: "You can't sit on it. That's the health benefit.",
    desc: 'Earns double in the quarter you launch or relaunch it.',
    mult: (g, p) => (p.age === 0 ? 2 : 1),
  },
  umbrella: {
    name: 'Ad Umbrella', size: 1.6, cost: 2, scene: 'A red umbrella in the rain with an advertisement across it',
    joke: 'Keeps you dry for thirty seconds, then a short message.',
    desc: 'The worse your reputation, the more it earns. Double at 0 rep.',
    mult: (g) => 2 - g.s.rep / 100,
  },
  lamp: {
    name: 'Mood Lamp', size: 2, cost: 2, scene: 'A yellow lamp with a sulking face on the shade',
    joke: "It has one mood. We're looking into it.",
    desc: 'Earns double while morale is under 40.',
    mult: (g) => (g.s.morale < 40 ? 2 : 1),
  },
  tomb: {
    name: 'Tiny Tombstone', size: 1.4, cost: 2, scene: 'A small grey tombstone that says RIP BETA, next to a houseplant',
    joke: 'For houseplants, phones and five-year plans.',
    desc: 'Earns 40% more for every product in your graveyard.',
    mult: (g) => 1 + 0.4 * g.s.graveyard.length,
  },
  fridge: {
    name: 'Judgmental Fridge', size: 1.8, cost: 2.5, scene: 'A fridge with one raised eyebrow and its light on at 2am',
    joke: 'It has seen you at 2am. It has kept the photos.',
    desc: 'Earns 2% more for every 1% of Skeleton risk.',
    mult: (g) => 1 + g.s.skeletons / 50,
  },
  hammock: {
    name: 'Desk Hammock', size: 1.8, cost: 2, scene: 'A hammock slung between two monitors, with one foot sticking out',
    joke: 'Sleeps one. Reports to two.',
    desc: 'Nobody working on it ever burns out. +2 morale a quarter.',
    end: (g) => g.morale(2),
  },
  drone: {
    name: 'Apology Drone', size: 1.7, cost: 2, scene: 'A small drone carrying flowers and hovering at a front door',
    joke: 'Flies to the customer and hovers until it is forgiven.',
    desc: '+4 rep every quarter.',
    end: (g) => g.rep(4),
  },
  mug: {
    name: 'Bottomless Mug', size: 1.7, cost: 2, scene: 'A cheerful blue mug with no bottom and a puddle under it',
    joke: 'It has no bottom. We have stopped shipping it full.',
    desc: 'Costs nothing to relaunch.', freeRelaunch: true,
  },
  ladder: {
    name: 'Corporate Ladder', size: 1.8, cost: 2.5, scene: 'A ladder that goes up, then sideways, then into a wall',
    joke: 'Every rung is a lateral move.',
    desc: 'People working on it learn twice as fast.', learn: 2,
  },
  box: {
    name: 'Mystery Box', size: 1.9, cost: 2, scene: 'A plain cardboard box with a question mark, shaking slightly',
    joke: "We don't know either.",
    desc: 'Every quarter it earns anything between half and double as much.',
    start: (g, p) => { p.roll = r2(0.5 + g.rand() * 1.5); },
    mult: (g, p) => p.roll ?? 1,
  },
  robot: {
    name: 'Robot Manager', size: 1.7, cost: 3, scene: 'A round robot vacuum with a tie and a clipboard, rolling past a mess',
    joke: 'Rolls from room to room all day. Nothing gets cleaner.',
    desc: 'With none of your people on it, it earns 2.2 times as much.', alone: 2.2,
  },
  plant: {
    name: 'Plastic Plant', size: 1.9, cost: 1.5, scene: 'A plastic plant that has wilted anyway',
    joke: 'It is plastic. It died anyway.',
    desc: 'Skips Boom. Earns double while Fading.', boom: 0,
    mult: (g, p) => (stageOf(g, p) === 'fading' ? 2 : 1),
  },
  megaphone: {
    name: 'Quiet Megaphone', size: 1.7, cost: 2.5, scene: 'A megaphone with a small cork in it and one tiny sound wave',
    joke: 'For when everyone needs to not hear you.',
    desc: 'Its Boom lasts twice as long.', boom: 4,
  },
  scale: {
    name: 'Flattering Scale', size: 2.6, cost: 2, scene: 'A bathroom scale giving a thumbs up',
    joke: 'It rounds in your favor. So do we.',
    desc: '+5% Skeleton risk every quarter.',
    end: (g) => g.skeletons(5),
  },
  pen: {
    name: 'The Executive Pen', size: 1.9, cost: 2, scene: 'A very large gold pen with a much smaller pen next to it',
    joke: 'Comes with a smaller pen, for smaller decisions.',
    desc: 'Talkers are the right job for it in every stage.', job: 'talker',
  },
  water: {
    name: 'Dehydrated Water', size: 1.35, cost: 0, scene: 'An empty glass jar with a label that says JUST ADD WATER',
    joke: 'Just add water.',
    desc: 'Costs nothing to launch. It is a bit smaller than the others.',
  },
  trophy: {
    name: 'Participation Trophy', size: 1.35, cost: 2, scene: 'A crowded shelf of identical trophies, all for taking part',
    joke: 'Everybody gets one. The gold one costs extra.',
    desc: 'Earns 10% more for each of your people, wherever they work.',
    mult: (g) => 1 + g.s.people.length * 0.1,
  },
};

export const def = (p) => PRODUCTS[p.id];
/** "Smart Toaster 2" after its first relaunch. */
export const productName = (p) => (p.version > 1 ? `${def(p).name} ${p.version}` : def(p).name);

/** How many quarters a product spends in Launch and in Boom, with whoever is on it. */
export function lifeOf(g, p) {
  const on = g.team(p);
  const has = (what) => on.some((e) => g.can(e, what));
  const launch = has('visionary') ? 0 : 1;
  const boom = (def(p).boom ?? 2) + (has('lap') ? 1 : 0);
  return { launch, boom };
}
export function stageOf(g, p) {
  if (def(p).forever) return 'steady';
  const { launch, boom } = lifeOf(g, p);
  if (p.age < launch) return 'launch';
  return p.age < launch + boom ? 'boom' : 'fading';
}
/** Quarters of Fading behind it. */
export function fadeOf(g, p) {
  const { launch, boom } = lifeOf(g, p);
  return Math.max(0, p.age - launch - boom);
}
/** Where it is on its life curve, 0 to 1, for the screen. */
export function lifeAt(g, p) {
  const { launch, boom } = lifeOf(g, p);
  if (p.age < launch) return 0.1;
  if (p.age < launch + boom) return 0.3 + 0.22 * ((p.age - launch) / Math.max(1, boom - 1) || 0);
  return Math.min(0.97, 0.68 + 0.09 * fadeOf(g, p));
}
export const stageMult = (g, p) => {
  const st = stageOf(g, p);
  return STAGES[st].mult * (st === 'fading' ? FADE ** fadeOf(g, p) : 1);
};
