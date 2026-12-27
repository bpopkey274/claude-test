// gallery.html: every card, button, color and face on one page, in any style, with a mark on whatever still
// needs a picture. ?style=memo opens a style, ?compare=memo puts a second one next to it, ?only=perk shows one type.
import { STYLES, DEFAULT_STYLE, setStyle, withStyle, icon, pictureSvg, portrait, employee } from '../art/index.js';
import { CATALOG, TYPES, ICON_ONLY, UI_ICONS, byType } from './catalog.js';
import { esc, card, choiceButton, quirkBadge, skillName, pips } from './ui.js';
import { Game } from './engine.js';
import { LOOKS } from './people.js';
import { SKILL_IDS } from './products.js';
import { SCREENS } from './testlinks.js';

const params = new URLSearchParams(location.search);
const view = {
  style: STYLES[params.get('style')] ? params.get('style') : DEFAULT_STYLE,
  compare: STYLES[params.get('compare')] ? params.get('compare') : '',
  only: TYPES[params.get('only')] ? params.get('only') : '',
};
const root = document.getElementById('gallery');
const drawn = (item) => ['ceo', 'person'].includes(item.type) || pictureSvg(item.key); // CEOs and people have a drawing of their own
const games = Object.fromEntries(byType('ceo').map((c) => [c.id, Game.newRun(c.id, 'gallery')])); // sandboxes for text that depends on the run

const ownerOf = (item) => item.def.cls || byType('ceo').find((c) => [...c.def.abilities, ...c.def.events].some((x) => x === item.def))?.id || 'pivot';
function textOf(item) {
  const g = games[ownerOf(item)];
  const { def } = item;
  const at = { p: g.s.products[0], e: g.s.people.find((e) => !e.founder) };
  if (item.type === 'drama') return def.text(g, at);
  if (item.type === 'agenda') return [def.catch, def.reward].filter(Boolean).map((x) => (typeof x === 'function' ? x(g) : x)).join(' ▸ ');
  if (item.type === 'ceo') return def.summary;
  if (item.type === 'person') return `"${def.joke}"`;
  if (item.type === 'director') return `"${def.says}"`;
  if (item.type === 'skill') return def.name;
  const t = def.text ?? def.desc;
  return typeof t === 'function' ? t(g, at) : t;
}

const PICTURED = Object.keys(TYPES).filter((t) => !ICON_ONLY.includes(t));
function itemCard(item) {
  const missing = PICTURED.includes(item.type) && !drawn(item);
  const g = games[ownerOf(item)];
  const at = { p: g.s.products[0], e: g.s.people.find((e) => !e.founder) };
  const say = (x) => (typeof x === 'function' ? x(g, at) : x);
  return `<div class="g-item ${missing ? 'todo' : ''}">
    ${card({
      id: item.key, name: item.name, joke: item.def.joke === undefined || item.type === 'person' ? '' : item.def.joke, text: textOf(item), tag: item.def.tag,
      layout: item.type === 'curveball' ? 'hero' : 'row',
      body: item.def.choices ? `<div class="choices">${item.def.choices.map((c) => choiceButton({ label: say(c.label), desc: say(c.desc), data: {} })).join('')}</div>` : '',
    })}
    <p class="g-meta"><code>${esc(item.key)}</code> ${missing ? '<b class="bad">needs a picture</b>' : ''}${item.scene ? `<br>Scene: ${esc(item.scene)}` : ''}</p>
  </div>`;
}

const COLORS = ['--bg', '--well', '--panel', '--panel-2', '--panel-dim', '--panel-action', '--panel-perk', '--panel-power', '--panel-board', '--panel-curveball', '--panel-drama', '--ink', '--ink-2', '--muted', '--good', '--bad', '--accent', '--gold', '--gold-dim', '--class', '--violet', '--edge', '--rule', '--outline', '--meter-pivot', '--meter-emperor', '--meter-technoking', '--meter-patriarch', '--skill-tech', '--skill-sales', '--skill-ops', '--speech', '--on-speech'];
const section = (id, title, html) => `<section id="${id}"><h2>${title}</h2>${html}</section>`;

