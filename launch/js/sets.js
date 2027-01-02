// What you can launch: the set the people on it form. Like poker hands, with levels for ranks and departments for suits.
//   hype   what Revenue is multiplied by, before executives
//   up     what one training adds: [Hype, Revenue in $M]
// No DOM, no randomness.
export const DEPTS = { tech: 'Tech', sales: 'Sales', ops: 'Ops', legal: 'Legal' };
export const DEPT_IDS = Object.keys(DEPTS);
export const TOP = 10; // the highest level

export const SETS = { // from weak to strong
  patch: { name: 'Patch', desc: 'Nobody has anything in common.', hype: 1, up: [1, 8] },
  update: { name: 'Minor Update', desc: 'Two people of the same level.', hype: 2, up: [1, 8] },
  bundle: { name: 'Bundle', desc: 'Two pairs of the same level.', hype: 3, up: [1, 10] },
  feature: { name: 'New Feature', desc: 'Three people of the same level.', hype: 5, up: [2, 10] },
  dept: { name: 'Department Launch', desc: 'Five people from the same department.', hype: 6, up: [2, 12] },
  roadmap: { name: 'The Roadmap', desc: 'Five levels in a row.', hype: 7, up: [2, 15] },
  merger: { name: 'Merger', desc: 'Three of one level and two of another.', hype: 8, up: [2, 15] },
  flagship: { name: 'Flagship', desc: 'Four people of the same level.', hype: 12, up: [3, 15] },
  moonshot: { name: 'Moonshot', desc: 'Five levels in a row, all from the same department.', hype: 20, up: [4, 20] },
  monopoly: { name: 'Monopoly', desc: 'Five people of the same level.', hype: 24, up: [4, 20] },
};
export const SET_IDS = Object.keys(SETS);
/** A Department Launch is called after what that department makes. */
export const DEPT_LAUNCH = { tech: 'Platform', sales: 'Campaign', ops: 'Cost Cut', legal: 'Lawsuit' };

/** Every set these people form. `merge`: Sales and Ops are one department. `skip`: a Roadmap may miss a level at every step. */
export function setsIn(team, { merge = false, skip = false } = {}) {
  const found = ['patch'];
  const count = {};
  for (const e of team) count[e.level] = (count[e.level] || 0) + 1;
  const same = Object.values(count).sort((a, b) => b - a);
  const five = team.length === 5;
  if (same[0] >= 2) found.push('update');
  if (same[0] >= 2 && same[1] >= 2) found.push('bundle');
  if (same[0] >= 3) found.push('feature');
  if (same[0] >= 3 && same[1] >= 2) found.push('merger');
  if (same[0] >= 4) found.push('flagship');
  if (same[0] >= 5) found.push('monopoly');
  const home = (e) => (merge && e.dept === 'ops' ? 'sales' : e.dept);
  const flush = five && team.every((e) => home(e) === home(team[0]));
  const steps = team.map((e) => e.level).sort((a, b) => a - b).map((l, i, all) => (i ? l - all[i - 1] : 1));
  const straight = five && steps.every((d) => d >= 1 && d <= (skip ? 2 : 1));
  if (flush) found.push('dept');
  if (straight) found.push('roadmap');
  if (flush && straight) found.push('moonshot');
  return found;
}
