// Employees, business units and quarterly intel.
// Before each quarter you assign staff to units. Each unit turns its people's stats into results,
// and the intel cards tell you which units need to be strong this quarter.
import { fmt } from './engine.js';

export const STATS = ['cre', 'gri', 'cha', 'int'];
export const STAT_NAMES = { cre: 'Creativity', gri: 'Grind', cha: 'Charm', int: 'Integrity' };
export const STAT_SHORT = { cre: 'CRE', gri: 'GRI', cha: 'CHA', int: 'INT' };

export const UNITS = {
  product: { name: 'Product', short: 'PRD', emoji: '🧪', primary: 'cre', secondary: 'gri', does: 'Adds growth this quarter' },
  sales: { name: 'Sales', short: 'SAL', emoji: '📞', primary: 'cha', secondary: 'gri', does: 'Adds bonus revenue' },
  ops: { name: 'Ops', short: 'OPS', emoji: '⚙️', primary: 'gri', secondary: 'int', does: 'Cuts this quarter\'s costs' },
  legal: { name: 'Legal', short: 'LGL', emoji: '⚖️', primary: 'int', secondary: 'cha', does: 'Buries skeletons' },
};
export const SLOTS_PER_UNIT = 2;
export const MAX_STAFF = 10;

// Unit output → effect, per point of unit score
const PRODUCT_GROWTH = 0.0012;
const SALES_REV = 0.004;
const OPS_SAVE = 0.004;
const LEGAL_SKEL = 0.25;

// ---------------------------------------------------------------- traits
export const TRAITS = {
  workaholic: { name: 'Workaholic', desc: '+3 Grind. Drags team morale down 1 per quarter.' },
  visionary: { name: 'Visionary', desc: '×1.6 output in Product, but 25% of quarters they\'re "ideating" and produce nothing.' },
  closer: { name: 'Closer', desc: '×1.6 output in Sales.' },
  snake: { name: 'Snake', desc: '×1.4 output anywhere. Adds 4% Skeleton risk every quarter.' },
  mentor: { name: 'Mentor', desc: 'Their unit partner gets +2 to every stat.' },
  diva: { name: 'Diva', desc: '×1.4 output. Salary ×1.5. Sulks (−4 morale) if benched.' },
  flight_risk: { name: 'Flight Risk', desc: '×1.3 output. Recruiters DM them constantly: high poach risk.' },
  bargain: { name: 'Bargain', desc: 'Half salary. Nobody knows why.' },
  vibes: { name: 'Vibes', desc: '+4 morale per quarter, even from the bench.' },
  lucky: { name: 'Lucky', desc: '12% chance each quarter to stumble into a $3M windfall.' },
  auditor: { name: 'Auditor', desc: 'Doubles Legal\'s skeleton burying.' },
  loyal: { name: 'Lifer', desc: 'Never poached, never laid off. Gains +1 to a stat every 2 quarters.' },
  rising: { name: 'Rising Star', desc: 'Gains +1 to their best stat every quarter they work.' },
};

