#!/usr/bin/env node
// Game evals: fast, deterministic checks you can re-run after every change to the game loop.
//
//   node tests/evals.js                 # invariants + 10 runs per CEO per policy, balance report
//   node tests/evals.js --runs 50       # more runs = less noise (10 runs is roughly ±15 points on win %)
//   node tests/evals.js --quick         # invariants + 3 runs each (CI smoke test, a few seconds)
//   node tests/evals.js --content       # content + art checks only (about a second; use while writing or drawing)
//   node tests/evals.js --pictures      # name every item that still needs a picture
//   node tests/evals.js --strict        # balance warnings become failures
//   node tests/evals.js --save-baseline # write tests/baseline.json; later runs print deltas against it
//   node tests/evals.js --json out.json # dump all metrics
//   node tests/evals.js --trace technoking [seed]   # print one greedy game's log
//
// Four kinds of checks:
//   1. CONTENT: every card, curveball, staff news, board approach and ability can be shown and used without crashing.
//   2. ART: every item has a scene, every drawing belongs to real content, no emoji or colours outside art/,
//      and every test link opens. Also lists what still needs a picture.
//   3. INVARIANTS (always fail the run): no exceptions, no NaN, JSON save/load works, same seed => same game,
//      every run ends by Q12, stats stay in range.
//   4. BALANCE BANDS (warnings unless --strict): win rates per CEO, gap between CEOs, early deaths,
//      skill vs. luck (smart bot vs. random bot), runaway economies.
import { writeFileSync, readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { Game, MAX_QUARTERS } from '../js/engine.js';
import { CEOS } from '../js/ceos.js';
import { ACTIONS, EVENTS, PERKS, SCANDAL_EVENT, PENDING } from '../js/content.js';
import { STAFF_NEWS, INTEL, UNIT_IDS, payroll } from '../js/staff.js';
import { BOARD_APPROACHES } from '../js/board.js';
import { KINDS } from '../js/catalog.js';
import { STYLES } from '../art/index.js';
import { SCREENS, jumpTo } from '../js/testlink.js';
import { POLICIES, playRun, continueRun } from './policies.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const BASELINE = join(HERE, 'baseline.json');
const args = process.argv.slice(2);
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
  cardShareMax: 0.12, // no single card should be more than 12% of all cards the smart bot plays
};

let failures = 0;
const warnings = [];
const fail = (msg) => { failures++; console.log(`  ✗ ${msg}`); };
const ok = (msg) => console.log(`  ✓ ${msg}`);

