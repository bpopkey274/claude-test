// Checks that every language covers everything a player can read. Run as part of tests/evals.js.
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { LANGUAGES, DEFAULT_LANGUAGE, setLanguage, translate, t } from '../js/i18n.js';
import { CATALOG } from '../js/catalog.js';
import { CEOS } from '../js/ceos.js';
import { PERKS, STYLES } from '../js/perks.js';
import { UNITS, STAT_NAMES, STAT_SHORT, STAFF_NEWS, TRAITS, INTEL, intelDef } from '../js/staff.js';
import { WORK, IDLE, ABSENT, REVIEWS, review } from '../js/contribution.js';
import { POLICIES, playRun } from './policies.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (f) => readFileSync(ROOT + f, 'utf8');
const SCREENS = ['js/main.js', 'js/results.js', 'js/ui.js'];

/** Reads a template literal that starts at `i` (just after the opening backtick). Returns its key and where it ends. */
function template(src, i) {
  let key = ''; let n = 0;
  for (; src[i] !== '`'; i++) {
    if (src[i] === '\\') key += src[++i];
    else if (src[i] === '$' && src[i + 1] === '{') { i = code(src, i + 2); key += `{${n++}}`; } else key += src[i];
  }
  return { key, end: i };
}
/** Skips the code inside ${...}, which can hold strings and templates of its own. Returns the closing brace. */
function code(src, i) {
  for (let depth = 0; ; i++) {
    if (src[i] === '`') i = template(src, i + 1).end;
    else if (src[i] === "'" || src[i] === '"') { const q = src[i++]; while (src[i] !== q) i += src[i] === '\\' ? 2 : 1; } else if (src[i] === '{') depth++;
    else if (src[i] === '}' && depth-- === 0) return i;
  }
}
/** Every t`...` and tIn(...) in the screens, as the key a language file uses. */
function screenKeys() {
  const keys = new Set();
  for (const f of SCREENS) {
    const src = read(f);
    for (const m of src.matchAll(/(?<![\w$.])t`/g)) keys.add(template(src, m.index + 2).key);
    for (const m of src.matchAll(/\btIn\('(.+?)', '(.+?)'\)/g)) keys.add(`${m[1]}|${m[2]}`);
  }
  return keys;
}

/** Everything the rules can say that doesn't depend on a run. */
function fixedText() {
  const out = new Set();
  const add = (...list) => list.forEach((x) => typeof x === 'string' && out.add(x));
  for (const { def, name, scene } of Object.values(CATALOG)) {
    add(name, scene, def.tag, def.joke, def.desc, def.text, def.title);
    (def.choices || []).forEach((c) => add(c.label, c.desc));
  }
  for (const c of Object.values(CEOS)) add(c.quote, c.summary, c.difficulty, ...c.pros, ...c.cons, c.meter.label.slice(0, 3).toUpperCase());
  for (const p of Object.values(PERKS)) add(p.use?.label, p.use?.when);
  for (const s of Object.values(STYLES)) add(s.name, s.idea);
  for (const u of Object.values(UNITS)) add(u.name, u.short, u.does);
  add(...Object.values(STAT_NAMES), ...Object.values(STAT_SHORT), ...Object.values(TRAITS).flatMap((x) => [x.name, x.desc]));
  for (const n of Object.values(STAFF_NEWS)) add(n.text({ name: 'Alex Smith' }));
  for (const i of INTEL) add(i.yes, i.no, i.win, i.lose);
  for (const w of [...WORK, IDLE, ABSENT]) add(w.did, w.says);
  add(...Object.values(REVIEWS).flat());
  return out;
}

/** Everything on offer or just said, at one moment of a run. */
function liveText(g, add) {
  const s = g.s;
  s.log.slice(-25).forEach((e) => add(e.msg));
  s.breakdown.forEach((b) => add(b.label));
  s.staff.concat(s.candidates).forEach((e) => { add(e.name); add(e.title); });
  s.perks.forEach((id) => { add(PERKS[id].status?.(g)); add(g.perkState(id).why); });
  s.hand.forEach((id) => add(CATALOG[`move:${id}`].def.desc(g)));
  g.cls.abilities.forEach((a) => { add(typeof a.desc === 'function' ? a.desc(g) : a.desc); add(g.abilityState(a).why); });
  const ev = g.currentEvent();
  if (ev) add(typeof ev.text === 'function' ? ev.text(g) : ev.text);
  g.boardOptions().forEach((o) => add(o.desc));
  s.forecasts.forEach((f) => add(intelDef(f.id).title));
  if (s.results) { s.results.moments.forEach((m) => { add(m.title); add(m.line); }); s.results.steps.forEach((x) => add(x.text?.replace('skeletons', 'Skeleton risk'))); add(review({ ...s.results, earned: 0.1 }, s.quarter)); }
  add(s.over?.reason);
}

export function languageChecks({ fail: report, ok }, runs = 4) {
  console.log('\nLANGUAGES');
  let bad = 0;
  const fail = (m) => { bad++; report(m); };
  const keys = screenKeys();
  const said = fixedText();
  const companies = new Set();
  for (const ceo of Object.keys(CEOS)) {
    for (let i = 0; i < runs; i++) {
      playRun(ceo, `language-${i}`, i % 2 ? POLICIES.random : POLICIES.greedy, { onStep: (g) => { companies.add(g.s.company); liveText(g, (x) => { if (typeof x === 'string' && x) said.add(x); }); } });
    }
  }
  const rules = readdirSync(`${ROOT}js`).filter((f) => f.endsWith('.js')).map((f) => read(`js/${f}`)).join('\n').replace(/\\(['"])/g, '$1').toLowerCase();

  for (const [id, lang] of Object.entries(LANGUAGES)) {
    if (id === DEFAULT_LANGUAGE) continue;
    // the screens
    for (const k of keys) if (!Object.hasOwn(lang.ui, k)) fail(`${id}: no translation for the screen text "${k}"`);
    for (const k of Object.keys(lang.ui)) if (!keys.has(k)) fail(`${id}: "${k}" isn't on any screen anymore`);
    // the rules
    const missing = new Set();
    for (const text of said) {
      const gaps = [];
      if (translate(text, id, gaps) === null) missing.add(text);
      else gaps.filter((x) => !companies.has(x)).forEach((x) => missing.add(x)); // company names stay as they are
    }
    for (const m of missing) fail(`${id}: no translation for "${m}"`);
    for (const k of Object.keys(lang.text)) if (!k.split(/\{\d\}/).every((x) => rules.includes(x.toLowerCase()))) fail(`${id}: "${k}" isn't in the rules anymore`);
    // the file itself
    for (const [en, to] of [...Object.entries(lang.ui), ...Object.entries(lang.text)]) {
      const has = en.match(/\{\d\}/g) || [];
      if (!to.trim()) fail(`${id}: "${en}" is empty`);
      for (const gap of to.match(/\{\d\}/g) || []) if (!has.includes(gap)) fail(`${id}: "${en}" has no ${gap} to fill in`);
    }
  }

  // Korean particles follow the sound before them
  setLanguage('ko');
  const particles = [['{0}이/가', '모건', '모건이'], ['{0}이/가', '케이시', '케이시가'], ['{0}으로/로', '서울', '서울로'], ['{0}은/는', '"글"', '"글"은']];
  for (const [form, word, want] of particles) { const got = LANGUAGES.ko.finish(form.replace('{0}', word)); if (got !== want) fail(`ko: "${form}" with ${word} gives ${got}, not ${want}`); }
  if (t('Hired Alex Smith.') !== '알렉스 스미스 님을 채용했습니다.') fail(`ko: a filled-in sentence comes out as "${t('Hired Alex Smith.')}"`);
  setLanguage(DEFAULT_LANGUAGE);
  if (t('Hired Alex Smith.') !== 'Hired Alex Smith.') fail('English text changes on its way to the screen');
  if (!bad) ok(`${Object.values(LANGUAGES).map((l) => l.name).join(', ')}: ${keys.size} screen texts and ${said.size} lines from the rules, all translated`);
}
