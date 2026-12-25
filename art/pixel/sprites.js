// Hand-drawn 16x16 pixel-art CEO portraits. One character = one pixel, '.' = transparent.
// Edit the grids or palettes to redraw a CEO; renderSprite() turns them into crisp SVG.

export const SPRITES = {
  pivot: {
    bg: '#3a1f4d',
    palette: {
      Y: '#f2c14e', y: '#c9962c', S: '#f6c9a8', s: '#d9a07e', W: '#ffffff', E: '#2b56c9',
      R: '#d9406e', B: '#141414', b: '#2c2c2c', M: '#9aa0a6', K: '#1a1a1a',
    },
    grid: [
      '.....YYYYYY.....',
      '....YYYYYYYY....',
      '...YYyyyyyyYY...',
      '...YySSSSSSyY...',
      '..YYSSSSSSSSYY..',
      '..YYSWESSWESYY..',
      '..YYSWESSWESYY..',
      '..YYSSSSsSSSYY..',
      '..YYSSSSSSSSYM..',
      '..YY.SSRRSSMYY..',
      '..YY..SSSSM.YY..',
      '..Y....SS.....Y.',
      '.....BBBBBB.....',
      '...BBBBbbBBBB...',
      '..BBBBBbbBBBBB..',
      '.BBBBBBbbBBBBBB.',
    ],
  },
  emperor: {
    bg: '#4a3410',
    palette: {
      C: '#f5c542', c: '#b8860b', J: '#e0303a', G: '#b8b8c0', g: '#8a8a94', S: '#e8b896', s: '#c48f6c',
      O: '#222222', W: '#cfe8ff', K: '#5a2a1a', F: '#f4f4f4', V: '#7b34b8', v: '#4b1f73',
    },
    grid: [
      '...C..C..C..C...',
      '...CCCCCCCCCC...',
      '...CJCCJCCJCC...',
      '...cccccccccc...',
      '..GGSSSSSSSSGG..',
      '..GSOOOSSOOOSG..',
      '..GSOWOOOOWOSG..',
      '..SSOOOSSOOOSS..',
      '...SSSSssSSSS...',
      '...SGGGGGGGGS...',
      '....GGgKKgGG....',
      '.....GGGGGG.....',
      '...FFFFFFFFFF...',
      '..VVVFFFFFFVVV..',
      '.VVvVVVCCVVVvVV.',
      '.VVvVVVCCVVVvVV.',
    ],
  },
  technoking: {
    bg: '#14304a',
    palette: {
      H: '#3a2a1e', h: '#5a4230', S: '#f0c3a0', s: '#cf9a78', D: '#0d0d0d', d: '#4aa8ff',
      K: '#7a3a2a', B: '#1b1b1b', O: '#ff6b3d', o: '#ffd23d', W: '#e8e8e8',
    },
    grid: [
      '....HHHHHHH.....',
      '...HHhHHhHHH....',
      '..HHHHHHHHHHH...',
      '..HSSSSSSSSSH...',
      '..SSSSSSSSSSS...',
      '..DDDDDDDDDDDD..',
      '..SDdDDSSDdDDS..',
      '..SDDDDSSDDDDS..',
      '..SSSSSsSSSSS...',
      '..SSSSSSSSSSS...',
      '...SSSSSKKKSS...',
      '....SSSSSSSS....',
      '..BBBBBBBBBBB...',
      '.BBBBBBOBBBBBB..',
      '.BBBBBOWOBBBBB..',
      '.BBBBBoOoBBBBB..',
    ],
  },
  patriarch: {
    bg: '#2a1020',
    palette: {
      H: '#101018', P: '#dfe6d6', p: '#b9c4ad', R: '#e0263b', K: '#3a1a22', F: '#ffffff',
      C: '#0b0b0b', r: '#8a1426', S: '#3a3a52', T: '#f0f0f0', N: '#c4182c',
    },
    grid: [
      '....HHHHHHHH....',
      '...HHHHHHHHHH...',
      '..HHHHHHHHHHHH..',
      '..HHPPPHHPPPHH..',
      '..HPPPPPHPPPPH..',
      '.CCPPPPPPPPPPCC.',
      '.CrPRRPPPPRRPrC.',
      '.CrPPPPPPPPPPrC.',
      '.CrPPPPppPPPPrC.',
      '.CrPPPKKKKPPPrC.',
      '.CrPPPFPPFPPPrC.',
      '.CrrPPPPPPPPrrC.',
      '.CrrrrTNNTrrrrC.',
      'CCSSSSTNNTSSSSCC',
      'CCSSSSSNNSSSSSCC',
      'CCSSSSSNNSSSSSCC',
    ],
  },
};

