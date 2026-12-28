// Every card you can have in your deck: people, Actions and the Skeleton. Data only; engine.js knows what each number does.
//   cost   Hours to play it           earn   $M of profit (at the Board: patience talked down)
//   cover  blocks that much of the Curveball      hype / draw   what it gives you right away
//   tag    three words at most, for the small card.   text(c)   the full effect, without earn and cover (the screen prints those)
//   pic    which drawing (art.js)
// Nothing that costs 0 Hours may draw cards more than once a room: two of those play each other forever.
// A person has two promotions. Each is a new title and the numbers that change.

export const PEOPLE = {
  // ---------- who you start with
  kevin: {
    name: 'Kevin', title: 'The Intern', friend: 'dolores', starter: true, cost: 1, earn: 4, learn: 1,
    tag: (c) => `Learns +${c.learn}`, text: (c) => `Learns: earns $${c.learn}M more every time you play this card, for good.`,
    joke: 'Once closed a deal while looking for the bathroom. Has not found the bathroom.',
    promos: [{ title: 'Junior Associate', cost: 0 }, { title: 'Fast-Tracked Intern', learn: 2 }],
  },
  priya: {
    name: 'Priya', title: 'Wunderkind', friend: 'gus', starter: true, cost: 1, earn: 4, draw: 1,
    joke: 'Has finished the thing you were about to ask for. You asked for the wrong thing.',
    promos: [{ title: 'Head of Finished Things', draw: 2 }, { title: 'Chief Wunderkind', earn: 8 }],
  },
  gus: {
    name: 'Gus', title: 'Knows Where the Servers Are', friend: 'priya', starter: true, cost: 1, earn: 3, cover: 4,
    joke: 'One of the keys opens the building. He has not said which.',
    promos: [{ title: 'Has Every Key', cost: 0 }, { title: 'Director of Doors', earn: 5, cover: 8 }],
  },
  dolores: {
    name: 'Dolores', title: 'Head of Vibes', friend: 'kevin', starter: true, cost: 1, earn: 3, hype: 1,
    joke: 'The plant was plastic when she started.',
    promos: [{ title: 'VP of Vibes', hype: 2 }, { title: 'Plant Manager', earn: 4, cover: 5 }],
  },
  chad: {
    name: 'Chad', title: 'The Closer', friend: 'dolores', starter: true, cost: 2, earn: 11,
    joke: 'Shakes hands with both hands. Sometimes with the same person.',
    promos: [{ title: 'The Double Closer', earn: 17 }, { title: 'Closes by Text', cost: 1, earn: 9 }],
  },
  // ---------- who you can hire
  margot: {
    name: 'Margot', title: 'Former Regulator', friend: 'yuki', cost: 1, earn: 2, cover: 7,
    joke: 'She used to fine us. The commute was worse.',
    promos: [{ title: 'Current Regulator, Somehow', cover: 11 }, { title: 'Head of Shredding', shred: true }],
  },
  tyler: {
    name: 'Tyler', title: 'Growth Hacker', friend: 'zara', cost: 1, earn: 10, skeleton: 1,
    joke: 'The graph is up. The axis has been asked to leave.',
    promos: [{ title: 'Growth Surgeon', earn: 16 }, { title: 'Plausibly Deniable', earn: 9, skeleton: 0 }],
  },
  yuki: {
    name: 'Yuki', title: 'Ex-Consultant', friend: 'margot', cost: 1, earn: 3, mentor: 5,
    tag: (c) => `Next +${c.mentor}`, text: (c) => `The next person you play this month earns $${c.mentor}M more.`,
    joke: 'Everyone she mentors gets better. They also get a quadrant.',
    promos: [{ title: 'Ex-Ex-Consultant', mentor: 9 }, { title: 'Billing by the Minute', cost: 0 }],
  },
  marcus: {
    name: 'Marcus', title: 'Poached From Big Tech', friend: 'priya', cost: 1, earn: 9, fee: 1,
    joke: 'Misses the free lunches. Mentions them at lunch.',
    promos: [{ title: 'Paid in Exposure', fee: 0 }, { title: 'Staff Something', earn: 14 }],
  },
  bev: {
    name: 'Bev', title: 'Here Since 1987', friend: 'kevin', cost: 1, earn: 5, lifer: true,
    tag: () => 'Never burns out', text: () => 'Never burns out. Overtime only costs you Bev for the rest of this room.',
    joke: 'Has outlasted nine CEOs. Has a drawer with nine nameplates.',
    promos: [{ title: 'Here Since 1986, Actually', earn: 8 }, { title: 'Load-Bearing Bev', cover: 5 }],
  },
  zara: {
    name: 'Zara', title: 'Viral Marketer', friend: 'tyler', cost: 1, earn: 2, hype: 2,
    joke: 'The light follows her around. Facilities has given it a desk.',
    promos: [{ title: 'Extremely Viral Marketer', hype: 3 }, { title: 'Head of the Light', draw: 1 }],
  },
  otto: {
    name: 'Otto', title: 'Cost Assassin', friend: null, cost: 1, earn: 4, axe: 4,
    tag: (c) => `+${c.axe} a firing`, text: (c) => `Earns $${c.axe}M more for everyone you have fired this year.`,
    joke: 'We are now called "o p ny." It saves $40 a month.',
    promos: [{ title: 'Cost Assassin at Large', axe: 7 }, { title: 'Works Without a Chair', cost: 0 }],
  },
  nadia: {
    name: 'Nadia', title: 'Union Liaison', friend: 'dolores', cost: 1, earn: 3, crowd: 3,
    tag: (c) => `+${c.crowd} a person`, text: (c) => `Earns $${c.crowd}M more for every other person who worked this month.`,
    joke: 'Has negotiated her own chair. It is better than yours.',
    promos: [{ title: 'Speaks for Everyone', crowd: 5 }, { title: 'Holds the Folder', cover: 6 }],
  },
  cleo: {
    name: 'Cleo', title: 'Auctioneer', friend: 'marcus', cost: 1, earn: 2, lots: 3,
    tag: (c) => `+${c.lots} an Action`, text: (c) => `Earns $${c.lots}M more for every Action in your hand.`,
    joke: 'Sold the reception desk on her first day. We had been using it.',
    promos: [{ title: 'Sold the Building', lots: 5 }, { title: 'Going, Going', cost: 0 }],
  },
  ingrid: {
    name: 'Ingrid', title: 'Crisis Interpreter', friend: 'margot', cost: 2, earn: 5, cover: 13,
    joke: 'Describes the fire as "warm interest in the building."',
    promos: [{ title: 'Fluent in Fire', cover: 20 }, { title: 'Simultaneous Interpreter', cost: 1, cover: 9 }],
  },
  walt: {
    name: 'Walt', title: 'Warranty Department', friend: 'gus', cost: 1, earn: 4, returns: true,
    tag: () => 'Action back', text: () => 'The last Action you played this month comes back to your hand.',
    joke: 'Has never turned a customer away. Has never been told he could.',
    promos: [{ title: 'Lifetime Warranty', earn: 9 }, { title: 'No Receipt Needed', cover: 7 }],
  },
  ray: {
    name: 'Big Ray', title: 'Regional Legend', friend: 'chad', cost: 3, earn: 20,
    joke: 'Knows every customer by name. Knows their boats by name too.',
    promos: [{ title: 'National Legend', earn: 30 }, { title: 'Smaller Golf Cart', cost: 2, earn: 18 }],
  },
  rhonda: {
    name: 'Rhonda', title: 'Office Manager', friend: 'cleo', cost: 1, earn: 3, later: 1,
    joke: 'Your calendar is hers. You have a meeting with her about it.',
    promos: [{ title: 'Owns the Calendar', later: 2 }, { title: 'Owns the Building', earn: 8 }],
  },
  juno: {
    name: 'Juno', title: 'Prototype Person', friend: 'priya', cost: 0, earn: 7, once: true,
    joke: 'Version one always works. Nobody can say why it stops there.',
    promos: [{ title: 'Version Two Person', earn: 13 }, { title: 'Safety Goggles', earn: 7, draw: 1 }],
  },
  lund: {
    name: 'Prof. Lund', title: 'Visiting Scholar', friend: 'yuki', cost: 1, earn: 3, teach: 2,
    tag: (c) => `Hand +${c.teach}`, text: (c) => `Everyone in your hand earns $${c.teach}M more for the rest of this room.`,
    joke: 'Is here for one semester. That was three years ago.',
    promos: [{ title: 'Tenured, Somehow', teach: 4 }, { title: 'Office Hours', draw: 1 }],
  },
};