// ---------------------------------------------------------------- 1. content
function contentChecks() {
  console.log('\nCONTENT');
  let n = 0;
  for (const cls of CLASSES) {
    // A fresh game in the actions phase, staffed and with cash, is the sandbox for each card.
    const base = Game.newRun(cls, `content-${cls}`);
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
      try { const g = fresh(); p.apply?.(g); checkState(g, `perk ${id}`); n++; } catch (e) { fail(`${cls}: perk ${id} threw: ${e.message}`); }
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

// ---------------------------------------------------------------- 2. art and content stay separate
function artChecks() {
  console.log('\nART');
  const before = failures;
  const keys = new Set();
  for (const [kind, k] of Object.entries(KINDS)) {
    for (const { id, item } of k.items) {
      if (keys.has(`${kind}:${id}`)) fail(`${kind}:${id} is used twice`);
      keys.add(`${kind}:${id}`);
      if (!item.scene || item.scene.length < 10) fail(`${kind}:${id} has no scene (one sentence saying what its picture shows)`);
      else if (/#[0-9a-f]{3,6}\b|\bpixel|\b8-bit\b|\bfont\b/i.test(item.scene)) fail(`${kind}:${id}: the scene says how it's drawn, not what it shows`);
    }
  }
  const root = join(HERE, '..');
  if (new Set(STYLES.map((s) => s.id)).size !== STYLES.length) fail('two styles share an id');
  for (const st of STYLES) {
    const theme = join(root, 'art', st.id, 'theme.css');
    const css = existsSync(theme) ? readFileSync(theme, 'utf8') : '';
    if (!css.includes(`[data-style='${st.id}']`)) { fail(`style ${st.id}: art/${st.id}/theme.css must set its values under [data-style='${st.id}']`); continue; }
    const vars = (text) => new Set([...text.matchAll(/(--[a-z0-9-]+)\s*:/g)].map((m) => m[1]));
    const has = vars(css);
    const first = vars(readFileSync(join(root, 'art', STYLES[0].id, 'theme.css'), 'utf8'));
    for (const v of first) if (!has.has(v)) fail(`style ${st.id} is missing ${v}`);
    for (const [kind, ids] of Object.entries(st.icons)) if (kind !== 'ui') for (const id of Object.keys(ids)) if (!keys.has(`${kind}:${id}`)) fail(`style ${st.id} has an icon for ${kind}:${id}, which doesn't exist`);
    for (const key of Object.keys(st.pictures)) {
      if (!keys.has(key)) fail(`style ${st.id} has a picture for ${key}, which doesn't exist`);
      try { if (!st.picture(key).startsWith('<svg')) throw new Error('not an SVG'); } catch (e) { fail(`style ${st.id}: picture ${key} won't draw: ${e.message}`); }
    }
    for (const id of CLASSES) if (!st.portrait(id)) fail(`style ${st.id} has no portrait for ${id}`);
  }
  // colours and emoji belong to a style, never to the game
  const files = ['js', 'css'].flatMap((d) => readdirSync(join(root, d)).filter((f) => /\.(js|css)$/.test(f)).map((f) => `${d}/${f}`));
  for (const f of files) {
    readFileSync(join(root, f), 'utf8').split('\n').forEach((line, i) => {
      if (/#[0-9a-f]{3}([0-9a-f]{3})?\b|rgba?\(/i.test(line)) fail(`${f}:${i + 1} has a hard-coded colour: use a token from art/<style>/theme.css`);
      if (/\p{Emoji_Presentation}|\uFE0F/u.test(line)) fail(`${f}:${i + 1} has an emoji: put it in art/<style>/icons.js`);
    });
  }
  let links = 0;
  for (const cls of CLASSES) for (const test of Object.keys(SCREENS)) for (const q of [1, 5, 12]) {
    try {
      const g = jumpTo({ test, ceo: cls, q });
      const want = { staff: 'plan', curveball: 'event', moves: 'actions', fired: 'over', ipo: 'over' }[test] || 'report';
      if (g.s.phase !== want) fail(`test link ${test} (${cls}, Q${q}) landed on "${g.s.phase}"`);
      if (g.s.quarter !== (test === 'ipo' ? 12 : q)) fail(`test link ${test} (${cls}, Q${q}) landed on Q${g.s.quarter}`);
      if (test === 'perk' && !(g.s.perkChoices || []).length) fail(`test link perk (${cls}, Q${q}) offers no Perks`);
      if (test === 'board' && !g.boardOptions().length) fail(`test link board (${cls}, Q${q}) has no pitches`);
      links++;
    } catch (e) { fail(`test link ${test} (${cls}, Q${q}) threw: ${e.message}`); }
  }
  if (failures === before) ok(`${keys.size} scenes, ${STYLES.length} styles (${STYLES.map((s) => s.id).join(', ')}), ${links} test links`);
  const st = STYLES[0];
  for (const [kind, k] of Object.entries(KINDS)) {
    if (!k.pictures) continue;
    const todo = k.items.filter(({ id }) => !(`${kind}:${id}` in st.pictures)).map((x) => x.id);
    if (todo.length) console.log(`  · ${k.label}: ${todo.length} of ${k.items.length} need a picture${flag('--pictures') ? `: ${todo.join(', ')}` : ''}`);
  }
}

// ---------------------------------------------------------------- 3. invariants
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

function invariantChecks() {
  console.log('\nINVARIANTS');
  const before = failures;
  for (const cls of CLASSES) {
    for (const [pname, policy] of Object.entries(POLICIES)) {
      for (let i = 0; i < Math.min(RUNS, 3); i++) {
        const seed = `inv-${i}`;
        try {
          const { g } = playRun(cls, seed, policy, { onStep: (x) => checkState(x, `${cls}/${pname}/${seed} Q${x.s.quarter}`) });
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
  if (failures === before) ok(`${CLASSES.length * 3} policy×CEO combos: no crashes, no NaN, deterministic, save/load safe, always ends by Q${MAX_QUARTERS}`);
}

// ---------------------------------------------------------------- 4. balance
const median = (xs) => { const a = [...xs].sort((x, y) => x - y); return a.length ? a[Math.floor(a.length / 2)] : 0; };
const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const pct = (x) => Math.round(x * 100);

function measure(cls, pname) {
  const policy = POLICIES[pname];
  const runs = [];
  const stats = {};
  for (let i = 0; i < RUNS; i++) {
    let boardMeetings = 0; let strikesRemoved = 0; let seenBoard = -1;
    const { g } = playRun(cls, `bal-${i}`, policy, {
      stats,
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
    });
  }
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

function balance() {
  console.log(`\nBALANCE (${RUNS} runs per CEO per policy; seeds are fixed so results are comparable between changes)`);
  const out = {};
  for (const cls of CLASSES) {
    out[cls] = {};
    for (const p of Object.keys(POLICIES)) out[cls][p] = measure(cls, p);
  }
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
if (flag('--trace')) {
  const cls = opt('--trace', 'pivot');
  const seed = args[args.indexOf('--trace') + 2] || 'trace';
  const { g } = playRun(cls, seed, POLICIES.greedy);
  g.s.log.forEach((l) => console.log(`Q${l.q} ${l.msg}`));
  g.s.history.forEach((h) => console.log(`Q${h.q} rev ${h.revenue} profit ${h.profit} target ${h.target} ${h.hit ? 'HIT' : 'MISS'}`));
  process.exit(0);
}
const t0 = Date.now();
contentChecks();
artChecks();
if (flag('--content')) {
  console.log(`\n${failures ? `✗ ${failures} failure(s)` : '✓ content and art checks passed'} (invariants and balance skipped)`);
  process.exit(failures ? 1 : 0);
}
invariantChecks();
balance();
console.log(`\n${failures ? `✗ ${failures} failure(s)` : '✓ all checks passed'}${warnings.length && !STRICT ? `, ${warnings.length} balance warning(s)` : ''} in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
process.exit(failures ? 1 : 0);
