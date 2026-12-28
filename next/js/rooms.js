// Who you meet on the way to the Board: the other side of a Deal, a Crisis, Staff Drama, and the directors. Data only.

// ---------- Deals and Crises. goal and hits are for the first room; engine.js scales them up the map.
//   moves   one Curveball a month: { name, hit, ...what else happens if you don't cover all of it }
//           skeletons, lose (profit), hours / draw / weak (next month), unhappy (somebody), perSkeleton / perPerson (adds to the hit)
export const CLIENTS = {
  whale: { name: 'The Enterprise Whale', goal: 34, joke: 'He would like 4,000 of everything, and a bigger door.', moves: [
    { name: 'Gets wedged in the door', hit: 3 }, { name: 'Asks for a volume discount', hit: 4, lose: 5 }, { name: 'Breaches the contract', hit: 7 }] },
  rat: { name: 'The Rat in the Company', goal: 27, joke: 'He has a badge, a corner office and a 4.8 performance rating.', moves: [
    { name: 'Leaks the roadmap', hit: 4, skeletons: 1 }, { name: 'Expenses some cheese', hit: 6 }, { name: 'Leaks everything else', hit: 8, skeletons: 1 }] },
  clone: { name: 'The Copycat', goal: 28, joke: 'He is an actual cat. He is on slide nine of your deck.', moves: [
    { name: 'Turns up in your outfit', hit: 5 }, { name: 'Announces your product', hit: 6, lose: 7 }, { name: 'Knocks it off the table', hit: 9 }] },
  downturn: { name: 'The Market Downturn', goal: 26, joke: 'He is sitting at your desk. He has moved your family photos.', moves: [
    { name: 'Sighs at a chart', hit: 4, weak: 2 }, { name: 'Sighs at a bigger chart', hit: 7, weak: 2 }, { name: 'Hibernates on the budget', hit: 9 }] },
  metaverse: { name: 'The Visionary', goal: 28, joke: 'He is shaking hands with a potted plant. He says the meeting is going very well.', moves: [
    { name: 'Moves the meeting into the metaverse', hit: 4, hours: 1 }, { name: 'Walks into a wall', hit: 7 }, { name: 'Hires the plant', hit: 9 }] },
  supply: { name: 'The Supply Chain', goal: 28, joke: 'We depend on an enormous chain. One link is missing. The link is on vacation.', moves: [
    { name: 'Has a delay', hit: 4, draw: 1 }, { name: 'Has a delay about the delay', hit: 7, draw: 1 }, { name: 'Is a boat now', hit: 9 }] },
  glassdoor: { name: 'The Front Door', goal: 28, joke: 'It is covered in one-star reviews. One of them is the most helpful.', moves: [
    { name: '"A hostage situation with snacks"', hit: 4, unhappy: 1 }, { name: '"The snacks are gone"', hit: 7 }, { name: '"I am the snacks"', hit: 8, unhappy: 1 }] },
};
export const CRISES = {
  activist: { name: 'The Activist Investor', goal: 36, joke: 'He is dripping on the boardroom carpet. He owns 6% of it and has notes.', moves: [
    { name: 'Circles the table', hit: 7 }, { name: 'Reads his notes', hit: 10 }, { name: 'Smells a weakness', hit: 14 }] },
  regulator: { name: 'The Regulator', goal: 34, joke: 'There is an eye at the window. The eye has a few questions.', moves: [
    { name: 'Looks at page nine', hit: 6, perSkeleton: 3 }, { name: 'Does not blink', hit: 9, perSkeleton: 3 }, { name: 'Has found the closet', hit: 11, perSkeleton: 3 }] },
  union: { name: 'The Forklifts', goal: 36, joke: 'They are on strike. The signs are very well made.', moves: [
    { name: 'Lift the coffee machine', hit: 3, perPerson: 3 }, { name: 'Lift your car', hit: 5, perPerson: 3 }, { name: 'Lift you', hit: 7, perPerson: 3 }] },
  elephant: { name: 'The Elephant in the Room', goal: 40, joke: 'He has been in every meeting since March. He has the notes.', moves: [
    { name: 'Is not mentioned', hit: 0 }, { name: 'Is still not mentioned', hit: 0 }, { name: 'Has something to say', hit: 32 }] },
};

