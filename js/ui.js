// Shared building blocks for the game screens and the gallery. Returns HTML strings; no game state in here.
// Hand these the text as the rules wrote it: they translate it.
import { icon, pictureSvg, hasIcon, employee } from '../art/index.js';
import { sceneOf } from './catalog.js';
import { firstName, bestSkill, SKILLS, TOPICS } from './people.js';
import { SKILL_IDS, LINES, BOOM, FADING } from './products.js';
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
 * The one card used for Products, Perks, Curveballs, CEO Powers and board pitches.
 *   id:     catalog id ("perk:fixer"); picks the picture and, from its type, the color
 *   layout: 'row' (picture on the left), 'hero' (big picture on top) or 'tall' (one of three next to each other)
 *   data:   data-* attributes that make it tappable. Leave out for a card that is only shown.
 *   joke:   the memo line, above the plain effect in `text`
 *   tag:    small label, side: something on the right of the name (board odds), note: a last line (why it's locked)
 *   extra:  HTML under the text, inside the text column (what a product needs)
 *   body:   extra HTML under the text (Curveball choices)
 */
export function card({ id, layout = 'row', name, joke, text, tag, tagTone = '', side, note, extra = '', body = '', data, disabled = false }) {
  const type = id.split(':')[0];
  const el = data ? 'button' : 'div';
  return `<${el} class="card ${layout} is-${type}"${data ? attrs(data) : ''}${data && disabled ? ' disabled' : ''}>
    ${picture(id)}
    <span class="card-main">
      ${tag ? `<span class="card-tag ${tagTone}">${esc(t(tag))}</span>` : ''}
      <span class="card-name">${esc(t(name))}${side ? `<span class="card-side">${esc(side)}</span>` : ''}</span>
      ${joke ? `<span class="card-joke">${esc(t(joke))}</span>` : ''}
      ${text ? `<span class="card-text">${esc(t(text))}</span>` : ''}
      ${extra}
      ${note ? `<span class="card-note">${esc(t(note))}</span>` : ''}
    </span>${body}</${el}>`;
}

/** A full-width answer to a Curveball or a Staff Drama. */
export const choiceButton = ({ label, desc, data, disabled = false }) =>
  `<button class="btn choice"${attrs(data)}${disabled ? ' disabled' : ''}><b>▸ ${esc(t(label))}</b><span>${esc(t(desc))}</span></button>`;

/** A Quirk or a Promotion is always a labelled badge, never loose text. */
export const quirkBadge = (id, name) => `<i class="tag quirk">${esc(t(name))}</i>`;

/** What a person is called on a small label. */
export const shortName = (e) => (e.founder ? t`YOU` : t(firstName(e)));
export const skillName = (id) => `<span class="skill skill-${id}">${icon(`skill:${id}`)} ${t(SKILLS[id].name)}</span>`;
/** Somebody's three skills in one line, the best one in full color. */
export const skillTags = (e) => `<span class="skills">${SKILL_IDS.map((id) => `<span class="skill skill-${id} ${id === bestSkill(e) ? 'best' : ''}" aria-label="${t(SKILLS[id].name)} ${e.skills[id]}">${icon(`skill:${id}`)}${e.skills[id]}</span>`).join('')}</span>`;
export const lineTag = (id, match = false) => `<i class="tag line ${match ? 'good' : ''}">${t(LINES[id])}</i>`;
/** What an Action is about: what people love or hate, and what makes a Play. */
export const topicTag = (id) => `<i class="tag topic">${icon(`topic:${id}`)} ${t(TOPICS[id])}</i>`;
export const pips = (n, of, cls = '') => `<span class="pips ${cls}">${Array.from({ length: of }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
/** A face with whatever is wrong with it: out for the quarter, unhappy, happy. `out` comes from the rules. */
export const face = (e, out = false) => `<span class="face ${out ? 'out' : ''}">${employee({ ...e, skill: e.skills ? bestSkill(e) : e.skill, out })}</span>`;

// ---------- Demand: a bar with a mark where Fading ends and one where Boom begins
export const demandBar = (p) => `<span class="demand"><i style="width:${p.demand}%"></i><em style="left:${FADING}%"></em><em style="left:${BOOM}%"></em></span>`;
/** Which way Demand is going, and how far. */
export const drift = (n) => `<span class="drift ${n > 0 ? 'good' : n < 0 ? 'bad' : 'muted'}">${n > 0 ? `▲${n}` : n < 0 ? `▼${-n}` : '='}</span>`;
