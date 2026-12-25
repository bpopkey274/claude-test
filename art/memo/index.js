// The memo style: ink on office paper. Deliberately small. It exists to prove that a style can be swapped without
// touching content, and to show what the fallbacks look like when a style has drawn almost nothing.
import { icons } from './icons.js';

const SKIN = { pale: '#fff', light: '#eee', tan: '#ccc', brown: '#999', dark: '#666' };
const HAIR = { black: '#111', brown: '#555', blond: '#ddd', red: '#888', grey: '#bbb', pink: '#a33' };
const INITIALS = { pivot: 'PK', emperor: 'LE', technoking: 'TK', patriarch: 'CP' };
const svg = (inner) => `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${inner}</svg>`;

const desk = (on) => `<svg viewBox="0 0 24 10" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect x=".5" y="4.5" width="23" height="5" fill="#fffdf6" stroke="#111"/>${on ? '<path d="M14 4.5V1h7v3.5" fill="#ddd" stroke="#111"/>' : ''}</svg>`;

export default {
  id: 'memo',
  name: 'Memo',
  icons,
  pictures: {},
  portrait: (ceoId) => svg(`<rect width="24" height="24" fill="#fff"/><rect x="1" y="1" width="22" height="22" fill="none" stroke="#111"/><text x="12" y="16" font-size="10" font-family="Georgia, serif" text-anchor="middle" fill="#111">${INITIALS[ceoId] || '?'}</text>`),
  desk,
  employee: (e) => {
    const l = e.look || {};
    if (l.species === 'rat') return svg('<rect width="24" height="24" fill="#f4f1e8"/><circle cx="6" cy="7" r="4" fill="#999" stroke="#111"/><circle cx="18" cy="7" r="4" fill="#999" stroke="#111"/><path d="M5 9h14l-7 11z" fill="#999" stroke="#111"/>');
    const long = l.style === 'long' ? `<rect x="6" y="8" width="12" height="9" fill="${HAIR[l.hair] || '#111'}"/>` : '';
    return svg(`<rect width="24" height="24" fill="${e.rarity === 'legend' ? '#f3e3b0' : '#f4f1e8'}"/>${long}<path d="M4 24c0-6 16-6 16 0z" fill="#333"/><circle cx="12" cy="11" r="5" fill="${SKIN[l.skin] || '#fff'}" stroke="#111"/><path d="M7 10a5 5 0 0 1 10 0z" fill="${HAIR[l.hair] || '#111'}"/>`);
  },
};
