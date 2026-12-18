// Bot "players" used by the evals. They drive the engine exactly like the UI does (same public methods).
// Every policy is deterministic: randomness comes from a hash of (seed, quarter, step), never Math.random,
// so the same seed + policy always produces the same game.
import { Game } from '../js/engine.js';
import { UNIT_IDS, slotCap, slotPrice, salaryOf, signingCost, payroll, isOut, staffTotal } from '../js/staff.js';

const PERK_PRIORITY = ['extra_ap', 'analyst', 'consultant', 'bigger_hand', 'offshore', 'synergy', 'cayman', 'think_tank', 'hypeman', 'loyal_cfo', 'burner', 'fixer', 'kombucha', 'brand', 'prfirm', 'mulligan'];

// ---------------------------------------------------------------- tiny deterministic RNG for policies
function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}
function policyRng(g, tag) {
  let n = 0;
  return () => hash(`${g.s.seed}|${g.s.quarter}|${g.s.phase}|${tag}|${n++}`);
}

// ---------------------------------------------------------------- lookahead helpers
const clone = (g) => new Game(JSON.parse(JSON.stringify({ ...g.s, log: [] })));

/** Plays out the rest of the current quarter with default choices (no cards), so a decision can be scored. */
function finishQuarter(h) {
  const start = h.s.history.length;
  for (let guard = 0; guard < 30 && !h.s.over && h.s.history.length === start; guard++) {
    const s = h.s;
    if (s.phase === 'plan') {
      (s.staffNews || []).forEach((n, i) => { if (n.done === undefined) firstAffordableNews(h, i); });
      h.fillEmpty();
      h.confirmPlan();
    } else if (s.phase === 'event') {
      const ch = h.visibleChoices();
      const idx = ch.findIndex((c) => !c.cost || h.canAfford(c.cost));
      h.chooseEvent(Math.max(0, idx));
    } else if (s.phase === 'actions') h.endQuarter();
    else break;
  }
}
function firstAffordableNews(g, i) {
  for (let c = 0; c < 4; c++) if (g.resolveNews(i, c)) return;
}

/** How good a position is after the quarter ends: margin over target now plus future earning power. */
function value(g) {
  const h = clone(g);
  finishQuarter(h);
  const s = h.s;
  if (s.over && !s.over.win) return -1e6;
  const last = s.history[s.history.length - 1];
  const margin = last ? last.profit - last.target : 0;
  const strikePain = s.strikes >= s.maxStrikes - 1 ? 8 : 3;
  return Math.min(margin, 1) * 6 + margin * 0.5
    + s.revenue * s.growth * 6 - s.costs * 0.2 - payroll(h) * 0.4
    + s.morale * 0.03 + s.rep * 0.03 + Math.min(s.cash, 15) * 0.2 - Math.max(0, 4 - s.cash) * 2
    - s.skeletons * 0.05 - s.strikes * strikePain + (s.bonusScore || 0) * 0.3;
}
/** Average value over a few RNG offsets so one lucky roll doesn't decide. */
function score(g, act, samples = 3) {
  let tot = 0;
  for (let k = 0; k < samples; k++) {
    const h = clone(g);
    h.s.rngState = (h.s.rngState + (k + 1) * 7919) | 0;
    if (act(h) === false) return -Infinity;
    tot += value(h);
  }
  return tot / samples;
}
function bestOf(g, options, samples) {
  let best = null; let bv = -Infinity;
  for (const o of options) {
    const v = score(g, o.act, samples);
    if (v > bv) { bv = v; best = o; }
  }
  return { best, value: bv };
}

// ---------------------------------------------------------------- phases shared by policies
function reportPhase(g, pickBoard) {
  const s = g.s;
  if (s.board && !s.board.done) {
    const opts = g.boardOptions();
    g.boardChoose(opts.length ? pickBoard(opts) : 'skip');
    return;
  }
  if (s.perkChoices) {
    const ranked = [...s.perkChoices].sort((a, b) => rank(a) - rank(b));
    g.choosePerk(ranked[0]);
  }
  g.nextQuarter();
}
const rank = (id) => { const i = PERK_PRIORITY.indexOf(id); return i < 0 ? 99 : i; };

