// One flat list of everything in the game that has a name, a scene and art. Used by the gallery, the evals and art lookup.
import { ACTIONS, EVENTS, SCANDAL_EVENT, PERKS } from './content.js';
import { CEOS } from './ceos.js';
import { UNITS, TRAITS, LEGENDS, STAFF_NEWS, INTEL } from './staff.js';
import { BOARD_APPROACHES } from './board.js';

const ceos = Object.values(CEOS);
const byId = (o) => Object.entries(o).map(([id, item]) => ({ id, item }));
const list = (a) => a.map((item) => ({ id: item.id, item }));

// `pictures: true` means every item of this kind should end up with a full picture, not just an icon.
export const KINDS = {
  perk: { label: 'Perks', pictures: true, items: byId(PERKS) },
  event: { label: 'Curveballs', pictures: true, items: list([...EVENTS, SCANDAL_EVENT, ...ceos.flatMap((c) => c.events || [])]) },
  move: { label: 'Moves', pictures: true, items: byId(ACTIONS) },
  drama: { label: 'Staff Drama', pictures: true, items: byId(STAFF_NEWS) },
  board: { label: 'Board Meeting pitches', pictures: true, items: list(BOARD_APPROACHES) },
  power: { label: 'CEO Powers', items: list(ceos.flatMap((c) => c.abilities || [])) },
  quirk: { label: 'Quirks', items: byId(TRAITS) },
  legend: { label: 'Legendary hires', items: LEGENDS.map((item) => ({ id: item.key, item })) },
  ceo: { label: 'CEOs', items: byId(CEOS) },
  dept: { label: 'Departments', items: byId(UNITS) },
  intel: { label: 'Intel', items: list(INTEL) },
};

const scenes = new Map(Object.entries(KINDS).flatMap(([kind, k]) => k.items.map(({ id, item }) => [`${kind}:${id}`, item.scene])));
export const sceneOf = (key) => scenes.get(key);
