// Bot "players" used by the evals. They drive the engine exactly like the UI does (same public methods).
// Every policy is deterministic: randomness comes from a hash of (seed, quarter, step), never Math.random,
// so the same seed + policy always produces the same game.
import { Game } from '../js/engine.js';
import { PERKS } from '../js/perks.js';
import { UNIT_IDS, assign, contribution, unitMembers, slotCap, slotPrice, salaryOf, signingCost, payroll, isOut, staffTotal } from '../js/staff.js';

// How much a Perk is worth to this run. A person leans into the playstyle they already have, and skips what doesn't fit.
const PERK_BASE = {
  extra_ap: 7, synergy: 5, bigger_hand: 4.5, think_tank: 5, hypeman: 5, loyal_cfo: 4, burner: 4, kombucha: 3, prfirm: 2.5, mulligan: 2.5, fixer: 3,
  scapegoat: 5, severance: 4.5, openfloor: 4, skeletoncrew: 4.5, badpress: 3.5, shredder: 4.5, hats: 5, lonewolf: 4, tenx: 5, burning: 3, hamster: 5, nappods: 2.5,
};
function perkValue(g, id) {
  const s = g.s;
  const p = PERKS[id];
  let v = PERK_BASE[id] ?? 3;
  if (p.style) v += 2.5 * s.perks.filter((x) => PERKS[x].style === p.style).length;
  if (id === 'fixer') v += s.skeletons / 12 - 6 * s.perks.filter((x) => PERKS[x].style === 'closet').length;
  if (id === 'badpress' || id === 'skeletoncrew') v += s.skeletons / 12 - (g.has('fixer') ? 5 : 0);
  if (id === 'kombucha') v += s.morale < 40 ? 3 : 0;
  if (id === 'prfirm') v += s.rep < 35 ? 1.5 : 0;
  if (id === 'burning' || id === 'nappods') v += s.classId === 'technoking' ? 2 : 0; // people burn out there anyway
  if (id === 'lonewolf' || id === 'hats') v -= Math.max(0, s.staff.length - 10) * 0.3; // too late to be a tiny team
  return v;
}
const pickPerk = (g) => [...g.s.perkChoices].sort((a, b) => perkValue(g, b) - perkValue(g, a))[0];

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
      if (!h.s.perks.some((id) => PERKS[id].style === 'tiny')) h.fillEmpty();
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
    - (s.classId === 'emperor' ? Math.max(0, s.c.hostile - 2) * 2 + Math.max(0, 6 - s.c.trust) : 0) // the board is on the Stats tab, and it's what ends these runs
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
function reportPhase(g, pickBoard, pickOne) {
  const s = g.s;
  if (s.board && !s.board.done) {
    const opts = g.boardOptions();
    g.boardChoose(opts.length ? pickBoard(opts) : 'skip');
    return;
  }
  if (s.perkChoices) {
    g.choosePerk(pickOne(g));
  }
  g.nextQuarter();
}

/** With an Axe Perk, look for people worth more gone than here: hire-and-fire, or trading out the weakest. */
function theAxe(g, bump) {
  for (let n = 0; n < 3; n++) {
    const s = g.s;
    const now = score(g, (h) => { h.autoStaff(); }, 2);
    const weakest = s.staff.filter((e) => !e.founder && e.trait !== 'loyal').sort((a, b) => staffTotal(a) - staffTotal(b))[0];
    const opts = s.candidates.map((c, i) => ({ act: (h) => { if (!h.hireCandidate(i)) return false; h.fireStaff(c.id); h.autoStaff(); }, run: () => { g.hireCandidate(i); g.fireStaff(c.id); } }));
    if (weakest) opts.push({ act: (h) => { h.fireStaff(weakest.id); h.autoStaff(); }, run: () => g.fireStaff(weakest.id) });
    const { best, value: v } = bestOf(g, opts, 2);
    // the lookahead only sees this quarter, so count what a goat is worth for the rest of the run
    const goat = g.has('scapegoat') && (s.perkData.goats || 0) < 30 ? 0.6 : 0;
    if (!best || v + goat <= now + 0.2) break;
    best.run();
    bump('fires');
  }
  g.autoStaff();
}

/** Fill every seat, or, with a Tiny Team Perk, check whether leaving someone alone in a department scores better. */
function staffing(g) {
  g.autoStaff();
  if (!g.s.perks.some((id) => PERKS[id].style === 'tiny')) return;
  for (const u of UNIT_IDS) {
    const alone = (h) => {
      const people = unitMembers(h, u).sort((a, b) => contribution(h, b, u) - contribution(h, a, u));
      const keep = people.find((e) => e.founder) || people[0];
      people.forEach((e) => { if (e !== keep) assign(h, e.id, null); });
    };
    if (unitMembers(g, u).length > 1 && score(g, alone, 2) > score(g, () => {}, 2) + 0.1) alone(g);
  }
}

// ---------------------------------------------------------------- the "reasonable player"
// One-step lookahead: tries each option on a copy of the game and keeps whatever leaves the best position.
// It does not plan multiple quarters ahead, so it's a decent-but-not-perfect human stand-in.
/** A person reads the Feed: once the board starts hiring consultants, stop overruling it. */
const boardIsRestless = (g) => g.s.classId === 'emperor' && (g.s.c.trust <= 4 || g.s.c.hostile >= 4);

