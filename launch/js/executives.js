// The executives. They sit in five chairs and go off from left to right, after the people on the launch.
//   desc    the one rule, plain and exact
//   score   (c) => what it adds to this launch: { rev, add, x }. c: see Game.score() in engine.js
//   now     (g) => what that is at the moment, if you can't tell from the table
// Without `score` the rule is in engine.js, looked up with g.has(id) or g.count(id).
//   cost    in $M. Letting one go costs half of it
//   scene   what the picture shows. Which picture that is: art.js
const from = (team, dept) => team.filter((e) => e.dept === dept).length;

export const EXECUTIVES = {
  // ---------- firing
  people: { name: 'Chief People Officer', desc: '+2 Hype for everyone you fired this quarter.', cost: 5, joke: 'Calls it a journey. It ends at the car park.', scene: 'A goat in a suit carrying a cardboard box of desk things', score: ({ g }) => ({ add: 2 * g.s.fired }), now: (g) => `+${2 * g.s.fired} Hype` },
  loyalty: { name: 'Chief Loyalty Officer', desc: '×2 Hype if you fired nobody this quarter.', cost: 6, joke: 'Has never left the building. There is a bowl.', scene: 'An old bulldog in a bow tie guarding a stack of ledgers', score: ({ g }) => ({ x: g.s.fired ? 1 : 2 }), now: (g) => (g.s.fired ? 'Disappointed in you' : '×2 Hype') },
  efficiency: { name: 'Chief Efficiency Officer', desc: '×1.15 Hype for every 5 people you are short of 40.', cost: 7, joke: 'Has removed everything that was not holding something up.', scene: 'A skeleton wearing an office lanyard and badge', score: ({ g }) => ({ x: 1.15 ** g.short }), now: (g) => `×${(1.15 ** g.short).toFixed(2)} Hype` },
  shredding: { name: 'Chief Shredding Officer', desc: 'The first person you fire each quarter pays you half their level in cash.', cost: 5, joke: 'He attended every meeting. There are no minutes.', scene: 'A paper shredder in a tie at the head of a boardroom table' },
  replacement: { name: 'Chief Replacement Officer', desc: 'The first time you fire each quarter, you draw two extra people.', cost: 4, joke: 'Is already doing your job. Better not to ask.', scene: 'A round robot vacuum with a tie and a clipboard' },
  memory: { name: 'Chief Memory Officer', desc: 'Adds 3 times the level of the last person you fired to Revenue.', cost: 4, joke: 'Still gets their post.', scene: 'A ghost at a kitchen table, opening a monthly bill', score: ({ g }) => ({ rev: 3 * (g.s.lastFired || 0) }), now: (g) => `+$${3 * (g.s.lastFired || 0)}M Revenue` },
  // ---------- credit
  delegation: { name: 'Chief Delegation Officer', desc: 'The most junior person takes the credit instead.', cost: 5, joke: 'Six arms. All of them are pointing at somebody.', scene: 'An assistant with six arms, each holding a different phone' },
  exit: { name: 'Chief Exit Officer', desc: '×1.5 Hype for every golden parachute this run.', cost: 6, joke: 'Nobody has seen them land.', scene: 'Someone in a suit floating down under a golden parachute', score: ({ g }) => ({ x: 1.5 ** g.s.parachutes }), now: (g) => `×${(1.5 ** g.s.parachutes).toFixed(1)} Hype` },
  applause: { name: 'Chief Applause Officer', desc: 'Taking the credit is worth two levels.', cost: 4, joke: 'Claps when the lift arrives.', scene: 'A toaster taking a bow on a stage covered in roses' },
  humility: { name: 'Chief Humility Officer', desc: '+6 Hype. Nobody takes the credit.', cost: 6, joke: 'Has asked not to be named. Repeatedly. By name.', scene: 'A person in a suit with a paper bag over their head', score: () => ({ add: 6 }) },
  stage: { name: 'Chief Stage Officer', desc: 'Whoever presents the launch counts three times.', cost: 5, joke: 'Is introducing the person who will introduce you.', scene: 'A man with a megaphone standing in front of another man with a megaphone' },
  succession: { name: 'Chief Succession Officer', desc: 'A golden parachute brings in two level 7s from the same department.', cost: 5, joke: 'Grows managers. Does not water them.', scene: 'A green shoot growing out of a small grave, wearing a tag' },
  // ---------- departments
  synergy: { name: 'Chief Synergy Officer', desc: 'Sales and Ops count as the same department.', cost: 5, joke: 'They finish each other\'s calendars.', scene: 'A two-headed employee shaking hands with himself' },
  technology: { name: 'Chief Technology Officer', desc: '+$6M Revenue for each person from Tech.', cost: 4, joke: 'Ten times the engineer. Same desk.', scene: 'An employee ten times normal size, folded under a normal desk', score: ({ team }) => ({ rev: 6 * from(team, 'tech') }) },
  sales: { name: 'Chief Sales Officer', desc: '+2 Hype for each person from Sales.', cost: 5, joke: 'Has closed the meeting room. He is stuck in it.', scene: 'A whale wedged into a small meeting room', score: ({ team }) => ({ add: 2 * from(team, 'sales') }) },
  operations: { name: 'Chief Operations Officer', desc: 'People from Ops can work twice a quarter.', cost: 5, joke: 'It runs. Nobody has asked where to.', scene: 'Three hamsters in lanyards running in a wheel wired to the servers' },
  legal: { name: 'Chief Legal Officer', desc: '×2 Hype with three or more people from Legal.', cost: 6, joke: 'You did not see them. That is billable.', scene: 'A janitor in sunglasses mopping around a chalk outline', score: ({ team }) => ({ x: from(team, 'legal') >= 3 ? 2 : 1 }) },
  alignment: { name: 'Chief Alignment Officer', desc: '×2 Hype with people from all four departments.', cost: 6, joke: 'Wears all the hats. Is in none of the meetings.', scene: 'One man wearing a tower of nine different hats', score: ({ team }) => ({ x: new Set(team.map((e) => e.dept)).size === 4 ? 2 : 1 }) },
  // ---------- levels and sets
  vision: { name: 'Chief Vision Officer', desc: 'The Roadmap can skip a level at every step.', cost: 6, joke: 'Can see 2040 from here. Has not seen the invoice.', scene: 'A fish tank full of floating brains in little graduation caps' },
  intern: { name: 'Chief Intern Officer', desc: 'Everyone at level 1 to 3 brings in $12M.', cost: 5, joke: 'Started on Monday. Has a parking space.', scene: 'A very young person in a suit made for somebody twice the size' },
  seniority: { name: 'Chief Seniority Officer', desc: '+3 Hype for each person at level 8 or higher.', cost: 6, joke: 'Signs everything. Reads the signature.', scene: 'A very large gold pen with a much smaller pen next to it', score: ({ team }) => ({ add: 3 * team.filter((e) => e.level >= 8).length }) },
  copy: { name: 'Chief Copy Officer', desc: '+6 Hype if two people have the same level.', cost: 4, joke: 'Agrees with the last thing they said.', scene: 'A man in a suit holding up a mirror to a colleague', score: ({ has }) => ({ add: has('update') ? 6 : 0 }) },
  minimalism: { name: 'Chief Minimalism Officer', desc: '×2.5 Hype with three people or fewer.', cost: 6, joke: 'Had a chair. Sent it back.', scene: 'A completely empty office with one pencil in the middle of the floor', score: ({ team }) => ({ x: team.length <= 3 ? 2.5 : 1 }) },
  sequel: { name: 'Chief Sequel Officer', desc: '+8 Hype if it is the same kind of launch as the last one.', cost: 5, joke: 'This time it is personal. It is also a toaster.', scene: 'A cinema poster of a toaster with a very large number 4', score: ({ set, last }) => ({ add: set === last ? 8 : 0 }) },
  novelty: { name: 'Chief Novelty Officer', desc: '×1.75 Hype for a kind of launch you have not done this quarter.', cost: 6, joke: 'Same toaster. The box has been on a journey.', scene: 'The same dented toaster inside a beautiful new box', score: ({ g, set }) => ({ x: g.s.done.includes(set) ? 1 : 1.75 }) },
  // ---------- money and timing
  financial: { name: 'Chief Financial Officer', desc: '+2 Hype for every $3M of cash you have.', cost: 6, joke: 'It is raining somewhere. That is the whole policy.', scene: 'A piggy bank in a raincoat under a very small umbrella', score: ({ g }) => ({ add: 2 * Math.floor(g.s.cash / 3) }), now: (g) => `+${2 * Math.floor(g.s.cash / 3)} Hype` },
  impressions: { name: 'Chief Impressions Officer', desc: '+15 Hype on the first launch of the quarter.', cost: 5, joke: 'Has cut eleven ribbons. Nine were load-bearing.', scene: 'Enormous gold scissors about to cut a very small ribbon', score: ({ g }) => ({ add: g.s.done.length ? 0 : 15 }) },
  deadline: { name: 'Chief Deadline Officer', desc: '×3 Hype on the last launch of the quarter.', cost: 6, joke: 'Works best at both ends.', scene: 'A candle in a tie, lit at both ends, holding a coffee', score: ({ g }) => ({ x: g.s.launches === 1 ? 3 : 1 }) },
  vacancy: { name: 'Chief Vacancy Officer', desc: '×1.4 Hype for every empty chair.', cost: 5, joke: 'Is holding the seat for someone. Has been since March.', scene: 'A handsome red chair with spikes on the seat', score: ({ g }) => ({ x: 1.4 ** g.freeChairs }), now: (g) => `×${(1.4 ** g.freeChairs).toFixed(2)} Hype` },
  yes: { name: 'Chief Yes Officer', desc: 'Does the same as the executive to their left.', cost: 7, joke: 'Loved it. Has not seen it.', scene: 'A bathroom scale giving a thumbs up' },
};
export const EXEC_IDS = Object.keys(EXECUTIVES);

/** What makes one executive better than another with the same job. On top of the rule, straight after it. */
export const EDITIONS = {
  watch: { name: 'Gold Watch', desc: '+$25M Revenue.', joke: 'Thirty years of service. Started last week.', score: { rev: 25 }, cost: 2, weight: 8 },
  cover: { name: 'Magazine Cover', desc: '+8 Hype.', joke: 'Forty under forty. Is fifty-one.', score: { add: 8 }, cost: 3, weight: 6 },
  cult: { name: 'Cult Following', desc: '×1.5 Hype.', joke: 'They have a handshake now.', score: { x: 1.5 }, cost: 4, weight: 4 },
  remote: { name: 'Fully Remote', desc: 'Does not need a chair.', joke: 'Nobody knows which country.', cost: 4, weight: 3 },
};
export const EDITION_IDS = Object.keys(EDITIONS);
export const PLAIN = 79; // against the weights above: about one in five has an edition