export const ACTIONS = {
  // ---------- what you start with
  warranty: { name: 'Extended Warranty', starter: 3, cost: 1, cover: 5, joke: 'Covers everything except the product.' },
  prices: { name: 'Raise Prices', starter: 1, cost: 1, earn: 6, joke: 'The product has not changed. The number has.' },
  marketing: { name: 'Marketing Blitz', starter: 1, cost: 1, hype: 2, joke: 'The focus group asked to leave. We counted that as engagement.' },
  // ---------- money
  corners: { name: 'Cut Corners', cost: 0, earn: 8, skeleton: 1, joke: 'The building is now round. It passed inspection by phone.' },
  accounting: { name: 'Accounting Magic', cost: 1, earn: 13, later: -1, joke: 'The revenue is real. The month is more of a suggestion.' },
  consultants: { name: 'Bring In Consultants', cost: 1, earn: 11, fee: 2, joke: 'They borrowed your watch and billed you for the time.' },
  kickoff: { name: 'Sales Kickoff in Vegas', cost: 1, gamble: [2, 18], joke: 'What happens in Vegas has been submitted for reimbursement.' },
  sale: { name: 'Going Out of Business Sale', cost: 2, earn: 20, once: true, joke: 'We are not going out of business. The toaster is.' },
  layoffs: { name: 'Layoffs', cost: 1, layoff: 7, tag: () => '7 a person', text: () => 'Earns $7M for each person in your hand. They all miss the rest of this room.', joke: 'We are a family. This is a smaller family.' },
  buyback: { name: 'Stock Buyback', cost: 1, buyback: true, tag: () => 'Earns = Cover', text: () => 'Earns as much as you have Cover.', joke: 'We looked at every company in the market and found one we liked.' },
  dinner: { name: 'A Quiet Dinner', cost: 1, dinner: 6, tag: () => '6 a Skeleton', text: () => 'Earns $6M for every Skeleton in your deck.', joke: 'Nobody else was at the dinner. They send their regards.' },
  ai: { name: 'Announce an AI Strategy', cost: 1, stays: 'ai', tag: () => '5 a month', text: () => 'For the rest of this room: earns $5M at the end of every month.', joke: 'It is a toaster. It has opinions about the roadmap.' },
  // ---------- cover
  lobby: { name: 'Lobby Congress', cost: 2, cover: 15, joke: 'The senator found our argument moving, and moved it to his account.' },
  partnership: { name: 'Strategic Partnership', cost: 1, earn: 5, cover: 5, joke: 'Our values align on paper. It is their paper.' },
  fourday: { name: 'Four-Day Week', cost: 0, cover: 9, later: -1, joke: 'Friday has been let go. It was not a culture fit.' },
  pingpong: { name: 'Culture Initiative', cost: 1, stays: 'pingpong', tag: () => 'People cover 3', text: () => 'For the rest of this room: everyone you play also gives 3 Cover.', joke: 'Morale is measured in table tennis. The table is measured in square feet.' },
  sabbatical: { name: 'Mandatory Sabbatical', cost: 1, heal: 6, once: true, joke: 'They found themselves. They were in Lisbon.' },
  // ---------- everything else
  hackathon: { name: 'Hackathon', cost: 1, draw: 3, joke: '48 hours, 300 pizzas, one button.' },
  rebrand: { name: 'Rebrand', cost: 0, hype: 2, once: true, joke: 'The new logo is the old logo, leaning. It tested as "forward."' },
  ted: { name: 'TED Talk', cost: 1, ted: true, tag: () => 'Hype ×2', text: () => 'Doubles your Hype.', joke: '18 minutes, one turtleneck, no numbers.' },
  mascot: { name: 'Hire a Mascot', cost: 1, stays: 'mascot', hype: 1, tag: () => 'More monthly', text: () => 'For the rest of this room: Hype no longer fades, and you get 1 more every month.', joke: 'It is a toaster with arms. Children have questions. So does Legal.' },
  crunch: { name: 'Crunch Time', cost: 1, crunch: true, tag: () => 'Free Overtime', text: () => 'The next person you play this month works Overtime without burning out.', joke: 'Sleep has been moved to the next sprint.' },
  bundle: { name: 'Bundle Them', cost: 0, bundle: true, tag: () => 'All products', text: () => 'This month everyone works on all your products at once.', joke: 'Customers asked for neither. Now they save 10%.' },
  training: { name: 'Training Budget', cost: 2, train: 2, once: true, tag: () => 'Hand +2 for good', text: () => 'Everyone in your hand earns $2M more, for good.', joke: 'Two days, one workbook, a certificate for attending the certificate.' },
  techdebt: { name: 'Pay Down Tech Debt', cost: 0, shred: true, draw: 2, once: true, joke: 'Nobody knows what the old server did. It has stopped doing it.' },
};

