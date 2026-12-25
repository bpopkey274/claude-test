// The pixel style. See docs/art.md for how a style is put together.
import { icons } from './icons.js';
import { perks } from './perks.js';
import { curveballs } from './curveballs.js';
import { renderSprite, renderEmployee, renderDesk } from './sprites.js';

export default {
  id: 'pixel',
  name: 'Pixel',
  icons, // catalog id -> small glyph
  pictures: { ...perks, ...curveballs }, // catalog id -> function returning an SVG string (80x54 scene)
  portrait: (ceoId) => renderSprite(ceoId),
  employee: (e) => renderEmployee(e),
  desk: renderDesk,
};
