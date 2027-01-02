// The Agenda: what the next quarter is about. After the shop you pick one of three: business as usual, or a risk with a
// reward. The catch counts for the whole quarter, the reward only if you beat the Target. Q8 has none: it has the Board.
//   joke    the memo line, deadpan (docs/voice.md)
//   catch   what makes the quarter harder, plain and exact. A function when the number depends on the run.
//   reward  what you get for beating the Target
//   can     optional: whether it can be on offer now
//   pick    runs when you choose it, before the quarter starts. start: runs when it does. won: runs if you beat the Target.
// Two catches live in engine.js, because they're about how a quarter works: `curveballs` (run) and `strikes` (endQuarter).
// Numbers are in $M. No DOM, no randomness except through `g`.
import { needsOf, def } from './products.js';
import { fmt, r2 } from './util.js';

export const PICKS = 3;      // the safe one, and two risks
export const SAFE = 'usual'; // always on offer

export const AGENDAS = {
  usual: {
    name: 'Business as Usual', scene: 'A clipboard with a single line on it, next to a steaming mug',
    joke: 'The agenda is last quarter\'s agenda. Someone changed the date.',
    catch: '+4 morale. No risk, no reward.', start: (g) => g.morale(4),
  },
  stretch: {
    name: 'Stretch Goal', scene: 'Two people in suits carrying a goal further away from a ball',
    joke: 'The goal has been stretched. It made a noise.',
    catch: (g) => `The Target is 20% higher: ${fmt(g.target(g.s.quarter + 1) * 1.2)}.`, reward: 'A free Perk in the next shop.',
    start: (g) => { const { s } = g; s.targetOnce[s.quarter] = (s.targetOnce[s.quarter] || 1) * 1.2; },
    won: (g) => { g.s.freePerks += 1; },
  },
  marathon: {
    name: 'Meeting Marathon', scene: 'A runner in a tie asleep on a meeting table, with a number on the back',
    joke: 'Nine hours. The only decision was about lunch.',
    catch: 'You play one Action fewer.', reward: 'Everyone gets half a level.',
    start: (g) => { g.s.ap -= 1; },
    won: (g) => g.s.people.forEach((e) => g.learn(e, 0.5)),
  },
  storm: {
    name: 'Perfect Storm', scene: 'Two dark clouds with angry faces over one small office building',
    joke: 'Two crises have been booked for the same quarter. It saves a meeting.',
    catch: 'Two Curveballs instead of one.', reward: (g) => `+${fmt(g.worth(5))} cash.`,
    curveballs: 2, won: (g) => g.cash(g.worth(5)),
  },
  bet: {
    name: 'Bet the Company', scene: 'An office building on a casino table, next to a stack of chips',
    joke: 'Legal asked which company. We said the whole thing.',
    catch: 'Miss the Target and you get 2 Strikes.', reward: '×1.15 Hype, all run.',
    strikes: 2, won: (g) => { g.s.times = r2(g.s.times * 1.15); },
  },
  books: {
    name: 'Open the Books', scene: 'An enormous open ledger with a skull looking out from between the pages',
    joke: 'The public may read everything. Page nine is stuck to page ten.',
    catch: '+20% Skeleton risk.', reward: 'Every director starts the next Board Meeting with 1 less patience.',
    start: (g) => g.skeletons(20), won: (g) => { g.s.boardBonus -= 1; },
  },
  allhands: {
    name: 'All Hands', scene: 'One worn-out person under a crowd of raised hands',
    joke: 'We asked for all hands. Several of them were already full.',
    catch: 'One of your people burns out and misses the quarter.', reward: 'The next shop has 5 Perks, not 3.',
    can: (g) => g.s.people.length > 3,
    pick: (g) => g.burn(g.anyone((e) => e.quirk !== 'loyal')), won: (g) => { g.s.perkPicks = 5; },
  },
  customer: {
    name: 'The Customer Is Right', scene: 'A small customer in a crown, holding a very long wish list',
    joke: 'We asked one customer. He would like everything, and he would like it in beige.',
    catch: 'Every product needs 1 more of its main skill.', reward: 'Every product gets 15% bigger.',
    can: (g) => g.s.products.some((p) => !def(p).forever && Math.max(...Object.values(needsOf(p))) > 0),
    start: (g) => g.s.products.forEach((p) => { if (!def(p).forever) p.extra = r2(p.extra + 1); }),
    won: (g) => g.s.products.forEach((p) => g.bigger(p, 0.15)),
  },
};

/** Three to choose from: the safe one first, then two risks, never the one you just had. */
export function rollAgendas(g) {
  const risks = g.shuffle(Object.keys(AGENDAS).filter((id) => id !== SAFE && id !== g.s.agenda && (AGENDAS[id].can?.(g) ?? true)));
  g.s.agendaChoices = [SAFE, ...risks.slice(0, PICKS - 1)];
}
