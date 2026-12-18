// Cards, curveball events and perks. Edit freely: the engine picks things up automatically.
// Money is in $M. Effects receive `g` (see engine.js helpers: spend, overhead, tempRevPct, growth, morale, rep, ...).
import { fmt } from './engine.js';
import { makeEmployee, cull, MAX_STAFF, STATS, UNITS, STAT_NAMES } from './staff.js';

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
// ACTION CARDS — you draw a hand each quarter and play up to your action points.
// ---------------------------------------------------------------------------
export const ACTIONS = {
  launch: {
    name: 'Launch a Product', emoji: '🚀', tag: 'Product', weight: 1.4,
    cost: () => 3,
    desc: (g) => `Expense ${fmt(g.costOf(3))}. ${pct(launchChance(g))} chance of +5% growth forever. Flop: −12 morale.`,
    play(g) {
      g.spend(3, 'Product launch');
      g.s.announced = true;
      const ok = g.consumeOverride() || g.chance(launchChance(g));
      if (ok) {
        g.growth(0.05);
        g.rep(4);
        g.log('🚀 The launch is a hit. +5% growth.', 'good');
      } else {
        g.morale(-12);
        g.log('🚀 The launch flops. Nobody wanted a smart fork.', 'bad');
      }
      g.cls.onLaunch?.(g, ok);
    },
  },
  marketing: {
    name: 'Marketing Blitz', emoji: '📣', tag: 'PR', weight: 1.3,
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
        g.log('📣 The ad campaign tests poorly. Focus groups describe you as "unblinking."', 'bad');
      } else {
        g.tempRevPct(0.15, 'Marketing blitz');
        g.rep(5);
        g.log('📣 Billboards everywhere. Revenue bumps this quarter.', 'good');
      }
    },
  },
  headhunter: {
    name: 'Hire a Headhunter', emoji: '🕵️', tag: 'People',
    cost: () => 1.5,
    cond: (g) => g.s.staff.length < MAX_STAFF,
    desc: (g) => `Expense ${fmt(g.costOf(1.5))}. A rare-or-better hire joins your bench right now (${g.cls.recruitOdds && g.cls.recruitOdds(g).legend === 0 ? 'never a legend: they\'ve heard about you' : '30% chance of a legend'}). Staff them next quarter.`,
    play(g) {
      g.spend(1.5, 'Headhunter fee');
      const legendOk = !(g.cls.recruitOdds && g.cls.recruitOdds(g).legend === 0);
      const e = makeEmployee(g, legendOk && g.chance(0.3) ? 'legend' : 'rare');
      g.s.staff.push(e);
      g.log(`🕵️ The headhunter delivers ${e.name}${e.title ? `, "${e.title}"` : ''}. They're on the bench until next quarter.`, 'good');
    },
  },
  training: {
    name: 'Training Budget', emoji: '🎓', tag: 'People',
    cost: () => 1,
    desc: (g) => `Expense ${fmt(g.costOf(1))}. Everyone currently staffed gets +1 to their unit's main stat. Permanent.`,
    play(g) {
      g.spend(1, 'Training');
      let n = 0;
      g.s.staff.forEach((e) => {
        if (!e.unit) return;
        const k = UNITS[e.unit].primary;
        if (e.stats[k] < 10) { e.stats[k] += 1; n++; }
      });
      g.log(`🎓 A two-day workshop with lanyards. ${n} people got measurably better.`, 'good');
    },
  },
  layoffs: {
    name: 'Layoffs', emoji: '🔪', tag: 'People',
    cond: (g) => g.s.staff.length > 3,
    desc: () => 'Lay off ~25% of staff at random (Lifers survive). Recurring costs −8%. −15 morale, −5 rep.',
    play(g) {
      const gone = cull(g, 0.25);
      g.costsPct(-0.08);
      g.morale(-15);
      g.rep(-5);
      g.log(`🔪 You announce a "realignment." Gone: ${gone.map((e) => e.name).join(', ')}. Slack goes very quiet.`, 'bad');
    },
  },
  prices: {
    name: 'Raise Prices', emoji: '💸', tag: 'Finance',
    desc: () => 'Revenue +8% permanently. −8 rep, −1% growth (some customers churn).',
    play(g) {
      g.revPct(0.08);
      g.rep(-8);
      g.growth(-0.01);
      g.log('💸 Prices up. Customers grumble but mostly stay.', 'info');
    },
  },
  offsite: {
    name: 'Team Offsite', emoji: '🧘', tag: 'People',
    cost: () => 0.5,
    desc: (g) => `Expense ${fmt(g.costOf(0.5))}. +15 morale. Trust falls are mandatory.`,
    play(g) {
      g.spend(0.5, 'Offsite in Tulum');
      g.morale(15);
      g.log('🧘 A ropes course and a drum circle. Morale up.', 'good');
    },
  },
  raise: {
    name: 'Raise a Round', emoji: '🏦', tag: 'Finance', weight: 0.8,
    desc: (g) => `+${fmt(raiseAmount(g))} cash (not profit). Investors raise expectations: all future targets +6%.`,
    play(g) {
      const amt = raiseAmount(g);
      g.cash(amt);
      g.s.targetMult *= 1.06;
      g.log(`🏦 You close a round for ${fmt(amt)}. The term sheet has a lot of exclamation points.`, 'good');
    },
  },
  acquire: {
    name: 'Acquire a Startup', emoji: '🤝', tag: 'Finance', weight: 0.8,
    capital: () => 8,
    desc: (g) => `Pay ${fmt(g.costOf(8))} cash. Revenue +14%, recurring costs +8%, −8 morale.`,
    play(g) {
      const v = g.costOf(8);
      g.cash(-v);
      g.revPct(0.14);
      g.costsPct(0.08);
      g.morale(-8);
      g.log(`🤝 You acquire a startup for ${fmt(v)}. Their founders vest and immediately leave.`, 'info');
    },
  },
  corners: {
    name: 'Cut Corners', emoji: '✂️', tag: 'Ops',
    desc: () => 'Recurring costs −8%. +12% Skeleton risk (chance of a scandal each quarter).',
    play(g) {
      g.costsPct(-0.08);
      g.skeletons(12);
      g.log('✂️ Compliance is now "a mindset." Costs down. Something rattles in the closet.', 'info');
    },
  },
  lobby: {
    name: 'Lobby Congress', emoji: '🏛️', tag: 'Ops',
    cost: () => 1.5,
    desc: (g) => `Expense ${fmt(g.costOf(1.5))}. −15% Skeleton risk. −2 rep.`,
    play(g) {
      g.spend(1.5, 'Lobbying');
      g.skeletons(-15);
      g.rep(-2);
      g.log('🏛️ Several senators now describe you as "a thought leader."', 'info');
    },
  },
  ai: {
    name: 'Announce an AI Strategy', emoji: '🤖', tag: 'Product',
    cost: () => 2,
    desc: (g) => `Expense ${fmt(g.costOf(2))}. 50%: +3% growth & +8 rep. 50%: it\'s a chatbot that says sorry a lot.`,
    play(g) {
      g.spend(2, 'AI strategy');
      g.s.announced = true;
      if (g.consumeOverride() || g.chance(0.5)) {
        g.growth(0.03);
        g.rep(8);
        g.log('🤖 Analysts are thrilled you said "agentic" 41 times.', 'good');
      } else {
        g.log('🤖 The AI strategy is a chatbot that apologizes. Nobody cares.', 'bad');
      }
    },
  },
  accounting: {
    name: 'Accounting Magic', emoji: '📊', tag: 'Finance', weight: 0.9,
    desc: () => '+15% revenue booked this quarter. Next quarter it reverses (−18%). +8% Skeleton risk.',
    play(g) {
      const now = g.s.revenue * 0.15;
      g.tempRev(now, 'Accounting magic');
      g.s.deferredRevHit += g.s.revenue * 0.18;
      g.skeletons(8);
      g.log('📊 Revenue "recognized early." The auditors are at lunch.', 'info');
    },
  },
  techdebt: {
    name: 'Pay Down Tech Debt', emoji: '🛠️', tag: 'Ops',
    cost: () => 2,
    desc: (g) => `Expense ${fmt(g.costOf(2))}. Recurring costs −6%, +6 morale. Engineers weep with joy.`,
    play(g) {
      g.spend(2, 'Tech debt');
      g.costsPct(-0.06);
      g.morale(6);
      g.log('🛠️ You finally delete the 2014 codebase. Servers get cheaper.', 'good');
    },
  },
  expand: {
    name: 'Expand Internationally', emoji: '🌍', tag: 'Product',
    cost: () => 4,
    desc: (g) => `Expense ${fmt(g.costOf(4))}. +4% growth forever, recurring costs +5%.`,
    play(g) {
      g.spend(4, 'International expansion');
      g.growth(0.04);
      g.costsPct(0.05);
      g.s.announced = true;
      g.log('🌍 You open offices in six countries. One of them is just a WeWork desk.', 'good');
    },
  },
  pingpong: {
    name: 'Culture Initiative', emoji: '🏓', tag: 'People', weight: 0.7,
    desc: () => '+$0.3M recurring costs. +10 morale.',
    play(g) {
      g.costs(0.3);
      g.morale(10);
      g.log('🏓 A ping pong table, kombucha on tap, and a Chief Vibes Officer.', 'good');
    },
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
// CURVEBALL EVENTS — one per quarter. `cond` hides a choice/event, `cost` greys out a choice you can't afford.
// tags: 'rookie' events are skipped by The Legacy Emperor's Institutional Memory.
// ---------------------------------------------------------------------------
export const EVENTS = [
  {
    id: 'downturn', emoji: '📉', title: 'Market Downturn', tags: ['market'],
    text: 'The Fed said a word that rhymes with "recession." Everyone is panicking.',
    choices: [
      { label: 'Ride it out', desc: 'Revenue −8%.', effect: (g) => g.revPct(-0.08) },
      { label: 'Tighten the belt', desc: 'Revenue −4%, recurring costs −5%, −10 morale.', effect: (g) => { g.revPct(-0.04); g.costsPct(-0.05); g.morale(-10); } },
      {
        label: 'Contrarian Alpha: buy the dip', desc: 'Spend $3M. 70%: +4% growth forever. 30%: you were early, which is the same as wrong.',
        cond: (g) => g.cls.contrarian, cost: 3,
        effect: (g) => {
          g.spend(3, 'Counter-cyclical bet');
          if (g.chance(0.7)) { g.growth(0.04); g.log('🧛 You zagged. Everyone else zigged. You were right, again, insufferably.', 'good'); }
          else { g.revPct(-0.05); g.log('🧛 You zagged straight into a wall.', 'bad'); }
        },
      },
    ],
  },
  {
    id: 'clone', emoji: '🐑', title: 'A Competitor Clones You', tags: ['market'],
    text: 'A rival launches your exact product with a slightly different shade of blue.',
    choices: [
      { label: 'Price war', desc: 'Revenue −6%, +5 rep.', effect: (g) => { g.revPct(-0.06); g.rep(5); } },
      { label: 'Sue them', desc: 'Spend $2M. 50%: revenue +6%. 50%: nothing.', cost: 2, effect: (g) => { g.spend(2, 'Lawsuit'); if (g.chance(0.5)) { g.revPct(0.06); g.log('⚖️ You win. Their product is now a different shade of red.', 'good'); } else g.log('⚖️ The judge "loves both apps."', 'bad'); } },
      { label: 'Ignore it', desc: '−1.5% growth.', effect: (g) => g.growth(-0.015) },
    ],
  },
  {
    id: 'viral', emoji: '🔥', title: 'You Went Viral', tags: ['opportunity'],
    text: 'A teenager made a dance about your product. 40 million views.',
    choices: [
      { label: 'Lean in hard', desc: 'Spend $1M. +18% revenue this quarter, +6 rep.', cost: 1, effect: (g) => { g.spend(1, 'Viral campaign'); g.tempRevPct(0.18, 'Viral moment'); g.rep(6); g.s.announced = true; } },
      { label: 'Let it ride', desc: '+7% revenue this quarter.', effect: (g) => g.tempRevPct(0.07, 'Viral moment') },
    ],
  },
  {
    id: 'poach', emoji: '🎣', title: 'Your Star Is Being Poached', tags: ['people'],
    cond: (g) => !!starEmployee(g),
    text: (g) => `A competitor offered ${starEmployee(g).name} double. They're "just letting you know."`,
    choices: [
      { label: 'Counter-offer', desc: 'Their salary goes up 60%.', effect: (g) => { const e = starEmployee(g); e.salary = Math.round(e.salary * 1.6 * 100) / 100; g.log(`💰 ${e.name} stays, now with a much nicer car.`, 'info'); } },
      { label: 'Let them go', desc: 'They leave. −5 morale.', effect: (g) => { const e = starEmployee(g); g.s.staff = g.s.staff.filter((x) => x !== e); g.morale(-5); g.log(`👋 ${e.name} leaves for the competitor.`, 'bad'); } },
      { label: 'Guilt trip them', desc: '50%: they stay for free. 50%: they leave and post about it (−6 rep).', effect: (g) => { const e = starEmployee(g); if (g.chance(0.5)) g.log(`🥺 ${e.name} stays. "For the mission."`, 'good'); else { g.s.staff = g.s.staff.filter((x) => x !== e); g.rep(-6); g.log(`📝 ${e.name} leaves and writes a 40-tweet thread about it.`, 'bad'); } } },
    ],
  },
  {
    id: 'talent_show', emoji: '🎤', title: 'All-Hands Q&A Goes Off Script', tags: ['people'],
    text: 'Someone asks, live, why executive bonuses went up while snacks got cut.',
    choices: [
      { label: 'Let your most charming person answer', desc: 'Best Charm on staff ≥7: +10 morale. Otherwise −10 morale.', effect: (g) => { const top = Math.max(0, ...g.s.staff.map((e) => e.stats.cha)); if (top >= 7) { g.morale(10); g.log('🎤 They nail it. Standing ovation. Snacks are back.', 'good'); } else { g.morale(-10); g.log('🎤 Nobody on staff can talk their way out of it.', 'bad'); } } },
      { label: 'Restore the snacks', desc: '+$0.3M recurring costs, +6 morale.', effect: (g) => { g.costs(0.3); g.morale(6); } },
    ],
  },
  {
    id: 'glassdoor', emoji: '⭐', title: 'Glassdoor Exposé', tags: ['press', 'people'],
    text: 'A viral thread describes your culture as "a hostage situation with snacks."',
    choices: [
      { label: 'Apologize sincerely', desc: '−6 rep, +6 morale.', effect: (g) => { g.rep(-6); g.morale(6); } },
      { label: 'Fake 5-star reviews', desc: '+10% Skeleton risk. No other effect... for now.', effect: (g) => g.skeletons(10) },
      { label: 'Raise everyone\'s pay', desc: '+$0.8M recurring costs, +15 morale.', effect: (g) => { g.costs(0.8); g.morale(15); } },
    ],
  },
  {
    id: 'regulator', emoji: '🕵️', title: 'Regulators Come Knocking', tags: ['regulatory'],
    text: 'A three-letter agency has "a few questions" about your terms of service.',
    choices: [
      { label: 'Settle quietly', desc: 'Spend $2.5M.', cost: 2.5, effect: (g) => g.spend(2.5, 'Settlement') },
      { label: 'Fight it', desc: '50%: nothing happens. 50%: $6M fine and −10 rep.', effect: (g) => { if (g.chance(0.5)) g.log('🕵️ The case is dropped. Freedom!', 'good'); else { g.overhead(6, 'Regulatory fine'); g.rep(-10); g.log('🕵️ You lose. Badly. On C-SPAN.', 'bad'); } } },
    ],
  },
  {
    id: 'union', emoji: '✊', title: 'Unionization Drive', tags: ['people'],
    text: 'The warehouse team has printed very professional-looking flyers.',
    choices: [
      { label: 'Recognize the union', desc: 'Recurring costs +5%, +20 morale, +5 rep.', effect: (g) => { g.costsPct(0.05); g.morale(20); g.rep(5); } },
      { label: 'Hire union busters', desc: 'Spend $1M. −15 morale, −10 rep.', cost: 1, effect: (g) => { g.spend(1, 'Union busting consultants'); g.morale(-15); g.rep(-10); } },
    ],
  },
  {
    id: 'whale', emoji: '🐋', title: 'Enterprise Whale', tags: ['opportunity'],
    text: 'A giant bank wants to buy your product, but with 300 custom features.',
    choices: [
      { label: 'Sign it', desc: '+25% revenue this quarter, −10 morale, −1% growth (roadmap hijacked).', effect: (g) => { g.tempRevPct(0.25, 'Enterprise deal'); g.morale(-10); g.growth(-0.01); } },
      { label: 'Politely decline', desc: '+5 morale. The engineers love you today.', effect: (g) => g.morale(5) },
    ],
  },
  {
    id: 'breach', emoji: '🔓', title: 'Data Breach', tags: ['press'],
    text: 'Your customer database was found on a forum, next to a recipe for banana bread.',
    choices: [
      { label: 'Disclose immediately', desc: 'Spend $1.5M, −8 rep.', cost: 1.5, effect: (g) => { g.spend(1.5, 'Breach response'); g.rep(-8); } },
      { label: 'Disclose... eventually', desc: '+18% Skeleton risk.', effect: (g) => g.skeletons(18) },
    ],
  },
  {
    id: 'activist', emoji: '🦈', title: 'Activist Investor', tags: ['market'],
    text: 'A hedge fund bought 6% of the company and wrote you a 90-page letter.',
    choices: [
      { label: 'Give them a board seat', desc: 'All future targets −5%, but −10 morale (their consultants are everywhere).', effect: (g) => { g.s.targetMult *= 0.95; g.morale(-10); } },
      { label: 'Poison pill', desc: 'Spend $2M. Nothing changes, which was the point.', cost: 2, effect: (g) => g.spend(2, 'Poison pill lawyers') },
      { label: 'Buy them out', desc: 'Pay $6M cash (not profit).', cond: (g) => g.s.cash >= 6, effect: (g) => g.cash(-6) },
    ],
  },
  {
    id: 'celebrity', emoji: '🌟', title: 'Celebrity Endorsement', tags: ['opportunity'],
    text: 'A famous actor wants to be your "Chief Creative Officer." They have never used a computer.',
    choices: [
      { label: 'Sign them', desc: 'Spend $2M. +12 rep, +2% growth.', cost: 2, effect: (g) => { g.spend(2, 'Celebrity deal'); g.rep(12); g.growth(0.02); g.s.announced = true; } },
      { label: 'Pass', desc: 'Nothing happens.', effect: () => {} },
    ],
  },
  {
    id: 'nft', emoji: '🖼️', title: 'Your Intern Suggests NFTs', tags: ['rookie'],
    text: 'It\'s a "can\'t miss" opportunity. The intern\'s cousin is very confident.',
    choices: [
      { label: 'Do it', desc: 'Spend $2M. 25%: +$8M revenue this quarter. 75%: −10 rep.', cost: 2, effect: (g) => { g.spend(2, 'NFT drop'); if (g.chance(0.25)) g.tempRev(8, 'NFT mania'); else { g.rep(-10); g.log('🖼️ The NFTs are worth $4 total. The intern is promoted anyway.', 'bad'); } } },
      { label: 'Absolutely not', desc: '−3 morale (the intern is sad).', effect: (g) => g.morale(-3) },
    ],
  },
  {
    id: 'metaverse', emoji: '🥽', title: 'Pivot to the Metaverse?', tags: ['rookie'],
    text: 'A consultant says every company needs a metaverse presence by Q3.',
    choices: [
      { label: 'Build a virtual HQ', desc: 'Spend $3M. Nobody visits.', cost: 3, effect: (g) => { g.spend(3, 'Virtual HQ'); g.log('🥽 Three avatars visit. Two are your own employees.', 'bad'); } },
      { label: 'Ignore the consultant', desc: 'Nothing happens.', effect: () => {} },
    ],
  },
  {
    id: 'supply', emoji: '🚢', title: 'Supply Chain Crisis', tags: ['market'],
    text: 'A single boat got stuck sideways and now everything costs more.',
    choices: [
      { label: 'Eat the cost', desc: 'Spend $2M this quarter.', effect: (g) => g.overhead(2, 'Supply chain') },
      { label: 'Pass it to customers', desc: 'Revenue +3%, −8 rep.', effect: (g) => { g.revPct(0.03); g.rep(-8); } },
    ],
  },
  {
    id: 'grant', emoji: '🏛️', title: 'Government Subsidy', tags: ['opportunity'],
    text: 'A new bill hands out money to companies with "innovation" in their mission statement.',
    choices: [
      { label: 'Take the money', desc: '+$3M revenue this quarter.', effect: (g) => g.tempRev(3, 'Subsidy') },
      { label: 'Take the money AND brag about it', desc: '+$3M revenue this quarter, +4 rep, +5% Skeleton risk.', effect: (g) => { g.tempRev(3, 'Subsidy'); g.rep(4); g.skeletons(5); } },
    ],
  },
  {
    id: 'rto', emoji: '🏢', title: 'Return-to-Office Debate', tags: ['people'],
    text: 'Your landlord is calling. So is your entire engineering team, to complain.',
    choices: [
      { label: 'Mandate 5 days in office', desc: '−15 morale, recurring costs −4% (attrition saves salaries).', effect: (g) => { g.morale(-15); g.costsPct(-0.04); } },
      { label: 'Stay remote, sublet the office', desc: '+10 morale, +$1.5M revenue this quarter.', effect: (g) => { g.morale(10); g.tempRev(1.5, 'Office sublet'); } },
    ],
  },
];

export const SCANDAL_EVENT = {
  id: 'scandal', emoji: '💀', title: 'The Skeletons Come Out', tags: ['press'],
  text: 'A journalist has documents. A lot of documents. Your corner-cutting is front-page news.',
  choices: [
    { label: 'Throw the CFO under the bus', desc: '−15 rep, −15 morale, spend $2M.', effect: (g) => { g.rep(-15); g.morale(-15); g.overhead(2, 'Scandal fallout'); } },
    { label: 'Full apology tour', desc: '−10 rep, spend $4M, revenue −5%.', effect: (g) => { g.rep(-10); g.overhead(4, 'Apology tour'); g.revPct(-0.05); } },
    { label: 'Deny everything', desc: '50%: it blows over. 50%: −30 rep, revenue −10%.', effect: (g) => { if (g.chance(0.5)) g.log('💀 It blows over. A celebrity breakup dominates the news.', 'good'); else { g.rep(-30); g.revPct(-0.1); g.log('💀 They had receipts. It does not blow over.', 'bad'); } } },
  ],
};

// ---------------------------------------------------------------------------
// PERKS — offered (pick 1 of 3) after each quarter you beat the target.
// `cls` restricts a perk to one CEO.
// ---------------------------------------------------------------------------
export const PERKS = {
  consultant: { name: 'McKinsey on Speed Dial', emoji: '📈', desc: '+2% growth immediately.', apply: (g) => g.growth(0.02) },
  extra_ap: { name: 'Chief of Staff', emoji: '🗂️', desc: '+1 action per quarter.', weight: 0.7, apply: (g) => { g.s.apMax += 1; } },
  bigger_hand: { name: 'Strategy Retreat', emoji: '🃏', desc: 'Draw 1 more card each quarter.', apply: (g) => { g.s.handSize += 1; } },
  offshore: { name: 'Offshore Subsidiary', emoji: '🏝️', desc: 'Recurring costs −7% immediately.', apply: (g) => g.costsPct(-0.07) },
  prfirm: { name: 'PR Firm on Retainer', emoji: '🗞️', desc: 'All reputation losses are 30% smaller.' },
  cayman: { name: 'Cayman Holdings', emoji: '💰', desc: '+$6M cash right now.', apply: (g) => g.cash(6) },
  fixer: { name: 'The Fixer', emoji: '🧹', desc: 'Skeleton risk drops to 0 and future Skeleton gains are halved.', apply: (g) => { g.s.skeletons = 0; } },
  mulligan: { name: 'Pivot Deck', emoji: '🔁', desc: 'Once per quarter, redraw your hand.' },
  kombucha: { name: 'Kombucha on Tap', emoji: '🍵', desc: '+10 morale now. Morale can never drop below 20.', apply: (g) => g.morale(10) },
  analyst: { name: 'Friendly Analyst', emoji: '🤝', desc: 'All future profit targets −8%.', apply: (g) => { g.s.targetMult *= 0.92; } },
  synergy: { name: 'Synergy', emoji: '🔗', desc: 'Every action card you play also adds $0.4M revenue that quarter.' },
  brand: { name: 'Rebrand Agency', emoji: '🎨', desc: '+12 rep immediately.', apply: (g) => g.rep(12) },
  // class-specific
  hypeman: { name: 'Professional Hype Man', emoji: '🎤', desc: 'Pivot King: +20 Hype and Hype decays half as fast.', cls: 'pivot', apply: (g) => g.meter(20) },
  loyal_cfo: { name: 'Loyal CFO', emoji: '🧾', desc: 'Legacy Emperor: restores some Institutional Trust and removes a hostile board member.', cls: 'emperor', apply: (g) => { g.s.c.trust = Math.min(10, g.s.c.trust + 3); g.s.c.hostile = Math.max(0, g.s.c.hostile - 1); } },
  burner: { name: 'Burner Phone Confiscated', emoji: '📵', desc: 'Technoking: 2am posts happen half as often. −15 Heat.', cls: 'technoking', apply: (g) => g.meter(-15) },
  think_tank: { name: 'Think Tank', emoji: '📚', desc: 'Contrarian Patriarch: +5 Influence every quarter.', cls: 'patriarch' },
};