// ---------------------------------------------------------------- legendary hires
// Hand-made, memorable people. Stats are 1–10.
export const LEGENDS = [
  { key: 'chad', name: 'Chad Ventura', title: 'The Closer', stats: { cre: 3, gri: 7, cha: 10, int: 2 }, trait: 'closer', look: { skin: 1, hair: 'Y', style: 1, shirt: '#2b56c9' } },
  { key: 'priya', name: 'Priya Raman', title: 'Wunderkind', stats: { cre: 10, gri: 6, cha: 4, int: 6 }, trait: 'visionary', look: { skin: 3, hair: 'K', style: 2, shirt: '#7b34b8' } },
  { key: 'gus', name: 'Gus', title: 'Knows Where The Servers Are', stats: { cre: 3, gri: 10, cha: 1, int: 7 }, trait: 'workaholic', look: { skin: 0, hair: 'G', style: 0, shirt: '#555555' } },
  { key: 'margot', name: 'Dr. Margot Vale', title: 'Former Regulator', stats: { cre: 2, gri: 5, cha: 7, int: 10 }, trait: 'auditor', look: { skin: 2, hair: 'R', style: 2, shirt: '#1f4f3a' } },
  { key: 'dolores', name: 'Dolores', title: 'Head of Vibes', stats: { cre: 5, gri: 4, cha: 8, int: 6 }, trait: 'vibes', look: { skin: 4, hair: 'P', style: 2, shirt: '#ff6fb5' } },
  { key: 'tyler', name: 'Tyler Kim', title: 'Growth Hacker', stats: { cre: 8, gri: 6, cha: 8, int: 1 }, trait: 'snake', look: { skin: 2, hair: 'K', style: 1, shirt: '#111111' } },
  { key: 'kevin', name: 'Kevin', title: 'The Intern', stats: { cre: 3, gri: 3, cha: 3, int: 3 }, trait: 'lucky', look: { skin: 1, hair: 'B', style: 0, shirt: '#e0a030' } },
  { key: 'yuki', name: 'Yuki Tanaka', title: 'Ex-Consultant', stats: { cre: 4, gri: 8, cha: 6, int: 8 }, trait: 'mentor', look: { skin: 1, hair: 'K', style: 0, shirt: '#2a2a40' } },
  { key: 'marcus', name: 'Marcus Bell', title: 'Poached From Big Tech', stats: { cre: 9, gri: 8, cha: 5, int: 5 }, trait: 'flight_risk', look: { skin: 4, hair: 'K', style: 0, shirt: '#dddddd' } },
  { key: 'bev', name: 'Bev', title: 'Here Since 1987', stats: { cre: 2, gri: 8, cha: 3, int: 9 }, trait: 'loyal', look: { skin: 0, hair: 'G', style: 2, shirt: '#8a4a2a' } },
  { key: 'zara', name: 'Zara Quinn', title: 'Viral Marketer', stats: { cre: 9, gri: 3, cha: 9, int: 3 }, trait: 'diva', look: { skin: 3, hair: 'P', style: 1, shirt: '#ff4d6d' } },
  { key: 'otto', name: 'Otto Brandt', title: 'Cost Assassin', stats: { cre: 2, gri: 10, cha: 4, int: 6 }, trait: 'bargain', look: { skin: 0, hair: 'B', style: 1, shirt: '#3a3a52' } },
];

const FIRST = ['Alex', 'Sam', 'Jordan', 'Taylor', 'Morgan', 'Riley', 'Casey', 'Jamie', 'Avery', 'Quinn', 'Drew', 'Reese', 'Skyler', 'Devon', 'Parker', 'Rowan', 'Kai', 'Noor', 'Mateo', 'Ines', 'Femi', 'Lena', 'Omar', 'Hana', 'Theo', 'Ravi', 'Mia', 'Luca', 'Ada', 'Bo'];
const LAST = ['Smith', 'Nguyen', 'Garcia', 'Patel', 'Kowalski', 'Okafor', 'Silva', 'Chen', 'Murphy', 'Haddad', 'Larsen', 'Ito', 'Moreau', 'Diaz', 'Novak', 'Adeyemi', 'Rossi', 'Kaur', 'Berg', 'Walsh'];
const RARE_TRAITS = ['workaholic', 'visionary', 'closer', 'snake', 'mentor', 'diva', 'flight_risk', 'bargain', 'vibes', 'rising'];
const HAIRS = ['K', 'B', 'Y', 'R', 'G'];
const SHIRTS = ['#3a6ea5', '#4a7a3a', '#8a3a3a', '#5a4a8a', '#7a6a3a', '#3a7a7a', '#555570'];

function randStat(g, lo, hi) {
  return lo + Math.floor(g.rand() * (hi - lo + 1));
}

