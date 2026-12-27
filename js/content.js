// Curveballs ("events" in code): one a quarter, known before you plan. It stops the quarter around week 5 unless you play an
// Action on it. weak: the kind of Action (TOPICS) that pays when you do. Every item has a `scene`: one plain
// sentence saying what its picture shows. How it is drawn lives in art/<style>/, looked up by id.
//   on      true, or (g, p) => bool: it's about one of your products, the best-earning one that fits. ctx.p in the effects.
//   cond    hides a Curveball or a choice. `cost`: cash, greys out a choice you can't afford.
//   run     (g, { p }) => what happens. Money for the quarter through g.earn(), cash through `cost` or g.cash().
import { def, stageOf, productName } from './products.js';
import { MAX_PEOPLE, makeOwn } from './people.js';
import { r2, signed } from './util.js';

const PREFIX = ['Hyper', 'Quantum', 'Synergi', 'Block', 'Neuro', 'Cloud', 'Omni', 'Meta', 'Flux', 'Zen', 'Vex', 'Lumi'];
const SUFFIX = ['ly', 'Labs', 'io', 'Corp', 'Works', 'Stack', 'Verse', 'Systems', 'ify', 'Dynamics'];
export const companyName = (g) => `${g.pick(PREFIX)}${g.pick(SUFFIX)}`;

const money = (share) => (g) => `${signed(g.slice(share))} this quarter.`;
const gain = (g, share, label) => g.earn(g.slice(share), label);
const lose = (g, share, label) => g.earn(-g.slice(share), label);
const NOW = { quarter: true };
const moves = (g, p) => !def(p).forever; // Demand can go up and down
const likeable = (g) => g.s.people.filter((e) => e.skills.sales >= 3 && !g.isOut(e)).sort((a, b) => b.skills.sales - a.skills.sales)[0];

