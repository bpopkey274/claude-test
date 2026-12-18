// Headless balance check: plays many runs with a simple bot per class.
// Usage: node tools/sim.js [runs]
import { Game, MAX_QUARTERS } from '../js/engine.js';
import { CEOS } from '../js/ceos.js';
import { ACTIONS } from '../js/content.js';

const runs = Number(process.argv[2] || 400);
const clone = (g) => new Game(JSON.parse(JSON.stringify(g.s)));
// value of a state after finishing the quarter: margin over target now + future earning power
function value(g) {
  const h = clone(g);
  if (h.s.phase === 'actions') h.endQuarter();
  if (h.s.over && !h.s.over.win) return -1e6;
  const last = h.s.history[h.s.history.length - 1];
  const margin = last ? last.profit - last.target : 0;
  return Math.min(margin, 1) * 6 + margin * 0.5 + h.s.revenue * h.s.growth * 6 - h.s.costs * 0.2 + h.s.morale * 0.03 + h.s.rep * 0.03 + Math.min(h.s.cash, 15) * 0.2 - h.s.skeletons * 0.05 - h.s.strikes * 3;
}
function smartBot(g) {
  let guard = 0;
  while (!g.s.over && guard++ < 500) {
    const s = g.s;
    if (s.phase === 'plan') {
      // hire the best-value candidate if we can afford it and have room
      const tot = (e) => e.stats.cre + e.stats.gri + e.stats.cha + e.stats.int;
      const order = s.candidates.map((c, i) => [tot(c) / c.salary, i]).sort((a, b) => b[0] - a[0]);
      if (order.length && s.staff.length < 9 && s.cash > 12) g.hireCandidate(order[0][1]);
      g.autoStaff();
      g.confirmPlan();
    } else if (s.phase === 'event') {
      const opts = g.visibleChoices().map((c, i) => ['c', i]).filter(([, i]) => { const c = g.visibleChoices()[i]; return !c.cost || g.canAfford(c.cost); });
      for (const ab of g.cls.abilities || []) if (ab.phases.includes('event') && g.abilityState(ab).ok) opts.push(['a', ab.id]);
      let best = null, bv = -Infinity;
      for (const o of opts) {
        let tot = 0;
        for (let k = 0; k < 4; k++) { const h = clone(g); h.s.rngState += k * 7919; o[0] === 'c' ? h.chooseEvent(o[1]) : h.useAbility(o[1]); tot += value(h); }
        if (tot > bv) { bv = tot; best = o; }
      }
      best[0] === 'c' ? g.chooseEvent(best[1]) : g.useAbility(best[1]);
    } else if (s.phase === 'actions') {
      for (let step = 0; step < 6; step++) {
        const opts = [['end']];
        s.hand.forEach((id, i) => { if (g.canPlay(id)) opts.push(['p', i]); });
        for (const ab of g.cls.abilities || []) if (ab.phases.includes('actions') && g.abilityState(ab).ok) opts.push(['a', ab.id]);
        let best = null, bv = -Infinity;
        for (const o of opts) {
          let tot = 0;
          for (let k = 0; k < 4; k++) { const h = clone(g); h.s.rngState += k * 7919; if (o[0] === 'p') h.playCard(o[1]); else if (o[0] === 'a') h.useAbility(o[1]); tot += value(h); }
          if (tot > bv) { bv = tot; best = o; }
        }
        if (best[0] === 'end') break;
        best[0] === 'p' ? g.playCard(best[1]) : g.useAbility(best[1]);
      }
      if (s.phase === 'actions') g.endQuarter();
    } else if (s.phase === 'report') {
      if (s.perkChoices) g.choosePerk(s.perkChoices[0]);
      g.nextQuarter();
    }
  }
}
function bot(g, smart) {
  let guard = 0;
  while (!g.s.over && guard++ < 500) {
    const s = g.s;
    if (s.phase === 'plan') {
      if (s.candidates.length && Math.random() < 0.4) g.hireCandidate(Math.floor(Math.random() * s.candidates.length));
      g.autoStaff();
      g.confirmPlan();
    } else if (s.phase === 'event') {
      for (const ab of g.cls.abilities || []) if (ab.phases.includes('event') && g.abilityState(ab).ok && Math.random() < 0.5) g.useAbility(ab.id);
      if (s.phase === 'event') {
        const ch = g.visibleChoices();
        let idx = Math.floor(Math.random() * ch.length);
        if (ch[idx].cost && !g.canAfford(ch[idx].cost)) idx = ch.findIndex((c) => !c.cost || g.canAfford(c.cost));
        g.chooseEvent(Math.max(0, idx));
      }
    } else if (s.phase === 'actions') {
      for (const ab of g.cls.abilities || []) if (ab.phases.includes('actions') && g.abilityState(ab).ok && Math.random() < 0.6) g.useAbility(ab.id);
      let tries = 0;
      while (s.ap > 0 && tries++ < 10) {
        const playable = s.hand.map((id, i) => [id, i]).filter(([id]) => g.canPlay(id));
        if (!playable.length) break;
        const [, i] = playable[Math.floor(Math.random() * playable.length)];
        g.playCard(i);
      }
      if (s.phase === 'actions') g.endQuarter();
    } else if (s.phase === 'report') {
      if (s.perkChoices) g.choosePerk(s.perkChoices[0]);
      g.nextQuarter();
    }
  }
  // round-trip through JSON to make sure state is serialisable
  JSON.parse(JSON.stringify(g.s));
}
if (process.env.TRACE) { const g = Game.newRun(process.env.TRACE, 'trace1'); smartBot(g); for (const l of g.s.log) console.log('Q'+l.q, l.msg); for (const h of g.s.history) console.log(JSON.stringify(h)); process.exit(0); }
for (const id of Object.keys(CEOS)) {
  let wins = 0, q = 0, score = 0; const reasons = {};
  for (let i = 0; i < runs; i++) {
    const g = Game.newRun(id, 'sim' + i);
    (process.env.SMART ? smartBot : bot)(g);
    if (g.s.over.win) wins++;
    q += g.s.quarter; score += g.score();
    const r = g.s.over.reason.split('.')[0]; reasons[r] = (reasons[r] || 0) + 1;
  }
  console.log(`${id.padEnd(11)} win ${(wins / runs * 100).toFixed(0)}%  avgQ ${(q / runs).toFixed(1)}  avgScore ${(score / runs).toFixed(1)}`, reasons);
}
