// Everything you can have: cards and people. Data only; engine.js knows what each number does.
// A card belongs to a way of being a terrible CEO, and is best next to others like it. Before adding one, ask which cards it makes better.
export const STYLES = {
  ego: { name: 'The Visionary', text: 'Build up Ego. Every hit gets bigger.', first: ['ted', 'humble', 'slides'] },
  wall: { name: 'The Stonewaller', text: 'Pile up block, then hit them with it.', first: ['synergy', 'nod', 'push'] },
  rattle: { name: 'The Interrogator', text: 'Rattle them, then make them regret it.', first: ['silence', 'numbers', 'eye'] },
  talk: { name: 'The Fast Talker', text: 'Lots of small cards in one breath.', first: ['email', 'fruit', 'drop'] },
  blame: { name: 'The Delegator', text: 'Your people are your weapon. Briefly.', first: ['team', 'learnings', 'cascade'] },
};
//   cost  coffee      hit / times  damage      block      rattle  turns they take half again as much      ego  +1 damage on every hit
//   draw / coffee / heal     hurt  costs you Confidence     todo  Action Items in your deck     calm  their hits do that much less, all meeting
//   once  gone for the rest of the meeting      stays  keeps working all meeting      next  waits for next turn      rare  mostly from big meetings
//   per: { played, person, blamed, rattle, hand, used }  damage for each of those       egoTimes  Ego counts that often
//   ifRattled  what else happens if they are       double  doubles that       up  what changes when you have practised it
export const CARDS = {
  // ---------- what you start with
  interrupt: { name: 'Interrupt', starter: 3, cost: 1, hit: 6, up: { hit: 9 }, joke: 'You had to stop them there. They were about to finish.' },
  circle: { name: 'Circle Back', starter: 3, cost: 1, block: 6, up: { block: 9 }, joke: 'Nobody has ever circled back.' },
  spot: { name: 'Put on the Spot', starter: 1, cost: 2, hit: 8, rattle: 2, up: { hit: 11, rattle: 3 }, joke: 'You would love to hear their thoughts. Now.' },
  ping: { name: 'Quick Question', starter: 1, cost: 0, hit: 3, up: { hit: 6 }, joke: 'It has four parts.' },
  tomorrow: { name: 'Do It Later', starter: 1, cost: 1, block: 4, next: { coffee: 1 }, up: { block: 8 }, joke: 'Later has declined the invite.' },
  // ---------- the Visionary: Ego
  ted: { name: 'TED Talk', style: 'ego', cost: 1, ego: 2, once: true, up: { ego: 3 }, joke: '18 minutes, one turtleneck, no numbers.' },
  slides: { name: 'Forty Slides', style: 'ego', cost: 2, hit: 3, times: 4, up: { times: 5 }, joke: 'The appendix has an appendix.' },
  vision: { name: 'Share the Vision', style: 'ego', cost: 2, hit: 10, egoTimes: 3, up: { egoTimes: 5 }, joke: 'It is a circle. There is an arrow on it.' },
  bio: { name: 'Read Your Own Bio', style: 'ego', cost: 1, block: 5, ego: 1, up: { block: 9 }, joke: 'You wrote it in the third person. He is very impressive.' },
  humble: { name: 'So Humble', style: 'ego', cost: 0, hit: 2, times: 2, up: { times: 3 }, joke: 'You are honestly just tired of winning.' },
  brand: { name: 'Personal Brand', style: 'ego', cost: 2, stays: { ego: 1 }, up: { cost: 1 }, joke: 'The focus group asked to leave. You counted that as engagement.' },
  keynote: { name: 'Keynote', style: 'ego', rare: true, cost: 1, double: 'ego', once: true, up: { cost: 0 }, joke: 'One more thing. There was no first thing.' },
  credit: { name: 'Take the Credit', style: 'ego', rare: true, cost: 1, hit: 12, once: true, trophy: 6, up: { hit: 18 }, joke: 'It was a team effort. You were the team.' },
  // ---------- the Stonewaller: block
  synergy: { name: 'Synergy', style: 'wall', cost: 1, blockHit: true, up: { cost: 0 }, joke: 'Two weak points holding hands.' },
  offline: { name: 'Take It Offline', style: 'wall', cost: 1, block: 9, up: { block: 12 }, joke: 'It is very quiet offline. Everything you ever took there is still there.' },
  legal: { name: 'Call Legal', style: 'wall', cost: 2, block: 17, up: { block: 23 }, joke: 'Legal has advised you to stop saying "Legal."' },
  nod: { name: 'Nod Slowly', style: 'wall', cost: 0, block: 4, up: { block: 7 }, joke: 'You stopped listening at "hello."' },
  push: { name: 'Push Back', style: 'wall', cost: 1, hit: 6, block: 5, up: { hit: 8, block: 8 }, joke: 'You both leave with the same opinion and less hand.' },
  door: { name: 'Open-Door Policy', style: 'wall', cost: 1, stays: { block: 4 }, up: { stays: { block: 6 } }, joke: 'The door is open. You are behind a different door.' },
  nda: { name: 'Standing NDA', style: 'wall', rare: true, cost: 2, stays: { keep: 1 }, up: { cost: 1 }, joke: 'You cannot say what it covers. It covers that too.' },
  committee: { name: 'Task Force', style: 'wall', rare: true, cost: 1, double: 'block', up: { cost: 0 }, joke: 'It will look into why there are so many task forces.' },
  // ---------- the Interrogator: Rattled
  silence: { name: 'Long Silence', style: 'rattle', cost: 0, rattle: 2, once: true, up: { rattle: 4 }, joke: 'Somebody will fill it. It will not be you.' },
  feedback: { name: 'Honest Feedback', style: 'rattle', cost: 1, hit: 6, rattle: 1, up: { hit: 8, rattle: 2 }, joke: 'It is a sandwich. There is no bread.' },
  review: { name: 'Surprise Review', style: 'rattle', cost: 1, hit: 7, ifRattled: { coffee: 1 }, up: { hit: 11 }, joke: 'It is annual. Nobody said which year.' },
  numbers: { name: 'Read the Numbers', style: 'rattle', cost: 1, hit: 2, per: { rattle: 4 }, up: { per: { rattle: 6 } }, joke: 'You read them slowly. Two were page numbers.' },
  eye: { name: 'Hold Eye Contact', style: 'rattle', cost: 1, block: 6, ifRattled: { block: 6 }, up: { block: 9 }, joke: 'On a video call. It has taken some planning.' },
  audit: { name: 'Quick Audit', style: 'rattle', rare: true, cost: 2, stays: { rattle: 1 }, up: { cost: 1 }, joke: 'It has been quick since 2019.' },
  followup: { name: 'Following Up', style: 'rattle', rare: true, cost: 1, double: 'rattle', draw: 2, once: true, up: { cost: 0 }, joke: 'On the follow-up to the follow-up.' },
  // ---------- the Fast Talker: many cards
  email: { name: 'Per My Email', style: 'talk', cost: 1, hit: 5, per: { played: 3 }, up: { per: { played: 5 } }, joke: 'The kindest regards you have.' },
  fruit: { name: 'Low-Hanging Fruit', style: 'talk', cost: 0, hit: 5, up: { hit: 8 }, joke: 'It was on the ground.' },
  brainstorm: { name: 'Think Out Loud', style: 'talk', cost: 1, draw: 3, up: { draw: 4 }, joke: 'There are no bad ideas. There is a list of them.' },
  drop: { name: 'Name-Drop', style: 'talk', cost: 1, hit: 7, draw: 1, up: { hit: 11 }, joke: 'You were in an elevator with him. He was getting out.' },
  espresso: { name: 'Double Espresso', style: 'talk', cost: 0, coffee: 2, once: true, up: { coffee: 3 }, joke: 'You can hear the lights.' },
  joke: { name: 'Same Joke Again', style: 'talk', cost: 0, hit: 2, per: { used: 3 }, up: { hit: 6 }, joke: 'It gets better. It does not get different.' },
  bingo: { name: 'Buzzword Bingo', style: 'talk', rare: true, cost: 1, bingo: 2, once: true, up: { bingo: 3 }, joke: 'Leverage. Ecosystem. Leverage again.' },
  replyall: { name: 'Reply All', style: 'talk', rare: true, cost: 1, stays: { sting: 2 }, up: { stays: { sting: 3 } }, joke: 'Four thousand people now know about your knee.' },
  // ---------- the Delegator: people, blame and other people's work
  team: { name: 'Team Effort', style: 'blame', cost: 1, hit: 3, per: { person: 3 }, up: { per: { person: 5 } }, joke: 'They did the work. You did the sentence about it.' },
  bus: { name: 'Under the Bus', style: 'blame', cost: 1, hit: 34, sack: true, once: true, up: { hit: 46 }, joke: 'The bus was on time. It is the only thing that was.' },
  learnings: { name: 'Share Learnings', style: 'blame', cost: 1, hit: 7, per: { blamed: 5 }, up: { per: { blamed: 8 } }, joke: 'You have learned who did it.' },
  cascade: { name: 'Cascade It Down', style: 'blame', cost: 0, block: 9, todo: 1, up: { block: 14 }, joke: 'It has reached Kevin. There is nobody below Kevin.' },
  crunch: { name: 'All Hands on Deck', style: 'blame', cost: 1, hit: 17, todo: 1, up: { hit: 23 }, joke: 'It is a Saturday. It is also a deck.' },
  sorry: { name: 'Non-Apology', style: 'blame', cost: 1, block: 5, calm: 1, up: { calm: 2 }, joke: 'You are sorry that they were there.' },
  reorg: { name: 'The Reorg', style: 'blame', rare: true, cost: 0, shuffle: true, ego: 1, once: true, up: { ego: 3 }, joke: 'Everyone has moved one desk to the left. Someone has two.' },
  // ---------- good with anything
  voice: { name: 'Raise Your Voice', cost: 2, hit: 18, up: { hit: 25 }, joke: 'Same point, further away.' },
  standup: { name: 'Stand-Up Meeting', cost: 1, block: 7, draw: 1, up: { block: 10 }, joke: 'It has been two hours. Someone has sat down.' },
  breath: { name: 'Deep Breath', cost: 1, heal: 6, once: true, up: { heal: 10 }, joke: 'In for four. Out for a promotion.' },
  allin: { name: 'Work the Weekend', cost: 0, coffee: 1, draw: 2, hurt: 4, once: true, up: { hurt: 1 }, joke: 'You have never felt so needed. Nobody else is in.' },
  moonshot: { name: 'Moonshot', rare: true, cost: 3, hit: 34, once: true, up: { hit: 46 }, joke: 'It missed the moon. The moon has asked for a meeting.' },
  // ---------- not a card anybody chooses
  todo: { name: 'Action Item', junk: true, cost: 1, once: true, joke: 'Nobody remembers agreeing to it.' },
};
export const cardOf = (c) => { const d = CARDS[c.id]; return { ...d, ...(c.up ? d.up : {}), id: c.id }; };
/** What a card does, in plain words. `hit` is the damage it would do right now. */
export function cardText(s, hit = s.hit) {
  const out = []; const b = (n) => `<b>${n}</b>`; const n = (x) => (x > 0 ? out.push.bind(out) : () => {});
  if (s.junk) return 'Play it to get rid of it.';
  if (s.sack) out.push('Lose your newest person.');
  if (s.blockHit) out.push(hit ? `Your block as damage: ${b(hit)}.` : 'Your block as damage.');
  if (s.hit) out.push(`${b(hit)} damage${s.times ? `, ${s.times} times` : ''}.`);
  if (s.per) { const [k, v] = Object.entries(s.per)[0]; out.push(`+${v} ${{ played: 'per card played', person: 'per person', blamed: 'per blamed', rattle: 'per Rattled', used: 'each time used' }[k]}.`); }
  if (s.egoTimes) out.push(`Ego ×${b(s.egoTimes)}.`);
  if (s.double) out.push(`Double ${{ ego: 'your Ego', block: 'your block', rattle: 'their Rattled' }[s.double]}.`);
  n(s.block)(`${b(s.block)} block.`); n(s.rattle)(`Rattled ${b(s.rattle)}.`); n(s.ego)(`+${b(s.ego)} Ego.`);
  n(s.calm)(`Their hits do ${b(s.calm)} less.`); n(s.coffee)(`+${b(s.coffee)} coffee.`); n(s.draw)(`Draw ${b(s.draw)}.`); n(s.heal)(`Heal ${b(s.heal)}.`);
  if (s.ifRattled) out.push(`If Rattled: ${s.ifRattled.block ? `${b(s.ifRattled.block)} more` : `+${b(1)} coffee`}.`);
  if (s.next) out.push(`Next turn: +${b(s.next.coffee)} coffee.`);
  if (s.shuffle) out.push('Swap your hand.');
  if (s.bingo) out.push(`${b(s.bingo)} random cards, free.`);
  if (s.trophy) out.push(`If they leave: +${b(s.trophy)} max.`);
  n(s.hurt)(`Lose ${b(s.hurt)}.`); n(s.todo)(`+${b(s.todo)} Action Item.`);
  if (s.stays) out.push({ ego: `Every turn: +${b(s.stays.ego)} Ego.`, block: `Every turn: ${b(s.stays.block)} block.`, rattle: `Every turn: Rattled ${b(s.stays.rattle)}.`, keep: 'Block stops running out.', sting: `Every card also does ${b(s.stays.sting)} damage.` }[Object.keys(s.stays)[0]]);
  return out.join(' ');
}

