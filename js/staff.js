// Employees, departments ("units" in code), Staff Drama ("staff news" in code), Quirks ("traits" in code) and Intel.
// Before each quarter you staff your departments. Each one turns its people's stats into results,
// Intel tells you which departments need to be strong, and Staff Drama throws personal curveballs.
import { fmt } from './engine.js';
import { HAT, HAMSTER, GOAT, GOAT_MAX } from './perks.js';

export const STATS = ['cre', 'gri', 'cha', 'int'];
export const STAT_NAMES = { cre: 'Creativity', gri: 'Grind', cha: 'Charm', int: 'Integrity' };
export const STAT_SHORT = { cre: 'CRE', gri: 'GRI', cha: 'CHA', int: 'INT' };

export const UNITS = {
  product: { name: 'Product', short: 'PRD', scene: 'A workbench with a bubbling flask and a half-built gadget', primary: 'cre', secondary: 'gri', does: 'Adds growth' },
  sales: { name: 'Sales', short: 'SAL', scene: 'A telephone with a very big smile', primary: 'cha', secondary: 'gri', does: 'Adds revenue' },
  ops: { name: 'Ops', short: 'OPS', scene: 'Three gears, one of them wearing a hard hat', primary: 'gri', secondary: 'int', does: 'Cuts costs' },
  legal: { name: 'Legal', short: 'LGL', scene: 'A set of scales weighing a coin against a bigger coin', primary: 'int', secondary: 'cha', does: 'Buries skeletons' },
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

// ---------------------------------------------------------------- traits
export const TRAITS = {
  workaholic: { name: 'Workaholic', scene: 'An employee whose desk lamp has grown a beard of cobwebs', desc: '+3 Grind. Drags team morale down 1 per quarter.' },
  visionary: { name: 'Visionary', scene: 'An employee pointing at something nobody else can see', desc: '×1.6 in Product, but 25% of quarters they\'re "ideating" and produce nothing.' },
  closer: { name: 'Closer', scene: 'A handshake that has already picked your pocket', desc: '×1.6 in Sales.' },
  snake: { name: 'Snake', scene: "A snake wearing a tie and a visitor's pass", desc: '×1.4 output anywhere. Adds 4% Skeleton risk every quarter.' },
  mentor: { name: 'Mentor', scene: 'An owl with a whiteboard marker', desc: 'Everyone else in their department gets +2 to every stat.' },
  diva: { name: 'Diva', scene: 'A swivel chair with a star on the back and its own spotlight', desc: '×1.4 output. Salary ×1.5. Sulks (−4 morale) if benched.' },
  flight_risk: { name: 'Flight Risk', scene: 'An employee with a packed suitcase and small wings', desc: '×1.3 output. Recruiters DM them constantly: high poach risk.' },
  bargain: { name: 'Bargain', scene: 'An employee with a clearance sticker on their forehead', desc: 'Half salary. Nobody knows why.' },
  vibes: { name: 'Vibes', scene: 'A lava lamp with a lanyard', desc: '+4 morale per quarter, even from the bench.' },
  lucky: { name: 'Lucky', scene: 'A four-leaf clover in a coffee mug', desc: '12% chance each quarter to stumble into a $3M windfall.' },
  auditor: { name: 'Auditor', scene: 'A magnifying glass with a stern eyebrow', desc: 'Doubles Legal\'s skeleton burying.' },
  loyal: { name: 'Lifer', scene: 'An employee with roots growing into the carpet', desc: 'Never poached, never laid off, never leaves.' },
  rising: { name: 'Rising Star', scene: 'A star going up in a glass elevator', desc: 'Gains +1 to their best stat every quarter they work.' },
  founder: { name: 'The Founder', scene: 'A bronze statue of you, sitting at your own desk', desc: 'You. Permanently in Product. Paid $1. If you\'re ousted, Product loses you.' },
};

// ---------------------------------------------------------------- legendary hires
export const LEGENDS = [
  { key: 'chad', name: 'Chad Ventura', title: 'The Closer', scene: 'A man with a blinding smile and a phone in each hand', stats: { cre: 3, gri: 7, cha: 10, int: 2 }, trait: 'closer', look: { skin: 'light', hair: 'blond', style: 'spiky', shirt: 'blue' } },
  { key: 'priya', name: 'Priya Raman', title: 'Wunderkind', scene: 'A young engineer surrounded by floating sticky notes', stats: { cre: 10, gri: 6, cha: 4, int: 6 }, trait: 'visionary', look: { skin: 'brown', hair: 'black', style: 'long', shirt: 'purple' } },
  { key: 'gus', name: 'Gus', title: 'Knows Where The Servers Are', scene: 'An old man with a flashlight and a very large ring of keys', stats: { cre: 3, gri: 10, cha: 1, int: 7 }, trait: 'workaholic', look: { skin: 'pale', hair: 'grey', style: 'short', shirt: 'grey' } },
  { key: 'margot', name: 'Dr. Margot Vale', title: 'Former Regulator', scene: 'A stern woman with a clipboard that has its own clipboard', stats: { cre: 2, gri: 5, cha: 7, int: 10 }, trait: 'auditor', look: { skin: 'tan', hair: 'red', style: 'long', shirt: 'pine' } },
  { key: 'dolores', name: 'Dolores', title: 'Head of Vibes', scene: 'A woman with pink hair watering a plant that is thriving', stats: { cre: 5, gri: 4, cha: 8, int: 6 }, trait: 'vibes', look: { skin: 'dark', hair: 'pink', style: 'long', shirt: 'pink' } },
  { key: 'tyler', name: 'Tyler Kim', title: 'Growth Hacker', scene: 'A man in black pressing two graphs together until one goes up', stats: { cre: 8, gri: 6, cha: 8, int: 1 }, trait: 'snake', look: { skin: 'tan', hair: 'black', style: 'spiky', shirt: 'black' } },
  { key: 'kevin', name: 'Kevin', title: 'The Intern', scene: 'An intern carrying one coffee with great concentration', stats: { cre: 3, gri: 3, cha: 3, int: 3 }, trait: 'lucky', look: { skin: 'light', hair: 'brown', style: 'short', shirt: 'amber' } },
  { key: 'yuki', name: 'Yuki Tanaka', title: 'Ex-Consultant', scene: 'A woman drawing a perfect two-by-two grid in the air', stats: { cre: 4, gri: 8, cha: 6, int: 8 }, trait: 'mentor', look: { skin: 'light', hair: 'black', style: 'short', shirt: 'navy' } },
  { key: 'marcus', name: 'Marcus Bell', title: 'Poached From Big Tech', scene: 'A man in a white shirt with five recruiters hanging off his sleeves', stats: { cre: 9, gri: 8, cha: 5, int: 5 }, trait: 'flight_risk', look: { skin: 'dark', hair: 'black', style: 'short', shirt: 'white' } },
  { key: 'bev', name: 'Bev', title: 'Here Since 1987', scene: 'A woman with grey hair at a computer older than the building', stats: { cre: 2, gri: 8, cha: 3, int: 9 }, trait: 'loyal', look: { skin: 'pale', hair: 'grey', style: 'long', shirt: 'brown' } },
  { key: 'zara', name: 'Zara Quinn', title: 'Viral Marketer', scene: 'A woman with a ring light instead of a halo', stats: { cre: 9, gri: 3, cha: 9, int: 3 }, trait: 'diva', look: { skin: 'brown', hair: 'pink', style: 'spiky', shirt: 'coral' } },
  { key: 'otto', name: 'Otto Brandt', title: 'Cost Assassin', scene: 'A man crossing out the letters in the office sign to save on bulbs', stats: { cre: 2, gri: 10, cha: 4, int: 6 }, trait: 'bargain', look: { skin: 'pale', hair: 'brown', style: 'spiky', shirt: 'slate' } },
];

const FIRST = ['Alex', 'Sam', 'Jordan', 'Taylor', 'Morgan', 'Riley', 'Casey', 'Jamie', 'Avery', 'Quinn', 'Drew', 'Reese', 'Skyler', 'Devon', 'Parker', 'Rowan', 'Kai', 'Noor', 'Mateo', 'Ines', 'Femi', 'Lena', 'Omar', 'Hana', 'Theo', 'Ravi', 'Mia', 'Luca', 'Ada', 'Bo'];
const LAST = ['Smith', 'Nguyen', 'Garcia', 'Patel', 'Kowalski', 'Okafor', 'Silva', 'Chen', 'Murphy', 'Haddad', 'Larsen', 'Ito', 'Moreau', 'Diaz', 'Novak', 'Adeyemi', 'Rossi', 'Kaur', 'Berg', 'Walsh'];
const RARE_TRAITS = ['workaholic', 'visionary', 'closer', 'snake', 'mentor', 'diva', 'flight_risk', 'bargain', 'vibes', 'rising'];
// Looks are saved as words; each art style decides what they look like.
const SKINS = ['pale', 'light', 'tan', 'brown', 'dark'];
const HAIRS = ['black', 'brown', 'blond', 'red', 'grey'];
const HAIR_STYLES = ['short', 'spiky', 'long'];
const SHIRTS = ['steel', 'green', 'maroon', 'violet', 'olive', 'teal', 'dusk'];
/** Every word a random look can use (the gallery shows them all). */
export const LOOKS = { skin: SKINS, hair: HAIRS, style: HAIR_STYLES, shirt: SHIRTS };

const r2 = (v) => Math.round(v * 100) / 100;
const total = (e) => STATS.reduce((a, k) => a + e.stats[k], 0);
function randStat(g, lo, hi) {
  return lo + Math.floor(g.rand() * (hi - lo + 1));
}

export function makeEmployee(g, rarity, extra = {}) {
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
  const order = g.shuffle(STATS);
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
  const look = { skin: g.pick(SKINS), hair: g.pick(HAIRS), style: g.pick(HAIR_STYLES), shirt: g.pick(SHIRTS) };
  return finish({ ...base, name: `${g.pick(FIRST)} ${g.pick(LAST)}`, rarity, stats, trait: rarity === 'rare' ? g.pick(RARE_TRAITS) : null, look, ...extra });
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
  return { id: 'founder', name: 'You', title: 'The Founder', rarity: 'legend', founder: true, stats: { cre: 10, gri: 8, cha: 5, int: 4 }, trait: 'founder', salary: 0.01, tenure: 0, unitTenure: 0, outUntil: 0, tags: [], unit: 'product', look: { skin: 'light', hair: 'grey', style: 'short', shirt: 'purple' } };
}

export function signingCost(e) {
  return r2(e.salary * 2);
}

export function salaryOf(g, e) {
  let v = e.salary;
  if (e.tags && e.tags.includes('believer')) v *= 0.4;
  if (isTenX(g, e)) v *= 2;
  return r2(v);
}

export function payroll(g) {
  return r2(g.s.staff.reduce((a, e) => a + salaryOf(g, e), 0));
}

/** Burned out: misses the quarter, unless Burning Both Ends keeps them at their desk. */
export const isBurnt = (g, e) => (e.burntUntil || 0) >= g.s.quarter;
export const isOut = (g, e) => (e.outUntil || 0) >= g.s.quarter || (isBurnt(g, e) && !g.has('burning'));
/** Burns someone out for all of next quarter. */
export function burnOut(g, e, msg) {
  e.burntUntil = g.s.quarter + 1;
  g.log(msg, 'bad', g.src || 'drama:burnout');
}
/** The 10x Engineer: your best person by total stats. You don't count. */
function isTenX(g, e) {
  if (!g.has('tenx') || e.founder) return false;
  let best = null;
  for (const x of g.s.staff) if (!x.founder && (!best || total(x) > total(best))) best = x;
  return best === e;
}
export const tenX = (g) => g.s.staff.find((e) => isTenX(g, e)) || null;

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
  if (isTenX(g, e)) v *= 2;
  if (isBurnt(g, e)) v *= 1.5; // only counts with Burning Both Ends; otherwise they're out
  return v * moraleMult(g);
}

