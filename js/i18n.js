// Languages. The game is written in English, and the English text is the key: a language is one file in js/lang/ that
// maps it to a translation. Rules, saves and seeds never see a translation; only the screens call t(). No DOM in here.
// How to add a language: docs/languages.md.
import ko from './lang/ko.js';

export const DEFAULT_LANGUAGE = 'en';
/** id -> { name, ui, text, names, finish }. English needs no file. The id is also the page's `lang`. */
export const LANGUAGES = { en: { name: 'English' }, ko };

let current = DEFAULT_LANGUAGE;
export const language = () => current;
export function setLanguage(id) { current = LANGUAGES[id] ? id : DEFAULT_LANGUAGE; }
/** The first of the wanted languages we have. Takes browser tags: "ko-KR" finds "ko". */
export const bestLanguage = (...wanted) => wanted.filter(Boolean).map((w) => String(w).toLowerCase().split('-')[0]).find((w) => Object.hasOwn(LANGUAGES, w)) || DEFAULT_LANGUAGE;

/**
 * t`Fire ${name}`  for text written in a screen. The key is "Fire {0}". Values go in as they are: translate names first.
 * t(text)          for text from the rules, already filled in ("Alex Smith has melted. ..."). Finds the sentence it was
 *                  made from ("{0} has melted. ...") and translates what was filled in too.
 * Without a translation you get the English.
 */
export function t(text, ...values) {
  if (Array.isArray(text)) {
    const key = keyOf(text);
    const { ui, finish = same } = LANGUAGES[current];
    return ui ? finish(fill(ui[key] ?? key, values)) : fill(key, values);
  }
  if (typeof text !== 'string' || !LANGUAGES[current].text) return text;
  const { cache } = compiled(current);
  if (!cache.has(text)) cache.set(text, translate(text, current) ?? text);
  return cache.get(text);
}
/** The same English word meaning two things: tIn('money', 'OUT') looks for "money|OUT". */
export const tIn = (context, text) => LANGUAGES[current].ui?.[`${context}|${text}`] ?? text;

const same = (s) => s;
const keyOf = (parts) => parts.reduce((a, p, i) => `${a}{${i - 1}}${p}`);
const fill = (s, values) => s.replace(/\{(\d)\}/g, (_, i) => values[i] ?? '');

const compiledCache = {};
/** Sentences with a gap in them, as patterns. The most specific come first. */
function compiled(id) {
  return compiledCache[id] ||= {
    cache: new Map(),
    patterns: Object.entries(LANGUAGES[id].text).filter(([en]) => /\{\d\}/.test(en)).map(([en, to]) => {
      const words = en.replace(/\{\d\}/g, '');
      return { to, size: words.length, vague: !/[a-z]/i.test(words), re: new RegExp(`^${en.split(/\{\d\}/).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('(.*?)')}$`) };
    }).sort((a, b) => b.size - a.size),
  };
}

const NOTHING_TO_SAY = /^(?:[^a-z]*|[+−-]?\$[\d.,]+[KMB]?)$/i; // numbers and money read the same everywhere

/**
 * The translation, or null. `gaps` collects the parts that stayed English, for the evals. It tries, in this order: the
 * whole text, sentence by sentence ("+5 rep. −4 morale."), part by part ("Loves gadgets, stunts"), and patterns with a gap.
 */
export function translate(text, id, gaps = []) {
  const { ui, text: messages, names = {}, finish = same } = LANGUAGES[id];
  if (NOTHING_TO_SAY.test(text)) return text;
  const plain = text.replace(/\u00a0/g, ' ');
  if (Object.hasOwn(messages, plain)) return finish(messages[plain]);
  if (Object.hasOwn(ui, plain)) return finish(ui[plain]);
  const words = plain.split(' ');
  if (words.every((w) => Object.hasOwn(names, w))) return words.map((w) => names[w]).join(' ');
  const [, what, number] = plain.match(/^(.+)( \+?\d+)$/) || []; // "Smart Toaster 2"
  if (what && Object.hasOwn(messages, what)) return messages[what] + number;
  /** All of them translated in full, or nothing. */
  const each = (parts, glue) => {
    if (parts.length < 2) return null;
    const out = parts.map((x) => { const missed = []; const got = translate(x, id, missed); return missed.length ? null : got; });
    return out.includes(null) ? null : out.join(glue);
  };
  const pieces = each(plain.split(/(?<=[.?]"?) (?=\S)/), ' ') ?? each(plain.split(/, | and /), ', ');
  if (pieces !== null) return pieces;
  for (const { re, to, vague } of compiled(id).patterns) {
    const m = plain.match(re);
    if (!m) continue;
    const missed = [];
    const values = m.slice(1).map((v, i) => {
      if (!to.includes(`{${i}}`)) return '';
      const got = translate(v, id, missed);
      if (got === null) missed.push(v);
      return got ?? v;
    });
    if (vague && missed.length) continue; // "{0}." fits any sentence, so it only counts if the inside is known
    gaps.push(...missed);
    return finish(fill(to, values));
  }
  return /^[a-z]/.test(plain) ? translate(plain[0].toUpperCase() + plain.slice(1), id, gaps) : null; // "50%: they leave."
}
