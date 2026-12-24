// Employees, business units, personal curveballs ("staff news") and quarterly intel.
// Before each quarter you staff your units. Each unit turns its people's stats into results,
// intel cards tell you which units need to be strong, and staff news throws personal curveballs.
import { fmt } from './engine.js';

export const STATS = ['cre', 'gri', 'cha', 'int'];
export const STAT_NAMES = { cre: 'Creativity', gri: 'Grind', cha: 'Charm', int: 'Integrity' };
export const STAT_SHORT = { cre: 'CRE', gri: 'GRI', cha: 'CHA', int: 'INT' };

export const UNITS = {
  product: { name: 'Product', short: 'PRD', scene: 'A mad scientist\'s workbench with a half-finished toaster', primary: 'cre', secondary: 'gri', does: 'Adds growth' },
  sales: { name: 'Sales', short: 'SAL', scene: 'A telephone with a firm handshake coming out of it', primary: 'cha', secondary: 'gri', does: 'Adds revenue' },
  ops: { name: 'Ops', short: 'OPS', scene: 'Gears being oiled by someone in a hard hat', primary: 'gri', secondary: 'int', does: 'Cuts costs' },
  legal: { name: 'Legal', short: 'LGL', scene: 'A lawyer holding a shovel behind the office', primary: 'int', secondary: 'cha', does: 'Buries skeletons' },
};
export const UNIT_IDS = Object.keys(UNITS);
export const MAX_SLOTS = 5;
export const ROSTER_SOFT_CAP = 30; // only to keep the UI sane; payroll is the real limit

// Unit output → effect, per point of (diminished) unit score
const PRODUCT_GROWTH = 0.0011;
const SALES_REV = 0.0036;
const OPS_SAVE = 0.0036;
const LEGAL_SKEL = 0.25;
const DIMINISH_AT = 40; // points above this count half (big departments have diminishing returns)

// ---------------------------------------------------------------- quirks (called traits in the code)
export const TRAITS = {
  workaholic: { name: 'Workaholic', scene: 'An employee asleep standing up, still typing', desc: '+3 Grind. Drags team morale down 1 per quarter.' },
  visionary: { name: 'Visionary', scene: 'An employee staring through binoculars at a blank wall', desc: '×1.6 in Product, but 25% of quarters they\'re "ideating" and produce nothing.' },
  closer: { name: 'Closer', scene: 'An employee closing a door, a deal and a suitcase at once', desc: '×1.6 in Sales.' },
  snake: { name: 'Snake', scene: 'A snake in a blazer, badge clipped to where a pocket would be', desc: '×1.4 output anywhere. Adds 4% Skeleton risk every quarter.' },
  mentor: { name: 'Mentor', scene: 'An owl in a cardigan giving advice to a stapler', desc: 'Everyone else in their unit gets +2 to every stat.' },
  diva: { name: 'Diva', scene: 'An employee under a spotlight at a shared desk', desc: '×1.4 output. Salary ×1.5. Sulks (−4 morale) if benched.' },
  flight_risk: { name: 'Flight Risk', scene: 'An employee at a desk wearing a parachute', desc: '×1.3 output. Recruiters DM them constantly: high poach risk.' },
  bargain: { name: 'Bargain', scene: 'An employee with a clearance sticker on their forehead', desc: 'Half salary. Nobody knows why.' },
  vibes: { name: 'Vibes', scene: 'An employee watering a lava lamp', desc: '+4 morale per quarter, even from the bench.' },
  lucky: { name: 'Lucky', scene: 'An employee tripping over a bag of money', desc: '12% chance each quarter to stumble into a $3M windfall.' },
  auditor: { name: 'Auditor', scene: 'An employee examining a paperclip through a magnifying glass', desc: 'Doubles Legal\'s skeleton burying.' },
  loyal: { name: 'Lifer', scene: 'An employee slowly being covered in ivy at their desk', desc: 'Never poached, never laid off, never leaves.' },
  rising: { name: 'Rising Star', scene: 'An employee floating a few inches above their chair', desc: 'Gains +1 to their best stat every quarter they work.' },
  founder: { name: 'The Founder', scene: 'An old portrait of you, hung above you', desc: 'You. Permanently in Product. Paid $1. If you\'re ousted, Product loses you.' },
};

