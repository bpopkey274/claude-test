// End-of-quarter board meeting. Held whenever you have strikes; win it to remove one.
// If a strike would get you fired, this is your last chance.
import { fmt } from './engine.js';
import { isOut, dismissed } from './staff.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function bestPresenter(g, stat) {
  const pool = g.s.staff.filter((e) => !isOut(g, e));
  if (!pool.length) return null;
  return pool.reduce((a, b) => (b.stats[stat] > a.stats[stat] ? b : a));
}

function priciest(g) {
  const pool = g.s.staff.filter((e) => !e.founder);
  if (!pool.length) return null;
  return pool.reduce((a, b) => (b.salary > a.salary ? b : a));
}

const lastResult = (g) => {
  if (g.s.board) return g.s.board;
  const h = g.s.history[g.s.history.length - 1];
  return h ? { profit: h.profit, target: h.target } : { profit: 0, target: g.target() };
};

export const BOARD_APPROACHES = [
  {
    id: 'numbers', scene: 'A chart that goes up, with a hand holding up the end of the line', name: 'Walk them through the numbers',
    desc: (g) => {
      const b = lastResult(g);
      return `Odds depend on this quarter's profit vs. target (${fmt(b.profit)} vs ${fmt(b.target)}) and your growth.`;
    },
    odds: (g) => {
      const b = lastResult(g);
      const h = g.s.history[g.s.history.length - 1];
      const ratio = b.target > 0 ? b.profit / b.target : 0;
      return clamp(0.1 + ratio * 0.45 + (h ? h.growth : 0) * 2, 0.05, 0.85);
    },
    apply: () => {},
  },
  {
    id: 'charm', scene: 'An employee so charming that the board members have hearts for eyes', name: 'Send your most charming person',
    desc: (g) => {
      const p = bestPresenter(g, 'cha');
      return p ? `${p.founder ? `You (Charm ${p.stats.cha}) present` : `${p.name} (Charm ${p.stats.cha}) presents`}. Reputation helps. Failing costs 3 rep.` : 'Nobody available to present.';
    },
    cond: (g) => !!bestPresenter(g, 'cha'),
    odds: (g) => {
      const p = bestPresenter(g, 'cha');
      return clamp(0.05 + p.stats.cha * 0.06 + (g.s.rep - 50) / 200, 0.05, 0.85);
    },
    apply: (g, ok) => { if (!ok) g.rep(-3); },
  },
  {
    id: 'scapegoat', scene: 'A goat in a suit standing in the doorway with a box of desk things', name: 'Sacrifice an executive',
    desc: (g) => {
      const p = priciest(g);
      return p ? `Fire ${p.name}, your highest-paid person, and blame them. −12 morale either way.` : 'Nobody left to blame.';
    },
    cond: (g) => !!priciest(g),
    odds: () => 0.55,
    apply: (g) => {
      const p = priciest(g);
      g.s.staff = g.s.staff.filter((e) => e !== p);
      dismissed(g, [p], 12, { layoff: true });
      g.log(`${p.name} "resigns to pursue other opportunities." Everyone knows.`, 'bad');
    },
  },
  // ---- class-specific ----
  {
    id: 'vision_deck', cls: 'pivot', scene: 'A slide with a sunrise on it and nothing else', name: 'The vision deck (no numbers)',
    desc: (g) => `Odds scale with Hype (${Math.round(g.s.c.meter)}). Costs 15 Hype either way.`,
    odds: (g) => clamp(g.s.c.meter / 110, 0.05, 0.9),
    apply: (g) => g.meter(-15),
  },
  {
    id: 'override_board', cls: 'emperor', scene: 'A single enormous finger pressing a red button', name: 'Founder Override the board',
    desc: () => 'Guaranteed. Costs hidden Institutional Trust and a new hostile director joins.',
    cond: (g) => !g.s.c.ousted,
    odds: () => 1,
    apply: (g) => { g.s.c.trust -= 1; g.s.c.hostile += 1; g.s.c.overrides += 1; },
  },
  {
    id: 'livestream', cls: 'technoking', scene: 'A boardroom full of directors, and a phone on a tripod', name: 'Livestream the board meeting',
    desc: () => '50/50. Win: +5 rep. Lose: +15 Heat, −8 rep.',
    odds: () => 0.5,
    apply: (g, ok) => { if (ok) g.rep(5); else { g.meter(15); g.rep(-8); } },
  },
  {
    id: 'favor', cls: 'patriarch', scene: 'An envelope sealed with black wax, sliding across a table', name: 'Call in a favor',
    desc: (g) => `Guaranteed. Costs 60 Influence (you have ${Math.round(g.s.c.meter)}).`,
    cond: (g) => g.s.c.meter >= 60,
    odds: () => 1,
    apply: (g) => g.meter(-60),
  },
];

