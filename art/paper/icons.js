// Small glyphs, 20x20. Most take the color of the text around them, so they work on any label.
// Lists and the feed use one glyph per type ("type:perk"); the pictures are in the other files.
const g = (inner) => `<svg width="1.2em" height="1.2em" viewBox="0 0 20 20" style="vertical-align:-.24em" aria-hidden="true">${inner}</svg>`;
const solid = (d, fill = 'currentColor') => `<path d="${d}" fill="${fill}" fill-rule="evenodd"/>`;
const draw = (d, w = 2.4, c = 'currentColor') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"/>`;

const STAR = 'M10 1L12.7 7L19 7.6L14.2 12L15.6 18.6L10 15.2L4.4 18.6L5.8 12L1 7.6L7.3 7Z';
const HEART = 'M10 18L2 9.6L3 4L7.4 2.6L10 5.6L12.6 2.6L17 4L18 9.6Z';
const PERSON = 'M6.4 5L10 1.6L13.6 5L12.8 9L10 11L7.2 9ZM2 19L3.6 13.4L8 11.6H12L16.4 13.4L18 19Z';
const BOLT = 'M12.6 1L4 11.4H9L7 19L16 8H11Z';
const DOOR = 'M4 1H16V19H4ZM12 9V11.6H14.2V9Z';
const LENS = 'M8 1L13 3L15 8L13.6 11.6L19 17L17 19L11.6 13.6L8 15L3 13L1 8L3 3ZM8 4L5 5L4 8L5 11L8 12L11 11L12 8L11 5Z';
const CASE = 'M7 5V2H13V5H18.4L19 18H1L1.6 5ZM9 4V5H11V4ZM8.4 9V12H11.6V9Z';
const UP = 'M1 16L7 9.6L11 12.6L15 6.6L12.4 6L18.6 2L18.4 9.4L16.8 8L11.6 16L7.2 13L3 18Z';
const BUBBLE = 'M1.6 3L18.6 2L17.6 14H9.6L5 18.6L5.6 14H2.4Z';
const FLAME = 'M10 19L3.6 14L4.4 8L7 10L9 1.4L13 7L14.8 5.4L16.8 13Z';
const HAND = 'M8 19L4 13L2 9L4 8L6.6 11V3H9V9L10 9.2V8H12.4V10H13.4V9H15.6V11H17.6V15L15.6 19Z';
const COIN = solid('M6 1H14L19 6V14L14 19H6L1 14V6Z', '#d9921e') + solid('M7 3.4H13L16.6 7V13L13 16.6H7L3.4 13V7Z', '#ffc42b') + solid('M8.8 6H11.8V14H8.8Z', '#fff6c0');

const GOLD = '#ffc42b'; const RED = '#ff5a45'; const TEAL = '#5fe0d8'; const VIOLET = '#c79aff'; const GREEN = '#5fe08a'; const PINK = '#ff9ab0'; const BLUE = '#8fc0ff';
const all = (type, ids, glyph) => Object.fromEntries(ids.split(' ').map((id) => [`${type}:${id}`, glyph]));

