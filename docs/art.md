# Art

Content says **what** a picture shows. A style decides **how** it looks. They meet at the item's id, like `perk:fixer`.

## Writing a scene

Every item has a `scene`: one plain sentence saying what's in the picture. It's the brief for whoever draws it, and the alt text for whoever can't see it.

- One subject, one odd detail. "A rat in a navy suit and red tie."
- Things you can see. Not "a sense of dread", but "a goat holding a cardboard box".
- Never how it's drawn: no "pixel", "cartoon", "in blue tones".
- It has to work at 74 px wide. If the joke needs small print, find another joke.

## Drawing for a phone

- The subject fills most of the frame. If you squint and can't name it, it's too small.
- Plain background behind the subject. Two or three background shapes at most.
- The face and the joke object get the brightest colors, and something has to separate them from what's behind.
- Text inside a picture: one short word, or none.
- The middle matters most: the hand and the Perk slots cut off the top and the bottom.
- Check it at every size: 74 px in a Perk slot, 100 px in the hand, and large in its sheet. `gallery.html` shows both.

## The paper style (the default)

Cut paper with an anime streak. The look in a few rules:

- **A face shows how that one feels about it.** Pick from `EXPRESSIONS` in `paper.js`: happy, content, keen, calm, skeptical, focused, surprised, nervous, smug, wink, grumpy, sad, laugh, sleepy. `expression()` puts any of them on a toaster or a hamster too. Before you draw the fifth smug one in a row, look at the neighbours in the gallery.
- **Villain eyes are rare.** `evilEyes()` is for the four CEOs, whoever sits in the middle of the web, and Otto the Cost Assassin. If everybody plots, nobody does.
- **Tired eyes are rare too.** `tiredEyes()` only where being worn out is the joke.
- **Your people are individuals.** Each has their own expression and keeps it for the whole run. It changes when something happens: happy, unhappy or burned out. The brows and the mouth have to read at 34 px.
- **CEOs are vain and theatrical, never cruel.** Lit from below, one side of the mouth up.
- **Facets, not curves.** Straight cuts, no outlines, no gradients. Each layer is `cut()`, which gives it a hard shadow. No blur filters: phones draw them slowly.
- **Nothing is quite square.** Cards, labels and buttons are cut a few degrees off.
- **The light means something on Perks.** Red for The Axe, violet for The Closet, teal for The Tiny Team, amber for The Candle, blue or green for most others. Elsewhere, pick what makes the subject stand out.

A picture is `scene('teal', () => ...)`: the background light, then shapes from back to front on a 300x200 sheet. Build from `person()`, `suit()`, `figure()`, `handshake()` and the props before drawing something new. Don't put `id="..."` in a picture: hundreds of them share one page.

Lists and the feed show one glyph per type (a star for a Perk, a bolt for an Action), in the text's color where that works.

## The pixel style

A picture is a function that draws back to front on an 80x54 canvas and returns an SVG. Put each subject in its own `c.layer(() => ...)`: that adds the dark outline and the shading. Start from `room()`, `suit()` and `head()`, then draw the one odd thing yourself.

## How a style is put together

```
art/index.js            the lookup: icon(id), pictureSvg(id), portrait(ceo), employee(person)
art/paper/theme.css     every color, font, text size and border size, as variables. Then the paper shapes
art/paper/icons.js      id -> small glyph
art/paper/index.js      ties it together, including id -> picture
art/paper/paper.js      the toolkit: colors, light, shapes, shadows, faces, hands, small props
art/paper/props.js      bigger props that turn up in more than one picture
art/paper/people.js     CEO portraits, the faces of your people, the desk
art/paper/perks.js      the Perk pictures. Also actions.js, products.js, expenses.js, curveballs.js, dramas.js, agendas.js, directors.js, and powers.js (with the Board pitches)
art/pixel/              the original pixel style: Perks and Curveballs drawn, icons for the rest
art/memo/               a third, much simpler style: no pictures at all
```

A style also draws `desk(on)`, for the office while a quarter plays out.

If a picture is missing, the game shows the icon. If that's missing too, it shows a placeholder with the scene.

## Adding a style

1. Copy `art/memo/` to `art/<name>/`, change `id` and `name` in `index.js`, and the `[data-style='<name>']` selector in `theme.css`.
2. Set every variable in `theme.css`. The evals fail if one is missing.
3. Register it in `STYLES` in `art/index.js`, and link its `theme.css` in `gallery.html`.
4. Compare: `gallery.html?compare=<name>`. Play: `index.html?style=<name>`.

Variables can't say everything (cut corners, slants). A style may add its own rules at the end of its `theme.css`, every one of them starting with `[data-style='<name>']`.

You shouldn't need to touch `js/` or `css/`. If you do, a visual decision has leaked out of `art/`: move it in.
