// Your people: up to eight you know by name. Three skills, one specialty, a level, one Quirk, and something they love and hate.
// Everybody else is headcount: one number (engine.js).
//   CHARACTERS  the ones you can hire. Each has a Quirk nobody else has.
//   ORIGINS     what someone from the headcount brings along when they step up. It becomes their Quirk.
//   PROMOTIONS  at level 3 a person picks up one of two of these, and another one at level 5.
// A Quirk or a Promotion is a name and an exact effect. The rules ask g.can(person, id); what it does is where it's used.
import { sum } from './util.js';
import { def, needsOf, SKILL_IDS, LINES, productName } from './products.js';

export const MAX_PEOPLE = 8;
export const TEAM = 3;       // people per product
export const MAX_LEVEL = 5;
export const MAX_SKILL = 5;
export const SPECIALTY = 1;  // extra points in every skill on a product of the right line

/** Skills go from 1 to 5. Someone at level 1 has 5 points, and every level is one more. */
export const SKILLS = { tech: { name: 'Tech' }, sales: { name: 'Sales' }, ops: { name: 'Ops' } };

/** What people have feelings about. Every Action says which of these it is. */
export const TOPICS = {
  gadgets: 'gadgets', rest: 'days off', cuts: 'layoffs', money: 'spending money', stunts: 'stunts', rules: 'paperwork', shady: 'cutting corners',
};
export const TOPIC_IDS = Object.keys(TOPICS);
const COMMON_LOVES = ['gadgets', 'rest', 'money', 'stunts', 'rules'];
const COMMON_HATES = ['gadgets', 'cuts', 'stunts', 'rules', 'shady'];

