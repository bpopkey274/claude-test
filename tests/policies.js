// Bot "players" used by the evals. They drive the engine exactly like the UI does (same public methods).
// Every policy is deterministic: randomness comes from a hash of (seed, quarter, step), never Math.random,
// so the same seed + policy always produces the same game.
import { Game, MAX_QUARTERS } from '../js/engine.js';
import { ACTIONS, setsUp } from '../js/actions.js';
import { SAFE } from '../js/agendas.js';
import { PERKS } from '../js/perks.js';
import { PITCHES, argument } from '../js/board.js';

// How much a Perk is worth to this run. A person leans into the playstyle they already have, and skips what doesn't fit.
const PERK_BASE = {
  extra_ap: 8, synergy: 5.5, bigger_hand: 4, think_tank: 4, hypeman: 5, loyal_cfo: 4, burner: 3.5, kombucha: 3, prfirm: 2.5, mulligan: 3, fixer: 3,
  scapegoat: 5, severance: 4.5, openfloor: 4.5, skeletoncrew: 4.5, badpress: 4, shredder: 4.5, hats: 4.5, lonewolf: 4, tenx: 5, burning: 3.5, hamster: 5.5, nappods: 3,
  newbox: 6, ribbon: 5, sequel: 5, wake: 3.5, uncancelled: 3.5, compost: 4,
  pallbearers: 5, fallguys: 5, awake: 4, offbooks: 3.5, defense: 5, undead: 6,
};
function perkValue(g, id) {
  const s = g.s;
  const p = PERKS[id];
  let v = PERK_BASE[id] ?? 3;
  if (g.has(id)) return v + 3; // a higher tier of something the run is built on already
  if (p.style) v += 2.5 * s.perks.filter((x) => PERKS[x].style === p.style).length;
  if (id === 'fixer') v += s.skeletons / 12 - 6 * s.perks.filter((x) => PERKS[x].style === 'closet').length;
  if (id === 'badpress' || id === 'skeletoncrew') v += s.skeletons / 12 - (g.has('fixer') ? 5 : 0);
  if (id === 'kombucha') v += s.morale < 40 ? 3 : 0;
  if (id === 'burning' || id === 'nappods') v += s.classId === 'technoking' ? 2 : 0; // people burn out there anyway
  if (id === 'lonewolf' || id === 'hats') v -= Math.max(0, s.people.length - 5) * 0.6; // too late to be a tiny team
  return v;
}
const pickPerk = (g) => {
  const best = () => [...g.s.perkChoices].sort((a, b) => perkValue(g, b) - perkValue(g, a))[0];
  if (g.s.phase !== 'draft' && perkValue(g, best()) < 6) g.vetoPerks();
  return best();
};
/** Who to hire: the most skill points for what the products still need, and whoever has to leave for it. A Tiny Team stays tiny. */
function hire(g) {
  const { s } = g;
  if ((g.has('hats') || g.has('lonewolf')) && s.people.length >= 3) return g.passRecruits();
  const after = (h) => { h.s.products.forEach((p) => { p.age += 1; }); return h.forecast(); };
  const now = after(clone(g));
  const options = s.recruits.flatMap((who, i) => [null, ...(g.whyNotRecruit(who) ? s.people.filter((e) => !e.founder).map((e) => e.id) : [])].filter((out) => !g.whyNotRecruit(who, out)).map((out) => {
    const h = clone(g);
    h.s.queue = [h.s.queue[0], { kind: 'agenda' }]; // look at the company right after, before anything else happens
    h.recruit(i, out);
    return { i, out, v: after(h) - now + (out ? 0 : 0.5) };
  }));
  const best = options.sort((a, b) => b.v - a.v)[0];
  return best && best.v > 0 ? g.recruit(best.i, best.out) : g.passRecruits();
}

