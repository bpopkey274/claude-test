// Your people: up to eight you know by name. One job, one level, one Quirk, and something they love and hate.
// Everybody else is headcount: one number (engine.js).
//   CHARACTERS  the ones you can hire. Each has a Quirk nobody else has.
//   ORIGINS     what someone from the headcount brings along when they step up. It becomes their Quirk.
//   PROMOTIONS  at level 3 a person picks up one of two of these, and another one at level 5.
// A Quirk or a Promotion is a name and an exact effect. The rules ask g.can(person, id); what it does is where it's used.
import { r2, clamp } from './util.js';
import { def, stageOf, STAGES, productName } from './products.js';

export const MAX_PEOPLE = 8;
export const TEAM = 3;       // people per product
export const MAX_LEVEL = 5;
export const TEAM_WEIGHT = [1, 0.6, 0.35]; // the second and the third add less than the one before

export const JOBS = {
  maker: { name: 'Maker', best: 'Best on a product in Launch.' },
  seller: { name: 'Seller', best: 'Best on a product in Boom.' },
  keeper: { name: 'Keeper', best: 'Best on a product that is Fading.' },
  talker: { name: 'Talker', best: 'Best at the Board. Fine anywhere else.' },
};
export const JOB_IDS = Object.keys(JOBS);

/** What people have feelings about. Every Action says which of these it is. */
export const TOPICS = {
  gadgets: 'gadgets', rest: 'days off', cuts: 'layoffs', money: 'spending money', stunts: 'stunts', rules: 'paperwork', shady: 'cutting corners',
};
export const TOPIC_IDS = Object.keys(TOPICS);
const COMMON_LOVES = ['gadgets', 'rest', 'money', 'stunts', 'rules'];
const COMMON_HATES = ['gadgets', 'cuts', 'stunts', 'rules', 'shady'];

export const QUIRKS = {
  // ---------- one per character
  closer: { name: 'Closer', desc: 'A product in Boom earns 25% more with them on it.' },
  visionary: { name: 'Skips Ahead', desc: 'Products they work on skip Launch and go straight to Boom.' },
  workaholic: { name: 'Keeps It Running', desc: "Products they work on don't fade any further." },
  auditor: { name: 'Former Regulator', desc: '−6% Skeleton risk every quarter.' },
  vibes: { name: 'Good Vibes', desc: '+4 morale every quarter.' },
  snake: { name: 'Snake', desc: 'Counts for 50% more, anywhere. +4% Skeleton risk every quarter.' },
  lucky: { name: 'Lucky', desc: "Every quarter: a 25% chance of finding 15% of a quarter's product money by accident." },
  mentor: { name: 'Mentor', desc: 'Everyone else on the same product counts as one level higher.' },
  flight_risk: { name: 'Overqualified', desc: 'Counts as two levels higher. Rivals call twice as often.' },
  loyal: { name: 'Lifer', desc: 'Never leaves and never burns out.' },
  diva: { name: 'Main Character', desc: '+3 rep every quarter on a product.' },
  bargain: { name: 'Cost Assassin', desc: 'Headcount costs 20% less.' },
  shield: { name: 'Crisis Interpreter', desc: 'You lose half as much rep.' },
  warranty: { name: 'Still Under Warranty', desc: 'Relaunching a product they work on costs nothing.' },
  prototype: { name: 'Prototype Person', desc: 'A product in Launch earns 50% more with them on it.' },
  crowdpleaser: { name: 'Works the Room', desc: 'Counts for 25% more for each other person on the same product.' },
  liaison: { name: 'Tells Them Personally', desc: 'Layoffs cost half as much morale.' },
  scholar: { name: 'Visiting Scholar', desc: 'Everyone on the same product learns twice as fast.' },
  auctioneer: { name: 'Auctioneer', desc: 'Killing a product they work on pays one more quarter of what it earned.' },
  organizer: { name: 'Runs the Calendar', desc: 'One more Action to choose from every quarter.' },
  // ---------- the CEO who works here too
  founder: { name: 'The Founder', desc: 'You. Paid $1. Never leaves, whoever asks.' },
  // ---------- from the headcount: see ORIGINS
  survivor: { name: 'Survivor', desc: 'Lived through AI Training. Can never be laid off or poached.' },
  stapler: { name: 'Kept the Stapler', desc: 'Counts for 40% more while headcount is under 200.' },
  nightshift: { name: 'Night Shift', desc: 'Counts double while someone else is burned out.' },
  receipts: { name: 'Has Receipts', desc: 'All products earn 2% more for every 10% of Skeleton risk.' },
  fan: { name: 'True Believer', desc: 'Never unhappy, whatever you do.' },
  mourner: { name: 'Worked on a Dead Product', desc: 'All products earn 3% more for every product in your graveyard.' },
  elevator: { name: 'Shared an Elevator With You', desc: 'Counts as a Talker at the Board too.' },
  rising: { name: 'Fast Learner', desc: 'Learns twice as fast.' },
};