export const QUIRKS = {
  // ---------- one per character
  closer: { name: 'Closer', desc: '+2 Hype while they work on a product in Boom.', hype: 2, stage: 'boom' },
  visionary: { name: 'Skips Ahead', desc: 'A product in Launch gains 25 more Demand with them on it.' },
  workaholic: { name: 'Keeps It Running', desc: "The needs of a product they work on don't grow." },
  auditor: { name: 'Former Regulator', desc: '−6% Skeleton risk every quarter.' },
  vibes: { name: 'Good Vibes', desc: '+4 morale every quarter.' },
  snake: { name: 'Snake', desc: '+1 in every skill. +4% Skeleton risk every quarter.' },
  lucky: { name: 'Lucky', desc: "Every quarter: a 25% chance of finding 15% of a quarter's Revenue by accident." },
  mentor: { name: 'Mentor', desc: 'Everyone else on the same product: +1 in their best skill.' },
  flight_risk: { name: 'Overqualified', desc: '+2 in their best skill. Rivals call twice as often.' },
  loyal: { name: 'Lifer', desc: 'Never leaves and never burns out.' },
  diva: { name: 'Main Character', desc: '+3 rep every quarter on a product.' },
  bargain: { name: 'Cost Assassin', desc: 'Headcount costs 20% less.' },
  shield: { name: 'Crisis Interpreter', desc: 'You lose half as much rep.' },
  warranty: { name: 'Still Under Warranty', desc: 'Relaunching a product they work on costs nothing.' },
  prototype: { name: 'Prototype Person', desc: '+3 Hype while they work on a product in Launch.', hype: 3, stage: 'launch' },
  crowdpleaser: { name: 'Works the Room', desc: '+1 in their best skill for each other person on the same product.' },
  liaison: { name: 'Tells Them Personally', desc: 'Layoffs cost half as much morale.' },
  scholar: { name: 'Visiting Scholar', desc: 'Everyone on the same product learns twice as fast.' },
  auctioneer: { name: 'Auctioneer', desc: 'Killing a product they work on pays one more quarter of what it earned.' },
  organizer: { name: 'Runs the Calendar', desc: 'You draw one more Action every quarter.' },
  // ---------- the CEO who works here too
  founder: { name: 'The Founder', desc: 'You. Paid $1. Never leaves, whoever asks.' },
  // ---------- from the headcount: see ORIGINS
  survivor: { name: 'Survivor', desc: 'Lived through AI Training. Can never be laid off or poached.' },
  stapler: { name: 'Kept the Stapler', desc: '+1 in every skill while headcount is under 200.' },
  nightshift: { name: 'Night Shift', desc: 'Counts double while someone else is burned out.' },
  receipts: { name: 'Has Receipts', desc: '+0.5 Hype for every 10% of Skeleton risk.' },
  fan: { name: 'True Believer', desc: 'Never unhappy, whatever you do.' },
  mourner: { name: 'Worked on a Dead Product', desc: '+0.5 Hype for every product in your graveyard.' },
  elevator: { name: 'Shared an Elevator With You', desc: 'Every director listens to their best skill.' },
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
  // Tech
  boxes: { skill: 'tech', name: 'Box Designer', desc: 'Relaunching a product they work on costs nothing.' },
  headstart: { skill: 'tech', name: 'Head of Beginnings', desc: '+4 Hype while they work on a product in Launch.', hype: 4, stage: 'launch' },
  patent: { skill: 'tech', name: 'Patent Holder', desc: '+1.5 Hype. Nobody has read the patent.' },
  tinkerer: { skill: 'tech', name: 'Can Fix Anything', desc: 'Every product is their specialty.' },
  // Sales
  upsell: { skill: 'sales', name: 'Upseller', desc: '+3 Hype while they work on a product in Boom.', hype: 3, stage: 'boom' },
  lap: { skill: 'sales', name: 'Victory Lap', desc: '+6 Demand every quarter for a product they work on.' },
  whales: { skill: 'sales', name: 'Whale Handler', desc: '+1 Hype for every product in Boom.' },
  showman: { skill: 'sales', name: 'Good on Stage', desc: 'Every director listens to their best skill.' },
  // Ops
  bodies: { skill: 'ops', name: 'Knows Where the Bodies Are', desc: '+1 Hype for every product in your graveyard.' },
  curator: { skill: 'ops', name: 'Museum Curator', desc: '+4 Hype while they work on a product that is Fading.', hype: 4, stage: 'fading' },
  formalin: { skill: 'ops', name: 'Head of Preservation', desc: 'A product they work on loses Demand half as fast.' },
  alone: { skill: 'ops', name: 'Does More With Less', desc: 'Counts double when nobody else you know is on the product.' },
  counsel: { skill: 'ops', name: 'Speaks Lawyer', desc: '−8% Skeleton risk every quarter.' },
  room: { skill: 'sales', name: 'Reads the Room', desc: 'Convinces the Board for 2 more.' },
  comms: { skill: 'ops', name: 'Internal Comms', desc: '+4 morale every quarter.' },
  press: { skill: 'sales', name: 'Speaks on Background', desc: '+4 rep every quarter.' },
  // anyone
  twothings: { name: 'Head of Two Things', desc: 'Also counts for half on your best other product. Has not noticed.' },
};

