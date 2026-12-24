// The only place the game asks for art. Content is looked up by "kind:id" in the current style (art/<style>/).
import { STYLES } from '../art/index.js';
import { sceneOf } from './catalog.js';

let style = STYLES[0];
export const currentStyle = () => style;
/** Pick a style by id. Unknown ids keep the current one. Pages also set data-style="id" so the theme's CSS applies. */
export function useStyle(id) {
  style = STYLES.find((s) => s.id === id) || style;
  return style.id;
}

const attr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const iconOf = (key) => {
  const [kind, id] = key.split(':');
  return style.icons[kind]?.[id];
};
export const hasPicture = (key) => key in style.pictures;
export const hasIcon = (key) => !!iconOf(key);

/** Small mark for headings and the feed. */
export const icon = (key) => iconOf(key) || '';

/** Main art for a card: the picture, else the icon, else a placeholder. The scene is always the alt text. */
export function art(key) {
  const scene = sceneOf(key);
  const label = scene ? `role="img" aria-label="${attr(scene)}"` : 'aria-hidden="true"';
  if (hasPicture(key)) return `<span class="art pic" ${label}>${style.picture(key)}</span>`;
  return `<span class="art ${hasIcon(key) ? 'ico' : 'none'}" ${label}>${icon(key) || '?'}</span>`;
}
export const portrait = (ceoId) => style.portrait(ceoId);
export const face = (employee) => style.face(employee);

/** Browser only: load a style's theme and switch the page to it. */
export function applyStyle(id, el = document.documentElement) {
  const now = useStyle(id);
  if (!document.querySelector(`link[href="art/${now}/theme.css"]`)) {
    const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: `art/${now}/theme.css` });
    document.head.append(link);
  }
  el.dataset.style = now;
  return now;
}