// ---------------------------------------------------------------- legendary hires
export const LEGENDS = [
  { key: 'chad', name: 'Chad Ventura', title: 'The Closer', scene: 'A salesman in a royal blue shirt closing a laptop on someone\'s fingers', stats: { cre: 3, gri: 7, cha: 10, int: 2 }, trait: 'closer', look: { skin: 1, hair: 'blond', style: 'spiky', shirt: 'royal' } },
  { key: 'priya', name: 'Priya Raman', title: 'Wunderkind', scene: 'A genius in violet drawing on a window, then on the wall', stats: { cre: 10, gri: 6, cha: 4, int: 6 }, trait: 'visionary', look: { skin: 3, hair: 'black', style: 'long', shirt: 'violet' } },
  { key: 'gus', name: 'Gus', title: 'Knows Where The Servers Are', scene: 'A grey-haired man holding a lantern in a tunnel of cables', stats: { cre: 3, gri: 10, cha: 1, int: 7 }, trait: 'workaholic', look: { skin: 0, hair: 'grey', style: 'short', shirt: 'charcoal' } },
  { key: 'margot', name: 'Dr. Margot Vale', title: 'Former Regulator', scene: 'A former regulator with an extremely sharp pencil', stats: { cre: 2, gri: 5, cha: 7, int: 10 }, trait: 'auditor', look: { skin: 2, hair: 'red', style: 'long', shirt: 'forest' } },
  { key: 'dolores', name: 'Dolores', title: 'Head of Vibes', scene: 'A pink-haired woman lighting a candle during a fire drill', stats: { cre: 5, gri: 4, cha: 8, int: 6 }, trait: 'vibes', look: { skin: 4, hair: 'pink', style: 'long', shirt: 'pink' } },
  { key: 'tyler', name: 'Tyler Kim', title: 'Growth Hacker', scene: 'A growth hacker watering a line chart', stats: { cre: 8, gri: 6, cha: 8, int: 1 }, trait: 'snake', look: { skin: 2, hair: 'black', style: 'spiky', shirt: 'black' } },
  { key: 'kevin', name: 'Kevin', title: 'The Intern', scene: 'An intern carrying eleven coffees', stats: { cre: 3, gri: 3, cha: 3, int: 3 }, trait: 'lucky', look: { skin: 1, hair: 'brown', style: 'short', shirt: 'amber' } },
  { key: 'yuki', name: 'Yuki Tanaka', title: 'Ex-Consultant', scene: 'An ex-consultant presenting a slide about slides', stats: { cre: 4, gri: 8, cha: 6, int: 8 }, trait: 'mentor', look: { skin: 1, hair: 'black', style: 'short', shirt: 'ink' } },
  { key: 'marcus', name: 'Marcus Bell', title: 'Poached From Big Tech', scene: 'An engineer in a white shirt, still wearing a rival\'s lanyard', stats: { cre: 9, gri: 8, cha: 5, int: 5 }, trait: 'flight_risk', look: { skin: 4, hair: 'black', style: 'short', shirt: 'white' } },
  { key: 'bev', name: 'Bev', title: 'Here Since 1987', scene: 'A woman at a desk that the building was constructed around', stats: { cre: 2, gri: 8, cha: 3, int: 9 }, trait: 'loyal', look: { skin: 0, hair: 'grey', style: 'long', shirt: 'rust' } },
  { key: 'zara', name: 'Zara Quinn', title: 'Viral Marketer', scene: 'A marketer filming herself filming herself', stats: { cre: 9, gri: 3, cha: 9, int: 3 }, trait: 'diva', look: { skin: 3, hair: 'pink', style: 'spiky', shirt: 'coral' } },
  { key: 'otto', name: 'Otto Brandt', title: 'Cost Assassin', scene: 'A thin man removing one light bulb', stats: { cre: 2, gri: 10, cha: 4, int: 6 }, trait: 'bargain', look: { skin: 0, hair: 'brown', style: 'spiky', shirt: 'slate' } },
];

const FIRST = ['Alex', 'Sam', 'Jordan', 'Taylor', 'Morgan', 'Riley', 'Casey', 'Jamie', 'Avery', 'Quinn', 'Drew', 'Reese', 'Skyler', 'Devon', 'Parker', 'Rowan', 'Kai', 'Noor', 'Mateo', 'Ines', 'Femi', 'Lena', 'Omar', 'Hana', 'Theo', 'Ravi', 'Mia', 'Luca', 'Ada', 'Bo'];
const LAST = ['Smith', 'Nguyen', 'Garcia', 'Patel', 'Kowalski', 'Okafor', 'Silva', 'Chen', 'Murphy', 'Haddad', 'Larsen', 'Ito', 'Moreau', 'Diaz', 'Novak', 'Adeyemi', 'Rossi', 'Kaur', 'Berg', 'Walsh'];
const RARE_TRAITS = ['workaholic', 'visionary', 'closer', 'snake', 'mentor', 'diva', 'flight_risk', 'bargain', 'vibes', 'rising'];
const HAIRS = ['black', 'brown', 'blond', 'red', 'grey'];
const STYLES = ['short', 'spiky', 'long'];
const SHIRTS = ['blue', 'green', 'maroon', 'purple', 'olive', 'teal', 'grey'];

const r2 = (v) => Math.round(v * 100) / 100;
const total = (e) => STATS.reduce((a, k) => a + e.stats[k], 0);
function randStat(g, lo, hi) {
  return lo + Math.floor(g.rand() * (hi - lo + 1));
}