/** Who steps out of the headcount, and why now. The first ones that fit the company's recent past are the most likely. */
export const ORIGINS = [
  { quirk: 'survivor', when: (g) => g.s.did.aitraining > 0, joke: 'The course replaced everyone at their table. They kept the table.' },
  { quirk: 'stapler', when: (g) => g.s.fired >= 20, joke: 'Was on the list. The list was stapled to the wrong list.' },
  { quirk: 'nightshift', when: (g) => g.s.did.burnouts > 0, joke: 'Has been covering for four people since spring. One of them was you.' },
  { quirk: 'receipts', when: (g) => g.s.skeletons >= 20, joke: 'Works in the archive. Asks how your summer was, then tells you.' },
  { quirk: 'mourner', when: (g) => g.s.graveyard.length > 0, joke: 'Wrote the eulogy for the last product. There were edits.' },
  { quirk: 'fan', when: (g) => g.s.morale >= 60, joke: 'Has your portrait as a phone background. We checked. It is not ironic.' },
  { quirk: 'elevator', joke: 'Eleven floors, one topic. You still bring up the weather at parties.' },
  { quirk: 'rising', joke: 'Has worked here for four years. Today someone read their badge.' },
];

export const PROMOTIONS = {
  // Makers
  boxes: { job: 'maker', name: 'Box Designer', desc: 'Relaunching a product they work on costs nothing.' },
  headstart: { job: 'maker', name: 'Head of Beginnings', desc: 'A product in Launch earns 60% more with them on it.' },
  patent: { job: 'maker', name: 'Patent Holder', desc: 'All products earn 8% more. Nobody has read the patent.' },
  tinkerer: { job: 'maker', name: 'Can Fix Anything', desc: 'Every stage is the right one for them.' },
  // Sellers
  upsell: { job: 'seller', name: 'Upseller', desc: 'A product in Boom earns 30% more with them on it.' },
  lap: { job: 'seller', name: 'Victory Lap', desc: 'Boom lasts one quarter longer for a product they work on.' },
  whales: { job: 'seller', name: 'Whale Handler', desc: 'All products earn 5% more for every product in Boom.' },
  showman: { job: 'seller', name: 'Good on Stage', desc: 'Counts as a Talker at the Board too.' },
  // Keepers
  bodies: { job: 'keeper', name: 'Knows Where the Bodies Are', desc: 'All products earn 5% more for every product in your graveyard.' },
  curator: { job: 'keeper', name: 'Museum Curator', desc: 'A product that is Fading earns 60% more with them on it.' },
  formalin: { job: 'keeper', name: 'Head of Preservation', desc: 'Products they work on fade half as fast.' },
  alone: { job: 'keeper', name: 'Does More With Less', desc: 'Counts double when nobody else you know is on the product.' },
  // Talkers
  counsel: { job: 'talker', name: 'Speaks Lawyer', desc: '−8% Skeleton risk every quarter.' },
  room: { job: 'talker', name: 'Reads the Room', desc: 'Convinces the Board for 2 more.' },
  comms: { job: 'talker', name: 'Internal Comms', desc: '+4 morale every quarter.' },
  press: { job: 'talker', name: 'Speaks on Background', desc: '+4 rep every quarter.' },
  // anyone
  twothings: { name: 'Head of Two Things', desc: 'Also counts for half on your best other product. Has not noticed.' },
};