export const SKELETON = { name: 'Skeleton', cost: 1, once: true, tag: () => 'Bury it', text: () => 'In your hand at the end of a month: −3 Confidence. Play it to be rid of it for the rest of this room.', joke: 'It has a badge. Nobody signed for the badge.' };

const s = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
/** Everything a card does apart from earn and cover, in plain words. `c` is the merged card (engine.stat). */
export function cardText(c) {
  const out = [];
  if (c.gamble) out.push(`Earns between $${c.gamble[0]}M and $${c.gamble[1]}M.`);
  if (c.text) out.push(c.text(c));
  if (c.heal) out.push(`+${c.heal} Confidence.`);
  if (c.hype) out.push(`+${c.hype} Hype.`);
  if (c.draw) out.push(`Draw ${s(c.draw, 'card')}.`);
  if (c.later) out.push(`Next month you have ${s(Math.abs(c.later), `${c.later > 0 ? 'more' : 'less'} Hour`)}.`);
  if (c.shred) out.push('Destroys every Skeleton in your hand, for good.');
  if (c.fee) out.push(`Costs $${c.fee} of petty cash each time.`);
  if (c.skeleton) out.push('Puts a Skeleton in your deck.');
  if (c.once && c.id !== 'skeleton') out.push('Once a room.');
  return out.join(' ');
}
/** The one thing worth saying on a small card. */
export function cardTag(c) {
  if (c.tag) return c.tag(c);
  if (c.gamble) return `$${c.gamble[0]} to $${c.gamble[1]}M`;
  if (c.skeleton) return '+1 Skeleton';
  if (c.shred) return 'Shreds';
  if (c.heal) return `+${c.heal} Conf.`;
  if (c.draw) return `Draw ${c.draw}`;
  if (c.later) return `${c.later > 0 ? '+' : '−'}${s(Math.abs(c.later), 'Hour')}`;
  if (c.fee) return `Costs $${c.fee}`;
  if (c.once) return 'Once';
  return '';
}