export function makeEmployee(g, rarity) {
  const s = g.s;
  s.empSeq = (s.empSeq || 0) + 1;
  const id = `e${s.empSeq}`;
  const base = { id, tenure: 0, unitTenure: 0, outUntil: 0, tags: [], unit: null };
  if (rarity === 'legend') {
    const taken = new Set([...(s.staff || []), ...(s.candidates || [])].map((e) => e.legend).filter(Boolean));
    const pool = LEGENDS.filter((l) => !taken.has(l.key) && !(s.legendsSeen || []).includes(l.key));
    if (pool.length) {
      const L = g.pick(pool);
      s.legendsSeen = [...(s.legendsSeen || []), L.key];
      return finish({ ...base, legend: L.key, name: L.name, title: L.title, rarity, stats: { ...L.stats }, trait: L.trait, look: { ...L.look } });
    }
    rarity = 'rare';
  }
  const stats = {};
  const order = [...STATS].sort(() => g.rand() - 0.5);
  if (rarity === 'rare') {
    stats[order[0]] = randStat(g, 7, 9);
    stats[order[1]] = randStat(g, 5, 7);
    stats[order[2]] = randStat(g, 2, 5);
    stats[order[3]] = randStat(g, 1, 4);
  } else {
    stats[order[0]] = randStat(g, 4, 6);
    stats[order[1]] = randStat(g, 2, 5);
    stats[order[2]] = randStat(g, 1, 4);
    stats[order[3]] = randStat(g, 1, 3);
  }
  const look = { skin: Math.floor(g.rand() * 5), hair: g.pick(HAIRS), style: g.pick(STYLES), shirt: g.pick(SHIRTS) };
  return finish({ ...base, name: `${g.pick(FIRST)} ${g.pick(LAST)}`, rarity, stats, trait: rarity === 'rare' ? g.pick(RARE_TRAITS) : null, look });
}

function finish(e) {
  let salary = 0.06 + total(e) * 0.012;
  if (e.rarity === 'rare') salary *= 1.2;
  if (e.rarity === 'legend') salary *= 1.5;
  if (e.trait === 'bargain') salary *= 0.5;
  if (e.trait === 'diva') salary *= 1.5;
  e.salary = r2(salary);
  return e;
}

export function makeFounder() {
  return { id: 'founder', name: 'You', title: 'The Founder', rarity: 'legend', founder: true, stats: { cre: 10, gri: 8, cha: 5, int: 4 }, trait: 'founder', salary: 0.01, tenure: 0, unitTenure: 0, outUntil: 0, tags: [], unit: 'product', look: { skin: 1, hair: 'grey', style: 'short', shirt: 'violet' } };
}

export function signingCost(e) {
  return r2(e.salary * 2);
}

export function salaryOf(g, e) {
  let v = e.salary;
  if (e.tags && e.tags.includes('believer')) v *= 0.4;
  return r2(v);
}

export function payroll(g) {
  return r2(g.s.staff.reduce((a, e) => a + salaryOf(g, e), 0));
}

export const isOut = (g, e) => (e.outUntil || 0) >= g.s.quarter;

/** Starting roster: a handful of commons and one rare, staffed by the CEO's org chart. */
export function startingStaff(g) {
  const s = g.s;
  s.slots = { ...(g.cls.org ? g.cls.org.slots : { product: 2, sales: 2, ops: 2, legal: 2 }) };
  const staff = [];
  for (let i = 0; i < 5; i++) staff.push(makeEmployee(g, 'common'));
  staff.push(makeEmployee(g, 'rare'));
  if (g.cls.founderInProduct) staff.unshift(makeFounder());
  s.staff = staff;
  g.cls.onHire && staff.forEach((e) => g.cls.onHire(g, e));
  autoAssign(g);
}

export function rollCandidates(g) {
  const s = g.s;
  const w = g.cls.recruitOdds ? g.cls.recruitOdds(g) : { legend: 0.07, rare: 0.28 };
  const out = [];
  for (let i = 0; i < 3; i++) {
    const r = g.rand();
    const rarity = r < w.legend ? 'legend' : r < w.legend + w.rare ? 'rare' : 'common';
    out.push(makeEmployee(g, rarity));
  }
  s.candidates = out;
}

// ---------------------------------------------------------------- scoring
function moraleMult(g) {
  return 0.7 + g.s.morale / 170;
}

function effStats(g, e, unitId) {
  const st = { ...e.stats };
  if (e.trait === 'workaholic') st.gri = st.gri + 3;
  const mentored = unitId && g.s.staff.some((o) => o.unit === unitId && o.id !== e.id && o.trait === 'mentor' && !isOut(g, o));
  if (mentored) STATS.forEach((k) => { st[k] += 2; });
  if (g.cls.statMult) STATS.forEach((k) => { st[k] *= g.cls.statMult(g, k); });
  return st;
}

/** One employee's contribution to a unit (ignores the visionary coin flip). */
export function contribution(g, e, unitId = e.unit) {
  if (!unitId) return 0;
  const u = UNITS[unitId];
  const st = effStats(g, e, unitId);
  let v = st[u.primary] * 2 + st[u.secondary];
  if (e.trait === 'closer' && unitId === 'sales') v *= 1.6;
  if (e.trait === 'visionary' && unitId === 'product') v *= 1.6;
  if (e.trait === 'snake' || e.trait === 'diva') v *= 1.4;
  if (e.trait === 'flight_risk') v *= 1.3;
  return v * moraleMult(g);
}