export const icons = {
  // one per type
  'type:move': g(solid(BOLT, GOLD)), 'type:perk': g(solid(STAR, GOLD)), 'type:curveball': g(solid('M10 1L17 4L19 11L15 18H6L1 12L3 4Z', VIOLET) + draw('M5 4Q9 10 6 17M15 4Q11 10 15 16', 1.8, '#3a1a6a')),
  'type:drama': g(solid(BUBBLE, PINK)), 'type:power': g(solid('M1.6 17L1 5L6 9L10 2L14 9L19 5L18.4 17Z', GOLD)), 'type:board': g(solid('M1 7L10 1.6L19 7V9H1ZM3 10H6V15H3ZM8.5 10H11.5V15H8.5ZM14 10H17V15H14ZM1 16H19V19H1Z', BLUE)),
  'type:ceo': g(solid(PERSON, GOLD)), 'type:hire': g(solid(PERSON, GREEN)), 'type:intel': g(solid(LENS, BLUE)), 'type:quirk': g(solid(STAR)), 'type:dept': g(solid(CASE)), 'type:ui': g(solid(BOLT)),

  // Departments
  'dept:product': g(solid('M10 1.4L12.4 5.6L16.6 3.4L15.6 8L19 10L15.6 12L16.6 16.6L12.4 14.4L10 18.6L7.6 14.4L3.4 16.6L4.4 12L1 10L4.4 8L3.4 3.4L7.6 5.6Z', TEAL) + solid('M10 7L13 10L10 13L7 10Z', '#12344a')),
  'dept:sales': g(solid('M4 1.6H8L9 7L6.6 8.6L11.4 13.4L13 11L18.4 12V16L16 18.4L10 16.6L3.4 10L1.6 4Z', RED)),
  'dept:ops': g(solid('M8 1H12L12.6 4L15.6 3L18 6.4L16 8.6V11.4L18 13.6L15.6 17L12.6 16L12 19H8L7.4 16L4.4 17L2 13.6L4 11.4V8.6L2 6.4L4.4 3L7.4 4ZM10 6.6L6.6 10L10 13.4L13.4 10Z', GOLD)),
  'dept:legal': g(solid('M9 1H11V4L18 5L19.6 12H12.4L15.4 6.6L11 6V16H15V19H5V16H9V6L4.6 6.6L7.6 12H.4L2 5L9 4Z', VIOLET)),

  // Quirks
  'quirk:workaholic': g(solid(FLAME)), 'quirk:visionary': g(solid('M1 10L6 4H14L19 10L14 16H6ZM10 6L6.4 10L10 14L13.6 10Z')), 'quirk:closer': g(solid('M1 5H6L10 7L14 5H19V13L14 15L10 17L6 14L1 13Z')),
  'quirk:snake': g(draw('M4 18H14L16 14L13 11.4H7L4 8.4L6.4 4H13', 3.4) + solid('M12 1.4L19 4L12 7Z')), 'quirk:mentor': g(solid('M2 1.6L7 4H13L18 1.6V12L14 18H6L2 12ZM6.4 6L4.4 8.4L6.4 11L8.6 8.4ZM13.6 6L11.4 8.4L13.6 11L15.6 8.4Z')),
  'quirk:diva': g(solid(STAR)), 'quirk:flight_risk': g(solid(CASE)), 'quirk:bargain': g(solid('M1 1.6H9L19 11L11 19L1 9ZM5 4L3.6 5.4L5 7L6.6 5.4Z')), 'quirk:vibes': g(solid('M7 1H13L12 5L15 14L13 16L15 19H5L7 16L5 14L8 5Z')),
  'quirk:lucky': g(solid('M9 9L4 9L1.4 5.6L5 5L5.6 1.4L9 4ZM11 9V4L14.4 1.4L15 5L18.6 5.6L16 9ZM9 11V16L5.6 18.6L5 15L1.4 14.4L4 11ZM11 11H16L18.6 14.4L15 15L16.4 19H14Z')), 'quirk:auditor': g(solid(LENS)),
  'quirk:loyal': g(solid('M9 19V11L3 9L1.4 3L8 4.4L9.6 8L11 3L18.6 1L17.4 8L11.4 11.4V19Z')), 'quirk:rising': g(solid(UP)), 'quirk:founder': g(solid('M4 2L10 1L16 3V9L18 11L15 13V18H5V12L4 9ZM6.6 6V8H9V6ZM11.6 6V8H14V6Z')),

  // Intel, hires and CEOs only show up small in the gallery; the game draws their faces or uses the two Intel glyphs below
  ...all('intel', 'window rival whale churn servers supplier probe troll keynote audit', g(solid(LENS, BLUE))),
  ...all('hire', 'chad priya gus margot dolores tyler kevin yuki marcus bev zara otto', g(solid(PERSON, GREEN))),

  // Interface
  'ui:music-on': g(solid('M7 3L17 1V14L14 17L11 15L12 12L15 11.4V5.4L9 6.6V16L6 19L3 17L4 14L7 13.4Z')), 'ui:music-off': g(solid('M7 3L17 1V14L14 17L11 15L12 12L15 11.4V5.4L9 6.6V16L6 19L3 17L4 14L7 13.4Z') + draw('M2 2L18 18', 2.6)),
  'ui:share': g(solid('M10 1L15.4 7H11.6V13H8.4V7H4.6ZM2 10H5.4V16H14.6V10H18V19H2Z')), 'ui:close': g(draw('M4 4L16 16M16 4L4 16', 3.4)),
  'ui:play': g(solid('M4 1.6L18 10L4 18.4Z')), 'ui:stats': g(solid('M2 11H6V19H2ZM8 6H12V19H8ZM14 1.4H18V19H14Z')), 'ui:feed': g(solid('M1 4L19 3V16L1 17ZM3.4 6L10 11L16.6 5.4Z')),
  'ui:opportunity': g(solid(STAR)), 'ui:threat': g(solid('M10 1L19.4 18H.6ZM8.8 7V12.4H11.2V7ZM8.8 14V16.4H11.2V14Z')), 'ui:seat': g(solid('M4 1.4H12L13.4 9H16.6L16 13H11V15.4L15.4 19H4.6L9 15.4V13H4.6Z')),
  'ui:armed': g(solid('M7.4 1H11V8L17.4 9.4L16 19H7L3 12L5 10L7.4 12Z')), 'ui:board': g(solid('M1 7L10 1.6L19 7V9H1ZM3 10H6V15H3ZM8.5 10H11.5V15H8.5ZM14 10H17V15H14ZM1 16H19V19H1Z')), 'ui:challenge': g(solid(BOLT)),
  'ui:believer': g(solid(HEART, RED)), 'ui:devoted': g(solid(FLAME, GOLD)), 'ui:hit': g(draw('M2.6 11L8 16L17.6 4', 4, GREEN)), 'ui:miss': g(draw('M4 4L16 16M16 4L4 16', 4, RED)),
  'ui:pay': g(solid('M1 5H19V16H1ZM10 7.4L7 10.4L10 13.4L13 10.4Z', GREEN)), 'ui:quit': g(solid(DOOR, RED)), 'ui:hire': g(solid(HAND, GREEN)), 'ui:fired': g(solid('M1 6L10 3L19 6V17L10 19L1 17ZM8.6 5V11H11.4V5Z', '#f2b56a')),
  'ui:growth': g(solid(UP, GREEN)), 'ui:missing': g(draw('M2 3H18V17H2ZM2 14L8 8L12 12L14.6 9.6L18 13', 1.8)),
  'ui:bill': g(solid('M3 1H17V19L14.6 17L12.4 19L10 17L7.6 19L5.4 17L3 19Z', '#fffaf0') + solid('M5.6 4.4H14.4V6.4H5.6ZM5.6 8.4H12V10.4H5.6ZM5.6 12.4H13V14.4H5.6Z', RED)),
  'ui:wallstreet': g(solid('M1 2L5 5H15L19 2L18 8L15.6 9.6L14 16L10 19L6 16L4.4 9.6L2 8Z', '#b0703c') + solid('M7 13L10 12L13 13L12.4 16L10 17.6L7.6 16Z', '#f0c8a0') + solid('M5.6 7.6L9 9.4L6.6 10.4ZM14.4 7.6L11 9.4L13.4 10.4Z', RED)),
  'ui:coin': `<svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true">${COIN}</svg>`,
};
