// Perks: permanent bonuses for the run. You pick one of three before Q1, and one more after every quarter, hit or miss.
//   joke    the memo line, deadpan (docs/voice.md)
//   desc    what it does, plain and exact
//   style   which playstyle it belongs to (docs/design.md). Perks from a playstyle you already have are offered more often.
//   apply   runs once, when you pick it
//   status  optional: what it's doing right now, shown when you tap it
//   use     optional: a button you can press once a quarter: { label, phases, when, can(g) -> true | why not, run(g) }
// Perks that change department scores do it in perkParts() in staff.js. Firing Perks live in dismissed() there.
import { UNITS, UNIT_IDS, isBurnt, tenX, unitMembers, isOut } from './staff.js';

// Numbers that show up in department scores
export const HAT = 4;
export const HAMSTER = 6;
export const GOAT = 3;
export const GOAT_MAX = 30;

export const STYLES = {
  axe: { name: 'The Axe', idea: 'Hire, fire, repeat. People are a renewable resource.' },
  closet: { name: 'The Closet', idea: 'Scandals are a business model.' },
  tiny: { name: 'The Tiny Team', idea: 'Fewer people, bigger titles.' },
  candle: { name: 'The Candle', idea: "Rest is a competitor's strategy." },
};

export const PERKS = {
  // ---------------------------------------------------------------- The Axe
  scapegoat: {
    name: 'Scapegoat Program', style: 'axe', scene: 'A goat in a suit carrying a cardboard box of desk things',
    joke: 'He has resigned from eleven companies this year. Excellent references.',
    desc: `Every person you fire or lay off gives Ops +${GOAT} for the rest of the run (max +${GOAT_MAX}).`,
    status: (g) => `Ops +${g.s.perkData.goats || 0} so far.`,
  },
  severance: {
    name: 'Severance Package', style: 'axe', scene: 'A cardboard parcel with two legs in dress shoes sticking out',
    joke: 'We thank Greg for his service. Greg ships Tuesday.',
    desc: 'Firing costs no severance. The first 3 people you fire each quarter earn $0.5M each.',
    status: (g) => `${g.s.perkData.shippedQ === g.s.quarter ? g.s.perkData.shipped : 0} of 3 shipped this quarter.`,
  },
  openfloor: {
    name: 'Open Floor Plan', style: 'axe', scene: 'An office with a trapdoor open where a desk used to be',
    joke: 'Collaboration is up. Some of it is coming from below.',
    desc: 'Firing costs no morale (layoffs still do). Once a quarter, firing someone gives everyone left +1 Grind.',
    status: (g) => (g.s.perkUsed.openfloor === g.s.quarter ? 'The trapdoor has been used this quarter.' : 'The trapdoor is ready.'),
  },
  // ---------------------------------------------------------------- The Closet
  skeletoncrew: {
    name: 'Skeleton Crew', style: 'closet', scene: 'A skeleton wearing an office lanyard and badge',
    joke: 'Low salary, no lunch breaks, knows where everything is buried.',
    desc: 'Sales gets +1 for every 2% of Skeleton risk.',
    status: (g) => `Sales +${Math.floor(g.s.skeletons / 2)} right now.`,
  },
  badpress: {
    name: 'No Such Thing as Bad Press', style: 'closet', scene: 'A CEO giving a thumbs up in front of a burning headquarters',
    joke: 'The photo tested very well with men aged 18 to 34.',
    desc: 'When a scandal hits, gain +25% revenue that quarter.',
    status: (g) => `${Math.round(g.s.skeletons)}% chance of a scandal.`,
  },
  shredder: {
    name: 'Chief Shredding Officer', style: 'closet', scene: 'A paper shredder in a tie at the head of a boardroom table',
    joke: 'He attended every meeting. There are no minutes.',
    desc: 'Once a quarter, destroy 15% Skeleton risk and gain $1.5M.',
    use: {
      label: 'Shred', phases: ['plan', 'event', 'actions'], when: 'Use before Results',
      can: (g) => g.s.skeletons >= 15 || `Needs 15% Skeleton risk (you have ${Math.round(g.s.skeletons)}%)`,
      run(g) { g.s.skeletons -= 15; g.perkProfit('shredder', 1.5); g.log('Several boxes are no longer boxes. −15% Skeleton risk, +$1.5M.', 'good'); },
    },
  },
  // ---------------------------------------------------------------- The Tiny Team
  hats: {
    name: 'Wearing Many Hats', style: 'tiny', scene: 'One tired man wearing a tower of nine different hats',
    joke: 'He is also the fire marshal. There has been a fire.',
    desc: `Each empty seat gives its department +${HAT}, if at least one person works there.`,
    status: (g) => perUnit(g, (u) => (working(g, u) ? (g.s.slots[u] - unitMembers(g, u).length) * HAT : 0)),
  },
  lonewolf: {
    name: 'Lone Wolf', style: 'tiny', scene: 'A wolf in a blazer, alone at a desk, typing',
    joke: 'Not a team player. HR has stopped asking.',
    desc: 'In a department with exactly one person, that person scores double.',
    status: (g) => { const u = UNIT_IDS.filter((x) => working(g, x) === 1); return u.length ? `Alone in ${u.map((x) => UNITS[x].name).join(', ')}.` : 'Nobody is alone right now.'; },
  },
  tenx: {
    name: 'The 10x Engineer', style: 'tiny', scene: 'An employee ten times normal size, folded under a normal desk',
    joke: 'The chair was a one-time expense. So was the ceiling.',
    desc: 'Your best employee (highest total stats) scores double and costs double.',
    status: (g) => { const e = tenX(g); return e ? `Currently ${e.name}.` : 'You have no employees.'; },
  },
  // ---------------------------------------------------------------- The Candle
  burning: {
    name: 'Burning Both Ends', style: 'candle', scene: 'A tired candle in a tie, lit at both ends, holding a coffee',
    joke: 'She is fine. She has said so four times. She is shorter than yesterday.',
    desc: 'Burned-out staff keep working, at 150%. −2 morale for each of them per quarter.',
    status: (g) => { const n = g.s.staff.filter((e) => isBurnt(g, e)).length; return n ? `${n} burning right now.` : 'Nobody is burned out yet.'; },
  },
  hamster: {
    name: 'The Hamster Wheel', style: 'candle', scene: 'Three hamsters in lanyards running in a wheel wired to the servers',
    joke: 'Renewable energy. The hamsters have asked what "renewable" means.',
    desc: `Every department +${HAMSTER}. Each staffed person has a 10% chance to burn out for the next quarter.`,
  },
  nappods: {
    name: 'Nap Pods', style: 'candle', scene: 'An open coffin with a pillow, a USB port and a company logo',
    joke: 'Employees emerge transformed. Legal would like us to say "refreshed."',
    desc: "Anyone who recovers from burnout gains +2 to their best stat that isn't at 10 yet.",
  },
  // ---------------------------------------------------------------- everyone
  extra_ap: {
    name: 'Chief of Staff', scene: 'An assistant with six arms, each holding a different phone', weight: 0.7,
    joke: 'She has already read this memo, replied to it and scheduled your regret.',
    desc: '+1 Move per quarter.', apply: (g) => { g.s.apMax += 1; },
  },
  bigger_hand: {
    name: 'Strategy Retreat', scene: 'A hand with seven fingers fanning out playing cards',
    joke: 'Three days in a cabin. You came back with more options and fewer directors.',
    desc: 'Draw 1 more Move each quarter.', apply: (g) => { g.s.handSize += 1; },
  },
  prfirm: {
    name: 'PR Firm on Retainer', scene: 'A sheepdog in a blazer herding a flock of reporters',
    joke: 'The incident is now a journey.',
    desc: 'All reputation losses are 30% smaller.',
  },
  fixer: {
    name: 'The Fixer', scene: 'A janitor in sunglasses mopping around a chalk outline',
    joke: 'He came with the building. Nobody has asked which building.',
    desc: 'Skeleton risk drops to 0, and future Skeleton gains are halved.', apply: (g) => { g.s.skeletons = 0; },
  },
  mulligan: {
    name: 'Pivot Deck', scene: 'A slide deck going into a paper shredder and coming out as a new slide deck',
    joke: 'Slide one says the previous strategy was always temporary.',
    desc: 'Once a quarter, redraw your Moves.',
    use: {
      label: 'Redraw', phases: ['actions'], when: 'Use while playing Moves',
      run(g) { g.drawHand(); g.log('The strategy deck has been replaced. The old one was a draft. So is this one.', 'info'); },
    },
  },
  kombucha: {
    name: 'Kombucha on Tap', scene: 'A beer tap with green kombucha and something with eyes floating in the glass',
    joke: 'It is alive. So, technically, is the culture.',
    desc: '+10 morale now. Morale can never drop below 20.', apply: (g) => g.morale(10),
  },
  synergy: {
    name: 'Synergy', scene: 'A two-headed employee shaking hands with himself',
    joke: 'Two roles have been combined. Both of them were Dave.',
    desc: 'Every Move you play also adds $0.4M revenue that quarter.',
  },
  // ---------------------------------------------------------------- one per CEO
  hypeman: {
    name: 'Professional Hype Man', scene: 'A man with a megaphone standing in front of another man with a megaphone', cls: 'pivot',
    joke: 'He introduces you to rooms you are already in.',
    desc: '+20 Hype now, and Hype fades half as fast.', apply: (g) => g.meter(20),
  },
  loyal_cfo: {
    name: 'Loyal CFO', scene: 'An old bulldog in a bow tie guarding a stack of ledgers', cls: 'emperor',
    joke: 'He has never questioned a number. He growls at people who do.',
    desc: 'Restores some Institutional Trust and removes a hostile director.',
    apply: (g) => { g.s.c.trust = Math.min(10, g.s.c.trust + 3); g.s.c.hostile = Math.max(0, g.s.c.hostile - 1); },
  },
  burner: {
    name: 'Burner Phone Confiscated', scene: 'A smartphone locked inside a birdcage', cls: 'technoking',
    joke: 'It still lights up at 2am. The lawyers take turns sitting with it.',
    desc: '2am posts happen half as often. −15 Heat now.', apply: (g) => g.meter(-15),
  },
  think_tank: {
    name: 'Think Tank', scene: 'A fish tank full of floating brains in little graduation caps', cls: 'patriarch',
    joke: 'The brains are independent. They have reached your conclusions on their own.',
    desc: '+5 Influence every quarter.',
  },
};

const working = (g, u) => g.s.staff.filter((e) => e.unit === u && !isOut(g, e)).length;
const perUnit = (g, fn) => {
  const on = UNIT_IDS.map((u) => [u, fn(u)]).filter(([, n]) => n > 0);
  return on.length ? `${on.map(([u, n]) => `${UNITS[u].name} +${n}`).join(', ')}.` : 'Every seat is taken.';
};