export function unitMult(g, unitId) {
  return g.cls.unitMult ? g.cls.unitMult(g, unitId) : 1;
}

export function unitScore(g, unitId, { ideating = [] } = {}) {
  const raw = g.s.staff
    .filter((e) => e.unit === unitId && !isOut(g, e) && !ideating.includes(e.id))
    .reduce((a, e) => a + contribution(g, e, unitId), 0);
  return Math.round(raw * unitMult(g, unitId) + ((g.s.unitBonus || {})[unitId] || 0));
}

const diminish = (score) => (score <= DIMINISH_AT ? score : DIMINISH_AT + (score - DIMINISH_AT) * 0.5);

export function unitMembers(g, unitId) {
  return g.s.staff.filter((e) => e.unit === unitId);
}

export function slotCap(g, unitId) {
  return (g.cls.org && g.cls.org.caps && g.cls.org.caps[unitId]) || MAX_SLOTS;
}

export function slotPrice(g, unitId) {
  return r2(1 + g.s.slots[unitId] * 0.75);
}

export function unitEffectText(g, unitId, score = unitScore(g, unitId)) {
  const s = g.s;
  const d = diminish(score);
  if (unitId === 'product') return `+${(d * PRODUCT_GROWTH * 100).toFixed(1)}% growth`;
  if (unitId === 'sales') return `+${fmt(s.revenue * d * SALES_REV)} revenue`;
  if (unitId === 'ops') return `−${fmt(opsBase(g) * d * OPS_SAVE)} costs`;
  if (unitId === 'legal') return `−${Math.round(d * LEGAL_SKEL * (hasInUnit(g, 'legal', 'auditor') ? 2 : 1))}% skeletons`;
  return '';
}

// Ops trims both fixed costs and the cost of goods sold.
const opsBase = (g) => g.s.costs + g.s.revenue * g.s.varCost;

function hasInUnit(g, unitId, trait) {
  return g.s.staff.some((e) => e.unit === unitId && e.trait === trait && !isOut(g, e));
}

// ---------------------------------------------------------------- assignment
export function assign(g, empId, unitId) {
  const s = g.s;
  const e = s.staff.find((x) => x.id === empId);
  if (!e || e.founder) return false;
  if (unitId && !UNITS[unitId]) return false;
  if (unitId && e.unit !== unitId && unitMembers(g, unitId).length >= s.slots[unitId]) return false;
  if (e.unit !== (unitId || null)) e.unitTenure = 0;
  e.unit = unitId || null;
  return true;
}

export function buySlot(g, unitId) {
  const s = g.s;
  if (!UNITS[unitId] || s.slots[unitId] >= slotCap(g, unitId)) return false;
  const price = slotPrice(g, unitId);
  if (!g.canAfford(price)) return false;
  g.spend(price, `New ${UNITS[unitId].name} seat`);
  s.slots[unitId] += 1;
  g.log(`${UNITS[unitId].name} grows to ${s.slots[unitId]} seats.`, 'info');
  return true;
}

/** Fill only the empty seats, best fit first, using whoever is on the bench. */
export function fillEmpty(g) {
  const s = g.s;
  let changed = true;
  while (changed) {
    changed = false;
    const bench = s.staff.filter((e) => !e.unit && !e.founder);
    const open = UNIT_IDS.filter((u) => unitMembers(g, u).length < s.slots[u]);
    if (!bench.length || !open.length) break;
    let best = null;
    for (const e of bench) for (const u of open) {
      const v = contribution(g, e, u) * intelWeight(g, u);
      if (!best || v > best.v) best = { e, u, v };
    }
    if (best) { assign(g, best.e.id, best.u); changed = true; }
  }
}

function intelWeight(g, u) {
  return 1 + (g.s.forecasts || []).filter((f) => f.unit === u).length * 0.6 + (u === 'sales' ? 0.3 : u === 'ops' ? 0.2 : 0);
}

/** Full greedy re-staffing (used for the opening roster and by test bots). */
export function autoAssign(g) {
  const s = g.s;
  s.staff.forEach((e) => { if (!e.founder) e.unit = null; });
  fillEmpty(g);
}

export function hire(g, idx) {
  const s = g.s;
  const c = s.candidates[idx];
  if (!c || s.staff.length >= ROSTER_SOFT_CAP) return false;
  const cost = signingCost(c);
  if (!g.canAfford(cost)) return false;
  g.spend(cost, `Signing bonus: ${c.name}`);
  s.candidates.splice(idx, 1);
  addStaff(g, c);
  g.log(`Hired ${c.name}${c.title ? `, "${c.title}"` : ''}.`, c.rarity === 'legend' ? 'good' : 'info');
  return true;
}

export function addStaff(g, e) {
  g.s.staff.push(e);
  g.cls.onHire?.(g, e);
}

export function removeStaff(g, e) {
  g.s.staff = g.s.staff.filter((x) => x.id !== e.id);
}

