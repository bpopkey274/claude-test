# Art

Text files say **what** a picture shows (`scene`). `art/` decides **how** it looks. They meet at the id.

## Writing a scene

One plain sentence: "A rat in a navy suit and red tie." It's the brief for whoever draws it.

- One subject, one odd detail. Things you can see, not "a sense of dread".
- Never how it's drawn: no "pixel", "cartoon", "in blue tones".
- It has to work on a card about 110 px wide. If the joke needs small print, find another joke.

## Drawing

Cut paper with an anime streak.

- **Facets, not curves.** Straight cuts, no outlines, no gradients. Each layer is `cut()`, which gives it a hard shadow. No blur filters: phones draw them slowly.
- The subject fills most of the frame. Plain background behind it, two or three shapes at most. The face and the joke object get the brightest colors. One short word of text, or none.
- **A face shows how that one feels about it.** Pick from `EXPRESSIONS` in `paper.js`; `expression()` puts one on a toaster too.
- **Villain eyes are rare** (`evilEyes()`, for CEOs). So are tired eyes, only where being worn out is the joke.
- **CEOs are vain and theatrical, never cruel.** Lit from below, one side of the mouth up.

A picture is `scene('teal', () => ...)`: background light, then shapes back to front on a 300x200 sheet. Build from `person()`, `suit()`, `figure()` and the props before drawing something new. Don't put `id="..."` in a picture: many share one page.

## Where

| File | What |
|---|---|
| `art/index.js` | id → picture. The Interim CEO and the icons are here too |
| `art/executives.js`, `items.js`, `products.js`, `directors.js` | one picture per id |
| `art/people.js` | your people's faces and the CEO portraits |
| `art/paper.js`, `props.js` | the toolkit: colors, shapes, shadows, faces, hands, props |

`tests/rules.js` fails when an id has no picture.
