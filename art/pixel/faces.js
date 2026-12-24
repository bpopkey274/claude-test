// Procedural 12x12 faces from an employee's `look`, which describes them in words:
// { skin: 0-4 (light to dark), hair: 'black', style: 'short' | 'spiky' | 'long', shirt: 'blue' }.
const cache = {};
const SKINS = ['#f6d1b1', '#e8b896', '#c68e64', '#9a6440', '#6b4428'];
const HAIR = { black: '#1d1a1a', brown: '#5a3a22', blond: '#e8c05a', red: '#b8452a', grey: '#b8b8c0', pink: '#ff6fb5' };
const SHIRT = {
  royal: '#2b56c9', violet: '#7b34b8', charcoal: '#555555', forest: '#1f4f3a', pink: '#ff6fb5', black: '#111111',
  amber: '#e0a030', ink: '#2a2a40', white: '#dddddd', rust: '#8a4a2a', coral: '#ff4d6d', slate: '#3a3a52',
  blue: '#3a6ea5', green: '#4a7a3a', maroon: '#8a3a3a', purple: '#5a4a8a', olive: '#7a6a3a', teal: '#3a7a7a',
  grey: '#555570',
};
const FRAME = { common: '#2c2c48', rare: '#1c3f6e', legend: '#6e5310' };
const FACE = [
  '....HHHH....',
  '...HHHHHH...',
  '..HHSSSSHH..',
  '..HSSSSSSH..',
  '..SSESSESS..',
  '..SSSSSSSS..',
  '..SSSMMSSS..',
  '...SSSSSS...',
  '....SSSS....',
  '..TTTTTTTT..',
  '.TTTTTTTTTT.',
  '.TTTTTTTTTT.',
];

function faceGrid(style) {
  const g = FACE.map((r) => r.split(''));
  if (style === 'spiky') { // spiky
    g[0] = '...H.HH.H...'.split('');
    g[1] = '..HHHHHHHH..'.split('');
  } else if (style === 'long') { // long
    for (let y = 2; y <= 9; y++) { g[y][1] = 'H'; g[y][10] = 'H'; }
    for (let y = 2; y <= 4; y++) { g[y][2] = 'H'; g[y][9] = 'H'; }
  }
  return g;
}

export function face(e, cls = 'avatar') {
  const key = `${JSON.stringify(e.look)}|${e.rarity}|${cls}`;
  if (cache[key]) return cache[key];
  const look = e.look || {};
  const pal = { H: HAIR[look.hair] || HAIR.black, S: SKINS[look.skin] || SKINS[1], E: '#111', M: '#7a2a2a', T: SHIRT[look.shirt] || SHIRT.grey };
  let rects = '';
  faceGrid(look.style).forEach((row, y) => {
    row.forEach((ch, x) => {
      if (ch !== '.' && pal[ch]) rects += `<rect x="${x}" y="${y}" width="1" height="1" fill="${pal[ch]}"/>`;
    });
  });
  const border = e.rarity === 'legend' ? '<rect x="-1" y="-1" width="14" height="14" fill="none" stroke="#f5c542" stroke-width="1"/>' : '';
  const svg = `<svg class="${cls}" viewBox="-1 -1 14 14" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect x="-1" y="-1" width="14" height="14" fill="${FRAME[e.rarity] || FRAME.common}"/>${rects}${border}</svg>`;
  cache[key] = svg;
  return svg;
}