const cache = {};
/** Returns an inline SVG string of the CEO's portrait. */
export function renderSprite(id, { bg = true, cls = 'sprite' } = {}) {
  const key = `${id}|${bg}|${cls}`;
  if (cache[key]) return cache[key];
  const sp = SPRITES[id];
  if (!sp) return '';
  let rects = '';
  sp.grid.forEach((row, y) => {
    // merge horizontal runs of the same colour to keep the SVG small
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      let w = 1;
      while (row[x + w] === ch) w++;
      if (ch !== '.' && sp.palette[ch]) rects += `<rect x="${x}" y="${y}" width="${w}" height="1" fill="${sp.palette[ch]}"/>`;
      x += w;
    }
  });
  const svg = `<svg class="${cls}" viewBox="-1 -1 18 18" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${bg ? `<rect x="-1" y="-1" width="18" height="18" fill="${sp.bg}"/>` : ''}${rects}</svg>`;
  cache[key] = svg;
  return svg;
}

// ---------------------------------------------------------------- employee avatars
// Procedural 12x12 faces from an employee's `look` ({ skin, hair, style, shirt }).
// Employee looks are saved as words; this is what the words mean in this style.
export const SKINS = { pale: '#f6d1b1', light: '#e8b896', tan: '#c68e64', brown: '#9a6440', dark: '#6b4428' };
export const HAIR = { black: '#1d1a1a', brown: '#5a3a22', blond: '#e8c05a', red: '#b8452a', grey: '#b8b8c0', pink: '#ff6fb5' };
export const SHIRTS = {
  blue: '#2b56c9', purple: '#7b34b8', grey: '#555555', pine: '#1f4f3a', pink: '#ff6fb5', black: '#111111', amber: '#e0a030',
  navy: '#2a2a40', white: '#dddddd', brown: '#8a4a2a', coral: '#ff4d6d', slate: '#3a3a52', steel: '#3a6ea5', green: '#4a7a3a',
  maroon: '#8a3a3a', violet: '#5a4a8a', olive: '#7a6a3a', teal: '#3a7a7a', dusk: '#555570',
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

// Some hires are not people. look.species says which.
const RAT_COLORS = { F: '#9a8f98', P: '#e6a7b0', W: '#ffffff', R: '#e0394a' };
const RAT = [
  '.FFF....FFF.',
  'FFPFF..FFPFF',
  'FPPFFFFFFPPF',
  '.FFFFFFFFFF.',
  '..FEEFFEEF..',
  '..FFFFFFFF..',
  '...FFFFFF...',
  '....FPPF....',
  '.....WW.....',
  '..TTTWWTTT..',
  '.TTTTRRTTTT.',
  '.TTTTRRTTTT.',
];
export function renderEmployee(e, cls = 'avatar') {
  const key = `emp|${JSON.stringify(e.look)}|${e.rarity}|${cls}`;
  if (cache[key]) return cache[key];
  const look = e.look || {};
  const pal = { H: HAIR[look.hair] || HAIR.black, S: SKINS[look.skin] || SKINS.light, E: '#111', M: '#7a2a2a', T: SHIRTS[look.shirt] || SHIRTS.grey };
  let rects = '';
  if (look.species === 'rat') Object.assign(pal, RAT_COLORS);
  (look.species === 'rat' ? RAT.map((r) => [...r]) : faceGrid(look.style)).forEach((row, y) => {
    row.forEach((ch, x) => {
      if (ch !== '.' && pal[ch]) rects += `<rect x="${x}" y="${y}" width="1" height="1" fill="${pal[ch]}"/>`;
    });
  });
  const border = e.rarity === 'legend' ? '<rect x="-1" y="-1" width="14" height="14" fill="none" stroke="#f5c542" stroke-width="1"/>' : '';
  const svg = `<svg class="${cls}" viewBox="-1 -1 14 14" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect x="-1" y="-1" width="14" height="14" fill="${FRAME[e.rarity] || FRAME.common}"/>${rects}${border}</svg>`;
  cache[key] = svg;
  return svg;
}

/** A desk from the front: the back of a monitor, a mug, wood. The monitor glows when somebody is working. */
export function renderDesk(on) {
  const px = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
  return `<svg class="desk-art" viewBox="0 0 24 10" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${
    px(0, 5, 24, 2, '#c48a52')}${px(1, 7, 22, 3, '#7d4c2b')}${px(3, 7, 7, 2, '#94603a')}${
    px(13, 0, 9, 4, '#17111f')}${px(14, 1, 7, 2, on ? '#5fd3ff' : '#33335a')}${px(16, 4, 3, 1, '#17111f')}${on ? px(3, 3, 2, 2, '#fbf6ea') : ''}</svg>`;
}
