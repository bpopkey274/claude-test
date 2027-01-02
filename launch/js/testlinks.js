// Links that open any screen: launch/?test=shop&q=5&seed=x&chairs=people,yes:cult. They never touch a saved run.
import { Game } from './engine.js';

/** A game somewhere in the middle, without playing to it. */
function at(q, seed, chairs) {
  const g = Game.start({ seed });
  g.s.chairs = chairs.map((x) => { const [id, ed] = x.split(':'); return { id, ed: ed || null }; });
  while (g.s.quarter < q) { g.s.version += 4; g.s.total = g.target * 1.2; if (g.directors.length) g.s.words.push(['ai', 'pets', 'organic'][g.s.words.length]); g.beat(); g.s.cash = 14; g.startQuarter(); }
  return g;
}
const win = (g) => { g.s.total = Math.round(g.target * 1.3); g.s.launches = 1; g.beat(); };
const SCREENS = {
  play: (g) => ({ game: g }),
  picked: (g) => ({ game: g, picked: [...g.s.hand].sort((a, b) => g.person(b).level - g.person(a).level).slice(0, 5) }),
  sets: (g) => ({ game: g, sheet: { kind: 'sets' } }), company: (g) => ({ game: g, sheet: { kind: 'company' } }), menu: (g) => ({ game: g, sheet: { kind: 'menu' } }), chair: (g) => ({ game: g, sheet: { kind: 'chair', i: 1 } }), director: (g) => ({ game: g, sheet: { kind: 'director', id: g.directors[0] || 'gerald' } }),
  help: () => ({ game: null, sheet: { kind: 'help' } }), gallery: () => ({ game: null, sheet: { kind: 'gallery' } }), start: () => ({ game: null }),
  seat: (g) => { const e = g.hand[0]; e.level = 10; g.s.chairs.length = 3; g.credit(e); return { game: g }; },
  results: (g) => { win(g); return { game: g }; },
  word: (g) => { g.s.board[g.s.quarter] = ['finch']; win(g); g.proceed(); return { game: g }; },
  shop: (g) => { win(g); g.s.board[g.s.quarter] = []; g.proceed(); return { game: g }; },
  ware: (g) => { SCREENS.shop(g); g.s.shop.executives[0].ed = 'cover'; return { game: g, sheet: { kind: 'ware', i: 0 } }; },
  item: (g) => { SCREENS.shop(g); return { game: g, sheet: { kind: 'item', i: 0 } }; },
  newcomer: (g) => { SCREENS.shop(g); return { game: g, sheet: { kind: 'newcomer', i: 0 } }; },
  choose: (g) => { SCREENS.shop(g); g.s.shop.items[1] = { id: 'tolegal' }; g.buy(1); return { game: g, picked: g.s.shop.open.people.slice(0, 2) }; },
  fired: (g) => { g.fire(g.s.hand.slice(0, 4)); g.fire(g.s.hand.slice(0, 4)); g.launch(g.s.hand.slice(0, 5)); g.s.seat = null; g.end(false); return { game: g }; },
  won: (g) => { g.launch(g.s.hand.slice(0, 5)); g.s.seat = null; g.s.quarter = 8; g.end(true); return { game: g }; },
};
export const TESTS = Object.keys(SCREENS);
export function openTest(name, params) {
  const chairs = (params.get('chairs') ?? 'people,sales:cover,deadline:cult').split(',').filter(Boolean);
  const g = at(Number(params.get('q') || 3), params.get('seed') || 'test', chairs);
  return (SCREENS[name] || SCREENS.play)(g);
}
