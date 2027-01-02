// Which picture belongs to which id. The rules and the text files only know ids, never how anything looks (see docs/art.md).
import { beams, cut, F, C, at, person, line, R, word } from './paper.js';
import { portrait, employee } from './people.js';
import { executives } from './executives.js';
import { items } from './items.js';
import { products } from './products.js';
import { directors } from './directors.js';

const art = {
  ...executives, ...items, ...products, ...directors,
  'ceo:interim': () => `<svg viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${(beams('teal', 300, 300) + cut(F('M34 310L20 62L72 20L150 6L228 20L280 62L266 310Z', '#123a46'), 3) + F('M34 310L20 62L72 20L150 6L120 310Z', '#1a5260') + F('M20 62L72 20L150 6L228 20L280 62L270 70L222 32L150 18L78 32L30 70Z', C.gold)
    + at(70, 118, 1.62, person({ skin: 'light', hair: 'brown', style: 'short', shirt: 'grey', tie: '#8fdcd0', mood: 'nervous' })) + at(206, 250, 1, line('M-14-60L0-20L12-56', 4, C.red) + cut(R(-34, -20, 68, 44, '#fff'), 1) + R(-34, -20, 68, 14, C.red) + word(0, 18, 20, C.ink, 'VISITOR'), 5)).replace(/<!--s-->/g, '')}</svg>`,
};
const find = (id) => art[id] || art[`exec:${id}`] || art[`item:${id}`];
export const missing = (ids) => ids.filter((id) => !find(id));
const fill = (svg) => svg.replace('<svg ', '<svg preserveAspectRatio="xMidYMid slice" ');
const cache = {};
/** A picture that fills its box: an executive or an item by its id, or "product:rock", "director:finch". */
export const pic = (id) => (cache[id] ??= fill((find(id) || scene('violet', () => ''))()));
export const ceo = (id) => (cache[`ceo:${id}`] ??= fill(art[`ceo:${id}`]?.() || portrait(id)));
/** One of your people. */
export const face = (e) => fill(employee({ look: e.look, face: e.face, skill: e.dept, name: e.name }));

const G = (d) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const icon = {
  tech: G('<path d="M14 1L4 14h6l-2 9 12-14h-7z"/>'),
  sales: G('<path d="M12 1l3.200 7.200 7.800.800-5.900 5.200 1.700 7.800L12 18l-6.800 4 1.700-7.800L1 9l7.800-.8z"/>'),
  ops: G('<path fill-rule="evenodd" d="M10 1h4l.6 3 2.300 1 2.600-1.700 2.800 2.800-1.700 2.600 1 2.300 3 .6v4l-3 .6-1 2.300 1.700 2.600-2.800 2.800-2.600-1.700-2.300 1-.6 3h-4l-.6-3-2.300-1-2.600 1.700-2.800-2.800 1.700-2.600-1-2.300-3-.6v-4l3-.6 1-2.300-1.700-2.600 2.800-2.800 2.600 1.700 2.300-1zM12 8a4 4 0 100 8 4 4 0 000-8z"/>'),
  legal: G('<path d="M11 1h2v3l7 2 3.500 8a4.500 4.500 0 01-9 0L17.500 7.500 13 6.300V20h4v3H7v-3h4V6.300L6.500 7.500 9.500 14a4.500 4.500 0 01-9 0L4 6l7-2zM5 9l-2 5h4zm14 0l-2 5h4z"/>'),
  star: G('<path d="M2 5l5 5 5-8 5 8 5-5-2 14H4z"/>'), menu: G('<path d="M3 5h18v3H3zM3 10.500h18v3H3zM3 16h18v3H3z"/>'), close: G('<path d="M5 2l7 7 7-7 3 3-7 7 7 7-3 3-7-7-7 7-3-3 7-7-7-7z"/>'),
};
