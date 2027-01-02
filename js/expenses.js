// Expenses: things you buy in the shop that happen once, right away.
//   joke    the memo line, deadpan (docs/voice.md)
//   desc    what it does, plain and exact
//   cost    in $M of cash
//   target  'product' or 'person': you pick which. ok(g, target) says who qualifies.
//   can     optional: whether it can be for sale now
// A Playbook comes with the Play it's about: { id: 'playbook', play }. No DOM, no randomness except through `g`.
import { PLAYS, PLAY_IDS, playHype } from './plays.js';
import { def } from './products.js';
import { MAX_LEVEL } from './people.js';

export const EXPENSES = {
  playbook: {
    name: 'The Playbook', scene: 'A thick binder with arrows and crosses on the cover and a whistle hanging from it', cost: 3, weight: 5,
    joke: 'It has worked before. It was at a different company, and a different decade.',
    desc: (g, x) => { const id = x?.play || 'double'; const at = g.s.plays[id] || 1; return `${PLAYS[id].name} goes to level ${at + 1}: +${playHype(id, at + 1)} Hype instead of +${playHype(id, at)}.`; },
    run: (g, _, x) => { g.s.plays[x.play] = (g.s.plays[x.play] || 1) + 1; },
  },
  coaching: {
    name: 'Executive Coaching', scene: 'A coach with a whistle shouting at a person who is already sitting perfectly straight', cost: 3, target: 'person', ok: (g, e) => e.level < MAX_LEVEL,
    joke: 'He used to coach swimming. He has not changed the program.', desc: 'One person goes up a level.', run: (g, e) => g.levelUp(e),
  },
  focusgroup: {
    name: 'Focus Group', scene: 'Six people behind a mirror, all looking at their own reflection', cost: 2, target: 'product', ok: (g, p) => !def(p).forever && p.demand < 90,
    joke: 'They liked the sandwiches. We have put the sandwiches in the report.', desc: '+30 Demand for one product.', run: (g, p) => g.demand(p, 30),
  },
  biggerbox: {
    name: 'A Bigger Box', scene: 'A very small toaster in the middle of an enormous open box', cost: 3, target: 'product',
    joke: 'Customers feel they are getting more. They are. It is box.', desc: 'One product is 25% bigger, all run.', run: (g, p) => g.bigger(p, 0.25),
  },
  incinerator: {
    name: 'Document Retention', scene: 'A filing cabinet with flames in every drawer', cost: 1.5, can: (g) => g.s.skeletons >= 15,
    joke: 'We retained them until about four o\'clock.', desc: '−25% Skeleton risk.', run: (g) => g.skeletons(-25),
  },
  pizza: {
    name: 'Pizza Instead', scene: 'One pizza with forty hands reaching for it', cost: 1, can: (g) => g.s.morale < 80,
    joke: 'They had asked for a raise. It was discussed over the pizza.', desc: '+15 morale.', run: (g) => g.morale(15),
  },
  temps: {
    name: 'Temp Agency', scene: 'A vending machine with small office workers in the rows', cost: 1.5,
    joke: 'They start at nine. Nobody has said until when.', desc: '+50 headcount.', run: (g) => g.heads(50),
  },
  payrise: {
    name: 'A Bigger Payroll', scene: 'A safe with its door held shut by a small piece of tape', cost: 3,
    joke: 'Finance has found some room. It was behind Finance.', desc: 'You may have 4 more levels on the payroll.', run: (g) => { g.s.payrollExtra += 4; },
  },
  patentoffice: {
    name: 'Rush Job', scene: 'A rocket-powered delivery trolley with a product held on by one strap', cost: 2.5,
    joke: 'Testing was moved to after.', desc: 'One more release next quarter.', run: (g) => { g.s.moreReleases += 1; },
  },
};
/** Two different things for sale. */
export function rollExpenses(g, n = 2) {
  const pool = Object.keys(EXPENSES).filter((id) => { const x = EXPENSES[id]; return (x.can?.(g) ?? true) && (!x.target || g.targetsOf(x).length); });
  const out = [];
  while (out.length < n && pool.length) {
    const id = g.weightedPick(pool, (x) => EXPENSES[x].weight || 1);
    pool.splice(pool.indexOf(id), 1);
    out.push(id === 'playbook' ? { id, play: g.pick(PLAY_IDS) } : { id });
  }
  return out;
}
