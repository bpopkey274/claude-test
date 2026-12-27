// Actions: the hand you play in the Plan. You draw three a quarter: one for a product, one for people, one for the company.
// Each can be played for what it says, or on the Curveball. Launching and relaunching are releases, in engine.js.
//   joke    the memo line (docs/voice.md)
//   desc    what it does, plain and exact. A function when the number depends on the run.
//   cost    in $M of cash, before the price rise. Never comes out of profit.
//   tags    what it is to the people who love or hate that kind of thing (TOPICS in people.js)
//   target  'product' or 'person': you pick which. ok(g, target) says who qualifies.
//   combo   { after, desc }: it does this if something with the tag `after` happened earlier this quarter. 'launch' counts
//           launches and relaunches. run() gets told in its third argument. This is how one Action sets up the next.
//   gamble  there is a roll in it, so the screen doesn't promise a forecast
//   cls     only this CEO is offered it
// Money coming in now goes through g.earn() (profit) or g.cash() (not profit).
import { stageOf, productName, def, BOOM, PRODUCTS } from './products.js';
import { MAX_PEOPLE, MAX_LEVEL, CHARACTERS, TOPICS, makeCharacter, makeOwn, raiseTo, stepUp } from './people.js';
import { fmt, r2, signed, plus } from './util.js';

const room = (g) => (g.s.people.length >= MAX_PEOPLE ? 'You already know 8 people' : g.levels < g.payrollMax || 'Over the payroll limit');
const floor = (g) => g.freeFloors > 0 || 'Every floor is taken';
const NOW = { quarter: true };
const later = (g, id, quarters, data) => g.later(`action:${id}`, quarters, data);

