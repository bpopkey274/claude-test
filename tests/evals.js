#!/usr/bin/env node
// Game evals: fast, deterministic checks you can re-run after every change to the game loop.
//
//   node tests/evals.js                 # invariants + 10 runs per CEO per policy, balance report
//   node tests/evals.js --runs 50       # more runs = less noise (10 runs is roughly ±15 points on win %)
//   node tests/evals.js --quick         # invariants + 3 runs each (CI smoke test, a few seconds)
//   node tests/evals.js --strict        # balance warnings become failures
//   node tests/evals.js --save-baseline # write tests/baseline.json; later runs print deltas against it
//   node tests/evals.js --json out.json # dump all metrics
//   node tests/evals.js --trace technoking [seed]   # print one greedy game's log
//
//   node tests/evals.js --pictures      # list every item that still needs a picture, with its scene
//
// Balance runs are spread over CPU cores (--jobs N to change); the numbers don't depend on how many.
//
// Five kinds of checks:
//   1. CONTENT: every Action, Curveball, Staff Drama, promotion, Perk, CEO Power and Board pitch can be shown and used.
//   2. ART (tests/art-checks.js): every item has a scene, no style draws an unknown id, no color, emoji, font or border
//      size outside art/, every test link opens.
//   3. LANGUAGES (tests/language-checks.js): every language covers every text a player can see.
//   4. INVARIANTS (always fail the run): no exceptions, no NaN, JSON save/load works, same seed => same game,
//      every run ends by Q8, stats stay in range.
//   5. BALANCE BANDS (warnings unless --strict): win rates per CEO, gap between CEOs, early deaths,
//      skill vs. luck (smart bot vs. random bot), runaway economies.
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { dirname, join } from 'node:path';
import { Game, MAX_QUARTERS, WEEKS, HYPE, SLOTS, BUDGET, RAISE } from '../js/engine.js';
import { CEOS } from '../js/ceos.js';
import { ACTIONS, setsUp } from '../js/actions.js';
import { EVENTS, SCANDAL_EVENT } from '../js/content.js';
import { STAFF_NEWS } from '../js/dramas.js';
import { PERKS, STYLES } from '../js/perks.js';
import { PRODUCTS, SKILL_IDS, LINES, stageOf } from '../js/products.js';
import { CHARACTERS, PROMOTIONS, ORIGINS, TOPIC_IDS, QUIRKS, bestSkill, MAX_SKILL, MAX_PEOPLE, TEAM, MAX_LEVEL, makeCharacter } from '../js/people.js';
import { PLAYS, PLAY_IDS, playOf, CAMPAIGNS } from '../js/plays.js';
import { EXPENSES } from '../js/expenses.js';
import { PITCHES, DIRECTORS, openBoard } from '../js/board.js';
import { AGENDAS, SAFE } from '../js/agendas.js';
import { TAP_MAX, tapMoney, countTaps, WORK, IDLE, REVIEWS } from '../js/contribution.js';
import { playout } from '../js/playout.js';
import { artChecks } from './art-checks.js';
import { languageChecks, heard } from './language-checks.js';
import { POLICIES, playRun, continueRun } from './policies.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const BASELINE = join(HERE, 'baseline.json');
const args = isMainThread ? process.argv.slice(2) : workerData.args;
const flag = (f) => args.includes(f);
const opt = (f, d) => { const i = args.indexOf(f); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const JOBS = Number(opt('--jobs', availableParallelism()));
const QUICK = flag('--quick');
const RUNS = Number(opt('--runs', QUICK ? 3 : 10));
const STRICT = flag('--strict');
const CLASSES = Object.keys(CEOS);

// Balance bands: what "healthy" looks like. Tweak these as the design evolves.
const BANDS = {
  casualWinMin: 20, // a normal player, who doesn't work anything out, should win at least this often with every CEO, give or take the noise...
  casualWinMax: 40, // ...and about one run in three
  greedyWinMin: 60, // a player who tries everything before choosing should win clearly more often...
  greedyWinMax: 90, // ...but it shouldn't be a formality
  classGapMax: 30, // max spread between best and worst CEO win rate (smart bot)
  earlyDeathMax: 35, // % of smart-bot runs that die before Q5
  randomWinMax: 15, // random clicking shouldn't win
  skillGapMin: 20, // smart bot should beat random bot by this many points
  idleWinMax: 10, // doing nothing shouldn't win
  medianRatioMax: 18, // final-quarter profit / target, for a player who tries everything first. Perks that multiply have no cap, so that's a lot. Above this it's a money loop
  boardWinMin: 40, // the Board should lose some and win some
  boardWinMax: 92, // somebody who tries every argument first. The casual player loses more than a third
  perkLeadMax: 25, // a run that opens with one Perk shouldn't win this many points more than the average opening
  styleWinMin: 15, // opening with two Perks of the same playstyle should win at least this often...
  styleWinMax: 95, // ...but not nearly always
  loopMax: 0.35, // laying everybody off, and nothing else, may earn this share of a quarter with every Axe Perk
  cardShareMax: 0.12, // no single random Action should be more than 12% of everything the smart bot does...
  relaunchShareMax: { pivot: 0.4 }, // ...and the one that's always there may be 0.3, or more for a CEO who is about that: the needs of Pivot King's products grow faster
};

let failures = 0;
const warnings = [];
const fail = (msg) => { failures++; console.log(`  ✗ ${msg}`); };
const ok = (msg) => console.log(`  ✓ ${msg}`);

// ---------------------------------------------------------------- 1. content
/** docs/voice.md, the parts a computer can check: deadpan text, and a joke on everything you pick. */
function voiceChecks() {
  const lines = [];
  const g = Game.newRun('pivot', 'voice');
  const at = { p: g.s.products[0], e: g.s.people[0] };
  const add = (where, v) => {
    const text = typeof v === 'function' ? v(g, at) : v;
    if (typeof text !== 'string' || !text) fail(`${where} has a text missing`); else lines.push([where, text]);
  };
  for (const [id, p] of [...Object.entries(PERKS), ...Object.entries(ACTIONS), ...Object.entries(PRODUCTS), ...Object.entries(EXPENSES)]) { add(`${id} (joke)`, p.joke); add(id, p.desc); if (p.combo) add(`${id} (Combo)`, p.combo.desc); }
  for (const [id, a] of Object.entries(AGENDAS)) { add(`${id} (joke)`, a.joke); add(id, a.catch); if (id !== SAFE) add(`${id} (reward)`, a.reward); }
  for (const e of [...EVENTS, SCANDAL_EVENT, ...CLASSES.flatMap((c) => CEOS[c].events), ...Object.entries(STAFF_NEWS).map(([id, n]) => ({ id, ...n }))]) {
    add(e.id, e.text);
    if (e.choices.length < 2) fail(`${e.id} needs at least two choices`);
    e.choices.forEach((c) => { add(e.id, c.label); add(e.id, c.desc); });
  }
  Object.entries(PLAYS).forEach(([id, p]) => add(id, p.desc));
  Object.entries(DIRECTORS).forEach(([id, d]) => { if (!d.rule) fail(`${id} has no Board Rule`); add(id, d.desc); });
  CHARACTERS.forEach((c) => add(c.name, c.joke));
  ORIGINS.forEach((x) => add('origin', x.joke));
  Object.entries({ ...QUIRKS, ...PROMOTIONS }).forEach(([id, q]) => add(id, q.desc));
  Object.entries(DIRECTORS).forEach(([id, d]) => add(id, d.says));
  Object.entries(PITCHES).forEach(([id, p]) => add(id, p.desc));
  [...WORK, IDLE].forEach((w) => { add('contribution', w.did); add('contribution', w.says); });
  Object.values(REVIEWS).flat().forEach((x) => add('contribution', x));
  for (const [where, line] of lines) if (line.includes('!')) fail(`${where} has an exclamation mark: "${line}"`);
}

/** People, topics and products that fit together: nobody loves something no Action does. */
function castChecks() {
  const used = new Set([...Object.values(ACTIONS), ...CLASSES.flatMap((c) => CEOS[c].abilities)].flatMap((a) => a.tags || []));
  for (const t of used) if (!TOPIC_IDS.includes(t)) fail(`an Action is tagged "${t}", which nobody can love or hate`);
  for (const t of TOPIC_IDS) if (!used.has(t)) fail(`no Action is about "${t}"`);
  for (const [id, a] of Object.entries(ACTIONS)) if (a.combo && a.combo.after !== 'launch' && !Object.values(ACTIONS).some((x) => x !== a && setsUp(x, a) && (!x.cls || !a.cls || x.cls === a.cls))) fail(`nothing sets up the Combo of ${id}`);
  for (const c of CHARACTERS) {
    for (const t of [c.loves, c.hates]) if (!TOPIC_IDS.includes(t)) fail(`${c.name} feels something about "${t}", which isn't a topic`);
    if (c.loves === c.hates) fail(`${c.name} loves and hates ${c.loves}`);
    if (!QUIRKS[c.quirk]) fail(`${c.name} has the unknown Quirk "${c.quirk}"`);
  }
  SKILL_IDS.forEach((id, i) => {
    if (CHARACTERS.filter((c) => c.skills[i] === 3).length < 3) fail(`fewer than 3 people to hire are best at ${id}`);
    if (Object.values(PROMOTIONS).filter((p) => p.skill === id).length < 4) fail(`someone best at ${id} needs at least 4 promotions to choose from`);
  });
  for (const c of CHARACTERS) if (c.skills.reduce((a, b) => a + b, 0) !== 5) fail(`${c.name} doesn't start with 5 skill points`);
  for (const [id, p] of Object.entries(PRODUCTS)) if (!LINES[p.line] || p.needs.length !== 3 || !p.needs.every((n) => n >= 0)) fail(`${id} has no line, or no needs`);
  for (const line of Object.keys(LINES)) {
    if (Object.values(PRODUCTS).filter((p) => p.line === line).length < 4) fail(`fewer than 4 products in ${line}`);
    if (CHARACTERS.filter((c) => c.specialty === line).length < 4) fail(`fewer than 4 people specialize in ${line}`);
  }
  for (const e of [...EVENTS, SCANDAL_EVENT, ...CLASSES.flatMap((c) => CEOS[c].events)]) if (!TOPIC_IDS.includes(e.weak)) fail(`${e.id} is weak against "${e.weak}", which isn't a topic`);
  for (const t of TOPIC_IDS) { if (!CAMPAIGNS[t]) fail(`a Campaign about ${t} has no name`); const n = Object.values(ACTIONS).filter((a) => !a.cls && (a.tags || []).includes(t)).length; if (n < 5) fail(`only ${n} Actions are about ${t}: nobody would ever get a Campaign out of it`); }
  for (const kind of ['product', 'people', 'company']) { const n = Object.values(ACTIONS).filter((a) => a.kind === kind && !a.cls).length; if (n < 12) fail(`only ${n} Actions about ${kind}: they'd repeat too often`); }
}

/** Everything in the rules, to see whether something is used at all. */
const RULES = ['engine', 'actions', 'people', 'products', 'ceos', 'content', 'dramas'].map((f) => readFileSync(join(HERE, `../js/${f}.js`), 'utf8')).join('\n');

function contentChecks() {
  console.log('\nCONTENT');
  voiceChecks();
  castChecks();
  let n = 0;
  const text = (v, ...a) => { const x = typeof v === 'function' ? v(...a) : v; if (typeof x !== 'string' || !x || /undefined|NaN|\[object/.test(x)) throw new Error(`text reads "${x}"`); };
  const attempt = (what, fn) => { try { if (fn() !== false) n++; } catch (e) { fail(`${what} threw: ${e.message}`); } };
  for (const cls of CLASSES) {
    // A run in Q3 with everything in it is the sandbox: products of every age, people with every best skill and mood, plenty of cash.
    const base = Game.newRun(cls, `content-${cls}`);
    base.choosePerk(base.s.perkChoices[0]);
    Object.assign(base.s, { quarter: 3, cash: 90, skeletons: 40, fired: 80 });
    base.s.c.meter = 60;
    base.startQuarter();
    Object.assign(base.s.products[0], { age: 0, demand: 40 }); Object.assign(base.s.products[1], { age: 6, demand: 20 });
    base.addProduct('lamp', { age: 1 });
    SKILL_IDS.forEach((id, i) => { if (!base.s.people.some((e) => bestSkill(e) === id)) base.join(makeCharacter(base, CHARACTERS.find((c) => c.skills[i] === 3 && !base.s.people.some((e) => e.key === c.key)).key, 2)); });
    [-1, 0, 1].forEach((mood, i) => { base.s.people.filter((e) => !e.founder)[i].mood = mood; });
    base.s.graveyard.push({ id: 'pager', version: 2, q: 2 });
    const snap = JSON.stringify(base.s);
    const fresh = () => new Game(JSON.parse(snap));
    /** Plays the quarter to its end, answering whatever comes up. */
    const finish = (g) => {
      if (g.s.phase === 'plan') g.run();
      while (g.s.stop) if (!g.answer(g.choices().findIndex((c) => !c.locked))) throw new Error(`no answer fits ${g.s.stop.id}`);
      if (g.s.phase === 'run' && !g.endQuarter(0)) throw new Error('the quarter does not end');
      return g;
    };

    for (const [id, a] of Object.entries(ACTIONS)) {
      if (a.cls && !CEOS[a.cls]) fail(`Action ${id} is for unknown CEO "${a.cls}"`);
      if (a.cls && a.cls !== cls) continue;
      attempt(`${cls}: Action ${id}`, () => {
        const g0 = fresh();
        g0.s.offers = [{ id }];
        text(a.desc, g0);
        const why = g0.whyNotOffer(0);
        if (why && !a.can && !a.target) throw new Error(`can't be taken in a normal quarter: ${why}`);
        const targets = a.target ? g0.targetsOf(a).map((x) => x.uid || x.id) : [null];
        for (const to of why ? [] : targets) {
          const g = new Game(JSON.parse(JSON.stringify(g0.s)));
          const { ap } = g.s;
          if (!g.take(0, to)) throw new Error(`refused for ${to}`);
          if (g.s.ap !== ap - (a.free ? 0 : 1)) throw new Error('did not cost an Action');
          if (g.take(0, to)) throw new Error('could be taken twice');
          checkState(g, `Action ${id}`);
          finish(g);
          checkState(g, `the quarter after ${id}`);
        }
        if (a.combo && !why) { // the same dice, with and without something before it: the Combo has to do something
          const outcome = (tag) => [1, 2, 3, 4, 5, 6].map((roll) => {
            const g = new Game(JSON.parse(JSON.stringify(g0.s)));
            Object.assign(g.s, { rngState: roll * 77777, tagged: tag ? [tag] : [], rep: Math.min(g.s.rep, 50), morale: 50 });
            if (!g.take(0, targets[0])) throw new Error('refused as a Combo');
            if ((g.s.did.combos || 0) !== (tag ? 1 : 0)) throw new Error('the Combo is not counted');
            checkState(g, `${id} as a Combo`);
            const { tagged, did, log, rngState, ...rest } = g.s;
            return JSON.stringify(rest);
          }).join();
          if (outcome(a.combo.after) === outcome(null)) throw new Error('the Combo makes no difference');
        }
        if (a.later) for (const roll of [1, 2, 3, 4]) { const g = fresh(); g.s.rngState = roll * 9999; a.later(g, { id: `action:${id}`, emp: g.s.people.at(-1).id, on: g.s.products[0].uid, uid: g.s.products[0].uid }); checkState(g, `${id}, later`); }
      });
    }
    for (const a of CEOS[cls].abilities) attempt(`${cls}: CEO Power ${a.id}`, () => {
      const g = fresh();
      text(a.desc, g);
      g.s.c.meter = 100;
      if (a.when.includes('plan')) { if (!g.usePower(a.id, g.targetsOf(a)[0]?.uid)) throw new Error(`refused: ${g.whyNotPower(a)}`); if (g.usePower(a.id, g.targetsOf(a)[0]?.uid) && a.cooldown) throw new Error('worked twice in a quarter'); }
      checkState(g, a.id);
      if (a.when.includes('stop')) {
        const h = fresh();
        h.s.c.meter = 100;
        h.run();
        if (!h.usePower(a.id)) throw new Error(`refused during a Curveball: ${h.whyNotPower(a)}`);
        checkState(finish(h), a.id);
      }
      finish(g);
    });
    for (const ev of [...EVENTS, SCANDAL_EVENT, ...CEOS[cls].events]) ev.choices.forEach((c, ci) => attempt(`${cls}: Curveball ${ev.id}, choice ${ci + 1}`, () => {
      const g = fresh();
      if ((ev.cond && !ev.cond(g)) || (ev.on && !g.eventProduct(ev))) return false;
      g.run();
      Object.assign(g.s, { stop: { kind: 'curveball', id: ev.id, on: ev.on ? g.eventProduct(ev).uid : null }, stops: [], cash: 90 });
      text(g.stopNow().text);
      const i = g.choices().findIndex((x) => x.c === c);
      if (i < 0) return false;
      text(g.choices()[i].label); text(g.choices()[i].desc);
      if (!g.answer(i)) throw new Error('refused');
      checkState(finish(g), ev.id);
      return true;
    }));
    for (const [id, d] of Object.entries(STAFF_NEWS)) for (const who of base.s.people.filter((e) => !e.founder && (!d.cond || d.cond(base, e)))) d.choices.forEach((c, ci) => attempt(`${cls}: Staff Drama ${id}, choice ${ci + 1}`, () => {
      const g = fresh();
      g.run();
      Object.assign(g.s, { stop: { kind: 'drama', id, emp: who.id, on: who.on }, stops: [], cash: 90 });
      text(g.stopNow().text);
      const i = g.choices().findIndex((x) => x.c === c);
      if (i < 0) return false;
      text(g.choices()[i].label); text(g.choices()[i].desc);
      if (!g.answer(i)) throw new Error('refused');
      checkState(finish(g), id);
      return true;
    }));
    for (const id of Object.keys(PRODUCTS)) attempt(`${cls}: product ${id}`, () => {
      const g = fresh();
      g.s.products.filter((p) => p.id === id).forEach((p) => g.bury(p.uid));
      g.s.launchable = [id];
      if (!g.launch(id)) throw new Error(`can't be launched: ${g.whyNotLaunch(id)}`);
      const p = g.s.products.at(-1);
      if (!(g.earns(p) > 0)) throw new Error(`earns ${g.earns(p)}`);
      p.age = 1;
      g.s.releases = 1;
      if (!g.doRelaunch(p.uid)) throw new Error("can't be relaunched");
      checkState(finish(g), id);
      while (g.now) skip(g);
      if (!g.bury(p.uid)) throw new Error("can't be killed");
      checkState(g, id);
    });
    for (const id of [...Object.keys(QUIRKS), ...Object.keys(PROMOTIONS)]) attempt(`${cls}: Quirk ${id}`, () => {
      const g = fresh();
      if (QUIRKS[id]) g.s.people.at(-1).quirk = id; else g.s.people.at(-1).promos.push(id);
      checkState(finish(g), id);
      while (g.now) skip(g);
      checkState(g, id);
    });
    for (const id of Object.keys(PITCHES)) if (!PITCHES[id].cls || PITCHES[id].cls === cls) attempt(`${cls}: Board pitch ${id}`, () => {
      const g = fresh();
      openBoard(g);
      g.s.board.pitches = [id];
      if (!g.pitch(id, 0)) throw new Error('refused');
      checkState(g, id);
    });
    for (const id of Object.keys(AGENDAS)) for (const beat of [true, false]) attempt(`${cls}: Agenda ${id}, Target ${beat ? 'beaten' : 'missed'}`, () => {
      const g = fresh();
      Object.assign(g.s, { phase: 'after', queue: [{ kind: 'agenda' }], agendaChoices: [id] });
      if (!g.chooseAgenda(id)) throw new Error('refused');
      while (g.s.phase === 'after') skip(g);
      if (g.s.agenda !== id) throw new Error(`the quarter is about ${g.s.agenda}`);
      checkState(g, id);
      const strikes = g.s.strikes;
      g.run();
      while (g.s.stop) if (!g.answer(g.choices().findIndex((c) => !c.locked))) throw new Error('no answer fits');
      g.s.extras.push({ id: 'test', label: 'test', amount: beat ? 9e6 : -9e6 });
      if (!g.endQuarter(0)) throw new Error('the quarter does not end');
      checkState(g, id);
      const { agenda } = g.s.report;
      if (id === SAFE ? agenda : agenda?.paid !== beat) throw new Error('the results say something else');
      if (id === 'bet' && !beat && g.s.strikes !== strikes + 2) throw new Error(`${g.s.strikes - strikes} Strikes instead of 2`);
      if (id === 'stretch' && beat && g.s.freePerks !== 1) throw new Error('no free Perk');
    });
    for (const [id, p] of Object.entries(PERKS)) if (!p.cls || p.cls === cls) attempt(`${cls}: Perk ${id}`, () => {
      const g = fresh();
      if (!g.has(id)) { g.s.perks.push(id); p.apply?.(g); }
      text(p.desc?.call ? p.desc(g) : p.desc);
      if (p.status) text(p.status(g));
      if (p.tiers) {
        if (p.tiers.length !== 3 || p.tiers.some((x, i) => i && x <= p.tiers[i - 1])) throw new Error('needs three tiers, each better than the last');
        if (new Set([1, 2, 3].map((n) => p.desc(g, n))).size !== 3) throw new Error('the tiers read the same');
      }
      if (p.score) {
        const x = p.score(g);
        for (const [k, v] of Object.entries(x)) if (!['hype', 'x', 'rev'].includes(k) || !Number.isFinite(v)) throw new Error(`adds ${k}: ${v}`);
      }
      if (!p.score && !p.use && !p.apply && !RULES.includes(`has('${id}')`)) throw new Error('does nothing');
      if (p.use) {
        const why = g.whyNotPerk(id);
        if (why) throw new Error(`button refused: ${why}`);
        const to = p.use.target ? g.targetsOf(p.use)[0].uid : null;
        if (!g.usePerk(id, to)) throw new Error('button did nothing');
        if (g.usePerk(id, to)) throw new Error('button worked twice in a quarter');
      }
      checkState(finish(g), id);
    });
    for (const [id, x] of Object.entries(EXPENSES)) attempt(`${cls}: Expense ${id}`, () => {
      const g = fresh();
      openShop(g);
      const item = { id, play: 'double' };
      text(x.desc, g, item);
      g.s.shop.expenses = [item];
      const before = JSON.stringify({ ...g.s, cash: 0, log: 0, shop: 0, did: 0 });
      for (const to of x.target ? g.targetsOf(x).map((y) => y.uid || y.id).slice(0, 1) : [null]) {
        const why = g.whyNotExpense(0);
        if (why) throw new Error(`can't be bought: ${why}`);
        if (!g.buyExpense(0, to)) throw new Error('refused');
        if (g.buyExpense(0, to)) throw new Error('could be bought twice');
      }
      if (JSON.stringify({ ...g.s, cash: 0, log: 0, shop: 0, did: 0 }) === before) throw new Error('does nothing');
      checkState(g, id);
      g.leaveShop();
      checkState(g, id);
    });
  }
  if (!failures) ok(`${n} Actions, Curveballs, Staff Dramas, products, Quirks, Perks, Expenses, Agendas, Powers and pitches ran cleanly for every CEO`);
}
/** The shop, on any day. */
function openShop(g) { Object.assign(g.s, { phase: 'after', queue: [{ kind: 'shop' }] }); g.openNext(); }
/** Clicks through one piece of good news, without caring. */
function skip(g) {
  const { kind } = g.now;
  if (kind === 'promote') g.promote(0); else if (kind === 'shop') g.leaveShop(); else if (kind === 'agenda') g.chooseAgenda('usual'); else { g.concede(); g.leaveBoard(); }
  if (g.s.phase !== 'after') g.s.queue = [];
}

// ---------------------------------------------------------------- 2. invariants
const NUMS = ['cash', 'morale', 'rep', 'skeletons', 'headcount', 'strikes', 'totalProfit', 'runHype', 'nowHype', 'times', 'comp', 'ap', 'swaps', 'raised', 'payrollExtra', 'freePerks'];
function checkState(g, where) {
  const { s } = g;
  for (const k of NUMS) if (typeof s[k] !== 'number' || !Number.isFinite(s[k])) throw new Error(`${where}: s.${k} is ${s[k]}`);
  for (const k of ['morale', 'rep', 'skeletons']) if (s[k] < 0 || s[k] > 100) throw new Error(`${where}: ${k} is ${s[k]}`);
  if (!Number.isFinite(s.c.meter)) throw new Error(`${where}: meter is ${s.c.meter}`);
  if (s.ap < 0) throw new Error(`${where}: ${s.ap} Actions left`);
  if (s.headcount < 20) throw new Error(`${where}: headcount is ${s.headcount}`);
  if (s.perks.length > SLOTS) throw new Error(`${where}: ${s.perks.length} Perks in ${SLOTS} slots`);
  if (new Set(s.perks).size !== s.perks.length) throw new Error(`${where}: the same Perk twice`);
  if (s.people.length > MAX_PEOPLE) throw new Error(`${where}: ${s.people.length} people`);
  if (s.products.length > s.floors) throw new Error(`${where}: ${s.products.length} products on ${s.floors} floors`);
  if (!s.products.length) throw new Error(`${where}: no products left`);
  for (const e of s.people) {
    if (!(e.level >= 1 && e.level <= MAX_LEVEL) || !(e.xp >= 0 && e.xp <= 1) || Math.abs(e.mood) > 1) throw new Error(`${where}: ${e.name} is level ${e.level}, xp ${e.xp}, mood ${e.mood}`);
    const points = SKILL_IDS.map((id) => e.skills[id]);
    if (points.some((n) => !(n >= 1 && n <= MAX_SKILL)) || points.reduce((a, b) => a + b, 0) !== e.level + 4 || !LINES[e.specialty]) throw new Error(`${where}: ${e.name} has skills ${points} at level ${e.level}, specialty ${e.specialty}`);
    if (e.on && !g.product(e.on)) throw new Error(`${where}: ${e.name} works on a product that's gone`);
  }
  for (const p of s.products) {
    if (g.team(p).length > TEAM) throw new Error(`${where}: ${g.team(p).length} people on ${p.id}`);
    if (!Number.isFinite(g.earns(p)) || !(p.age >= 0) || !(p.demand >= 0 && p.demand <= 100) || !(p.extra >= 0) || !stageOf(p)) throw new Error(`${where}: ${p.id} earns ${g.earns(p)} at age ${p.age}, Demand ${p.demand}`);
  }
  if (new Set(s.people.map((e) => e.id)).size !== s.people.length) throw new Error(`${where}: two people share an id`);
  if (new Set(s.people.map((e) => e.name)).size !== s.people.length) throw new Error(`${where}: two people share a name`);
  if (new Set(s.products.map((p) => p.id)).size !== s.products.length) throw new Error(`${where}: the same product twice`);
}

/** The count has to add up: what goes off on screen, one by one, is the profit. Returns what's wrong, or null. */
function addsUp({ steps, rev, hype, profit }) {
  let r = 0; let h = steps[0]?.hype ? steps[0].at.hype - steps[0].hype : steps[0]?.at.hype ?? HYPE; // a Board Rule can start it lower
  if (![HYPE, HYPE / 2].some((x) => Math.abs(x - h) < 0.01)) return `Hype starts at ${h}`;
  for (const x of steps) {
    if (x.rev) r += x.rev; else if (x.hype) h += x.hype; else if (x.x) h *= x.x; else return `${x.id} does nothing`;
    if (Math.abs(x.at.rev - r) > 1.01 || Math.abs(x.at.hype - h) > 0.11) return `after ${x.id} it is ${r} × ${h}, the screen says ${x.at.rev} × ${x.at.hype}`;
    r = x.at.rev; h = x.at.hype; // it rounds as it goes, and so does the screen
  }
  if (Math.abs(r - rev) > 1 || Math.abs(h - hype) > 0.11) return `it ends on ${r} × ${h}, not ${rev} × ${hype}`;
  return Math.abs((rev * Math.max(0, hype)) / 1000 - profit) > 0.02 ? `${rev} × ${hype} is not ${profit}` : null;
}
function checkResults(g, where) {
  const r = g.s.report;
  if (!r || g.s.phase !== 'after') return;
  const wrong = addsUp({ ...r, profit: r.profit - r.earned });
  if (wrong) throw new Error(`${where}: ${wrong}`);
  if (Math.abs(r.budget.reduce((a, x) => a + x.amount, 0) - r.kept) > 0.01) throw new Error(`${where}: the budget does not add up`);
}

/** Letting people go on a loop: with all three Axe Perks, how much Revenue does laying off everybody make in a quarter? */
function moneyLoop() {
  let worst = 0;
  for (const cls of CLASSES) for (let i = 0; i < 5; i++) {
    const g = Game.newRun(cls, `loop-${i}`);
    g.choosePerk(g.s.perkChoices[0]);
    g.s.perks = ['scapegoat', 'severance', 'openfloor'];
    const quarter = g.s.products.reduce((a, p) => a + g.earns(p), 0);
    for (let k = 0; k < 30; k++) { g.usePerk('openfloor'); g.layoff(20); }
    worst = Math.max(worst, g.s.extras.reduce((a, x) => a + x.amount, 0) / quarter);
  }
  return worst;
}

/** What builds are made of: Perks go off in order, products from one line help each other, and a big win raises no Target. */
function buildChecks() {
  const g = Game.newRun('pivot', 'builds');
  g.choosePerk(g.s.perkChoices[0]);
  const plain = g.paper();
  const adds = Object.keys(PERKS).find((id) => PERKS[id].score && PERKS[id].score(g).hype > 0);
  const total = (perks) => { g.s.perks = perks; return g.tally().hype; };
  if (Math.abs(total(['hamster']) - plain.hype * 1.2) > 0.11) fail(`an × doesn't multiply: ${plain.hype}, ${total(['hamster'])}`);
  if (!adds || !(total([adds, 'hamster']) > total(['hamster', adds]))) fail(`the order of Perks makes no difference (${adds})`);
  g.s.perks = [];
  const p = g.s.products[0];
  g.s.products = [p];
  const friend = Object.keys(PRODUCTS).find((id) => id !== p.id && PRODUCTS[id].line === PRODUCTS[p.id].line && !PRODUCTS[id].feeds);
  g.addProduct(friend);
  if (g.pairs().length !== 1 || !g.tally().steps.some((x) => x.id === 'set' && x.hype > 0)) fail('a second product from the same line helps nothing');
  const step = g.step(p);
  g.addProduct('water');
  if (!(g.step(p) > step)) fail('Dehydrated Water sends nobody to the other products');
  const [a, b] = [1, 1e6].map((rev) => { const h = Game.newRun('emperor', 'builds'); h.choosePerk(h.s.perkChoices[0]); h.run(); while (h.s.stop) h.answer(h.choices().findIndex((c) => !c.locked)); h.s.extras.push({ id: 'test', label: 'test', amount: rev }); h.endQuarter(0); return [h.target(2), h.s.cash]; });
  if (a[0] !== b[0]) fail(`winning big changes the next Target: ${a[0]} or ${b[0]}`);
  if (Math.abs(a[1] - b[1]) > BUDGET.hit) fail(`winning big buys the whole shop: $${a[1]}M or $${b[1]}M`);
  // Plays: the best one counts, and every one can be made
  if (playOf([])) fail('no Actions make a Play');
  for (const id of PLAY_IDS) {
    const ids = Object.keys(ACTIONS); let found = false;
    for (let i = 0; i < ids.length && !found; i++) for (let k = i + 1; k < ids.length && !found; k++) { if (id === 'double') found = playOf([ids[i], ids[k]])?.id === id; else for (let m = k + 1; m < ids.length && !found; m++) found = playOf([ids[i], ids[k], ids[m]])?.id === id; }
    if (!found) fail(`no Actions make ${PLAYS[id].name}`);
  }
}

/** The quarter as docs/design.md describes it: the Curveball is known, the hand is played, hiring and releases happen once. */
function quarterChecks() {
  for (const cls of CLASSES) {
    const start = () => { const g = Game.newRun(cls, 'quarter'); g.choosePerk(g.s.perkChoices[0]); g.s.cash = 90; return g; };
    const want = (ok, what) => { if (!ok) fail(`${cls}: ${what}`); };
    if (['hire', 'launch', 'relaunch'].some((id) => ACTIONS[id])) fail('hiring and releases are not Actions');
    let g = start();
    const size = g.handSize;
    want(size >= 5 && g.s.offers.length === size && new Set(g.s.offers.map((o) => o.id)).size === size, `the hand is ${g.s.offers.length} Actions`);
    const [ball] = g.s.curveballs; const next = g.s.ahead;
    want(ball && next && g.look(ball).title, 'no Curveball to see coming');
    g.run();
    want(g.s.stop?.id === ball.id, 'another Curveball came than the one on its way');
    g = start();
    want(g.counter(0) && g.s.curveballs[0].handled && g.s.offers[0].done && !g.counter(1), 'an Action on the Curveball does not handle it once');
    g.run();
    want(g.s.stop?.kind !== 'curveball', 'a handled Curveball came anyway');
    // an Action you hold is there next quarter, on top of a new hand. The next Curveball is the one you saw
    g = start();
    const kept = g.s.offers[2].id;
    g.hold(1); g.hold(2);
    want(g.s.offers.filter((o) => o.held).length === 1, 'more than one Action can be held');
    const seen = g.s.ahead;
    g.s.skeletons = 0;
    g.nextQuarter();
    want(g.s.offers[0].id === kept && g.s.offers.length === size + 1, 'the Action you held is gone');
    want(g.s.curveballs[0].id === seen || !g.fits(g.ballDef(seen)) || g.s.curveballs[0].id === 'scandal', 'the next Curveball is not the one you saw coming');
    // one release a quarter
    g = start();
    g.s.floors = 6; g.s.releases = 1;
    want(g.launch(g.s.launchable[0]) && !g.launch(g.s.launchable[0]), 'one release is not one release');
    // a Swap replaces what you turn in and nothing else, and they run out
    g = start();
    const hand = g.s.offers.map((o) => o.id); const swaps = g.s.swaps;
    want(g.swap([0, 2]) && g.s.offers.length === size && g.s.offers[1].id === hand[1] && ![hand[0], hand[2]].some((id) => g.s.offers.some((o) => o.id === id)), 'a Swap does not replace what you turned in');
    for (let i = 1; i < swaps; i++) g.swap([0]);
    want(g.s.swaps === 0 && !g.swap([0]), 'Swaps never run out');
    // your own Target: only before the first Action, and it pays
    g = start();
    const target = g.target();
    want(g.raiseTarget() && Math.abs(g.target() / target - RAISE.by) < 0.02 && g.raisePays === RAISE.pays[0], 'raising the Target does not raise it');
    while (g.raiseTarget());
    want(g.s.raised === RAISE.pays.length, 'the Target can be raised forever');
    g = start();
    g.counter(0);
    want(!g.raiseTarget(), 'the Target can be raised after an Action');
    // the shop: buying, selling, order, slots, rerolls, and what never comes back
    g = start();
    g.s.perks = []; openShop(g); g.s.cash = 90;
    const [first, second] = g.s.shop.perks.map((x) => x.id);
    want(g.buyPerk(first) && g.buyPerk(second) && !g.buyPerk(first) && g.s.cash < 90, 'a Perk can be bought for nothing, or twice');
    want(g.movePerk(second, -1) && g.s.perks[0] === second && !g.movePerk(second, -1), 'Perks do not change places');
    const cash = g.s.cash;
    want(g.sellPerk(first) && !g.has(first) && g.s.cash > cash && g.sellPrice(second) < g.basePrice(second), 'selling a Perk pays nothing, or too much');
    want(g.rerollCost < ((g.reroll(), g.rerollCost)), 'rerolls do not get more expensive');
    const gone = g.s.shop.perks[0].id;
    want(g.banish(gone) && g.s.shop.perks.length === 3, 'banishing leaves a hole');
    for (let i = 0; i < 30; i++) if (g.rollPerks().includes(gone)) { fail(`${cls}: a banished Perk came back`); break; }
    g.s.perks = Object.keys(PERKS).filter((id) => !PERKS[id].duo && !PERKS[id].cls && !PERKS[id].apply).slice(0, SLOTS);
    g.stock();
    const other = g.s.shop.perks.find((x) => !g.has(x.id));
    if (other) want(!g.buyPerk(other.id) && g.s.perks.length === SLOTS, 'a sixth Perk fits in five slots');
    // every director bends a rule, and only in the quarter before the meeting
    for (const id of Object.keys(DIRECTORS)) {
      g = start();
      g.s.nextBoard = { ...g.s.nextBoard, quarter: 1, ids: [id, ...Object.keys(DIRECTORS).filter((x) => x !== id).slice(0, 2)] };
      g.s.perks = ['hamster']; g.s.played = ['marketing', 'marketing'];
      g.s.products.forEach((p, i) => { p.age = i % 2; if (!PRODUCTS[p.id].forever) p.demand = i % 2 ? 60 : 30; });
      g.startQuarter(); g.s.played = ['marketing', 'rebrand', 'influencer'].filter((x) => ACTIONS[x]);
      const ruled = [g.tally().profit, g.s.ap];
      g.s.nextBoard.quarter = 4;
      want(g.tally().profit > ruled[0] || g.apMax > ruled[1], `the rule of ${id} makes no difference`);
      want(g.rule === null, 'the Board bends a rule a quarter early');
    }
    // the payroll: over the limit somebody has to go
    openShop(g); g.s.cash = 90;
    const hire = g.s.shop.people[0].who;
    const out = g.s.people.find((e) => !e.founder);
    out.level = 5; g.s.people.filter((e) => !e.founder && e !== out).forEach((e) => { e.level = 5; });
    while (g.levels <= g.payrollMax) g.s.people.push({ ...out, id: `x${g.s.people.length}`, name: `X ${g.s.people.length}` });
    want(g.whyNotRecruit(hire) && !g.recruit(0), 'somebody joined over the payroll limit');
    want(g.recruit(0, out.id) && !g.person(out.id) && g.s.people.some((e) => e.id === hire.id), 'swapping somebody in does not work');
  }
  // a Duo Perk needs both its playstyles
  for (const [id, p] of Object.entries(PERKS)) if (p.duo) {
    const g = Game.newRun('pivot', 'duo');
    const roll = () => { for (let i = 0; i < 60; i++) if (g.rollPerks().includes(id)) return true; return false; };
    const of = (style) => Object.keys(PERKS).find((x) => PERKS[x].style === style);
    g.s.perks = [of(p.duo[0])];
    if (roll()) fail(`${id} is offered with only one of its playstyles`);
    g.s.perks.push(of(p.duo[1]));
    if (!roll()) fail(`${id} is never offered`);
  }
}

/** The Plan and the Run have to cope with a company that has nothing to sell, and nobody to sell it. */
function emptyCompanyChecks() {
  for (const cls of CLASSES) for (let i = 0; i < 12; i++) {
    const g = Game.newRun(cls, `empty-${i}`);
    g.choosePerk(g.s.perkChoices[0]);
    g.s.products = []; g.s.cash = 50;
    g.s.people = i % 3 ? g.s.people.map((e) => ({ ...e, on: null })) : [];
    try {
      g.forecast();
      g.s.offers.forEach((_, n) => g.whyNotOffer(n));
      g.powers('plan').forEach((a) => g.whyNotPower(a));
      g.run();
      while (g.s.stop) { const open = g.choices().flatMap((c, n) => (c.locked ? [] : [n])); g.answer(open[i % open.length]); }
      g.endQuarter(10);
    } catch (e) { fail(`${cls}/empty-${i}: ${e.message}`); }
  }
}

/** The number on the Plan screen: looking must not change the run, and nothing happening must end exactly there. */
function forecastChecks() {
  for (const cls of CLASSES) for (let i = 0; i < 5; i++) {
    const g = Game.newRun(cls, `forecast-${i}`);
    g.choosePerk(g.s.perkChoices[0]);
    const before = JSON.stringify(g.s);
    const all = g.tally(); const shown = g.paper();
    g.forecast(); g.tally({ people: true }); g.whatIf((x) => x.layoff(40)); g.s.products.forEach((p) => g.earns(p, {}));
    if (JSON.stringify(g.s) !== before) fail(`${cls}: looking at the forecast changed the run`);
    for (const x of [all, shown, g.tally({ people: true })]) { const wrong = addsUp(x); if (wrong) fail(`${cls}: ${wrong}`); }
    if (shown.steps.some((x) => x.id.startsWith('perk:'))) fail(`${cls}: the Plan gives away what the Perks will do`);
    if (Math.abs(g.tally({ people: true }).profit - all.profit) > 0.01) fail(`${cls}: counting people one by one changes the profit`);
    const quiet = new Game(JSON.parse(before));
    Object.assign(quiet.s, { phase: 'run', stops: [] });
    quiet.goOn();
    const said = quiet.forecast();
    quiet.endQuarter(0);
    if (Math.abs(quiet.s.history[0].profit - said) > 0.01 || said !== all.profit) fail(`${cls}: a quarter where nothing happens ends on ${quiet.s.history[0].profit}, the forecast said ${all.profit}`);
  }
}

/** The count: short at the start, never long, and tapping may add its tiny amount and nothing else. */
function playoutChecks() {
  const MAX_SHARE = 0.03; // of the Target: what a full quarter of tapping may be worth, even in Q1
  for (const n of [0, 1, 8, 20, 40, 80]) {
    const { times, end } = playout(n);
    if (times.length !== n || times.some((x, i) => i && x <= times[i - 1]) || (n && end < times.at(-1))) fail(`${n} steps don't go off in order`);
    if (end > 10000) fail(`a count of ${n} steps takes ${end} ms`);
  }
  for (const cls of CLASSES) for (let i = 0; i < 5; i++) {
    playRun(cls, `playout-${i}`, POLICIES.casual, { onStep: (g) => {
      const { s } = g;
      const at = `${cls}/playout-${i} Q${s.quarter}`;
      if (s.phase !== 'run' || s.stop || s.week < WEEKS) return;
      const end = (taps) => { const h = new Game(JSON.parse(JSON.stringify(s))); h.endQuarter(taps); return h.s; };
      const idle = end(0); const busy = end(60); const cheat = end(1e9);
      if (Math.abs(busy.report.profit - idle.report.profit - tapMoney(60)) > 2e-3) fail(`${at}: 60 taps changed the profit by ${busy.report.profit - idle.report.profit}`);
      if (cheat.report.taps !== TAP_MAX || tapMoney(TAP_MAX) > g.target() * MAX_SHARE) fail(`${at}: tapping is worth too much`);
      const { end: ms } = playout(idle.report.steps.length);
      if (ms < 1500) fail(`${at}: the count is over in ${ms} ms`);
    } });
  }
  for (const odd of [NaN, undefined, -5, 'x']) if (countTaps(odd) !== 0) fail(`${odd} taps should count as none`);
}

/** Same seed, same game in every browser: a random sort comparator breaks that, and so does Math.random(). */
function seedChecks() {
  for (const f of ['engine.js', 'actions.js', 'content.js', 'dramas.js', 'products.js', 'people.js', 'ceos.js', 'board.js', 'perks.js', 'agendas.js', 'plays.js', 'expenses.js', 'contribution.js', 'playout.js']) {
    const code = readFileSync(join(HERE, '../js', f), 'utf8');
    if (/sort\([^\n]*(rand|chance)\(/.test(code)) fail(`js/${f} shuffles with sort(): use g.shuffle()`);
    if (f !== 'engine.js' && code.includes('Math.random')) fail(`js/${f} uses Math.random(): use g.rand()`);
  }
  // a shared seed is the same game for everyone, whoever made Vice President on your phone
  const clean = Game.newRun('pivot', 'vp').s;
  if (clean.vps.length) fail('a run without Vice Presidents has some');
}

/** Whole runs of one CEO, looked at after every step. Returns what's wrong. Runs in a worker: the smart bot is slow. */
function wholeRuns(cls) {
  const problems = [];
  const fail = (m) => problems.push(m);
  {
    for (const [pname, policy] of Object.entries(POLICIES)) {
      for (let i = 0; i < Math.min(RUNS, 3); i++) {
        const seed = `inv-${i}`;
        try {
          const { g } = playRun(cls, seed, policy, { onStep: (x) => { checkState(x, `${cls}/${pname}/${seed} Q${x.s.quarter}`); checkResults(x, `${cls}/${pname}/${seed} Q${x.s.quarter}`); } });
          const s = g.s;
          if (s.quarter > MAX_QUARTERS) fail(`${cls}/${pname}: reached Q${s.quarter}`);
          if (s.over.win && s.quarter !== MAX_QUARTERS) fail(`${cls}/${pname}: won at Q${s.quarter}`);
          if (s.over.win && s.strikes >= s.maxStrikes) fail(`${cls}/${pname}: won with ${s.strikes} strikes`);
          if (s.history.length !== s.quarter) fail(`${cls}/${pname}: ${s.history.length} results for ${s.quarter} quarters`);
          // same seed + policy => identical game
          const again = playRun(cls, seed, policy).g;
          if (again.score() !== g.score() || again.s.quarter !== s.quarter) fail(`${cls}/${pname}/${seed}: not deterministic (${g.score()} vs ${again.score()})`);
        } catch (e) { fail(`${cls}/${pname}/${seed}: ${e.message}`); }
      }
    }
    // save/load mid-run: a game reloaded from JSON plays out exactly like the original
    try {
      const a = playRun(cls, 'save-1', POLICIES.greedy, { stopAtQuarter: 4 }).g;
      if (!a.s.over) {
        const b = new Game(JSON.parse(JSON.stringify(a.s)));
        continueRun(a, POLICIES.greedy);
        continueRun(b, POLICIES.greedy);
        if (a.score() !== b.score()) fail(`${cls}: save/load changes the outcome (${a.score()} vs ${b.score()})`);
      }
    } catch (e) { fail(`${cls}: save/load run threw: ${e.message}`); }
  }
  return problems;
}

async function invariantChecks(runs) {
  console.log('\nINVARIANTS');
  const before = failures;
  (await runs).flat().forEach(fail);
  forecastChecks();
  emptyCompanyChecks();
  playoutChecks();
  seedChecks();
  const loop = moneyLoop();
  if (loop > BANDS.loopMax) fail(`The Axe is a money machine: laying people off, and nothing else, earns ${pct(loop)}% of a quarter (want ≤${pct(BANDS.loopMax)}%)`);
  if (failures === before) ok(`${CLASSES.length * 3} policy×CEO combos: no crashes, no NaN, deterministic, save/load safe, always ends by Q${MAX_QUARTERS}, results add up, laying everybody off earns ${pct(loop)}% of a quarter at most`);
}

// ---------------------------------------------------------------- 3. balance
const median = (xs) => { const a = [...xs].sort((x, y) => x - y); return a.length ? a[Math.floor(a.length / 2)] : 0; };
const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const pct = (x) => Math.round(x * 100);

function play(cls, pname, from, to, perks) {
  const policy = POLICIES[pname];
  const runs = [];
  const stats = {};
  for (let i = from; i < to; i++) {
    let lastReport = null; let best = 0; let risks = 0; let paid = 0;
    let boards = 0; let boardsWon = 0; let seenBoard = -1;
    const { g } = playRun(cls, `bal-${i}`, policy, {
      stats, perks,
      onStep: (x) => {
        const r = x.s.report;
        if (r && r !== lastReport) { lastReport = r; best = Math.max(best, r.profit / r.target); if (r.agenda) { risks++; if (r.agenda.paid) paid++; } }
        const b = x.s.board;
        if (b?.result && seenBoard !== b.quarter) { seenBoard = b.quarter; boards++; if (b.result === 'won') boardsWon++; }
      },
    });
    const s = g.s;
    const last = s.history[s.history.length - 1] || { profit: 0, target: 1 };
    runs.push({
      win: !!s.over.win,
      quarter: s.quarter,
      score: g.score(),
      cause: s.over.win ? 'won' : s.over.reason.split('.')[0].replace(/after \d+ Strikes/, '').trim(),
      hitRate: s.history.filter((h) => h.hit).length / Math.max(1, s.history.length),
      ratio: last.profit / Math.max(0.1, last.target),
      people: s.people.length,
      products: s.products.length,
      level: mean(s.people.map((e) => e.level)),
      cash: s.cash,
      boards,
      boardsWon,
      best,
      risks,
      paid,
      combos: s.did.combos || 0,
      perks: s.perks,
    });
  }
  return { runs, stats };
}

function summarize(runs, stats) {
  const cards = Object.entries(stats).filter(([k]) => k.startsWith('action:') || ['launch', 'relaunch', 'counter'].includes(k));
  const totalCards = cards.reduce((a, [, v]) => a + v, 0);
  const causes = {};
  runs.forEach((r) => { causes[r.cause] = (causes[r.cause] || 0) + 1; });
  return {
    win: pct(mean(runs.map((r) => (r.win ? 1 : 0)))),
    avgQ: +mean(runs.map((r) => r.quarter)).toFixed(1),
    earlyDeath: pct(mean(runs.map((r) => (!r.win && r.quarter <= 4 ? 1 : 0)))),
    medScore: +median(runs.map((r) => r.score)).toFixed(1),
    hitRate: pct(mean(runs.map((r) => r.hitRate))),
    medRatio: +median(runs.map((r) => r.ratio)).toFixed(2),
    people: +mean(runs.map((r) => r.people)).toFixed(1),
    products: +mean(runs.map((r) => r.products)).toFixed(1),
    level: +mean(runs.map((r) => r.level)).toFixed(1),
    cash: +median(runs.map((r) => r.cash)).toFixed(0),
    boardWin: pct(runs.reduce((a, r) => a + r.boardsWon, 0) / Math.max(1, runs.reduce((a, r) => a + r.boards, 0))),
    board: `${runs.reduce((a, r) => a + r.boardsWon, 0)}/${runs.reduce((a, r) => a + r.boards, 0)}`,
    peak: +median(runs.map((r) => r.best)).toFixed(2),
    topPeak: +[...runs.map((r) => r.best)].sort((a, b) => a - b)[Math.floor(runs.length * 0.9)].toFixed(2),
    risks: +mean(runs.map((r) => r.risks)).toFixed(1),
    paid: pct(runs.reduce((a, r) => a + r.paid, 0) / Math.max(1, runs.reduce((a, r) => a + r.risks, 0))),
    combos: +mean(runs.map((r) => r.combos)).toFixed(1),
    causes,
    topCards: cards.sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => [k.replace('action:', ''), +(v / Math.max(1, totalCards)).toFixed(2)]),
    abilities: Object.fromEntries(Object.entries(stats).filter(([k]) => /^(power|perk|agenda):/.test(k)).map(([k, v]) => [k.split(':')[1], +(v / RUNS).toFixed(1)])),
    actions: +(totalCards / RUNS).toFixed(1),
    variety: cards.length,
  };
}

/** Does every task in a worker thread, a few at a time. Resolves to the answers, in the order of the tasks. */
function spread(tasks) {
  const answers = []; let n = 0;
  const worker = () => new Promise((resolve, reject) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { args } });
    let at;
    const next = () => { at = n++; if (at < tasks.length) w.postMessage(tasks[at]); else { w.terminate(); resolve(); } };
    w.on('message', (m) => { answers[at] = m; next(); });
    w.on('error', reject);
    next();
  });
  return Promise.all(Array.from({ length: Math.min(tasks.length, JOBS) }, worker)).then(() => answers);
}