// ---------- your people. Each one helps a little, for as long as they're here. Blame one and they aren't.
//   start  when a meeting starts     turn  every turn     after  Confidence after each meeting     first  extra damage on your first hit
//   choice  more cards to pick from
export const PEOPLE = {
  kevin: { name: 'Kevin', starter: true, after: 4, text: '+4 Confidence after every meeting.', joke: 'The intern. Once closed a deal while looking for the bathroom. Has not found the bathroom.' },
  priya: { name: 'Priya', starter: true, choice: 1, text: 'You pick from 4 cards after a meeting, not 3.', joke: 'Has finished the thing you were about to ask for. You asked for the wrong thing.' },
  gus: { name: 'Gus', start: { block: 8 }, text: 'You start every meeting with 8 block.', joke: 'One of his keys opens the building. He has not said which.' },
  dolores: { name: 'Dolores', start: { coffee: 1 }, text: '1 extra coffee on the first turn.', joke: 'Head of Vibes. The plant was plastic when she started.' },
  chad: { name: 'Chad', first: 8, text: 'Your first hit in every meeting does 8 more.', joke: 'Shakes hands with both hands. Sometimes with the same person.' },
  margot: { name: 'Margot', start: { rattle: 2 }, text: 'They walk in Rattled for 2 turns.', joke: 'She used to fine us. The commute was worse.' },
  zara: { name: 'Zara', start: { ego: 1 }, text: 'You start every meeting with 1 Ego.', joke: 'The light follows her around. Facilities has given it a desk.' },
  nadia: { name: 'Nadia', turn: { block: 2 }, text: '2 block every turn.', joke: 'Has negotiated her own chair. It is better than yours.' },
  bev: { name: 'Bev', stays: true, text: 'Blame her and she stays. Once.', joke: 'Has outlasted nine CEOs. Has a drawer with nine nameplates.' },
  goat: { name: 'Greg', only: 'event', text: 'Does nothing. He is here to be blamed.', joke: 'A goat. Has resigned from eleven companies this year. Excellent references.' },
};