export const ACTIONS = {
  // =============================================================== products
  marketing: {
    name: 'Marketing Blitz', kind: 'product', cost: 1, tags: ['stunts', 'money'], target: 'product', scene: 'A cannon firing flyers at a crowd',
    joke: 'The focus group asked to leave. We counted that as engagement.', desc: 'It earns 60% more this quarter. +3 rep.',
    combo: { after: 'launch', desc: 'It earns 100% more this quarter instead.' },
    run: (g, p, combo) => { g.boost(p, combo ? 1 : 0.6, NOW); g.rep(3); },
  },
  prices: {
    name: 'Raise Prices', kind: 'product', tags: ['money'], target: 'product', scene: 'A price tag so long it reaches the floor',
    joke: 'The product has not changed. The number has.', desc: 'It earns 20% more, all run. −7 rep.',
    combo: { after: 'stunts', desc: 'It earns 30% more instead, and you lose no rep.' },
    run: (g, p, combo) => { g.boost(p, combo ? 0.3 : 0.2); if (!combo) g.rep(-7); },
  },
  hackathon: {
    name: 'Hackathon', kind: 'product', cost: 0.5, tags: ['gadgets'], target: 'product', ok: (g, p) => !def(p).forever && p.demand < 85, scene: 'Forty people asleep around one glowing button',
    joke: '48 hours, 300 pizzas, one button.', desc: '+20 Demand. −4 morale.',
    combo: { after: 'rest', desc: '+35 Demand instead, and no morale lost.' },
    run: (g, p, combo) => { g.demand(p, combo ? 35 : 20); if (!combo) g.morale(-4); },
  },
  moonshot: {
    name: 'Moonshot Bet', kind: 'product', cost: 3, tags: ['gadgets', 'stunts'], gamble: true, scene: 'A napkin with a drawing of the moon and an arrow',
    joke: 'The plan is a drawing of the moon and an arrow.', desc: 'In two quarters: 50% chance that all products earn double that quarter.', can: (g) => g.s.quarter <= 6 || 'Too late for the moon',
    run: (g) => later(g, 'moonshot', 2),
    later(g) { if (g.luck(0.5)) { g.all(1, NOW); g.log('The moonshot landed. Everything earns double this quarter. You say you always knew. There is footage of you not knowing.', 'good'); } else g.log('The moonshot has quietly become a "learning."', 'bad'); },
  },
  partnership: {
    name: 'Strategic Partnership', kind: 'product', tags: ['rules'], scene: 'Two logos shaking hands, one of them much bigger',
    joke: 'Our values align on paper. It is their paper.', desc: (g) => `${signed(g.slice(0.12))} this quarter, and about the same next quarter. −3 rep.`,
    combo: { after: 'stunts', desc: 'It pays double this quarter.' },
    run: (g, _, combo) => { g.earn(g.slice(combo ? 0.24 : 0.12), 'Strategic Partnership'); g.rep(-3); later(g, 'partnership', 1); },
    later(g) { g.earn(g.slice(0.12), 'Strategic Partnership'); g.log('The partnership has paid out again. Nobody remembers with whom.', 'good'); },
  },
  ai: {
    name: 'Announce an AI Strategy', kind: 'product', cost: 1.5, tags: ['gadgets', 'stunts'], target: 'product', gamble: true, ok: (g, p) => !def(p).forever && p.demand < BOOM, scene: 'A toaster on stage with a headset microphone',
    joke: 'It is a toaster. It has opinions about the roadmap.', desc: '60%: +45 Demand. 40%: nothing.',
    run: (g, p) => { if (g.luck(0.6)) { g.demand(p, 45); g.log(`${productName(p)} has a strategy now. It is booming.`, 'good'); } else g.log('The strategy was a slide. The slide was a picture of a brain.', 'bad'); },
  },
  expand: {
    name: 'Expand Internationally', kind: 'product', cost: 3.5, tags: ['money'], target: 'product', scene: 'A globe with one very small desk on it',
    joke: 'We are now in six countries. One of them is a desk.', desc: 'It is 40% bigger, all run.',
    combo: { after: 'rules', desc: 'It is 60% bigger instead.' },
    run: (g, p, combo) => { g.bigger(p, combo ? 0.6 : 0.4); },
  },
  skunkworks: {
    name: 'Skunkworks', kind: 'product', cost: 0.5, tags: ['gadgets', 'shady'], gamble: true, scene: 'A garage door with a skunk in a lab coat behind it',
    joke: 'The team is secret. The smell is not.', desc: 'Launches a random product that nobody has approved. It starts 25% bigger.', can: floor,
    run: (g) => { const [id] = g.unseen(); g.addProduct(id, { big: 0.25 }); g.log(`The garage door opened. It is ${PRODUCTS[id].name}.`, 'good'); },
  },
  subscription: {
    name: 'Add a Subscription', kind: 'product', tags: ['shady', 'money'], target: 'product', ok: (g, p) => !def(p).forever && !p.squeezed, scene: 'A light switch with a coin slot and a monthly bill hanging from it',
    joke: 'You own it. You are welcome to use it on the Premium plan.', desc: 'It earns 50% more this quarter, then loses 30 Demand. −3 rep.',
    combo: { after: 'rules', desc: 'It earns 90% more this quarter instead.' },
    run: (g, p, combo) => { p.squeezed = true; g.boost(p, combo ? 0.9 : 0.5, NOW); g.rep(-3); },
  },
  consultants: {
    name: 'Bring In Consultants', kind: 'product', cost: 1.5, tags: ['rules', 'money'], target: 'product', scene: 'A consultant looking at your watch and writing an invoice',
    joke: 'They borrowed your watch and billed you for the time.', desc: 'It earns 15% more, all run, and 30% more this quarter.',
    combo: { after: 'cuts', desc: 'It earns 25% more instead, all run.' },
    run: (g, p, combo) => { g.boost(p, combo ? 0.25 : 0.15); g.boost(p, 0.3, NOW); },
  },
  sale: {
    name: 'Going Out of Business Sale', kind: 'product', tags: ['money', 'cuts'], target: 'product', ok: (g) => g.s.products.length > 1, scene: 'A shop window with a sale sign so big that it hides the shop',
    joke: 'We are not going out of business. The toaster is.', desc: 'You sell off everything that is left of it: one full quarter of its earnings, now. Then it goes to the graveyard.',
    run: (g, p) => { g.earn(g.earns(p) * 1.25, 'Going Out of Business Sale'); g.kill(p); },
  },
  bundle: {
    name: 'Bundle Them', kind: 'product', tags: ['shady'], target: 'product', ok: (g, p) => g.s.products.length > 1 && p !== smallest(g), scene: 'A toaster and a candle held together with a lot of tape',
    joke: 'Customers asked for neither. Now they save 10%.', desc: 'It swallows your smallest product and grows by 70% of its size. The small one goes to the graveyard and frees its floor.',
    run: (g, p) => { const q = smallest(g); g.bigger(p, (g.sizeOf(q) * 0.7) / PRODUCTS[p.id].size); g.kill(q, `${productName(q)} is now a free gift with ${productName(p)}.`); },
  },
  recall: {
    name: 'Recall It Proudly', kind: 'product', tags: ['rules', 'stunts'], target: 'product', scene: 'A delivery truck driving backwards with a banner that says WE CARE',
    joke: 'Nothing is wrong with it. We wanted to see everyone again.', desc: 'It earns 40% less this quarter. +14 rep.',
    run: (g, p) => { g.boost(p, -0.4, NOW); g.rep(14); },
  },
  warranty: {
    name: 'Extended Warranty', kind: 'product', cost: 1, tags: ['rules'], target: 'product', ok: (g, p) => p.slow === 1 && !def(p).forever, scene: 'A certificate with an umbrella over it, and a product standing in the rain',
    joke: 'Covers everything except the product.', desc: 'Its needs grow half as fast, all run.',
    run: (g, p) => { p.slow = 0.5; },
  },
  influencer: {
    name: 'Send It to an Influencer', kind: 'product', cost: 0.5, tags: ['stunts'], gamble: true, scene: 'A person filming themselves opening an empty box with great joy',
    joke: 'She has nine million followers. She has unboxed the box.', desc: (g) => `60%: ${signed(g.slice(0.3))} this quarter, +4 rep. 40%: −8 rep.`,
    combo: { after: 'launch', desc: 'It always works.' },
    run: (g, _, combo) => { if (combo || g.luck(0.6)) { g.earn(g.slice(0.3), 'Send It to an Influencer'); g.rep(4); g.log('She loved it. She is now selling the box.', 'good'); } else { g.rep(-8); g.log('She cried in the video. It was not that kind of crying.', 'bad'); } },
  },
  launchparty: {
    name: 'Second Launch Party', kind: 'product', cost: 1, tags: ['stunts', 'money'], target: 'product', ok: (g, p) => !def(p).forever && p.demand < BOOM, scene: 'A cake with a ribbon on it and enormous scissors',
    joke: 'Same product, same cake. New ribbon.', desc: 'It goes straight to Boom.',
    can: (g) => g.s.quarter >= 3 || 'You just had one', run: (g, p) => { p.age = Math.max(1, p.age); g.demand(p, BOOM - p.demand); },
  },
  pk_stage: {
    cls: 'pivot', name: 'Staged Demo', kind: 'product', tags: ['stunts', 'shady'], target: 'product', scene: 'A sleek machine on a stage with a pair of shoes sticking out underneath',
    joke: 'The product works as long as Kyle can breathe in there.', desc: 'It earns 80% more this quarter. +12% Skeleton risk.',
    run: (g, p) => { g.boost(p, 0.8, NOW); g.skeletons(12); },
  },
  em_keynote: {
    cls: 'emperor', name: '"One More Thing"', kind: 'product', tags: ['stunts', 'gadgets'], target: 'product', ok: (g, p) => p.age > 0, scene: 'A robed figure on a dark stage lifting a cloth off something',
    joke: 'You pause. The pause gets its own applause.', desc: 'Relaunches it for free. +8 Brand Loyalty.',
    combo: { after: 'stunts', desc: '+20 Brand Loyalty instead.' },
    run: (g, p, combo) => { g.relaunch(p); g.meter(combo ? 20 : 8); },
  },
  tk_rocket: {
    cls: 'technoking', name: 'Launch a Rocket', kind: 'product', cost: 2, tags: ['gadgets', 'stunts'], gamble: true, scene: 'A rocket leaning slightly, with a crowd in folding chairs',
    joke: 'It either lands or it teaches.', desc: (g) => `60%: ${signed(g.slice(0.55))} this quarter, +10 rep. 40%: −8 rep, +10 Heat.`,
    combo: { after: 'gadgets', desc: 'It lands 85% of the time.' },
    run: (g, _, combo) => { if (g.luck(combo ? 0.85 : 0.6)) { g.earn(g.slice(0.55), 'Launch a Rocket'); g.rep(10); g.log('It landed. You cried. You have asked for the footage to say you did not.', 'good'); } else { g.rep(-8); g.meter(10); g.log('It has been described as a rapid unscheduled learning.', 'bad'); } },
  },

  // =============================================================== people
  headhunter: {
    name: 'Hire a Headhunter', kind: 'people', cost: 3.5, tags: ['money'], scene: 'A hunter in a safari hat with a butterfly net and a business card',
    joke: 'He does not take their résumé. He takes them.', desc: 'Someone at level 3 joins. You find out who.', can: room, gamble: true,
    run: (g) => star(g, 3),
  },
  poach: {
    name: "Poach a Rival's Star", kind: 'people', cost: 5, tags: ['money', 'shady'], scene: 'A hand reaching through a window with a much better chair',
    joke: 'We did not steal anyone. We described a chair.', desc: 'Someone at level 4 joins. You find out who. −4 rep.', can: room, gamble: true,
    run: (g) => { star(g, 4); g.rep(-4); },
  },
  acquihire: {
    name: 'Acquihire', kind: 'people', cost: 3, tags: ['money'], scene: 'A tiny office being carried into a big one with people still in it',
    joke: 'Their product had one user. He starts Monday.', desc: 'Two people at level 2 join. +10 headcount.', can: (g) => g.s.people.length <= MAX_PEOPLE - 2 || 'Needs room for 2 people', gamble: true,
    run: (g) => { for (let i = 0; i < 2; i++) { const e = makeOwn(g, { quirk: 'rising', joke: 'Came with the furniture.', level: 2 }); g.join(e); g.log(`${e.name} has joined.`, 'good', 'ui:hire'); } g.heads(10); },
  },
  training: {
    name: 'Training Budget', kind: 'people', cost: 1.5, tags: ['rules'], target: 'person', ok: (g, e) => e.level < MAX_LEVEL, scene: 'A certificate for attending the certificate ceremony',
    joke: 'Two days, one workbook, a certificate for attending the certificate.', desc: 'One person goes up a level.',
    combo: { after: 'gadgets', desc: 'They go up two levels instead.' },
    run: (g, e, combo) => g.levelUp(e, combo ? 2 : 1),
  },
  offsite: {
    name: 'Team Offsite', kind: 'people', cost: 0.5, tags: ['rest'], scene: 'A trust fall with nobody standing behind it',
    joke: 'Trust falls are mandatory. Catching is encouraged.', desc: 'Everyone unhappy is fine again. +10 morale.',
    combo: { after: 'cuts', desc: '+25 morale instead.' },
    run: (g, _, combo) => { g.s.people.forEach((e) => { if (e.mood < 0) e.mood = 0; }); g.morale(combo ? 25 : 10); },
  },
  promote: {
    name: 'Promote From Within', kind: 'people', scene: 'A person being lifted out of a crowd by the back of their jacket', joke: 'Same desk, longer signature.',
    desc: 'Someone from your headcount joins your people at level 2.', can: room, gamble: true,
    run: (g) => { const e = raiseTo(stepUp(g), 2); g.join(e); g.heads(-1); g.log(`${e.name} stepped out of the headcount.`, 'good', 'ui:hire'); },
  },
  review: {
    name: 'Performance Reviews', kind: 'people', tags: ['rules', 'cuts'], target: 'person', ok: (g, e) => g.s.people.length > 2 && g.canLeave(e), scene: 'A row of identical report cards, one of them on fire',
    joke: 'Everyone met expectations. One person met them in person.', desc: 'One person leaves. Everyone else gets half a level.',
    run: (g, e) => { g.leave(e, `${e.name} met expectations in person. They have left.`); g.s.people.forEach((x) => g.learn(x, 0.5)); },
  },
  handcuffs: {
    name: 'Golden Handcuffs', kind: 'people', cost: 1, tags: ['money'], scene: 'A pair of gold handcuffs on a velvet cushion',
    joke: 'They are gold. They are still handcuffs.', desc: 'Nobody can leave for three quarters, this one included.', can: (g) => (g.s.handcuffs || 0) <= g.s.quarter || 'Everyone is still wearing them',
    run: (g) => { g.s.handcuffs = g.s.quarter + 3; },
  },
  crunch: {
    name: 'Crunch Time', kind: 'people', tags: ['shady'], gamble: true, scene: 'A calendar with the weekends torn off', joke: 'Sleep has been moved to the next sprint.',
    desc: 'All products earn 25% more this quarter. One of your people burns out. −8 morale.',
    combo: { after: 'rest', desc: 'Nobody burns out.' },
    run: (g, _, combo) => { g.all(0.25, NOW); if (!combo) g.burn(g.anyone()); g.morale(-8); },
  },
  mentorship: {
    name: 'Mentorship Program', kind: 'people', cost: 1.5, tags: ['rules'], scene: 'A tall person handing a very small person a very large binder',
    joke: 'Pairs were matched by an algorithm. The algorithm matched itself.', desc: 'Your lowest-level person goes up two levels.', can: (g) => !!lowest(g) || 'Everyone is at the top',
    run: (g) => { const e = lowest(g); g.levelUp(e, 2); g.log(`${e.name} has a mentor. They have lunch. It is billed.`, 'good'); },
  },
  personality: {
    name: 'Personality Test', kind: 'people', cost: 0.5, tags: ['rules', 'stunts'], scene: 'A line of very different people, all holding up the same blue card',
    joke: 'Everyone came out as "Blue." Blue is the default.', desc: 'Everyone at level 1 goes to level 2.', can: (g) => g.s.people.some((e) => e.level === 1) || 'Nobody is at level 1',
    run: (g) => g.s.people.forEach((e) => { if (e.level === 1) g.levelUp(e); }),
  },
  corneroffice: {
    name: 'Offer the Corner Office', kind: 'people', cost: 0.5, tags: [], target: 'person', ok: (g, e) => !e.founder && (e.mood <= 0 || e.level < MAX_LEVEL), scene: 'An office with four corners and a person proudly standing in each of them',
    joke: 'All four corners have been given out. There are nine offices.', desc: 'One person cheers up: from unhappy to happy, or from happy to a level higher.',
    run: (g, e) => { g.feel(e, 1); if (e.mood === 0) g.feel(e, 1); },
  },
  sabbatical: {
    name: 'Mandatory Sabbatical', kind: 'people', tags: ['rest'], target: 'person', ok: (g, e) => !e.founder && e.level < MAX_LEVEL && e.quirk !== 'loyal' && !g.isOut(e), scene: 'A person in a deck chair on the roof, with a laptop thrown just out of reach',
    joke: 'They found themselves. They were in Lisbon.', desc: 'One person misses next quarter and goes up two levels now.',
    run: (g, e) => { g.levelUp(e, 2); e.out = g.s.quarter + 1; },
  },
  pa_fellowship: {
    cls: 'patriarch', name: 'Fund a Fellowship', kind: 'people', cost: 1.5, tags: ['money'], scene: 'A graduation cap on a hook over a very deep well', joke: 'We pay them to leave college. They are not told what they have joined.',
    desc: 'Someone at level 2 who never leaves joins your people. +8 Influence.', can: room, gamble: true,
    run: (g) => { const e = makeOwn(g, { quirk: 'loyal', joke: 'Left college in week two. Has not asked what the company does.', level: 2 }); g.join(e); g.meter(8); g.log(`${e.name} has joined.`, 'good', 'ui:hire'); },
  },
  em_purge: {
    cls: 'emperor', name: 'Purge the Doubters', kind: 'people', tags: ['cuts'], scene: 'A row of people holding boxes, and one crown', joke: 'They had doubts. Now they have boxes.',
    desc: 'Everyone unhappy leaves. The rest get half a level. +10 Brand Loyalty.', can: (g) => g.s.people.some((e) => e.mood < 0) || 'Nobody has doubts',
    run: (g) => { g.s.people.filter((e) => e.mood < 0).forEach((e) => g.leave(e, `${e.name} had doubts. Now they have a box.`)); g.s.people.forEach((x) => g.learn(x, 0.5)); g.meter(10); },
  },
  em_memo: {
    cls: 'emperor', name: "The Founder's Memo", kind: 'people', tags: ['rules'], scene: 'A memo that rolls off the desk, out of the door and down the stairs', joke: '14 pages on what we believe. We believe in shorter memos.',
    desc: 'Everyone gets half a level. +5 Brand Loyalty. −5 morale.',
    run: (g) => { g.s.people.forEach((x) => g.learn(x, 0.5)); g.meter(5); g.morale(-5); },
  },
  tk_factory: {
    cls: 'technoking', name: 'Sleep at the Factory', kind: 'people', tags: ['stunts'], scene: 'A sleeping bag on a conveyor belt', joke: 'You sleep on the factory floor. The floor was in use.',
    desc: 'All products earn 20% more this quarter. −8 morale.',
    run: (g) => { g.all(0.2, NOW); g.morale(-8); },
  },

  // =============================================================== company
  aitraining: {
    name: 'AI Training', kind: 'company', cost: 3, tags: ['gadgets', 'cuts'], scene: 'A robot teaching a class of two nervous people', joke: "A two-day course taught by the thing it's about.",
    desc: (g) => `All products earn 15% more, all run. ${plus(-Math.round(g.s.headcount * 0.15))} headcount.`,
    run: (g) => { g.all(0.15); g.heads(-g.s.headcount * 0.15); g.count('aitraining'); },
  },
  layoffs: {
    name: 'Layoffs', kind: 'company', tags: ['cuts'], scene: 'A family photo with several people cut out of it', joke: 'We are a family. This is a smaller family.',
    desc: (g) => `−${Math.round(g.s.headcount * 0.2)} headcount, and their pay. ${signed(g.slice(0.12))} this quarter. −10 morale.`,
    combo: { after: 'rules', desc: 'No morale lost.' },
    run: (g, _, combo) => { g.earn(g.slice(0.12), 'Layoffs'); g.layoff(g.s.headcount * 0.2, { morale: combo ? 0 : 10 }); },
  },
  hiringspree: {
    name: 'Hiring Spree', kind: 'company', cost: 1, tags: ['money'], scene: 'A revolving door with people packed into every section', joke: 'We hired sixty people. They have started hiring each other.',
    desc: '+60 headcount. +3 morale.', run: (g) => { g.heads(60); g.morale(3); },
  },
  acquire: {
    name: 'Acquire a Startup', kind: 'company', cost: 5, tags: ['money'], scene: 'A big fish in a tie swallowing a small fish in a hoodie', joke: 'We bought it for the people. The people have left.',
    desc: 'A random product joins, already in Boom. +25 headcount.', can: floor, gamble: true,
    run: (g) => { const [id] = g.unseen(); g.addProduct(id, { age: 1, big: 0.1 }); g.heads(25); g.log(`It came with ${PRODUCTS[id].name}. And a foosball table.`, 'good'); },
  },
  raise: {
    name: 'Raise a Round', kind: 'company', tags: ['money'], scene: 'An investor handing over a bag of money with a very long string on it', joke: 'They love the vision. They have asked for most of it.',
    desc: (g) => `+${fmt(g.worth(7))} cash. Every Target from now on is 6% higher.`, run: (g) => { g.cash(g.worth(7)); g.s.targetMult = r2(g.s.targetMult * 1.06); },
  },
  corners: {
    name: 'Cut Corners', kind: 'company', tags: ['shady'], scene: 'An office building that has become perfectly round', joke: 'The building is now round. It passed inspection by phone.',
    desc: 'All products earn 10% more, all run. +12% Skeleton risk.', run: (g) => { g.all(0.1); g.skeletons(12); },
  },
  lobby: {
    name: 'Lobby Congress', kind: 'company', cost: 1, tags: ['shady', 'money'], scene: 'A senator reading a cheque with tears in his eyes', joke: 'The senator found our argument moving, and moved it to his account.',
    desc: '−20% Skeleton risk. −2 rep.', can: (g) => g.s.skeletons >= 10 || 'Nothing to bury', run: (g) => { g.skeletons(-20); g.rep(-2); },
  },
  accounting: {
    name: 'Accounting Magic', kind: 'company', tags: ['shady', 'rules'], scene: 'A magician pulling a spreadsheet out of a hat', joke: 'The revenue is real. The month is more of a suggestion.',
    desc: (g) => `${signed(g.slice(0.3))} this quarter. The same comes off next quarter. +8% Skeleton risk.`,
    combo: { after: 'shady', desc: 'Only half comes off next quarter.' },
    run: (g, _, combo) => { const amount = g.slice(0.3); g.earn(amount, 'Accounting Magic'); g.skeletons(8); later(g, 'accounting', 1, { amount: combo ? r2(amount / 2) : amount }); },
    later(g, x) { g.earn(-x.amount, 'Accounting Magic'); g.log('Last quarter would like its money back.', 'bad'); },
  },
  techdebt: {
    name: 'Pay Down Tech Debt', kind: 'company', cost: 2, tags: ['gadgets', 'rules'], scene: 'An old server being unplugged by someone looking the other way', joke: 'Nobody knows what the old server did. It has stopped doing it.',
    desc: 'Headcount costs 15% less, all run.', combo: { after: 'gadgets', desc: 'Headcount costs 25% less instead, all run.' },
    run: (g, _, combo) => { g.s.headPay = r2(g.s.headPay * (combo ? 0.75 : 0.85)); },
  },
  kickoff: {
    name: 'Sales Kickoff in Vegas', kind: 'company', cost: 1, tags: ['money', 'stunts'], scene: 'A sales team around a roulette table with pie charts on it', joke: 'What happens in Vegas has been submitted for reimbursement.',
    desc: 'Products in Boom earn 35% more this quarter.', can: (g) => g.s.products.some((p) => stageOf(p) === 'boom') || 'Nothing is booming',
    combo: { after: 'money', desc: 'They earn 60% more this quarter instead.' },
    run: (g, _, combo) => g.s.products.filter((p) => stageOf(p) === 'boom').forEach((p) => g.boost(p, combo ? 0.6 : 0.35, NOW)),
  },
  guidance: {
    name: 'Lower Guidance', kind: 'company', tags: ['shady'], scene: 'A limbo bar on the floor with a CEO stepping over it', joke: 'If we lower the bar now, we can be seen stepping over it.',
    desc: "This quarter's Target is 18% lower. Next quarter's is 10% higher.", run: (g) => { const { s } = g; s.targetOnce[s.quarter] = (s.targetOnce[s.quarter] || 1) * 0.82; s.targetOnce[s.quarter + 1] = (s.targetOnce[s.quarter + 1] || 1) * 1.1; },
  },
  buyback: {
    name: 'Stock Buyback', kind: 'company', cost: 3, tags: ['money'], scene: 'A CEO at a market stall buying his own face', joke: 'We looked at every company in the market and found one we liked.',
    desc: 'Every director starts the next Board Meeting with 1 less patience.', can: (g) => !!g.s.nextBoard || 'No Board Meeting left', run: (g) => { g.s.boardBonus -= 1; },
  },
  pingpong: {
    name: 'Culture Initiative', kind: 'company', tags: ['rest', 'money'], scene: 'A ping-pong table being lowered into a room where it does not fit', joke: 'Morale is measured in table tennis. The table is measured in square feet.',
    desc: '+4 morale every quarter, all run. Costs $0.3M a quarter.', can: (g) => g.s.moraleDrift < 8 || 'There is no floor left', run: (g) => { g.s.moraleDrift += 4; g.s.flatPay = r2(g.s.flatPay + 0.3); g.morale(4); },
  },
  fourday: {
    name: 'Four-Day Week', kind: 'company', tags: ['rest'], scene: 'A calendar with Friday cut out and somebody asleep in the hole', joke: 'Friday has been let go. It was not a culture fit.',
    desc: '+20 morale. All products earn 6% less, all run.', run: (g) => { g.morale(20); g.all(-0.06); },
  },
  rebrand: {
    name: 'Rebrand', kind: 'company', cost: 1.5, tags: ['stunts', 'money'], scene: 'Two men carrying a logo that is the old logo, slightly tilted', joke: 'The new logo is the old logo, leaning. It tested as "forward."',
    desc: 'Rep goes to 60.', can: (g) => g.s.rep < 55 || 'They like you already', combo: { after: 'cuts', desc: '−15% Skeleton risk as well.' },
    run: (g, _, combo) => { g.s.rep = Math.min(g.cls.repCap || 100, 60); if (combo) g.skeletons(-15); },
  },
  movehq: {
    name: 'Move the Headquarters', kind: 'company', tags: ['shady'], scene: 'A tall office building squeezed into a small mailbox', joke: 'The company now lives in a mailbox in Delaware. The commute is hard to describe.',
    desc: 'Headcount costs 20% less, all run. +10% Skeleton risk. −6 morale.', run: (g) => { g.s.headPay = r2(g.s.headPay * 0.8); g.skeletons(10); g.morale(-6); },
  },
  mascot: {
    name: 'Hire a Mascot', kind: 'company', cost: 0.5, tags: ['stunts'], scene: 'Someone in a giant toaster costume waving at a bus stop', joke: 'It is a toaster with arms. Children have questions. So does Legal.',
    desc: '+10 rep. +3 morale.', combo: { after: 'stunts', desc: 'Every product gains 10 Demand as well.' },
    run: (g, _, combo) => { g.rep(10); g.morale(3); if (combo) g.s.products.forEach((p) => g.demand(p, 10)); },
  },
  wellness: {
    name: 'Wellness App', kind: 'company', cost: 0.5, tags: ['gadgets', 'rest'], scene: 'A phone breathing in and out next to someone who is not', joke: 'It reminds you to breathe. It writes down when you don\'t.',
    desc: '+9 morale. +5% Skeleton risk.', run: (g) => { g.morale(9); g.skeletons(5); },
  },
  meetingfree: {
    name: 'Meeting-Free Monday', kind: 'company', tags: ['rest'], scene: 'An empty meeting room on Monday, and an extremely full one on Sunday', joke: 'The meetings have been moved to Sunday.',
    desc: 'All products earn 12% more this quarter. +3 morale.', combo: { after: 'rest', desc: 'They earn 25% more this quarter instead.' },
    run: (g, _, combo) => { g.all(combo ? 0.25 : 0.12, NOW); g.morale(3); },
  },
  pk_party: {
    cls: 'pivot', name: 'Launch Party', kind: 'company', cost: 1, tags: ['stunts', 'money'], scene: 'An ice sculpture of the CEO, melting onto a buffet', joke: 'The ice sculpture is of you. It lasted longer than the product.',
    desc: '+25 Hype. +4 morale.', run: (g) => { g.meter(25); g.morale(4); },
  },
  pk_ted: {
    cls: 'pivot', name: 'TED Talk', kind: 'company', tags: ['stunts'], scene: 'A man in a turtleneck on a round red carpet with nothing on the slide', joke: '18 minutes, one turtleneck, no numbers.',
    desc: '+15 Hype. +6 rep. +5% Skeleton risk.', combo: { after: 'stunts', desc: '+30 Hype instead.' },
    run: (g, _, combo) => { g.meter(combo ? 30 : 15); g.rep(6); g.skeletons(5); },
  },
  tk_coin: {
    cls: 'technoking', name: 'Pump a Meme Coin', kind: 'company', tags: ['stunts', 'shady'], gamble: true, scene: 'A dog on a gold coin, looking for the exit', joke: 'It is backed by a dog. The dog has sold.',
    desc: (g) => `50%: ${signed(g.slice(0.5))} this quarter. 50%: +20 Heat.`,
    run: (g) => { if (g.luck(0.5)) { g.earn(g.slice(0.5), 'Pump a Meme Coin'); g.log('The coin went up. You were asleep. You have called it a strategy.', 'good'); } else { g.meter(20); g.log('The coin went down. The dog has a lawyer.', 'bad'); } },
  },
  pa_dinner: {
    cls: 'patriarch', name: 'A Quiet Dinner', kind: 'company', cost: 0.5, tags: ['shady'], scene: 'A long table with one chair pulled out and candles burning', joke: 'Nobody else was at the dinner. They send their regards.',
    desc: '+18 Influence. −5% Skeleton risk.', combo: { after: 'money', desc: '+30 Influence instead.' },
    run: (g, _, combo) => { g.meter(combo ? 30 : 18); g.skeletons(-5); },
  },
  pa_bunker: {
    cls: 'patriarch', name: 'Bunker Retreat', kind: 'company', cost: 0.5, tags: ['rest'], scene: 'A bunker door with a welcome mat', joke: 'Team bonding, two miles down. The door opens on Monday.',
    desc: 'Nobody can leave next quarter. +12 morale. −4 rep.', run: (g) => { g.s.handcuffs = Math.max(g.s.handcuffs || 0, g.s.quarter + 2); g.morale(12); g.rep(-4); },
  },
};
/** What a Combo can come after, in words. */
export const AFTER = { ...TOPICS, launch: 'a launch or relaunch' };
/** Whether doing `a` first makes `b` a Combo. */
export const setsUp = (a, b) => !!b.combo && (a.tags || []).includes(b.combo.after);
export const KINDS = { product: 'Products', people: 'People', company: 'Company' };