// ---------- the Board. Each director punishes a habit.
//   more(g)  extra patience for what you did this year      ear   what works differently on them (engine.worth)
export const DIRECTORS = {
  finch: { name: 'Mr. Finch', rule: '+6 for every goal you missed', joke: 'I read the numbers on the way up. It is a short elevator.', more: (g) => 6 * g.s.stats.missed },
  vander: { name: 'Mrs. Vanderpool', rule: '+4 for everyone you fired', joke: 'You let my nephew go. I do not have a nephew. It is the principle.', more: (g) => 4 * g.s.stats.fired },
  lindqvist: { name: 'Dr. Lindqvist', rule: '+4 for every Skeleton in your deck', joke: 'There is a closet in the annual report. Page nine. It is locked.', more: (g) => 4 * g.skeletons },
  tran: { name: 'Ms. Tran', rule: '+3 for everyone who burned out', joke: 'I asked your receptionist how it is going. We are both still sad.', more: (g) => 3 * g.s.stats.burned },
  okoro: { name: 'Ms. Okoro', rule: 'Hype does not work on her', joke: 'I saw the video. So did my mother. She has shares.', ear: 'nohype' },
  todd: { name: 'Todd', rule: 'Only the first person he hears each month counts in full. The rest count half', joke: 'We make a thing. It was the same thing last quarter.', ear: 'first' },
  pip: { name: 'Pip', rule: 'Actions count half', joke: 'I inherited this seat. I would like to inherit a better one.', ear: 'people' },
};
export const BOARD = { months: 5, need: 2, patience: 44, hits: [3, 4, 5, 6, 7], names: ['Reads the agenda', 'Asks about lunch', 'Asks about last year', 'Whispers', 'Looks at the door'] };

// ---------- ??? rooms. ctx.e is one of your people. Every choice says exactly what it does.
const pay = (n) => (g) => g.s.cash >= n || `Needs $${n}`;
export const EVENTS = {
  jetski: { pic: 'drama:jetski', title: 'The Jet Ski', who: true, text: (e) => `${e} has expensed a jet ski as "client entertainment." The nearest water is 340 miles away. The client is their brother.`, choices: [
    { label: 'Approve it', desc: (e) => `Costs $4. ${e} earns $3M more, for good.`, can: pay(4), run: (g, c) => { g.cash(-4); c.plus += 3; } },
    { label: 'File it under "boats"', desc: () => '+$7, and a Skeleton in your deck.', run: (g) => { g.cash(7); g.addSkeleton(); } },
    { label: 'Ask for it back', desc: (e) => `+$3. ${e} is Unhappy.`, run: (g, c) => { g.cash(3); c.unhappy = true; } }] },
  linkedin: { pic: 'drama:linkedin', title: 'A LinkedIn Post', who: true, text: (e) => `${e} has posted "What B2B sales taught me about grief." 40,000 people are humbled. ${e} is most humbled of all.`, choices: [
    { label: 'Comment "This."', desc: () => '+6 Confidence.', run: (g) => g.heal(6) },
    { label: 'Post a longer one', desc: () => '50%: +12 Confidence. 50%: −6 Confidence.', run: (g) => (g.chance(0.5) ? g.heal(12) : g.hurt(6, 'linkedin')) }] },
  mba: { pic: 'drama:mba', title: 'A Night MBA', who: true, text: (e) => `${e} has completed a night MBA. They would like a seat at the table. They have drawn the table.`, choices: [
    { label: 'Give them the seat', desc: (e) => `${e} is promoted. −6 Confidence.`, can: (g, c) => c.promo === null || 'Already promoted', run: (g, c) => { g.hurt(6, 'mba'); g.promoteNext(c); } },
    { label: 'Frame the drawing', desc: (e) => `${e} earns $2M more, for good.`, run: (g, c) => { c.plus += 2; } }] },
  grant: { pic: 'curveball:grant', title: 'A Government Subsidy', text: () => 'The government is spraying money at anyone with "innovation" in their mission statement. We have added it. Twice.', choices: [
    { label: 'Stand under it', desc: () => '+$12, and a Skeleton in your deck.', run: (g) => { g.cash(12); g.addSkeleton(); } },
    { label: 'Hold a small cup', desc: () => '+$5.', run: (g) => g.cash(5) }] },
  celebrity: { pic: 'curveball:celebrity', title: 'A Celebrity Endorsement', text: () => 'A film star would like to be your Chief Creative Officer. They are holding the keyboard upside down and getting better results.', choices: [
    { label: 'Give them a title', desc: () => 'Costs $5. A random Perk.', can: pay(5), run: (g) => { g.cash(-5); g.randomPerk(); } },
    { label: 'Ask for a photo', desc: () => '+5 Confidence.', run: (g) => g.heal(5) }] },
  ducks: { pic: 'curveball:ducks', title: 'Your Ducks Are in a Row', text: () => 'It took eleven months. They are looking at you. Nobody planned for what happens next.', choices: [
    { label: 'Give a speech', desc: () => 'Nobody is Unhappy anymore. +4 Confidence.', run: (g) => { g.s.deck.forEach((c) => { c.unhappy = false; }); g.heal(4); } },
    { label: 'Let one duck go', desc: () => 'A random Action leaves your deck, for good.', can: (g) => g.s.deck.some((c) => c.kind === 'action') || 'No Actions left', run: (g) => g.dropAction() }] },
  nft: { pic: 'curveball:nft', title: 'The Monkey', text: () => 'The intern has a picture of a monkey. It was worth $4M on Tuesday. It is now Wednesday.', choices: [
    { label: 'Buy the monkey', desc: () => 'Costs $4. 50%: it pays $14. 50%: it is a picture of a monkey.', can: pay(4), run: (g) => { g.cash(-4); if (g.chance(0.5)) g.cash(14); } },
    { label: 'Sell our own monkey', desc: () => '+$8, and a Skeleton in your deck.', run: (g) => { g.cash(8); g.addSkeleton(); } },
    { label: 'Go home early', desc: () => '+3 Confidence.', run: (g) => g.heal(3) }] },
  box: { pic: 'product:box', title: 'An Unlabelled Box', text: () => 'A box has been delivered. It hums. The delivery note says "as discussed."', choices: [
    { label: 'Launch whatever it is', desc: () => 'A random new product.', run: (g) => g.randomProduct() },
    { label: 'Send it to a competitor', desc: () => '+$4. +3 Confidence.', run: (g) => { g.cash(4); g.heal(3); } }] },
  scandal: { pic: 'curveball:scandal', title: 'The Closet', cond: (g) => g.skeletons > 0, text: () => 'The door has come open by itself. They are very well organised in there. One of them is taking minutes.', choices: [
    { label: 'Buy a bigger closet', desc: () => 'Costs $3. Every Skeleton leaves your deck.', can: pay(3), run: (g) => { g.cash(-3); g.s.deck = g.s.deck.filter((c) => c.kind !== 'skeleton'); } },
    { label: 'Offer them jobs', desc: () => '+$4 for every Skeleton in your deck. They stay.', run: (g) => g.cash(4 * g.skeletons) }] },
};
/** One of your people is on the map. Walk past them and they're Unhappy. */
export const WORD = { title: (e) => `${e} wants a word`, text: (e) => `${e} has booked the small room for an hour. There is an agenda. It has one item on it, and the item is you.`, choices: [
  { label: 'Offer a raise', desc: (e) => `Costs $4. ${e} earns $4M more, for good.`, can: pay(4), run: (g, c) => { g.cash(-4); c.plus += 4; c.unhappy = false; } },
  { label: 'Offer a title instead', desc: (e) => `${e} is promoted. −7 Confidence: the Board was not asked.`, can: (g, c) => c.promo === null || 'Already promoted', run: (g, c) => { c.unhappy = false; g.hurt(7, 'word'); g.promoteNext(c); } },
  { label: 'Listen', desc: () => '+4 Confidence. You were as surprised as anyone.', run: (g, c) => { c.unhappy = false; g.heal(4); } }] };

