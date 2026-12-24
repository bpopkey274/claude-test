// Moves ("actions" in code), Curveballs ("events" in code) and Perks. Every item has a `scene`: one plain
// sentence saying what its picture shows. How it is drawn lives in art/<style>/, looked up by id. Edit freely: the engine picks things up automatically.
// Money is in $M. Effects receive `g` (see engine.js helpers: spend, overhead, tempRevPct, growth, morale, rep, ...).
import { fmt } from './engine.js';
import { makeEmployee, cull, addStaff, ROSTER_SOFT_CAP, STATS, UNITS, UNIT_IDS, unitScore, contribution, slotCap, staffTotal, isOut, burnOut, dismissed } from './staff.js';

const pct = (p) => `${Math.round(p * 100)}%`;

const PREFIX = ['Hyper', 'Quantum', 'Synergi', 'Block', 'Neuro', 'Cloud', 'Omni', 'Meta', 'Flux', 'Zen', 'Vex', 'Lumi'];
const SUFFIX = ['ly', 'Labs', 'io', 'Corp', 'Works', 'Stack', 'Verse', 'Systems', 'ify', 'Dynamics'];
const VERTICAL = ['real estate', 'energy', 'consciousness', 'pet wellness', 'crypto', 'water', 'AI', 'space', 'mattress', 'longevity', 'logistics', 'social audio', 'kombucha', 'quantum dating'];
export function companyName(g) {
  return `${g.pick(PREFIX)}${g.pick(SUFFIX)}`;
}
export function vertical(g) {
  return g.pick(VERTICAL);
}