// ---------- products: they stay on the table, and people work on them. `bonus` is what somebody working there earns extra.
export const PRODUCTS = {
  chair: { name: 'Standing Chair', rule: 'The first person here each month earns +4', joke: "You can't sit on it. That's the health benefit.", bonus: (g, p) => (g.fight.worked[p.uid] ? 0 : 4) },
  toaster: { name: 'Smart Toaster', rule: 'Earns +1 more each time someone works here', joke: 'It needs an update before it can be hot. The update is also a toaster.', bonus: (g, p) => g.fight.total[p.uid] || 0 },
  candle: { name: 'Meeting Candle', rule: '+1 for every card already played this month', joke: 'Smells like the last ten minutes. Burns for as long as they do.', bonus: (g) => g.fight.played },
  hammock: { name: 'Desk Hammock', rule: 'Whoever works here also gives 3 Cover', joke: 'Sleeps one. Reports to two.', bonus: () => 0, cover: 3 },
  fridge: { name: 'Judgmental Fridge', rule: '+3 for every Skeleton in your deck', joke: 'It has seen you at 2am. It has kept the photos.', bonus: (g) => 3 * g.skeletons },
  tomb: { name: 'Tiny Tombstone', rule: '+3 for everyone you fired this year', joke: 'For houseplants, phones and five-year plans.', bonus: (g) => 3 * g.s.stats.fired },
  lamp: { name: 'Mood Lamp', rule: '+5 if they are Unhappy or on Overtime', joke: "It has one mood. We're looking into it.", bonus: (g, p, c, ot) => (ot || c.unhappy ? 5 : 0) },
  robot: { name: 'Robot Manager', rule: 'Earns 5 by itself in a month nobody works here', joke: 'Rolls from room to room all day. Nothing gets cleaner.', bonus: () => 0, alone: 5 },
  rock: { name: 'Pet Rock Pro', rule: 'Everyone here earns +2. It is a rock', joke: 'It is still a rock. The Pro is forty grams heavier.', bonus: () => 2 },
  megaphone: { name: 'Quiet Megaphone', rule: 'The first person here each month gives 1 Hype', joke: 'For when everyone needs to not hear you.', bonus: () => 0, hype: 1 },
};

