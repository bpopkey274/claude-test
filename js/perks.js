// Perks: what your build is made of. You start with one of three, and buy the rest in the shop. There are five slots, and at the
// end of a quarter they go off from left to right, so a + belongs to the left of an ×.
//   joke    the memo line, deadpan (docs/voice.md)
//   desc    what it does, plain and exact
//   style   which playstyle it belongs to (docs/design.md). Perks from a playstyle you already have are offered more often.
//   tiers   optional: the number it works with when you've bought it once, twice (Rare) and three times (Epic)
//   score   optional: what it does to the count at the end of a quarter: { hype: n } adds, { x: n } multiplies, { rev: n } adds
//           Revenue in thousands. Empty means it has nothing to say this time.
//   cost    in $M, when it isn't the usual 5 (7 for a Duo Perk)
//   duo     two playstyles: it's only offered once you have a Perk from both
//   apply   runs once, when you get it. Anything that should stop when you sell it is not in here
//   status  optional: what it's doing right now, shown when you tap it
//   use     optional: a button you can press once a quarter, in the Plan: { label, target, ok, can(g) -> true | why not, run }
// Each playstyle has one Perk with an ×, and that one is what a build is built around. What a Perk does outside the count is where
// it happens in engine.js: layoff(), kill(), relaunch().
import { stageOf, productName } from './products.js';
import { MAX_PEOPLE } from './people.js';
import { dealActions } from './actions.js';
import { r1, revenue, hype } from './util.js';

export const STYLES = {
  axe: { name: 'The Axe', idea: 'Headcount is a number. It can go down.' },
  closet: { name: 'The Closet', idea: 'Scandals are a business model.' },
  tiny: { name: 'The Tiny Team', idea: 'Fewer people, bigger titles.' },
  candle: { name: 'The Candle', idea: "Rest is a competitor's strategy." },
  relaunch: { name: 'The Relaunch', idea: "It isn't old. It's back." },
  graveyard: { name: 'The Graveyard', idea: "We're best known for what we stopped." },
};

const times = (x) => x.toFixed(2);
/** Every tier in words. Without a run, or for something you don't have: the first one. */
const tiered = (id, say) => (g, tier) => say(PERKS[id].tiers[(typeof tier === 'number' ? tier : g?.tier?.(id) || 1) - 1]);
export const TIER_NAMES = { 1: 'Common', 2: 'Rare', 3: 'Epic' };
const names = (list) => list.map(productName).join(', ');