const smallest = (g) => [...g.s.products].sort((a, b) => g.earns(a) - g.earns(b))[0];
const lowest = (g) => [...g.s.people].filter((e) => e.level < MAX_LEVEL && !e.founder).sort((a, b) => a.level - b.level || (a.id < b.id ? -1 : 1))[0];
/** What a character asks for, in $M. */
export const hireCost = (e) => (e.own && !e.back ? 0 : (e.own ? 0.5 : 0.8) + 0.7 * e.level);
function star(g, lvl) {
  const level = lvl + (g.cls.hireLevel || 0);
  const key = g.s.cast.length ? g.pick(g.s.cast) : null;
  if (key) g.s.cast = g.s.cast.filter((k) => k !== key);
  const e = key ? makeCharacter(g, key, level) : makeOwn(g, { quirk: 'rising', joke: 'Came with the furniture.', level });
  g.join(e);
  g.log(`${e.name} has joined.`, 'good', 'ui:hire');
}

/** One more for the hand: something that can be played, and likes what's already in it. */
function draw(g, kind, hand, not = []) {
  const { s } = g;
  const pool = Object.keys(ACTIONS).filter((id) => {
    const a = ACTIONS[id];
    if (a.kind !== kind || (a.cls && a.cls !== s.classId) || hand.some((o) => o.id === id) || not.includes(id)) return false;
    if (a.target && !g.targetsOf(a).length) return false;
    return !a.can || a.can(g) === true;
  });
  if (!pool.length) return null;
  const fits = (x) => hand.some((o) => setsUp(ACTIONS[o.id], ACTIONS[x]) || setsUp(ACTIONS[x], ACTIONS[o.id])); // Combos have to turn up to be planned
  return { id: g.weightedPick(pool, (x) => (ACTIONS[x].cls ? 1.8 : 1) * (fits(x) ? 2.5 : 1) * ((s.lastOffers || []).includes(x) ? 0.25 : 1)) };
}
const HAND = ['product', 'people', 'company'];
/** This quarter's hand: as many as you can play, one of each kind first. What you held comes on top. */
export function dealActions(g, held = []) {
  const { s } = g;
  const hand = held.map((o) => ({ id: o.id, kept: true }));
  const n = s.apMax + s.extraOffers + (s.people.some((e) => g.can(e, 'organizer')) ? 1 : 0);
  for (let i = 0; i < n; i++) { const o = draw(g, HAND[i % 3], hand); if (o) hand.push(o); }
  s.offers = hand;
  s.lastOffers = hand.map((o) => o.id);
}
/** Another Action in place of this one, of any kind. */
export function redraw(g, i) {
  const { offers } = g.s;
  const old = offers[i].id;
  offers[i] = draw(g, g.pick(HAND), offers.filter((o, k) => k !== i), [old]) || offers[i];
  g.s.lastOffers.push(offers[i].id);
}
/** Who's at the door after a quarter: two from outside, and one who steps out of the headcount. */
export function rollRecruits(g) {
  const out = [];
  for (let i = 0; i < 2; i++) { const e = candidate(g, i === 0); if (e) out.push(e); }
  const own = stepUp(g);
  if (own) out.push(own);
  g.s.recruits = out;
}
/** What people saved as Vice President before there were skills were best at. */
const OLD_JOBS = { maker: 'tech', seller: 'sales', keeper: 'ops', talker: 'sales' };
/** Who's at the door: a character, or once somebody who made Vice President in an earlier run. */
function candidate(g, first) {
  const { s } = g;
  if (first && s.quarter === 2 && s.vps.length) {
    const vp = s.vps[Math.floor(s.vps.length * 0.999 * ((s.rngState >>> 0) / 4294967296))];
    if (!s.people.some((e) => e.name === vp.name)) return { ...makeOwn(g, { quirk: vp.quirk, joke: vp.joke || '', best: vp.skill || OLD_JOBS[vp.job], specialty: vp.specialty, level: 3 }), name: vp.name, title: vp.title, look: vp.look, face: vp.face, key: vp.key, loves: vp.loves, hates: vp.hates, own: true, back: true };
  }
  if (!s.cast.length) return null;
  const key = s.cast.shift();
  s.cast.push(key); // turned down? Back of the line
  return makeCharacter(g, key, Math.max(1, 1 + (s.quarter >= 3) + (s.quarter >= 6) + (g.chance(0.3) ? 1 : 0) + (g.cls.hireLevel || 0)));
}