// key, name, title, job, Quirk, look, loves, hates, joke, and the scene for whoever draws them. `mood` is a hint for the face.
export const CHARACTERS = [
  { key: 'chad', name: 'Chad Ventura', title: 'The Closer', job: 'seller', quirk: 'closer', loves: 'money', hates: 'rules', mood: 'happy', scene: 'A man with a blinding smile and a phone in each hand', joke: 'Shakes hands with both hands. Sometimes with the same person.', look: { skin: 'light', hair: 'blond', style: 'spiky', shirt: 'blue' } },
  { key: 'priya', name: 'Priya Raman', title: 'Wunderkind', job: 'maker', quirk: 'visionary', loves: 'gadgets', hates: 'rules', mood: 'keen', scene: 'A young engineer surrounded by floating sticky notes', joke: 'Has finished the thing you were about to ask for. You asked for the wrong thing.', look: { skin: 'brown', hair: 'black', style: 'long', shirt: 'purple' } },
  { key: 'gus', name: 'Gus', title: 'Knows Where The Servers Are', job: 'keeper', quirk: 'workaholic', loves: 'rules', hates: 'gadgets', mood: 'grumpy', scene: 'An old man with a flashlight and a very large ring of keys', joke: 'One of the keys opens the building. He has not said which.', look: { skin: 'pale', hair: 'grey', style: 'short', shirt: 'grey' } },
  { key: 'margot', name: 'Dr. Margot Vale', title: 'Former Regulator', job: 'talker', quirk: 'auditor', loves: 'rules', hates: 'shady', mood: 'skeptical', scene: 'A stern woman with a clipboard that has its own clipboard', joke: 'She used to fine us. The commute was worse.', look: { skin: 'tan', hair: 'red', style: 'long', shirt: 'pine' } },
  { key: 'dolores', name: 'Dolores', title: 'Head of Vibes', job: 'talker', quirk: 'vibes', loves: 'rest', hates: 'cuts', mood: 'content', scene: 'A woman with pink hair watering a plant that is thriving', joke: 'The plant was plastic when she started.', look: { skin: 'dark', hair: 'pink', style: 'long', shirt: 'pink' } },
  { key: 'tyler', name: 'Tyler Kim', title: 'Growth Hacker', job: 'seller', quirk: 'snake', loves: 'shady', hates: 'rules', mood: 'smug', scene: 'A man in black pressing two graphs together until one goes up', joke: 'The graph is up. The axis has been asked to leave.', look: { skin: 'tan', hair: 'black', style: 'spiky', shirt: 'black' } },
  { key: 'kevin', name: 'Kevin', title: 'The Intern', job: 'maker', quirk: 'lucky', loves: 'rest', hates: 'cuts', mood: 'nervous', scene: 'An intern carrying one coffee with great concentration', joke: 'Once closed a deal while looking for the bathroom. Has not found the bathroom.', look: { skin: 'light', hair: 'brown', style: 'short', shirt: 'amber' } },
  { key: 'yuki', name: 'Yuki Tanaka', title: 'Ex-Consultant', job: 'keeper', quirk: 'mentor', loves: 'rules', hates: 'stunts', mood: 'focused', scene: 'A woman drawing a perfect two-by-two grid in the air', joke: 'Everyone she mentors gets better. They also get a quadrant.', look: { skin: 'light', hair: 'black', style: 'short', shirt: 'navy' } },
  { key: 'marcus', name: 'Marcus Bell', title: 'Poached From Big Tech', job: 'maker', quirk: 'flight_risk', loves: 'money', hates: 'shady', mood: 'calm', scene: 'A man in a white shirt with five recruiters hanging off his sleeves', joke: 'Misses the free lunches. Mentions them at lunch.', look: { skin: 'dark', hair: 'black', style: 'short', shirt: 'white' } },
  { key: 'bev', name: 'Bev', title: 'Here Since 1987', job: 'keeper', quirk: 'loyal', loves: 'rest', hates: 'gadgets', mood: 'content', scene: 'A woman with grey hair at a computer older than the building', joke: 'Has outlasted nine CEOs. Has a drawer with nine nameplates.', look: { skin: 'pale', hair: 'grey', style: 'long', shirt: 'brown' } },
  { key: 'zara', name: 'Zara Quinn', title: 'Viral Marketer', job: 'seller', quirk: 'diva', loves: 'stunts', hates: 'rest', mood: 'wink', scene: 'A woman with a ring light instead of a halo', joke: 'The light follows her around. Facilities has given it a desk.', look: { skin: 'brown', hair: 'pink', style: 'spiky', shirt: 'coral' } },
  { key: 'otto', name: 'Otto Brandt', title: 'Cost Assassin', job: 'keeper', quirk: 'bargain', loves: 'cuts', hates: 'money', mood: 'evil', scene: 'A man crossing out the letters in the office sign to save on bulbs', joke: 'We are now called "o p ny." It saves $40 a month.', look: { skin: 'pale', hair: 'brown', style: 'spiky', shirt: 'slate' } },
  { key: 'ingrid', name: 'Ingrid Solheim', title: 'Crisis Interpreter', job: 'talker', quirk: 'shield', loves: 'stunts', hates: 'shady', mood: 'calm', scene: 'A calm woman at a podium while something burns behind her', joke: 'Describes the fire as "warm interest in the building."', look: { skin: 'pale', hair: 'blond', style: 'long', shirt: 'steel' } },
  { key: 'walt', name: 'Walt', title: 'Warranty Department', job: 'keeper', quirk: 'warranty', loves: 'rules', hates: 'cuts', mood: 'happy', scene: 'A cheerful man with a moustache behind a mountain of returned boxes', joke: 'Has never turned a customer away. Has never been told he could.', look: { skin: 'tan', hair: 'grey', style: 'bald', shirt: 'green' } },
  { key: 'juno', name: 'Juno Park', title: 'Prototype Person', job: 'maker', quirk: 'prototype', loves: 'gadgets', hates: 'cuts', mood: 'surprised', scene: 'An engineer with goggles and slightly smoking hair', joke: 'Version one always works. Nobody can say why it stops there.', look: { skin: 'light', hair: 'red', style: 'spiky', shirt: 'teal' } },
  { key: 'ray', name: 'Big Ray', title: 'Regional Legend', job: 'seller', quirk: 'crowdpleaser', loves: 'rest', hates: 'gadgets', mood: 'happy', scene: 'A very large man in a very small golf cart', joke: 'Knows every customer by name. Knows their boats by name too.', look: { skin: 'dark', hair: 'grey', style: 'bald', shirt: 'red' } },
  { key: 'nadia', name: 'Nadia Osman', title: 'Union Liaison', job: 'talker', quirk: 'liaison', loves: 'rest', hates: 'cuts', mood: 'skeptical', scene: 'A woman with a megaphone and a very well organised folder', joke: 'Has negotiated her own chair. It is better than yours.', look: { skin: 'brown', hair: 'brown', style: 'long', shirt: 'maroon' } },
  { key: 'lund', name: 'Professor Lund', title: 'Visiting Scholar', job: 'maker', quirk: 'scholar', loves: 'gadgets', hates: 'stunts', mood: 'focused', scene: 'A professor in tweed writing on the inside of a window', joke: 'Is here for one semester. That was three years ago.', look: { skin: 'pale', hair: 'grey', style: 'spiky', shirt: 'olive' } },
  { key: 'cleo', name: 'Cleo Marsh', title: 'Auctioneer', job: 'seller', quirk: 'auctioneer', loves: 'money', hates: 'rest', mood: 'smug', scene: 'A woman with a gavel standing next to an office chair with a lot number', joke: 'Sold the reception desk on her first day. We had been using it.', look: { skin: 'tan', hair: 'black', style: 'short', shirt: 'violet' } },
  { key: 'rhonda', name: 'Rhonda', title: 'Office Manager', job: 'talker', quirk: 'organizer', loves: 'rules', hates: 'money', mood: 'grumpy', scene: 'A woman holding a calendar the size of a door', joke: 'Your calendar is hers. You have a meeting with her about it.', look: { skin: 'dark', hair: 'brown', style: 'short', shirt: 'dusk' } },
];
export const character = (key) => CHARACTERS.find((c) => c.key === key);

