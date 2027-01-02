# CEO Simulator

A phone-only browser roguelike: launch one product for eight quarters, fire whoever doesn't fit, and collect executives. Plain HTML, CSS and JavaScript modules: no build step, no dependencies. Merging to `master` deploys to GitHub Pages.

## Run and test

```sh
python3 -m http.server 8000                       # http://localhost:8000
node tests/rules.js                               # a second: every executive, director and item, whole runs
node tests/sim.js --runs 24 --bot careful,casual  # before any change to rules or numbers, and again after
node tests/play.js                                # whole runs by tapping (needs Playwright)
node tests/shots.js screenshots                   # a picture of every screen, and console errors
```

Open any screen directly: `?test=shop&q=5`. The list is in `js/testlinks.js`.

## Hard rules

- **Simple first.** Earlier versions failed by being busy. A screen shows what the next tap needs, and the rest is one tap away. Before adding a system, say what it earns or replaces.
- **Phone only, held sideways.** Check changes at iPhone 13 size (750×342 inside Safari, 844×390 at most), by eye.
- **Words and looks stay apart.** Rules and text files know ids. Pictures live in `art/`, colors and fonts in `art/theme.css`, layout in `style.css`.
- **Same seed, same game.** All randomness in the rules goes through `g.rand()`, `g.int()`, `g.pick()`, `g.shuffle()`. Never `Math.random()`, and never shuffle with `sort()`. Adding a roll changes every seed.
- **No DOM in the rules.** `engine.js`, `sets.js`, `executives.js`, `people.js` and `content.js` run in Node.
- **State is JSON.** Everything in `g.s` must survive `JSON.stringify`. If old saves can't load, bump `SAVE_VERSION` in `js/engine.js`.
- **Test links never touch a saved run.**
- **English only for now, ready for more.** Screen text goes through `t` (see `js/i18n.js`). Rules and saves stay in English.
- **Use the words in the glossary** on screen, in docs and in chat.

## Log every decision

Every update to this repo adds an entry to `docs/decisions.md`, in the same pull request. Not in a follow-up, and without being asked.

- One entry per update, at the top, in the format shown there. Ten lines at most.
- Write down what the code can't say: what was asked for, why this way, what was turned down and why, what's still open. Not a list of changed files.
- A small fix with nothing to decide gets one line.
- Only write down reasons somebody gave or that you acted on. If you don't know why, say so.
- The repo is public: no names, email addresses, or anything private from the chat.
- Never rewrite an old entry. If a decision changes, add a new one and mark the old one "Replaced by" with the date.
- Don't read the whole log at the start. Search it when you're about to change something and want to know why it's like that.

## Read first

| When you're about to... | Read |
|---|---|
| name anything, or write any text a player sees | `docs/glossary.md` |
| write a joke, an executive, a director or a goodbye | `docs/voice.md` |
| write a scene or draw a picture | `docs/art.md` |
| change a screen | `docs/ui.md` |
| add content, change a number or a rule, design a CEO | `docs/design.md` |
| undo or redo something, or wonder why it's like that | search `docs/decisions.md` |
| bring back something from an earlier version | `docs/history.md` |

Taste goes in those docs. Exact values live in one data file each. Anything a computer can check goes in `tests/rules.js`.
