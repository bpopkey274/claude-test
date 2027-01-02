// Whole runs without a screen, in parallel: how often each player wins, and where runs end.
//   node launch/tests/sim.js [--runs 200] [--bot casual]
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { BOTS, play } from './bots.js';
import { TARGETS, QUARTERS } from '../js/engine.js';

if (!isMainThread) {
  const { jobs, me, of } = workerData;
  parentPort.postMessage(jobs.filter((_, i) => i % of === me).map(({ bot, seed }) => { const g = play(bot, seed); return { bot, win: g.s.over?.win, q: g.s.quarter, history: g.s.history, chairs: g.s.chairs.map((x) => x.id), people: g.s.people.length, alumni: g.s.alumni, cash: g.s.cash, version: g.s.version, best: g.s.best }; }));
} else {
  const arg = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? or : process.argv[i + 1]; };
  const runs = Number(arg('runs', 200)); const only = arg('bot');
  const jobs = (only ? only.split(',') : Object.keys(BOTS)).flatMap((bot) => Array.from({ length: bot === 'casual' || bot === 'random' ? runs * 2 : runs }, (_, i) => ({ bot, seed: `s${i}` })));
  const of = Math.max(1, availableParallelism() - 1);
  const all = (await Promise.all(Array.from({ length: of }, (_, me) => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { jobs, me, of } }); w.on('message', ok); w.on('error', no); })))).flat();
  const med = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];
  const pct = (a, b) => `${Math.round((100 * a) / (b || 1))}%`;
  for (const bot of new Set(jobs.map((j) => j.bot))) {
    const mine = all.filter((r) => r.bot === bot);
    console.log(`${bot.padEnd(12)} wins ${pct(mine.filter((r) => r.win).length, mine.length).padStart(4)} of ${mine.length}  fired in Q1-8: ${Array.from({ length: QUARTERS }, (_, q) => mine.filter((r) => !r.win && r.q === q + 1).length).join(' ')}   lets go ${med(mine.map((r) => r.alumni))}, ends with ${med(mine.map((r) => r.people))} people`);
    console.log(`             result / Target by quarter: ${TARGETS.map((t, q) => { const h = mine.flatMap((r) => r.history.filter((x) => x.quarter === q + 1).map((x) => x.total / t)); return h.length ? med(h).toFixed(1) : '-'; }).join(' ')}`);
  }
  const good = all.filter((r) => r.bot === 'careful' || r.bot === 'alwaysfires' || r.bot === 'neverfires'); const base = good.filter((r) => r.win).length / (good.length || 1);
  const ids = {}; good.forEach((r) => r.chairs.forEach((id) => { (ids[id] ||= [0, 0]); ids[id][0]++; if (r.win) ids[id][1]++; }));
  console.log(`\nexecutives at the end (wins | times), all careful players win ${Math.round(base * 100)}%`);
  console.log(Object.entries(ids).sort((a, b) => b[1][1] / b[1][0] - a[1][1] / a[1][0]).map(([id, [n, w]]) => `${id} ${pct(w, n)}|${n}`).join('  '));
}
