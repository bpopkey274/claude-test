// Test links open any screen directly: index.html?test=perk&ceo=technoking&q=5
//   test   one of SCREENS below
//   ceo    pivot | emperor | technoking | patriarch   (default pivot)
//   q      quarter to land on, 1-8                    (default 3; screens that come after a quarter stop at 7)
//   id     which Curveball, Action, Perk, Expense, person or product to show, where that makes sense
//   seed   defaults to "test"
//   style  art style to use (works without test too)
//   lang   language to use (works without test too)
// A test link never reads or writes the saved run or the scores: main.js turns persistence off when one is open.
// No DOM in here, so the evals can open every link.
import { Game, MAX_QUARTERS } from './engine.js';
import { CEOS } from './ceos.js';
import { ACTIONS } from './actions.js';
import { STAFF_NEWS } from './dramas.js';
import { PERKS } from './perks.js';
import { EXPENSES } from './expenses.js';
import { AGENDAS, rollAgendas } from './agendas.js';
import { CATALOG } from './catalog.js';
import { makeCharacter, raiseTo } from './people.js';

/** Does `step` until `done`. A link that gets stuck says so instead of hanging the page. */
function until(done, step) { for (let i = 0; !done(); i++) { if (i > 40) throw new Error('this test link got stuck'); step(); } }
const answer = (g) => g.answer(Math.max(0, g.choices().findIndex((c) => !c.locked)));

/** Dull but sensible play, propping the company up so it can't die on the way. */
function advance(g, quarter) {
  while (g.s.quarter < quarter) {
    prop(g);
    if (g.freeFloors > 0 && g.s.launchable.length) g.launch(g.s.launchable[0]);
    const old = [...g.s.products].sort((a, b) => a.demand - b.demand)[0];
    if (old.demand < 35 && old.age > 0) g.doRelaunch(old.uid);
    finish(g, true);
    until(() => g.s.phase !== 'after', () => click(g));
  }
}
function prop(g) {
  g.s.cash = Math.min(14, Math.max(g.s.cash, 8));
  g.s.strikes = 0;
  g.s.morale = Math.max(g.s.morale, 45);
}
/** Past whatever is on screen after a quarter. */
function click(g) {
  const { now } = g;
  if (now.kind === 'promote') g.promote(0);
  else if (now.kind === 'shop') { // one of each, if it fits
    const { perks, people } = g.s.shop;
    const p = perks.find((x) => !g.whyNotBuy(x.id)); if (p && g.s.perks.length < 4) g.buyPerk(p.id);
    const i = people.findIndex((x) => !g.whyNotRecruit(x.who)); if (i >= 0) g.recruit(i);
    g.leaveShop();
  }
  else if (now.kind === 'agenda') g.chooseAgenda('usual');
  else { g.s.board.directors.forEach((d) => { d.left = 0; }); g.judge(); g.leaveBoard(); }
}
/** Runs the quarter and lands it on the wanted side of the Target. */
function finish(g, hit) {
  prop(g);
  g.run();
  until(() => !g.s.stop, () => answer(g));
  land(g, hit);
  g.endQuarter(12);
}
/** Makes up whatever Revenue is missing, or too much. */
function land(g, hit) { const want = g.target() * (hit ? 1.12 : 0.7); const { rev, profit } = g.tally(); g.earn(((want - profit) / Math.max(0.01, profit / rev)), 'Test link'); if (!hit) g.s.cash = 12; }
const ballOf = (g, id) => { if (!g.ballDef(id)) throw new Error(`no Curveball "${id}" for ${g.s.classId}`); };
/** The Curveball, or a Staff Drama. */
function stopAt(g, kind, id) {
  g.run();
  for (let i = 0; i < 4 && g.s.stop && g.s.stop.kind !== kind; i++) answer(g);
  if (kind === 'curveball') {
    if (id) ballOf(g, id);
    if (id) g.s.stop = { kind, id, on: g.s.products[0].uid };
    return;
  }
  const d = id || 'poach';
  if (!STAFF_NEWS[d]) throw new Error(`no Staff Drama "${d}"`);
  const who = g.s.people.find((e) => !e.founder && e.on);
  g.s.week = 9;
  g.s.stop = { kind, id: d, emp: who.id, on: who.on };
}
const after = (kind, item) => (g) => { finish(g, true); g.s.queue = [item(g)]; g.s.queue[0].kind = kind; if (kind === 'shop') g.openNext(); return { read: true }; };
const board = (g) => { finish(g, g.s.quarter !== 8); g.s.queue = [{ kind: 'board' }]; g.openNext(); return { read: true }; };

