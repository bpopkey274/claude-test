// Test links: open the game on any screen without playing up to it. No DOM, so the evals can check every link.
//   index.html?test=perk&ceo=technoking&q=5
// Options: test=<screen>, ceo, q (1-12), seed, event=<curveball id>, perks=<id,id,id>, style=<art style>
import { Game, MAX_QUARTERS } from './engine.js';
import { CEOS } from './ceos.js';
import { PERKS } from './content.js';

export const SCREENS = {
  staff: 'Staffing',
  curveball: 'Curveball',
  moves: 'Moves',
  results: 'Results, target beat',
  miss: 'Results, target missed',
  perk: 'Picking a Perk',
  board: 'Board Meeting',
  fired: 'Game over',
  ipo: 'IPO',
};

const settleDrama = (g) => g.s.staffNews.forEach((n, i) => { for (let c = 0; n.done === undefined && c < 4; c++) g.resolveNews(i, c); });

/** Play one quarter on autopilot, keeping the company alive so the link always gets where it's going. */
function autoQuarter(g) {
  const s = g.s;
  s.cash = Math.max(s.cash, 40);
  settleDrama(g);
  g.autoStaff();
  g.confirmPlan();
  if (s.phase === 'event') toMoves(g);
  if (s.phase === 'actions') g.endQuarter();
  revive(g);
  if (s.board && !s.board.done) g.boardChoose('skip');
  revive(g);
  if (s.perkChoices) g.choosePerk(s.perkChoices[0]);
  g.nextQuarter();
}
function revive(g) {
  const s = g.s;
  s.strikes = 0;
  s.cash = Math.max(s.cash, 10);
  if (s.over) { s.over = null; s.phase = 'report'; }
}
function toMoves(g) {
  for (let i = 0; g.s.phase === 'event' && i < 4; i++) g.chooseEvent(i);
}

export function jumpTo({ test, ceo = 'pivot', q = 1, seed = 'test', event, perks = '' }) {
  const screen = SCREENS[test] ? test : 'staff';
  const g = Game.newRun(CEOS[ceo] ? ceo : 'pivot', seed);
  const s = g.s;
  const goal = screen === 'ipo' ? MAX_QUARTERS : Math.max(1, Math.min(MAX_QUARTERS, Number(q) || 1));
  while (s.quarter < goal) autoQuarter(g);
  s.cash = Math.max(s.cash, 20);
  perks.split(',').filter((id) => PERKS[id] && !s.perks.includes(id)).forEach((id) => { s.perks.push(id); PERKS[id].apply?.(g); });
  if (screen === 'staff') return g;

  settleDrama(g);
  g.autoStaff();
  s.lockedOut = false;
  s.phase = 'event';
  const wanted = { id: event };
  s.event = s.event || { id: 'downturn' };
  if (event) {
    const before = s.event;
    s.event = wanted;
    if (!g.currentEvent()) s.event = before; // unknown id, or another CEO's Curveball
  }
  if (screen === 'curveball') return g;
  s.lockedOut = false;
  toMoves(g);
  if (screen === 'moves') { s.phase = 'actions'; s.over = null; if (!s.hand.length) g.drawHand(); return g; }

  // Results screens: real end of quarter, then set the outcome we want to look at.
  s.phase = 'actions';
  s.over = null;
  s.strikes = 0;
  s.board = null;
  s.perkChoices = null;
  g.endQuarter();
  const hit = !['miss', 'board', 'fired'].includes(screen);
  const h = s.history[s.history.length - 1];
  h.hit = hit;
  if (hit ? h.profit < h.target : h.profit >= h.target) h.profit = Math.round(h.target * (hit ? 1.2 : 0.7) * 100) / 100;
  s.over = null;
  s.board = null;
  s.phase = 'report';
  s.strikes = hit ? 0 : 1;
  s.perkChoices = screen === 'perk' ? g.rollPerks() : null;
  if (screen === 'board') { s.strikes = 2; s.board = { lastChance: false, profit: h.target * 1.1, target: h.target, done: false }; h.hit = true; h.profit = h.target * 1.1; }
  if (screen === 'fired') { s.strikes = s.maxStrikes; g.gameOver(false, `Fired. The board ran out of patience after ${s.maxStrikes} strikes.`); }
  if (screen === 'ipo') g.gameOver(true, 'You survived 12 quarters and rang the IPO bell. Somehow.');
  return g;
}
