// Languages. The game is written in English, and the English text is the key. Rules and saves stay in English, only the screens call t().
// To add one: a file in lang/ that exports { name, ui: {}, text: {} }, and its id here. For now there is only English.
//   ui     text written in a screen:  t`Fire ${name}`  has the key "Fire {0}"
//   text   text from the content files, whole:  t(x.desc)
export const LANGUAGES = { en: { name: 'English' } };
let current = 'en';
export const language = () => current;
export const setLanguage = (id) => { current = Object.hasOwn(LANGUAGES, id) ? id : 'en'; };
export function t(text, ...values) {
  const { ui, text: said } = LANGUAGES[current];
  if (!Array.isArray(text)) return said?.[text] ?? text;
  const key = text.reduce((a, p, i) => `${a}{${i - 1}}${p}`);
  return (ui?.[key] ?? key).replace(/\{(\d)\}/g, (_, i) => values[i] ?? '');
}