// How far under the next Target the company may be before an Agenda is too much of a risk, and how much the bot likes it.
const AGENDA = { stretch: [-0.1, 3], bet: [-0.2, 4], customer: [-0.25, 2.5], allhands: [-0.2, 1.5], books: [-0.4, 1.5], storm: [-0.4, 1.5], marathon: [-0.2, 2] };
/** A person takes a risk when the next quarter looks good without doing anything, and plays it safe one Strike from the end. */
function pickAgenda(g) {
  const { s } = g;
  const quiet = clone(g);
  quiet.chooseAgenda(SAFE);
  const room = (quiet.forecast() - quiet.target()) / quiet.target() - (s.strikes >= s.maxStrikes - 1 ? 0.15 : 0);
  const fits = s.agendaChoices.filter((id) => AGENDA[id] && room >= AGENDA[id][0]).sort((a, b) => AGENDA[b][1] - AGENDA[a][1]);
  return fits[0] || SAFE;
}

// ---------------------------------------------------------------- tiny deterministic RNG for policies
function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}
function policyRng(g, tag) { let n = 0; return () => hash(`${g.s.seed}|${g.s.quarter}|${g.s.phase}|${tag}|${n++}`); }

// ---------------------------------------------------------------- lookahead
const clone = (g) => new Game(JSON.parse(JSON.stringify({ ...g.s, log: [], vps: [], history: [], seg: g.s.seg && { ...g.s.seg, products: {}, moments: [] } })));
/** Cheap copies for the two things looked at most: products getting older, and people changing seats. */
const older = (g) => new Game({ ...g.s, products: g.s.products.map((p) => ({ ...p })) });
const seated = (g) => new Game({ ...g.s, people: g.s.people.map((e) => ({ ...e })) });

/** How good a position is: this quarter's forecast against the Target, then what the same company earns in the next two. */
function value(h) {
  const { s } = h;
  if (s.over) return s.over.win ? 1e6 : -1e6;
  const margin = (x, t) => Math.min((x - t) / t, 0.25) * 9 + ((x - t) / t) * 2;
  let v = margin(h.forecast(), h.target()) * (s.strikes >= s.maxStrikes - 1 ? 2 : 1);
  const left = Math.min(2, MAX_QUARTERS - s.quarter);
  if (left > 0) {
    const f = older(h);
    for (let k = 1; k <= left; k++) {
      f.s.products.forEach((p) => { f.grow(p); p.q = 1; });
      f.s.qmult = 1; f.s.quarter += 1;
      v += margin(f.rate().total, h.target() * 1.3 ** k) * (k === 1 ? 0.9 : 0.6);
    }
  }
  if (s.nextBoard && s.nextBoard.quarter === s.quarter) v += s.people.length * 0.3 - (s.boardBonus || 0) * 0.8;
  return v + Math.min(s.cash, 14) * 0.12 - Math.max(0, 1.5 - s.cash) * 2 + s.morale * 0.012 + s.rep * 0.01
    + s.people.reduce((a, e) => a + e.level * 0.12 + e.mood * 0.3, 0) - s.skeletons * (h.has('skeletoncrew') || h.has('badpress') ? 0 : 0.03);
}
function score(g, act, samples = 1) {
  let tot = 0;
  for (let k = 0; k < samples; k++) {
    const h = clone(g);
    h.s.rngState = (h.s.rngState + (k + 1) * 7919) | 0;
    if (act(h) === false) return -Infinity;
    tot += value(h);
  }
  return tot / samples;
}
function bestOf(g, options) {
  let best = null; let bv = -Infinity;
  for (const o of options) { const v = score(g, o.act, o.samples || 1) + (o.bonus || 0); if (v > bv) { bv = v; best = o; } }
  return { best, value: bv };
}

