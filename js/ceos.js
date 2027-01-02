// CEO classes. Each one hooks into the engine:
//   start: { products: [[id, quarters old]], people: [the best skill of who you begin with] }, founder: you're one of your own people
//   init(g), onStart(g) a quarter, onRun(g), onEnd(g, hit), onLaunch(g, p), onRelaunch(g, p), onKill(g, p), onLayoff(g, n), onAction(g, id, a), onBoardLost(g)
//   earnMult(g, p, stage)  what this CEO does to a product's earnings; flat(g): $M a quarter, shown as flatLabel
//   lean         { skill: points }  added on every product, whoever is on it
//   needs        how fast the needs of a product grow for them (2 is twice as fast)
//   spendMult, relaunchMult, releases (launches and relaunches a quarter), targetMult, targetClimb, maxStrikes, repCap, calm (misses cost no morale), noPoaching, hireLevel, shrugOff, immune
//   boardExtra(g, quarter)  extra patience for every director; below zero is less
//   meter: { label } the CEO Meter, 0 to 100, stored in g.s.c.meter (its color lives in art/<style>/theme.css)
//   abilities: CEO Powers [{ id, name, scene, when: ['plan'|'stop'], cooldown, cost, target, desc, can(g) -> true|why not, run(g, target) }]
//   events: Curveballs only they get (same shape as content.js EVENTS)
import { fmt, r1, r2, signed, clamp } from './util.js';
import { PRODUCTS, START, ROCK, productName, def } from './products.js';
import { companyName } from './content.js';

