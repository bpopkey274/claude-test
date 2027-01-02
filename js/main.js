// Starts the game, remembers it, turns taps into rules calls, and plays back what a launch was worth.
import { Game, SAVE_VERSION, fmt } from './engine.js';
import { GOODBYES } from './people.js';
import { ITEMS } from './content.js';
import { page, personCard, esc, sumText } from './screens.js';
import { EXECUTIVES } from './executives.js';
import { openTest } from './testlinks.js';
import { t } from './i18n.js';
import { startMusic, stopMusic, isPlaying, sfx } from './audio.js';

const SAVE = 'ceo-launch-save'; const SOUND = 'ceo-launch-sound'; // old names: changing them would lose saved runs
const params = new URLSearchParams(location.search);
const app = document.getElementById('app');
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* private mode: play on without */ } } };

let game = null;
let picked = [];      // who's chosen, in the order you tapped them
let sheet = null;     // what's open on top: { kind, i, id }
let sort = 'level';
let note = '';        // what just happened, on the stage until you choose somebody
let armed = false;    // the next tap on the same thing really does it
let counting = null;  // a launch being counted: { fast }
let music = store.get(SOUND) !== 'off';
let testing = false;  // opened from a test link: never touch the saved run
let bye = 0;

const load = () => { try { const s = JSON.parse(store.get(SAVE)); return s?.v === SAVE_VERSION && !s.over ? s : null; } catch { return null; } };
function render() {
  const scroll = app.querySelector('.sheet-main')?.scrollTop; const was = app.dataset.sheet; app.dataset.sheet = sheet ? `${sheet.kind}${sheet.i ?? ''}${sheet.id ?? ''}` : '';
  app.innerHTML = page({ game, picked, sheet, sort, note, armed, music, saved: game ? null : load()?.quarter });
  if (scroll && was === app.dataset.sheet) app.querySelector('.sheet-main').scrollTop = scroll;
  if (game && !testing) store.set(SAVE, game.s.over ? null : JSON.stringify(game.s));
}
const wait = (ms) => new Promise((ok) => setTimeout(ok, counting?.fast ? Math.min(ms, 30) : ms));

// ---------------------------------------------------------------- the count
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
/** One number per thing that goes off, popping out of that thing. */
function pop(el, text, kind) {
  if (!el) return;
  el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit');
  const p = Object.assign(document.createElement('span'), { className: `pop ${kind}`, textContent: text });
  el.append(p); setTimeout(() => p.remove(), 900);
}
async function count(team, r, before) {
  const $ = (q) => app.querySelector(q);
  counting = { fast: false };
  app.classList.add('counting');
  $('[data-stage]').innerHTML = `<div class="team">${team.map((e) => personCard(e, { act: 'none', star: e.id === r.star && !!r.credit })).join('')}</div>`;
  app.querySelectorAll('.hand .person.on').forEach((el) => el.classList.add('gone'));
  const rev = $('[data-rev]'); const hype = $('[data-hype]'); rev.textContent = fmt(0); hype.textContent = '0';
  await wait(260);
  let n = 0;
  for (const x of r.steps) {
    const at = x.person ? $(`.team [data-id="${x.person}"]`) : x.chair !== undefined ? $(`[data-chair="${x.chair}"]`) : x.director ? $(`.watcher[data-id="${x.director}"]`) : $('.stage .product');
    const says = [x.rev ? `+${fmt(x.rev)}` : '', x.add ? (x.set ? `${t(r.name)} +${x.add}` : `+${x.add}`) : '', x.x !== 1 ? `×${Math.round(x.x * 100) / 100}` : ''].filter(Boolean).join(' ');
    pop(at, says, x.x !== 1 ? 'x' : x.add ? 'hype' : 'rev');
    rev.textContent = sumText.rev(x.now[0]); hype.textContent = sumText.hype(x.now[1]);
    (x.x !== 1 || x.add ? hype : rev).parentElement.classList.remove('hit'); void hype.offsetWidth; (x.x !== 1 || x.add ? hype : rev).parentElement.classList.add('hit');
    sfx(x.x !== 1 ? 'lit' : 'step', n++);
    await wait(Math.max(150, (x.chair !== undefined ? 430 : 240) - n * 12));
  }
  await wait(250);
  const total = before + r.profit; const beat = total >= game.target;
  $('[data-stage]').innerHTML = `<small>${esc(r.productName)}</small><b class="profit ${beat ? 'good' : ''}">${fmt(r.profit)}</b>`;
  for (let i = 1; i <= 12; i++) { const v = before + (r.profit * i) / 12; $('[data-total]').textContent = fmt(i === 12 ? total : v); $('[data-bar]').style.width = `${Math.min(100, (100 * v) / game.target)}%`; await wait(28); }
  sfx(beat ? 'good' : 'perk');
  if (beat && !calm) { app.classList.add('smash'); navigator.vibrate?.(60); }
  await wait(beat ? 900 : 650);
  app.classList.remove('counting', 'smash');
  counting = null;
}
const creditNote = (r) => {
  const c = r.credit;
  const what = !c ? t`Nobody took the credit.` : c.parachute ? t`${esc(c.name)} took the credit, and a golden parachute.` : c.level ? t`${esc(c.name)} took the credit. Level ${c.level} now.` : '';
  return `<small>${esc(t(r.name))}</small><b class="profit">${fmt(r.profit)}</b><small class="credit">${what}</small>`;
};

