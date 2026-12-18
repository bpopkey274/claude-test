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