const FIRST = ['Alex', 'Sam', 'Jordan', 'Taylor', 'Morgan', 'Riley', 'Casey', 'Jamie', 'Avery', 'Quinn', 'Drew', 'Reese', 'Skyler', 'Devon', 'Parker', 'Rowan', 'Kai', 'Noor', 'Mateo', 'Ines', 'Femi', 'Lena', 'Omar', 'Hana', 'Theo', 'Ravi', 'Mia', 'Luca', 'Ada', 'Bo'];
const LAST = ['Smith', 'Nguyen', 'Garcia', 'Patel', 'Kowalski', 'Okafor', 'Silva', 'Chen', 'Murphy', 'Haddad', 'Larsen', 'Ito', 'Moreau', 'Diaz', 'Novak', 'Adeyemi', 'Rossi', 'Kaur', 'Berg', 'Walsh'];
export const LOOKS = {
  skin: ['pale', 'light', 'tan', 'brown', 'dark'], hair: ['black', 'brown', 'blond', 'red', 'grey'], style: ['short', 'spiky', 'long'],
  shirt: ['steel', 'green', 'maroon', 'violet', 'olive', 'teal', 'dusk'],
};

const blank = (g, e) => ({ id: `p${g.s.nextId++}`, level: 1, xp: 0, mood: 0, promos: [], on: null, joined: g.s.quarter, ...e });