export function makeEmployee(g, rarity) {
  const s = g.s;
  s.empSeq = (s.empSeq || 0) + 1;
  const id = `e${s.empSeq}`;
  if (rarity === 'legend') {
    const taken = new Set([...(s.staff || []), ...(s.candidates || [])].map((e) => e.legend).filter(Boolean));
    const pool = LEGENDS.filter((l) => !taken.has(l.key) && !(s.legendsSeen || []).includes(l.key));
    if (pool.length) {
      const L = g.pick(pool);
      s.legendsSeen = [...(s.legendsSeen || []), L.key];
      return finish({ id, legend: L.key, name: L.name, title: L.title, rarity, stats: { ...L.stats }, trait: L.trait, look: { ...L.look }, worked: 0 });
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
  const look = { skin: Math.floor(g.rand() * 5), hair: g.pick(HAIRS), style: Math.floor(g.rand() * 3), shirt: g.pick(SHIRTS) };
  return finish({ id, name: `${g.pick(FIRST)} ${g.pick(LAST)}`, rarity, stats, trait: rarity === 'rare' ? g.pick(RARE_TRAITS) : null, look, worked: 0 });
}

function finish(e) {
  const total = STATS.reduce((a, k) => a + e.stats[k], 0);
  let salary = 0.06 + total * 0.012;
  if (e.rarity === 'rare') salary *= 1.2;
  if (e.rarity === 'legend') salary *= 1.5;
  if (e.trait === 'bargain') salary *= 0.5;
  if (e.trait === 'diva') salary *= 1.5;
  e.salary = Math.round(salary * 100) / 100;
  e.unit = null;
  return e;
}

export function signingCost(e) {
  return Math.round(e.salary * 2 * 100) / 100;
}

export function salaryOf(g, e) {
  const mult = g.cls.salaryMult ? g.cls.salaryMult(g) : 1;
  return Math.round(e.salary * mult * 100) / 100;
}

/** Starting roster: a handful of commons and one rare, already staffed. */
export function startingStaff(g) {
  const staff = [];
  for (let i = 0; i < 5; i++) staff.push(makeEmployee(g, 'common'));
  staff.push(makeEmployee(g, 'rare'));
  g.s.staff = staff;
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

function effStats(g, e) {
  const st = { ...e.stats };
  if (e.trait === 'workaholic') st.gri = Math.min(12, st.gri + 3);
  const partner = e.unit && g.s.staff.find((o) => o.unit === e.unit && o.id !== e.id && o.trait === 'mentor');
  if (partner) STATS.forEach((k) => { st[k] = Math.min(12, st[k] + 2); });
  return st;
}

/** One employee's contribution to a unit (without the visionary coin flip). */
export function contribution(g, e, unitId = e.unit) {
  if (!unitId) return 0;
  const u = UNITS[unitId];
  const st = effStats(g, { ...e, unit: unitId });
  let v = st[u.primary] * 2 + st[u.secondary];
  if (e.trait === 'closer' && unitId === 'sales') v *= 1.6;
  if (e.trait === 'visionary' && unitId === 'product') v *= 1.6;
  if (e.trait === 'snake' || e.trait === 'diva') v *= 1.4;
  if (e.trait === 'flight_risk') v *= 1.3;
  return v * moraleMult(g);
}

export function unitScore(g, unitId, { ideating = [] } = {}) {
  return Math.round(g.s.staff.filter((e) => e.unit === unitId && !ideating.includes(e.id)).reduce((a, e) => a + contribution(g, e, unitId), 0));
}

export function unitMembers(g, unitId) {
  return g.s.staff.filter((e) => e.unit === unitId);
}

export function unitEffectText(g, unitId, score = unitScore(g, unitId)) {
  const s = g.s;
  if (unitId === 'product') return `+${(score * PRODUCT_GROWTH * 100).toFixed(1)}% growth`;
  if (unitId === 'sales') return `+${fmt(s.revenue * score * SALES_REV)} revenue`;
  if (unitId === 'ops') return `−${fmt(s.costs * score * OPS_SAVE)} costs`;
  if (unitId === 'legal') return `−${Math.round(score * LEGAL_SKEL * (hasInUnit(g, 'legal', 'auditor') ? 2 : 1))}% skeletons`;
  return '';
}

function hasInUnit(g, unitId, trait) {
  return g.s.staff.some((e) => e.unit === unitId && e.trait === trait);
}

// ---------------------------------------------------------------- assignment
export function assign(g, empId, unitId) {
  const s = g.s;
  const e = s.staff.find((x) => x.id === empId);
  if (!e) return false;
  if (unitId && !UNITS[unitId]) return false;
  if (unitId && e.unit !== unitId && unitMembers(g, unitId).length >= SLOTS_PER_UNIT) return false;
  e.unit = unitId || null;
  return true;
}

/** Greedy auto-staffing: fill the slots that need it most (intel targets first) with the best fit. */
export function autoAssign(g) {
  const s = g.s;
  s.staff.forEach((e) => { e.unit = null; });
  const need = {};
  Object.keys(UNITS).forEach((u) => { need[u] = 1; });
  (s.forecasts || []).forEach((f) => { need[f.unit] += 1.5; });
  need.sales += 0.6; need.ops += 0.4; // money units matter a bit more by default
  const slots = [];
  Object.keys(UNITS).forEach((u) => { for (let i = 0; i < SLOTS_PER_UNIT; i++) slots.push(u); });
  const free = [...s.staff];
  while (free.length && slots.length) {
    let best = null;
    for (const e of free) {
      for (const u of new Set(slots)) {
        const v = contribution(g, e, u) * need[u] * (slots.filter((x) => x === u).length === SLOTS_PER_UNIT ? 1.15 : 1);
        if (!best || v > best.v) best = { e, u, v };
      }
    }
    best.e.unit = best.u;
    free.splice(free.indexOf(best.e), 1);
    slots.splice(slots.indexOf(best.u), 1);
  }
}

export function hire(g, idx) {
  const s = g.s;
  const c = s.candidates[idx];
  if (!c || s.staff.length >= MAX_STAFF) return false;
  const cost = signingCost(c);
  if (!g.canAfford(cost)) return false;
  g.spend(cost, `Signing bonus: ${c.name}`);
  s.candidates.splice(idx, 1);
  s.staff.push(c);
  g.log(`🤝 Hired ${c.name}${c.title ? `, "${c.title}"` : ''}.`, c.rarity === 'legend' ? 'good' : 'info');
  return true;
}

export function fire(g, empId, reason = 'fired') {
  const s = g.s;
  const e = s.staff.find((x) => x.id === empId);
  if (!e) return null;
  s.staff = s.staff.filter((x) => x.id !== empId);
  if (reason === 'fired') {
    g.overhead(e.salary, `Severance: ${e.name}`);
    g.morale(-3);
    g.log(`📦 You let ${e.name} go. Their plant is still on the desk.`, 'info');
  }
  return e;
}

/** Remove a share of the roster (layoffs, exoduses). Lifers survive. */
export function cull(g, share, { best = false } = {}) {
  const s = g.s;
  const pool = s.staff.filter((e) => e.trait !== 'loyal');
  const n = Math.max(1, Math.round(pool.length * share));
  const score = (e) => STATS.reduce((a, k) => a + e.stats[k], 0);
  const sorted = best ? [...pool].sort((a, b) => score(b) - score(a)) : [...pool].sort(() => g.rand() - 0.5);
  const gone = sorted.slice(0, n);
  s.staff = s.staff.filter((e) => !gone.includes(e));
  return gone;
}

// ---------------------------------------------------------------- intel (forecasts)
// Before each quarter you see 2 intel cards. Each names a unit and a score it needs to reach.
// Opportunities pay off if you hit the bar; threats hurt if you don't.
export const INTEL = [
  { id: 'window', unit: 'product', kind: 'opp', title: 'Market window opening', win: '+2% growth, permanently', apply: (g, ok) => ok && g.growth(0.02) },
  { id: 'rival', unit: 'product', kind: 'threat', title: 'Rival launch rumored', lose: '−1.5% growth', apply: (g, ok) => !ok && g.growth(-0.015) },
  { id: 'whale', unit: 'sales', kind: 'opp', title: 'Whale prospect in play', win: '+20% revenue this quarter', apply: (g, ok) => ok && g.tempRevPct(0.2, 'Whale landed (intel)') },
  { id: 'churn', unit: 'sales', kind: 'threat', title: 'Key account wobbling', lose: 'Revenue −5%', apply: (g, ok) => !ok && g.revPct(-0.05) },
  { id: 'servers', unit: 'ops', kind: 'threat', title: 'Servers are on fire (literally)', lose: 'Revenue −6%, −6 morale', apply: (g, ok) => { if (!ok) { g.revPct(-0.06); g.morale(-6); } } },
  { id: 'supplier', unit: 'ops', kind: 'opp', title: 'Supplier contract up for renewal', win: 'Recurring costs −5%', apply: (g, ok) => ok && g.costsPct(-0.05) },
  { id: 'probe', unit: 'legal', kind: 'threat', title: 'Regulator sniffing around', lose: '$3M fine, −8 rep', apply: (g, ok) => { if (!ok) { g.overhead(3, 'Regulator fine (intel)'); g.rep(-8); } } },
  { id: 'troll', unit: 'legal', kind: 'threat', title: 'Patent troll circling', lose: '$2M settlement', apply: (g, ok) => !ok && g.overhead(2, 'Patent troll (intel)') },
  { id: 'keynote', unit: 'sales', kind: 'opp', title: 'Keynote slot at a big conference', win: '+8 rep, +10% revenue this quarter', apply: (g, ok) => { if (ok) { g.rep(8); g.tempRevPct(0.1, 'Keynote buzz (intel)'); } } },
  { id: 'audit', unit: 'legal', kind: 'opp', title: 'Clean-audit tax credit available', win: '+$2.5M', apply: (g, ok) => ok && g.tempRev(2.5, 'Tax credit (intel)') },
];

export function rollIntel(g) {
  const s = g.s;
  const need = Math.round(30 * (1 + 0.08 * (s.quarter - 1)));
  const pool = [...INTEL];
  const out = [];
  while (out.length < 2) {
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
/** Applies staffing results. Returns the growth bonus Product adds to this quarter. */
export function applyStaff(g) {
  const s = g.s;
  // salaries
  const payroll = s.staff.reduce((a, e) => a + salaryOf(g, e), 0);
  if (payroll) g.overhead(Math.round(payroll * 100) / 100, `Payroll (${s.staff.length} staff)`);

  // visionaries who spent the quarter "ideating"
  const ideating = s.staff.filter((e) => e.trait === 'visionary' && e.unit === 'product' && g.chance(0.25)).map((e) => e.id);
  ideating.forEach((id) => g.log(`💭 ${s.staff.find((e) => e.id === id).name} spent the quarter "ideating." Nothing shipped.`, 'bad'));

  const scores = {};
  Object.keys(UNITS).forEach((u) => { scores[u] = unitScore(g, u, { ideating }); });

  // intel resolves against unit scores
  (s.forecasts || []).forEach((f) => {
    const def = intelDef(f.id);
    const ok = scores[f.unit] >= f.need;
    def.apply(g, ok);
    if (def.kind === 'opp') g.log(ok ? `📡 INTEL PAID OFF: ${def.title}. ${def.win}.` : `📡 Missed: ${def.title} (${UNITS[f.unit].name} ${scores[f.unit]}/${f.need}).`, ok ? 'good' : 'info');
    else g.log(ok ? `🛡️ Threat handled: ${def.title}.` : `💥 ${def.title}: ${UNITS[f.unit].name} wasn't ready (${scores[f.unit]}/${f.need}). ${def.lose}.`, ok ? 'good' : 'bad');
  });

  if (scores.sales) g.tempRev(Math.round(s.revenue * scores.sales * SALES_REV * 100) / 100, 'Sales team');
  if (scores.ops) g.overhead(-Math.round(s.costs * scores.ops * OPS_SAVE * 100) / 100, 'Ops efficiencies');
  if (scores.legal) g.skeletons(-scores.legal * LEGAL_SKEL * (hasInUnit(g, 'legal', 'auditor') ? 2 : 1));

  // traits
  s.staff.forEach((e) => {
    if (e.trait === 'snake') g.skeletons(4);
    if (e.trait === 'vibes') g.morale(4);
    if (e.trait === 'workaholic' && e.unit) g.morale(-1);
    if (e.trait === 'diva' && !e.unit) { g.morale(-4); g.log(`💅 ${e.name} is sulking on the bench.`, 'bad'); }
    if (e.trait === 'lucky' && g.chance(0.12)) { g.tempRev(3, `${e.name}'s dumb luck`); g.log(`🍀 ${e.name} accidentally closed a $3M deal while looking for the bathroom.`, 'good'); }
    if (e.unit) {
      e.worked = (e.worked || 0) + 1;
      if (e.trait === 'rising' || (e.trait === 'loyal' && e.worked % 2 === 0)) {
        const k = STATS.reduce((a, b) => (e.stats[a] >= e.stats[b] ? a : b));
        const pickK = e.trait === 'loyal' ? g.pick(STATS) : k;
        if (e.stats[pickK] < 10) { e.stats[pickK] += 1; g.log(`📈 ${e.name} levelled up: +1 ${STAT_NAMES[pickK]}.`, 'good'); }
      }
    }
  });

  // poaching
  if (!g.cls.noPoaching) {
    [...s.staff].forEach((e) => {
      if (e.rarity === 'common' || e.trait === 'loyal') return;
      let p = 0.03 + (s.morale < 35 ? 0.12 : 0) + (e.trait === 'flight_risk' ? 0.15 : 0);
      if (g.chance(p)) {
        fire(g, e.id, 'poached');
        g.log(`🎣 ${e.name} was poached by a competitor. They left a farewell GIF.`, 'bad');
      }
    });
  }

  return scores.product * PRODUCT_GROWTH;
}

export function poachRisk(g, e) {
  if (g.cls.noPoaching || e.rarity === 'common' || e.trait === 'loyal') return 0;
  return 0.03 + (g.s.morale < 35 ? 0.12 : 0) + (e.trait === 'flight_risk' ? 0.15 : 0);
}
