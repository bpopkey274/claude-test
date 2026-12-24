// Moves ("actions" in code), Curveballs ("events" in code) and Perks. Every item has a `scene`: one plain
// sentence saying what its picture shows. How it is drawn lives in art/<style>/, looked up by id. Edit freely: the engine picks things up automatically.
// Money is in $M. Effects receive `g` (see engine.js helpers: spend, overhead, tempRevPct, growth, morale, rep, ...).
import { fmt } from './engine.js';
import { makeEmployee, cull, addStaff, ROSTER_SOFT_CAP, STATS, UNITS, UNIT_IDS, unitScore, contribution, slotCap, staffTotal, isOut } from './staff.js';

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
// ---------------------------------------------------------------------------
export const ACTIONS = {
  launch: {
    name: 'Launch a Product', scene: 'A rocket with a price tag still on it, leaving the launch pad slightly sideways', tag: 'Product', weight: 1.4,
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
    cost: () => 1,
    desc: (g) => g.cls.vampire
      ? `Expense ${fmt(g.costOf(1))}. +8% revenue this quarter. Vampire Optics: your face in the ads costs −6 rep.`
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
    cond: (g) => g.s.staff.length > 3,
    desc: () => 'Lay off ~25% of staff at random (Lifers survive). Recurring costs −8%. −15 morale, −5 rep.',
    play(g) {
      const gone = cull(g, 0.25);
      g.costsPct(-0.08);
      g.morale(-15);
      g.rep(-5);
      g.log(`You announce a "realignment." Gone: ${gone.map((e) => e.name).join(', ')}. Slack goes very quiet.`, 'bad');
    },
  },
  prices: {
    name: 'Raise Prices', scene: 'A price tag so heavy that two people are carrying it', tag: 'Finance',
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
    cost: () => 0.5,
    desc: (g) => `Expense ${fmt(g.costOf(0.5))}. +15 morale. Trust falls are mandatory.`,
    play(g) {
      g.spend(0.5, 'Offsite in Tulum');
      g.morale(15);
      g.log('A ropes course and a drum circle. Morale up.', 'good');
    },
  },
  raise: {
    name: 'Raise a Round', scene: 'A very small CEO shaking hands with a very large bag of money', tag: 'Finance', weight: 0.8,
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
    desc: () => 'Recurring costs −8%. +12% Skeleton risk (chance of a scandal each quarter).',
    play(g) {
      g.costsPct(-0.08);
      g.skeletons(12);
      g.log('Compliance is now "a mindset." Costs down. Something rattles in the closet.', 'info');
    },
  },
  lobby: {
    name: 'Lobby Congress', scene: 'A senator with a coin slot in the back of their suit', tag: 'Ops',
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
    cost: () => 2,
    desc: (g) => `Expense ${fmt(g.costOf(2))}. 50%: +3% growth & +8 rep. 50%: it\'s a chatbot that says sorry a lot.`,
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
    cost: () => 2,
    desc: (g) => `Expense ${fmt(g.costOf(2))}. Recurring costs −6%, +6 morale. Engineers weep with joy.`,
    play(g) {
      g.spend(2, 'Tech debt');
      g.costsPct(-0.06);
      g.morale(6);
      g.log('You finally delete the 2014 codebase. Servers get cheaper.', 'good');
    },
  },
  expand: {
    name: 'Expand Internationally', scene: 'A globe covered in tiny flags, one of them on a single rented desk', tag: 'Product',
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
    desc: () => 'Product +15 this quarter (counts toward Intel). −5 morale. Pizza is involved.',
    play(g) { boost(g, 'product', 15); g.morale(-5); g.log('48 hours, 300 pizzas, one shippable feature.', 'good'); },
  },
  kickoff: {
    name: 'Sales Kickoff in Vegas', scene: 'A slot machine showing three handshakes', tag: 'Sales',
    cost: () => 0.8,
    desc: (g) => `Expense ${fmt(g.costOf(0.8))}. Sales +15 this quarter. Nobody remembers the keynote.`,
    play(g) { g.spend(0.8, 'Sales kickoff'); boost(g, 'sales', 15); g.log('The sales team comes back from Vegas fired up and hoarse.', 'good'); },
  },
  consultants: {
    name: 'Bring In Consultants', scene: 'Four identical people in vests stepping out of one briefcase', tag: 'Ops',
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
    desc: () => 'Every department +8 this quarter. −15 morale. 20%: someone burns out and is out next quarter.',
    play(g) {
      Object.keys(UNITS).forEach((u) => boost(g, u, 8));
      g.morale(-15);
      const pool = g.s.staff.filter((e) => e.unit && !e.founder);
      if (pool.length && g.chance(0.2)) {
        const e = g.pick(pool);
        e.outUntil = g.s.quarter + 1;
        g.log(`${e.name} burned out during crunch. Out next quarter.`, 'bad');
      }
      g.log('Everyone sleeps under their desks. Output spikes.', 'info');
    },
  },
  // ---------------------------------------------------------- staff-targeting
  promote: {
    name: 'Promote From Within', scene: 'An employee holding a plaque that is bigger than they are', tag: 'People',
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
    cond: (g) => g.s.staff.filter((e) => !e.founder).length > 3,
    desc: () => 'Fire your weakest contributor (no severance). Everyone else gets +1 to their department\'s main stat. They\'re scared.',
    play(g) {
      const pool = g.s.staff.filter((e) => !e.founder && e.trait !== 'loyal');
      const worst = pool.reduce((a, b) => (contribution(g, b, b.unit || 'ops') < contribution(g, a, a.unit || 'ops') ? b : a));
      g.s.staff = g.s.staff.filter((e) => e !== worst);
      g.s.staff.forEach((e) => { if (e.unit && !e.founder) { const k = UNITS[e.unit].primary; e.stats[k] = Math.min(10, e.stats[k] + 1); } });
      g.morale(-4);
      g.log(`${worst.name} is "managed out." Everyone else suddenly answers emails at 11pm.`, 'info');
    },
  },
  handcuffs: {
    name: 'Golden Handcuffs', scene: 'A pair of gold handcuffs in a velvet gift box', tag: 'People',
    cost: () => 1,
    desc: (g) => `Expense ${fmt(g.costOf(1))}. Nobody can quit or be poached for the next 3 quarters (this one included).`,
    play(g) { g.spend(1, 'Retention grants'); g.s.handcuffsUntil = g.s.quarter + 2; g.log('Retention grants vest in 3 quarters. Nobody is going anywhere.', 'good'); },
  },
  poach: {
    name: 'Poach a Rival\'s Star', scene: 'A star employee being lifted off a rival rooftop by a claw machine', tag: 'People', weight: 0.7,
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
    cost: () => 3,
    desc: (g) => `Expense ${fmt(g.costOf(3))} now. In 2 quarters: 40% chance of +$14M revenue that quarter.`,
    play(g) { g.spend(3, 'Moonshot'); g.schedule('moonshot', 2); g.s.announced = true; g.log('You fund a moonshot. The team asks what it is. You say "yes."', 'info'); },
  },
  partnership: {
    name: 'Strategic Partnership', scene: 'A handshake where one of the hands is a claw', tag: 'Sales',
    desc: () => '+8% revenue this quarter AND next quarter. −3 rep (the partner is kind of evil).',
    play(g) { g.tempRevPct(0.08, 'Partnership'); g.schedule('partnership', 1); g.rep(-3); g.log('You partner with a company your employees have protested.', 'info'); },
  },
  guidance: {
    name: 'Lower Guidance', scene: 'A CEO at a microphone lowering a limbo bar', tag: 'Finance',
    desc: () => 'This quarter\'s target −15%. Next quarter\'s target +10%. Classic expectation management.',
    play(g) { g.s.targetAdj = (g.s.targetAdj || 0) - 0.15; g.s.nextTargetAdj = (g.s.nextTargetAdj || 0) + 0.1; g.log('On the earnings call you say "headwinds" eleven times. Analysts lower expectations.', 'info'); },
  },
  buyback: {
    name: 'Stock Buyback', scene: 'A CEO buying a pie from himself', tag: 'Finance', weight: 0.6,
    cond: (g) => g.s.cash >= 8,
    desc: () => 'Turn $5M of cash into $7.5M of score. Shareholders love you. Your runway does not.',
    play(g) { g.cash(-5); g.s.bonusScore = (g.s.bonusScore || 0) + 7.5; g.log('You buy back stock. Your own shares go up. What a coincidence.', 'good'); },
  },
  skunkworks: {
    name: 'Skunkworks', scene: 'A skunk in a lab coat behind a door marked Do Not Ask', tag: 'Product', weight: 0.7,
    cond: (g) => g.s.slots.product < slotCap(g, 'product'),
    desc: () => 'Open a free extra Product seat, permanently.',
    play(g) { g.s.slots.product += 1; g.log('A secret team in the basement. Product gets another seat.', 'good'); },
  },
  // ---------------------------------------------------------- class signature cards
  pk_party: {
    cls: 'pivot', name: 'Launch Party', scene: 'An ice sculpture of your face, melting on the canapes', tag: 'Hype',
    cost: () => 1.5,
    desc: (g) => `Expense ${fmt(g.costOf(1.5))}. +20 Hype, Sales +12 this quarter. There is an ice sculpture of you.`,
    play(g) { g.spend(1.5, 'Launch party'); g.meter(20); boost(g, 'sales', 12); g.s.announced = true; g.log('Celebrities, a DJ, and an ice sculpture of your face. Hype soars.', 'class'); },
  },
  pk_ted: {
    cls: 'pivot', name: 'TED Talk', scene: 'A turtleneck on a red circle of carpet, applauded by everyone', tag: 'Hype',
    desc: () => '+15 Hype, +5 rep. The whistleblower odds go up a little.',
    play(g) { g.meter(15); g.rep(5); g.s.c.whistle += 3; g.log('18 minutes, one turtleneck, zero numbers. Standing ovation.', 'class'); },
  },
  pk_stage: {
    cls: 'pivot', name: 'Staged Demo', scene: 'A shiny gadget on stage with a person visibly crouched inside it', tag: 'Hype', weight: 1.2,
    desc: () => '+18% revenue this quarter. Whistleblower odds double.',
    play(g) { g.tempRevPct(0.18, 'Staged demo deals'); g.s.c.whistle *= 2; g.log('The demo is a guy behind a curtain. Customers sign anyway.', 'class'); },
  },
  em_keynote: {
    cls: 'emperor', name: '"One More Thing"', scene: 'A cloth over a small table, and a crowd fainting at the cloth', tag: 'Vision',
    desc: () => 'Product +20 this quarter, +10 Brand Loyalty. Your keynote. Your rules.',
    play(g) { boost(g, 'product', 20); g.meter(10); g.s.announced = true; g.log('You pause. "One more thing." The crowd loses its mind.', 'class'); },
  },
  em_purge: {
    cls: 'emperor', name: 'Purge the Doubters', scene: 'A broom in a crown sweeping two employees out of a door', tag: 'Vision',
    cond: (g) => g.s.staff.filter((e) => !e.founder).length > 3,
    desc: () => 'Fire your 2 weakest people (no severance). +1 Institutional Trust, a hostile director resigns. −8 morale.',
    play(g) {
      const pool = g.s.staff.filter((e) => !e.founder && e.trait !== 'loyal').sort((a, b) => staffTotal(a) - staffTotal(b)).slice(0, 2);
      g.s.staff = g.s.staff.filter((e) => !pool.includes(e));
      g.s.c.trust = Math.min(10, g.s.c.trust + 1);
      g.s.c.hostile = Math.max(0, g.s.c.hostile - 1);
      g.morale(-8);
      g.log(`${pool.map((e) => e.name).join(' and ')} are gone. The board appreciates "decisiveness."`, 'class');
    },
  },
  em_memo: {
    cls: 'emperor', name: 'The Founder\'s Memo', scene: 'A scroll that starts at a podium and ends in the car park', tag: 'Vision',
    desc: () => 'Everyone gets +1 Integrity and +1 Creativity. −6 morale (it\'s 14 pages).',
    play(g) { g.s.staff.forEach((e) => { if (!e.founder) { e.stats.int = Math.min(10, e.stats.int + 1); e.stats.cre = Math.min(10, e.stats.cre + 1); } }); g.morale(-6); g.log('Your 14-page memo on "what we believe" circulates. People quote it. Nervously.', 'class'); },
  },
  tk_rocket: {
    cls: 'technoking', name: 'Launch a Rocket', scene: 'A rocket doing a somersault over a crowd of phones', tag: 'Chaos',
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
    desc: () => 'Ops and Product +15 this quarter. Everyone gets +1 Grind. −10 morale.',
    play(g) { boost(g, 'ops', 15); boost(g, 'product', 15); g.s.staff.forEach((e) => { e.stats.gri = Math.min(10, e.stats.gri + 1); }); g.morale(-10); g.log('You sleep on the factory floor. So does everyone else, involuntarily.', 'class'); },
  },
  tk_coin: {
    cls: 'technoking', name: 'Pump a Meme Coin', scene: 'A dog on a gold coin, and a chart behind it that only goes up so far', tag: 'Chaos',
    desc: () => '50%: +$6M revenue this quarter. 50%: +20 Heat and an SEC letter.',
    play(g) { g.s.announced = true; if (g.chance(0.5)) { g.tempRev(6, 'Meme coin'); g.log('The dog coin moons. You are a genius again.', 'good'); } else { g.meter(20); g.log('The dog coin rugs. The SEC sends a letter with a lot of footnotes.', 'bad'); } },
  },
  pa_fellowship: {
    cls: 'patriarch', name: 'Fund a Fellowship', scene: 'A teenager swapping a diploma for a lanyard', tag: 'Shadow',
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
    desc: () => '+15 Influence, Legal +12 this quarter. Nobody else was at the dinner, officially.',
    play(g) { g.meter(15); boost(g, 'legal', 12); g.log('A dinner with a senator, a judge and a podcast host. No photos.', 'class'); },
  },
  pa_bunker: {
    cls: 'patriarch', name: 'Bunker Retreat', scene: 'A bunker door in a green hill, with a welcome mat', tag: 'Shadow',
    desc: () => '+12 morale (the devoted love it), −4 rep (the photos leak).',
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
  return UNIT_IDS.reduce((a, b) => (unitScore(g, b) < unitScore(g, a) ? b : a));
}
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
    if (g.chance(0.4)) { g.tempRev(14, 'Moonshot pays off'); g.log('THE MOONSHOT LANDS. +$14M this quarter. You pretend you always knew.', 'good'); }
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
    text: 'The Fed said a word that rhymes with "recession." Everyone is panicking.',
    choices: [
      { label: 'Ride it out', desc: 'Revenue −8%.', effect: (g) => g.revPct(-0.08) },
      { label: 'Tighten the belt', desc: 'Revenue −4%, recurring costs −5%, −10 morale.', effect: (g) => { g.revPct(-0.04); g.costsPct(-0.05); g.morale(-10); } },
      {
        label: 'Contrarian Alpha: buy the dip', desc: 'Spend $3M. 70%: +4% growth forever. 30%: you were early, which is the same as wrong.',
        cond: (g) => g.cls.contrarian, cost: 3,
        effect: (g) => {
          g.spend(3, 'Counter-cyclical bet');
          if (g.chance(0.7)) { g.growth(0.04); g.log('You zagged. Everyone else zigged. You were right, again, insufferably.', 'good'); }
          else { g.revPct(-0.05); g.log('You zagged straight into a wall.', 'bad'); }
        },
      },
    ],
  },
  {
    id: 'clone', scene: 'A cat in your exact outfit, presenting your slides', title: 'A Competitor Clones You', tags: ['market'],
    text: 'A rival launches your exact product with a slightly different shade of blue.',
    choices: [
      { label: 'Price war', desc: 'Revenue −6%, +5 rep.', effect: (g) => { g.revPct(-0.06); g.rep(5); } },
      { label: 'Sue them', desc: 'Spend $2M. 50%: revenue +6%. 50%: nothing.', cost: 2, effect: (g) => { g.spend(2, 'Lawsuit'); if (g.chance(0.5)) { g.revPct(0.06); g.log('You win. Their product is now a different shade of red.', 'good'); } else g.log('The judge "loves both apps."', 'bad'); } },
      { label: 'Ignore it', desc: '−1.5% growth.', effect: (g) => g.growth(-0.015) },
    ],
  },
  {
    id: 'viral', scene: 'A phone with little legs doing a dance on a desk', title: 'You Went Viral', tags: ['opportunity'],
    text: 'A teenager made a dance about your product. 40 million views.',
    choices: [
      { label: 'Lean in hard', desc: 'Spend $1M. +18% revenue this quarter, +6 rep.', cost: 1, effect: (g) => { g.spend(1, 'Viral campaign'); g.tempRevPct(0.18, 'Viral moment'); g.rep(6); g.s.announced = true; } },
      { label: 'Let it ride', desc: '+7% revenue this quarter.', effect: (g) => g.tempRevPct(0.07, 'Viral moment') },
    ],
  },
  {
    id: 'poach', scene: "Your best employee simmering in a chef's pot, still typing on a laptop", title: 'Your Star Is Being Poached', tags: ['people'],
    cond: (g) => !!starEmployee(g),
    text: (g) => `A competitor offered ${starEmployee(g).name} double. They're "just letting you know."`,
    choices: [
      { label: 'Counter-offer', desc: 'Their salary goes up 60%.', effect: (g) => { const e = starEmployee(g); e.salary = Math.round(e.salary * 1.6 * 100) / 100; g.log(`${e.name} stays, now with a much nicer car.`, 'info'); } },
      { label: 'Let them go', desc: 'They leave. −5 morale.', effect: (g) => { const e = starEmployee(g); g.s.staff = g.s.staff.filter((x) => x !== e); g.morale(-5); g.log(`${e.name} leaves for the competitor.`, 'bad'); } },
      { label: 'Guilt trip them', desc: '50%: they stay for free. 50%: they leave and post about it (−6 rep).', effect: (g) => { const e = starEmployee(g); if (g.chance(0.5)) g.log(`${e.name} stays. "For the mission."`, 'good'); else { g.s.staff = g.s.staff.filter((x) => x !== e); g.rep(-6); g.log(`${e.name} leaves and writes a 40-tweet thread about it.`, 'bad'); } } },
    ],
  },
  {
    id: 'talent_show', scene: 'A microphone on a stand with a very long line of raised hands', title: 'All-Hands Q&A Goes Off Script', tags: ['people'],
    text: 'Someone asks, live, why executive bonuses went up while snacks got cut.',
    choices: [
      { label: 'Let your most charming person answer', desc: 'Best Charm on staff ≥7: +10 morale. Otherwise −10 morale.', effect: (g) => { const top = Math.max(0, ...g.s.staff.map((e) => e.stats.cha)); if (top >= 7) { g.morale(10); g.log('They nail it. Standing ovation. Snacks are back.', 'good'); } else { g.morale(-10); g.log('Nobody on staff can talk their way out of it.', 'bad'); } } },
      { label: 'Restore the snacks', desc: '+$0.3M recurring costs, +6 morale.', effect: (g) => { g.costs(0.3); g.morale(6); } },
    ],
  },
  {
    id: 'glassdoor', scene: 'A glass door covered in one-star stickers', title: 'Glassdoor Exposé', tags: ['press', 'people'],
    text: 'A viral thread describes your culture as "a hostage situation with snacks."',
    choices: [
      { label: 'Apologize sincerely', desc: '−6 rep, +6 morale.', effect: (g) => { g.rep(-6); g.morale(6); } },
      { label: 'Fake 5-star reviews', desc: '+10% Skeleton risk. No other effect... for now.', effect: (g) => g.skeletons(10) },
      { label: 'Raise everyone\'s pay', desc: '+$0.8M recurring costs, +15 morale.', effect: (g) => { g.costs(0.8); g.morale(15); } },
    ],
  },
  {
    id: 'regulator', scene: 'A large magnifying glass with an eye in it, looking in through the office window', title: 'Regulators Come Knocking', tags: ['regulatory'],
    text: 'A three-letter agency has "a few questions" about your terms of service.',
    choices: [
      { label: 'Settle quietly', desc: 'Spend $2.5M.', cost: 2.5, effect: (g) => g.spend(2.5, 'Settlement') },
      { label: 'Fight it', desc: '50%: nothing happens. 50%: $6M fine and −10 rep.', effect: (g) => { if (g.chance(0.5)) g.log('The case is dropped. Freedom!', 'good'); else { g.overhead(6, 'Regulatory fine'); g.rep(-10); g.log('You lose. Badly. On C-SPAN.', 'bad'); } } },
    ],
  },
  {
    id: 'union', scene: 'A picket line of forklifts holding signs', title: 'Unionization Drive', tags: ['people'],
    text: 'The warehouse team has printed very professional-looking flyers.',
    choices: [
      { label: 'Recognize the union', desc: 'Recurring costs +5%, +20 morale, +5 rep.', effect: (g) => { g.costsPct(0.05); g.morale(20); g.rep(5); } },
      { label: 'Hire union busters', desc: 'Spend $1M. −15 morale, −10 rep.', cost: 1, effect: (g) => { g.spend(1, 'Union busting consultants'); g.morale(-15); g.rep(-10); } },
    ],
  },
  {
    id: 'whale', scene: 'A whale wedged into a meeting room, wearing a tie', title: 'Enterprise Whale', tags: ['opportunity'],
    text: 'A giant bank wants to buy your product, but with 300 custom features.',
    choices: [
      { label: 'Sign it', desc: '+25% revenue this quarter, −10 morale, −1% growth (roadmap hijacked).', effect: (g) => { g.tempRevPct(0.25, 'Enterprise deal'); g.morale(-10); g.growth(-0.01); } },
      { label: 'Politely decline', desc: '+5 morale. The engineers love you today.', effect: (g) => g.morale(5) },
    ],
  },
  {
    id: 'breach', scene: 'A server leaking into a bucket labelled Cloud', title: 'Data Breach', tags: ['press'],
    text: 'Your customer database was found on a forum, next to a recipe for banana bread.',
    choices: [
      { label: 'Disclose immediately', desc: 'Spend $1.5M, −8 rep.', cost: 1.5, effect: (g) => { g.spend(1.5, 'Breach response'); g.rep(-8); } },
      { label: 'Disclose... eventually', desc: '+18% Skeleton risk.', effect: (g) => g.skeletons(18) },
    ],
  },
  {
    id: 'activist', scene: 'A shark in a suit dripping on the boardroom carpet', title: 'Activist Investor', tags: ['market'],
    text: 'A hedge fund bought 6% of the company and wrote you a 90-page letter.',
    choices: [
      { label: 'Give them a board seat', desc: 'All future targets −5%, but −10 morale (their consultants are everywhere).', effect: (g) => { g.s.targetMult *= 0.95; g.morale(-10); } },
      { label: 'Poison pill', desc: 'Spend $2M. Nothing changes, which was the point.', cost: 2, effect: (g) => g.spend(2, 'Poison pill lawyers') },
      { label: 'Buy them out', desc: 'Pay $6M cash (not profit).', cond: (g) => g.s.cash >= 6, effect: (g) => g.cash(-6) },
    ],
  },
  {
    id: 'celebrity', scene: 'A film star in sunglasses holding a keyboard upside down', title: 'Celebrity Endorsement', tags: ['opportunity'],
    text: 'A famous actor wants to be your "Chief Creative Officer." They have never used a computer.',
    choices: [
      { label: 'Sign them', desc: 'Spend $2M. +12 rep, +2% growth.', cost: 2, effect: (g) => { g.spend(2, 'Celebrity deal'); g.rep(12); g.growth(0.02); g.s.announced = true; } },
      { label: 'Pass', desc: 'Nothing happens.', effect: () => {} },
    ],
  },
  {
    id: 'nft', scene: 'A framed picture of a monkey with a price tag that has been crossed out four times', title: 'Your Intern Suggests NFTs', tags: ['rookie'],
    text: 'It\'s a "can\'t miss" opportunity. The intern\'s cousin is very confident.',
    choices: [
      { label: 'Do it', desc: 'Spend $2M. 25%: +$8M revenue this quarter. 75%: −10 rep.', cost: 2, effect: (g) => { g.spend(2, 'NFT drop'); if (g.chance(0.25)) g.tempRev(8, 'NFT mania'); else { g.rep(-10); g.log('The NFTs are worth $4 total. The intern is promoted anyway.', 'bad'); } } },
      { label: 'Absolutely not', desc: '−3 morale (the intern is sad).', effect: (g) => g.morale(-3) },
    ],
  },
  {
    id: 'metaverse', scene: 'An executive in a headset shaking hands with a potted plant', title: 'Pivot to the Metaverse?', tags: ['rookie'],
    text: 'A consultant says every company needs a metaverse presence by Q3.',
    choices: [
      { label: 'Build a virtual HQ', desc: 'Spend $3M. Nobody visits.', cost: 3, effect: (g) => { g.spend(3, 'Virtual HQ'); g.log('Three avatars visit. Two are your own employees.', 'bad'); } },
      { label: 'Ignore the consultant', desc: 'Nothing happens.', effect: () => {} },
    ],
  },
  {
    id: 'supply', scene: 'An enormous chain with one missing link', title: 'Supply Chain Crisis', tags: ['market'],
    text: 'A single boat got stuck sideways and now everything costs more.',
    choices: [
      { label: 'Eat the cost', desc: 'Spend $2M this quarter.', effect: (g) => g.overhead(2, 'Supply chain') },
      { label: 'Pass it to customers', desc: 'Revenue +3%, −8 rep.', effect: (g) => { g.revPct(0.03); g.rep(-8); } },
    ],
  },
  {
    id: 'grant', scene: 'A fire hose spraying banknotes at a person with an umbrella held upside down', title: 'Government Subsidy', tags: ['opportunity'],
    text: 'A new bill hands out money to companies with "innovation" in their mission statement.',
    choices: [
      { label: 'Take the money', desc: '+$3M revenue this quarter.', effect: (g) => g.tempRev(3, 'Subsidy') },
      { label: 'Take the money AND brag about it', desc: '+$3M revenue this quarter, +4 rep, +5% Skeleton risk.', effect: (g) => { g.tempRev(3, 'Subsidy'); g.rep(4); g.skeletons(5); } },
    ],
  },
  {
    id: 'rto', scene: 'An office building with arms, dragging a sofa and the person on it back inside', title: 'Return-to-Office Debate', tags: ['people'],
    text: 'Your landlord is calling. So is your entire engineering team, to complain.',
    choices: [
      { label: 'Mandate 5 days in office', desc: '−15 morale, recurring costs −4% (attrition saves salaries).', effect: (g) => { g.morale(-15); g.costsPct(-0.04); } },
      { label: 'Stay remote, sublet the office', desc: '+10 morale, +$1.5M revenue this quarter.', effect: (g) => { g.morale(10); g.tempRev(1.5, 'Office sublet'); } },
    ],
  },
];