export function fire(g, empId) {
  const e = g.s.staff.find((x) => x.id === empId);
  if (!e || e.founder) return null;
  removeStaff(g, e);
  g.overhead(e.salary, `Severance: ${e.name}`);
  g.morale(-3);
  g.log(`You let ${e.name} go. Their plant is still on the desk.`, 'info');
  return e;
}

/** Remove a share of the roster (layoffs, exoduses). Lifers and the founder survive. */
export function cull(g, share, { best = false, filter = null } = {}) {
  const s = g.s;
  const pool = s.staff.filter((e) => e.trait !== 'loyal' && !e.founder && (!filter || filter(e)));
  if (!pool.length) return [];
  const n = Math.max(1, Math.round(pool.length * share));
  const sorted = best ? [...pool].sort((a, b) => total(b) - total(a)) : [...pool].sort(() => g.rand() - 0.5);
  const gone = sorted.slice(0, n);
  s.staff = s.staff.filter((e) => !gone.includes(e));
  return gone;
}

export const canLeave = (g, e) => !e.founder && e.trait !== 'loyal' && !((g.s.handcuffsUntil || 0) >= g.s.quarter);

/** The person leaves (quit/poached). Returns true if they actually left. */
function leaves(g, e, msg) {
  if (!canLeave(g, e)) {
    g.log(`${e.name} wanted to leave, but ${e.trait === 'loyal' ? 'they never leave' : 'the golden handcuffs held'}.`, 'info');
    return false;
  }
  removeStaff(g, e);
  g.log(msg, 'bad');
  return true;
}

// ---------------------------------------------------------------- staff news (personal curveballs)
// 1–2 per quarter, shown during planning. Each targets one employee.
const pickEmp = (g, pred = () => true) => {
  const pool = g.s.staff.filter((e) => !e.founder && pred(e));
  return pool.length ? g.pick(pool) : null;
};