// key, name, title, skills at level 1 (Tech, Sales, Ops), specialty, Quirk, look, loves, hates, joke, and the scene for whoever draws them. `mood` is a hint for the face.
export const CHARACTERS = [
  { key: 'chad', name: 'Chad Ventura', title: 'The Closer', skills: [1, 3, 1], specialty: 'office', quirk: 'closer', loves: 'money', hates: 'rules', mood: 'happy', scene: 'A man with a blinding smile and a phone in each hand', joke: 'Shakes hands with both hands. Sometimes with the same person.', look: { skin: 'light', hair: 'blond', style: 'spiky', shirt: 'blue' } },
  { key: 'priya', name: 'Priya Raman', title: 'Wunderkind', skills: [3, 1, 1], specialty: 'gadgets', quirk: 'visionary', loves: 'gadgets', hates: 'rules', mood: 'keen', scene: 'A young engineer surrounded by floating sticky notes', joke: 'Has finished the thing you were about to ask for. You asked for the wrong thing.', look: { skin: 'brown', hair: 'black', style: 'long', shirt: 'purple' } },
  { key: 'gus', name: 'Gus', title: 'Knows Where The Servers Are', skills: [1, 1, 3], specialty: 'gadgets', quirk: 'workaholic', loves: 'rules', hates: 'gadgets', mood: 'grumpy', scene: 'An old man with a flashlight and a very large ring of keys', joke: 'One of the keys opens the building. He has not said which.', look: { skin: 'pale', hair: 'grey', style: 'short', shirt: 'grey' } },
  { key: 'margot', name: 'Dr. Margot Vale', title: 'Former Regulator', skills: [2, 1, 2], specialty: 'office', quirk: 'auditor', loves: 'rules', hates: 'shady', mood: 'skeptical', scene: 'A stern woman with a clipboard that has its own clipboard', joke: 'She used to fine us. The commute was worse.', look: { skin: 'tan', hair: 'red', style: 'long', shirt: 'pine' } },
  { key: 'dolores', name: 'Dolores', title: 'Head of Vibes', skills: [1, 2, 2], specialty: 'home', quirk: 'vibes', loves: 'rest', hates: 'cuts', mood: 'content', scene: 'A woman with pink hair watering a plant that is thriving', joke: 'The plant was plastic when she started.', look: { skin: 'dark', hair: 'pink', style: 'long', shirt: 'pink' } },
  { key: 'tyler', name: 'Tyler Kim', title: 'Growth Hacker', skills: [1, 3, 1], specialty: 'gadgets', quirk: 'snake', loves: 'shady', hates: 'rules', mood: 'smug', scene: 'A man in black pressing two graphs together until one goes up', joke: 'The graph is up. The axis has been asked to leave.', look: { skin: 'tan', hair: 'black', style: 'spiky', shirt: 'black' } },
  { key: 'kevin', name: 'Kevin', title: 'The Intern', skills: [2, 2, 1], specialty: 'novelty', quirk: 'lucky', loves: 'rest', hates: 'cuts', mood: 'nervous', scene: 'An intern carrying one coffee with great concentration', joke: 'Once closed a deal while looking for the bathroom. Has not found the bathroom.', look: { skin: 'light', hair: 'brown', style: 'short', shirt: 'amber' } },
  { key: 'yuki', name: 'Yuki Tanaka', title: 'Ex-Consultant', skills: [1, 1, 3], specialty: 'office', quirk: 'mentor', loves: 'rules', hates: 'stunts', mood: 'focused', scene: 'A woman drawing a perfect two-by-two grid in the air', joke: 'Everyone she mentors gets better. They also get a quadrant.', look: { skin: 'light', hair: 'black', style: 'short', shirt: 'navy' } },
  { key: 'marcus', name: 'Marcus Bell', title: 'Poached From Big Tech', skills: [3, 1, 1], specialty: 'gadgets', quirk: 'flight_risk', loves: 'money', hates: 'shady', mood: 'calm', scene: 'A man in a white shirt with five recruiters hanging off his sleeves', joke: 'Misses the free lunches. Mentions them at lunch.', look: { skin: 'dark', hair: 'black', style: 'short', shirt: 'white' } },
  { key: 'bev', name: 'Bev', title: 'Here Since 1987', skills: [1, 1, 3], specialty: 'home', quirk: 'loyal', loves: 'rest', hates: 'gadgets', mood: 'content', scene: 'A woman with grey hair at a computer older than the building', joke: 'Has outlasted nine CEOs. Has a drawer with nine nameplates.', look: { skin: 'pale', hair: 'grey', style: 'long', shirt: 'brown' } },
  { key: 'zara', name: 'Zara Quinn', title: 'Viral Marketer', skills: [1, 3, 1], specialty: 'novelty', quirk: 'diva', loves: 'stunts', hates: 'rest', mood: 'wink', scene: 'A woman with a ring light instead of a halo', joke: 'The light follows her around. Facilities has given it a desk.', look: { skin: 'brown', hair: 'pink', style: 'spiky', shirt: 'coral' } },
  { key: 'otto', name: 'Otto Brandt', title: 'Cost Assassin', skills: [1, 1, 3], specialty: 'novelty', quirk: 'bargain', loves: 'cuts', hates: 'money', mood: 'evil', scene: 'A man crossing out the letters in the office sign to save on bulbs', joke: 'We are now called "o p ny." It saves $40 a month.', look: { skin: 'pale', hair: 'brown', style: 'spiky', shirt: 'slate' } },
  { key: 'ingrid', name: 'Ingrid Solheim', title: 'Crisis Interpreter', skills: [1, 3, 1], specialty: 'home', quirk: 'shield', loves: 'stunts', hates: 'shady', mood: 'calm', scene: 'A calm woman at a podium while something burns behind her', joke: 'Describes the fire as "warm interest in the building."', look: { skin: 'pale', hair: 'blond', style: 'long', shirt: 'steel' } },
  { key: 'walt', name: 'Walt', title: 'Warranty Department', skills: [1, 1, 3], specialty: 'home', quirk: 'warranty', loves: 'rules', hates: 'cuts', mood: 'happy', scene: 'A cheerful man with a moustache behind a mountain of returned boxes', joke: 'Has never turned a customer away. Has never been told he could.', look: { skin: 'tan', hair: 'grey', style: 'bald', shirt: 'green' } },
  { key: 'juno', name: 'Juno Park', title: 'Prototype Person', skills: [3, 1, 1], specialty: 'gadgets', quirk: 'prototype', loves: 'gadgets', hates: 'cuts', mood: 'surprised', scene: 'An engineer with goggles and slightly smoking hair', joke: 'Version one always works. Nobody can say why it stops there.', look: { skin: 'light', hair: 'red', style: 'spiky', shirt: 'teal' } },
  { key: 'ray', name: 'Big Ray', title: 'Regional Legend', skills: [1, 3, 1], specialty: 'home', quirk: 'crowdpleaser', loves: 'rest', hates: 'gadgets', mood: 'happy', scene: 'A very large man in a very small golf cart', joke: 'Knows every customer by name. Knows their boats by name too.', look: { skin: 'dark', hair: 'grey', style: 'bald', shirt: 'red' } },
  { key: 'nadia', name: 'Nadia Osman', title: 'Union Liaison', skills: [2, 1, 2], specialty: 'office', quirk: 'liaison', loves: 'rest', hates: 'cuts', mood: 'skeptical', scene: 'A woman with a megaphone and a very well organised folder', joke: 'Has negotiated her own chair. It is better than yours.', look: { skin: 'brown', hair: 'brown', style: 'long', shirt: 'maroon' } },
  { key: 'lund', name: 'Professor Lund', title: 'Visiting Scholar', skills: [3, 1, 1], specialty: 'novelty', quirk: 'scholar', loves: 'gadgets', hates: 'stunts', mood: 'focused', scene: 'A professor in tweed writing on the inside of a window', joke: 'Is here for one semester. That was three years ago.', look: { skin: 'pale', hair: 'grey', style: 'spiky', shirt: 'olive' } },
  { key: 'cleo', name: 'Cleo Marsh', title: 'Auctioneer', skills: [1, 3, 1], specialty: 'novelty', quirk: 'auctioneer', loves: 'money', hates: 'rest', mood: 'smug', scene: 'A woman with a gavel standing next to an office chair with a lot number', joke: 'Sold the reception desk on her first day. We had been using it.', look: { skin: 'tan', hair: 'black', style: 'short', shirt: 'violet' } },
  { key: 'rhonda', name: 'Rhonda', title: 'Office Manager', skills: [1, 1, 3], specialty: 'office', quirk: 'organizer', loves: 'rules', hates: 'money', mood: 'grumpy', scene: 'A woman holding a calendar the size of a door', joke: 'Your calendar is hers. You have a meeting with her about it.', look: { skin: 'dark', hair: 'brown', style: 'short', shirt: 'dusk' } },
];
export const character = (key) => CHARACTERS.find((c) => c.key === key);

