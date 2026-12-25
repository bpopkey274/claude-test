# Art

Content says **what** a picture shows. A style decides **how** it looks. They meet at the item's id, like `perk:fixer`.

## Writing a scene

Every item has a `scene`: one plain sentence saying what's in the picture. It's the brief for whoever draws it, and the alt text for whoever can't see it.

- One subject, one odd detail. "A rat in a navy suit and red tie."
- Things you can see. Not "a sense of dread", but "a goat holding a cardboard box".
- Never how it's drawn: no "pixel", "cartoon", "in blue tones".
- It has to work at 112 px wide. If the joke needs small print, find another joke.

## Drawing for a phone

- The subject fills most of the frame. If you squint and can't name it, it's too small.
- Dark outline around the subject, plain background behind it. Two or three background shapes at most.
- The face and the joke object get the brightest colors.
- Text inside a picture: one short word, or none.
- Check it at both sizes: 112 px on a Perk card and full width on a Curveball. `gallery.html` shows both.

## Drawing one in the pixel style

A picture is a function that draws back to front and returns an SVG. Put each subject in its own `c.layer(() => ...)`: that adds the dark outline and the shading. Start from `room()`, `suit()` and `head()`, then draw the one odd thing yourself. Open `gallery.html?only=perk` and look at it at phone size.

## How a style is put together

```
art/index.js            the lookup: icon(id), pictureSvg(id), portrait(ceo), employee(person)
art/pixel/theme.css     every color, font, text size and border size, as variables
art/pixel/icons.js      id -> small glyph
art/pixel/index.js      ties it together, including id -> picture
art/pixel/draw.js       a tiny pixel canvas (80x54) and shared props: suits, heads, desks, lanyards
art/pixel/perks.js      the Perk pictures
art/pixel/curveballs.js the Curveball pictures
art/pixel/sprites.js    CEO portraits and employee faces, and what "blond" or "teal" means here
art/memo/               a second, much simpler style
```

A style also draws `desk(on)`, for the office while a quarter plays out.

If a picture is missing, the game shows the icon. If that's missing too, it shows a placeholder with the scene.

## Adding a style

1. Copy `art/memo/` to `art/<name>/`, change `id` and `name` in `index.js`, and the `[data-style='<name>']` selector in `theme.css`.
2. Set every variable in `theme.css`. The evals fail if one is missing.
3. Register it in `STYLES` in `art/index.js`, and link its `theme.css` in `gallery.html`.
4. Compare: `gallery.html?compare=<name>`. Play: `index.html?style=<name>`.

You shouldn't need to touch `js/` or `css/`. If you do, a visual decision has leaked out of `art/`: move it in.