/** Every CEO x policy, spread over worker threads. Each combination is self-contained, so results don't depend on --jobs. */
function measureAll() {
  const tasks = CLASSES.flatMap((cls) => Object.keys(POLICIES).map((p) => ({ cls, p })));
  // forced openings: every pair inside a playstyle, a fifth of the runs each
  const combos = [];
  if (RUNS >= 10) for (const style of Object.keys(STYLES)) {
    const ids = Object.keys(PERKS).filter((id) => PERKS[id].style === style);
    for (let a = 0; a < ids.length; a++) for (let b = a + 1; b < ids.length; b++) combos.push([ids[a], ids[b]]);
  }
  // the smart bot is by far the slowest, so cut its runs into chunks that can be spread out
  const queue = tasks.flatMap(({ cls, p }) => {
    const size = p === 'greedy' ? 5 : RUNS;
    const out = [];
    for (let from = 0; from < RUNS; from += size) out.push({ cls, p, from, to: Math.min(RUNS, from + size) });
    return out;
  }).concat(combos.flatMap((perks) => CLASSES.map((cls) => ({ cls, p: 'greedy', perks, from: 0, to: Math.ceil(RUNS / 5) })))).sort((a, b) => (a.p === 'greedy' ? 0 : 1) - (b.p === 'greedy' ? 0 : 1));
  return spread(queue).then((parts) => {
    const out = {};
    for (const { cls, p } of tasks) {
      const mine = parts.filter((x) => !x.perks && x.cls === cls && x.p === p).sort((a, b) => a.from - b.from);
      const stats = {};
      mine.forEach((x) => Object.entries(x.stats).forEach(([k, v]) => { stats[k] = (stats[k] || 0) + v; }));
      (out[cls] ||= {})[p] = summarize(mine.flatMap((x) => x.runs), stats);
    }
    const openings = combos.map((perks) => ({ perks, runs: parts.filter((x) => x.perks && x.perks.join() === perks.join()).flatMap((x) => x.runs) }));
    return { out, runs: parts.filter((x) => !x.perks && x.p === 'greedy').flatMap((x) => x.runs), openings };
  });
}