export function unitMult(g, unitId) {
  return g.cls.unitMult ? g.cls.unitMult(g, unitId) : 1;
}

export function unitScore(g, unitId, { ideating = [] } = {}) {
  const people = g.s.staff
    .filter((e) => e.unit === unitId && !isOut(g, e) && !ideating.includes(e.id))
    .reduce((a, e) => a + contribution(g, e, unitId), 0) * unitMult(g, unitId);
  const perks = g.s.perks.length ? perkParts(g, unitId, people).reduce((a, p) => a + p.add, 0) : 0;
  return Math.round(people + perks + ((g.s.unitBonus || {})[unitId] || 0));
}

/** What each Perk adds to a department's score: [{ id, add }]. `people` is the score the people there make. */
export function perkParts(g, unitId, people) {
  const s = g.s;
  const out = [];
  const add = (id, n) => { if (n > 0) out.push({ id, add: n }); };
  const working = s.staff.filter((e) => e.unit === unitId && !isOut(g, e)).length;
  if (g.has('lonewolf') && working === 1) add('lonewolf', people);
  if (g.has('hats') && working) add('hats', (s.slots[unitId] - unitMembers(g, unitId).length) * HAT);
  if (g.has('hamster')) add('hamster', HAMSTER);
  if (g.has('scapegoat') && unitId === 'ops') add('scapegoat', s.perkData.goats || 0);
  if (g.has('skeletoncrew') && unitId === 'sales') add('skeletoncrew', Math.floor(s.skeletons / 2));
  return out;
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
  g.log(`${UNITS[unitId].name} grows to ${s.slots[unitId]} seats.`, 'info', 'ui:seat');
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
  g.log(`Hired ${c.name}${c.title ? `, "${c.title}"` : ''}.`, c.rarity === 'legend' ? 'good' : 'info', c.legend ? `hire:${c.legend}` : 'ui:hire');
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
  if (!g.has('severance')) g.overhead(e.salary, `Severance: ${e.name}`);
  g.log(`You let ${e.name} go. Their plant is still on the desk.`, 'info', 'ui:fired');
  dismissed(g, [e], 3);
  return e;
}

