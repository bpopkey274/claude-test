// Checks that keep content and art apart, plus the test links. Run as part of tests/evals.js.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CATALOG, TYPES, ICON_ONLY, UI_ICONS, byType } from '../js/catalog.js';
import { STYLES, DEFAULT_STYLE } from '../art/index.js';
import { CEOS } from '../js/ceos.js';
import { SCREENS, openTestLink } from '../js/testlinks.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (f) => readFileSync(ROOT + f, 'utf8');
const list = (dir, ext) => readdirSync(ROOT + dir).filter((f) => f.endsWith(ext)).map((f) => `${dir}/${f}`);
const PICTURED = Object.keys(TYPES).filter((t) => !ICON_ONLY.includes(t) && !['ceo', 'person'].includes(t)); // CEOs and people have a drawing of their own

export function artChecks({ fail: report, ok, listPictures }) {
  console.log('\nART');
  let bad = 0;
  const fail = (m) => { bad++; report(m); };

  // 1. every item says what its picture shows, in one plain sentence
  for (const { key, type, scene, name } of Object.values(CATALOG)) {
    if (!name) fail(`${key} has no name`);
    if (ICON_ONLY.includes(type)) continue;
    if (!scene) fail(`${key} has no scene`);
    else if (/\b(pixel|8-bit|drawn in|watercolou?r|cartoon)\b/i.test(scene)) fail(`${key}: the scene says how it's drawn ("${scene}")`);
  }

  // 2. styles only draw things that exist, and define the same theme names
  const known = new Set([...Object.keys(CATALOG), ...UI_ICONS, ...[...Object.keys(TYPES), 'ui'].map((t) => `type:${t}`)]);
  const vars = (id) => new Set(read(`art/${id}/theme.css`).match(/--[\w-]+(?=:)/g));
  const wanted = vars('pixel');
  for (const [id, style] of Object.entries(STYLES)) {
    for (const k of [...Object.keys(style.icons), ...Object.keys(style.pictures)]) if (!known.has(k)) fail(`style "${id}" has art for "${k}", which doesn't exist`);
    const have = vars(id);
    for (const v of wanted) if (!have.has(v)) fail(`art/${id}/theme.css doesn't set ${v}`);
    for (const [k, draw] of Object.entries(style.pictures)) {
      try { if (!/^<svg[\s\S]*<\/svg>$/.test(draw())) throw new Error('is not an SVG'); } catch (e) { fail(`style "${id}" picture ${k} ${e.message}`); }
    }
    for (const { def } of byType('person')) for (const mood of [-1, 0, 1]) if (!/<svg/.test(style.employee({ ...def, level: 2, mood }))) fail(`style "${id}" can't draw ${def.name}`);
    for (const { key } of byType('skill')) if (!style.icons[key]) fail(`style "${id}" has no icon for ${key}`);
    for (const k of UI_ICONS) if (!style.icons[k]) fail(`style "${id}" has no icon for ${k}`);
  }
  const defined = new Set([...wanted, ...(read('css/style.css').match(/--[\w-]+(?=:)/g) || [])]);
  for (const f of [...list('css', '.css'), 'js/main.js', 'js/screens.js', 'js/results.js', 'js/ui.js']) {
    for (const m of read(f).matchAll(/var\((--[\w-]+)[),]/g)) if (!defined.has(m[1])) fail(`${f} uses ${m[1]}, which no theme sets`);
  }

  // 3. nothing visual outside art/
  for (const f of [...list('js', '.js'), ...list('css', '.css'), 'index.html', 'gallery.html']) {
    read(f).split('\n').forEach((line, i) => {
      const at = `${f}:${i + 1}`;
      const color = line.match(/(?<![&\w])#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b(?!-)|\b(?:rgba?|hsla?)\(/i);
      if (color) fail(`${at} has a color outside art/: ${color[0]}`);
      const emoji = line.match(/\p{Extended_Pictographic}/u);
      if (emoji) fail(`${at} has an emoji outside art/: ${emoji[0]}`);
      if (/\d+px (?:solid|dashed|dotted)/.test(line)) fail(`${at} has a border size outside art/: ${line.trim()}`);
      if (/@font-face|font-family: ?['"]|font(?:-size)?:[^;/]*\d+px/.test(line)) fail(`${at} sets a font outside art/: ${line.trim()}`);
      if (/^js\/(?!main|ui|gallery|results|screens)/.test(f) && /from '\.\.\/art/.test(line)) fail(`${at} imports art; only the UI may`);
    });
  }

  // 4. every file the pages load is there, and gets deployed
  const deployed = (read('.github/workflows/deploy.yml').match(/cp -r (.+) _site/) || ['', ''])[1].split(' ');
  for (const page of ['index.html', 'gallery.html']) {
    if (!deployed.includes(page)) fail(`deploy.yml doesn't copy ${page}`);
    for (const m of read(page).matchAll(/(?:href|src)="([^"#]+)"/g)) {
      if (!existsSync(ROOT + m[1])) fail(`${page} loads ${m[1]}, which doesn't exist`);
      if (!deployed.includes(m[1].split('/')[0])) fail(`deploy.yml doesn't copy ${m[1].split('/')[0]}, which ${page} loads`);
    }
  }

  // 5. every test link opens on the right screen
  const PHASE = { draft: 'draft', plan: 'plan', product: 'plan', person: 'plan', place: 'plan', launch: 'plan', action: 'plan', ball: 'plan', swapping: 'plan', plays: 'plan', count: 'plan', directors: 'plan', menu: 'plan', recruit: 'after', shop: 'after', expense: 'after', swap: 'after', owned: 'plan', stats: 'plan', feed: 'plan', run: 'run', curveball: 'run', drama: 'run', results: 'after', missed: 'after', promote: 'after', board: 'after', boardwon: 'after', boardlost: 'after', perk: 'after', agenda: 'after', targets: 'plan', won: 'over', lost: 'over' };
  const NEWS = { promote: 'promote', shop: 'shop', recruit: 'shop', swap: 'shop', expense: 'shop', perk: 'shop', board: 'board', boardwon: 'board', boardlost: 'board', agenda: 'agenda' };
  const FIXED = { start: 1, draft: 1, won: 8 };
  let links = 0;
  const open = (query) => { links++; try { return openTestLink(new URLSearchParams(query)); } catch (e) { fail(`test link ?${query} broke: ${e.message}`); return null; } };
  for (const test of Object.keys(SCREENS)) if (!['start', 'collection', 'help'].includes(test) && !PHASE[test]) fail(`test link ?test=${test} isn't in the PHASE list of art-checks.js`);
  for (const ceo of Object.keys(CEOS)) {
    for (const test of Object.keys(SCREENS)) for (const q of [1, 4, 8]) {
      const at = `test link ?test=${test}&ceo=${ceo}&q=${q}`;
      const v = open(at.split('?')[1]);
      if (!v || !v.game) continue;
      const { s } = v.game;
      if (s.phase !== PHASE[test]) fail(`${at} lands on "${s.phase}"`);
      const board = ['board', 'boardwon', 'boardlost'].includes(test);
      const want = test === 'agenda' ? Math.min(q, 6) : FIXED[test] || (board ? (q > 4 ? 8 : 4) : ['promote', 'shop', 'recruit', 'swap', 'expense', 'perk', 'results', 'missed'].includes(test) ? Math.min(q, 7) : q);
      if (s.quarter !== want) fail(`${at} lands on Q${s.quarter}, not Q${want}`);
      if (NEWS[test] && v.game.now?.kind !== NEWS[test]) fail(`${at} shows "${v.game.now?.kind}"`);
      if (['curveball', 'drama'].includes(test) && s.stop?.kind !== test) fail(`${at} stops for "${s.stop?.kind}"`);
    }
  }
  for (const wrong of ['test=nope', 'test=perk&ceo=nope', 'test=plan&q=99', 'test=perk&id=nope']) {
    let threw = false;
    try { openTestLink(new URLSearchParams(wrong)); } catch { threw = true; }
    if (!threw) fail(`bad test link ?${wrong} should explain itself, but opened`);
  }
  if (!bad) ok(`${Object.keys(CATALOG).length} items have a scene, ${Object.keys(STYLES).length} styles line up, no stray colors or emoji, ${links} test links open`);

  // 6. what still needs a picture
  for (const [id, style] of Object.entries(STYLES)) {
    const todo = PICTURED.map((t) => [t, byType(t).filter((i) => !style.pictures[i.key]), byType(t).length]);
    console.log(`  · ${id}: pictures drawn: ${todo.map(([t, m, n]) => `${TYPES[t]} ${n - m.length}/${n}`).join(', ')}`);
    if (listPictures && id === DEFAULT_STYLE) todo.forEach(([, m]) => m.forEach((i) => console.log(`      ${i.key}: ${i.scene}`)));
  }
  if (!listPictures) console.log('    (--pictures lists what is missing)');
}
