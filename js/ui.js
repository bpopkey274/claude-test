// Shared building blocks for the game screens and the gallery. Returns HTML strings; no game state in here.
// Hand these the text as the rules wrote it: they translate it.
import { icon, pictureSvg, hasIcon } from '../art/index.js';
import { sceneOf } from './catalog.js';
import { t } from './i18n.js';

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** The picture for an item. Not drawn yet: its icon. No icon either: a placeholder that reads out the scene. */
export function picture(key, { small = false } = {}) {
  const alt = esc(t(sceneOf(key)));
  const svg = pictureSvg(key);
  if (svg) return `<span class="pic" role="img" aria-label="${alt}">${svg}</span>`;
  if (hasIcon(key) || small) return `<span class="pic pic-icon" role="img" aria-label="${alt}">${icon(key)}</span>`;
  return `<span class="pic pic-missing" role="img" aria-label="${alt}">${icon('ui:missing')}<span>${alt}</span></span>`;
}

const attrs = (data) => Object.entries(data).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('');

/**
 * The one card used for Moves, Perks, Curveballs, CEO Powers and board pitches.
 *   id:     catalog id ("move:launch"); picks the picture and, from its type, the color
 *   layout: 'tile' (two per row), 'row' (picture on the left) or 'hero' (big picture on top)
 *   data:   data-* attributes that make it tappable. Leave out for a card that is only shown.
 *   joke:   the memo line, above the plain effect in `text`
 *   tag:    small label, side: something on the right of the name (board odds), note: a last line (why it's locked)
 *   body:   extra HTML under the text (Curveball choices)
 */
export function card({ id, layout = 'row', name, joke, text, tag, side, note, body = '', data, disabled = false }) {
  const type = id.split(':')[0];
  const el = data ? 'button' : 'div';
  return `<${el} class="card ${layout} is-${type}"${data ? attrs(data) : ''}${data && disabled ? ' disabled' : ''}>
    ${picture(id)}
    <span class="card-main">
      ${tag ? `<span class="card-tag">${esc(t(tag))}</span>` : ''}
      <span class="card-name">${esc(t(name))}${side ? `<span class="card-side">${esc(side)}</span>` : ''}</span>
      ${joke ? `<span class="card-joke">${esc(t(joke))}</span>` : ''}
      <span class="card-text">${esc(t(text))}</span>
      ${note ? `<span class="card-note">${esc(t(note))}</span>` : ''}
    </span>${body}</${el}>`;
}

/** A full-width answer to a Curveball or a Staff Drama. */
export const choiceButton = ({ label, desc, data, disabled = false }) =>
  `<button class="btn choice"${attrs(data)}${disabled ? ' disabled' : ''}><b>▸ ${esc(t(label))}</b><span>${esc(t(desc))}</span></button>`;

/** A Quirk is always a labelled badge, never loose text. */
export const quirkBadge = (id, name) => `<i class="tag quirk">${icon(`quirk:${id}`)} ${t`QUIRK: ${esc(t(name))}`}</i>`;
