// Shared building blocks. Restyle a card here (and in the "item" section of css/style.css) and every kind changes together.
import { art } from './art.js';

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/**
 * The one card used for Moves, Perks, Curveballs, CEO Powers and Board Meeting pitches.
 *   key    content id, like 'perk:cayman' (finds the art and sets the colour by kind)
 *   size   'tall' (Moves, two across) | 'row' (art on the left) | 'hero' (big art on top, for a Curveball)
 *   tag, note, badge   optional small texts: top corner, bottom line, right of the name
 *   act    data-* attributes. With them it's a button, without them it's just a card.
 *   body   extra HTML at the end (the Curveball's choices)
 */
export function itemCard({ key, name, text, size = 'row', tag, note, badge, act, disabled, body = '' }) {
  const el = act ? 'button' : 'div';
  const data = Object.entries(act || {}).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('');
  return `<${el} class="item ${size} kind-${key.split(':')[0]}"${data}${disabled ? ' disabled' : ''}>
    ${art(key)}
    <span class="item-main">
      ${tag ? `<span class="item-tag">${esc(tag)}</span>` : ''}
      <span class="item-name">${esc(name)}${badge ? ` <em>${esc(badge)}</em>` : ''}</span>
      <span class="item-text">${esc(text)}</span>
      ${note ? `<span class="item-note">${esc(note)}</span>` : ''}
    </span>${body}
  </${el}>`;
}

/** One answer to a Curveball or Staff Drama. */
export const choiceButton = ({ label, desc, act, disabled }) =>
  `<button class="btn choice"${Object.entries(act).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('')}${disabled ? ' disabled' : ''}><b>▸ ${esc(label)}</b><span>${esc(desc)}</span></button>`;

export const quirkBadge = (quirk) => `<div class="emp-trait"><b class="tag">QUIRK: ${esc(quirk.name)}</b> ${esc(quirk.desc)}</div>`;