// ---------------------------------------------------------------- taps
const toggle = (id, most) => { if (picked.includes(id)) picked = picked.filter((x) => x !== id); else if (picked.length < most) picked = [...picked, id]; };
const ACTS = {
  none() { return false; },
  sheet(d) { armed = false; sheet = { kind: d.kind, i: d.i === undefined ? undefined : Number(d.i), id: d.id }; },
  close() { sheet = null; armed = false; },
  start(d) { game = Game.start({ seed: params.get('seed') || undefined, ceo: d.id }); picked = []; note = ''; sheet = store.get('ceo-launch-seen') ? null : { kind: 'help' }; store.set('ceo-launch-seen', '1'); },
  continue() { game = new Game(load()); picked = []; note = ''; },
  home() { game = null; sheet = null; },
  quit() { if (!armed) { armed = true; return; } store.set(SAVE, null); game = null; sheet = null; armed = false; },
  music() { music = !music; store.set(SOUND, music ? 'on' : 'off'); if (!music) stopMusic(); },
  sort() { sort = sort === 'level' ? 'dept' : 'level'; },
  pick(d) { toggle(Number(d.id), 8); note = ''; },
  choose(d) { const most = ITEMS[game.s.shop.open.id].pick; if (most === 1) picked = picked.includes(Number(d.id)) ? [] : [Number(d.id)]; else toggle(Number(d.id), most); },
  fire() {
    const last = game.person(picked.at(-1)); const n = picked.length; const chairs = game.s.cash;
    if (!game.fire(picked)) return false;
    picked = []; sfx('bad');
    note = `<small>${n > 1 ? t`${esc(last.name)} and ${n - 1} more` : esc(last.name)}</small><b class="bye">"${esc(t(GOODBYES[bye++ % GOODBYES.length]))}"</b><small class="credit gold">${t`Saves you ${fmt(Math.round((game.s.cash - chairs) * 10) / 10)}`}</small>`;
  },
  async launch() {
    if (game.whyNotLaunch(picked)) return false;
    const team = picked.map((id) => ({ ...game.person(id) })); const before = game.s.total;
    const r = game.launch(picked);
    if (!testing) store.set(SAVE, game.s.over ? null : JSON.stringify(game.s)); // closing the page during the count changes nothing
    await count(team, r, before);
    picked = []; note = creditNote(r);
    if (game.s.over) sfx(game.s.over.win ? 'good' : 'bad');
  },
  seat(d) { game.takeSeat(d.i === 'no' ? null : Number(d.i)); sfx('perk'); note = ''; },
  proceed() { game.proceed(); picked = []; note = ''; },
  word(d) { game.chooseWord(d.id); sfx('perk'); },
  hire(d) { if (!game.hire(Number(d.i))) return false; sheet = null; sfx('perk'); },
  recruit(d) { if (!game.recruit(Number(d.i))) return false; sheet = null; sfx('perk'); },
  buy(d) { if (!game.buy(Number(d.i))) return false; sheet = null; picked = []; sfx('perk'); },
  use() { game.use(picked); picked = []; sfx('perk'); },
  reroll() { game.reroll(); },
  move(d) { const i = Number(d.i); const by = Number(d.by); if (game.move(i, by)) sheet = { kind: 'chair', i: i + by }; },
  dismiss(d) { if (!armed) { armed = true; return; } game.dismiss(Number(d.i)); sheet = null; armed = false; sfx('bad'); },
};
app.addEventListener('click', async (ev) => {
  if (music && !isPlaying()) startMusic();
  if (counting) { counting.fast = true; return; }
  const el = ev.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const act = el.dataset.act;
  if (!['quit', 'dismiss'].includes(act)) armed = false;
  if (act !== 'launch') sfx('click');
  if (await ACTS[act](el.dataset) !== false) render();
});
document.addEventListener('visibilitychange', () => { if (document.hidden) stopMusic(); });

const test = params.get('test');
if (test) { testing = true; const x = openTest(test, params); game = x.game; picked = x.picked || []; sheet = x.sheet || null; }
render();
if (testing) window.ceo = { get game() { return game; }, EXECUTIVES }; // for the browser tests