export const STAFF_NEWS = {
  baby: {
    scene: 'A baby in a tie being handed a visitor badge', text: (e) => `${e.name} is having a baby!`,
    choices: [
      { label: 'Full parental leave', desc: 'Out this quarter (still paid). Team +6 morale. Comes back with +1 Charm.', effect: (g, e) => { e.outUntil = g.s.quarter; g.morale(6); e.stats.cha = Math.min(10, e.stats.cha + 1); } },
      { label: '"Can you dial in from the hospital?"', desc: 'They keep working. −10 morale, 40% it leaks: −6 rep.', effect: (g) => { g.morale(-10); if (g.chance(0.4)) { g.rep(-6); g.log('The hospital-dial-in email leaked.', 'bad'); } } },
    ],
  },
  breakup: {
    scene: 'An employee at a desk, sharing a tissue box with a desk plant', text: (e) => `${e.name}'s partner left them. They're taking it hard.`,
    choices: [
      { label: 'Give them time off', desc: 'Out this quarter (still paid). +3 morale.', effect: (g, e) => { e.outUntil = g.s.quarter; g.morale(3); } },
      { label: 'Let them throw themselves into work', desc: '+2 Grind permanently, −2 Charm.', effect: (g, e) => { e.stats.gri = Math.min(10, e.stats.gri + 2); e.stats.cha = Math.max(1, e.stats.cha - 2); } },
      { label: 'Pay for therapy', desc: '$0.3M. +1 Integrity.', cost: 0.3, effect: (g, e) => { g.spend(0.3, 'Therapy stipend'); e.stats.int = Math.min(10, e.stats.int + 1); } },
    ],
  },
  inheritance: {
    scene: 'An employee in a paper crown on a pile of antique furniture', cond: (e) => e.rarity !== 'common', text: (e) => `${e.name} inherited $4M from a great-aunt and is "thinking about things."`,
    choices: [
      { label: 'Equity counter-offer', desc: 'Salary +40%. They stay.', effect: (g, e) => { e.salary = r2(e.salary * 1.4); } },
      { label: 'Let fate decide', desc: '60%: they leave to "find themselves."', effect: (g, e) => { if (g.chance(0.6)) leaves(g, e, `${e.name} quit to open a surf shop.`); else g.log(`${e.name} decided to stay. Work is their surf shop.`, 'good'); } },
    ],
  },
  mba: {
    scene: 'An employee holding a diploma and dragging a chair to the table', text: (e) => `${e.name} finished a night MBA and wants "a seat at the table."`,
    choices: [
      { label: 'Promote them', desc: 'Salary +30%. +2 Charm, +1 Integrity.', effect: (g, e) => { e.salary = r2(e.salary * 1.3); e.stats.cha = Math.min(10, e.stats.cha + 2); e.stats.int = Math.min(10, e.stats.int + 1); } },
      { label: 'Congratulate them warmly', desc: '40%: they leave for a company that will.', effect: (g, e) => { if (g.chance(0.4)) leaves(g, e, `${e.name} left for a "Chief of Staff" title elsewhere.`); } },
    ],
  },
  burnout: {
    scene: 'A burnt matchstick with a lanyard staring at a spreadsheet', cond: (e) => e.tenure >= 2 && !!e.unit, text: (e) => `${e.name} is burnt out. They've been staring at the same spreadsheet cell since Tuesday.`,
    choices: [
      { label: 'Sabbatical', desc: 'Out this quarter (still paid). Comes back +1 to every stat.', effect: (g, e) => { e.outUntil = g.s.quarter; STATS.forEach((k) => { e.stats[k] = Math.min(10, e.stats[k] + 1); }); } },
      { label: 'Push through', desc: 'They keep working. −1 Grind permanently, 30% they quit.', effect: (g, e) => { e.stats.gri = Math.max(1, e.stats.gri - 1); if (g.chance(0.3)) leaves(g, e, `${e.name} quit via a very long Slack message.`); } },
    ],
  },
  hustle: {
    scene: 'An employee packing hot sauce behind a wall of filing cabinets', text: (e) => `${e.name}'s side hustle (artisanal hot sauce) just went viral.`,
    choices: [
      { label: 'Acquire it', desc: '$2M. Revenue +4% permanently. They stay, thrilled.', cost: 2, effect: (g) => { g.spend(2, 'Hot sauce acquisition'); g.revPct(0.04); } },
      { label: 'Support them going full-time', desc: 'They leave. +4 rep for being a good boss.', effect: (g, e) => { if (leaves(g, e, `${e.name} left to run the hot sauce empire.`)) g.rep(4); } },
      { label: 'Pretend you didn\'t see it', desc: '30%: they leave anyway.', effect: (g, e) => { if (g.chance(0.3)) leaves(g, e, `${e.name} left to run the hot sauce empire.`); } },
    ],
  },
  jetski: {
    scene: 'An employee on a jet ski in the office parking lot', text: (e) => `${e.name} expensed a jet ski. As "client entertainment."`,
    choices: [
      { label: 'Fire them', desc: 'They leave. −3 Skeleton risk, −3 morale.', effect: (g, e) => { removeStaff(g, e); g.skeletons(-3); g.morale(-3); g.log(`${e.name} and the jet ski are escorted out.`, 'info'); } },
      { label: 'Quietly approve it', desc: '+6 Skeleton risk.', effect: (g) => g.skeletons(6) },
      { label: 'Make it a team perk', desc: '$0.5M. +8 morale.', cost: 0.5, effect: (g) => { g.spend(0.5, 'Company jet skis'); g.morale(8); } },
    ],
  },
  linkedin: {
    scene: 'An employee crying at a laptop with one hand raised for a selfie', text: (e) => `${e.name}'s LinkedIn post "What B2B sales taught me about grief" went viral.`,
    choices: [
      { label: 'Boost it', desc: '+1 Charm, +3 rep.', effect: (g, e) => { e.stats.cha = Math.min(10, e.stats.cha + 1); g.rep(3); } },
      { label: 'Ask them to take it down', desc: '−4 morale.', effect: (g) => g.morale(-4) },
    ],
  },
  marathon: {
    scene: 'An employee in a finisher\'s medal, still explaining it to an empty room', text: (e) => `${e.name} ran a marathon and will not stop talking about it.`,
    choices: [
      { label: 'Celebrate at all-hands', desc: '+1 Grind, +2 morale.', effect: (g, e) => { e.stats.gri = Math.min(10, e.stats.gri + 1); g.morale(2); } },
      { label: 'Mute them on Slack', desc: '+1 Integrity for you, spiritually. Nothing else.', effect: () => {} },
    ],
  },
  mentor_rival: {
    scene: 'An old wise man on a mountain, wearing a competitor\'s fleece', cond: (e) => e.rarity !== 'common', text: (e) => `${e.name} found a mentor... who works at your biggest competitor.`,
    choices: [
      { label: 'Encourage it', desc: '+2 to their best stat. 25% they get poached.', effect: (g, e) => { const k = STATS.reduce((a, b) => (e.stats[a] >= e.stats[b] ? a : b)); e.stats[k] = Math.min(10, e.stats[k] + 2); if (g.chance(0.25)) leaves(g, e, `${e.name}'s "mentor" hired them.`); } },
      { label: 'Forbid it', desc: '−5 morale.', effect: (g) => g.morale(-5) },
    ],
  },
  wedding: {
    scene: 'A wedding cake in the break room fridge with a "do not eat" note', text: (e) => `${e.name} is getting married and invited the whole team.`,
    choices: [
      { label: 'Go, and bring a big gift', desc: '$0.2M. +6 morale.', cost: 0.2, effect: (g) => { g.spend(0.2, 'Wedding gift'); g.morale(6); } },
      { label: 'Send a card', desc: 'Nothing happens. It\'s a nice card.', effect: () => {} },
    ],
  },
  fraud: {
    scene: 'A framed diploma, drawn in crayon', cond: (e) => e.rarity !== 'common' && !e.legend, text: (e) => `${e.name} admits their résumé was "aspirational." They never went to Stanford.`,
    choices: [
      { label: 'Keep them, they\'re great', desc: '+6 Skeleton risk.', effect: (g) => g.skeletons(6) },
      { label: 'Fire them', desc: 'They leave. +2 rep for integrity.', effect: (g, e) => { removeStaff(g, e); g.rep(2); g.log(`${e.name} is gone. Their Stanford mug stays.`, 'info'); } },
    ],
  },
  lottery: {
    scene: 'An employee handing out sandwiches from a giant novelty cheque', text: (e) => `${e.name} won $50k on a scratch-off and is buying everyone lunch.`,
    choices: [
      { label: 'Go to lunch', desc: '+6 morale.', effect: (g) => g.morale(6) },
      { label: 'Work through lunch', desc: '+1 Grind for them, −2 morale for everyone.', effect: (g, e) => { e.stats.gri = Math.min(10, e.stats.gri + 1); g.morale(-2); } },
    ],
  },
};