export function greedyPolicy(g, stats = {}) {
  const s = g.s;
  const bump = (k, n = 1) => { stats[k] = (stats[k] || 0) + n; };
  if (s.phase === 'draft') { g.choosePerk(pickPerk(g)); return; }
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
    // 5. fire dead weight sitting on the bench
    g.autoStaff();
    for (const e of s.staff.filter((x) => !x.unit && !x.founder)) {
      const keep = score(g, () => {}, 2);
      const cut = score(g, (h) => { h.fireStaff(e.id); }, 2);
      if (cut > keep + 0.2) { g.fireStaff(e.id); bump('fires'); }
    }
    if (s.perks.some((id) => PERKS[id].style === 'axe')) theAxe(g, bump);
    staffing(g);
    g.confirmPlan();
  } else if (s.phase === 'event') {
    const opts = g.visibleChoices().map((c, i) => ({ act: (h) => h.chooseEvent(i), run: () => g.chooseEvent(i), ok: !c.cost || g.canAfford(c.cost) })).filter((o) => o.ok);
    for (const ab of g.cls.abilities || []) {
      if (ab.phases.includes('event') && g.abilityState(ab).ok && !(ab.id === 'override' && boardIsRestless(g))) opts.push({ act: (h) => h.useAbility(ab.id), run: () => { g.useAbility(ab.id); bump(`ability:${ab.id}`); } });
    }
    const { best } = bestOf(g, opts, 3);
    (best || opts[0]).run();
  } else if (s.phase === 'actions') {
    for (let step = 0; step < 8 && s.phase === 'actions'; step++) {
      const opts = [{ id: 'end', act: () => {} }];
      s.hand.forEach((id, i) => { if (g.canPlay(id)) opts.push({ id, act: (h) => h.playCard(i), run: () => { g.playCard(i); bump(`card:${id}`); } }); });
      for (const ab of g.cls.abilities || []) {
        if (ab.phases.includes('actions') && g.abilityState(ab).ok && !(ab.id === 'override' && boardIsRestless(g))) opts.push({ id: ab.id, act: (h) => h.useAbility(ab.id), run: () => { g.useAbility(ab.id); bump(`ability:${ab.id}`); } });
      }
      if (g.perkState('shredder').ok) opts.push({ id: 'shredder', act: (h) => { h.usePerk('shredder'); }, run: () => g.usePerk('shredder') });
      const { best } = bestOf(g, opts, 3);
      if (best?.id === 'end' && s.ap > 0 && g.usePerk('mulligan')) continue;
      if (!best || best.id === 'end') break;
      best.run();
    }
    if (s.phase === 'actions') g.endQuarter();
  } else if (s.phase === 'report') {
    reportPhase(g, (opts) => opts.reduce((a, b) => (b.odds > a.odds ? b : a)).id, pickPerk);
  }
}

// ---------------------------------------------------------------- the button masher
// Random but legal choices. A floor: if this wins a lot, the game has no decisions in it.
export function randomPolicy(g, stats = {}) {
  const s = g.s;
  const rnd = policyRng(g, `r${s.history.length}${s.ap}`);
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  if (s.phase === 'draft') { g.choosePerk(pick(s.perkChoices)); return; }
  for (const id of s.perks) if (g.perkState(id).ok && rnd() < 0.3) g.usePerk(id);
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
    reportPhase(g, (opts) => pick(opts).id, (x) => pick(x.s.perkChoices));
  }
}

// ---------------------------------------------------------------- the passive player
// Auto-staffs, takes the first option everywhere, never plays a card. Shows what the game does "on its own".
export function idlePolicy(g) {
  const s = g.s;
  if (s.phase === 'draft') { g.choosePerk(s.perkChoices[0]); return; }
  if (s.phase === 'plan') {
    (s.staffNews || []).forEach((n, i) => { if (n.done === undefined) firstAffordableNews(g, i); });
    g.autoStaff();
    g.confirmPlan();
  } else if (s.phase === 'event') {
    const ch = g.visibleChoices();
    g.chooseEvent(Math.max(0, ch.findIndex((c) => !c.cost || g.canAfford(c.cost))));
  } else if (s.phase === 'actions') g.endQuarter();
  else if (s.phase === 'report') reportPhase(g, () => 'skip', (x) => x.s.perkChoices[0]);
}

export const POLICIES = { greedy: greedyPolicy, random: randomPolicy, idle: idlePolicy };

/** Plays one full run. `onStep(g)` is called after every decision (used by invariant checks). */
/** `perks` forces the opening Perks, to test a combination. */
export function playRun(classId, seed, policy, { onStep, stats = {}, stopAtQuarter, perks } = {}) {
  const g = Game.newRun(classId, seed);
  if (perks) {
    g.s.perkChoices = [perks[0]];
    g.choosePerk(perks[0]);
    perks.slice(1).forEach((id) => { g.s.perks.push(id); PERKS[id].apply?.(g); });
  }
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
