// The pixel style. A style is an object with these five things; see docs/art.md to add one.
import { ICONS } from './icons.js';
import { PICTURES } from './pictures.js';
import { drawPicture } from './draw.js';
import { portrait } from './portraits.js';
import { face } from './faces.js';

const cache = {};

export default {
  id: 'pixel',
  name: 'Pixel',
  icons: ICONS, // { kind: { id: 'emoji or inline SVG' } }
  pictures: PICTURES, // { 'kind:id': source } — anything missing falls back to the icon
  picture: (key) => (cache[key] ||= drawPicture(PICTURES[key])),
  portrait, // (ceoId) => svg
  face, // (employee) => svg
};
