// Staff Drama: something personal happens to one of your people, usually late in the quarter.
//   text    (g, { e, p }) => the story. e: the person, p: the product they're on (or null).
//   cond    (g, e) => who it can happen to
//   run     (g, { e, p }) => what happens
import { signed } from './util.js';

const lvl = (g, e) => g.levelUp(e);
const stays = (e) => `${e.name} has decided to stay. They have asked for a plaque.`;

export const STAFF_NEWS = {
  poach: {
    name: 'A Better Offer', scene: 'A rival with a butterfly net holding out a much nicer chair', cond: (g, e) => g.canLeave(e) && !g.cls.noPoaching && (e.mood < 0 || !e.own),
    text: (g, { e }) => (e.mood < 0 ? `A rival has offered ${e.name} a better chair. They have been unhappy for a while. The chair reclines.` : `A rival has offered ${e.name} a better chair. It reclines. Yours has never been asked to.`),
    choices: [
      { label: 'Buy an even better chair', cost: 1.5, desc: 'They stay, and they are happy again.', run: (g, { e }) => { e.mood = 1; e.happyUntil = g.s.quarter + 1; } },
      { label: 'Mention that we are a family', desc: '50%: they stay for free. 50%: they leave.', run: (g, { e }) => { if (g.luck(0.5)) g.log(stays(e), 'good'); else g.leave(e, `${e.name} laughed, then left.`); } },
      { label: 'Let them go', desc: (g, { p }) => (p && g.team(p).length > 1 ? 'They leave. Whoever is left on the product covers.' : 'They leave.'), run: (g, { e }) => g.leave(e, `${e.name} has a new chair now.`) },
    ],
  },
  baby: {
    name: 'A New Arrival', scene: 'A baby in a tiny suit, asleep at the head of a conference table', text: (g, { e }) => `${e.name} has brought in a new junior partner. They are eight pounds, and already asleep in meetings.`,
    choices: [
      { label: 'Grant full parental leave', desc: 'They miss next quarter and come back happy. +6 morale.', run: (g, { e }) => { e.out = g.s.quarter + 1; e.mood = 1; e.happyUntil = g.s.quarter + 3; g.morale(6); } },
      { label: 'Send the hospital a calendar invite', desc: 'They keep working, unhappy. −6 morale.', run: (g, { e }) => { e.mood = -1; g.morale(-6); } },
      { label: 'Promote the baby', cost: 0.5, desc: '+5 rep. +5 morale.', run: (g) => { g.rep(5); g.morale(5); } },
    ],
  },
  breakup: {
    name: 'A Breakup', scene: 'A person hugging an office chair in the rain', text: (g, { e }) => `${e.name} has been left by their partner of six years. They have moved in with an office chair. It is getting serious.`,
    choices: [
      { label: 'Give them and the chair some time', desc: 'They miss next quarter and go up a level.', run: (g, { e }) => { e.out = g.s.quarter + 1; lvl(g, e); } },
      { label: 'Route the feelings into the pipeline', desc: 'They go up two levels, unhappy.', run: (g, { e }) => { g.levelUp(e, 2); e.mood = -1; } },
      { label: 'Expense a professional', cost: 0.5, desc: 'They are happy again.', run: (g, { e }) => { e.mood = 1; e.happyUntil = g.s.quarter + 2; } },
    ],
  },
  inheritance: {
    name: 'An Inheritance', scene: 'A portrait of a great-aunt over a chest of gold, winking', cond: (g, e) => g.canLeave(e), text: (g, { e }) => `${e.name} has inherited $4M from a great-aunt. They have begun to look out of windows.`,
    choices: [
      { label: 'Move their desk away from the window', desc: 'Their pay doubles. They stay.', run: (g, { e }) => { e.raise = (e.raise || 1) * 2; } },
      { label: 'Let them look', desc: '50%: they leave. 50%: nothing.', run: (g, { e }) => { if (g.luck(0.5)) g.log(`${e.name} looked. There was a parking lot.`, 'good'); else g.leave(e, `${e.name} saw something out there.`); } },
      { label: 'Ask the great-aunt\'s money to invest', desc: (g) => `50%: ${signed(g.slice(0.35))} this quarter. 50%: they are unhappy.`, run: (g, { e }) => { if (g.luck(0.5)) { g.earn(g.slice(0.35), 'An Inheritance'); g.log('The great-aunt would have hated it. The money did not mind.', 'good'); } else { e.mood = -1; g.log('It was too soon. There was a funeral programme on the desk.', 'bad'); } } },
    ],
  },
  mba: {
    name: 'A Night MBA', scene: 'Building blocks with business words on them, stacked in a graduation cap', cond: (g, e) => e.level < 5, text: (g, { e }) => `${e.name} has completed a night MBA. They would like a seat at the table. They have drawn the table.`,
    choices: [
      { label: 'Find them a chair', desc: 'They go up a level. Their pay goes up by half.', run: (g, { e }) => { lvl(g, e); e.raise = (e.raise || 1) * 1.5; } },
      { label: 'Admire the drawing', desc: 'They are unhappy. +2 morale for everyone else.', run: (g, { e }) => { e.mood = -1; g.morale(2); } },
      { label: 'Send them on a strategy retreat', cost: 1, desc: 'They go up a level.', run: (g, { e }) => lvl(g, e) },
    ],
  },
  burnout: {
    name: 'Burnout', scene: 'A melted employee poured over a keyboard', cond: (g, e) => !!e.on && e.quirk !== 'loyal', text: (g, { e }) => `${e.name} has melted. Most of them is still on the keyboard. The keyboard is meeting its goals.`,
    choices: [
      { label: 'Send them somewhere cool', desc: 'They miss next quarter and go up a level.', run: (g, { e }) => { e.out = g.s.quarter + 1; g.count('burnouts'); lvl(g, e); } },
      { label: 'Keep typing with what is left', desc: '50%: nothing. 50%: they leave.', run: (g, { e }) => { if (g.luck(0.5)) g.log(`${e.name} has set again. Slightly to the left.`, 'good'); else g.leave(e, `${e.name} has been poured into a taxi.`); } },
      { label: 'Give the keyboard their job', desc: 'They leave. All products earn 6% more, all run.', cond: (g, { e }) => g.canLeave(e), run: (g, { e }) => { g.leave(e, `${e.name} has been replaced by the part of them that was typing.`); g.all(0.06); } },
    ],
  },
  hustle: {
    name: 'A Side Hustle', scene: 'A bottle of hot sauce with its own parking space', text: (g, { e }) => `${e.name}'s hot sauce has gone viral. It has a parking space here. We did not give it one.`,
    choices: [
      { label: 'Acquire the sauce', cost: 2, desc: 'All products earn 8% more, all run.', run: (g) => g.all(0.08) },
      { label: 'Release them into the wild', desc: '+10 rep. They leave.', cond: (g, { e }) => g.canLeave(e), run: (g, { e }) => { g.leave(e, `${e.name} left to run the hot sauce empire.`); g.rep(10); } },
      { label: 'Move your car and say nothing', desc: 'They are happy. They count for less on Tuesdays.', run: (g, { e }) => { e.mood = 1; e.happyUntil = g.s.quarter + 1; } },
    ],
  },
  jetski: {
    name: 'The Jet Ski', scene: 'A jet ski in a parking garage with an expense form taped to it', text: (g, { e }) => `${e.name} has expensed a jet ski as "client entertainment." The nearest water is 340 miles away. The client is their brother.`,
    choices: [
      { label: 'Send back both of them', desc: 'They are unhappy. −8% Skeleton risk.', run: (g, { e }) => { e.mood = -1; g.skeletons(-8); } },
      { label: 'Approve it as a vehicle', desc: 'They are happy. +8% Skeleton risk.', run: (g, { e }) => { e.mood = 1; e.happyUntil = g.s.quarter + 2; g.skeletons(8); } },
      { label: 'Reclassify it as culture', cost: 0.5, desc: '+9 morale.', run: (g) => g.morale(9) },
    ],
  },
  linkedin: {
    name: 'A LinkedIn Post', scene: 'A person crying at a laptop while a ring light looks on', text: (g, { e }) => `${e.name} has posted "What B2B sales taught me about grief." 40,000 people are humbled. ${e.name} is most humbled of all.`,
    choices: [
      { label: 'Be humbled publicly', desc: '+7 rep. −4 morale.', run: (g) => { g.rep(7); g.morale(-4); } },
      { label: 'Ask them to grieve offline', desc: 'They are unhappy. +5 morale.', run: (g, { e }) => { e.mood = -1; g.morale(5); } },
      { label: 'Put them in charge of grief', cost: 0.5, desc: 'They go up a level.', run: (g, { e }) => lvl(g, e) },
    ],
  },
  marathon: {
    name: 'A Marathon', scene: 'An employee in a foil blanket and a medal, in a budget meeting', text: (g, { e }) => `${e.name} ran a marathon. They have found a way to bring it into the budget meeting.`,
    choices: [
      { label: 'Clear ten minutes on the agenda', desc: 'They are happy. −2 morale for everyone else.', run: (g, { e }) => { e.mood = 1; e.happyUntil = g.s.quarter + 2; g.morale(-2); } },
      { label: 'Book the room on mile 18', desc: (g) => `The company runs one too. ${signed(g.slice(0.15))} this quarter. −8 morale.`, run: (g) => { g.earn(g.slice(0.15), 'A Marathon'); g.morale(-8); } },
    ],
  },
  mentor_rival: {
    name: 'A Mentor', scene: "A wise old owl wearing the competitor's lanyard", cond: (g, e) => e.level < 5, text: (g, { e }) => `${e.name} has found a wise mentor. He is an owl, and he is wearing a competitor's lanyard.`,
    choices: [
      { label: 'Trust the owl', desc: 'They go up two levels. 30%: they leave.', run: (g, { e }) => { g.levelUp(e, 2); if (g.chance(0.3)) g.leave(e, `${e.name}'s mentor has hired them. He was very wise about it.`); } },
      { label: 'Ban the owl', desc: 'They are unhappy.', run: (g, { e }) => { e.mood = -1; } },
      { label: 'Hire the owl', cost: 1.5, desc: 'Everyone gets half a level.', run: (g) => g.s.people.forEach((x) => g.learn(x, 0.5)) },
    ],
  },
  wedding: {
    name: 'A Wedding', scene: 'A wedding cake shaped like the office', text: (g, { e }) => `${e.name} is getting married and has invited the whole company. The seating plan uses our org chart.`,
    choices: [
      { label: 'Attend with a gift above your grade', cost: 0.5, desc: 'They are happy. +8 morale.', run: (g, { e }) => { e.mood = 1; e.happyUntil = g.s.quarter + 2; g.morale(8); } },
      { label: 'Send a card signed by the building', desc: '−3 morale.', run: (g) => g.morale(-3) },
      { label: 'Get the wedding sponsored', desc: (g) => `${signed(g.slice(0.15))} this quarter. They are unhappy.`, run: (g, { e }) => { g.earn(g.slice(0.15), 'A Wedding'); e.mood = -1; } },
    ],
  },
  fraud: {
    name: 'An Aspirational Résumé', scene: 'A diploma written in crayon', cond: (g, e) => !e.key, text: (g, { e }) => `${e.name}'s diploma turns out to be in crayon. The signature is good. The university is spelled three ways.`,
    choices: [
      { label: 'Have it framed', desc: 'They are happy. +8% Skeleton risk.', run: (g, { e }) => { e.mood = 1; e.happyUntil = g.s.quarter + 2; g.skeletons(8); } },
      { label: 'Return the crayons', desc: 'They leave. +4 rep.', cond: (g, { e }) => g.canLeave(e), run: (g, { e }) => { g.leave(e, `${e.name} is gone. The diploma has been moved to the kids' corner.`); g.rep(4); } },
      { label: 'Send them to a real one', cost: 1, desc: 'They miss next quarter and go up two levels.', run: (g, { e }) => { e.out = g.s.quarter + 1; g.levelUp(e, 2); } },
    ],
  },
  lottery: {
    name: 'A Scratch-Off', scene: 'A scratch card the size of a door, and a line for sandwiches', text: (g, { e }) => `${e.name} has won $50,000 on a scratch card and is buying lunch for everyone. It is the best-run project of the year.`,
    choices: [
      { label: 'Get in line for a sandwich', desc: '+7 morale.', run: (g) => g.morale(7) },
      { label: 'Give them a real budget', cost: 1, desc: 'They go up a level.', run: (g, { e }) => lvl(g, e) },
      { label: 'Invest the company in scratch cards', desc: (g) => `40%: ${signed(g.slice(0.4))} this quarter. 60%: ${signed(-g.slice(0.15))} this quarter.`, run: (g) => { if (g.luck(0.4)) { g.earn(g.slice(0.4), 'A Scratch-Off'); g.log('Three cherries. Finance has asked what a cherry is.', 'good'); } else { g.earn(-g.slice(0.15), 'A Scratch-Off'); g.log('Two cherries and a horseshoe. The horseshoe is on the balance sheet.', 'bad'); } } },
    ],
  },
};

/** Who it happens to, and what. Unhappy people get offers before they get anything else. */
export function pickDrama(g) {
  const { s } = g;
  const about = (id) => { const d = STAFF_NEWS[id]; return s.people.filter((e) => !e.founder && !g.isOut(e) && !(e.out > s.quarter) && (!d.cond || d.cond(g, e))); };
  const wanted = about('poach');
  const sad = wanted.filter((e) => e.mood < 0);
  let id = null; let e = null;
  if (sad.length && g.chance(0.75)) { id = 'poach'; e = g.pick(sad); } else if (wanted.length && s.quarter > 1 && g.chance(0.18 + (s.morale < 40 ? 0.12 : 0))) { id = 'poach'; e = g.weightedPick(wanted, (x) => x.level * (x.quirk === 'flight_risk' ? 2 : 1)); } else {
    const ids = Object.keys(STAFF_NEWS).filter((x) => x !== 'poach' && !s.seenDramas.includes(x) && about(x).length);
    if (!ids.length) return null;
    id = g.pick(ids);
    e = g.pick(about(id));
  }
  if (id !== 'poach') s.seenDramas.push(id);
  return { kind: 'drama', id, emp: e.id, on: e.on };
}
