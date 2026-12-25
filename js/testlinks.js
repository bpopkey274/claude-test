// Test links open any screen directly: index.html?test=perk&ceo=technoking&q=5
//   test   one of SCREENS below
//   ceo    pivot | emperor | technoking | patriarch   (default pivot)
//   q      quarter to land on, 1-12                   (default 3; results, missed and perk stop at 11)
//   id     which Curveball, Move, Perk or employee to show, where that makes sense
//   seed   defaults to "test"
//   style  art style to use (works without test too)
//   lang   language to use (works without test too)
// A test link never reads or writes the saved run or the scores: main.js turns persistence off when one is open.
// No DOM in here, so the evals can open every link.
import { Game, MAX_QUARTERS } from './engine.js';
import { CEOS } from './ceos.js';
import { ACTIONS } from './content.js';
import { PERKS } from './perks.js';

/** Clicks through quarters with dull choices, propping the company up so it can't die on the way. */
function advance(g, quarter) {
  while (g.s.quarter < quarter) {
    toPhase(g, 'report');
    settle(g);
    g.nextQuarter();
  }
}
function prop(g) {
  g.s.cash = Math.max(g.s.cash, 20);
  g.s.strikes = 0;
  g.s.morale = Math.max(g.s.morale, 40);
  if (g.s.classId === 'emperor') Object.assign(g.s.c, { trust: 8, hostile: 2 });
}
function settle(g) {
  if (g.s.board && !g.s.board.done) g.boardChoose('skip');
  if (g.s.perkChoices) g.choosePerk(g.s.perkChoices[0]);
}
function toPhase(g, phase) {
  for (let i = 0; i < 12 && g.s.phase !== phase && !g.s.over; i++) {
    if (g.s.phase === 'draft') g.choosePerk(g.s.perkChoices[0]);
    else if (g.s.phase === 'plan') {
      prop(g);
      while (g.s.staff.length < 9 && g.hireCandidate(0)) { /* keep the seats warm */ }
      g.s.staffNews.forEach((n, k) => { for (let c = 0; c < 4 && n.done === undefined; c++) g.resolveNews(k, c); });
      g.fillEmpty();
      g.confirmPlan();
    } else if (g.s.phase === 'event') {
      const i2 = g.visibleChoices().findIndex((c) => !c.cost || g.canAfford(c.cost));
      g.chooseEvent(Math.max(0, i2));
    } else if (g.s.phase === 'actions') { prop(g); g.endQuarter(); } else break;
  }
}
/** Ends the quarter with revenue or costs added so that it lands on the wanted side of the target. */
function results(g, hit, strikes = 0) {
  toPhase(g, 'actions');
  prop(g);
  g.s.strikes = strikes;
  if (hit) g.tempRev(40, 'Test link windfall'); else g.overhead(40, 'Test link disaster');
  g.s.cash = 80;
  g.endQuarter();
}

/** Each screen: put the game in the right state and return { tab, sheet } for the UI (all optional). */
export const SCREENS = {
  start: () => ({ start: true }),
  draft: () => ({}),
  staff: () => ({}),
  seat: () => ({ sheet: { kind: 'seat', unit: 'sales' } }),
  employee: (g, id) => ({ sheet: { kind: 'emp', id: (g.s.staff.find((e) => e.id === id) || g.s.staff.find((e) => e.trait && !e.founder) || g.s.staff[0]).id } }),
  curveball: (g, id) => {
    toPhase(g, 'event');
    if (id) {
      g.s.event = { id };
      if (!g.currentEvent()) throw new Error(`no Curveball "${id}" for ${g.s.classId}`);
    }
    return {};
  },
  moves: (g, id) => {
    toPhase(g, 'actions');
    if (id) {
      if (!ACTIONS[id]) throw new Error(`no Move "${id}"`);
      g.s.hand[0] = id;
    }
    return {};
  },
  results: (g) => { results(g, true); return {}; },
  missed: (g) => { results(g, false); return {}; },
  board: (g) => { results(g, true, 1); return {}; },
  lastchance: (g) => { results(g, false, g.s.maxStrikes - 1); return {}; },
  owned: (g, id) => { // the sheet for a Perk you have
    if (id && !PERKS[id]) throw new Error(`no Perk "${id}"`);
    if (id && !g.has(id)) g.s.perks.push(id);
    toPhase(g, 'actions');
    return { sheet: { kind: 'perk', id: id || g.s.perks[0] } };
  },
  results_play: (g) => { // Results with the animation, from the End Quarter button
    ['scapegoat', 'hats', 'skeletoncrew', 'hamster', 'synergy'].forEach((p) => { if (!g.has(p)) g.s.perks.push(p); });
    g.s.perkData.goats = 12;
    toPhase(g, 'actions');
    g.s.skeletons = 30;
    return {};
  },
  perk: (g, id) => {
    results(g, true);
    if (id) {
      if (!PERKS[id]) throw new Error(`no Perk "${id}"`);
      g.s.perkChoices[0] = id;
    }
    return {};
  },
  stats: (g) => { toPhase(g, 'actions'); return { tab: 'stats' }; },
  feed: (g) => { toPhase(g, 'actions'); return { tab: 'feed' }; },
  won: (g) => { results(g, true); g.gameOver(true, 'You survived 12 quarters and rang the IPO bell. Somehow.'); return {}; },
  lost: (g) => { results(g, false); g.gameOver(false, 'Fired. The board ran out of patience after 3 strikes.'); return {}; },
};

const ENDS_ON_REPORT = ['results', 'missed', 'perk'];

/** Opens a test link. Returns { game, tab, sheet, start }, or null if `test` isn't in the URL. Throws on a bad link. */
export function openTestLink(params) {
  const name = params.get('test');
  if (name === null) return null;
  if (!SCREENS[name]) throw new Error(`unknown test screen "${name}". Try: ${Object.keys(SCREENS).join(', ')}`);
  const ceo = params.get('ceo') || 'pivot';
  if (!CEOS[ceo]) throw new Error(`unknown CEO "${ceo}". Try: ${Object.keys(CEOS).join(', ')}`);
  const q = Number(params.get('q') || 3);
  if (!Number.isInteger(q) || q < 1 || q > MAX_QUARTERS) throw new Error(`q must be 1 to ${MAX_QUARTERS}`);
  const last = ENDS_ON_REPORT.includes(name) ? MAX_QUARTERS - 1 : MAX_QUARTERS; // Q12 results go straight to the final screen
  const game = Game.newRun(ceo, params.get('seed') || 'test');
  if (name !== 'draft' && name !== 'start') game.choosePerk(game.s.perkChoices[0]);
  advance(game, name === 'won' ? MAX_QUARTERS : name === 'draft' ? 1 : Math.min(q, last));
  const view = SCREENS[name](game, params.get('id'));
  return { tab: 'play', sheet: null, ...view, game: view.start ? null : game };
}