/** Everything a player could press in the Plan. `id` is what the evals count. */
export function planOptions(g) {
  const { s } = g;
  const opts = [];
  const add = (id, act, extra = {}) => opts.push({ id, act, ...extra });
  s.offers.forEach((o, i) => {
    if (g.whyNotOffer(i)) return;
    const a = ACTIONS[o.id];
    const next = s.offers.some((x, k) => k !== i && setsUp(a, ACTIONS[x.id]) && !g.isCombo(ACTIONS[x.id]) && !g.whyNotOffer(k)); // it only looks one step ahead, so a Combo needs a nudge
    const extra = { samples: a.gamble ? 3 : 1, bonus: (o.id === 'moonshot' ? 1 : 0) + (next && s.ap > 1 ? 0.25 : 0) };
    if (a.target) g.targetsOf(a).forEach((t) => add(`action:${o.id}`, (h) => h.take(i, t.uid || t.id), extra));
    else add(`action:${o.id}`, (h) => h.take(i), extra);
  });
  if (g.ball) s.offers.forEach((o, i) => { if (!o.done && s.ap > 0) add('counter', (h) => h.counter(i), { bonus: 0.25 }); }); // what a Curveball costs isn't in the forecast

  s.launchable.forEach((id) => { if (!g.whyNotLaunch(id)) add('launch', (h) => h.launch(id)); });
  s.products.forEach((p) => {
    if (!g.whyNotRelaunch(p)) add('relaunch', (h) => h.doRelaunch(p.uid));
    if (s.products.length > 2) add('kill', (h) => h.bury(p.uid));
  });
  g.powers('plan').forEach((a) => {
    if (g.whyNotPower(a)) return;
    if (a.target) g.targetsOf(a).forEach((t) => add(`power:${a.id}`, (h) => h.usePower(a.id, t.uid || t.id), { samples: 3 }));
    else add(`power:${a.id}`, (h) => h.usePower(a.id), { samples: 3, bonus: a.id === 'whisper' && g.s.nextBoard?.quarter === s.quarter ? 2 : 0 });
  });
  s.perks.forEach((id) => {
    if (g.whyNotPerk(id) || id === 'mulligan') return;
    const { use } = PERKS[id];
    if (use.target) g.targetsOf(use).forEach((t) => add(`perk:${id}`, (h) => h.usePerk(id, t.uid)));
    else add(`perk:${id}`, (h) => h.usePerk(id));
  });
  return opts;
}

/** Everyone to the seat where the company earns most, one person at a time. */
function seating(g) {
  for (let round = 0; round < 2; round++) {
    let moved = false;
    for (const e of g.s.people) {
      let best = null; let bv = value(g) + 0.05;
      for (const p of g.s.products) {
        if (p.uid === e.on) continue;
        const h = seated(g);
        if (!h.move(e.id, p.uid)) continue;
        const v = value(h);
        if (v > bv) { bv = v; best = p.uid; }
      }
      if (best) { g.move(e.id, best); moved = true; }
    }
    if (!moved) break;
  }
}

// ---------------------------------------------------------------- the "reasonable player"
// One-step lookahead: tries each option on a copy of the game and keeps whatever leaves the best position.
// It does not plan ahead beyond that, so it's a decent-but-not-perfect human stand-in.
export function greedyPolicy(g, stats = {}) {
  const { s } = g;
  const bump = (k, n = 1) => { stats[k] = (stats[k] || 0) + n; };
  if (s.phase === 'draft') { g.choosePerk(pickPerk(g)); return; }
  if (s.phase === 'plan') {
    for (let step = 0; step < 12 && !s.over; step++) {
      seating(g);
      const now = value(g);
      const { best, value: v } = bestOf(g, planOptions(g));
      if (!best || v <= now + 0.05) { if (s.ap > 0 && g.usePerk('mulligan')) continue; break; }
      best.act(g);
      bump(best.id);
    }
    seating(g);
    g.run();
  } else if (s.phase === 'run') {
    if (!s.stop) { g.endQuarter(100); return; }
    const opts = g.choices().map((c, i) => ({ i, ok: !c.locked, samples: 4, act: (h) => h.answer(i) })).filter((o) => o.ok);
    g.powers('stop').forEach((a) => { if (!g.whyNotPower(a)) opts.push({ power: a.id, samples: 1, bonus: -0.8, act: (h) => h.usePower(a.id) }); });
    const { best } = bestOf(g, opts);
    if (best.power) bump(`power:${best.power}`);
    best.act(g);
  } else if (s.phase === 'after') after(g, pickPerk, (x) => { const id = pickAgenda(x); bump(`agenda:${id}`); return id; });
}

