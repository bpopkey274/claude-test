// The paper style: cut paper, hard light from below, and CEOs who look like they're enjoying this. See docs/art.md.
import { icons } from './icons.js';
import { perks } from './perks.js';
import { curveballs } from './curveballs.js';
import { products } from './products.js';
import { actions } from './actions.js';
import { dramas } from './dramas.js';
import { powers } from './powers.js';
import { directors } from './directors.js';
import { agendas } from './agendas.js';
import { expenses } from './expenses.js';
import { portrait, employee, desk } from './people.js';

export default {
  id: 'paper',
  name: 'Paper',
  icons, // catalog id -> small glyph
  pictures: { ...products, ...perks, ...curveballs, ...actions, ...dramas, ...powers, ...directors, ...agendas, ...expenses }, // catalog id -> function returning an SVG string (300x200 scene)
  portrait,
  employee,
  desk,
};
