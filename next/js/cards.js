// Everything you can have: cards and people. Data only; engine.js knows what each number does.
//   cost  coffee      hit / times  damage      block      rattle  turns the other side takes half again as much
//   ego   +1 damage on every hit      draw / coffee / heal      once  gone for the rest of the meeting
//   stays keeps working all meeting     up  what changes when you have practised it
export const CARDS = {
  // ---------- what you start with
  interrupt: { name: 'Interrupt', starter: 5, cost: 1, hit: 6, up: { hit: 9 }, joke: 'You had to stop them there. They were about to finish.' },
  circle: { name: 'Circle Back', starter: 4, cost: 1, block: 5, up: { block: 8 }, joke: 'Nobody has ever circled back.' },
  spot: { name: 'Put on the Spot', starter: 1, cost: 2, hit: 8, rattle: 2, up: { hit: 11, rattle: 3 }, joke: 'You would love to hear their thoughts. Now.' },
  // ---------- damage
  numbers: { name: 'Read the Numbers', cost: 1, hit: 9, up: { hit: 13 }, joke: 'You read them slowly. Two were page numbers.' },
  voice: { name: 'Raise Your Voice', cost: 2, hit: 17, up: { hit: 23 }, joke: 'Same point, further away.' },
  slides: { name: 'Forty Slides', cost: 2, hit: 4, times: 4, up: { hit: 5 }, joke: 'The appendix has an appendix.' },
  email: { name: 'Per My Email', cost: 1, hit: 4, perCard: 3, up: { perCard: 5 }, joke: 'The kindest regards you have.' },
  push: { name: 'Push Back', cost: 1, hit: 5, block: 5, up: { hit: 7, block: 7 }, joke: 'You both leave with the same opinion and less hand.' },
  synergy: { name: 'Synergy', cost: 1, blockHit: true, up: { cost: 0 }, joke: 'Two weak points holding hands.' },
  fruit: { name: 'Low-Hanging Fruit', cost: 0, hit: 4, up: { hit: 7 }, joke: 'It was on the ground.' },
  drop: { name: 'Name-Drop', cost: 1, hit: 6, draw: 1, up: { hit: 9 }, joke: 'You were in an elevator with him. He was getting out.' },
  feedback: { name: 'Honest Feedback', cost: 1, hit: 6, rattle: 1, up: { hit: 8, rattle: 2 }, joke: 'It is a sandwich. There is no bread.' },
  moonshot: { name: 'Moonshot', cost: 3, hit: 30, once: true, up: { hit: 40 }, joke: 'It missed the moon. The moon has asked for a meeting.' },
  // ---------- block
  offline: { name: 'Take It Offline', cost: 1, block: 8, up: { block: 11 }, joke: 'It is very quiet offline. Everything you ever took there is still there.' },
  legal: { name: 'Call Legal', cost: 2, block: 17, up: { block: 23 }, joke: 'Legal has advised you to stop saying "Legal."' },
  nod: { name: 'Nod Slowly', cost: 0, block: 4, up: { block: 6 }, joke: 'You stopped listening at "hello."' },
  standup: { name: 'Stand-Up Meeting', cost: 1, block: 6, draw: 1, up: { block: 9 }, joke: 'It has been two hours. Someone has sat down.' },
  breath: { name: 'Deep Breath', cost: 1, heal: 6, once: true, up: { heal: 10 }, joke: 'In for four. Out for a promotion.' },
  // ---------- everything else
  espresso: { name: 'Double Espresso', cost: 0, coffee: 2, once: true, up: { coffee: 3 }, joke: 'You can hear the lights.' },
  brainstorm: { name: 'Think Out Loud', cost: 1, draw: 3, up: { draw: 4 }, joke: 'There are no bad ideas. There is a list of them.' },
  silence: { name: 'Long Silence', cost: 0, rattle: 2, once: true, up: { rattle: 4 }, joke: 'Somebody will fill it. It will not be you.' },
  ted: { name: 'TED Talk', cost: 1, ego: 2, once: true, up: { ego: 3 }, joke: '18 minutes, one turtleneck, no numbers.' },
  brand: { name: 'Personal Brand', cost: 2, stays: { ego: 1 }, up: { cost: 1 }, joke: 'The focus group asked to leave. You counted that as engagement.' },
  door: { name: 'Open-Door Policy', cost: 1, stays: { block: 4 }, up: { stays: { block: 6 } }, joke: 'The door is open. You are behind a different door.' },
  // ---------- not a card anybody chooses
  todo: { name: 'Action Item', junk: true, cost: 1, once: true, joke: 'Nobody remembers agreeing to it.' },
};
export const cardOf = (c) => { const d = CARDS[c.id]; return { ...d, ...(c.up ? d.up : {}), id: c.id }; };
/** What a card does, in plain words. `hit` is the damage it would do right now. */
export function cardText(s, hit = s.hit) {
  const out = []; const b = (n) => `<b>${n}</b>`;
  if (s.junk) return 'Play it to get rid of it.';
  if (s.blockHit) out.push(hit ? `Damage equal to your block: ${b(hit)}.` : 'Damage equal to your block.');
  if (s.hit) out.push(`${b(hit)} damage${s.times ? `, ${s.times} times` : ''}.`);
  if (s.perCard) out.push(`+${s.perCard} per card played.`);
  if (s.block) out.push(`${b(s.block)} block.`);
  if (s.rattle) out.push(`Rattled ${b(s.rattle)}.`);
  if (s.ego) out.push(`+${b(s.ego)} Ego.`);
  if (s.coffee) out.push(`+${b(s.coffee)} coffee.`);
  if (s.draw) out.push(`Draw ${b(s.draw)}.`);
  if (s.heal) out.push(`Heal ${b(s.heal)}.`);
  if (s.stays) out.push(`Every turn: ${s.stays.ego ? `+${b(s.stays.ego)} Ego` : `${b(s.stays.block)} block`}.`);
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
