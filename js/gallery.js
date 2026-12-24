// Gallery: every card, face, button and colour on one page, in any style or several side by side.
// State lives in the URL, so a view can be shared: gallery.html?style=memo&show=perk  or  ?style=compare
import { STYLES } from '../art/index.js';
import { KINDS } from './catalog.js';
import { CEOS } from './ceos.js';
import { Game } from './engine.js';
import { applyStyle, useStyle, hasPicture, face, portrait } from './art.js';
import { esc, itemCard, choiceButton, quirkBadge } from './ui.js';
import { SCREENS } from './testlink.js';

const app = document.getElementById('app');
const query = new URLSearchParams(location.search);
let style = query.get('style') || STYLES[0].id;
let show = query.get('show') || 'perk';
STYLES.forEach((s) => applyStyle(s.id)); // load every theme up front

// Descriptions depend on the game, so read them from a real run of the right CEO.
const games = Object.fromEntries(Object.keys(CEOS).map((id) => {
  const g = Game.newRun(id, 'gallery');
  g.s.cash = 60;
  return [id, g];
}));
const ownerOf = (item) => item.cls || Object.values(CEOS).find((c) => [...(c.events || []), ...(c.abilities || [])].includes(item))?.id || 'pivot';
const read = (v, arg) => {
  try { return typeof v === 'function' ? v(arg) : v || ''; } catch { return '(depends on the moment in the game)'; }
};

function card(kind, id, item) {
  const key = `${kind}:${id}`;
  const g = games[ownerOf(item)];
  const someone = g.s.staff.find((e) => !e.founder);
  if (kind === 'move') return itemCard({ key, size: 'tall', name: item.name, tag: item.tag, text: read(item.desc, g), act: {} });
  if (kind === 'event' || kind === 'drama') {
    return itemCard({ key, size: 'hero', name: item.title || 'Staff Drama', text: read(item.text, kind === 'drama' ? someone : g), body: `<div class="choices">${item.choices.map((c) => choiceButton({ ...c, act: {} })).join('')}</div>` });
  }
  if (kind === 'board') return itemCard({ key, name: item.name, badge: '55%', text: read(item.desc, g), act: {} });
  if (kind === 'legend') return `<div class="emp-head"><div class="emp-av">${face({ ...item, rarity: 'legend' })}</div><div><div class="emp-name legend">${esc(item.name)} ★</div><div class="emp-title">"${esc(item.title)}"</div></div></div>`;
  if (kind === 'ceo') return `<div class="ceo-line"><div class="portrait big">${portrait(id)}</div><div><b>${esc(item.name)}</b><p>${esc(item.summary)}</p></div></div>`;
  if (kind === 'quirk') return quirkBadge(item);
  return itemCard({ key, name: item.name || item.title, text: read(item.desc, g) || item.does || item.win || item.lose });
}

function kindPage(kind) {
  const k = KINDS[kind];
  const todo = k.pictures ? k.items.filter(({ id }) => !hasPicture(`${kind}:${id}`)).length : 0;
  return `<h2>${k.label} (${k.items.length})</h2>${todo ? `<p class="muted">${todo} still need a picture.</p>` : ''}
    ${k.items.map(({ id, item }) => `<div class="g-item ${kind === 'move' ? 'g-hand' : ''}">${card(kind, id, item)}
      <code>${kind}:${id}${k.pictures && !hasPicture(`${kind}:${id}`) ? ' <span class="todo">needs a picture</span>' : ''}</code><p>Scene: ${esc(item.scene)}</p></div>`).join('')}`;
}

const TOKENS = ['bg', 'panel', 'panel-2', 'card', 'inset', 'well', 'outline', 'frame', 'rule', 'ink', 'soft', 'muted', 'good', 'good-panel', 'bad', 'gold', 'gold-panel', 'accent', 'class', 'class-panel', ...Object.keys(CEOS).map((id) => `meter-${id}`)];
function basicsPage() {
  const staff = games.pivot.s.staff.concat(games.emperor.s.staff, games.patriarch.s.staff);
  return `<h2>Buttons</h2>
    <button class="btn primary wide">END QUARTER ▸</button>
    <button class="btn wide">RE-SHUFFLE ALL</button>
    <button class="btn wide" disabled>CAN'T AFFORD IT</button>
    <button class="btn danger wide">FIRE</button>
    ${choiceButton({ label: 'Deny everything', desc: '50%: it blows over. 50%: −30 rep.', act: {} })}
    <h2>Text</h2>
    <div class="step">STEP LABEL</div><p>Body text, the size you read most.</p><p class="muted">Quiet text.</p>
    <p><span class="good">Good</span> · <span class="bad">Bad</span> · <span class="gold">Gold</span></p>
    <div class="verdict good">TARGET BEAT!</div>
    <h2>Colors</h2>
    <div class="g-swatches">${TOKENS.map((t) => `<div><i style="background:var(--${t})"></i>${t}</div>`).join('')}</div>
    <h2>Employees</h2>
    <div class="g-faces">${staff.map((e) => `<div class="emp-av">${face(e)}</div>`).join('')}</div>
    <h2>CEOs</h2>
    <div class="g-faces">${Object.keys(CEOS).map((id) => `<div class="portrait">${portrait(id)}</div>`).join('')}</div>`;
}

function screensPage(styleId) {
  return `<h2>Jump to a screen</h2><p class="muted">These never touch a saved run.</p>
    ${Object.values(CEOS).map((c, i) => `<h3>${esc(c.name)}</h3><div class="g-links">${Object.entries(SCREENS).map(([id, label]) => `<a href="index.html?test=${id}&ceo=${c.id}&q=${3 + i}&style=${styleId}">${label}, Q${id === 'ipo' ? 12 : 3 + i}</a>`).join('')}</div>`).join('')}`;
}

const PAGES = { ...Object.fromEntries(Object.entries(KINDS).map(([id, k]) => [id, k.label])), basics: 'Basics', screens: 'Game screens' };

function render() {
  if (!PAGES[show]) show = 'perk';
  const compare = style === 'compare';
  const shown = compare ? STYLES : [STYLES.find((s) => s.id === style) || STYLES[0]];
  document.documentElement.dataset.style = shown[0].id;
  app.className = compare ? 'compare' : '';
  app.style.setProperty('--n', shown.length);
  const btn = (act, id, label, on) => `<button data-set="${act}" data-id="${id}" class="${on ? 'on' : ''}" aria-pressed="${on}">${label}</button>`;
  app.innerHTML = `<div class="g-bar">
      <div class="g-row">${STYLES.map((s) => btn('style', s.id, s.name, !compare && s.id === shown[0].id)).join('')}${btn('style', 'compare', 'Compare', compare)}</div>
      <div class="g-row">${Object.entries(PAGES).map(([id, label]) => btn('show', id, label, id === show)).join('')}</div>
    </div>
    <div class="g-cols">${shown.map((s) => {
      useStyle(s.id);
      return `<section class="g-col" data-style="${s.id}">${compare ? `<h2>${s.name}</h2>` : ''}${show === 'basics' ? basicsPage() : show === 'screens' ? screensPage(s.id) : kindPage(show)}</section>`;
    }).join('')}</div>`;
  app.querySelector('.g-row:last-child .on')?.scrollIntoView({ block: 'nearest', inline: 'center' });
}

app.addEventListener('click', (e) => {
  const b = e.target.closest('[data-set]');
  if (!b) return;
  if (b.dataset.set === 'style') style = b.dataset.id; else show = b.dataset.id;
  history.replaceState(null, '', `?style=${style}&show=${show}`);
  render();
  window.scrollTo(0, 0);
});
render();