/** A character for this run. They're paid like someone who has other offers. */
export function makeCharacter(g, key, level = 1) {
  const c = character(key);
  return blank(g, { key, name: c.name, title: c.title, job: c.job, quirk: c.quirk, loves: c.loves, hates: c.hates, look: c.look, face: c.mood, own: false, level });
}
/** Somebody from the headcount. Cheap, loyal, and yours. */
export function makeOwn(g, { quirk, joke = '', job = g.pick(JOB_IDS), level = 1 } = {}) {
  const hates = g.pick(COMMON_HATES);
  return blank(g, {
    key: null, name: `${g.pick(FIRST)} ${g.pick(LAST)}`, title: '', job, quirk, joke, hates, loves: g.pick(COMMON_LOVES.filter((x) => x !== hates)),
    look: { skin: g.pick(LOOKS.skin), hair: g.pick(LOOKS.hair), style: g.pick(LOOKS.style), shirt: g.pick(LOOKS.shirt) }, own: true, level,
  });
}
/** The next one to step out of the crowd: what the company has been through decides who. */
export function stepUp(g) {
  const taken = g.s.people.map((e) => e.quirk);
  const fits = ORIGINS.filter((o) => (!o.when || o.when(g)) && !taken.includes(o.quirk));
  const origin = fits.length ? g.weightedPick(fits, (o) => (o.when ? 3 : 1)) : ORIGINS[ORIGINS.length - 1];
  return makeOwn(g, { quirk: origin.quirk, joke: origin.joke, level: g.s.quarter >= 5 ? 2 : 1 });
}

export const jokeOf = (e) => (e.key ? character(e.key).joke : e.joke);
export const firstName = (e) => e.name.replace(/^(Dr\.|Professor|Big|The) /, '').split(' ')[0];

/** What they're paid a quarter, in $M. */
export function payOf(g, e) {
  if (e.quirk === 'founder') return 0;
  const base = 0.1 + 0.1 * e.level;
  return (base * (e.own ? 0.5 : 1) * (e.raise || 1) * (g.isStar(e) ? 2 : 1));
}

/** Is this the right job for the product, right now? */
export function rightJob(g, e, p) {
  const d = def(p);
  if (d.anyJob || g.can(e, 'tinkerer')) return true;
  return e.job === (d.job || STAGES[stageOf(g, p)].job);
}

/** How much one person adds to a product. 0.5 is a beginner in the right job, 1.1 the best there is. */
export function power(g, e, p, mates = g.team(p).filter((x) => x.id !== e.id)) {
  const burning = g.isOut(e);
  if (burning && !g.has('burning')) return 0;
  const working = mates.filter((x) => !g.isOut(x));
  let level = e.level + (e.quirk === 'flight_risk' ? 2 : 0);
  if (working.some((x) => x.quirk === 'mentor')) level += 1;
  const base = 0.35 + 0.15 * level;
  let more = 1; // what counts for "more" adds up; doubling twice is three times as much
  if (e.quirk === 'snake') more += 0.5;
  if (e.quirk === 'crowdpleaser') more += 0.25 * working.length;
  if (e.quirk === 'stapler' && g.s.headcount < 200) more += 0.4;
  if (e.quirk === 'nightshift' && g.s.people.some((x) => x.id !== e.id && g.isOut(x))) more += 1;
  if (!working.length && g.can(e, 'alone')) more += 1;
  if (!working.length && g.has('lonewolf')) more += 1;
  if (g.isStar(e)) more += 1;
  if (burning) more += 0.5;
  if (e.mood) more += e.mood > 0 ? 0.2 : -0.4;
  return base * more * (rightJob(g, e, p) ? 1 : e.job === 'talker' ? 0.65 : 0.5);
}
/** What the people on a product add together: half speed for an empty product, more with every person. */
export function teamPower(g, p) {
  const team = g.team(p);
  const own = team.map((e) => power(g, e, p, team.filter((x) => x.id !== e.id)));
  const lent = g.s.people.filter((e) => g.can(e, 'twothings') && e.on && e.on !== p.uid && !g.isOut(e) && g.bestOther(e) === p.uid).map((e) => power(g, e, p, team) / 2);
  const all = [...own, ...lent].sort((a, b) => b - a);
  return 0.5 + all.reduce((a, v, i) => a + v * (TEAM_WEIGHT[i] ?? 0.2), 0);
}

/** What a person makes of an Action: 1 loves it, -1 hates it, 0 has a meeting. */
export function feelsAbout(g, e, tags = []) {
  if (tags.includes(e.loves)) return 1;
  if (tags.includes(e.hates) && e.quirk !== 'fan' && e.quirk !== 'founder') return -1;
  return 0;
}
export const canLeave = (g, e) => !['loyal', 'founder', 'survivor'].includes(e.quirk) && g.s.quarter >= (g.s.handcuffs || 0);
export const levelUp = (e, n = 1) => { e.level = clamp(e.level + n, 1, MAX_LEVEL); e.xp = 0; };
export { productName };