const FIRST = ['Alex', 'Sam', 'Jordan', 'Taylor', 'Morgan', 'Riley', 'Casey', 'Jamie', 'Avery', 'Quinn', 'Drew', 'Reese', 'Skyler', 'Devon', 'Parker', 'Rowan', 'Kai', 'Noor', 'Mateo', 'Ines', 'Femi', 'Lena', 'Omar', 'Hana', 'Theo', 'Ravi', 'Mia', 'Luca', 'Ada', 'Bo'];
const LAST = ['Smith', 'Nguyen', 'Garcia', 'Patel', 'Kowalski', 'Okafor', 'Silva', 'Chen', 'Murphy', 'Haddad', 'Larsen', 'Ito', 'Moreau', 'Diaz', 'Novak', 'Adeyemi', 'Rossi', 'Kaur', 'Berg', 'Walsh'];
export const LOOKS = {
  skin: ['pale', 'light', 'tan', 'brown', 'dark'], hair: ['black', 'brown', 'blond', 'red', 'grey'], style: ['short', 'spiky', 'long'],
  shirt: ['steel', 'green', 'maroon', 'violet', 'olive', 'teal', 'dusk'],
};

const skillSet = (list) => Object.fromEntries(SKILL_IDS.map((id, i) => [id, list[i]]));
const blank = (g, { level = 1, ...e }) => raiseTo({ id: `p${g.s.nextId++}`, level: 1, xp: 0, mood: 0, promos: [], on: null, joined: g.s.quarter, ...e }, level);