/** Win rate per Perk and per playstyle. Owning many Perks goes with winning, so Perks are compared with each other, not with 0. */
function perkReport(runs, openings, warn) {
  const rate = (rs) => (rs.length ? pct(mean(rs.map((r) => (r.win ? 1 : 0)))) : null);
  const pad = (v, n) => String(v).padEnd(n);
  const all = rate(runs);
  const res = {};
  console.log(`\n  Perks (smart bot, all CEOs; ${all}% of all runs win)`);
  console.log(`  ${pad('', 14)} ${pad('owned', 14)} ${pad('first pick', 14)}`);
  const rows = Object.keys(PERKS).map((id) => {
    const owned = runs.filter((r) => r.perks.includes(id));
    const first = runs.filter((r) => r.perks[0] === id);
    res[id] = { owned: owned.length, win: rate(owned), first: first.length, firstWin: rate(first) };
    return [id, res[id]];
  });
  const avgOwned = mean(rows.filter(([, r]) => r.owned >= 8).map(([, r]) => r.win));
  for (const [id, r] of rows.sort((a, b) => (b[1].win ?? -1) - (a[1].win ?? -1))) {
    console.log(`  ${pad(id, 14)} ${pad(r.win === null ? '-' : `${r.win}% of ${r.owned}`, 14)} ${pad(r.firstWin === null ? '-' : `${r.firstWin}% of ${r.first}`, 14)} ${PERKS[id].style ? STYLES[PERKS[id].style].name : ''}`);
    if (r.owned >= 20 && r.win > avgOwned + BANDS.perkLeadMax) warn(`Perk "${id}" is far above the rest: ${r.win}% wins when owned (average Perk ${Math.round(avgOwned)}%)`);
    if (r.first >= 20 && r.firstWin > all + BANDS.perkLeadMax) warn(`Perk "${id}" is too good an opening: ${r.firstWin}% wins (all runs ${all}%)`);
  }
  console.log('\n  Playstyles (runs that ended with 2+ of its Perks, and runs forced to open with a pair)');
  res.styles = {};
  for (const [style, { name }] of Object.entries(STYLES)) {
    const own = runs.filter((r) => r.perks.filter((id) => PERKS[id].style === style).length >= 2);
    const pairs = openings.filter((o) => PERKS[o.perks[0]].style === style).map((o) => ({ ...o, win: rate(o.runs) }));
    const forced = rate(pairs.flatMap((o) => o.runs));
    res.styles[style] = { runs: own.length, win: rate(own), forced };
    console.log(`  ${pad(name, 14)} ${pad(own.length ? `${rate(own)}% of ${own.length}` : '-', 14)} opening ${pad(`${forced}%`, 5)} ${pairs.map((o) => `${o.perks.join('+')} ${o.win}%`).join(' · ')}`);
    if (forced < BANDS.styleWinMin) warn(`${name} almost never wins: ${forced}% when forced to open with it (want ≥${BANDS.styleWinMin}%)`);
    for (const o of pairs) if (o.win > BANDS.styleWinMax) warn(`${o.perks.join(' + ')} wins ${o.win}% as an opening (want ≤${BANDS.styleWinMax}%)`);
  }
  return res;
}

