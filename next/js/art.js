// Pictures. The drawings are the ones from art/paper/; here they get daylight instead of a dark room, so they sit on white cards.
import { beams, LIGHT } from '../../art/paper/paper.js';
import { portrait, employee } from '../../art/paper/people.js';
import { curveballs } from '../../art/paper/curveballs.js';
import { products } from '../../art/paper/products.js';
import { actions } from '../../art/paper/actions.js';
import { perks } from '../../art/paper/perks.js';
import { dramas } from '../../art/paper/dramas.js';
import { directors } from '../../art/paper/directors.js';
import { CHARACTERS } from '../../js/people.js';

const drawn = { ...curveballs, ...products, ...actions, ...perks, ...dramas, ...directors };
const DAY = { red: ['#f0705a', '#f58a70'], violet: ['#9a7be0', '#ad92ea'], teal: ['#35b3a8', '#55c4b8'], amber: ['#f5ae45', '#fbc168'], blue: ['#5c96ee', '#7aabf3'], green: ['#5dbd72', '#7acd8a'] };
const ground = ([a, b], w = 300, h = 200) => `<path d="M0 0H${w}V${h}H0Z" fill="${a}"/><path d="M${w * 0.52} 0H${w}V${h}H${w * 0.2}Z" fill="${b}"/>`;
const NIGHT = Object.keys(LIGHT).map((l) => [beams(l), ground(DAY[l])]);
const cache = {};
/** The picture for an id like "perk:fixer", as an SVG that fills its box. */
export function pic(id) {
  if (!cache[id]) {
    let svg = drawn[id] ? drawn[id]() : `<svg viewBox="0 0 300 200">${ground(DAY.violet)}</svg>`;
    NIGHT.forEach(([dark, day]) => { svg = svg.replace(dark, day); });
    cache[id] = svg.replace('<svg ', '<svg preserveAspectRatio="xMidYMid slice" ');
  }
  return cache[id];
}
export const hasPic = (id) => !!drawn[id];
const fill = (svg) => svg.replace('<svg ', '<svg preserveAspectRatio="xMidYMid slice" ');
export const ceo = () => portrait('pivot').replace(beams('violet', 300, 300), ground(DAY.violet, 300, 300));

const WALL = ['#5c96ee', '#35b3a8', '#f5ae45', '#f0705a', '#9a7be0', '#5dbd72'];
const at = (id) => CHARACTERS.findIndex((c) => c.key === id);
export const wall = (id) => WALL[at(id) % 6];
/** Somebody's face. How they feel shows: Unhappy, on Overtime, burned out. */
export function face(id, { unhappy = false, burned = false } = {}) {
  const c = CHARACTERS[at(id)];
  return fill(employee({ look: c.look, face: c.mood, mood: unhappy ? -1 : 0, out: burned })).replace('#2f2752', wall(id)).replace(/#3f356c/, '#ffffff33');
}
export const cardPic = (c) => (c.kind === 'person' ? face(c.id, c) : pic(c.kind === 'skeleton' ? 'perk:skeletoncrew' : { dinner: 'action:pa_dinner', ted: 'action:pk_ted' }[c.id] || `action:${c.id}`));

// ---------- small signs. All 24x24, in the color of the text around them.
const G = (d) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const icon = {
  cover: G('<path d="M12 2l9 3v7c0 5-4 8.500-9 10-5-1.500-9-5-9-10V5z"/>'),
  hype: G('<path d="M14 1L4 14h6l-1 9 11-14h-7z"/>'),
  hour: G('<path fill-rule="evenodd" d="M12 1a11 11 0 100 22 11 11 0 000-22zm-1.500 5h3v5.300l3.800 2.400-1.600 2.500-5.200-3.300z"/>'),
  deck: G('<path d="M7 1h13a1 1 0 011 1v16h-3V4H7z"/><path d="M4 6h11a1 1 0 011 1v15a1 1 0 01-1 1H4a1 1 0 01-1-1V7a1 1 0 011-1z"/>'),
  menu: G('<path d="M3 5h18v3H3zM3 10.500h18v3H3zM3 16h18v3H3z"/>'),
  deal: G('<path fill-rule="evenodd" d="M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2h4a2 2 0 012 2v4l-8 2v-2h-4v2l-8-2V8a2 2 0 012-2zm2.300 0h3.400V4.300h-3.400zM2 14l8 2v1h4v-1l8-2v5a2 2 0 01-2 2H4a2 2 0 01-2-2z"/>'),
  crisis: G('<path d="M13 1c1 5 7 7 7 14a8 8 0 01-16 0c0-4 2-6 3-9 1.500 1.500 2 3 2.500 4.500C12 8 13 5 13 1zm-1 20a3.500 3.500 0 003.500-3.500c0-2.500-2.500-3-3-5.500-2 2-4 3-4 5.500A3.500 3.500 0 0012 21z" fill-rule="evenodd"/>'),
  hire: G('<path d="M9 12a5 5 0 100-10 5 5 0 000 10zM1 22c0-5 3-8 8-8s8 3 8 8zM18 5h2.500v3H23.500v2.500h-3v3H18v-3h-3V8h3z"/>'),
  vendor: G('<path d="M3 3h18l2 6a3 3 0 01-3 3 3 3 0 01-2.700-1.500A3 3 0 0114.700 12 3 3 0 0112 10.500 3 3 0 019.300 12a3 3 0 01-2.600-1.500A3 3 0 014 12 3 3 0 011 9zM3 14h18v8h-6v-5h-5v5H3z"/>'),
  offsite: G('<path fill-rule="evenodd" d="M12 2l11 19H1zM12 11l-4.500 10h9z"/>'),
  event: G('<path d="M7 8c0-4 3-6 5.500-6C16 2 18 4.500 18 7.500c0 4.500-4.500 4.500-4.500 8h-3.300c0-5 4-5.500 4-8 0-1.200-.7-2.200-2-2.200S10.300 6.500 10.300 8zM10 18h3.800v4H10z"/>'),
};