/** The person who moves a director most goes first; the pitch goes where it finishes someone off. */
function argueWell(g) {
  const { board, people } = g.s;
  const open = board.directors.map((d, i) => ({ d, i })).filter((x) => x.d.left > 0).sort((a, b) => a.d.left - b.d.left);
  const target = open[0];
  const usable = board.pitches.filter((id) => !PITCHES[id].can || PITCHES[id].can(g) === true);
  const own = usable.find((id) => PITCHES[id].cls); // your CEO's own pitch is the better one
  if (!board.pitched && usable.length && (own === 'override_board' || board.round > 2 || target.d.left <= 2)) { // whoever is hardest to talk to gets overridden, unless two are done
    g.pitch(own || usable[0], own === 'override_board' ? open[Math.min(1, open.length - 1)].i : target.i);
    return;
  }
  const best = people.filter((e) => !board.spoke.includes(e.id) && !g.isOut(e)).flatMap((e) => open.slice(0, 2).map((x) => ({ e, i: x.i, n: Math.min(argument(g, e, x.d), x.d.left) }))).sort((a, b) => b.n - a.n)[0];
  if (!best || !g.argue(best.e.id, best.i)) g.concede();
}
function after(g, pick, agenda, hiring = hire) {
  const { now } = g;
  if (now.kind === 'promote') g.promote(0);
  else if (now.kind === 'recruit') hiring(g);
  else if (now.kind === 'board') { if (g.s.board.result) g.leaveBoard(); else argueWell(g); } else if (now.kind === 'perk') g.choosePerk(pick(g)); else if (now.kind === 'agenda') g.chooseAgenda(agenda(g));
}

// ---------------------------------------------------------------- the casual player
// Somebody playing for the first time, paying attention but not working anything out: launches into a free floor, relaunches
// what is Fading, moves someone when the screen shows it clearly helps, plays whatever Actions catch their eye, on
// the Curveball when the screen says it handles it, hires somebody who fits, and answers whatever. No lookahead. Don't make it cleverer to make a number pass: it stands for a person.
export function casualPolicy(g, stats = {}) {
  const { s } = g;
  const rnd = policyRng(g, `c${s.history.length}${s.week}${s.queue.length}${s.board?.round || 0}`);
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  if (s.phase === 'draft') g.choosePerk(pick(s.perkChoices));
  else if (s.phase === 'plan') {
    const did = (id, ok) => { if (ok) stats[id] = (stats[id] || 0) + 1; };
    if (g.freeFloors > 0 && s.launchable.length) did('launch', g.launch(pick(s.launchable)));
    s.products.forEach((p) => { if (p.demand < 35 && p.age > 0) did('relaunch', g.doRelaunch(p.uid)); });
    const handles = s.offers.findIndex((o) => !o.done && g.counters(ACTIONS[o.id]));
    if (handles >= 0) did('counter', g.counter(handles));
    for (let i = 0; i < 6 && s.ap > 0; i++) {
      const open = s.offers.map((_, n) => n).filter((n) => !g.whyNotOffer(n));
      if (!open.length) break;
      const n = pick(open);
      const a = ACTIONS[s.offers[n].id];
      const to = a.target ? pick(g.targetsOf(a)) : null;
      did(`action:${s.offers[n].id}`, g.take(n, to && (to.uid || to.id)));
      if (!s.offers[n].done) break;
    }
    seatByEye(g);
    g.run();
  } else if (s.phase === 'run') {
    if (!s.stop) { g.endQuarter(100); return; }
    g.answer(pick(g.choices().map((c, i) => ({ c, i })).filter((x) => !x.c.locked)).i);
  } else if (s.phase === 'after') after(g, (x) => pick(x.s.perkChoices), (x) => pick(x.s.agendaChoices), (x) => hireSomebody(x, pick));
}
/** Somebody who fits. If nobody does, they don't work out a swap. */
function hireSomebody(g, pick) {
  const fits = g.s.recruits.map((_, i) => i).filter((i) => !g.whyNotRecruit(g.s.recruits[i]));
  if (fits.length) g.recruit(pick(fits)); else g.passRecruits();
}
/** One look round the office: each person moves once, if the screen says it's clearly better. */
function seatByEye(g) {
  for (const e of g.s.people) {
    const now = g.forecast();
    let best = null; let bv = Math.max(0.2, Math.abs(now) * 0.03);
    for (const p of g.s.products) {
      if (p.uid === e.on || g.team(p).length >= 3) continue;
      const gain = g.ifMoved(e.id, p.uid).forecast - now;
      if (gain > bv) { bv = gain; best = p.uid; }
    }
    if (best) g.move(e.id, best);
  }
}

