// The Board Meeting, in Q4 and Q8. Three directors, each with patience you have to talk down. Three rounds, one of your
// people a round, plus one pitch of your own. Convince two of the three.
//   hates   what makes a director start with more patience. count(g) says how much more, 0 to 2.
//   likes   the skill they listen to
//   says    what they open with
//   rule    what changes in the quarter of the Board Meeting when this director sits at the head of the table. desc says it in
//           words; what it does is in engine.js, and in people.js for 'nosales'
import { stageOf } from './products.js';
import { bestSkill } from './people.js';
import { clamp } from './util.js';

export const BOARD_QUARTERS = [4, 8];
export const ROUNDS = 3;
export const NEEDED = 2;
export const PATIENCE = { 4: 6, 8: 6 };

export const DIRECTORS = {
  finch: { name: 'Mr. Finch', scene: 'A thin old director with round glasses, checking a pocket watch', hates: 'Missed Targets', likes: 'ops', count: (g) => g.s.strikes, says: 'I read the numbers on the way up. It is a short elevator.', rule: 'cold', desc: 'Hype starts at 5, not at 10.', look: { skin: 'pale', hair: 'grey', style: 'bald', shirt: 'navy' }, mood: 'skeptical' },
  okoro: { name: 'Ms. Okoro', scene: 'A composed director with a folder of newspaper clippings', hates: 'Stunts', likes: 'tech', count: (g) => Math.floor((g.s.did.stunts || 0) / 2), says: 'I saw the video. So did my mother. She has shares.', rule: 'noplay', desc: 'Your Play adds nothing.', look: { skin: 'brown', hair: 'black', style: 'long', shirt: 'maroon' }, mood: 'calm' },
  todd: { name: 'Todd', scene: 'A young director in a vest, holding a product upside down', hates: 'Old products', likes: 'sales', count: (g) => g.s.products.filter((p) => stageOf(p) !== 'launch' && p.age > 2).length, says: 'We make a thing. It was the same thing last quarter.', rule: 'old', desc: 'Products that are not in Launch earn 20% less.', look: { skin: 'light', hair: 'red', style: 'spiky', shirt: 'black' }, mood: 'smug' },
  vander: { name: 'Mrs. Vanderpool', scene: 'A grand old director in pearls with a very small dog', hates: 'Layoffs', likes: 'sales', count: (g) => Math.floor(g.s.fired / 40), says: 'You let my nephew go. I do not have a nephew. It is the principle.', rule: 'pay', desc: 'Pay costs twice as much.', look: { skin: 'light', hair: 'grey', style: 'long', shirt: 'violet' }, mood: 'grumpy' },
  lindqvist: { name: 'Dr. Lindqvist', scene: 'A director with a magnifying glass and a stack of invoices', hates: 'Skeletons', likes: 'tech', count: (g) => Math.floor(g.s.skeletons / 15), says: 'There is a closet in the annual report. Page nine. It is locked.', rule: 'first', desc: 'Your first Perk is switched off.', look: { skin: 'tan', hair: 'blond', style: 'short', shirt: 'steel' }, mood: 'focused' },
  gerald: { name: 'Gerald', scene: 'A director in a cardigan covering his eyes', hates: 'New things', likes: 'ops', count: (g) => g.s.products.filter((p) => stageOf(p) === 'launch').length, says: 'I liked the old one. I also liked the one before it.', rule: 'nonew', desc: 'Products in Launch earn nothing.', look: { skin: 'dark', hair: 'grey', style: 'bald', shirt: 'brown' }, mood: 'nervous' },
  tran: { name: 'Ms. Tran', scene: 'A director holding up a survey with one word on it', hates: 'Low morale', likes: 'sales', count: (g) => (g.s.morale < 30 ? 2 : g.s.morale < 50 ? 1 : 0), says: 'I asked your receptionist how it is going. We are both still sad.', rule: 'nosales', desc: "Nobody's Sales count.", look: { skin: 'light', hair: 'black', style: 'short', shirt: 'coral' }, mood: 'surprised' },
  pip: { name: 'Pip', scene: 'A 24-year-old heir in a hoodie looking at a phone', hates: 'Being boring', likes: 'tech', count: (g) => (g.s.rep < 25 ? 2 : g.s.rep < 45 ? 1 : 0), says: 'I inherited this seat. I would like to inherit a better one.', rule: 'two', desc: 'You play one Action fewer.', look: { skin: 'pale', hair: 'pink', style: 'spiky', shirt: 'teal' }, mood: 'happy' },
};