/** Call whenever YOU remove people (not when they quit). `morale` is what it costs; `layoff` means it wasn't personal. */
export function dismissed(g, people, morale = 0, { layoff = false } = {}) {
  const s = g.s;
  if (morale && (layoff || !g.has('openfloor'))) g.morale(-morale);
  if (!people.length) return;
  if (g.has('scapegoat')) s.perkData.goats = Math.min(GOAT_MAX, (s.perkData.goats || 0) + GOAT * people.length);
  if (g.has('severance')) {
    if (s.perkData.shippedQ !== s.quarter) Object.assign(s.perkData, { shippedQ: s.quarter, shipped: 0 });
    const n = Math.min(people.length, 3 - s.perkData.shipped);
    if (n > 0) { s.perkData.shipped += n; g.perkProfit('severance', 0.5 * n); }
  }
  if (g.has('openfloor') && !layoff && s.perkUsed.openfloor !== s.quarter) {
    s.perkUsed.openfloor = s.quarter;
    s.staff.forEach((e) => { e.stats.gri = Math.min(10, e.stats.gri + 1); });
    g.log('The trapdoor closes. Everyone left types a little faster. +1 Grind.', 'good', 'perk:openfloor');
  }
}

/** Start of a quarter: people come back from burnout. */
export function recoveries(g) {
  g.s.staff.forEach((e) => {
    if (e.recoversAt !== g.s.quarter && (e.burntUntil || 0) !== g.s.quarter - 1) return;
    delete e.recoversAt;
    if (!g.has('nappods')) return;
    const k = [...STATS].sort((a, b) => e.stats[b] - e.stats[a]).find((x) => e.stats[x] < 10);
    if (!k) return;
    e.stats[k] = Math.min(10, e.stats[k] + 2);
    g.log(`${e.name} emerges from the pod. +2 ${STAT_NAMES[k]}. The lid was locked from the outside.`, 'good', 'perk:nappods');
  });
}