// ---------------------------------------------------------------------------
// MOVES: you draw a hand each quarter and play up to your action points.
// `joke` is the memo line (docs/voice.md); `desc` is the effect, plain and exact.
// ---------------------------------------------------------------------------
export const ACTIONS = {
  launch: {
    name: 'Launch a Product', scene: 'A rocket with a price tag still on it, leaving the launch pad slightly sideways', tag: 'Product', weight: 1.4,
    joke: 'It does one thing. We are still deciding which.',
    cost: () => 3,
    desc: (g) => `Expense ${fmt(g.costOf(3))}. ${pct(launchChance(g))} chance of +5% growth forever. Flop: −12 morale.`,
    play(g) {
      g.spend(3, 'Product launch');
      g.s.announced = true;
      const ok = g.consumeOverride() || g.chance(launchChance(g));
      if (ok) {
        g.growth(0.05);
        g.rep(4);
        g.log('The launch is a hit. +5% growth.', 'good');
      } else {
        g.morale(-12);
        g.log('The launch flops. Nobody wanted a smart fork.', 'bad');
      }
      g.cls.onLaunch?.(g, ok);
    },
  },
  marketing: {
    name: 'Marketing Blitz', scene: 'A billboard of your face, so large that it blocks the hospital', tag: 'PR', weight: 1.3,
    joke: 'The focus group asked to leave. We counted that as engagement.',
    cost: () => 1,
    desc: (g) => g.cls.vampire
      ? `Expense ${fmt(g.costOf(1))}. +8% revenue this quarter. Vampire Optics: −6 rep.`
      : `Expense ${fmt(g.costOf(1))}. +15% revenue this quarter, +5 rep.`,
    play(g) {
      g.spend(1, 'Marketing blitz');
      g.s.announced = true;
      if (g.cls.vampire) {
        g.tempRevPct(0.08, 'Marketing blitz');
        g.rep(-6);
        g.log('The ad campaign tests poorly. Focus groups describe you as "unblinking."', 'bad');
      } else {
        g.tempRevPct(0.15, 'Marketing blitz');
        g.rep(5);
        g.log('Billboards everywhere. Revenue bumps this quarter.', 'good');
      }
    },
  },
  headhunter: {
    name: 'Hire a Headhunter', scene: 'A hunter in a pith helmet aiming a butterfly net at an office worker', tag: 'People',
    joke: 'He does not take their résumé. He takes them.',
    cost: () => 1.5,
    cond: (g) => g.s.staff.length < ROSTER_SOFT_CAP,
    desc: (g) => `Expense ${fmt(g.costOf(1.5))}. A rare-or-better hire joins your bench right now (${g.cls.recruitOdds && g.cls.recruitOdds(g).legend === 0 ? 'never a legend: they\'ve heard about you' : '30% chance of a legend'}). Staff them next quarter.`,
    play(g) {
      g.spend(1.5, 'Headhunter fee');
      const legendOk = !(g.cls.recruitOdds && g.cls.recruitOdds(g).legend === 0);
      const e = makeEmployee(g, legendOk && g.chance(0.3) ? 'legend' : 'rare');
      addStaff(g, e);
      g.log(`The headhunter delivers ${e.name}${e.title ? `, "${e.title}"` : ''}. They're on the bench until next quarter.`, 'good');
    },
  },
  training: {
    name: 'Training Budget', scene: 'Grown adults in tiny school desks, all wearing lanyards', tag: 'People',
    joke: 'Two days, one workbook, a certificate for attending the certificate.',
    cost: () => 1,
    desc: (g) => `Expense ${fmt(g.costOf(1))}. Everyone currently staffed gets +1 to their department's main stat. Permanent.`,
    play(g) {
      g.spend(1, 'Training');
      let n = 0;
      g.s.staff.forEach((e) => {
        if (!e.unit) return;
        const k = UNITS[e.unit].primary;
        if (e.stats[k] < 10) { e.stats[k] += 1; n++; }
      });
      g.log(`A two-day workshop with lanyards. ${n} people got measurably better.`, 'good');
    },
  },
  layoffs: {
    name: 'Layoffs', scene: 'A row of office chairs, still spinning, with nobody in them', tag: 'People',
    joke: 'We are a family. This is a smaller family.',
    cond: (g) => g.s.staff.length > 3,
    desc: () => 'Lay off ~25% of staff at random (Lifers survive). Recurring costs −8%. −15 morale, −5 rep.',
    play(g) {
      const gone = cull(g, 0.25);
      g.costsPct(-0.08);
      dismissed(g, gone, 15, { layoff: true });
      g.rep(-5);
      g.log(`You announce a "realignment." Gone: ${gone.map((e) => e.name).join(', ')}. Slack goes very quiet.`, 'bad');
    },
  },
  prices: {
    name: 'Raise Prices', scene: 'A price tag so heavy that two people are carrying it', tag: 'Finance',
    joke: 'The product has not changed. The number has.',
    desc: () => 'Revenue +8% permanently. −8 rep, −1% growth (some customers churn).',
    play(g) {
      g.revPct(0.08);
      g.rep(-8);
      g.growth(-0.01);
      g.log('Prices up. Customers grumble but mostly stay.', 'info');
    },
  },
  offsite: {
    name: 'Team Offsite', scene: 'A trust fall with nobody standing behind it', tag: 'People',
    joke: 'Trust falls are mandatory. Catching is encouraged.',
    cost: () => 0.5,
    desc: (g) => `Expense ${fmt(g.costOf(0.5))}. +15 morale.`,
    play(g) {
      g.spend(0.5, 'Offsite in Tulum');
      g.morale(15);
      g.log('A ropes course and a drum circle. Morale up.', 'good');
    },
  },
  raise: {
    name: 'Raise a Round', scene: 'A very small CEO shaking hands with a very large bag of money', tag: 'Finance', weight: 0.8,
    joke: 'They love the vision. They have asked for most of it.',
    desc: (g) => `+${fmt(raiseAmount(g))} cash (not profit). Investors raise expectations: all future targets +6%.`,
    play(g) {
      const amt = raiseAmount(g);
      g.cash(amt);
      g.s.targetMult *= 1.06;
      g.log(`You close a round for ${fmt(amt)}. The term sheet has a lot of exclamation points.`, 'good');
    },
  },
  acquire: {
    name: 'Acquire a Startup', scene: 'A big fish in a tie politely swallowing a smaller fish in a hoodie', tag: 'Finance', weight: 0.8,
    joke: 'We bought it for the people. The people have left.',
    capital: () => 8,
    desc: (g) => `Pay ${fmt(g.costOf(8))} cash. Revenue +14%, recurring costs +8%, −8 morale.`,
    play(g) {
      const v = g.costOf(8);
      g.cash(-v);
      g.revPct(0.14);
      g.costsPct(0.08);
      g.morale(-8);
      g.log(`You acquire a startup for ${fmt(v)}. Their founders vest and immediately leave.`, 'info');
    },
  },
  corners: {
    name: 'Cut Corners', scene: 'A CEO with giant scissors cutting the corners off a building', tag: 'Ops',
    joke: 'The building is now round. It passed inspection by phone.',
    desc: () => 'Recurring costs −8%. +12% Skeleton risk (chance of a scandal each quarter).',
    play(g) {
      g.costsPct(-0.08);
      g.skeletons(12);
      g.log('Compliance is now "a mindset." Costs down. Something rattles in the closet.', 'info');
    },
  },
  lobby: {
    name: 'Lobby Congress', scene: 'A senator with a coin slot in the back of their suit', tag: 'Ops',
    joke: 'The senator found our argument moving, and moved it to his account.',
    cost: () => 1.5,
    desc: (g) => `Expense ${fmt(g.costOf(1.5))}. −15% Skeleton risk. −2 rep.`,
    play(g) {
      g.spend(1.5, 'Lobbying');
      g.skeletons(-15);
      g.rep(-2);
      g.log('Several senators now describe you as "a thought leader."', 'info');
    },
  },
  ai: {
    name: 'Announce an AI Strategy', scene: 'A toaster on a stage under a banner that says AI', tag: 'Product',
    joke: 'It is a toaster. It has opinions about the roadmap.',
    cost: () => 2,
    desc: (g) => `Expense ${fmt(g.costOf(2))}. 50%: +3% growth & +8 rep. 50%: nothing.`,
    play(g) {
      g.spend(2, 'AI strategy');
      g.s.announced = true;
      if (g.consumeOverride() || g.chance(0.5)) {
        g.growth(0.03);
        g.rep(8);
        g.log('Analysts are thrilled you said "agentic" 41 times.', 'good');
      } else {
        g.log('The AI strategy is a chatbot that apologizes. Nobody cares.', 'bad');
      }
    },
  },
  accounting: {
    name: 'Accounting Magic', scene: 'An accountant pulling a rabbit out of a spreadsheet', tag: 'Finance', weight: 0.9,
    joke: 'The revenue is real. The month is more of a suggestion.',
    desc: () => '+15% revenue booked this quarter. Next quarter it reverses (−18%). +8% Skeleton risk.',
    play(g) {
      const now = g.s.revenue * 0.15;
      g.tempRev(now, 'Accounting magic');
      g.s.deferredRevHit += g.s.revenue * 0.18;
      g.skeletons(8);
      g.log('Revenue "recognized early." The auditors are at lunch.', 'info');
    },
  },
  techdebt: {
    name: 'Pay Down Tech Debt', scene: 'An engineer mopping up a puddle of green code', tag: 'Ops',
    joke: 'Nobody knows what the old server did. It has stopped doing it.',
    cost: () => 2,
    desc: (g) => `Expense ${fmt(g.costOf(2))}. Recurring costs −6%, +6 morale.`,
    play(g) {
      g.spend(2, 'Tech debt');
      g.costsPct(-0.06);
      g.morale(6);
      g.log('You finally delete the 2014 codebase. Servers get cheaper.', 'good');
    },
  },
  expand: {
    name: 'Expand Internationally', scene: 'A globe covered in tiny flags, one of them on a single rented desk', tag: 'Product',
    joke: 'We are now in six countries. One of them is a desk.',
    cost: () => 4,
    desc: (g) => `Expense ${fmt(g.costOf(4))}. +4% growth forever, recurring costs +5%.`,
    play(g) {
      g.spend(4, 'International expansion');
      g.growth(0.04);
      g.costsPct(0.05);
      g.s.announced = true;
      g.log('You open offices in six countries. One of them is just a WeWork desk.', 'good');
    },
  },
  pingpong: {
    name: 'Culture Initiative', scene: 'A ping pong table where the meeting table used to be', tag: 'People', weight: 0.7,
    joke: 'Morale is measured in table tennis. The table is measured in square feet.',
    desc: () => '+$0.3M recurring costs. +10 morale.',
    play(g) {
      g.costs(0.3);
      g.morale(10);
      g.log('A ping pong table, kombucha on tap, and a Chief Vibes Officer.', 'good');
    },
  },
  // ---------------------------------------------------------- unit boosts (this quarter)
  hackathon: {
    name: 'Hackathon', scene: 'A tower of pizza boxes with a laptop on top', tag: 'Product',
    joke: '48 hours, 300 pizzas, one button.',
    desc: () => 'Product +15 this quarter (counts toward Intel). −5 morale.',
    play(g) { boost(g, 'product', 15); g.morale(-5); g.log('48 hours, 300 pizzas, one shippable feature.', 'good'); },
  },
  kickoff: {
    name: 'Sales Kickoff in Vegas', scene: 'A slot machine showing three handshakes', tag: 'Sales',
    joke: 'What happens in Vegas has been submitted for reimbursement.',
    cost: () => 0.8,
    desc: (g) => `Expense ${fmt(g.costOf(0.8))}. Sales +15 this quarter.`,
    play(g) { g.spend(0.8, 'Sales kickoff'); boost(g, 'sales', 15); g.log('The sales team comes back from Vegas fired up and hoarse.', 'good'); },
  },
  consultants: {
    name: 'Bring In Consultants', scene: 'Four identical people in vests stepping out of one briefcase', tag: 'Ops',
    joke: 'They borrowed your watch and billed you for the time.',
    cost: () => 1.5,
    desc: (g) => `Expense ${fmt(g.costOf(1.5))}. +18 to whichever department is furthest below its Intel target (or your weakest one).`,
    play(g) {
      g.spend(1.5, 'Consultants');
      const u = neediestUnit(g);
      boost(g, u, 18);
      g.log(`Consultants descend on ${UNITS[u].name} with a 200-slide deck. It helps, annoyingly.`, 'good');
    },
  },
  crunch: {
    name: 'Crunch Time', scene: 'A desk with a pillow, a toothbrush and a small fire', tag: 'People',
    joke: 'Sleep has been moved to the next sprint.',
    desc: () => 'Every department +8 this quarter. −15 morale. 20%: someone burns out and is out next quarter.',
    play(g) {
      Object.keys(UNITS).forEach((u) => boost(g, u, 8));
      g.morale(-15);
      const pool = g.s.staff.filter((e) => e.unit && !e.founder);
      if (pool.length && g.chance(0.2)) {
        const e = g.pick(pool);
        burnOut(g, e, `${e.name} burned out during crunch. Out next quarter.`);
      }
      g.log('Everyone sleeps under their desks. Output spikes.', 'info');
    },
  },
  // ---------------------------------------------------------- staff-targeting
  promote: {
    name: 'Promote From Within', scene: 'An employee holding a plaque that is bigger than they are', tag: 'People',
    joke: 'Same desk, longer signature.',
    cond: (g) => !!bestStaffed(g),
    desc: (g) => { const e = bestStaffed(g); return `${e ? e.name : 'Your best staffed person'} gets +2 to their department's main stat and +25% salary. +5 morale.`; },
    play(g) {
      const e = bestStaffed(g);
      const k = UNITS[e.unit].primary;
      e.stats[k] = Math.min(10, e.stats[k] + 2);
      e.salary = Math.round(e.salary * 1.25 * 100) / 100;
      g.morale(5);
      g.log(`${e.name} gets a promotion and a new title nobody understands.`, 'good');
    },
  },
  review: {
    name: 'Performance Reviews', scene: 'A line of nervous employees being graded like eggs', tag: 'People',
    joke: 'Everyone met expectations. One person met them in person.',
    cond: (g) => g.s.staff.filter((e) => !e.founder).length > 3,
    desc: () => 'Fire your weakest contributor (no severance). Everyone else gets +1 to their department\'s main stat. −4 morale.',
    play(g) {
      const pool = g.s.staff.filter((e) => !e.founder && e.trait !== 'loyal');
      const worst = pool.reduce((a, b) => (contribution(g, b, b.unit || 'ops') < contribution(g, a, a.unit || 'ops') ? b : a));
      g.s.staff = g.s.staff.filter((e) => e !== worst);
      g.s.staff.forEach((e) => { if (e.unit && !e.founder) { const k = UNITS[e.unit].primary; e.stats[k] = Math.min(10, e.stats[k] + 1); } });
      dismissed(g, [worst], 4);
      g.log(`${worst.name} is "managed out." Everyone else suddenly answers emails at 11pm.`, 'info');
    },
  },
  handcuffs: {
    name: 'Golden Handcuffs', scene: 'A pair of gold handcuffs in a velvet gift box', tag: 'People',
    joke: 'They are gold. They are still handcuffs.',
    cost: () => 1,
    desc: (g) => `Expense ${fmt(g.costOf(1))}. Nobody can quit or be poached for the next 3 quarters (this one included).`,
    play(g) { g.spend(1, 'Retention grants'); g.s.handcuffsUntil = g.s.quarter + 2; g.log('Retention grants vest in 3 quarters. Nobody is going anywhere.', 'good'); },
  },
  poach: {
    name: 'Poach a Rival\'s Star', scene: 'A star employee being lifted off a rival rooftop by a claw machine', tag: 'People', weight: 0.7,
    joke: 'We did not steal anyone. We described a chair.',
    capital: () => 3,
    cond: (g) => !(g.cls.recruitOdds && g.cls.recruitOdds(g).legend === 0),
    desc: (g) => `Pay ${fmt(g.costOf(3))} cash. A legendary hire (if any are left) joins your bench now. The rival stumbles: +1% growth.`,
    play(g) {
      g.cash(-g.costOf(3));
      const e = makeEmployee(g, 'legend');
      addStaff(g, e);
      g.growth(0.01);
      g.log(`You poach ${e.name}${e.title ? `, "${e.title}"` : ''}. Their old boss posts a vague quote about loyalty.`, 'good');
    },
  },
  acquihire: {
    name: 'Acquihire', scene: 'Three developers in a shopping cart, holding their own laptops', tag: 'People', weight: 0.7,
    joke: 'Their product had one user. He starts Monday.',
    capital: () => 4,
    desc: (g) => `Pay ${fmt(g.costOf(4))} cash. A failing startup's 3 best people join your bench (rare hires).`,
    play(g) {
      g.cash(-g.costOf(4));
      const names = [];
      for (let i = 0; i < 3; i++) { const e = makeEmployee(g, 'rare'); addStaff(g, e); names.push(e.name); }
      g.log(`Acquihired ${names.join(', ')}. Their product is shut down the same afternoon.`, 'good');
    },
  },
  // ---------------------------------------------------------- delayed payoffs and push-your-luck
  moonshot: {
    name: 'Moonshot Bet', scene: 'A cannon aimed at the moon, with an invoice taped to it', tag: 'Product',
    joke: 'The plan is a drawing of the moon and an arrow.',
    cost: () => 3,
    desc: (g) => `Expense ${fmt(g.costOf(3))} now. In 2 quarters: 40% chance of +$14M revenue that quarter.`,
    play(g) { g.spend(3, 'Moonshot'); g.schedule('moonshot', 2); g.s.announced = true; g.log('You fund a moonshot. The team asks what it is. You say "yes."', 'info'); },
  },
  partnership: {
    name: 'Strategic Partnership', scene: 'A handshake where one of the hands is a claw', tag: 'Sales',
    joke: 'Our values align on paper. It is their paper.',
    desc: () => '+8% revenue this quarter AND next quarter. −3 rep.',
    play(g) { g.tempRevPct(0.08, 'Partnership'); g.schedule('partnership', 1); g.rep(-3); g.log('You partner with a company your employees have protested.', 'info'); },
  },
  guidance: {
    name: 'Lower Guidance', scene: 'A CEO at a microphone lowering a limbo bar', tag: 'Finance',
    joke: 'If we lower the bar now, we can be seen stepping over it.',
    desc: () => 'This quarter\'s Target −15%. Next quarter\'s Target +10%.',
    play(g) { g.s.targetAdj = (g.s.targetAdj || 0) - 0.15; g.s.nextTargetAdj = (g.s.nextTargetAdj || 0) + 0.1; g.log('On the earnings call you say "headwinds" eleven times. Analysts lower expectations.', 'info'); },
  },
  buyback: {
    name: 'Stock Buyback', scene: 'A CEO buying a pie from himself', tag: 'Finance', weight: 0.6,
    joke: 'We looked at every company in the market and found one we liked.',
    cond: (g) => g.s.cash >= 8,
    desc: () => 'Spend $5M cash for +7.5 score.',
    play(g) { g.cash(-5); g.s.bonusScore = (g.s.bonusScore || 0) + 7.5; g.log('You buy back stock. Your own shares go up. What a coincidence.', 'good'); },
  },
  skunkworks: {
    name: 'Skunkworks', scene: 'A skunk in a lab coat behind a door marked Do Not Ask', tag: 'Product', weight: 0.7,
    joke: 'The team is secret. The smell is not.',
    cond: (g) => g.s.slots.product < slotCap(g, 'product'),
    desc: () => 'Open a free extra Product seat, permanently.',
    play(g) { g.s.slots.product += 1; g.log('A secret team in the basement. Product gets another seat.', 'good'); },
  },
  // ---------------------------------------------------------- class signature cards
  pk_party: {
    cls: 'pivot', name: 'Launch Party', scene: 'An ice sculpture of your face, melting on the canapes', tag: 'Hype',
    joke: 'The ice sculpture is of you. It lasted longer than the product.',
    cost: () => 1.5,
    desc: (g) => `Expense ${fmt(g.costOf(1.5))}. +20 Hype, Sales +12 this quarter.`,
    play(g) { g.spend(1.5, 'Launch party'); g.meter(20); boost(g, 'sales', 12); g.s.announced = true; g.log('Celebrities, a DJ, and an ice sculpture of your face. By midnight it looks like someone else.', 'class'); },
  },
  pk_ted: {
    cls: 'pivot', name: 'TED Talk', scene: 'A turtleneck on a red circle of carpet, applauded by everyone', tag: 'Hype',
    joke: '18 minutes, one turtleneck, no numbers.',
    desc: () => '+15 Hype, +5 rep. Whistleblower odds go up by 3 points.',
    play(g) { g.meter(15); g.rep(5); g.s.c.whistle += 3; g.log('18 minutes, one turtleneck, zero numbers. Standing ovation.', 'class'); },
  },
  pk_stage: {
    cls: 'pivot', name: 'Staged Demo', scene: 'A shiny gadget on stage with a person visibly crouched inside it', tag: 'Hype', weight: 1.2,
    joke: 'The product works as long as Kyle can breathe in there.',
    desc: () => '+18% revenue this quarter. Whistleblower odds double.',
    play(g) { g.tempRevPct(0.18, 'Staged demo deals'); g.s.c.whistle *= 2; g.log('The demo is a guy behind a curtain. Customers sign anyway.', 'class'); },
  },
  em_keynote: {
    cls: 'emperor', name: '"One More Thing"', scene: 'A cloth over a small table, and a crowd fainting at the cloth', tag: 'Vision',
    joke: 'You pause. The pause gets its own applause.',
    desc: () => 'Product +20 this quarter, +10 Brand Loyalty.',
    play(g) { boost(g, 'product', 20); g.meter(10); g.s.announced = true; g.log('You pause. "One more thing." The crowd loses its mind.', 'class'); },
  },
  em_purge: {
    cls: 'emperor', name: 'Purge the Doubters', scene: 'A broom in a crown sweeping two employees out of a door', tag: 'Vision',
    joke: 'They had doubts. Now they have boxes.',
    cond: (g) => g.s.staff.filter((e) => !e.founder).length > 3,
    desc: () => 'Fire your 2 weakest people (no severance). +1 Institutional Trust, a hostile director resigns. −8 morale.',
    play(g) {
      const pool = g.s.staff.filter((e) => !e.founder && e.trait !== 'loyal').sort((a, b) => staffTotal(a) - staffTotal(b)).slice(0, 2);
      g.s.staff = g.s.staff.filter((e) => !pool.includes(e));
      g.s.c.trust = Math.min(10, g.s.c.trust + 1);
      g.s.c.hostile = Math.max(0, g.s.c.hostile - 1);
      dismissed(g, pool, 8);
      g.log(`${pool.map((e) => e.name).join(' and ')} are gone. The board appreciates "decisiveness."`, 'class');
    },
  },
  em_memo: {
    cls: 'emperor', name: 'The Founder\'s Memo', scene: 'A scroll that starts at a podium and ends in the car park', tag: 'Vision',
    joke: '14 pages on what we believe. We believe in shorter memos.',
    desc: () => 'Everyone gets +1 Integrity and +1 Creativity. −6 morale.',
    play(g) { g.s.staff.forEach((e) => { if (!e.founder) { e.stats.int = Math.min(10, e.stats.int + 1); e.stats.cre = Math.min(10, e.stats.cre + 1); } }); g.morale(-6); g.log('Your 14-page memo on "what we believe" circulates. People quote it. Nervously.', 'class'); },
  },
  tk_rocket: {
    cls: 'technoking', name: 'Launch a Rocket', scene: 'A rocket doing a somersault over a crowd of phones', tag: 'Chaos',
    joke: 'It either lands or it teaches.',
    cost: () => 3,
    desc: (g) => `Expense ${fmt(g.costOf(3))}. 55%: +20% revenue this quarter, +10 rep. 45%: it explodes, −8 rep, +10 Heat.`,
    play(g) {
      g.spend(3, 'Rocket');
      g.s.announced = true;
      if (g.chance(0.55)) { g.tempRevPct(0.2, 'Rocket hype'); g.rep(10); g.log('The rocket lands itself. The internet loses its mind.', 'good'); }
      else { g.rep(-8); g.meter(10); g.log('"Rapid unscheduled disassembly." You call it a success anyway.', 'bad'); }
    },
  },
  tk_factory: {
    cls: 'technoking', name: 'Sleep at the Factory', scene: 'A sleeping bag on a conveyor belt, moving', tag: 'Chaos',
    joke: 'You sleep on the factory floor. The floor was in use.',
    desc: () => 'Ops and Product +15 this quarter. Everyone gets +1 Grind. −10 morale.',
    play(g) { boost(g, 'ops', 15); boost(g, 'product', 15); g.s.staff.forEach((e) => { e.stats.gri = Math.min(10, e.stats.gri + 1); }); g.morale(-10); g.log('You sleep on the factory floor. So does everyone else, involuntarily.', 'class'); },
  },
  tk_coin: {
    cls: 'technoking', name: 'Pump a Meme Coin', scene: 'A dog on a gold coin, and a chart behind it that only goes up so far', tag: 'Chaos',
    joke: 'It is backed by a dog. The dog has sold.',
    desc: () => '50%: +$6M revenue this quarter. 50%: +20 Heat.',
    play(g) { g.s.announced = true; if (g.chance(0.5)) { g.tempRev(6, 'Meme coin'); g.log('The dog coin moons. You are a genius again.', 'good'); } else { g.meter(20); g.log('The dog coin rugs. The SEC sends a letter with a lot of footnotes.', 'bad'); } },
  },
  pa_fellowship: {
    cls: 'patriarch', name: 'Fund a Fellowship', scene: 'A teenager swapping a diploma for a lanyard', tag: 'Shadow',
    joke: 'We pay them to leave college. They are not told what they have joined.',
    cost: () => 1.5,
    desc: (g) => `Expense ${fmt(g.costOf(1.5))}. A brilliant young "Fellow" (rare, Lifer) joins your bench. +5 Influence.`,
    play(g) {
      g.spend(1.5, 'Fellowship');
      const e = makeEmployee(g, 'rare');
      e.trait = 'loyal';
      e.title = 'Fellow';
      addStaff(g, e);
      g.meter(5);
      g.log(`${e.name} drops out of college to join you as a Fellow. They will never leave.`, 'class');
    },
  },
  pa_dinner: {
    cls: 'patriarch', name: 'A Quiet Dinner', scene: 'A long candlelit table where every guest has a black bar over their eyes', tag: 'Shadow',
    joke: 'Nobody else was at the dinner. They send their regards.',
    desc: () => '+15 Influence, Legal +12 this quarter.',
    play(g) { g.meter(15); boost(g, 'legal', 12); g.log('A dinner with a senator, a judge and a podcast host. No photos.', 'class'); },
  },
  pa_bunker: {
    cls: 'patriarch', name: 'Bunker Retreat', scene: 'A bunker door in a green hill, with a welcome mat', tag: 'Shadow',
    joke: 'Team bonding, two miles down. The door opens on Monday.',
    desc: () => '+12 morale, −4 rep.',
    play(g) { g.morale(12); g.rep(-4); g.log('An offsite in your New Zealand bunker. The team bonds. The press finds out.', 'class'); },
  },
};

