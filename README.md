# CEO Simulator

You're the Interim CEO. One product, eight quarters, forty people. Launch it, take the credit, and fire whoever doesn't fit.

Play on a phone, held sideways: https://bpopkey274.github.io/claude-test/

## The rules

- Forty people: one for each level from 1 to 10 in Tech, Sales, Ops and Legal.
- Eight are in front of you. **Launch** with up to five: their levels add up to Revenue, what they have in common decides the Hype, and Revenue × Hype counts toward the Target. Four launches a quarter. Everybody works once a quarter.
- **Fire** anyone to get somebody else in. It's for good, and saves $0.5M in wages each.
- The most senior person on a launch **takes the credit** and goes up a level. Past level 10 they get one of three executive titles if there's a free chair, or a golden parachute.
- Five **executive chairs**, going off from left to right. Firing an executive costs severance.
- About one executive in five in the shop is special: Gold Watch, Magazine Cover, Cult Following or Fully Remote.
- Every second quarter a **director** watches, with a rule of their own; two of them in Q8. Beat that Target and the product's name gets a word that does something for the rest of the run.
- Miss one Target and you're out.

## Files

| File | What |
|---|---|
| `js/engine.js` | The rules, Targets and cash |
| `js/sets.js` | What you can launch, and what it's worth |
| `js/executives.js` | The 30 executives and the four editions |
| `js/content.js` | CEOs, directors, products, words, shop items |
| `js/people.js` | The forty people, newcomers, last words |
| `js/screens.js`, `js/main.js`, `style.css` | Screens, taps, the launch count |
| `js/testlinks.js` | Links that open any screen |
| `js/audio.js`, `js/i18n.js` | Sound, and languages (English only for now) |
| `art/` | Every picture, drawn in code, and `theme.css` with colors and fonts |
| `tests/` | Rules, balance simulation, play-through, screenshots |
| `docs/` | How to write, draw and design for this game, and why it is the way it is |
| `launch/` | One line that sends old bookmarks to the main address |

Run it with `python3 -m http.server 8000`. The commands for the tests are in `CLAUDE.md`. Fonts are SIL OFL, see `fonts/`.