export const PERKS = {
  // ---------------------------------------------------------------- The Axe
  scapegoat: {
    name: 'Scapegoat Program', style: 'axe', scene: 'A goat in a suit carrying a cardboard box of desk things',
    joke: 'He has resigned from eleven companies this year. Excellent references.',
    tiers: [1.03, 1.045, 1.06],
    desc: tiered('scapegoat', (v) => `×${v} Hype for every 20 people you have laid off this run.`), score: (g) => ({ x: g.goats }),
    status: (g) => `${g.s.fired} laid off: ×${times(g.goats)}.`,
  },
  severance: {
    name: 'Severance Package', style: 'axe', scene: 'A cardboard parcel with two legs in dress shoes sticking out',
    joke: 'We thank Greg for his service. Greg ships Tuesday.',
    desc: "Laying off 20 people pays 10% of a quarter's Revenue, up to 30% a quarter.",
    status: (g) => `${revenue(g.slice(0.1))} for 20 people right now.`,
  },
  openfloor: {
    name: 'Open Floor Plan', style: 'axe', scene: 'An office with a trapdoor open where a desk used to be',
    joke: 'Collaboration is up. Some of it is coming from below.',
    desc: 'Layoffs cost no morale. Once a quarter, open the trapdoor: 20 people go, without using an Action.',
    status: (g) => `Headcount is ${g.s.headcount}.`,
    use: { label: 'Open it', can: (g) => g.s.headcount > 40 || 'Nobody left to fall', run: (g) => { g.layoff(20); g.log('The trapdoor opened. 20 people have been reassigned to downstairs.', 'info'); } },
  },
  // ---------------------------------------------------------------- The Closet
  skeletoncrew: {
    name: 'Skeleton Crew', style: 'closet', scene: 'A skeleton wearing an office lanyard and badge',
    joke: 'Low salary, no lunch breaks, knows where everything is buried.',
    tiers: [1.05, 1.08, 1.11],
    desc: tiered('skeletoncrew', (v) => `×${v} Hype for every 10% of Skeleton risk.`), score: (g) => ({ x: g.power('skeletoncrew') ** (g.s.skeletons / 10) }),
    status: (g) => `×${times(g.power('skeletoncrew') ** (g.s.skeletons / 10))} right now.`,
  },
  badpress: {
    name: 'No Such Thing as Bad Press', style: 'closet', scene: 'A CEO giving a thumbs up in front of a burning headquarters',
    joke: 'The photo tested very well with men aged 18 to 34.',
    tiers: [0.45, 0.7, 1],
    desc: tiered('badpress', (v) => `When a scandal hits, earn ${Math.round(v * 100)}% of a quarter's Revenue on the spot.`),
    status: (g) => `${Math.round(g.s.skeletons)}% chance of a scandal. It would pay ${revenue(g.slice(g.power('badpress')))}.`,
  },
  shredder: {
    name: 'Chief Shredding Officer', style: 'closet', scene: 'A paper shredder in a tie at the head of a boardroom table',
    joke: 'He attended every meeting. There are no minutes.',
    tiers: [0.2, 0.3, 0.4],
    desc: tiered('shredder', (v) => `Once a quarter: turn 15% of Skeleton risk into ${Math.round(v * 100)}% of a quarter's Revenue.`),
    status: (g) => `It would pay ${revenue(g.slice(g.power('shredder')))} right now.`,
    use: { label: 'Shred', can: (g) => g.s.skeletons >= 15 || 'Needs 15% Skeleton risk', run: (g) => { g.skeletons(-15); g.earn(g.slice(g.power('shredder')), 'Chief Shredding Officer'); g.log('Several boxes are no longer boxes.', 'good'); } },
  },
  // ---------------------------------------------------------------- The Tiny Team
  hats: {
    name: 'Wearing Many Hats', style: 'tiny', scene: 'One man wearing a tower of nine different hats',
    joke: 'He is also the fire marshal. There has been a fire.',
    tiers: [1.06, 1.09, 1.12],
    desc: tiered('hats', (v) => `×${v} Hype for every one of your ${MAX_PEOPLE} people you don't have.`), score: (g) => ({ x: g.power('hats') ** (MAX_PEOPLE - g.s.people.length) }),
    status: (g) => `${MAX_PEOPLE - g.s.people.length} empty: ×${times(g.power('hats') ** (MAX_PEOPLE - g.s.people.length))}.`,
  },
  lonewolf: {
    name: 'Lone Wolf', style: 'tiny', scene: 'A wolf in a blazer, alone at a desk, typing',
    joke: 'Not a team player. HR has stopped asking.',
    desc: 'Someone working alone on a product counts double.',
    status: (g) => { const p = g.s.products.filter((x) => g.team(x).length === 1); return p.length ? `Alone on ${names(p)}.` : 'Nobody is alone right now.'; },
  },
  tenx: {
    name: 'The 10x Engineer', style: 'tiny', scene: 'An employee ten times normal size, folded under a normal desk',
    joke: 'The chair was a one-time expense. So was the ceiling.',
    desc: 'Your highest-level person counts double and costs double.',
    status: (g) => (g.star ? `Currently ${g.star.name}.` : 'You have nobody.'),
  },
  // ---------------------------------------------------------------- The Candle
  burning: {
    name: 'Burning Both Ends', style: 'candle', scene: 'A candle in a tie, lit at both ends, holding a coffee',
    joke: 'She is fine. She has said so four times. She is shorter than yesterday.',
    desc: 'Burned-out people keep working, with +1 in every skill. −3 morale a quarter for each of them.',
    status: (g) => { const n = g.s.people.filter((e) => g.isOut(e)).length; return n ? `${n} burning right now.` : 'Nobody is burned out yet.'; },
  },
  hamster: {
    name: 'The Hamster Wheel', style: 'candle', scene: 'Three hamsters in lanyards running in a wheel wired to the servers',
    joke: 'Renewable energy. The hamsters have asked what "renewable" means.',
    tiers: [1.2, 1.3, 1.4],
    desc: tiered('hamster', (v) => `×${v} Hype. Every quarter, one of your people burns out.`), score: (g) => ({ x: g.power('hamster') }),
  },
  nappods: {
    name: 'Nap Pods', style: 'candle', scene: 'An open coffin with a pillow, a USB port and a company logo',
    joke: 'Employees emerge transformed. Legal would like us to say "refreshed."',
    desc: 'Everyone who misses a quarter comes back a level higher.',
  },
  // ---------------------------------------------------------------- The Relaunch
  newbox: {
    name: 'New Box', style: 'relaunch', scene: 'The same dented toaster inside a beautiful new box',
    joke: 'Same product. The box has been on a journey.',
    desc: 'Once a quarter: relaunch a product without using your release.',
    use: { label: 'Relaunch', target: 'product', ok: (g, p) => p.age > 0 && g.canPay(g.relaunchCost(p)), run: (g, p) => { g.pay(g.relaunchCost(p)); g.relaunch(p); g.log(`${productName(p)} is in a new box. Do not shake it.`, 'good', `product:${p.id}`); } },
  },
  ribbon: {
    name: 'Ribbon Cutting', style: 'relaunch', scene: 'Enormous gold scissors about to cut a very small ribbon',
    joke: 'The scissors cost more than the product. The scissors are the product.',
    tiers: [3, 5, 7], score: (g) => ({ hype: g.power('ribbon') * g.s.products.filter((p) => stageOf(p) === 'launch').length }),
    desc: tiered('ribbon', (v) => `+${v} Hype for every product in Launch.`),
    status: (g) => { const p = g.s.products.filter((x) => stageOf(x) === 'launch'); return p.length ? `Helping ${names(p)}.` : 'Nothing is in Launch.'; },
  },
  sequel: {
    name: 'The Sequel Department', style: 'relaunch', scene: 'A cinema poster of a toaster with a very large number 4',
    joke: 'They have written parts five to nine. They are waiting for part two to fail.',
    tiers: [1.06, 1.08, 1.1],
    desc: tiered('sequel', (v) => `×${v} Hype for every relaunch from now on.`), score: (g) => ({ x: g.power('sequel') ** (g.s.perkData.sequels || 0) }),
    status: (g) => `×${times(g.power('sequel') ** (g.s.perkData.sequels || 0))} right now.`,
  },
  // ---------------------------------------------------------------- The Graveyard
  wake: {
    name: 'Estate Sale', style: 'graveyard', scene: 'A gravestone with a price tag hanging from it',
    joke: 'Everything must go. It has gone. Everything else must go.',
    tiers: [0.25, 0.4, 0.6],
    desc: tiered('wake', (v) => `Killing a product pays ${Math.round(v * 100)}% of a quarter's Revenue.`),
    status: (g) => `The next one pays ${revenue(g.slice(g.power('wake')))}.`,
  },
  uncancelled: {
    name: 'Nobody Cancelled', style: 'graveyard', scene: 'A ghost at a kitchen table, opening a monthly bill',
    joke: 'The product is gone. The subscription is thriving.',
    tiers: [1.08, 1.1, 1.12],
    desc: tiered('uncancelled', (v) => `×${v} Hype for every product in your graveyard.`), score: (g) => ({ x: g.power('uncancelled') ** g.s.graveyard.length }),
    status: (g) => `×${times(g.power('uncancelled') ** g.s.graveyard.length)} right now.`,
  },
  compost: {
    name: 'Fertile Ground', style: 'graveyard', scene: 'A green shoot growing out of a small grave, wearing a tag that says V1',
    joke: 'We learned so much from the last one. Mostly where it is.',
    tiers: [0.25, 0.4, 0.6],
    desc: tiered('compost', (v) => `Once you have a graveyard, everything you launch is ${Math.round(v * 100)}% bigger.`),
    status: (g) => (g.s.graveyard.length ? 'The ground is ready.' : 'Nothing is buried yet.'),
  },
  // ---------------------------------------------------------------- Duo Perks: two playstyles, one very bad idea
  pallbearers: {
    name: 'The Pallbearers', duo: ['axe', 'graveyard'], scene: 'Six office workers carrying a coffin shaped like a toaster',
    joke: 'Six people carried it out. Nobody has told them it was a group interview.',
    desc: 'Every product you kill lays off 40 people.',
  },
  fallguys: {
    name: 'Fall Guys', duo: ['axe', 'closet'], scene: 'A line-up of twenty office workers holding the same number',
    joke: 'The investigation is over. It was twenty people, and they were all Greg.',
    desc: 'Every Curveball lays off 20 people and adds 8% Skeleton risk, also when you handle it.',
  },
  awake: {
    name: 'The Last One Awake', duo: ['tiny', 'candle'], scene: 'One wide-eyed person at midnight behind a wall of empty coffee cups',
    joke: 'She is four departments. Two of them are not speaking.',
    desc: 'With 4 people or fewer, ×1.25 Hype for every one of them who is burned out.', score: (g) => ({ x: g.s.people.length <= 4 ? 1.25 ** g.s.people.filter((e) => g.isOut(e)).length : 1 }),
    status: (g) => `${g.s.people.length} people, ${g.s.people.filter((e) => g.isOut(e)).length} burned out.`,
  },
  offbooks: {
    name: 'Off the Books', duo: ['closet', 'candle'], scene: 'A second, smaller ledger hidden inside a hollowed-out ledger',
    joke: 'The overtime does not exist. It has been a very good year for it.',
    desc: 'Whenever someone burns out, you get $1.0M cash.',
  },
  defense: {
    name: 'The Rebrand Defense', duo: ['closet', 'relaunch'], scene: 'A product in a fake moustache standing next to its own wanted poster',
    joke: 'The old name is under investigation. The new name has never met it.',
    desc: "Every relaunch earns 25% of a quarter's Revenue and adds 8% Skeleton risk.",
  },
  undead: {
    name: 'Undead Edition', duo: ['relaunch', 'graveyard'], scene: 'A hand reaching out of a grave holding a brand new product box',
    joke: 'Version three is out. Version two has started knocking.',
    desc: 'Every relaunch also puts the old version in your graveyard.',
  },
  // ---------------------------------------------------------------- everyone
  extra_ap: {
    name: 'Chief of Staff', scene: 'An assistant with six arms, each holding a different phone', weight: 0.7,
    joke: 'She has already read this memo, replied to it and scheduled your regret.',
    desc: 'Every quarter you draw 1 more Action, and may play 1 more.', cost: 7,
  },
  bigger_hand: {
    name: 'Strategy Retreat', scene: 'A hand with seven fingers fanning out playing cards',
    joke: 'Three days in a cabin. You came back with more options and fewer directors.',
    desc: 'Every quarter you draw 2 more Actions to choose from, and get 1 more Swap.',
  },
  prfirm: {
    name: 'PR Firm on Retainer', scene: 'A sheepdog in a blazer herding a flock of reporters',
    joke: 'The incident is now a journey.',
    desc: 'You lose half as much rep. +10 rep now.', apply: (g) => g.rep(10),
  },
  fixer: {
    name: 'The Fixer', scene: 'A janitor in sunglasses mopping around a chalk outline',
    joke: 'He came with the building. Nobody has asked which building.',
    desc: 'Skeleton risk drops to 0, and grows half as fast from now on.', apply: (g) => { g.s.skeletons = 0; },
  },
  mulligan: {
    name: 'Pivot Deck', scene: 'A slide deck going into a paper shredder and coming out as a new slide deck',
    joke: 'Slide one says the previous strategy was always temporary.',
    desc: 'Once a quarter: swap your whole hand for a new one, without using a Swap.',
    use: { label: 'Swap the hand', run: (g) => { dealActions(g); g.log('The strategy deck has been replaced. The old one was a draft. So is this one.', 'info'); } },
  },
  kombucha: {
    name: 'Kombucha on Tap', scene: 'A beer tap with green kombucha and something with eyes floating in the glass',
    joke: 'It is alive. So, technically, is the culture.',
    desc: '+12 morale now. Morale can never drop below 25.', apply: (g) => g.morale(12),
  },
  synergy: {
    name: 'Synergy', scene: 'A two-headed employee shaking hands with himself',
    joke: 'Two roles have been combined. Both of them were Dave.',
    tiers: [1, 1.5, 2], score: (g) => ({ hype: g.power('synergy') * g.s.played.length }),
    desc: tiered('synergy', (v) => `+${v} Hype for every Action you played this quarter.`),
    status: (g) => `+${r1(g.power('synergy') * g.s.played.length)} Hype right now.`,
  },
  consultant: {
    name: 'The Consultant', scene: 'A man in a suit holding up a mirror to a colleague and an invoice to you', cost: 8, weight: 0.8,
    joke: 'He repeated what she said, in a better jacket.',
    desc: 'Does to Hype and Revenue what the Perk to its right does.', score: (g) => { const next = g.s.perks[g.s.perks.indexOf('consultant') + 1]; return next ? PERKS[next].score?.(g) || {} : {}; },
    status: (g) => { const next = g.s.perks[g.s.perks.indexOf('consultant') + 1]; return !next ? 'Nobody is standing to its right.' : PERKS[next].score ? `Agrees with ${PERKS[next].name}.` : `${PERKS[next].name} gives it nothing to repeat.`; },
  },
  warchest: {
    name: 'Rainy Day Fund', scene: 'A piggy bank in a raincoat under a very small umbrella',
    joke: 'It has been raining since March. We are waiting for a better rain.',
    tiers: [1, 1.5, 2], desc: tiered('warchest', (v) => `+${v} Hype for every $2M of cash you have, up to $20M.`), score: (g) => ({ hype: g.power('warchest') * Math.floor(Math.max(0, Math.min(20, g.s.cash)) / 2) }),
    status: (g) => `+${r1(g.power('warchest') * Math.floor(Math.max(0, Math.min(20, g.s.cash)) / 2))} Hype right now.`,
  },
  encore: {
    name: 'Standing Ovation', scene: 'A toaster taking a bow on a stage covered in roses',
    joke: 'They clapped until the doors were unlocked.',
    desc: 'Your best product counts twice.', cost: 6, score: (g) => ({ rev: Math.max(0, ...g.s.products.map((p) => g.earns(p))) }),
  },
  cleandesk: {
    name: 'Clean Desk Policy', scene: 'A completely empty office with one pencil in the middle of the floor',
    joke: 'The desks were the first thing to go.',
    tiers: [1.25, 1.35, 1.5], desc: tiered('cleandesk', (v) => `×${v} Hype for every Perk slot you leave empty.`), score: (g) => ({ x: g.power('cleandesk') ** g.freeSlots }),
    status: (g) => `${g.freeSlots} empty: ×${times(g.power('cleandesk') ** g.freeSlots)}.`,
  },
  trophycase: {
    name: 'Trophy Case', scene: 'A glass cabinet full of trophies for the same small achievement',
    joke: 'The largest one is for the cabinet.',
    tiers: [1.5, 2.25, 3], desc: tiered('trophycase', (v) => `+${v} Hype for every Target you have beaten this run.`), score: (g) => ({ hype: g.power('trophycase') * g.s.history.filter((x) => x.hit).length }),
    status: (g) => `+${r1(g.power('trophycase') * g.s.history.filter((x) => x.hit).length)} Hype right now.`,
  },
  poster: {
    name: 'Motivational Poster', scene: 'A framed poster of an eagle carrying away a smaller motivational poster',
    joke: 'It says TEAMWORK. One person was paid to put it up.',
    tiers: [1.5, 1.75, 2], desc: tiered('poster', (v) => `×${v} Hype when your Play is a Campaign or The Master Plan.`), score: (g) => ({ x: ['campaign', 'masterplan'].includes(g.play?.id) ? g.power('poster') : 1 }),
    status: (g) => (['campaign', 'masterplan'].includes(g.play?.id) ? 'It is working.' : 'Nobody has looked at it yet this quarter.'),
  },
  // ---------------------------------------------------------------- one per CEO
  hypeman: {
    name: 'Professional Hype Man', scene: 'A man with a megaphone standing in front of another man with a megaphone', cls: 'pivot',
    joke: 'He introduces you to rooms you are already in.',
    desc: '+20 Buzz now, and Buzz fades half as fast.', apply: (g) => g.meter(20),
  },
  loyal_cfo: {
    name: 'Loyal CFO', scene: 'An old bulldog in a bow tie guarding a stack of ledgers', cls: 'emperor',
    joke: 'He has never questioned a number. He growls at people who do.',
    desc: 'The Board forgives your Overrides. Everything costs 10% less.', apply: (g) => { g.s.c.overrides = 0; },
  },
  burner: {
    name: 'Burner Phone Confiscated', scene: 'A smartphone locked inside a birdcage', cls: 'technoking',
    joke: 'It still lights up at 2am. The lawyers take turns sitting with it.',
    desc: 'No more posts at 2am. −20 Heat now.', apply: (g) => g.meter(-20),
  },
  think_tank: {
    name: 'Think Tank', scene: 'A fish tank full of floating brains in little graduation caps', cls: 'patriarch',
    joke: 'The brains are independent. They have reached your conclusions on their own.',
    desc: '+6 Influence every quarter. +10 now.', apply: (g) => g.meter(10),
  },
};