/** Each screen: put the game in the right state and return { view, sheet, read, start, swapping } for the UI (all optional). */
export const SCREENS = {
  start: () => ({ start: true }),
  collection: (g, id) => { // id: which shelf, or one thing on it like perk:fixer
    const [type, key] = (id || 'person').split(':');
    if (!['person', 'product', 'perk', 'expense', 'action'].includes(type) || (key && !CATALOG[id])) throw new Error(`nothing in the Collection is called "${id}"`);
    return { start: true, view: 'collection', shelf: type, sheet: key ? { kind: 'item', id } : null };
  },
  draft: () => ({}),
  plan: () => ({}),
  product: (g, id) => ({ sheet: { kind: 'product', id: (g.s.products.find((p) => p.id === id) || g.s.products[0]).uid } }),
  person: (g, id) => {
    if (id && !g.s.people.some((e) => e.key === id)) { g.s.people = g.s.people.slice(0, 7); g.join(makeCharacter(g, id, 3)); }
    return { sheet: { kind: 'person', id: (g.s.people.find((e) => e.key === id) || g.s.people.find((e) => !e.founder)).id } };
  },
  place: (g) => ({ sheet: { kind: 'place', id: g.s.products[0].uid } }),
  launch: (g) => { if (!g.freeFloors) g.bury(g.s.products[0].uid); return { sheet: { kind: 'launch' } }; },
  action: (g, id) => {
    const which = id || 'aitraining';
    if (!ACTIONS[which]) throw new Error(`no Action "${which}"`);
    prop(g);
    g.s.offers[0] = { id: which };
    return { sheet: { kind: 'action', i: 0 } };
  },
  swapping: () => ({ swapping: [1, 3] }),
  plays: () => ({ sheet: { kind: 'plays' } }),
  count: () => ({ sheet: { kind: 'count' } }),
  ball: (g, id) => { if (id) { ballOf(g, id); g.s.curveballs[0] = { id, on: null }; } return { sheet: { kind: 'ball', i: 0 } }; },
  run: (g) => { prop(g); g.s.curveballs.forEach((b) => { b.handled = true; }); g.run(); until(() => !g.s.stop, () => answer(g)); return {}; }, // the count, from the start
  curveball: (g, id) => { stopAt(g, 'curveball', id); return {}; },
  drama: (g, id) => { stopAt(g, 'drama', id); return {}; },
  results: (g) => { finish(g, true); return {}; },
  missed: (g) => { finish(g, false); return {}; },
  promote: after('promote', (g) => { const e = g.s.people.find((x) => !x.founder); raiseTo(e, 3); e.promos = []; return { emp: e.id, picks: g.promotionsFor(e) }; }),
  shop: (g) => { const view = after('shop', () => ({}))(g); g.s.cash = 11; return view; },
  recruit: (g) => { after('shop', () => ({}))(g); return { read: true, sheet: { kind: 'recruit', i: 0 } }; },
  swap: (g) => { after('shop', () => ({}))(g); g.s.shop.people[0] = { who: makeCharacter(g, g.s.cast[0], 5) }; raiseTo(g.s.people.at(-1), 5); g.s.payrollExtra += g.levels - g.payrollMax; return { read: true, sheet: { kind: 'recruit', i: 0 } }; },
  expense: (g, id) => {
    if (id && !EXPENSES[id]) throw new Error(`no Expense "${id}"`);
    after('shop', () => ({}))(g);
    g.s.shop.expenses[0] = { id: id || 'playbook', play: 'campaign' };
    return { read: true, sheet: { kind: 'expense', i: 0 } };
  },
  board: (g) => board(g),
  boardwon: (g) => { board(g); g.s.board.directors.forEach((d) => { d.left = 0; }); g.judge(); return { read: true }; },
  boardlost: (g) => { board(g); g.concede(); return { read: true }; },
  perk: (g, id) => { // a Perk in the shop
    if (id && !PERKS[id]) throw new Error(`no Perk "${id}"`);
    after('shop', () => ({}))(g);
    if (id) g.s.shop.perks[0] = { id };
    return { read: true, sheet: { kind: 'sale', i: 0 } };
  },
  agenda: (g, id) => {
    if (id && (!AGENDAS[id] || id === 'usual')) throw new Error(`no Agenda "${id}"`);
    const view = after('agenda', () => ({}))(g);
    rollAgendas(g);
    if (id && !g.s.agendaChoices.includes(id)) g.s.agendaChoices[1] = id;
    return view;
  },
  directors: () => ({ sheet: { kind: 'directors' } }),
  targets: () => ({ sheet: { kind: 'targets' } }),
  owned: (g, id) => { // the sheet for a Perk you have
    if (id && !PERKS[id]) throw new Error(`no Perk "${id}"`);
    if (id && !g.has(id)) g.s.perks.push(id);
    return { sheet: { kind: 'perk', id: id || g.s.perks[0] } };
  },
  menu: () => ({ sheet: { kind: 'menu' } }),
  help: () => ({ start: true, view: 'help' }),
  stats: () => ({ sheet: { kind: 'stats' } }),
  feed: () => ({ sheet: { kind: 'feed' } }),
  won: (g) => { finish(g, true); g.gameOver(true, 'You rang the bell. It was louder than expected. You have asked for a smaller bell.'); return {}; },
  lost: (g) => { finish(g, false); g.s.strikes = g.s.maxStrikes; g.gameOver(false, `Fired after ${g.s.strikes} Strikes. Your badge stopped working before your phone did.`); return {}; },
};
const AFTER_ONLY = ['results', 'missed', 'promote', 'shop', 'recruit', 'swap', 'expense', 'perk', 'agenda'];
const FRESH = ['draft', 'start', 'collection', 'help'];
const AT_THE_BOARD = ['board', 'boardwon', 'boardlost'];

