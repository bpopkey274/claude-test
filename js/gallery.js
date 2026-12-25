// gallery.html: every card, button, color and employee on one page, in any style, with a mark on whatever still
// needs a picture. ?style=memo opens a style, ?compare=memo puts a second one next to it, ?only=perk shows one type.
import { STYLES, DEFAULT_STYLE, setStyle, withStyle, icon, pictureSvg, portrait, employee } from '../art/index.js';
import { CATALOG, TYPES, UI_ICONS, byType } from './catalog.js';
import { esc, card, choiceButton, quirkBadge } from './ui.js';
import { Game } from './engine.js';
import { LEGENDS, LOOKS } from './staff.js';
import { SCREENS } from './testlinks.js';

const params = new URLSearchParams(location.search);
const view = {
  style: STYLES[params.get('style')] ? params.get('style') : DEFAULT_STYLE,
  compare: STYLES[params.get('compare')] ? params.get('compare') : '',
  only: TYPES[params.get('only')] ? params.get('only') : '',
};
const root = document.getElementById('gallery');
const games = Object.fromEntries(byType('ceo').map((c) => [c.id, Game.newRun(c.id, 'gallery')])); // sandboxes for text that depends on the run

const ownerOf = (item) => item.def.cls || byType('ceo').find((c) => [...c.def.abilities, ...c.def.events].some((x) => x === item.def))?.id || 'pivot';
function textOf(item) {
  const g = games[ownerOf(item)];
  const { def } = item;
  if (item.type === 'drama') return def.text(g.s.staff.find((e) => !e.founder));
  if (item.type === 'ceo') return def.summary;
  if (item.type === 'hire') return `"${def.title}"`;
  if (item.type === 'dept') return def.does;
  if (item.type === 'intel') return def.win ? `If you make it: ${def.win}` : `If you don't: ${def.lose}`;
  const t = def.text ?? def.desc;
  return typeof t === 'function' ? t(g) : t;
}

const NEEDS_PICTURE = ['perk', 'curveball', 'move', 'drama']; // the rest are shown as icons or portraits by design, for now
function itemCard(item) {
  const missing = NEEDS_PICTURE.includes(item.type) && !pictureSvg(item.key);
  return `<div class="g-item ${missing ? 'todo' : ''}">
    ${card({
      id: item.key, name: item.name, joke: item.def.joke, text: textOf(item), tag: item.def.tag,
      layout: item.type === 'curveball' ? 'hero' : item.type === 'move' ? 'tile' : 'row',
      body: item.type === 'curveball' ? `<div class="choices">${item.def.choices.map((c) => choiceButton({ label: c.label, desc: c.desc, data: {} })).join('')}</div>` : '',
    })}
    <p class="g-meta"><code>${esc(item.key)}</code> ${missing ? '<b class="bad">needs a picture</b>' : ''}<br>Scene: ${esc(item.scene)}</p>
  </div>`;
}

const COLORS = ['--bg', '--well', '--panel', '--panel-2', '--panel-dim', '--panel-move', '--panel-perk', '--panel-power', '--panel-board', '--panel-curveball', '--panel-drama', '--ink', '--ink-2', '--muted', '--good', '--bad', '--accent', '--gold', '--gold-dim', '--class', '--violet', '--edge', '--rule', '--outline', '--meter-pivot', '--meter-emperor', '--meter-technoking', '--meter-patriarch'];
const section = (id, title, html) => `<section id="${id}"><h2>${title}</h2>${html}</section>`;

function basics() {
  const looks = LOOKS.skin.flatMap((skin, i) => LOOKS.style.map((style, j) => ({ skin, style, hair: LOOKS.hair[(i + j) % LOOKS.hair.length], shirt: LOOKS.shirt[(i * 3 + j) % LOOKS.shirt.length] })));
  return section('buttons', 'Buttons', `
      <button class="btn primary wide">PRIMARY ▸</button>
      <button class="btn wide">DEFAULT</button>
      <button class="btn wide" disabled>DISABLED</button>
      <button class="btn wide danger">DANGER</button>
      ${choiceButton({ label: 'A choice', desc: 'The effect line, plain and exact.', data: {} })}
      <div class="tags">${quirkBadge('snake', 'Snake')}<i class="tag">${icon('ui:believer')} BELIEVER</i><i class="tag out">OUT</i><i class="tag gold">FOUNDER</i></div>`)
    + section('type', 'Text', `${['t9', 't8', 't7', 't6', 't5', 't4', 't3', 't2', 't1'].map((t) => `<p class="tight" style="font:var(--${t})/1.3 var(--head)">--${t} Heading</p>`).join('')}
      <p>Body text. Everything you actually read is set in this, at a size you can read on a train.</p>
      <p><b class="good">Good news</b> · <b class="bad">Bad news</b> · <span class="muted">Muted</span></p>`)
    + section('colors', 'Colors', `<div class="g-colors">${COLORS.map((c) => `<div><i style="background:var(${c})"></i><code>${c}</code></div>`).join('')}</div>`)
    + section('glyphs', 'Interface glyphs', `<div class="g-colors">${UI_ICONS.map((k) => `<div><b class="g-glyph">${icon(k)}</b><code>${k}</code></div>`).join('')}</div>`)
    + section('people', 'CEOs and employees', `<div class="g-faces">${byType('ceo').map((c) => `<div><span class="portrait big">${portrait(c.id)}</span></div>`).join('')}</div>
      <div class="g-faces small">${LEGENDS.map((l) => `<div><span class="emp-av">${employee({ look: l.look, rarity: 'legend' })}</span><small>${esc(l.name.split(' ')[0])}</small></div>`).join('')}
      ${looks.map((look, i) => `<div><span class="emp-av">${employee({ look, rarity: i % 4 ? 'common' : 'rare' })}</span></div>`).join('')}</div>`);
}

function column(style) {
  return withStyle(style, () => {
    const types = Object.keys(TYPES).filter((t) => !view.only || t === view.only);
    return `<div class="g-col" data-style="${style}">
      <div class="g-style">${esc(STYLES[style].name)}</div>
      ${view.only ? '' : basics()}
      ${types.map((t) => {
        const items = byType(t);
        const todo = NEEDS_PICTURE.includes(t) ? items.filter((i) => !pictureSvg(i.key)).length : 0;
        return section(t, `${TYPES[t]} <small>${items.length}${todo ? ` · <b class="bad">${todo} need a picture</b>` : NEEDS_PICTURE.includes(t) ? ' · all drawn' : ''}</small>`, `<div class="g-grid ${t === 'move' ? 'two' : ''}">${items.map(itemCard).join('')}</div>`);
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
    <details class="g-links" data-style="${view.style}"><summary>Open a game screen (${Object.keys(SCREENS).length} test links)</summary>${Object.keys(SCREENS).map((s) => `<a href="index.html?test=${s}&ceo=technoking&q=5&style=${view.style}">${s}</a>`).join(' ')}</details>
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
