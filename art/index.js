// Looks art up by catalog id ("perk:fixer"). Content never imports from here; only the UI does.
import paper from './paper/index.js';
import pixel from './pixel/index.js';
import memo from './memo/index.js';

export const STYLES = { paper, pixel, memo };
export const DEFAULT_STYLE = 'paper';
let current = DEFAULT_STYLE;

export const currentStyle = () => current;
/** Switches the page to a style: theme.css is scoped to [data-style]. */
export function setStyle(id) {
  current = STYLES[id] ? id : DEFAULT_STYLE;
  const root = document.documentElement;
  root.dataset.style = current;
  const bar = getComputedStyle(root).getPropertyValue('--well').trim();
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bar);
}
/** Runs `fn` with another style active, for side-by-side comparisons. */
export function withStyle(id, fn) {
  const prev = current;
  current = id;
  try { return fn(); } finally { current = prev; }
}

/** Small glyph for an id. Falls back to the glyph for its type, then a dot. */
export function icon(key) {
  const { icons } = STYLES[current];
  const g = icons[key] || icons[`type:${String(key).split(':')[0]}`] || '•';
  return `<span class="ico" aria-hidden="true">${g}</span>`;
}

const cache = new Map();
/** The picture for an id, or null if this style hasn't drawn it. */
export function pictureSvg(key) {
  const draw = STYLES[current].pictures[key];
  if (!draw) return null;
  const k = `${current}|${key}`;
  if (!cache.has(k)) cache.set(k, draw());
  return cache.get(k);
}
export const hasIcon = (key) => !!STYLES[current].icons[key];
export const portrait = (ceoId) => STYLES[current].portrait(ceoId);
export const employee = (e) => STYLES[current].employee(e);
/** A desk seen from the front, for the office. `on`: somebody is working at it. */
export const desk = (on) => STYLES[current].desk(on);