/** What you can do yourself, once a meeting. `cls`: only that CEO has it. The rest take turns. */
export const PITCHES = {
  numbers: { name: 'The Numbers', scene: 'A red line on a chart, with the last part in ink that is still wet', desc: 'If you beat the Target this quarter: −3 for one director. If not: +1.', run: (g, d) => g.sway(d, g.s.report?.hit ? 3 : -1) },
  charm: { name: 'Charm Offensive', scene: 'A boardroom full of directors with hearts in their eyes', desc: '60%: −3 for one director. 40%: +1.', run: (g, d) => g.sway(d, g.chance(0.6) ? 3 : -1) },
  scapegoat: { name: 'Blame Someone Who Left', scene: 'A framed portrait of a goat in a suit', desc: '−1 for one director, and −1 more for every 40 people you laid off. At most −4.', run: (g, d) => g.sway(d, clamp(1 + Math.floor(g.s.fired / 40), 1, 4)) },
  vision_deck: { cls: 'pivot', name: 'The Vision Deck', scene: 'A slide of a sunrise with a mountain and no numbers on it', desc: '−1 for every director. −2 if you have 80 Buzz.', all: true, run: (g) => g.s.board.directors.forEach((d) => g.sway(d, g.s.c.meter >= 80 ? 2 : 1)) },
  override_board: { cls: 'emperor', name: 'Founder Override', scene: 'A large red button being pressed by a finger with a ring', desc: 'One director is convinced. −10 rep.', run: (g, d) => { g.sway(d, 9); g.rep(-10); } },
  livestream: { cls: 'technoking', name: 'Livestream the Meeting', scene: 'A phone on a tripod pointed at a row of horrified directors', desc: '60%: −3 for every director. 40%: +1 for every director.', all: true, run: (g) => { const n = g.chance(0.6) ? 3 : -1; g.s.board.directors.forEach((d) => g.sway(d, n)); } },
  favor: { cls: 'patriarch', name: 'Call In a Favor', scene: 'An unmarked envelope sliding across a table', desc: 'Costs 30 Influence. −3 for one director.', can: (g) => g.s.c.meter >= 30 || 'Needs 30 Influence', run: (g, d) => { g.meter(-30); g.sway(d, 3); } },
};

/** Who will be sitting there. Rolled a few quarters ahead, so you can plan for what they hate. */
export function rollDirectors(g, quarter) {
  const last = (g.s.nextBoard?.ids || []);
  const pool = g.shuffle(Object.keys(DIRECTORS).filter((id) => !last.includes(id)));
  g.s.nextBoard = { quarter, ids: pool.slice(0, 3) };
}
export const patienceOf = (g, id, quarter) => PATIENCE[quarter] + clamp(DIRECTORS[id].count(g), 0, 2) + (g.s.boardBonus || 0) + (g.cls.boardExtra?.(g, quarter) || 0);

export function openBoard(g) {
  const { quarter, ids } = g.s.nextBoard;
  const generic = g.pick(Object.keys(PITCHES).filter((id) => !PITCHES[id].cls));
  const mine = Object.keys(PITCHES).find((id) => PITCHES[id].cls === g.s.classId);
  g.s.board = {
    quarter, round: 1, spoke: [], pitched: false, result: null,
    pitches: [mine, generic].filter(Boolean),
    directors: ids.map((id) => { const n = patienceOf(g, id, quarter); return { id, left: Math.max(1, n), of: Math.max(1, n) }; }),
  };
  if (g.s.c.whisper) { g.s.c.whisper = false; g.s.board.directors[0].left = 0; }
}

/** How far one person gets with one director: as far as the skill that director listens to. */
export function argument(g, e, d) {
  if (g.isOut(e)) return 0;
  let n = e.skills[g.can(e, 'showman') || g.can(e, 'elevator') ? bestSkill(e) : DIRECTORS[d.id].likes];
  if (g.can(e, 'room')) n += 2;
  if (e.mood > 0) n += 1;
  if (e.mood < 0) n -= 1;
  return Math.max(0, n);
}