// ---------------------------------------------------------------------------
// helpers for unit-boosting cards
// ---------------------------------------------------------------------------
function boost(g, unitId, n) {
  g.s.unitBonus = g.s.unitBonus || {};
  g.s.unitBonus[unitId] = (g.s.unitBonus[unitId] || 0) + n;
}
/** The unit furthest below its intel target, or the weakest unit if there is no intel. */
function neediestUnit(g) {
  const gaps = (g.s.forecasts || []).map((f) => ({ u: f.unit, gap: f.need - unitScore(g, f.unit) })).filter((x) => x.gap > 0);
  if (gaps.length) return gaps.reduce((a, b) => (b.gap > a.gap ? b : a)).u;
  return weakestUnit(g);
}
const weakestUnit = (g) => UNIT_IDS.reduce((a, b) => (unitScore(g, b) < unitScore(g, a) ? b : a));
function bestStaffed(g) {
  const pool = g.s.staff.filter((e) => e.unit && !e.founder && !isOut(g, e));
  if (!pool.length) return null;
  return pool.reduce((a, b) => (contribution(g, b) > contribution(g, a) ? b : a));
}

// ---------------------------------------------------------------------------
// PENDING: delayed effects scheduled with g.schedule(id, quarters). They fire at the start of the due quarter.
// ---------------------------------------------------------------------------
export const PENDING = {
  moonshot(g) {
    if (g.chance(0.4)) { g.tempRev(14, 'Moonshot pays off'); g.log('The moonshot lands. +$14M this quarter. You say you always knew. There is footage of you not knowing.', 'good'); }
    else g.log('The moonshot quietly becomes a "learning."', 'bad');
  },
  partnership(g) {
    g.tempRevPct(0.08, 'Partnership (year 2)');
    g.log('The partnership pays out again this quarter.', 'good');
  },
};