// ---------------------------------------------------------------- the button masher
// Random but legal choices. A floor: if this wins a lot, the game has no decisions in it.
export function randomPolicy(g, stats = {}) {
  const { s } = g;
  const rnd = policyRng(g, `r${s.history.length}${s.ap}${s.week}${s.queue.length}${s.board?.round || 0}`);
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  if (s.phase === 'draft') g.choosePerk(pick(s.perkChoices));
  else if (s.phase === 'plan') {
    for (let i = 0; i < 6 && !s.over; i++) {
      const opts = planOptions(g).filter((o) => o.id !== 'kill' || rnd() < 0.2);
      if (!opts.length) break;
      const o = pick(opts); o.act(g); stats[o.id] = (stats[o.id] || 0) + 1;
    }
    if (s.products.length) s.people.forEach((e) => { if (rnd() < 0.25) g.move(e.id, pick(s.products).uid); });
    g.run();
  } else if (s.phase === 'run') {
    if (!s.stop) { g.endQuarter(Math.floor(rnd() * 200)); return; }
    const open = g.choices().map((c, i) => ({ c, i })).filter((x) => !x.c.locked);
    const power = g.powers('stop').find((a) => !g.whyNotPower(a));
    if (power && rnd() < 0.3) g.usePower(power.id); else g.answer(pick(open).i);
  } else if (s.phase === 'after') {
    const { now } = g;
    if (now.kind === 'board' && !s.board.result) {
      const open = s.people.filter((e) => !s.board.spoke.includes(e.id) && !g.isOut(e));
      const dirs = s.board.directors.map((d, i) => ({ d, i })).filter((x) => x.d.left > 0);
      if (!s.board.pitched && rnd() < 0.4 && g.pitch(pick(s.board.pitches), pick(dirs).i)) return;
      if (!open.length || !g.argue(pick(open).id, pick(dirs).i)) g.concede();
    } else after(g, (x) => pick(x.s.perkChoices), (x) => pick(x.s.agendaChoices), (x) => hireSomebody(x, pick));
  }
}

// ---------------------------------------------------------------- the passive player
// Takes the first option everywhere and never takes an Action. Shows what the game does "on its own".
export function idlePolicy(g) {
  const { s } = g;
  if (s.phase === 'draft') g.choosePerk(s.perkChoices[0]);
  else if (s.phase === 'plan') g.run();
  else if (s.phase === 'run') { if (!s.stop) g.endQuarter(0); else g.answer(Math.max(0, g.choices().findIndex((c) => !c.locked))); } else if (s.phase === 'after') {
    if (g.now.kind === 'board' && !s.board.result) g.concede(); else after(g, (x) => x.s.perkChoices[0], () => SAFE, (x) => x.passRecruits());
  }
}

export const POLICIES = { greedy: greedyPolicy, casual: casualPolicy, random: randomPolicy, idle: idlePolicy };

/** Plays one full run. `onStep(g)` is called after every decision (used by invariant checks).
 *  `perks` forces the opening Perks, to test a combination. */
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
  const mark = () => JSON.stringify([g.s.phase, g.s.quarter, g.s.week, g.s.stop, g.s.history.length, g.s.queue.length, g.s.board]);
  while (!g.s.over) {
    if (stopAtQuarter && g.s.quarter >= stopAtQuarter && g.s.phase === 'plan') break;
    const before = mark();
    policy(g, stats);
    steps++;
    onStep?.(g);
    if (steps > 400) throw new Error(`run did not finish (stuck in phase "${g.s.phase}" at Q${g.s.quarter})`);
    if (before === mark() && !g.s.over) throw new Error(`policy made no progress in phase "${g.s.phase}" at Q${g.s.quarter}`);
  }
  return { g, stats, steps };
}
