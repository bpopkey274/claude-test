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
//   1. CONTENT: every card, curveball, staff news, board approach and ability can be shown and used without crashing.
//   2. ART (tests/art-checks.js): every item has a scene, no style draws an unknown id, no color, emoji, font or border
//      size outside art/, every test link opens.
//   3. LANGUAGES (tests/language-checks.js): every language covers every text a player can see.
//   4. INVARIANTS (always fail the run): no exceptions, no NaN, JSON save/load works, same seed => same game,
//      every run ends by Q12, stats stay in range.
//   5. BALANCE BANDS (warnings unless --strict): win rates per CEO, gap between CEOs, early deaths,
//      skill vs. luck (smart bot vs. random bot), runaway economies.
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { dirname, join } from 'node:path';
import { Game, MAX_QUARTERS } from '../js/engine.js';
import { CEOS } from '../js/ceos.js';
import { ACTIONS, EVENTS, SCANDAL_EVENT, PENDING } from '../js/content.js';
import { PERKS, STYLES } from '../js/perks.js';
import { STAFF_NEWS, INTEL, UNIT_IDS, payroll } from '../js/staff.js';
import { BOARD_APPROACHES } from '../js/board.js';
import { TAP_MAX, tapMoney, countTaps, WORK, IDLE, ABSENT, REVIEWS } from '../js/contribution.js';
import { playout, playoutMs } from '../js/playout.js';
import { artChecks } from './art-checks.js';
import { languageChecks } from './language-checks.js';
import { POLICIES, playRun, continueRun } from './policies.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const BASELINE = join(HERE, 'baseline.json');
const args = isMainThread ? process.argv.slice(2) : workerData.args;
const flag = (f) => args.includes(f);
const opt = (f, d) => { const i = args.indexOf(f); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const QUICK = flag('--quick');
const RUNS = Number(opt('--runs', QUICK ? 3 : 10));
const STRICT = flag('--strict');
const CLASSES = Object.keys(CEOS);

// Balance bands: what "healthy" looks like. Tweak these as the design evolves.
const BANDS = {
  greedyWinMin: 25, // a reasonable player should win at least this often with every CEO...
  greedyWinMax: 75, // ...but it shouldn't be a formality
  classGapMax: 30, // max spread between best and worst CEO win rate (smart bot)
  earlyDeathMax: 35, // % of smart-bot runs that die before Q5
  randomWinMax: 15, // random clicking shouldn't win
  skillGapMin: 20, // smart bot should beat random bot by this many points
  idleWinMax: 10, // doing nothing shouldn't win
  medianRatioMax: 3.5, // final-quarter profit / target: above this the economy is running away
  finalGrowthMax: 0.15, // revenue growth in the final quarter
  perkLeadMax: 25, // a run that opens with one Perk shouldn't win this many points more than the average opening
  styleWinMin: 15, // opening with two Perks of the same playstyle should win at least this often...
  styleWinMax: 80, // ...but not nearly always (this covers Lone Wolf + The 10x Engineer too)
  loopMax: 1.6, // $M a quarter that hiring and firing people, and nothing else, may earn with every Axe Perk
  cardShareMax: 0.12, // no single card should be more than 12% of all cards the smart bot plays
};

let failures = 0;
const warnings = [];
const fail = (msg) => { failures++; console.log(`  ✗ ${msg}`); };
const ok = (msg) => console.log(`  ✓ ${msg}`);

// ---------------------------------------------------------------- 1. content
/** docs/voice.md, the parts a computer can check: deadpan text, and a joke on everything you pick. */
function voiceChecks() {
  const lines = [];
  const add = (where, v) => {
    if (typeof v === 'function') { try { v = v({ name: 'Greg', trait: null, stats: {}, salary: 1 }); } catch { return; } } // needs a real game: skip
    if (typeof v === 'string') lines.push([where, v]);
  };
  for (const [id, p] of [...Object.entries(PERKS), ...Object.entries(ACTIONS)]) {
    if (!p.joke) fail(`${id} has no joke`);
    add(id, p.joke); add(id, p.desc);
  }
  for (const e of [...EVENTS, SCANDAL_EVENT, ...CLASSES.flatMap((c) => CEOS[c].events), ...Object.entries(STAFF_NEWS).map(([id, n]) => ({ id, ...n }))]) {
    add(e.id, e.text);
    e.choices.forEach((c) => { add(e.id, c.label); add(e.id, c.desc); });
  }
  for (const i of INTEL) { if (!i.yes || !i.no) fail(`intel ${i.id} needs a yes and a no line`); add(`intel ${i.id}`, i.yes); add(`intel ${i.id}`, i.no); }
  [...WORK, IDLE, ABSENT].forEach((w) => { add('contribution', w.did); add('contribution', w.says); });
  Object.values(REVIEWS).flat().forEach((x) => add('contribution', x));
  for (const [where, line] of lines) if (line.includes('!')) fail(`${where} has an exclamation mark: "${line}"`);
}

function contentChecks() {
  console.log('\nCONTENT');
  voiceChecks();
  let n = 0;
  for (const cls of CLASSES) {
    // A fresh game in the actions phase, staffed and with cash, is the sandbox for each card.
    const base = Game.newRun(cls, `content-${cls}`);
    base.choosePerk(base.s.perkChoices[0]);
    base.s.staffNews.forEach((x, i) => base.resolveNews(i, 0) || base.resolveNews(i, 1));
    base.autoStaff();
    base.confirmPlan();
    if (base.s.phase === 'event') base.chooseEvent(0);
    base.s.cash = 60;
    base.s.c.meter = 60;
    const snap = JSON.stringify(base.s);
    const fresh = () => new Game(JSON.parse(snap));

    for (const [id, a] of Object.entries(ACTIONS)) {
      if (a.cls && !CEOS[a.cls]) fail(`card ${id} is for unknown CEO "${a.cls}"`);
      if (a.cls && a.cls !== cls) continue;
      try {
        const g = fresh();
        if (typeof a.desc(g) !== 'string' || !a.name) throw new Error('missing name/desc');
        if (a.cond && !a.cond(g)) continue;
        g.s.hand = [id];
        g.s.ap = 3;
        if (!g.canPlay(id)) continue;
        g.playCard(0);
        g.endQuarter();
        checkState(g, `card ${id}`);
        n++;
      } catch (e) { fail(`${cls}: card ${id} threw: ${e.message}`); }
    }
    for (const ab of CEOS[cls].abilities || []) {
      try {
        const g = fresh();
        if (ab.phases.includes('event')) {
          const h = Game.newRun(cls, `ab-${ab.id}`);
          h.choosePerk(h.s.perkChoices[0]);
          h.s.c.meter = 80; h.s.cash = 60;
          h.s.staffNews.forEach((x, i) => h.resolveNews(i, 0) || h.resolveNews(i, 1));
          h.confirmPlan();
          ab.desc(h);
          h.useAbility(ab.id);
          checkState(h, `ability ${ab.id}`);
        } else {
          ab.desc(g);
          g.useAbility(ab.id);
          g.endQuarter();
          checkState(g, `ability ${ab.id}`);
        }
        n++;
      } catch (e) { fail(`${cls}: ability ${ab.id} threw: ${e.message}`); }
    }
    for (const ev of [...EVENTS, SCANDAL_EVENT, ...(CEOS[cls].events || [])]) {
      ev.choices.forEach((c, ci) => {
        try {
          const g = fresh();
          if (ev.cond && !ev.cond(g)) return;
          if (typeof ev.text === 'function') ev.text(g);
          if (c.cond && !c.cond(g)) return;
          c.effect(g);
          checkState(g, `event ${ev.id}`);
          n++;
        } catch (e) { fail(`${cls}: event ${ev.id} choice ${ci} threw: ${e.message}`); }
      });
    }
    for (const [id, def] of Object.entries(STAFF_NEWS)) {
      def.choices.forEach((c, ci) => {
        try {
          const g = fresh();
          g.s.phase = 'plan';
          const e = g.s.staff.find((x) => !x.founder && (!def.cond || def.cond(x)));
          if (!e) return;
          def.text(e);
          g.s.staffNews = [{ id, emp: e.id }];
          if (!g.resolveNews(0, ci)) throw new Error('could not resolve');
          if (g.resolveNews(0, ci)) throw new Error('resolved the same news twice');
          checkState(g, `news ${id}`);
          n++;
        } catch (e) { fail(`${cls}: staff news ${id} choice ${ci} threw: ${e.message}`); }
      });
    }
    for (const a of BOARD_APPROACHES) {
      if (a.cls && a.cls !== cls) continue;
      [true, false].forEach((won) => {
        try {
          const g = fresh();
          a.desc(g);
          const p = a.odds(g);
          if (!(p >= 0 && p <= 1)) throw new Error(`odds out of range: ${p}`);
          a.apply(g, won);
          checkState(g, `board ${a.id}`);
          n++;
        } catch (e) { fail(`${cls}: board approach ${a.id} threw: ${e.message}`); }
      });
    }
    for (const [id, p] of Object.entries(PERKS)) {
      if (p.cls && p.cls !== cls) continue;
      try {
        const g = fresh();
        if (!g.has(id)) g.s.perks.push(id);
        p.apply?.(g);
        if (typeof p.desc !== 'string' || !p.joke) throw new Error('missing desc/joke');
        g.s.skeletons = 40;
        p.status?.(g);
        if (p.use) { g.s.perkUsed = {}; if (!g.usePerk(id)) throw new Error(`button refused: ${g.perkState(id).why}`); if (g.usePerk(id)) throw new Error('button worked twice in a quarter'); }
        g.endQuarter();
        checkState(g, `perk ${id}`);
        n++;
      } catch (e) { fail(`${cls}: perk ${id} threw: ${e.message}`); }
    }
    for (const id of Object.keys(PENDING)) {
      try { const g = fresh(); PENDING[id](g, { id }); checkState(g, `pending ${id}`); n++; } catch (e) { fail(`${cls}: pending effect ${id} threw: ${e.message}`); }
    }
    if (!CEOS[cls].org || !UNIT_IDS.every((u) => CEOS[cls].org.slots[u] >= 1)) fail(`${cls}: org.slots must give every unit at least 1 seat`);
  }
  INTEL.forEach((i) => { if (!UNIT_IDS.includes(i.unit)) fail(`intel ${i.id} has unknown unit ${i.unit}`); });
  // every scheduled id needs a handler
  const src = Object.values(ACTIONS).map((a) => a.play.toString()).join('\n');
  for (const m of src.matchAll(/schedule\('([a-z_]+)'/g)) if (!PENDING[m[1]]) fail(`card schedules "${m[1]}" but PENDING has no handler`);
  if (!failures) ok(`${n} cards/abilities/curveballs/news/board/perk effects ran cleanly for every CEO`);
}

// ---------------------------------------------------------------- 2. invariants
const NUMS = ['revenue', 'costs', 'cash', 'growth', 'morale', 'rep', 'skeletons', 'strikes', 'totalProfit', 'tempRev', 'tempCost'];
function checkState(g, where) {
  const s = g.s;
  for (const k of NUMS) if (typeof s[k] !== 'number' || !Number.isFinite(s[k])) throw new Error(`${where}: s.${k} is ${s[k]}`);
  if (s.c.meter !== undefined && !Number.isFinite(s.c.meter)) throw new Error(`${where}: meter is ${s.c.meter}`);
  if (s.morale < 0 || s.morale > 100) throw new Error(`${where}: morale ${s.morale} out of range`);
  if (s.rep < 0 || s.rep > 100) throw new Error(`${where}: rep ${s.rep} out of range`);
  for (const e of s.staff) {
    for (const [k, v] of Object.entries(e.stats)) if (!Number.isFinite(v) || v < 0 || v > 13) throw new Error(`${where}: ${e.name}.${k} = ${v}`);
    if (!Number.isFinite(e.salary) || e.salary < 0) throw new Error(`${where}: ${e.name} salary ${e.salary}`);
  }
  for (const u of UNIT_IDS) {
    const n = s.staff.filter((e) => e.unit === u).length;
    if (n > s.slots[u]) throw new Error(`${where}: ${u} has ${n} people in ${s.slots[u]} seats`);
  }
  if (new Set(s.staff.map((e) => e.id)).size !== s.staff.length) throw new Error(`${where}: duplicate employee ids`);
}

/** The results screen has to add up: the steps sum to the profit, whatever Perks are involved. */
function checkResults(g, where) {
  if (g.s.phase === 'report' && !g.s.perkChoices) throw new Error(`${where}: a quarter ended without offering a Perk`);
  const r = g.s.results;
  if (!r) return;
  const last = g.s.history[g.s.history.length - 1];
  if (last.q !== g.s.quarter) return;
  const sum = r.steps.reduce((a, x) => a + x.amount, 0);
  if (Math.abs(sum - r.profit) > 0.1 || Math.abs(r.profit - last.profit) > 0.01) throw new Error(`${where}: results steps add up to ${sum.toFixed(2)}, profit is ${r.profit.toFixed(2)}`);
}

/** Hire-and-fire: with all three Axe Perks, how much does churning every candidate earn in a quarter? */
function moneyLoop() {
  let worst = 0;
  for (const cls of CLASSES) for (let i = 0; i < 20; i++) {
    const g = Game.newRun(cls, `loop-${i}`);
    g.s.perks = ['scapegoat', 'severance', 'openfloor'];
    g.s.phase = 'plan';
    g.s.cash = 1000;
    while (g.s.candidates.length) { const id = g.s.candidates[0].id; if (!g.hireCandidate(0)) break; g.fireStaff(id); }
    worst = Math.max(worst, g.s.cash - 1000);
  }
  return worst;
}

/** The bars on the Play screen: looking must not change the run, in minus out must be profit, and every department gets a number. */
function forecastChecks() {
  for (const cls of CLASSES) {
    const g = Game.newRun(cls, `forecast-${cls}`);
    g.choosePerk(g.s.perkChoices[0]);
    const before = JSON.stringify(g.s);
    const f = g.forecast();
    if (JSON.stringify(g.s) !== before) fail(`${cls}: forecast() changed the run`);
    if (Math.abs(f.in - f.out - f.profit) > 0.02) fail(`${cls}: money in minus money out is not the profit`);
    for (const u of UNIT_IDS) if (!Number.isFinite(f.depts[u])) fail(`${cls}: no forecast for ${u}`);
  }
}

/** The quarter playing out: the rehearsal must tell the truth, and tapping may add its tiny amount and nothing else. */
function playoutChecks() {
  const MAX_SHARE = 0.07; // of the Target: what a full quarter of tapping may be worth, even in Q1
  for (const cls of CLASSES) for (let i = 0; i < 5; i++) {
    playRun(cls, `playout-${i}`, POLICIES.greedy, { onStep: (g) => {
      if (g.s.phase !== 'actions') return;
      const at = `${cls}/playout-${i} Q${g.s.quarter}`;
      const before = JSON.stringify(g.s);
      const r = g.rehearse();
      if (JSON.stringify(g.s) !== before) fail(`${at}: rehearse() changed the run`);
      const end = (taps) => { const h = new Game(JSON.parse(before)); h.endQuarter(taps); return h.s; };
      const idle = end(0); const busy = end(60); const cheat = end(1e9);
      if (JSON.stringify(idle.results) !== JSON.stringify(r)) fail(`${at}: the rehearsal and the real quarter differ`);
      if (Math.abs(busy.results.profit - r.profit - tapMoney(60)) > 1e-6) fail(`${at}: 60 taps changed the profit by ${busy.results.profit - r.profit}`);
      if (cheat.results.taps !== TAP_MAX || tapMoney(TAP_MAX) > r.target * MAX_SHARE) fail(`${at}: tapping is worth too much`);
      for (const big of [false, true]) {
        const p = playout(r, { big });
        if (Math.abs(p.total(1) - r.profit) > 1e-6) fail(`${at}: the race ends on ${p.total(1)}, profit is ${r.profit}`);
        if (playoutMs(p) < 8000 || playoutMs(p) > 15000) fail(`${at}: the quarter plays for ${playoutMs(p)} ms, want 8 to 15 seconds`);
      }
    } });
  }
  for (const odd of [NaN, undefined, -5, 'x']) if (countTaps(odd) !== 0) fail(`${odd} taps should count as none`);
}

/** Same seed, same game in every browser: a random sort comparator breaks that, and so does Math.random(). */
function seedChecks() {
  for (const f of ['engine.js', 'content.js', 'staff.js', 'ceos.js', 'board.js', 'perks.js', 'contribution.js', 'playout.js']) {
    const code = readFileSync(join(HERE, '../js', f), 'utf8');
    if (/sort\([^\n]*(rand|chance)\(/.test(code)) fail(`js/${f} shuffles with sort(): use g.shuffle()`);
    if (f !== 'engine.js' && code.includes('Math.random')) fail(`js/${f} uses Math.random(): use g.rand()`);
  }
}

function invariantChecks() {
  console.log('\nINVARIANTS');
  const before = failures;
  for (const cls of CLASSES) {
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
      const a = playRun(cls, 'save-1', POLICIES.greedy, { stopAtQuarter: 5 }).g;
      if (!a.s.over) {
        const b = new Game(JSON.parse(JSON.stringify(a.s)));
        continueRun(a, POLICIES.greedy);
        continueRun(b, POLICIES.greedy);
        if (a.score() !== b.score()) fail(`${cls}: save/load changes the outcome (${a.score()} vs ${b.score()})`);
      }
    } catch (e) { fail(`${cls}: save/load run threw: ${e.message}`); }
  }
  forecastChecks();
  playoutChecks();
  seedChecks();
  const loop = moneyLoop();
  if (loop > BANDS.loopMax) fail(`The Axe is a money machine: hiring and firing alone earns $${loop.toFixed(2)}M a quarter (want ≤$${BANDS.loopMax}M)`);
  if (failures === before) ok(`${CLASSES.length * 3} policy×CEO combos: no crashes, no NaN, deterministic, save/load safe, always ends by Q${MAX_QUARTERS}, results add up, best hire-and-fire loop $${loop.toFixed(2)}M/q`);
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
    let boardMeetings = 0; let strikesRemoved = 0; let seenBoard = -1;
    const { g } = playRun(cls, `bal-${i}`, policy, {
      stats, perks,
      onStep: (x) => {
        const b = x.s.board;
        if (b && b.done && seenBoard !== x.s.quarter) { seenBoard = x.s.quarter; boardMeetings++; if (b.result === 'won') strikesRemoved++; }
      },
    });
    const s = g.s;
    const last = s.history[s.history.length - 1] || { profit: 0, target: 1 };
    runs.push({
      win: !!s.over.win,
      quarter: s.quarter,
      score: g.score(),
      cause: s.over.win ? 'won' : s.over.reason.split('.')[0].replace(/after \d+ strikes/, '').trim(),
      hitRate: s.history.filter((h) => h.hit).length / Math.max(1, s.history.length),
      ratio: last.profit / Math.max(0.1, last.target),
      growth: last.growth || 0,
      staff: s.staff.length,
      payroll: payroll(g),
      seats: UNIT_IDS.reduce((a, u) => a + s.slots[u], 0),
      boardMeetings,
      strikesRemoved,
      perks: s.perks,
    });
  }
  return { runs, stats };
}

function summarize(runs, stats) {
  const cards = Object.entries(stats).filter(([k]) => k.startsWith('card:'));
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
    finalGrowth: +median(runs.map((r) => r.growth)).toFixed(3),
    staff: +mean(runs.map((r) => r.staff)).toFixed(1),
    seats: +mean(runs.map((r) => r.seats)).toFixed(1),
    payroll: +mean(runs.map((r) => r.payroll)).toFixed(1),
    board: `${runs.reduce((a, r) => a + r.strikesRemoved, 0)}/${runs.reduce((a, r) => a + r.boardMeetings, 0)}`,
    causes,
    topCards: cards.sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => [k.slice(5), +(v / Math.max(1, totalCards)).toFixed(2)]),
    abilities: Object.fromEntries(Object.entries(stats).filter(([k]) => k.startsWith('ability:')).map(([k, v]) => [k.slice(8), +(v / RUNS).toFixed(1)])),
    hires: +((stats.hires || 0) / RUNS).toFixed(1),
    seatBuys: +((stats.seats || 0) / RUNS).toFixed(1),
    fires: +((stats.fires || 0) / RUNS).toFixed(1),
  };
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
  const parts = [];
  const jobs = Math.min(queue.length, Number(opt('--jobs', availableParallelism())));
  const worker = () => new Promise((resolve, reject) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { args } });
    const next = () => { const t = queue.shift(); if (t) w.postMessage(t); else { w.terminate(); resolve(); } };
    w.on('message', (m) => { parts.push(m); next(); });
    w.on('error', reject);
    next();
  });
  return Promise.all(Array.from({ length: jobs }, worker)).then(() => {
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
  console.log(`\n  ${pad('CEO', 11)} ${pad('smart win', 15)} ${pad('random', 12)} ${pad('idle', 10)} ${pad('early death', 14)} ${pad('avg Q', 8)} ${pad('hit rate', 10)} ${pad('med score', 16)} ${pad('end P/T', 9)} ${pad('board won', 10)}`);
  for (const cls of CLASSES) {
    const g = out[cls].greedy; const r = out[cls].random; const i = out[cls].idle;
    console.log(`  ${pad(cls, 11)} ${pad(g.win + '%' + delta(cls, 'greedy', 'win'), 15)} ${pad(r.win + '%' + delta(cls, 'random', 'win'), 12)} ${pad(i.win + '%', 10)} ${pad(g.earlyDeath + '%' + delta(cls, 'greedy', 'earlyDeath'), 14)} ${pad(g.avgQ, 8)} ${pad(g.hitRate + '%', 10)} ${pad(g.medScore + delta(cls, 'greedy', 'medScore'), 16)} ${pad(g.medRatio, 9)} ${pad(g.board, 10)}`);
  }
  console.log('\n  Smart bot details:');
  for (const cls of CLASSES) {
    const g = out[cls].greedy;
    console.log(`  ${pad(cls, 11)} staff ${g.staff} · seats ${g.seats} · payroll $${g.payroll}M · hires/run ${g.hires} · seats bought/run ${g.seatBuys} · fires/run ${g.fires} · final growth ${(g.finalGrowth * 100).toFixed(1)}%`);
    console.log(`  ${pad('', 11)} ends: ${Object.entries(g.causes).map(([k, v]) => `${k} ×${v}`).join(' · ')}`);
    console.log(`  ${pad('', 11)} top cards: ${g.topCards.map(([k, v]) => `${k} ${pct(v)}%`).join(', ')}`);
    console.log(`  ${pad('', 11)} abilities/run: ${Object.entries(g.abilities).map(([k, v]) => `${k} ${v}`).join(', ') || 'none'}`);
  }

  // bands
  const warn = (m) => warnings.push(m);
  if (RUNS >= 10) out.perks = perkReport(smartRuns, openings, warn);
  const wins = CLASSES.map((c) => out[c].greedy.win);
  for (const cls of CLASSES) {
    const g = out[cls].greedy; const r = out[cls].random; const i = out[cls].idle;
    if (g.win < BANDS.greedyWinMin) warn(`${cls} looks UNDERPOWERED: smart bot wins ${g.win}% (want ≥${BANDS.greedyWinMin}%)`);
    if (g.win > BANDS.greedyWinMax) warn(`${cls} looks OVERPOWERED: smart bot wins ${g.win}% (want ≤${BANDS.greedyWinMax}%)`);
    if (g.earlyDeath > BANDS.earlyDeathMax) warn(`${cls}: ${g.earlyDeath}% of smart runs die by Q4 (want ≤${BANDS.earlyDeathMax}%): feels "randomly hard"`);
    if (r.win > BANDS.randomWinMax) warn(`${cls}: random clicking wins ${r.win}% (want ≤${BANDS.randomWinMax}%)`);
    if (i.win > BANDS.idleWinMax) warn(`${cls}: doing nothing wins ${i.win}% (want ≤${BANDS.idleWinMax}%)`);
    if (g.win - r.win < BANDS.skillGapMin) warn(`${cls}: skill barely matters (smart ${g.win}% vs random ${r.win}%, want a ${BANDS.skillGapMin}-point gap)`);
    if (g.medRatio > BANDS.medianRatioMax) warn(`${cls}: runaway economy, final profit is ${g.medRatio}× target (want ≤${BANDS.medianRatioMax})`);
    if (g.finalGrowth > BANDS.finalGrowthMax) warn(`${cls}: final growth ${(g.finalGrowth * 100).toFixed(1)}% (want ≤${BANDS.finalGrowthMax * 100}%): compounding too hard`);
    const top = g.topCards[0];
    if (top && top[1] > BANDS.cardShareMax && RUNS >= 10) warn(`${cls}: "${top[0]}" is ${pct(top[1])}% of all cards played: may be a must-pick`);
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
    g.s.history.forEach((h) => console.log(`Q${h.q} rev ${h.revenue} profit ${h.profit} target ${h.target} ${h.hit ? 'HIT' : 'MISS'}`));
    return;
  }
  const t0 = Date.now();
  contentChecks();
  artChecks({ fail, ok, listPictures: flag('--pictures') });
  languageChecks({ fail, ok });
  invariantChecks();
  await balance();
  console.log(`\n${failures ? `✗ ${failures} failure(s)` : '✓ all checks passed'}${warnings.length && !STRICT ? `, ${warnings.length} balance warning(s)` : ''} in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  process.exitCode = failures ? 1 : 0;
}

if (isMainThread) await main();
else parentPort.on('message', ({ cls, p, from, to, perks }) => parentPort.postMessage({ cls, p, from, perks, ...play(cls, p, from, to, perks) }));
