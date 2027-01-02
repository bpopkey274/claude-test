// One flat list of everything in the game that has a name and a picture, keyed "type:id" ("perk:fixer").
// The art folder, the gallery and the evals all look things up here.
import { CEOS } from './ceos.js';
import { ACTIONS } from './actions.js';
import { EVENTS, SCANDAL_EVENT } from './content.js';
import { STAFF_NEWS } from './dramas.js';
import { PERKS } from './perks.js';
import { PRODUCTS } from './products.js';
import { EXPENSES } from './expenses.js';
import { CHARACTERS, SKILLS, TOPICS, QUIRKS, PROMOTIONS } from './people.js';
import { PITCHES, DIRECTORS } from './board.js';
import { AGENDAS } from './agendas.js';

export const TYPES = {
  ceo: 'CEOs', product: 'Products', person: 'People', power: 'CEO Powers', action: 'Actions', perk: 'Perks', expense: 'Expenses', agenda: 'Agendas', curveball: 'Curveballs', drama: 'Staff Drama',
  skill: 'Skills', topic: 'Topics', quirk: 'Quirks and Promotions', director: 'Directors', board: 'Board pitches',
};
/** Types that need a small icon but never a picture, and never a scene. */
export const ICON_ONLY = ['skill', 'topic', 'quirk'];

/** Interface glyphs and log-entry marks. They need an icon, never a picture. */
export const UI_ICONS = [
  'music-on', 'music-off', 'share', 'close', 'stats', 'feed', 'board', 'challenge', 'hit', 'miss', 'quit', 'hire', 'growth', 'missing',
  'menu', 'bill', 'set', 'love', 'hate', 'someone',
].map((id) => `ui:${id}`);

export const CATALOG = {};
const add = (type, id, def, name = def.name || def.title) => {
  const key = `${type}:${id}`;
  if (CATALOG[key]) throw new Error(`two items share the id ${key}`);
  CATALOG[key] = { key, type, id, name, scene: def.scene, def };
};

Object.entries(CEOS).forEach(([id, c]) => {
  add('ceo', id, c);
  c.abilities.forEach((a) => add('power', a.id, a));
  c.events.forEach((e) => add('curveball', e.id, e));
});
Object.entries(PRODUCTS).forEach(([id, p]) => add('product', id, p));
CHARACTERS.forEach((c) => add('person', c.key, c));
Object.entries(ACTIONS).forEach(([id, a]) => add('action', id, a));
Object.entries(PERKS).forEach(([id, p]) => add('perk', id, p));
Object.entries(EXPENSES).forEach(([id, x]) => add('expense', id, x));
Object.entries(AGENDAS).forEach(([id, a]) => add('agenda', id, a));
[...EVENTS, SCANDAL_EVENT].forEach((e) => add('curveball', e.id, e));
Object.entries(STAFF_NEWS).forEach(([id, n]) => add('drama', id, n));
Object.entries(TOPICS).forEach(([id, name]) => add('topic', id, { name }));
Object.entries(SKILLS).forEach(([id, x]) => add('skill', id, x));
Object.entries({ ...QUIRKS, ...PROMOTIONS }).forEach(([id, q]) => add('quirk', id, q));
Object.entries(DIRECTORS).forEach(([id, d]) => add('director', id, d));
Object.entries(PITCHES).forEach(([id, b]) => add('board', id, b));

export const byType = (type) => Object.values(CATALOG).filter((i) => i.type === type);
export const sceneOf = (key) => CATALOG[key]?.scene || '';
