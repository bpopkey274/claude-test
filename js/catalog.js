// One flat list of everything in the game that has a name and a picture, keyed "type:id" ("perk:fixer").
// The art folder, the gallery and the evals all look things up here.
import { CEOS } from './ceos.js';
import { ACTIONS, EVENTS, SCANDAL_EVENT } from './content.js';
import { PERKS } from './perks.js';
import { STAFF_NEWS, TRAITS, LEGENDS, UNITS, INTEL } from './staff.js';
import { BOARD_APPROACHES } from './board.js';

export const TYPES = {
  ceo: 'CEOs', power: 'CEO Powers', move: 'Moves', perk: 'Perks', curveball: 'Curveballs', drama: 'Staff Drama',
  quirk: 'Quirks', board: 'Board pitches', hire: 'Legendary hires', dept: 'Departments', intel: 'Intel',
};

/** Interface glyphs and log-entry marks. They need an icon, never a picture. */
export const UI_ICONS = [
  'music-on', 'music-off', 'share', 'close', 'play', 'stats', 'feed', 'opportunity', 'threat', 'seat', 'armed', 'board', 'challenge',
  'believer', 'devoted', 'hit', 'miss', 'pay', 'quit', 'hire', 'fired', 'growth', 'missing',
  'coin', 'bill', 'wallstreet',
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
Object.entries(ACTIONS).forEach(([id, a]) => add('move', id, a));
Object.entries(PERKS).forEach(([id, p]) => add('perk', id, p));
[...EVENTS, SCANDAL_EVENT].forEach((e) => add('curveball', e.id, e));
Object.entries(STAFF_NEWS).forEach(([id, n]) => add('drama', id, n, n.name));
Object.entries(TRAITS).forEach(([id, t]) => add('quirk', id, t));
BOARD_APPROACHES.forEach((b) => add('board', b.id, b));
LEGENDS.forEach((l) => add('hire', l.key, l));
Object.entries(UNITS).forEach(([id, u]) => add('dept', id, u));
INTEL.forEach((i) => add('intel', i.id, i));

export const byType = (type) => Object.values(CATALOG).filter((i) => i.type === type);
export const sceneOf = (key) => CATALOG[key]?.scene || '';