/** Remove a share of the roster (layoffs, exoduses). Lifers and the founder survive. */
export function cull(g, share, { best = false, filter = null } = {}) {
  const s = g.s;
  const pool = s.staff.filter((e) => e.trait !== 'loyal' && !e.founder && (!filter || filter(e)));
  if (!pool.length) return [];
  const n = Math.max(1, Math.round(pool.length * share));
  const sorted = best ? [...pool].sort((a, b) => total(b) - total(a)) : g.shuffle(pool);
  const gone = sorted.slice(0, n);
  s.staff = s.staff.filter((e) => !gone.includes(e));
  return gone;
}

export const canLeave = (g, e) => !e.founder && e.trait !== 'loyal' && !((g.s.handcuffsUntil || 0) >= g.s.quarter);

/** The person leaves (quit/poached). Returns true if they actually left. */
function leaves(g, e, msg) {
  if (!canLeave(g, e)) {
    g.log(`${e.name} wanted to leave, but ${e.trait === 'loyal' ? 'they never leave' : 'the golden handcuffs held'}.`, 'info', 'move:handcuffs');
    return false;
  }
  removeStaff(g, e);
  g.log(msg, 'bad', g.src || 'ui:quit');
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
    name: 'A New Arrival', scene: 'A baby in a tiny blazer behind a full-size desk', text: (e) => `${e.name} has brought in a new junior partner. They are eight pounds, and already asleep in meetings.`,
    choices: [
      { label: 'Grant full parental leave', desc: 'Out this quarter (still paid). Team +6 morale. Comes back with +1 Charm.', effect: (g, e) => { e.outUntil = g.s.quarter; g.morale(6); e.stats.cha = Math.min(10, e.stats.cha + 1); } },
      { label: 'Send the hospital a calendar invite', desc: 'They keep working. −10 morale, 40% it leaks: −6 rep.', effect: (g) => { g.morale(-10); if (g.chance(0.4)) { g.rep(-6); g.log('The hospital-dial-in email leaked.', 'bad'); } } },
    ],
  },
  breakup: {
    name: 'A Breakup', scene: 'An employee hugging an office chair in the rain', text: (e) => `${e.name} has been left by their partner of six years. They have moved in with an office chair. It is getting serious.`,
    choices: [
      { label: 'Give them and the chair some time', desc: 'Out this quarter (still paid). +3 morale.', effect: (g, e) => { e.outUntil = g.s.quarter; g.morale(3); } },
      { label: 'Route the feelings into the pipeline', desc: '+2 Grind permanently, −2 Charm.', effect: (g, e) => { e.stats.gri = Math.min(10, e.stats.gri + 2); e.stats.cha = Math.max(1, e.stats.cha - 2); } },
      { label: 'Expense a professional', desc: '$0.3M. +1 Integrity.', cost: 0.3, effect: (g, e) => { g.spend(0.3, 'Therapy stipend'); e.stats.int = Math.min(10, e.stats.int + 1); } },
    ],
  },
  inheritance: {
    name: 'An Inheritance', scene: "A great-aunt's portrait winking over a chest of money", cond: (e) => e.rarity !== 'common', text: (e) => `${e.name} has inherited $4M from a great-aunt. They have begun to look out of windows.`,
    choices: [
      { label: 'Move their desk away from the window', desc: 'Salary +40%. They stay.', effect: (g, e) => { e.salary = r2(e.salary * 1.4); } },
      { label: 'Let them look', desc: '60%: they leave.', effect: (g, e) => { if (g.chance(0.6)) leaves(g, e, `${e.name} has left through the window. It was the ground floor. There is a surf shop.`); else g.log(`${e.name} has stopped looking out of windows. The view was mostly parking.`, 'good'); } },
    ],
  },
  mba: {
    name: 'A Night MBA', scene: 'A graduation cap balanced on a pile of buzzwords', text: (e) => `${e.name} has completed a night MBA. They would like a seat at the table. They have drawn the table.`,
    choices: [
      { label: 'Find them a chair', desc: 'Salary +30%. +2 Charm, +1 Integrity.', effect: (g, e) => { e.salary = r2(e.salary * 1.3); e.stats.cha = Math.min(10, e.stats.cha + 2); e.stats.int = Math.min(10, e.stats.int + 1); } },
      { label: 'Admire the drawing', desc: '40%: they leave.', effect: (g, e) => { if (g.chance(0.4)) leaves(g, e, `${e.name} left for a "Chief of Staff" title elsewhere.`); } },
    ],
  },
  burnout: {
    name: 'Burnout', scene: 'A melted employee poured over a keyboard', cond: (e) => e.tenure >= 2 && !!e.unit, text: (e) => `${e.name} has melted. Most of them is still on the keyboard. The keyboard is meeting its goals.`,
    choices: [
      { label: 'Send them somewhere cool', desc: 'Out this quarter (still paid). Comes back +1 to every stat.', effect: (g, e) => { e.outUntil = g.s.quarter; e.recoversAt = g.s.quarter + 1; STATS.forEach((k) => { e.stats[k] = Math.min(10, e.stats[k] + 1); }); } },
      { label: 'Keep typing with what is left', desc: 'They keep working. −1 Grind permanently, 30% they quit.', effect: (g, e) => { e.stats.gri = Math.max(1, e.stats.gri - 1); if (g.chance(0.3)) leaves(g, e, `${e.name} has been poured into a taxi. They have resigned.`); } },
    ],
  },
  hustle: {
    name: 'A Side Hustle', scene: 'A bottle of hot sauce with its own parking space', text: (e) => `${e.name}'s hot sauce has gone viral. It has a parking space here. We did not give it one.`,
    choices: [
      { label: 'Acquire the sauce', desc: 'Spend $2M. Revenue +4% permanently.', cost: 2, effect: (g) => { g.spend(2, 'Hot sauce acquisition'); g.revPct(0.04); } },
      { label: 'Release them into the wild', desc: 'They leave. +4 rep.', effect: (g, e) => { if (leaves(g, e, `${e.name} left to run the hot sauce empire.`)) g.rep(4); } },
      { label: 'Move your car and say nothing', desc: '30%: they leave anyway.', effect: (g, e) => { if (g.chance(0.3)) leaves(g, e, `${e.name} left to run the hot sauce empire.`); } },
    ],
  },
  jetski: {
    name: 'The Jet Ski', scene: 'A jet ski in a parking garage with an expense form taped to it', text: (e) => `${e.name} has expensed a jet ski as "client entertainment." The nearest water is 340 miles away. The client is their brother.`,
    choices: [
      { label: 'Escort both of them out', desc: 'They leave. −3 Skeleton risk, −3 morale.', effect: (g, e) => { removeStaff(g, e); g.skeletons(-3); dismissed(g, [e], 3); g.log(`${e.name} and the jet ski have been escorted out. The jet ski was no trouble.`, 'info'); } },
      { label: 'Approve it as a vehicle', desc: '+6 Skeleton risk.', effect: (g) => g.skeletons(6) },
      { label: 'Reclassify it as culture', desc: '$0.5M. +8 morale.', cost: 0.5, effect: (g) => { g.spend(0.5, 'Company jet skis'); g.morale(8); } },
    ],
  },
  linkedin: {
    name: 'A LinkedIn Post', scene: 'A person crying at a laptop while a ring light looks on', text: (e) => `${e.name} has posted "What B2B sales taught me about grief." 40,000 people are humbled. ${e.name} is most humbled of all.`,
    choices: [
      { label: 'Be humbled publicly', desc: '+1 Charm, +3 rep.', effect: (g, e) => { e.stats.cha = Math.min(10, e.stats.cha + 1); g.rep(3); } },
      { label: 'Ask them to grieve offline', desc: '−4 morale.', effect: (g) => g.morale(-4) },
    ],
  },
  marathon: {
    name: 'A Marathon', scene: 'An employee in a foil blanket and a medal, in a budget meeting', text: (e) => `${e.name} ran a marathon. They have found a way to bring it into the budget meeting.`,
    choices: [
      { label: 'Clear ten minutes on the agenda', desc: '+1 Grind, +2 morale.', effect: (g, e) => { e.stats.gri = Math.min(10, e.stats.gri + 1); g.morale(2); } },
      { label: 'Book the room on mile 18', desc: 'No effect.', effect: () => {} },
    ],
  },
  mentor_rival: {
    name: 'A Mentor', scene: "A wise old owl wearing the competitor's lanyard", cond: (e) => e.rarity !== 'common', text: (e) => `${e.name} has found a wise mentor. He is an owl, and he is wearing a competitor's lanyard.`,
    choices: [
      { label: 'Trust the owl', desc: '+2 to their best stat. 25% they get poached.', effect: (g, e) => { const k = STATS.reduce((a, b) => (e.stats[a] >= e.stats[b] ? a : b)); e.stats[k] = Math.min(10, e.stats[k] + 2); if (g.chance(0.25)) leaves(g, e, `${e.name}'s "mentor" hired them.`); } },
      { label: 'Ban the owl', desc: '−5 morale.', effect: (g) => g.morale(-5) },
    ],
  },
  wedding: {
    name: 'A Wedding', scene: 'A wedding cake shaped like the office', text: (e) => `${e.name} is getting married and has invited the whole company. The seating plan uses our org chart.`,
    choices: [
      { label: 'Attend with a gift above your grade', desc: '$0.2M. +6 morale.', cost: 0.2, effect: (g) => { g.spend(0.2, 'Wedding gift'); g.morale(6); } },
      { label: 'Send a card signed by the building', desc: 'No effect.', effect: () => {} },
    ],
  },
  fraud: {
    name: 'An Aspirational Résumé', scene: 'A diploma written in crayon', cond: (e) => e.rarity !== 'common' && !e.legend, text: (e) => `${e.name}'s diploma turns out to be in crayon. The signature is good. The university is spelled three ways.`,
    choices: [
      { label: 'Have it framed', desc: '+6 Skeleton risk.', effect: (g) => g.skeletons(6) },
      { label: 'Return the crayons', desc: 'They leave. +2 rep.', effect: (g, e) => { removeStaff(g, e); g.rep(2); dismissed(g, [e]); g.log(`${e.name} is gone. The diploma has been moved to the kids' corner.`, 'info'); } },
    ],
  },
  lottery: {
    name: 'A Scratch-Off', scene: 'A scratch card the size of a door, and a line for sandwiches', text: (e) => `${e.name} has won $50,000 on a scratch card and is buying lunch for everyone. It is the best-run project of the year.`,
    choices: [
      { label: 'Get in line for a sandwich', desc: '+6 morale.', effect: (g) => g.morale(6) },
      { label: 'Remind them it is only Tuesday', desc: '+1 Grind for them, −2 morale for everyone.', effect: (g, e) => { e.stats.gri = Math.min(10, e.stats.gri + 1); g.morale(-2); } },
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
  g.log(`${def.text(e)} → ${ch.label}`, 'event', `drama:${n.id}`);
  g.from(`drama:${n.id}`, () => ch.effect(g, e));
  return true;
}

// ---------------------------------------------------------------- intel (forecasts)
export const INTEL = [
  { id: 'window', unit: 'product', kind: 'opp', title: 'Market window opening', scene: 'An office window with a sale sign on the other side', yes: 'Shipped through it. Facilities has questions.', no: 'It was a window. It is now a wall.', win: '+2% growth, permanently', apply: (g, ok) => ok && g.growth(0.02) },
  { id: 'rival', unit: 'product', kind: 'threat', title: 'Rival launch rumored', scene: "A rocket under a tarp in a neighbour's yard", yes: 'Theirs launched. Ours launched first and louder.', no: 'Theirs has a dark mode. Ours has a roadmap.', lose: '−1.5% growth', apply: (g, ok) => !ok && g.growth(-0.015) },
  { id: 'whale', unit: 'sales', kind: 'opp', title: 'Whale prospect in play', scene: 'A tail fin passing the conference room window', yes: 'It signed. It would like a bigger tank.', no: 'It swam past. Sales waved.', win: '+20% revenue this quarter', apply: (g, ok) => ok && g.tempRevPct(0.2, 'Whale landed (intel)') },
  { id: 'churn', unit: 'sales', kind: 'threat', title: 'Key account wobbling', scene: 'A customer with one foot already out of the revolving door', yes: 'Talked back in through the revolving door.', no: 'They have left. The door is still turning.', lose: 'Revenue −5%', apply: (g, ok) => !ok && g.revPct(-0.05) },
  { id: 'servers', unit: 'ops', kind: 'threat', title: 'Servers are on fire (literally)', scene: 'A server rack toasting marshmallows on itself', yes: 'Put out with a policy. And an extinguisher.', no: 'The fire has been given a ticket number.', lose: 'Revenue −5%, −6 morale', apply: (g, ok) => { if (!ok) { g.revPct(-0.05); g.morale(-6); } } },
  { id: 'supplier', unit: 'ops', kind: 'opp', title: 'Supplier contract up for renewal', scene: 'A fountain pen resting on a very long contract', yes: 'Renewed. We were the ones holding the pen.', no: 'Auto-renewed. For nine years.', win: 'Recurring costs −5%', apply: (g, ok) => ok && g.costsPct(-0.05) },
  { id: 'probe', unit: 'legal', kind: 'threat', title: 'Regulator sniffing around', scene: 'A periscope coming up through the boardroom table', yes: 'The periscope has gone back down.', no: 'He has found the filing cabinet.', lose: '$2.5M fine, −6 rep', apply: (g, ok) => { if (!ok) { g.overhead(2.5, 'Regulator fine (intel)'); g.rep(-6); } } },
  { id: 'troll', unit: 'legal', kind: 'threat', title: 'Patent troll circling', scene: 'A troll under a bridge made of patents', yes: 'Read our terms and went back under the bridge.', no: 'He walked out with $2M and the good chair.', lose: '$2M settlement', apply: (g, ok) => !ok && g.overhead(2, 'Patent troll (intel)') },
  { id: 'keynote', unit: 'sales', kind: 'opp', title: 'Keynote slot at a big conference', scene: 'An empty stage with one very expensive microphone', yes: 'Standing ovation. The chairs were already gone.', no: 'The microphone was on the whole time.', win: '+8 rep, +10% revenue this quarter', apply: (g, ok) => { if (ok) { g.rep(8); g.tempRevPct(0.1, 'Keynote buzz (intel)'); } } },
  { id: 'audit', unit: 'legal', kind: 'opp', title: 'Clean-audit tax credit available', scene: 'A spotless ledger with a gold star on it', yes: 'Spotless. The auditor kept a copy for himself.', no: 'The ledger had a lunch on it.', win: '+$2.5M', apply: (g, ok) => ok && g.tempRev(2.5, 'Tax credit (intel)') },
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
/** Applies staffing results and employee growth. Returns what each department did, including the growth Product adds,
    and the moments worth showing while the quarter plays out: { id, unit, ok, title, line, amount, emp }. */
export function applyStaff(g) {
  const s = g.s;
  const pay = payroll(g);
  if (pay) g.overhead(pay, `Payroll (${s.staff.length} staff)`);

  const ideating = s.staff.filter((e) => e.trait === 'visionary' && e.unit === 'product' && !isOut(g, e) && g.chance(0.25)).map((e) => e.id);
  const moments = [];
  const seen = []; // smaller moments, shown after the Intel if there's room
  ideating.forEach((id) => seen.push({ id: 'quirk:visionary', unit: 'product', ok: false, title: `${s.staff.find((e) => e.id === id).name} is ideating`, line: 'Nothing shipped.', amount: 0 }));
  ideating.forEach((id) => g.log(`${s.staff.find((e) => e.id === id).name} spent the quarter "ideating." Nothing shipped.`, 'bad', 'quirk:visionary'));

  const scores = {};
  UNIT_IDS.forEach((u) => { scores[u] = unitScore(g, u, { ideating }); });
  s.lastScores = scores;
  const parts = {};
  UNIT_IDS.forEach((u) => {
    const people = s.staff.filter((e) => e.unit === u && !isOut(g, e) && !ideating.includes(e.id)).reduce((a, e) => a + contribution(g, e, u), 0) * unitMult(g, u);
    parts[u] = perkParts(g, u, people).map((p) => ({ id: p.id, add: Math.round(p.add) }));
    s.staff.filter((e) => e.unit === u && !isOut(g, e)).forEach((e) => {
      if (isTenX(g, e)) parts[u].push({ id: 'tenx', add: Math.round(contribution(g, e, u) * unitMult(g, u) / 2) });
      if (isBurnt(g, e)) parts[u].push({ id: 'burning', add: Math.round(contribution(g, e, u) * unitMult(g, u) / 3) });
    });
  });

  (s.forecasts || []).forEach((f) => {
    const def = intelDef(f.id);
    const ok = scores[f.unit] >= f.need;
    const worth = () => (s.tempRev + s.revenue) * (1 - s.varCost) - s.tempCost;
    const before = worth();
    g.from(`intel:${def.id}`, () => def.apply(g, ok));
    moments.push({ id: `intel:${def.id}`, unit: f.unit, ok, title: def.title, line: ok ? def.yes : def.no, amount: r2(worth() - before) });
    if (def.kind === 'opp') g.log(ok ? `INTEL PAID OFF: ${def.title}. ${def.win}.` : `Missed: ${def.title} (${UNITS[f.unit].name} ${scores[f.unit]}/${f.need}).`, ok ? 'good' : 'info', `intel:${def.id}`);
    else g.log(ok ? `Threat handled: ${def.title}.` : `${def.title}: ${UNITS[f.unit].name} wasn't ready (${scores[f.unit]}/${f.need}). ${def.lose}.`, ok ? 'good' : 'bad', `intel:${def.id}`);
  });

  const sales = r2(s.revenue * diminish(scores.sales) * SALES_REV);
  const ops = r2(opsBase(g) * diminish(scores.ops) * OPS_SAVE);
  if (sales) g.tempRev(sales, 'Sales team');
  if (ops) g.overhead(-ops, 'Ops efficiencies');
  if (scores.legal) g.skeletons(-diminish(scores.legal) * LEGAL_SKEL * (hasInUnit(g, 'legal', 'auditor') ? 2 : 1));

  g.from(g.ceoId, () => g.cls.onStaffQuarter?.(g, scores));

  // burnout Perks
  if (g.has('burning')) {
    const n = s.staff.filter((e) => isBurnt(g, e)).length;
    if (n) { g.morale(-2 * n); g.log(`${n} ${n === 1 ? 'person is' : 'people are'} burning at both ends. Output is up. So is the smell.`, 'info', 'perk:burning'); }
  }
  if (g.has('hamster')) {
    s.staff.forEach((e) => { if (e.unit && !e.founder && g.chance(0.1)) burnOut(g, e, `${e.name} has come off the wheel. Burned out for next quarter.`); });
  }

  // Quirks + growth
  [...s.staff].forEach((e) => {
    if (e.trait === 'snake') g.skeletons(4);
    if (e.trait === 'vibes') g.morale(4);
    if (e.trait === 'workaholic' && e.unit) g.morale(-1);
    if (e.trait === 'diva' && !e.unit) { g.morale(-4); g.log(`${e.name} is sulking on the bench.`, 'bad', 'quirk:diva'); }
    if (e.trait === 'lucky' && g.chance(0.12)) { g.tempRev(3, `${e.name}'s dumb luck`); g.log(`${e.name} accidentally closed a $3M deal while looking for the bathroom.`, 'good', 'quirk:lucky'); seen.unshift({ id: 'quirk:lucky', unit: e.unit || 'sales', ok: true, title: `${e.name} closed a deal`, line: 'They were looking for the bathroom.', amount: r2(3 * (1 - s.varCost)), emp: e.id }); }
    growEmployee(g, e);
  });

  // poaching
  if (!g.cls.noPoaching) {
    [...s.staff].forEach((e) => {
      const { unit } = e;
      if (!g.chance(poachRisk(g, e))) return;
      const left = leaves(g, e, `${e.name} was poached by a competitor. They left a farewell GIF.`);
      if (left && unit) seen.push({ id: 'ui:quit', unit, ok: false, title: `${e.name} was poached`, line: 'They left a farewell GIF.', amount: 0, emp: e.id });
    });
  }

  return { growth: diminish(scores.product) * PRODUCT_GROWTH, scores, parts, sales, ops, moments: [...moments, ...seen] };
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
      if (e.stats[k] < 10) { e.stats[k] += 1; g.log(`${e.name} is getting good at ${UNITS[e.unit].name}: +1 ${STAT_NAMES[k]}.`, 'good', 'ui:growth'); }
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