async function balance() {
  console.log(`\nBALANCE (${RUNS} runs per CEO per policy; seeds are fixed so results are comparable between changes)`);
  const { out, runs: smartRuns, openings } = await measureAll();
  const base = existsSync(BASELINE) && !flag('--save-baseline') ? JSON.parse(readFileSync(BASELINE, 'utf8')) : null;
  const delta = (cls, p, k) => {
    const b = base?.results?.[cls]?.[p]?.[k];
    if (b === undefined || base.runs !== RUNS) return '';
    const d = out[cls][p][k] - b;
    return d ? ` (${d > 0 ? '+' : ''}${+d.toFixed(2)})` : '';
  };

  const pad = (v, n) => String(v).padEnd(n);
  console.log(`\n  ${pad('CEO', 11)} ${pad('casual win', 15)} ${pad('smart win', 15)} ${pad('random', 12)} ${pad('idle', 10)} ${pad('early death', 14)} ${pad('avg Q', 8)} ${pad('hit rate', 10)} ${pad('med score', 16)} ${pad('end P/T', 9)} ${pad('board won', 10)}`);
  for (const cls of CLASSES) {
    const g = out[cls].greedy; const r = out[cls].random; const i = out[cls].idle;
    const c = out[cls].casual;
    console.log(`  ${pad(cls, 11)} ${pad(c.win + '%' + delta(cls, 'casual', 'win'), 15)} ${pad(g.win + '%' + delta(cls, 'greedy', 'win'), 15)} ${pad(r.win + '%' + delta(cls, 'random', 'win'), 12)} ${pad(i.win + '%', 10)} ${pad(g.earlyDeath + '%' + delta(cls, 'greedy', 'earlyDeath'), 14)} ${pad(g.avgQ, 8)} ${pad(g.hitRate + '%', 10)} ${pad(g.medScore + delta(cls, 'greedy', 'medScore'), 16)} ${pad(g.medRatio, 9)} ${pad(g.board, 10)}`);
  }
  console.log('\n  Smart bot details:');
  for (const cls of CLASSES) {
    const g = out[cls].greedy;
    console.log(`  ${pad(cls, 11)} ends with ${g.people} people at level ${g.level} · ${g.products} products · $${g.cash}M cash · ${g.actions} Actions a run, ${g.variety} different ones`);
    console.log(`  ${pad('', 11)} best quarter ${g.peak}× its Target (one run in ten: ${g.topPeak}×) · ${g.risks} risky Agendas a run, ${g.paid}% paid off · ${g.combos} Combos`);
    console.log(`  ${pad('', 11)} ends: ${Object.entries(g.causes).map(([k, v]) => `${k} ×${v}`).join(' · ')}`);
    console.log(`  ${pad('', 11)} top Actions: ${g.topCards.map(([k, v]) => `${k} ${pct(v)}%`).join(', ')}`);
    console.log(`  ${pad('', 11)} Powers, Perk buttons and Agendas a run: ${Object.entries(g.abilities).map(([k, v]) => `${k} ${v}`).join(', ') || 'none'}`);
  }

  // bands
  const warn = (m) => warnings.push(m);
  if (RUNS >= 10) out.perks = perkReport(smartRuns, openings, warn);
  const wins = CLASSES.map((c) => out[c].greedy.win);
  for (const cls of CLASSES) {
    const g = out[cls].greedy; const r = out[cls].random; const i = out[cls].idle;
    const noise = 100 / Math.sqrt(RUNS); // two standard errors
    const c = out[cls].casual;
    if (c.win < BANDS.casualWinMin - noise) warn(`${cls} is TOO HARD: a casual player wins ${c.win}% (want ≥${BANDS.casualWinMin}%)`);
    if (c.win > BANDS.casualWinMax + noise) warn(`${cls} is TOO EASY: a casual player wins ${c.win}% (want ≤${BANDS.casualWinMax}%)`);
    if (g.win < BANDS.greedyWinMin - noise) warn(`${cls} looks UNDERPOWERED: smart bot wins ${g.win}% (want ≥${BANDS.greedyWinMin}%)`);
    if (g.win > BANDS.greedyWinMax + noise) warn(`${cls} looks OVERPOWERED: smart bot wins ${g.win}% (want ≤${BANDS.greedyWinMax}%)`);
    if (g.earlyDeath > BANDS.earlyDeathMax) warn(`${cls}: ${g.earlyDeath}% of smart runs die by Q4 (want ≤${BANDS.earlyDeathMax}%): feels "randomly hard"`);
    if (r.win > BANDS.randomWinMax) warn(`${cls}: random clicking wins ${r.win}% (want ≤${BANDS.randomWinMax}%)`);
    if (i.win > BANDS.idleWinMax) warn(`${cls}: doing nothing wins ${i.win}% (want ≤${BANDS.idleWinMax}%)`);
    if (g.win - r.win < BANDS.skillGapMin) warn(`${cls}: skill barely matters (smart ${g.win}% vs random ${r.win}%, want a ${BANDS.skillGapMin}-point gap)`);
    if (g.medRatio > BANDS.medianRatioMax) warn(`${cls}: runaway economy, final profit is ${g.medRatio}× target (want ≤${BANDS.medianRatioMax})`);
    if (g.boardWin < BANDS.boardWinMin || g.boardWin > BANDS.boardWinMax) warn(`${cls}: wins ${g.boardWin}% of Board Meetings (want ${BANDS.boardWinMin} to ${BANDS.boardWinMax}%)`);
    const always = g.topCards.find(([k]) => k === 'relaunch');
    if (always && always[1] > (BANDS.relaunchShareMax[cls] ?? 0.3) && RUNS >= 10) warn(`${cls}: relaunching is ${pct(always[1])}% of all Actions taken (want ≤${pct(BANDS.relaunchShareMax[cls] ?? 0.3)}%)`);
    const top = g.topCards.find(([k]) => !['relaunch', 'launch', 'counter'].includes(k));
    if (top && top[1] > BANDS.cardShareMax && RUNS >= 10) warn(`${cls}: "${top[0]}" is ${pct(top[1])}% of all Actions taken: may be a must-pick`);
  }
  if (Math.max(...wins) - Math.min(...wins) > BANDS.classGapMax) warn(`CEO gap: ${Math.max(...wins) - Math.min(...wins)} points between best and worst smart win rate (want ≤${BANDS.classGapMax})`);

  console.log(`\nBANDS${STRICT ? ' (strict)' : ''}`);
  if (!warnings.length) ok('all balance bands healthy');
  warnings.forEach((w) => console.log(`  ${STRICT ? '✗' : '⚠'} ${w}`));
  if (RUNS < 30 && warnings.length) console.log(`  (with ${RUNS} runs, win rates are noisy: ±${Math.round(100 / Math.sqrt(RUNS) / 2)} points. Use --runs 50 before acting on a single warning.)`);
  if (STRICT) failures += warnings.length;

  if (flag('--save-baseline')) {
    writeFileSync(BASELINE, JSON.stringify({ runs: RUNS, date: new Date().toISOString().slice(0, 10), results: out }, null, 1));
    console.log(`\n  baseline saved to ${BASELINE}`);
  } else if (base && base.runs !== RUNS) console.log(`\n  (baseline was recorded with --runs ${base.runs}; run with the same count to see deltas)`);
  const jsonOut = opt('--json', null);
  if (jsonOut) writeFileSync(jsonOut, JSON.stringify(out, null, 1));
  return out;
}