export function rollStaffNews(g) {
  const s = g.s;
  s.staffNews = [];
  const n = s.quarter === 1 ? 1 : g.chance(0.5) ? 2 : 1;
  const used = new Set();
  for (let i = 0; i < n; i++) {
    const ids = Object.keys(STAFF_NEWS).filter((id) => !used.has(id));
    for (let tries = 0; tries < 8; tries++) {
      const id = g.pick(ids);
      const def = STAFF_NEWS[id];
      const e = pickEmp(g, (x) => (!def.cond || def.cond(x)) && !s.staffNews.some((n2) => n2.emp === x.id));
      if (e) { s.staffNews.push({ id, emp: e.id }); used.add(id); break; }
    }
  }
}

export function resolveStaffNews(g, idx, choiceIdx) {
  const s = g.s;
  const n = s.staffNews[idx];
  if (!n || n.done !== undefined) return false;
  const def = STAFF_NEWS[n.id];
  const ch = def.choices[choiceIdx];
  const e = s.staff.find((x) => x.id === n.emp);
  if (!ch || (ch.cost && !g.canAfford(ch.cost))) return false;
  n.done = choiceIdx;
  if (!e) return true;
  g.from(`drama:${n.id}`, () => {
    g.log(`${def.text(e)} → ${ch.label}`, 'event');
    ch.effect(g, e);
  });
  return true;
}

// ---------------------------------------------------------------- intel (forecasts)
export const INTEL = [
  { id: 'window', unit: 'product', kind: 'opp', scene: 'A shop window being opened onto a stock market floor', title: 'Market window opening', win: '+2% growth, permanently', apply: (g, ok) => ok && g.growth(0.02) },
  { id: 'rival', unit: 'product', kind: 'threat', scene: 'A rocket on a rival\'s roof under a badly fitted sheet', title: 'Rival launch rumored', lose: '−1.5% growth', apply: (g, ok) => !ok && g.growth(-0.015) },
  { id: 'whale', unit: 'sales', kind: 'opp', scene: 'A whale\'s tail disappearing behind an office block', title: 'Whale prospect in play', win: '+20% revenue this quarter', apply: (g, ok) => ok && g.tempRevPct(0.2, 'Whale landed (intel)') },
  { id: 'churn', unit: 'sales', kind: 'threat', scene: 'An account manager churning butter, worried', title: 'Key account wobbling', lose: 'Revenue −5%', apply: (g, ok) => !ok && g.revPct(-0.05) },
  { id: 'servers', unit: 'ops', kind: 'threat', scene: 'A server rack on fire, and a waiter calmly serving it', title: 'Servers are on fire (literally)', lose: 'Revenue −5%, −6 morale', apply: (g, ok) => { if (!ok) { g.revPct(-0.05); g.morale(-6); } } },
  { id: 'supplier', unit: 'ops', kind: 'opp', scene: 'A pen hovering over a contract while a truck waits', title: 'Supplier contract up for renewal', win: 'Recurring costs −5%', apply: (g, ok) => ok && g.costsPct(-0.05) },
  { id: 'probe', unit: 'legal', kind: 'threat', scene: 'An official holding a very long thermometer', title: 'Regulator sniffing around', lose: '$2.5M fine, −6 rep', apply: (g, ok) => { if (!ok) { g.overhead(2.5, 'Regulator fine (intel)'); g.rep(-6); } } },
  { id: 'troll', unit: 'legal', kind: 'threat', scene: 'A troll under a bridge with a stack of patents', title: 'Patent troll circling', lose: '$2M settlement', apply: (g, ok) => !ok && g.overhead(2, 'Patent troll (intel)') },
  { id: 'keynote', unit: 'sales', kind: 'opp', scene: 'An enormous key on a conference stage', title: 'Keynote slot at a big conference', win: '+8 rep, +10% revenue this quarter', apply: (g, ok) => { if (ok) { g.rep(8); g.tempRevPct(0.1, 'Keynote buzz (intel)'); } } },
  { id: 'audit', unit: 'legal', kind: 'opp', scene: 'A clean bill, being washed and hung out to dry', title: 'Clean-audit tax credit available', win: '+$2.5M', apply: (g, ok) => ok && g.tempRev(2.5, 'Tax credit (intel)') },
];

export function intelNeed(q) {
  return Math.round(28 * (1 + 0.09 * (q - 1)));
}