export const SCANDAL_EVENT = {
  id: 'scandal', scene: 'A closet bursting open, and skeletons in lanyards walking out', title: 'The Skeletons Come Out', tags: ['press'],
  text: 'A journalist has documents. A lot of documents. Your corner-cutting is front-page news.',
  choices: [
    { label: 'Throw the CFO under the bus', desc: '−15 rep, −15 morale, spend $2M.', effect: (g) => { g.rep(-15); g.morale(-15); g.overhead(2, 'Scandal fallout'); } },
    { label: 'Full apology tour', desc: '−10 rep, spend $4M, revenue −5%.', effect: (g) => { g.rep(-10); g.overhead(4, 'Apology tour'); g.revPct(-0.05); } },
    { label: 'Deny everything', desc: '50%: it blows over. 50%: −30 rep, revenue −10%.', effect: (g) => { if (g.chance(0.5)) g.log('It blows over. A celebrity breakup dominates the news.', 'good'); else { g.rep(-30); g.revPct(-0.1); g.log('They had receipts. It does not blow over.', 'bad'); } } },
  ],
};

// ---------------------------------------------------------------------------
// PERKS: offered (pick 1 of 3) after each quarter you beat the target.
// `cls` restricts a perk to one CEO.
// ---------------------------------------------------------------------------
export const PERKS = {
  consultant: { name: 'McKinsey on Speed Dial', scene: 'A red telephone with one button, marked Strategy', desc: '+2% growth immediately.', apply: (g) => g.growth(0.02) },
  extra_ap: { name: 'Chief of Staff', scene: 'An assistant with six arms, each holding a different phone', desc: '+1 Move per quarter.', weight: 0.7, apply: (g) => { g.s.apMax += 1; } },
  bigger_hand: { name: 'Strategy Retreat', scene: 'A hand with seven fingers fanning out playing cards in a log cabin', desc: 'Draw 1 more Move each quarter.', apply: (g) => { g.s.handSize += 1; } },
  offshore: { name: 'Offshore Subsidiary', scene: 'A filing cabinet under a palm tree on a very small island', desc: 'Recurring costs −7% immediately.', apply: (g) => g.costsPct(-0.07) },
  prfirm: { name: 'PR Firm on Retainer', scene: 'A sheepdog in a blazer herding a flock of reporters', desc: 'All reputation losses are 30% smaller.' },
  cayman: { name: 'Cayman Holdings', scene: 'A piggy bank in sunglasses and a snorkel', desc: '+$6M cash right now.', apply: (g) => g.cash(6) },
  fixer: { name: 'The Fixer', scene: 'A janitor in sunglasses mopping around a chalk outline', desc: 'Skeleton risk drops to 0 and future Skeleton gains are halved.', apply: (g) => { g.s.skeletons = 0; } },
  mulligan: { name: 'Pivot Deck', scene: 'A slide deck going into a paper shredder and coming out as a new slide deck', desc: 'Once per quarter, redraw your hand.' },
  kombucha: { name: 'Kombucha on Tap', scene: 'A beer tap with green kombucha and something with eyes floating in the glass', desc: '+10 morale now. Morale can never drop below 20.', apply: (g) => g.morale(10) },
  analyst: { name: 'Friendly Analyst', scene: 'A weather forecaster pointing at a sun over your stock price', desc: 'All future profit targets −8%.', apply: (g) => { g.s.targetMult *= 0.92; } },
  synergy: { name: 'Synergy', scene: 'A two-headed employee shaking hands with himself', desc: 'Every Move you play also adds $0.4M revenue that quarter.' },
  brand: { name: 'Rebrand Agency', scene: 'A painter repainting a tiger as a friendlier tiger', desc: '+12 rep immediately.', apply: (g) => g.rep(12) },
  // class-specific
  hypeman: { name: 'Professional Hype Man', scene: 'A man with a megaphone standing in front of another man with a megaphone', desc: 'Pivot King: +20 Hype and Hype decays half as fast.', cls: 'pivot', apply: (g) => g.meter(20) },
  loyal_cfo: { name: 'Loyal CFO', scene: 'An old bulldog in a bow tie guarding a stack of ledgers', desc: 'Legacy Emperor: restores some Institutional Trust and removes a hostile board member.', cls: 'emperor', apply: (g) => { g.s.c.trust = Math.min(10, g.s.c.trust + 3); g.s.c.hostile = Math.max(0, g.s.c.hostile - 1); } },
  burner: { name: 'Burner Phone Confiscated', scene: 'A smartphone locked inside a birdcage', desc: 'Technoking: 2am posts happen half as often. −15 Heat.', cls: 'technoking', apply: (g) => g.meter(-15) },
  think_tank: { name: 'Think Tank', scene: 'A fish tank full of floating brains in little graduation caps', desc: 'Contrarian Patriarch: +5 Influence every quarter.', cls: 'patriarch' },
};
