// The pixel style. See docs/art.md for how a style is put together.
import { icons } from './icons.js';
import { renderSprite, renderEmployee } from './sprites.js';

export default {
  id: 'pixel',
  name: 'Pixel',
  icons, // catalog id -> small glyph
  pictures: {}, // catalog id -> function returning an SVG string (80x54 scene)
  portrait: (ceoId) => renderSprite(ceoId),
  employee: (e) => renderEmployee(e),
};