export function rollIntel(g) {
  const s = g.s;
  const need = intelNeed(s.quarter);
  const pool = [...INTEL];
  const out = [];
  while (out.length < 2 && pool.length) {
    const i = g.pick(pool);
    pool.splice(pool.indexOf(i), 1);
    if (out.some((o) => o.unit === i.unit)) continue;
    out.push({ id: i.id, unit: i.unit, need: need + Math.floor(g.rand() * 8) });
  }
  s.forecasts = out;
}

export function intelDef(id) {
  return INTEL.find((i) => i.id === id);
}

// ---------------------------------------------------------------- end of quarter
/** Applies staffing results and employee growth. Returns the growth Product adds this quarter. */
export function applyStaff(g) {
  const s = g.s;
  const pay = payroll(g);
  if (pay) g.overhead(pay, `Payroll (${s.staff.length} staff)`);

  const ideating = s.staff.filter((e) => e.trait === 'visionary' && e.unit === 'product' && !isOut(g, e) && g.chance(0.25)).map((e) => e.id);
  ideating.forEach((id) => g.log(`${s.staff.find((e) => e.id === id).name} spent the quarter "ideating." Nothing shipped.`, 'bad'));

  const scores = {};
  UNIT_IDS.forEach((u) => { scores[u] = unitScore(g, u, { ideating }); });
  s.lastScores = scores;

  (s.forecasts || []).forEach((f) => {
    const def = intelDef(f.id);
    const ok = scores[f.unit] >= f.need;
    def.apply(g, ok);
    if (def.kind === 'opp') g.log(ok ? `INTEL PAID OFF: ${def.title}. ${def.win}.` : `Missed: ${def.title} (${UNITS[f.unit].name} ${scores[f.unit]}/${f.need}).`, ok ? 'good' : 'info');
    else g.log(ok ? `Threat handled: ${def.title}.` : `${def.title}: ${UNITS[f.unit].name} wasn't ready (${scores[f.unit]}/${f.need}). ${def.lose}.`, ok ? 'good' : 'bad');
  });

  if (scores.sales) g.tempRev(r2(s.revenue * diminish(scores.sales) * SALES_REV), 'Sales team');
  if (scores.ops) g.overhead(-r2(opsBase(g) * diminish(scores.ops) * OPS_SAVE), 'Ops efficiencies');
  if (scores.legal) g.skeletons(-diminish(scores.legal) * LEGAL_SKEL * (hasInUnit(g, 'legal', 'auditor') ? 2 : 1));

  g.cls.onStaffQuarter?.(g, scores);

  // traits + growth
  [...s.staff].forEach((e) => {
    if (e.trait === 'snake') g.skeletons(4);
    if (e.trait === 'vibes') g.morale(4);
    if (e.trait === 'workaholic' && e.unit) g.morale(-1);
    if (e.trait === 'diva' && !e.unit) { g.morale(-4); g.log(`${e.name} is sulking on the bench.`, 'bad'); }
    if (e.trait === 'lucky' && g.chance(0.12)) { g.tempRev(3, `${e.name}'s dumb luck`); g.log(`${e.name} accidentally closed a $3M deal while looking for the bathroom.`, 'good'); }
    growEmployee(g, e);
  });

  // poaching
  if (!g.cls.noPoaching) {
    [...s.staff].forEach((e) => {
      if (g.chance(poachRisk(g, e))) leaves(g, e, `${e.name} was poached by a competitor. They left a farewell GIF.`);
    });
  }

  return diminish(scores.product) * PRODUCT_GROWTH;
}

/** Tenure: people get better the longer they stay in the same job, and ask for raises. */
function growEmployee(g, e) {
  const s = g.s;
  e.tenure = (e.tenure || 0) + 1;
  if (e.founder) return;
  if (e.unit && !isOut(g, e)) {
    e.unitTenure = (e.unitTenure || 0) + 1;
    const fast = g.cls.fastGrowth ? g.cls.fastGrowth(g, e) : false;
    const every = fast ? 1 : 2;
    if (e.unitTenure % every === 0) {
      const k = UNITS[e.unit].primary;
      if (e.stats[k] < 10) { e.stats[k] += 1; g.log(`${e.name} is getting good at ${UNITS[e.unit].name}: +1 ${STAT_NAMES[k]}.`, 'good'); }
    }
    if (e.trait === 'rising') {
      const k = STATS.reduce((a, b) => (e.stats[a] >= e.stats[b] ? a : b));
      if (e.stats[k] < 10) e.stats[k] += 1;
    }
  }
  // raises every 3 quarters of tenure
  if (e.tenure % 3 === 0 && !g.cls.noRaises) e.salary = r2(e.salary * 1.08);
}

export function poachRisk(g, e) {
  if (g.cls.noPoaching || e.rarity === 'common' || !canLeave(g, e)) return 0;
  return 0.03 + (g.s.morale < 35 ? 0.12 : 0) + (e.trait === 'flight_risk' ? 0.15 : 0);
}

export function staffTotal(e) {
  return total(e);
}