// ---------------------------------------------------------------- the "reasonable player"
// One-step lookahead: tries each option on a copy of the game and keeps whatever leaves the best position.
// It does not plan multiple quarters ahead, so it's a decent-but-not-perfect human stand-in.
export function greedyPolicy(g, stats = {}) {
  const s = g.s;
  const bump = (k, n = 1) => { stats[k] = (stats[k] || 0) + n; };
  if (s.phase === 'plan') {
    // 1. personal curveballs
    (s.staffNews || []).forEach((n, i) => {
      if (n.done !== undefined) return;
      const opts = [0, 1, 2, 3].map((c) => ({ c, act: (h) => h.resolveNews(i, c) }));
      const { best } = bestOf(g, opts, 2);
      if (!best || !g.resolveNews(i, best.c)) firstAffordableNews(g, i);
    });
    // 2. a person sees empty seats and hires for them, if the cash cushion allows (best stats per dollar first)
    for (let n = 0; n < 2; n++) {
      const seats = UNIT_IDS.reduce((a, u) => a + s.slots[u], 0);
      const working = s.staff.filter((e) => !isOut(g, e)).length;
      if (working >= seats || !s.candidates.length) break;
      const value$ = (c) => (staffTotal(c) + (c.rarity === 'legend' ? 8 : c.rarity === 'rare' ? 3 : 0)) / (0.2 + c.salary);
      const idx = s.candidates.reduce((bi, c, i) => (value$(c) > value$(s.candidates[bi]) ? i : bi), 0);
      const c = s.candidates[idx];
      if (s.cash - signingCost(c) - payroll(g) - c.salary < 5) break;
      if (g.hireCandidate(idx)) bump('hires'); else break;
    }
    // 3. hiring beyond that only if the lookahead likes it
    const base = score(g, (h) => { h.fillEmpty(); }, 2);
    const hires = s.candidates.map((c, i) => ({ i, act: (h) => { if (!h.hireCandidate(i)) return false; h.fillEmpty(); } }));
    const hire = bestOf(g, hires, 2);
    if (hire.best && hire.value > base + 0.3) { g.hireCandidate(hire.best.i); bump('hires'); }
    // 4. buy a seat if someone useful is on the bench and there's cash to spare
    const bench = s.staff.filter((e) => !e.unit && !e.founder);
    if (bench.length && s.cash > 10 + payroll(g)) {
      const u = UNIT_IDS.filter((x) => s.slots[x] < slotCap(g, x)).sort((a, b) => s.slots[a] - s.slots[b])[0];
      if (u && g.buySlot(u)) { bump('seats'); g.fillEmpty(); }
    }
    if (false) {
      const seats = UNIT_IDS.filter((u) => s.slots[u] < slotCap(g, u)).map((u) => ({ u, act: (h) => { if (!h.buySlot(u)) return false; h.fillEmpty(); } }));
      const seat = bestOf(g, seats, 2);
      const now = score(g, (h) => { h.fillEmpty(); }, 2);
      if (seat.best && seat.value > now + 0.3) { g.buySlot(seat.best.u); bump('seats'); }
    }
    // 5. fire dead weight sitting on the bench
    g.autoStaff();
    for (const e of s.staff.filter((x) => !x.unit && !x.founder)) {
      const keep = score(g, () => {}, 2);
      const cut = score(g, (h) => { h.fireStaff(e.id); }, 2);
      if (cut > keep + 0.2) { g.fireStaff(e.id); bump('fires'); }
    }
    g.autoStaff();
    g.confirmPlan();
  } else if (s.phase === 'event') {
    const opts = g.visibleChoices().map((c, i) => ({ act: (h) => h.chooseEvent(i), run: () => g.chooseEvent(i), ok: !c.cost || g.canAfford(c.cost) })).filter((o) => o.ok);
    for (const ab of g.cls.abilities || []) {
      if (ab.phases.includes('event') && g.abilityState(ab).ok) opts.push({ act: (h) => h.useAbility(ab.id), run: () => { g.useAbility(ab.id); bump(`ability:${ab.id}`); } });
    }
    const { best } = bestOf(g, opts, 3);
    (best || opts[0]).run();
  } else if (s.phase === 'actions') {
    for (let step = 0; step < 8 && s.phase === 'actions'; step++) {
      const opts = [{ id: 'end', act: () => {} }];
      s.hand.forEach((id, i) => { if (g.canPlay(id)) opts.push({ id, act: (h) => h.playCard(i), run: () => { g.playCard(i); bump(`card:${id}`); } }); });
      for (const ab of g.cls.abilities || []) {
        if (ab.phases.includes('actions') && g.abilityState(ab).ok) opts.push({ id: ab.id, act: (h) => h.useAbility(ab.id), run: () => { g.useAbility(ab.id); bump(`ability:${ab.id}`); } });
      }
      const { best } = bestOf(g, opts, 3);
      if (!best || best.id === 'end') break;
      best.run();
    }
    if (s.phase === 'actions') g.endQuarter();
  } else if (s.phase === 'report') {
    reportPhase(g, (opts) => opts.reduce((a, b) => (b.odds > a.odds ? b : a)).id);
  }
}