export const EVENTS = [
  {
    id: 'downturn', weak: 'money', scene: 'A bear in a three-piece suit sitting behind the CEO\'s desk', title: 'Market Downturn',
    text: 'A bear in a three-piece suit is sitting at your desk. He has moved your family photos.',
    choices: [
      { label: 'Offer him your chair', desc: (g) => `${signed(-g.slice(0.15))} this quarter.`, run: (g) => lose(g, 0.15, 'Market Downturn') },
      { label: 'Hibernate', desc: '−40 headcount. −8 morale.', run: (g) => g.layoff(40, { morale: 8 }) },
      { label: 'Buy whatever the bear is selling', cost: 2, desc: '65%: all products earn 12% more, all run. 35%: nothing.', run: (g) => { if (g.luck(0.65)) { g.all(0.12); g.log('The bear was selling at the bottom. He has asked for his chair back.', 'good'); } else g.log('The bear was selling honey. It is still down 40%.', 'bad'); } },
    ],
  },
  {
    id: 'clone', weak: 'stunts', on: moves, scene: 'A cat in a suit identical to the CEO\'s, presenting the same slide deck', title: 'A Competitor Clones You',
    text: 'The rival CEO is a copycat. He is an actual cat. He is wearing your exact outfit and is on slide nine of your deck.',
    choices: [
      { label: 'Knock his prices off the table', desc: '−15 Demand. +8 rep.', run: (g, { p }) => { g.demand(p, -15); g.rep(8); } },
      { label: 'Serve him papers', cost: 1.5, desc: (g) => `50%: ${signed(g.slice(0.35))} this quarter. 50%: nothing.`, run: (g) => { if (g.luck(0.5)) { gain(g, 0.35, 'A Competitor Clones You'); g.log('The judge had a dog. We won.', 'good'); } else g.log('He sat on the papers. He is still sitting on them.', 'bad'); } },
      { label: 'Pretend you own a dog', desc: '−8% Skeleton risk. −6 rep.', run: (g) => { g.skeletons(-8); g.rep(-6); } },
    ],
  },
  {
    id: 'viral', weak: 'stunts', on: moves, scene: 'A phone with little legs dancing in front of a crowd', title: 'You Went Viral',
    text: 'Your product has learned to dance. 40 million people have watched it. None of them can say what it does.',
    choices: [
      { label: 'Give the dance a budget', cost: 1, desc: 'It earns double for the rest of this quarter. +5 rep.', run: (g, { p }) => { g.boost(p, 1, NOW); g.rep(5); } },
      { label: 'Let it dance', desc: '+20 Demand.', run: (g, { p }) => g.demand(p, 20) },
    ],
  },
  {
    id: 'talent_show', weak: 'rest', scene: 'A microphone on a stand and 212 raised hands', title: 'All-Hands Q&A Goes Off Script',
    text: 'Question one, live, in front of everyone: why did executive bonuses go up the week the snacks went away? There are 212 hands behind it.',
    choices: [
      { label: (g) => { const e = likeable(g); return e ? `Pass the microphone to ${e.name}` : 'Pass the microphone to someone likeable'; }, desc: (g) => (likeable(g) ? '+14 morale.' : 'There is nobody like that. −14 morale.'), run: (g) => g.morale(likeable(g) ? 14 : -14) },
      { label: 'Reinstate the pretzels', cost: 1, desc: '+8 morale.', run: (g) => g.morale(8) },
      { label: 'Answer it honestly', desc: '−10 morale. +8 rep. −10% Skeleton risk.', run: (g) => { g.morale(-10); g.rep(8); g.skeletons(-10); } },
    ],
  },
  {
    id: 'glassdoor', weak: 'rest', scene: 'A glass front door covered in one-star stickers', title: 'Glassdoor Exposé',
    text: 'The front door is covered in one-star stickers. One review calls the culture "a hostage situation with snacks." It is the most helpful review.',
    choices: [
      { label: 'Apologize from behind the glass', desc: '−8 rep. +8 morale.', run: (g) => { g.rep(-8); g.morale(8); } },
      { label: 'Leave ourselves five stars', desc: '+10 rep. +12% Skeleton risk.', run: (g) => { g.rep(10); g.skeletons(12); } },
      { label: 'Buy back the stars', cost: 1.5, desc: '+14 morale. +4 rep.', run: (g) => { g.morale(14); g.rep(4); } },
    ],
  },
  {
    id: 'regulator', weak: 'rules', cond: (g) => g.s.quarter >= 2, scene: 'A very large eye behind a magnifying glass at the office window', title: 'Regulators Come Knocking',
    text: 'A very large magnifying glass has appeared at the window. There is an eye in it. The eye has a few questions.',
    choices: [
      { label: 'Draw the blinds and pay', cost: 2, desc: 'Nothing else happens.' },
      { label: 'Stare back', desc: (g) => `55%: nothing. 45%: ${signed(-g.slice(0.45))} this quarter, −8 rep.`, run: (g) => { if (g.luck(0.55)) g.log('The eye blinked first.', 'good'); else { lose(g, 0.45, 'Regulators Come Knocking'); g.rep(-8); g.log('It does not blink. That was one of the questions.', 'bad'); } } },
      { label: 'Show it the filing cabinet', desc: '−15% Skeleton risk. −10 rep.', run: (g) => { g.skeletons(-15); g.rep(-10); } },
    ],
  },
  {
    id: 'union', weak: 'rest', cond: (g) => g.s.headcount >= 120, scene: 'A forklift holding a very well-made picket sign', title: 'Unionization Drive',
    text: 'The forklifts are on strike. They have signs. The signs are very well made, which is the first anyone has heard of the design team.',
    choices: [
      { label: "Shake the forklift's fork", desc: 'Headcount costs 10% more, all run. +16 morale. +4 rep.', run: (g) => { g.s.headPay = r2(g.s.headPay * 1.1); g.morale(16); g.rep(4); } },
      { label: 'Hire someone who used to be a wall', cost: 1, desc: '−14 morale. −6 rep.', run: (g) => { g.morale(-14); g.rep(-6); } },
      { label: 'Wait for them to run out of propane', desc: 'All products earn 25% less for the rest of this quarter.', run: (g) => g.all(-0.25, NOW) },
    ],
  },
  {
    id: 'whale', weak: 'money', on: true, scene: 'A whale in a tie wedged into a small meeting room', title: 'Enterprise Whale',
    text: (g, { p }) => `A whale is wedged into the small meeting room. He would like 4,000 of ${productName(p)}, and a bigger door.`,
    choices: [
      { label: 'Remove the wall and sign', desc: (g) => `${signed(g.slice(0.35))} this quarter. Someone burns out.`, run: (g, { p }) => { gain(g, 0.35, 'Enterprise Whale'); const team = g.team(p).filter((e) => !g.isOut(e)); g.burn(team.length ? g.pick(team) : g.anyone()); } },
      { label: 'Return him to the sea', desc: '+8 morale. +3 rep.', run: (g) => { g.morale(8); g.rep(3); } },
    ],
  },
  {
    id: 'breach', weak: 'gadgets', scene: 'A server leaking into a bucket labelled "Cloud"', title: 'Data Breach',
    text: 'A server is leaking. Facilities has put a bucket under it. The bucket is labelled "Cloud".',
    choices: [
      { label: 'Tell the customers what was in the bucket', cost: 1, desc: '−8 rep.', run: (g) => g.rep(-8) },
      { label: 'Get a bigger bucket', desc: '+18% Skeleton risk.', run: (g) => g.skeletons(18) },
      { label: 'Sell what is in the bucket', desc: (g) => `${signed(g.slice(0.2))} this quarter. +25% Skeleton risk.`, run: (g) => { gain(g, 0.2, 'Data Breach'); g.skeletons(25); } },
    ],
  },
  {
    id: 'activist', weak: 'cuts', cond: (g) => !!g.s.nextBoard && g.s.quarter >= 2, scene: 'A shark in a suit dripping on a boardroom carpet', title: 'Activist Investor',
    text: 'A shark in a suit is dripping on the boardroom carpet. He owns 6% of the company and has notes.',
    choices: [
      { label: 'Give him a seat and a towel', desc: 'Every Target from now on is 5% lower. Every director starts the next Board Meeting with 1 more patience.', run: (g) => { g.s.targetMult = r2(g.s.targetMult * 0.95); g.s.boardBonus += 1; } },
      { label: 'Fill the boardroom with jellyfish', cost: 1.5, desc: 'Every director starts the next Board Meeting with 1 less patience.', run: (g) => { g.s.boardBonus -= 1; } },
      { label: 'Read his notes', desc: '−30 headcount. −6 morale.', run: (g) => g.layoff(30, { morale: 6 }) },
    ],
  },
  {
    id: 'celebrity', weak: 'stunts', on: true, scene: 'A film star holding a keyboard upside down', title: 'Celebrity Endorsement',
    text: 'A film star would like to be your Chief Creative Officer. They are holding the keyboard upside down and getting better results.',
    choices: [
      { label: 'Do not correct the keyboard', cost: 2, desc: 'It earns 25% more, all run. +8 rep.', run: (g, { p }) => { g.boost(p, 0.25); g.rep(8); } },
      { label: 'Say you loved the second film', desc: '+2 morale.', run: (g) => g.morale(2) },
    ],
  },
  {
    id: 'nft', weak: 'shady', scene: 'An intern holding up a picture of a monkey, and a falling price', title: 'Your Intern Suggests NFTs',
    text: 'The intern has a picture of a monkey. It was worth $4M on Tuesday. It is now Wednesday.',
    choices: [
      { label: 'Buy the monkey', cost: 1.5, desc: (g) => `30%: ${signed(g.slice(1.1))} this quarter. 70%: −8 rep.`, run: (g) => { if (g.luck(0.3)) { gain(g, 1.1, 'Your Intern Suggests NFTs'); g.log('It is Thursday. The monkey is back.', 'good'); } else { g.rep(-8); g.log('It is Thursday. The monkey has a second monkey. Neither is worth anything.', 'bad'); } } },
      { label: 'Let the intern keep the monkey', desc: '−3 morale.', run: (g) => g.morale(-3) },
    ],
  },
  {
    id: 'metaverse', weak: 'gadgets', scene: 'A consultant in a headset shaking hands with a potted plant', title: 'Pivot to the Metaverse?',
    text: 'A consultant in a headset is shaking hands with a potted plant. He says the meeting is going very well.',
    choices: [
      { label: 'Join the meeting', cost: 1.5, desc: '15%: all products earn 40% more, all run. 85%: nothing.', run: (g) => { if (g.luck(0.15)) { g.all(0.4); g.log('The plant signed. It has a very large network.', 'good'); } else g.log('The plant will circle back.', 'bad'); } },
      { label: 'Water the plant', desc: '+4 morale.', run: (g) => g.morale(4) },
    ],
  },
  {
    id: 'supply', weak: 'money', on: true, scene: 'An enormous chain with one link missing, and a postcard hanging in the gap', title: 'Supply Chain Crisis',
    text: 'We depend on an enormous chain. One link is missing. The link is on vacation.',
    choices: [
      { label: 'Hold the chain together by hand', desc: 'Someone burns out.', cond: (g) => g.s.people.some((e) => !e.founder && !g.isOut(e)), run: (g) => { if (!g.burn(g.anyone((e) => e.quirk !== 'loyal'))) g.log('Everyone had a turn. Nobody minded.', 'good'); } },
      { label: 'Let the customers hold it', desc: 'It earns half as much for the rest of this quarter.', run: (g, { p }) => g.boost(p, -0.5, NOW) },
      { label: 'Fly out and get the link', cost: 2, desc: '+3 morale. The link has a tan.', run: (g) => g.morale(3) },
    ],
  },
  {
    id: 'grant', weak: 'rules', scene: 'A fire hose spraying banknotes at people with umbrellas held upside down', title: 'Government Subsidy',
    text: 'The government is spraying money at anyone with "innovation" in their mission statement. We have added it. Twice.',
    choices: [
      { label: 'Stand in the spray', desc: money(0.25), run: (g) => gain(g, 0.25, 'Government Subsidy') },
      { label: 'Stand in the spray and wave', desc: (g) => `${signed(g.slice(0.35))} this quarter. +12% Skeleton risk.`, run: (g) => { gain(g, 0.35, 'Government Subsidy'); g.skeletons(12); } },
      { label: 'Point the hose at the staff', desc: '+12 morale.', run: (g) => g.morale(12) },
    ],
  },
  {
    id: 'rto', weak: 'rest', scene: 'An office building with arms pulling in people on their sofas', title: 'Return-to-Office Debate',
    text: 'The office has grown arms. It is dragging people back in, some of them still on their sofas.',
    choices: [
      { label: 'Let the building have them', desc: 'All products earn 8% more, all run. −14 morale.', run: (g) => { g.all(0.08); g.morale(-14); } },
      { label: 'Rent the building to someone it likes', desc: (g) => `${signed(g.slice(0.15))} this quarter. +6 morale.`, run: (g) => { gain(g, 0.15, 'Return-to-Office Debate'); g.morale(6); } },
    ],
  },
  {
    id: 'rat', weak: 'shady', scene: 'A rat in a navy suit and a red tie', title: 'Rat in the Company',
    text: 'Someone has been leaking secrets. Security checked the vents. He has a badge, a corner office and a 4.8 performance rating.',
    choices: [
      { label: 'Escort him out', cost: 1, desc: '−12% Skeleton risk.', run: (g) => g.skeletons(-12) },
      {
        label: 'Promote him', desc: 'He joins your people: level 3, best at Sales, +1 in every skill. +4% Skeleton risk every quarter.', cond: (g) => g.s.people.length < MAX_PEOPLE,
        run: (g) => { const e = makeOwn(g, { quirk: 'snake', joke: 'Has a 4.8 performance rating. He gave it to himself.', best: 'sales', level: 3 }); g.join({ ...e, name: 'The Rat', title: 'Head of Information', look: { ...e.look, species: 'rat' } }); },
      },
      { label: 'Put out some cheese', desc: '50%: −18% Skeleton risk. 50%: −8 morale.', run: (g) => { if (g.luck(0.5)) { g.skeletons(-18); g.log('He took the cheese. He also took minutes.', 'good'); } else { g.morale(-8); g.log('Accounting ate the cheese.', 'bad'); } } },
    ],
  },
  {
    id: 'elephant', weak: 'rules', scene: 'An elephant with a notepad in a crowded meeting room', title: 'The Elephant in the Room',
    text: 'He has been in every meeting since March. Nobody has said anything. He has the notes.',
    choices: [
      { label: 'Address him directly', desc: '−8 morale. −18% Skeleton risk.', run: (g) => { g.morale(-8); g.skeletons(-18); } },
      { label: 'Book a larger room', cost: 1, desc: '+7 morale.', run: (g) => g.morale(7) },
      { label: 'Continue the meeting', desc: '+10% Skeleton risk.', run: (g) => g.skeletons(10) },
    ],
  },
  {
    id: 'cow', weak: 'gadgets', on: (g, p) => stageOf(p) === 'boom', scene: 'A cow in pearls standing on a pile of money in a boardroom', title: 'The Cash Cow',
    text: 'She accounts for 60% of revenue. She would like to discuss her future.',
    choices: [
      { label: 'Milk her', desc: (g) => `${signed(g.slice(0.35))} this quarter. Your best product in Boom loses 35 Demand.`, run: (g, { p }) => { gain(g, 0.35, 'The Cash Cow'); g.demand(p, -35); } },
      { label: 'Let her graze', desc: 'It earns 20% more, all run.', run: (g, { p }) => g.boost(p, 0.2) },
    ],
  },
  {
    id: 'ducks', weak: 'rules', scene: 'Six ducks in ties, in a perfect line, outside your office', title: 'Your Ducks Are in a Row',
    text: 'It took eleven months. They are looking at you. Nobody planned for what happens next.',
    choices: [
      { label: 'Give them a product', desc: 'Your weakest product earns 60% more, all run.', run: (g) => { const p = [...g.s.products].sort((a, b) => g.earns(a) - g.earns(b))[0]; if (p) { g.boost(p, 0.6); g.log(`The ducks now run ${productName(p)}. They have cancelled every meeting that isn't in a line.`, 'good'); } } },
      { label: 'Ask them to break into pairs', desc: '+10 morale. The row is gone.', run: (g) => { g.morale(10); g.log('Three pairs. One of the pairs is not speaking.', 'info'); } },
    ],
  },
];

export const SCANDAL_EVENT = {
  id: 'scandal', weak: 'shady', scene: 'A closet bursting open, and skeletons in lanyards walking out', title: 'The Skeletons Come Out',
  text: 'The closet has burst open. The skeletons have lanyards and a spokesperson. The spokesperson is very good.',
  choices: [
    { label: 'Point at the CFO', desc: '−14 rep. −12 morale.', run: (g) => { g.rep(-14); g.morale(-12); } },
    { label: 'Tour the country being sorry', desc: (g) => `${signed(-g.slice(0.3))} this quarter. −5 rep.`, run: (g) => { lose(g, 0.3, 'The Skeletons Come Out'); g.rep(-5); } },
    { label: 'Say it was always a walk-in closet', desc: '50%: it blows over. 50%: −25 rep. All products earn 10% less, all run.', run: (g) => { if (g.luck(0.5)) g.log('A celebrity breakup takes over the news. The skeletons are asked to wait.', 'good'); else { g.rep(-25); g.all(-0.1); g.log('The skeletons had receipts. They had filed them.', 'bad'); } } },
  ],
};