function basics() {
  const looks = LOOKS.skin.flatMap((skin, i) => LOOKS.style.map((style, j) => ({ skin, style, hair: LOOKS.hair[(i + j) % LOOKS.hair.length], shirt: LOOKS.shirt[(i * 3 + j) % LOOKS.shirt.length] })));
  return section('buttons', 'Buttons', `
      <button class="btn primary wide">PRIMARY ▸</button>
      <button class="btn wide">DEFAULT</button>
      <button class="btn wide" disabled>DISABLED</button>
      <button class="btn wide danger">DANGER</button>
      ${choiceButton({ label: 'A choice', desc: 'The effect line, plain and exact.', data: {} })}
      <div class="tags">${quirkBadge('snake', 'Snake')}${SKILL_IDS.map(skillName).join(' ')} ${pips(2, 5)}</div>`)
    + section('type', 'Text', `${['t9', 't8', 't7', 't6', 't5', 't4', 't3', 't2', 't1'].map((t) => `<p class="tight" style="font:var(--${t})/1.3 var(--head)">--${t} Heading</p>`).join('')}
      <p>Body text. Everything you actually read is set in this, at a size you can read on a train.</p>
      <p><b class="good">Good news</b> · <b class="bad">Bad news</b> · <span class="muted">Muted</span></p>`)
    + section('colors', 'Colors', `<div class="g-colors">${COLORS.map((c) => `<div><i style="background:var(${c})"></i><code>${c}</code></div>`).join('')}</div>`)
    + section('glyphs', 'Interface glyphs', `<div class="g-colors">${UI_ICONS.map((k) => `<div><b class="g-glyph">${icon(k)}</b><code>${k}</code></div>`).join('')}</div>`)
    + section('people', 'CEOs and faces', `<div class="g-faces">${byType('ceo').map((c) => `<div><span class="portrait big">${portrait(c.id)}</span></div>`).join('')}</div>
      <div class="g-faces small">${byType('person').map(({ def }) => `<div><span class="face">${employee({ ...def, skill: SKILL_IDS[def.skills.indexOf(Math.max(...def.skills))], level: 2, face: def.mood, mood: 0 })}</span><small>${esc(def.name.split(' ')[0])}</small></div>`).join('')}
      ${looks.map((look, i) => `<div><span class="face">${employee({ look, name: `Someone ${i}`, skill: SKILL_IDS[i % 3], level: 1, mood: 0 })}</span></div>`).join('')}</div>
      <p>Unhappy, fine, Happy, out</p><div class="g-faces small">${[{ mood: -1 }, { mood: 0 }, { mood: 1 }, { mood: 0, out: true }].map((x) => `<div><span class="face">${employee({ ...byType('person')[0].def, level: 2, ...x })}</span></div>`).join('')}</div>`);
}

function column(style) {
  return withStyle(style, () => {
    const types = Object.keys(TYPES).filter((t) => !view.only || t === view.only);
    return `<div class="g-col" data-style="${style}">
      <div class="g-style">${esc(STYLES[style].name)}</div>
      ${view.only ? '' : basics()}
      ${types.map((t) => {
        const items = byType(t);
        const todo = PICTURED.includes(t) ? items.filter((i) => !drawn(i)).length : 0;
        return section(t, `${TYPES[t]} <small>${items.length}${todo ? ` · <b class="bad">${todo} need a picture</b>` : PICTURED.includes(t) ? ' · all drawn' : ''}</small>`, `<div class="g-grid">${items.map(itemCard).join('')}</div>`);
      }).join('')}
    </div>`;
  });
}

function render() {
  setStyle(view.style);
  if (view.compare) delete document.documentElement.dataset.style; // or one style's shapes would reach into the other's column
  const opts = (sel, none) => `${none ? `<option value="">${none}</option>` : ''}${Object.values(STYLES).map((s) => `<option value="${s.id}" ${s.id === sel ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}`;
  root.innerHTML = `<header class="g-bar" data-style="${view.style}">
      <label>Style <select data-k="style">${opts(view.style)}</select></label>
      <label>Next to <select data-k="compare">${opts(view.compare, 'nothing')}</select></label>
      <label>Show <select data-k="only"><option value="">everything</option>${Object.entries(TYPES).map(([k, n]) => `<option value="${k}" ${k === view.only ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    </header>
    <details class="g-links" data-style="${view.style}"><summary>Open a game screen (${Object.keys(SCREENS).length} test links)</summary>${Object.keys(SCREENS).map((s) => `<a href="index.html?test=${s}&ceo=technoking&q=4&style=${view.style}">${s}</a>`).join(' ')}</details>
    <div class="g-cols ${view.compare ? 'split' : ''}">${column(view.style)}${view.compare ? column(view.compare) : ''}</div>`;
  const q = new URLSearchParams(Object.entries(view).filter(([k, v]) => v && !(k === 'style' && v === DEFAULT_STYLE)));
  history.replaceState(null, '', `${location.pathname}${q.size ? `?${q}` : ''}${location.hash}`);
}
root.addEventListener('change', (e) => {
  if (!e.target.dataset.k) return;
  view[e.target.dataset.k] = e.target.value;
  render();
});
if (Object.keys(CATALOG).length) render();
if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