// ---------- Perks: rules that change for the rest of the year. `style` says which ones belong together.
export const STYLES = { axe: 'The Axe', closet: 'The Closet', tiny: 'The Tiny Team', candle: 'The Candle' };
export const PERKS = {
  scapegoat: { style: 'axe', name: 'Scapegoat Program', text: 'Everyone earns $1M more for each person you have fired this year.', joke: 'He has resigned from eleven companies this year. Excellent references.' },
  severance: { style: 'axe', name: 'Severance Package', text: 'Firing someone pays you $5 instead of costing you, and gives 4 Confidence.', joke: 'We thank Greg for his service. Greg ships Tuesday.' },
  skeletoncrew: { style: 'closet', name: 'Skeleton Crew', text: 'Skeletons in your hand do no harm. Each one makes everyone earn $3M more.', joke: 'Low salary, no lunch breaks, knows where everything is buried.' },
  shredder: { style: 'closet', name: 'Chief Shredding Officer', text: 'Every Skeleton you bury is gone for good, and pays $2.', joke: 'He attended every meeting. There are no minutes.' },
  lonewolf: { style: 'tiny', name: 'Lone Wolf', text: 'The first person you play each month earns $3M more.', joke: 'Not a team player. HR has stopped asking.' },
  hats: { style: 'tiny', name: 'Wearing Many Hats', text: 'With 10 cards or fewer in your deck: 1 more Hour every month.', joke: 'He is also the fire marshal. There has been a fire.' },
  burning: { style: 'candle', name: 'Burning Both Ends', text: 'Overtime triples what someone earns, instead of doubling it.', joke: 'She is fine. She has said so four times. She is shorter than yesterday.' },
  nappods: { style: 'candle', name: 'Nap Pods', text: 'Whoever burns out comes back earning $4M more for good, and not Unhappy.', joke: 'Employees emerge transformed. Legal would like us to say "refreshed."' },
  extra_ap: { name: 'Chief of Staff', text: '2 more Hours in the first month of every room.', joke: 'She has already read this memo, replied to it and scheduled your regret.' },
  kombucha: { name: 'Kombucha on Tap', text: '+5 Confidence after every Deal and Crisis.', joke: 'It is alive. So, technically, is the culture.' },
  synergy: { name: 'Synergy', text: 'Every third card you play in a month earns $6M more.', joke: 'Two roles have been combined. Both of them were Dave.' },
  hypeman: { name: 'Professional Hype Man', text: 'You walk into every room with 2 Hype.', joke: 'He introduces you to rooms you are already in.' },
  prfirm: { name: 'PR Firm on Retainer', text: 'Every month starts with 3 Cover.', joke: 'The incident is now a journey.' },
  mulligan: { name: 'Pivot Deck', text: 'You can Pivot! twice in every room.', joke: 'Slide one says the previous strategy was always temporary.' },
  loyal_cfo: { name: 'Loyal CFO', text: 'The first time your Confidence runs out, you stay on with 15.', joke: 'He has never questioned a number. He growls at people who do.' },
  think_tank: { name: 'Think Tank', text: 'Draw 1 more card every month.', joke: 'The brains are independent. They have reached your conclusions on their own.' },
};
