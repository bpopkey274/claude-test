// Everything else that turns up in a run: CEOs, directors, the product and its words, and what the shop sells once. Data only.

/** One rule each, and never a strategy. Only the Interim CEO is ready; the others get theirs once the plain game is right. */
export const CEOS = {
  interim: { name: 'The Interim CEO', rule: 'No special rule.', joke: 'Here until they find somebody. They have stopped looking.', scene: 'A nervous person on a throne that is much too big, wearing a visitor badge', ready: true },
  pivot: { name: 'The Pivot King' }, emperor: { name: 'The Legacy Emperor' }, technoking: { name: 'The Technoking' }, patriarch: { name: 'The Contrarian Patriarch' },
};

/** A director watches every second quarter, and two of them the last one. The rules are in engine.js, looked up with g.rule(id). */
export const DIRECTORS = {
  finch: { name: 'Mr. Finch', desc: 'You get one launch less.', joke: 'Has a pocket watch. It is your time.' },
  gerald: { name: 'Gerald', desc: 'The first launch brings in nothing.', joke: 'Liked the old one. Also liked the one before it.' },
  vander: { name: 'Mrs. Vanderpool', desc: 'You can\'t fire anyone.', joke: 'You let her nephew go. She does not have a nephew.' },
  todd: { name: 'Todd', desc: 'The same kind of launch twice brings in nothing.', joke: 'Is bored. Was bored before you came in.' },
  okoro: { name: 'Ms. Okoro', desc: 'People from Sales bring in no Revenue.', joke: 'Saw the video. So did her mother. She has shares.' },
  lindqvist: { name: 'Dr. Lindqvist', desc: 'People from Legal bring in no Revenue.', joke: 'Found a closet in the annual report. Page nine.' },
  tran: { name: 'Ms. Tran', desc: 'Everyone at level 8 or higher brings in no Revenue.', joke: 'Asked the receptionist how it is going.' },
  pip: { name: 'Young Pip', desc: 'Your first executive does nothing.', joke: 'Inherited this seat. Would like a better one.' },
};
export const BOARD = { 2: 1, 4: 1, 6: 1, 8: 2 }; // quarter: how many of them

/** What you sell. Only a name and a picture: every launch is the next version of it. */
export const PRODUCTS = {
  rock: 'Pet Rock', toaster: 'Smart Toaster', candle: 'Meeting Candle', umbrella: 'Ad Umbrella', lamp: 'Mood Lamp', tomb: 'Tiny Tombstone', fridge: 'Judgmental Fridge', hammock: 'Desk Hammock',
  drone: 'Apology Drone', mug: 'Bottomless Mug', plant: 'Plastic Plant', megaphone: 'Quiet Megaphone', water: 'Dehydrated Water', trophy: 'Participation Trophy', ladder: 'Corporate Ladder', box: 'Mystery Box',
};
/** What a beaten director adds to its name, for the rest of the run. Before the name, or `after` it.
 *  rev / add / x: on every launch. hand, launches, chairs: one more of those. income: $M a quarter. off: executives cost that much less */
export const WORDS = {
  ai: { name: 'AI-Powered', desc: '+5 Hype on every launch.', add: 5 },
  organic: { name: 'Organic', desc: '×1.3 Hype on every launch.', x: 1.3 },
  smart: { name: 'Military-Grade', desc: '+$20M Revenue on every launch.', rev: 20 },
  unlimited: { name: 'Unlimited', desc: 'One more launch every quarter.', launches: 1 },
  family: { name: 'Family-Size', desc: 'One more chair.', chairs: 1 },
  sub: { name: 'Subscription', after: true, desc: '+$4M cash every quarter.', income: 4 },
  pets: { name: 'for Pets', after: true, desc: 'You draw one more person.', hand: 1 },
  hospitals: { name: 'for Hospitals', after: true, desc: '+$15M Revenue and +2 Hype on every launch.', rev: 15, add: 2 },
  feelings: { name: 'with Feelings', after: true, desc: '+4 Hype and ×1.1 Hype on every launch.', add: 4, x: 1.1 },
  budget: { name: 'Pre-Owned', desc: 'Executives cost $2M less.', off: 2 },
};

/** Sold once, used right away.  pick: how many of eight people it's for.  run(g, chosen)  can(g) */
export const ITEMS = {
  inflation: { name: 'Title Inflation', desc: 'Up to three people go up a level.', cost: 2, pick: 3, can: (g, e) => e.level < 10, run: (g, list) => list.forEach((e) => { e.level += 1; }) },
  feedback: { name: 'Honest Feedback', desc: 'Up to three people go down a level.', cost: 2, pick: 3, can: (g, e) => e.level > 1, run: (g, list) => list.forEach((e) => { e.level -= 1; }) },
  totech: { name: 'Coding Bootcamp', desc: 'Up to three people move to Tech.', cost: 2, pick: 3, can: (g, e) => e.dept !== 'tech', run: (g, list) => list.forEach((e) => { e.dept = 'tech'; }) },
  tosales: { name: 'Smile Training', desc: 'Up to three people move to Sales.', cost: 2, pick: 3, can: (g, e) => e.dept !== 'sales', run: (g, list) => list.forEach((e) => { e.dept = 'sales'; }) },
  toops: { name: 'A Hard Hat Each', desc: 'Up to three people move to Ops.', cost: 2, pick: 3, can: (g, e) => e.dept !== 'ops', run: (g, list) => list.forEach((e) => { e.dept = 'ops'; }) },
  tolegal: { name: 'Night Law School', desc: 'Up to three people move to Legal.', cost: 2, pick: 3, can: (g, e) => e.dept !== 'legal', run: (g, list) => list.forEach((e) => { e.dept = 'legal'; }) },
  twin: { name: 'Identical Hire', desc: 'Somebody gets a colleague with the same face, level and department.', cost: 3, pick: 1, run: (g, [e]) => g.join({ ...e }) },
  rehire: { name: 'Awkward Phone Call', desc: 'The last three people you fired come back.', cost: 2, can: (g) => g.s.gone.length >= 3, run: (g) => g.s.gone.splice(-3).forEach((e) => g.join(e)) },
  graduates: { name: 'Graduate Fair', desc: 'Five people at level 1 to 5 join. They brought a tote bag.', cost: 3, run: (g) => { for (let i = 0; i < 5; i++) g.join(g.newcomer(1, 5)); } },
  tour: { name: 'Press Tour', desc: 'One of your executives gets a Gold Watch, a Magazine Cover or a Cult Following.', cost: 4, can: (g) => g.s.chairs.some((x) => !x.ed), run: (g) => { g.pick(g.s.chairs.filter((x) => !x.ed)).ed = g.pick(['watch', 'watch', 'cover', 'cover', 'cult']); } },
  accounting: { name: 'Creative Accounting', desc: 'Doubles your cash, up to $10M more.', cost: 3, run: (g) => g.cash(Math.min(10, g.s.cash)) },
};
export const ITEM_IDS = Object.keys(ITEMS);
