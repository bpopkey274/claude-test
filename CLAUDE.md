# CEO Simulator

A phone-only browser roguelike. Plain HTML, CSS and JavaScript modules: no build step, no dependencies. Merging to `master` deploys to GitHub Pages.

## Run and test

```sh
python3 -m http.server 8000        # http://localhost:8000 and http://localhost:8000/gallery.html
node tests/evals.js --quick        # a few seconds: content, art, invariants, a little balance
node tests/evals.js --runs 50      # before any change to rules or numbers, and again after
node tests/evals.js --pictures     # what still needs a picture
node tests/screenshots.js          # phone screenshots + console errors (needs Playwright)
```

Open any screen directly: `index.html?test=perk&ceo=technoking&q=5`. The list is in `js/testlinks.js`.

## Hard rules

- **Phone only.** Held sideways. Check changes at iPhone 13 size (750×342 inside Safari, 844×390 at most), by eye.
- **Content never knows about art.** Every item has an id and a `scene`. Colors, fonts, emoji, border sizes and pictures live in `art/<style>/`, looked up by id. The evals fail otherwise.
- **Same seed, same game.** All randomness in the rules goes through `g.rand()`, `g.chance()`, `g.pick()`. Never `Math.random()`. Shuffle with `g.shuffle()`, never with `sort()`: browsers sort differently. Adding a roll changes every seed, so rerun the evals.
- **No DOM in the rules.** `engine.js` and all the content files (`actions.js`, `plays.js`, `products.js`, `people.js`, `perks.js`, `expenses.js`, `agendas.js`, `content.js`, `dramas.js`, `ceos.js`, `board.js`) run in Node.
- **State is JSON.** Everything in `g.s` must survive `JSON.stringify`. If old saves can't load, bump `SAVE_VERSION` in `js/engine.js`.
- **Test links never touch a saved run or the scores.**
- **Every text a player sees exists in every language.** Rules stay in English; screens translate with `t`. The evals fail otherwise.
- **Use the words in the glossary** on screen, in docs and in chat.

## Read first

| When you're about to... | Read |
|---|---|
| name anything, or write any text a player sees | `docs/glossary.md` |
| write a joke, a product, an Action, a Perk, a Curveball or Staff Drama | `docs/voice.md` |
| write a scene, draw a picture, add or change a style | `docs/art.md` |
| change a screen | `docs/ui.md` |
| add or change any text, or add a language | `docs/languages.md` |
| add a product, an Action or a Perk, change a number or a rule | `docs/design.md` |

Taste goes in those docs. Exact values live in one data file each. Anything a computer can check goes in the evals.