// ---------------------------------------------------------------- the button masher
// Random but legal choices. A floor: if this wins a lot, the game has no decisions in it.
export function randomPolicy(g, stats = {}) {
  const s = g.s;
  const rnd = policyRng(g, `r${s.history.length}${s.ap}`);
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  if (s.phase === 'plan') {
    (s.staffNews || []).forEach((n, i) => { if (n.done === undefined && !g.resolveNews(i, Math.floor(rnd() * 3))) firstAffordableNews(g, i); });
    if (s.candidates.length && rnd() < 0.4) g.hireCandidate(Math.floor(rnd() * s.candidates.length));
    if (rnd() < 0.2) g.buySlot(pick(UNIT_IDS));
    g.autoStaff();
    g.confirmPlan();
  } else if (s.phase === 'event') {
    for (const ab of g.cls.abilities || []) if (ab.phases.includes('event') && g.abilityState(ab).ok && rnd() < 0.5) g.useAbility(ab.id);
    if (s.phase === 'event') {
      const ch = g.visibleChoices();
      let idx = Math.floor(rnd() * ch.length);
      if (ch[idx].cost && !g.canAfford(ch[idx].cost)) idx = ch.findIndex((c) => !c.cost || g.canAfford(c.cost));
      g.chooseEvent(Math.max(0, idx));
    }
  } else if (s.phase === 'actions') {
    for (const ab of g.cls.abilities || []) if (ab.phases.includes('actions') && g.abilityState(ab).ok && rnd() < 0.6) g.useAbility(ab.id);
    for (let tries = 0; s.ap > 0 && tries < 10; tries++) {
      const playable = s.hand.map((id, i) => [id, i]).filter(([id]) => g.canPlay(id));
      if (!playable.length) break;
      const [id, i] = pick(playable);
      g.playCard(i);
      stats[`card:${id}`] = (stats[`card:${id}`] || 0) + 1;
    }
    if (s.phase === 'actions') g.endQuarter();
  } else if (s.phase === 'report') {
    reportPhase(g, (opts) => pick(opts).id);
  }
}

// ---------------------------------------------------------------- the passive player
// Auto-staffs, takes the first option everywhere, never plays a card. Shows what the game does "on its own".
export function idlePolicy(g) {
  const s = g.s;
  if (s.phase === 'plan') {
    (s.staffNews || []).forEach((n, i) => { if (n.done === undefined) firstAffordableNews(g, i); });
    g.autoStaff();
    g.confirmPlan();
  } else if (s.phase === 'event') {
    const ch = g.visibleChoices();
    g.chooseEvent(Math.max(0, ch.findIndex((c) => !c.cost || g.canAfford(c.cost))));
  } else if (s.phase === 'actions') g.endQuarter();
  else if (s.phase === 'report') reportPhase(g, () => 'skip');
}

export const POLICIES = { greedy: greedyPolicy, random: randomPolicy, idle: idlePolicy };

/** Plays one full run. `onStep(g)` is called after every decision (used by invariant checks). */
export function playRun(classId, seed, policy, { onStep, stats = {}, stopAtQuarter } = {}) {
  const g = Game.newRun(classId, seed);
  return continueRun(g, policy, { onStep, stats, stopAtQuarter });
}
export function continueRun(g, policy, { onStep, stats = {}, stopAtQuarter } = {}) {
  let steps = 0;
  while (!g.s.over) {
    if (stopAtQuarter && g.s.quarter >= stopAtQuarter && g.s.phase === 'plan') break;
    const before = JSON.stringify([g.s.phase, g.s.quarter, g.s.ap, g.s.history.length, g.s.staffNews, g.s.board]);
    policy(g, stats);
    steps++;
    onStep?.(g);
    if (steps > 400) throw new Error(`run did not finish (stuck in phase "${g.s.phase}" at Q${g.s.quarter})`);
    const after = JSON.stringify([g.s.phase, g.s.quarter, g.s.ap, g.s.history.length, g.s.staffNews, g.s.board]);
    if (before === after && !g.s.over) throw new Error(`policy made no progress in phase "${g.s.phase}" at Q${g.s.quarter}`);
  }
  return { g, stats, steps };
}

export { salaryOf, signingCost, slotPrice };