function starEmployee(g) {
  const pool = g.s.staff.filter((e) => e.rarity !== 'common' && e.trait !== 'loyal');
  if (!pool.length) return null;
  const tot = (e) => STATS.reduce((a, k) => a + e.stats[k], 0);
  return pool.reduce((a, b) => (tot(a) >= tot(b) ? a : b));
}

function launchChance(g) {
  return Math.min(0.95, 0.55 + (g.cls.launchBonus || 0) + (g.s.rep - 50) / 400);
}
function raiseAmount(g) {
  return Math.round((6 + g.s.revenue * 0.6) * (0.5 + g.s.rep / 100) * 10) / 10;
}

// ---------------------------------------------------------------------------
// CURVEBALLS: one per quarter. `cond` hides a choice/event, `cost` greys out a choice you can't afford.
// tags: 'rookie' events are skipped by The Legacy Emperor's Institutional Memory.
// ---------------------------------------------------------------------------
export const EVENTS = [
  {
    id: 'downturn', scene: 'A bear in a three-piece suit sitting at your desk', title: 'Market Downturn', tags: ['market'],
    text: 'A bear in a three-piece suit is sitting at your desk. He has moved your family photos.',
    choices: [
      { label: 'Offer him your chair', desc: 'Revenue −8%.', effect: (g) => g.revPct(-0.08) },
      { label: 'Hibernate', desc: 'Revenue −4%, recurring costs −5%, −10 morale.', effect: (g) => { g.revPct(-0.04); g.costsPct(-0.05); g.morale(-10); } },
      {
        label: 'Buy whatever the bear is selling', desc: 'Spend $3M. 70%: +4% growth. 30%: revenue −5%.',
        cond: (g) => g.cls.contrarian, cost: 3,
        effect: (g) => {
          g.spend(3, 'Counter-cyclical bet');
          if (g.chance(0.7)) { g.growth(0.04); g.log('The bear was right. He has sent you a card.', 'good'); }
          else { g.revPct(-0.05); g.log('You were early, which is the same as wrong. The bear keeps the desk.', 'bad'); }
        },
      },
    ],
  },
  {
    id: 'clone', scene: 'A cat in your exact outfit, presenting your slides', title: 'A Competitor Clones You', tags: ['market'],
    text: 'The rival CEO is a copycat. He is an actual cat. He is wearing your exact outfit and is on slide nine of your deck.',
    choices: [
      { label: 'Knock his prices off the table', desc: 'Revenue −6%, +5 rep.', effect: (g) => { g.revPct(-0.06); g.rep(5); } },
      { label: 'Serve him papers', desc: 'Spend $2M. 50%: revenue +6%. 50%: nothing.', cost: 2, effect: (g) => { g.spend(2, 'Lawsuit'); if (g.chance(0.5)) { g.revPct(0.06); g.log('You win. He has been told to stay on his side of the market.', 'good'); } else g.log('The judge is a cat person.', 'bad'); } },
      { label: 'Pretend you own a dog', desc: '−1.5% growth.', effect: (g) => g.growth(-0.015) },
    ],
  },
  {
    id: 'viral', scene: 'A phone with little legs doing a dance on a desk', title: 'You Went Viral', tags: ['opportunity'],
    text: 'Your product has learned to dance. 40 million people have watched it. None of them can say what it does.',
    choices: [
      { label: 'Give the dance a budget', desc: 'Spend $1M. +18% revenue this quarter, +6 rep.', cost: 1, effect: (g) => { g.spend(1, 'Viral campaign'); g.tempRevPct(0.18, 'Viral moment'); g.rep(6); g.s.announced = true; } },
      { label: 'Let it dance', desc: '+7% revenue this quarter.', effect: (g) => g.tempRevPct(0.07, 'Viral moment') },
    ],
  },
  {
    id: 'poach', scene: "Your best employee simmering in a chef's pot, still typing on a laptop", title: 'Your Star Is Being Poached', tags: ['people'],
    cond: (g) => !!starEmployee(g),
    text: (g) => `${starEmployee(g).name} is in a competitor's pot, simmering. They are still answering email. They say the water is lovely.`,
    choices: [
      { label: 'Turn up the money', desc: 'Their salary goes up 60%.', effect: (g) => { const e = starEmployee(g); e.salary = Math.round(e.salary * 1.6 * 100) / 100; g.log(`${e.name} stays, now with a much nicer car.`, 'info'); } },
      { label: 'Let them cook', desc: 'They leave. −5 morale.', effect: (g) => { const e = starEmployee(g); g.s.staff = g.s.staff.filter((x) => x !== e); g.morale(-5); g.log(`${e.name} leaves for the competitor.`, 'bad'); } },
      { label: 'Mention that we are a family', desc: '50%: they stay for free. 50%: they leave and post about it (−6 rep).', effect: (g) => { const e = starEmployee(g); if (g.chance(0.5)) g.log(`${e.name} stays. "For the mission."`, 'good'); else { g.s.staff = g.s.staff.filter((x) => x !== e); g.rep(-6); g.log(`${e.name} leaves and writes a 40-tweet thread about it.`, 'bad'); } } },
    ],
  },
  {
    id: 'talent_show', scene: 'A microphone on a stand with a very long line of raised hands', title: 'All-Hands Q&A Goes Off Script', tags: ['people'],
    text: 'Question one, live, in front of everyone: why did executive bonuses go up the week the snacks went away? There are 212 hands behind it.',
    choices: [
      { label: 'Pass the microphone to someone likeable', desc: 'Best Charm on staff ≥7: +10 morale. Otherwise −10 morale.', effect: (g) => { const top = Math.max(0, ...g.s.staff.map((e) => e.stats.cha)); if (top >= 7) { g.morale(10); g.log('They say nothing for four minutes, warmly. Standing ovation.', 'good'); } else { g.morale(-10); g.log('Nobody on staff can talk their way out of it.', 'bad'); } } },
      { label: 'Reinstate the pretzels', desc: '+$0.3M recurring costs, +6 morale.', effect: (g) => { g.costs(0.3); g.morale(6); } },
    ],
  },
  {
    id: 'glassdoor', scene: 'A glass door covered in one-star stickers', title: 'Glassdoor Exposé', tags: ['press', 'people'],
    text: 'The front door is covered in one-star stickers. One review calls the culture "a hostage situation with snacks." It is the most helpful review.',
    choices: [
      { label: 'Apologize from behind the glass', desc: '−6 rep, +6 morale.', effect: (g) => { g.rep(-6); g.morale(6); } },
      { label: 'Leave ourselves five stars', desc: '+10% Skeleton risk.', effect: (g) => g.skeletons(10) },
      { label: 'Buy back the stars', desc: '+$0.8M recurring costs, +15 morale.', effect: (g) => { g.costs(0.8); g.morale(15); } },
    ],
  },
  {
    id: 'regulator', scene: 'A large magnifying glass with an eye in it, looking in through the office window', title: 'Regulators Come Knocking', tags: ['regulatory'],
    text: 'A very large magnifying glass has appeared at the window. There is an eye in it. The eye has a few questions.',
    choices: [
      { label: 'Draw the blinds and pay', desc: 'Spend $2.5M.', cost: 2.5, effect: (g) => g.spend(2.5, 'Settlement') },
      { label: 'Stare back', desc: '50%: nothing happens. 50%: $6M fine and −10 rep.', effect: (g) => { if (g.chance(0.5)) g.log('The eye blinks first. The case is dropped.', 'good'); else { g.overhead(6, 'Regulatory fine'); g.rep(-10); g.log('You blink. It is a $6M blink, and it is on television.', 'bad'); } } },
    ],
  },
  {
    id: 'union', scene: 'A picket line of forklifts holding signs', title: 'Unionization Drive', tags: ['people'],
    text: 'The forklifts are on strike. They have signs. The signs are very well made, which is the first anyone has heard of the design team.',
    choices: [
      { label: "Shake the forklift's fork", desc: 'Recurring costs +5%, +20 morale, +5 rep.', effect: (g) => { g.costsPct(0.05); g.morale(20); g.rep(5); } },
      { label: 'Hire someone who used to be a wall', desc: 'Spend $1M. −15 morale, −10 rep.', cost: 1, effect: (g) => { g.spend(1, 'Union busting consultants'); g.morale(-15); g.rep(-10); } },
    ],
  },
  {
    id: 'whale', scene: 'A whale wedged into a meeting room, wearing a tie', title: 'Enterprise Whale', tags: ['opportunity'],
    text: 'A whale is wedged into the small meeting room. He needs 300 features and a bigger door.',
    choices: [
      { label: 'Remove the wall and sign', desc: '+25% revenue this quarter, −10 morale, −1% growth.', effect: (g) => { g.tempRevPct(0.25, 'Enterprise deal'); g.morale(-10); g.growth(-0.01); } },
      { label: 'Return him to the sea', desc: '+5 morale.', effect: (g) => g.morale(5) },
    ],
  },
  {
    id: 'breach', scene: 'A server leaking into a bucket labelled Cloud', title: 'Data Breach', tags: ['press'],
    text: 'A server is leaking. Facilities has put a bucket under it. The bucket is labelled "Cloud".',
    choices: [
      { label: 'Tell the customers what was in the bucket', desc: 'Spend $1.5M, −8 rep.', cost: 1.5, effect: (g) => { g.spend(1.5, 'Breach response'); g.rep(-8); } },
      { label: 'Get a bigger bucket', desc: '+18% Skeleton risk.', effect: (g) => g.skeletons(18) },
    ],
  },
  {
    id: 'activist', scene: 'A shark in a suit dripping on the boardroom carpet', title: 'Activist Investor', tags: ['market'],
    text: 'A shark in a suit is dripping on the boardroom carpet. He owns 6% of the company and has notes.',
    choices: [
      { label: 'Give him a seat and a towel', desc: 'All future Targets −5%, −10 morale.', effect: (g) => { g.s.targetMult *= 0.95; g.morale(-10); } },
      { label: 'Fill the boardroom with jellyfish', desc: 'Spend $2M. Nothing else changes.', cost: 2, effect: (g) => g.spend(2, 'Poison pill lawyers') },
      { label: 'Buy him a different ocean', desc: 'Pay $6M cash (not profit).', cond: (g) => g.s.cash >= 6, effect: (g) => g.cash(-6) },
    ],
  },
  {
    id: 'celebrity', scene: 'A film star in sunglasses holding a keyboard upside down', title: 'Celebrity Endorsement', tags: ['opportunity'],
    text: 'A film star would like to be your Chief Creative Officer. They are holding the keyboard upside down and getting better results.',
    choices: [
      { label: 'Do not correct the keyboard', desc: 'Spend $2M. +12 rep, +2% growth.', cost: 2, effect: (g) => { g.spend(2, 'Celebrity deal'); g.rep(12); g.growth(0.02); g.s.announced = true; } },
      { label: 'Say you loved the second film', desc: 'Nothing happens.', effect: () => {} },
    ],
  },
  {
    id: 'nft', scene: 'A framed picture of a monkey with a price tag that has been crossed out four times', title: 'Your Intern Suggests NFTs', tags: ['rookie'],
    text: 'The intern has a picture of a monkey. It was worth $4M on Tuesday. It is now Wednesday.',
    choices: [
      { label: 'Buy the monkey', desc: 'Spend $2M. 25%: +$8M revenue this quarter. 75%: −10 rep.', cost: 2, effect: (g) => { g.spend(2, 'NFT drop'); if (g.chance(0.25)) g.tempRev(8, 'NFT mania'); else { g.rep(-10); g.log('The monkey is worth $4. The intern has been promoted to monkey.', 'bad'); } } },
      { label: 'Let the intern keep the monkey', desc: '−3 morale.', effect: (g) => g.morale(-3) },
    ],
  },
  {
    id: 'metaverse', scene: 'An executive in a headset shaking hands with a potted plant', title: 'Pivot to the Metaverse?', tags: ['rookie'],
    text: 'A consultant in a headset is shaking hands with a potted plant. He says the meeting is going very well.',
    choices: [
      { label: 'Join the meeting', desc: 'Spend $3M. No other effect.', cost: 3, effect: (g) => { g.spend(3, 'Virtual HQ'); g.log('Three people attend. Two of them work here. The third is the plant.', 'bad'); } },
      { label: 'Water the plant', desc: 'Nothing happens.', effect: () => {} },
    ],
  },
  {
    id: 'supply', scene: 'An enormous chain with one missing link', title: 'Supply Chain Crisis', tags: ['market'],
    text: 'We depend on an enormous chain. One link is missing. The link is on vacation.',
    choices: [
      { label: 'Hold the chain together by hand', desc: 'Spend $2M this quarter.', effect: (g) => g.overhead(2, 'Supply chain') },
      { label: 'Let the customers hold it', desc: 'Revenue +3%, −8 rep.', effect: (g) => { g.revPct(0.03); g.rep(-8); } },
    ],
  },
  {
    id: 'grant', scene: 'A fire hose spraying banknotes at a person with an umbrella held upside down', title: 'Government Subsidy', tags: ['opportunity'],
    text: 'The government is spraying money at anyone with "innovation" in their mission statement. We have added it. Twice.',
    choices: [
      { label: 'Stand in the spray', desc: '+$3M revenue this quarter.', effect: (g) => g.tempRev(3, 'Subsidy') },
      { label: 'Stand in the spray and wave', desc: '+$3M revenue this quarter, +4 rep, +5% Skeleton risk.', effect: (g) => { g.tempRev(3, 'Subsidy'); g.rep(4); g.skeletons(5); } },
    ],
  },
  {
    id: 'rto', scene: 'An office building with arms, dragging a sofa and the person on it back inside', title: 'Return-to-Office Debate', tags: ['people'],
    text: 'The office has grown arms. It is dragging people back in, some of them still on their sofas.',
    choices: [
      { label: 'Let the building have them', desc: '−15 morale, recurring costs −4%.', effect: (g) => { g.morale(-15); g.costsPct(-0.04); } },
      { label: 'Rent the building to someone it likes', desc: '+10 morale, +$1.5M revenue this quarter.', effect: (g) => { g.morale(10); g.tempRev(1.5, 'Office sublet'); } },
    ],
  },
  {
    id: 'rat', scene: 'A rat in a navy suit and red tie', title: 'Rat in the Company', tags: ['people'],
    cond: (g) => g.s.staff.length < ROSTER_SOFT_CAP && !g.s.staff.some((e) => e.look.species === 'rat'),
    text: 'Someone has been leaking secrets. Security checked the vents. He has a badge, a corner office and a 4.8 performance rating.',
    choices: [
      { label: 'Escort him out', desc: 'Spend $1M. −10% Skeleton risk.', cost: 1, effect: (g) => { g.spend(1, 'Vent security'); g.skeletons(-10); } },
      { label: 'Promote him', desc: 'He joins your bench: a rare hire with the Snake Quirk.', effect: (g) => {
        const e = makeEmployee(g, 'rare', { name: 'Whiskers', title: 'VP, Ventilation', trait: 'snake', look: { species: 'rat', shirt: 'navy' } });
        addStaff(g, e);
        g.log('Whiskers has accepted the role. He was already in the room.', 'info');
      } },
      { label: 'Put out some cheese', desc: '50%: −15% Skeleton risk. 50%: −8 morale.', effect: (g) => {
        if (g.chance(0.5)) { g.skeletons(-15); g.log('He took the cheese and signed the statement.', 'good'); } else { g.morale(-8); g.log('He brought friends. They have formed a committee.', 'bad'); }
      } },
    ],
  },
  {
    id: 'elephant', scene: 'An elephant in a suit holding meeting notes', title: 'The Elephant in the Room', tags: ['people'],
    text: 'He has been in every meeting since March. Nobody has said anything. He has the notes.',
    choices: [
      { label: 'Address him directly', desc: '−8 morale, −15% Skeleton risk.', effect: (g) => { g.morale(-8); g.skeletons(-15); } },
      { label: 'Book a larger room', desc: 'Spend $1.5M. +5 morale.', cost: 1.5, effect: (g) => { g.spend(1.5, 'A larger room'); g.morale(5); } },
      { label: 'Continue the meeting', desc: '+10% Skeleton risk.', effect: (g) => g.skeletons(10) },
    ],
  },
  {
    id: 'cow', scene: 'A cow in pearls standing on a pile of money in a boardroom', title: 'The Cash Cow', tags: ['opportunity'],
    text: 'She accounts for 60% of revenue. She would like to discuss her future.',
    choices: [
      { label: 'Milk her', desc: '+20% revenue this quarter, −2% growth.', effect: (g) => { g.tempRevPct(0.2, 'The Cash Cow'); g.growth(-0.02); } },
      { label: 'Let her graze', desc: '+1.5% growth.', effect: (g) => g.growth(0.015) },
    ],
  },
  {
    id: 'ducks', scene: 'Six ducks in ties, in a perfect line, outside your office', title: 'Your Ducks Are in a Row', tags: ['opportunity'],
    text: 'It took eleven months. They are looking at you. Nobody planned for what happens next.',
    choices: [
      { label: 'Give them a department', desc: 'Your weakest department gets +15 this quarter.', effect: (g) => { const u = weakestUnit(g); boost(g, u, 15); g.log(`The ducks now run ${UNITS[u].name}. They have cancelled every meeting that isn't in a line.`, 'good'); } },
      { label: 'Ask them to break into pairs', desc: '+8 morale. The row is gone.', effect: (g) => { g.morale(8); g.log('Three pairs. One of the pairs is not speaking.', 'info'); } },
    ],
  },
];

export const SCANDAL_EVENT = {
  id: 'scandal', scene: 'A closet bursting open, and skeletons in lanyards walking out', title: 'The Skeletons Come Out', tags: ['press'],
  text: 'The closet has burst open. The skeletons have lanyards and a spokesperson. The spokesperson is very good.',
  choices: [
    { label: 'Point at the CFO', desc: '−15 rep, −15 morale, spend $2M.', effect: (g) => { g.rep(-15); g.morale(-15); g.overhead(2, 'Scandal fallout'); } },
    { label: 'Tour the country being sorry', desc: '−10 rep, spend $4M, revenue −5%.', effect: (g) => { g.rep(-10); g.overhead(4, 'Apology tour'); g.revPct(-0.05); } },
    { label: 'Say it was always a walk-in closet', desc: '50%: it blows over. 50%: −30 rep, revenue −10%.', effect: (g) => { if (g.chance(0.5)) g.log('A celebrity breakup takes over the news. The skeletons are asked to wait.', 'good'); else { g.rep(-30); g.revPct(-0.1); g.log('The skeletons had receipts. They had filed them.', 'bad'); } } },
  ],
};