export const CEOS = {
  // =====================================================================
  pivot: {
    id: 'pivot',
    name: 'The Pivot King',
    scene: 'A barefoot founder with flowing blond hair and a headset microphone',
    inspired: 'The serial-founder archetype',
    quote: '"We\'re not a real estate company. We\'re an energy company. We\'re not an energy company. We\'re a consciousness platform."',
    summary: 'Everything you make is new, or about to be new again. Relaunch early, relaunch often, and stay ahead of the invoice.',
    difficulty: 'Fast start · easily bored',
    meter: { label: 'Hype' },
    pros: [
      'Two releases a quarter instead of one.',
      'Relaunching costs half, and gives +8 Hype.',
      'Hype makes products in Launch and Boom earn more: +25% at 100, nothing at 50.',
      'You could sell anything, and have: +1 Sales on every product.',
      'Nobody can check "the future": Targets are 35% lower.',
      'Pivot! turns a product into a different one, back in Launch.',
    ],
    cons: [
      'Easily bored: the needs of your products grow 50% faster.',
      'The demo is the product: −1 Tech on every product.',
      'Hype fades by 8 every quarter.',
      'After a Charisma Raise you have three quarters to raise again. Then a journalist reads your numbers.',
    ],
    start: { products: [['candle', 1], ['chair', 0]], people: ['tech', 'tech', 'sales', 'ops'] },
    lean: { sales: 1, tech: -1 },
    relaunchMult: 0.5,
    releases: 2,
    targetMult: 0.6,
    needs: 1.5,
    init(g) { Object.assign(g.s.c, { meter: 70, clock: null, credibility: 3, pivots: 0 }); },
    earnMult: (g, p, st) => (st === 'launch' || st === 'boom' ? 1 + (g.s.c.meter - 50) / 200 : 1),
    onRelaunch: (g) => g.meter(8),
    onEnd(g) {
      const { c } = g.s;
      g.meter(g.has('hypeman') ? -4 : -8);
      if (c.clock === null) return;
      c.clock -= 1;
      if (c.clock > 0) return;
      c.clock = null;
      g.rep(-15);
      g.meter(-25);
      g.log('A journalist has read your numbers. The headline uses the word "mirage." −15 rep, −25 Hype.', 'bad');
    },
    abilities: [
      {
        id: 'pivot', name: 'Pivot!', scene: 'An office chair spinning so fast that the logo on it has changed', when: ['plan'], cooldown: 2, target: 'product',
        desc: 'A product becomes a different product, back in Launch and 15% bigger. +10 Hype. Every other quarter.',
        run(g, p) {
          const was = productName(p);
          const old = g.s.company;
          [p.id] = g.unseen(g.s.launchable);
          g.bigger(p, 0.15);
          Object.assign(p, { version: 1, roll: undefined, demand: def(p).forever ? ROCK : START });
          g.restart(p);
          def(p).start?.(g, p);
          g.s.c.pivots += 1;
          g.s.company = companyName(g);
          g.meter(10);
          g.log(`${was} was never the point. ${old} is now ${g.s.company}, and it makes ${productName(p)}.`, 'class');
        },
      },
      {
        id: 'charisma', name: 'Charisma Raise', scene: 'A sunrise photo with a cheque sticking out from behind it', when: ['plan'], cooldown: 2,
        desc: (g) => `${Math.round(raiseOdds(g) * 100)}%: +${fmt(raiseAmount(g))} cash. Otherwise −12 Hype. More Hype, more of both. Every other quarter.`,
        run(g) {
          if (g.luck(raiseOdds(g))) {
            const amount = raiseAmount(g);
            g.cash(amount);
            g.s.c.clock = 3;
            g.log(`You replaced the financials slide with a sunrise and raised ${fmt(amount)}. Raise again within three quarters.`, 'class');
          } else { g.meter(-12); g.log('An associate asked "but what is the revenue?" The room went cold. −12 Hype.', 'bad'); }
        },
      },
      {
        id: 'hijack', name: 'Press Cycle Hijack', scene: 'A satellite dish wearing a press badge', when: ['stop'], cooldown: 1,
        desc: (g) => `Announce something bigger. This never happened. +8 Hype. Works ${g.s.c.credibility} more times.`,
        can: (g) => g.s.c.credibility > 0 || 'The press stopped showing up',
        run(g) { g.s.c.credibility -= 1; g.meter(8); g.dismiss('You announced a partnership with the Moon. Nobody noticed anything else.'); },
      },
    ],
    events: [
      {
        id: 'pk_demo', weak: 'shady', scene: 'A cardboard box on stage with a screen drawn on in marker', title: 'Investor Wants a Live Demo',
        text: 'A fund would like to see the product working, on a stage, tomorrow. The product is a cardboard box. Someone has drawn a screen on it.',
        choices: [
          { label: 'Draw a better screen', desc: '+20 Hype. +10% Skeleton risk.', run: (g) => { g.meter(20); g.skeletons(10); } },
          { label: 'Open the box', desc: '−10 Hype. +10 rep.', run: (g) => { g.meter(-10); g.rep(10); } },
        ],
      },
      {
        id: 'pk_mag', weak: 'stunts', scene: 'A magazine cover of a turtleneck with a halo above it', title: 'Magazine Cover Offer',
        text: 'They want you in a turtleneck, looking at something slightly above the reader. The halo is included.',
        choices: [
          { label: 'Look slightly above the reader', desc: '+25 Hype. −6 morale.', run: (g) => { g.meter(25); g.morale(-6); } },
          { label: 'Say it was a team effort', desc: '+12 morale. −5 Hype.', run: (g) => { g.morale(12); g.meter(-5); } },
        ],
      },
    ],
  },

  // =====================================================================
  emperor: {
    id: 'emperor',
    name: 'The Legacy Emperor',
    scene: 'An old man in a crown, tiny round glasses and a purple robe',
    inspired: 'The founder who never left',
    quote: '"I built this company. I am this company. Anyone who disagrees is free to work somewhere that doesn\'t exist yet."',
    summary: 'You make things that last, and you refuse to notice when they stop. The Board notices.',
    difficulty: 'Slow start · compounds',
    meter: { label: 'Brand Loyalty' },
    pros: [
      'You make things that last: the needs of your products grow half as fast.',
      'Everything is labelled, twice: +1 Ops on every product.',
      'Brand Loyalty makes Steady and Fading products earn more: +8% for every 10 points. It grows by 6 every quarter.',
      'You work here too: level 3, best at Tech, paid $1.',
      'People are afraid to send you an invoice: everything costs 25% less.',
    ],
    cons: [
      'The Board was there the last time you did this: at the final Board Meeting every director has 1 more patience.',
      'It should sell itself, you keep saying: −1 Sales on every product.',
      'Killing a product costs 12 Brand Loyalty.',
      'Stars would rather not: people you hire start a level lower.',
      'Every Founder Override gives every director 1 more patience at the next Board Meeting.',
    ],
    start: { products: [['toaster', 1], ['rock', 2]], people: ['ops', 'sales', 'sales'] },
    lean: { ops: 1, sales: -1 },
    founder: true,
    spendMult: 0.75,
    hireLevel: -1,
    needs: 0.5,
    init(g) { Object.assign(g.s.c, { meter: 20, overrides: 0, armed: false }); },
    earnMult: (g, p, st) => (st === 'fading' || st === 'steady' ? 1 + g.s.c.meter / 125 : 1),
    boardExtra: (g, quarter) => Math.min(2, g.s.c.overrides) + (quarter === 8 ? 1 : 0),
    onEnd(g) { g.meter(6); if ([4, 8].includes(g.s.quarter)) g.s.c.boardNext = true; },
    onStart(g) { if (g.s.c.boardNext) { g.s.c.overrides = 0; g.s.c.boardNext = false; } },
    onKill(g) { g.meter(-12); },
    abilities: [
      {
        id: 'override', name: 'Founder Override', scene: 'A finger the size of a person pointing at the word No, crossed out', when: ['plan', 'stop'], cooldown: 1,
        desc: (g) => (g.s.stop ? 'This does not happen. The directors get 1 more patience each.' : g.s.c.armed ? 'Armed: your next gamble works.' : 'Your next gamble works. The directors get 1 more patience each.'),
        can: (g) => !g.s.c.armed || 'Already armed',
        run(g) {
          g.s.c.overrides += 1;
          if (g.s.stop) g.dismiss('FOUNDER OVERRIDE. "We are not doing this." It did not happen.');
          else { g.s.c.armed = true; g.log('The next thing you try will work, because you said so.', 'class'); }
        },
      },
    ],
    events: [
      {
        id: 'em_vp', weak: 'money', scene: 'A small executive on a leash, looking at an open door', title: 'A VP Asks for Autonomy',
        text: 'A VP would like to own their roadmap. They have found the end of the leash and are looking at an open door.',
        choices: [
          { label: 'Unclip them', desc: 'All products earn 10% more, all run. −8 Brand Loyalty.', run: (g) => { g.all(0.1); g.meter(-8); } },
          { label: 'Shorten the leash', desc: '+12 Brand Loyalty. −8 morale.', run: (g) => { g.meter(12); g.morale(-8); } },
        ],
      },
      {
        id: 'em_pet', weak: 'cuts', scene: 'A very old dragon asleep on a pile of unsold gadgets', title: 'Your Pet Project Is Asleep',
        text: 'The dragon you designed in 2003 is asleep on a pile of unsold gadgets. It eats two million a year. Everyone tiptoes.',
        choices: [
          { label: 'Feed the dragon', cost: 1.5, desc: '40%: all products earn 20% more, all run. 60%: nothing.', run: (g) => { if (g.luck(0.4)) { g.all(0.2); g.log('It works. You were right. You will mention this forever.', 'good'); } else g.log('It rolled over. Finance has been asked to celebrate that.', 'bad'); } },
          { label: 'Let the dragon retire', desc: '−10 Brand Loyalty. +12 rep.', run: (g) => { g.meter(-10); g.rep(12); } },
        ],
      },
      {
        id: 'em_board', weak: 'money', cond: (g) => !!g.s.nextBoard, scene: 'A boardroom chair on a campaign poster, wearing a rosette', title: 'Board Election',
        text: 'Two board seats are up. One of the chairs is running a campaign. The chair is polling well.',
        choices: [
          { label: 'Campaign against the chair', cost: 1.5, desc: 'Every director starts the next Board Meeting with 1 less patience.', run: (g) => { g.s.boardBonus -= 1; } },
          { label: 'Sit on it', desc: '50%: nothing. 50%: every director starts the next Board Meeting with 1 more patience.', run: (g) => { if (g.luck(0.5)) g.log('The chair has withdrawn, for personal reasons.', 'good'); else { g.s.boardBonus += 1; g.log('The chair has won. It gave a very short speech.', 'bad'); } } },
        ],
      },
    ],
  },

  // =====================================================================
  technoking: {
    id: 'technoking',
    name: 'The Technoking',
    scene: 'A man in wraparound sunglasses with a rocket on his T-shirt',
    inspired: 'The erratic, chaos-driven CEO archetype',
    quote: '"I\'m not just running a company. I\'m saving humanity. Also, I just fired 40% of your department via tweet."',
    summary: 'High variance everything. Huge swings, tired people, and a phone you shouldn\'t have at 2am.',
    difficulty: 'Chaos · coin flips · fun to watch fail',
    meter: { label: 'Regulatory Heat' },
    pros: [
      'All press is press: every 2 points of Regulatory Heat make all products earn 1% more.',
      'You sleep next to the machines: +1 Tech on every product.',
      'Hardcore: everyone learns half as fast again.',
      'Cult of Personality: 30% of the time, losing rep just doesn\'t happen.',
      'Nobody dares to predict you: Targets are 25% lower.',
      "The directors follow you online and don't want a reply: each has 1 less patience.",
    ],
    cons: [
      'Heat grows by 4 every quarter. Above 50 there are lawyers to pay. At 100 there is a hearing.',
      'You let Ops go in a post: −1 Ops on every product.',
      'Everyone has a 7% chance to burn out, every quarter.',
      'Every third quarter you lay off 15% of the company. Automatically.',
      'You can wake up at 2am with your phone.',
    ],
    start: { products: [['umbrella', 1], ['box', 0]], people: ['tech', 'sales', 'ops', 'ops'] },
    lean: { tech: 1, ops: -1 },
    shrugOff: 0.3,
    targetMult: 0.73,
    boardExtra: () => -1,
    init(g) { Object.assign(g.s.c, { meter: 35, timer: 3 }); },
    earnMult: (g) => 1 + g.s.c.meter / 200,
    flatLabel: 'Lawyers',
    flat: (g) => (g.s.c.meter > 50 ? -g.worth((g.s.c.meter - 50) * 0.01) : 0),
    onStart(g) { if (!g.has('burner') && g.s.quarter > 1 && g.chance(0.2)) { g.log('2:14am. You are awake. You have your phone.', 'class'); post(g, true); } },
    onEnd(g) {
      const { s } = g;
      g.meter(4);
      s.people.forEach((e) => { if (!g.isOut(e)) g.learn(e, 0.2); if (g.chance(0.07)) g.burn(e, `${e.name} collapsed after a 120-hour week. They miss next quarter.`); });
      s.c.timer -= 1;
      if (s.c.timer <= 0) { s.c.timer = 3; const n = g.layoff(s.headcount * 0.15, { morale: 8 }); g.log(`You have used the word "hardcore" in a meeting. ${n} people are gone.`, 'bad'); }
      if (s.c.meter >= 100) { g.cash(-g.cost(1)); g.rep(-12); s.c.meter = 50; g.log('There has been a hearing. You wore a T-shirt. It went the way of the T-shirt. −12 rep.', 'bad'); }
    },
    abilities: [
      {
        id: 'post', name: 'Post Something Unhinged', scene: 'A glowing phone on a nightstand at 2am', when: ['plan'], cooldown: 1,
        desc: (g) => `50%: ${signed(g.slice(0.2))} this quarter. 30%: nobody cares. 20%: +15 Heat, −12 rep.`,
        run: (g) => post(g, false),
      },
      {
        id: 'firstprinciples', name: 'First Principles', scene: 'An office building taken apart and laid out neatly on the lawn', when: ['plan'], cooldown: 3, target: 'product',
        desc: 'Take a product apart. 65%: it is 60% bigger, all run. 35%: it goes to the graveyard. Every third quarter.',
        can: (g) => g.s.products.length > 1 || 'Your only product',
        run(g, p) {
          if (g.luck(0.65)) { g.bigger(p, 0.6); g.log(`You rebuilt ${productName(p)} in a weekend. It has fewer parts. Nobody is asking which.`, 'good'); } else g.kill(p, `You took ${productName(p)} apart. There were parts left over. All of them.`);
        },
      },
      {
        id: 'hardcore', name: '"Hardcore" Edict', scene: 'A skull wearing a sweatband and a lanyard', when: ['plan'], cooldown: 4,
        desc: 'Everyone signs a pledge. 55%: everyone goes up a level. 45%: your best person leaves, −15 morale.',
        run(g) {
          if (g.luck(0.55)) { g.s.people.forEach((e) => g.levelUp(e)); g.log('Everyone signed. Someone brought their own pen.', 'good'); } else {
            const e = [...g.s.people].filter((x) => g.canLeave(x)).sort((a, b) => b.level - a.level)[0];
            g.morale(-15);
            if (e) g.leave(e, `${e.name} read the pledge, corrected the grammar and left.`);
          }
        },
      },
    ],
    events: [
      {
        id: 'tk_grudge', weak: 'stunts', scene: 'A toddler riding a rocket and shaking a fist at a newspaper', title: 'Grudge Mode',
        text: 'A columnist has called you "a toddler with a rocket." You have read it eleven times. Ignoring it is not on the list.',
        choices: [
          { label: 'Respond with a drawing', desc: '−8 rep. +8 Heat. +5 morale.', run: (g) => { g.rep(-8); g.meter(8); g.morale(5); } },
          { label: "Have the rocket's lawyer call", cost: 1, desc: '+12 Heat.', run: (g) => g.meter(12) },
          { label: 'Propose a duel', desc: '+10 rep. −8 morale. +10 Heat.', run: (g) => { g.rep(10); g.morale(-8); g.meter(10); } },
        ],
      },
      {
        id: 'tk_buy', weak: 'money', scene: 'A blue bird in a shopping cart under the moon', title: 'It Is After Midnight',
        text: 'There is a social network in your shopping cart. You do not remember adding it. Board approval is not required after midnight.',
        choices: [
          { label: 'Check out', cost: 5, desc: 'All products earn 25% more, all run. +20 Heat.', run: (g) => { g.all(0.25); g.meter(20); } },
          { label: 'Put the phone down', desc: '−6 morale. You text the team instead.', run: (g) => g.morale(-6) },
        ],
      },
      {
        id: 'tk_bio', weak: 'rules', scene: 'A book with its mouth open, talking', title: 'Unauthorized Biography',
        text: 'The book about you has started talking. Chapter nine is called "The Thanksgiving Incident." It is in its third printing.',
        choices: [
          { label: 'Offer to sign copies', desc: (g) => `${signed(g.slice(0.2))} this quarter. −8 rep.`, run: (g) => { g.earn(g.slice(0.2), 'Unauthorized Biography'); g.rep(-8); } },
          { label: 'Sue the book', cost: 1, desc: '+10 Heat. −10% Skeleton risk.', run: (g) => { g.meter(10); g.skeletons(-10); } },
        ],
      },
    ],
  },

  // =====================================================================
  patriarch: {
    id: 'patriarch',
    name: 'The Contrarian Patriarch',
    scene: 'A pale man in a black cape with a red tie and small fangs',
    inspired: 'The secretive, ideologically-driven founder archetype',
    quote: '"Competition is for losers. Democracy is a distraction. Also, I funded your competitor\'s senator. Sleep tight."',
    summary: 'The long game. Favors, funerals, and a public that will never, ever like you.',
    difficulty: 'Slow burn · forgiving · creepy',
    meter: { label: 'Influence' },
    pros: [
      'Long game: all products earn 3.5% more for every quarter that has passed.',
      'You get 15 Influence when a product dies, and 6 every quarter. It buys favors.',
      'You read patents for pleasure: +1 Tech on every product.',
      'Nobody outside can read your books: Targets are 38% lower.',
      'Your people are never poached. They would never.',
      '4 Strikes instead of 3, and a missed Target costs no morale.',
    ],
    cons: [
      'You do not greet customers: −1 Sales on every product.',
      'Rep can never go above 60.',
      'Every third quarter you say what you really think: −12 rep.',
    ],
    start: { products: [['tomb', 1], ['fridge', 0]], people: ['ops', 'sales', 'sales', 'tech'] },
    lean: { tech: 1, sales: -1 },
    repCap: 60,
    calm: true,
    noPoaching: true,
    maxStrikes: 4,
    targetMult: 0.56,
    init(g) { Object.assign(g.s.c, { meter: 30, tell: 3 }); g.s.rep = 40; g.s.skeletons = 10; },
    earnMult: (g) => 1 + (g.s.quarter - 1) * 0.035,
    onKill: (g) => g.meter(15),
    onEnd(g) {
      const { c } = g.s;
      g.meter(6);
      c.tell -= 1;
      if (c.tell > 0) return;
      c.tell = 3;
      g.rep(-12);
      g.log('In a podcast you explained why democracy is "a legacy system." There are clips. −12 rep.', 'bad');
    },
    abilities: [
      {
        id: 'shadow', name: 'Shadow Network', scene: "A spider's web with a tiny telephone at every corner", when: ['stop'], cooldown: 1,
        desc: 'Call in a favor. This goes away. Costs 25 Influence.', can: (g) => g.s.c.meter >= 25 || 'Needs 25 Influence',
        run(g) { g.meter(-25); g.dismiss('A senator, a podcast host and a judge each received a fruit basket. The problem went away.'); },
      },
      {
        id: 'whisper', name: 'Board Whisperer', scene: 'A key on a cushion next to an empty chair', when: ['plan'], cooldown: 4,
        desc: 'At the next Board Meeting, one director has already been convinced. Costs 55 Influence.',
        can: (g) => (g.s.c.whisper ? 'Already arranged' : !g.s.nextBoard ? 'No Board Meeting left' : g.s.c.meter >= 55 || 'Needs 55 Influence'),
        run(g) { g.meter(-55); g.s.c.whisper = true; g.log('One director has had lunch with you. They do not remember the lunch. They remember agreeing.', 'class'); },
      },
      {
        id: 'capture', name: 'Ideological Capture', scene: 'A library where every book has the same portrait on its spine', when: ['plan'], cooldown: 2, cost: 2,
        desc: 'All products earn 7% more, all run. +8 Influence. Every other quarter.',
        run(g) { g.all(0.07); g.meter(8); g.log('A new academic chair has been endowed in your name. It faces the wall.', 'class'); },
      },
    ],
    events: [
      {
        id: 'pa_tour', weak: 'rest', scene: "A pale man in a cape holding a hot dog at arm's length", title: 'A Relatable Press Tour',
        text: 'PR would like you to be photographed eating a hot dog at a baseball game. You have asked which end is the front.',
        choices: [
          { label: 'Hold the hot dog', desc: '50%: +15 rep. 50%: −10 rep.', run: (g) => { if (g.luck(0.5)) { g.rep(15); g.log('You held it like a baby. People liked that.', 'good'); } else { g.rep(-10); g.log('You held it like evidence. It is a meme now.', 'bad'); } } },
          { label: 'Decline from the shadows', desc: '+15 Influence.', run: (g) => g.meter(15) },
        ],
      },
      {
        id: 'pa_rand', weak: 'shady', scene: 'A marble statue holding up a very heavy paperback', title: 'Ideology Creep',
        text: 'Every article about the company now mentions a very long novel. A statue in the lobby has started holding it up. We did not order the statue.',
        choices: [
          { label: 'Order more statues', desc: '+20 Influence. −8 morale.', run: (g) => { g.meter(20); g.morale(-8); } },
          { label: 'Give the statue a different book', cost: 1, desc: '+8 morale. +5 rep.', run: (g) => { g.morale(8); g.rep(5); } },
        ],
      },
    ],
  },
};

const raiseOdds = (g) => clamp(0.35 + g.s.c.meter / 160, 0, 0.95);
const raiseAmount = (g) => g.worth(2 + g.s.c.meter * 0.05);

function post(g, forced) {
  g.count('stunts');
  const roll = g.rand();
  if (g.s.c.armed || roll < (forced ? 0.4 : 0.5)) {
    g.earn(g.slice(0.2), 'Post Something Unhinged');
    g.log('Your post did very well. The stock did a backflip. Nobody knows what the post means.', 'good');
  } else if (roll < 0.8) g.log('Your post was a picture of a frog. 4 million likes. No business impact.', 'info');
  else {
    g.meter(15);
    g.rep(-12);
    g.log('Your post has been read aloud in court. The judge did the voice. +15 Heat, −12 rep.', 'bad');
  }
}