/** Opens a test link. Returns { game, view, sheet, start, ... }, or null if `test` isn't in the URL. Throws on a bad link. */
export function openTestLink(params) {
  const name = params.get('test');
  if (name === null) return null;
  if (!SCREENS[name]) throw new Error(`unknown test screen "${name}". Try: ${Object.keys(SCREENS).join(', ')}`);
  const ceo = params.get('ceo') || 'pivot';
  if (!CEOS[ceo]) throw new Error(`unknown CEO "${ceo}". Try: ${Object.keys(CEOS).join(', ')}`);
  const q = Number(params.get('q') || 3);
  if (!Number.isInteger(q) || q < 1 || q > MAX_QUARTERS) throw new Error(`q must be 1 to ${MAX_QUARTERS}`);
  const last = name === 'agenda' ? MAX_QUARTERS - 2 : AFTER_ONLY.includes(name) ? MAX_QUARTERS - 1 : MAX_QUARTERS;
  const game = Game.newRun(ceo, params.get('seed') || 'test');
  if (!FRESH.includes(name)) game.choosePerk(game.s.perkChoices[0]);
  advance(game, name === 'won' ? MAX_QUARTERS : FRESH.includes(name) ? 1 : AT_THE_BOARD.includes(name) ? (q > 4 ? 8 : 4) : Math.min(q, last));
  if (name !== 'draft') prop(game);
  const view = SCREENS[name](game, params.get('id'));
  return { view: 'plan', sheet: null, ...view, game: view.start ? null : game };
}