/** What the rooms on the map are called, and what they're good for. */
export const ROOMS = {
  deal: { name: 'Deal', text: 'Hit the goal in 3 months.', gives: '$6, and 1 of 3 cards' },
  crisis: { name: 'Crisis', text: 'A harder goal, and it hits back.', gives: '$10, and 1 of 3 Perks' },
  hire: { name: 'Hire', text: 'Three people have sent in a résumé.', gives: 'Somebody new', pic: 'action:headhunter' },
  vendor: { name: 'Vendor', text: 'He has Perks, Actions and a van.', gives: 'Whatever you can pay for', pic: 'action:sale' },
  offsite: { name: 'Offsite', text: 'Trust falls are mandatory. Catching is encouraged.', gives: 'Rest, a promotion or a truce', pic: 'action:offsite' },
  event: { name: '???', text: 'Something has come up.', gives: 'Hard to say', pic: 'product:box' },
  word: { name: 'A word', text: 'One of your people has asked for a minute.', gives: 'A choice. Walk past and they are Unhappy' },
  board: { name: 'Board Meeting', text: 'Win over two of three directors.', gives: 'Another year' },
};

// ---------- lines for after a room. The CEO is very proud of very little.
export const LINES = {
  hit: ['You called it a team effort on stage, then listed the team. It was you.', 'You have asked for the numbers to be shown in a different order.', 'You have commissioned a plaque. It cost more than the contribution.', 'You have accepted your own nomination.', 'You shook every hand in the room. Two of them were yours.'],
  missed: ['You did your part. An email has gone out asking who did not.', 'You would like it noted that this was the good part of the quarter.', 'You have offered to mentor the people who made the rest of the money.'],
  won: 'The Board has renewed you for another year. They have asked you to sit down.',
  lost: { board: 'The Board has gone in another direction. You were facing it at the time.', confidence: 'The Board has lost Confidence. Your badge stopped working before your phone did.' },
};