/** A character for this run. They're paid like someone who has other offers. */
export function makeCharacter(g, key, level = 1) {
  const c = character(key);
  return blank(g, { key, name: c.name, title: c.title, skills: skillSet(c.skills), specialty: c.specialty, quirk: c.quirk, loves: c.loves, hates: c.hates, look: c.look, face: c.mood, own: false, level });
}
/** Somebody from the headcount. Cheap, loyal, and yours. */
export function makeOwn(g, { quirk, joke = '', best = g.pick(SKILL_IDS), specialty = g.pick(Object.keys(LINES)), level = 1 } = {}) {
  const hates = g.pick(COMMON_HATES);
  const taken = g.s.people.map((e) => e.name);
  let name;
  do name = `${g.pick(FIRST)} ${g.pick(LAST)}`; while (taken.includes(name));
  return blank(g, {
    key: null, name, title: '', skills: skillSet(SKILL_IDS.map((id) => (id === best ? 3 : 1))), specialty, quirk, joke, hates, loves: g.pick(COMMON_LOVES.filter((x) => x !== hates)),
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

/** What they're paid a quarter, in thousands. It comes off Revenue. */
export function payOf(g, e) {
  if (e.quirk === 'founder') return 0;
  const base = 8 + 7 * e.level;
  return (base * (e.own ? 0.5 : 1) * (e.raise || 1) * (g.isStar(e) ? 2 : 1));
}

/** The skill they're best at. The first one wins a tie. */
export const bestSkill = (e) => SKILL_IDS.reduce((a, id) => (e.skills[id] > e.skills[a] ? id : a), SKILL_IDS[0]);
export const isSpecialist = (g, e, p) => g.can(e, 'tinkerer') || e.specialty === def(p).line;

/** What one person brings to a product, per skill, as whole points. */
export function skillsOn(g, e, p, mates = g.team(p).filter((x) => x.id !== e.id)) {
  const out = g.isOut(e);
  if (out && !g.has('burning')) return { tech: 0, sales: 0, ops: 0 };
  const working = mates.filter((x) => !g.isOut(x));
  const best = bestSkill(e);
  let all = isSpecialist(g, e, p) ? SPECIALTY : 0; // points in every skill
  let top = 0;                                     // points in the one they're best at
  if (e.quirk === 'snake') all += 1;
  if (e.quirk === 'stapler' && g.s.headcount < 200) all += 1;
  if (out) all += 1;
  if (e.mood < 0) all -= 1;
  if (e.mood > 0) top += 1;
  if (e.quirk === 'flight_risk') top += 2;
  if (e.quirk === 'crowdpleaser') top += working.length;
  if (working.some((x) => x.quirk === 'mentor')) top += 1;
  let times = 1; // what counts double adds up; doubling twice is three times as much
  if (e.quirk === 'nightshift' && g.s.people.some((x) => x.id !== e.id && g.isOut(x))) times += 1;
  if (!working.length && g.can(e, 'alone')) times += 1;
  if (!working.length && g.has('lonewolf')) times += 1;
  if (g.isStar(e)) times += 1;
  return Object.fromEntries(SKILL_IDS.map((id) => [id, Math.max(0, e.skills[id] + all + (id === best ? top : 0)) * times]));
}
/** `team`: only some of them, to see what each one adds.
 *  What a product needs, what it gets, how much of the need that covers (0 to 1), and the points to spare.
 *  Spare points do nothing for Demand, but each one earns a little more. */
export function coverage(g, p, team = g.team(p)) {
  const need = needsOf(p);
  const have = Object.fromEntries(SKILL_IDS.map((id) => [id, g.cls.lean[id] || 0]));
  const add = (skills, share = 1) => SKILL_IDS.forEach((id) => { have[id] += Math.floor(skills[id] * share); });
  if (g.rule === 'nosales') have.sales = -99; // the Board's Rule
  team.forEach((e) => add(skillsOn(g, e, p, team.filter((x) => x.id !== e.id))));
  g.s.people.filter((e) => g.can(e, 'twothings') && e.on && e.on !== p.uid && !g.isOut(e) && g.bestOther(e) === p.uid).forEach((e) => add(skillsOn(g, e, p, team), 0.5));
  SKILL_IDS.forEach((id) => { have[id] = Math.max(0, have[id]); });
  const total = sum(SKILL_IDS, (id) => need[id]);
  const met = def(p).anySkill ? Math.min(total, sum(SKILL_IDS, (id) => have[id])) : sum(SKILL_IDS, (id) => Math.min(need[id], have[id]));
  const spare = def(p).anySkill ? Math.max(0, sum(SKILL_IDS, (id) => have[id]) - total) : sum(SKILL_IDS, (id) => Math.max(0, have[id] - need[id]));
  return { need, have, total, fit: met / total, spare };
}

/** What a person makes of an Action: 1 loves it, -1 hates it, 0 has a meeting. */
export function feelsAbout(g, e, tags = []) {
  if (tags.includes(e.loves)) return 1;
  if (tags.includes(e.hates) && e.quirk !== 'fan' && e.quirk !== 'founder') return -1;
  return 0;
}
export const canLeave = (g, e) => !['loyal', 'founder', 'survivor'].includes(e.quirk) && g.s.quarter >= (g.s.handcuffs || 0);
/** One level up is one point more. `wish`: skills, the most wanted first. Without one, they get better at what they're good at. */
export function levelUp(e, wish = null) {
  if (e.level >= MAX_LEVEL) return;
  const own = [...SKILL_IDS].sort((a, b) => e.skills[b] - e.skills[a] || SKILL_IDS.indexOf(a) - SKILL_IDS.indexOf(b));
  if (!wish && e.level % 2 === 0) own.push(own.shift()); // every other level goes to their second skill
  const id = (wish || own).find((x) => e.skills[x] < MAX_SKILL);
  e.level += 1;
  e.xp = 0;
  e.skills[id] += 1;
}
/** Somebody made at level 1 who turns out to be better than that. */
export function raiseTo(e, level) { while (e.level < Math.min(level, MAX_LEVEL)) levelUp(e); return e; }
export { productName };
