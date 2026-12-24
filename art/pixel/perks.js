// The Perk pictures, one function per id, drawn with the kit in draw.js. The scene each one shows is in js/perks.js.
import { room, canvas, suit, head, eye, tiredEye, lanyard, desk, laptop, mug, steam, bill, paper, cardbox, skull, flame, dark, lite, INK, W, H, SKIN, WHITE, RED, NAVY, GOLD, WOOD, CARD, GREEN } from './draw.js';

const GREY = '#8d93a6';
const windows = (c, col, n = 3) => { for (let i = 0; i < n; i++) c.rect(6 + i * 26, 5, 16, 14, col).rect(13 + i * 26, 5, 1, 14, dark(col)); };

export const perks = {
  'perk:scapegoat': () => {
    const c = room('#4c7f86');
    c.rect(58, 6, 18, 36, dark('#4c7f86', 0.25)).rect(60, 8, 14, 34, '#d9e7d0'); // the way out
    c.layer(() => {
      suit(c, 34, 29, 32, '#5a4a7d', RED);
      c.poly([26, 9, 21, 2, 17, 2, 19, 8, 25, 14], '#c9a86a').poly([42, 9, 47, 2, 51, 2, 49, 8, 43, 14], '#c9a86a'); // horns
      c.poly([24, 14, 12, 14, 14, 19, 24, 19], '#d8d2c6').poly([44, 14, 56, 14, 54, 19, 44, 19], '#d8d2c6'); // ears
      c.oval(34, 15, 10, 9, '#f2eee4').poly([27, 18, 42, 18, 39, 30, 30, 30], '#f2eee4');
      c.poly([32, 30, 38, 30, 35, 37], '#cfc8b8'); // beard
      c.rect(26, 13, 5, 4, GOLD).rect(27, 14, 3, 2, INK).rect(38, 13, 5, 4, GOLD).rect(39, 14, 3, 2, INK);
      c.rect(31, 25, 2, 1, INK).rect(36, 25, 2, 1, INK).rect(32, 28, 5, 1, '#8a7466');
    });
    c.layer(() => { // the box of desk things
      c.rect(29, 32, 3, 6, GREEN).oval(30, 31, 5, 3, GREEN).rect(42, 31, 8, 7, WHITE).rect(43, 32, 6, 5, '#8fc7e8').rect(20, 34, 3, 4, RED);
    });
    c.layer(() => cardbox(c, 15, 38, 40, 16));
    c.layer(() => { c.rect(12, 43, 6, 5, '#f2eee4').rect(52, 43, 6, 5, '#f2eee4'); });
    return c.svg();
  },

  'perk:severance': () => {
    const c = room('#d98a52', '#8a4a3a', 38);
    c.rect(0, 38, W, 3, '#5c5f70');
    for (let i = 0; i < 9; i++) c.rect(i * 9 + 1, 39, 7, 1, '#7d8194');
    c.layer(() => { // legs and shoes, sticking out sideways
      c.rect(50, 17, 17, 6, '#3c4468').rect(50, 27, 17, 6, '#3c4468').rect(65, 17, 3, 6, WHITE).rect(65, 27, 3, 6, WHITE);
      c.poly([68, 11, 73, 11, 75, 17, 75, 24, 68, 24], '#2c1c22').poly([68, 25, 73, 23, 75, 27, 75, 34, 68, 34], '#2c1c22');
    });
    c.layer(() => { cardbox(c, 8, 7, 44, 31); c.rect(8, 20, 44, 3, lite(CARD, 0.45)); });
    c.layer(() => c.rect(12, 26, 15, 9, WHITE).rect(14, 28, 9, 1, INK).rect(14, 30, 11, 1, INK).rect(14, 32, 6, 1, INK), { shade: false });
    c.poly([42, 25, 47, 30, 37, 30], RED).rect(41, 30, 3, 4, RED); // this way up
    return c.svg();
  },

  'perk:openfloor': () => {
    const c = room('#7fb0a4', '#c9b48e', 25);
    windows(c, '#cfeaf0');
    c.layer(() => { c.rect(2, 21, 18, 3, lite(WOOD)).rect(3, 24, 2, 9, WOOD).rect(17, 24, 2, 9, WOOD).rect(7, 13, 9, 7, GREY).rect(10, 20, 3, 1, INK); });
    c.layer(() => { c.rect(62, 21, 18, 3, lite(WOOD)).rect(63, 24, 2, 9, WOOD).rect(77, 24, 2, 9, WOOD).rect(66, 13, 9, 7, GREY).rect(69, 20, 3, 1, INK); });
    c.layer(() => c.poly([27, 32, 55, 32, 62, 50, 20, 50], '#0e0a14'), { shade: false });
    c.poly([28, 33, 54, 33, 56, 38, 26, 38], '#4a3a34');
    c.layer(() => c.poly([55, 31, 63, 49, 77, 40, 68, 24], WOOD)); // the open door
    c.rect(66, 34, 4, 2, GOLD);
    [29, 45].forEach((x) => { c.layer(() => c.rect(x, 45, 8, 7, SKIN)); c.rect(x + 2, 48, 1, 4, INK).rect(x + 5, 48, 1, 4, INK); }); // still holding on
    c.layer(() => { paper(c, 28, 17, 8, 9); }); c.layer(() => { paper(c, 45, 13, 8, 9); });
    return c.svg();
  },

  'perk:skeletoncrew': () => {
    const c = room('#5a5f9e');
    c.rect(4, 5, 17, 26, '#474b80').rect(6, 8, 13, 2, '#8f95cc').rect(6, 13, 9, 2, '#8f95cc').rect(6, 18, 12, 2, '#8f95cc');
    c.layer(() => {
      const B = '#f3efdf';
      c.rect(38, 27, 4, 27, B);
      for (let i = 0; i < 4; i++) c.rect(29 - (i > 2 ? -2 : 0), 32 + i * 5, 22 - (i > 2 ? 4 : 0), 3, B);
      c.line([26, 31, 53, 31], 3, B).line([26, 32, 17, 43, 24, 52], 3, B).line([53, 32, 65, 26, 63, 14], 3, B); // arms, one waving
      c.oval(63, 12, 3, 3, B).rect(59, 6, 2, 5, B).rect(62, 5, 2, 5, B).rect(65, 6, 2, 5, B);
      skull(c, 40, 14, 1.2);
    });
    lanyard(c, 40, 30, 10, RED);
    c.rect(38, 44, 5, 1, RED);
    return c.svg();
  },

  'perk:badpress': () => {
    const c = canvas('#f0964a').rect(0, 0, W, 10, '#c9573f').rect(0, 10, W, 8, '#de7743').rect(0, 47, W, 7, '#4a3340');
    c.layer(() => { c.rect(44, 14, 32, 34, '#5a5468'); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) c.rect(47 + x * 7, 18 + y * 8, 4, 5, (x + y) % 3 ? '#ffd84a' : '#2b2433'); });
    c.layer(() => { flame(c, 50, 13, 1); flame(c, 61, 12, 1.15); flame(c, 71, 14, 0.9); flame(c, 57, 34, 0.6); flame(c, 73, 39, 0.7); }, { shade: false });
    c.oval(46, 3, 5, 3, '#5a4450').oval(55, 1, 6, 3, '#5a4450').oval(72, 3, 5, 3, '#5a4450');
    c.layer(() => { suit(c, 23, 28, 32, NAVY, RED); head(c, 23, 18, { r: 9, hair: '#e2b34a', mouth: 'smile' }); });
    c.layer(() => { c.line([37, 50, 45, 45], 6, NAVY).rect(43, 38, 10, 9, SKIN).rect(44, 30, 4, 9, SKIN); for (let i = 0; i < 3; i++) c.rect(48, 40 + i * 2, 5, 1, dark(SKIN, 0.3)); });
    return c.svg();
  },

  'perk:shredder': () => {
    const c = room('#6d3f4a', '#4a2a35', 36);
    c.layer(() => c.rect(6, 4, 16, 12, GOLD).rect(8, 6, 12, 8, '#7fa8c9').rect(58, 4, 16, 12, GOLD).rect(60, 6, 12, 8, '#7fa8c9'));
    c.layer(() => { paper(c, 32, 1, 17, 14); }, { shade: false });
    c.layer(() => { c.rect(24, 12, 33, 28, '#3f4454').rect(22, 10, 37, 7, '#5a6076').rect(27, 13, 27, 2, INK); });
    c.rect(52, 20, 3, 3, '#5fe07a');
    eye(c, 30, 20, 0, 5); eye(c, 43, 20, 0, 5);
    c.rect(30, 20, 5, 1, '#3f4454').rect(43, 20, 5, 1, '#3f4454').rect(35, 28, 9, 1, INK);
    c.layer(() => desk(c, 42, 0, W, '#8a4f2e'));
    c.layer(() => { for (let i = 0; i < 9; i++) c.line([23 + i * 4, 40, 22 + i * 4 + (i % 2 ? 2 : -1), 49 + (i % 3)], 1, WHITE); }, { shade: false, line: false });
    c.layer(() => c.rect(37, 31, 7, 3, RED).poly([39, 34, 42, 34, 45, 43, 40.5, 48, 36, 43], RED));
    c.layer(() => mug(c, 65, 37)); c.layer(() => paper(c, 5, 44, 11, 5));
    return c.svg();
  },

  'perk:hats': () => {
    const c = room('#8fb8c9', '#5d7a8a', 48);
    c.layer(() => { suit(c, 40, 50, 36, '#7a6a5a', '#4a8a5a'); head(c, 40, 42, { r: 7, eyes: 'tired', mouth: 'flat', bald: true }); });
    // nine hats, bottom to top, leaning a little
    const hat = (x, y, w, crown, tall, col, band) => c.layer(() => { c.rect(x - w / 2, y, w, 2, col).rect(x - crown / 2, y - tall, crown, tall, col); if (band) c.rect(x - crown / 2, y - 1, crown, 1, band); });
    hat(40, 34, 24, 16, 3, '#d63c35', GOLD); // fire marshal
    hat(41, 30, 18, 14, 2, '#f2c53d'); // hard hat
    hat(39, 26, 26, 12, 2, '#8a5a34', INK); // cowboy
    hat(42, 22, 16, 12, 2, '#3c66b8'); // cap
    hat(40, 18, 22, 12, 2, '#3f7f4f', GOLD); // ranger
    hat(38, 14, 14, 12, 2, '#f07ab0'); // party planning
    c.layer(() => c.poly([26, 11, 39, 8, 53, 11, 39, 13], '#2f2a45')); c.rect(51, 11, 1, 5, GOLD); // training
    c.layer(() => c.rect(34, 5, 12, 4, '#ffffff').oval(36, 5, 3, 2, '#ffffff').oval(44, 5, 3, 2, '#ffffff')); // catering
    hat(40, 2, 13, 7, 3, '#3a3348', RED); // chairman
    c.layer(() => { cardbox(c, 58, 40, 20, 14); }); c.layer(() => c.poly([62, 40, 67, 27, 72, 40], '#a24fc0').rect(66, 25, 3, 3, GOLD));
    return c.svg();
  },

  'perk:lonewolf': () => {
    const c = room('#2f3b66', '#222a4d');
    c.layer(() => c.oval(64, 12, 8, 8, '#f6eec0')); c.rect(61, 9, 3, 2, '#d8cf9a').rect(66, 13, 3, 3, '#d8cf9a');
    c.layer(() => {
      suit(c, 33, 28, 36, '#6b4d3a', '#3f8f6a');
      const F = '#8b93a8';
      c.poly([21, 17, 21, 1, 31, 10], F).poly([46, 17, 46, 1, 36, 10], F).poly([23, 12, 23, 6, 27, 10], '#e6a7a7').poly([44, 12, 44, 6, 40, 10], '#e6a7a7');
      c.oval(33.5, 17, 12, 10, F).poly([18, 17, 25, 15, 24, 27], F).poly([49, 17, 42, 15, 43, 27], F);
      c.oval(33.5, 23, 7, 6, '#e8e6e2');
      c.rect(26, 14, 5, 3, GOLD).rect(28, 14, 2, 3, INK).rect(37, 14, 5, 3, GOLD).rect(38, 14, 2, 3, INK).rect(25, 13, 6, 1, INK).rect(37, 13, 6, 1, INK);
      c.rect(31, 19, 6, 3, INK).rect(33, 22, 1, 3, INK).rect(29, 25, 10, 1, INK).rect(30, 26, 1, 2, '#ffffff').rect(37, 26, 1, 2, '#ffffff');
    });
    c.layer(() => desk(c, 46));
    c.layer(() => laptop(c, 38, 34, 19));
    c.layer(() => c.oval(32, 45, 4, 2, '#8b93a8').oval(62, 45, 4, 2, '#8b93a8'));
    c.layer(() => mug(c, 6, 38, '#c94a4a'));
    return c.svg();
  },

  'perk:tenx': () => {
    const c = room('#c7a6d6', '#8a6aa0', 46);
    const S = '#3f8fc9';
    c.layer(() => { // knees and elbows, spilling out from under the desk
      c.poly([14, 20, 66, 20, 79, 30, 79, 54, 1, 54, 1, 30], S);
      c.poly([1, 34, 14, 26, 22, 54, 1, 54], dark(S, 0.12)).poly([79, 34, 66, 26, 58, 54, 79, 54], dark(S, 0.12));
    });
    c.layer(() => {
      c.oval(40, 37, 18, 14, SKIN).oval(40, 30, 19, 13, '#6b3a24', (x, y) => y < 28 || (y < 35 && Math.abs(x - 40) > 15));
      c.rect(27, 33, 11, 9, '#ffffff').rect(42, 33, 11, 9, '#ffffff').rect(32, 34, 4, 4, INK).rect(43, 34, 4, 4, INK);
      [27, 42].forEach((x) => c.rect(x - 1, 32, 13, 1, INK).rect(x - 1, 42, 13, 1, INK).rect(x - 1, 32, 1, 11, INK).rect(x + 11, 32, 1, 11, INK)); c.rect(38, 36, 3, 1, INK);
      c.rect(34, 47, 12, 1, '#8a4a3a');
    });
    c.layer(() => { c.rect(9, 17, 62, 4, lite(WOOD)).rect(11, 21, 4, 33, WOOD).rect(65, 21, 4, 33, WOOD); });
    c.layer(() => laptop(c, 30, 4, 18));
    c.layer(() => c.line([73, 40, 76, 24, 68, 12, 56, 14], 7, S)); c.layer(() => c.oval(53, 14, 5, 3, SKIN)); // the arm that still reaches
    c.layer(() => mug(c, 14, 9, RED));
    return c.svg();
  },

  'perk:burning': () => {
    const c = room('#3a2f5e', '#2a2145', 44);
    c.oval(38, 24, 24, 21, '#4d3c72').oval(38, 22, 15, 14, '#6a4c78');
    c.layer(() => { flame(c, 38, 9, 0.85); }, { shade: false });
    c.layer(() => {
      const X = '#f4e6c2';
      c.rect(28, 10, 21, 33, X).oval(38, 10, 10, 2, X).rect(28, 10, 3, 14, WHITE).rect(47, 10, 3, 19, WHITE).rect(26, 18, 3, 9, WHITE);
      c.line([28, 31, 18, 36, 14, 30], 3, X).line([49, 31, 58, 33], 3, X);
    });
    tiredEye(c, 31, 17, '#c9b48e'); tiredEye(c, 41, 17, '#c9b48e');
    c.rect(35, 25, 7, 1, INK).rect(34, 26, 1, 1, INK).rect(42, 26, 1, 1, INK);
    c.layer(() => c.rect(36, 29, 5, 3, RED).poly([37, 32, 40, 32, 42, 38, 38.5, 42, 35, 38], RED));
    c.layer(() => { c.poly([32, 43, 45, 43, 42, 52, 38.5, 53, 35, 52], '#ff7a2f').poly([35, 43, 42, 43, 38.5, 50], '#ffd84a'); }, { shade: false });
    c.layer(() => mug(c, 58, 28, '#5fb3c9')); steam(c, 60, 25);
    c.layer(() => c.oval(39, 53, 13, 1, '#f4e6c2'));
    return c.svg();
  },

  'perk:hamster': () => {
    const c = room('#7a9a5c', '#54703f', 45);
    c.layer(() => { c.oval(29, 25, 24, 23, '#c3c8d6'); }); c.oval(29, 25, 21, 20, '#5f7d48');
    for (let a = 0; a < 12; a++) { const t = (a / 12) * Math.PI * 2; c.line([29 + Math.cos(t) * 21, 25 + Math.sin(t) * 20, 29 + Math.cos(t) * 24, 25 + Math.sin(t) * 23], 1, INK); }
    const ham = (x, y, col) => c.layer(() => {
      c.oval(x, y, 7, 6, col).oval(x + 5, y - 3, 5, 5, col).oval(x + 3, y - 8, 2, 2, col).oval(x + 8, y - 8, 1.5, 2, col).oval(x + 7, y - 1, 3, 2, WHITE);
      c.rect(x + 7, y - 5, 2, 2, INK).rect(x + 10, y - 2, 1, 1, '#d0554a').rect(x - 5, y + 5, 4, 2, '#e6a7a7').rect(x + 3, y + 6, 4, 2, '#e6a7a7');
      c.rect(x + 2, y + 1, 5, 1, '#2fa7c9').rect(x + 3, y + 2, 4, 4, '#ffffff').rect(x + 3, y + 2, 4, 1, '#2fa7c9');
    });
    ham(17, 21, '#f0d9a8'); ham(37, 19, '#c98a4e'); ham(27, 35, '#e8a45c');
    c.layer(() => { c.poly([26, 47, 32, 47, 38, 54, 20, 54], GREY); });
    c.layer(() => { c.rect(60, 8, 17, 42, '#454a60'); for (let i = 0; i < 5; i++) c.rect(62, 11 + i * 8, 13, 5, '#2b2e40').rect(64, 13 + i * 8, 2, 1, i % 2 ? '#5fe07a' : GOLD).rect(68, 13 + i * 8, 5, 1, '#5fe07a'); });
    c.line([53, 25, 57, 27, 56, 34, 60, 36], 1, INK).line([53, 26, 56, 28, 55, 35, 60, 37], 1, GOLD);
    return c.svg();
  },

  'perk:nappods': () => {
    const c = room('#4f4a72', '#38345a', 42);
    c.layer(() => c.poly([44, 1, 66, 1, 74, 12, 66, 40, 46, 40, 38, 12], '#5a3440')); // lid, leaning behind
    c.layer(() => c.oval(56, 15, 7, 7, '#7fd4e0'), { shade: false }); c.rect(53, 12, 7, 2, WHITE).rect(53, 15, 5, 2, WHITE).rect(53, 18, 7, 2, WHITE);
    c.layer(() => c.poly([4, 25, 12, 18, 60, 22, 74, 30, 74, 48, 62, 53, 10, 53, 4, 46], '#7a4452'));
    c.layer(() => c.poly([8, 27, 14, 22, 58, 26, 69, 32, 60, 37, 13, 37], '#b8304a'), { shade: false });
    c.poly([10, 28, 14, 24, 57, 28, 64, 32, 58, 34, 14, 34], '#d64a62');
    c.layer(() => c.oval(19, 28, 9, 5, WHITE)); c.rect(14, 27, 9, 1, '#cfc8d8');
    c.layer(() => c.rect(48, 42, 13, 7, '#d8dbe6').rect(50, 44, 9, 3, INK).rect(51, 45, 7, 1, '#5aa0ff'), { shade: false }); // USB port
    c.line([61, 46, 68, 47, 72, 53], 1, WHITE);
    c.text(24, 12, 'Z', WHITE, 2).text(33, 8, 'Z', '#a9a4cc');
    return c.svg();
  },

  'perk:extra_ap': () => {
    const c = room('#e0b25c', '#a87a3a', 46);
    c.layer(() => {
      const S = '#7a4fa8';
      [[-1, 34, 13, 25, 10, 14], [-1, 38, 12, 38, 7, 32], [-1, 43, 16, 50, 9, 50]].forEach(([, y, x2, y2, x3, y3]) => { c.line([30, y, x2 + 2, y2, x3 + 1, y3], 4, S).line([50, y, 78 - x2, y2, 79 - x3, y3], 4, S); });
      suit(c, 40, 28, 28, S, GOLD);
      head(c, 40, 17, { r: 9, hair: '#8a2f3a', mouth: 'flat' });
      c.oval(40, 4, 4, 3, '#8a2f3a');
    });
    const cols = ['#e0394a', '#3f8fc9', '#59b86a', '#2b2e40', '#fbf6ea', '#f07ab0'];
    [[11, 10], [8, 27], [10, 46], [68, 10], [72, 27], [70, 46]].forEach(([x, y], i) => {
      c.layer(() => c.rect(x - 3, y - 5, 8, 11, cols[i]).rect(x - 2, y - 3, 6, 6, i === 4 ? '#8fc7e8' : '#d9f0f5'));
      c.layer(() => c.rect(x - 1, y + 3, 5, 3, SKIN), { line: false });
    });
    return c.svg();
  },

  'perk:bigger_hand': () => {
    const c = canvas('#2f6b4f').oval(40, 27, 36, 22, '#3a7d5d');
    const card = (x, y, dx, suitCol, n) => c.layer(() => { c.poly([x + dx, y, x + 13 + dx, y + (dx < 0 ? -2 : 2), x + 13, y + 22, x, y + 20], WHITE); c.text(x + dx + 3, y + 3, n, suitCol); });
    card(12, 7, -5, RED, 'A'); card(23, 3, -3, INK, 'K'); card(34, 1, 0, RED, '7'); card(45, 3, 3, INK, 'Q'); card(56, 7, 5, RED, '9');
    c.layer(() => {
      c.poly([22, 32, 58, 32, 54, 47, 50, 54, 30, 54, 26, 47], SKIN);
      [[17, 23], [23, 19], [29, 17], [35, 16], [41, 17], [47, 19]].forEach(([x, y]) => c.rect(x + 3, y + 4, 5, 18, SKIN));
      c.line([57, 40, 65, 32, 67, 27], 5, SKIN);
    });
    [25, 31, 37, 43, 49].forEach((x) => c.rect(x, 24, 1, 14, INK));
    [[21, 27], [27, 23], [33, 21], [39, 20], [45, 21], [51, 23]].forEach(([x, y]) => c.rect(x, y + 1, 2, 2, lite(SKIN, 0.6)));
    c.layer(() => c.rect(28, 49, 25, 5, NAVY).rect(30, 47, 21, 2, WHITE));
    return c.svg();
  },

  'perk:prfirm': () => {
    const c = canvas('#8fc7d9').rect(0, 32, W, 22, '#7fb35c').rect(0, 32, W, 1, '#5f8f45');
    const rep = (x, y, skin, hair) => { // a reporter with a wool coat
      c.layer(() => { c.rect(x - 4, y + 7, 2, 5, INK).rect(x + 3, y + 7, 2, 5, INK).oval(x, y + 3, 7, 5, WHITE).oval(x - 4, y, 3, 3, WHITE).oval(x + 4, y, 3, 3, WHITE); c.oval(x, y - 4, 4, 4, skin).rect(x - 4, y - 8, 9, 3, hair).rect(x - 2, y - 4, 1, 2, INK).rect(x + 2, y - 4, 1, 2, INK); });
      c.layer(() => c.rect(x + 5, y - 4, 3, 4, '#3a3348').rect(x + 6, y, 1, 4, GREY));
    };
    rep(51, 21, '#a86f4a', '#2c1c22'); rep(68, 20, SKIN, '#d9a440'); rep(59, 34, SKIN, '#8a3a2a'); rep(72, 41, '#a86f4a', '#5a5a6a'); rep(47, 45, SKIN, '#2c1c22');
    c.layer(() => {
      suit(c, 21, 31, 30, '#2f4a8a', GOLD);
      c.oval(20, 18, 12, 11, '#f4efe4').oval(10, 20, 4, 8, '#5a5560').oval(30, 20, 4, 8, '#5a5560').oval(20, 9, 9, 4, '#5a5560').rect(18, 9, 5, 9, '#f4efe4');
      c.oval(20, 24, 6, 4, WHITE).rect(18, 21, 5, 3, INK).rect(20, 24, 1, 2, INK).rect(17, 26, 7, 1, INK).rect(18, 27, 4, 3, '#f07a8a');
      eye(c, 13, 15, 0, 4); eye(c, 23, 15, 0, 4);
    });
    return c.svg();
  },

  'perk:fixer': () => {
    const c = room('#4a5a5a', '#8a9a94', 24);
    c.rect(0, 38, W, 1, '#76867f').rect(14, 25, 1, 29, '#76867f').rect(40, 25, 1, 29, '#76867f');
    c.layer(() => { // the outline on the floor
      const f = '#a3b1ab';
      c.oval(9, 33, 5, 5, f).poly([12, 34, 18, 31, 34, 37, 32, 47, 14, 42], f).line([17, 34, 24, 28, 30, 29], 4, f).line([16, 42, 10, 49], 4, f).line([32, 39, 45, 37], 5, f).line([31, 45, 40, 51], 5, f);
    }, { line: '#ffffff', shade: false });
    c.layer(() => { c.line([49, 17, 38, 46], 2, GOLD); for (let i = 0; i < 6; i++) c.line([38, 44, 30 + i * 3, 52], 2, i % 2 ? '#d8dbe6' : WHITE); });
    c.layer(() => { suit(c, 62, 25, 30, '#48688a', null); c.rect(66, 36, 7, 4, WHITE).rect(67, 37, 5, 1, RED); head(c, 62, 15, { r: 8, hair: '#3a3348', eyes: 'shades', mouth: 'flat' }); c.rect(53, 5, 19, 4, '#48688a').rect(49, 8, 9, 2, '#2f4a66'); });
    c.layer(() => { c.line([53, 36, 46, 32, 46, 27], 5, '#48688a').oval(46, 25, 3, 3, SKIN); });
    c.layer(() => c.rect(4, 10, 16, 13, GOLD).rect(6, 8, 12, 2, '#7fb8d9'));
    return c.svg();
  },

  'perk:mulligan': () => {
    const c = room('#e8c4a0', '#b88a68', 44);
    c.layer(() => { c.rect(27, 1, 27, 17, WHITE).rect(30, 4, 14, 2, RED); c.line([31, 9, 38, 12, 43, 11, 50, 16], 1, RED); }, { shade: false }); // the old plan: down
    c.layer(() => { c.rect(19, 17, 43, 14, '#4a5068').rect(17, 15, 47, 6, '#646b88').rect(24, 17, 33, 2, INK); });
    c.rect(56, 24, 3, 3, '#5fe07a').rect(23, 25, 13, 2, '#363b50');
    c.layer(() => { c.rect(27, 31, 27, 19, WHITE).rect(30, 34, 14, 2, GREEN); c.line([31, 46, 37, 42, 42, 43, 50, 37], 1, GREEN); }, { shade: false }); // the new plan: up
    c.line([47, 37, 50, 37], 1, GREEN).line([50, 37, 50, 40], 1, GREEN);
    c.layer(() => c.poly([66, 40, 72, 40, 72, 14, 76, 14, 69.5, 5, 63, 14, 67, 14, 67, 40], '#d0803a'));
    c.layer(() => c.poly([8, 5, 13, 5, 13, 30, 17, 30, 10.5, 40, 4, 30, 8, 30], '#d0803a'));
    return c.svg();
  },

  'perk:kombucha': () => {
    const c = room('#c98a5a', '#7a4a34', 44);
    c.layer(() => { c.rect(10, 17, 9, 37, GREY).rect(10, 17, 28, 7, GREY).rect(31, 24, 6, 4, GREY).rect(22, 13, 5, 4, GREY).rect(21, 1, 7, 13, GREEN); });
    c.rect(23, 4, 3, 2, WHITE);
    c.rect(32, 29, 4, 7, '#9ad14a');
    c.layer(() => { c.poly([28, 32, 66, 32, 62, 53, 32, 53], '#d9f0f5'); });
    c.poly([30, 36, 64, 36, 61, 52, 33, 52], '#8fc43f');
    c.oval(36, 35, 5, 2, WHITE).oval(46, 34, 6, 2, WHITE).oval(57, 35, 6, 2, WHITE);
    c.layer(() => { c.oval(47, 44, 11, 5, '#c97f3a').line([38, 46, 35, 51], 2, '#c97f3a').line([44, 48, 43, 51], 2, '#c97f3a').line([51, 48, 53, 51], 2, '#c97f3a'); }, { line: '#4f7a1f' });
    eye(c, 41, 41, 0, 4); eye(c, 49, 41, 0, 4); c.rect(44, 47, 6, 1, INK);
    [[34, 40], [60, 41], [57, 49], [37, 38], [62, 38]].forEach(([x, y]) => c.rect(x, y, 2, 2, '#d8f08a'));
    c.layer(() => c.rect(54, 6, 21, 13, WHITE).text(57, 10, 'LIVE', RED), { shade: false });
    return c.svg();
  },

  'perk:synergy': () => {
    const c = room('#4fa38f', '#35766a', 46);
    c.layer(() => {
      c.poly([22, 26, 58, 26, 64, 32, 64, 54, 16, 54, 16, 32], '#54617a');
      c.poly([24, 26, 32, 26, 28, 38], WHITE).poly([48, 26, 56, 26, 52, 38], WHITE);
      c.poly([27, 27, 29, 27, 31, 36, 28, 40, 25, 36], RED).poly([51, 27, 53, 27, 55, 36, 52, 40, 49, 36], GOLD);
      head(c, 27, 16, { r: 9, mouth: 'smile', hair: '#3a2a1e' }); head(c, 53, 16, { r: 9, mouth: 'smile', hair: '#3a2a1e' });
    });
    c.layer(() => c.line([17, 36, 19, 49, 34, 47], 6, '#54617a').line([63, 36, 61, 49, 46, 47], 6, '#54617a'));
    c.layer(() => { c.rect(33, 44, 3, 7, WHITE).rect(45, 44, 3, 7, WHITE).rect(35, 44, 11, 7, SKIN).rect(38, 42, 5, 3, SKIN); });
    c.rect(38, 47, 6, 1, dark(SKIN, 0.4)).rect(38, 49, 6, 1, dark(SKIN, 0.4));
    return c.svg();
  },

  'perk:hypeman': () => {
    const c = canvas('#7a3aa0').poly([40, 27, 80, 0, 80, 14], '#9a55c0').poly([40, 27, 80, 40, 80, 54, 70, 54], '#9a55c0').poly([40, 27, 0, 0, 0, 10], '#9a55c0').rect(0, 47, W, 7, '#4f2470');
    const man = (x, y, col, hair, skin) => c.layer(() => {
      suit(c, x, y + 11, 24, col, null); head(c, x, y, { r: 7, hair, skin, mouth: 'flat', eyes: 'shut' });
    });
    const horn = (x, y, col) => c.layer(() => { c.poly([x, y - 2, x + 5, y - 3, x + 16, y - 9, x + 16, y + 9, x + 5, y + 3, x, y + 2], col).rect(x + 16, y - 10, 2, 20, WHITE).rect(x + 5, y + 3, 3, 6, col).rect(x + 4, y + 6, 5, 4, SKIN); });
    man(17, 20, '#d0554a', '#2c1c22', SKIN); horn(20, 24, GOLD);
    man(49, 26, '#3f8fc9', '#d9a440', SKIN); horn(52, 30, RED);
    c.line([73, 23, 77, 20], 2, GOLD).line([74, 30, 78, 30], 2, GOLD).line([73, 37, 77, 40], 2, GOLD);
    return c.svg();
  },

  'perk:loyal_cfo': () => {
    const c = room('#6a5a48', '#48392e', 46);
    const book = (x, y, w, col) => c.layer(() => c.rect(x, y, w, 7, col).rect(x + w - 3, y + 1, 3, 5, WHITE).rect(x + 4, y, 2, 7, GOLD));
    book(46, 46, 32, '#3f7f5f'); book(49, 38, 28, '#a83a3a'); book(47, 30, 30, '#3f5fa0'); book(51, 22, 25, '#8a5a9a'); book(49, 14, 27, '#c98a3a');
    c.layer(() => {
      const F = '#d9a066';
      c.poly([10, 38, 46, 38, 52, 54, 4, 54], F).poly([20, 38, 36, 38, 34, 54, 22, 54], WHITE);
      c.poly([10, 14, 13, 4, 21, 9], dark(F, 0.35)).poly([46, 14, 43, 4, 35, 9], dark(F, 0.35));
      c.oval(28, 18, 18, 12, F).rect(24, 7, 9, 13, WHITE);
      c.oval(18, 28, 9, 8, WHITE).oval(38, 28, 9, 8, WHITE).oval(28, 31, 12, 6, WHITE);
      c.oval(28, 21, 4, 3, INK).rect(28, 24, 1, 4, INK).rect(20, 29, 17, 1, INK).rect(18, 30, 2, 3, INK).rect(37, 30, 2, 3, INK);
      c.rect(21, 26, 2, 3, '#ffffff').rect(34, 26, 2, 3, '#ffffff'); // underbite
      eye(c, 15, 15, 0, 5); eye(c, 36, 15, 0, 5); c.line([14, 13, 20, 15], 2, dark(F, 0.5)).line([41, 13, 36, 15], 2, dark(F, 0.5));
    });
    c.layer(() => c.poly([18, 37, 27, 41, 18, 46], RED).poly([39, 37, 30, 41, 39, 46], RED).rect(26, 39, 5, 5, dark(RED, 0.2)));
    return c.svg();
  },

  'perk:burner': () => {
    const c = room('#2c3a5e', '#1f2a47', 44);
    c.oval(40, 28, 26, 22, '#3a4c78');
    c.layer(() => { c.rect(27, 14, 26, 33, '#15121c').rect(29, 17, 22, 26, '#7fd4f0'); });
    c.oval(40, 28, 7, 5, WHITE).poly([36, 31, 42, 32, 35, 37], WHITE).rect(37, 28, 1, 1, INK).rect(40, 28, 1, 1, INK).rect(43, 28, 1, 1, INK);
    c.layer(() => c.rect(47, 11, 9, 9, RED).text(50, 13, '1', WHITE), { shade: false });
    const B = GOLD;
    c.layer(() => { // the cage
      for (let i = 0; i < 40; i++) { const t = (i / 39) * Math.PI; c.rect(Math.round(40 - Math.cos(t) * 24), Math.round(17 - Math.sin(t) * 10), 1, 2, B); }
      [16, 24, 33, 47, 56, 64].forEach((x) => c.rect(x, 17 - Math.round(Math.sqrt(Math.max(0, 1 - ((x - 40) / 24) ** 2)) * 10), 1, 47 - (17 - Math.round(Math.sqrt(Math.max(0, 1 - ((x - 40) / 24) ** 2)) * 10)), B));
      c.rect(14, 47, 53, 4, B).rect(39, 2, 3, 6, B).rect(37, 0, 7, 2, B);
    }, { shade: false });
    c.layer(() => c.rect(60, 32, 11, 9, GREY).rect(62, 28, 7, 1, GREY).rect(62, 28, 1, 4, GREY).rect(68, 28, 1, 4, GREY)); c.rect(65, 35, 1, 3, INK);
    return c.svg();
  },

  'perk:think_tank': () => {
    const c = room('#8a7050', '#5a4632', 46);
    c.layer(() => c.rect(4, 6, 72, 42, '#d8dbe6')); c.rect(6, 6, 68, 40, '#4fb0d0').rect(6, 6, 68, 5, '#e0f4fa').rect(6, 11, 68, 1, WHITE).rect(6, 42, 68, 4, '#e0c080');
    c.line([12, 41, 10, 35, 13, 30], 2, '#3f9a5a').line([68, 41, 71, 34, 68, 28], 2, '#3f9a5a').line([15, 41, 16, 36], 2, '#3f9a5a');
    const brain = (x, y) => {
      c.layer(() => c.oval(x, y, 9, 6, '#f29ab0').rect(x + 1, y + 5, 3, 4, '#d97a94'));
      c.line([x, y - 5, x - 1, y - 1, x, y + 3], 1, '#c25f7c').line([x - 7, y - 1, x - 4, y - 2, x - 3, y + 2], 1, '#c25f7c').line([x + 3, y - 3, x + 5, y, x + 7, y], 1, '#c25f7c');
      c.rect(x - 4, y + 1, 2, 2, INK).rect(x + 3, y + 1, 2, 2, INK);
      c.layer(() => c.poly([x - 9, y - 7, x, y - 11, x + 9, y - 7, x, y - 4], '#2b2540').rect(x + 7, y - 7, 1, 6, GOLD), { shade: false });
    };
    brain(21, 23); brain(57, 22); brain(39, 34);
    [[34, 18], [45, 21], [31, 13], [69, 16], [48, 14]].forEach(([x, y]) => c.rect(x, y, 2, 2, '#c8f0fa'));
    return c.svg();
  },
};
