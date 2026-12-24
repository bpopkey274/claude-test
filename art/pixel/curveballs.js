// The Curveball pictures, one function per id, drawn with the kit in draw.js. The scenes are in js/content.js and js/ceos.js.
import { room, canvas, suit, head, eye, tiredEye, lanyard, desk, laptop, mug, bill, paper, cardbox, skull, flame, dark, lite, INK, W, H, SKIN, WHITE, RED, NAVY, GOLD, WOOD, CARD, GREEN } from './draw.js';

const GREY = '#8d93a6';
const star = (c, x, y, col = GOLD) => c.poly([x, y - 5, x + 1.6, y - 1.6, x + 5.5, y - 1.6, x + 2.4, y + 0.8, x + 3.6, y + 5, x, y + 2.4, x - 3.6, y + 5, x - 2.4, y + 0.8, x - 5.5, y - 1.6, x - 1.6, y - 1.6], col);
const boardTable = (c, y = 44) => c.layer(() => desk(c, y, 0, W, '#8a4f2e'));

export const curveballs = {
  'curveball:downturn': () => {
    const c = room('#8a9a6a', '#5f6d48', 44);
    c.rect(48, 4, 28, 20, dark('#8a9a6a', 0.2)).rect(50, 6, 24, 16, WHITE).line([52, 8, 58, 11, 61, 10, 66, 16, 72, 20], 2, RED);
    c.layer(() => {
      const F = '#7a4a2a';
      suit(c, 30, 28, 46, '#3a3f58', '#c9a23a');
      c.poly([26, 34, 35, 34, 38, 54, 22, 54], '#565d80').rect(30, 40, 1, 1, GOLD).rect(30, 44, 1, 1, GOLD); // waistcoat
      c.rect(29, 29, 3, 2, '#c9a23a').poly([29, 31, 32, 31, 33, 36, 30.5, 38, 28, 36], '#c9a23a');
      c.oval(18, 7, 5, 5, F).oval(43, 7, 5, 5, F).oval(18, 7, 2, 2, '#c98f6a').oval(43, 7, 2, 2, '#c98f6a').oval(30.5, 16, 15, 12, F);
      c.oval(30.5, 21, 7, 6, '#d9a878').oval(30.5, 18, 3, 2, INK).rect(30, 20, 1, 3, INK).rect(27, 23, 7, 1, INK);
      c.rect(22, 13, 3, 3, INK).rect(36, 13, 3, 3, INK).rect(22, 13, 1, 1, '#ffffff').rect(36, 13, 1, 1, '#ffffff').rect(20, 10, 6, 1, dark(F, 0.5)).rect(35, 10, 6, 1, dark(F, 0.5));
    });
    c.layer(() => desk(c, 45));
    c.layer(() => c.oval(17, 45, 6, 3, '#7a4a2a').oval(44, 45, 6, 3, '#7a4a2a'));
    c.layer(() => c.rect(57, 36, 15, 11, GOLD).rect(59, 38, 11, 7, '#8fc7e8').rect(61, 41, 3, 4, RED).rect(66, 42, 2, 3, GREEN)); // the family photo, moved
    return c.svg();
  },

  'curveball:clone': () => {
    const c = room('#e6b8a2', '#a87868', 45);
    c.layer(() => c.rect(42, 3, 35, 28, WHITE).rect(41, 2, 37, 3, GREY)); c.rect(46, 22, 5, 6, '#3f8fc9').rect(53, 17, 5, 11, '#3f8fc9').rect(60, 12, 5, 16, '#3f8fc9').rect(67, 8, 5, 20, RED);
    c.layer(() => {
      const F = '#f09a3e';
      suit(c, 24, 28, 32, NAVY, RED);
      c.poly([10, 14, 10, 1, 20, 7], F).poly([39, 14, 39, 1, 29, 7], F).poly([12, 9, 12, 5, 16, 8], '#f7c7a8').poly([37, 9, 37, 5, 33, 8], '#f7c7a8');
      c.oval(24.5, 16, 14, 11, F).rect(24, 5, 2, 5, dark(F, 0.3)).rect(20, 6, 1, 4, dark(F, 0.3)).rect(29, 6, 1, 4, dark(F, 0.3));
      c.oval(24.5, 21, 6, 4, WHITE).rect(23, 18, 4, 2, '#e0607a').rect(24, 20, 1, 2, INK).rect(21, 22, 8, 1, INK).rect(20, 21, 1, 1, INK).rect(29, 21, 1, 1, INK);
      c.rect(15, 13, 5, 4, '#bfe05a').rect(17, 13, 1, 4, INK).rect(30, 13, 5, 4, '#bfe05a').rect(32, 13, 1, 4, INK);
      c.rect(9, 19, 5, 1, WHITE).rect(9, 22, 5, 1, WHITE).rect(35, 19, 5, 1, WHITE).rect(35, 22, 5, 1, WHITE);
    });
    c.layer(() => { c.line([37, 42, 46, 40, 50, 34], 6, NAVY).oval(51, 31, 4, 4, '#f09a3e'); }); c.line([54, 29, 63, 21], 1, INK); // pointing at your slide
    return c.svg();
  },

  'curveball:viral': () => {
    const c = canvas('#4a2f7a').poly([0, 0, 14, 0, 40, 46, 6, 46], '#6a3fa0').poly([80, 0, 66, 0, 40, 46, 74, 46], '#6a3fa0');
    c.layer(() => desk(c, 45));
    c.layer(() => {
      c.line([34, 34, 27, 38, 31, 44], 3, WHITE).line([46, 34, 54, 36, 58, 30], 3, WHITE); // legs mid-kick
      c.rect(27, 43, 7, 3, RED).rect(57, 26, 4, 6, RED);
      c.line([27, 20, 18, 14, 20, 6], 3, WHITE).line([53, 20, 62, 23, 66, 16], 3, WHITE);
    });
    c.layer(() => { c.poly([28, 4, 50, 2, 53, 34, 31, 36], '#1e1a2a').poly([30, 7, 49, 5, 51, 30, 33, 32], '#7fe0d4'); });
    eye(c, 34, 14, 0, 5); eye(c, 43, 13, 0, 5); c.line([37, 23, 41, 25, 46, 22], 2, INK).rect(38, 22, 7, 1, INK);
    const heart = (x, y, col) => c.layer(() => c.rect(x, y, 3, 3, col).rect(x + 4, y, 3, 3, col).rect(x, y + 2, 7, 2, col).rect(x + 1, y + 4, 5, 1, col).rect(x + 2, y + 5, 3, 1, col).rect(x + 3, y + 6, 1, 1, col));
    heart(6, 20, '#f07ab0'); heart(68, 5, RED); heart(9, 4, RED); heart(69, 28, '#f07ab0');
    return c.svg();
  },

  'curveball:poach': () => {
    const c = room('#d9c08a', '#9a7a4a', 46);
    c.oval(40, 53, 28, 5, '#ff9a3d');
    c.layer(() => { [18, 30, 42, 54, 64].forEach((x, i) => flame(c, x, 52, i % 2 ? 0.55 : 0.7)); }, { shade: false });
    c.layer(() => { c.rect(24, 24, 32, 12, '#59876a'); head(c, 40, 13, { r: 9, hair: '#2c1c22', mouth: 'flat', eyes: 'tired' }); });
    c.layer(() => { c.oval(40, 27, 30, 4, '#f0b04a'); }); c.oval(22, 27, 3, 1, '#f07a3a').oval(60, 26, 3, 1, '#f07a3a').oval(57, 29, 2, 1, GREEN);
    c.layer(() => laptop(c, 31, 19, 19)); c.layer(() => c.oval(28, 28, 4, 2, SKIN).oval(52, 28, 4, 2, SKIN));
    c.layer(() => { c.poly([9, 29, 71, 29, 67, 46, 13, 46], '#5f6478').rect(8, 28, 64, 3, '#8a90a6').rect(2, 32, 8, 4, '#5f6478').rect(70, 32, 8, 4, '#5f6478'); });
    [[10, 16], [66, 12], [70, 19]].forEach(([x, y]) => c.rect(x, y, 1, 3, WHITE).rect(x + 1, y - 3, 1, 3, WHITE).rect(x, y - 6, 1, 3, WHITE));
    return c.svg();
  },

  'curveball:talent_show': () => {
    const c = canvas('#3a3560').poly([18, 0, 30, 0, 44, 54, 0, 54], '#57508a');
    const cols = ['#f0bf98', '#a86f4a', '#d99a6a', '#7a4a30'];
    const hand = (x, y, i) => c.layer(() => { c.rect(x + 1, y + 7, 5, 30, ['#3f8fc9', RED, GREEN, GOLD, '#a24fc0'][i % 5]).rect(x, y + 2, 7, 7, cols[i % 4]).rect(x, y - 3, 1, 5, cols[i % 4]).rect(x + 2, y - 4, 1, 6, cols[i % 4]).rect(x + 4, y - 4, 1, 6, cols[i % 4]).rect(x + 6, y - 2, 1, 4, cols[i % 4]).rect(x + 7, y + 4, 2, 2, cols[i % 4]); });
    [36, 47, 58, 69].forEach((x, i) => hand(x, 9 + (i % 2) * 3, i)); [31, 42, 53, 64, 75].forEach((x, i) => hand(x, 22 + (i % 2) * 3, i + 1)); [36, 47, 58, 69].forEach((x, i) => hand(x, 36 + (i % 2) * 2, i + 3));
    c.layer(() => { c.rect(16, 20, 3, 31, GREY).oval(17, 51, 10, 2, GREY); });
    c.layer(() => { c.oval(17, 9, 8, 8, '#5a5f72').rect(11, 15, 13, 4, GOLD).rect(14, 19, 7, 6, INK); }); for (let y = 3; y < 14; y += 3) for (let x = 12; x < 23; x += 3) c.set(x, y, '#aab0c4');
    return c.svg();
  },

  'curveball:glassdoor': () => {
    const c = room('#b0a08a', '#7a6a58', 48);
    c.layer(() => c.rect(14, 0, 52, 50, '#6a7084')); c.rect(17, 0, 46, 48, '#a8dbe6').poly([17, 30, 47, 0, 57, 0, 17, 40], '#c6ebf2').rect(39, 0, 2, 48, '#6a7084');
    c.layer(() => c.rect(35, 20, 2, 12, GOLD).rect(43, 20, 2, 12, GOLD));
    [[24, 9, 1], [33, 12, 0], [50, 8, 0], [58, 17, 1], [25, 24, 0], [53, 25, 1], [22, 38, 1], [33, 40, 0], [49, 40, 0], [58, 36, 1]].forEach(([x, y, t]) => c.layer(() => { c.rect(x - 6, y - 6, 13, 12, t ? WHITE : '#ffe08a'); star(c, x, y, t ? RED : '#e07a1f'); }, { shade: false }));
    c.layer(() => { c.rect(2, 30, 8, 3, '#8a5a34').rect(1, 33, 10, 16, '#c96a3a'); c.oval(6, 24, 6, 8, GREEN); });
    return c.svg();
  },

  'curveball:regulator': () => {
    const c = canvas('#a87a5a'); c.rect(0, 46, W, 8, '#7a5038');
    c.layer(() => c.rect(5, 2, 70, 41, WHITE)); c.rect(8, 5, 64, 35, '#8fc7e8').oval(20, 12, 7, 3, WHITE).oval(26, 10, 5, 3, WHITE);
    c.layer(() => c.line([60, 36, 77, 53], 7, '#7a3a2a'));
    c.layer(() => { c.oval(40, 23, 22, 20, GOLD); }); c.oval(40, 23, 18, 16.5, '#d9f0f5');
    c.layer(() => c.oval(40, 23, 16, 10, '#ffffff'), { shade: false }); c.oval(40, 23, 8, 8, '#5a9a5a').oval(40, 23, 5, 5, INK).rect(36, 18, 3, 3, '#ffffff');
    c.line([25, 21, 29, 23], 1, '#e08a8a').line([54, 26, 51, 24], 1, '#e08a8a').line([28, 11, 40, 8, 52, 11], 2, '#6a4a34');
    c.layer(() => c.rect(4, 41, 72, 4, WHITE)); c.layer(() => { c.rect(10, 34, 7, 7, '#c96a3a'); c.oval(13, 30, 4, 4, GREEN); });
    return c.svg();
  },

  'curveball:union': () => {
    const c = canvas('#9ac4d4').rect(0, 42, W, 12, '#7a7a84').rect(0, 42, W, 1, '#5a5a66');
    const lift = (x, y, col, sign) => {
      c.layer(() => { c.rect(x + 6, y - 21, 1, 22, WOOD); }); c.layer(() => { c.rect(x - 4, y - 29, 21, 12, WHITE); sign(x, y - 23); }, { shade: false });
      c.layer(() => { c.rect(x, y, 18, 10, col).rect(x + 2, y - 9, 11, 1, col).rect(x + 2, y - 9, 1, 9, col).rect(x + 12, y - 9, 1, 9, col).rect(x + 19, y - 11, 2, 21, GREY).rect(x + 21, y + 8, 7, 2, GREY); });
      eye(c, x + 9, y + 2, 0, 3); eye(c, x + 13, y + 2, 0, 3); c.rect(x + 8, y + 1, 4, 1, INK).rect(x + 13, y + 1, 4, 1, INK).rect(x + 10, y + 7, 6, 1, INK);
      c.layer(() => c.oval(x + 3, y + 11, 3, 3, '#3a3a46').oval(x + 14, y + 11, 3, 3, '#3a3a46'));
    };
    lift(28, 29, '#e88a2f', (x, y) => { c.rect(x + 1, y - 3, 2, 6, RED).rect(x + 4, y - 3, 2, 6, RED).rect(x + 7, y - 3, 2, 6, RED).rect(x + 1, y + 1, 9, 2, RED); });
    lift(3, 38, GOLD, (x, y) => c.text(x + 1, y - 2, 'NO', RED)); lift(52, 38, GOLD, (x, y) => c.text(x - 2, y - 2, 'REST', INK));
    return c.svg();
  },

  'curveball:whale': () => {
    const c = room('#e0d0b0', '#a8906a', 48);
    c.layer(() => c.rect(0, 0, 9, 54, '#b89a70').rect(71, 0, 9, 54, '#b89a70').rect(0, 0, W, 4, '#b89a70'));
    c.layer(() => {
      const B = '#4a7fb8';
      c.poly([9, 14, 20, 6, 60, 6, 71, 14, 71, 46, 60, 52, 20, 52, 9, 46], B).poly([9, 31, 71, 31, 71, 46, 60, 52, 20, 52, 9, 46], '#d9e6ef');
      c.rect(9, 30, 62, 1, INK);
    });
    for (let i = 0; i < 6; i++) c.line([15 + i * 10, 36, 16 + i * 10, 48], 1, '#a9bfd0');
    eye(c, 17, 19, 0, 6); eye(c, 57, 19, 0, 6); c.rect(17, 18, 6, 2, '#3a6494').rect(57, 18, 6, 2, '#3a6494');
    c.layer(() => c.rect(36, 32, 8, 4, RED).poly([38, 36, 42, 36, 46, 47, 40, 53, 34, 47], RED));
    c.layer(() => { c.rect(24, 1, 32, 6, WHITE).text(29, 2, 'ROOM 2', INK); }, { shade: false });
    c.line([9, 9, 4, 13, 6, 18, 2, 22], 1, INK).line([71, 7, 75, 12, 73, 16, 78, 21], 1, INK).line([71, 40, 76, 43, 75, 48], 1, INK);
    c.layer(() => { c.poly([1, 44, 8, 40, 10, 43, 4, 50], GREY).rect(1, 50, 9, 2, GREY); }); // a chair, flattened
    return c.svg();
  },

  'curveball:breach': () => {
    const c = room('#4a5270', '#343a54', 44);
    c.layer(() => { c.rect(9, 2, 30, 46, '#2b2e40'); });
    for (let i = 0; i < 5; i++) c.rect(12, 5 + i * 8, 24, 6, '#454a66').rect(14, 7 + i * 8, 2, 2, i === 2 ? RED : '#5fe07a').rect(18, 7 + i * 8, 2, 2, GOLD).rect(24, 7 + i * 8, 10, 1, INK).rect(24, 9 + i * 8, 10, 1, INK);
    c.layer(() => { c.poly([38, 21, 48, 21, 54, 26, 55, 37, 50, 37, 49, 29, 38, 27], '#5ad0e8'); }, { line: '#1f6a8a' });
    c.rect(41, 23, 6, 1, WHITE).rect(51, 28, 1, 6, WHITE);
    c.layer(() => { c.oval(53, 38, 17, 3, '#5ad0e8'); c.poly([36, 38, 70, 38, 66, 54, 40, 54], '#b8bece').oval(53, 38, 17, 3, '#e0e4ee').oval(53, 38, 14, 2, '#5ad0e8'); });
    c.layer(() => c.rect(41, 43, 24, 8, WHITE).text(43, 45, 'CLOUD', '#2f5f9a'), { shade: false });
    [[60, 29], [46, 32], [64, 34]].forEach(([x, y]) => c.rect(x, y, 2, 3, '#5ad0e8'));
    c.oval(24, 51, 12, 2, '#5ad0e8');
    return c.svg();
  },

  'curveball:activist': () => {
    const c = room('#5a6a8a', '#8a3a4a', 40);
    c.layer(() => c.rect(4, 4, 15, 12, GOLD).rect(6, 6, 11, 8, '#a8c4a0'));
    c.oval(42, 52, 32, 4, '#6fc4e0');
    c.layer(() => {
      const S = '#7a93ab';
      c.poly([30, 12, 36, 0, 46, 8], S); // fin
      suit(c, 42, 30, 40, '#2f3550', GOLD);
      c.poly([20, 17, 30, 8, 52, 7, 60, 14, 60, 26, 52, 33, 32, 33, 24, 28], S).poly([22, 20, 60, 20, 60, 26, 52, 33, 32, 33, 24, 28], WHITE);
      c.poly([22, 21, 55, 21, 50, 28, 30, 28], '#7a2230'); for (let i = 0; i < 8; i++) c.poly([23 + i * 4, 21, 27 + i * 4, 21, 25 + i * 4, 25], '#ffffff');
      c.rect(29, 14, 4, 3, INK).rect(30, 14, 1, 1, '#ffffff').rect(47, 14, 4, 3, INK).rect(48, 14, 1, 1, '#ffffff').line([27, 11, 33, 13], 1, INK).line([53, 11, 47, 13], 1, INK);
    });
    c.layer(() => { c.line([61, 42, 70, 36], 6, '#2f3550').oval(71, 34, 3, 3, '#7a93ab'); }); c.layer(() => paper(c, 66, 17, 13, 16), { shade: false }); // he has notes
    [[15, 30], [17, 40], [64, 47], [13, 47], [56, 36]].forEach(([x, y]) => c.rect(x, y, 2, 3, '#6fc4e0').rect(x, y - 1, 1, 1, '#6fc4e0'));
    return c.svg();
  },

  'curveball:celebrity': () => {
    const c = canvas('#a83a5a').poly([0, 0, 16, 0, 34, 54, 10, 54], '#c4557a').poly([80, 0, 64, 0, 46, 54, 70, 54], '#c4557a');
    c.layer(() => star(c, 10, 9)); c.layer(() => star(c, 70, 9));
    c.layer(() => { suit(c, 40, 29, 36, '#e8e4f0', '#2b2540'); head(c, 40, 18, { r: 10, hair: '#e8b84a', eyes: 'shades', mouth: 'smile' }); c.oval(40, 7, 11, 5, '#e8b84a').rect(29, 8, 4, 18, '#e8b84a').rect(48, 8, 4, 18, '#e8b84a'); });
    c.layer(() => { c.rect(14, 37, 52, 14, '#d8dbe6'); }); // upside down: the space bar is on top, the cable hangs from below
    c.rect(27, 39, 26, 2, WHITE); for (let y = 0; y < 3; y++) for (let x = 0; x < 12; x++) c.rect(16 + x * 4, 42 + y * 3, 3, 2, (x + y) % 7 ? '#8a90a6' : RED);
    c.line([40, 51, 40, 54], 2, INK);
    c.layer(() => c.rect(10, 40, 7, 7, SKIN).rect(64, 40, 7, 7, SKIN));
    return c.svg();
  },

  'curveball:nft': () => {
    const c = room('#e8e0d4', '#b8a890', 47);
    c.layer(() => c.rect(5, 2, 42, 43, GOLD)); c.rect(9, 6, 34, 35, '#5ab0a8');
    c.layer(() => {
      const M = '#8a5a3a'; const F = '#e8bf94';
      c.rect(15, 33, 23, 8, '#f07ab0'); c.oval(14, 20, 4, 5, M).oval(38, 20, 4, 5, M).oval(14, 20, 2, 3, F).oval(38, 20, 2, 3, F).oval(26, 19, 11, 11, M).oval(22, 18, 5, 5, F).oval(30, 18, 5, 5, F).oval(26, 26, 8, 6, F);
      c.rect(20, 17, 4, 4, '#ffffff').rect(28, 17, 4, 4, '#ffffff').rect(22, 18, 2, 3, INK).rect(28, 18, 2, 3, INK).rect(20, 17, 4, 2, dark(F, 0.2)).rect(28, 17, 4, 2, dark(F, 0.2)); // bored
      c.rect(25, 23, 1, 1, INK).rect(27, 23, 1, 1, INK).rect(22, 28, 9, 1, INK);
      c.rect(17, 9, 19, 3, RED).poly([19, 9, 34, 9, 27, 5], RED);
    });
    c.layer(() => { c.poly([52, 12, 58, 5, 76, 5, 76, 45, 52, 45], WHITE).rect(57, 10, 2, 2, INK); }, { shade: false }); c.line([47, 16, 52, 14, 57, 11], 1, INK);
    ['$4M', '$90K', '$600', '$12'].forEach((t, i) => c.text(56, 14 + i * 6, t, '#8a8498').line([54, 16 + i * 6, 74, 16 + i * 6], 1, RED));
    c.text(60, 39, '$4', INK);
    return c.svg();
  },

  'curveball:metaverse': () => {
    const c = canvas('#2a1f4a').rect(0, 40, W, 14, '#3a2a6a'); for (let i = 0; i < 9; i++) c.line([i * 10, 40, (i - 4) * 18 + 40, 54], 1, '#8a4ad0'); c.rect(0, 40, W, 1, '#c86af0').rect(0, 45, W, 1, '#8a4ad0').rect(0, 51, W, 1, '#8a4ad0');
    c.layer(() => { suit(c, 21, 27, 30, NAVY, RED); head(c, 21, 16, { r: 9, mouth: 'smile', eyes: 'none' }); c.rect(11, 11, 21, 8, '#e8eaf2').rect(14, 13, 16, 4, '#5af0e0'); });
    c.layer(() => { // the plant, equally pleased to meet him
      const G = '#4fae5a';
      c.poly([57, 40, 74, 40, 72, 54, 59, 54], '#d06a3a').rect(55, 37, 21, 4, '#e0804a');
      c.line([65, 38, 65, 14], 2, dark(G, 0.3)); c.poly([65, 22, 52, 10, 56, 24], G).poly([66, 22, 79, 9, 75, 24], G).poly([65, 16, 60, 1, 70, 1], G).poly([65, 32, 76, 27, 72, 35], G);
    });
    c.layer(() => c.line([32, 36, 42, 35], 6, NAVY)); c.layer(() => c.poly([64, 34, 54, 28, 45, 31, 44, 36, 54, 38], '#4fae5a')); c.layer(() => c.rect(42, 31, 6, 7, SKIN));
    return c.svg();
  },

  'curveball:supply': () => {
    const c = canvas('#d9905a').rect(0, 40, W, 14, '#3f7fa0').rect(0, 40, W, 1, '#8fd0e0').rect(6, 45, 14, 1, '#8fd0e0').rect(50, 48, 18, 1, '#8fd0e0');
    const link = (x, y, w, h) => c.layer(() => { c.rect(x + 2, y, w - 4, 4, GREY).rect(x + 2, y + h - 4, w - 4, 4, GREY).rect(x, y + 2, 4, h - 4, GREY).rect(x + w - 4, y + 2, 4, h - 4, GREY); });
    const side = (x, y, w) => c.layer(() => c.rect(x, y, w, 4, lite(GREY, 0.3)));
    link(-9, 12, 22, 18); side(7, 19, 13); link(14, 12, 20, 18); side(28, 19, 9); link(63, 12, 22, 18); side(58, 19, 11);
    c.layer(() => c.rect(39, 7, 17, 11, WHITE).text(42, 10, 'BRB', RED), { shade: false }); // where the link should be
    c.rect(47, 4, 1, 3, INK).rect(38, 20, 1, 3, INK).rect(56, 20, 1, 3, INK).rect(43, 21, 2, 1, INK).rect(49, 21, 2, 1, INK);
    c.layer(() => { c.oval(43, 50, 12, 3, '#f07ab0'); }); c.layer(() => { c.rect(37, 39, 14, 3, GREY).rect(37, 46, 14, 3, GREY).rect(35, 41, 3, 6, GREY).rect(50, 41, 3, 6, GREY); }); // on vacation
    c.rect(38, 43, 5, 2, INK).rect(45, 43, 5, 2, INK).rect(43, 43, 2, 1, INK);
    c.layer(() => c.rect(58, 30, 1, 18, WHITE).poly([48, 33, 58, 26, 69, 33], RED));
    return c.svg();
  },

  'curveball:grant': () => {
    const c = canvas('#8fb8d9').rect(0, 45, W, 9, '#6a9a5a');
    c.layer(() => { c.rect(0, 14, 13, 9, RED).rect(13, 11, 5, 15, GOLD).rect(18, 13, 7, 11, GOLD); });
    c.poly([25, 14, 80, 0, 80, 34, 25, 23], '#b8dcc0');
    [[28, 14], [39, 9], [37, 19], [50, 3], [51, 15], [64, 1], [66, 9]].forEach(([x, y]) => c.layer(() => bill(c, x, y, 12, 7)));
    c.layer(() => { c.rect(54, 26, 2, 20, WOOD).rect(51, 45, 4, 2, WOOD); }); c.layer(() => { bill(c, 45, 18, 12, 7); bill(c, 55, 17, 12, 7); }); c.layer(() => c.poly([37, 21, 73, 21, 68, 29, 60, 32, 50, 32, 42, 29], '#a24fc0')); // umbrella, the useful way up
    c.line([49, 22, 51, 31], 1, INK).line([61, 22, 59, 31], 1, INK);
    c.layer(() => { suit(c, 66, 45, 20, '#54617a', GOLD); head(c, 66, 38, { r: 6, mouth: 'smile', hair: '#8a3a2a' }); });
    c.layer(() => c.oval(56, 45, 3, 3, SKIN));
    c.layer(() => { bill(c, 6, 43, 13, 7); bill(c, 21, 46, 13, 7); });
    return c.svg();
  },

  'curveball:rto': () => {
    const c = canvas('#f0c48a').rect(0, 45, W, 9, '#8a8a78').rect(0, 45, W, 1, '#6a6a5a');
    c.layer(() => { c.rect(3, 2, 30, 47, '#7a86a8').rect(1, 1, 34, 4, '#9aa6c4'); });
    for (let y = 0; y < 2; y++) for (let x = 0; x < 4; x++) c.rect(6 + x * 7, 24 + y * 6, 4, 4, '#ffe08a');
    c.rect(8, 9, 8, 7, '#ffffff').rect(21, 9, 8, 7, '#ffffff').rect(12, 11, 4, 5, INK).rect(25, 11, 4, 5, INK).line([7, 6, 16, 9], 2, INK).line([30, 6, 21, 9], 2, INK);
    c.rect(10, 37, 17, 12, INK).rect(11, 37, 15, 2, '#ffffff').poly([11, 39, 26, 39, 24, 49, 13, 49], '#7a2230'); // the entrance
    c.layer(() => { // the sofa
      c.rect(43, 27, 33, 12, '#d0554a').rect(41, 33, 37, 13, '#e0695a').rect(40, 30, 6, 16, '#d0554a').rect(73, 30, 6, 16, '#d0554a').rect(43, 46, 3, 3, INK).rect(73, 46, 3, 3, INK);
    });
    c.layer(() => { c.rect(53, 28, 15, 11, '#6a8fd0'); head(c, 60, 21, { r: 6, mouth: 'open', hair: '#5b3a26' }); c.rect(50, 37, 21, 6, '#a9b4d9'); }); c.layer(() => laptop(c, 57, 31, 11));
    c.layer(() => { c.line([33, 20, 41, 14, 47, 28], 4, '#7a86a8').line([33, 32, 38, 34, 42, 37], 4, '#7a86a8'); c.oval(47, 29, 4, 3, WHITE).oval(43, 38, 4, 3, WHITE); });
    return c.svg();
  },

  'curveball:rat': () => {
    const c = room('#6a7f6a', '#4a5a4a', 44);
    c.layer(() => c.rect(3, 4, 22, 14, GREY)); for (let i = 0; i < 4; i++) c.rect(5, 6 + i * 3, 18, 1, INK); // the vent
    c.layer(() => {
      const F = '#9a8f98';
      c.line([62, 52, 72, 46, 70, 36, 77, 30], 3, '#e0a0a8');
      suit(c, 43, 30, 38, NAVY, RED);
      c.oval(29, 9, 8, 8, F).oval(58, 9, 8, 8, F).oval(29, 9, 5, 5, '#e6a7b0').oval(58, 9, 5, 5, '#e6a7b0');
      c.oval(43.5, 17, 13, 11, F).poly([33, 20, 54, 20, 47, 33, 40, 33], F).oval(43.5, 30, 3, 2, '#e0607a');
      c.rect(42, 32, 2, 3, '#ffffff').rect(44, 32, 2, 3, '#f0ead8');
      c.rect(35, 15, 4, 4, INK).rect(48, 15, 4, 4, INK).rect(36, 15, 1, 1, '#ffffff').rect(49, 15, 1, 1, '#ffffff').line([33, 12, 38, 14], 1, INK).line([54, 12, 49, 14], 1, INK);
      c.line([39, 28, 28, 26], 1, WHITE).line([39, 30, 28, 32], 1, WHITE).line([48, 28, 59, 26], 1, WHITE).line([48, 30, 59, 32], 1, WHITE);
    });
    c.layer(() => c.rect(52, 42, 9, 7, WHITE).rect(53, 43, 3, 4, '#9a8f98').rect(57, 44, 3, 1, INK).rect(57, 46, 3, 1, INK), { shade: false }); // he has a badge
    return c.svg();
  },

  'curveball:elephant': () => {
    const c = room('#c9a0a0', '#8a6468', 44);
    c.layer(() => c.rect(55, 3, 21, 15, WHITE)); c.rect(58, 6, 11, 1, GREY).rect(58, 9, 15, 1, GREY).rect(58, 12, 8, 1, GREY);
    c.layer(() => {
      const E = '#8a94a8';
      suit(c, 35, 30, 52, '#4a5a4a', GOLD);
      c.oval(13, 17, 12, 14, E).oval(57, 17, 12, 14, E).oval(12, 17, 8, 10, '#d9a8b0').oval(58, 17, 8, 10, '#d9a8b0');
      c.oval(35, 14, 15, 13, E); c.line([35, 20, 35, 30, 33, 40, 26, 45], 9, E).rect(27, 25, 3, 8, WHITE).rect(41, 25, 3, 8, WHITE);
      eye(c, 26, 12, 0, 4); eye(c, 41, 12, 0, 4); c.rect(25, 10, 6, 1, dark(E, 0.5)).rect(40, 10, 6, 1, dark(E, 0.5));
    });
    for (let i = 0; i < 4; i++) c.rect(32, 25 + i * 4, 6, 1, dark('#8a94a8', 0.35));
    c.layer(() => { c.rect(48, 33, 17, 19, CARD).rect(50, 35, 13, 16, WHITE).rect(53, 32, 7, 3, GREY); }); for (let i = 0; i < 5; i++) c.rect(52, 38 + i * 2, 9 - (i % 3) * 2, 1, INK);
    c.layer(() => c.oval(65, 45, 5, 4, '#8a94a8')); boardTable(c, 51);
    return c.svg();
  },

  'curveball:cow': () => {
    const c = room('#7a5a8a', '#543c64', 40);
    c.layer(() => { c.rect(3, 4, 17, 13, GOLD).rect(5, 6, 13, 9, '#a8d0b0'); });
    c.layer(() => { // seen from the side, looking at us
      c.rect(38, 30, 5, 13, WHITE).rect(48, 30, 5, 13, WHITE).rect(64, 30, 5, 13, WHITE).rect(38, 41, 5, 3, INK).rect(48, 41, 5, 3, INK).rect(64, 41, 5, 3, INK);
      c.oval(54, 24, 19, 10, WHITE).line([72, 20, 77, 26, 76, 34], 1, WHITE).rect(75, 34, 3, 4, INK).oval(59, 34, 5, 3, '#f2a0b0');
      c.oval(52, 20, 6, 5, INK).oval(66, 26, 5, 5, INK);
    });
    c.layer(() => {
      c.poly([20, 7, 17, 0, 23, 4], '#e8dcb8').poly([38, 7, 41, 0, 35, 4], '#e8dcb8').oval(14, 11, 5, 3, INK).oval(44, 11, 5, 3, WHITE);
      c.oval(29, 14, 11, 11, WHITE).oval(24, 9, 5, 5, INK).oval(29, 23, 9, 5, '#f2a0b0').rect(25, 22, 2, 2, '#a85a6a').rect(32, 22, 2, 2, '#a85a6a').rect(26, 26, 7, 1, '#a85a6a');
      eye(c, 22, 12, 0, 4); eye(c, 32, 12, 0, 4); c.rect(22, 11, 4, 1, '#c06ad0').rect(32, 11, 4, 1, '#c06ad0');
    });
    c.layer(() => { for (let i = 0; i < 7; i++) c.oval(20 + i * 3.2, 29 + Math.round(Math.sin((i / 6) * Math.PI) * 4), 1.5, 1.5, '#ffffff'); });
    [[4, 47], [20, 47], [36, 47], [52, 47], [67, 47], [12, 41], [28, 42], [44, 42], [60, 42]].forEach(([x, y]) => c.layer(() => bill(c, x, y, 15, 8)));
    return c.svg();
  },

  'curveball:ducks': () => {
    const c = room('#8fc0b0', '#c9a878', 34);
    c.layer(() => c.rect(58, 2, 20, 36, WOOD).rect(61, 5, 14, 11, '#cfeaf0')); c.rect(61, 22, 2, 3, GOLD).text(62, 8, 'CEO', INK);
    const ties = [RED, '#3f6fd0', GREEN, '#a24fc0', '#2b2540', '#e07a1f'];
    for (let i = 0; i < 6; i++) {
      const x = 5 + i * 9.4; const y = 20 + i * 2.4;
      c.layer(() => {
        const s = 1 + i * 0.05;
        c.rect(x + 3, y + 21, 2, 4, '#f0902f').rect(x + 8, y + 21, 2, 4, '#f0902f').rect(x + 2, y + 24, 4, 1, '#f0902f').rect(x + 7, y + 24, 4, 1, '#f0902f');
        c.oval(x + 6, y + 16, 6 * s, 7, '#ffe36a').oval(x + 6, y + 4, 5 * s, 5, '#ffe36a').rect(x + 3, y + 6, 7, 2, '#f0902f').rect(x + 4, y + 2, 2, 2, INK).rect(x + 8, y + 2, 2, 2, INK);
        c.rect(x + 5, y + 10, 3, 2, ties[i]).rect(x + 5, y + 12, 3, 6, ties[i]);
      });
    }
    return c.svg();
  },

  'curveball:scandal': () => {
    const c = room('#8a7a9a', '#5a4a68', 46);
    c.layer(() => c.rect(16, 0, 48, 50, '#7a4a2e')); c.rect(20, 3, 40, 45, '#1c1426').rect(20, 6, 40, 1, GREY);
    c.layer(() => c.poly([16, 0, 4, 5, 4, 54, 16, 49], '#a0643c').poly([64, 0, 76, 5, 76, 54, 64, 49], '#a0643c')); c.rect(6, 26, 2, 4, GOLD).rect(72, 26, 2, 4, GOLD);
    const bones = (x, y, s) => c.layer(() => { const B = '#f3efdf'; c.rect(x - 1, y + 9, 3, 45, B); for (let i = 0; i < 3; i++) c.rect(x - 7 * s, y + 15 + i * 4, 15 * s, 2, B); c.line([x - 8 * s, y + 15, x - 11 * s, y + 26], 2, B).line([x + 8 * s, y + 15, x + 11 * s, y + 26], 2, B); skull(c, x, y, s); });
    bones(28, 13, 0.8); bones(52, 13, 0.8); lanyard(c, 28, 24, 7, GREEN); lanyard(c, 52, 24, 7, '#3f8fc9');
    bones(40, 21, 1); lanyard(c, 40, 34, 8, RED);
    c.layer(() => { c.rect(53, 46, 3, 8, GREY).oval(54, 44, 3, 3, INK); c.rect(24, 48, 3, 6, GREY).oval(25, 46, 3, 3, INK); }); // microphones for the spokesperson
    return c.svg();
  },

  // ---------------------------------------------------------------- the CEOs' own
  'curveball:pk_demo': () => {
    const c = canvas('#2a2140').poly([28, 0, 52, 0, 72, 44, 8, 44], '#54407a').rect(0, 42, W, 12, '#8a5a34').rect(0, 42, W, 1, '#c98a4e');
    c.layer(() => c.poly([0, 0, 13, 0, 9, 22, 11, 46, 0, 46], '#a82f4a').poly([80, 0, 67, 0, 71, 22, 69, 46, 80, 46], '#a82f4a')); c.rect(4, 0, 1, 45, '#7a1f38').rect(75, 0, 1, 45, '#7a1f38');
    c.layer(() => { c.rect(18, 12, 44, 34, CARD); c.poly([18, 12, 10, 5, 34, 5, 40, 12], lite(CARD, 0.25)).poly([62, 12, 70, 5, 46, 5, 40, 12], lite(CARD, 0.15)); });
    c.layer(() => { c.line([23, 17, 56, 16, 57, 35, 24, 36, 23, 17], 1, INK); }, { line: null, shade: false }); // drawn in marker, not very straight
    c.line([28, 21, 38, 21], 1, INK).line([28, 24, 34, 24], 1, INK).line([28, 32, 33, 28, 37, 30, 44, 23], 1, INK).line([41, 23, 44, 23, 44, 26], 1, INK).oval(50, 28, 3, 3, INK).oval(50, 28, 2, 2, CARD).rect(49, 41, 5, 1, INK).rect(27, 41, 2, 2, RED).rect(31, 41, 2, 2, INK);
    c.layer(() => c.rect(54, 38, 11, 4, WHITE).rect(56, 40, 7, 1, RED), { shade: false });
    return c.svg();
  },

  'curveball:pk_mag': () => {
    const c = room('#d9a0b8', '#a87088', 48);
    c.layer(() => c.poly([17, 1, 64, 1, 64, 53, 17, 53], WHITE)); c.rect(19, 3, 43, 48, '#4a7fb8').text(22, 5, 'GENIUS', GOLD, 1).text(47, 5, '??', WHITE).rect(20, 12, 41, 1, WHITE);
    c.layer(() => c.oval(40, 16, 10, 3, GOLD).oval(40, 16, 7, 1, '#4a7fb8'), { shade: false });
    c.layer(() => { c.poly([32, 34, 49, 34, 58, 41, 59, 51, 22, 51, 23, 41], INK).rect(35, 32, 11, 5, '#2b2540'); head(c, 40, 26, { r: 7, hair: '#e2b34a', mouth: 'flat', eyes: 'none' }); c.rect(36, 24, 3, 3, '#ffffff').rect(42, 24, 3, 3, '#ffffff').rect(37, 24, 2, 1, INK).rect(43, 24, 2, 1, INK); });
    c.rect(20, 38, 9, 1, WHITE).rect(20, 41, 7, 1, WHITE).rect(52, 26, 8, 1, WHITE).rect(52, 29, 6, 1, WHITE).rect(51, 45, 9, 5, WHITE).rect(53, 46, 1, 3, INK).rect(55, 46, 1, 3, INK).rect(57, 46, 1, 3, INK);
    return c.svg();
  },

  'curveball:em_vp': () => {
    const c = room('#5f7a9a', '#445a74', 42);
    c.layer(() => c.rect(52, 4, 24, 41, '#e8e0d0')); c.rect(55, 7, 18, 37, '#a8e0f0').rect(55, 32, 18, 12, '#7fc45a').oval(66, 14, 4, 4, GOLD); // outside
    c.layer(() => c.poly([52, 6, 44, 10, 44, 52, 52, 45], WOOD)); c.rect(46, 28, 2, 3, GOLD);
    c.layer(() => { // a hand from above, holding the leash
      c.poly([0, 0, 17, 0, 19, 8, 0, 12], '#4a2f6a').rect(16, 3, 11, 10, SKIN).rect(17, 1, 4, 11, WHITE); });
    c.rect(21, 6, 6, 1, dark(SKIN)).rect(21, 9, 6, 1, dark(SKIN)); c.line([24, 13, 21, 24, 25, 32, 31, 36], 2, RED);
    c.layer(() => { c.rect(27, 40, 13, 9, '#8a5a34').rect(28, 49, 4, 5, '#3a3348').rect(35, 49, 4, 5, '#3a3348'); c.poly([31, 38, 37, 38, 34, 47], WHITE).rect(33, 39, 2, 6, '#3f8fc9'); c.oval(34, 30, 8, 8, SKIN).oval(34, 26, 8, 5, '#2c1c22', (x, y) => y < 27).rect(37, 29, 3, 3, '#ffffff').rect(39, 30, 1, 2, INK).rect(32, 29, 3, 3, '#ffffff').rect(34, 30, 1, 2, INK).rect(36, 34, 4, 1, INK); c.rect(29, 37, 11, 2, RED).rect(33, 39, 2, 2, GOLD); });
    return c.svg();
  },

  'curveball:em_pet': () => {
    const c = room('#4a5a4a', '#364436', 42);
    const gadget = (x, y, col) => c.layer(() => c.rect(x, y, 11, 8, '#d8dbe6').rect(x + 2, y + 2, 5, 4, col).rect(x + 8, y + 2, 2, 2, RED));
    [[2, 46], [14, 47], [26, 46], [38, 47], [50, 46], [62, 46], [71, 47], [8, 39], [20, 39], [32, 38], [44, 38], [56, 39], [67, 40]].forEach(([x, y], i) => gadget(x, y, ['#7fb8a0', '#4a5a6a', '#c9a84a'][i % 3]));
    c.layer(() => {
      const D = '#5aa86a';
      c.poly([44, 22, 56, 4, 62, 12, 70, 8, 68, 26], '#8a4a7a'); // folded wing
      c.oval(50, 30, 21, 12, D).line([68, 34, 77, 38, 72, 43, 60, 42], 4, D);
      for (let i = 0; i < 4; i++) c.poly([34 + i * 5, 22 - (i > 0 ? 2 : 0), 37 + i * 5, 15, 40 + i * 5, 21], GOLD);
      c.oval(22, 31, 14, 9, D).oval(13, 34, 9, 6, D).poly([26, 23, 32, 13, 34, 25], '#e8dcb8').poly([20, 23, 24, 14, 27, 23], '#e8dcb8');
      c.rect(17, 29, 7, 1, INK).rect(18, 30, 5, 1, dark(D, 0.4)).rect(7, 32, 2, 1, INK).rect(7, 37, 14, 1, INK).poly([6, 39, 18, 39, 11, 46], WHITE).rect(14, 26, 8, 2, WHITE); // old: brows and a beard
    });
    c.text(6, 17, 'Z', WHITE, 2).text(17, 9, 'Z', '#c8d8c8').text(24, 3, 'Z', '#a8b8a8');
    return c.svg();
  },

  'curveball:em_board': () => {
    const c = canvas('#c9b490'); for (let y = 0; y < H; y += 6) { c.rect(0, y, W, 1, '#a8906a'); for (let x = (y / 6) % 2 ? 0 : 6; x < W; x += 12) c.rect(x, y, 1, 6, '#a8906a'); }
    c.layer(() => c.rect(13, 1, 54, 52, WHITE)); c.rect(15, 3, 50, 36, '#4a6fc0').poly([40, 24, 15, 3, 27, 3], '#6a8fd8').poly([40, 24, 53, 3, 65, 3], '#6a8fd8').poly([40, 24, 65, 26, 65, 38], '#6a8fd8').poly([40, 24, 15, 26, 15, 38], '#6a8fd8').rect(15, 39, 50, 12, RED);
    c.text(21, 41, 'CHAIR', WHITE, 2);
    c.layer(() => { const L = '#5a3040'; c.rect(29, 5, 22, 20, L).rect(27, 7, 26, 16, L).rect(25, 24, 30, 6, lite(L, 0.15)).rect(21, 19, 5, 9, L).rect(54, 19, 5, 9, L).rect(38, 30, 4, 5, GREY).rect(29, 35, 22, 2, GREY); });
    [[33, 9], [46, 9], [33, 18], [46, 18]].forEach(([x, y]) => c.rect(x, y, 1, 1, '#c98a9a'));
    eye(c, 34, 11, 0, 4); eye(c, 42, 11, 0, 4); c.rect(36, 18, 9, 1, WHITE).rect(35, 17, 1, 1, WHITE).rect(45, 17, 1, 1, WHITE);
    c.layer(() => { c.poly([48, 25, 46, 34, 50, 32, 53, 34, 52, 25], GOLD); c.oval(50, 22, 5, 5, RED).oval(50, 22, 2.5, 2.5, WHITE); });
    return c.svg();
  },

  'curveball:tk_grudge': () => {
    const c = canvas('#6ab0d9').oval(12, 48, 14, 6, WHITE).oval(30, 53, 14, 5, WHITE).oval(66, 50, 12, 5, WHITE);
    c.layer(() => { flame(c, 8, 38, 1); }, { shade: false }); c.poly([2, 30, 14, 32, 14, 41, 0, 44], '#ff7a2f').poly([6, 33, 14, 34, 14, 39, 6, 40], '#ffd84a');
    c.layer(() => { c.poly([13, 30, 44, 30, 57, 36.5, 44, 43, 13, 43], WHITE).poly([44, 30, 57, 36.5, 44, 43], RED).poly([13, 30, 9, 23, 22, 30], RED).poly([13, 43, 9, 50, 22, 43], RED); });
    c.layer(() => { c.rect(21, 23, 13, 10, '#7a4fc0').rect(25, 32, 6, 8, SKIN).rect(26, 38, 7, 3, '#ffffff'); c.oval(27, 13, 11, 10, SKIN).rect(27, 0, 2, 4, '#8a5a34').rect(24, 2, 7, 2, '#8a5a34'); c.line([20, 9, 25, 12], 2, '#8a5a34').line([35, 9, 30, 12], 2, '#8a5a34'); c.rect(21, 12, 3, 3, INK).rect(31, 12, 3, 3, INK).rect(23, 18, 9, 3, '#7a2230').rect(25, 18, 2, 1, '#ffffff').rect(17, 15, 3, 2, '#e88a7a').rect(35, 15, 3, 2, '#e88a7a'); });
    c.layer(() => { c.line([33, 26, 41, 21, 44, 14], 4, '#7a4fc0').rect(41, 7, 7, 7, SKIN); }); c.rect(43, 9, 1, 3, dark(SKIN)).rect(45, 9, 1, 3, dark(SKIN));
    c.layer(() => c.rect(56, 6, 22, 26, WHITE), { shade: false }); c.text(59, 8, 'NEWS', INK).rect(58, 14, 18, 1, INK).rect(58, 16, 9, 8, GREY).oval(62, 20, 3, 3, SKIN).rect(69, 17, 7, 1, GREY).rect(69, 19, 6, 1, GREY).rect(69, 21, 7, 1, GREY).rect(58, 26, 18, 1, GREY).rect(58, 28, 14, 1, GREY);
    c.layer(() => c.rect(76, 21, 4, 5, SKIN).rect(54, 21, 4, 5, SKIN));
    return c.svg();
  },

  'curveball:tk_buy': () => {
    const c = canvas('#1f2650').rect(0, 46, W, 8, '#3a3f60'); [[6, 6], [20, 12], [34, 5], [74, 26], [10, 26], [48, 9]].forEach(([x, y]) => c.set(x, y, WHITE));
    c.layer(() => c.oval(66, 11, 9, 9, '#f6eec0')); c.oval(62, 8, 2, 2, '#d8cf9a').oval(69, 14, 2, 1, '#d8cf9a');
    c.layer(() => { const B = '#4fb0ea'; c.oval(39, 25, 13, 11, B).oval(34, 13, 9, 8, B).poly([48, 24, 63, 14, 60, 30], B).poly([26, 11, 17, 15, 26, 17], GOLD).poly([31, 6, 34, 0, 38, 6], B).oval(41, 26, 7, 5, dark(B, 0.2)); eye(c, 28, 10, 0, 4); c.rect(28, 9, 5, 1, INK); });
    c.layer(() => { // the cart
      c.line([75, 20, 68, 20, 60, 42, 25, 42], 2, '#d8dbe6').line([64, 27, 17, 27, 23, 39, 62, 39], 2, '#d8dbe6'); for (let i = 0; i < 6; i++) c.line([24 + i * 7, 28, 27 + i * 6.2, 39], 1, '#d8dbe6'); c.line([19, 33, 62, 33], 1, '#d8dbe6').rect(73, 18, 5, 4, RED);
      c.oval(30, 47, 3, 3, GREY).oval(57, 47, 3, 3, GREY);
    });
    c.layer(() => { c.line([48, 27, 50, 31], 1, WHITE).rect(45, 31, 13, 7, WHITE).text(47, 32, 'NEW', RED); }, { shade: false });
    return c.svg();
  },

  'curveball:tk_bio': () => {
    const c = room('#8a6a4a', '#5f4630', 45);
    c.rect(0, 3, W, 2, '#5f4630'); [4, 9, 15, 62, 68, 73].forEach((x, i) => c.rect(x, 5, 4, 14, ['#a83a3a', '#3f7f5f', '#3f5fa0'][i % 3])); c.rect(0, 19, W, 2, '#5f4630');
    c.layer(() => { // spine up, covers open like jaws
      c.poly([17, 6, 58, 3, 61, 23, 20, 27], '#c93a4a').poly([20, 27, 61, 23, 60, 26, 22, 30], WHITE);
      c.poly([18, 50, 60, 50, 62, 41, 20, 38], '#c93a4a').poly([20, 38, 62, 41, 60, 37, 22, 34], WHITE); c.rect(13, 7, 7, 43, '#a02a3a');
    });
    c.poly([21, 30, 60, 26, 60, 37, 22, 34], '#5a1424'); for (let i = 0; i < 8; i++) c.poly([24 + i * 4.5, 29.5 - i * 0.45, 28 + i * 4.5, 29.2 - i * 0.45, 26 + i * 4.5, 32.5 - i * 0.4], '#ffffff');
    c.layer(() => c.poly([30, 34, 52, 35, 58, 40, 46, 40], '#f07a8a'), { line: null });
    eye(c, 31, 10, 0, 7); eye(c, 45, 9, 0, 7); c.line([29, 8, 38, 9], 1, INK).line([53, 7, 45, 8], 1, INK).rect(24, 20, 30, 2, GOLD).rect(26, 45, 26, 2, GOLD);
    c.line([66, 28, 73, 24], 2, WHITE).line([67, 33, 76, 33], 2, WHITE).line([66, 38, 73, 42], 2, WHITE);
    return c.svg();
  },

  'curveball:pa_tour': () => {
    const c = canvas('#8fc4e0').rect(0, 14, W, 18, '#6a7a9a').rect(0, 32, W, 22, '#5fa050').poly([40, 54, 80, 38, 80, 54], '#c9905a');
    for (let y = 0; y < 3; y++) for (let x = 0; x < 20; x++) c.rect(x * 4 + (y % 2) * 2, 16 + y * 5, 3, 3, [SKIN, '#a86f4a', RED, GOLD, '#d8dbe6'][(x * 3 + y * 7) % 5]);
    c.layer(() => {
      c.poly([8, 54, 6, 24, 14, 20, 21, 32, 27, 32, 35, 20, 43, 24, 41, 54], '#2a1f3a').poly([12, 26, 20, 34, 18, 54, 12, 54], '#b0304a').poly([37, 26, 29, 34, 31, 54, 37, 54], '#b0304a');
      suit(c, 24, 31, 22, '#1c1626', '#b0304a'); head(c, 24, 18, { r: 9, skin: '#e4e6ee', hair: '#1c1626', mouth: 'sad' }); c.poly([22, 9, 27, 9, 24.5, 14], '#1c1626').rect(21, 23, 1, 2, '#ffffff').rect(27, 23, 1, 2, '#ffffff');
    });
    c.layer(() => c.line([34, 38, 58, 31], 5, '#1c1626').rect(57, 28, 6, 6, '#e4e6ee')); // at arm's length
    c.layer(() => { c.oval(69, 28, 9, 4, '#e8b870').oval(69, 25, 10, 3, '#c9483a').line([61, 24, 64, 26, 67, 24, 70, 26, 73, 24, 76, 25], 1, GOLD); });
    return c.svg();
  },

  'curveball:pa_rand': () => {
    const c = room('#5a4a5a', '#3f3340', 46); c.rect(3, 0, 8, 46, '#6f5d70').rect(69, 0, 8, 46, '#6f5d70').rect(5, 0, 1, 46, '#85728a').rect(71, 0, 1, 46, '#85728a');
    c.layer(() => c.rect(20, 48, 40, 6, '#b8bcc8').rect(24, 45, 32, 3, '#d0d4de'));
    c.layer(() => {
      const M = '#dfe3ea';
      c.line([32, 32, 22, 26, 22, 15], 5, M).line([48, 32, 58, 26, 58, 15], 5, M).rect(31, 30, 19, 16, M).poly([31, 36, 50, 31, 50, 46, 31, 46], '#c2c8d4').line([32, 40, 49, 34], 1, '#9aa2b4').line([34, 45, 49, 39], 1, '#9aa2b4');
      c.oval(40, 23, 7, 7, M).rect(38, 28, 5, 4, M); for (let i = 0; i < 5; i++) c.oval(34 + i * 3, 17 + (i % 2), 2, 2, '#c2c8d4');
      c.rect(36, 22, 3, 1, '#7a8296').rect(42, 22, 3, 1, '#7a8296').rect(40, 23, 1, 3, '#9aa2b4').rect(38, 28, 5, 1, '#7a8296');
    });
    c.layer(() => { c.rect(15, 2, 50, 13, '#c98a2f').rect(15, 12, 50, 3, WHITE); }); c.rect(17, 13, 46, 1, '#c8bfa8').text(27, 5, 'PART 1', INK); // very heavy
    c.layer(() => c.rect(19, 13, 6, 4, '#dfe3ea').rect(56, 13, 6, 4, '#dfe3ea'));
    c.rect(33, 25, 1, 3, '#8fd0f0').rect(48, 22, 1, 3, '#8fd0f0');
    return c.svg();
  },
};