// ---------------------------------------------------------------- main
async function main() {
  if (flag('--trace')) {
    const cls = opt('--trace', 'pivot');
    const seed = args[args.indexOf('--trace') + 2] || 'trace';
    const { g } = playRun(cls, seed, POLICIES.greedy);
    g.s.log.forEach((l) => console.log(`Q${l.q} ${l.msg}`));
    g.s.history.forEach((h) => console.log(`Q${h.q} profit ${h.profit} target ${h.target} ${h.hit ? 'HIT' : 'MISS'}`));
    return;
  }
  const t0 = Date.now();
  contentChecks();
  buildChecks();
  quarterChecks();
  artChecks({ fail, ok, listPictures: flag('--pictures') });
  const whole = await spread([...CLASSES.map((wholeRun) => ({ wholeRun })), ...CLASSES.map((listen) => ({ listen }))]);
  languageChecks({ fail, ok }, whole.slice(CLASSES.length));
  await invariantChecks(whole.slice(0, CLASSES.length));
  await balance();
  console.log(`\n${failures ? `✗ ${failures} failure(s)` : '✓ all checks passed'}${warnings.length && !STRICT ? `, ${warnings.length} balance warning(s)` : ''} in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  process.exitCode = failures ? 1 : 0;
}

if (isMainThread) await main();
else parentPort.on('message', ({ cls, p, from, to, perks, wholeRun, listen }) => parentPort.postMessage(wholeRun ? wholeRuns(wholeRun) : listen ? heard(listen) : { cls, p, from, perks, ...play(cls, p, from, to, perks) }));
